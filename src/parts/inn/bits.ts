import { T_BUILDINGS, T_PARTS } from "../../core/tomorrow-plan";
import { dim, mix, rgb, type Kit, type Rgb, type V2, type V3 } from "../shops/kit";

export const C = {
  white: rgb("#f2ecdf"), pink: rgb("#efcdb6"), peach: rgb("#f0cdb0"), rose: rgb("#ad6b79"), pale: rgb("#dd9aa0"), red: rgb("#8f2a30"), sage: rgb("#9db8a4"), cream: rgb("#f0dfba"), black: rgb("#14161f"), bronze: rgb("#43302a"), gold: rgb("#e0a93a"),
  brick: rgb("#d59a86"), wood: rgb("#3a1a12"), floor: rgb("#8c6a5c"), sign: rgb("#b87a7d"), moss: rgb("#8b9d93"), frieze: rgb("#f0be93"), green: rgb("#4c5c54"), roof: rgb("#8f8a80"), drape: rgb("#a34450"), stucco: rgb("#e6d8c2"), lead: rgb("#1c1a1b"),
};
export const LAMP: Rgb = [1, 0.8, 0.52];
export const FLOOR = 0.76, EAVE = 4.13, HEAD = 3.6;

export const turned = (p: V2[]): V2[] => {
  const q = p.length > 1 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 0.01 ? p.slice(0, -1) : p.slice();
  let s = 0;
  q.forEach((a, i) => { const b = q[(i + 1) % q.length]; s += a[0] * b[1] - b[0] * a[1]; });
  return s < 0 ? q : q.reverse();
};
export const PLAN = (T_BUILDINGS[0].p as V2[]).slice(0, 41);
export const partOf = (i: number) => turned(T_PARTS[i].p as V2[]);

export const shift = (path: V2[], d: number, closed = true): V2[] => {
  const n = path.length, norm = (a: V2, b: V2): V2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
  return path.map((v, i) => {
    const p = closed || i ? norm(path[(i + n - 1) % n], v) : norm(v, path[1]), q = closed || i < n - 1 ? norm(v, path[(i + 1) % n]) : p, k = Math.max(0.35, 1 + p[0] * q[0] + p[1] * q[1]);
    return [v[0] + ((p[0] + q[0]) / k) * d, v[1] + ((p[1] + q[1]) / k) * d];
  });
};

export const quiet = (k: Kit, make: () => void) => { const was = k.chunk; k.chunk = "trim"; make(); k.chunk = was; };
const thin = (p: V2[], e: number): V2[] => {
  if (p.length < 4) return p;
  const a = p[0], b = p[p.length - 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9; let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = l < 1e-6 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((p[i][0] - a[0]) * (b[1] - a[1]) - (p[i][1] - a[1]) * (b[0] - a[0])) / l; if (d > far) { far = d; at = i; } }
  return far < e ? [a, b] : [...thin(p.slice(0, at + 1), e).slice(0, -1), ...thin(p.slice(at), e)];
};
const lean = (p: V2[], e: number): V2[] => { const h = p.length >> 1; return [...thin(p.slice(0, h + 1), e).slice(0, -1), ...thin([...p.slice(h), p[0]], e).slice(0, -1)]; };
export const word = (k: Kit, str: string, font: string, h: number, x: number, y: number, z: number, depth: number, c: Rgb, o: { max?: number; gap?: number; side?: Rgb; keep?: number } = {}) => { const l = k.letters(str, font, h, o.max, o.gap), e = l.height * (o.keep ?? 0.02); k.at(x, y - l.height / 2, z, 0, () => { for (const s of l.shapes) k.extrude("paint", lean(s.outer, e), s.holes.map((q) => lean(q, e)).filter((q) => q.length > 2), 0, depth, c, { b: 0, side: o.side }); }); };

export const along = (k: Kit, a: V2, b: V2, make: (L: number) => void) => { const dx = b[0] - a[0], dz = b[1] - a[1]; k.at(a[0], 0, a[1], Math.atan2(-dz, dx), () => make(Math.hypot(dx, dz))); };
export const spiral = (cx: number, cy: number, r0: number, r1: number, a0: number, turn: number, n: number): V2[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, a = a0 + turn * t, r = r0 + (r1 - r0) * t; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });

