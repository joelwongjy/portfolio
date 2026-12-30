import * as T from "three";

import { range } from "../moat/kit";
import { type Coat, plain, type Shape, type V } from "./kit";

// The cars of the Planet Wheel: new moons lying on their backs, one or two people sitting in the hollow. +z is ahead.
export const COATS = 3;
const IVORY = { c: "#e9dfc4", rough: 0.4, grime: 0.35 }, TEAL = { c: "#17545a", rough: 0.32, metal: 0.1, grime: 0.35 }, FLAME = { c: "#bd4f27", rough: 0.36, metal: 0.08, grime: 0.35 }, BRASS = { c: "#caa04f", metal: 0.85, rough: 0.32, grime: 0.4 }, HIDE = { c: "#5a2a1e", rough: 0.6, grime: 0.5 }, DARK = { c: "#25211e", rough: 0.7, grime: 0.5 };
const DYES: [Coat, Coat][] = [[TEAL, IVORY], [FLAME, IVORY], [IVORY, TEAL]];

// from the stern horn to the bow: keel z y, gunwale z y, half width, how far the section is an open tub
const LINES = [
  [-1.04, 2, -1.04, 2, 0, 0], [-1.25, 1.66, -1.0, 1.7, 0.1, 0], [-1.37, 1.24, -0.93, 1.36, 0.23, 0], [-1.33, 0.82, -0.82, 1.08, 0.36, 0.1], [-1.1, 0.42, -0.7, 0.93, 0.45, 0.75], [-0.74, 0.17, -0.6, 0.865, 0.475, 1], [-0.3, 0.05, -0.3, 0.86, 0.475, 1],
  [0.1, 0.03, 0.1, 0.86, 0.475, 1], [0.5, 0.07, 0.5, 0.865, 0.475, 1], [0.86, 0.2, 0.68, 0.93, 0.46, 0.8], [1.15, 0.48, 0.86, 1.07, 0.39, 0.15], [1.33, 0.86, 1, 1.24, 0.29, 0], [1.38, 1.26, 1.08, 1.46, 0.18, 0], [1.29, 1.66, 1.12, 1.74, 0.08, 0], [1.12, 2, 1.12, 2, 0, 0],
];
const TUB = [[0, 0], [0.42, 0.05], [0.76, 0.2], [0.95, 0.42], [1, 0.66], [0.96, 0.85], [0.85, 1]], HORN = [[0, 0], [0.5, 0.05], [0.84, 0.2], [1, 0.45], [0.94, 0.72], [0.6, 0.93], [0, 1]];
const step = (rows: number[][], t: number) => {
  const n = rows.length - 1, x = Math.min(n - 1e-6, Math.max(0, t * n)), i = Math.floor(x), f = x - i, at = (k: number) => rows[Math.min(n, Math.max(0, k))];
  return rows[0].map((_, c) => { const [a, b, d, e] = [at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c]]; return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); });
};
const skin = (u: number, t: number, inset = 0): V => {
  const [kz, ky, gz, gy, w, k] = step(LINES, t), [a, b] = [step(TUB, Math.abs(u)), step(HORN, Math.abs(u))], open = Math.min(1, Math.max(0, k)), x = (a[0] * open + b[0] * (1 - open)) * Math.max(0, w - inset), h = Math.min(1, Math.max(0, a[1] * open + b[1] * (1 - open))), lift = inset * (1 - h);
  return [Math.sign(u) * x, ky + (gy - ky) * h + lift, kz + (gz - kz) * h];
};

