import type { P } from "../../core/plan";
import type { Solid } from "../../core/types";
import { PRINT, type Shape } from "../orbit/kit";
import { horses, RANKS, TAU } from "./herd";

export const DECK = 0.24, APRON = 0.12, OUT = 9, EDGE = 10.9, DRUM = 3.4, EAVE = 4.55, GATES: [number, number][] = [[-0.55, 1.15], [2.45, 0.95]], DESK = 0.02;
const PURPLE = "#5b3f96", CREAM = "#f3ead2", GOLD = { c: "#cf9f4e", rough: 0.3, metal: 0.9, vary: 0 }, DEEP = "#3c2a73", RED = "#a3243b";
export type Prints = Record<string, number[]>;
const at = (a: number, r: number, y: number): [number, number, number] => [Math.sin(a) * r, y, Math.cos(a) * r];
const knob = (s: Shape, x: number, y: number, z: number, r: number) => s.turn([[r * 0.4, -r * 0.92], [r * 0.92, -r * 0.4], [r * 0.92, r * 0.4], [r * 0.4, r * 0.92], [0, r]], [x, y, z], 8);
const TENT: P[] = [[10.75, 0], [9.9, 0.42], [8.4, 0.98], [6.7, 1.72], [5.2, 2.6], [3.95, 3.6], [2.9, 4.75], [2.0, 6.0], [1.35, 7.0], [1, 7.6]];

export const tent = (s: Shape, fine: boolean) => {
  const profile = fine ? TENT : TENT.filter((_, i) => i % 3 === 0), gores = RANKS * 2;
  for (let g = 0; g < gores; g++) {
    s.coat({ c: g % 2 ? PURPLE : CREAM, rough: 0.72, vary: 0.03 });
    const us = fine ? [0, 0.25, 0.5, 0.75, 1] : [0, 1];
    s.sheet(us, profile.map((_, i) => i), (u, v) => { const [r, y] = profile[v]; return at(((g + u) / gores) * TAU, r * (1 + 0.012 * Math.sin(u * Math.PI)), EAVE + y - 0.05 * Math.sin(u * Math.PI) * Math.sin((v / (profile.length - 1)) * Math.PI)); });
    if (fine) s.coat({ ...GOLD }).tube(profile.map(([r, y]) => at((g / gores) * TAU, r + 0.01, EAVE + y + 0.012)), (f) => 0.028 - f * 0.014, 5, 12);
  }
  const top = EAVE + 7.6, n = fine ? 36 : 12;
  s.coat({ c: DEEP, rough: 0.5 }).turn([[1.02, top - 0.02], [0.92, top + 0.25], [1.05, top + 0.5]], [0, 0, 0], n);
  s.coat({ ...GOLD }).turn([[1.05, top + 0.48], [1.2, top + 0.5], [1.2, top + 0.66], [1.08, top + 0.7], [1.24, top + 1.3], [1.18, top + 1.3], [1.02, top + 0.72], [0, top + 0.72]], [0, 0, 0], n);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU;
    s.put(...at(a, 1.22, top + 1.28), a, () => { s.sheet([-1, 0, 1], [0, 1], (u, v) => [u * 0.36 * (1 - v * 0.9), v * 0.55, v * 0.1]); s.sheet([1, 0, -1], [0, 1], (u, v) => [u * 0.36 * (1 - v * 0.9), v * 0.55, v * 0.1 - 0.05]); if (fine) s.ball(0, 0.6, 0.09, 0.09, 8); });
    if (fine) s.coat({ c: i % 2 ? RED : "#2f63ae", rough: 0.15 }).ball(...at(a + TAU / 18, 1.21, top + 0.58), 0.075, 8), s.coat({ ...GOLD });
  }
  s.turn([[0.07, top + 0.7], [0.045, top + 4.2]], [0, 0, 0], 8);
  s.ball(0, top + 4.3, 0, 0.14, 10);
  s.coat({ c: PURPLE, rough: 0.6 });
  for (const k of [1, -1]) s.sheet([0, 0.25, 0.5, 0.75, 1], [0, 1], (u, v) => { const x = k > 0 ? u : 1 - u; return [0.05 + x * 1.15, top + 3.45 + v * 0.62 - (v - 0.5) * x * (x > 0.9 ? 0.1 : 0.2), Math.sin(x * 5) * 0.09 + k * 0.004]; });
};

