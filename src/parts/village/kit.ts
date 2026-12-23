import { FLOOR } from "../../core/castle-plan";
import { dim, Frame, type Kit, type Mat, type Rgb, rgb, type V2, type V3 } from "../castle/kit";
import { band, bracket, dome, light } from "../castle/trim";

export const BRICK = "brick" as Mat, PLASTER = "plaster" as Mat;
export const CREAM = rgb(226, 200, 150), WARM = rgb(214, 186, 146), WHITE = rgb(228, 216, 194), PEACH = rgb(232, 184, 154), BEAM = rgb(146, 102, 70), DARK = rgb(52, 36, 30), TAN = rgb(204, 172, 126), ROCK: Rgb = [0.72, 0.73, 0.78], SAND: Rgb = [1, 0.86, 0.74];
export const GREY = rgb(136, 138, 140), PLUM = rgb(92, 78, 80), BROWN = rgb(128, 104, 84), THATCH = rgb(158, 118, 78), GREEN = rgb(92, 134, 126), TWIG = rgb(134, 88, 58);

export const put = (p: V2, y: number): V3 => [p[0], y, p[1]];
const clip = (f: Frame, m: Mat, p: V2[], w0: number, w1: number, c: Rgb) => f.slab(m, p, w0, w1, c);
export const beam = (f: Frame, a: V2, b: V2, wide: number, c: Rgb, w = 0.05) => {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dx, dy) || 1, [x, y] = [(-dy / l) * wide * 0.5, (dx / l) * wide * 0.5];
  clip(f, "wood", [[a[0] - x, a[1] - y], [b[0] - x, b[1] - y], [b[0] + x, b[1] + y], [a[0] + x, a[1] + y]], -0.01, w, c);
};
const brace = (f: Frame, a: V2, b: V2, bow: number, c: Rgb) => { const m: V2 = [(a[0] + b[0]) / 2 + bow, (a[1] + b[1]) / 2]; beam(f, a, m, 0.13, c, 0.04); beam(f, m, b, 0.13, c, 0.04); };

export type Timber = { u0: number; u1: number; v0: number; v1: number; c?: Rgb; b?: Rgb; every?: number; glaze?: number; ends?: boolean };
export const timber = (f: Frame, o: Timber) => {
  const { u0, u1, v0, v1, c = CREAM, b = BEAM, every = 1.15, glaze = 2 } = o, W = u1 - u0, H = v1 - v0, n = Math.max(1, Math.round(W / every)), s = W / n;
  f.flat(PLASTER, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], [], 0, c);
  if (!f.k.fine) return;
  f.box("wood", u0, u1, v0, v0 + 0.18, -0.02, 0.09, b, { worn: 0.01 });
  f.box("wood", u0, u1, v1 - 0.16, v1, -0.02, 0.07, b);
  for (let i = 0; i <= n; i++) { const u = Math.min(u1 - 0.08, Math.max(u0 + 0.08, u0 + i * s)); f.box("wood", u - 0.08, u + 0.08, v0 + 0.18, v1 - 0.16, -0.02, 0.055, b, { skip: "btd" }); }
  for (let i = 0; i < n; i++) {
    const a = u0 + i * s + 0.08, e = a + s - 0.16, m = (a + e) / 2, open = glaze > 0 && W > 1.6 && i % glaze === (n > 2 ? 1 : 0) % glaze;
    if (s < 0.6) continue;
    if (open) {
      const low = v0 + H * 0.36;
      light(f, m, low, Math.min(0.42, (e - a) / 2 - 0.09), v0 + H * 0.8, 0.001, { trim: 0.07, mull: 1, bars: [0.55], c: b, frame: b });
      brace(f, [a, v0 + 0.18], [e, low - 0.1], 0, b); brace(f, [e, v0 + 0.18], [a, low - 0.1], 0, b);
    } else if ((i + (u0 > 1 ? 1 : 0)) % 2) { brace(f, [a, v0 + 0.2], [e, v1 - 0.2], 0.09, b); f.box("wood", a, e, v0 + H * 0.5, v0 + H * 0.5 + 0.11, -0.02, 0.035, b, { skip: "blr" }); }
    else { brace(f, [e, v0 + 0.2], [a, v1 - 0.2], -0.09, b); }
  }
};
export const joists = (f: Frame, y: number, out: number, c: Rgb, every = 0.85, tall = 0.3) => {
  if (!f.k.fine || f.len < 0.8) return;
  const n = Math.max(1, Math.round((f.len - 0.3) / every));
  for (let i = 0; i <= n; i++) f.at(0.15 + ((f.len - 0.3) * i) / n, y, 0).side("wood", [[0, -tall], [0.05, -tall], [out * 0.55, -tall * 0.42], [out + 0.04, -0.06], [out + 0.04, 0], [0, 0]], -0.065, 0.065, c);
};

