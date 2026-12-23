import * as T from "three";

import type { P } from "../../core/plan";
import type { Solid } from "../../core/types";
import { Soup, range, type V } from "../moat/kit";
import { GLOW, METAL, STEEL, WET } from "../stations/mats";

export const FLOOR = 0.55, HALF = 1.24, DOOR: P = [-0.95, 0.15], WHEEL: V = [-0.12, FLOOR + 1.06, -2.72], LEVER: V = [0.42, FLOOR + 0.96, -2.62], TILT = 0.32, RING = 0.33;
const L = 4.35, plain = { uv: () => [0.02, 0.02] as P };
const half = (z: number) => { const f = z / L; return HALF * (f < 0 ? Math.sqrt(Math.max(0, 1 - Math.max(0, (-f - 0.42) / 0.58) ** 2.3)) : 1 - 0.2 * Math.max(0, (f - 0.6) / 0.4) ** 2); };
const rim = (z: number) => FLOOR + 0.62 + 0.42 * Math.max(0, -z / L - 0.45) ** 1.6 + 0.12 * Math.max(0, z / L - 0.5);
const zs = [-4.35, -4.3, -4.15, -3.9, -3.5, -3, -2.4, -1.6, DOOR[0], DOOR[1], 1, 2, 3, 3.8, 4.35];

