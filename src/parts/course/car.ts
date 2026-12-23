import type { P } from "../../core/plan";
import { BRUSHED, HIDE, LAMP, PLAIN, PRINT, RUBBER, type Shape, type V } from "../orbit/kit";

const range = (n: number, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const CHROME = { c: "#c9ccce", rough: 0.16, metal: 1, kind: BRUSHED, grime: 0.12, vary: 0 }, DARK = { c: "#17181a", rough: 0.7, kind: RUBBER, grime: 0.3, vary: 0 }, HOLE = { c: "#08090a", rough: 0.95, kind: PLAIN, grime: 0, ao: 0.35, vary: 0 };
export const WHEELS = { r: 0.235, x: 0.53, front: -0.84, back: 0.8 };
export const PIT = { x: 0.475, a: -0.3, b: 0.68, y: 0.56 };
export const HELM: V = [-0.2, 0.67, -0.11], HELM_TILT = 0.52, HELM_R = 0.158, EYE: V = [-0.2, 1.13, 0.38];
export const PEDAL: V = [-0.1, 0.2, -0.62];
const LEN = [-1.38, 1.32], N = 3.3;
const wide = (z: number) => 0.63 * (1 - 0.34 * step(-1.02, -1.4, z) - 0.2 * step(1.0, 1.34, z)) - 0.035 * step(0.55, 0.05, Math.abs(z - 0.05));
const crown = (z: number) => 0.4 + 0.155 * step(-1.4, -0.45, z) + 0.035 * step(0.45, 0.8, z) - 0.12 * step(0.8, 1.34, z);
const wing = (z: number) => 0.075 * Math.exp(-(((z - WHEELS.front) / 0.3) ** 2)) + 0.085 * Math.exp(-(((z - WHEELS.back) / 0.33) ** 2));
const low = (z: number) => 0.17 + 0.09 * step(-1.1, -1.4, z) + 0.1 * step(1.0, 1.34, z);
const pow = (v: number, k: number) => Math.sign(v) * Math.abs(v) ** k;
export const skin = (a: number, z: number): V => {
  const c = Math.cos(a), s = Math.sin(a), x = -pow(c, 2 / N) * wide(z), side = Math.abs(x) / wide(z), y = low(z) + (crown(z) - low(z)) * pow(s, 2 / 2.9) + wing(z) * step(0.35, 0.78, side) * step(0.1, 0.6, s) - 0.02 * (1 - step(0, 0.5, side));
  return [x, y, z];
};

const flank = (y: number, z: number) => { let [best, x] = [1e9, 0]; for (const a of range(80, 0, Math.PI / 2)) { const p = skin(a, z), d = Math.abs(p[1] - y); if (d < best) [best, x] = [d, -p[0]]; if (p[1] > y) break; } return x; };
const shell = (s: Shape, fine: boolean) => {
  const nz = fine ? 72 : 34, na = fine ? 40 : 22, zs = range(nz, LEN[0], LEN[1]), as = range(na, 0, Math.PI), pts: V[] = [], tris: number[] = [], hole = (p: V) => Math.abs(p[0]) < PIT.x && p[2] > PIT.a && p[2] < PIT.b && p[1] > 0.42;
  const arch = (p: V) => [WHEELS.front, WHEELS.back].some((z) => Math.hypot(p[2] - z, p[1] - WHEELS.r) < 0.274 && Math.abs(p[0]) > wide(p[2]) * 0.55);
  for (const z of zs) for (const a of as) pts.push(skin(a, z));
  const w = na + 1;
  for (let j = 0; j < nz; j++) for (let i = 0; i < na; i++) {
    const [a, b, c, d] = [j * w + i, j * w + i + 1, (j + 1) * w + i, (j + 1) * w + i + 1], mid = [0, 1, 2].map((k) => (pts[a][k] + pts[b][k] + pts[c][k] + pts[d][k]) / 4) as V;
    if (!hole(mid) && !arch(mid)) tris.push(a, c, b, b, c, d);
  }
  s.mesh(pts, [], tris);
  for (const [z, e] of [[LEN[0], -1], [LEN[1], 1]] as P[]) {
    const ring = as.map((a) => skin(a, z)), pt: V[] = [], t: number[] = [], rows = 5;
    for (let q = 0; q <= rows; q++) { const f = q / rows, k = Math.cos((f * Math.PI) / 2), deep = Math.sin((f * Math.PI) / 2) * 0.1, my = (crown(z) + low(z)) / 2; for (const p of ring) pt.push([p[0] * (0.2 + 0.8 * k), my + (p[1] - my) * (0.12 + 0.88 * k), z + e * deep]); }
    for (let q = 0; q < rows; q++) for (let i = 0; i < na; i++) { const [a, b, c, d] = [q * w + i, q * w + i + 1, (q + 1) * w + i, (q + 1) * w + i + 1]; if (e > 0) t.push(a, c, b, b, c, d); else t.push(a, b, c, b, d, c); }
    s.mesh(pt, [], t);
  }
};
const wheel = (s: Shape, x: number, z: number, fine: boolean, turn = 0) => {
  const e = Math.sign(x), n = fine ? 28 : 16, r = WHEELS.r;
  s.put(x, r, z, turn, () => {
    s.coat(DARK).turn([[0.12, -0.07], [r - 0.025, -0.075], [r, -0.05], [r, 0.05], [r - 0.025, 0.075], [r - 0.045, 0.078], [0.135, 0.07]], [0, 0, 0], n);
    s.coat({ c: "#e8e3d6", rough: 0.6, kind: PLAIN, grime: 0.4, vary: 0 }).turn([[r - 0.045, 0.0795], [0.142, 0.074]], [0, 0, 0], n);
    s.coat(CHROME).turn([[0.142, 0.072], [0.12, 0.055], [0.085, 0.052], [0.075, 0.075], [0.04, 0.092], [0, 0.096]], [0, 0, 0], n);
  }, 0, -e * Math.PI / 2);
};
const lamp = (s: Shape, x: number, z: number, y: number, fine: boolean) => s.put(x, y, z, Math.PI, () => {
  s.coat(CHROME).turn([[0, -0.085], [0.045, -0.078], [0.074, -0.055], [0.087, -0.02], [0.088, 0.02], [0.08, 0.03], [0.068, 0.026]], [0, 0, 0], fine ? 22 : 12);
  s.coat({ c: "#f3ecd2", rough: 0.12, kind: PLAIN, grime: 0, vary: 0 }).turn([[0.07, 0.024], [0.05, 0.04], [0, 0.047]], [0, 0, 0], fine ? 18 : 10);
}, Math.PI / 2);

export const body = (s: Shape, paint: string, trim: string, plate: number[], fine: boolean) => {
  s.coat({ c: paint, rough: 0.24, kind: PLAIN, grime: 0.1, vary: 0 });
  shell(s, fine);
  const lip = fine ? 40 : 18;
  for (const z of [WHEELS.front, WHEELS.back]) for (const e of [-1, 1]) {
    s.coat({ c: paint, rough: 0.26, kind: PLAIN, grime: 0.15, vary: 0 }).tube(range(8, 0.04, Math.PI - 0.04).map((a): V => { const y = WHEELS.r + Math.sin(a) * 0.287, q = z + Math.cos(a) * 0.287; return [e * (flank(y, q) - 0.004), y, q]; }), 0.031, fine ? 8 : 5, fine ? 24 : 10);
    s.coat(HOLE).put(e * 0.42, WHEELS.r, z, 0, () => s.turn([[0.27, 0.12], [0.27, 0], [0, 0]].reverse() as P[], [0, 0, 0], 14), 0, -e * Math.PI / 2);
    s.box(e * 0.36, 0.3, z, 0.04, 0.24, 0.5);
  }
  s.coat(CHROME);
  const { x: hx, a, b } = PIT, rim: V[] = [];
  const edge = (x: number, z: number): V => { let best: V = [x, 0, z], d = 1e9; for (const t of range(60, 0.2, Math.PI - 0.2)) { const p = skin(t, z), g = Math.abs(p[0] - x); if (g < d) [d, best] = [g, p]; } return [x, best[1] + 0.006, z]; };
  for (const t of range(lip, 0, Math.PI * 2)) { const c = Math.cos(t), q = Math.sin(t); rim.push(edge(pow(c, 0.36) * (hx + 0.012), (a + b) / 2 + (pow(q, 0.36) * (b - a + 0.03)) / 2)); }
  s.coat({ c: trim, rough: 0.55, kind: HIDE, grime: 0.15, vary: 0 }).tube(rim, 0.026, fine ? 9 : 5, fine ? 90 : 30);
  const floor = 0.17, foot = -0.78;
  s.coat({ c: "#2a2826", rough: 0.92, kind: RUBBER, grime: 0.5, vary: 0 });
  const inner = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, n: V) => {
    const pts: V[] = n[0] ? [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]] : n[1] ? [[x0, y0, z0], [x0, y0, z1], [x1, y0, z1], [x1, y0, z0]] : [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]];
    s.mesh(pts, [], n[0] + n[1] + n[2] > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
  };
  inner(-hx, floor, foot, hx, floor, b, [0, 1, 0]);
  s.coat({ c: trim, rough: 0.6, kind: HIDE, grime: 0.25, vary: 0 });
  for (const e of [-1, 1]) { inner(e * hx, floor, a, e * hx, PIT.y + 0.02, b, [-e, 0, 0]); inner(e * (hx - 0.04), floor, foot, e * (hx - 0.04), 0.4, a, [-e, 0, 0]); }
  inner(-hx, floor, b, hx, PIT.y + 0.04, b, [0, 0, -1]);
  inner(-hx, floor, foot, hx, 0.4, foot, [0, 0, 1]);
  s.coat({ c: trim, rough: 0.5, kind: HIDE, grime: 0.2, vary: 0.04 });
  s.box(0, 0.27, 0.36, hx * 2 - 0.03, 0.17, 0.44, 0.03);
  for (const x of [-0.235, 0.235]) {
    s.put(x, 0.5, 0.6, 0, () => s.box(0, 0, 0, 0.44, 0.36, 0.1, 0.03), -0.2);
    if (fine) for (const k of [-0.12, 0, 0.12]) s.tube([[x + k, 0.36, 0.17], [x + k, 0.362, 0.36], [x + k, 0.36, 0.5]], 0.007, 5, 6);
  }
  s.coat({ c: paint, rough: 0.28, kind: PLAIN, grime: 0.12, vary: 0 }).box(0, 0.49, -0.335, hx * 2 - 0.03, 0.15, 0.05, 0.02);
  s.coat(CHROME);
  for (const e of [-1, 1]) {
    lamp(s, e * 0.43, -1.4, 0.43, fine);
    s.put(e * 0.42, 0.42, 1.39, 0, () => { s.coat(CHROME).turn([[0.052, 0], [0.052, 0.012], [0.042, 0.016]], [0, 0, 0], 14); s.coat({ c: "#a4160f", rough: 0.2, kind: PLAIN, grime: 0, vary: 0 }).turn([[0.043, 0.014], [0.03, 0.026], [0, 0.03]], [0, 0, 0], 14); }, Math.PI / 2);
  }
  s.coat({ c: "#1c1e20", rough: 0.8, kind: RUBBER, grime: 0.3, vary: 0 });
  for (const [z, w] of [[-1.55, 0.5], [1.49, 0.52]] as P[]) s.tube(range(8, -1, 1).map((t): V => [t * w, 0.25, z + (z < 0 ? 1 : -1) * 0.13 * t * t]), 0.052, 8, 16);
  s.coat(CHROME);
  for (const [z, w] of [[-1.6, 0.46], [1.54, 0.48]] as P[]) s.tube(range(8, -1, 1).map((t): V => [t * w, 0.25, z + (z < 0 ? 1 : -1) * 0.13 * t * t]), 0.017, 6, 16);
  s.coat(HOLE).put(0, 0.32, -1.475, 0, () => s.box(0, 0, 0, 0.44, 0.085, 0.02, 0.008), 0.08);
  s.coat(CHROME); for (const y of [0.295, 0.32, 0.345]) s.bar([-0.215, y, -1.488], [0.215, y, -1.488], 0.01, 0.01);
  s.coat({ c: "#fff", rough: 0.4, kind: PRINT, grime: 0.15, vary: 0 }).print(plate, [0, 0.4, 1.432], 0.3, 0.13);
  s.coat({ c: "#efe9da", rough: 0.28, kind: PLAIN, grime: 0.15, vary: 0 });
  for (const e of [-1, 1]) s.sheet([-1, 1], range(fine ? 24 : 12, -1.36, -0.34), (u, z) => { const x = e * 0.1 + u * 0.035, t = Math.acos(-pow(x / wide(z), N / 2)), p = skin(t, z); return [x, p[1] + 0.0035, z]; }, { flip: true });
  s.coat(CHROME);
  const top = 0.86, sweep = (t: number): V => [t * 0.45, 0, -0.33 + 0.1 * t * t];
  s.tube(range(12, -1, 1).map((t): V => { const p = sweep(t); return [p[0], top - 0.05 * t ** 6, p[2] + 0.1]; }), 0.011, 6, 20);
  for (const e of [-1, 1]) { const p = sweep(e); s.tube([[p[0], 0.56, p[2] - 0.02], [p[0], top - 0.05, p[2] + 0.1]], 0.012, 6); }
  s.box(0, 0.875, -0.215, 0.17, 0.045, 0.018, 0.007);
  s.coat({ c: "#8d979b", rough: 0.06, metal: 1, kind: PLAIN, grime: 0, vary: 0 }).box(0, 0.875, -0.205, 0.155, 0.034, 0.004);
  s.coat(CHROME);
  if (!fine) {
    helm(s, [HELM[0], HELM[1], HELM[2]], false);
  }
  for (const z of [WHEELS.back]) for (const e of [-1, 1]) wheel(s, e * WHEELS.x, z, fine);
  if (!fine) for (const e of [-1, 1]) wheel(s, e * WHEELS.x, WHEELS.front, false);
  s.coat({ c: "#1b1c1d", rough: 0.9, kind: PLAIN, grime: 0.3, vary: 0 }).box(0, 0.19, 0.0, 0.7, 0.05, 2.3);
  s.coat(CHROME).tube([[0.33, 0.17, 1.0], [0.33, 0.165, 1.46]], 0.022, 8);
};
export const frontWheel = (s: Shape, e: number) => wheel(s, e * 0.001, 0, true);
export const glass = (s: Shape) => s.sheet(range(12, -1, 1), [0, 1], (t, v) => [t * 0.45, 0.555 + v * (0.3 - 0.05 * t ** 6), -0.35 + 0.1 * t * t + v * 0.12]);