export const ribbon = (k: Kit, pts: V2[], w0: number, w1: number, z0: number, z1: number, c: Rgb) => {
  const l: V2[] = [], r: V2[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, t = i / (pts.length - 1), w = (w0 + (w1 - w0) * t) / 2, nx = (-(b[1] - a[1]) / d) * w, ny = ((b[0] - a[0]) / d) * w;
    l.push([p[0] + nx, p[1] + ny]); r.push([p[0] - nx, p[1] - ny]);
  });
  const s = k.soup("paint"), wall = (list: V2[], sign: number) => { for (let i = 1; i < list.length; i++) { const p = list[i - 1], q = list[i], P = sign > 0 ? q : p, Q = sign > 0 ? p : q; k.quad("paint", [P[0], P[1], z0], [Q[0], Q[1], z0], [Q[0], Q[1], z1], [P[0], P[1], z1], c); } };
  for (const [z, n] of [[z1, 1], [z0, -1]]) { const ids = l.map((p, i) => [k.put(s, [p[0], p[1], z], [0, 0, n], p[0], p[1], c), k.put(s, [r[i][0], r[i][1], z], [0, 0, n], r[i][0], r[i][1], c)]); for (let i = 1; i < ids.length; i++) { const [a, b] = ids[i - 1], [d, e] = ids[i]; if (n > 0) { s.tri(b, e, d); s.tri(b, d, a); } else { s.tri(b, d, e); s.tri(b, a, d); } } }
  wall(l, 1); wall(r, -1);
};

const SCROLL: [V2[], number, number][] = [
  [[[1.74, -0.03], [1.46, -0.05], [1.22, -0.12], [1.1, -0.32], [1.03, -0.56], [0.84, -0.79], [0.55, -0.93], [0.26, -0.94], [0, -1.02]], 0.085, 0.11],
  [[[1.34, -0.07], [1.4, -0.22], [1.53, -0.26], [1.6, -0.17]], 0.09, 0.045],
  [[[1.02, -0.02], [0.9, -0.1], [0.86, -0.3], [0.74, -0.5], [0.55, -0.66], [0.31, -0.71], [0.13, -0.62], [0.08, -0.43], [0.17, -0.28], [0.32, -0.3], [0.36, -0.42], [0.27, -0.48]], 0.09, 0.05],
  [[[0.03, -0.03], [0.16, -0.12], [0.19, -0.27]], 0.09, 0.06], [[[0.58, -0.02], [0.52, -0.15], [0.36, -0.2], [0.24, -0.27]], 0.09, 0.06], [[[0.36, -0.72], [0.38, -0.92]], 0.07, 0.07], [[[0.68, -0.58], [0.83, -0.77]], 0.07, 0.07],
];
const DROP: [V2[], number, number][] = [[[[0.56, -0.03], [0.36, -0.05], [0.28, -0.17], [0.36, -0.27]], 0.08, 0.045], [[[0.06, -0.02], [0.11, -0.16], [0.13, -0.32], [0.24, -0.38], [0.29, -0.28]], 0.07, 0.045]];
export const fret = (k: Kit, L: number, y: number, c: Rgb, size = 0.42) => {
  const s = Math.min(size, (L - 0.18) / 3.56), draw = (list: [V2[], number, number][], x: number, q: number) => { for (const [p, a, b] of list) ribbon(k, p.map(([u, v]) => [x + u * s * q, y + v * s] as V2), a * s * 1.18, b * s * 1.25, -0.022, 0.022, c); };
  draw(SCROLL, 0.09, 1); draw(SCROLL, L - 0.09, -1);
  if (L - 0.18 - 3.48 * s < 1.15 * s) return;
  draw(DROP, L / 2, 1); draw(DROP, L / 2, -1); ribbon(k, [[L / 2, y - 0.3 * s], [L / 2, y - 0.46 * s], [L / 2, y - 0.6 * s]], 0.12 * s, 0.17 * s, -0.026, 0.026, c);
};

