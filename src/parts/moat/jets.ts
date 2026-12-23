import * as T from "three";

import { dim } from "../../core/hour";
import { HUB_FOUNTAINS, WATER_LEVEL } from "../../core/castle-plan";
import { random, SUN } from "../../core/tools";
import type { Ctx } from "../../core/types";
import { FALLS } from "./banks";
import { IRON } from "./bridge";
import type { Soup, V } from "./kit";
import { shared } from "./mats";

const G = 9.81;
type Spout = { at: V; go: V; drops: number; fat: number; wild?: number };

const LIT = /* glsl */ `vec3 drops(vec3 p, float back) { return mix(vec3(0.42, 0.5, 0.58), vec3(1.55, 1.5, 1.38), back); }`;

export const spray = (spouts: Spout[], floor = WATER_LEVEL, lift = { value: 1 }) => {
  const r = random(66), at: number[] = [], go: number[] = [], seed: number[] = [], corner: number[] = [], index: number[] = [];
  for (const s of spouts) for (let i = 0; i < s.drops; i++) {
    const w = s.wild ?? 0.025, base = at.length / 3, v = s.go.map((c, k) => c * (1 + (r() - 0.5) * w * 1.4) + (r() - 0.5) * w * (k === 1 ? 1 : 2.4)), life = (v[1] + Math.sqrt(v[1] ** 2 + 2 * G * Math.max(0, s.at[1] - floor))) / G;
    for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { at.push(...s.at); go.push(...v); seed.push((i + r() * 0.8) / s.drops, life, s.fat * (0.5 + r() ** 2 * 1.1), r()); corner.push(x, y); }
    index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(at, 3));
  g.setAttribute("aGo", new T.Float32BufferAttribute(go, 3));
  g.setAttribute("aSeed", new T.Float32BufferAttribute(seed, 4));
  g.setAttribute("aCorner", new T.Float32BufferAttribute(corner, 2));
  g.setIndex(index);
  g.computeBoundingSphere();
  g.boundingSphere!.radius += 2.5;
  const m = dim(new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...shared, uSun: { value: SUN }, uLift: lift },
    vertexShader: /* glsl */ `uniform float uClock, uLift; uniform vec3 uSun; attribute vec3 aGo; attribute vec4 aSeed; attribute vec2 aCorner; varying vec2 vC; varying float vA, vBack;
      void main() {
        float life = aSeed.y * uLift, t = fract(uClock / aSeed.y + aSeed.x) * life; vec3 go = aGo * uLift;
        vec3 p = position + go * t; p.y -= 4.905 * t * t;
        vec3 v = go; v.y -= 9.81 * t;
        vec4 e = viewMatrix * vec4(p, 1.0); vec3 d = mat3(viewMatrix) * v;
        vec2 along = normalize(d.xy + vec2(0.0, 1e-4)), side = vec2(-along.y, along.x);
        float young = t / max(life, 1e-3), w = aSeed.z * mix(0.75, 1.35, young), l = w * mix(2.8, 1.1, young) + length(d.xy) * 0.011;
        float px = -e.z * 0.0011; vA = min(1.0, w / px) * smoothstep(0.0, 0.05, young) * smoothstep(1.0, 0.94, young); w = max(w, px);
        e.xy += side * aCorner.x * w + along * aCorner.y * l;
        vC = aCorner; vBack = 0.3 + 0.7 * fract(aSeed.w * 7.3) * (0.6 + 0.4 * max(0.0, dot(normalize(p - cameraPosition), uSun)));
        gl_Position = projectionMatrix * e;
      }`,
    fragmentShader: /* glsl */ `varying vec2 vC; varying float vA, vBack; ${LIT}
      void main() { float r = dot(vC, vC); if (r > 1.0) discard; float rim = smoothstep(1.0, 0.25, r); gl_FragColor = vec4(drops(vec3(0.0), vBack * mix(0.55, 1.0, rim)), rim * 0.62 * vA); }`,
  }));
  const mesh = new T.Mesh(g, m);
  mesh.name = "spray";
  mesh.renderOrder = 3;
  return mesh;
};

