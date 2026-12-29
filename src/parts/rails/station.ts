import * as T from "three";

import type { Floor, Lot } from "../../core/rides";
import { KERB_HEIGHT } from "../../core/plan";
import type { Ctx, Solid } from "../../core/types";
import { PRINT, type Shape, SLAB } from "../orbit/kit";
import { BLACK, BRASS, CREAM, GREEN, WOOD } from "./engine";
import { GATES, HALF_GATE, PLATFORM as D, STAIR } from "./plan";
import type { Print } from "./print";

const STONE = { c: "#c9b998", rough: 0.85, kind: SLAB, grime: 0.4 }, HALL = { c: "#28473f", rough: 0.45, grime: 0.3 }, WHITE = { c: "#efe6d0", rough: 0.55, grime: 0.3 }, FACE = D.z0 - 0.15, RISE = (D.y - KERB_HEIGHT) / STAIR.steps, TREAD = (STAIR.z1 - STAIR.z0) / STAIR.steps;
const ends = GATES.flatMap((x) => [x - HALF_GATE, x + HALF_GATE]).sort((a, b) => a - b), LINE_Z = D.z1 - 0.12;
export const stairY = (z: number) => KERB_HEIGHT + Math.min(1, Math.max(0, (z - STAIR.z0) / (STAIR.z1 - STAIR.z0))) * (D.y - KERB_HEIGHT);
export const treadY = (z: number) => KERB_HEIGHT + Math.min(STAIR.steps, Math.max(0, Math.floor((z - STAIR.z0) / TREAD) + 1)) * RISE;

const rail = (s: Shape, x0: number, z0: number, x1: number, z1: number, y0: number, y1 = y0) => {
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 1.7)), at = (t: number, up: number): [number, number, number] => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + up, z0 + (z1 - z0) * t];
  s.coat(HALL); for (let i = 0; i <= n; i++) { const p = at(i / n, 0.53); s.box(...p, 0.07, 1.06, 0.07, 0.01); s.coat(BRASS).ball(p[0], p[1] + 0.57, p[2], 0.045, 8); s.coat(HALL); }
  s.bar(at(0, 1.0), at(1, 1.0), 0.07, 0.05, 0.01); s.bar(at(0, 0.14), at(1, 0.14), 0.045, 0.04); s.bar(at(0, 0.82), at(1, 0.82), 0.03, 0.03);
  const m = Math.round(l / 0.13); for (let i = 1; i < m; i++) { const [x, y, z] = at(i / m, 0.48); s.box(x, y, z, 0.018, 0.68, 0.018); }
};
export const gate = (s: Shape) => { const w = HALF_GATE * 2 - 0.1; s.coat(HALL); for (const y of [0.18, 0.96]) s.box(w / 2 + 0.03, y, 0, w, 0.045, 0.035, 0.006); for (let i = 0; i < 7; i++) s.box(0.04 + (i * (w - 0.02)) / 6, 0.57, 0, 0.02, 0.78, 0.02); s.bar([0.04, 0.2, 0], [w, 0.95, 0], 0.03, 0.02); s.coat(BRASS).box(w - 0.03, 0.8, 0, 0.07, 0.1, 0.05, 0.01); };

