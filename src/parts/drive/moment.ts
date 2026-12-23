import * as T from "three";

import { FLOOR } from "../../core/castle-plan";
import { random } from "../../core/tools";
import type { Ctx } from "../../core/types";

type V = [number, number, number];
type Rope = { a: V; b: V; sag: number; late?: boolean };
const ROPES: Rope[] = [
  { a: [-4.6, 6.1, -252.7], b: [-6.62, 5.4, -266.78], sag: 1 }, { a: [3.7, 6.1, -252.7], b: [1.72, 5.4, -266.27], sag: 1 }, { a: [-6.62, 5.4, -266.78], b: [1.72, 5.4, -266.27], sag: 0.7 },
  { a: [-0.2, 6.3, -252.7], b: [-6.62, 5.4, -266.78], sag: 1.05, late: true }, { a: [-0.2, 6.3, -252.7], b: [1.72, 5.4, -266.27], sag: 1.05, late: true },
];
const LANTERNS: V[] = [[-1.62, 2.75, -243.65], [1.42, 2.75, -243.65], [-1.62, 2.75, -246.3], [1.42, 2.75, -246.3], [-0.1, 3.75, -245.4]];
const PAPER = ["#9c2d28", "#e4b95e", "#27406b", "#4d7043", "#efe4cb"];
const step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

const halo = () => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  for (const [at, v] of [[0, 1], [0.12, 0.5], [0.35, 0.16], [0.7, 0.03], [1, 0]]) r.addColorStop(at, `rgba(255,255,255,${v})`);
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(c);
};

