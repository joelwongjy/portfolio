import { HIDE, PRINT, type Shape } from "../orbit/kit";
import { BLACK, BRASS, CREAM, truck, WOOD } from "./engine";
import { CAR_DOOR, CAR_LONG, FLOOR } from "./plan";
import type { Print } from "./print";

export const WIDE = 1.04, ROWS = [-2.95, -1.95, -0.95, 0.95, 1.95, 2.95], BENCH = { x0: -0.96, x1: 0.24, y: FLOOR + 0.43 };
const L = CAR_LONG / 2, F = FLOOR, TOP = 2.78;
export const car = (s: Shape, print: Print, body: string, trim: string) => {
  const side = { c: body, rough: 0.38, grime: 0.25 };
  s.coat(BLACK).box(0, 0.5, 0, 1.7, 0.12, CAR_LONG - 0.2, 0.01); truck(s, -2.5); truck(s, 2.5); s.box(0, 0.46, 0, 0.1, 0.1, CAR_LONG + 0.5);
  s.coat({ ...WOOD, c: "#6a4a30", grime: 0.5 }); for (let i = 0; i < 12; i++) s.box(-WIDE + 0.088 + i * 0.1733, F - 0.03, 0, 0.168, 0.06, CAR_LONG, 0.004);
  const wall = (x: number, z0: number, z1: number) => {
    const m = (z0 + z1) / 2, l = z1 - z0;
    s.coat(side).box(x, F + 0.36, m, 0.05, 0.62, l, 0.008); s.coat({ c: trim, rough: 0.5, grime: 0.25 }).box(x, F + 0.7, m, 0.1, 0.06, l + 0.04, 0.012); s.box(x, F + 0.06, m, 0.075, 0.09, l, 0.008);
    const n = Math.max(1, Math.round(l / 0.75)); for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const z = z0 + ((i + 0.5) * l) / n, w = l / n - 0.16; for (const y of [F + 0.16, F + 0.6]) s.coat(BRASS).box(x + e * 0.027, y, z, 0.008, 0.012, w); for (const k of [-1, 1]) s.box(x + e * 0.027, F + 0.38, z + (k * w) / 2, 0.008, 0.45, 0.012); }
  };
  wall(-WIDE, -L, L); wall(WIDE, -L, -CAR_DOOR); wall(WIDE, CAR_DOOR, L);
  for (const e of [-1, 1]) s.put(0, 0, e * L, Math.PI / 2, () => wall(0, -WIDE, WIDE));
  const posts = [-L + 0.03, -2.45, -1.45, -CAR_DOOR, CAR_DOOR, 1.45, 2.45, L - 0.03];
  for (const e of [-1, 1]) for (const z of posts) { s.coat(CREAM).box(e * WIDE, (F + 0.7 + TOP) / 2, z, 0.06, TOP - F - 0.7, 0.06, 0.008); for (const k of [-1, 1]) if (Math.abs(z + k * 0.25) < L) s.bar([e * WIDE, TOP - 0.3, z], [e * WIDE, TOP - 0.04, z + k * 0.24], 0.03, 0.035); }
  for (const e of [-1, 1]) { s.coat(CREAM).box(e * WIDE, TOP, 0, 0.07, 0.12, CAR_LONG + 0.1, 0.01); s.coat({ c: "#b22c22", rough: 0.8, kind: PRINT, grime: 0.2 }); for (let i = 0; i < 6; i++) s.print(print.at.stripe, [e * (WIDE + 0.2), TOP - 0.06, -L + 0.63 + i * 1.268], 1.268, 0.2, (e * Math.PI) / 2); }
  const u = Array.from({ length: 13 }, (_, i) => i / 6 - 1), v = [-L - 0.2, -L / 2, 0, L / 2, L + 0.2];
  s.coat({ c: "#ece2c6", rough: 0.7, grime: 0.4 }).sheet(u, v, (a, z) => [a * (WIDE + 0.2), TOP + 0.05 + 0.26 * (1 - a * a), z], { flip: true });
  s.coat({ c: "#b4925f", rough: 0.6, grime: 0.2 }).sheet(u, v, (a, z) => [a * (WIDE + 0.19), TOP + 0.02 + 0.26 * (1 - a * a), z]);
  s.coat(WOOD); for (let z = -L + 0.1; z < L; z += 1.06) for (let i = 0; i < 6; i++) { const y = (a: number) => TOP + 0.26 * (1 - a * a), [a, b] = [i / 3 - 1, (i + 1) / 3 - 1]; s.bar([a * WIDE, y(a), z], [b * WIDE, y(b), z], 0.04, 0.05); }
  for (const z of ROWS) {
    const m = (BENCH.x0 + BENCH.x1) / 2, w = BENCH.x1 - BENCH.x0;
    s.coat(WOOD); for (let i = 0; i < 5; i++) s.box(m, BENCH.y, z - 0.2 + i * 0.09, w, 0.028, 0.08, 0.005);
    for (let i = 0; i < 5; i++) s.put(m, BENCH.y + 0.1 + i * 0.095, z + 0.25 + i * 0.02, 0, () => s.box(0, 0, 0, w, 0.082, 0.024, 0.005), 0.2);
    s.coat(BLACK); for (const x of [BENCH.x0 + 0.05, BENCH.x1 - 0.03]) { s.box(x, F + 0.21, z - 0.17, 0.035, 0.42, 0.035); s.box(x, F + 0.21, z + 0.18, 0.035, 0.42, 0.035); s.bar([x, BENCH.y, z + 0.2], [x, BENCH.y + 0.54, z + 0.35], 0.03, 0.04); s.tube([[x, BENCH.y + 0.22, z + 0.24], [x, BENCH.y + 0.24, z], [x, BENCH.y + 0.13, z - 0.19], [x, BENCH.y, z - 0.18]], 0.014, 6); }
  }
  s.coat({ c: "#3a2416", kind: HIDE, rough: 0.7 }); for (const e of [-1, 1]) s.box(WIDE - 0.06, F + 1.55, e * CAR_DOOR, 0.02, 0.3, 0.05, 0.005);
};
export const chain = (s: Shape) => { for (const y of [0.42, 0.78]) s.coat(BRASS).tube([[0, y, -CAR_DOOR], [0, y - 0.07, 0], [0, y, CAR_DOOR]], 0.013, 6); };
