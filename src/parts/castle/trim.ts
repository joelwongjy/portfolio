import { arch, blend, dim, door, Frame, type Kit, type Level, type Mat, type Rgb, type V2, type V3 } from "./kit";
import { GOLD, IRON, OAK, STONE, TRIM } from "./plan";

const PLAIN: Rgb = [1, 1, 1];
export const hole = (f: Frame, p: V2[], w = 0.006) => pane(f, p, w, 3);
export const pane = (f: Frame, p: V2[], w: number, kind: number, rise = 0) => {
  const x = p.map((q) => q[0]), y = p.map((q) => q[1]), [u0, v0, W, H] = [Math.min(...x), Math.min(...y), Math.max(...x) - Math.min(...x), Math.max(...y) - Math.min(...y)], c: V2 = [u0 + W / 2, v0 + H / 2], seed = f.k.rnd();
  p.forEach((q, i) => { const r = p[(i + 1) % p.length]; f.face("glass", [[...c, w], [...q, w], [...r, w]], kind === 2 ? [0.6, 0.35, 0.12] : PLAIN, { n: [0, 0, 1], uv: [c, q, r].map(([a, b]): V2 => [a - u0 - W / 2, b - v0 - H / 2]), e: [0, 0, 0].map(() => [kind + (rise / H) * 0.9, seed, W, H]) }); });
};
export const grow = (p: V2[], d: number, closed = true): V2[] => p.map((q, i) => {
  const n = (s: V2, t: V2): V2 => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1; return [(t[1] - s[1]) / l, -(t[0] - s[0]) / l]; };
  const last = p.length - 1, a = n(p[(i + last) % p.length], q), b = n(q, p[(i + 1) % p.length]), m = !closed && i === 0 ? b : a, o = !closed && i === last ? a : b, k = Math.max(0.35, 1 + m[0] * o[0] + m[1] * o[1]);
  return [q[0] + ((m[0] + o[0]) / k) * d, q[1] + ((m[1] + o[1]) / k) * d];
});
export const band = (f: Frame, m: Mat, p: V2[], wide: number, w0: number, w1: number, c: Rgb | ((i: number) => Rgb), closed = true, back = -0.02) => {
  const q = grow(p, wide, closed), n = p.length;
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const j = (i + 1) % n, t = typeof c === "function" ? c(i) : c;
    f.face(m, [[...p[i], w1], [...q[i], w1], [...q[j], w1], [...p[j], w1]], t, { n: [0, 0, 1] });
    f.face(m, [[...q[i], w1], [...q[i], w0], [...q[j], w0], [...q[j], w1]], t);
    f.face(m, [[...p[j], w1], [...p[j], back], [...p[i], back], [...p[i], w1]], t, { a: 0.75 });
  }
};
export const loopSlit = (f: Frame, v: number, h: number, w = 0.006, u = 0) => {
  if (!f.k.fine) return;
  pane(f, [[u - h * 0.18, v - h * 0.1], [u + h * 0.18, v - h * 0.1], [u + h * 0.18, v + h * 1.1], [u - h * 0.18, v + h * 1.1]], w, 4);
};
export const dome = (f: Frame, m: Mat, u: number, v: number, w: number, r: number, h: number, c: Rgb, seg = 8) => {
  const s = f.k.soup(m, c), rings = [0, 0.5, 0.85, 1].map((t) => { const [rr, hh] = [Math.cos((t * Math.PI) / 2) * r, Math.sin((t * Math.PI) / 2) * h]; return Array.from({ length: seg + 1 }, (_, i) => { const a = (i / seg) * Math.PI * 2, [x, y] = [Math.cos(a), Math.sin(a)]; const n = f.dir(x * Math.cos((t * Math.PI) / 2), y * Math.cos((t * Math.PI) / 2), Math.sin((t * Math.PI) / 2) + 0.05); return s.vert(f.world(u + x * rr, v + y * rr, w + hh), n, u + x * rr, v + y * rr, c, t < 0.1 ? 0.5 : 1); }); });
  for (let j = 0; j < 3; j++) for (let i = 0; i < seg; i++) { s.tri(rings[j][i], rings[j][i + 1], rings[j + 1][i + 1]); if (j < 2) s.tri(rings[j][i], rings[j + 1][i + 1], rings[j + 1][i]); }
};

