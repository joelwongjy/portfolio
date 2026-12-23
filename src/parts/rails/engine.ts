import type { P } from "../../core/plan";
import { BRUSHED, HIDE, LAMP, PLAIN, PRINT, type Shape, type V } from "../orbit/kit";
import { CAB_DOOR, FLOOR, GAUGE } from "./plan";
import type { Print } from "./print";

export const GREEN = { c: "#0e3121", rough: 0.28, kind: PLAIN, grime: 0.18 }, DARK = { c: "#0a2016", rough: 0.4, grime: 0.2 }, BRASS = { c: "#c4964a", rough: 0.24, metal: 0.95, grime: 0.25 }, BLACK = { c: "#17181a", rough: 0.55, metal: 0.25, grime: 0.4 }, STEEL = { c: "#9a9c9c", rough: 0.32, metal: 0.9, kind: BRUSHED, grime: 0.35 }, RED = { c: "#59130f", rough: 0.35, grime: 0.25 }, COPPER = { c: "#b4663c", rough: 0.3, metal: 0.9, grime: 0.3 }, WOOD = { c: "#4b2c19", rough: 0.5, grime: 0.35 }, CREAM = { c: "#eadfc0", rough: 0.55, grime: 0.25 };
export const BIG = 0.54, SMALL = 0.29, DRIVERS = [-0.62, 0.72], PONY = [-2.62, -1.78];
const G = GAUGE / 2, Y = 1.42, BR = 0.45;
export const along = (s: Shape, at: V, make: () => void) => s.put(...at, 0, make, -Math.PI / 2);
const round = (s: Shape, profile: P[], z: number, y = Y, n = 28) => along(s, [0, y, z], () => s.turn(profile, [0, 0, 0], n));

export const wheels = (s: Shape, r: number, spokes: number, crank = false) => {
  for (const e of [-1, 1]) s.put(e * (G + 0.04), 0, 0, 0, () => {
    const lying = (make: () => void) => s.put(0, 0, 0, 0, make, 0, -Math.PI / 2 * e);
    lying(() => { s.coat(STEEL).turn([[r - 0.05, -0.055], [r + 0.03, -0.055], [r + 0.03, -0.03], [r, -0.022], [r - 0.004, 0.055], [r - 0.05, 0.055]], [0, 0, 0], 32); s.coat(RED).turn([[r - 0.05, 0.05], [r - 0.09, 0.045], [r - 0.09, -0.045], [r - 0.05, -0.05]], [0, 0, 0], 32); s.turn([[0, -0.06], [0.1, -0.06], [0.1, 0.07], [0.06, 0.08], [0, 0.08]], [0, 0, 0], 16); });
    s.coat(RED);
    for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2; s.bar([0, Math.cos(a) * 0.08, Math.sin(a) * 0.08], [0, Math.cos(a) * (r - 0.07), Math.sin(a) * (r - 0.07)], 0.035, 0.045); }
    if (crank) { const a = e > 0 ? 0 : Math.PI / 2, [y, z] = [Math.cos(a) * 0.22, Math.sin(a) * 0.22]; for (const q of [-1, 0, 1]) s.box(0, -Math.cos(a) * (r - 0.13) + q * Math.sin(a) * 0.09, -Math.sin(a) * (r - 0.13) + q * Math.cos(a) * 0.09, 0.05, 0.13, 0.13); s.coat(STEEL).put(e * 0.07, y, z, 0, () => s.turn([[0, 0], [0.05, 0], [0.05, 0.16], [0, 0.17]], [0, 0, 0], 12), 0, (-Math.PI / 2) * e); }
  });
  s.coat(BLACK).put(0, 0, 0, 0, () => s.turn([[0.045, -G], [0.045, G]], [0, 0, 0], 10), 0, Math.PI / 2);
};

export const rod = (s: Shape, e: number) => {
  const x = e * (G + 0.17), l = DRIVERS[1] - DRIVERS[0];
  s.coat(STEEL).box(x, 0, 0, 0.03, 0.07, l, 0.006);
  for (const z of [-l / 2, l / 2]) s.put(x, 0, z, 0, () => s.coat(BRASS).turn([[0.085, -0.03], [0.085, 0.03], [0, 0.035]], [0, 0, 0], 14), 0, (-Math.PI / 2) * e);
};
export const mainRod = (s: Shape, e: number) => { s.coat(STEEL).box(e * (G + 0.24), 0, 0.36, 0.035, 0.08, 0.72, 0.006); s.box(e * (G + 0.24), 0, 0, 0.07, 0.13, 0.12, 0.01); };
export const crosshead = (s: Shape, e: number) => { s.coat(STEEL).box(e * (G + 0.24), 0, 0, 0.11, 0.17, 0.2, 0.01); s.tube([[e * (G + 0.24), 0, -0.05], [e * (G + 0.24), 0, -0.62]], 0.022, 8); };

