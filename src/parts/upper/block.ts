import { arc, blend, dim, rgb, type Frame, type Mat, type Rgb, type V2, type V3 } from "./kit";
import { front, type Front } from "./front";
import { word } from "./print";
import { awning, balustrade, belt, boards, bracket, chimney, cornice, cresting, finial, grime, LEAD, outline, pilaster, post, quoins, sash, slates, TAR, wall, window, type Crown, type Glass, type Look, type Open, type Paint } from "./trim";

export const G = 3.7;
export const rect = (u0: number, u1: number, v0: number, v1: number): V2[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
export const paint = (body: string, trim: string, accent: string, sashCol: string, mid: string): Paint => ({ body: rgb(body), trim: rgb(trim), accent: rgb(accent), sash: rgb(sashCol), mid: rgb(mid) });
export const skin = (f: Frame, m: Mat, shape: V2[], opens: Open[], c: Rgb, size?: number) => (m === "clap" ? boards(f, shape, opens, c, size) : wall(f, m, shape, opens, c));

export const dark = (f: Frame, W: number, v0: number, v1: number, w = -0.7) => f.quad("iron", 0.02, W - 0.02, v0, v1, w, [0.012, 0.011, 0.01]);

export const shell = (f: Frame, W: number, D: number, roof: number, top: number, m: Mat, c: Rgb, o: { base?: number; back?: number; sides?: string; roofC?: Rgb; eave?: number; inset?: number; dark?: number } = {}) => {
  const base = o.base ?? G, s = o.sides ?? "lr", t = 0.22, sm: Mat = m === "clap" ? "paint" : m, d = dim(c, 0.93);
  const e = o.eave ?? top, i = o.inset ?? 0, end = (u: number): V3[] => [[u, base, -D], [u, base, 0], [u, e, 0], ...(i ? [[u, top, -i] as V3] : []), [u, top, -D]];
  if (s.includes("l")) f.face(sm, end(0), d, { n: [-1, 0, 0] });
  if (s.includes("r")) f.face(sm, end(W).reverse(), d, { n: [1, 0, 0] });
  if (m === "clap") for (const u of [0, W]) if (s.includes(u ? "r" : "l")) boards(u ? f.at(W, 0, 0, Math.PI / 2, 2.4) : f.at(0, 0, -2.4, -Math.PI / 2, 2.4), rect(0, 2.4, base, Math.min(e, top)), [], c);
  dark(f, W, o.dark ?? base, Math.min(e, roof));
  if (base >= G) f.face("paint", [[0, G + 0.01, -D], [W, G + 0.01, -D], [W, G + 0.01, 0.02], [0, G + 0.01, 0.02]], rgb("#6f675a"), { n: [0, -1, 0] });
  f.face(sm, [[W, o.back ?? 0, -D], [0, o.back ?? 0, -D], [0, top, -D], [W, top, -D]], d);
  f.face("paint", [[0, roof, 0], [W, roof, 0], [W, roof, -D], [0, roof, -D]], o.roofC ?? TAR, { n: [0, 1, 0] });
  if (top - roof > 0.05) {
    f.box(sm, t, W - t, roof, top, -t, -0.03, d, "flrd");
    f.box(sm, t, W - t, roof, top, -D, -D + t, d, "blrd");
    f.box(sm, 0, t, roof, top, -D, 0, d, "fbld");
    f.box(sm, W - t, W, roof, top, -D, 0, d, "fbrd");
    for (const u of [0, W - t]) f.box("stone", u - 0.03, u + t + 0.03, top, top + 0.06, -D - 0.03, -0.05, rgb("#b5aa96"), "");
  }
};

const louvre = (f: Frame, u0: number, u1: number, v0: number, v1: number, c: Rgb) => {
  const w = 0.035;
  f.ring("paint", rect(u0, u1, v0, v1), rect(u0 + 0.05, u1 - 0.05, v0 + 0.07, v1 - 0.07), w, 0, 0.008, c);
  const n = Math.round((v1 - v0 - 0.14) / 0.055);
  for (let i = 0; i < n; i++) { const v = v0 + 0.07 + ((v1 - v0 - 0.14) * i) / n; f.face("paint", [[u0 + 0.05, v, 0.028], [u1 - 0.05, v, 0.028], [u1 - 0.05, v + 0.052, 0.008], [u0 + 0.05, v + 0.052, 0.008]], dim(c, 0.9 + f.t.rnd() * 0.12)); }
  f.box("paint", u0 + 0.04, u1 - 0.04, (v0 + v1) / 2 - 0.035, (v0 + v1) / 2 + 0.035, 0, w, c);
};
export const shutters = (f: Frame, o: Open, c: Rgb, cw = 0.1) => { const w = o.w * 0.44, h = o.top === "round" ? o.h - o.w * 0.2 : o.h; louvre(f, o.u - o.w / 2 - cw - w, o.u - o.w / 2 - cw - 0.01, o.v - 0.02, o.v + h, c); louvre(f, o.u + o.w / 2 + cw + 0.01, o.u + o.w / 2 + cw + w, o.v - 0.02, o.v + h, c); };

export const sunburst = (f: Frame, o: Open, p: Paint, d = 0.16) => {
  const r = o.w / 2, n = 11, bar = (a: number, r0: number, r1: number, w: number, z: number) => { const c = Math.cos(a), s = Math.sin(a), q: V2[] = [[o.u + c * r0 + s * w, o.v + s * r0 - c * w], [o.u + c * r1 + s * w, o.v + s * r1 - c * w], [o.u + c * r1 - s * w, o.v + s * r1 + c * w], [o.u + c * r0 - s * w, o.v + s * r0 + c * w]]; f.slab("paint", q, -d, z, p.sash); };
  const half = (q: number): V2[] => [[o.u - q, o.v], ...arc(o.u, o.v, q, 0, Math.PI, 20).slice(0, 0), ...arc(o.u, o.v, q, 0, Math.PI, 20)];
  f.ring("paint", half(r).slice(1), half(r - 0.08).slice(1), -d + 0.06, -d, -d, p.sash, false);
  f.ring("paint", half(r * 0.34 + 0.03).slice(1), half(r * 0.34 - 0.03).slice(1), -d + 0.055, -d, -d, p.sash, false);
  for (let i = 1; i < n; i++) bar((i / n) * Math.PI, r * 0.35, r - 0.05, 0.016, -d + 0.045);
  f.box("paint", o.u - r, o.u + r, o.v, o.v + 0.07, -d, -d + 0.07, p.sash);
  const s = f.t.soup("glass"), seed = f.t.rnd(), nn = f.dir(0, 0, 1), rim = half(r - 0.03).slice(1);
  const ids = rim.map(([u, v]) => { const g = f.world(u, v, -d + 0.02); return s.vert(g[0], g[1], g[2], nn, (u - o.u) / o.w + 0.5, (v - o.v) / o.h, [1, 1, 1], 1, [seed, 7, o.w, o.h]); });
  for (let i = 1; i < ids.length - 1; i++) s.tri(ids[0], ids[i], ids[i + 1]);
};

export type MansardOpt = { inset?: number; tone?: Rgb; band?: Rgb; left?: number; right?: number; D?: number; crest?: number; cheap?: boolean; ends?: string; flare?: number };
export const mansard = (f: Frame, u0: number, u1: number, v0: number, v1: number, o: MansardOpt = {}) => {
  const h = v1 - v0, i = o.inset ?? 0.75, a = rgb("#7c8b92"), tone = o.tone ?? a, band = o.band ?? dim(tone, 0.62), l = o.left ?? 0, r = o.right ?? 0, k = o.flare ?? 0.55;
  const path = (t: number): V2 => [-i * Math.pow(t, k), v0 + h * t], width = (t: number): [number, number] => { const w = i * Math.pow(t, k); return [u0 + w * l, u1 - w * r]; };
  const pat = (j: number) => { const q = j % 14; return q > 6 && q < 11; };
  if (o.cheap) { const n = 4; for (let j = 0; j < n; j++) { const t0 = j / n, t1 = (j + 1) / n, [x0, y0] = path(t0), [x1, y1] = path(t1), A = width(t0), B = width(t1); f.face("roof", [[A[0], y0, x0], [A[1], y0, x0], [B[1], y1, x1], [B[0], y1, x1]], tone); } } else slates(f, width, path, Math.hypot(h, i), (j) => (pat(j) ? band : tone), 0.15, 0.115, (j) => pat(j));
  const [e0, e1] = width(1);
  f.sweep("paint", [[e0 - 0.03, -i], [e1 + 0.03, -i]], [[-0.02, v1 - 0.05], [0.05, v1 - 0.05], [0.08, v1], [0.07, v1 + 0.05], [0, v1 + 0.07], [-0.2, v1 + 0.07]], LEAD);
  if (o.crest) cresting(f, [[e0 + 0.05, -i - 0.06], [e1 - 0.05, -i - 0.06]], v1 + 0.07, o.crest);
};
export const oculus = (f: Frame, u: number, v: number, w: number, s: number, p: Paint) => {
  const g = f.at(u, v, w), R = 0.3 * s, d = 0.75 * s;
  const face: V2[] = [[-0.42 * s, 0], [0.42 * s, 0], [0.45 * s, 0.1 * s], [0.38 * s, 0.24 * s], [0.4 * s, 0.6 * s], ...arc(0, 0.62 * s, 0.4 * s, 0, Math.PI, 10), [-0.4 * s, 0.6 * s], [-0.38 * s, 0.24 * s], [-0.45 * s, 0.1 * s]];
  g.slab("paint", face, -d, 0.02, p.trim);
  const c = 0.6 * s;
  g.ring("paint", arc(0, c, R, 0, Math.PI * 2, 16).slice(0, -1), arc(0, c, R - 0.08 * s, 0, Math.PI * 2, 16).slice(0, -1), 0.075, 0.02, 0.028, p.trim);
  g.ring("paint", arc(0, c, R + 0.16 * s, 0, Math.PI, 12), arc(0, c, R + 0.08 * s, 0, Math.PI, 12), 0.11, 0.02, 0.02, dim(p.trim, 1.03), false);
  const s2 = f.t.soup("glass"), n = g.dir(0, 0.03, 1), seed = f.t.rnd(), rim = arc(0, c, R - 0.07 * s, 0, Math.PI * 2, 14).slice(0, -1), ids = rim.map(([x, y]) => { const q = g.world(x, y, 0.032); return s2.vert(q[0], q[1], q[2], n, x / R / 2 + 0.5, (y - c) / R / 2 + 0.5, [1, 1, 1], 1, [seed, 1, R * 2, R * 2]); });
  for (let i = 1; i < ids.length - 1; i++) s2.tri(ids[0], ids[i], ids[i + 1]);
  g.slab("paint", [[-0.06 * s, 0.98 * s], [0.06 * s, 0.98 * s], [0.09 * s, 1.16 * s], [-0.09 * s, 1.16 * s]], 0, 0.15, p.trim);
  for (const x of [-1, 1]) g.lathe("paint", x * 0.44 * s, 0.03, [[0, -0.09], [0.085, -0.03], [0.085, 0.03], [0, 0.09]].map(([r, y]) => [r * s, y * s] as V2), 8, p.trim, 0.13 * s, 0.6);
};
export const gable = (f: Frame, u0: number, u1: number, v: number, h: number, D: number, tone: Rgb, over = 0.28, cheap = false) => {
  const um = (u0 + u1) / 2, half = (u1 - u0) / 2 + over, drop = (over * h) / ((u1 - u0) / 2), L = Math.hypot(half, h + drop);
  for (const s of [1, -1]) {
    const g = s > 0 ? f.at(um + half, v - drop, over, Math.PI / 2, D + over) : f.at(um - half, v - drop, -D, -Math.PI / 2, D + over), path = (t: number): V2 => [-half * t, (h + drop) * t];
    if (cheap) g.face("roof", [[0, 0, 0], [D + over, 0, 0], [D + over, h + drop, -half], [0, h + drop, -half]], tone); else slates(g, () => [0, D + over], path, L, () => tone, 0.17, 0.15);
  }
  f.box("paint", um - 0.06, um + 0.06, v + h - 0.03, v + h + 0.05, -D, over, LEAD, "");
};
export const cone = (f: Frame, u: number, w: number, r: number, v: number, h: number, n: number, tone: Rgb, band: Rgb, flare = 0.16, cheap = false) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, R = r + flare, ap = R * Math.cos(Math.PI / n), hw = R * Math.sin(Math.PI / n), g = f.at(u + Math.sin(a) * ap, v, w + Math.cos(a) * ap, a);
    const at = (t: number) => (t < 0.18 ? 1 - t * 1.35 : (1 - 0.18 * 1.35) * (1 - (t - 0.18) / 0.82));
    const path = (t: number): V2 => [-ap * (1 - at(t)), h * t], width = (t: number): [number, number] => [-hw * at(t), hw * at(t)];
    if (cheap) for (const [t0, t1] of [[0, 0.18], [0.18, 1]]) g.face("roof", [[-hw * at(t0), h * t0, path(t0)[0]], [hw * at(t0), h * t0, path(t0)[0]], [hw * at(t1), h * t1, path(t1)[0]], [-hw * at(t1), h * t1, path(t1)[0]]], tone); else slates(g, width, path, Math.hypot(h, ap), (j) => (j % 9 > 4 && j % 9 < 8 ? band : tone), 0.13, 0.11, (j) => j % 9 > 4 && j % 9 < 8);
  }
};
export const poly = (u: number, w: number, r: number, n: number): V2[] => Array.from({ length: n }, (_, k) => { const a = ((k - 0.5) / n) * Math.PI * 2; return [u + Math.sin(a) * r, w + Math.cos(a) * r] as V2; });