const ringOf = (s: Shape, r: number, t: number, n: number, m: number, bumps: boolean) => s.sheet(range(m), range(n), (u, v) => { const a = v * Math.PI * 2, b = u * Math.PI * 2, k = t * (bumps && Math.sin(b) < -0.2 ? 1 + 0.07 * Math.sin(a * 36) : 1), q = r + Math.cos(b) * k; return [Math.sin(a) * q, Math.sin(b) * k, -Math.cos(a) * q]; }, { ring: true });
export const helm = (s: Shape, at: V, fine: boolean) => s.put(...at, 0, () => {
  s.coat({ c: "#161514", rough: 0.42, kind: PLAIN, grime: 0.15, vary: 0 });
  ringOf(s, HELM_R, 0.0125, fine ? 108 : 20, fine ? 12 : 5, fine);
  s.coat(CHROME);
  for (const a of [0.5 * Math.PI, 1.0 * Math.PI, 1.5 * Math.PI]) for (const k of fine ? [-0.012, 0.012] : [0]) s.tube([[Math.sin(a) * 0.035 + Math.cos(a) * k, -0.022, -Math.cos(a) * 0.035 + Math.sin(a) * k], [Math.sin(a) * (HELM_R - 0.004) + Math.cos(a) * k, 0, -Math.cos(a) * (HELM_R - 0.004) + Math.sin(a) * k]], fine ? 0.0042 : 0.009, fine ? 8 : 4);
  s.turn([[0.045, -0.04], [0.047, -0.02], [0.042, -0.012], [0, -0.01]], [0, 0, 0], fine ? 28 : 10);
}, Math.PI / 2 - HELM_TILT);
export const dash = (s: Shape, at: Record<string, number[]>) => {
  s.put(0, 0.525, -0.262, 0, () => {
    s.coat({ c: "#2c2c2b", rough: 0.6, metal: 0.4, kind: BRUSHED, grime: 0.2, vary: 0 }).box(0, 0, -0.012, 0.88, 0.125, 0.02, 0.006);
    for (const [name, x, r] of [["speed", 0.035, 0.052], ["fuel", 0.128, 0.031], ["heat", 0.2, 0.031]] as [string, number, number][]) s.put(x, 0, 0.002, 0, () => {
      s.coat(CHROME).turn([[r + 0.006, -0.002], [r + 0.006, 0.006], [r, 0.009], [r - 0.002, 0.003]], [0, 0, 0], 32);
      s.coat({ c: "#fff", rough: 0.35, kind: PRINT, grime: 0.05, vary: 0 }).disc(at[name], r, 0.0025, 32);
    }, Math.PI / 2);
    s.coat({ c: "#fff", rough: 0.5, kind: PRINT, grime: 0.25, vary: 0 }).print(at.rules, [0.325, 0, 0.0], 0.18, 0.056);
    s.coat(CHROME); for (const [x, y] of [[-0.42, 0.045], [0.42, 0.045], [-0.42, -0.045], [0.42, -0.045]]) s.bead(x, y, 0, 0.0055, [0, 0, 1], 0.4);
    for (const x of [-0.36, -0.32]) s.put(x, 0, 0, 0, () => s.turn([[0.011, 0], [0.011, 0.012], [0.008, 0.016], [0, 0.017]], [0, 0, 0], 14), Math.PI / 2);
  }, -0.5);
  s.coat(CHROME).tube([[HELM[0], HELM[1] - 0.03, HELM[2] - 0.02], [HELM[0], 0.45, -0.36]], 0.017, 10);
};
export const hand = (s: Shape, l: number) => { s.coat({ c: "#c5301f", rough: 0.4, kind: PLAIN, grime: 0, vary: 0 }).box(0, 0.007, -l * 0.42, 0.0028, 0.0012, l); s.coat(DARK).turn([[0.005, 0.004], [0.005, 0.009], [0, 0.01]], [0, 0, 0], 12); };
export const pedal = (s: Shape) => {
  s.coat(CHROME).box(0, 0.13, 0, 0.085, 0.2, 0.012, 0.004);
  s.coat(DARK).box(0, 0.13, 0.009, 0.075, 0.185, 0.01, 0.003);
  for (let i = 0; i < 7; i++) s.box(0, 0.055 + i * 0.025, 0.016, 0.07, 0.009, 0.006, 0.002);
  s.coat(CHROME).tube([[-0.05, 0, -0.005], [0.05, 0, -0.005]], 0.009, 8);
};