export const engine = (s: Shape, print: Print) => {
  s.coat(GREEN); round(s, [[BR, -0.7], [BR, 2.3]].map(([r, y]) => [r, y] as P), -0.1);
  s.coat(BLACK); round(s, [[0, 3.02], [0.4, 3.0], [0.47, 2.95], [0.47, 2.3]], -0.1);
  s.coat(DARK); round(s, [[0.36, 3.03], [0.36, 3.05], [0, 3.07]], -0.1); s.coat(BRASS); round(s, [[0.4, 2.99], [0.41, 3.04], [0.35, 3.05]], -0.1);
  s.coat({ ...RED, kind: PRINT }).print(print.at.number, [0, Y, -3.18], 0.36, 0.36, Math.PI);
  for (const z of [-2.38, -1.5, -0.7, 0.05]) { s.coat(BRASS); round(s, [[BR, -0.03], [BR + 0.016, -0.025], [BR + 0.016, 0.025], [BR, 0.03]], z); }
  s.coat(BLACK).box(0, 1.1, 0.3, 0.86, 0.75, 0.9, 0.02);
  s.coat(BLACK).turn([[0.24, 1.82], [0.2, 1.88], [0.17, 1.95], [0.17, 2.25], [0.2, 2.34], [0.42, 2.72], [0.43, 2.78], [0.3, 2.98], [0.27, 3.02], [0.2, 3.02], [0.18, 2.7]], [0, 0, -2.72], 26);
  s.coat(BRASS).turn([[0.425, 2.7], [0.45, 2.73], [0.45, 2.77], [0.43, 2.8]], [0, 0, -2.72], 26); s.turn([[0.27, 3.0], [0.3, 3.03], [0.27, 3.06], [0.24, 3.04]], [0, 0, -2.72], 26);
  const dome = (z: number, r: number, h: number) => { s.coat(BRASS).turn([[r + 0.07, 1.78], [r + 0.05, 1.86], [r, 1.92], [r, 1.92 + h * 0.55], [r + 0.03, 1.92 + h * 0.58], [r + 0.03, 1.92 + h * 0.63], [r * 0.9, 1.92 + h * 0.7], [r * 0.55, 1.92 + h * 0.92], [0.05, 1.92 + h], [0.04, 1.95 + h], [0, 1.98 + h]], [0, 0, z], 24); };
  dome(-1.95, 0.17, 0.42); dome(-0.4, 0.24, 0.62);
  s.coat(BRASS).tube([[-0.13, 2.42, -0.4], [-0.13, 2.75, -0.4]], 0.028, 10); s.turn([[0.045, 2.72], [0.05, 2.9], [0.03, 2.94], [0, 2.95]], [-0.13, 0, -0.4], 12);
  for (const x of [-0.17, 0.17]) s.coat(BRASS).tube([[x, 1.82, -1.18], [x, 2.02, -1.18], [x, 2.3, -1.18]], (f) => 0.03 - f * 0.012, 8);
  s.bar([-0.17, 2.3, -1.18], [0.17, 2.3, -1.18], 0.035, 0.035, 0.006);
  s.coat(BLACK).box(0, 2.02, -3.0, 0.34, 0.05, 0.36, 0.01); s.coat(GREEN).box(0, 2.24, -3.0, 0.34, 0.38, 0.32, 0.02); s.coat(BRASS).box(0, 2.45, -3.0, 0.4, 0.04, 0.38, 0.01); s.turn([[0.07, 2.47], [0.05, 2.55], [0.08, 2.58], [0, 2.6]], [0, 0, -3], 12);
  along(s, [0, 2.24, -3.14], () => { s.coat(BRASS).turn([[0.15, 0], [0.17, 0.03], [0.155, 0.06], [0.14, 0.05]], [0, 0, 0], 22); s.coat({ c: "#fff2cf", kind: LAMP, rough: 0.2, grime: 0 }).turn([[0.145, 0.035], [0, 0.055]], [0, 0, 0], 22); });
  for (const e of [-1, 1]) {
    s.coat(BLACK).box(e * 0.36, 0.62, -0.55, 0.09, 0.2, 5.1, 0.01);
    s.coat(RED).box(e * 0.72, 1.12, -1.15, 0.42, 0.04, 3.0, 0.008); s.coat(BRASS).box(e * 0.935, 1.12, -1.15, 0.015, 0.05, 3.0);
    for (const z of [-2.5, -1.5, -0.4]) s.coat(BLACK).bar([e * 0.42, 0.85, z], [e * 0.88, 1.1, z], 0.03, 0.05);
    s.coat(BRASS).tube([[e * 0.56, 1.68, 0.6], [e * 0.56, 1.68, -3.0]], 0.014, 8); for (const z of [-2.8, -2, -1.2, -0.4, 0.4]) s.tube([[e * 0.43, 1.62, z], [e * 0.57, 1.68, z]], 0.012, 6);
    along(s, [e * (G + 0.24), 0.62, -1.84], () => { s.coat(GREEN).turn([[0.2, 0], [0.2, 0.62]], [0, 0, 0], 20); s.coat(BRASS).turn([[0, -0.03], [0.2, -0.03], [0.225, 0], [0.225, 0.04], [0.2, 0.05]], [0, 0, 0], 20); s.turn([[0.2, 0.58], [0.225, 0.6], [0.225, 0.64], [0.2, 0.67], [0.08, 0.7], [0, 0.7]], [0, 0, 0], 20); });
    s.coat(GREEN).box(e * (G + 0.2), 0.93, -2.15, 0.34, 0.26, 0.5, 0.02); s.coat(BRASS).box(e * (G + 0.2), 1.065, -2.15, 0.37, 0.03, 0.54, 0.008);
    s.coat(STEEL).box(e * (G + 0.24), 0.73, -1.32, 0.05, 0.035, 0.95); s.box(e * (G + 0.24), 0.51, -1.32, 0.05, 0.035, 0.95); s.coat(BLACK).box(e * 0.62, 0.62, -0.82, 0.3, 0.32, 0.05);
    for (const z of DRIVERS) { s.coat(RED); s.put(e * (G + 0.04), BIG, z, Math.PI / 2, () => s.sheet(Array.from({ length: 13 }, (_, i) => i), [0, 1], (u, v) => { const a = (u / 12) * Math.PI, q = BIG + 0.1; return [Math.cos(a) * q, Math.max(0.1, Math.sin(a) * q), (v - 0.5) * 0.2]; })); }
  }
  s.coat(RED).box(0, 0.62, -3.2, 1.7, 0.24, 0.12, 0.01); s.coat(BLACK).box(0, 0.55, -2.2, 0.55, 0.1, 1.3);
  s.coat(RED); for (let i = -7; i <= 7; i++) s.bar([i * 0.1, 0.56, -3.24], [i * 0.028, 0.13, -3.86 + Math.abs(i) * 0.05], 0.035, 0.045); s.bar([-0.76, 0.12, -3.36], [0, 0.12, -3.9], 0.05, 0.07); s.bar([0.76, 0.12, -3.36], [0, 0.12, -3.9], 0.05, 0.07); s.box(0, 0.52, -3.26, 1.5, 0.08, 0.06);
  cab(s, print);
};

