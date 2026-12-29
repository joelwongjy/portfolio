import { pace } from "../../core/pace";
import * as T from "three";

import { noise, rough } from "../moat/kit";
import { gapAt, HALF, LENGTH, openTo, point, S, side, type V } from "./path";

export const ROAR = 232;
export const FROM = S.lift - 4.5, TO = S.out + 11;
const STEP = 0.5, COUNT = Math.ceil(LENGTH / STEP), bump = (s: number, at: number, w: number) => Math.exp(-(((s - at) / w) ** 2));
const blur = (a: number[], n: number) => a.map((_, i) => { let t = 0; for (let j = -n; j <= n; j++) t += a[(i + j + a.length) % a.length]; return t / (2 * n + 1); });
const gate = Array.from({ length: COUNT }, (_, i) => (openTo(i * STEP) ? 1 : 0));
const ajar = blur(gate, 2).map((v, i) => (gate[i] ? v : 0)), day = blur(Array.from({ length: COUNT }, (_, i) => { const s = i * STEP; return s < FROM + 4 || s > TO - 3 ? 1.6 : openTo(s) ? 1 : 0; }), 7);
const look = (a: number[], s: number) => { const x = (((s % LENGTH) + LENGTH) % LENGTH) / STEP, i = Math.floor(x) % COUNT, f = x - Math.floor(x); return a[i] * (1 - f) + a[(i + 1) % COUNT] * f; };
export const openness = (s: number) => look(ajar, s);
export const daylight = (s: number) => Math.min(1, look(day, s));

type Q = [number, number];
const ring = (s: number): Q[] => {
  const o = openness(s), W = Math.max(HALF + 0.55, Math.min(6, gapAt(s) + 0.45)), big = bump(s, ROAR, 6), l = 1 + big * 1.7, h = big * 1.3;
  const mix = (a: Q, b: Q): Q => [a[0] + (b[0] - a[0]) * o, a[1] + (b[1] - a[1]) * o], m: Q = [1.95, 1.1];
  return [
    [0, -0.46], [-1.3 * l, -0.46], [-1.75 * l, -0.05], [-1.95 * l, 1.1 + h * 0.4], [-1.7 * l, 2.2 + h], [-0.9 * l, 2.75 + h], [0, 2.9 + h],
    mix([0.9, 2.75 + h * 0.8], [W * 0.6, 2.8]), mix([1.7, 2.2 + h * 0.4], [W - 0.2, 2.55]), mix(m, [W, 2.75]), mix(m, [W - 0.35, 3.2]), mix(m, [0.4, 3.9]),
    mix(m, [0.2, -1.2]), mix(m, [W - 0.25, -0.75]), mix(m, [W, 0.12]), mix([1.75, -0.05], [W - 0.3, 0.3]), mix([1.5, -0.4], [W - 0.65, -0.12]), mix([1.3, -0.46], [W - 1, -0.42]), [0, -0.46],
  ];
};
const SKIP = 11;

