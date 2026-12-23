import { add, M, type Kit, type Q } from "./kit";
import type { V } from "./path";
import { BOX, digit } from "./print";

export const CAR = { step: 3.95, rows: [-1.1, 0, 1.1], seat: 0.37, hip: 0.47, floor: 0.2, half: 0.78, eye: 1.17 };
export const HINGE: V = [0, 0.3, -0.62], BAR: V = [0, 0.79, -0.5];
const SHELL = { c: "#0d0f16", rough: 0.16 }, SILVER = { c: "#c9ccd6", rough: 0.2, mode: M.rail }, WHITE = { c: "#e6e7ec", rough: 0.3 }, PAD = { c: "#1b1d24", rough: 0.62 }, BLUE = { c: "#1d3f9e", rough: 0.25 };
const half = (z: number) => (z < -1.75 ? 0.78 * Math.sqrt(Math.max(0, 1 - ((-1.75 - z) / 1.32) ** 2)) : z > 1.7 ? 0.78 - (z - 1.7) * 0.35 : 0.78);

const hull = (k: Kit, lead: boolean) => {
  const zs = lead ? [-3.05, -2.98, -2.82, -2.55, -2.2, -1.75, -1.2, -0.4, 0.4, 1.2, 1.7, 1.86] : [-1.86, -1.7, -1.2, -0.4, 0.4, 1.2, 1.7, 1.86], wide = (z: number) => (lead || z > -1.6 ? half(z) : 0.78 - (-1.7 - z > 0 ? (-1.7 - z) * 0.35 : 0));
  const top = (z: number) => (z < -1.75 ? 0.72 - 0.3 * ((-1.75 - z) / 1.3) ** 1.7 : 0.66 + 0.05 * Math.cos(z * 5.71)), low = (z: number) => (z < -1.75 ? -0.06 + 0.3 * ((-1.75 - z) / 1.3) ** 2 : -0.06);
  const sec = (z: number, e: number): [Q, { c: string; rough: number; mode?: number; glow?: number }][] => { const w = wide(z), [t, l] = [top(z), low(z)], h = t - l; return [[[e * w * 0.72, l], SHELL], [[e * w * 0.96, l + h * 0.2], SHELL], [[e * w, l + h * 0.42], SHELL], [[e * w * 1.0, l + h * 0.5], { ...WHITE }], [[e * w * 0.995, l + h * 0.6], { c: "#ff5a24", rough: 0.4, glow: 0.35 }], [[e * w * 0.985, l + h * 0.64], BLUE], [[e * w * 0.94, l + h * 0.92], BLUE], [[e * w * 0.88, t], SILVER]]; };
  for (const e of [-1, 1]) for (let i = 1; i < zs.length; i++) {
    const [a, b] = [sec(zs[i - 1], e), sec(zs[i], e)], n = (z: number, j: number): V => { const s = sec(z, e), p = s[Math.max(0, j - 1)][0], q = s[Math.min(s.length - 1, j + 1)][0], w = (wide(z + 0.04) - wide(z - 0.04)) / 0.08, l = Math.hypot(q[1] - p[1], q[0] - p[0]) || 1; const v: V = [((q[1] - p[1]) / l) * e, (-(q[0] - p[0]) / l) * e, -w]; const m = Math.hypot(...v) || 1; return [v[0] / m, v[1] / m, v[2] / m]; };
    for (let j = 1; j < a.length; j++) { k.use(a[j][1]); const p = (s: typeof a, q: number, z: number): V => [s[q][0][0], s[q][0][1], z]; k.quad(p(a, j - 1, zs[i - 1]), p(b, j - 1, zs[i]), p(b, j, zs[i]), p(a, j, zs[i - 1]), { ns: [n(zs[i - 1], j - 1), n(zs[i], j - 1), n(zs[i], j), n(zs[i - 1], j)] }); }
    k.use(SHELL); k.quad([-wide(zs[i - 1]) * 0.72, low(zs[i - 1]), zs[i - 1]], [wide(zs[i - 1]) * 0.72, low(zs[i - 1]), zs[i - 1]], [wide(zs[i]) * 0.72, low(zs[i]), zs[i]], [-wide(zs[i]) * 0.72, low(zs[i]), zs[i]]);
    const [z0, z1] = [zs[i - 1], zs[i]];
    if (z1 <= -1.7) for (const f of [0, 1, 2, 3, 4, 5, 6, 7]) { const s = (z: number, u: number): V => { const w = wide(z) * 0.88; return [e * w * u, top(z) + 0.11 * (1 - u * u) * Math.min(1, w / 0.4), z]; }; k.use(f === 0 ? { c: "#ff5a24", rough: 0.35, glow: 0.12 } : f === 2 ? WHITE : f === 1 || f > 5 ? BLUE : SHELL); k.quad(s(z0, f / 8), s(z1, f / 8), s(z1, (f + 1) / 8), s(z0, (f + 1) / 8), { eye: [0, 5, -1.5] }); }
    if (z0 >= -1.76 && z1 <= 1.72) { k.use(PAD); k.quad([e * 0.66, 0.2, z0], [e * 0.66, 0.2, z1], [e * 0.66, top(z1), z1], [e * 0.66, top(z0), z0], { eye: [0, 0.5, 0] }); k.use(SILVER); k.quad([e * 0.66, top(z0), z0], [e * 0.66, top(z1), z1], [e * 0.6864, top(z1), z1], [e * 0.6864, top(z0), z0], { eye: [0, 5, 0] }); }
  }
  k.use({ c: "#15161b", rough: 0.8 }); k.quad([-0.66, 0.2, -1.75], [0.66, 0.2, -1.75], [0.66, 0.2, 1.7], [-0.66, 0.2, 1.7], { eye: [0, 5, 0] });
  k.use(SHELL); for (const [z, s] of [[-1.74, 1], [1.7, -1]]) k.quad([-0.69, 0.2, z], [0.69, 0.2, z], [0.69, z < 0 ? 0.76 : 0.66, z], [-0.69, z < 0 ? 0.76 : 0.66, z], { eye: [0, 0.5, z + s] });
  if (lead) { k.use(PAD); k.pipe([[-0.7, 0.79, -1.73], [-0.35, 0.86, -1.75], [0, 0.875, -1.755], [0.35, 0.86, -1.75], [0.7, 0.79, -1.73]], 0.045, 10); k.use(SILVER); k.pipe([[-0.55, 0.62, -1.62], [0.55, 0.62, -1.62]], 0.018, 8); for (const x of [-0.55, 0.55]) k.bar([x, 0.62, -1.62], [x, 0.62, -1.73], 0.03); k.use({ c: "#5f86ff", glow: 1.2 }); k.box(-0.3, 0.3, 0.735, 0.745, -1.732, -1.722); }
  k.use(SHELL); k.quad([-0.7, -0.05, 1.86], [0.7, -0.05, 1.86], [0.64, 0.66, 1.86], [-0.64, 0.66, 1.86], { eye: [0, 0.3, 9] }); k.quad([-0.69, 0.66, 1.7], [0.69, 0.66, 1.7], [0.64, 0.66, 1.86], [-0.64, 0.66, 1.86], { eye: [0, 5, 0] });
  if (!lead) { k.quad([-0.7, -0.05, -1.86], [0.7, -0.05, -1.86], [0.68, 0.7, -1.86], [-0.68, 0.7, -1.86], { eye: [0, 0.3, -9] }); k.quad([-0.68, 0.72, -1.86], [0.68, 0.72, -1.86], [0.69, 0.76, -1.74], [-0.69, 0.76, -1.74], { eye: [0, 5, 0] }); }
  k.use({ c: "#fff", mode: M.print, glow: 0.12 }); for (const e of [-1, 1]) k.card([e * 0.772, 0.51, 0.1], [0, 0, -e], [0, 1, 0], 1.55, 0.155, BOX.name);
  if (lead) { k.use({ c: "#dfe9ff", glow: 2.2 }); for (const e of [-1, 1]) k.quad([e * 0.28, 0.31, -2.985], [e * 0.44, 0.31, -2.9], [e * 0.44, 0.37, -2.9], [e * 0.28, 0.37, -2.985], { eye: [0, 0.3, -9] }); }
  else { k.use({ c: "#ff2a18", glow: 1.6 }); for (const e of [-1, 1]) k.box(e * 0.5 - 0.07, e * 0.5 + 0.07, 0.4, 0.44, 1.862, 1.875); }
  void digit;
};
const ring = (k: Kit, p: V, r: number) => k.put(...p, 0, () => { k.use({ c: "#0a0b0e", rough: 0.8 }); k.turn([[0.001, 0.012], [r * 0.72, 0.004]], [0, 0, 0], 18); k.use(WHITE); k.turn([[r * 0.68, 0], [r * 0.74, 0.026], [r * 0.88, 0.034], [r, 0.022], [r, -0.03]], [0, 0, 0], 22); }, -Math.PI / 2);

