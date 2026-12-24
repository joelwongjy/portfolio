import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { TEXELS, type Herd, type Item } from "../../parts/people/herd";
import { BONES } from "../../parts/people/rig";
import { clamp, qbasis, qmix, qmul, qnorm, qrot } from "./maths";

// Whatever people were carrying or wearing, once it is no longer theirs. Real items of the crowd's own mesh are moved to a spare row, so nothing pops.
type Ground = { height: (x: number, z: number) => number; kerb: (x: number, z: number) => number };
export type Kind = "hat" | "shades" | "phone" | "cup" | "cone" | "popcorn" | "tote";
type Body = { kind: Kind; item: Item; index: number; row: number; bone: number; from: { person: number; row: number; lods: Item["lods"] }; x: number[]; q: Float64Array; v: number[]; w: number[]; size: number; mid: number[]; pts: number[][]; inv: number[]; asleep: number; age: number; hits: number; drag: number; bounce: number; grip: number };
const BASE = 393, STEP = 1 / 240, DIRS: number[][] = [];
for (let i = 0; i < 12; i++) DIRS.push([Math.cos((i * Math.PI) / 6), 0, Math.sin((i * Math.PI) / 6)]);
for (const y of [1, -1]) { DIRS.push([0, y, 0]); for (let i = 0; i < 4; i++) DIRS.push([Math.cos(i * 1.5708 + 0.785), y, Math.sin(i * 1.5708 + 0.785)]); }

