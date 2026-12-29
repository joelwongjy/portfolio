import { random } from "../../core/tools";
import { GROVE, hex, vary, Weave, type N3, type Shape, type Tint } from "./weave";

const norm = (x: number, y: number, z: number): N3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const pick = <V>(a: V[], r: () => number) => a[Math.floor(r() * a.length)];
const BOX = [4, 5], GERANIUM = [6, 7], IVY = [8, 9], BLADE = [10, 11], LAUREL = [12, 13], ELM = [0, 1, 2, 3], FERN = GROVE + 10, MOSS = GROVE + 11, BLOOM = GROVE + 12, SPIKE = GROVE + 13;

type Clump = { seed: number; wide: number; high: number; leaves: number; leaf: number; cells: number[]; greens: string[]; heads: number; head: number; cell: number; quarter: number; tints: string[]; spike?: boolean; dome?: number };
const clump = (o: Clump): Shape => {
  const r = random(o.seed), w = new Weave(random(o.seed + 1)), greens = o.greens.map(hex), tints = o.tints.map(hex), dome = o.dome ?? 0.35;
  const top = (l: number) => o.high * (1 - dome * l * l);
  for (let i = 0; i < o.leaves; i++) {
    const a = r() * 6.283, l = Math.sqrt(r()), x = Math.cos(a) * l * o.wide, z = Math.sin(a) * l * o.wide, h = top(l) * (o.spike ? 0.55 : 0.82), y = h * r() ** 0.7;
    w.spray({ at: [x, y * 0.72, z], dir: norm(Math.cos(a) * l + (r() - 0.5) * 1.2, 0.7, Math.sin(a) * l + (r() - 0.5) * 1.2), out: norm(Math.cos(a) * l, 1, Math.sin(a) * l), size: o.leaf * (0.7 + r() * 0.6), cell: pick(o.cells, r), tint: vary(pick(greens, r), r, 0.2), rank: r(), ao: 0.3 + 0.7 * (y / h), flex: 0.3 * (y / h), shine: 0.35 });
  }
  for (let i = 0; i < o.heads; i++) {
    const a = r() * 6.283, l = Math.sqrt(r()), x = Math.cos(a) * l * o.wide, z = Math.sin(a) * l * o.wide, y = top(l) * (0.72 + 0.28 * r()), size = o.head * (0.72 + r() * 0.5), tint = vary(pick(tints, r), r, 0.14), lean = norm(Math.cos(a) * l * 0.5 + (r() - 0.5) * 0.35, 1, Math.sin(a) * l * 0.5 + (r() - 0.5) * 0.35);
    if (o.spike) { const yaw = r() * 6.283; w.spray({ at: [x, Math.max(0.03, y - size * 0.8), z], dir: norm(lean[0] * 0.35, 1, lean[2] * 0.35), out: [Math.cos(yaw), 0.3, Math.sin(yaw)], size, wide: 0.5, cell: o.cell, quarter: o.quarter, tint, rank: r() * 0.8, ao: 1, flex: 0.5, shine: 0, soft: 0.6, bend: 0.06 }); }
    else w.spray({ at: [x, y, z], dir: norm(r() - 0.5, 0.15 * (r() - 0.5), r() - 0.5), out: lean, size, cell: o.cell, quarter: o.quarter, tint, rank: r() * 0.8, ao: 1, flex: 0.4, shine: 0, soft: 0.4, lie: true, mid: true, bend: 0.1 });
  }
  return w.build();
};
const blades = (o: { seed: number; count: number; wide: number; high: number; greens: string[]; blooms?: number; thin?: number; splay?: number }): Shape => {
  const r = random(o.seed), w = new Weave(random(o.seed + 1)), greens = o.greens.map(hex), iris = ["#5b4bb0", "#7462c4", "#8d7bd0"].map(hex);
  for (let i = 0; i < o.count; i++) {
    const a = r() * 6.283, l = Math.sqrt(r()) * o.wide, b = a + (r() - 0.5) * 1.6;
    w.spray({ at: [Math.cos(a) * l, -0.02, Math.sin(a) * l], dir: norm(Math.cos(b) * (o.splay ?? 0.3) * r(), 1, Math.sin(b) * (o.splay ?? 0.3) * r()), out: norm(Math.cos(b), 0.5, Math.sin(b)), size: o.high * (0.6 + r() * 0.5), wide: o.thin ?? 0.55, cell: pick(BLADE, r), tint: vary(pick(greens, r), r, 0.2), rank: r(), ao: 0.7 + r() * 0.3, flex: 0.7, shine: 0.45, bend: 0.24, soft: 0.6 });
  }
  for (let i = 0; i < (o.blooms ?? 0); i++) { const a = r() * 6.283, l = Math.sqrt(r()) * o.wide, size = 0.15 + r() * 0.05, yaw = r() * 6.283; w.spray({ at: [Math.cos(a) * l, o.high * (0.7 + r() * 0.25), Math.sin(a) * l], dir: [0, 1, 0], out: [Math.cos(yaw), 0.3, Math.sin(yaw)], size, cell: SPIKE, quarter: 2, tint: vary(pick(iris, r), r, 0.15), rank: r() * 0.6, ao: 1, flex: 0.7, shine: 0, soft: 0.6 }); }
  return w.build();
};
const fern = (seed: number): Shape => {
  const r = random(seed), w = new Weave(random(seed + 1)), greens = ["#93a86a", "#84995f", "#a5b577"].map(hex);
  for (let i = 0; i < 34; i++) { const a = i * 2.4 + r(), up = 0.35 + r() * 1.1; w.spray({ at: [Math.cos(a) * 0.05, 0.02, Math.sin(a) * 0.05], dir: norm(Math.cos(a), up, Math.sin(a)), out: norm(-Math.cos(a) * 0.4, 1, -Math.sin(a) * 0.4), size: 0.5 + r() * 0.3, wide: 0.62, cell: FERN, tint: vary(pick(greens, r), r, 0.18), rank: r(), ao: 0.55 + 0.45 * Math.min(1, up), flex: 0.5, shine: 0.35, lie: true, bend: 0.42, soft: 0.5 }); }
  return w.build();
};
const mat = (o: { seed: number; wide: number; count: number; size: number; cells: number[]; greens: string[]; high: number; blooms?: { count: number; tints: string[]; size: number; quarter: number } }): Shape => {
  const r = random(o.seed), w = new Weave(random(o.seed + 1)), greens = o.greens.map(hex), blooms = o.blooms?.tints.map(hex) ?? [];
  const lay = (i: number, bloom: boolean) => {
    const a = r() * 6.283, l = r() ** 0.6 * o.wide * (0.75 + 0.35 * Math.sin(a * 3 + o.seed)), b = a + (r() - 0.5) * 2.4, y = 0.02 + o.high * (0.35 + r() * 0.65) * (1 - (l / o.wide) ** 2 * 0.6) + (bloom ? 0.025 : 0);
    w.spray({ at: [Math.cos(a) * l, y, Math.sin(a) * l], dir: norm(Math.cos(b), bloom ? 0.2 : 0.35 + r() * 1.1, Math.sin(b)), out: [0, 1, 0], size: (bloom ? o.blooms!.size : o.size) * (0.7 + r() * 0.6), cell: bloom ? BLOOM : pick(o.cells, r), quarter: bloom ? o.blooms!.quarter : undefined, tint: vary(pick(bloom ? blooms : greens, r), r, 0.2), rank: bloom ? r() * 0.8 : r(), ao: 0.55 + 0.45 * (y / (o.high + 0.02)), flex: 0.15, shine: bloom ? 0 : 0.5, lie: true, soft: 0.55, mid: bloom, bend: 0.25 });
  };
  for (let i = 0; i < o.count; i++) lay(i, false);
  for (let i = 0; i < (o.blooms?.count ?? 0); i++) lay(i, true);
  return w.build();
};
const trail = (seed: number, cells: number[], greens: string[], count: number, size: number, wide: number, down: number): Shape => {
  const r = random(seed), w = new Weave(random(seed + 1)), tints = greens.map(hex);
  for (let s = 0; s < 9; s++) {
    let x = (s / 8 - 0.5) * wide * 2, y = 0.06, z = -0.05; const long = down * (0.35 + 0.65 * r()) * (1 - Math.abs(s / 8 - 0.5)), n = Math.round((count / 9) * (0.5 + long / down));
    for (let i = 0; i < n; i++) { const f = i / n; x += (r() - 0.5) * 0.09; y = 0.08 - f * long; z = f < 0.12 ? -0.05 + f : 0.05 + 0.05 * r(); w.spray({ at: [x + (r() - 0.5) * 0.2, y, z], dir: norm((r() - 0.5) * 1.4, -0.7, 0.35), out: norm((r() - 0.5) * 0.4, 0.4, 1), size: size * (0.65 + r() * 0.6), cell: pick(cells, r), tint: vary(pick(tints, r), r, 0.2), rank: r(), ao: 0.6 + r() * 0.4, flex: 0.15, shine: 0.5, lie: true, soft: 0.6 }); }
  }
  return w.build();
};
const climb = (seed: number): Shape => {
  const r = random(seed), w = new Weave(random(seed + 1)), tints = ["#73875a", "#627850", "#87986a"].map(hex);
  for (let s = 0; s < 7; s++) {
    let x = (r() - 0.5) * 0.5, y = -0.15, a = (r() - 0.5) * 0.9; const n = 34 + Math.floor(r() * 46);
    for (let i = 0; i < n; i++) { a = a * 0.9 + (r() - 0.5) * 0.5; x += Math.sin(a) * 0.028; y += Math.cos(a) * 0.028; w.spray({ at: [x + (r() - 0.5) * 0.12, y, 0.015 + r() * 0.04], dir: norm(Math.sin(a) + (r() - 0.5) * 1.6, 0.8, 0.25), out: norm((r() - 0.5) * 0.4, 0.35, 1), size: (0.115 - 0.04 * (i / n)) * (0.7 + r() * 0.5), cell: pick(IVY, r), tint: vary(pick(tints, r), r, 0.2), rank: r(), ao: 0.7 + r() * 0.3, flex: 0.06, shine: 0.5, lie: true, soft: 0.6 }); }
  }
  return w.build();
};
const cushion = (seed: number): Shape => {
  const r = random(seed), w = new Weave(random(seed + 1)), t = ["#8d9a4e", "#7d8b48", "#a0a95c"].map(hex);
  for (let i = 0; i < 26; i++) { const a = r() * 6.283, l = Math.sqrt(r()) * 0.4; w.spray({ at: [Math.cos(a) * l, Math.sin(a) * l * 0.5, 0.012 + r() * 0.02], dir: norm(r() - 0.5, r() - 0.5, 0), out: [0, 0.2, 1], size: 0.16 + r() * 0.14, cell: MOSS, tint: vary(pick(t, r), r, 0.2), rank: r(), ao: 0.8, flex: 0, shine: 0.1, lie: true, mid: true, soft: 0.7 }); }
  return w.build();
};
export const HEDGE = 1;
// Clipped by hand and grown out a little since: the face swells and dips, the corners are round, and here and there it is thin and one sees into it. Every wave repeats each metre, so lengths join.
const hedge = (seed: number, wide: number, high: number, count: number, size: number, greens: string[]): Shape => {
  const r = random(seed), w = new Weave(random(seed + 1)), tints = greens.map(hex), h = wide / 2, turn = 6.2832 / HEDGE, small = Math.min(1, high / 0.8), round = Math.min(0.13, h * 0.5);
  const swell = (x: number, y: number) => small * (0.022 * Math.sin(x * turn + y * 4.1 + seed) + 0.016 * Math.sin(2 * x * turn - y * 7.3 + seed * 2)), thin = (x: number, y: number) => smooth(0.45, 0.95, Math.sin(x * turn + y * 5.7 + seed * 1.7) * Math.sin(2 * x * turn - y * 3.9 + seed));
  // once round the section from one foot over the top to the other: t 0…1
  const edge = high - round, flat = wide - round * 2, arc = round * 1.5708, long = edge * 2 + flat + arc * 2;
  const face = (t: number): { y: number; z: number; ny: number; nz: number } => {
    let l = t * long; const s = l < long / 2 ? 1 : -1; if (s < 0) l = long - l;
    if (l < edge) return { y: l, z: s * h, ny: 0, nz: s }; l -= edge;
    if (l < arc) { const a = l / round; return { y: edge + Math.sin(a) * round, z: s * (h - round + Math.cos(a) * round), ny: Math.sin(a), nz: s * Math.cos(a) }; }
    return { y: high, z: s * (h - round - (l - arc)), ny: 1, nz: 0 };
  };
  const mean = tints[0].map((v, i) => (v + tints[1][i]) / 2) as Tint, deep = size * 0.42;
  w.hull(3, 11, mean, size * 2.6, (u, v) => { const q = face(v), x = (u - 0.5) * HEDGE, d = swell(x, q.y + q.z) - deep; return { p: [x, Math.max(0, q.y + q.ny * d), q.z + q.nz * d], n: [0, q.ny + 0.1, q.nz], ao: 0.32 + 0.3 * smooth(0, high, q.y) }; });
  for (const e of [-1, 1]) w.hull(2, 2, mean, size * 2.6, (u, v) => ({ p: [e * (HEDGE / 2 - 0.05), v * (high - deep), (u - 0.5) * (wide - deep * 2)], n: [e, 0.1, 0], ao: 0.3 + 0.3 * v }));
  const lay = (x: number, y: number, z: number, out: N3, shade: number, rank: number, t: number) => {
    const long = r() < 0.035;     // a few new shoots stand proud of the cut
    w.spray({ at: [x + out[0] * (long ? size * 0.35 : 0), y + out[1] * (long ? size * 0.35 : 0), z + out[2] * (long ? size * 0.35 : 0)], dir: norm(out[0] * 0.55 + (r() - 0.5) * 1.6, out[1] * 0.45 + 0.4 + (r() - 0.5) * 0.9, out[2] * 0.55 + (r() - 0.5) * 1.6), out, size: size * (0.65 + r() * 0.65), cell: pick(BOX, r), tint: vary(pick(tints, r), r, long ? 0.3 : 0.2).map((v) => v * t) as Tint, rank, ao: shade, flex: long ? 0.12 : 0.03, shine: 0.4, soft: 0.7, mid: true });
  };
  for (let k = 0; k < count; k++) {
    const x = (r() - 0.5) * (HEDGE + 0.05), q = face(r()), d = swell(x, q.y + q.z), gap = thin(x, q.y + q.z), sunk = r() < 0.3 ? r() * deep * 0.9 : (r() - 0.5) * 0.02;
    if (r() < gap * 0.62) continue;
    lay(x, q.y + q.ny * (d - sunk), q.z + q.nz * (d - sunk), norm(0, q.ny + 0.18, q.nz), Math.max(0.3, (0.62 + 0.38 * smooth(0, high * 0.9, q.y)) * (1 - 0.5 * (sunk / Math.max(0.01, deep))) * (1 - 0.25 * gap) + d * 3), r(), 1 + d * 4);
  }
  for (let k = 0; k < count * wide * 0.45; k++) {
    const e = k % 2 ? 1 : -1, y = r() * high * 0.98, z = (r() - 0.5) * (wide - 0.04) * (1 - 0.14 * smooth(high - round, high, y));
    lay(e * (HEDGE / 2 + (r() - 0.6) * 0.05), y, z, norm(e, 0.18, 0), 0.6 + 0.35 * (y / high), r() * 0.6, 1);
  }
  return w.build();
};