export const masonry = () => {
  const p: number[] = [], n: number[] = [], uv: number[] = [];
  const quad = (a: number[], b: number[], c: number[], d: number[]) => {
    const e = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new T.Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2])).normalize();
    for (const q of [a, b, c, a, c, d]) { p.push(...q); n.push(e.x, e.y, e.z); uv.push(Math.abs(e.x) > 0.5 ? q[2] : q[0], q[1]); }
  };
  const holes = [...[-22.4, -18.4, -14.4, 14.4, 18.4, 22.4].map((x) => [x, 1.3, 1.45]), ...[-6.2, 6.2].map((x) => [x, 1.3, 2.3]), [0, 2.2, 2.6], [-8.7, 0, 0], [8.7, 0, 0]], TOP = 5.05, HIGH = 6.25;
  let last = -25.6;
  for (const [x, w, h] of holes.sort((a, b) => a[0] - b[0])) { const y = h < 2 ? 0.55 : 0, up = Math.abs((last + x) / 2) < 8.7 ? HIGH : TOP; quad([last, 0, FACE], [x - w / 2, 0, FACE], [x - w / 2, up, FACE], [last, up, FACE]); last = x + w / 2; if (!w) continue; quad([x - w / 2, D.y + y + h - (y ? 0.35 : 0), FACE], [x + w / 2, D.y + y + h - (y ? 0.35 : 0), FACE], [x + w / 2, up, FACE], [x - w / 2, up, FACE]); quad([x - w / 2, 0, FACE], [x + w / 2, 0, FACE], [x + w / 2, D.y + y, FACE], [x - w / 2, D.y + y, FACE]); }
  quad([last, 0, FACE], [25.6, 0, FACE], [25.6, TOP, FACE], [last, TOP, FACE]);
  quad([-8.7, HIGH, FACE], [8.7, HIGH, FACE], [8.7, 8.3, FACE], [-8.7, 8.3, FACE]); quad([-8.7, 8.3, FACE], [8.7, 8.3, FACE], [7.1, 11.1, FACE], [-7.1, 11.1, FACE]);
  for (const e of [-1, 1]) {
    const x = e * 25.6, [i, o] = [e * STAIR.in, e * STAIR.out], outer = e * D.x1;
    const side = (a: number, f: number) => { for (const q of [-1, 1]) { const X = a + q * 0.14, z0 = STAIR.z0 - 0.25, lo = (z: number) => Math.min(D.y, stairY(z) + 0.28), l = [[X, -0.4, z0], [X, -0.4, FACE + 0.2], [X, lo(FACE + 0.2) - (f ? 0 : 0.1), FACE + 0.2], [X, lo(z0), z0]]; if (q > 0) quad(l[1], l[0], l[3], l[2]); else quad(l[0], l[1], l[2], l[3]); } quad([a - 0.14, -0.4, STAIR.z0 - 0.25], [a - 0.14, stairY(0) + 0.28, STAIR.z0 - 0.25], [a + 0.14, stairY(0) + 0.28, STAIR.z0 - 0.25], [a + 0.14, -0.4, STAIR.z0 - 0.25]); quad([a + 0.14, -0.4, STAIR.z0 - 0.25], [a - 0.14, -0.4, STAIR.z0 - 0.25], [a - 0.14, stairY(0) + 0.28, STAIR.z0 - 0.25], [a + 0.14, stairY(0) + 0.28, STAIR.z0 - 0.25]); };
    side(i, 0); side(o, 1);
    const front = (a: number, b: number) => quad([Math.max(a, b), -0.4, FACE + 0.05], [Math.min(a, b), -0.4, FACE + 0.05], [Math.min(a, b), D.y - 0.05, FACE + 0.05], [Math.max(a, b), D.y - 0.05, FACE + 0.05]);
    front(x, i); front(o, outer);
    if (e > 0) quad([outer, -0.4, D.z1], [outer, -0.4, FACE + 0.05], [outer, D.y - 0.05, FACE + 0.05], [outer, D.y - 0.05, D.z1]); else quad([outer, -0.4, FACE + 0.05], [outer, -0.4, D.z1], [outer, D.y - 0.05, D.z1], [outer, D.y - 0.05, FACE + 0.05]);
  }
  quad([D.x0, 0.6, D.z1 - 0.1], [D.x1, 0.6, D.z1 - 0.1], [D.x1, D.y - 0.05, D.z1 - 0.1], [D.x0, D.y - 0.05, D.z1 - 0.1]);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  return g;
};
export const bricks = (ctx: Ctx) => new T.MeshStandardMaterial({ map: ctx.tex("upper/tex/red_brick_03_color.webp", { srgb: true, metres: 1.6 }), normalMap: ctx.tex("upper/tex/red_brick_03_normal.webp", { metres: 1.6 }), roughnessMap: ctx.tex("upper/tex/red_brick_03_arm.webp", { metres: 1.6 }), color: "#d79a86" });

