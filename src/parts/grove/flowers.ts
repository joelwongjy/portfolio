import { random } from "../../core/tools";
import { GROVE, hex, vary, Weave, type N3, type Shape, type Tint } from "./weave";

const norm = (x: number, y: number, z: number): N3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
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
const hedge = (seed: number, wide: number, high: number, count: number, size: number, greens: string[], leaf = 0): Shape => {
  const r = random(seed), w = new Weave(random(seed + 1)), tints = greens.map(hex), h = wide / 2, l = HEDGE / 2 - 0.06, dark: Tint = leaf ? tints[1] : [0.055, 0.075, 0.022], i = 0.045, t = high - i;
  w.slab([-l, 0, h - i], [l, 0, h - i], [l, t, h - i], [-l, t, h - i], [0, 0, 1], dark, leaf ? 0.45 : 0.6, leaf);
  w.slab([l, 0, i - h], [-l, 0, i - h], [-l, t, i - h], [l, t, i - h], [0, 0, -1], dark, leaf ? 0.45 : 0.6, leaf);
  w.slab([-l, t, h - i], [l, t, h - i], [l, t, i - h], [-l, t, i - h], [0, 1, 0], dark, leaf ? 0.45 : 0.6, leaf);
  for (const e of [-1, 1]) w.slab([e * l, 0, h - i], [e * l, 0, i - h], [e * l, t, i - h], [e * l, t, h - i], [e, 0, 0], dark, leaf ? 0.45 : 0.6, leaf);
  const top = wide / (wide + high * 2);
  for (let k = 0; k < count; k++) {
    const x = (r() - 0.5) * (HEDGE + 0.06), up = r() < top * 1.15, s = r() < 0.5 ? 1 : -1, bump = (Math.sin(x * 6.283) * 0.012 + (r() - 0.5) * 0.045);
    const p: N3 = up ? [x, high + bump, (r() - 0.5) * wide * 0.98] : [x, r() ** 0.85 * high, s * (h + bump)], out: N3 = up ? [0, 1, 0] : [0, 0.12, s];
    if (up) p[1] -= Math.max(0, Math.abs(p[2]) / h - 0.82) * 0.12; else p[2] -= s * Math.max(0, p[1] / high - 0.88) * 0.25;
    w.spray({ at: p, dir: norm((r() - 0.5) * 1.7, up ? 0.35 : 0.75, (up ? (r() - 0.5) * 1.7 : s * 0.5) + (r() - 0.5) * 0.5), out, size: size * (0.65 + r() * 0.65), cell: pick(BOX, r), tint: vary(pick(tints, r), r, 0.22), rank: r(), ao: up ? 0.85 + r() * 0.15 : 0.45 + 0.5 * (p[1] / high), flex: 0.03, shine: 0.5, soft: 0.6, mid: true });
  }
  for (let k = 0; k < count * wide * 0.5; k++) {
    const e = k % 2 ? 1 : -1, y = r() ** 0.85 * high, z = (r() - 0.5) * wide * 0.96;
    w.spray({ at: [e * (HEDGE / 2 + (r() - 0.6) * 0.06), y, z], dir: norm(e * 0.5 + (r() - 0.5) * 0.5, 0.6, (r() - 0.5) * 1.7), out: [e, 0.12, 0], size: size * (0.75 + r() * 0.7), cell: pick(BOX, r), tint: vary(pick(tints, r), r, 0.22), rank: r() * 0.6, ao: 0.45 + 0.5 * (y / high), flex: 0.03, shine: 0.5, soft: 0.6, mid: true });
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
  add("screen", hedge(27, 0.86, 1.72, n(1500), 0.12, ["#55624a", "#4a5742", "#5f6d52"], 0.26), 6.5, "#465a30", true);
  add("border", hedge(20, 0.36, 0.34, n(480), 0.07, ["#8b9760", "#7c8955", "#98a069"]), 4, "#5f7434");
  return out;
};
