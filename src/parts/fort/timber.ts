import { pace } from "../../core/pace";
import * as T from "three";

import { solid } from "../halls/parts";
import { dim, mix, NO, rgb, type Kit, type Mat, type Rgb, type V2, type V3 } from "../shops/kit";

export const C = {
  log: rgb("#a07c58"), old: rgb("#86694c"), cut: rgb("#b39a78"), dark: rgb("#2b211a"), night: rgb("#17120f"), deck: rgb("#8a7763"), raw: rgb("#8d7a64"), shake: rgb("#ffffff"),
  white: rgb("#ece5d6"), gold: rgb("#c4923a"), black: rgb("#1a1817"), adobe: rgb("#d9b78e"), cream: rgb("#e6d3b0"), clay: rgb("#b4633f"), teal: rgb("#2f6a68"),
};
type Shade = { inv: T.Matrix4; b: number[]; v: number };
const shades = new WeakMap<Kit, Shade[]>();
export const shade = (k: Kit, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, v: number) => { const l = shades.get(k) ?? []; l.push({ inv: k.m.clone().invert(), b: [x0, x1, y0, y1, z0, z1], v }); shades.set(k, l); };
export const darken = async (k: Kit) => {
  const p = new T.Vector3(), list = shades.get(k) ?? [];
  for (const s of k.soups.values()) for (let i = 0; i < s.n; i++) {
    if (!(i & 255) && pace.due()) await pace.rest();
    const [x, y, z] = [s.p[i * 3], s.p[i * 3 + 1], s.p[i * 3 + 2]]; let v = 1;
    for (const h of list) { p.set(x, y, z).applyMatrix4(h.inv); const b = h.b; if (p.x > b[0] && p.x < b[1] && p.y > b[2] && p.y < b[3] && p.z > b[4] && p.z < b[5]) v = Math.min(v, h.v); }
    s.c[i * 4 + 3] = Math.round(s.c[i * 4 + 3] * v);
  }
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const go = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export const log = (k: Kit, a: V3, b: V3, r: number, c: Rgb, o: { seg?: number; tip?: number; ends?: string; taper?: number } = {}) => {
  const want = o.seg ?? 8, seg = want < 7 ? want : r > 0.1 ? 14 : 10, t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), x = unit(cross(Math.abs(t[1]) > 0.9 ? [1, 0, 0.1] : [0.05, 1, 0.1], t)), y = cross(t, x), L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), s = k.soup("wood"), slip = k.rnd() * 9, spin = k.rnd() * 6, col = dim(c, 0.82 + k.rnd() * 0.34), pale = mix(dim(c, 1.1), C.cut, 0.6), ends = o.ends ?? "ab";
  const ring = (p: V3, R: number, u: number, lean = 0, cc = col) => Array.from({ length: seg + 1 }, (_, i) => { const q = (i / seg) * Math.PI * 2 + spin, d: V3 = [x[0] * Math.cos(q) + y[0] * Math.sin(q), x[1] * Math.cos(q) + y[1] * Math.sin(q), x[2] * Math.cos(q) + y[2] * Math.sin(q)]; return k.put(s, [p[0] + d[0] * R, p[1] + d[1] * R, p[2] + d[2] * R], unit([d[0] + t[0] * lean, d[1] + t[1] * lean, d[2] + t[2] * lean]), u + slip, (q - spin) * r + slip, cc); });
  const join = (m: number[], n: number[]) => { for (let i = 0; i < seg; i++) { s.tri(m[i], m[i + 1], n[i + 1]); s.tri(m[i], n[i + 1], n[i]); } };
  const tip = o.tip ?? 0, end = go(a, b, 1 - tip / L), R1 = r * (o.taper ?? 0.94), lo = ring(a, r, 0), hi = ring(end, R1, L - tip);
  join(lo, hi);
  if (tip) join(ring(end, R1, L - tip, 0.35, pale), ring(b, 0.012, L, 0.35, pale));
  for (const e of ends) {
    if (e === "b" && tip) continue;
    const p = e === "a" ? a : b, n: V3 = e === "a" ? [-t[0], -t[1], -t[2]] : t, R = e === "a" ? r : R1, mid = k.put(s, p, n, 0, -100, pale), ids = Array.from({ length: seg + 1 }, (_, i) => { const q = (i / seg) * Math.PI * 2 + spin, u = Math.cos(q) * R, v = Math.sin(q) * R; return k.put(s, [p[0] + x[0] * u + y[0] * v, p[1] + x[1] * u + y[1] * v, p[2] + x[2] * u + y[2] * v], n, u, v - 100, pale); });
    for (let i = 0; i < seg; i++) if (e === "a") s.tri(mid, ids[i + 1], ids[i]); else s.tri(mid, ids[i], ids[i + 1]);
  }
};

export const stockade = (k: Kit, path: V2[], h: number, fine: boolean, walk = true) => {
  for (let i = 1; i < path.length; i++) {
    const [p, q] = [path[i - 1], path[i]], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(2, Math.round(L / (fine ? 0.29 : 0.5))), dx = (q[0] - p[0]) / L, dz = (q[1] - p[1]) / L;
    for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, H = h + (k.rnd() - 0.5) * 0.34, lean = (k.rnd() - 0.5) * 0.05; log(k, [p[0] + (q[0] - p[0]) * t, -0.05, p[1] + (q[1] - p[1]) * t], [p[0] + (q[0] - p[0]) * t + dx * lean, H, p[1] + (q[1] - p[1]) * t + dz * lean], (L / n) * (0.5 + k.rnd() * 0.06), C.log, { seg: fine ? 7 : 4, tip: 0.34, ends: "" }); }
    if (fine) for (const y of [0.8, h - 0.85]) for (const s of [1, -1]) log(k, [p[0] - dz * 0.2 * s, y, p[1] + dx * 0.2 * s], [q[0] - dz * 0.2 * s, y + 0.04, q[1] + dx * 0.2 * s], 0.065, C.old, { seg: 5 });
  }
  if (walk) solid(k, path);
};

