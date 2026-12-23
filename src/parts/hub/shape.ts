import * as T from "three";

import type { P } from "../../core/plan";

export type Poly = P[];
export type Station = { x: number; z: number; nx: number; nz: number; s: number };

export const smooth = (points: P[], side: number, closed = false, tight = 0.3, long = 1.25): Station[] => {
  const dense: P[] = [];
  const n = points.length;
  const sharp = (i: number) => {
    if (!closed && (i <= 0 || i >= n - 1)) return true;
    const a = points[(i - 1 + n) % n], p = points[(i + n) % n], b = points[(i + 1) % n], u = Math.atan2(p[1] - a[1], p[0] - a[0]), v = Math.atan2(b[1] - p[1], b[0] - p[0]);
    return Math.abs(Math.atan2(Math.sin(v - u), Math.cos(v - u))) > 0.6;
  };
  for (let i = 0; i < n; i++) {
    const p = points[i], q = points[(i + 1) % n];
    dense.push(p);
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]), g = Math.min(0.35, d * 0.3);
    if (d < 0.6 || (!closed && i === n - 1)) continue;
    if (sharp(i)) dense.push([p[0] + ((q[0] - p[0]) * g) / d, p[1] + ((q[1] - p[1]) * g) / d]);
    if (sharp(i + 1)) dense.push([q[0] - ((q[0] - p[0]) * g) / d, q[1] - ((q[1] - p[1]) * g) / d]);
  }
  const curve = new T.CatmullRomCurve3(dense.map(([x, z]) => new T.Vector3(x, 0, z)), closed, "centripetal");
  const m = dense.length - (closed ? 0 : 1), out: P[] = [];
  for (let i = 0; i < m; i++) {
    const a = dense[i], b = dense[(i + 1) % dense.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const k = Math.max(1, Math.ceil(d / (d > 3 ? long : tight)));
    for (let j = 0; j < k; j++) { const v = curve.getPoint((i + j / k) / m); out.push([v.x, v.z]); }
  }
  if (!closed) out.push(points[n - 1]);
  else out.push(out[0]);
  let s = 0;
  return out.map((p, i) => {
    const l = out.length, a = out[closed && i === 0 ? l - 2 : Math.max(0, i - 1)], b = out[closed && i === l - 1 ? 1 : Math.min(l - 1, i + 1)];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    if (i) s += Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]);
    return { x: p[0], z: p[1], nx: ((b[1] - a[1]) / d) * side, nz: (-(b[0] - a[0]) / d) * side, s };
  });
};
export const at = (q: Station, t: number): P => [q.x + q.nx * t, q.z + q.nz * t];
export const area = (p: Poly) => p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - r[0] * q[1]; }, 0) / 2;
export const ccw = (p: Poly) => (area(p) < 0 ? [...p].reverse() : p);
const half = (p: Poly, ax: number, az: number, bx: number, bz: number, keep: number): Poly => {
  const out: Poly = [], ex = bx - ax, ez = bz - az;
  const f = (q: P) => (ex * (q[1] - az) - ez * (q[0] - ax)) * keep;
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], u = f(a), v = f(b);
    if (u >= 0) out.push(a);
    if ((u > 0 && v < 0) || (u < 0 && v > 0)) { const t = u / (u - v); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
};
const solid = (p: Poly) => {
  if (p.length < 3) return false;
  let long = 0;
  for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; long = Math.max(long, Math.hypot(q[0] - p[i][0], q[1] - p[i][1])); }
  return Math.abs(area(p)) > long * 0.0015;
};
const box = (p: Poly) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of p) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };
const apart = (a: number[], b: number[]) => a[0] >= b[2] || b[0] >= a[2] || a[1] >= b[3] || b[1] >= a[3];
export const intersect = (p: Poly, c: Poly): Poly => {
  if (apart(box(p), box(c))) return [];
  let r = p;
  for (let i = 0; i < c.length && r.length; i++) { const a = c[i], b = c[(i + 1) % c.length]; r = half(r, a[0], a[1], b[0], b[1], 1); }
  return solid(r) ? r : [];
};
export const subtract = (pieces: Poly[], cuts: Poly[]): Poly[] => {
  const boxes = cuts.map(box);
  let out = pieces;
  cuts.forEach((c, k) => {
    const next: Poly[] = [];
    for (const p of out) {
      if (apart(box(p), boxes[k]) || !intersect(p, c).length) { next.push(p); continue; }
      let rest = p;
      for (let i = 0; i < c.length && rest.length; i++) {
        const a = c[i], b = c[(i + 1) % c.length], off = half(rest, a[0], a[1], b[0], b[1], -1);
        if (solid(off)) next.push(off);
        rest = half(rest, a[0], a[1], b[0], b[1], 1);
      }
    }
    out = next;
  });
  return out;
};
export const split = (poly: Poly, holes: Poly[] = []): Poly[] => {
  const v = (p: Poly) => p.map(([x, z]) => new T.Vector2(x, z));
  const all = [poly, ...holes].flat();
  return T.ShapeUtils.triangulateShape(v(poly), holes.map(v)).map((f) => ccw(f.map((i) => all[i]))).filter(solid);
};
export const grid = (pieces: Poly[], cell: number): Poly[] => pieces.flatMap((p) => {
  const [a, b, c, d] = box(p), out: Poly[] = [];
  for (let i = Math.floor(a / cell); i * cell < c; i++) {
    const s = half(half(p, i * cell, 0, i * cell, 1, -1), (i + 1) * cell, 0, (i + 1) * cell, 1, 1);
    if (!solid(s)) continue;
    for (let j = Math.floor(b / cell); j * cell < d; j++) { const q = half(half(s, 0, j * cell, 1, j * cell, 1), 0, (j + 1) * cell, 1, (j + 1) * cell, -1); if (solid(q)) out.push(q); }
  }
  return out;
});
export const ribbon = (line: Station[], a: number, b: number): Poly[] => line.slice(1).map((q, i) => ccw([at(line[i], a), at(q, a), at(q, b), at(line[i], b)])).filter(solid);
export const inside = (p: Poly, x: number, z: number) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
};
export const scraps = (holes: Poly[], [x0, z0, x1, z1]: number[], least: number) => {
  const e = 0.25, w = Math.ceil((x1 - x0) / e), h = Math.ceil((z1 - z0) / e), group = new Int32Array(w * h), size = [0], edge = new Set<number>();
  for (const p of holes) {
    const [a, b, c, d] = box(p);
    for (let j = Math.max(0, Math.floor((b - z0) / e)); j <= Math.min(h - 1, Math.floor((d - z0) / e)); j++) for (let i = Math.max(0, Math.floor((a - x0) / e)); i <= Math.min(w - 1, Math.floor((c - x0) / e)); i++) if (inside(p, x0 + (i + 0.5) * e, z0 + (j + 0.5) * e)) group[j * w + i] = -1;
  }
  for (let k = 0; k < w * h; k++) {
    if (group[k]) continue;
    const id = size.push(0) - 1, todo = [k];
    group[k] = id;
    while (todo.length) {
      const q = todo.pop()!, i = q % w;
      size[id]++;
      if (!i || i === w - 1 || q < w || q >= w * (h - 1)) edge.add(id);
      for (const n of [i ? q - 1 : -1, i < w - 1 ? q + 1 : -1, q - w, q + w]) if (n >= 0 && n < w * h && !group[n]) { group[n] = id; todo.push(n); }
    }
  }
  return (p: Poly) => {
    const x = p.reduce((n, q) => n + q[0], 0) / p.length, z = p.reduce((n, q) => n + q[1], 0) / p.length, i = Math.floor((x - x0) / e), j = Math.floor((z - z0) / e);
    let best = 0;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const id = i + u >= 0 && i + u < w && j + v >= 0 && j + v < h ? group[(j + v) * w + i + u] : 0; if (id > 0) best = Math.max(best, edge.has(id) ? 1e9 : size[id]); }
    return best * e * e < least && z > z0 && z < z1;
  };
};

export class Field {
  readonly data: Float32Array;
  constructor(readonly x0: number, readonly z0: number, readonly w: number, readonly h: number, readonly cell: number, far: number) { this.data = new Float32Array(w * h).fill(far); }
  near(ax: number, az: number, bx: number, bz: number, reach: number) {
    const { x0, z0, w, h, cell, data } = this, dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz || 1;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - x0) / cell)), i1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + reach - x0) / cell));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - reach - z0) / cell)), j1 = Math.min(h - 1, Math.ceil((Math.max(az, bz) + reach - z0) / cell));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = x0 + i * cell, z = z0 + j * cell, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l));
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < data[j * w + i]) data[j * w + i] = d;
    }
  }
  get(x: number, z: number) {
    const { x0, z0, w, h, cell, data } = this;
    const u = Math.min(w - 1.001, Math.max(0, (x - x0) / cell)), v = Math.min(h - 1.001, Math.max(0, (z - z0) / cell)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * w + i;
    return (data[k] * (1 - a) + data[k + 1] * a) * (1 - b) + (data[k + w] * (1 - a) + data[k + w + 1] * a) * b;
  }
}
