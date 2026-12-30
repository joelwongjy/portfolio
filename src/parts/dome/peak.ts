import * as T from "three";
import { T_BUILDINGS, T_PARTS, T_WATER } from "../../core/tomorrow-plan";
import type { P } from "../../core/plan";
import type { Solid } from "../../core/types";
import { random } from "../../core/tools";
import { ease, Soup, table, type V } from "./soup";

export const AXIS: P = [104, -275];
const D = Math.PI / 180, N = 360;

const reach = (p: P[]) => Float32Array.from({ length: N }, (_, i) => {
  const s = Math.sin(i * D), c = -Math.cos(i * D);
  let best = 4;
  for (let k = 0; k < p.length; k++) {
    const [a, b] = [p[k], p[(k + 1) % p.length]], ax = a[0] - AXIS[0], az = a[1] - AXIS[1], dx = b[0] - a[0], dz = b[1] - a[1], det = s * -dz + c * dx;
    if (Math.abs(det) < 1e-6) continue;
    const t = (ax * -dz + az * dx) / det, u = (s * az - c * ax) / det;
    if (t > best && u >= 0 && u <= 1) best = t;
  }
  return best;
});
const soften = (r: Float32Array, w: number) => r.map((_, i) => { let s = 0, k = 0; for (let j = -w; j <= w; j++) { const g = Math.exp((-3 * j * j) / (w * w)); s += r[(i + j + N) % N] * g; k += g; } return s / k; });

// Above the runs it is a long broken crest, not a horn: the last rings close over a table of rock, and `crest` gives that table its shape.
const TOP: [number, number, number, number, number][] = [
  [26.9, 14.9, 13, 10.4, 11.5], [29.5, 11.6, 12.2, 9.1, 11.8], [32, 9.2, 11.1, 7.6, 11], [34.5, 7.2, 9.7, 6, 10], [36.5, 5.6, 8.6, 4.9, 9], [37, 0.1, 0.1, 0.1, 0.1],
];
const at = [35, 140, 215, 320];
const cap = (row: (typeof TOP)[number]) => Float32Array.from({ length: N }, (_, i) => {
  for (let k = 0; k < 4; k++) {
    const a = at[k], b = at[(k + 1) % 4] + (k === 3 ? 360 : 0), x = i < at[0] && k === 3 ? i + 360 : i;
    if (x < a || x > b) continue;
    const t = (x - a) / (b - a), s = t * t * (3 - 2 * t);
    return (row[k + 1] * (1 - s) + row[((k + 1) % 4) + 1] * s) * (1 + 0.1 * Math.sin(t * Math.PI));
  }
  return row[1];
});
const LEVELS: [number, Float32Array][] = [
  [-0.7, soften(reach(T_BUILDINGS[2].p), 3).map((r) => r * 0.98)], [2.5, soften(reach(T_BUILDINGS[2].p), 4).map((r) => r * 0.95)],
  [7.4, soften(reach(T_PARTS[11].p), 4)], [13.5, soften(reach(T_PARTS[10].p), 5)], [17.8, soften(reach(T_PARTS[2].p), 5).map((r) => r * 0.95)], [20.6, soften(reach(T_PARTS[2].p), 7).map((r) => r * 0.86)], [23.6, soften(reach(T_PARTS[4].p), 8).map((r) => r * 0.8)],
  ...TOP.map((r): [number, Float32Array] => [r[0], cap(r)]),
];
for (let k = LEVELS.length - 1; k > 0; k--) if (LEVELS[k][0] < 26) LEVELS[k - 1][1] = LEVELS[k - 1][1].map((r, i) => Math.max(r, LEVELS[k][1][i] * 1.02 + 0.2));
const ground = (az: number, y: number) => {
  let k = 0;
  while (k < LEVELS.length - 2 && y > LEVELS[k + 1][0]) k++;
  const [a, b] = [LEVELS[k], LEVELS[k + 1]], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))), i = ((az % 360) + 360) % 360, j = Math.floor(i), f = i - j;
  const pick = (r: Float32Array) => r[j] * (1 - f) + r[(j + 1) % N] * f;
  return pick(a[1]) * (1 - t) + pick(b[1]) * t;
};

