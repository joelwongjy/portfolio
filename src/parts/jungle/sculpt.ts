import * as T from "three";

import { fill } from "../../core/tools";
import { noise } from "../moat/kit";

type N3 = [number, number, number];
export type Lump = { a: N3; b?: N3; r: number | N3; to?: number };

const dist = (l: Lump, x: number, y: number, z: number) => {
  if (Array.isArray(l.r)) { const [u, v, w] = [(x - l.a[0]) / l.r[0], (y - l.a[1]) / l.r[1], (z - l.a[2]) / l.r[2]], k = Math.hypot(u, v, w), g = Math.hypot(u / l.r[0], v / l.r[1], w / l.r[2]) || 1e-6; return (k * (k - 1)) / g; }
  const b = l.b ?? l.a, [dx, dy, dz] = [b[0] - l.a[0], b[1] - l.a[1], b[2] - l.a[2]], t = Math.min(1, Math.max(0, ((x - l.a[0]) * dx + (y - l.a[1]) * dy + (z - l.a[2]) * dz) / (dx * dx + dy * dy + dz * dz || 1)));
  return Math.hypot(x - l.a[0] - dx * t, y - l.a[1] - dy * t, z - l.a[2] - dz * t) - (l.r + ((l.to ?? l.r) - l.r) * t);
};

export const sculpt = (lumps: Lump[], step: number, soft: number, paint: (x: number, y: number, z: number) => N3, rough = 0.6) => {
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (const l of lumps) for (const p of [l.a, l.b ?? l.a]) for (let i = 0; i < 3; i++) { const r = Array.isArray(l.r) ? l.r[i] : Math.max(l.r, l.to ?? 0); lo[i] = Math.min(lo[i], p[i] - r); hi[i] = Math.max(hi[i], p[i] + r); }
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / step) + 5), at = (i: number, k: number) => lo[k] + (i - 2) * step;
  const field = (x: number, y: number, z: number) => {
    let d = 1e3;
    for (const l of lumps) { const e = dist(l, x, y, z), h = Math.max(0, soft - Math.abs(d - e)) / soft; d = Math.min(d, e) - h * h * soft * 0.25; }
    return d;
  };
  const crease = (x: number, y: number, z: number) => (noise(x * 9, y * 14, z * 9) - 0.5) * 0.014 + (noise(x * 22, y * 34, z * 22) - 0.5) * 0.007;
  const grid = new Float32Array(n[0] * n[1] * n[2]), id = (i: number, j: number, k: number) => (k * n[1] + j) * n[0] + i;
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) grid[id(i, j, k)] = field(at(i, 0), at(j, 1), at(k, 2));
  const point = new Int32Array(grid.length).fill(-1), p: number[] = [], normal: number[] = [], c: number[] = [], kind: number[] = [], idx: number[] = [];
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let [x, y, z, hit] = [0, 0, 0, 0];
    const v = (q: number) => grid[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))];
    for (let q = 0; q < 8; q++) for (const bit of [1, 2, 4]) { if (q & bit) continue; const a = v(q), b = v(q | bit); if (a < 0 === b < 0) continue; const t = a / (a - b); x += (q & 1) + (bit === 1 ? t : 0); y += ((q >> 1) & 1) + (bit === 2 ? t : 0); z += (q >> 2) + (bit === 4 ? t : 0); hit++; }
    if (!hit) continue;
    point[id(i, j, k)] = p.length / 3;
    const [px, py, pz] = [at(i + x / hit, 0), at(j + y / hit, 1), at(k + z / hit, 2)], e = 0.02, f = (a: number, b: number, d: number) => field(a, b, d) + crease(a, b, d);
    const [gx, gy, gz] = [f(px + e, py, pz) - f(px - e, py, pz), f(px, py + e, pz) - f(px, py - e, pz), f(px, py, pz + e) - f(px, py, pz - e)], l = Math.hypot(gx, gy, gz) || 1;
    p.push(px, py, pz); normal.push(gx / l, gy / l, gz / l); c.push(...paint(px, py, pz)); kind.push(0.5, 1 - 5 * Math.max(0, crease(px, py, pz)), 0, rough);
  }
  const quad = (a: number, b: number, d: number, e: number, flip: boolean) => { if (Math.min(a, b, d, e) < 0) return; if (flip) idx.push(a, d, b, a, e, d); else idx.push(a, b, d, a, d, e); };
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const a = grid[id(i, j, k)] < 0;
    if (a !== grid[id(i + 1, j, k)] < 0) quad(point[id(i, j - 1, k - 1)], point[id(i, j, k - 1)], point[id(i, j, k)], point[id(i, j - 1, k)], !a);
    if (a !== grid[id(i, j + 1, k)] < 0) quad(point[id(i - 1, j, k - 1)], point[id(i - 1, j, k)], point[id(i, j, k)], point[id(i, j, k - 1)], !a);
    if (a !== grid[id(i, j, k + 1)] < 0) quad(point[id(i - 1, j - 1, k)], point[id(i, j - 1, k)], point[id(i, j, k)], point[id(i - 1, j, k)], !a);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(normal, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  g.setAttribute("aKind", new T.Uint8BufferAttribute(fill(new Uint8Array(kind.length), (i) => (i % 4 === 2 ? kind[i] * 50 : Math.min(1, Math.max(0, kind[i])) * 255)), 4, true)); g.setIndex(idx);
  return g;
};
