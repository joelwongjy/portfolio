import type { P } from "../../core/plan";
import type { Floor, Lot } from "../../core/rides";
import { random } from "../../core/tools";
import type { Solid } from "../../core/types";
import { GUM, OAK, PEPPER, SLIM, SPRUCE, STONE, thin, THICK, type Card } from "../beds/screen";
import { pylons } from "../track/beam";
import { northPosts } from "../track/deck";
import { Line, smooth } from "../track/plan";
import { BRUSHED, PLAIN, PRINT, type Shape, SLAB, type V } from "../orbit/kit";

const step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const POINTS: P[] = [
  [178, -319.5], [184, -319.5], [190, -319.5], [196, -319.5], [202, -319.5], [208, -319.8], [214.5, -322.5], [218, -329], [218.5, -338], [220, -347], [225, -355], [234, -359.5], [244, -357], [250, -349],
  [249.5, -339], [250.5, -329], [244.5, -321.5], [236, -323], [231, -330], [225.5, -335.5], [218, -339], [209.5, -343.5], [203.5, -350.5], [203, -359], [206.5, -368], [212.4, -372.5], [213.2, -378.6], [208.4, -382.4], [201.8, -381.2], [195, -376], [187, -373.5],
  [179, -375], [172.5, -370], [172, -361], [178, -354], [185, -348], [184.5, -340], [177, -335.5], [171, -329], [172, -321.8],
];
export const LINE = new Line(smooth(POINTS, 0.5, true), () => 0, true);
export const LONG = LINE.length, HALF = 1.42, RISE = 2.75, BAY = 2.35;
export const wrap = (s: number) => ((s % LONG) + LONG) % LONG;
export const span = (a: number, b: number) => wrap(b - a + LONG / 2) - LONG / 2;
export const BERTH = LINE.near(195, -319.5);
export const CROSS = (() => {
  let best = [1e9, 0, 0];
  const low = LINE.near(218.5, -334), high = LINE.near(222, -337.4);
  for (let a = low - 8; a < low + 14; a += 0.25) for (let b = high - 8; b < high + 12; b += 0.25) { const p = LINE.flat(a), q = LINE.flat(b), d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < best[0]) best = [d, a, b]; }
  return { low: best[1], high: best[2], miss: best[0] };
})();
const GAP = 2.7;
export const level = (s: number) => { const d = Math.abs(span(CROSS.high, s)); return RISE * (1 - step(2, 27, d)) + 0.02; };
export const bay = (s: number) => { const d = span(BERTH, s); return BAY * step(-17, -8, d) * (1 - step(6, 15, d)); };
const right = (s: number) => Math.max(HALF, bay(s) + 1.02);
export const spot = (s: number, off = 0, up = 0): V => { const [x, , z] = LINE.at(s, off); return [x, level(s) + up, z]; };
export const slope = (s: number) => Math.atan2(level(s + 0.7) - level(s - 0.7), 1.4);
export const bend = (s: number) => { const a = LINE.yaw(s + 1.5) - LINE.yaw(s - 1.5); return Math.atan2(Math.sin(a), Math.cos(a)) / 3; };

const ISLE = { x0: 186.4, x1: 201.6, z0: -319.5 + BAY + 1.22, z1: -313.1, y: 0.15 };
const STEP = 1, ROWS = Math.round(LONG / STEP), rows = Array.from({ length: ROWS + 1 }, (_, i) => (i / ROWS) * LONG);
type Cut = [number, number][];
const run = (s: Shape, us: number, at: (u: number, d: number) => [number, number], keep: (d: number) => boolean = () => true) => {
  let list: number[] = [];
  const flush = () => { if (list.length > 1) s.sheet(Array.from({ length: us + 1 }, (_, i) => i), list, (u, d) => { const [off, up] = at(u, d); return spot(d, off, up); }); list = []; };
  for (const d of rows) if (keep(d)) list.push(d); else flush();
  flush();
};
const strip = (s: Shape, cut: Cut, keep?: (d: number) => boolean) => { for (let i = 1; i < cut.length; i++) run(s, 1, (u) => cut[i - 1 + u], keep); };
const inBay = (d: number) => bay(d) > 0.25, high = (d: number) => level(d) > 0.3, over = (d: number) => Math.abs(span(CROSS.high, d)) < GAP;