type Hole = { az: number; deep: number; p: P[]; sill?: [number, number, number][]; wet?: boolean; dim?: [number, number] };
export const FALLS = [
  { az: 227, lo: -0.15, hi: 23.2, w: 1.05, sway: 0.12 }, { az: 139, lo: 17.3, hi: 24.6, w: 0.34, sway: 0.4 }, { az: 132, lo: -0.15, hi: 17, w: 0.8, sway: 0.16 }, { az: 51, lo: 3, hi: 19.5, w: 0.4, sway: 0.4 },
];
const HOLES: Hole[] = [
  { az: 227, deep: 3.2, wet: true, p: [[-2.1, -3], [-2.3, 4], [-1.5, 8.5], [-1.9, 13], [-1.2, 17.5], [-1.5, 21], [-0.7, 23.8], [0.7, 23.4], [1.3, 19], [0.9, 15.5], [1.7, 11], [2.4, 6.5], [2.1, -3]] },
  { az: 221, deep: 4.6, dim: [0.42, 0.12], p: [[-1.5, 6.4], [-1.7, 9], [-0.8, 11.2], [-0.5, 14.2], [0.3, 13.1], [0.5, 10.8], [1.3, 9.6], [1.1, 7.2], [0.2, 6.1]], sill: [[8.8, 0.45, 0.3]] },
  { az: 139, deep: 2.8, wet: true, p: [[-0.8, 17], [-1.2, 19.6], [-0.6, 21.4], [-0.9, 23], [-0.1, 25.4], [0.5, 24.2], [0.6, 21.8], [1.2, 20], [0.9, 17]] },
  { az: 132, deep: 3.6, wet: true, p: [[-2.5, -3], [-2.6, 4.6], [-1.7, 7.6], [-2, 10.4], [-1, 13.2], [-1.2, 16.4], [-0.6, 17.4], [0.8, 17.2], [1.1, 14], [0.8, 11.6], [1.5, 8.4], [2.3, 6], [1.9, -3]] },
  { az: 157, deep: 2.6, dim: [0.88, 0.5], p: [[-3.1, 13.2], [-3.4, 15.4], [-2.4, 16.1], [-2.2, 17.8], [-1.1, 18.3], [-0.8, 16.7], [-0.2, 16.3], [0.5, 17.4], [1.5, 17], [1.7, 15.2], [2.5, 14.7], [2.3, 13.7], [0.6, 13.9], [-0.9, 12.8]], sill: [[14.7, 0.4, -0.12]] },
  { az: 152.5, deep: 2.2, dim: [0.6, 0.3], p: [[-0.5, 8.6], [-0.9, 10.2], [-0.3, 12.1], [0.3, 11.5], [0.6, 9.6], [0.3, 8.3]] },
  { az: 122, deep: 3.4, dim: [0.4, 0.16], p: [[-0.5, 15.9], [-0.7, 17.3], [-0.1, 18.9], [0.4, 18.1], [0.6, 16.6], [0.1, 15.4]] },
  { az: 116.6, deep: 6, dim: [0.42, 0.07], p: [[-0.7, 12.9], [-1.1, 14.8], [-0.7, 16.3], [-1.2, 17.6], [-0.5, 19.7], [0.3, 19.2], [0.4, 17.4], [0.9, 16.2], [0.8, 13.9], [0.2, 12.4]], sill: [[14.4, 0.35, 0.35]] },
  { az: 108.4, deep: 6, dim: [0.42, 0.07], p: [[-1.2, 11.5], [-1.3, 13.8], [-1.6, 16], [-0.9, 18.4], [-0.6, 20.6], [0.2, 19.6], [0.4, 17.9], [0.8, 18.8], [1.4, 17], [1, 14.9], [1.5, 13.1], [0.6, 11.9], [-0.2, 12.3]], sill: [[13.3, 0.4, -0.25]] },
  { az: 97, deep: 2, dim: [0.85, 0.6], p: [[-3.2, 3.2], [-3, 7.4], [-2.1, 9.4], [-1.6, 12.6], [-0.4, 13.4], [0.7, 11.4], [1.7, 10.6], [2.6, 7.6], [2.9, 3.2]] },
  { az: 95, deep: 5.6, dim: [0.4, 0.08], p: [[-1.7, 6.9], [-1.5, 8.7], [-0.6, 10], [0.1, 9.2], [0.9, 9.5], [1.4, 8.2], [1.2, 6.9]] },
  { az: 99.5, deep: 4.4, dim: [0.5, 0.16], p: [[-1.6, 3.2], [-1.3, 5.6], [-0.2, 6.2], [0.4, 4.8], [0.5, 3.2]] },
  { az: 81, deep: 4, dim: [0.45, 0.12], p: [[-0.6, 9.2], [-0.9, 10.9], [-0.2, 13.4], [0.4, 12.6], [0.3, 11.2], [0.9, 10.3], [0.5, 9]] },
  { az: 171, deep: 3.2, dim: [0.5, 0.14], p: [[-1.2, 6.1], [-0.6, 8], [-0.9, 9.3], [0.3, 12.2], [0.5, 10.3], [0.2, 8.8], [1.1, 7.3], [0.3, 5.7]] },
  { az: 240, deep: 3, dim: [0.45, 0.14], p: [[-0.5, 18.6], [-0.8, 20.3], [-0.1, 22.4], [0.4, 21.7], [0.5, 19.8], [0.1, 18.4]] },
  { az: 244, deep: 4.2, dim: [0.45, 0.1], p: [[-1.9, 13.4], [-1.6, 15.7], [-0.9, 16.4], [-0.7, 17.8], [0.2, 17.3], [0.5, 15.8], [1.3, 16.2], [1.6, 14.9], [0.7, 14.2], [0, 14.7], [-0.7, 13]], sill: [[14.9, 0.3, 0.3]] },
  { az: 257, deep: 3.4, dim: [0.6, 0.2], p: [[-0.7, 17.6], [-0.9, 19], [0.2, 20.4], [1.4, 20], [0.9, 18.8], [0.1, 17.9]] },
  { az: 266, deep: 4.6, dim: [0.42, 0.1], p: [[-1.1, 7.4], [-1.5, 9.8], [-0.7, 11.7], [-0.9, 13.6], [0, 14.6], [0.6, 13], [0.3, 11.2], [1.2, 10.1], [1, 7.9], [0.1, 7.1]], sill: [[10.2, 0.4, 0.4]] },
  { az: 285, deep: 4.4, dim: [0.45, 0.1], p: [[-1.4, 12.2], [-0.9, 15.2], [-1.2, 17], [-0.1, 18.6], [0.4, 16.9], [0.2, 15.3], [1, 13.9], [0.6, 12]], sill: [[14.2, 0.4, -0.3]] },
  { az: 299, deep: 3.4, dim: [0.6, 0.2], p: [[-2.1, 3.6], [-1.7, 5.7], [-0.6, 6.3], [-0.2, 8.1], [0.7, 7.3], [0.9, 5.2], [1.6, 4.6], [1.3, 3.4]] },
  { az: 341, deep: 4.2, dim: [0.45, 0.1], p: [[-1.2, 5.2], [-1.6, 8.6], [-0.6, 11.8], [0.4, 10.6], [0.3, 8.4], [1.3, 7.2], [0.9, 5]] },
  { az: 22, deep: 4, dim: [0.5, 0.14], p: [[-1.6, 11.4], [-1.2, 13.2], [-1.4, 15.8], [-0.1, 18], [0.5, 15.6], [1.5, 14.4], [1.2, 12.2], [0, 12.8]] },
];
const SPURS: [number, number, number, number][] = [[88, 13, 5.4, 3.6], [105, 9.4, 3, 2.6], [121, 11.6, 2.6, 2.1], [139.5, 16.8, 2.2, 1.7], [148, 8.2, 2.8, 2.4], [163, 11.4, 3.4, 2.4], [177, 7.5, 5, 2.6], [234, 19, 2.8, 2.1], [250, 12.6, 3.6, 2.6], [218, 20, 2.4, 1.9], [207, 13, 6, 2.4], [262, 7, 4.4, 2.6], [276, 12, 5, 2.4], [307, 14, 6, 2.6], [60, 16, 5, 2]];