const cab = (s: Shape, print: Print) => {
  const [d0, d1] = CAB_DOOR, F = FLOOR, front = 0.62, back = 2.5, top = 2.72, X = 1.02;
  s.coat({ ...WOOD, c: "#4c3524", grime: 0.6 }); for (let i = 0; i < 12; i++) s.box(-X + 0.085 + i * 0.17, F - 0.03, (front + back) / 2, 0.165, 0.06, back - front, 0.004);
  s.coat(BLACK).box(0, F - 0.12, (front + back) / 2, 1.9, 0.12, back - front);
  for (const e of [-1, 1]) {
    const x = e * X, end = e > 0 ? d0 : back;
    s.coat(GREEN).box(x, F + 0.42, (front + end) / 2, 0.05, 0.86, end - front, 0.008);
    s.coat(BRASS).box(x, F + 0.87, (front + end) / 2, 0.09, 0.04, end - front, 0.008);
    s.coat(WOOD).box(x, top - 0.16, (front + back) / 2, 0.07, 0.3, back - front, 0.01);
    for (const z of e > 0 ? [front + 0.05, d0 - 0.04, back - 0.04] : [front + 0.05, 1.5, back - 0.04]) s.box(x, (F + top) / 2, z, 0.075, top - F, 0.08, 0.01);
    s.coat({ ...RED, kind: PRINT }).print(print.at.name, [e * (X + 0.028), F + 0.46, (front + end) / 2], 0.86, 0.17, (e * Math.PI) / 2);
    s.coat(BRASS).tube([[e * (X + 0.05), F + 0.15, back - 0.02], [e * (X + 0.05), F + 1.3, back - 0.02]], 0.014, 8);
    s.coat(WOOD).box(e * 0.76, 1.3, front, 0.48, 1.32, 0.06, 0.008);
  }
  s.coat(WOOD).box(0, top - 0.13, front, 2.0, 0.28, 0.06, 0.008);
  s.coat({ ...DARK, c: "#20232a" }).sheet(Array.from({ length: 15 }, (_, i) => i / 7 - 1), [0.4, 2.72], (u, z) => [u * 1.22, top + 0.2 * (1 - u * u), z], { flip: true });
  s.coat({ ...CREAM, c: "#c9b98f" }).sheet(Array.from({ length: 15 }, (_, i) => i / 7 - 1), [0.4, 2.72], (u, z) => [u * 1.22, top - 0.03 + 0.2 * (1 - u * u), z]);
  s.coat(BRASS); for (const e of [-1, 1]) s.box(e * 1.22, top - 0.015, 1.56, 0.03, 0.06, 2.34, 0.006);
  const face = 0.72;
  along(s, [0, 1.5, face], () => { s.coat({ ...BLACK, grime: 0.6 }).turn([[0, -0.03], [0.44, -0.03], [0.48, 0], [0.48, 0.1]], [0, 0, 0], 30); });
  s.coat({ ...BLACK, grime: 0.6 }).box(0, 1.04, face - 0.02, 0.94, 0.86, 0.12, 0.02);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; s.coat(BLACK).bead(Math.cos(a) * 0.42, 1.5 + Math.sin(a) * 0.42, face + 0.035, 0.02, [0, 0, 1]); }
  s.coat({ c: "#ff7a1c", kind: LAMP, rough: 0.9, grime: 0 });
  s.coat(BLACK).box(0, 1.05, face + 0.07, 0.5, 0.04, 0.08, 0.006); s.box(0, 1.41, face + 0.07, 0.5, 0.04, 0.06, 0.006); for (const e of [-1, 1]) s.box(e * 0.23, 1.23, face + 0.06, 0.04, 0.36, 0.06, 0.006);
  s.coat(BLACK).box(0, 0.98, face + 0.17, 0.56, 0.03, 0.24, 0.006);
  s.coat(COPPER); s.tube([[-0.2, 1.75, face + 0.05], [-0.2, 1.92, face + 0.12], [-0.24, 2.05, face + 0.05]], 0.014, 8); s.tube([[0.12, 1.85, face + 0.04], [0.2, 1.98, face + 0.1], [0.24, 2.04, face + 0.05]], 0.012, 8); s.tube([[-0.36, 1.7, face + 0.06], [-0.5, 1.4, face + 0.12], [-0.56, 0.9, face + 0.1], [-0.56, F, face + 0.08]], 0.02, 8); s.tube([[0.4, 1.62, face + 0.05], [0.56, 1.3, face + 0.08], [0.6, 0.95, face + 0.06], [0.62, F, face + 0.06]], 0.018, 8);
  s.coat(BRASS); for (const y of [1.55, 1.9]) s.box(-0.36, y, face + 0.08, 0.05, 0.04, 0.09, 0.006); s.coat({ c: "#b7d0cd", rough: 0.08, grime: 0.05 }).tube([[-0.36, 1.57, face + 0.1], [-0.36, 1.88, face + 0.1]], 0.014, 10); s.coat({ c: "#2c4c50", rough: 0.1 }).tube([[-0.36, 1.57, face + 0.1], [-0.36, 1.74, face + 0.1]], 0.0145, 10);
  for (const [x, y, r] of [[-0.18, 1.62, 0.055], [0.3, 1.32, 0.05]] as const) { along(s, [x, y, face + 0.1], () => { s.coat(RED).turn([[r, -0.012], [r + 0.012, 0], [r, 0.012], [r - 0.012, 0], [r, -0.012]], [0, 0, 0], 16); s.coat(BRASS).turn([[0, -0.02], [0.015, -0.02], [0.015, 0.07], [0, 0.07]], [0, 0, 0], 8); }); s.coat(RED).bar([x - r, y, face + 0.1], [x + r, y, face + 0.1], 0.012, 0.012); s.bar([x, y - r, face + 0.1], [x, y + r, face + 0.1], 0.012, 0.012); }
  const gauge = (name: string, x: number, y: number, r: number) => { s.put(x, y, face + 0.02, 0, () => { along(s, [0, 0, 0], () => { s.coat(BRASS).turn([[r - 0.008, -0.04], [r - 0.004, -0.06], [r + 0.012, -0.055], [r + 0.012, 0.03], [r, 0.05]], [0, 0, 0], 30); }); s.coat({ c: "#f1ead6", rough: 0.45, kind: PRINT, grime: 0.12 }).put(0, 0, 0.042, 0, () => s.disc(print.at[name], r, 0, 30), Math.PI / 2); }); };
  for (const d of DIALS) gauge(d.name, d.x, d.y, d.r);
  s.coat(BLACK).box(0.14, 2.05, face - 0.01, 0.96, 0.05, 0.04);
  s.coat({ c: "#3a2416", rough: 0.6, kind: HIDE, grime: 0.3 }).box(0.6, F + 0.56, 1.74, 0.42, 0.08, 0.36, 0.02); s.coat(BLACK).tube([[0.6, F, 1.74], [0.6, F + 0.52, 1.74]], 0.03, 10);
  s.coat({ c: "#7e2a20", rough: 0.4 }).tube([[-0.78, F + 0.02, 0.98], [-0.78, F + 0.32, 0.98]], 0.09, 14); s.coat(BRASS).tube([[-0.78, F + 0.32, 0.98], [-0.78, F + 0.4, 0.98], [-0.7, F + 0.46, 1.05]], 0.02, 8);
};
export const DIALS = [{ name: "steam", x: -0.02, y: 2.2, r: 0.135 }, { name: "speed", x: 0.33, y: 2.16, r: 0.11 }, { name: "air", x: 0.58, y: 1.98, r: 0.08 }];
export const DIAL_Z = 0.72 + 0.074;
export const needle = (s: Shape, r: number) => { s.coat({ c: "#141312", rough: 0.4, grime: 0 }).box(0, r * 0.32, 0, r * 0.07, r * 0.95, 0.004); s.turn([[r * 0.12, -0.004], [r * 0.12, 0.004], [0, 0.006]], [0, 0, 0], 10); };