const VASE: V2[] = [[0.03, 0], [0.032, 0.07], [0.018, 0.12], [0.048, 0.24], [0.04, 0.34], [0.016, 0.46], [0.034, 0.52], [0.03, 0.58]];
export const rail = (k: Kit, x0: number, x1: number, y: number, z: number, c: Rgb) => {
  k.box("paint", x0, x1, y + 0.06, y + 0.13, z - 0.04, z + 0.04, c, { b: 0.01, skip: "lr" }); k.box("paint", x0, x1, y + 0.71, y + 0.79, z - 0.065, z + 0.065, c, { b: 0.015, skip: "lr" });
  const n = Math.max(1, Math.round((x1 - x0) / 0.155)), s = k.soup("paint");
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
    for (const [q, m] of [[0.018, 1], [-0.018, -1]]) { const ids = VASE.map(([r, h]) => [k.put(s, [x - r * 1.25, y + 0.13 + h, z + q], [-0.3, 0, m * 0.95], x, h, c), k.put(s, [x + r * 1.25, y + 0.13 + h, z + q], [0.3, 0, m * 0.95], x + r, h, c)]); for (let j = 1; j < ids.length; j++) { const [a, b] = ids[j - 1], [d, e] = ids[j]; if (m > 0) { s.tri(a, b, e); s.tri(a, e, d); } else { s.tri(a, e, b); s.tri(a, d, e); } } }
  }
};

export const post = (k: Kit, x: number, z: number, y0: number, y1: number, c: Rgb, fine: boolean) => {
  if (!fine) { k.box("paint", x - 0.1, x + 0.1, y0, y1, z - 0.1, z + 0.1, c, { b: 0, skip: "dt" }); return; }
  k.box("paint", x - 0.16, x + 0.16, y0, y0 + 0.1, z - 0.16, z + 0.16, c, { b: 0.015, skip: "d" }); k.box("paint", x - 0.13, x + 0.13, y0 + 0.1, y0 + 0.78, z - 0.13, z + 0.13, c, { b: 0.012, skip: "d" }); k.box("paint", x - 0.155, x + 0.155, y0 + 0.78, y0 + 0.85, z - 0.155, z + 0.155, c, { b: 0.015 });
  const top = y1 - 0.5;
  k.lathe("paint", x, y0 + 0.85, z, [[0.15, 0], [0.15, 0.05], [0.115, 0.09], [0.135, 0.3], [0.098, top - y0 - 1.0], [0.13, top - y0 - 0.95], [0.13, top - y0 - 0.88], [0.1, top - y0 - 0.85]], 8, c, { smooth: 12 });
  k.box("paint", x - 0.16, x + 0.16, top, top + 0.07, z - 0.16, z + 0.16, c, { b: 0.018 }); k.box("paint", x - 0.095, x + 0.095, top + 0.07, y1, z - 0.095, z + 0.095, c, { b: 0.01, skip: "dt" });
  for (const s of [1, -1]) k.box("paint", x - 0.12, x + 0.12, y1 - 0.18 * (s > 0 ? 1 : 1.7), y1 - 0.18 * (s > 0 ? 1 : 1.7) + 0.05, z - 0.12, z + 0.12, c, { b: 0.02 });
};
export const lattice = (k: Kit, x: number, z: number, y0: number, y1: number, c: Rgb, fine: boolean) => {
  const w = 0.22;
  for (const s of [-1, 1]) k.box("paint", x + s * w - 0.045, x + s * w + 0.045, y0, y1, z - 0.045, z + 0.045, c, { b: 0.008, skip: "dt" });
  if (!fine) return;
  const n = Math.round((y1 - y0) / 0.36), h = (y1 - y0) / n;
  for (let i = 0; i < n; i++) for (const s of [1, -1]) { const y = y0 + i * h, a: V3 = [x - s * w, y, z + s * 0.008], b: V3 = [x + s * w, y + h, z + s * 0.008], t = 0.02; for (const m of [1, -1]) { const p: V3[] = [[a[0], a[1] - t, a[2] + m * 0.006], [b[0], b[1] - t, b[2] + m * 0.006], [b[0], b[1] + t, b[2] + m * 0.006], [a[0], a[1] + t, a[2] + m * 0.006]]; if (s * m > 0) k.quad("paint", p[0], p[1], p[2], p[3], c); else k.quad("paint", p[1], p[0], p[3], p[2], c); } }
  k.box("paint", x - w - 0.07, x + w + 0.07, y1 - 0.06, y1, z - 0.07, z + 0.07, c, { b: 0.012 });
};