const lattice = (seed: number, hard = false) => {
  const r = random(seed), g = Float32Array.from({ length: 4096 }, () => r() * 2 - 1);
  return (x: number, y: number, wrap: number) => {
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = hard ? u : u * u * (3 - 2 * u), t = hard ? v : v * v * (3 - 2 * v), a = (p: number, q: number) => g[((((p % wrap) + wrap) % wrap) * 57 + ((q + 640) & 63) * 131) & 4095];
    return (a(i, j) * (1 - s) + a(i + 1, j) * s) * (1 - t) + (a(i, j + 1) * (1 - s) + a(i + 1, j + 1) * s) * t;
  };
};
const [A, B, E, F] = [3, 5, 8, 13].map((n) => lattice(n)), [G, H, K] = [21, 34, 55].map((n) => lattice(n, true));
const hash = (i: number, j: number, k: number) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
const chunk = (az: number, y: number, wide: number, tall: number, round: number, seed: number) => {
  const n = Math.round((2 * Math.PI * round) / wide), x = (az / 360) * n, v = y / tall, i = Math.floor(x), j = Math.floor(v);
  let one = 1e9, two = 1e9, bi = 0, bj = 0, bx = 0, by = 0;
  for (let q = j - 1; q <= j + 1; q++) for (let p = i - 1; p <= i + 1; p++) {
    const w = ((p % n) + n) % n, dx = (x - p - 0.12 - 0.76 * hash(w, q, seed)) * wide, dy = (v - q - 0.12 - 0.76 * hash(w, q, seed + 9)) * tall, d = Math.max(Math.abs(dx) / wide, Math.abs(dy) / tall) + 0.45 * Math.hypot(dx / wide, dy / tall);
    if (d < one) { two = one; one = d; bi = w; bj = q; bx = dx; by = dy; } else if (d < two) two = d;
  }
  return { off: hash(bi, bj, seed + 1) - 0.5, tilt: bx * (hash(bi, bj, seed + 2) - 0.5) + by * (hash(bi, bj, seed + 3) - 0.42), edge: two - one, key: hash(bi, bj, seed + 4) };
};
const gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

