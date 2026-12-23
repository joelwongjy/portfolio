import * as T from "three";

import { cave, LAMPS } from "../../core/cave";
import type { V } from "./path";

export type Q = [number, number];
export type Look = { c: string; rough?: number; mode?: number; glow?: number };
export const M = { plain: 0, panel: 1, floor: 2, louvre: 3, print: 4, chase: 5, swirl: 6, streak: 7, void: 8, brushed: 9, rail: 10, strobe: 11, screen: 12, bands: 13, panels: 14, galaxy: 15, nebula: 16, comets: 17, dome: 18 };
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export type Lamp = { p: V; c: V; r: number; beat?: number };
type Block = [V, V];

const SIZE = 14;
export class Kit {
  lamps: Lamp[] = [];
  blocks: Block[] = [];
  cell = 0.8;
  private data = new Float32Array(1 << 18);
  private n = 0;
  private ids = new Uint32Array(1 << 15);
  private m = 0;
  private tint = new T.Color();
  private look: Look = { c: "#fff" };
  private place: T.Matrix4 | null = null;
  private v = new T.Vector3();
  constructor(public ambient: V = [0, 0, 0]) {}
  use(look: Look) { this.look = look; this.tint.set(look.c); return this; }
  private laid(p: V): V { return this.place ? (this.v.set(...p).applyMatrix4(this.place).toArray() as V) : p; }
  lamp(p: V, c: V, r: number, beat?: number) { this.lamps.push({ p: this.laid(p), c, r, beat }); return this; }
  block(a: V, b: V) { this.blocks.push([this.laid(a), this.laid(b)]); return this; }
  at(m: T.Matrix4 | null, draw: () => void) { const was = this.place; this.place = m && was ? was.clone().multiply(m) : m ?? was; draw(); this.place = was; }
  put(x: number, y: number, z: number, turn: number, draw: () => void, tip = 0, roll = 0) { this.at(new T.Matrix4().makeRotationFromEuler(new T.Euler(tip, turn, roll, "YXZ")).setPosition(x, y, z), draw); }
  private grow() {
    if ((this.n + 4) * SIZE > this.data.length) { const d = new Float32Array(this.data.length * 2); d.set(this.data); this.data = d; }
    if (this.m + 6 > this.ids.length) { const d = new Uint32Array(this.ids.length * 2); d.set(this.ids); this.ids = d; }
  }
  private vert(p: V, n: V, u: number, w: number) {
    const { rough = 0.6, mode = 0, glow = 0 } = this.look, o = this.n * SIZE, d = this.data;
    if (this.place) { this.v.set(...p).applyMatrix4(this.place); d[o] = this.v.x; d[o + 1] = this.v.y; d[o + 2] = this.v.z; this.v.set(...n).transformDirection(this.place); d[o + 3] = this.v.x; d[o + 4] = this.v.y; d[o + 5] = this.v.z; }
    else { d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = n[0]; d[o + 4] = n[1]; d[o + 5] = n[2]; }
    d[o + 6] = this.tint.r; d[o + 7] = this.tint.g; d[o + 8] = this.tint.b; d[o + 9] = rough; d[o + 10] = mode; d[o + 11] = glow; d[o + 12] = u; d[o + 13] = w;
    return this.n++;
  }
  one(p: [V, V, V, V], uv: [Q, Q, Q, Q], n: V | [V, V, V, V]) {
    this.grow();
    const many = Array.isArray(n[0]), i = p.map((q, k) => this.vert(q, (many ? (n as V[])[k] : n) as V, uv[k][0], uv[k][1]))[0];
    this.ids.set([i, i + 1, i + 2, i, i + 2, i + 3], this.m); this.m += 6;
  }
  quad(a: V, b: V, c: V, d: V, o: { eye?: V; uv?: [Q, Q, Q, Q]; cell?: number; ns?: [V, V, V, V] } = {}) {
    let n = unit(cross(sub(b, a), sub(d, a)));
    if (Math.hypot(...n) < 0.5) n = unit(cross(sub(c, b), sub(a, b)));
    if (Math.hypot(...n) < 0.5) n = unit(cross(sub(c, a), sub(d, a)));
    if (o.eye && dot(n, sub(o.eye, a)) < 0) n = [-n[0], -n[1], -n[2]];
    const w = Math.max(Math.hypot(...sub(b, a)), Math.hypot(...sub(c, d))), h = Math.max(Math.hypot(...sub(d, a)), Math.hypot(...sub(c, b))), cell = o.cell ?? this.cell, nu = Math.max(1, Math.ceil(w / cell)), nv = Math.max(1, Math.ceil(h / cell));
    const uv = o.uv ?? [[0, 0], [w, 0], [w, h], [0, h]];
    if (nu * nv === 1) return this.one([a, b, c, d], uv, o.ns ?? n);
    const on = (s: number, t: number): V => lerp(lerp(a, b, s), lerp(d, c, s), t), at = (s: number, t: number): Q => [0, 1].map((k) => (uv[0][k] * (1 - s) + uv[1][k] * s) * (1 - t) + (uv[3][k] * (1 - s) + uv[2][k] * s) * t) as Q;
    const nn = (s: number, t: number): V => (o.ns ? unit(lerp(lerp(o.ns[0], o.ns[1], s), lerp(o.ns[3], o.ns[2], s), t)) : n);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const [s, t, e, f] = [i / nu, j / nv, (i + 1) / nu, (j + 1) / nv]; this.one([on(s, t), on(e, t), on(e, f), on(s, f)], [at(s, t), at(e, t), at(e, f), at(s, f)], o.ns ? [nn(s, t), nn(e, t), nn(e, f), nn(s, f)] : n); }
  }
  plate(p: V[], eye?: V, uv?: Q[]) {
    const n0 = unit(cross(sub(p[1], p[0]), sub(p[p.length - 1], p[0]))), n: V = eye && dot(n0, sub(eye, p[0])) < 0 ? [-n0[0], -n0[1], -n0[2]] : n0, x = unit(sub(p[1], p[0])), y = cross(n, x);
    const at = (q: V, i: number): Q => uv?.[i] ?? [dot(sub(q, p[0]), x), dot(sub(q, p[0]), y)];
    for (let i = 1; i < p.length - 1; i += 2) { const k = Math.min(i + 2, p.length - 1); this.one([p[0], p[i], p[i + 1], p[k]], [at(p[0], 0), at(p[i], i), at(p[i + 1], i + 1), at(p[k], k)], n); }
  }
  floor(p: Q[], y: number | ((x: number, z: number) => number), down = false) {
    const h = (x: number, z: number) => (typeof y === "function" ? y(x, z) : y), cell = this.cell, xs = p.map((q) => q[0]), zs = p.map((q) => q[1]);
    const cut = (poly: Q[], axis: 0 | 1, v: number, side: number) => { const out: Q[] = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], s = (a[axis] - v) * side, t = (b[axis] - v) * side; if (s >= 0) out.push(a); if (s * t < 0) { const k = s / (s - t); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); } }); return out; };
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), nx = Math.ceil((x1 - x0) / cell), nz = Math.ceil((z1 - z0) / cell);
    for (let i = 0; i < nx; i++) {
      const strip = cut(cut(p, 0, x0 + ((x1 - x0) * i) / nx, 1), 0, x0 + ((x1 - x0) * (i + 1)) / nx, -1);
      if (strip.length > 2) for (let j = 0; j < nz; j++) { const c = cut(cut(strip, 1, z0 + ((z1 - z0) * j) / nz, 1), 1, z0 + ((z1 - z0) * (j + 1)) / nz, -1); if (c.length > 2) this.plate(c.map(([x, z]): V => [x, h(x, z), z]), [c[0][0], h(...c[0]) + (down ? -9 : 9), c[0][1]], c); }
    }
  }
  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, cell?: number) {
    const o = { cell }, f = (a: V, b: V, c: V, d: V) => this.quad(a, b, c, d, o);
    f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    f([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); f([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  }
  pod(x: number, y: number, z: number, w: number, h: number, d: number, b: number) {
    const [X, Y, Z] = [w / 2, h / 2, d / 2], ring = (k: number, s: number): V[] => [[X - k, -Y], [X, -Y + k], [X, Y - k], [X - k, Y], [-X + k, Y], [-X, Y - k], [-X, -Y + k], [-X + k, -Y]].map(([u, v]) => [x + u * (1 - s), y + v * (1 - s), 0]);
    const rows: [number, number][] = [[-Z, Math.min(0.9, b / Math.min(X, Y))], [-Z + b, 0], [Z - b, 0], [Z, Math.min(0.9, b / Math.min(X, Y))]], mid: V = [x, y, z];
    const out = (a: V, c: V, e: V, f: V) => { const m = lerp(lerp(a, c, 0.5), lerp(e, f, 0.5), 0.5); this.quad(a, c, e, f, { eye: add(m, sub(m, mid), 2) }); };
    rows.forEach(([q, s], i) => { if (!i) return; const [a, c] = [ring(b, rows[i - 1][1]), ring(b, s)]; for (let k = 0; k < 8; k++) { const j = (k + 1) % 8, p = (r: V[], t: number, e: number): V => [r[t][0], r[t][1], z + e]; out(p(a, k, rows[i - 1][0]), p(a, j, rows[i - 1][0]), p(c, j, q), p(c, k, q)); } });
    for (const i of [0, 3]) { const r = ring(b, rows[i][1]).map((p): V => [p[0], p[1], z + rows[i][0]]); this.plate(r, [x, y, z + rows[i][0] * 9]); }
  }
  bar(a: V, b: V, w: number, h = w, up: V = [0, 1, 0]) {
    const d = unit(sub(b, a)), s = unit(Math.abs(dot(d, up)) > 0.97 ? cross(d, [0.3, 0, 1]) : cross(d, up)), t = cross(s, d), at = (p: V, i: number, j: number): V => add(add(p, s, (i * w) / 2), t, (j * h) / 2), ring = (p: V) => [at(p, -1, -1), at(p, 1, -1), at(p, 1, 1), at(p, -1, 1)], [r, q] = [ring(a), ring(b)], m = lerp(a, b, 0.5);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, c = lerp(lerp(r[i], r[j], 0.5), lerp(q[i], q[j], 0.5), 0.5); this.quad(r[i], q[i], q[j], r[j], { eye: add(c, sub(c, m), 3) }); }
    this.plate(r, add(a, d, -3)); this.plate(q, add(b, d, 3));
  }
  pipe(line: V[], r: number, sides = 8, uv?: (i: number, k: number) => Q) {
    const dir = line.map((_, i) => unit(sub(line[Math.min(i + 1, line.length - 1)], line[Math.max(0, i - 1)])));
    let side = unit(Math.abs(dir[0][1]) > 0.95 ? cross(dir[0], [1, 0, 0]) : cross(dir[0], [0, 1, 0]));
    const rings = line.map((p, i) => { const d = dir[i]; side = unit(add(side, d, -dot(side, d))); const t = cross(side, d); return Array.from({ length: sides + 1 }, (_, k) => { const g = (k / sides) * Math.PI * 2, n: V = [0, 1, 2].map((m) => side[m] * Math.cos(g) + t[m] * Math.sin(g)) as V; return { n, p: add(p, n, r) }; }); });
    for (let i = 1; i < line.length; i++) for (let k = 0; k < sides; k++) { const q = [rings[i - 1][k], rings[i - 1][k + 1], rings[i][k + 1], rings[i][k]]; this.one(q.map((o) => o.p) as [V, V, V, V], uv ? [uv(i - 1, k), uv(i - 1, k + 1), uv(i, k + 1), uv(i, k)] : [[0, 0], [0, 0], [0, 0], [0, 0]], q.map((o) => o.n) as [V, V, V, V]); }
  }
  turn(rows: Q[], [x, y, z]: V, sides = 16, from = 0, to = Math.PI * 2) {
    for (let j = 1; j < rows.length; j++) { const [r, h] = rows[j - 1], [q, k] = rows[j]; if (r === q && h === k) continue; const sl = Math.atan2(r - q, k - h); for (let i = 0; i < sides; i++) { const [a, b] = [from + ((to - from) * i) / sides, from + ((to - from) * (i + 1)) / sides], n = (g: number): V => [Math.sin(g) * Math.cos(sl), Math.sin(sl), Math.cos(g) * Math.cos(sl)], p = (g: number, R: number, H: number): V => [x + Math.sin(g) * R, y + H, z + Math.cos(g) * R]; this.one([p(a, r, h), p(b, r, h), p(b, q, k), p(a, q, k)], [[i / sides, h], [(i + 1) / sides, h], [(i + 1) / sides, k], [i / sides, k]], [n(a), n(b), n(b), n(a)]); } }
  }
  card(mid: V, right: V, up: V, w: number, h: number, box: readonly number[]) {
    const [r, u] = [unit(right), unit(up)], p = (i: number, j: number): V => add(add(mid, r, (i * w) / 2), u, (j * h) / 2), [x, y, a, b] = box.map((v) => v / 1024);
    this.one([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], [[x, 1 - y - b], [x + a, 1 - y - b], [x + a, 1 - y], [x, 1 - y]], cross(r, u));
  }
  get count() { return this.m / 3; }
  async geometry(rest: () => Promise<void> | void, still = true) {
    const { n, m, data } = this, take = (o: number, s: number) => { const a = new Float32Array(n * s); for (let i = 0; i < n; i++) for (let k = 0; k < s; k++) a[i * s + k] = data[i * SIZE + o + k]; return new T.BufferAttribute(a, s); };
    const g = new T.BufferGeometry();
    g.setAttribute("position", take(0, 3)); g.setAttribute("normal", take(3, 3)); g.setAttribute("color", take(6, 3)); g.setAttribute("aMat", take(9, 3)); g.setAttribute("uv", take(12, 2));
    await rest();
    g.setIndex(new T.BufferAttribute(n < 65536 ? new Uint16Array(this.ids.subarray(0, m)) : this.ids.slice(0, m), 1));
    const lit = new Float32Array(n * 3);
    if (still) {
      const { lamps, blocks, ambient } = this;
      for (let i = 0; i < n; i++) {
        const o = i * SIZE, x = data[o], y = data[o + 1], z = data[o + 2], nx = data[o + 3], ny = data[o + 4], nz = data[o + 5], up = 0.75 + 0.25 * ny;
        let [r, q, b] = [ambient[0] * up, ambient[1] * up, ambient[2] * up];
        for (const l of lamps) {
          const ex = l.p[0] - x, ey = l.p[1] - y, ez = l.p[2] - z, d2 = ex * ex + ey * ey + ez * ez, far = l.r * l.r * 36;
          if (d2 > far) continue;
          const d = Math.sqrt(d2) + 1e-4, w = Math.max(0, ((ex * nx + ey * ny + ez * nz) / d) * 0.86 + 0.14);
          if (!w) continue;
          let f = (w * (1 - d2 / far) ** 2) / (1 + d2 / (l.r * l.r));
          for (const [lo, hi] of blocks) { if (hides(x + nx * 0.04, y + ny * 0.04, z + nz * 0.04, l.p, lo, hi)) f *= 0.12; }
          r += l.c[0] * f; q += l.c[1] * f; b += l.c[2] * f;
        }
        lit[i * 3] = r; lit[i * 3 + 1] = q; lit[i * 3 + 2] = b;
        if (i % 2500 === 2499) await rest();
      }
    }
    g.setAttribute("aLit", new T.BufferAttribute(lit, 3));
    g.computeBoundingSphere();
    this.data = new Float32Array(0); this.ids = new Uint32Array(0);
    return g;
  }
}
const hides = (x: number, y: number, z: number, p: V, lo: V, hi: V) => {
  let [a, b] = [0, 1];
  for (let k = 0; k < 3; k++) {
    const o = k ? (k === 1 ? y : z) : x, d = p[k] - o;
    if (Math.abs(d) < 1e-6) { if (o < lo[k] || o > hi[k]) return false; continue; }
    let [s, t] = [(lo[k] - o) / d, (hi[k] - o) / d];
    if (s > t) [s, t] = [t, s];
    a = Math.max(a, s); b = Math.min(b, t);
    if (a >= b) return false;
  }
  return b - a > 1e-3;
};

export type Time = { time: { value: number }; run: { value: number }; flash: { value: number }; work: { value: number }; live: { value: number }; gate: { value: T.Vector3 } };
export const material = (t: Time, map: T.Texture, o: { moving?: boolean; low?: boolean } = {}) => {
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    defines: o.moving ? { MOVING: 1 } : {},
    uniforms: { uTime: t.time, uRun: t.run, uFlash: t.flash, uWork: t.work, uLive: t.live, uGate: t.gate, uMap: { value: map }, caveAt: { value: cave.at }, caveHue: { value: cave.hue }, caveState: { value: cave.state } },
    vertexShader: /* glsl */ `
      attribute vec3 color, aMat, aLit; varying vec3 vTone, vMat, vLit, vHere, vFace; varying vec2 vRun;
      void main() {
        vTone = color; vMat = aMat; vLit = aLit; vRun = uv; vec4 p = vec4(position, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        p = modelMatrix * p; vHere = p.xyz; vFace = mat3(modelMatrix) * n; gl_Position = projectionMatrix * viewMatrix * p;
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vTone, vMat, vLit, vHere, vFace; varying vec2 vRun; uniform float uTime, uRun, uFlash, uWork, uLive; uniform vec3 uGate; uniform sampler2D uMap; uniform vec4 caveAt[${LAMPS}], caveHue[${LAMPS}], caveState;
      float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y * 3.7); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.03 + 7.1) * 0.27 + noise(p * 4.1 + 3.3) * 0.15 + noise(p * 8.3) * 0.08; }
      float past(float d, float w) { return clamp(d / max(w, 1e-5) + 0.5, 0.0, 1.0); }
      float seam(float x, float every, float half1, float w) { return past(half1 - abs(mod(x + every * 0.5, every) - every * 0.5), w); }
      float stars(vec2 p, float share, float size) { vec2 i = floor(p), f = fract(p) - 0.5; float w = max(length(vec2(dFdx(p.x), dFdy(p.y))) * 1.1, size), d = length(f - (vec2(hash(i), hash(i + 19.7)) - 0.5) * 0.62), k = hash(i + 5.3);
        return step(1.0 - share, k) * smoothstep(w, w * 0.25, d) * min(1.0, size * size * 4.0 / (w * w)) * (0.35 + 0.65 * hash(i + 2.2)); }
      void main() {
        float mode = floor(vMat.y + 0.5), rough = vMat.x, glow = vMat.z; vec2 r = vRun; vec3 base = vTone, lit = vLit, more = vec3(0.0), N = normalize(vFace), away = cameraPosition - vHere, V = normalize(away);
        bool rear = dot(N, V) < 0.0; if (rear) N = -N;
        float far = length(away), wx = max(fwidth(r.x), 1e-4), wy = max(fwidth(r.y), 1e-4), gloss = 1.0 - rough;
        #ifdef MOVING
          lit = caveState.yzw * (0.75 + 0.25 * N.y);
        #endif
        if (mode == 1.0) {
          vec2 q = r / vec2(1.35, 0.95); float id = hash(floor(q)), cut = max(seam(r.x, 1.35, 0.008, wx), seam(r.y, 0.95, 0.008, wy)); base *= 0.9 + 0.14 * id; base *= 1.0 - 0.62 * cut;
          vec2 b = abs(fract(q) - 0.5) * vec2(1.35, 0.95), c = vec2(0.675, 0.475) - b - 0.055; base *= 1.0 - 0.35 * past(0.011 - length(c), wx + wy) * step(0.35, id);
          float hatch = step(0.8, hash(floor(q) + 9.0)); vec2 e = abs(fract(q) - 0.5); base *= 1.0 - 0.22 * hatch * past(0.006 - abs(max(e.x * 1.35 - 0.36, e.y * 0.95 - 0.2)), wx + wy);
          base *= 0.88 + 0.2 * fbm(r * vec2(1.6, 0.8)); rough += 0.1 * (fbm(r * 4.0) - 0.5);
        } else if (mode == 2.0) {
          base *= 0.75 + 0.45 * fbm(r * 1.7); base *= 1.0 - 0.3 * max(seam(r.x, 2.0, 0.006, wx), seam(r.y, 2.0, 0.006, wy)); float s = noise(r * 90.0); base *= 0.9 + 0.2 * mix(0.5, s, clamp(1.4 - far * 0.18, 0.0, 1.0)); rough = clamp(rough + 0.25 * (fbm(r * 2.3 + 4.0) - 0.45), 0.08, 1.0);
        } else if (mode == 3.0) {
          float k = r.y / 0.19, f = fract(k), aa = fwidth(k), blade = past(0.36 - abs(f - 0.5), aa); blade = mix(blade, 0.72, clamp(aa * 1.4 - 0.4, 0.0, 1.0)); float glowy = 0.5 + 0.5 * noise(vec2(r.x * 0.7 + floor(k) * 3.1, floor(k))); more = vTone * glow * blade * glowy * (0.72 + 0.45 * f) * (0.96 + 0.04 * sin(uTime * 0.7 + r.x)); base *= 0.05; glow = 0.0;
        } else if (mode == 4.0 || mode == 12.0) {
          vec4 t = texture2D(uMap, r); if (t.a < 0.35) discard; base = t.rgb; if (mode == 12.0) { more = t.rgb * glow * (0.93 + 0.07 * sin(r.y * 2400.0)); base *= 0.1; } else more = t.rgb * glow; glow = 0.0;
        } else if (mode == 5.0) {
          float p = fract(r.x - uRun), on = exp(-p * 5.0); more = vTone * glow * (0.1 + 1.25 * on); base *= 0.15; glow = 0.0;
        } else if (mode == 6.0) {
          float a = r.y, s = r.x, arm = a * 3.0 + s * 0.42 - uTime * 1.55, w1 = pow(0.5 + 0.5 * sin(arm), 5.0), turn = a - uTime * 0.5; vec2 u = vec2(cos(turn), sin(turn)); float mist = fbm(u * 1.9 + vec2(s * 0.34, s * -0.21) + 9.0), w2 = pow(0.5 + 0.5 * sin(arm + 2.1 + mist * 3.0), 3.0); vec2 q = vec2(mod(turn / 6.2831853 * 44.0, 44.0), s * 2.1);
          float dust = fbm(u * 3.1 + vec2(s * 0.5, s * 0.37)); more = vec3(0.07, 0.2, 0.85) * w1 * (0.15 + dust) + vec3(0.3, 0.08, 0.5) * w2 * dust * 0.6 + vec3(0.95, 0.97, 1.0) * (stars(q, 0.35, 0.05) * 1.6 + stars(q * 2.3 + 4.0, 0.3, 0.06) * 0.8) * (0.4 + 1.2 * w1); more *= glow; base *= 0.02; glow = 0.0;
        } else if (mode == 7.0) {
          float a = r.y, s = r.x + uRun * 6.0, f = fbm(vec2(s * 0.22, a * 5.0)), l = pow(noise(vec2(s * 0.09, a * 21.0)), 5.0) * 2.6; vec3 hot = mix(vec3(0.75, 0.07, 0.03), vec3(1.0, 0.62, 0.2), f); more = hot * (l + 0.35 * pow(f, 3.0)) * glow; base *= 0.02; glow = 0.0;
        } else if (mode == 8.0) {
          float t = uTime * 0.02; vec2 a = vec2(r.x + t, r.y), b = vec2(r.x - t * 0.7, r.y + sin(uTime * 0.05) * 0.6);
          more = vec3(0.78, 0.87, 1.0) * (stars(a * 1.5, 0.3, 0.045) * 1.1 + stars(b * 0.62 + 7.0, 0.22, 0.032) * 2.4) + vec3(1.0, 0.8, 0.62) * stars(b * 0.95 + 31.0, 0.12, 0.045) * 1.4 + vec3(0.8, 0.87, 1.0) * stars(a * 3.4 + 3.0, 0.2, 0.075) * 0.24;
          float band = exp(-pow((r.y - 15.0 - 5.0 * sin(r.x * 0.11)) / 6.0, 2.0)), c1 = fbm(r * vec2(0.16, 0.2) + 3.0), c2 = fbm(r * vec2(0.3, 0.34) + 11.0); more += band * c1 * c1 * mix(vec3(0.05, 0.08, 0.26), vec3(0.24, 0.05, 0.2), smoothstep(0.35, 0.65, c2)) * 0.3; more *= (1.0 - uWork) * glow; base = mix(base, vec3(0.16, 0.16, 0.17) * (0.8 + 0.3 * fbm(r)), uWork); glow = 0.0;
        } else if (mode == 9.0) {
          base *= 0.86 + 0.18 * noise(vec2(r.x * 2.0, r.y * 160.0)) + 0.1 * (fbm(r * 1.1) - 0.5); base *= 1.0 - 0.4 * seam(r.x, 2.4, 0.007, wx);
        } else if (mode == 10.0) base *= 0.85 + 0.3 * noise(r * 6.0);
        else if (mode == 11.0) { float k = floor(uRun * 1.6 - r.x * 0.5), on = step(0.55, fract(uRun * 1.6 - r.x * 0.5)) * 0.5 + pow(fract(r.x * 0.5 - uRun * 1.6), 6.0) * 1.4; more = mix(vec3(0.25, 0.42, 1.0), vec3(1.0), step(0.5, hash(vec2(k, 2.0)))) * glow * (0.05 + on); base *= 0.1; glow = 0.0; }
        else if (mode == 13.0) {
          float a = r.y * 5.0, k = floor(a), f = fract(a), aa = max(fwidth(a), 1e-3), band = mod(k, 2.0), edge = past(0.5 - abs(f - 0.5) - 0.03, aa), beat = 0.3 + 0.7 * smoothstep(-0.2, 0.9, sin(r.x * 0.2 - uTime * 1.15));
          float cell = r.x * 0.62 + hash(vec2(k, 3.0)) * 7.0, id = floor(cell), q = fract(cell), lit1 = step(0.62, hash(vec2(id, k))) * past(0.3 - abs(q - 0.4), fwidth(cell)) * past(0.34 - abs(f - 0.5), aa), hue = hash(vec2(id + 7.0, k)), blink = 0.55 + 0.45 * step(0.25, fract(hue * 7.0 + uTime * 0.23));
          float gleam = 0.5 + 0.5 * noise(vec2(r.x * 0.5, r.y * 9.0)); more = band * edge * vec3(0.012, 0.05, 0.82) * beat * (0.75 + 0.25 * gleam); more += (1.0 - band) * lit1 * blink * mix(vec3(0.05, 0.75, 1.5), vec3(1.5, 1.65, 1.9), step(0.42, hue)) * 1.5;
          more += (1.0 - band) * (1.0 - lit1) * vec3(0.004, 0.009, 0.035) * gleam * beat; more *= glow * uGate.x; base = mix(vec3(0.016, 0.018, 0.025), vec3(0.01, 0.02, 0.1), band); rough = 0.25; glow = 0.0;
        } else if (mode == 14.0) {
          float along = vTone.r, a = r.y, k = (a + 3.0) * 3.7, aa = fwidth(k), bar = past(0.22 - abs(fract(k) - 0.5), aa), x = r.x, late = smoothstep(0.16, 0.3, along + 0.05 * sin(uTime * 0.8)), hoops = smoothstep(0.16, 0.05, along), wave = fract(x * 0.36 - uTime * 0.22), ring = smoothstep(0.0, 0.05, wave) * smoothstep(0.2, 0.15, wave) + 0.8 * smoothstep(0.27, 0.3, wave) * smoothstep(0.37, 0.34, wave);
          float grain = 0.75 + 0.35 * noise(vec2(x * 5.0, a * 22.0)); vec3 tone = mix(mix(vec3(0.09, 0.035, 0.85), vec3(0.36, 0.03, 0.8), smoothstep(0.02, 0.15, along) * (0.5 + 0.5 * noise(vec2(x * 0.7, a)))), vec3(0.6, 0.016, 0.003), late);
          more = tone * grain * mix(bar, ring, hoops) * (0.7 + 0.3 * sin(uTime * 0.6 + x * 0.3)); vec2 p = vec2(x * 3.4, a * 6.6); more += vec3(0.85, 0.95, 1.0) * (stars(p, 0.5, 0.09) * 1.1 + stars(p * 1.9 + 4.0, 0.4, 0.1) * 0.6) * (1.0 - 0.6 * bar * late); more *= glow * uGate.y; base = vec3(0.004); glow = 0.0;
        } else if (mode == 15.0) {
          vec2 q = r; float d = length(q), a = atan(q.y, q.x), arm = a * 2.0 + log(d + 0.03) * 5.2 - uTime * 0.16, f = fbm(q * 5.0 + 4.0), w = pow(0.5 + 0.5 * cos(arm + f * 2.0), 2.2) * smoothstep(1.0, 0.25, d) * (0.35 + 1.1 * f), core = exp(-d * d * 46.0) * 2.6 + exp(-d * 7.0) * 0.8;
          more = vTone * w * 1.3 + mix(vTone, vec3(1.0, 0.86, 0.6), 0.7) * core + vec3(0.8, 0.85, 1.0) * stars(q * 26.0, 0.3, 0.09) * smoothstep(1.0, 0.4, d) * 1.3; more *= glow; if (max(more.r, max(more.g, more.b)) < 0.012) discard; base = vec3(0.0); glow = 0.0;
        } else if (mode == 16.0) {
          vec2 q = r * 1.7, w = vec2(fbm(q * 1.5 + 3.0 + uTime * 0.012), fbm(q * 1.5 + 11.0)) - 0.5; q += w * 1.5; q += (vec2(noise(q * 6.0), noise(q * 6.0 + 5.0)) - 0.5) * 0.16; float d = length(q * vec2(0.66, 1.2)), body = smoothstep(0.92, 0.18, d), ridge = pow(1.0 - abs(fbm(q * 3.6 + 2.0) * 2.0 - 1.0), 7.0), fine = pow(1.0 - abs(fbm(q * 8.0 + 9.0) * 2.0 - 1.0), 6.0), rim = smoothstep(0.5, 0.72, d) * smoothstep(0.98, 0.76, d), mist = fbm(q * 2.3 + 6.0);
          float cloud = body * body * smoothstep(0.36, 0.8, mist) * 1.5; more = cloud * mix(vec3(0.015, 0.05, 0.5), vec3(0.05, 0.42, 0.3), smoothstep(0.46, 0.64, fbm(q * 2.0 + 21.0)) * smoothstep(0.7, 0.2, d)) * 0.75 + (rim * smoothstep(0.42, 0.62, mist) * 1.7 + cloud * 0.4) * ridge * vec3(0.12, 0.26, 1.15) + cloud * fine * vec3(0.2, 0.45, 0.85) * 0.3 + rim * fine * vec3(0.6, 0.14, 0.12) * step(0.2, q.x) * 0.5;
          for (int i = 0; i < 2; i++) { vec2 o = r - (i == 0 ? vec2(-0.42, -0.08) : vec2(0.13, -0.24)); float e = length(o); more += vec3(1.0, 0.95, 0.85) * (exp(-e * e * 900.0) * 3.0 + exp(-abs(o.x) * 60.0) * exp(-abs(o.y) * 14.0) * 0.8 + exp(-abs(o.y) * 60.0) * exp(-abs(o.x) * 14.0) * 0.8); }
          more += vec3(0.9, 0.95, 1.0) * stars(r * 14.0, 0.3, 0.05) * smoothstep(1.3, 0.6, length(r)); more *= glow * smoothstep(1.0, 0.85, max(abs(r.x), abs(r.y))); if (max(more.r, max(more.g, more.b)) < 0.012) discard; base = vec3(0.0); glow = 0.0;
        } else if (mode == 17.0) {
          float a = r.y * 7.0, k = floor(a), f = fract(a), s = (r.x + uRun * 5.0) * (0.2 + 0.16 * hash(vec2(k, 1.0))) + hash(vec2(k, 9.0)) * 40.0, id = floor(s), q = fract(s), on = step(0.5, hash(vec2(id, k))), long1 = 0.1 + 0.3 * hash(vec2(id + 3.0, k)), y = f - 0.3 - 0.4 * hash(vec2(k, id + 5.0)), h = hash(vec2(id + 11.0, k + 2.0));
          float dash = past(long1 - abs(q - 0.5), fwidth(s)) * past(0.065 - abs(y), max(fwidth(a), 0.02)); vec3 c = h < 0.26 ? vec3(0.95, 0.5, 0.05) : h < 0.46 ? vec3(1.0, 0.2, 0.015) : h < 0.62 ? vec3(0.95, 0.025, 0.015) : h < 0.82 ? vec3(0.95, 0.92, 1.05) : h < 0.91 ? vec3(0.8, 0.07, 0.65) : vec3(0.08, 0.1, 1.25);
          more = c * dash * on * uGate.z * glow * (0.7 + 0.6 * hash(vec2(id, 4.0))); base = vec3(0.006); glow = 0.0;
        } else if (mode == 18.0) { vec2 q = vec2(vHere.x * 0.92 + vHere.z * 0.38, vHere.y); float g1 = pow(noise(q * 34.0), 7.0), g2 = pow(noise(q * 21.0 + 9.0), 7.0); base = vec3(0.06, 0.03, 0.075); more = vec3(1.0, 0.42, 0.12) * g1 * 1.1 + vec3(0.55, 0.3, 0.9) * g2 * 0.9; rough = 0.16; }
        else base *= 0.95 + 0.07 * noise(r * 3.0);
        if (rear && (mode == 6.0 || mode == 7.0 || mode == 11.0 || mode == 13.0 || mode == 14.0 || mode == 17.0)) { more = vec3(0.0); base = vec3(0.004); }
        vec3 shine = vec3(0.0); float tight = mix(6.0, 160.0, gloss * gloss), k0 = 0.04 + 0.5 * gloss * gloss * (mode == 9.0 || mode == 10.0 ? 1.0 : 0.25), fres = k0 + (1.0 - k0) * pow(1.0 - max(dot(N, V), 0.0), 5.0);
        for (int i = 0; i < ${o.low ? 5 : LAMPS}; i++) {
          vec3 l = caveAt[i].xyz - vHere; float R = caveAt[i].w, d2 = dot(l, l), f = max(0.0, 1.0 - d2 / (R * R * 36.0)); f = f * f / (1.0 + d2 / (R * R)); l *= inversesqrt(max(d2, 1e-4)); float nl = dot(N, l);
          #ifdef MOVING
            lit += caveHue[i].rgb * f * max(0.0, nl * 0.86 + 0.14);
          #endif
          vec3 H = normalize(l + V); shine += caveHue[i].rgb * f * smoothstep(-0.05, 0.2, nl) * pow(max(dot(N, H), 0.0), tight) * (tight + 8.0) * 0.045;
        }
        lit += uWork * vec3(0.95, 0.9, 0.78) * (0.55 + 0.45 * N.y) + uFlash * vec3(1.0, 0.98, 0.95) * (0.4 + 0.6 * max(0.0, dot(N, V)));
        vec3 col = base * lit + shine * fres * mix(vec3(1.0), base * 1.6 + 0.2, step(8.5, mode) * step(mode, 10.5)) + more + vTone * glow;
        gl_FragColor = vec4(min(col, vec3(24.0)), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  return m;
};