export const cresting = (k: Kit, path: V2[], y: number, h: number, closed = true, unit = 0.42, only?: (i: number) => boolean) => {
  const n = path.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) if (!only || only(i)) along(k, path[i], path[(i + 1) % n], (L) => {
    k.box("iron", 0, L, y + 0.03, y + 0.05, -0.011, 0.011, C.black, { b: 0, skip: "lr" });
    const m = Math.max(1, Math.round(L / unit)), w = L / m, t = (pts: V2[], r: number) => k.tube("iron", pts.map(([a, b]) => [a, b, 0] as V3), r, 3, C.black);
    for (let j = 0; j <= m; j++) {
      t([[j * w, y], [j * w, y + h]], 0.012); if (j === m) continue;
      const x = (j + 0.5) * w; t(spiral(0, 0, 1, 1, Math.PI, -Math.PI, 7).map(([u, v]) => [x + u * w * 0.48, y + h * (0.3 + v * 0.48)] as V2), 0.011);
      for (const s of [1, -1]) t(([[0.47 * w * s, h * 0.3], ...spiral(0.26 * w * s, h * 0.27, 0.19 * w, 0.07 * w, s > 0 ? -0.3 : Math.PI + 0.3, -s * Math.PI * 1.4, 4)] as V2[]).map(([u, v]) => [x + u, y + v] as V2), 0.01);
    }
  });
};

export type Row = [number, number];
export const loft = (k: Kit, rings: V2[][], ys: number[], mat: "stone" | "paint", c: Rgb, trim: Rgb | null, only?: (i: number) => boolean) => {
  const n = rings[0].length;
  for (let i = 0; i < n; i++) {
    if (trim && (!only || only(i) || only((i + n - 1) % n))) k.tube("paint", ys.map((y, r) => [rings[r][i][0], y, rings[r][i][1]] as V3), 0.085, 6, trim);
    if (only && !only(i)) continue;
    const j = (i + 1) % n, a = rings[0][i], b = rings[0][j], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, u = (p: V2) => (p[0] - a[0]) * ux + (p[1] - a[1]) * uz, off = (p: V2) => (p[0] - a[0]) * uz - (p[1] - a[1]) * ux;
    let run = 0;
    for (let r = 1; r < ys.length; r++) {
      const p = rings[r - 1][i], q = rings[r - 1][j], s = rings[r][j], t = rings[r][i], g = Math.hypot(off(t) - off(p), ys[r] - ys[r - 1]), cut = Math.max(1, Math.round(l / 3)), at = (v: V2, w: V2, f: number): V2 => [v[0] + (w[0] - v[0]) * f, v[1] + (w[1] - v[1]) * f];
      for (let m = 0; m < cut; m++) { const p0 = at(p, q, m / cut), p1 = at(p, q, (m + 1) / cut), t0 = at(t, s, m / cut), t1 = at(t, s, (m + 1) / cut); k.quad(mat, [p0[0], ys[r - 1], p0[1]], [p1[0], ys[r - 1], p1[1]], [t1[0], ys[r], t1[1]], [t0[0], ys[r], t0[1]], c, { uv: [[u(p0), run], [u(p1), run], [u(t1), run + g], [u(t0), run + g]] }); }
      run += g;
    }
  }
  return rings[rings.length - 1];
};
export const slopes = (k: Kit, loop: V2[], rows: Row[], mat: "stone" | "paint", c: Rgb, trim: Rgb | null, only?: (i: number) => boolean) => loft(k, rows.map(([d]) => shift(loop, -d)), rows.map(([, y]) => y), mat, c, trim, only);