export type Roof = { tint?: Rgb; bell?: number; over?: number; tile?: number; row?: number; mark?: number };
const slab = (k: Kit, a: V3, b: V3, c: Rgb, t = 0.12) => { const f = Frame.between(k, [a[0], a[2]], [b[0], b[2]], 0); f.face("wood", [[0, a[1] - t, 0], [f.len, b[1] - t, 0], [f.len, b[1], 0], [0, a[1], 0]], c); f.face("wood", [[0, a[1] - t, -0.55], [f.len, b[1] - t, -0.55], [f.len, b[1] - t, 0], [0, a[1] - t, 0]], dim(c, 0.6), { n: [0, -1, 0] }); };
export const hipped = (f: Frame, u0: number, u1: number, depth: number, eave: number, rise: number, o: Roof = {}) => {
  const { tint = GREY, bell = 0.14, over = 0.34, tile = 0.24, row = 0.2, mark = 0 } = o, k = f.k, R = { bell, tint, tile, row, mark }, [a, b] = [u0 - over, u1 + over], inset = Math.min((b - a) * 0.42, depth * 0.42), top = eave + rise;
  const e = [f.world(a, eave, over), f.world(b, eave, over), f.world(b, eave, -depth - over), f.world(a, eave, -depth - over)], r = [f.world(a + inset, top, -depth / 2), f.world(b - inset, top, -depth / 2)];
  k.pitch(e[0], e[1], r[1], r[0], R); k.pitch(e[1], e[2], r[1], r[1], R); k.pitch(e[2], e[3], r[0], r[1], R); k.pitch(e[3], e[0], r[0], r[0], R);
  for (let i = 0; i < 4; i++) slab(k, e[i], e[(i + 1) % 4], BEAM);
  if (!k.fine) return;
  const cap = dim(tint, 0.7);
  k.tube("slate", [r[0], r[1]].map((p): V3 => [p[0], p[1] + 0.02, p[2]]), 0.07, cap, 6);
};
export const gable = (f: Frame, u0: number, u1: number, depth: number, eave: number, rise: number, o: Roof & { m?: Mat; c?: Rgb; b?: Rgb; board?: Rgb; plain?: boolean; light?: number; out?: number } = {}) => {
  const { tint = GREY, bell = 0.08, over = 0.38, tile = 0.24, row = 0.2, mark = 0, m = PLASTER, c = CREAM, b = BEAM, board = b, plain = false, out = 0 } = o, k = f.k, R = { bell, tint, tile, row, mark }, mid = (u0 + u1) / 2, top = eave + rise, half = (u1 - u0) / 2, drop = (over * rise) / half;
  const F = f.at(0, 0, out);
  F.flat(m, [[u0, eave - 0.05], [u1, eave - 0.05], [mid, top]], [], 0, c);
  const at = (u: number, v: number, w: number) => F.world(u, v, w), lo = eave - drop * 0.75, front = over + 0.1;
  k.pitch(at(u1 + over, lo, front), at(u1 + over, lo, -depth), at(mid, top + 0.1, -depth), at(mid, top + 0.1, front), R);
  k.pitch(at(u0 - over, lo, -depth), at(u0 - over, lo, front), at(mid, top + 0.1, front), at(mid, top + 0.1, -depth), R);
  const y = (u: number) => { const t = 1 - Math.abs(u - mid) / (half + over); return lo + (top + 0.1 - lo) * (t * (1 - bell) + bell * t * t); };
  for (const s of [-1, 1]) {
    const pts = [0, 0.33, 0.66, 1].map((t): V2 => { const u = mid + s * (half + over) * t; return [u, y(u)]; });
    for (let i = 0; i < 3; i++) {
      const [p, q] = s > 0 ? [pts[i], pts[i + 1]] : [pts[i + 1], pts[i]], l = 0.24;
      F.slab("wood", [[p[0], p[1] - l], [q[0], q[1] - l], [q[0], q[1] + 0.02], [p[0], p[1] + 0.02]], front - 0.1, front, board);
    }
    F.face("wood", s > 0 ? [[mid, top - 0.02, front - 0.05], [u1 + over, lo - 0.05, front - 0.05], [u1 + over, lo - 0.05, 0], [mid, top - 0.02, 0]] : [[u0 - over, lo - 0.05, front - 0.05], [mid, top - 0.02, front - 0.05], [mid, top - 0.02, 0], [u0 - over, lo - 0.05, 0]], dim(b, 0.5));
  }
  if (!k.fine) return;
  if (!plain) {
    F.box("wood", u0, u1, eave - 0.1, eave + 0.1, -0.02, 0.08, b);
    beam(F, [mid, eave], [mid, top - 0.1], 0.16, b);
    const h = eave + rise * 0.48, x = half * 0.5;
    F.box("wood", mid - x, mid + x, h - 0.07, h + 0.07, -0.02, 0.06, b);
    for (const s of [-1, 1]) { beam(F, [mid + s * x * 1.35, eave + 0.1], [mid + s * 0.1, h], 0.12, b, 0.04); beam(F, [mid + s * x * 0.7, h], [mid + s * 0.06, h + rise * 0.26], 0.11, b, 0.04); }
  }
  if (o.light) light(F, mid, eave + rise * 0.14, o.light, eave + rise * 0.14 + o.light * 2, o.light * 0.6, { trim: 0.08, w: 0.05, mull: 1, bars: [0.5], c: TAN, frame: b });
  k.tube("wood", [at(mid, top - 0.5, front - 0.05), at(mid, top + 0.55, front - 0.05)], (t) => 0.06 - t * 0.045, b, 6);
};
export const chimney = (k: Kit, x: number, z: number, y0: number, y1: number, r: number, m: Mat, c: Rgb, pots = 2, lean = 0) => {
  const steps = 5, ring = (i: number): V2 => [x + Math.sin((i / steps) * 3.4) * lean, z + (Math.cos((i / steps) * 2.6) - 1) * lean * 0.6], sq = ([a, b]: V2, s: number): V2[] => [[a - s, b + s], [a + s, b + s], [a + s, b - s], [a - s, b - s]];
  for (let i = 0; i < steps; i++) { const p = sq(ring(i), r), q = sq(ring(i + 1), r), [a, b] = [y0 + ((y1 - y0) * i) / steps, y0 + ((y1 - y0) * (i + 1)) / steps]; for (let j = 0; j < 4; j++) { const l = (j + 1) % 4; k.poly(m, [put(p[j], a), put(p[l], a), put(q[l], b), put(q[j], b)], c); } }
  const t = ring(steps), e = sq(t, r);
  k.sweep(m, e, [[0, y1 - 0.02], [0.08, y1 + 0.08], [0.08, y1 + 0.24], [0.14, y1 + 0.3], [0.14, y1 + 0.42], [-0.05, y1 + 0.48], [-r + 0.02, y1 + 0.48]], c, true);
  for (let i = 0; i < pots; i++) { const u = pots > 1 ? (i - (pots - 1) / 2) * r * 1.0 : 0; k.lathe("paint", t[0] + u, t[1], [[0.14, y1 + 0.44], [0.11, y1 + 0.85], [0.15, y1 + 0.9], [0.15, y1 + 0.98], [0.06, y1 + 0.98]], TWIG, { seg: 10 }); }
};
export const spike = (k: Kit, x: number, z: number, y: number, s = 1) => {
  const g = rgb(246, 194, 112);
  k.lathe("gold", x, z, [[0.05, y - 0.1], [0.05, y], [0.1 * s, y + 0.05], [0.14 * s, y + 0.16 * s], [0.1 * s, y + 0.27 * s], [0.02, y + 0.31 * s], [0.014, y + 1.1 * s], [0, y + 1.12 * s]], g, { seg: 12 });
  if (k.fine) for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI, d = 0.17 * s, c: V3 = [x, y + 0.9 * s, z]; k.tube("gold", [[c[0] - Math.cos(a) * d, c[1] - Math.sin(a) * d, c[2]], [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d, c[2]]], 0.008, g, 4); }
};
export const quoin = (f: Frame, u: number, side: number, v0: number, v1: number, c: Rgb = TAN, m: Mat = "cast") => {
  const h = 0.36, n = Math.round((v1 - v0) / h), t = (v1 - v0) / n;
  for (let i = 0; i < n; i++) { const w = i % 2 ? 0.44 : 0.62; f.box(m, side > 0 ? u : u - w, side > 0 ? u + w : u, v0 + i * t + 0.01, v0 + (i + 1) * t - 0.01, -0.02, 0.06, dim(c, 0.9 + f.k.rnd() * 0.2), { worn: 0.03 }); }
};
export const voussoirs = (f: Frame, p: V2[], wide: number, c: Rgb, w = 0.07) => band(f, "cast" as Mat, p, wide, -0.02, w, (i) => dim(c, 0.86 + ((i * 7) % 5) * 0.07), false);
export { bracket, dome, FLOOR };