export const makeMoment = (ctx: Ctx) => {
  const group = new T.Group(), r = random(1905), uTime = { value: 0 }, uOpen = { value: 0 }, uLate = { value: 0 }, uFall = { value: 0 };
  const wire: number[] = [], at: number[] = [], hang: number[] = [], sway: number[] = [], tint: number[] = [], index: number[] = [], bulbs: { p: V; order: number; late: boolean }[] = [];
  const colour = new T.Color();
  for (const { a, b, sag, late = false } of ROPES) {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(long / 0.32), ux = (b[0] - a[0]) / long, uz = (b[2] - a[2]) / long;
    const on = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    for (let i = 0; i < n; i++) {
      wire.push(...on(i / n), ...on((i + 1) / n));
      const p = on((i + 0.5) / n), order = (i + 0.5) / n;
      if (i % 2) { bulbs.push({ p: [p[0], p[1] - 0.06, p[2]], order, late }); continue; }
      const base = at.length / 3, seed = r() * 6.28;
      colour.set(PAPER[(i / 2) % PAPER.length]);
      for (const [x, y] of [[-0.16, 0], [0.16, 0], [-0.1, -0.2], [0.1, -0.2], [0, -0.42]]) {
        at.push(p[0] + ux * x, p[1] + y, p[2] + uz * x);
        hang.push(...p);
        sway.push(order, seed, -y / 0.42, late ? 1 : 0);
        tint.push(colour.r, colour.g, colour.b);
      }
      index.push(...[0, 2, 1, 1, 2, 3, 2, 4, 3].map((k) => base + k));
    }
  }
  const lines = new T.BufferGeometry();
  lines.setAttribute("position", new T.Float32BufferAttribute(wire, 3));
  const cord = new T.LineSegments(lines, new T.LineBasicMaterial({ color: "#2a241e", fog: false }));

  const cut = new T.BufferGeometry();
  for (const [name, data, size] of [["position", at, 3], ["aHang", hang, 3], ["aSway", sway, 4], ["color", tint, 3]] as const) cut.setAttribute(name, new T.Float32BufferAttribute(data, size));
  cut.setIndex(index);
  cut.computeVertexNormals();
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.85 });
  cloth.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime, uOpen, uLate });
    s.vertexShader = `uniform float uTime, uOpen, uLate; attribute vec3 aHang; attribute vec4 aSway;\n${s.vertexShader}`.replace("#include <begin_vertex>", `
      float loose = smoothstep(aSway.x * 0.8, aSway.x * 0.8 + 0.2, mix(uOpen, uLate, aSway.w));
      vec3 transformed = aHang + (position - aHang) * vec3(1.0, max(0.04, loose), 1.0);
      transformed += objectNormal * sin(uTime * 2.3 + aSway.y + aSway.z * 1.7) * 0.075 * aSway.z * loose;`);
  };
  const flags = new T.Mesh(cut, cloth);
  flags.receiveShadow = true;

  const glass = new T.InstancedMesh(new T.IcosahedronGeometry(0.038, 1), new T.MeshBasicMaterial({ fog: false }), bulbs.length), m = new T.Matrix4();
  bulbs.forEach(({ p }, i) => { glass.setMatrixAt(i, m.makeTranslation(...p)); glass.setColorAt(i, colour.set("#c9bda0")); });
  const dots = (list: V[], size: number) => {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(list.flat(), 3));
    g.setAttribute("color", new T.Float32BufferAttribute(new Float32Array(list.length * 3), 3));
    return new T.Points(g, new T.PointsMaterial({ size, map: soft, vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
  };
  const soft = halo(), glow = dots(bulbs.map((b) => b.p), 0.75), lamps = dots(LANTERNS, 2.4);

  const COUNT = ctx.low ? 160 : 320, bits: number[] = [], corner: number[] = [], seeds: number[] = [], inks: number[] = [], faces: number[] = [];
  for (let i = 0; i < COUNT; i++) {
    const p = [-8 + r() * 13, 8.5 + r() * 9, -267 + r() * 13.5], s = [r(), r(), r()];
    colour.set(PAPER[i % PAPER.length]);
    for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { bits.push(...p); corner.push(x * 0.026, y * 0.04); seeds.push(...s); inks.push(colour.r, colour.g, colour.b); }
    faces.push(...[0, 1, 2, 0, 2, 3].map((k) => i * 4 + k));
  }
  const shower = new T.BufferGeometry();
  for (const [name, data, size] of [["position", bits, 3], ["aCorner", corner, 2], ["aSeed", seeds, 3], ["color", inks, 3]] as const) shower.setAttribute(name, new T.Float32BufferAttribute(data, size));
  shower.setIndex(faces);
  const paper = new T.Mesh(shower, new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { uFall },
    vertexShader: `uniform float uFall; attribute vec2 aCorner; attribute vec3 aSeed; attribute vec3 color; varying vec3 vInk;
      void main() {
        float drop = uFall * (0.75 + aSeed.x * 0.5), y = position.y - drop, land = step(y, ${(FLOOR + 0.02).toFixed(2)}), t = min(drop, position.y) * 1.6 + aSeed.y * 6.28;
        float a = mix(t * 2.4 * (0.6 + aSeed.z), 1.5708, land), b = aSeed.z * 6.28 + mix(t * 0.7, 0.0, land);
        vec3 c = vec3(aCorner.x, aCorner.y * cos(a), aCorner.y * sin(a));
        c.xz = mat2(cos(b), -sin(b), sin(b), cos(b)) * c.xz;
        vec3 p = vec3(position.x + sin(t) * 0.35, max(y, ${(FLOOR + 0.02).toFixed(2)} + aSeed.x * 0.01), position.z + cos(t * 0.8) * 0.35) + c * step(0.001, uFall);
        vInk = color * (0.75 + 0.35 * abs(cos(a)));
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: `varying vec3 vInk; void main() { gl_FragColor = vec4(vInk, 1.0); }`,
  }));
  const HALL = { x0: -1.88, x1: 1.68, z0: -241.3, z1: -252.4, spring: 2.75, crown: 4.67 }, mid = (HALL.x0 + HALL.x1) / 2, half = (HALL.x1 - HALL.x0) / 2, y0 = FLOOR + 0.012;
  const round = [...Array.from({ length: 9 }, (_, i) => [HALL.x0 + (i / 8) * half * 2, y0]), ...Array.from({ length: 7 }, (_, i) => [HALL.x1, y0 + ((i + 1) / 7) * (HALL.spring - y0)]), ...Array.from({ length: 16 }, (_, i) => [mid + Math.cos(((i + 1) / 16) * Math.PI) * half, HALL.spring + Math.sin(((i + 1) / 16) * Math.PI) * (HALL.crown - HALL.spring)]), ...Array.from({ length: 7 }, (_, i) => [HALL.x0, HALL.spring - ((i + 1) / 7) * (HALL.spring - y0)])];
  const skin: number[] = [], skins: number[] = [], ROWS = 30;
  for (let j = 0; j <= ROWS; j++) for (const [i, [x, y]] of round.entries()) {
    skin.push(x, y, HALL.z0 + (HALL.z1 - HALL.z0) * (j / ROWS));
    if (j < ROWS && i < round.length - 1 && (j / ROWS < 0.72 || i < 8)) { const a = j * round.length + i, b = a + round.length; skins.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const lining = new T.BufferGeometry();
  lining.setAttribute("position", new T.Float32BufferAttribute(skin, 3));
  lining.setIndex(skins);
  const uGlow = { value: 0 };
  const shine = new T.Mesh(lining, new T.ShaderMaterial({
    side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.DstColorFactor, blendDst: T.OneFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    uniforms: { uGlow, uLamps: { value: LANTERNS.map((p) => new T.Vector3(...p)) } },
    vertexShader: "varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `uniform float uGlow; uniform vec3 uLamps[5]; varying vec3 vP;
      void main() {
        float lit = 0.0;
        for (int i = 0; i < 5; i++) { vec3 d = uLamps[i] - vP; lit += (i == 4 ? 1.5 : 1.0) / (0.55 + dot(d, d)); }
        lit *= smoothstep(-241.3, -243.0, vP.z) * smoothstep(-252.4, -248.6, vP.z);
        gl_FragColor = vec4(vec3(1.0, 0.56, 0.24) * lit * uGlow, 0.0);
      }`,
  }));
  shine.renderOrder = -2;
  for (const o of [cord, flags, glass, glow, lamps, paper, shine]) { o.frustumCulled = false; group.add(o); }

  let since: number | null = null, late: number | null = null, inside = 0, last = -1, warm = 0;
  const paint = (a: number, b: number, l: number) => {
    const c = glow.geometry.getAttribute("color") as T.BufferAttribute, d = lamps.geometry.getAttribute("color") as T.BufferAttribute;
    bulbs.forEach((q, i) => {
      const v = step(q.order * 0.85, q.order * 0.85 + 0.12, q.late ? b : a);
      glass.setColorAt(i, colour.setRGB(0.58 + v * 3.4, 0.5 + v * 2, 0.36 + v * 0.75));
      c.setXYZ(i, v * 0.62, v * 0.36, v * 0.13);
    });
    LANTERNS.forEach((_, i) => { const v = Math.min(1, Math.max(0, l * 2.2 - Math.floor(i / 2) * 0.6)); d.setXYZ(i, v * 0.85, v * 0.46, v * 0.16); });
    glass.instanceColor!.needsUpdate = c.needsUpdate = d.needsUpdate = true;
  };
  const run = (from: number | null, long: number) => (from === null ? 0 : Math.min(1, Math.max(0, (ctx.time - from) / long)));
  return {
    group,
    start(grand: boolean, already = false) {
      since ??= already ? -99 : ctx.time + 1.2;
      if (grand) late ??= already ? -99 : ctx.time + (ctx.calm ? 1.2 : 3.2);
      if (grand && !already && !ctx.calm) warm = ctx.time + 2;
    },
    update(dt: number, within: number) {
      group.visible = ctx.time < 0.2 || ctx.camera.position.z < -196;
      if (!group.visible) return;
      if (!ctx.calm) uTime.value += dt;
      const long = ctx.calm ? 0.01 : 5, a = run(since, long), b = run(late, long);
      uOpen.value = a;
      uLate.value = b;
      inside += (Math.max(within, since !== null && ctx.time > since ? 0.45 : 0) - inside) * Math.min(1, dt * 1.6);
      uGlow.value = (3 + 13 * inside) * (ctx.calm ? 1 : 0.96 + 0.04 * Math.sin(ctx.time * 7) * Math.sin(ctx.time * 3.1));
      if (warm && ctx.time > warm) uFall.value = ctx.time - warm;
      const now = a + b * 3 + Math.round(inside * 60) * 10;
      if (now === last) return;
      last = now;
      paint(a, b, inside);
    },
  };
};