export const dormer = (k: Kit, x: number, y: number, z: number, s: number, deep: number, fine: boolean) => quiet(k, () => k.at(x, y, z, 0, () => {
  const T = Math.PI, r = 0.4, R = 0.98, bow = 0.86, arch = (q: number, y0: number, n: number): V2[] => [[-q, y0], ...spiral(0, 1.32, q, q, T, -T, n), [q, y0]], hood = (grow: number, n: number): V2[] => spiral(0, 2.1 - R, R + grow, R + grow, T / 2 + bow, -2 * bow, n);
  k.extrude("paint", [[-0.7, 0], [-0.7, 1.7], ...hood(-0.03, fine ? 8 : 3), [0.7, 1.7], [0.7, 0]], [arch(r, 0.1, fine ? 10 : 4)], -0.06, 0, C.white, { b: fine ? 0.012 : 0 });
  for (const q of [-1, 1]) k.quad("paint", [0.7 * q, 0, q > 0 ? 0 : -deep], [0.7 * q, 0, q > 0 ? -deep : 0], [0.7 * q, 1.74, q > 0 ? -deep : 0], [0.7 * q, 1.74, q > 0 ? 0 : -deep], C.white);
  k.sweep("paint", hood(0, fine ? 10 : 3), fine ? [[0, -deep], [0, 0.02], [0.05, 0.05], [0.06, 0.12], [0.12, 0.17], [0.16, 0.18], [0.16, 0.02], [0.13, -deep]] : [[0, 0.02], [0.14, 0.16], [0.13, -deep]], C.white, { plane: "xy" });
  k.quad("soft", [-0.45, 0.05, -0.09], [0.45, 0.05, -0.09], [0.45, 1.76, -0.09], [-0.45, 1.76, -0.09], dim(C.pink, 0.5));
  if (!fine) return;
  for (let i = 0; i < 20; i++) { const v = 0.12 + i * 0.08, w = v > 1.32 ? Math.sqrt(Math.max(0, r * r - (v - 1.32) ** 2)) : r; if (w > 0.06) k.quad("paint", [-w, v, -0.015], [w, v, -0.015], [w, v + 0.08, -0.065], [-w, v + 0.08, -0.065], C.pink); }
  k.box("paint", -0.022, 0.022, 0.1, 1.72, -0.05, 0.0, C.white, { b: 0 }); k.tube("paint", arch(r + 0.05, 0.1, 10).map(([u, v]) => [u, v, 0.01] as V3), 0.028, 4, C.white);
  for (const q of [-1, 1]) { k.box("paint", q * 0.63 - 0.1, q * 0.63 + 0.1, 0, 1.52, 0, 0.09, C.white, { b: 0.015, skip: "b" }); k.box("paint", q * 0.63 - 0.055, q * 0.63 + 0.055, 0.55, 1.42, 0.09, 0.12, C.white, { b: 0.01, skip: "b" }); k.box("paint", q * 0.66 - 0.2, q * 0.66 + 0.2, 1.52, 1.6, -0.04, 0.17, C.white, { b: 0.02 }); k.box("paint", q * 0.66 - 0.23, q * 0.66 + 0.23, 1.68, 1.8, -0.2, 0.22, C.white, { b: 0.025 }); k.box("paint", q * 0.66 - 0.16, q * 0.66 + 0.16, 1.6, 1.68, -0.04, 0.13, C.white, { b: 0.01, skip: "bdt" }); k.at(q * 0.63, 0, 0.09, -T / 2, () => ribbon(k, [...spiral(0.13, 0.17, 0.03, 0.13, T * 0.5, T * 1.9, 8), [0.2, 0.42], [0.08, 0.62], [0.03, 0.85]], 0.07, 0.04, -0.075, 0.075, C.white)); }
  k.box("paint", -0.08, 0.08, 1.95, 2.42, -0.05, 0.24, C.white, { b: 0.02 }); k.box("paint", -0.11, 0.11, 2.42, 2.48, -0.05, 0.27, C.white, { b: 0.015 }); k.lathe("paint", 0, 2.48, 0.11, [[0.06, 0], [0.085, 0.08], [0.05, 0.36], [0, 0.44]], 6, C.white);
}, 0, 0, s));

export const urn = (k: Kit, x: number, y: number, z: number, s: number, fine: boolean) => k.lathe("paint", x, y, z, ([[0.2, 0], [0.19, 0.05], [0.07, 0.14], [0.09, 0.22], [0.25, 0.36], [0.3, 0.5], [0.3, 0.53], [0.33, 0.54], [0.33, 0.58], [0.3, 0.6], [0.27, 0.72], [0.14, 0.88], [0.06, 0.94], [0.09, 1.02], [0.05, 1.16], [0, 1.24]] as V2[]).filter((_, i) => fine || i % 3 === 0).map(([r, h]) => [r * s, h * s] as V2), fine ? 16 : 6, C.white);