export const REG = { at: [0.12, 1.72, 0.84] as V, grip: [0.2, -0.13, 0.3] as V }, BRK = { at: [0.84, 1.43, 0.8] as V, grip: [0, 0.03, 0.34] as V };
export const regulator = (s: Shape) => { s.coat(STEEL).tube([[-0.3, 0.0, 0.0], [0, 0, 0], [0.13, -0.04, 0.1], [0.15, -0.12, 0.28]], 0.018, 10); s.coat(BRASS).turn([[0.04, -0.03], [0.05, 0], [0.04, 0.03], [0, 0.035]], [0, 0, 0], 14); s.put(...REG.grip, 0, () => { s.coat(WOOD).turn([[0.018, -0.07], [0.024, -0.05], [0.026, 0], [0.022, 0.05], [0.018, 0.07], [0, 0.075]], [0, 0, 0], 14); }, 0, Math.PI / 2); };
export const brake = (s: Shape) => { s.coat(BRASS).turn([[0.06, -0.12], [0.065, -0.02], [0.05, 0.02], [0.02, 0.04], [0, 0.045]], [0, 0, 0], 16); s.bar([0, 0.02, 0], [0, 0.03, 0.26], 0.03, 0.022, 0.005); s.put(0, 0.03, 0.34, 0, () => s.coat(WOOD).turn([[0.017, -0.09], [0.024, -0.05], [0.025, 0.02], [0.02, 0.07], [0, 0.08]], [0, 0, 0], 14), Math.PI / 2); };
export const cord = (s: Shape, long: number, red: boolean) => { s.coat({ c: "#8a7a58", rough: 0.9 }).tube([[0, 0.1, 0], [0, -long, 0]], 0.006, 6); s.coat(red ? RED : WOOD).put(0, -long - 0.02, 0, 0, () => s.turn([[0.014, -0.06], [0.02, -0.03], [0.02, 0.03], [0.014, 0.06], [0, 0.062]], [0, 0, 0], 12), 0, Math.PI / 2); };
export const bell = (s: Shape) => { s.coat(BRASS).turn([[0.14, -0.26], [0.13, -0.24], [0.1, -0.16], [0.085, -0.08], [0.05, -0.03], [0, -0.02]], [0, 0, 0], 20); s.turn([[0, -0.03], [0.085, -0.09], [0.125, -0.25]], [0, 0, 0], 20); s.coat(BLACK).tube([[0, -0.05, 0], [0, -0.27, 0]], 0.012, 6); s.ball(0, -0.27, 0, 0.03, 8); };
export const fire = (s: Shape) => { s.coat({ c: "#ff6a14", kind: LAMP, rough: 0.9, grime: 0, vary: 0 }); s.sheet([0, 1, 2, 3, 4, 5, 6], [0, 1, 2, 3], (u, v) => [-0.21 + u * 0.07, 1.07 + v * 0.107, 0.795 + 0.012 * Math.sin(u * 2.1 + v * 1.7)], { ao: (u, v) => 0.6 + 0.4 * Math.sin(u + v) ** 2, tint: (u, v) => ["#ff5a10", "#ffb040", "#ff7a1c", "#ffd070"][(u * 3 + v * 5) % 4] }); };
export const firedoor = (s: Shape) => { s.coat({ ...BLACK, grime: 0.7 }).box(0.105, 0, 0, 0.2, 0.32, 0.03, 0.01); for (const y of [-0.09, 0, 0.09]) s.box(0.12, y, 0.02, 0.09, 0.02, 0.012); s.coat(STEEL).tube([[0.17, -0.05, 0.03], [0.17, 0.05, 0.03]], 0.01, 6); };

