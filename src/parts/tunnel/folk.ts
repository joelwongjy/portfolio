import type { V } from "../dome/soup";
import { chance, turned, type Q, type Zone } from "./bake";

const SKIN = ["#c99677", "#8a5a41", "#e0b08f", "#5d3a2a", "#b57f5d"], CLOTH = ["#c8483b", "#31567f", "#d9b04a", "#5b7f52", "#d8d3c6", "#7a4a6d", "#2f7f86", "#c77a3f", "#394150"], HAIR = ["#231a15", "#4d3320", "#8a6a42", "#15120f", "#6f6a65"];
const pick = (list: string[], n: number) => list[Math.floor(chance(n) * list.length)];
export const person = (k: Zone, p: V, turn: number, id: number, low: boolean, sit = false) => {
  const h = 0.92 + chance(id) * 0.14, f = turned(p, turn), sides = low ? 6 : 9, g = (x: number, y: number, z: number) => f(x * h, y * h, z * h);
  const body = (x: number, z: number, rows: Q[], flat = 1, y0 = 0, lean = 0) => k.lathe((r, a, y) => g(x + Math.cos(a) * r, y0 + y, z + Math.sin(a) * r * flat + lean * y), rows, sides), drop = sit ? 0.42 : 0, step = (chance(id + 3) - 0.5) * 0.22;
  k.use({ c: pick(CLOTH, id + 11), rough: 0.9 });
  for (const s of [-1, 1]) { if (sit) { k.pipe([g(s * 0.09, 0.47, 0), g(s * 0.1, 0.47, 0.42), g(s * 0.1, 0.06, 0.46)], 0.075 * h, 6); } else body(s * 0.085, 0, [[0.055, 0.05], [0.062, 0.3], [0.075, 0.5], [0.09, 0.85]], 1, 0, 0); void step; }
  k.use({ c: "#2a2725", rough: 0.8 }); for (const s of [-1, 1]) k.box(f, (s * 0.09 - 0.045) * h, (s * 0.09 + 0.045) * h, 0, 0.07, (sit ? 0.38 : -0.1) * h, (sit ? 0.62 : 0.15) * h);
  k.use({ c: pick(CLOTH, id), rough: 0.9 }); body(0, 0, [[0.14, 0.8], [0.155, 0.9], [0.15, 1.05], [0.185, 1.25], [0.19, 1.36], [0.12, 1.44], [0.05, 1.47]], 0.66, -drop);
  for (const s of [-1, 1]) { const up = chance(id + s) > 0.6; k.pipe([g(s * 0.2, 1.38 - drop, 0), g(s * 0.25, 1.1 - drop, 0.02), up ? g(s * 0.17, 1.16 - drop, 0.27) : g(s * 0.23, 0.86 - drop, 0.1)], 0.045 * h, 5); }
  k.use({ c: pick(SKIN, id + 5), rough: 0.8 }); body(0, 0.01, [[0.05, 1.44], [0.05, 1.5], [0.082, 1.56], [0.092, 1.63], [0.07, 1.71], [0.01, 1.745]], 1.1, -drop);
  k.use({ c: pick(HAIR, id + 8), rough: 0.95 }); const long = chance(id + 2) > 0.55; body(0, -0.018, [[long ? 0.105 : 0.085, long ? 1.46 : 1.6], [0.1, 1.64], [0.085, 1.72], [0.01, 1.77]], 1.08, -drop);
};
export const bench = (k: Zone, p: V, turn: number, wide: number, c: string) => { const f = turned(p, turn); k.use({ c, rough: 0.45 }); for (const z of [-0.18, 0, 0.18]) k.box(f, -wide / 2, wide / 2, 0.42, 0.46, z - 0.075, z + 0.075); for (const y of [0.62, 0.8]) k.box(f, -wide / 2, wide / 2, y, y + 0.12, -0.32, -0.28); k.use({ c: "#73767b", rough: 0.35 }); for (const x of [-wide / 2 + 0.15, wide / 2 - 0.15]) { k.pipe([f(x, 0, 0.2), f(x, 0.42, 0.18)], 0.025, 5); k.pipe([f(x, 0, -0.22), f(x, 0.42, -0.2), f(x, 0.95, -0.31)], 0.025, 5); } };
export const pendant = (k: Zone, p: V, top: number, c: V, reach: number, tone = "#ffe2b4") => { k.use({ c: "#2f3238", rough: 0.6 }); k.pipe([[p[0], top, p[2]], [p[0], p[1] + 0.3, p[2]]], 0.015, 4); k.use({ c: "#c9c5ba", rough: 0.5 }); k.lathe((r, a, h) => [p[0] + Math.cos(a) * r, p[1] + h, p[2] + Math.sin(a) * r], [[0.36, 0], [0.3, 0.1], [0.12, 0.24], [0.05, 0.32]], 12); k.use({ c: tone, rough: 0.6, glow: 2.2 }); k.lathe((r, a, h) => [p[0] + Math.cos(a) * r, p[1] + h, p[2] + Math.sin(a) * r], [[0.001, 0.02], [0.24, 0.03]], 12); k.lamp([p[0], p[1] - 0.15, p[2]], c, reach); };
export const rail = (k: Zone, line: Q[], y: number, c = "#b8bcc2") => { k.use({ c, rough: 0.25 }); for (const h of [0.5, 0.95]) k.pipe(line.map(([x, z]) => [x, y + h, z] as V), 0.024, 5); for (const [x, z] of line) k.pipe([[x, y, z], [x, y + 0.97, z]], 0.026, 5); };
export const room = (k: Zone, box: [number, number, number, number, number, number], wall: string, ground: string, roof: string, open: number[] = [], starts: Q = [box[4], box[4]], cell = 1.5) => {
  const [x0, x1, y0, y1, z0, z1] = box, eye: V = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], n = (a: number, b: number) => Math.max(1, Math.round((b - a) / cell));
  const side = (o: V, u: V, v: V, a: number, b: number, mode: number, c: string) => { k.use({ c, rough: mode === 6 ? 0.35 : 0.8, mode }); const p = (i: number, j: number): V => [0, 1, 2].map((m) => o[m] + (u[m] * i) / a + (v[m] * j) / b) as V, [lu, lv] = [Math.hypot(...u), Math.hypot(...v)]; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) k.toward(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), eye, [[(i * lu) / a, (j * lv) / b], [((i + 1) * lu) / a, (j * lv) / b], [((i + 1) * lu) / a, ((j + 1) * lv) / b], [(i * lu) / a, ((j + 1) * lv) / b]]); };
  const [w, h, d] = [x1 - x0, y1 - y0, z1 - z0];
  side([x0, y0, z0], [w, 0, 0], [0, 0, d], n(x0, x1), n(z0, z1), 6, ground); side([x0, y1, z0], [w, 0, 0], [0, 0, d], n(x0, x1), n(z0, z1), 0, roof);
  if (!open.includes(0)) side([x0, y0, starts[0]], [0, 0, z1 - starts[0]], [0, h, 0], n(starts[0], z1), n(y0, y1), 1, wall); if (!open.includes(1)) side([x1, y0, starts[1]], [0, 0, z1 - starts[1]], [0, h, 0], n(starts[1], z1), n(y0, y1), 1, wall);
  if (!open.includes(2)) side([x0, y0, z0], [w, 0, 0], [0, h, 0], n(x0, x1), n(y0, y1), 1, wall); if (!open.includes(3)) side([x0, y0, z1], [w, 0, 0], [0, h, 0], n(x0, x1), n(y0, y1), 1, wall);
};