export const shakes = (k: Kit, a: V3, b: V3, c: V3, d: V3, fine: boolean, col: Rgb = C.shake) => {
  const u = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), m = go(d, c, 0.5), m0 = go(a, b, 0.5), S = Math.hypot(m[0] - m0[0], m[1] - m0[1], m[2] - m0[2]), n = unit(cross(u, [m[0] - m0[0], m[1] - m0[1], m[2] - m0[2]])), rows = Math.max(1, Math.round(S / 0.24)), step = fine ? 1 : rows, slip = Math.floor(k.rnd() * 60) * 0.17, base = Math.floor(k.rnd() * 40);
  const up = (p: V3, l: number): V3 => [p[0] + n[0] * l, p[1] + n[1] * l, p[2] + n[2] * l], at = (p: V3) => (p[0] - a[0]) * u[0] + (p[1] - a[1]) * u[1] + (p[2] - a[2]) * u[2] + slip;
  for (let r = 0; r < rows; r += step) {
    const p = go(a, d, r / rows), q = go(b, c, r / rows), s = go(b, c, Math.min(1, (r + step) / rows)), t = go(a, d, Math.min(1, (r + step) / rows)), v0 = (base + r) * 0.24, v1 = v0 + step * 0.24;
    k.quad("stone", up(p, 0.045), up(q, 0.045), up(s, 0.004), up(t, 0.004), col, { uv: [[at(p), v0], [at(q), v0], [at(s), v1], [at(t), v1]] });
    if (fine) k.quad("stone", p, q, up(q, 0.045), up(p, 0.045), dim(col, 0.55), { uv: [[at(p), v0], [at(q), v0], [at(q), v0 + 0.03], [at(p), v0 + 0.03]] });
  }
};

export const tiles = (k: Kit, a: V3, b: V3, c: V3, d: V3, fine: boolean, col: Rgb = C.clay) => {
  if (!fine) { k.quad("tile", a, b, c, d, col); return; }
  const u = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), up0: V3 = [(d[0] + c[0] - a[0] - b[0]) / 2, (d[1] + c[1] - a[1] - b[1]) / 2, (d[2] + c[2] - a[2] - b[2]) / 2], S = Math.hypot(...up0), v = unit(up0), n = unit(cross(u, v)), L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), cols = Math.max(1, Math.round(L / 0.27)), rows = Math.max(1, Math.round(S / 0.42)), s = k.soup("tile");
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const tone = mix(dim(col, 0.74 + k.rnd() * 0.5), C.cream, k.rnd() * 0.16), ids: number[][] = [[], []];
    for (let j = 0; j <= 5; j++) {
      const f = j / 5, q = Math.PI * f * 1.0, h = Math.sin(q) * 0.085, nx = -Math.cos(q) * 0.9, nz = Math.max(0.25, Math.sin(q));
      for (const e of [0, 1]) { const t = (r + e) / rows, l = go(go(a, d, t), go(b, c, t), (i + f) / cols), lift = h * (e ? 0.8 : 1) + (e ? 0.0 : 0.035); ids[e].push(k.put(s, [l[0] + n[0] * lift, l[1] + n[1] * lift, l[2] + n[2] * lift], unit([u[0] * nx + n[0] * nz, u[1] * nx + n[1] * nz, u[2] * nx + n[2] * nz]), (i + f) * 0.27, (r + e) * 0.42, tone)); }
    }
    for (let j = 0; j < 5; j++) { s.tri(ids[0][j], ids[0][j + 1], ids[1][j + 1]); s.tri(ids[0][j], ids[1][j + 1], ids[1][j]); }
    const mid = go(go(a, d, r / rows), go(b, c, r / rows), (i + 0.5) / cols), o = k.put(s, mid, [-v[0], -v[1], -v[2]], 0, 0, dim(tone, 0.35));
    const lip = ids[0].map((id) => { const e = k.m.clone().invert(), w = new T.Vector3(s.p[id * 3], s.p[id * 3 + 1], s.p[id * 3 + 2]).applyMatrix4(e); return k.put(s, [w.x, w.y, w.z], [-v[0], -v[1], -v[2]], 0, 0, dim(tone, 0.45)); });
    for (let j = 0; j < 5; j++) s.tri(o, lip[j + 1], lip[j]);
  }
};

export const lid = (k: Kit, plan: V2[], y: number, c: Rgb, mat: Mat = "soft") => {
  const s = k.soup(mat), ids = plan.map(([x, z]) => k.put(s, [x, y, z], [0, 1, 0], x, z, c, 1, NO, NO, NO, NO));
  for (const [a, b, d] of T.ShapeUtils.triangulateShape(plan.map(([x, z]) => new T.Vector2(x, -z)), [])) {
    const [p, q, r] = [plan[a], plan[b], plan[d]], up = (q[1] - p[1]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[1] - p[1]) > 0;
    if (up) s.tri(ids[a], ids[b], ids[d]); else s.tri(ids[a], ids[d], ids[b]);
  }
};