export const tender = (s: Shape, print: Print) => {
  s.coat(BLACK).box(0, 0.55, 0, 1.7, 0.14, 3.0, 0.01); s.coat({ ...WOOD, grime: 0.6 }).box(0, FLOOR - 0.01, -1.32, 1.9, 0.05, 0.5, 0.006);
  s.coat(GREEN).box(0, 1.12, 0.22, 1.86, 1.0, 2.5, 0.03); s.coat(DARK).box(0, 1.68, 0.22, 1.98, 0.12, 2.62, 0.02); s.coat(BRASS).box(0, 1.62, 0.22, 1.92, 0.03, 2.56, 0.006);
  for (const e of [-1, 1]) s.coat({ ...GREEN, kind: PRINT }).print(print.at.tender, [e * 0.934, 1.12, 0.22], 2.3, 0.7, (e * Math.PI) / 2);
  s.coat({ ...RED, kind: PRINT }).print(print.at.number, [0, 1.15, 1.475], 0.5, 0.5, 0);
  s.coat({ c: "#5d3f27", rough: 0.9, grime: 0.5 }); for (let i = 0; i < 26; i++) { const a = i * 2.4; s.put(-0.7 + ((i * 0.37) % 1.4), 1.72 + (i % 3) * 0.1, -0.75 + ((i * 0.61) % 1.7), i % 5 === 0 ? 0.3 : 0.06 * Math.sin(a), () => s.tube([[-0.02, 0, -0.27], [0.02, 0, 0.27]], 0.055 + (i % 4) * 0.008, 7)); }
  s.coat(BRASS); for (const e of [-1, 1]) s.tube([[e * 0.97, 0.75, -1.06], [e * 0.97, 1.75, -1.06]], 0.014, 8);
  truck(s, -0.82); truck(s, 0.9);
};
export const truck = (s: Shape, z: number, half = 0.42) => { for (const e of [-1, 1]) { s.coat(BLACK).box(e * 0.6, 0.38, z, 0.07, 0.1, half * 2 + 0.36, 0.01); for (const k of [-1, 1]) s.box(e * 0.6, 0.29, z + k * half, 0.12, 0.17, 0.17, 0.015); s.coat(STEEL); for (const k of [-0.09, 0.09]) s.tube([[e * 0.6, 0.2, z + k], [e * 0.6, 0.42, z + k]], 0.05, 8); } s.coat(BLACK).box(0, 0.4, z, 1.3, 0.1, 0.2); };
