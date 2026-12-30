import type { P } from "../../core/plan";
import { range } from "../moat/kit";
import { type Coat, plain, type Shape, type V } from "./kit";
import { ARMS, HUB, PIVOT } from "./motion";

// The clockwork in the middle of the Planet Wheel: a train of brass wheels, a gilt sun, and three tiers of worlds of nobody's sky.
const TAU = Math.PI * 2;
const IVORY = { c: "#e8ddc2", rough: 0.45, grime: 0.4 }, TEAL = { c: "#17545a", rough: 0.32, metal: 0.1, grime: 0.35 }, FLAME = { c: "#bd4f27", rough: 0.36, metal: 0.08, grime: 0.35 }, BRASS = { c: "#caa04f", metal: 0.88, rough: 0.33, grime: 0.42 }, GILT = { c: "#f0bd4a", metal: 0.6, rough: 0.28, grime: 0.12 }, BRONZE = { c: "#7a5230", metal: 0.7, rough: 0.45, grime: 0.5 }, NIGHT = { c: "#1b2a4d", rough: 0.3, metal: 0.1, grime: 0.25 };

const gear = (s: Shape, r: number, y: number, h: number, teeth: number, fine: boolean, look: Coat = BRASS) => {
  const n = fine ? teeth * 4 : Math.round(teeth * 1.5), out = (i: number) => (fine ? (i % 4 < 2 ? r : r - 0.13) : r - (i % 2) * 0.1), at = (i: number, k: number, y: number): V => { const a = (i / n) * TAU; return [Math.sin(a) * k, y, Math.cos(a) * k]; };
  s.coat(look);
  const flat = (fn: (i: number, j: number) => V[]) => { for (let i = 0; i < n; i++) s.mesh(fn(i, i + 1), [], [0, 1, 2, 0, 2, 3]); };
  flat((i, j) => [at(i, out(i), y - h / 2), at(j, out(j % n), y - h / 2), at(j, out(j % n), y + h / 2), at(i, out(i), y + h / 2)]);
  for (const e of [1, -1]) { const ring = (i: number, j: number) => [at(i, out(i), y + (e * h) / 2), at(j, out(j % n), y + (e * h) / 2), at(j, r * 0.76, y + (e * h) / 2), at(i, r * 0.76, y + (e * h) / 2)]; flat((i, j) => (e > 0 ? ring(i, j) : ring(i, j).reverse())); }
  s.turn([[r * 0.76, y + h / 2], [r * 0.76, y - h / 2]], [0, 0, 0], fine ? 40 : 14);
  const spokes = fine ? 8 : 6; for (let i = 0; i < spokes; i++) s.put(0, y, 0, (i * TAU) / spokes, () => s.box(0, 0, r * 0.42, fine ? 0.13 : 0.16, h * 0.7, r * 0.76));
};
// a world in hard bands of colour, laid from pole to pole
const world = (s: Shape, x: number, y: number, z: number, r: number, bands: [Coat, number][], fine: boolean, tilt = 0) => s.put(x, y, z, 0.4, () => {
  let from = 0; const all = bands.reduce((a, [, w]) => a + w, 0), n = fine ? 22 : 9;
  for (const [look, w] of bands) { const to = from + w / all, m = Math.max(1, Math.round((fine ? 14 : 6) * (w / all))); s.coat(look).turn(range(m, from, to).map((t): P => { const a = (t - 0.5) * Math.PI; return [Math.max(0, Math.cos(a) * r), Math.sin(a) * r]; }), [0, 0, 0], n); from = to; }
}, tilt);
const hoop = (s: Shape, at: V, r: number, w: number, fine: boolean, tilt = 0, roll = 0, sides = 6) => s.put(...at, 0, () => s.tube(range(24, 0, TAU).map((a): V => [Math.sin(a) * r, 0, Math.cos(a) * r]), w, fine ? sides : 3, fine ? 44 : 16), tilt, roll);
const stem = (s: Shape, y: number, r: number, to: number, look: Coat, fine: boolean, thick = 0.055) => {
  // a rod out from the sleeve, dipping and then rising into the world's south pole
  s.coat(look).tube([[0, y, 0.2], [0, y - 0.12, r * 0.35], [0, y - 0.1, r * 0.72], [0, y + (to - y) * 0.35, r * 0.97], [0, to, r]], thick, fine ? 7 : 3, fine ? 18 : 6);
};
const sleeve = (s: Shape, y: number, fine: boolean) => s.coat(BRASS).turn([[0.25, y - 0.34], [0.36, y - 0.3], [0.36, y - 0.18], [0.29, y - 0.12], [0.29, y + 0.12], [0.36, y + 0.18], [0.36, y + 0.3], [0.22, y + 0.36]], [0, 0, 0], fine ? 18 : 8);