const HAIR = ["#2a1c14", "#5a3a22", "#8a6a42", "#1a1614", "#6b6a68"], CLOTH = ["#d8d2c4", "#3f6c8f", "#a5423a", "#5c7a4f", "#d9a441", "#7a5a86"], FLESH = ["#c98f6d", "#8a5a3e", "#dba888", "#a8714f"];
export const rider = (s: Shape, x: number, size: number, seed: number) => {
  const skinTone = { c: FLESH[seed % 4], rough: 0.6, kind: HIDE, grime: 0, vary: 0 }, cloth = { c: CLOTH[seed % 6], rough: 0.85, kind: HIDE, grime: 0.05, vary: 0 };
  s.put(x, 0.36, 0.42, 0, () => {
    const k = size;
    s.coat(cloth).sheet(range(12), range(7), (u, v) => { const a = u * Math.PI * 2, w = [0.14, 0.15, 0.145, 0.155, 0.17, 0.16, 0.075, 0.05][Math.round(v * 7)], d = [0.12, 0.115, 0.1, 0.1, 0.1, 0.085, 0.055, 0.05][Math.round(v * 7)]; return [Math.sin(a) * w * k, [0, 0.08, 0.17, 0.27, 0.36, 0.42, 0.455, 0.49][Math.round(v * 7)] * k, Math.cos(a) * d * k + 0.05 - v * 0.04]; }, { ring: true });
    s.coat({ c: "#3a4250", rough: 0.9, kind: HIDE, grime: 0.1, vary: 0 });
    for (const e of [-1, 1]) { s.tube([[e * 0.08 * k, 0.05, 0.02], [e * 0.1 * k, 0.12 * k, -0.28 * k], [e * 0.1 * k, 0.09 * k, -0.42 * k]], 0.068 * k, 7, 6); s.tube([[e * 0.1 * k, 0.1 * k, -0.4 * k], [e * 0.1 * k, -0.16, -0.62 * k]], 0.05 * k, 6); }
    for (const e of [-1, 1]) {
      const hands: V = x < 0 ? [e * 0.13, 0.31, -0.44] : [e * 0.11 * k, 0.14 * k, -0.24 * k], elbow: V = [e * 0.24 * k, 0.2 * k, -0.1 * k];
      s.coat(cloth).tube([[e * 0.15 * k, 0.4 * k, 0.02], elbow], (f) => (0.052 - 0.01 * f) * k, 7, 4);
      s.coat(skinTone).tube([elbow, hands], (f) => (0.038 - 0.012 * f) * k, 7, 4); s.ball(...hands, 0.036 * k, 8);
    }
    s.coat(skinTone).tube([[0, 0.46 * k, 0.01], [0, 0.58 * k, 0]], 0.045 * k, 8);
    s.put(0, 0.655 * k, -0.012, 0, () => {
      s.sheet(range(14), range(10), (u, v) => { const a = u * Math.PI * 2, p = (v - 0.5) * Math.PI, c = Math.cos(p), y = Math.sin(p), jaw = y < 0 ? 1 + y * 0.28 : 1; return [Math.sin(a) * c * 0.082 * jaw * k, y * 0.118 * k, Math.cos(a) * c * 0.098 * jaw * k]; }, { ring: true });
      s.coat({ c: HAIR[seed % 5], rough: 0.75, kind: HIDE, grime: 0, vary: 0 }).sheet(range(16), range(8), (u, v) => { const a = u * Math.PI * 2, front = Math.cos(a) < -0.35, p = (front ? 0.62 : -0.35 - 0.25 * (seed % 2)) + v * ((Math.PI / 2) - (front ? 0.62 : -0.35 - 0.25 * (seed % 2))), c = Math.cos(p); return [Math.sin(a) * c * 0.093 * k, Math.sin(p) * 0.13 * k, Math.cos(a) * c * 0.108 * k + 0.004]; }, { ring: true });
      s.coat({ c: "#1a1512", rough: 0.3, kind: PLAIN, grime: 0, vary: 0 }); for (const e of [-1, 1]) s.ball(e * 0.031 * k, 0.012 * k, -0.088 * k, 0.0095 * k, 6);
      s.coat(skinTone).ball(0, -0.012 * k, -0.098 * k, 0.014 * k, 6);
    });
  });
};
export const GLOW = LAMP;