const within = (p: P[], x: number, y: number) => {
  let best = 1e9, inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[j], [bx, by] = p[i], dx = bx - ax, dy = by - ay, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside ? best : -best;
};
const BOUNDS = HOLES.map((h) => ({ lo: Math.min(...h.p.map((q) => q[1])), hi: Math.max(...h.p.map((q) => q[1])), w: Math.max(...h.p.map((q) => Math.abs(q[0]))) }));
export const cave = (az: number, y: number, r: number) => {
  let push = 0, edge = -9, shade = 1, wet = 0, best = -9;
  HOLES.forEach((h, i) => {
    const { lo, hi, w } = BOUNDS[i];
    if (y < lo - 1 || y > hi + 1) return;
    const x = (((h.az - az + 540) % 360) - 180) * D * r;
    if (Math.abs(x) > w + 1) return;
    const k = within(h.p, x, y) + 0.16 * A(az * 0.6, y * 0.9, 216) + 0.1 * H(az, y * 1.3, 360);
    if (k > edge) edge = k;
    if (h.wet) wet = Math.max(wet, ease(-0.5, 0.15, k));
    const [floor, roof] = h.dim ?? [0.75, 0.6];
    const lit = (floor + (roof - floor) * ease(lo, hi, y)) ** 1.7;
    if (k > 0) { shade = best > 0 ? Math.min(shade, lit) : lit; best = k; } else if (k > -0.6 && best < 0 && k > best) { best = k; shade = lit; }
    if (k <= 0) return;
    let deep = h.deep * ease(0, 0.12, k) * (h.wet ? 0.8 + 0.2 * ease(0, 1, k) : 0.5 + 0.5 * ease(0.1, 1.1, k));
    for (const [at, thick, slope] of h.sill ?? []) if (Math.abs(y - at - slope * x + 0.25 * G(az, y * 0.5, 360)) < thick) deep *= 0.38;
    push = Math.max(push, deep);
  });
  return { push, dark: edge, shade, wet };
};
const clip = (v: number, m: number) => Math.max(-m, Math.min(m, v));
export const face = (az: number, y: number) => {
  const r0 = ground(az, y), low = 1 - ease(20, 27, y), high = 1 - low, foot = ease(-0.6, 2, y), top = 1 - ease(35.5, 36.8, y);
  const warp = B(az / 24, y * 0.12, 15) * 1.2, bend = G(az / 12, y * 0.14, 30) * 4 + H(az / 5, y * 0.4, 72) * 0.5, lift = H(az / 9, y * 0.2, 40) * 0.9, loose = ease(0.12, 0.42, B(az / 15 + 3, y * 0.11, 24));
  let r = r0, add = 0;
  if (low > 0) {
    const ridge = 1 - Math.abs(A((az + bend) / 7.2 + warp, y * 0.05, 50)), a = chunk(az + bend, y + lift, 3.6, 12.5, 24, 1), b = chunk(az + bend * 0.6, y + lift, 2.2, 5.4, 24, 30);
    const q = (y + a.key * 9 + bend * 0.25 + (b.key - 0.5) * 0.7) / (5 + a.key * 4), shelf = (0.4 - (q - Math.floor(q))) * 2 * ease(0.45, 0.62, a.key + (b.key - 0.5) * 0.35);
    add += low * foot * (shelf + (ridge - 0.62) * 1.7 + a.off * 4.2 + clip(a.tilt * 0.6, 1.5) + b.off * 1.7 + clip(b.tilt * 0.75, 1));
    add -= low * foot * (Math.max(0, 1 - a.edge / 0.1) * 1.9 + Math.max(0, 1 - b.edge / 0.08) * 0.55);
    if (loose > 0) { const c = chunk(az, y, 0.95, 1.3, 24, 60); add += low * foot * loose * (c.off * 0.22 + c.tilt * 0.95); }
  }
  if (high > 0) {
    const y2 = y + lift * 0.6 + Math.sin(az * D * 2 + 1) * 2.8 + Math.sin(az * D * 3 + 0.4) * 1.9, a = chunk(az + bend * 1.4, y2, 4.6, 4.2, 11, 101), b = chunk(az + bend, y2 * 1.02 + 7, 2.5, 1.9, 11, 131), some = 0.35 + 0.65 * ease(-0.3, 0.1, E(az / 20, y * 0.17, 18));
    const lean = (q: typeof a) => q.tilt * 0.9;
    add += high * top * (G(az / 20, y * 0.13, 18) * 0.9 + a.off * 2.3 - clip(lean(a), 1.3) - Math.max(0, 1 - a.edge / 0.1) * 1.5 + some * (b.off * 1.3 - lean(b) * 1.1 - Math.max(0, 1 - b.edge / 0.12) * 0.7));
    if (loose > 0) { const c = chunk(az, y2, 0.9, 0.7, 11, 161); add += high * top * loose * (c.off * 0.4 - c.tilt * 0.5); }
  }
  r += add > 0 ? 2.7 * Math.tanh(add / 2.7) : 4 * Math.tanh(add / 4);
  for (const [a, hi, w, out] of SPURS) {
    const d = gap(az + bend * 0.3, a) * D * r0, k = 1 - d / (w * (1.05 - 0.75 * Math.max(0, y / hi)));
    if (k > 0 && y < hi) r += out * Math.min(1, 1.7 * k) * (1 - Math.max(0, y / hi) * 0.55) * foot * (0.8 + 0.3 * F(az / 2, y * 0.35, 180));
  }
  const c = cave(az, y, r0);
  return { r: Math.max(0.05, r - c.push), raw: r, dark: c.dark, shade: c.shade, wet: c.wet };
};
export const spot = (az: number, y: number, r: number): V => [AXIS[0] + r * Math.sin(az * D), y, AXIS[1] - r * Math.cos(az * D)];