export const lantern = (k: Kit, x: number, y: number, z: number, hang: number) => {
  k.tube("iron", [[x, y + 0.42, z], [x, y + 0.42 + hang, z]], 0.012, 4, C.black); k.lathe("iron", x, y, z, [[0, -0.05], [0.05, 0], [0.1, 0.02], [0.1, 0.05]], 6, C.black); k.lathe("iron", x, y + 0.3, z, [[0.16, 0], [0.16, 0.02], [0.05, 0.12], [0, 0.14]], 6, C.black); k.lathe("globe", x, y + 0.05, z, [[0.085, 0], [0.12, 0.25]], 6, dim(LAMP, 0.55));
  for (let i = 0; i < 3; i++) { const a = (i * Math.PI) / 1.5; k.tube("iron", [[x + Math.cos(a) * 0.092, y + 0.04, z + Math.sin(a) * 0.092], [x + Math.cos(a) * 0.13, y + 0.31, z + Math.sin(a) * 0.13]], 0.009, 3, C.black); }
};

export const fringe = (k: Kit, L: number, y: number, z: number, drop: number, c: Rgb, unit = 0.3, tassel: Rgb | null = null) => {
  const n = Math.max(1, Math.round(L / unit)), w = L / n, s = k.soup("cloth"), a = 0.5, N = 9;
  for (let i = 0; i < n; i++) {
    const x = i * w, pts: V2[] = [[0, 0], [0, -drop], [w * 0.16, -drop * 1.06], ...Array.from({ length: N }, (_, j) => { const t = Math.PI - (j * Math.PI) / (N - 1); return [w / 2 + Math.cos(t) * w * 0.28, -drop * (1 - a) + Math.sin(t) * drop * a * 0.8 - drop * 0.06] as V2; }), [w * 0.84, -drop * 1.06], [w, -drop], [w, 0]];
    const ids = pts.map(([u, v]) => k.put(s, [x + u, y + v, z], [0, 0, 1], x + u, v, c)); const mid = 3 + (N - 1) / 2, last = N + 5; for (let j = 1; j < last - 1; j++) if (j < mid) s.tri(ids[0], ids[j], ids[j + 1]); else s.tri(ids[j], ids[j + 1], ids[last]); s.tri(ids[0], ids[mid], ids[last]);
    if (tassel) k.lathe("cloth", x + w / 2, y - drop * 0.98, z, [[0.006, 0.17], [0.016, 0.11], [0.011, 0.1], [0.021, 0]], 4, tassel);
  }
};

export const umbrella = (k: Kit, x: number, z: number, y: number, s: number, yaw: number, fine: boolean, dye: Rgb = C.pale) => k.at(x, y, z, yaw, () => {
  const N = 8, R = [0.03, 0.14, 0.34, 0.68, 1.5], Y = [3.3, 2.97, 2.76, 2.6, 2.26], sub = fine ? 3 : 1, S = k.soup("cloth");
  const at = (i: number, j: number): V3 => { const a = ((i / sub) * Math.PI * 2) / N, f = (i % sub) / sub, sag = 4 * f * (1 - f), r = R[j] * (1 - sag * 0.045 - (sub > 1 ? (1 - Math.cos((f - Math.round(f)) * 0.785)) : 0)); return [Math.cos(a) * r, Y[j] - sag * 0.035 * R[j], Math.sin(a) * r]; };
  for (let j = 1; j < R.length; j++) { const c = j < 4 ? C.white : dye; for (let i = 0; i < N * sub; i++) { const p = at(i, j - 1), q = at(i + 1, j - 1), u = at(i + 1, j), v = at(i, j); k.quad("cloth", v, p, q, u, c); } }
  for (let i = 0; i < N * sub; i++) { const p = at(i, 4), q = at(i + 1, 4), d = (n: number) => 0.13 + 0.07 * Math.abs(Math.sin(((n % sub) / sub) * Math.PI)), a = d(i), b = d(i + 1); k.quad("cloth", [p[0], p[1] - a, p[2]], p, q, [q[0], q[1] - b, q[2]], dye); k.quad("cloth", [p[0] * 1.004, p[1] - a - 0.03, p[2] * 1.004], [p[0] * 1.004, p[1] - a + 0.012, p[2] * 1.004], [q[0] * 1.004, q[1] - b + 0.012, q[2] * 1.004], [q[0] * 1.004, q[1] - b - 0.03, q[2] * 1.004], C.white); }
  if (!S.k) return;
  k.tube("paint", [[0, 0, 0], [0, 3.32, 0]], 0.024, fine ? 12 : 3, C.white);
  if (!fine) return;
  k.lathe("paint", 0, 3.3, 0, [[0.03, 0], [0.045, 0.05], [0.02, 0.1], [0, 0.18]], 8, C.white); k.lathe("iron", 0, 0, 0, [[0.27, 0], [0.272, 0.035], [0.255, 0.05], [0.1, 0.075], [0.055, 0.1], [0.042, 0.14], [0.042, 0.28], [0.034, 0.3]], 24, C.black); k.lathe("iron", 0, 1.98, 0, [[0.026, 0], [0.045, 0.012], [0.045, 0.06], [0.026, 0.075]], 12, C.black);
  for (let i = 0; i < N; i++) { const a = (i * Math.PI) / 4, r = 0.95; k.tube("paint", [[0, 2.02, 0], [Math.cos(a) * r, 2.46, Math.sin(a) * r]], 0.008, 5, C.white); }
}, 0, 0, s);