export const platform = (s: Shape, print: Print) => {
  s.coat({ ...WOOD, c: "#8a6a4a", rough: 0.8, grime: 0.55, vary: 0.25 });
  for (let x = D.x0 + 0.1; x < D.x1; x += 0.2) s.coat({ ...WOOD, c: "#8a6a4a", rough: 0.8, grime: 0.5, vary: 0.22 }).box(x, D.y - 0.025, (FACE + D.z1) / 2, 0.192, 0.05, D.z1 - FACE, 0.004);
  s.coat({ c: "#d9b63a", rough: 0.7, grime: 0.6 }).box(0, D.y + 0.002, D.z1 - 0.32, D.x1 - D.x0, 0.008, 0.1); s.coat(STONE).box(0, D.y - 0.06, D.z1 - 0.02, D.x1 - D.x0, 0.12, 0.12, 0.015);
  for (const e of [-1, 1]) {
    const m = (e * (STAIR.in + STAIR.out)) / 2, w = STAIR.out - STAIR.in - 0.28;
    for (let i = 0; i < STAIR.steps; i++) { const z = STAIR.z0 + (i + 0.5) * TREAD, y = KERB_HEIGHT + (i + 1) * RISE; s.coat(STONE).box(m, y - 0.09, z + 0.02, w, 0.18, TREAD + 0.05, 0.012); s.coat({ c: "#8d8472", rough: 0.8 }).box(m, y + 0.001, z - TREAD / 2 + 0.03, w, 0.004, 0.03); }
    for (const x of [e * STAIR.in, e * STAIR.out]) { rail(s, x, STAIR.z0 - 0.1, x, FACE + 0.1, stairY(0) + 0.28, D.y + 0.1); s.coat(STONE).bar([x, stairY(0) + 0.32, STAIR.z0 - 0.3], [x, D.y + 0.1, FACE + 0.1], 0.36, 0.08, 0.01); }
    s.coat(BRASS).tube([[m, stairY(0) + 0.95, STAIR.z0 + 0.1], [m, D.y + 0.9, STAIR.z1 - 0.1]], 0.025, 8); for (let i = 0; i < 5; i++) { const z = STAIR.z0 + 0.2 + i * 1.45; s.tube([[m, stairY(z), z], [m, stairY(z) + 0.9, z]], 0.022, 8); }
    rail(s, e * D.x1, FACE + 0.05, e * D.x1, D.z1 - 0.1, D.y); rail(s, e * STAIR.out, FACE + 0.12, e * D.x1, FACE + 0.12, D.y); rail(s, e * 25.7, FACE + 0.12, e * STAIR.in, FACE + 0.12, D.y);
    for (const z of [STAIR.z0 - 0.3]) for (const x of [e * STAIR.in, e * STAIR.out]) { s.coat(STONE).box(x, 0.62, z, 0.46, 1.24, 0.46, 0.03); s.box(x, 1.28, z, 0.56, 0.1, 0.56, 0.02); s.coat(BLACK).tube([[x, 1.3, z], [x, 2.5, z]], 0.04, 10); s.coat({ c: "#fff6e2", rough: 0.35, grime: 0 }).ball(x, 2.68, z, 0.19, 18); s.coat(BRASS).turn([[0.09, 2.46], [0.11, 2.5], [0.06, 2.53]], [x, 0, z], 12); }
    s.coat(HALL).box(m, 3.15, STAIR.z0 - 0.3, STAIR.out - STAIR.in, 0.5, 0.08, 0.015); s.coat({ ...HALL, kind: PRINT }).print(print.at.board, [m, 3.15, STAIR.z0 - 0.345], 1.9, 0.43, Math.PI); s.coat(BLACK); for (const x of [e * STAIR.in, e * STAIR.out]) s.box(x + (m > x ? 0.12 : -0.12), 2.2, STAIR.z0 - 0.3, 0.05, 2.4, 0.05);
  }
  let from: number = D.x0;
  for (let i = 0; i <= ends.length; i += 2) { rail(s, from, LINE_Z, ends[i] ?? D.x1, LINE_Z, D.y); from = ends[i + 1]; }
  const roof = 20, edge = D.z1 - 1.0;
  for (let x = -roof + 0.6; x <= roof; x += 4.31) {
    s.coat(WHITE).turn([[0.13, 0], [0.13, 0.12], [0.09, 0.2], [0.075, 0.9], [0.06, 1.0], [0.055, 2.5], [0.1, 2.58], [0.1, 2.7]], [x, D.y, edge], 14);
    for (const k of [-1, 1]) s.tube([[x, D.y + 2.0, edge], [x + k * 0.2, D.y + 2.45, edge], [x + k * 0.62, D.y + 2.66, edge]], 0.025, 6); s.tube([[x, D.y + 2.0, edge], [x, D.y + 2.5, edge - 0.3], [x, D.y + 2.85, edge - 0.9]], 0.025, 6);
    s.bar([x, D.y + 2.72, edge + 0.5], [x, D.y + 3.3, FACE], 0.07, 0.1);
  }
  const u = Array.from({ length: 41 }, (_, i) => -roof + i), v = [-0.86, -0.4, 0, 0.5, 1], yes = (f: number) => D.y + 3.36 - f * 0.62;
  s.coat({ c: "#5e666b", rough: 0.7, grime: 0.5, metal: 0.2 }).sheet(u, v, (x, f) => [x, yes(f) + 0.05, FACE + f * (edge + 0.55 - FACE)], { flip: true }); s.coat(CREAM).sheet(u, v, (x, f) => [x, yes(f), FACE + f * (edge + 0.55 - FACE)]);
  s.coat(HALL).box(0, yes(1) + 0.0, edge + 0.55, roof * 2, 0.16, 0.04); s.coat(WHITE); for (let x = -roof + 0.11; x < roof; x += 0.22) { s.box(x, yes(1) - 0.16, edge + 0.55, 0.19, 0.18, 0.02); s.put(x, yes(1) - 0.25, edge + 0.55, 0, () => s.box(0, 0, 0, 0.134, 0.134, 0.018), 0, Math.PI / 4); }
  s.coat({ ...HALL, kind: PRINT }).print(print.at.station, [0, D.y + 2.42, edge + 0.3], 3.6, 0.39, 0); s.print(print.at.station, [0, D.y + 2.42, edge + 0.26], 3.6, 0.39, Math.PI); s.coat(BLACK); for (const x of [-1.6, 1.6]) s.box(x, D.y + 2.72, edge + 0.28, 0.025, 0.3, 0.025);
  for (const [x, w, h] of [[-22.4, 1.3, 1.45], [-18.4, 1.3, 1.45], [-14.4, 1.3, 1.45], [14.4, 1.3, 1.45], [18.4, 1.3, 1.45], [22.4, 1.3, 1.45], [-6.2, 1.3, 2.3], [6.2, 1.3, 2.3], [0, 2.2, 2.6]]) {
    const sill = h < 2 ? 0.55 : 0, high = h - (sill ? 0.35 : 0), y = D.y + sill, z = FACE;
    s.coat(sill ? { c: "#1c2a2c", rough: 0.12, grime: 0.1 } : HALL).box(x, y + high / 2, z - 0.14, w, high, 0.06);
    s.coat(WHITE).box(x - w / 2, y + high / 2, z, 0.12, high + 0.1, 0.16, 0.01); s.box(x + w / 2, y + high / 2, z, 0.12, high + 0.1, 0.16, 0.01); s.box(x, y + high + 0.06, z + 0.02, w + 0.3, 0.16, 0.2, 0.015);
    if (sill) { s.box(x, y - 0.03, z + 0.05, w + 0.2, 0.08, 0.24, 0.01); s.box(x, y + high / 2, z - 0.08, 0.05, high, 0.05); s.box(x, y + high * 0.55, z - 0.08, w, 0.05, 0.05); }
    else for (const k of w > 2 ? [-1, 1] : [0]) { const c = x + (k * w) / 4, b = w > 2 ? w / 2 - 0.1 : w - 0.16; s.coat({ ...HALL, c: "#355e53" }).box(c, y + 0.5, z - 0.1, b - 0.16, 0.7, 0.05, 0.02); s.coat({ c: "#22302f", rough: 0.1, grime: 0.1 }).box(c, y + 1.55, z - 0.1, b - 0.16, 1.1, 0.03); s.coat(HALL).box(c, y + 1.55, z - 0.08, 0.035, 1.1, 0.03); s.coat(BRASS).ball(c + (k <= 0 ? 1 : -1) * (b / 2 - 0.05), y + 1.0, z - 0.06, 0.035, 10); }
  }
  s.coat(STONE).box(0, 8.3, FACE, 17.6, 0.24, 0.24, 0.02);
  for (const x of BENCHES) { s.coat(WOOD); for (let i = 0; i < 5; i++) { s.box(x, D.y + 0.44, FACE + 0.22 + i * 0.09, 1.8, 0.03, 0.08, 0.006); s.box(x, D.y + 0.55 + i * 0.1, FACE + 0.16, 1.8, 0.085, 0.028, 0.006); } s.coat(BLACK); for (const e of [-0.8, 0.8]) { s.box(x + e, D.y + 0.22, FACE + 0.24, 0.05, 0.44, 0.05); s.box(x + e, D.y + 0.22, FACE + 0.58, 0.05, 0.44, 0.05); s.tube([[x + e, D.y + 0.7, FACE + 0.18], [x + e, D.y + 0.72, FACE + 0.5], [x + e, D.y + 0.44, FACE + 0.6]], 0.018, 6); } }
  const wag = 10.4; s.coat({ ...GREEN, c: "#5b2a22" }).box(wag, D.y + 0.52, FACE + 0.62, 1.9, 0.09, 0.8, 0.01); for (const [x, y, z, w, h, d, c] of [[-0.5, 0.25, 0, 0.7, 0.42, 0.5, "#6b4527"], [0.3, 0.22, 0.05, 0.62, 0.36, 0.45, "#2f4a44"], [-0.42, 0.62, 0, 0.55, 0.3, 0.4, "#8a5a33"]] as const) { s.coat({ c, rough: 0.6, grime: 0.4 }).box(wag + x, D.y + 0.56 + y - 0.02, FACE + 0.62 + z, w, h, d, 0.02); s.coat(BRASS); for (const k of [-0.3, 0.3]) s.box(wag + x + k * w, D.y + 0.54 + y, FACE + 0.62 + z, 0.03, h + 0.01, d + 0.012); }
  s.coat(BLACK); for (const x of [-0.65, 0.65]) for (const z of [0.2, 1.04]) s.put(wag + x, D.y + 0.24, FACE + z, 0, () => s.turn([[0.2, -0.025], [0.24, -0.025], [0.24, 0.025], [0.2, 0.025], [0.05, 0.03], [0, 0.03]], [0, 0, 0], 18), Math.PI / 2);
  for (const e of [-1, 1]) { rail(s, e * STAIR.out, FENCE, e * 38.3, FENCE, 0.1); rail(s, e * 25.4, FENCE, e * STAIR.in, FENCE, 0.1); }
};
const FENCE = 54.6, BENCHES = [-20.4, -16.4, -10.2, -3.6, 3.6, 16.4, 20.4];