const BANKS: [number, number, number][] = [[132, 21, 23.6], [227, 25.5, 29.4]];
type Heap = Record<"p" | "n" | "c" | "m" | "u", number[]>;
const boulders = () => {
  const r = random(29), out: Heap = { p: [], n: [], c: [], m: [], u: [] }, tone = new T.Color();
  const drop = (x: number, z: number, size: number) => {
    const g = new T.IcosahedronGeometry(1, 2), q = g.attributes.position, seed = r() * 90, turn = r() * 6, v = new T.Vector3();
    for (let i = 0; i < q.count; i++) { v.fromBufferAttribute(q, i); const k = 1 + 0.3 * G(v.x * 1.7 + seed, v.y * 1.7 + v.z * 1.3, 999) + 0.12 * K(v.z * 4 + seed, v.x * 4 + v.y, 999); q.setXYZ(i, x + size * k * (v.x * Math.cos(turn) - v.z * 0.75 * Math.sin(turn)), Math.max(-0.65, size * k * v.y * 0.72 + size * 0.12), z + size * k * (v.x * Math.sin(turn) + v.z * 0.75 * Math.cos(turn))); }
    g.computeVertexNormals(); tone.set("#b9b0a3").lerp(new T.Color("#928c83"), r());
    out.p.push(...q.array); out.n.push(...g.attributes.normal.array);
    for (let i = 0; i < q.count; i++) { out.c.push(tone.r, tone.g, tone.b); out.m.push(0, 0, 0); out.u.push(0, 1); }
  };
  for (const [az, from, to] of BANKS) for (const side of [-1, 1]) for (let i = 0; i < 4; i++) { const d = from + 0.6 + ((to - from) * i) / 3, p = spot(az, 0, d), a = az * D, k = side * (1.7 + r() * 0.5); drop(p[0] + Math.cos(a) * k, p[2] + Math.sin(a) * k, 0.55 + r() * 0.45); }
  for (const i of [5, 6]) T_WATER[i].p.slice(1).forEach(([x, z], k) => { const d = Math.hypot(x - AXIS[0], z - AXIS[1]); if (k % 2 && d < 34 && r() < 0.85) drop(x, z, 0.35 + r() * 0.45); });
  return out;
};
const BRIDGES = (): [number, number, number, number, number][] => [[132, 4.4, 3.6, 1.9, face(125, 2).r - 1.2], [227, 6.2, 4.4, 2.6, face(233, 3).r - 1.4]];
const masonry = (out: Heap, az: number, top: number, wide: number, span: number, deep: number) => {
  const s = new Soup(), r = random(Math.round(az * 7)), a = az * D, tone = new T.Color(), at = (x: number, y: number, d: number): V => { const p = spot(az, y, deep + d); return [p[0] + Math.cos(a) * x, y, p[2] + Math.sin(a) * x]; };
  const rise = span * 0.95, base = top - 0.75 - rise, tints = ["#cfc6b6", "#b9b1a4", "#a89d8c", "#c4b59d", "#99938a"];
  const block = (q: P[], lift: number) => {
    const jog = () => (r() - 0.5) * 0.05, c: P = [q.reduce((n, p) => n + p[0], 0) / 4, q.reduce((n, p) => n + p[1], 0) / 4], out = 0.72 + lift + r() * 0.1, rim = q.map((p): P => [p[0] + jog(), p[1] + jog()]);
    tone.set(tints[Math.floor(r() * tints.length)]).multiplyScalar(0.85 + r() * 0.25);
    s.use({ c: tone.clone(), rough: 0 });
    const pull = (p: P, k: number): P => [p[0] + (c[0] - p[0]) * k, p[1] + (c[1] - p[1]) * k], back = rim.map((p) => at(...p, 0.55)), mid = rim.map((p) => at(...pull(p, 0.04), out - 0.05)), face = rim.map((p) => at(...pull(p, 0.2), out + r() * 0.05)), hub = at(...c, out + 0.03 + r() * 0.05);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(back[j], back[i], mid[i], mid[j]); s.quad(mid[j], mid[i], face[i], face[j]); s.tri(face[j], face[i], hub); }
  };
  for (let y = -0.62; y < top - 0.05;) {
    const h = Math.min(top - y, 0.26 + r() * 0.2), m = (y + h / 2 - base) / rise, edge = m >= 1 ? 0 : span * Math.sqrt(1 - Math.max(0, m) ** 2) + 0.1;
    for (const [from, to] of edge ? [[-wide, -edge], [edge, wide]] : [[-wide, wide]]) for (let x = from; x < to - 0.02;) { let w = 0.34 + r() * 0.55; if (to - x - w < 0.3) w = to - x; block([[x + 0.015, y + 0.015], [x + w - 0.015, y + 0.015], [x + w - 0.015, y + h - 0.015], [x + 0.015, y + h - 0.015]], 0); x += w; }
    y += h;
  }
  const n = Math.round((Math.PI * span) / 0.36), arch = (t: number, k: number): P => [-Math.cos(t) * (span + k), base + Math.sin(t) * (rise + k)];
  for (let i = 0; i < n; i++) { const [t0, t1] = [(Math.PI * (i + 0.04)) / n, (Math.PI * (i + 0.96)) / n]; block([arch(t1, -0.04), arch(t0, -0.04), arch(t0, 0.42 + r() * 0.08), arch(t1, 0.42 + r() * 0.08)].reverse() as P[], 0.09); }
  for (let x = -wide; x < wide - 0.05;) { const w = Math.min(wide - x, 0.7 + r() * 0.5); block([[x + 0.01, top], [x + w - 0.01, top], [x + w - 0.01, top + 0.3], [x + 0.01, top + 0.3]], 0.16); x += w; }
  const g = s.geometry().attributes;
  for (const [k, name] of [["p", "position"], ["n", "normal"], ["c", "color"], ["m", "aMat"]] as const) for (const v of g[name].array) out[k].push(v);
  for (let i = 0; i < g.position.count; i++) out.u.push(0, 1);
};
// Blunt stacks along the crest, each lower than the last, leaning the way the beds dip, with steps where the harder beds stand out. x and z are metres from the axis.
const STACKS: [number, number, number, number, number][] = [[-3.6, -2.8, 43.2, 1.3, 2.1], [0.9, 0.4, 39.8, 2, 1.5], [5.4, 4, 37.8, 1.7, 1.9], [-7.9, -5.5, 35.8, 1.2, 1.5]];
const crest = (x: number, z: number) => {
  const warp = B(x * 0.31 + 5, z * 0.31, 999), side = E(x * 0.62, z * 0.62 + 9, 999); let y = 32.6 + warp * 1.4;
  for (const [cx, cz, top, r, steep] of STACKS) { const dx = x - cx + side * 0.8, dz = z - cz + warp * 0.9, d = Math.max(Math.hypot(dx, dz), Math.abs(dx * 0.8 + dz * 0.6) * 1.12, Math.abs(dz * 0.8 - dx * 0.6) * 1.2); y = Math.max(y, top - Math.max(0, d - r) * steep - 0.16 * d); }
  const bed = (y + x * 0.17 - z * 0.05) / 1.7, k = bed - Math.floor(bed), hard = hash(Math.floor(bed), 3, 5);
  return y + (0.45 + 0.75 * hard) * (ease(0.55, 0.95, k) - k) + 0.55 * G(x * 0.9, z * 0.9, 999) + 0.25 * H(x * 2.1, z * 2.1, 999);
};
const crowned = (p: V): V => { if (p[1] <= 27) return p; const x = p[0] - AXIS[0], z = p[2] - AXIS[1], t = Math.min(1, (p[1] - 27) / 9.6); return [p[0], 27 + t * (crest(x, z) - 27) + Math.max(0, p[1] - 36.6) * 0.2, p[2]]; };
// Hard beds standing out of the lower slopes as broken shelves, with rubble banked on them, tipped the same way as the bands of colour in shade.ts. Only what is seen: the runs and the foot are reckoned from `face`, which knows nothing of these, so they only ever stand outwards.
const shelf = (az: number, y: number, r: number, hole: number) => {
  if (y < 2.6 || y > 26.5) return 0;
  const x = r * Math.sin(az * D), z = -r * Math.cos(az * D), dip = (y + x * 0.17 - z * 0.05 + B(az / 24, y * 0.05, 15) * 1.1 + H(az / 3, 1, 120) * 0.22) / 2.9, bed = Math.floor(dip), k = dip - bed;
  let keep = ease(2.6, 4.2, y) * (1 - ease(23, 26.5, y)) * (1 - ease(-1, -0.35, hole));
  for (const f of FALLS) keep *= ease(5, 9, gap(az, f.az));
  const n = 40, col = (az / 360) * n + hash(bed, 2, 7), cut = Math.floor(col), amp = (0.35 + 0.95 * hash(((cut % n) + n) % n, bed, 11)) * ease(-0.45, 0.1, E(az / 14, bed * 1.7, 25)), joint = 1 - 0.7 * ease(0.09, 0.02, Math.min(col - cut, 1 - col + cut));
  const lip = ease(0.5, 0.58, k) * (0.8 + 0.2 * k), rubble = Math.max(0, 1 - k / 0.42) * (0.75 + 0.35 * K(az * 1.1, y * 2.4, 396)) * ease(-0.25, 0.25, F(az / 6, bed * 2.3, 60));
  return keep * (amp * joint * lip * 1.15 + rubble * 0.8);
};
const snap = (az: number, y: number): P => {
  const r = ground(az, y), k = cave(az, y, r).dark;
  if (Math.abs(k) > 0.14) return [az, y];
  const e = 0.03, turn = 1 / (D * r), gx = (cave(az + e * turn, y, r).dark - cave(az - e * turn, y, r).dark) / (2 * e), gy = (cave(az, y + e, r).dark - cave(az, y - e, r).dark) / (2 * e), g = gx * gx + gy * gy;
  if (g < 0.2 || Math.abs(k) / Math.sqrt(g) > 0.14) return [az, y];
  return [az - ((k * gx) / g) * turn, y - (k * gy) / g];
};
const STEPS: P[] = [[20, 0], [75, 0.13], [165, 0.53], [212, 0.63], [268, 0.86], [312, 0.94], [380, 1]];
const swing = STEPS.map(([a, t]): [number, number] => [t, a]);
export const peak = async (rest: () => Promise<void> | undefined, nu: number, nv: number, rocks = false) => {
  const w = nu + 1, count = w * (nv + 1), pos = new Float32Array(count * 3), col = new Float32Array(count * 3), mat = new Float32Array(count * 3), uv = new Float32Array(count * 2), raw = new Float32Array(count), idx: number[] = [], c = new T.Color(), LOW = [new T.Color("#868a8d"), new T.Color("#918e88"), new T.Color("#70777c")], HIGH = new T.Color("#7f868b"), RUST = new T.Color("#8d7a69"), DEEP = new T.Color("#5f5c59");
  const turn = (i: number) => table(swing, i / nu), rise = (j: number) => { const t = j / nv; return t < 0.66 ? -0.7 + (t / 0.66) * 27.7 : t < 0.86 ? 27 + ((t - 0.66) / 0.2) * 9.5 : 36.5 + ((t - 0.86) / 0.14) * 0.5; };
  for (let j = 0; j <= nv; j++) { await rest(); for (let i = 0; i <= nu; i++) {
    const [az, y] = snap(turn(i % nu), rise(j)), f = face(az, y), k = (j * w + i) * 3;
    const out = shelf(az, y, f.raw, f.dark);
    raw[j * w + i] = f.raw + out;
    pos.set(crowned(spot(az, y, f.r + out)), k); mat.set([0, f.wet, ease(16, 21, y)], k); uv.set([f.raw - f.r, f.shade], (j * w + i) * 2);
  } }
  const near = (i: number, j: number) => raw[Math.min(nv, Math.max(0, j)) * w + (((i % nu) + nu) % nu)], u = Math.max(1, Math.round(nu / 200)), e = Math.max(1, Math.round(nv / 80));
  for (let j = 0; j <= nv; j++) { await rest(); for (let i = 0; i <= nu; i++) {
    const y = rise(j), az = turn(i % nu), k = (j * w + i) * 3, sunk = (near(i - u, j) + near(i + u, j) + near(i, j - e) * 0.4 + near(i, j + e) * 1.6) / 4 - near(i, j), wide = (near(i - u * 3, j) + near(i + u * 3, j) + near(i, j + e * 3)) / 3 - near(i, j);
    const m = B(az / 20, y * 0.1 + 4, 18) * 0.5 + 0.5, q = ease(0.55, 0.8, E(az / 14, y * 0.12, 25) * 0.5 + 0.5);
    c.copy(LOW[0]).lerp(LOW[1], m).lerp(LOW[2], q).lerp(HIGH, ease(21, 28, y));
    if (y > 23 && y < 31) c.lerp(RUST, 0.6 * ease(0.5, 0.7, F(az / 5, 2, 72) * 0.5 + 0.5) * (1 - Math.abs(y - 27) / 4));
    c.lerp(DEEP, 0.7 * ease(0.15, 0.8, sunk));
    c.multiplyScalar(1 - Math.max(-0.2, Math.min(0.62, sunk * 0.55 + wide * 0.16)));
    col.set([c.r, c.g, c.b], k);
  } }
  await rest();
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, b = a + 1, d = a + w, e = d + 1; if ((i + j) & 1) idx.push(a, e, b, a, d, e); else idx.push(a, d, b, b, d, e); }
  const g0 = new T.BufferGeometry();
  for (const [n, a, s] of [["position", pos, 3], ["color", col, 3], ["aMat", mat, 3], ["uv", uv, 2]] as const) g0.setAttribute(n, new T.BufferAttribute(a, s));
  g0.setIndex(idx);
  g0.computeVertexNormals();
  await rest();
  const n = g0.attributes.normal as T.BufferAttribute;
  for (let j = 0; j <= nv; j++) { const a = j * w, b = a + nu, s = new T.Vector3().fromBufferAttribute(n, a).add(new T.Vector3().fromBufferAttribute(n, b)).normalize(); n.setXYZ(a, s.x, s.y, s.z); n.setXYZ(b, s.x, s.y, s.z); }
  await rest();
  const g = g0.toNonIndexed(), q = g.attributes.position as T.BufferAttribute, m = g.attributes.normal as T.BufferAttribute, [a, b, d, f] = [0, 1, 2, 3].map(() => new T.Vector3());
  for (let i = 0; i < q.count; i += 3) {
    a.fromBufferAttribute(q, i); b.fromBufferAttribute(q, i + 1).sub(a); d.fromBufferAttribute(q, i + 2).sub(a); f.crossVectors(b, d).normalize();
    for (let j = i; j < i + 3; j++) { a.fromBufferAttribute(m, j).multiplyScalar(0.28).addScaledVector(f, 0.75).normalize(); m.setXYZ(j, a.x, a.y, a.z); }
  }
  await rest();
  if (rocks) { const b = boulders(); for (const [az, top, wide, span, d] of BRIDGES()) masonry(b, az, top, wide, span, d); for (const [n, extra] of [["position", b.p], ["normal", b.n], ["color", b.c], ["aMat", b.m], ["uv", b.u]] as const) { const a = g.attributes[n], all = new Float32Array(a.array.length + extra.length); all.set(a.array); all.set(extra, a.array.length); g.setAttribute(n, new T.BufferAttribute(all, a.itemSize)); } }
  g.computeBoundingSphere();
  return g;
};