// enamelled tops and bent-iron chairs, each worn its own amount
export const table = (k: Kit, x: number, z: number, y: number, r: number) => k.at(x, y, z, 0, () => {
  const old = 0.9 + k.rnd() * 0.12, top = mix(C.white, [0.62, 0.55, 0.44], 0.04 + k.rnd() * 0.1);
  k.lathe("gloss", 0, 0.7, 0, [[0, 0], [r - 0.012, 0], [r + 0.006, 0.005], [r + 0.012, 0.018], [r + 0.006, 0.031], [r - 0.01, 0.037], [r - 0.02, 0.034], [0, 0.034]], 32, dim(top, old));
  k.lathe("iron", 0, 0, 0, [[0.25, 0], [0.25, 0.012], [0.2, 0.03], [0.09, 0.05], [0.05, 0.08], [0.034, 0.14], [0.03, 0.3], [0.044, 0.33], [0.044, 0.35], [0.03, 0.38], [0.03, 0.58], [0.06, 0.64], [0.2, 0.7]], 16, C.black);
});
export const chair = (k: Kit, x: number, z: number, y: number, yaw: number, c: Rgb = C.white, seat: Rgb = C.white, curls = true) => k.at(x, y, z, yaw, () => {
  const old = 0.86 + k.rnd() * 0.16, paint = dim(c, old), worn = dim(mix(seat, [0.5, 0.44, 0.35], 0.06 + k.rnd() * 0.16), old), lean = (v: number) => -0.13 - (v - 0.44) * 0.18;
  k.lathe("gloss", 0, 0.42, 0, [[0.17, 0.006], [0.19, 0.004], [0.202, 0.014], [0.202, 0.028], [0.19, 0.04], [0.165, 0.043], [0.1, 0.036], [0, 0.032]], curls ? 20 : 12, [paint, paint, paint, paint, worn, worn, worn]);
  for (const [a, b] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { k.tube("gloss", curls ? [[a * 0.115, 0.43, b * 0.115], [a * 0.135, 0.36, b * 0.137], [a * 0.16, 0.16, b * 0.168], [a * 0.196, 0.004, b * 0.206]] : [[a * 0.12, 0.44, b * 0.12], [a * 0.19, 0, b * 0.2]], 0.0105, curls ? 6 : 3, paint); }
  if (curls) k.tube("gloss", spiral(0, 0, 0.2, 0.2, 0, Math.PI * 2, 16).slice(0, -1).map(([u, v]) => [u, 0.2, v] as V3), 0.007, 5, paint, true);
  const bow = curls ? Array.from({ length: 15 }, (_, i): V2 => { const t = (i / 14) * Math.PI, w = Math.sin(t); return [-Math.cos(t) * (0.158 + 0.06 * w), 0.44 + 0.49 * w ** 0.8]; }) : ([[-0.16, 0.44], [-0.2, 0.66], [-0.17, 0.84], [0, 0.92], [0.17, 0.84], [0.2, 0.66], [0.16, 0.44]] as V2[]);
  k.tube("gloss", bow.map(([u, v]) => [u, v, lean(v)] as V3), 0.0125, curls ? 6 : 3, paint);
  if (curls) for (const s of [1, -1]) k.tube("gloss", ([[0.04 * s, 0.44], [0.03 * s, 0.6], ...spiral(0.075 * s, 0.72, 0.065, 0.045, s > 0 ? Math.PI : 0, -s * Math.PI * 1.6, 10)] as V2[]).map(([u, v]) => [u, v, lean(v)] as V3), 0.0075, 5, paint);
});
export const tint = (c: Rgb, t: number) => mix(c, C.black, t);