export const upper = (s: Shape, print: Prints) => {
  const n = RANKS * 6;
  s.coat({ c: PURPLE, rough: 0.6 });
  for (const side of [0, 1]) s.sheet(Array.from({ length: n * 2 + 1 }, (_, i) => i / (n * 2)), [0, 1], (u, v) => { const w = Math.abs(Math.sin(u * n * Math.PI)); return at((side ? 1 - u : u) * TAU, 10.8 - side * 0.015, v ? EAVE + 0.03 : EAVE - 0.24 - 0.17 * w); }, { ring: true });
  s.coat({ ...GOLD }).turn([[10.78, EAVE - 0.09], [10.86, EAVE - 0.06], [10.86, EAVE + 0.0], [10.78, EAVE + 0.04]], [0, 0, 0], 108);
  for (let i = 0; i < n; i += 1) { const a = ((i + 0.5) / n) * TAU; s.bead(...at(a, 10.8, EAVE - 0.43), 0.04, [Math.sin(a), -0.35, Math.cos(a)], 0.8); }
  for (let i = 0; i < RANKS; i++) {
    const a = ((i + 0.5) / RANKS) * TAU, w = 2 * 10.45 * Math.tan(Math.PI / RANKS);
    s.put(...at(a, 10.45 * 1.0, EAVE - 0.72), a, () => {
      s.coat({ c: "#ffffff", kind: PRINT, rough: 0.42, vary: 0 }).print(print[`board${i % 6}`], [0, 0, 0.03], w, 0.72);
      s.coat({ c: DEEP, rough: 0.6, ao: 0.7 }).box(0, 0, 0, w, 0.74, 0.04);
      s.coat({ ...GOLD });
      for (const y of [-0.4, 0.4]) s.box(0, y, 0.02, w + 0.03, 0.07, 0.11, 0.02);
      s.box(-w / 2, 0, 0.04, 0.16, 0.92, 0.12, 0.03);
      s.put(-w / 2, -0.52, 0.06, 0, () => s.ball(0, 0, 0, 0.08, 8));
      s.coat({ c: "#ffdf9c", kind: 4, rough: 0.3, vary: 0 });
      for (let k = 0; k < 7; k++) s.bead(-w / 2 + (w * (k + 0.5)) / 7, -0.42, 0.08, 0.036, [0, -0.25, 1], 0.9);
    });
  }
  s.coat({ c: CREAM, rough: 0.7, ao: 0.62 }).turn([[DRUM - 0.1, 4.52], [10.42, 4.38]], [0, 0, 0], 72);
  for (let i = 0; i < RANKS; i++) {
    const a = (i / RANKS) * TAU, [b, c] = [at(a, DRUM, 4.4), at(a, 10.4, 4.28)];
    s.coat({ c: PURPLE, rough: 0.5, ao: 0.75 }).bar(b, c, 0.1, 0.16, 0.015);
    s.coat({ ...GOLD, ao: 0.85 }).bar([b[0], b[1] - 0.09, b[2]], [c[0], c[1] - 0.09, c[2]], 0.05, 0.025);
    s.coat({ c: "#ffdf9c", kind: 4, rough: 0.3, vary: 0 });
    for (let k = 0; k < 9; k++) { const q = at(a, 4.35 + k * 0.72, 4.27 - k * 0.012); s.bead(q[0], q[1] + 0.02, q[2], 0.032, [0, -1, 0], 0.95); }
  }
  for (const h of horses) s.coat({ ...GOLD, ao: 0.8 }).turn([[0.045, 4.02], [0.06, 4.06], [0.035, 4.1], [0.035, 4.42]], [h.x, 0, h.z], 8);
};