export const falls = (s: Soup, fine: boolean) => {
  for (const f of FALLS) {
    const rows = fine ? 40 : 6, half = f.w, lip = face(f.az, f.hi + 0.9).r, sway = (y: number) => f.sway * (A(3.1 + f.az, y * 0.42, 999) + 0.5 * H(f.az, y * 1.1, 999)), run = (y: number) => { let r = 0; for (const k of [-0.6, 0, 0.6]) r = Math.max(r, face(f.az + (((sway(y) + k * half) / 22) * 180) / Math.PI, y).r); return r + 0.12; };
    const path = Array.from({ length: rows + 1 }, (_, i) => { const y = f.hi + ((f.lo - f.hi) * i) / rows; return y > f.hi - 0.3 ? Math.min(lip, run(y) + 0.4) : run(y); });
    for (let i = 1; i < rows; i++) path[i] = Math.max(path[i], path[i - 1] * (f.sway > 0.3 ? 0.35 : 0.7) + path[i] * (f.sway > 0.3 ? 0.65 : 0.3));
    const at = (i: number, k: number): V => { const y = f.hi + ((f.lo - f.hi) * i) / rows, p = spot(f.az, y, path[i]), a = f.az * D, x = sway(y) + k * half; return [p[0] + Math.cos(a) * x, y, p[2] + Math.sin(a) * x]; };
    for (let i = 0; i < rows; i++) {
      const y0 = f.hi + ((f.lo - f.hi) * i) / rows, y1 = f.hi + ((f.lo - f.hi) * (i + 1)) / rows;
      const [a, b, c, d] = [at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1)], put = (p: V[], u: number[], v: number[]) => { s.tri(p[0], p[1], p[2], [0, 1, 2].map((n): [number, number] => [u[n], v[n]])); };
      s.use({ c: "#ffffff", rough: half, mode: 1 });
      put([a, b, c], [-half, half, half], [y0, y0, y1]); put([a, c, d], [-half, half, -half], [y0, y1, y1]);
    }
  }
};
export const pools = (s: Soup) => {
  for (const [az, from, to] of BANKS) {
    const a = az * D, at = (r: number, k: number): V => { const p = spot(az, 0.05, r); return [p[0] + Math.cos(a) * k, p[1], p[2] + Math.sin(a) * k]; };
    s.use({ c: "#ffffff", rough: 0.1 }).quad(at(from - 1.5, -1.5), at(from - 1.5, 1.5), at(to, 1.7), at(to, -1.7));
  }
  for (const i of [5, 6]) {
    const p = T_WATER[i].p.slice(0, -1), v2 = p.map((q) => new T.Vector2(...q));
    for (const f of T.ShapeUtils.triangulateShape(v2, [])) {
      const t = f.map((k): V => [p[k][0], -0.12, p[k][1]]);
      s.use({ c: "#ffffff", rough: 0.1 });
      const up = (t[1][2] - t[0][2]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]) > 0;
      if (up) s.tri(t[0], t[1], t[2]); else s.tri(t[0], t[2], t[1]);
    }
  }
};
const bridge = (s: Soup, az: number, top: number, wide: number, span: number, r: number) => {
  const a = az * D, at = (x: number, y: number, d: number): V => { const p = spot(az, y, r + d); return [p[0] + Math.cos(a) * x, y, p[2] + Math.sin(a) * x]; }, n = 10, rise = span * 0.95, base = top - 0.75 - rise;
  const curve = Array.from({ length: n + 1 }, (_, i): P => { const t = Math.PI * (i / n); return [-Math.cos(t) * span, base + Math.sin(t) * rise]; });
  s.use({ c: "#5f594f", rough: 0.95 });
  for (const d of [0.66, -0.7]) {
    const q = (p: V, b: V, c: V, e: V) => (d > 0 ? s.quad(e, c, b, p) : s.quad(p, b, c, e));
    for (let i = 0; i < n; i++) q(at(curve[i][0], curve[i][1], d), at(curve[i + 1][0], curve[i + 1][1], d), at(curve[i + 1][0], top, d), at(curve[i][0], top, d));
    for (const k of [-1, 1]) { const [x0, x1] = k < 0 ? [-wide, -span] : [span, wide]; q(at(x0, -0.6, d), at(x1, -0.6, d), at(x1, top, d), at(x0, top, d)); }
    q(at(-span, -0.6, d), at(-span + 0.01, -0.6, d), at(-span + 0.01, base, d), at(-span, base, d));
  }
  for (let i = 0; i < n; i++) s.quad(at(curve[i][0], curve[i][1], -0.7), at(curve[i + 1][0], curve[i + 1][1], -0.7), at(curve[i + 1][0], curve[i + 1][1], 0.66), at(curve[i][0], curve[i][1], 0.66));
  s.bar(at(-wide, top + 0.15, 0), at(wide, top + 0.15, 0), 1.6, 0.3);
};
export const arches = (s: Soup) => {
  for (const b of BRIDGES()) bridge(s, ...b);
};
export const foot = (): Solid[] => {
  const p = Array.from({ length: 36 }, (_, i): P => { const q = spot(i * 10, 0.6, Math.max(...[-4, -2, 0, 2, 4].flatMap((d) => [0.3, 1, 1.7].map((y) => face(i * 10 + d, y).raw)))); return [q[0], q[2]]; });
  return p.map((a, i) => ({ a, b: p[(i + 1) % 36] }));
};