export const works = (fine: boolean) => plain((s) => {
  const n = fine ? 36 : 14;
  gear(s, 2.72, 2.62, 0.2, 48, fine);
  s.coat(TEAL).turn([[1.02, 1.6], [1.02, 2.4], [1.32, 2.75], [1.38, 3.1], [1.2, 3.6], [1.14, 4.2]], [0, 0, 0], n);
  s.coat(BRASS).turn([[1.38, 2.98], [1.46, 3.02], [1.46, 3.14], [1.36, 3.18]], [0, 0, 0], n); s.turn([[1.14, 4.16], [1.3, 4.2], [1.3, 4.34], [1.18, 4.38]], [0, 0, 0], n);
  s.coat(IVORY).turn([[1.18, 4.34], [1.22, 4.6], [1.22, 5], [1.12, 5.24]], [0, 0, 0], n);
  s.coat(BRASS).turn([[1.12, 5.2], [1.34, 5.26], [1.34, 5.4], [1, 5.46], [0.62, 5.5]], [0, 0, 0], n);
  for (let i = 0; i < ARMS; i++) s.put(0, PIVOT, 0, ((i + 0.5) * TAU) / ARMS, () => {
    s.coat(BRONZE); for (const e of [-1, 1]) { s.box(e * 0.13, 0, HUB - 0.18, 0.06, 0.42, 0.62, fine ? 0.012 : 0); }
    if (fine) { s.coat(BRASS).tube([[-0.2, 0, HUB], [0.2, 0, HUB]], 0.06, 10); for (const e of [-1, 1]) s.ball(e * 0.2, 0, HUB, 0.075, 8); }
  });
  if (fine) for (let i = 0; i < 12; i++) s.put(0, 3.55, 0, (i * TAU) / 12, () => { s.coat(GILT).put(0, 0, 1.21, 0, () => s.turn([[0.12, 0], [0.12, 0.02], [0.05, 0.03], [0, 0.06]], [0, 0, 0], 8), Math.PI / 2); });
  gear(s, 1.62, 5.78, 0.16, 30, fine, BRONZE);
  // idle wheels standing on their own spindles between the two great ones
  for (let i = 0; i < 3; i++) s.put(Math.sin((i * TAU) / 3) * 1.98, 0, Math.cos((i * TAU) / 3) * 1.98, 0.13, () => { gear(s, 0.52, 5.78, 0.12, 12, fine); s.coat(BRASS).tube([[0, 5.6, 0], [0, 6.12, 0]], 0.06, fine ? 8 : 4); s.ball(0, 6.16, 0, 0.1, fine ? 8 : 5); });
  s.coat(TEAL).turn([[0.62, 5.46], [0.58, 5.86], [0.4, 6.2], [0.34, 6.5]], [0, 0, 0], n);
  // the sun
  const y = 7.55, R = 0.98;
  s.coat(GILT).turn(range(fine ? 14 : 7, -Math.PI / 2, Math.PI / 2).map((a): P => [Math.max(0, Math.cos(a) * R), y + Math.sin(a) * R]), [0, 0, 0], fine ? 30 : 12);
  for (let i = 0; i < 16; i++) s.put(0, y, 0, (i * TAU) / 16, () => {
    const long = i % 2 ? 0.52 : 0.86, w = 0.19, z0 = R - 0.02; s.coat(i % 2 ? FLAME : GILT);
    const p: V[] = [[-w, 0, z0], [0, 0.13, z0], [w, 0, z0], [0, 0, z0 + long], [0, -0.13, z0]]; s.mesh([p[0], p[3], p[1], p[1], p[3], p[2]].map((q) => [...q] as V), [], [0, 1, 2, 3, 4, 5]); s.mesh([p[2], p[3], p[4], p[4], p[3], p[0]].map((q) => [...q] as V), [], [0, 1, 2, 3, 4, 5]);
  });
  s.coat(BRASS).turn([[R + 0.02, y - 0.09], [R + 0.08, y - 0.06], [R + 0.08, y + 0.06], [R + 0.02, y + 0.09]], [0, 0, 0], n);
  s.coat(TEAL).turn([[0.3, 8.4], [0.24, 8.7], [0.24, 12.9]], [0, 0, 0], fine ? 16 : 7);
});
export const inner = (fine: boolean) => plain((s) => {
  sleeve(s, 9.1, fine);
  const one = (yaw: number, r: number, to: number, make: () => void) => s.put(0, 0, 0, yaw, () => { stem(s, 9.1, r, to, BRASS, fine); make(); });
  one(0, 2.5, 8.75, () => world(s, 0, 9.12, 2.5, 0.38, [[BRONZE, 1], [IVORY, 1], [BRONZE, 2], [IVORY, 0.6], [BRONZE, 1]], fine, 0.2));
  one(2.2, 3.5, 9.2, () => { world(s, 0, 9.72, 3.5, 0.54, [[TEAL, 2], [IVORY, 0.7], [TEAL, 1.6], [GILT, 0.5], [TEAL, 2]], fine, 0.35); s.coat(BRASS); hoop(s, [0, 9.72, 3.5], 0.86, 0.018, fine, 0.3, 0.2, 4); for (const a of [0.6, 3.4]) s.coat(IVORY).ball(Math.sin(a) * 0.86, 9.72 - Math.cos(a) * 0.86 * 0.29 + Math.sin(a) * 0.17, 3.5 + Math.cos(a) * 0.86, 0.1, fine ? 8 : 5); });
  one(4.25, 4.55, 8.35, () => { world(s, 0, 9.02, 4.55, 0.68, [[FLAME, 1.4], [IVORY, 0.5], [FLAME, 0.8], [BRONZE, 0.5], [FLAME, 1.8], [IVORY, 0.9]], fine, -0.3); s.coat(BRASS).tube([[0, 8.3, 4.55], [0, 9.95, 4.55]], 0.03, fine ? 6 : 3); });
  s.coat(BRONZE).tube([[0, 9.1, 0], [0, 8.95, -1.5]], 0.05, 5); s.ball(0, 8.93, -1.6, 0.2, fine ? 10 : 5);
});
export const outer = (fine: boolean) => plain((s) => {
  sleeve(s, 11.1, fine);
  stem(s, 11.1, 2.35, 10.75, BRASS, fine, 0.075); world(s, 0, 11.6, 2.35, 0.9, [[IVORY, 1.2], [NIGHT, 0.7], [IVORY, 0.5], [NIGHT, 1.4], [GILT, 0.35], [NIGHT, 1.1], [IVORY, 1.6]], fine, 0.42);
  s.put(0, 0, 0, Math.PI * 0.92, () => { stem(s, 11.1, 3.1, 11.3, BRASS, fine); world(s, 0, 11.7, 3.1, 0.42, [[IVORY, 1], [FLAME, 0.8], [IVORY, 1.6], [FLAME, 0.5], [IVORY, 1]], fine, 0.2); });
  // the band of the year, leaning, with its pegs
  s.coat(BRASS); hoop(s, [0, 11.1, 0], 1.45, 0.05, fine, 0.34, 0.1);
  if (fine) for (let i = 0; i < 24; i++) s.put(0, 11.1, 0, 0, () => { const a = (i / 24) * TAU; s.coat(i % 6 ? BRASS : FLAME).ball(Math.sin(a) * 1.45, 0, Math.cos(a) * 1.45, i % 6 ? 0.065 : 0.11, 6); }, 0.34, 0.1);
  if (fine) for (let i = 0; i < 4; i++) s.put(0, 11.1, 0, 0, () => s.coat(BRONZE).tube([[Math.sin((i * TAU) / 4) * 0.3, 0, Math.cos((i * TAU) / 4) * 0.3], [Math.sin((i * TAU) / 4) * 1.45, 0, Math.cos((i * TAU) / 4) * 1.45]], 0.025, 4), 0.34, 0.1);
});
export const crest = (fine: boolean) => plain((s) => {
  const y = 14.05;
  sleeve(s, 12.75, fine);
  s.coat(BRASS); s.tube([[0, 13, 0], [0, 16.3, 0]], 0.045, fine ? 7 : 4);
  hoop(s, [0, y, 0], 0.95, 0.045, fine, Math.PI / 2, 0); hoop(s, [0, y, 0], 0.95, 0.045, fine, 0, Math.PI / 2); hoop(s, [0, y, 0], 0.98, 0.055, fine, 0.4, 0);
  world(s, 0, y, 0, 0.42, [[NIGHT, 1], [GILT, 0.2], [NIGHT, 1.2], [GILT, 0.2], [NIGHT, 1]], fine, 0.2);
  // the new moon at the top, cut from plate
  const m = fine ? 14 : 7, a = range(m, -2.2, 2.2).map((g): P => [-Math.cos(g) * 0.62, Math.sin(g) * 0.62]), b = range(m, 2.2, -2.2).map((g): P => [-Math.cos(g) * 0.42 + 0.115, Math.sin(g) * 0.6]);
  s.coat(GILT);
  for (const e of [-1, 1]) for (let i = 0; i < m; i++) { const q = ([u, v]: P): V => [u, 16.6 + v, e * 0.05], c = [q(a[i]), q(a[i + 1]), q(b[m - i - 1]), q(b[m - i])]; s.mesh(e > 0 ? c : c.reverse(), [], [0, 1, 2, 0, 2, 3]); }
  for (const p of [a, b]) for (let i = 0; i < m; i++) s.mesh([[p[i][0], 16.6 + p[i][1], -0.05], [p[i][0], 16.6 + p[i][1], 0.05], [p[i + 1][0], 16.6 + p[i + 1][1], 0.05], [p[i + 1][0], 16.6 + p[i + 1][1], -0.05]], [], [0, 1, 2, 0, 2, 3]);
});