const CURL: V2[] = [[0, 0], [0.26, 0.02], [0.34, 0.09], [0.34, 0.24], [0.28, 0.31], [0.5, 0.33], [0.63, 0.41], [0.64, 0.56], [0.57, 0.64], [0.82, 0.66], [0.97, 0.74], [1, 0.86], [1, 1], [0, 1]];
export const bracket = (f: Frame, h: number, out: number, wide: number, c: Rgb, m: Mat = "paint", u = 0) => {
  f.at(u, 0, -out).side(m, CURL.map(([w, v]): V2 => [w * out, v * h - h]), -wide / 2, wide / 2, c, 0.92);
};
export const machic = (f: Frame, o: { out: number; rise: number; open: number; high: number; c: Rgb; m?: Mat; n?: number }) => {
  const { out, rise, open, high, c, m = "paint", n = 4 } = o, W = f.len, a = (W * open) / 2, p = arch(0, 0, a, rise, f.k.fine ? n : 1).reverse();
  f.flat(m, [[-W / 2, 0], ...p, [W / 2, 0], [W / 2, high], [-W / 2, high]], [], 0, c);
  if (!f.k.fine) return;
  f.rim(m, p, -out, 0, c, { closed: false, a: 0.3 });
  f.face(m, [[-W / 2, rise + 0.01, -out], [W / 2, rise + 0.01, -out], [W / 2, rise + 0.01, 0], [-W / 2, rise + 0.01, 0]], c, { n: [0, -1, 0], a: 0.25 });
  for (const s of [-1, 1]) f.face(m, [[(s * W) / 2, 0, -out], [s * a, 0, -out], [s * a, 0, 0], [(s * W) / 2, 0, 0]].map((q) => q as V3), c, { n: [0, -1, 0], a: 0.4 });
};
export const merlons = (fs: Frame[], o: { wide?: number; h: number; d?: number; m?: Mat; c?: Rgb; cap?: Rgb; slit?: number }) => {
  const { wide = 0.62, h, d = 0.18, m = "stone", c = STONE, cap = TRIM, slit = 0 } = o;
  fs.forEach((f, i) => {
    const W = f.len * wide * (0.97 + f.k.rnd() * 0.06), g = h * (0.985 + f.k.rnd() * 0.03), t = Math.min(0.075, h * 0.16);
    f.box(m, -W / 2, W / 2, 0, g, -d, 0, c, { skip: f.k.fine ? "dt" : "dtb", worn: m === "stone" ? 0.012 : 0.006 });
    f.box("paint", -W / 2 - 0.03, W / 2 + 0.03, g, g + t, -d - 0.03, 0.035, dim(cap, 0.94 + f.k.rnd() * 0.12), { skip: f.k.fine ? "" : "dblr", worn: 0.014 });
    if (slit && i % slit === 0 && f.k.fine) hole(f, [[-0.018, g * 0.18], [0.018, g * 0.18], [0.018, g * 0.82], [-0.018, g * 0.82]]);
  });
};
export const crest = (k: Kit, a: V3, b: V3, h: number, c: Rgb, gap = 0.22) => {
  const f = Frame.between(k, [a[0], a[2]], [b[0], b[2]], a[1]), n = Math.max(2, Math.round(f.len / gap)), rise = b[1] - a[1];
  f.box("gold", 0, f.len, -0.02, h * 0.16, -0.025, 0.025, c, { skip: "d" });
  if (!k.fine) return;
  for (let i = 0; i < n; i++) {
    const u = ((i + 0.5) / n) * f.len, y = (rise * u) / f.len, s = h * 0.17;
    for (const w of [0.012, -0.012]) { const p: V3[] = [[u - s * 0.3, y, w], [u + s * 0.3, y, w], [u + s * 0.35, y + h * 0.45, w], [u + s * 1.5, y + h * 0.62, w], [u + s * 0.45, y + h * 0.72, w], [u, y + h, w], [u - s * 0.45, y + h * 0.72, w], [u - s * 1.5, y + h * 0.62, w], [u - s * 0.35, y + h * 0.45, w]]; f.face("gold", w > 0 ? p : p.reverse(), c); }
  }
};
export const finial = (k: Kit, x: number, y: number, z: number, h: number, r: number, style = 0, c: Rgb = GOLD) => {
  if (!k.fine) { k.lathe("gold", x, z, [[r, y - 0.05], [r * 0.4, y + h * 0.5], [0.012, y + h]], c, { seg: 10 }); return; }
  const cap: Level[] = [[r * 1.15, y - 0.05], [r * 1.18, y], [r * 0.95, y + h * 0.05], [r * 0.42, y + h * 0.4], [r * 0.36, y + h * 0.44], [r * 0.8, y + h * 0.46], [r * 0.85, y + h * 0.5], [r * 0.4, y + h * 0.53], [r * 0.16, y + h * 0.57]], b = h * 0.055, q = y + h * 0.66;
  k.lathe("gold", x, z, [...cap, [r * 0.14, q - b], [b * 0.75, q - b * 0.7], [b, q], [b * 0.75, q + b * 0.7], [r * 0.12, q + b], [0.008, y + h]], c, { seg: 10 });
  if (style === 0) return;
  for (const a of [0, Math.PI / 2]) {
    const f = Frame.out(k, x, z, 0, a, y + h * 0.83), s = h * 0.1;
    for (const w of [0.006, -0.006]) { const p: V3[] = [[-s, 0, w], [-s * 0.55, -s * 0.28, w], [0, -s * 0.12, w], [s * 0.55, -s * 0.28, w], [s, 0, w], [s * 0.55, s * 0.28, w], [0, s * 0.12, w], [-s * 0.55, s * 0.28, w]]; f.face("gold", w > 0 ? p : p.reverse(), c, { n: [0, 0, Math.sign(w)] }); }
  }
};
export const pinnacle = (k: Kit, x: number, z: number, y0: number, y1: number, y2: number, r: number, c: Rgb = TRIM, tip: Rgb = GOLD) => {
  k.lathe("paint", x, z, [[r, y0], [r, y1], [r * 1.35, y1 + r * 0.4], [r * 1.35, y1 + r * 0.8], [r * 0.9, y1 + r]], c, { seg: 10, from: -Math.PI / 4 });
  k.lathe("gold", x, z, [[r * 0.95, y1 + r * 0.95], [r * 0.5, y1 + (y2 - y1) * 0.5], [r * 0.62, y1 + (y2 - y1) * 0.55], [0.014, y2]], tip, { seg: 10 });
};
export const flag = (k: Kit, x: number, y: number, z: number, h: number, c: Rgb, d: Rgb, lean: V2 = [0.05, 0.02]) => {
  const top: V3 = [x + lean[0] * h, y + h, z + lean[1] * h];
  k.tube("gold", [[x, y, z], top], 0.017, GOLD, 5);
  k.lathe("gold", top[0], top[2], [[0.01, top[1] - 0.03], [0.035, top[1]], [0.01, top[1] + 0.05]], GOLD, { seg: 6 });
  const n = k.fine ? 9 : 2, s = k.soup("cloth"), key = k.rnd() * 6, long = 0.95, tall = 0.42, ids: number[] = [];
  for (let i = 0; i <= n; i++) for (const j of [0, 1]) { const t = i / n, w = 1 - t * 0.82, v = top[1] - 0.05 - tall / 2 + (j - 0.5) * tall * w, m = (v - y) / h; ids.push(s.vert([x + lean[0] * h * m + t * long, v, z + lean[1] * h * m - t * 0.28], [0.28, 0, 0.96], t, j * tall, blend(c, d, Math.min(1, Math.max(0, t * 1.6 - 0.35 + (j ? 0 : 0.2)))), 1, [t, key, 0, 0])); }
  for (let i = 0; i < n; i++) { const a = i * 2; s.tri(ids[a], ids[a + 2], ids[a + 3]); s.tri(ids[a], ids[a + 3], ids[a + 1]); }
};
export const lantern = (f: Frame, u: number, v: number, s = 1, arm = 0.42) => {
  const k = f.k, c = IRON, at = (a: number, b: number, w: number) => f.world(u + a, v + b, w);
  if (!k.fine) return;
  f.box("paint", u - 0.05 * s, u + 0.05 * s, v - 0.16 * s, v + 0.3 * s, 0, 0.03, c);
  k.tube("paint", [at(0, 0.02, 0.02), at(0, 0.18 * s, arm * 0.35), at(0, 0.27 * s, arm * 0.8), at(0, 0.22 * s, arm)], 0.014 * s, c, 5);
  k.tube("paint", [at(0, -0.12 * s, 0.02), at(0, -0.02, arm * 0.4), at(0, 0.12 * s, arm * 0.55), at(0, 0.2 * s, arm * 0.42)], 0.01 * s, c, 4);
  hang(k, at(0, 0.22 * s, arm), s);
};
export const hang = (k: Kit, p: V3, s: number) => {
  const c = IRON, [x, y, z] = p, r = 0.085 * s, y1 = y - 0.1 * s, y0 = y - 0.42 * s;
  k.lathe("paint", x, z, [[0.012, y], [0.02 * s, y1 + 0.05 * s], [r * 1.45, y1], [r * 1.35, y1 - 0.025 * s], [r * 0.8, y1 - 0.025 * s]], c, { seg: 15 });
  k.lathe("paint", x, z, [[0.01, y0 - 0.1 * s], [r * 0.6, y0 - 0.02 * s], [r * 1.05, y0], [r * 0.9, y0 + 0.03 * s]], c, { seg: 15 });
  for (let i = 0; i < 6; i++) { const f = Frame.out(k, x, z, r * 0.8, ((i + 0.5) / 6) * Math.PI * 2, 0); pane(f, [[-r * 0.48, y0], [r * 0.48, y0], [r * 0.55, y1 - 0.02], [-r * 0.55, y1 - 0.02]], 0, 2); const a = (i / 6) * Math.PI * 2; k.tube("paint", [[x + Math.cos(a) * r, y0, z + Math.sin(a) * r], [x + Math.cos(a) * r * 1.1, y1, z + Math.sin(a) * r * 1.1]], 0.009 * s, c, 4); }
};
export const timberDoor = (f: Frame, u: number, half: number, spring: number, rise: number, w = 0.02, c = OAK) => {
  const n = 5;
  for (let i = 0; i < n; i++) {
    const a = u - half + (2 * half * i) / n + 0.006, b = u - half + (2 * half * (i + 1)) / n - 0.006, top = (x: number) => spring + rise * Math.sqrt(Math.max(0, 1 - ((x - u) / half) ** 2)) ** 1.2;
    f.slab("wood", [[a, 0.02], [b, 0.02], [b, top(b)], [(a + b) / 2, top((a + b) / 2)], [a, top(a)]], w - 0.03, w + f.k.rnd() * 0.008, dim(c, 0.8 + f.k.rnd() * 0.4));
  }
  for (const v of [0.35, spring * 0.86]) { f.slab("paint", [[u - half * 0.96, v - 0.028], [u + half * 0.5, v - 0.018], [u + half * 0.72, v - 0.075], [u + half * 0.86, v], [u + half * 0.72, v + 0.075], [u + half * 0.5, v + 0.018], [u - half * 0.96, v + 0.028]], w, w + 0.018, IRON); for (let i = 0; i < 4; i++) dome(f, "paint", u - half * 0.85 + i * half * 0.42, v, w + 0.018, 0.016, 0.012, IRON, 5); }
  dome(f, "paint", u + half * 0.7, spring * 0.5, w + 0.01, 0.045, 0.02, IRON, 8);
  hole(f, [[u - 0.015, spring * 0.5], [u + 0.015, spring * 0.5], [u + 0.015, spring * 0.72], [u - 0.015, spring * 0.72]], w + 0.012);
};
export const shield = (f: Frame, u: number, v: number, s: number, w: number, c: Rgb, d: Rgb, rim: Rgb, charge = 0, m: Mat = "gold") => {
  const p = (k: number): V2[] => [[-0.5, 0.55], [0, 0.6], [0.5, 0.55], [0.5, 0], [0.42, -0.3], [0.22, -0.56], [0, -0.7], [-0.22, -0.56], [-0.42, -0.3], [-0.5, 0]].map(([x, y]) => [u + x * s * k, v + y * s * k] as V2).reverse();
  f.slab(m, p(1), w - 0.02, w + 0.035 * s, rim);
  f.slab(m, p(0.86), w, w + 0.05 * s, c);
  const q = (l: V2[]) => f.slab(m, l.map(([x, y]) => [u + x * s, v + y * s] as V2), w, w + 0.085 * s, d);
  if (charge === 0) { q([[-0.4, -0.12], [0, 0.18], [0.4, -0.12], [0.4, 0.04], [0, 0.34], [-0.4, 0.04]]); dome(f, m, u, v - 0.28 * s, w + 0.05 * s, 0.09 * s, 0.05 * s, d); }
  if (charge === 1) { q([[-0.4, 0.02], [0.4, 0.02], [0.4, 0.2], [-0.4, 0.2]]); for (const x of [-0.2, 0.2]) dome(f, m, u + x * s, v + 0.36 * s, w + 0.05 * s, 0.07 * s, 0.05 * s, d); dome(f, m, u, v - 0.22 * s, w + 0.05 * s, 0.12 * s, 0.05 * s, d); }
  if (charge === 2) q([[-0.09, 0.48], [-0.09, 0.1], [-0.4, 0.1], [-0.4, -0.06], [-0.09, -0.06], [-0.09, -0.5], [0.09, -0.5], [0.09, -0.06], [0.4, -0.06], [0.4, 0.1], [0.09, 0.1], [0.09, 0.48]]);
};
export const scroll = (f: Frame, u: number, v: number, s: number, side: number, w: number, c: Rgb, m: Mat = "gold") => f.k.tube(m, Array.from({ length: 13 }, (_, i): V3 => { const t = i / 12, a = t * 5.2 - 1.2, r = s * (0.42 - t * 0.3); return f.world(u + side * (s * 0.42 + Math.cos(a) * r), v + Math.sin(a) * r + t * s * 0.2, w); }), (t) => s * 0.07 * (1 - t * 0.5), c, 5);
export const leaf = (f: Frame, u: number, v: number, a: number, long: number, wide: number, w: number, c: Rgb, m: Mat = "gold") => {
  const [x, y] = [Math.cos(a), Math.sin(a)], at = (d: number, e: number, h: number): V3 => [u + (x * d - y * e) * long, v + (y * d + x * e) * long, w + h * wide], r = wide / long;
  const left = [at(0, 0.12 * r, 0), at(0.3, 0.5 * r, 0.06), at(0.68, 0.42 * r, 0.12), at(1, 0.16 * r, 0.02)], right = [at(0, -0.12 * r, 0), at(0.3, -0.5 * r, 0.06), at(0.68, -0.42 * r, 0.12), at(1, 0.16 * r, 0.02)], spine = [at(0, 0, 0.25), at(0.3, 0, 0.62), at(0.68, 0.03 * r, 0.52), at(1, 0.16 * r, 0.06)];
  for (let i = 0; i < 3; i++) { f.face(m, [spine[i], spine[i + 1], left[i + 1], left[i]], c); f.face(m, [right[i], right[i + 1], spine[i + 1], spine[i]], dim(c, 0.88)); }
};
// The lark of Larkmere, climbing with its wings up and a sprig in its beak. Every piece is convex, so cloth can fan it out from its first corner
export const emblem = (s: number): V2[][] => {
  const ring = (x: number, y: number, a: number, b: number, lean: number, n = 12): V2[] => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, [u, v] = [Math.cos(t) * a, Math.sin(t) * b]; return [x + u * Math.cos(lean) - v * Math.sin(lean), y + u * Math.sin(lean) + v * Math.cos(lean)]; });
  const l: V2[][] = [
    ring(0, -0.12, 0.42, 0.2, 0.95), ring(0.27, 0.32, 0.17, 0.15, 0.6), [[0.38, 0.32], [0.62, 0.5], [0.34, 0.46]], [[0.16, 0.42], [0.24, 0.45], [0.06, 0.64]],
    [[-0.14, -0.4], [-0.06, -0.48], [-0.34, -0.98], [-0.5, -0.9]], [[-0.1, -0.46], [-0.02, -0.48], [-0.12, -1], [-0.28, -1]],
    [[-0.12, -0.14], [0.02, 0.14], [-0.34, 0.92], [-0.52, 0.98]], [[-0.14, -0.16], [-0.1, 0.02], [-0.56, 0.8], [-0.72, 0.76]], [[-0.16, -0.2], [-0.14, -0.06], [-0.76, 0.56], [-0.88, 0.46]],
    [[0.1, -0.14], [0.2, 0.02], [0.86, 0.12], [0.98, -0.02]], [[0.08, -0.18], [0.16, -0.08], [0.9, -0.1], [0.92, -0.24]], [[0.04, -0.24], [0.14, -0.16], [0.76, -0.3], [0.72, -0.42]],
    ring(0.68, 0.56, 0.1, 0.045, 0.9, 8), ring(0.76, 0.48, 0.1, 0.045, 0.1, 8),
  ];
  const turn = (q: V2[]) => q.reduce((a, [x, y], i) => { const [u, v] = q[(i + 1) % q.length]; return a + x * v - u * y; }, 0);
  return l.map((q) => (turn(q) < 0 ? [...q].reverse() : q).map(([x, y]): V2 => [x * s, y * s]));
};
export const crested = (f: Frame, u: number, v: number, s: number, w: number) => {
  const c = GOLD, deep = dim(GOLD, 0.45);
  shield(f, u, v - 0.14 * s, 0.42 * s, w + 0.02, dim(c, 0.62), c, c, 3);
  if (!f.k.fine) return;
  for (const l of emblem(0.15 * s)) f.slab("gold", l.map(([x, y]): V2 => [u + x, v - 0.12 * s + y]), w + 0.03, w + 0.062, c);
  for (const d of [-1, 1]) {
    for (const [x, y, a, long, wide] of [[0.1, 0.18, 0.95, 0.3, 0.13], [0.14, 0.14, 0.45, 0.36, 0.14], [0.2, 0.08, -0.05, 0.3, 0.14], [0.21, -0.02, -0.5, 0.3, 0.13], [0.21, -0.14, -0.85, 0.27, 0.12], [0.17, -0.27, -1.2, 0.22, 0.1], [0.3, 0.24, 0.1, 0.18, 0.09], [0.36, 0.02, -0.3, 0.14, 0.08], [0.33, -0.2, -0.9, 0.14, 0.08]]) leaf(f, u + d * x * s, v + y * s, d > 0 ? a : Math.PI - a, long * s, wide * s, w + 0.012, c);
    scroll(f, u + d * 0.34 * s, v + 0.3 * s, 0.13 * s, d, w + 0.03, c);
  }
  dome(f, "gold", u, v + 0.2 * s, w, 0.095 * s, 0.11 * s, dim(c, 0.9), 10);
  for (const y of [0.17, 0.205]) f.box("gold", u - 0.075 * s, u + 0.075 * s, v + y * s, v + (y + 0.014) * s, w + 0.09 * s, w + 0.125 * s, deep);
  f.box("gold", u - 0.115 * s, u + 0.115 * s, v + 0.27 * s, v + 0.31 * s, w, w + 0.09 * s, c, { worn: 0.003 });
  for (let i = -2; i <= 2; i++) { const h = i % 2 ? 0.37 : 0.42; f.slab("gold", [[u + (i * 0.05 - 0.022) * s, v + 0.3 * s], [u + (i * 0.05 + 0.022) * s, v + 0.3 * s], [u + i * 0.052 * s, v + h * s]], w + 0.02, w + 0.07 * s, c); dome(f, "gold", u + i * 0.052 * s, v + h * s, w + 0.03 * s, 0.017 * s, 0.02 * s, c, 5); }
};
export const gilt = (f: Frame, u: number, v: number, half: number, tall: number, w: number) => {
  const c = GOLD, back = dim(GOLD, 0.26), p: V2[] = [[u - half, v - tall * 0.86], [u, v - tall], [u + half, v - tall * 0.86], [u + half, v + tall], [u - half, v + tall]];
  f.slab("gold", p, w - 0.03, w + 0.012, back);
  if (!f.k.fine) return;
  band(f, "gold", p, 0.03, w, w + 0.045, c, true, w);
  for (const [x, y] of [[0, 0], [0.5, 0.5], [-0.5, 0.5], [0.5, -0.45], [-0.5, -0.45]]) {
    const big = x ? 0.5 : 1, n = x ? 5 : 8, [a, b] = [u + x * half, v + y * tall];
    for (let i = 0; i < n; i++) leaf(f, a, b, (i / n) * Math.PI * 2 + 0.39, half * 0.62 * big, half * 0.36 * big, w + 0.014, c);
    dome(f, "gold", a, b, w + 0.02, half * 0.17 * big, half * 0.17, c, 8);
  }
  for (const s of [-1, 1]) { scroll(f, u, v + tall * 0.72, half * 0.8, s, w + 0.035, c); scroll(f, u, v - tall * 0.66, half * 0.8, s, w + 0.035, c); }
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) dome(f, "gold", u + s * half * 0.88, v - tall * 0.75 + (i / 8) * tall * 1.62, w + 0.012, half * 0.05, half * 0.06, c, 5);
};
export const plaque = (f: Frame, u: number, v: number, s: number) => {
  const c = dim(TRIM, 0.95), low = dim(TRIM, 0.5), W = 0.2 * s, H = 0.52 * s, p: V2[] = [[u - W, v - H], [u + W, v - H], [u + W, v + H], [u - W, v + H]];
  f.slab("paint", p, -0.02, 0.018, low);
  if (!f.k.fine) return;
  band(f, "paint", grow(p, -0.035 * s), 0.035 * s, 0, 0.05 * s, c, true, 0);
  for (let i = -2; i <= 2; i++) leaf(f, u, v + 0.24 * s, Math.PI / 2 + i * 0.52, (0.2 - Math.abs(i) * 0.02) * s, 0.09 * s, 0.03, c, "paint");
  dome(f, "paint", u, v + 0.24 * s, 0.03, 0.045 * s, 0.05 * s, c, 8);
  for (const l of emblem(0.15 * s)) f.slab("paint", l.map(([x, y]): V2 => [u + x, v + 0.02 * s + y]), 0.01, 0.055, c);
  for (const d of [-1, 1]) for (const [y, a, l] of [[-0.2, 0.5, 0.17], [-0.27, -0.1, 0.17], [-0.33, -0.75, 0.15]]) leaf(f, u + d * 0.01 * s, v + y * s, d > 0 ? a : Math.PI - a, l * s, 0.08 * s, 0.026, c, "paint");
  for (let i = 0; i < 4; i++) dome(f, "paint", u, v - (0.2 + i * 0.075) * s, 0.02, (0.032 - i * 0.004) * s, 0.03 * s, c, 6);
};
export const arrow = (f: Frame, v: number, h: number, w = 0.004, u = 0) => {
  if (!f.k.fine) return;
  pane(f, [[u - h * 0.25, v - h * 0.1], [u + h * 0.25, v - h * 0.1], [u + h * 0.25, v + h * 1.1], [u - h * 0.25, v + h * 1.1]], w, 5);
};
type Light = { trim?: number; out?: number; w?: number; deep?: number; kind?: number; bare?: boolean; grid?: boolean; sill?: boolean; c?: Rgb; mull?: number; bars?: number[]; frame?: Rgb };
export const light = (f: Frame, u: number, low: number, half: number, spring: number, rise: number, o: Light = {}) => {
  const { trim = 0.08, out = 0.06, w = 0, deep = 0, kind = 0, bare = false, sill = !bare, c = TRIM, mull = 0, bars = [], frame = OAK } = o;
  const p = door(u, low, spring, half, rise, f.k.fine ? 5 : 2), at = w - deep + 0.008;
  pane(f, p, at, kind, rise);
  if (!f.k.fine) return;
  if (trim) band(f, "paint", p, trim, w - 0.02, w + (bare ? 0.02 : out), (i) => dim(c, 0.93 + ((i * 7) % 5) * 0.03), true, at - 0.02);
  if (sill) f.box("paint", u - half - trim * 1.4, u + half + trim * 1.4, low - trim * 1.2, low - trim * 0.1, w - 0.02, w + out + 0.06, c, { worn: 0.012, a: 0.9 });
  const top = (x: number) => spring + rise * Math.sqrt(Math.max(0, 1 - ((x - u) / half) ** 2)), t = Math.min(0.022, half * 0.09);
  for (let i = 1; i <= mull; i++) { const x = u - half + (2 * half * i) / (mull + 1); f.box("wood", x - t, x + t, low, top(x), at, at + 0.035, frame); }
  for (const b of bars) f.box("wood", u - half, u + half, low + (spring - low) * b - t, low + (spring - low) * b + t, at, at + 0.03, frame);
};
export const ogee = (u: number, spring: number, half: number, rise: number): V2[] => { const r: V2[] = [[1, 0], [0.98, 0.2], [0.88, 0.4], [0.7, 0.55], [0.46, 0.65], [0.23, 0.74], [0.08, 0.87], [0, 1]].map(([x, y]) => [u + x * half, spring + y * rise]); return [...r, ...r.slice(0, -1).reverse().map(([x, y]): V2 => [2 * u - x, y])]; };
