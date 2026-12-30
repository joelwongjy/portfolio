import { Path, Soup, type V } from "../moat/kit";
import type { P } from "../../core/plan";
import { GLOW, METAL, STEEL, WET } from "./mats";

export const PLAIN: P = [-999, 0];
export const C = { rail: "#94a4b8", kerb: "#a3b2c3", navy: "#151c2e", edge: "#46607c", white: "#d6d5cd", stucco: "#cfcdc2", cream: "#bdad8f", gold: "#866a4b", slate: "#4b4f58", steel: "#8f9598", dark: "#1b1c1f", floor: "#5c6763", soffit: "#a9b8a4", red: "#a32a22", grey: "#a9adac" };

const mixed = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export class Run {
  s = [0];
  constructor(public pts: V[]) { for (let i = 1; i < pts.length; i++) this.s.push(this.s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2])); }
  get length() { return this.s[this.s.length - 1]; }
  at(d: number, up = 0, off = 0): V {
    let i = 1;
    while (i < this.s.length - 1 && this.s[i] < d) i++;
    const [a, b] = [this.pts[i - 1], this.pts[i]], p = mixed(a, b, (d - this.s[i - 1]) / (this.s[i] - this.s[i - 1] || 1)), l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    return [p[0] - ((b[2] - a[2]) / l) * off, p[1] + up, p[2] + ((b[0] - a[0]) / l) * off];
  }
  yaw(d: number) { const a = this.at(Math.max(0, d - 0.05)), b = this.at(Math.min(this.length, d + 0.05)); return Math.atan2(b[0] - a[0], b[2] - a[2]); }
}
export { Path };