// standards round the ring: two tall ones with a globe in a new moon's arms, two lamps
export const TALL: P[] = [[-3.3, -8.7], [-3.55, 7.7]], LAMPS: P[] = [[4.66, -7.22], [4.6, 7.85]];
export const standards = (fine: boolean) => plain((s) => {
  const n = fine ? 16 : 7, post = (h: number, r: number) => { s.coat(BRONZE).turn([[r * 2.1, 0], [r * 2.1, 0.22], [r * 1.5, 0.3], [r * 1.35, 0.7], [r, 0.8]], [0, 0, 0], n); s.coat(TEAL).turn([[r, 0.78], [r * 0.72, h]], [0, 0, 0], n); s.coat(BRASS); for (const y of [0.82, h * 0.55, h - 0.12]) s.turn([[r * 0.8, y - 0.06], [r * 1.25, y - 0.03], [r * 1.25, y + 0.03], [r * 0.7, y + 0.06]], [0, 0, 0], n); };
  const cradle = (y: number, r: number, thick: number) => { s.coat(BRASS).tube(range(14, -2.05, 2.05).map((a): V => [Math.sin(a) * r, y - Math.cos(a) * r, 0]), (f) => 0.02 + thick * Math.sin(f * Math.PI) ** 0.8, fine ? 9 : 5, fine ? 30 : 10); for (const e of [-1, 1]) s.ball(Math.sin(2.05) * r * e, y - Math.cos(2.05) * r, 0, 0.05 + thick * 0.2, fine ? 8 : 5); };
  TALL.forEach(([x, z], i) => s.put(x, 0, z, Math.atan2(x, z) + 0.35, () => {
    post(4.05, 0.2); cradle(5.35, 1.25, 0.17);
    world(s, 0, 5.35, 0, 0.98, i ? [[NIGHT, 1.2], [GILT, 0.16], [NIGHT, 1], [IVORY, 0.4], [NIGHT, 1], [GILT, 0.16], [NIGHT, 1.2]] : [[TEAL, 1.4], [GILT, 0.16], [TEAL, 0.8], [IVORY, 0.5], [TEAL, 0.8], [GILT, 0.16], [TEAL, 1.4]], fine, 0.3);
    s.coat(BRASS).tube([[0, 4, 0], [0, 6.75, 0]], 0.035, 5); s.ball(0, 6.78, 0, 0.09, 8);
    if (fine) for (let k = 0; k < 20; k++) { const a = k * 2.4, u = ((k + 0.5) / 20) * 2 - 1, q = Math.sqrt(1 - u * u); s.coat(GILT).bead(Math.sin(a) * q * 0.98, 5.35 + u * 0.98, Math.cos(a) * q * 0.98, k % 3 ? 0.03 : 0.05, [Math.sin(a) * q, u, Math.cos(a) * q]); }
  }));
  for (const [x, z] of LAMPS) s.put(x, 0, z, Math.atan2(x, z), () => {
    post(3.7, 0.12); cradle(4.32, 0.5, 0.06);
    s.coat({ c: "#f6ecd2", rough: 0.35, grime: 0.05 }).ball(0, 4.32, 0, 0.36, n); s.coat(TEAL).turn([[0.24, 4.6], [0.3, 4.63], [0.16, 4.76], [0, 4.86]], [0, 0, 0], n); s.coat(BRASS).ball(0, 4.9, 0, 0.06, 6);
  });
});