const seats = (k: Kit) => {
  for (const z of CAR.rows) {
    for (const e of [-1, 1]) {
      const x = e * CAR.seat * 0.93;
      k.use(PAD); k.pod(x, 0.36, z - 0.02, 0.58, 0.16, 0.5, 0.05);
      k.put(x, 0.74, z + 0.26, 0, () => { k.use(PAD); k.pod(0, 0, 0, 0.56, 0.72, 0.11, 0.04); k.use({ c: "#262934", rough: 0.55 }); for (const q of [-0.19, 0, 0.19]) k.pod(0, q, -0.058, 0.36, 0.16, 0.03, 0.012); k.use({ c: "#0e0f14", rough: 0.3 }); k.pod(0, 0.52, 0.01, 0.6, 0.27, 0.1, 0.05); for (const s of [-1, 1]) { k.put(s * 0.215, 0.52, -0.06, s * -0.42, () => ring(k, [0, 0, 0], 0.105)); } k.use({ c: "#2a2d36", rough: 0.5 }); k.pod(0, 0.52, -0.05, 0.2, 0.2, 0.04, 0.03); k.use({ c: "#3e414c", rough: 0.35, mode: M.brushed }); k.box(-0.25, 0.25, 0.4, 0.62, 0.058, 0.066); k.use({ c: "#ff8a3a", glow: 0.7 }); k.box(-0.2, 0.2, 0.355, 0.365, 0.06, 0.068); }, 0.16);
    }
    k.use({ c: "#24262e", rough: 0.4 }); k.box(-0.05, 0.05, 0.2, 0.5, z - 0.68, z + 0.2);
  }
};
export const car = (lead: boolean) => (k: Kit) => { k.cell = 9; hull(k, lead); seats(k); };
export const lap = (k: Kit) => {
  k.cell = 9; const w = 0.6, at = (y: number, z: number): V => [0, y, z], top = add(BAR, HINGE, -1);
  k.use(SILVER); for (const e of [-1, 1]) k.pipe([at(0, 0), at(top[1] * 0.55, top[2] - 0.13), at(top[1] * 0.9, top[2] - 0.03), at(top[1], top[2])].map((p): V => [e * 0.33, p[1], p[2]]), 0.017, 8);
  k.use({ c: "#17181d", rough: 0.5 }); k.pipe([[-w, top[1], top[2]], [w, top[1], top[2]]], 0.027, 10); k.use({ c: "#c9a24a", rough: 0.4 }); for (const e of [-1, 0, 1]) k.pipe([[e * (w - 0.02) - 0.02, top[1], top[2]], [e * (w - 0.02) + 0.02, top[1], top[2]]], 0.029, 10);
};