export const COLOURS = [
  { hull: "#e8e1cd", trim: "#7d2a20", cloth: "#a33a2c", pale: "#e9e0c8" }, { hull: "#e2ddc9", trim: "#23493a", cloth: "#2f5f48", pale: "#e6dfc6" }, { hull: "#dfd8c4", trim: "#274a66", cloth: "#c08a35", pale: "#ece4cc" },
];
export const buildBoat = (c: (typeof COLOURS)[number]) => {
  const k = new Soup(), WOOD = "#6f4a2a", DARK = "#5a3a20", BRASS = "#86673a";
  for (const e of [-1, 1]) {
    const skin = (v: number, z: number): V => { const top = rim(z), y = [-0.35, 0, 0.3, FLOOR + 0.25, top - 0.09, top][v], w = [0.62, 0.86, 0.96, 1, 1, 1.01][v]; return [e * half(z) * w, y, z - (z < -3.9 ? (v / 5) * 0.22 : 0)]; };
    const runs = e > 0 ? [zs.slice(0, 9), zs.slice(9)] : [zs];
    for (const run of runs) k.paint({ c: c.hull, kind: METAL, rough: 0.55, vary: 0 }).sheet(run, [0, 1, 2, 3, 4], (z, v) => skin(v, z), { ...plain, tint: (_, v) => (v < 2 ? c.trim : c.hull) });
    if (e > 0) k.sheet([DOOR[0], DOOR[1]], [0, 1, 2], (z, v) => (v === 2 ? [half(z), FLOOR - 0.02, z] : skin(v, z)), { ...plain, tint: () => c.trim });
    for (const run of runs) for (let i = 1; i < run.length; i++) {
      const a = skin(5, run[i - 1]), b = skin(5, run[i]);
      k.paint({ c: WOOD, kind: METAL, rough: 0.4, vary: 0.05 }).bar(a, b, 0.13, 0.05);
      k.paint({ c: c.trim, kind: METAL, rough: 0.5, vary: 0 }).bar([a[0] + e * 0.012, a[1] - 0.26, a[2]], [b[0] + e * 0.012, b[1] - 0.26, b[2]], 0.035, 0.06);
      k.paint({ c: "#5c3c22", kind: METAL, rough: 0.6, vary: 0.08 }).sheet([run[i - 1], run[i]], [0, 1, 2, 3], (z, v) => [e * (half(z) * 0.985 - 0.04), FLOOR + (rim(z) - FLOOR) * (v / 3), z], plain);
    }
    for (const z of e > 0 ? DOOR : []) k.paint({ c: WOOD, kind: METAL, rough: 0.4 }).box(half(z) - 0.02, FLOOR + 0.3, z, 0.12, 0.66, 0.08);
  }
  k.paint({ c: c.hull, kind: METAL, rough: 0.55, vary: 0 }).sheet([-1, 0, 1], [0, 1, 2, 3, 4], (u, v) => { const top = rim(L), y = [-0.35, 0, 0.3, 0.8, top][v], w = [0.62, 0.86, 0.96, 1, 1][v]; return [u * half(L) * w, y, L - (1 - Math.abs(u)) * -0.1]; }, plain);
  const planks = 12;
  for (let i = 0; i < planks; i++) { const x = -1.15 + ((i + 0.5) * 2.3) / planks; let far = -4.1; while (half(far) < Math.abs(x) + 0.08) far += 0.08; k.paint({ c: ["#8f7350", "#836845", "#997d59"][i % 3], kind: WET, rough: 0.7, vary: 0.14 }).box(x, FLOOR - 0.02, (far + 4.3) / 2, 2.3 / planks - 0.008, 0.04, 4.3 - far); }
  k.paint({ c: "#2c2016", kind: METAL }).box(0, FLOOR - 0.06, 0.1, 2.2, 0.03, 7.6);
  k.paint({ c: WOOD, kind: METAL, rough: 0.45 }).sheet([-4.32, -4.1, -3.8, -3.45], [-1, 0, 1], (z, u) => [u * half(z) * 0.98, rim(z) - 0.02 + (1 - Math.abs(u)) * 0.05, z - 0.1], plain);

  const bench = (x: number, z0: number, z1: number, face: number) => {
    const n = Math.round((z1 - z0) / 0.95), m = (z0 + z1) / 2, l = z1 - z0;
    for (let i = 0; i < 4; i++) k.paint({ c: ["#9a6a3a", "#8c5e32"][i % 2], kind: METAL, rough: 0.42, vary: 0.1 }).box(x + face * (i * 0.1 - 0.15), FLOOR + 0.44, m, 0.09, 0.035, l, 0.004);
    for (let i = 0; i <= n; i++) { const z = z0 + 0.06 + ((l - 0.12) * i) / n; k.paint({ c: DARK, kind: METAL }).box(x, FLOOR + 0.21, z, 0.34, 0.42, 0.05); }
    k.paint({ c: DARK, kind: METAL }).box(x - face * 0.17, FLOOR + 0.22, m, 0.02, 0.4, l);
  };
  bench(-0.98, -1.6, 3.9, 1); bench(0.98, 0.35, 3.9, -1); bench(0.98, -2.0, DOOR[0] - 0.1, -1);

  const box: V = [0, FLOOR, 1.75];
  k.paint({ c: "#5b3a22", kind: METAL, rough: 0.6 }).box(0, FLOOR + 0.24, 1.75, 0.72, 0.48, 1.7, 0.02);
  k.put(...box, 0, () => {
    k.paint({ c: "#2b2a2a", kind: METAL, rough: 0.6 }).turn([[0.36, 0.48], [0.36, 0.58], [0.31, 0.6]], [0, 0, -0.2], 20);
    k.paint({ c: BRASS, kind: STEEL, rough: 0.24, vary: 0 }).turn([[0.29, 0.6], [0.29, 1.28], [0.27, 1.36], [0.18, 1.46], [0.1, 1.5]], [0, 0, -0.2], 24);
    for (const y of [0.66, 0.96, 1.26]) k.paint({ c: "#6f5426", kind: STEEL, rough: 0.35, vary: 0 }).turn([[0.292, y - 0.025], [0.306, y - 0.02], [0.306, y + 0.02], [0.292, y + 0.025]], [0, 0, -0.2], 24);
    k.paint({ c: "#26241f", kind: METAL, rough: 0.55 }).turn([[0.1, 1.48], [0.09, 1.55], [0.09, 2.75], [0.15, 2.95], [0.15, 3.0], [0.1, 3.0]], [0, 0, -0.2], 14);
    k.paint({ c: "#1e1c1a", kind: METAL }).box(0, 0.76, -0.49, 0.24, 0.2, 0.03, 0.008); k.paint({ c: "#ff8a30", kind: GLOW }).box(0, 0.74, -0.508, 0.14, 0.05, 0.006);
    k.paint({ c: BRASS, kind: STEEL, rough: 0.3 }).tube([[0.27, 0.8, -0.2], [0.42, 0.85, -0.05], [0.42, 1.3, 0.1], [0.2, 1.42, 0.1]], 0.022, 7);
    for (const [x, y] of [[-0.12, 1.12], [0.12, 1.12]]) { k.put(x, y, -0.475, 0, () => { k.paint({ c: BRASS, kind: STEEL, rough: 0.25 }).turn([[0, 0], [0.066, 0], [0.066, 0.03], [0.055, 0.034]], [0, 0, 0], 16); k.paint({ c: "#efe9d6", kind: METAL, rough: 0.4 }).turn([[0.055, 0.03], [0, 0.031]], [0, 0, 0], 16); k.paint({ c: "#1a1a1a", kind: METAL }).box(0.012, 0.035, 0.012, 0.006, 0.003, 0.05); }, -Math.PI / 2 + Math.PI); }
    k.paint({ c: "#3a3835", kind: METAL, rough: 0.5 }).turn([[0, 0.5], [0.22, 0.5], [0.22, 0.98], [0.2, 1.0], [0, 1.0]], [0, 0, 0.45], 18);
    k.paint({ c: BRASS, kind: STEEL, rough: 0.28 }).tube([[0, 1.0, 0.45], [0, 1.16, 0.45], [0, 1.2, 0.2], [0, 1.2, 0.05]], 0.028, 8);
  });

  const posts: [number, number][] = [-3.15, -1.15, 1.2, 3.95].flatMap((z) => [[-1, z], [1, z]] as [number, number][]), roof = 2.78;
  for (const [e, z] of posts) k.paint({ c: BRASS, kind: STEEL, rough: 0.3, vary: 0.04 }).tube([[e * (half(z) - 0.05), rim(z), z], [e * (half(z) - 0.05), roof, z]], 0.021, 8);
  const rib = (u: number) => roof + 0.34 * (1 - u * u), wide = 1.42, z0 = -3.5, z1 = 4.35, stripes = 26, long = (z1 - z0) / stripes;
  for (const e of [-1, 1]) k.paint({ c: WOOD, kind: METAL }).bar([e * 1.2, roof - 0.02, z0 + 0.1], [e * 1.2, roof - 0.02, z1 - 0.1], 0.05, 0.06);
  for (let i = 0; i < 9; i++) { const z = z0 + 0.1 + (i * (z1 - z0 - 0.2)) / 8; k.paint({ c: WOOD, kind: METAL, rough: 0.5 }); for (let j = 0; j < 8; j++) { const a = -1 + j / 4, b = a + 0.25; k.bar([a * 1.3, rib(a) - 0.05, z], [b * 1.3, rib(b) - 0.05, z], 0.035, 0.04); } }
  for (let i = 0; i < stripes; i++) {
    const a = z0 + i * long, b = a + long, dye = i % 2 ? c.pale : c.cloth;
    k.paint({ c: dye, kind: WET, rough: 0.95, vary: 0.06 }).sheet([a, b], range(10, -1, 1), (z, u) => [u * wide, rib(u) - 0.03 * Math.sin(((z - z0) / (z1 - z0)) * 25.13) ** 2 * (1 - u * u), z], { ...plain, flip: true });
    for (const e of [-1, 1]) k.sheet([0, 0.25, 0.5, 0.75, 1], [0, 1], (f, v) => [e * (wide + v * 0.03), roof - v * (0.13 + 0.09 * Math.sin(f * Math.PI)), a + long * f], plain);
  }
  for (const z of [z0, z1]) for (let i = 0; i < 10; i++) { const a = -1 + i / 5, dye = i % 2 ? c.pale : c.cloth; k.paint({ c: dye, kind: WET, rough: 0.95, vary: 0.06 }).sheet([0, 0.25, 0.5, 0.75, 1], [0, 1], (f, v) => { const u = a + f / 5; return [u * wide, rib(u) - v * (0.13 + 0.09 * Math.sin(f * Math.PI)), z + (z < 0 ? -0.02 : 0.02) * v]; }, plain); }

  k.paint({ c: "#6a4225", kind: METAL, rough: 0.45 }).box(-0.12, FLOOR + 0.52, -2.92, 0.2, 1.04, 0.2, 0.012);
  k.box(0.42, FLOOR + 0.44, -2.62, 0.16, 0.88, 0.16, 0.012);
  k.paint({ c: BRASS, kind: STEEL, rough: 0.28 }).box(0.42, FLOOR + 0.9, -2.62, 0.09, 0.05, 0.3, 0.01);
  for (const e of [-1, 1]) k.put(0.42 + e * 0.035, FLOOR + 0.93, -2.62, 0, () => k.sheet(range(10, 0.35, Math.PI - 0.35), [0.1, 0.17], (a, r) => [0, Math.sin(a) * r, Math.cos(a) * r], plain));
  k.paint({ c: "#b9a98a", kind: WET, rough: 0.95 }); for (let i = 0; i < 4; i++) k.tube(range(12).map((f): V => [0.55 + Math.cos(f * 6.283) * (0.12 + i * 0.012), rim(-3.7) + 0.04 + i * 0.02, -3.62 + Math.sin(f * 6.283) * (0.12 + i * 0.012)]), 0.012, 5, 14);
  k.paint({ c: BRASS, kind: STEEL, rough: 0.25 }).turn([[0, 0], [0.09, 0.02], [0.1, 0.12], [0.07, 0.2], [0.02, 0.24], [0.02, 0.28]], [-0.55, rim(-3.4) + 0.35, -3.25], 14);
  k.paint({ c: "#f3e2ae", kind: METAL, rough: 0.2 }).box(-0.55, rim(-3.4) + 0.43, -3.35, 0.1, 0.1, 0.02, 0.01);
  k.paint({ c: DARK, kind: METAL }).box(-0.55, rim(-3.4) + 0.17, -3.25, 0.06, 0.36, 0.06);
  k.paint({ c: DARK, kind: METAL, rough: 0.6 }).box(0, 0.25, 4.5, 0.05, 1.3, 0.34);
  return k.geometry();
};
export const buildWheel = () => {
  const k = new Soup(), WOOD = "#7a4a26";
  k.paint({ c: WOOD, kind: METAL, rough: 0.32, vary: 0.04 }).tube(range(24).map((f): V => [Math.sin(f * 6.283) * RING, Math.cos(f * 6.283) * RING, 0]), 0.021, 8, 32);
  k.paint({ c: "#86673a", kind: STEEL, rough: 0.25 }).tube(range(24).map((f): V => [Math.sin(f * 6.283) * (RING - 0.02), Math.cos(f * 6.283) * (RING - 0.02), 0.018]), 0.006, 5, 32);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283, d = (l: number): V => [Math.sin(a) * l, Math.cos(a) * l, 0]; k.paint({ c: WOOD, kind: METAL, rough: 0.35 }).tube([d(0.05), d(0.14), d(0.22), d(RING), d(RING + 0.05), d(RING + 0.13)], (f) => 0.011 + 0.007 * Math.sin(f * 9), 7, 12); }
  k.put(0, 0, 0, 0, () => { k.paint({ c: WOOD, kind: METAL, rough: 0.35 }).turn([[0.07, -0.03], [0.075, 0], [0.07, 0.03]], [0, 0, 0], 18); k.paint({ c: "#86673a", kind: STEEL, rough: 0.22 }).turn([[0.068, 0.031], [0.03, 0.045], [0, 0.05]], [0, 0, 0], 18); k.turn([[0.03, -0.16], [0.03, 0]], [0, 0, 0], 10); }, Math.PI / 2);
  return k.geometry();
};
export const buildLever = () => {
  const k = new Soup();
  k.paint({ c: "#86673a", kind: STEEL, rough: 0.25, vary: 0 }).tube([[0, 0, 0], [0, 0.24, 0]], 0.0095, 8);
  k.turn([[0, -0.02], [0.03, -0.015], [0.03, 0.015], [0, 0.02]], [0, 0, 0], 12);
  k.paint({ c: "#6a2018", kind: METAL, rough: 0.28, vary: 0 }).turn([[0, 0.22], [0.016, 0.225], [0.023, 0.25], [0.02, 0.28], [0, 0.292]], [0, 0, 0], 14);
  return k.geometry();
};
export const EDGE: P[] = [[-0.62, -3.3], [-1.12, -2.6], [-1.16, 0], [-1.16, 4.1], [1.16, 4.1], [1.16, DOOR[1] + 0.02], [1.34, DOOR[1] + 0.02], [1.34, DOOR[0] - 0.02], [1.16, DOOR[0] - 0.02], [1.12, -2.6], [0.62, -3.3]];
export const WALLS: Solid[] = [
  { a: [-0.76, -1.6], b: [-0.76, 3.9] }, { a: [0.76, 0.38], b: [0.76, 3.9] }, { a: [0.76, -2.0], b: [0.76, -1.07] }, { a: [-1.16, -1.6], b: [-0.76, -1.6] }, { a: [1.16, 0.38], b: [0.76, 0.38] }, { a: [1.16, -1.07], b: [0.76, -1.07] }, { a: [1.12, -2.0], b: [0.76, -2.0] },
  { a: [-0.62, -2.55], b: [0.62, -2.55] }, { a: [-0.36, 0.9], b: [0.36, 0.9] }, { a: [-0.36, 0.9], b: [-0.36, 2.6] }, { a: [0.36, 0.9], b: [0.36, 2.6] },
];
