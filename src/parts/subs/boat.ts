import * as T from "three";

import { Soup, type V } from "../moat/kit";

const PLAIN: [number, number] = [0, 0], TAU = Math.PI * 2, step = T.MathUtils.smoothstep, mix = T.MathUtils.lerp;
const YELLOW = "#f0be08", TEAL = "#1f6f78", RAIL = "#d8d3c2", METAL = 1, STEEL = 2, RUBBER = 5;
const range = (n: number, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
export const PORTS = [-2.7, -1.7, -0.7, 0.3], PORT_Y = -0.4, PORT_R = 0.3, FLOOR = -1.2, DECK = 0.74, HATCH: [number, number] = [1.1, 3.15];
const L = 12;
const size = (v: number) => Math.min(1, Math.sin(Math.min(1, v / 0.2) * (Math.PI / 2)) ** 0.7) * (1 - step(v, 0.62, 1) * 0.6) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.86) / 0.14) ** 2));
const shell = (u: number, z: number): V => { const v = z / L + 0.5, a = u * TAU - Math.PI / 2, s = size(v), c = Math.cos(a), n = Math.sin(a), y = n > 0 ? n ** 0.75 * 0.72 : n * 1.45; return [Math.sign(c) * Math.abs(c) ** 0.8 * 1.12 * s, y * (0.55 + 0.45 * s) + 0.02, z]; };
export const ring = (t: number, k = 1): [number, number] => { const [c, s] = [Math.cos(t * TAU), Math.sin(t * TAU)]; return [Math.sign(c) * Math.abs(c) ** 0.7 * 0.6 * k, -0.75 + Math.sign(s) * Math.abs(s) ** 0.75 * (1.22 - (1 - k) * 0.6)]; };
const POSTS = [0.0, 0.115, 0.2, 0.3, 0.385, 0.5, 0.615, 0.7, 0.8, 0.885];
const SILL_Y = 1.34, HEAD = 1.92;