export type Bay = { u: number; v: number; w: number; h: number; d: number; slope?: number };
export const bay = (f: Frame, b: Bay, p: Paint, m: Mat, look: Partial<Look>, crown: Partial<Crown> = {}, sideGlass?: Glass, tent = true) => {
  const s = b.slope ?? b.d * 0.8, a = b.u - b.w / 2, z = b.u + b.w / 2, path: V2[] = [[a - s, 0], [a, b.d], [z, b.d], [z + s, 0]], sides = [[path[0], path[1]], [path[1], path[2]], [path[2], path[3]]] as [V2, V2][];
  const sill = 0.62, head = 0.3;
  for (const [i, [q, r]] of sides.entries()) {
    const L = Math.hypot(r[0] - q[0], r[1] - q[1]), g = f.at(q[0], 0, q[1], -Math.atan2(r[1] - q[1], r[0] - q[0]), L), n = i === 1 ? Math.max(1, Math.round(L / 0.78)) : 1, cell = L / n, opens: Open[] = [];
    for (let k = 0; k < n; k++) opens.push({ u: cell * (k + 0.5), v: b.v + sill, w: Math.min(cell - 0.22, i === 1 ? 0.8 : 0.6), h: b.h - sill - head });
    wall(g, "paint", rect(0, L, b.v, b.v + b.h), opens, p.trim);
    for (const o of opens) {
      window(g, o, { p, head: "none", case: 0.045, proud: 0.022, sill: "none", streak: 0, deep: 0.07, glass: i === 1 ? look.glass : sideGlass, ...(i === 1 ? {} : { cols: 1 }), ...look });
      g.ring("paint", rect(o.u - o.w / 2, o.u + o.w / 2, b.v + 0.12, b.v + sill - 0.1), rect(o.u - o.w / 2 + 0.05, o.u + o.w / 2 - 0.05, b.v + 0.17, b.v + sill - 0.15), 0.025, 0, 0.004, p.trim);
      g.quad("paint", o.u - o.w / 2 + 0.05, o.u + o.w / 2 - 0.05, b.v + 0.17, b.v + sill - 0.15, 0.005, p.mid);
    }
  }
  f.sweep("paint", path, [[0, b.v + sill - 0.07], [0.07, b.v + sill - 0.05], [0.07, b.v + sill - 0.015], [0, b.v + sill + 0.005]], p.trim);
  const c = p.trim, y = b.v;
  f.sweep("paint", path, [[-b.d * 0.9, y - 0.34], [-b.d * 0.62, y - 0.32], [-b.d * 0.4, y - 0.24], [-b.d * 0.26, y - 0.13], [-0.03, y - 0.07], [0.05, y - 0.06], [0.05, y - 0.01], [0.02, y + 0.03], [0, y + 0.05]], [c, p.mid, c, p.mid, c], false, false);
  const top = b.v + b.h;
  cornice(f, path, top - 0.06, { h: 0.34, d: 0.2, trim: c, accent: p.accent, dentils: 0.11, soot: 0, ...crown });
  if (tent) {
    const y0 = top + 0.28;
    for (const [i, [q, r]] of sides.entries()) { const top0: V2 = [b.u - b.w * 0.28, 0], top1: V2 = [b.u + b.w * 0.28, 0], o = 0.15, grow = (x: V2): V2 => [x[0] + (x[0] < b.u ? -o : o) * 0.6, x[1] > 0.01 ? x[1] + o : 0]; const [Q, R] = [grow(q), grow(r)], T0 = i === 2 ? top1 : top0, T1 = i === 0 ? top0 : top1; f.face("roof", [[Q[0], y0, Q[1]], [R[0], y0, R[1]], [T1[0], y0 + b.d * 0.95, 0], ...(i === 1 ? [[T0[0], y0 + b.d * 0.95, 0] as [number, number, number]] : [])], p.mid === p.trim ? LEAD : rgb("#73675f")); }
  }
};