export const deck = (s: Shape, print: Prints) => {
  const wedges = 36, [u0, v0, u1, v1] = print.planks;
  s.coat({ c: "#ffffff", kind: PRINT, rough: 0.55, vary: 0.08 });
  for (let i = 0; i < wedges; i++) {
    s.coat({ c: "#ffffff", kind: PRINT, rough: 0.5, vary: 0.12 });
    s.sheet([0, 0.5, 1], [0, 0.5, 1], (u, v) => at(((i + u) / wedges) * TAU, OUT - (OUT - DRUM) * v, DECK), { uv: (u, v) => [u0 + (u1 - u0) * u, v0 + (v1 - v0) * v], ao: (_, v) => (v === 1 ? 0.55 : 0.85) });
  }
  s.coat({ c: "#b9b2a3", rough: 0.35, metal: 0.8 }).turn([[OUT + 0.02, DECK - 0.05], [OUT + 0.02, DECK + 0.004], [OUT - 0.07, DECK + 0.006]], [0, 0, 0], 108);
  s.coat({ c: DEEP, rough: 0.5, ao: 0.6 }).turn([[OUT - 0.02, 0.02], [OUT - 0.02, DECK - 0.05]], [0, 0, 0], 108);
};

export const drum = (s: Shape, print: Prints) => {
  const n = 12, w = 2 * DRUM * Math.tan(Math.PI / n);
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * TAU;
    s.put(...at(a, DRUM, 0), a, () => {
      s.coat({ c: PURPLE, rough: 0.4, ao: 0.75 }).box(0, 2.3, -0.06, w, 4.4, 0.08);
      s.coat({ c: "#2d5fa6", rough: 0.4, ao: 0.7 }).box(0, 0.66, 0, w * 0.76, 0.5, 0.03, 0.01);
      s.coat({ c: "#dfe6e8", rough: 0.05, metal: 1, vary: 0, ao: 0.95 }).box(0, 1.95, 0, w * 0.74, 1.7, 0.02);
      s.coat({ c: "#ffffff", kind: PRINT, rough: 0.35, vary: 0, ao: 0.95 }).print(print[`scene${i % 6}`], [0, 3.52, 0.03], w * 0.78, 0.98);
      s.coat({ ...GOLD, ao: 0.85 });
      const frame = (y: number, fw: number, fh: number, t: number) => { for (const k of [-1, 1]) { s.box(k * (fw / 2), y, 0.03, t, fh + t, 0.07, 0.012); s.box(0, y + (k * fh) / 2, 0.03, fw - t, t, 0.07, 0.012); } };
      frame(0.66, w * 0.76, 0.5, 0.045); frame(1.95, w * 0.74, 1.7, 0.08); frame(3.52, w * 0.78, 0.98, 0.07);
      for (const k of [-1, 1]) { s.tube([[k * 0.05, 2.86, 0.07], [k * 0.25, 3.0, 0.07], [k * 0.42, 2.9, 0.07], [k * 0.36, 2.82, 0.07]], 0.024, 6, 10); s.tube([[k * 0.62, 1.2, 0.06], [k * 0.5, 1.32, 0.07], [k * 0.6, 1.45, 0.06]], 0.02, 5, 8); }
      s.ball(0, 2.92, 0.07, 0.07, 10);
      s.box(0, 0.3, 0.02, w, 0.12, 0.12, 0.02); s.box(0, 4.16, 0.03, w + 0.03, 0.14, 0.16, 0.03); s.box(0, 1.0, 0.02, w, 0.05, 0.09, 0.012);
      s.coat({ c: "#ffdf9c", kind: 4, rough: 0.3, vary: 0 });
      for (let k = 0; k < 6; k++) s.bead(-w / 2 + (w * (k + 0.5)) / 6, 4.16, 0.11, 0.032, [0, 0, 1], 0.9);
      for (const x of [-1, 1]) for (let k = 0; k < 6; k++) s.bead(x * w * 0.43, 1.25 + k * 0.28, 0.02, 0.028, [0, 0, 1], 0.9);
    });
    s.coat({ ...GOLD, ao: 0.85 }).turn([[0.09, 0.24], [0.09, 0.5], [0.05, 0.6], [0.05, 3.9], [0.1, 4.05], [0.1, 4.3]], at((i / n) * TAU, DRUM / Math.cos(Math.PI / n), 0), 10);
  }
};