export const buildHull = (k: Soup, glass: Soup) => {
  const us = [...range(20, 0, 0.4), 0.43, 0.445, 0.46, 0.48, 0.5, 0.52, 0.54, 0.555, 0.57, ...range(20, 0.6, 1)], zs = [-6, -5.86, -5.5, -4.9, -4, -3, -2.05, -1.2, -0.3, 0.6, HATCH[0], 1.6, 2.1, 2.6, HATCH[1], 3.6, 4.2, 4.6, 5.2, 5.6, 5.86, 5.97, 6];
  const pts: V[] = [], tris: number[] = [], w = us.length;
  for (const z of zs) for (const u of us) pts.push(shell(u, z));
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < w - 1; i++) {
    const mid = (us[i] + us[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2, a = j * w + i;
    if ((mid > 0.43 && mid < 0.57 && z > HATCH[0] && z < HATCH[1]) || (mid > 0.46 && mid < 0.54 && z > -1.7 && z < 0.2)) continue;
    tris.push(a, a + 1, a + w, a + 1, a + w + 1, a + w);
  }
  k.paint({ c: YELLOW, kind: STEEL, rough: 0.32, vary: 0 }).mesh(pts, pts.map(() => PLAIN), tris, pts.map((_, i) => (i % w === w - 1 ? i - w + 1 : i)));
  for (const side of [-1, 1]) {
    k.paint({ c: TEAL, kind: STEEL, rough: 0.35, vary: 0 }).sheet([-4.9, -4, -3, -2.05, -1.2, -0.3, 0.6, 1.1, 1.6, 2.1, 2.6, 3.15, 3.6, 4.2, 4.6], [0, 1], (z, u) => [side * (1.15 * size(z / L + 0.5) + 0.02), 0.08 + u * 0.1, z], { uv: () => PLAIN });
    k.paint({ c: RAIL, kind: METAL, rough: 0.4 }).tube([[side * 0.62, 1.22, -4.1], [side * 0.8, 1.26, -2.3]], 0.02, 6);
    for (const [z, x] of [[-4.1, 0.62], [-3.2, 0.71], [-2.3, 0.8]]) k.tube([[side * x, 0.55, z], [side * x, 1.24, z]], 0.018, 6);
    k.paint({ c: "#c99a08", kind: METAL, rough: 0.7 }).box(side * 0.24, 0.765, -3, 0.34, 0.03, 1.7, 0.006);
    k.paint({ c: "#3a3f42", kind: STEEL, vary: 0 }); for (const z of [-4.5, 4.7]) k.turn([[0, 0.12], [0.07, 0.11], [0.06, 0.03], [0.05, 0]], [side * 0.35, 0.6, z], 10);
    k.paint({ c: "#8d7a26", kind: METAL, vary: 0 }); for (let z = -4.2; z < 4.4; z += 0.36) { const s = size(z / L + 0.5); k.turn([[0.012, 0.006], [0.008, 0.014], [0, 0.016]], [side * 0.93 * s, 0.56 * s, z], 6); }
  }
  k.paint({ c: "#22272b", kind: RUBBER, rough: 0.6, vary: 0 }).box(-0.27, DECK - 0.03, 3.67, 1.46, 0.06, 1.0, 0.01);
  k.paint({ c: "#6b5a14", kind: METAL, vary: 0 }).box(-0.5, DECK - 0.2, 3.67, 0.9, 0.3, 0.86, 0.02);
  k.paint({ c: "#d9b21a", kind: METAL, rough: 0.5, vary: 0 });
  for (const x of [-0.46, 0.46]) k.box(x, 0.72, (HATCH[0] + HATCH[1]) / 2, 0.07, 0.3, HATCH[1] - HATCH[0] + 0.1, 0.01);
  k.box(0, 0.7, HATCH[0] - 0.02, 0.98, 0.3, 0.07, 0.01);
  k.paint({ c: "#2b2f31", kind: RUBBER, vary: 0 }); for (const x of [-0.46, 0.46]) k.box(x, 0.878, (HATCH[0] + HATCH[1]) / 2, 0.05, 0.02, HATCH[1] - HATCH[0], 0.006);
  k.paint({ c: RAIL, kind: METAL, rough: 0.4 });
  for (const run of [[[0.5, 0.7, 1.2], [0.5, 1.68, 1.25], [0.5, 1.72, 3.0], [0.5, 1.72, 4.08], [0.5, 0.72, 4.12]], [[-0.5, 0.7, 1.2], [-0.5, 1.68, 1.25], [-0.5, 1.72, 2.4], [-0.5, 1.68, 3.02], [-0.5, 0.72, 3.06]]] as V[][]) for (let i = 1; i < run.length; i++) k.tube([run[i - 1], run[i]], 0.021, 8);
  k.tube([[0.5, 1.68, 4.12], [-0.98, 1.68, 4.12]], 0.021, 8); k.tube([[-0.98, 1.7, 4.12], [-0.98, 0.7, 4.12]], 0.021, 8); k.tube([[0.5, 1.2, 1.2], [0.5, 1.2, 4.12]], 0.014, 6); k.tube([[-0.5, 1.2, 1.2], [-0.5, 1.2, 3.05]], 0.014, 6); k.tube([[0.5, 1.2, 4.12], [-0.98, 1.2, 4.12]], 0.014, 6);

  const ts = range(48);
  const wall = (y0: number, y1: number, a: number, b: number, c: string, kind = STEEL) => k.paint({ c, kind, rough: 0.35, vary: 0 }).sheet(ts, [0, 0.5, 1], (t, v) => { const [x, z] = ring(t, mix(a, b, v)); return [x, mix(y0, y1, v), z]; }, { ring: true, uv: () => PLAIN, flip: true });
  wall(0.55, SILL_Y, 1.05, 1, YELLOW); wall(SILL_Y, SILL_Y + 0.001, 1.03, 0.93, "#2b2f31", RUBBER); wall(HEAD, HEAD + 0.1, 0.98, 1, YELLOW); wall(HEAD + 0.1, HEAD + 0.17, 1, 0.9, YELLOW); wall(HEAD + 0.17, HEAD + 0.19, 0.9, 0.01, "#9fb9c4");
  for (const t of POSTS) { const [x, z] = ring(t, 0.98); k.paint({ c: "#c99a08", kind: METAL, rough: 0.4, vary: 0 }).box(x, (SILL_Y + HEAD) / 2, z, 0.045, HEAD - SILL_Y + 0.03, 0.045, 0.008); }
  glass.paint({ c: "#cfe6ea", vary: 0 }).sheet(ts, [0, 1], (t, v) => { const [x, z] = ring(t, 0.965); return [x, mix(SILL_Y, HEAD, v), z]; }, { ring: true });
  k.paint({ c: "#cdd3d4", kind: METAL, vary: 0 }).tube([[0.3, HEAD + 0.15, 0.1], [0.3, HEAD + 0.95, 0.1]], 0.02, 6);
  k.paint({ c: YELLOW, kind: STEEL, rough: 0.35 }).box(0, 0.75, 5.15, 0.08, 1.0, 0.85, 0.02);
};

const wallX = (y: number) => 1.05 * (1 - Math.abs((y + 0.25) / 1.15) ** 3) ** (1 / 3);
export const buildInside = (k: Soup, glass: Soup) => {
  const CREAM = "#d9d3bd", GREEN = "#3f6f6c", BRASS = "#a87b32", IRON = "#4d5457", z0 = -3.35, z1 = 1.15;
  k.paint({ c: "#5b5148", vary: 0 }).sheet([-0.84, 0, 0.84], range(8, z0, z1), (x, z) => [x, FLOOR, z], { flip: true });
  for (let z = z0 + 0.12; z < z1; z += 0.16) for (const s of [-1, 1]) k.paint({ c: "#3b3733", vary: 0.1 }).box(s * 0.52, FLOOR + 0.004, z, 0.56, 0.012, 0.035);
  for (const side of [-1, 1]) {
    const band = (a: number, b: number, c: string) => k.paint({ c, vary: 0 }).sheet(range(5, a, b), [z0, z1], (y, z) => [side * wallX(y), y, z], { flip: side < 0 });
    band(FLOOR, -0.9, GREEN); band(0.1, 0.62, CREAM);
    k.paint({ c: CREAM, vary: 0 });
    for (const [a, b] of [[z0, PORTS[0] - 0.5], [PORTS[3] + 0.5, z1]]) k.sheet(range(6, -0.9, 0.1), [a, b], (y, z) => [side * wallX(y), y, z], { flip: side < 0 });
    for (const port of PORTS) {
      k.paint({ c: CREAM, vary: 0 }).sheet(range(32), [0, 1], (u, v) => { const a = u * TAU, [c, s] = [Math.cos(a), Math.sin(a)], m = 0.5 / Math.max(Math.abs(c), Math.abs(s)), r = mix(PORT_R + 0.02, m, v), y = PORT_Y + s * r; return [side * wallX(y), y, port + c * r]; }, { ring: true, flip: side > 0 });
      const x = wallX(PORT_Y), rim = (list: [number, number][]) => k.sheet(range(36), range(list.length - 1).map((_, i) => i), (u, i) => { const a = u * TAU, [r, d] = list[i]; return [side * (x - d), PORT_Y + Math.sin(a) * r, port + Math.cos(a) * r]; }, { ring: true, flip: side < 0 });
      k.paint({ c: BRASS, kind: 1, vary: 0 }); rim([[PORT_R + 0.075, -0.02], [PORT_R + 0.075, 0.018], [PORT_R + 0.06, 0.034], [PORT_R + 0.02, 0.038], [PORT_R + 0.004, 0.028], [PORT_R, 0]]);
      k.paint({ c: "#1b1e1f", vary: 0 }); rim([[PORT_R, 0.0], [PORT_R - 0.016, -0.02], [PORT_R - 0.02, -0.1]]);
      for (let i = 0; i < 10; i++) { const a = ((i + 0.5) / 10) * TAU; k.paint({ c: "#c49a4a", kind: 1, vary: 0.2 }).put(side * (x - 0.036), PORT_Y + Math.sin(a) * (PORT_R + 0.045), port + Math.cos(a) * (PORT_R + 0.045), 0, () => k.turn([[0.015, 0], [0.015, 0.008], [0, 0.011]], [0, 0, 0], 6), 0, side * Math.PI / 2); }
      glass.paint({ c: "#ffffff", vary: 0 }).sheet(range(32), [0, 1], (u, v) => { const a = u * TAU, r = v * (PORT_R - 0.01); return [side * (x + 0.07), PORT_Y + Math.sin(a) * r, port + Math.cos(a) * r]; }, { ring: true });
      k.paint({ c: BRASS, kind: 1, vary: 0 }).tube([[side * (x - 0.05), 0.12, port - 0.32], [side * (x - 0.1), 0.12, port - 0.3], [side * (x - 0.1), 0.12, port + 0.3], [side * (x - 0.05), 0.12, port + 0.32]], 0.013, 6, 12);
    }
    for (const z of [z0 + 0.03, -3.2, -2.2, -1.2, -0.2, 0.8]) { k.paint({ c: "#bdb69f", vary: 0.03 }); for (let i = 0; i < 9; i++) { const [a, b] = [mix(FLOOR, 0.62, i / 9), mix(FLOOR, 0.62, (i + 1) / 9)]; k.bar([side * (wallX(a) - 0.02), a, z], [side * (wallX(b) - 0.02), b, z], 0.055, 0.045); } }
    k.paint({ c: "#c9632c", kind: 1, vary: 0 }).tube([[side * 0.8, 0.5, z0], [side * 0.8, 0.5, z1]], 0.022, 8); k.paint({ c: BRASS, kind: 1, vary: 0 }).tube([[side * 0.72, 0.56, z0], [side * 0.72, 0.56, z1]], 0.014, 8);
  }
  const arch = range(8, -0.86, 0.86), top = (x: number) => 0.62 + 0.05 * (1 - (x / 0.86) ** 2);
  k.paint({ c: CREAM, vary: 0 });
  for (const [a, b, full] of [[z0, -1.7, 1], [0.2, z1, 1], [-1.7, 0.2, 0]]) for (let i = 0; i < 8; i++) if (full || Math.abs((arch[i] + arch[i + 1]) / 2) > 0.45) k.sheet([arch[i], arch[i + 1]], [a, b], (x, z) => [x, top(x), z]);
  for (const [z, face] of [[z0, 1]]) { k.paint({ c: "#cfc8b0", vary: 0 }).sheet(range(10, FLOOR, 0.66), [-1, 1], (y, s) => [s * wallX(Math.min(0.62, y)), y, z], { flip: face > 0 }); k.paint({ c: GREEN, vary: 0 }).box(0, -0.35, z + 0.03, 0.7, 1.5, 0.05, 0.02); k.paint({ c: BRASS, kind: 1 }).put(0, -0.25, z + 0.07, 0, () => k.turn([[0.13, 0], [0.15, 0.012], [0.13, 0.024], [0.11, 0.012], [0.13, 0]], [0, 0, 0], 24), Math.PI / 2); }
  for (const z of [-2.7, -1.95, 0.75]) { k.paint({ c: BRASS, kind: 1, vary: 0 }).turn([[0.09, 0.02], [0.09, -0.02], [0.075, -0.03]], [0, 0.64, z], 16); k.paint({ c: "#ffdca4", kind: 4, vary: 0 }).turn([[0.075, -0.02], [0.06, -0.06], [0.03, -0.08], [0, -0.083]], [0, 0.64, z], 16); }

  k.paint({ c: IRON, vary: 0 }).box(0, FLOOR + 0.2, -1.2, 0.2, 0.4, 3.7, 0.02);
  for (const port of PORTS) for (const s of [-1, 1]) {
    k.paint({ c: "#2f5f63", vary: 0.06, kind: 2 }).box(s * 0.12, FLOOR + 0.45, port, 0.28, 0.09, 0.8, 0.035);
    k.put(s * 0.015, FLOOR + 0.73, port, 0, () => k.box(0, 0, 0, 0.07, 0.48, 0.78, 0.03), 0, s * -0.1);
    k.paint({ c: "#20474a", vary: 0 }); for (const d of [-0.2, 0, 0.2]) k.box(s * 0.045, FLOOR + 0.73, port + d, 0.05, 0.4, 0.008);
  }
  const steps = 8, [za, zb] = HATCH;
  for (let i = 0; i < steps; i++) { const t = (i + 0.5) / steps, y = mix(FLOOR, DECK, t), z = mix(za, zb, t); k.paint({ c: "#6d7376", kind: 1, vary: 0.05 }).box(0, y - 0.02, z, 0.76, 0.035, 0.24, 0.006); k.paint({ c: "#c9a21e", vary: 0 }).box(0, y, z - 0.115, 0.76, 0.012, 0.03); }
  for (const s of [-1, 1]) { k.paint({ c: "#565d60", kind: 1, vary: 0 }).bar([s * 0.4, FLOOR, za], [s * 0.4, DECK, zb], 0.03, 0.2); k.paint({ c: CREAM, vary: 0 }).sheet([za - 0.02, zb + 0.05], [FLOOR - 0.05, 0.9], (z, y) => [s * 0.44, y, z], { flip: s < 0 }); k.paint({ c: BRASS, kind: 1 }).bar([s * 0.38, FLOOR + 0.9, za + 0.05], [s * 0.38, DECK + 0.8, zb], 0.028, 0.028, 0.008); k.paint({ c: CREAM, vary: 0 }).sheet([s * 0.44, s * 1.05], [FLOOR, 0.64], (x, y) => [Math.sign(x) * Math.min(Math.abs(x), wallX(Math.min(0.62, y))), y, z1], { flip: s > 0 }); }
  k.paint({ c: "#77705f", vary: 0 }).sheet([-0.45, 0.45], [FLOOR - 0.05, 0.9], (x, y) => [x, y, zb + 0.03]);

  const ts = range(40);
  k.paint({ c: CREAM, vary: 0 }).sheet(ts, [0.6, 0.95, SILL_Y], (t, y) => { const [x, z] = ring(t, 0.93); return [x, y, z]; }, { ring: true });
  k.paint({ c: "#c5bea8", vary: 0 }).sheet(ts, [0, 1], (t, v) => { const [x, z] = ring(t, mix(0.95, 0.02, v)); return [x, HEAD + v * 0.05, z]; }, { ring: true, flip: true });
  k.paint({ c: BRASS, kind: 1, vary: 0 }); for (const t of POSTS) { const [x, z] = ring(t, 0.925); k.box(x, (SILL_Y + HEAD) / 2, z, 0.03, HEAD - SILL_Y, 0.03, 0.006); }
  k.sheet(range(40), [0, 1, 2, 3], (t, v) => { const [x, z] = ring(t, [0.96, 0.9, 0.9, 0.93][v]); return [x, SILL_Y + [0.012, 0.012, -0.03, -0.03][v], z]; }, { ring: true });
  k.paint({ c: "#3d4346", kind: 1, vary: 0 }); for (let z = -1.15; z < 0.1; z += 0.09) k.box(0, 0.02, z, 0.86, 0.02, 0.03);
  k.paint({ c: "#6d7376", kind: 1, vary: 0 }); for (const s of [-1, 1]) { k.bar([s * 0.42, 0.02, -1.2], [s * 0.42, 0.02, 0.12], 0.03, 0.05); k.bar([s * 0.16, FLOOR + 0.9, 0.17], [s * 0.16, 1.1, 0.17], 0.03, 0.03); }
  for (let y = -0.2; y < 1.1; y += 0.28) k.tube([[-0.16, y, 0.17], [0.16, y, 0.17]], 0.014, 6);
  k.paint({ c: "#ffdca4", kind: 4, vary: 0 }).turn([[0.05, 0], [0.045, -0.03], [0, -0.045]], [0, HEAD + 0.03, -0.35], 14);
};

export const CONSOLE: V = [0, 1.12, -1.52];
export const buildConsole = (k: Soup) => {
  const BRASS = "#b08237", DARK = "#2c3f3f";
  k.paint({ c: DARK, vary: 0 }).box(0, 0.86, -1.6, 0.8, 0.44, 0.3, 0.03);
  k.put(0, 1.12, -1.56, 0, () => {
    k.paint({ c: "#35504f", vary: 0 }).box(0, 0, 0, 0.84, 0.035, 0.36, 0.012);
    k.paint({ c: BRASS, kind: 1, vary: 0 }); for (const [x, z] of [[-0.4, -0.15], [0.4, -0.15], [-0.4, 0.15], [0.4, 0.15], [0, 0.16], [0, -0.16]]) k.turn([[0.009, 0.018], [0.007, 0.024], [0, 0.026]], [x, 0, z], 6);
    for (const x of [-0.13, 0.13]) { k.turn([[0.082, 0.016], [0.082, 0.034], [0.068, 0.04], [0.064, 0.026]], [x, 0, -0.075], 28); k.paint({ c: "#efe9d6", vary: 0 }).turn([[0.066, 0.026], [0, 0.026]], [x, 0, -0.075], 28); k.paint({ c: "#22282a", vary: 0 }); for (let i = 0; i < 13; i++) { const a = -2.2 + (i / 12) * 4.4; k.put(x, 0.028, -0.075, -a, () => k.box(0, 0, -0.055, 0.0025, 0.001, i % 3 ? 0.008 : 0.015)); } k.paint({ c: "#a93a24", vary: 0 }); for (let i = 10; i < 13; i++) { const a = -2.2 + (i / 12) * 4.4; k.put(x, 0.0284, -0.075, -a, () => k.box(0, 0, -0.063, 0.014, 0.001, 0.004)); } k.paint({ c: BRASS, kind: 1, vary: 0 }); }
    for (const x of [-0.31, 0.31]) { k.paint({ c: "#8d9396", kind: 1, vary: 0 }).box(x, 0.02, 0.02, 0.09, 0.01, 0.24, 0.003); k.paint({ c: "#101213", vary: 0 }).box(x, 0.026, 0.02, 0.022, 0.004, 0.2); k.paint({ c: "#efe9d6", vary: 0 }); for (let i = 0; i < 6; i++) k.box(x + 0.032, 0.0262, -0.07 + i * 0.036, 0.014, 0.002, 0.004); }
  }, 0.24);
  k.paint({ c: "#565d60", kind: 1, vary: 0 }).bar([0, 1.0, -1.5], [0, 1.29, -1.36], 0.07, 0.07, 0.015);
};
export const buildWheel = (k: Soup) => {
  const R = 0.2;
  k.paint({ c: "#5f3517", kind: 2, vary: 0 }); { const n = 40; k.sheet(range(n), range(10), (u, v) => { const [a, b] = [u * TAU, v * TAU], r = R + Math.cos(b) * 0.014; return [Math.cos(a) * r, Math.sin(a) * r, Math.sin(b) * 0.014]; }, { ring: true, uv: () => PLAIN }); }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + Math.PI / 6, [c, s] = [Math.cos(a), Math.sin(a)]; k.paint({ c: "#b08237", kind: 1, vary: 0 }).tube([[c * 0.03, s * 0.03, 0], [c * R, s * R, 0]], 0.0085, 8); }
  k.paint({ c: "#b08237", kind: 1, vary: 0 }).put(0, 0, -0.03, 0, () => k.turn([[0.045, 0], [0.045, 0.045], [0.03, 0.06], [0, 0.064]], [0, 0, 0], 20), Math.PI / 2);
};
export const buildLever = (k: Soup, c: string) => {
  k.paint({ c: "#c3c8ca", kind: 1, vary: 0 }).tube([[0, 0, 0], [0, 0.15, 0]], 0.009, 8);
  k.paint({ c, kind: 2, vary: 0 }).turn([[0, 0.135], [0.018, 0.14], [0.025, 0.16], [0.024, 0.178], [0.014, 0.193], [0, 0.196]], [0, 0, 0], 16);
};
export const buildNeedle = (k: Soup) => { k.paint({ c: "#8f1d16", vary: 0 }).box(0, 0, -0.022, 0.004, 0.002, 0.062); k.paint({ c: "#1c1e1f", vary: 0 }).turn([[0.008, 0], [0.007, 0.004], [0, 0.005]], [0, 0, 0], 10); };
