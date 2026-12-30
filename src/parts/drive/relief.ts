import * as T from "three";

import type { Ctx } from "../../core/types";

const SPAN = 8, UP = 2.75, DOWN = 15;
type Piece = { o: T.Mesh; at: T.Vector3; r: number };

export const makeRelief = (ctx: Ctx, still: boolean) => {
  const N = ctx.low ? 112 : 160, { renderer } = ctx, bytes = new Uint8Array(N * N * 4), tall = new Float32Array(N * N).fill(-Infinity), holder = new T.Scene();
  const target = new T.WebGLRenderTarget(N, N, { magFilter: T.NearestFilter, minFilter: T.NearestFilter }), camera = new T.OrthographicCamera(-SPAN / 2, SPAN / 2, SPAN / 2, -SPAN / 2, 0, UP + DOWN);
  camera.up.set(0, 0, -1);
  camera.layers.enableAll();
  holder.matrixWorldAutoUpdate = false;
  holder.overrideMaterial = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: "#include <common>\n#include <batching_pars_vertex>\nvoid main() {\n#include <batching_vertex>\n#include <begin_vertex>\n#include <project_vertex>\n}",
    fragmentShader: "void main() { float v = gl_FragCoord.z * 65535.; float h = floor(v / 256.); gl_FragColor = vec4(h / 255., (v - h * 256.) / 255., 1., 1.); }",
  });
  const s = { x: 0, y: -999, z: 0, ready: false, busy: false, shots: 0, cost: 0 }, pieces: Piece[] = [], ball = new T.Sphere(), clear = new T.Color(), way = new T.Vector3();
  let job: Generator<void, void> | null = null, listed = false;
  function* collect(): Generator<void, void> {
    const skip = new Set<T.Object3D | undefined>([ctx.parts.people?.group, ctx.parts.scooter?.group, ctx.parts.light?.group, ctx.parts.drive?.group, ctx.parts.guest?.group, ...Object.values(ctx.parts).filter((q) => q.moving).map((q) => q.group)]);
    const stack: T.Object3D[] = [ctx.scene];
    let n = 0;
    while (stack.length) {
      const o = stack.pop()!;
      if (o.userData.moves || skip.has(o)) continue;
      stack.push(...o.children);
      const m = o as T.Mesh & { isBatchedMesh?: boolean; isInstancedMesh?: boolean; isSkinnedMesh?: boolean; boundingSphere?: T.Sphere | null; computeBoundingSphere?: () => void };
      if (!m.isMesh || m.isSkinnedMesh || [m.material].flat().some((k) => k.transparent || !k.visible || !k.colorWrite || k.alphaTest || k.alphaToCoverage)) continue;
      const many = m.isBatchedMesh || m.isInstancedMesh;
      if (many) { if (!m.boundingSphere) m.computeBoundingSphere?.(); }
      else if (!m.geometry.boundingSphere) m.geometry.computeBoundingSphere();
      ball.copy((many ? m.boundingSphere : m.geometry.boundingSphere) ?? ball).applyMatrix4(m.matrixWorld);
      if (ball.radius > 0 && Number.isFinite(ball.radius)) pieces.push({ o: m, at: ball.center.clone(), r: ball.radius });
      if (++n % 40 === 0 || many) yield;
    }
  }
  const seen = (o: T.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const read = (x: number, y: number, z: number) => {
    for (let i = 0; i < N * N; i++) {
      const v = bytes[i * 4] * 256 + bytes[i * 4 + 1];
      tall[i] = bytes[i * 4 + 2] < 128 ? -Infinity : y + UP - (v / 65535) * (UP + DOWN);
    }
    Object.assign(s, { x, y, z, ready: true, busy: false, shots: s.shots + 1 });
  };
  const shoot = (x: number, y: number, z: number) => {
    const t0 = performance.now(), thin = ctx.parts.light?.thin as { least: number } | undefined, least = thin?.least, was = renderer.getRenderTarget(), auto = renderer.autoClear, shadows = renderer.shadowMap.autoUpdate, alpha = renderer.getClearAlpha();
    camera.position.set(x, y + UP, z);
    camera.lookAt(way.set(x, y - DOWN, z));
    camera.updateMatrixWorld();
    holder.children = pieces.filter((p) => Math.hypot(Math.max(0, Math.abs(p.at.x - x) - SPAN / 2), Math.max(0, Math.abs(p.at.z - z) - SPAN / 2)) < p.r && p.at.y - p.r < y + UP && p.at.y + p.r > y - DOWN && seen(p.o)).map((p) => p.o);
    const kids = holder.children.map((o) => o.children);
    for (const o of holder.children) o.children = [];
    renderer.getClearColor(clear);
    renderer.shadowMap.autoUpdate = false;
    renderer.autoClear = true;
    if (thin) thin.least = 0.02;
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    renderer.render(holder, camera);
    renderer.setClearColor(clear, alpha);
    if (thin) thin.least = least!;
    renderer.autoClear = auto;
    renderer.shadowMap.autoUpdate = shadows;
    holder.children.forEach((o, i) => { o.children = kids[i]; });
    holder.children = [];
    s.busy = true;
    if (still) { renderer.readRenderTargetPixels(target, 0, 0, N, N, bytes); read(x, y, z); }
    else renderer.readRenderTargetPixelsAsync(target, 0, 0, N, N, bytes).then(() => read(x, y, z), () => { s.busy = false; });
    renderer.setRenderTarget(was);
    s.cost += (performance.now() - t0 - s.cost) * 0.2;
  };
  const cell = (v: number, mid: number) => Math.floor(((v - mid) / SPAN + 0.5) * N);
  const at = (x: number, z: number) => {
    const i = cell(x, s.x), j = N - 1 - cell(z, s.z);
    return i < 0 || j < 0 || i >= N || j >= N ? -Infinity : tall[j * N + i];
  };
  return {
    s, at,
    /** links the height shader for every kind of mesh it will meet, so that getting off does not wait for it */
    warm() {
      const g = new T.BoxGeometry(0.1, 0.1, 0.1), m = holder.overrideMaterial!, hue = new T.Color(1, 1, 1), was = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate;
      const many = [0, 1].map((k) => { const o = new T.InstancedMesh(g, m, 1); o.setMatrixAt(0, o.matrix); if (k) o.setColorAt(0, hue); return o; });
      const batch = [0, 1].map((k) => { const o = new T.BatchedMesh(1, 24, 36, m), i = o.addInstance(o.addGeometry(g)); o.setMatrixAt(i, o.matrix); if (k) o.setColorAt(i, hue); return o; });
      const all = [new T.Mesh(g, m), ...many, ...batch];
      for (const o of all) o.frustumCulled = false;
      holder.children = all;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(target);
      renderer.render(holder, camera);
      renderer.setRenderTarget(was);
      renderer.shadowMap.autoUpdate = shadows;
      holder.children = [];
      for (const o of [...many, ...batch]) o.dispose();
      g.dispose();
    },
    top(x: number, z: number, r: number, most = Infinity) {
      let best = -Infinity;
      const step = SPAN / N, n = Math.ceil(r / step);
      for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
        if (a * a + b * b > n * n + 0.5) continue;
        const h = at(x + a * step, z + b * step);
        if (h > best && h <= most) best = h;
      }
      return best;
    },
    firm(x: number, z: number, r: number, most: number) {
      const step = SPAN / N, n = Math.ceil(r / step), list: number[] = [];
      let all = 0;
      for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) {
        if (a * a + b * b > n * n + 0.5) continue;
        all++;
        const h = at(x + a * step, z + b * step);
        if (h > -900 && h <= most) list.push(h);
      }
      list.sort((a, b) => b - a);
      for (let i = 0, j = 0; i < list.length; i++) {
        while (j < list.length && list[j] > list[i] - 0.12) j++;
        if (j - i >= all * 0.42) return list[i];
      }
      return -Infinity;
    },
    fresh: (x: number, y: number, z: number) => s.ready && Math.hypot(x - s.x, z - s.z) <= 1.7 && Math.abs(y - s.y) <= 0.6,
    get listed() { return listed; },
    track(x: number, y: number, z: number, needed: boolean) {
      if (!listed) {
        if (document.documentElement.dataset.whole !== "true" && !still) return;
        if (ctx.parts.light?.thin && !(ctx.parts.light.thin as { settled?: boolean }).settled && !still) return;
        job ??= collect();
        const until = performance.now() + (still ? 9999 : 1);
        while (performance.now() < until) if (job.next().done) { listed = true; break; }
        if (!listed) return;
      }
      if (s.busy) return;
      if (!s.ready || (needed && !this.fresh(x, y, z))) shoot(x, y, z);
    },
  };
};
export type Relief = ReturnType<typeof makeRelief>;