export type Spec = {
  p: Paint; m: Mat; floors: number; H?: number; D?: number; ground?: boolean; n: number; win: { w: number; h: number; top?: Open["top"]; head: Look["head"]; case?: number; cols?: number; colsLow?: number; pair?: boolean; sill?: Look["sill"]; mat?: Mat }; crown: Partial<Crown>; roof: "flat" | "mansard" | "gable" | "balustrade" | "pediment" | "step"; sign?: string; stock?: string; awn?: [string, string]; quoin?: boolean; bay?: number; cheap?: boolean; sides?: string; chimney?: number; arcade?: boolean; doors?: number[]; storey?: number; base?: Rgb; tone?: Rgb; bulbs?: number; shut?: boolean; solid?: boolean; front?: Front;
};
const TRADES = ["tea", "ices", "toys", "music", "candy", "coffee", "flowers", "photo", "tailor", "glass", "hats", "chemist", "bakery", "clocks", "books", "bank"];
export const display = (trade: string | undefined, k: number): Glass => `shop${Math.max(0, TRADES.indexOf(trade ?? "tea")) * 2 + (k % 2)}`;
export const shopfront = (f: Frame, W: number, s: Spec) => {
  const { p } = s, n = Math.max(1, Math.round(W / 2.9)), g = W / n, base = s.base ?? p.trim, doors = s.doors ?? [Math.floor(n / 2)], deep = -0.12;
  f.box("stone", 0, W, 0.05, 0.24, -0.1, 0.06, rgb("#8e877b"));
  for (let i = 0; i <= n; i++) pilaster(f, Math.min(W - 0.17, Math.max(0.17, i * g)), 0.34, 0.24, 2.98, base, p.accent, 0.1);
  for (let i = 0; i < n; i++) {
    const a = i * g + (i ? 0.17 : 0.34), b = (i + 1) * g - (i === n - 1 ? 0.34 : 0.17), door = doors.includes(i), z = door ? -0.55 : deep;
    f.box("paint", a, b, 2.42, 2.5, z, z + 0.08, p.trim);
    window(f, { u: (a + b) / 2, v: 2.52, w: b - a - 0.02, h: 0.44 }, { p, head: "none", case: 0.02, deep: -deep, sill: "none", streak: 0, cheap: true, glass: "stained" });
    if (door) {
      f.face("paint", [[a, 0.13, 0], [a, 0.13, z], [a, 2.5, z], [a, 2.5, 0]], dim(base, 0.9), { n: [1, 0, 0] }); f.face("paint", [[b, 0.13, z], [b, 0.13, 0], [b, 2.5, 0], [b, 2.5, z]], dim(base, 0.9), { n: [-1, 0, 0] });
      const w = (b - a) / 2;
      for (const x of [a, a + w]) { f.ring("paint", rect(x, x + w, 0.13, 2.42), rect(x + 0.12, x + w - 0.12, 1.02, 2.28), z + 0.05, z, z, p.accent); f.ring("paint", rect(x + 0.14, x + w - 0.14, 0.32, 0.86), rect(x + 0.18, x + w - 0.18, 0.36, 0.82), z + 0.07, z + 0.05, z + 0.05, dim(p.accent, 1.2)); f.quad("paint", x + 0.12, x + w - 0.12, 0.13, 1.03, z + 0.048, p.accent); window(f.at(0, 0, z + 0.12), { u: x + w / 2, v: 1.02, w: w - 0.24, h: 1.26 }, { p, head: "none", case: 0, deep: 0.11, sill: "none", streak: 0, glass: display(s.stock ?? s.sign, x === a ? i : i + 1) }); }
    } else {
      f.box("paint", a, b, 0.24, 0.72, z - 0.05, z + 0.05, base);
      f.ring("paint", rect(a + 0.08, b - 0.08, 0.3, 0.64), rect(a + 0.12, b - 0.12, 0.34, 0.6), z + 0.075, z + 0.05, z + 0.05, p.trim);
      sash(f, { u: (a + b) / 2, v: 0.74, w: b - a, h: 1.7 }, { p, glass: display(s.stock ?? s.sign, i), deep: -z, cheap: false, cols: 1 });
    }
  }
  f.box("paint", 0, W, 2.96, 3.02, 0, 0.13, p.trim);
  f.quad("paint", 0, W, 3.02, 3.44, 0.07, p.mid);
  if (s.sign) word(f, s.sign, W / 2, 3.23, 0.085, Math.min(W * 0.8, 2.75), 0.36);
  f.sweep("paint", [[0, 0], [W, 0]], [[0.07, 3.42], [0.1, 3.43], [0.12, 3.5], [0.24, 3.56], [0.26, 3.63], [0.2, 3.68], [0, 3.74]], p.trim);
  if (s.awn) awning(f, 0.25, W - 0.25, 3.0, 1.15, 0.62, [rgb(s.awn[0]), rgb(s.awn[1])], 0.13);
  grime(f, 0, W, 0.95, 0.8, 0.09, 0.5, "damp");
};
export const building = (f: Frame, s: Spec) => {
  const W = f.len, { p } = s, sh = s.storey ?? 2.55, base = G, wallTop = base + (s.floors - 1) * sh * (s.floors > 2 ? 0.92 : 1), ch = s.crown.h ?? 0.62, D = s.D ?? 9;
  if (s.front) front(f, W, s.front, p); else if (s.ground !== false) shopfront(f, W, s);
  const opens: Open[] = [], looks: Look[] = [], cell = W / s.n;
  for (let fl = 0; fl < s.floors - 1; fl++) {
    const k = s.floors > 2 ? 0.92 - fl * 0.12 : 1, v0 = base + fl * sh * (s.floors > 2 ? 0.96 : 1), h = s.win.h * k, w = s.win.w * (1 - fl * 0.08);
    for (let i = 0; i < s.n; i++) {
      if (s.bay === i) continue;
      const c = cell * (i + 0.5);
      for (const u of s.win.pair ? [c - w * 0.5 - 0.11, c + w * 0.5 + 0.11] : [c]) {
        opens.push({ u, v: v0 + 0.62 * (fl ? 0.85 : 1), w, h, top: s.win.top });
        looks.push({ p, head: s.win.head, case: s.win.case ?? 0.09, cols: s.win.cols, colsLow: s.win.colsLow, sill: s.win.sill ?? "wood", mat: s.win.mat, casing: s.win.mat === "stone" ? p.mid : p.trim, open: f.t.rnd() < 0.1 ? 0.35 : 0 });
      }
    }
  }
  skin(f, s.m, rect(0, W, base, wallTop + 0.2), opens, p.body);
  opens.forEach((o, i) => { window(f, o, looks[i]); if (s.shut) shutters(f, o, p.accent); });
  if (s.quoin) { quoins(f, 0, 1, base + 0.2, wallTop, p.mid); quoins(f, W, -1, base + 0.2, wallTop, p.mid); } else if (s.m === "clap") for (const u of [0, W - 0.14]) f.box("paint", u, u + 0.14, base, wallTop, 0, 0.035, p.trim);
  if (s.bay !== undefined) bay(f, { u: cell * (s.bay + 0.5), v: base + 0.42, w: Math.min(1.5, cell * 0.55), h: 1.95, d: 0.6 }, p, s.m, {});
  const path: V2[] = [[-0.001, -0.3], [-0.001, 0], [W + 0.001, 0], [W + 0.001, -0.3]];
  belt(f, [[0, 0], [W, 0]], base - 0.02, 0.24, 0.1, p.trim);
  cornice(f, path, wallTop, { trim: p.trim, accent: p.accent, frieze: p.mid, ...s.crown });
  const y = wallTop + ch, sides = s.sides ?? "lr";
  const lo = (s.ground === false ? G : 0);
  if (s.roof === "flat") shell(f, W, D, y - 0.3, y, s.m, p.body, { base: lo, dark: s.front && G, sides });
  if (s.roof === "mansard") { const h = 1.75; mansard(f, 0, W, y, y + h, { tone: s.tone, cheap: s.cheap, crest: 0.32, inset: 0.7 }); for (let i = 0; i < s.n; i++) oculus(f, cell * (i + 0.5), y + 0.22, -0.16, 1, p); shell(f, W, D, y + h, y + h, s.m, p.body, { base: lo, dark: s.front && G, sides, eave: y, inset: 0.7 }); }
  if (s.roof === "balustrade") { shell(f, W, D, y - 0.25, y, s.m, p.body, { base: lo, dark: s.front && G, sides }); balustrade(f, [[0.15, -0.12], [W - 0.15, -0.12]], y + 0.03, 0.62, p.trim, s.cheap ? 0.21 : 0.17, true, 5); const k = Math.max(1, Math.round(W / 2.8)); for (let i = 0; i <= k; i++) post(f, 0.15 + ((W - 0.3) * i) / k, -0.12, y, 0.68, 0.22, p.trim, i % 2 ? "ball" : "urn"); }
  if (s.roof === "pediment" || s.roof === "step") {
    shell(f, W, D, y - 0.25, y + 0.45, s.m, p.body, { base: lo, dark: s.front && G, sides });
    const w = W * 0.52, a = (W - w) / 2, b = a + w;
    if (s.roof === "pediment") { const e: V2[] = [[a, y], [b, y], [b, y + 0.55], [W / 2, y + 0.55 + w * 0.2], [a, y + 0.55]]; f.slab(s.m === "clap" ? "paint" : s.m, e, -0.22, 0.03, p.body); f.sweep("paint", [[0, 0], [a - 0.02, 0]], [[-0.22, y + 0.42], [0.05, y + 0.42], [0.09, y + 0.5], [-0.24, y + 0.53]], p.trim); f.sweep("paint", [[b + 0.02, 0], [W, 0]], [[-0.22, y + 0.42], [0.05, y + 0.42], [0.09, y + 0.5], [-0.24, y + 0.53]], p.trim); for (const k of [0, 1]) { const A = k ? e[3] : e[4], B = k ? e[2] : e[3]; f.slab("paint", [[A[0] - (k ? 0 : 0.1), A[1]], [B[0] + (k ? 0.1 : 0), B[1]], [B[0] + (k ? 0.1 : 0), B[1] + 0.13], [A[0] - (k ? 0 : 0.1), A[1] + 0.13]], -0.26, 0.16, p.trim); } f.lathe("paint", W / 2, 0.03, [[0.3, -0.02], [0.3, 0.02], [0.2, 0.06], [0.05, 0.07], [0, 0.07]].map(([r, z]) => [r, z] as V2), 14, p.accent, y + 0.6, 0.2); finial(f, W / 2, y + 0.65 + w * 0.2, -0.1, 0.6, p.trim, "paint"); }
    else for (const [i, k] of [0, 1, 2].entries()) { const x = a + (w * 0.5 * k) / 3; f.box(s.m === "clap" ? "paint" : s.m, x, W - x, y + i * 0.36, y + (i + 1) * 0.36, -0.22, 0.03, p.body); f.box("stone", x - 0.05, W - x + 0.05, y + (i + 1) * 0.36, y + (i + 1) * 0.36 + 0.07, -0.27, 0.08, p.trim, ""); }
    f.box(s.m === "clap" ? "paint" : s.m, 0, W, y - 0.02, y + 0.44, -0.22, 0, p.body, "bd");
  }
  if (s.roof === "gable") { const h = W * 0.42; const sh2: V2[] = [[0, y], [W, y], [W / 2, y + h]], o: Open = { u: W / 2, v: y + 0.3, w: 0.72, h: 1.15, top: "round" }; if (s.m === "clap") boards(f, sh2, [o], blend(p.body, p.mid, 0.4), 0.13, true); else wall(f, s.m, sh2, [o], p.body); window(f, o, { p, head: "hood", case: 0.08 }); gable(f, 0, W, y, h, D, s.tone ?? rgb("#7d7a76"), 0.3, s.cheap); bargeboard(f, 0, W, y, h, 0.3, p.trim); finial(f, W / 2, y + h - 0.05, 0.26, 0.7, p.trim, "paint"); shell(f, W, D, y, y, s.m, p.body, { base: lo, dark: s.front && G, sides }); f.face(s.m === "clap" ? "paint" : s.m, [[W, y, -D], [0, y, -D], [W / 2, y + h, -D]], p.body); }
  if (s.chimney !== undefined) chimney(f, W * s.chimney, y - 0.3, -D * 0.4, s.roof === "gable" ? 3 : 1.7, rgb("#a5614c"));
  if (s.solid !== false) { const a = f.world(0, 0, 0), b = f.world(W, 0, 0); f.t.solids.push({ a: [a[0], a[2]], b: [b[0], b[2]] }); }
};
export const bargeboard = (f: Frame, u0: number, u1: number, v: number, h: number, over: number, c: Rgb) => {
  const um = (u0 + u1) / 2, half = (u1 - u0) / 2, k = h / half, z = over;
  for (const s of [-1, 1]) {
    const x0 = um + s * (half + over), y0 = v - over * k, L: V2[] = [[x0, y0 - 0.05], [um, v + h - 0.05], [um, v + h - 0.29], [x0, y0 - 0.29]];
    f.slab("paint", s < 0 ? L.slice().reverse() : L, z - 0.04, z, c);
    const n = Math.round(Math.hypot(half + over, h) / 0.2);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = x0 + (um - x0) * t, y = y0 + (v + h - y0) * t - 0.29; f.slab("paint", arc(x, y, 0.075, 0, Math.PI * 2, 8).slice(0, -1), z - 0.035, z - 0.005, c); }
  }
  f.sweep("paint", [[um - half * 0.42, z - 0.02], [um + half * 0.42, z - 0.02]], [[-0.02, v + h * 0.58 - 0.05], [0.02, v + h * 0.58 - 0.05], [0.02, v + h * 0.58 + 0.03], [-0.02, v + h * 0.58 + 0.03]], c);
  f.box("paint", um - 0.04, um + 0.04, v + h * 0.5, v + h, z - 0.04, z, c, "");
};
export { bracket, outline };