export const bits = (herd: Herd, ground: Ground, few: boolean, heard: (kind: Kind | "pop" | "spill", force: number, x: number, z: number) => void) => {
  const group = new T.Group(), live: Body[] = [], free = Array.from({ length: few ? 8 : 16 }, (_, i) => BASE - i), hulls = new Map<number, { pts: number[][]; half: number[]; mid: number[] }>(), I = new Float64Array(12);
  group.name = "fall/bits"; group.userData.moves = true;
  const hull = (it: Item, index: number) => {
    const r = it.lods[0], known = hulls.get(r.start); if (known) return known;
    const g = herd.geometry, p = g.attributes.position.array, ix = g.index!.array, at = (index * TEXELS + 5) * 4, fit = herd.rows.subarray(at, at + 4), all: number[][] = [], seen = new Set<number>();
    for (let i = r.start / 4; i < r.start / 4 + r.count; i++) { const v = ix[i]; if (seen.has(v)) continue; seen.add(v); all.push([0, 1, 2].map((m) => (p[v * 4 + m] / 32767) * 2.2 * fit[3] + fit[m])); }
    const lo = [0, 1, 2].map((m) => Math.min(...all.map((v) => v[m]))), hi = [0, 1, 2].map((m) => Math.max(...all.map((v) => v[m]))), mid = lo.map((v, m) => (v + hi[m]) / 2), half = lo.map((v, m) => (hi[m] - v) / 2);
    const far = DIRS.map((d) => all.reduce((a, b) => (d[0] * b[0] + d[1] * b[1] + d[2] * b[2] > d[0] * a[0] + d[1] * a[1] + d[2] * a[2] ? b : a))), made = { pts: [...new Set(far)].map((v) => v.map((q, m) => q - mid[m])), half, mid };
    hulls.set(r.start, made); return made;
  };
  /** Takes item `index` off its person; `bone` is what carried it. */
  const toss = (kind: Kind, index: number, bone: number, v: number[], w: number[]) => {
    const row = free.pop(); if (row === undefined) return null;
    const item = herd.items[index], o = (item.row || herd.rows[index * TEXELS * 4] | 0) * BONES * 12 + bone * 12, j = herd.joints, size = Math.hypot(j[o], j[o + 4], j[o + 8]) || 1, h = hull(item, index), q = new Float64Array(4), s = 1 / size;
    qbasis(q, 0, j[o] * s, j[o + 4] * s, j[o + 8] * s, j[o + 1] * s, j[o + 5] * s, j[o + 9] * s, j[o + 2] * s, j[o + 6] * s, j[o + 10] * s); qnorm(q, 0);
    const x = [0, 1, 2].map((m) => j[o + m * 4] * h.mid[0] + j[o + m * 4 + 1] * h.mid[1] + j[o + m * 4 + 2] * h.mid[2] + j[o + m * 4 + 3]), [a, b, c] = h.half.map((q2) => Math.max(0.018, q2 * size));
    const body: Body = { kind, item, index, row, bone, from: { person: item.person, row: herd.rows[index * TEXELS * 4], lods: item.lods }, x, q, v: [...v], w: [...w], size, mid: h.mid, pts: h.pts.map((p) => p.map((n) => n * size)), inv: [3 / (b * b + c * c), 3 / (a * a + c * c), 3 / (a * a + b * b)], asleep: 0, age: 0, hits: 0, drag: kind === "hat" ? 1.1 : kind === "tote" ? 0.4 : 0.12, bounce: kind === "tote" || kind === "hat" ? 0.12 : 0.34, grip: kind === "tote" ? 0.9 : kind === "phone" ? 0.38 : 0.5 };
    if (x[1] - ground.height(x[0], x[2]) < 0.05) x[1] = ground.height(x[0], x[2]) + 0.05;
    item.person = row; herd.rows[index * TEXELS * 4] = row + 0.5; herd.who.needsUpdate = true; herd.seen[row] = herd.shade[row] = 0; item.lods = [item.lods[0], item.lods[0], item.lods[0]];
    live.push(body); draw(body);
    // the frame before the throw it was where its person held it
    (herd.past.image.data as Float32Array).set(herd.joints.subarray((row * BONES + bone) * 12, (row * BONES + bone) * 12 + 12), (row * BONES + bone) * 12);
    return body;
  };
  const M = new Float64Array(9), draw = (b: Body) => {
    const [x, y, z, w] = b.q, s = b.size, o = (b.row * BONES + b.bone) * 12, j = herd.joints;
    M[0] = 1 - 2 * (y * y + z * z); M[1] = 2 * (x * y - z * w); M[2] = 2 * (x * z + y * w); M[3] = 2 * (x * y + z * w); M[4] = 1 - 2 * (x * x + z * z); M[5] = 2 * (y * z - x * w); M[6] = 2 * (x * z - y * w); M[7] = 2 * (y * z + x * w); M[8] = 1 - 2 * (x * x + y * y);
    for (let r = 0; r < 3; r++) { for (let c = 0; c < 3; c++) j[o + r * 4 + c] = M[r * 3 + c] * s; j[o + r * 4 + 3] = b.x[r] - (M[r * 3] * b.mid[0] + M[r * 3 + 1] * b.mid[1] + M[r * 3 + 2] * b.mid[2]) * s; }
  };
  const turn = (b: Body, x: number, y: number, z: number) => { const c = [-b.q[0], -b.q[1], -b.q[2], b.q[3]]; qrot(I, 0, c, 0, x, y, z); qrot(I, 3, b.q, 0, I[0] * b.inv[0], I[1] * b.inv[1], I[2] * b.inv[2]); return [I[3], I[4], I[5]]; };
  const step = (b: Body) => {
    const { x, v, w } = b; v[1] -= 9.81 * STEP; const air = 1 - b.drag * STEP; v[0] *= air; v[1] *= air; v[2] *= air;
    let touching = 0;
    for (const p of b.pts) {
      qrot(I, 6, b.q, 0, p[0], p[1], p[2]); const rx = I[6], ry = I[7], rz = I[8], X = x[0] + rx, Z = x[2] + rz, deep = ground.height(X, Z) - x[1] - ry; if (deep <= 0) continue;
      let nx = 0, ny = 1, nz = 0; if (deep > 0.075) { const e = 0.08; nx = ground.kerb(X + e, Z) - ground.kerb(X - e, Z); nz = ground.kerb(X, Z + e) - ground.kerb(X, Z - e); const l = Math.hypot(nx, nz); if (l > 0.01 && ground.kerb(X, Z) < 0.02) { nx /= l; nz /= l; ny = 0; } else { nx = nz = 0; } }
      const kick = (a: number, c: number, d: number, vel: number, most: number, two = false) => { const tx = ry * d - rz * c, ty = rz * a - rx * d, tz = rx * c - ry * a, t = turn(b, tx, ty, tz), k = 1 + tx * t[0] + ty * t[1] + tz * t[2], n = clamp(vel / k, two ? -most : 0, most); v[0] += a * n; v[1] += c * n; v[2] += d * n; w[0] += t[0] * n; w[1] += t[1] * n; w[2] += t[2] * n; return n; };
      const at = () => [v[0] + w[1] * rz - w[2] * ry, v[1] + w[2] * rx - w[0] * rz, v[2] + w[0] * ry - w[1] * rx], u = at(), into = u[0] * nx + u[1] * ny + u[2] * nz; touching++;
      if (into < -0.5 && b.age > 0.05) { if (-into > 0.9 && b.hits < 7) { b.hits++; heard(b.kind, -into, x[0], x[2]); } }
      const n = kick(nx, ny, nz, Math.max(0, -into * (into < -0.45 ? 1 + b.bounce : 1)) + Math.min(0.5, Math.max(0, deep - 0.002) * 12) * (ny ? 1 : 2), 9), g = at(), gn = g[0] * nx + g[1] * ny + g[2] * nz, sx = g[0] - gn * nx, sy = g[1] - gn * ny, sz = g[2] - gn * nz, sl = Math.hypot(sx, sy, sz); if (sl > 1e-3) kick(-sx / sl, -sy / sl, -sz / sl, sl, n * b.grip + 0.002);
    }
    if (touching) { const f = 1 - (b.kind === "tote" ? 9 : 1.6) * STEP; w[0] *= f; w[1] *= f; w[2] *= f; }
    const sp = Math.hypot(w[0], w[1], w[2]); if (sp > 34) for (let m = 0; m < 3; m++) w[m] *= 34 / sp;
    for (let m = 0; m < 3; m++) x[m] += v[m] * STEP;
    const d = [w[0] * STEP * 0.5, w[1] * STEP * 0.5, w[2] * STEP * 0.5, 0]; qmul(I, 0, d, 0, b.q, 0); for (let m = 0; m < 4; m++) b.q[m] += I[m]; qnorm(b.q, 0);
    return touching;
  };

  // ---- crumbs of popcorn
  const N = few ? 130 : 320, ball = new T.IcosahedronGeometry(1, 0), lump = (x: number, y: number, z: number, s: number) => ball.clone().scale(s, s * 0.9, s).translate(x, y, z), puffed = mergeGeometries([lump(0, 0, 0, 0.0062), lump(0.006, 0.002, 0.001, 0.0052), lump(-0.004, 0.003, 0.005, 0.0055), lump(-0.002, -0.001, -0.006, 0.0048)])!;
  { const p = puffed.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getY(i), p.getZ(i)) / 0.0115, k = clamp(r, 0, 1); c.set([0.93 * k + 0.62 * (1 - k), 0.87 * k + 0.4 * (1 - k), 0.68 * k + 0.12 * (1 - k)], i * 3); } puffed.setAttribute("color", new T.BufferAttribute(c, 3)); }
  const corn = new T.InstancedMesh(puffed, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), N); corn.name = "fall/popcorn"; corn.frustumCulled = false; corn.castShadow = false; corn.receiveShadow = true; corn.count = 0; group.add(corn);
  // ---- drops of lemonade: pale, and too dull once spilt to mirror anything red
  const DROPS = few ? 24 : 48, wet = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), new T.MeshStandardMaterial({ color: "#e9d88f", roughness: 0.12, transparent: true, opacity: 0.6 }), DROPS); wet.name = "fall/drops"; wet.frustumCulled = false; wet.count = 0; group.add(wet);
  type Grain = { x: number; y: number; z: number; vx: number; vy: number; vz: number; a: number; b: number; c: number; s: number; on: boolean; done: boolean };
  const grain = (): Grain => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, c: 0, s: 0, on: false, done: true }), corns = Array.from({ length: N }, grain), drops = Array.from({ length: DROPS }, grain); let turnC = 0, turnD = 0, moving = 0;
  const m4 = new T.Matrix4(), q4 = new T.Quaternion(), e4 = new T.Euler(), v4 = new T.Vector3(), s4 = new T.Vector3(), none = new T.Matrix4().makeScale(0, 0, 0);
  // ---- stains
  const blot = (seed: number) => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; g.fillStyle = "#000"; g.fillRect(0, 0, 128, 128); g.filter = "blur(1.6px)"; g.fillStyle = "#fff"; g.beginPath(); for (let i = 0; i <= 80; i++) { const a = (i / 80) * 6.2832, r = 37 + 9 * Math.sin(a * 2 + seed) + 6 * Math.sin(a * 3 + seed * 2.3) + 3 * Math.sin(a * 7 + seed * 5); g.lineTo(64 + Math.cos(a) * r * 1.15, 64 + Math.sin(a) * r * 0.9); } g.fill(); for (let i = 0; i < 13; i++) { const a = i * 2.4 + seed, r = 47 + ((i * 37) % 13); g.beginPath(); g.arc(64 + Math.cos(a) * r, 64 + Math.sin(a) * r, 1 + ((i * 5) % 4) * 0.8, 0, 7); g.fill(); } return new T.CanvasTexture(c); };
  const flat = new T.PlaneGeometry(1, 1, 6, 6).rotateX(-Math.PI / 2), stains = [0, 1, 2, 3].map((i) => { const m = new T.Mesh(flat.clone(), new T.MeshStandardMaterial({ alphaMap: blot(i * 1.9 + 0.4), color: i < 3 ? "#cdbf86" : "#e9dfca", roughness: i < 3 ? 0.55 : 0.35, envMapIntensity: i < 3 ? 0.35 : 1, transparent: true, opacity: i < 3 ? 0.34 : 0.96, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 })); m.name = "fall/stain"; m.receiveShadow = true; m.visible = false; m.frustumCulled = false; group.add(m); return { m, t: 0, size: 0.4 }; });
  let turnS = 0;
  const stain = (x: number, z: number, cream: boolean, size: number) => { const s = cream ? stains[3] : stains[(turnS = (turnS + 1) % 3)], p = s.m.geometry.attributes.position as T.BufferAttribute, a = x * 9; for (let i = 0; i < 49; i++) { const u = ((i % 7) / 6 - 0.5) * size, v = (Math.floor(i / 7) / 6 - 0.5) * size, X = x + u * Math.cos(a) - v * Math.sin(a), Z = z + u * Math.sin(a) + v * Math.cos(a); p.setXYZ(i, X - x, ground.height(X, Z) - ground.height(x, z), Z - z); } p.needsUpdate = true; s.m.position.set(x, ground.height(x, z) + 0.004, z); s.m.visible = true; s.t = 0; s.size = size; };
  // ---- a breath of dust where somebody lands
  const PUFFS = few ? 10 : 24, dusty = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: "varying vec2 v; varying float k; void main() { v = uv * 2. - 1.; vec4 p = modelViewMatrix * instanceMatrix * vec4(0., 0., 0., 1.); float s = length(instanceMatrix[0].xyz); k = instanceMatrix[1].y; p.xy += position.xy * s; gl_Position = projectionMatrix * p; }", fragmentShader: "varying vec2 v; varying float k; void main() { float r = dot(v, v); if (r > 1.) discard; float a = (1. - r); gl_FragColor = vec4(vec3(.42, .38, .33), a * a * k); }" }), PUFFS); dusty.name = "fall/dust"; dusty.frustumCulled = false; dusty.renderOrder = 7; dusty.count = 0; group.add(dusty);
  const puffs = Array.from({ length: PUFFS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vz: 0, t: 9, s: 0.2 })); let turnP = 0;

  let feast: { x: number; z: number } | null = null;
  const spill = (kind: Kind, x: number, y: number, z: number, vx: number, vy: number, vz: number, n: number) => {
    const list = kind === "popcorn" ? corns : drops; moving = 1;
    for (let i = 0; i < n; i++) { const g = kind === "popcorn" ? list[(turnC = (turnC + 1) % N)] : list[(turnD = (turnD + 1) % DROPS)], r = Math.random; Object.assign(g, { x: x + (r() - 0.5) * 0.07, y: y + (r() - 0.5) * 0.08, z: z + (r() - 0.5) * 0.07, vx: vx * (0.45 + r() * 0.7) + (r() - 0.5) * 2, vy: vy * (0.5 + r() * 0.8) + r() * 0.7, vz: vz * (0.45 + r() * 0.7) + (r() - 0.5) * 2, a: r() * 6, b: r() * 6, c: r() * 6, s: kind === "popcorn" ? 1.1 + r() * 0.8 : 0.004 + r() * 0.009, on: true, done: false }); }
  };
  /** Back to whoever lost it. */
  const back = (b: Body) => { b.item.person = b.from.person; b.item.lods = b.from.lods; herd.rows[b.index * TEXELS * 4] = b.from.row; herd.seen[b.row] = herd.shade[b.row] = -1; herd.who.needsUpdate = true; free.push(b.row); live.splice(live.indexOf(b), 1); };
  /** Held in a hand at (x, y, z), and `u` of the way to where it belongs on person `row`. */
  const carry = (b: Body, row: number, x: number, y: number, z: number, u: number) => {
    const j = herd.joints, o = (row * BONES + b.bone) * 12, s = 1 / (Math.hypot(j[o], j[o + 4], j[o + 8]) || 1), q = new Float64Array(4); qbasis(q, 0, j[o] * s, j[o + 4] * s, j[o + 8] * s, j[o + 1] * s, j[o + 5] * s, j[o + 9] * s, j[o + 2] * s, j[o + 6] * s, j[o + 10] * s); qnorm(q, 0);
    b.asleep = 9; b.v = [0, 0, 0]; b.w = [0, 0, 0]; b.age = 9; const at = [x, y, z]; for (let m = 0; m < 3; m++) { const home = j[o + m * 4] * b.mid[0] + j[o + m * 4 + 1] * b.mid[1] + j[o + m * 4 + 2] * b.mid[2] + j[o + m * 4 + 3], to = at[m] + (home - at[m]) * u; b.x[m] += (to - b.x[m]) * (u > 0 ? 1 : 0.4); }
    qmix(b.q, 0, b.q, 0, q, 0, u); draw(b);
  };
  return {
    group, live, toss, spill, stain, back, carry,
    get feast() { return feast; }, set feast(v) { feast = v; },
    dust(x: number, y: number, z: number, hard: number) { for (let i = 0; i < 4; i++) { const p = puffs[(turnP = (turnP + 1) % PUFFS)], a = Math.random() * 6.28; Object.assign(p, { x: x + Math.cos(a) * 0.12, y: y + 0.04, z: z + Math.sin(a) * 0.12, vx: Math.cos(a) * (0.4 + hard * 0.18), vz: Math.sin(a) * (0.4 + hard * 0.18), t: 0, s: 0.16 + 0.1 * Math.random() + hard * 0.02 }); } },
    update(dt: number, s: { x: number; z: number; heading: number; speed: number; vx: number; vz: number }) {
      if (dt <= 0) return;
      for (const b of live) {
        b.age += dt; const dx = b.x[0] - s.x, dz = b.x[2] - s.z;
        if (Math.abs(dx) < 1 && Math.abs(dz) < 1 && Math.abs(s.speed) > 1 && b.age > 0.35) { const c = Math.cos(s.heading), n = Math.sin(s.heading), side = c * dx - n * dz, fore = -n * dx - c * dz; if (Math.abs(side) < 0.34 && Math.abs(fore) < 0.72 && b.x[1] - ground.height(b.x[0], b.x[2]) < 0.45) { const o = Math.sign(side) || 1; b.asleep = 0; b.v = [s.vx * 0.9 + c * o * 1.6, 0.9 + Math.random(), s.vz * 0.9 - n * o * 1.6]; b.w = [6, 5 * o, 4]; heard(b.kind, 2.5, b.x[0], b.x[2]); b.x[0] += c * o * 0.12; b.x[2] -= n * o * 0.12; } }
        if (b.asleep < 0.4) { let t = 0; for (let k = Math.max(1, Math.round(dt / STEP)); k > 0; k--) t += step(b); const e = Math.hypot(...b.v) + Math.hypot(...b.w) * 0.05; b.asleep = t && e < 0.14 ? b.asleep + dt : 0; if (b.age > 7) b.asleep += t ? dt * 0.2 : 0; }
        draw(b);
      }
      if (live.length) herd.pose.needsUpdate = true;
      if (moving) {
        moving = 0;
        const run = (list: Grain[], mesh: T.InstancedMesh, liquid: boolean) => {
          list.forEach((g, i) => {
            if (g.on) {
              g.vy -= 9.81 * dt; g.vx *= 1 - (liquid ? 0.4 : 1.7) * dt; g.vz *= 1 - (liquid ? 0.4 : 1.7) * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; g.a += dt * 9 * (Math.abs(g.vx) + 0.4); g.b += dt * 7 * Math.abs(g.vz);
              const y = ground.height(g.x, g.z) + (liquid ? 0 : 0.0065 * g.s); if (g.y < y) { if (liquid) g.on = false; else { g.y = y; if (g.vy < -0.5) { g.vy *= -0.34; g.vx *= 0.55; g.vz *= 0.55; } else { g.vy = 0; const f = Math.exp(-dt * 9); g.vx *= f; g.vz *= f; if (Math.hypot(g.vx, g.vz) < 0.04) { g.on = false; g.done = true; } } } }
              moving = 1;
            }
            mesh.setMatrixAt(i, g.on || (!liquid && g.done && g.s) ? m4.compose(v4.set(g.x, g.y, g.z), q4.setFromEuler(e4.set(g.a, g.b, g.c)), liquid ? s4.set(g.s, g.s * (1 + Math.min(2, Math.abs(g.vy) * 0.3)), g.s) : s4.setScalar(g.s)) : none);
          }); mesh.count = list.length; mesh.instanceMatrix.needsUpdate = true;
        };
        run(corns, corn, false); run(drops, wet, true);
      }
      for (const q of stains) if (q.m.visible && q.t < 3) { q.t += dt; const k = 1 - Math.exp(-q.t * 2.6); q.m.scale.set(0.25 + 0.75 * k, 1, 0.25 + 0.75 * k); }
      let any = 0; puffs.forEach((p, i) => { if (p.t < 0.9) { any = 1; p.t += dt; const f = Math.exp(-dt * 3.4); p.vx *= f; p.vz *= f; p.x += p.vx * dt; p.z += p.vz * dt; p.y += dt * 0.13; const u = p.t / 0.9, size = p.s * (1 + u * 2.2); m4.makeScale(size, Math.max(0, 0.26 * Math.max(0, 1 - u) ** 1.5 * Math.min(1, u * 12)), size).setPosition(p.x, p.y + size * 0.2, p.z); dusty.setMatrixAt(i, m4); } else dusty.setMatrixAt(i, none); });
      if (any || dusty.count) { dusty.count = any ? PUFFS : 0; dusty.instanceMatrix.needsUpdate = true; }
    },
    reset() {
      for (const b of [...live]) back(b);
      live.length = 0; herd.who.needsUpdate = true; feast = null; for (const g of [...corns, ...drops]) Object.assign(g, { on: false, s: 0 }); corn.count = wet.count = 0; for (const s of stains) s.m.visible = false; for (const p of puffs) p.t = 9; moving = 0;
    },
  };
};
export type Bits = ReturnType<typeof bits>;