const LEAF = ["#7f8d58", "#6f7e4d", "#8e9862"];
export type Bed = { shape: Shape; near: number; mean: string; cast: boolean };
export const nursery = (k: number): Record<string, Bed> => {
  const n = (v: number) => Math.round(v * k), out: Record<string, Bed> = {}, add = (name: string, shape: Shape, near: number, mean: string, cast = false) => { out[name] = { shape, near: near * 1.8, mean, cast }; };
  const snap = (seed: number, tints: string[]) => clump({ seed, wide: 0.36, high: 0.4, leaves: n(60), leaf: 0.13, cells: ELM, greens: LEAF, heads: n(38), head: 0.23, cell: SPIKE, quarter: 0, tints, spike: true });
  add("purple", snap(3, ["#7650ad", "#8a68c2", "#65429a", "#a58ad2"]), 4.5, "#5b4a77");
  add("pink", snap(4, ["#e07aa8", "#d45f95", "#eda3c2", "#f3c4d6"]), 4.5, "#a5718a");
  add("red", snap(5, ["#c2203a", "#d8404a", "#a8182f"]), 4.5, "#7d3336");
  const daisy = (seed: number, tints: string[]) => clump({ seed, wide: 0.42, high: 0.42, leaves: n(52), leaf: 0.12, cells: ELM, greens: LEAF, heads: n(80), head: 0.075, cell: BLOOM, quarter: 1, tints, dome: 0.5 });
  add("yellow", daisy(6, ["#f2c71c", "#f6d53a", "#e8b410"]), 4.5, "#a6983a");
  add("white", daisy(7, ["#f4f1e6", "#fffdf4"]), 4.5, "#a5a98a");
  add("alyssum", mat({ seed: 8, wide: 0.27, high: 0.11, count: n(26), size: 0.11, cells: ELM, greens: LEAF, blooms: { count: n(46), tints: ["#f6f4ee", "#ffffff", "#ece8f0"], size: 0.085, quarter: 3 } }), 4.5, "#b9b9ac");
  add("violet", mat({ seed: 9, wide: 0.34, high: 0.16, count: n(40), size: 0.13, cells: GERANIUM, greens: LEAF, blooms: { count: n(170), tints: ["#7d6cb8", "#9180c6", "#6b59a8", "#ab9cd4"], size: 0.036, quarter: 0 } }), 4.5, "#7d7898");
  add("foxglove", clump({ seed: 10, wide: 0.3, high: 0.85, leaves: n(44), leaf: 0.22, cells: LAUREL, greens: LEAF, heads: n(9), head: 0.55, cell: SPIKE, quarter: 1, tints: ["#d98fb8", "#c884b4", "#b9609a", "#e3c3d2"], spike: true, dome: 0.25 }), 5.5, "#8c8674");
  add("geranium", mat({ seed: 11, wide: 0.5, high: 0.24, count: n(100), size: 0.19, cells: GERANIUM, greens: ["#7c8c56", "#6c7c4b", "#8c9862"], blooms: { count: n(12), tints: ["#e27a9c", "#d64f7c"], size: 0.09, quarter: 0 } }), 5, "#66793f");
  add("ivy", mat({ seed: 12, wide: 0.62, high: 0.13, count: n(260), size: 0.125, cells: IVY, greens: ["#73875a", "#627850", "#87986a"] }), 5, "#4c6037");
  add("fern", fern(13), 5.5, "#62783f", true);
  add("iris", blades({ seed: 14, count: n(44), wide: 0.24, high: 0.78, greens: ["#8fa87a", "#7d976b", "#a1b585"], blooms: 7, thin: 0.5 }), 5.5, "#5e7348", true);
  add("reed", blades({ seed: 15, count: n(60), wide: 0.3, high: 1.35, greens: ["#97a566", "#84955b", "#adb377"], thin: 0.36, splay: 0.4 }), 6.5, "#66733d", true);
  add("tuft", blades({ seed: 16, count: n(26), wide: 0.17, high: 0.12, greens: ["#93a85c", "#839a52", "#a6b56c"], thin: 1.1, splay: 0.9 }), 2.6, "#5e7136");
  add("trail", trail(17, IVY, ["#73875a", "#627850", "#87986a"], n(300), 0.1, 0.6, 1.1), 6, "#4c6037", true);
  add("climb", climb(21), 6, "#4c6037", true);
  add("moss", cushion(18), 4, "#66703a");
  add("stick", clump({ seed: 23, wide: 0.27, high: 0.3, leaves: n(130), leaf: 0.12, cells: [GROVE + 4, GROVE + 5], greens: ["#c9b25a", "#a8a452", "#8f9a4c", "#d2b04e"], heads: 0, head: 0, cell: BLOOM, quarter: 0, tints: [], dome: 0.45 }), 4.5, "#8d8636");
  add("pinks", mat({ seed: 24, wide: 0.32, high: 0.2, count: n(46), size: 0.12, cells: ELM, greens: ["#8d8a62", "#7f8558"], blooms: { count: n(110), tints: ["#d69aa8", "#c98395", "#e3b4bc", "#b9727f"], size: 0.05, quarter: 0 } }), 4.5, "#a57f82");
  add("aloe", blades({ seed: 25, count: n(46), wide: 0.24, high: 0.5, greens: ["#9fb096", "#8da187", "#b0bda0"], thin: 0.5, splay: 0.8 }), 5, "#66724c", true);
  add("hedge", hedge(19, 0.7, 0.82, n(900), 0.085, ["#8b9760", "#7c8955", "#98a069"]), 4.5, "#5f7434", true);
  add("screen", hedge(27, 0.86, 1.72, n(1500), 0.12, ["#66765a", "#5a6950", "#728365"]), 6.5, "#465a30", true);
  add("border", hedge(20, 0.36, 0.34, n(480), 0.07, ["#8b9760", "#7c8955", "#98a069"]), 4, "#5f7434");
  return out;
};