export const chariot = (s: Shape) => {
  const a = ((RANKS - 1) / RANKS) * TAU, r = 6.9;
  s.put(...at(a, r, DECK), a - Math.PI / 2, () => {
    const curl: P[] = [[-1.05, 0.5], [-0.98, 0.82], [-0.74, 0.94], [-0.52, 0.8], [-0.3, 0.6], [0.05, 0.58], [0.32, 0.8], [0.5, 1.12], [0.82, 1.24], [1.02, 1.02], [0.98, 0.7], [0.86, 0.36], [0.62, 0.14], [-0.6, 0.14], [-0.92, 0.28]];
    for (const x of [-0.95, 0.95]) {
      for (const side of [1, -1]) {
        const pts: [number, number, number][] = [[x + side * 0.035, 0.45, 0.1], ...curl.map(([z, y]): [number, number, number] => [x + side * 0.035, y, z])], tris: number[] = [];
        for (let i = 0; i < curl.length; i++) { const [p, q] = [i + 1, ((i + 1) % curl.length) + 1]; tris.push(0, ...(side > 0 ? [p, q] : [q, p])); }
        s.coat({ c: PURPLE, rough: 0.35 }).mesh(pts, [], tris);
      }
      s.coat({ ...GOLD });
      s.tube([...curl, curl[0], curl[1]].map(([z, y]) => [x, y, z]), 0.042, 7, 44);
      for (const [z, y, q] of [[-0.8, 0.68, 0.13], [0.76, 0.98, 0.15]]) for (const k of [1, -1]) s.tube(Array.from({ length: 9 }, (_, i): [number, number, number] => { const t = i * 0.95; return [x + k * 0.05, y + Math.cos(t) * q * (1 - i / 9.5), z + Math.sin(t) * q * (1 - i / 9.5) * (z < 0 ? -1 : 1)]; }), 0.02, 5, 22);
      for (const k of [1, -1]) s.tube([[x + k * 0.05, 0.32, -0.55], [x + k * 0.05, 0.45, -0.2], [x + k * 0.05, 0.3, 0.15], [x + k * 0.05, 0.5, 0.5]], 0.02, 5, 14);
    }
    s.coat({ c: DEEP, rough: 0.5 }).box(0, 0.1, 0, 1.9, 0.08, 1.5, 0.01);
    s.coat({ c: RED, rough: 0.55 }).box(0, 0.44, 0.4, 1.82, 0.12, 0.52, 0.04);
    s.put(0, 0.82, 0.72, 0, () => s.box(0, 0, 0, 1.82, 0.68, 0.1, 0.04), -0.18);
    s.coat({ c: PURPLE, rough: 0.4 }).box(0, 0.26, 0.4, 1.82, 0.24, 0.46);
    s.coat({ ...GOLD }).tube([[-0.93, 1.17, 0.79], [0, 1.27, 0.8], [0.93, 1.17, 0.79]], 0.035, 7, 10);
  });
};

const open = (a: number, pad = 0) => GATES.some(([g, w]) => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) * EDGE < w - pad);
export const apron = (s: Shape, print: Prints) => {
  const wedges = 72, [u0, v0, u1, v1] = print.stone;
  for (let i = 0; i < wedges; i++) s.coat({ c: "#ffffff", kind: PRINT, rough: 0.85, vary: 0.05 }).sheet([0, 1], [0, 0.5, 1], (u, v) => at(((i + u) / wedges) * TAU, EDGE + 0.05 - (EDGE + 0.05 - OUT - 0.04) * v, APRON), { uv: (u, v) => [u0 + (u1 - u0) * u, v0 + (v1 - v0) * v], ao: (_, v) => (v === 1 ? 0.45 : 1) });
  s.coat({ c: "#cfc6b4", rough: 0.85 }).turn([[EDGE + 0.09, -0.12], [EDGE + 0.07, APRON - 0.015], [EDGE + 0.04, APRON]], [0, 0, 0], 108);
  s.coat({ c: "#17120f", rough: 0.9, ao: 0.2 }).turn([[OUT + 0.05, APRON], [OUT + 0.04, 0], [OUT - 0.2, 0.01]].reverse() as P[], [0, 0, 0], 108);
  const posts = 54, iron = { c: PURPLE, rough: 0.38, metal: 0.1, vary: 0 }, arc = (from: number, to: number, y: number, r: number, n = 4) => { s.sheet([0, 1, 2, 3, 4], Array.from({ length: n + 1 }, (_, i) => i / n), (u, v) => { const q = (u % 4) * 1.5708 + 0.785, p = at(from + (to - from) * v, EDGE + Math.cos(q) * r, y + Math.sin(q) * r); return p; }, { ring: true, flip: true }); };
  for (let i = 0; i < posts; i++) {
    const [a, b] = [(i / posts) * TAU, ((i + 1) / posts) * TAU], mid = (a + b) / 2;
    if (!open(a)) {
      s.coat(iron).box(...at(a, EDGE, APRON + 0.5), 0.06, 1, 0.06);
      s.coat({ ...GOLD }); knob(s, ...at(a, EDGE, APRON + 1.05), 0.055);
    }
    if (open(a) || open(b) || open(mid)) continue;
    s.coat(iron);
    for (const y of [0.94, 0.74, 0.12]) arc(a, b, APRON + y, y > 0.9 ? 0.032 : 0.02);
    for (let k = 1; k < 8; k++) { const [x, y, z] = at(a + ((b - a) * k) / 8, EDGE, APRON + 0.43); s.box(x, y, z, 0.018, 0.62, 0.018); }
    s.coat({ ...GOLD });
    for (const f of [0.17, 0.5, 0.83]) { const q = at(a + (b - a) * f, EDGE, APRON + 0.84); s.put(...q, a, () => s.tube(Array.from({ length: 9 }, (_, j): [number, number, number] => [Math.sin((j / 8) * TAU) * 0.075, Math.cos((j / 8) * TAU) * 0.075, 0]), 0.009, 4, 10)); }
  }
  for (const [g, w] of GATES) for (const k of [-1, 1]) {
    const p = at(g + (k * w) / EDGE, EDGE, 0);
    s.coat({ ...iron, c: DEEP }).box(p[0], APRON + 0.7, p[2], 0.13, 1.4, 0.13, 0.015);
    s.coat({ ...GOLD }).ball(p[0], APRON + 1.5, p[2], 0.11, 12);
    s.box(p[0], APRON + 1.37, p[2], 0.18, 0.05, 0.18, 0.01);
  }
};

