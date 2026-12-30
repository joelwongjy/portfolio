import * as T from "three";

import type { P } from "../../core/plan";
import { range } from "../moat/kit";
import { plain, type Shape, type V } from "./kit";

// The weather station on the roof of the Stage: a stayed mast with a vane, two sets of cups and a sock, and the instruments that go with them round its foot.
const FLOOR = 9.28, TOP = 20.4, YARD = 15.3, CROSS = 17.9, TAU = Math.PI * 2;
export const VANE: V = [0, TOP + 0.35, 0], SOCK: V = [-2.95, YARD + 0.1, 0], CUPS: [V, number][] = [[[2.95, YARD + 0.75, 0], 1], [[0, CROSS + 0.6, 1.75], 0.62]];

const CREAM = { c: "#e9e0c9", rough: 0.5, grime: 0.35 }, WHITE = { c: "#f1ece0", rough: 0.55, grime: 0.3 }, BLUE = { c: "#27457a", rough: 0.42, grime: 0.35 }, COPPER = { c: "#b06a42", metal: 0.75, rough: 0.42, grime: 0.5 }, GREEN = { c: "#6fa08f", rough: 0.62, metal: 0.1, grime: 0.45 }, BRASS = { c: "#c79c4e", metal: 0.85, rough: 0.33, grime: 0.4 }, TEAK = { c: "#7d5534", rough: 0.78, grime: 0.45 }, DARK = { c: "#23272e", rough: 0.6, grime: 0.3 }, GLASS = { c: "#9fc6d6", rough: 0.08, metal: 0.25, grime: 0.05 }, RED = { c: "#c2492f", rough: 0.8, grime: 0.25 };
const inwards = (p: P[]) => [...p].reverse();

const screen = (s: Shape, fine: boolean) => {
  const w = 1.5, h = 1.35, d = 1.15, y = 1.15;
  s.coat(WHITE); for (const x of [-1, 1]) for (const z of [-1, 1]) s.bar([x * w * 0.46, 0, z * d * 0.46], [x * w * 0.46, y + h, z * d * 0.46], 0.11, 0.11);
  if (fine) for (const e of [-1, 1]) { s.bar([e * w * 0.46, 0.15, -d * 0.46], [e * w * 0.46, y - 0.1, d * 0.46], 0.05, 0.05); s.bar([-w * 0.46, 0.15, e * d * 0.46], [w * 0.46, y - 0.1, e * d * 0.46], 0.05, 0.05); }
  s.coat({ ...DARK, c: "#8d8a80" }).box(0, y + h / 2, 0, w * 0.88, h * 0.94, d * 0.88);
  s.coat(WHITE);
  if (fine) for (const k of range(8, 0.05, 0.92)) { const q = y + k * h; for (const e of [-1, 1]) { s.put(0, q, e * d * 0.5, 0, () => s.box(0, 0, 0, w * 0.92, 0.018, 0.13), e * 0.7); s.put(e * w * 0.5, q, 0, 0, () => s.box(0, 0, 0, 0.13, 0.018, d * 0.92), 0, e * -0.7); } }
  s.box(0, y - 0.03, 0, w * 1.06, 0.07, d * 1.08); s.box(0, y + h + 0.03, 0, w * 1.06, 0.07, d * 1.08);
  for (const e of [-1, 1]) { s.put(0, y + h + 0.27, e * d * 0.34, 0, () => s.box(0, 0, 0, w * 1.24, 0.05, d * 0.78), e * 0.34); }
};
const house = (s: Shape, fine: boolean) => {
  const n = 8, half = Math.PI / 8, eight = (p: P[]) => { for (let i = 0; i < n; i++) for (let k = 0; k < p.length - 1; k++) { const at = ([r, y]: P, a: number): V => [Math.sin(a) * r, y, Math.cos(a) * r], a = i * 2 * half - half, b = a + 2 * half; s.sheet([a, b], [0, 1], (u, v) => at(p[k + v], u)); } };
  s.coat(TEAK); eight([[1.42, 0], [1.42, 0.24], [1.3, 0.26]]);
  s.coat(CREAM); eight([[1.26, 0.2], [1.26, 2.3]]);
  s.coat(COPPER); eight([[1.26, 2.2], [1.52, 2.34], [1.52, 2.44]]);
  s.coat(GREEN); eight(fine ? [[1.52, 2.42], [1.16, 2.6], [0.82, 2.92], [0.56, 3.4], [0.42, 4]] : [[1.52, 2.42], [0.82, 2.92], [0.42, 4]]);
  s.coat(BRASS).turn([[0.44, 3.96], [0.5, 4.02], [0.5, 4.14], [0.34, 4.2]], [0, 0, 0], fine ? 16 : 8);
  for (let i = 0; i < n; i++) s.put(0, 0, 0, i * 2 * half, () => {
    s.coat(BLUE).box(0, 0.62, 1.17, 0.7, 0.56, 0.04);
    if (!fine) { if (i % 2) s.coat(GLASS).box(0, 1.6, 1.17, 0.68, 0.9, 0.04); else s.put(0, 1.62, 1.18, 0, () => s.coat(WHITE).turn([[0.38, 0], [0, 0.03]], [0, 0, 0], 8), Math.PI / 2); return; }
    if (i % 2) {
      s.coat(GLASS).box(0, 1.6, 1.165, 0.68, 0.96, 0.02); s.coat(TEAK); for (const x of [-0.37, 0.37]) s.box(x, 1.6, 1.18, 0.07, 1.06, 0.08); for (const y of [1.08, 1.6, 2.12]) s.box(0, y, 1.18, 0.74, 0.06, 0.07); return;
    }
    s.put(0, 1.62, 1.16, 0, () => {
      s.coat(BRASS).turn([[0.42, 0], [0.42, 0.07], [0.38, 0.09], [0.35, 0.03]], [0, 0, 0], 20); s.coat(WHITE).turn([[0.36, 0.035], [0, 0.04]], [0, 0, 0], 20);
      s.coat(DARK); for (let k = 0; k < 12; k++) s.put(0, 0.045, 0, (k / 12) * TAU, () => s.box(0, 0, 0.29, k % 3 ? 0.012 : 0.026, 0.008, k % 3 ? 0.05 : 0.08));
      s.coat(RED).put(0, 0.055, 0, 0.6 + i * 1.1, () => s.box(0, 0, 0.1, 0.022, 0.01, 0.32)); s.coat(BRASS).turn([[0.03, 0.05], [0.03, 0.08], [0, 0.085]], [0, 0, 0], 8);
    }, Math.PI / 2);
  });
};