export const road = (s: Shape) => {
  s.coat({ c: "#4a4a48", rough: 0.95, kind: SLAB, grime: 0.5, vary: 0 });
  const across = 6;
  run(s, across, (u, d) => { const a = -HALF, b = right(d), k = a + ((b - a) * u) / across; return [k, 0.012 * (1 - (k / HALF) ** 2 * 0.5)]; });
  s.coat({ c: "#8f8b80", rough: 0.9, kind: SLAB, grime: 0.55, vary: 0 });
  for (const e of [-1, 1]) {
    const edge = (d: number) => (e < 0 ? HALF : right(d)), order = (a: [number, number], b: [number, number]) => (e < 0 ? [b, a] : [a, b]);
    const tall = (d: number) => 0.13 + 0.3 * step(0.15, 0.8, level(d));
    const face = (a: (d: number) => [number, number], b: (d: number) => [number, number], keep?: (d: number) => boolean) => run(s, 1, (u, d) => { const [p, q] = order(a(d), b(d)), [o, y] = u ? q : p; return [o * e, y]; }, keep);
    face((d) => [edge(d) - 0.02, 0], (d) => [edge(d), tall(d)]);
    face((d) => [edge(d), tall(d)], (d) => [edge(d) + 0.2, tall(d)]);
    face((d) => [edge(d) + 0.2, tall(d)], (d) => [edge(d) + 0.2, over(d) ? -0.36 : -level(d) - 0.1]);
  }
  run(s, 1, (u) => [u ? -HALF - 0.2 : HALF + 0.2, -0.36], (d) => Math.abs(span(CROSS.high, d)) < GAP + 0.9);
  for (const e of [-1, 1]) {
    const d = CROSS.high + e * (GAP + 0.35), a = spot(d, -HALF - 0.2, -0.3), b = spot(d, HALF + 0.2, -0.3), [p, q] = e < 0 ? [a, b] : [b, a];
    s.sheet([0, 1], [0, 1], (u, v) => { const f = u ? q : p; return [f[0], v ? f[1] : -0.1, f[2]]; });
  }
  s.coat({ c: "#5c6166", rough: 0.42, metal: 0.8, kind: BRUSHED, grime: 0.5, vary: 0 });
  const rail: Cut = [[-0.075, 0.01], [-0.075, 0.085], [-0.03, 0.095], [0.03, 0.095], [0.075, 0.085], [0.075, 0.01]];
  strip(s, rail);
  run(s, 1, (u, d) => [bay(d) + (u ? 0.05 : -0.05), 0.095], inBay);
  for (const e of [-1, 1]) run(s, 1, (u, d) => [bay(d) + e * 0.05 + (u ? 0.03 : 0) * 0, u === (e < 0 ? 1 : 0) ? 0.095 : 0.01], inBay);
  s.coat({ c: "#d6cfb8", rough: 0.75, kind: PLAIN, grime: 0.6, vary: 0 });
  for (const e of [-1, 1]) run(s, 1, (u) => [e * (HALF - 0.16) + (u ? 0.05 : -0.05), 0.014], (d) => (e < 0 || !(right(d) > HALF + 0.1)) && Math.floor(d / 3) % 2 === 0);
};
export const railing = (s: Shape) => {
  s.coat({ c: "#e6e2d6", rough: 0.5, kind: PLAIN, grime: 0.4, vary: 0 });
  for (const e of [-1, 1]) {
    const list = rows.filter(high), top = 0.82;
    for (const y of [0.6, top]) run(s, 3, (u) => { const a = [[-0.03, 0], [0, 0.03], [0.03, 0], [-0.03, 0]][u]; return [e * (HALF + 0.1) + a[0], y + a[1]]; }, high);
    list.forEach((d, i) => { if (i % 3) return; const [x, y, z] = spot(d, e * (HALF + 0.1), 0.4); s.box(x, y + 0.21, z, 0.05, 0.44, 0.05); });
  }
};
export const island = (s: Shape, sign: number[], board: number[]) => {
  const { x0, x1, z0, z1, y } = ISLE, [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
  s.coat({ c: "#b0a48e", rough: 0.88, kind: SLAB, grime: 0.4, vary: 0 }).box(mx, y / 2 - 0.05, mz, x1 - x0, y + 0.1, z1 - z0, 0.02);
  s.coat({ c: "#d9b23c", rough: 0.7, kind: PLAIN, grime: 0.5, vary: 0 }).box(mx, y + 0.001, z0 + 0.14, x1 - x0 - 0.2, 0.006, 0.09);
  const steel = { c: "#e9e5da", rough: 0.42, kind: PLAIN, grime: 0.35, vary: 0 }, red = { c: "#a8322a", rough: 0.4, kind: PLAIN, grime: 0.3, vary: 0 }, teal = { c: "#2f7f86", rough: 0.4, kind: PLAIN, grime: 0.3, vary: 0 };
  const back = z1 - 0.55, posts = [x0 + 1.2, mx - 2.2, mx + 2.2, x1 - 1.2];
  for (const x of posts) {
    s.coat(steel).turn([[0.13, y], [0.13, y + 0.03], [0.055, y + 0.06], [0.05, 2.75]], [x, 0, back], 14);
    s.coat(red).bar([x, 2.35, back], [x, 2.86, back - 1.5], 0.06, 0.08);
  }
  s.coat(steel).put(mx, 2.95, back - 0.7, 0, () => s.box(0, 0, 0, x1 - x0 - 0.6, 0.1, 2.5, 0.03), -0.1);
  s.coat(teal).put(mx, 2.84, back - 0.7, 0, () => { s.box(0, -0.01, -1.24, x1 - x0 - 0.56, 0.26, 0.07, 0.02); s.box(0, 0, 1.24, x1 - x0 - 0.56, 0.2, 0.05, 0.015); }, -0.1);
  s.coat({ c: "#ffffff", rough: 0.5, kind: PRINT, grime: 0.2, vary: 0 }).print(sign, [mx, 3.32, back - 1.92], 5.2, 0.62, Math.PI);
  s.print(sign, [mx, 3.32, back - 1.84], 5.2, 0.62, 0);
  s.coat(red).box(mx, 3.32, back - 1.88, 5.34, 0.76, 0.06, 0.01);
  s.coat({ c: "#ffffff", rough: 0.5, kind: PRINT, grime: 0.2, vary: 0 }).print(board, [x0 + 2.4, 1.42, back - 0.075], 0.66, 0.88, Math.PI);
  s.coat(teal).box(x0 + 2.4, 1.42, back - 0.03, 0.74, 0.96, 0.05, 0.01);
  s.coat(steel).bar([x0 + 2.4, y, back], [x0 + 2.4, 1.9, back], 0.05, 0.05);
  s.coat({ c: "#7b5638", rough: 0.7, kind: PLAIN, grime: 0.4, vary: 0.1 });
  for (let i = 0; i < 4; i++) s.box(mx + 3.6, 0.6, back - 0.36 + i * 0.1, 1.8, 0.035, 0.085, 0.006);
  s.coat(steel); for (const e of [-0.7, 0.7]) s.box(mx + 3.6 + e, 0.36, back - 0.2, 0.05, 0.43, 0.36, 0.008);
  for (const [a, b] of [[[x0 + 0.08, z0 + 0.5], [x0 + 0.08, z1 - 0.1]], [[x1 - 0.08, z0 + 0.5], [x1 - 0.08, z1 - 0.1]], [[x0 + 0.08, z1 - 0.1], [LOTX - 1.1, z1 - 0.1]], [[LOTX + 1.1, z1 - 0.1], [x1 - 0.08, z1 - 0.1]]] as [P, P][]) {
    s.coat(red); for (const h of [0.65, 1.05]) s.bar([a[0], h, a[1]], [b[0], h, b[1]], 0.045, 0.045, 0.01);
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(l / 1.5); for (let i = 0; i <= n; i++) s.box(a[0] + ((b[0] - a[0]) * i) / n, 0.6, a[1] + ((b[1] - a[1]) * i) / n, 0.045, 0.94, 0.045);
  }
};
const LOTX = 194;
const WALK: P[] = [[200.6, -236.6], [203.2, -247.6], [210.5, -250.4], [218, -254.6], [230, -258.6], [240.5, -262.4], [248, -268.6], [250.4, -277], [248.6, -286], [247, -296], [242, -304.5], [234, -309.6], [222, -311.3], [208, -311.9], [LOTX, -312], [189, -311.9]];
export const PATH = new Line(smooth(WALK, 0.8), () => 0);
export const path = (s: Shape) => {
  const n = Math.round(PATH.length / 1.2), at = (d: number, o: number, y: number): V => { const [x, , z] = PATH.at(d, o); return [x, y, z]; }, ds = Array.from({ length: n + 1 }, (_, i) => (i / n) * PATH.length);
  s.coat({ c: "#a89a86", rough: 0.92, kind: SLAB, grime: 0.45, vary: 0 }).sheet([-1.25, -0.4, 0.4, 1.25], ds, (u, d) => at(d, u, 0.012));
  s.coat({ c: "#8d8577", rough: 0.92, kind: SLAB, grime: 0.5, vary: 0 });
  for (const e of [-1, 1]) s.sheet([0, 1, 2, 3], ds, (u, d) => { const [o, y] = [[1.25, 0], [1.26, 0.05], [1.4, 0.05], [1.41, -0.1]][e > 0 ? u : 3 - u]; return at(d, o * e, y); });
};

export const floors = (): Floor[] => {
  const { x0, x1, z0, z1, y } = ISLE, a = z1 - 0.1;
  return [{ id: "course.island", frame: null, y, edge: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], walls: [
    { a: [x0, z0], b: [x1, z0] }, { a: [x0, z0], b: [x0, z1] }, { a: [x1, z0], b: [x1, z1] }, { a: [x0, a], b: [LOTX - 1.1, a] }, { a: [LOTX + 1.1, a], b: [x1, a] },
    ...[x0 + 1.2, x0 + 2.4, (x0 + x1) / 2 - 2.2, (x0 + x1) / 2 + 2.2, x1 - 1.2].map((x) => ({ x, z: z1 - 0.55, r: 0.12 })), { a: [(x0 + x1) / 2 + 2.7, z1 - 0.8], b: [(x0 + x1) / 2 + 4.5, z1 - 0.8] },
  ] }];
};
export const lot: Lot = { id: "course", at: [LOTX + 2.4, 0, -311.8], heading: Math.PI / 2, reach: 2.4, foot: [LOTX, 0, -312.4] };
export const solids = (): Solid[] => {
  const out: Solid[] = [], { x0, x1, z0, z1 } = ISLE, a = z1 - 0.1;
  for (const e of [-1, 1]) for (let d = 0; d < LONG; d += 2.5) {
    const at = (q: number): P => { const [x, , z] = LINE.at(q, e < 0 ? -HALF - 0.1 : right(q) + 0.1); return [x, z]; }, [p, q] = [at(d), at(Math.min(LONG, d + 2.5))];
    if (Math.abs(span(CROSS.low, d)) > 2 && Math.abs(span(CROSS.high, d)) > 3) out.push({ a: p, b: q });
  }
  out.push({ a: [x0, z0], b: [x0, z1] }, { a: [x1, z0], b: [x1, z1] }, { a: [x0, a], b: [LOTX - 1.1, a] }, { a: [LOTX + 1.1, a], b: [x1, a] });
  return out;
};