const RING = [0, 1, 2, 3, 4, 5, 6].map((i) => i / 6), COARSE = [0, 1, 2, 3, 4].map((i) => i / 4);
export const pipe = (k: Soup, run: Run, up: number, r: number, off = 0, fine = true) => {
  const stops = run.s;
  k.sheet(fine ? RING : COARSE, stops, (u, d) => { const a = u * Math.PI * 2, [x, y, z] = run.at(d, up + Math.sin(a) * r, off + Math.cos(a) * r); return [x, y, z]; }, { ring: true, uv: () => PLAIN });
};
const slat = (k: Soup, [x, y, z]: V, yaw: number, w: number, t: number, h: number) => {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)], q = (a: number, b: number, up: number): V => [x + s * a + c * b, y + up, z + c * a - s * b], [a, b] = [w / 2, t / 2];
  const loop: [number, number][] = [[-a, -b], [a, -b], [a, b], [-a, b]];
  for (let i = 0; i < 4; i++) { const [m, n] = [loop[i], loop[(i + 1) % 4]]; k.mesh([q(m[0], m[1], 0), q(n[0], n[1], 0), q(n[0], n[1], h), q(m[0], m[1], h)], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]); }
};
const PITCH = 0.098;
export const slats = (k: Soup, pts: V[], o: { colour?: string; bay?: number; kerb?: number } = {}) => {
  const run = new Run(pts), bays = Math.max(1, Math.round(run.length / (o.bay ?? 1.52))), bay = run.length / bays, colour = o.colour ?? C.rail, foot = o.kerb ?? 0;
  const look = { c: colour, kind: METAL, rough: 0.5 };
  for (let i = 0; i < bays; i++) {
    const n = Math.floor((bay - 0.15) / PITCH), from = i * bay + (bay - (n - 1) * PITCH) / 2;
    k.paint({ ...look, vary: 0.05 });
    for (let j = 0; j < n; j++) { const d = from + j * PITCH; slat(k, run.at(d, foot + 0.075), run.yaw(d), 0.058, 0.014, 0.85); }
    for (const up of [0.17, 0.82]) k.bar(run.at(from - 0.05, foot + up, 0.018), run.at(from + (n - 1) * PITCH + 0.05, foot + up, 0.018), 0.012, 0.045);
  }
  for (let i = 0; i <= bays; i++) { const d = Math.min(run.length, i * bay), [x, y, z] = run.at(d, foot); k.paint({ ...look, vary: 0.12 }).put(x, y, z, run.yaw(d), () => { k.box(0, 0.5, 0, 0.05, 1, 0.05); k.box(0, 0.012, 0, 0.13, 0.024, 0.13); }); }
  k.paint({ ...look, vary: 0.06 });
  pipe(k, run, foot + 1.03, 0.026);
  return run;
};
export const steelRail = (k: Soup, pane: Soup | null, pts: V[], o: { every?: number; ups?: number[]; ends?: boolean } = {}) => {
  const run = new Run(pts), n = Math.max(1, Math.round(run.length / (o.every ?? 1.5)));
  k.paint({ c: C.steel, kind: STEEL, rough: 0.34, vary: 0.05 });
  for (const up of o.ups ?? [0.94, 0.68]) pipe(k, run, up, 0.021);
  for (let i = 0; i <= n; i++) { const d = (i / n) * run.length, [x, y, z] = run.at(d); k.paint({ c: C.steel, kind: STEEL, rough: 0.38, vary: 0.1 }).put(x, y, z, run.yaw(d), () => { k.tube([[0, 0, 0], [0, 0.94, 0]], 0.02, 5); k.box(0, 0.01, 0, 0.11, 0.02, 0.11); }); }
  if (pane) for (let i = 0; i < n; i++) { const [a, b] = [(i / n) * run.length + 0.05, ((i + 1) / n) * run.length - 0.05]; pane.paint({ c: "#ffffff", vary: 0 }).sheet([a, (a + b) / 2, b], [0.08, 0.62], (d, up) => run.at(d, up, 0), { uv: (d, up) => [d, up] }); }
  return run;
};
export const lampPost = (k: Soup, x: number, y: number, z: number, high: number) => {
  k.paint({ c: "#a7adb2", kind: METAL, rough: 0.5, vary: 0.05 });
  k.tube([[x, y, z], [x, y + high, z]], (f) => 0.062 - 0.02 * f, 14);
  k.turn([[0.14, 0], [0.14, 0.018], [0.13, 0.028], [0.085, 0.034], [0.075, 0.05], [0.072, 0.16], [0.06, 0.18]], [x, y, z], 16);
  k.turn([[0.045, high - 0.02], [0.06, high], [0.075, high + 0.1], [0.16, high + 0.26], [0.34, high + 0.49], [0.362, high + 0.515], [0.362, high + 0.532], [0.33, high + 0.52]], [x, y, z], 24);
  k.paint({ c: "#f3ead2", kind: GLOW, rough: 0.5, vary: 0 }).turn([[0.33, high + 0.515], [0.25, high + 0.545], [0.16, high + 0.565], [0, high + 0.575]], [x, y, z], 24);
};
export const slabs = (k: Soup, look: Parameters<Soup["paint"]>[0], at: (s: number, n: number, y: number) => V, s0: number, s1: number, n0: (s: number) => number, n1: (s: number) => number, y: (s: number) => number, thick: number, joints = 2.4) => {
  const n = Math.max(1, Math.round(Math.abs(s1 - s0) / joints));
  for (let i = 0; i < n; i++) {
    const [a, b] = [s0 + ((s1 - s0) * i) / n, s0 + ((s1 - s0) * (i + 1)) / n], g = (0.008 * Math.sign(s1 - s0)), flip = s1 < s0;
    k.paint(look).sheet([a + g, (a + b) / 2, b - g], [0, 0.5, 1], (s, v) => at(s, n0(s) + (n1(s) - n0(s)) * v, y(s)), { uv: () => PLAIN, flip });
  }
  k.paint({ c: "#8e928c", kind: WET, rough: 0.9, vary: 0 });
  const stops = Array.from({ length: n * 2 + 1 }, (_, i) => s0 + ((s1 - s0) * i) / (n * 2));
  k.sheet(stops, [0, 1], (s, v) => at(s, v ? n1(s) : n0(s), y(s) - 0.012), { uv: () => PLAIN, flip: s1 < s0 });
  k.sheet(stops, [0, 1], (s, v) => at(s, v ? n1(s) : n0(s), y(s) - thick), { uv: () => PLAIN, flip: s1 > s0 });
};
export const band = (k: Soup, look: Parameters<Soup["paint"]>[0], f: (s: number) => V, stops: number[], up0: number | ((s: number) => number), up1: number) => {
  k.paint(look).sheet(stops, [0, 1], (s, v) => { const p = f(s); return [p[0], p[1] + (v ? up1 : typeof up0 === "number" ? up0 : up0(s)), p[2]]; }, { uv: () => PLAIN });
};
export const stops = (a: number, b: number, step: number) => { const n = Math.max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