export const mast = (fine: boolean) => plain((s) => {
  const n = fine ? 12 : 6;
  s.put(0, FLOOR, 0, 0, () => {
    s.coat(TEAK).turn([[3.7, -0.2], [3.7, 0.22], [3.62, 0.27], [0, 0.28]], [0, 0, 0], fine ? 40 : 18);
    if (fine) { s.coat({ ...DARK, c: "#4a3322" }); for (let x = -3.4; x < 3.5; x += 0.31) { const l = Math.sqrt(3.6 ** 2 - x * x); s.box(x, 0.283, 0, 0.022, 0.006, l * 2); } }
    s.put(0, 0.28, 0, 0, () => house(s, fine));
    s.put(-2.5, 0.28, 1.3, 0.5, () => screen(s, fine));
    // rain gauge, sun globe and storm glass
    s.put(1.7, 0.28, 2.5, 0, () => { s.coat(COPPER).turn([[0.3, 0], [0.27, 0.08], [0.25, 0.85], [0.46, 1.25], [0.5, 1.36], [0.46, 1.36], [0.1, 1.05]], [0, 0, 0], n + 4); s.coat(BRASS).turn([[0.27, 0.42], [0.29, 0.46], [0.27, 0.5]], [0, 0, 0], n + 4); });
    s.put(2.7, 0.28, 0.4, 0, () => { s.coat(CREAM).turn([[0.42, 0], [0.42, 0.12], [0.2, 0.2], [0.17, 1], [0.32, 1.1], [0, 1.12]], [0, 0, 0], n); s.coat(GLASS).ball(0, 1.62, 0, 0.36, n + 4); s.coat(BRASS); const arc = (tilt: number, from: number, to: number, r: number) => s.put(0, 1.62, 0, tilt, () => s.tube(range(6, from, to).map((a): V => [Math.sin(a) * r, -Math.cos(a) * r, 0]), 0.035, fine ? 6 : 4)); arc(0, -1.9, 1.9, 0.48); arc(Math.PI / 2, -1.2, 1.2, 0.48); });
    s.put(1.3, 0.28, -2.4, 0.4, () => {
      s.coat(TEAK).box(0, 0.16, 0, 1.5, 0.32, 0.6, 0.03); s.box(0, 3.02, 0, 1.5, 0.2, 0.6, 0.03);
      s.coat(BRASS); for (const x of [-0.68, 0.68]) s.tube([[x, 0.3, 0], [x, 2.95, 0]], 0.05, 6);
      [[-0.36, 1.5, BLUE], [0, 1.95, GLASS], [0.36, 1.1, RED]].forEach(([x, h, c]) => { s.coat({ ...(c as typeof BLUE), rough: 0.1 }).turn([[0.13, 0.32], [0.13, 0.32 + (h as number)]], [x as number, 0, 0], n); s.coat({ ...GLASS, c: "#dbe9ec" }).turn([[0.13, 0.32 + (h as number)], [0.13, 2.92]], [x as number, 0, 0], n); });
    });
  });
  // the mast, its bands, yards and stays
  const thick = (y: number) => 0.34 - 0.2 * ((y - 12) / (TOP - 12)), run = (a: number, b: number, look: Parameters<Shape["coat"]>[0], more = 0) => s.coat(look).turn([[thick(a) + more, a], [thick(b) + more, b]], [0, 0, 0], n);
  run(12.8, 14.4, CREAM); run(14.4, 15.05, BLUE); run(15.05, 17.2, CREAM); run(17.2, 17.65, BLUE); run(17.65, 19.6, CREAM); run(19.6, TOP, BRASS);
  s.coat(BRASS); for (const y of [14.4, 15.05, 16.6, 17.2, 17.65, 19.6]) s.turn([[thick(y), y - 0.09], [thick(y) + 0.07, y - 0.05], [thick(y) + 0.07, y + 0.05], [thick(y), y + 0.09]], [0, 0, 0], n);
  s.coat(TEAK).bar([-3.1, YARD, 0], [3.1, YARD, 0], 0.16, 0.2, 0.02); s.bar([0, CROSS, -1.9], [0, CROSS, 1.9], 0.13, 0.16, 0.02);
  s.coat(BRASS); for (const e of [-1, 1]) { s.tube([[e * 2.4, YARD, 0], [0, YARD + 1.25, 0]], 0.035, 5); s.tube([[0, CROSS, e * 1.5], [0, CROSS + 0.9, 0]], 0.03, 5); }
  s.tube([[2.95, YARD, 0], [2.95, YARD + 0.8, 0]], 0.05, 6); s.tube([[0, CROSS, 1.75], [0, CROSS + 0.62, 1.75]], 0.04, 6); s.tube([[-2.95, YARD - 0.62, 0], [-2.95, YARD + 0.72, 0]], 0.045, 6);
  s.coat(GLASS).ball(0, CROSS + 0.36, -1.75, 0.24, n); s.coat(BRASS).turn([[0.05, 0], [0.16, 0.06], [0.1, 0.16]], [0, CROSS + 0.05, -1.75], 8);
  s.coat({ ...DARK, c: "#555b60", metal: 0.6 });
  for (let i = 0; i < 6; i++) { const a = ((i + 0.5) / 6) * TAU; s.tube([[Math.sin(a) * 0.2, 16.6, Math.cos(a) * 0.2], [Math.sin(a) * 3.5, FLOOR + 0.34, Math.cos(a) * 3.5]], 0.022, fine ? 4 : 3); if (fine) s.box(Math.sin(a) * 3.5, FLOOR + 0.38, Math.cos(a) * 3.5, 0.16, 0.18, 0.16); }
  // the four quarters under the vane
  s.coat(COPPER); for (const e of [-1, 1]) { s.tube([[0, TOP - 0.45, 0], [e * 0.95, TOP - 0.45, 0]], 0.035, 5); s.tube([[0, TOP - 0.45, 0], [0, TOP - 0.45, e * 0.95]], 0.035, 5); for (const [x, z] of [[e * 0.95, 0], [0, e * 0.95]]) s.ball(x, TOP - 0.45, z, z === -0.95 ? 0.16 : 0.1, fine ? 8 : 5); }
});