export const hull = (s: Shape, coat: number, fine: boolean) => {
  const [body, horn] = DYES[coat], us = range(fine ? 18 : 8, -1, 1), run = (a: number, b: number, look: Coat, n: number) => s.coat(look).sheet(us, range(n, a, b), (u, t) => skin(u, t), { ao: (u) => 0.55 + 0.45 * Math.min(1, Math.abs(u) * 2.2) });
  run(0, 0.2, horn, fine ? 6 : 3); run(0.2, 0.735, body, fine ? 14 : 6); run(0.735, 1, horn, fine ? 7 : 3);
  // the little decks where the tub closes into a horn
  s.coat(body); for (const [a, b] of [[0.17, 0.36], [0.57, 0.72]]) s.sheet(range(fine ? 4 : 2, 1, -1), range(fine ? 5 : 2, a, b), (u, t) => { const e = skin(1, t); return [e[0] * u, e[1] + 0.03 * (1 - u * u), e[2]]; }, { flip: true });
  s.coat(BRASS);
  const line = (u: number, a: number, b: number, r: number, off: number) => s.tube(range(fine ? 10 : 5, a, b).map((t): V => { const p = skin(u, t); return [p[0] * off, p[1] + (u ? 0 : -0.01), p[2]]; }), r, fine ? 6 : 3, fine ? 28 : 9);
  line(0, 0.01, 0.99, 0.026, 1);
  if (fine) for (const e of [-1, 1]) line(e * 0.985, 0.29, 0.65, 0.016, 1.01);
  for (const t of [0.002, 0.998]) { const p = skin(0, t); s.ball(p[0], p[1] + 0.03, p[2], 0.062, fine ? 10 : 5); }
  if (fine) for (const t of [0.2, 0.735]) s.tube(range(16, -0.99, 0.99).map((u): V => { const p = skin(u, t), q = skin(u, t); return [p[0] * 1.02, q[1] - 0.004, q[2]]; }), 0.017, 5, 24);
  // a rayed boss on either flank
  if (fine) for (const e of [-1, 1]) s.put(e * 0.468, 0.5, -0.02, 0, () => { s.turn([[0.12, 0], [0.12, 0.012], [0.105, 0.02], [0.1, 0.01], [0.06, 0.012], [0.05, 0.03], [0, 0.036]], [0, 0, 0], 16); for (let i = 0; i < 8; i++) s.put(0, 0.006, 0, (i * Math.PI) / 4, () => s.box(0, 0, 0.16, i % 2 ? 0.014 : 0.022, 0.012, i % 2 ? 0.06 : 0.09)); }, 0, -e * 1.45);
  s.coat(DARK).box(0, 0.035, 0, 0.24, 0.09, 0.5, fine ? 0.012 : 0); s.coat(BRASS).tube([[0, 0, -0.17], [0, 0, 0.17]], 0.075, fine ? 10 : 5);
};
// what shows of the inside of a car that others ride in
const inside = (s: Shape, fine: boolean) => {
  s.coat(DARK).sheet(range(fine ? 10 : 6, 1, -1), range(fine ? 5 : 2, 0.33, 0.6), (u, t) => skin(u * 0.99, t, 0.035), { ao: (u) => 0.35 + 0.5 * Math.abs(u) });
  s.coat(HIDE).box(0, 0.5, -0.26, 0.56, 0.2, 0.52, fine ? 0.03 : 0); s.put(0, 0.72, -0.55, 0, () => s.box(0, 0, 0, 0.56, 0.5, 0.12, fine ? 0.03 : 0), -0.2);
  s.coat(TEAL).sheet(range(fine ? 10 : 4, 1, -1), fine ? [0.385, 0.43, 0.52, 0.64, 0.8] : [0.385, 0.52, 0.8], (u, z) => [u * 0.27, 0.93 + (1 - u ** 4) * (z < 0.43 ? 0.2 : 0.2 * (1 - T.MathUtils.smoothstep(z, 0.45, 0.85))), z]);
  s.coat(DARK).sheet([-1, 1], [0.86, 1.12], (u, y) => [u * 0.25, y, 0.385], { flip: true }); s.coat(BRASS).tube(range(8, -1, 1).map((u): V => [u * 0.27, 1.135 - 0.2 * u ** 4, 0.385]), 0.012, fine ? 5 : 3);
};
export const craft = (coat: number, fine: boolean) => plain((s) => { hull(s, coat, fine); inside(s, fine); });
export const bare = (coat: number, fine: boolean) => plain((s) => hull(s, coat, fine));

// one arm, drawn 4.9 long from the hub; two thin cheeks with a tie below
export const arm = (fine: boolean) => plain((s) => {
  const beam = (y: (t: number) => number, h: (t: number) => number, w: number) => { for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]]) s.sheet([0, 1], range(fine ? 6 : 2), (u, t) => { const p = u ? b : a; return [t * 4.86, y(t) + p[1] * h(t) / 2, p[0] * w / 2]; }, { flip: false }); };
  s.coat(TEAL); beam((t) => 0.1 * Math.sin(t * Math.PI), (t) => 0.3 - 0.21 * t, 0.12);
  s.coat(BRASS).tube(range(6).map((t): V => [0.05 + t * 3.7, -0.08 - 0.26 * Math.sin(Math.min(1, t * 1.02) * Math.PI) ** 0.7 + 0.13 * t, 0]), 0.035, fine ? 6 : 3, fine ? 16 : 5);
  if (!fine) return;
  for (const t of [0.12, 0.3, 0.5, 0.67]) s.tube([[0.05 + t * 3.7, 0.02, 0], [0.05 + t * 3.7, -0.08 - 0.26 * Math.sin(t * 1.02 * Math.PI) ** 0.7 + 0.13 * t, 0]], 0.022, 5);
  s.tube([[0, 0, -0.16], [0, 0, 0.16]], 0.13, 12); s.tube([[4.88, 0, -0.1], [4.88, 0, 0.1]], 0.07, 10);
  for (const x of [1.1, 2.4, 3.7]) for (const e of [-1, 1]) s.bead(x, 0.1 * Math.sin((x / 4.86) * Math.PI), e * 0.06, 0.035, [0, 0, e]);
});