const wall = (x0: number, z0: number, x1: number, z1: number): Solid => ({ a: [x0, z0], b: [x1, z1] });
const always = (() => {
  const list: Solid[] = [wall(D.x0, FACE, D.x0, D.z1), wall(D.x1, FACE, D.x1, D.z1), wall(-STAIR.in, FACE, STAIR.in, FACE), wall(-D.x1, FACE, -STAIR.out, FACE), wall(STAIR.out, FACE, D.x1, FACE)];
  let from: number = D.x0;
  for (let i = 0; i <= ends.length; i += 2) { list.push(wall(from, LINE_Z, ends[i] ?? D.x1, LINE_Z)); from = ends[i + 1]; }
  for (const x of BENCHES) list.push(wall(x - 0.85, FACE + 0.5, x + 0.85, FACE + 0.5));
  list.push(wall(9.5, FACE + 0.8, 11.3, FACE + 0.8));
  for (let x = -19.4; x <= 20; x += 4.31) list.push({ x, z: D.z1 - 1.0, r: 0.1 });
  return list;
})();
const shut = [...always, ...GATES.map((x) => wall(x - HALF_GATE, LINE_Z, x + HALF_GATE, LINE_Z))];
export const floors = (open: () => boolean): Floor[] => [
  { id: "rails.platform", frame: null, y: D.y, edge: [[D.x0, FACE], [D.x1, FACE], [D.x1, D.z1], [D.x0, D.z1]], get walls() { return open() ? always : shut; } },
  ...[-1, 1].map((e): Floor => {
    const [a, b] = [e * STAIR.in, e * STAIR.out], m = (a + b) / 2;
    return { id: `rails.stair${e < 0 ? "W" : "E"}`, frame: null, y: (_, z) => stairY(z), tread: (_, z) => treadY(z), edge: [[a, STAIR.z0 - 0.35], [b, STAIR.z0 - 0.35], [b, STAIR.z1], [a, STAIR.z1]], walls: [wall(a, STAIR.z0 - 0.4, a, STAIR.z1), wall(b, STAIR.z0 - 0.4, b, STAIR.z1), wall(m, STAIR.z0 + 0.1, m, STAIR.z1 - 0.1)] };
  }),
];
export const solids: Solid[] = [-1, 1].flatMap((e) => [wall(e * 25, FENCE, e * 39, FENCE), wall(e * 25, 50.9, e * 25, FENCE), ...[STAIR.in, STAIR.out].flatMap((x): Solid[] => [wall(e * x, STAIR.z0 - 0.4, e * x, 58), { x: e * x, z: STAIR.z0 - 0.3, r: 0.24 }])]);
export const lots: Lot[] = [-1, 1].map((e) => ({ id: `rails.${e < 0 ? "west" : "east"}`, at: [e * 28.9, KERB_HEIGHT, 50.8], heading: Math.PI, reach: 2.4, foot: [e * 28.9, KERB_HEIGHT, 52.2] }));