const from = (x: number, z: number, l: Line) => { let d = 1e9; for (let i = 0; i < l.pts.length; i += 2) d = Math.min(d, Math.hypot(l.pts[i][0] - x, l.pts[i][1] - z)); return d; };
export const planting = (low: boolean) => {
  const r = random(1955), cards: Card[] = [], posts = [...pylons.map((p) => [p.x, p.z]), ...northPosts().map(({ p }) => [p[0], p[2]])];
  const put = (cell: number, x: number, z: number, tall: number, road: number) => {
    if (from(x, z, LINE) < road || from(x, z, PATH) < 1.5 + tall * 0.12 || z > -308 || (x > ISLE.x0 - 2 && x < ISLE.x1 + 2 && z > ISLE.z0 - 6 && z < -309) || posts.some(([a, b]) => Math.hypot(a - x, b - z) < 2.2)) return;
    if (cards.some((c) => Math.hypot(c.x - x, c.z - z) < (c.high + tall) * 0.1)) return;
    cards.push({ x, y: -0.12, z, cell, high: tall, tone: 0.78 + r() * 0.34 });
  };
  const inBox = () => [167 + r() * 89, -383.5 + r() * 74];
  for (let i = 0; i < (low ? 160 : 420); i++) { const [x, z] = inBox(), cell = [OAK, PEPPER, OAK, GUM, SPRUCE, STONE, SLIM][Math.floor(r() * 7)]; put(cell, x, z, cell === GUM || cell === SPRUCE || cell === SLIM || cell === STONE ? 11 + r() * 6 : 6.5 + r() * 4, 2.9); }
  for (let i = 0; i < (low ? 300 : 1100); i++) { const [x, z] = inBox(); put(THICK, x, z, 1 + r() * 1.7, 2.5); }
  thin(cards);     // the monorail runs through here: none in its beam, nor before the camera that follows it
  return cards;
};