export const ringWalls = (x: number, z: number): Solid[] => {
  const n = 54, out: Solid[] = [];
  for (let i = 0; i < n; i++) { const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU]; if (open(a) || open(b) || open((a + b) / 2)) continue; out.push({ a: [x + Math.sin(a) * EDGE, z + Math.cos(a) * EDGE], b: [x + Math.sin(b) * EDGE, z + Math.cos(b) * EDGE] }); }
  for (const [g, w] of GATES) for (const k of [-1, 1]) out.push({ x: x + Math.sin(g + (k * w) / EDGE) * EDGE, z: z + Math.cos(g + (k * w) / EDGE) * EDGE, r: 0.1 });
  return out;
};
export const gateBars = (x: number, z: number): Solid[] => GATES.map(([g, w]) => { const p = (k: number): [number, number] => [x + Math.sin(g + (k * w) / EDGE) * (EDGE + 0.02), z + Math.cos(g + (k * w) / EDGE) * (EDGE + 0.02)]; return { a: p(-1), b: p(1) }; });
export const circle = (r: number, n = 48, x = 0, z = 0): P[] => Array.from({ length: n }, (_, i) => [x + Math.sin((i / n) * TAU) * r, z + Math.cos((i / n) * TAU) * r]);
export const deckWalls = (): Solid[] => [
  { x: 0, z: 0, r: DRUM + 0.12 },
  ...horses.flatMap((h): Solid[] => [-0.42, 0, 0.45].map((k) => ({ x: h.x + Math.sin(h.yaw) * k * h.size, z: h.z + Math.cos(h.yaw) * k * h.size, r: 0.19 }))),
  ...[-0.95, 0.95].map((k): Solid => { const a = ((RANKS - 1) / RANKS) * TAU, p = (f: number): P => [Math.sin(a) * (6.9 + k) - Math.cos(a) * f, Math.cos(a) * (6.9 + k) + Math.sin(a) * f]; return { a: p(-0.9), b: p(0.9) }; }),
];
export const apronEdge = (x: number, z: number): P[] => Array.from({ length: 360 }, (_, i) => { const a = (i / 360) * TAU, r = open(a, 0.06) ? EDGE + 0.5 : EDGE + 0.02; return [x + Math.sin(a) * r, z + Math.cos(a) * r]; });
export const shade = (s: Shape) => {
  s.coat({ c: "#000000" });
  tent(s, false);
  s.turn([[10.5, 3.46], [10.6, EAVE]], [0, 0, 0], 36);
  s.turn([[DRUM, 0.2], [DRUM, 4.4]], [0, 0, 0], 12);
  chariot(s);
};