const plate = (s: Shape, p: P[], thick: number, at: (a: number, b: number, d: number) => V) => {
  const tri = T.ShapeUtils.triangulateShape(p.map((q) => new T.Vector2(...q)), []);
  for (const e of [1, -1]) s.mesh(p.map(([a, b]) => at(a, b, e * thick)), [], tri.flatMap(([a, b, c]) => (e > 0 ? [a, b, c] : [a, c, b])));
  p.forEach((q, i) => { const r = p[(i + 1) % p.length]; s.mesh([at(...q, thick), at(...q, -thick), at(...r, -thick), at(...r, thick)], [], [0, 1, 2, 0, 2, 3]); });
};
// head to the wind (-z), a swallow tail behind with a moon cut out of it
export const vane = (fine: boolean) => plain((s) => {
  const at = (a: number, b: number, d: number): V => [d, b, -a], n = fine ? 10 : 6;
  s.coat(BRASS).turn([[0.16, -0.36], [0.2, -0.2], [0.11, -0.08], [0.11, 0.14], [0.2, 0.3], [0.1, 0.44], [0, 0.6]], [0, 0, 0], n);
  s.tube([[0, 0.08, -2.1], [0, 0.08, 1.4]], 0.055, 6);
  s.coat(COPPER); plate(s, [[1.9, -0.32], [3, 0.08], [1.9, 0.48], [2.15, 0.08]], 0.035, at);
  const moon = range(fine ? 10 : 5, -2.1, 2.1), rim: P[] = [...moon.map((g): P => [-1.95 - Math.cos(g) * 0.36, 0.08 + Math.sin(g) * 0.36])];
  s.coat(GREEN); plate(s, [[-1.1, 0.16], [-1.1, 0], [-1.6, -0.52], [-2.9, -0.86], [-2.62, 0.08], [-2.9, 1.02], [-1.6, 0.68]].reverse() as P[], 0.03, at);
  s.coat(BRASS); for (const e of [-1, 1]) plate(s, [...rim, ...range(fine ? 8 : 4, 1.7, -1.7).map((g): P => [-1.86 - Math.cos(g) * 0.3, 0.08 + Math.sin(g) * 0.3])], 0.012, (a, b, d) => at(a, b, d + e * 0.036));
  s.ball(0, 0.08, -1.1, 0.12, n);
});
export const cups = (fine: boolean) => plain((s) => {
  const n = fine ? 12 : 6, bowl = (r: number): P[] => range(fine ? 5 : 3, -Math.PI / 2, 0).map((a) => [Math.cos(a) * r, Math.sin(a) * r]);
  s.coat(BRASS).turn([[0.07, -0.16], [0.13, -0.08], [0.13, 0.08], [0, 0.18]], [0, 0, 0], n);
  for (let i = 0; i < 3; i++) s.put(0, 0, 0, (i * TAU) / 3, () => {
    s.coat(BRASS).tube([[0, 0, 0], [0, 0, 1.05]], 0.035, 5);
    s.put(0, 0, 1.38, 0, () => { s.coat(COPPER).turn(bowl(0.38), [0, 0, 0], n); s.coat({ ...COPPER, c: "#6e3f28" }).turn(inwards(bowl(0.35)), [0, 0, 0], n); s.coat(BRASS).turn([[0.38, -0.02], [0.4, 0], [0.35, 0.01]], [0, 0, 0], n); }, 0, Math.PI / 2);
  });
});
export const sock = (fine: boolean) => plain((s) => {
  const n = fine ? 14 : 7, ring = (t: number) => { const r = 0.46 - 0.2 * t; return { r, y: 0.12 - 0.5 * t * t, z: 0.18 + 2.9 * t }; }, L = 6;
  const wall = (a: number, b: number, k: number, flip: boolean) => s.sheet(range(n, 0, TAU), [a, b], (u, v) => { const q = ring(v), r = q.r * k; return [Math.cos(u) * r, q.y + Math.sin(u) * r * (1 - v * 0.12), q.z]; }, { ring: true, flip });
  for (let i = 0; i < L; i++) { s.coat(i % 2 ? WHITE : RED); wall(i / L, (i + 1) / L, 1, false); }
  s.coat({ ...RED, c: "#7d2f20" }); wall(0, 0.5, 0.97, true); wall(0.7, 1, 0.97, true);
  s.coat(BRASS); s.tube(range(n, 0, TAU).map((u): V => [Math.cos(u) * 0.47, 0.12 + Math.sin(u) * 0.47, 0.17]), 0.025, 4, n); for (const a of [0.5, 2.6, 4.7]) s.tube([[0, 0.12, 0], [Math.cos(a) * 0.47, 0.12 + Math.sin(a) * 0.47, 0.17]], 0.018, 3);
});