export const lining = async (step: number, cut: number) => {
  const n = Math.ceil((TO - FROM) / step), pts: V[][] = [], tone: number[][] = [], p: number[] = [], c: number[] = [], base = new T.Color("#d2cabf"), ember = new T.Color("#d2401a"), amber = new T.Color("#d98a3a");
  for (let i = 0; i <= n; i++) {
    if (pace.due()) await pace.rest(); 
    const s = FROM + ((TO - FROM) * i) / n, r = ring(s), row: V[] = [], shade: number[] = [], lit = daylight(s);
    for (let k = 0; k < r.length - 1; k++) for (let j = 0; j < (k === r.length - 2 ? cut + 1 : cut); j++) {
      const f = j / cut, off = r[k][0] + (r[k + 1][0] - r[k][0]) * f, up = r[k][1] + (r[k + 1][1] - r[k][1]) * f, q = side(s, off, up), under = up < -0.3 && Math.abs(off) < 1.3 ? 0.12 : 1;
      const d = under * (Math.max(0, noise(q[0] * 0.55, q[1] * 0.55, q[2] * 0.55) - 0.25) * 0.75 + (rough(q[0] * 1.6, q[1] * 1.6, q[2] * 1.6) + 0.5) * 0.28), ox = off, oy = up - 1.2, l = Math.hypot(ox, oy) || 1;
      row.push(side(s, off + (ox / l) * d, up + (oy / l) * d));
      const outer = off > 0.6 ? Math.min(1, (off - 0.6) / 2) * openness(s) : 0;
      shade.push(Math.min(1, 0.24 + lit * 0.42 + outer * 0.5) * (up < 0 ? 0.8 : 1));
    }
    pts.push(row); tone.push(shade);
  }
  const w = pts[0].length, tint = new T.Color(), a = new T.Vector3(), b = new T.Vector3(), d = new T.Vector3(), nrm: number[] = [];
  const put = (rows: [number, number][]) => {
    const [x, y, z] = rows.map(([i, k]) => pts[i][k]);
    const m = [(x[0] + y[0] + z[0]) / 3, (x[1] + y[1] + z[1]) / 3, (x[2] + y[2] + z[2]) / 3];
    if ([m as V, x, y, z].some((q) => blocked(q[0], q[1], q[2]))) return;
    a.set(...x); b.set(...y).sub(a); d.set(...z).sub(a); b.cross(d); if (b.lengthSq() < 1e-7) return; b.normalize();
    for (const [i, k] of rows) {
      const q = pts[i][k], s = FROM + ((TO - FROM) * i) / n;
      p.push(...q); nrm.push(b.x, b.y, b.z);
      tint.copy(base).multiplyScalar(tone[i][k]);
      for (const [at, colour, power] of LAMPS) { const h = Math.hypot(q[0] - at[0], q[1] - at[1], q[2] - at[2]); if (Math.abs(s - at[3]) < 14) tint.lerp(colour === 1 ? ember : amber, Math.min(0.85, power / (1 + h * h * 0.55))); }
      c.push(tint.r, tint.g, tint.b);
    }
  };
  for (let i = 0; i < n; i++) for (let k = 0; k < w - 1; k++) {
    if (pace.due()) await pace.rest(); 
    if (Math.floor(k / cut) === SKIP) continue;
    if ((i + k) & 1) { put([[i, k], [i + 1, k], [i, k + 1]]); put([[i, k + 1], [i + 1, k], [i + 1, k + 1]]); } else { put([[i, k], [i + 1, k], [i + 1, k + 1]]); put([[i, k], [i + 1, k + 1], [i, k + 1]]); }
  }
  const g = new T.BufferGeometry(), count = p.length / 3;
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(nrm, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  g.setAttribute("aMat", new T.Float32BufferAttribute(Float32Array.from({ length: count * 3 }, (_, i) => (i % 3 ? 0 : 1)), 3)); g.setAttribute("uv", new T.Float32BufferAttribute(Float32Array.from({ length: count * 2 }, (_, i) => i % 2), 2));
  return g;
};

export const LAMPS: [[number, number, number, number], number, number][] = [];
for (let s = FROM + 10, last = -99; s < TO - 6; s += 1) if (daylight(s) < 0.12 && s - last > 11 && Math.abs(s - ROAR) > 9) { last = s; LAMPS.push([[...side(s, -1.55, 1.95), s] as [number, number, number, number], 0, 0.55]); }
for (const [d, off, up] of [[-1.6, -4.2, 1.9], [1.8, -4.3, 1.5]]) LAMPS.push([[...side(ROAR + d, off, up), ROAR + d] as [number, number, number, number], 1, 1.6]);

const SPOTS = Array.from({ length: Math.ceil(LENGTH / 0.5) }, (_, i) => { const s = i * 0.5, p = point(s, new T.Vector3()), q = point(s + 0.5, new T.Vector3()), l = Math.hypot(q.x - p.x, q.z - p.z); return [p.x, p.y, p.z, (q.x - p.x) / l, (q.z - p.z) / l, (q.y - p.y) / l]; });
const box = new Map<string, number[][]>();
for (const q of SPOTS) for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = `${Math.floor(q[0] / 2) + a},${Math.floor(q[2] / 2) + b}`, c = box.get(k); if (c) c.push(q); else box.set(k, [q]); }
export const blocked = (x: number, y: number, z: number, wide = 1.1, low = 0.3, tall = 2.05) => {
  for (const [px, py, pz, tx, tz, up] of box.get(`${Math.floor(x / 2)},${Math.floor(z / 2)}`) ?? []) { const dx = x - px, dz = z - pz; const along = dx * tx + dz * tz, h = y - py - along * up; if (Math.abs(along) < 0.4 && Math.abs(-dx * tz + dz * tx) < wide && h > -low && h < tall) return true; }
  return false;
};