const curtain = () => {
  const [lx, , lz] = FALLS.lip, [px, , pz] = FALLS.pool, ex = px - lx, ez = pz - lz, l = Math.hypot(ex, ez), ux = ex / l, uz = ez / l;
  const { steps } = FALLS;
  const p: number[] = [], t: number[] = [], index: number[] = [], nu = 10;
  let run = 0;
  const quad = (a: (u: number, v: number) => V, nv: number, len: number) => {
    const base = p.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...a(i / nu, j / nv)); t.push(i / nu, run + (j / nv) * len); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const o = base + j * (nu + 1) + i; index.push(o, o + nu + 1, o + 1, o + 1, o + nu + 1, o + nu + 2); }
    run += len;
  };
  steps.forEach((s, k) => {
    const h = s.y0 - s.y1, wave = (u: number) => Math.sin(u * 9 + k * 2) * 0.05 + Math.sin(u * 21 + k) * 0.02;
    quad((u, v) => { const x = (u - 0.5) * 2 * s.w * (1 + v * 0.12), d = s.d + 0.2 * Math.sqrt(v) + wave(u); return [lx + ux * d - uz * x, s.y0 - h * v * v - 0.02 * v, lz + uz * d + ux * x]; }, 8, h);
    const n = steps[k + 1];
    if (n) quad((u, v) => { const w = s.w * 1.12 + (n.w - s.w * 1.12) * v, x = (u - 0.5) * 2 * w, a = s.d + 0.2, d = a + (n.d - a) * v + wave(u) * (1 - v); return [lx + ux * d - uz * x, s.y1 + (n.y0 - s.y1) * v + Math.sin(v * Math.PI) * 0.03, lz + uz * d + ux * x]; }, 3, n.d - s.d);
  });
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(t, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  const m = dim(new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: shared,
    vertexShader: `varying vec2 vC; varying vec3 vN, vP; void main() { vC = uv; vN = normal; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `uniform sampler2D uRip; uniform float uClock; varying vec2 vC; varying vec3 vN, vP; ${LIT}
      void main() {
        float a = texture2D(uRip, vec2(vC.x * 0.9, vC.y * 0.12 - uClock * 0.21)).r, b = texture2D(uRip, vec2(vC.x * 2.3 + 0.3, vC.y * 0.2 - uClock * 0.33)).g, c = texture2D(uRip, vec2(vC.x * 0.4 + 0.7, vC.y * 0.05 - uClock * 0.08)).r;
        float thick = smoothstep(0.38, 0.72, a * 0.55 + b * 0.45), hole = smoothstep(0.3, 0.52, c + a * 0.25);
        float edge = smoothstep(0.0, 0.16, vC.x + (b - 0.5) * 0.2) * smoothstep(1.0, 0.84, vC.x + (a - 0.5) * 0.2);
        gl_FragColor = vec4(mix(vec3(0.3, 0.34, 0.34), vec3(1.25, 1.24, 1.18), thick), edge * mix(0.16, 0.74, thick) * mix(0.35, 1.0, hole));
      }`,
  }));
  const mesh = new T.Mesh(g, m);
  mesh.name = "waterfall";
  mesh.renderOrder = 2;
  return { mesh, ux, uz };
};

export const buildJets = (ctx: Ctx, w: Soup) => {
  const spouts: Spout[] = [], group = new T.Group(), y = WATER_LEVEL + 0.015;
  for (const [i, [x, z]] of [HUB_FOUNTAINS[2], HUB_FOUNTAINS[3]].entries()) {
    w.paint({ ...IRON, c: "#2b2a26", rough: 0.5 });
    w.sheet(Array.from({ length: 33 }, (_, j) => j / 32), Array.from({ length: 7 }, (_, j) => j / 6), (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI * 2, R = 0.92 + Math.cos(b) * 0.022; return [x + Math.sin(a) * R, y - 0.005 + Math.sin(b) * 0.022, z + Math.cos(a) * R]; }, { ring: true });
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * Math.PI * 2 + i * 0.1, [s, c] = [Math.sin(a), Math.cos(a)];
      w.turn([[0.02, 0], [0.018, 0.03], [0.012, 0.045], [0.001, 0.046]], [x + s * 0.92, y, z + c * 0.92], 6);
      spouts.push({ at: [x + s * 0.92, y + 0.045, z + c * 0.92], go: [-s * 0.72, 4.15, -c * 0.72], drops: ctx.low ? 14 : 30, fat: 0.0075 });
    }
    for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2 + 0.3, [s, c] = [Math.sin(a), Math.cos(a)]; spouts.push({ at: [x + s * 0.2, y + 0.03, z + c * 0.2], go: [s * 0.28, 4.95, c * 0.28], drops: ctx.low ? 16 : 38, fat: 0.009, wild: 0.04 }); }
  }
  const falls = curtain(), [fx, , fz] = FALLS.lip;
  for (const [d, h, n] of [[0.27, 1.08, 14], [0.64, 0.4, 18], [1.04, -0.22, 18], [1.45, WATER_LEVEL, 60]]) for (let j = 0; j < 7; j++) { const x = (j / 6 - 0.5) * 1.1; spouts.push({ at: [fx + falls.ux * d - falls.uz * x, h + 0.02, fz + falls.uz * d + falls.ux * x], go: [falls.ux * 0.45, 1.05, falls.uz * 0.45], drops: Math.ceil((n / 7) * (ctx.low ? 0.5 : 1)), fat: 0.008, wild: 0.5 }); }
  const drops = spray(spouts);
  drops.visible = !ctx.calm;
  group.add(falls.mesh, drops);
  return { group, stirs: [{ x: HUB_FOUNTAINS[2][0], z: HUB_FOUNTAINS[2][1], power: 0.09, tight: 13 }, { x: HUB_FOUNTAINS[3][0], z: HUB_FOUNTAINS[3][1], power: 0.09, tight: 13 }, { x: fx + falls.ux * 1.5, z: fz + falls.uz * 1.5, power: 0.13, tight: 11 }] };
};
