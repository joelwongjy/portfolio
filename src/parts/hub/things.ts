import * as T from "three";

import { BOTTLE, BRASS, CREAM, dye, IRON, lit, OLIVE, SLAT, type Hue, type Kit } from "./kit";
import type { V } from "./soup";

const ring = (n: number, f: (c: number, s: number, a: number) => void, turn = 0) => { for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2 + turn; f(Math.cos(a), Math.sin(a), a); } };

export const globe = (k: Kit, hue: Hue | null) => {
  const s = k.ware, top = 3.42, q = Math.PI / 4;
  s.paint(OLIVE);
  s.turn([[0.36, -0.1], [0.36, 0.09], [0.33, 0.12], [0.325, 0.2], [0.29, 0.235], [0.255, 0.3], [0.215, 0.42], [0.2, 0.8], [0.225, 0.83], [0.235, 0.88], [0.2, 0.92], [0.16, 0.95]], [0, 0, 0], 8, { phase: q / 2, sharp: 0.3 });
  ring(4, (c, n, a) => s.at(c * 0.193, 0.6, n * 0.193, Math.PI / 2 - a, () => s.box([0.1, 0.27, 0.014], [0, 0, 0], 0.005, [-0.04, 0, 0])), q);
  s.turn([[0.16, 0.94], [0.165, 0.97], [0.14, 1.0], [0.112, 1.02], [0.125, 1.045], [0.108, 1.075]], [0, 0, 0], 16);
  s.turn([[0.099, 1.07], [0.07, top - 0.3]], [0, 0, 0], 36, { flute: 0.17, count: 12, from: 0, to: 9 });
  s.turn([[0.071, top - 0.31], [0.09, top - 0.29], [0.09, top - 0.26], [0.073, top - 0.24], [0.082, top - 0.13], [0.125, top - 0.05], [0.14, top - 0.03], [0.14, top], [0.09, top + 0.02], [0.08, top + 0.05], [0.115, top + 0.075], [0.12, top + 0.1], [0.075, top + 0.11]], [0, 0, 0], 12, { whole: true });
  ring(6, (c, n) => s.tube([[c * 0.078, top - 0.23, n * 0.078], [c * 0.098, top - 0.13, n * 0.098], [c * 0.145, top - 0.055, n * 0.145], [c * 0.158, top - 0.085, n * 0.158]], (f) => 0.015 * (1 - f * 0.5), 4));
  s.paint(lit("#eee6d6", 0.3)).ball(0.215, [0, top + 0.3, 0], 16);
  if (hue) {
    s.paint(OLIVE).hoop(0.24, 0.012, [0, 1.92, 0], "y", 16, 4);
    ring(4, (c, n) => s.tube([[c * 0.08, 1.8, n * 0.08], [c * 0.24, 1.92, n * 0.24]], 0.009, 4));
    k.bloom([0, 2.13, 0], 0.36, 60, 78, hue, 0.8, 14);
  }
};

export const lantern = (k: Kit, hue: Hue) => {
  const s = k.ware, top = 3.0;
  s.paint(IRON);
  s.turn([[0.25, -0.1], [0.25, 0.1], [0.22, 0.13], [0.21, 0.24], [0.17, 0.29], [0.155, 0.7], [0.175, 0.73], [0.17, 0.79], [0.12, 0.84]], [0, 0, 0], 8, { phase: Math.PI / 8, sharp: 0.3 });
  s.turn([[0.105, 0.83], [0.11, 0.87], [0.078, 0.91]], [0, 0, 0], 14);
  s.turn([[0.075, 0.9], [0.052, top - 0.12]], [0, 0, 0], 30, { flute: 0.18, count: 10, from: 0, to: 9 });
  s.turn([[0.052, top - 0.13], [0.072, top - 0.11], [0.072, top - 0.08], [0.056, top - 0.06], [0.06, top], [0.1, top + 0.07], [0.105, top + 0.1], [0.05, top + 0.12], [0.04, top + 0.2]], [0, 0, 0], 14, { whole: true });
  ring(3, (c, n) => s.tube([[c * 0.035, top + 0.13, n * 0.035], [c * 0.13, top + 0.12, n * 0.13], [c * 0.15, top + 0.22, n * 0.15]], 0.01, 4, 6));
  const b = top + 0.22, t = b + 0.5;
  s.turn([[0.02, b - 0.03], [0.15, b - 0.01], [0.155, b + 0.02], [0.13, b + 0.03]], [0, 0, 0], 6, { sharp: 0.3, whole: true });
  ring(6, (c, n) => s.tube([[c * 0.135, b, n * 0.135], [c * 0.215, t, n * 0.215]], s.mid ? 0.0136 : 0.0105, 4));
  s.paint(lit("#e6d8b4", 0.35)).turn([[0.122, b + 0.02], [0.2, t]], [0, 0, 0], 6, { sharp: 0.2, whole: true });
  s.paint(IRON).turn([[0.2, t - 0.02], [0.245, t], [0.245, t + 0.03], [0.2, t + 0.05], [0.12, t + 0.2], [0.075, t + 0.23], [0.07, t + 0.29], [0.095, t + 0.3], [0.06, t + 0.36], [0.02, t + 0.39], [0.016, t + 0.44], [0.032, t + 0.47], [0.002, t + 0.55]], [0, 0, 0], 6, { sharp: 0.3, whole: true });
  ring(6, (c, n) => s.ball(0.017, [c * 0.236, t + 0.05, n * 0.236], 5));
  for (const e of [-1, 1]) {
    s.paint(IRON).tube([[e * 0.05, 2.5, 0], [e * 0.2, 2.62, 0], [e * 0.34, 2.56, 0]], 0.012, 5, 7);
    s.tube([[e * 0.34, 2.56, 0], [e * 0.34, 2.36, 0]], 0.005, 3);
    k.bloom([e * 0.34, 2.12, 0], 0.28, 36, 52, hue, 0.95, 8);
  }
};

export const torch = (k: Kit, long: boolean) => {
  const s = k.ware, top = long ? 2.75 : 1.5, gold = dye("#7a6230", 0.5, 0.5, 0.6);
  s.paint(IRON).turn(long ? [[0.2, -0.1], [0.2, 0.06], [0.16, 0.1], [0.14, 0.4], [0.16, 0.43], [0.1, 0.5]] : [[0.16, -0.02], [0.16, 0.05], [0.1, 0.09], [0.06, 0.14]], [0, 0, 0], 8, { sharp: 0.3 });
  s.paint(gold).turn([[0.05, 0.1], [0.046, top - 0.3], [0.065, top - 0.28], [0.065, top - 0.24], [0.045, top - 0.22], [0.045, top]], [0, 0, 0], 8, { sharp: 0.3 });
  s.paint(IRON);
  const y = long ? 0.5 : 0.1;
  ring(4, (c, n) => { s.tube([[c * 0.05, y + 0.62, n * 0.05], [c * 0.1, y + 0.45, n * 0.1], [c * 0.2, y + 0.2, n * 0.2], [c * 0.21, y + 0.04, n * 0.21], [c * 0.12, y + 0.02, n * 0.12], [c * 0.12, y + 0.12, n * 0.12]], 0.014, 3, 8); s.tube([[c * 0.045, top - 0.24, n * 0.045], [c * 0.13, top - 0.16, n * 0.13], [c * 0.12, top - 0.02, n * 0.12]], 0.01, 3, 4); }, Math.PI / 4);
  const p = Math.PI / 4;
  s.turn([[0.02, top - 0.03], [0.17, top], [0.175, top + 0.03], [0.15, top + 0.04]], [0, 0, 0], 4, { phase: p, sharp: 0.2 });
  s.paint(lit("#c98a2c", 0.75)).turn([[0.14, top + 0.03], [0.2, top + 0.42]], [0, 0, 0], 4, { phase: p, sharp: 0.2 });
  s.paint(IRON);
  ring(4, (c, n) => s.tube([[c * 0.15, top + 0.02, n * 0.15], [c * 0.212, top + 0.44, n * 0.212]], 0.013, 4), p);
  ring(4, (c, n) => s.tube([[c * 0.103, top + 0.02, n * 0.103], [c * 0.148, top + 0.44, n * 0.148]], 0.007, 3));
  s.turn([[0.168, top + 0.21], [0.182, top + 0.225], [0.17, top + 0.24]], [0, 0, 0], 4, { phase: p, sharp: 0.2 });
  s.turn([[0.21, top + 0.41], [0.29, top + 0.42], [0.29, top + 0.45], [0.2, top + 0.52], [0.11, top + 0.66], [0.05, top + 0.72], [0.02, top + 0.76], [0.035, top + 0.79], [0.002, top + 0.87]], [0, 0, 0], 4, { phase: p, sharp: 0.3, whole: true });
  ring(4, (c, n) => s.turn([[0.02, 0], [0.026, 0.03], [0.001, 0.09]], [c * 0.27, top + 0.45, n * 0.27], 4), p);
};

export const bench = (k: Kit) => {
  const s = k.ware, w = 0.88;
  for (const e of [-w, w]) {
    const p = (z: number, y: number): V => [e, y, z];
    s.paint(BOTTLE);
    s.tube([p(-0.31, 0.015), p(-0.23, 0.05), p(-0.2, 0.2), p(-0.14, 0.34), p(-0.13, 0.4)], (f) => 0.024 - 0.005 * f, 4, 6);
    s.tube([p(0.31, 0.015), p(0.24, 0.05), p(0.2, 0.18), p(0.24, 0.3), p(0.21, 0.4)], (f) => 0.024 - 0.005 * f, 4, 6);
    s.tube([p(0.26, 0.4), p(0.05, 0.375), p(-0.13, 0.395), p(-0.18, 0.5), p(-0.25, 0.72), p(-0.31, 0.89), p(-0.36, 0.9)], 0.018, 4, 9);
    s.tube([p(-0.22, 0.6), p(-0.05, 0.665), p(0.14, 0.64), p(0.27, 0.62), p(0.3, 0.56), p(0.25, 0.53), p(0.22, 0.57)], 0.017, 4, 8);
    s.tube([p(0.22, 0.41), p(0.17, 0.49), p(0.23, 0.62)], 0.014, 3, 4);
    s.tube([p(-0.14, 0.42), p(-0.02, 0.6), p(0.1, 0.58), p(0.11, 0.48), p(0.03, 0.46), p(0.02, 0.52)], 0.0125, 3, 8);
    s.tube([p(-0.16, 0.24), p(-0.02, 0.3), p(0.1, 0.2), p(0.21, 0.22)], 0.0135, 3, 5);
    s.hoop(0.05, 0.009, [e, 0.335, 0.04], "x", 8, 3);
    for (const z of [-0.3, 0.3]) s.box([0.06, 0.02, 0.09], [e, 0.008, z], 0.004);
  }
  s.paint(BOTTLE).tube([[-w, 0.24, -0.03], [w, 0.24, -0.03]], 0.009, 4);
  const line: [number, number, number][] = [[0.265, 0.418, 0.25], [0.19, 0.413, 0.05], [0.115, 0.4, 0.04], [0.04, 0.394, 0], [-0.035, 0.398, -0.06], [-0.11, 0.416, -0.3], [-0.172, 0.525, -1.27], [-0.2, 0.605, -1.27], [-0.228, 0.685, -1.27], [-0.257, 0.765, -1.24], [-0.29, 0.845, -1.18]];
  for (const [z, y, a] of line) s.paint(SLAT).box([w * 2 + 0.09, 0.03, 0.058], [0, y + 0.012 * Math.cos(a), z + 0.02 * Math.sin(-a)], 0.007, [-a, 0, (s.r() - 0.5) * 0.003]);
};

export const bin = (k: Kit) => {
  const s = k.ware, [w, d, h] = [0.56, 0.5, 0.92], sage = dye("#a4ad8b", 0.44, 0.2, 0.7);
  const arch = (x: number, y: number) => { const q = new T.Shape(); q.moveTo(-x / 2, 0); q.lineTo(x / 2, 0); q.lineTo(x / 2, y); q.absellipse(0, y, x / 2, x * 0.34, 0, Math.PI, false, 0); q.lineTo(-x / 2, 0); return q; };
  s.paint(dye("#3a3f34", 0.6, 0.4, 0.9)).box([w + 0.03, 0.06, d + 0.03], [0, 0.03, 0], 0.01);
  s.paint(dye("#d3cab0", 0.44, 0.06, 0.8)).slab(arch(w, h - 0.06), d, [0, 0.06, -d / 2], [0, 0, 0], 6);
  for (const f of [0, Math.PI]) k.put(0, 0, 0, f, () => {
    s.paint(sage).slab(arch(w - 0.11, 0.09), 0.006, [0, h - 0.12, d / 2], [0, 0, 0], 4);
    s.paint(dye("#101210", 0.8, 0, 0)).box([0.27, 0.13, 0.006], [0, h - 0.035, d / 2 + 0.008], 0.002);
    s.paint(sage).box([0.27, 0.125, 0.012], [0, h - 0.03, d / 2 + 0.018], 0.004, [0.14, 0, 0]);
    k.panel("bin", [0, 0.43, d / 2 + 0.006], 0.45, 0.675);
    for (const x of [-1, 1]) s.paint(CREAM).box([0.02, 0.74, 0.016], [x * 0.247, 0.44, d / 2 + 0.006], 0.004);
  });
  for (const e of [-1, 1]) { s.paint(sage).box([0.008, 0.58, 0.3], [e * (w / 2 + 0.003), 0.44, 0], 0.003); s.paint(CREAM); for (const z of [-1, 1]) s.box([0.014, 0.62, 0.02], [e * (w / 2 + 0.006), 0.44, z * 0.16], 0.004); }
};

export const hydrant = (k: Kit) => {
  const s = k.ware, red = dye("#8f241c", 0.4, 0.6, 0.7);
  s.paint(dye("#6e6a62", 0.8, 0.5, 0.9)).turn([[0.17, 0], [0.17, 0.03], [0.12, 0.04]], [0, 0, 0], 16);
  s.paint(red).turn([[0.13, 0.03], [0.13, 0.07], [0.105, 0.085], [0.1, 0.14], [0.095, 0.44], [0.108, 0.47], [0.108, 0.52], [0.135, 0.535], [0.135, 0.565], [0.112, 0.58], [0.11, 0.62], [0.085, 0.68], [0.05, 0.715], [0.03, 0.725], [0.03, 0.765], [0.001, 0.77]], [0, 0, 0], 18);
  ring(8, (c, n) => { s.ball(0.013, [c * 0.15, 0.04, n * 0.15], 5); s.ball(0.011, [c * 0.12, 0.572, n * 0.12], 5); });
  for (const a of [0, Math.PI / 2, Math.PI]) { const b = a === Math.PI / 2 ? 1.35 : 1; s.at(0, 0.47, 0, a, () => { s.paint(red).turn([[0.045 * b, 0.08], [0.045 * b, 0.13], [0.056 * b, 0.135], [0.056 * b, 0.165], [0.03, 0.18], [0.016, 0.185], [0.016, 0.205], [0.001, 0.206]], [0, 0, 0], 12); }, 1, [Math.PI / 2, 0, 0]); }
};

export const letterbox = (k: Kit) => {
  const s = k.ware, green = dye("#434f2e", 0.4, 0.24, 0.65), [w, d] = [0.44, 0.34];
  s.paint(green).turn([[0.18, 0], [0.18, 0.05], [0.13, 0.08], [0.07, 0.12], [0.052, 0.17], [0.05, 0.6], [0.075, 0.64], [0.14, 0.69]], [0, 0, 0], 20, { flute: 0.18, count: 10, from: 0.16, to: 0.61 });
  const q = new T.Shape(); q.moveTo(-w / 2, 0); q.lineTo(w / 2, 0); q.lineTo(w / 2, 0.44); q.absellipse(0, 0.44, w / 2, 0.15, 0, Math.PI, false, 0); q.lineTo(-w / 2, 0);
  s.slab(q, d, [0, 0.69, -d / 2], [0, 0, 0], 12);
  s.box([w + 0.04, 0.03, d + 0.04], [0, 0.695, 0], 0.008);
  for (const f of [0, Math.PI]) k.put(0, 0, 0, f, () => {
    k.panel("letters", [0, 0.95, d / 2 + 0.006], 0.38, 0.19);
    s.paint(dye("#12140f", 0.8, 0, 0)).box([0.28, 0.034, 0.006], [0, 1.13, d / 2 + 0.003], 0.002);
    s.paint(BRASS).box([0.32, 0.03, 0.01], [0, 1.163, d / 2 + 0.018], 0.004, [-0.7, 0, 0]);
    s.paint(green).box([0.3, 0.12, 0.01], [0, 0.785, d / 2 + 0.004], 0.004);
  });
};

export const tap = (k: Kit) => {
  const s = k.ware;
  s.paint(BOTTLE).turn([[0.24, 0], [0.24, 0.06], [0.2, 0.09], [0.13, 0.14], [0.1, 0.2], [0.09, 0.55], [0.12, 0.6], [0.16, 0.66]], [0, 0, 0], 16, { flute: 0.14, count: 8, from: 0.18, to: 0.56 });
  s.turn([[0.1, 0.64], [0.21, 0.7], [0.265, 0.78], [0.275, 0.815], [0.26, 0.82]], [0, 0, 0], 24);
  s.paint({ c: "#9a9c98", k: [1, 0.3, 0.1, 0.3] }).turn([[0.262, 0.818], [0.235, 0.79], [0.16, 0.75], [0.03, 0.735], [0.001, 0.735]], [0, 0, 0], 24);
  s.paint(BRASS).turn([[0.03, 0.73], [0.026, 0.86], [0.034, 0.87], [0.034, 0.885], [0.001, 0.9]], [-0.19, 0, 0], 10);
  s.tube([[-0.19, 0.87, 0], [-0.15, 0.9, 0], [-0.12, 0.88, 0]], 0.009, 6, 5); s.ball(0.02, [0, 0.72, 0.265], 8);
  k.panel("tap", [0, 0.42, 0.1], 0.13, 0.13);
};

export const pole = (k: Kit) => {
  const s = k.ware, dull = dye("#2e3a2c", 0.6, 0.2, 0.5), h = 8.4;
  s.paint(dull).turn([[0.24, -0.1], [0.24, 0.03], [0.16, 0.05], [0.15, 0.4], [0.115, 0.44], [0.065, h]], [0, 0, 0], 12, { sharp: 0.3 });
  s.box([1.7, 0.07, 0.07], [0, h - 0.25, 0], 0); s.box([1.2, 0.06, 0.06], [0, h - 1.0, 0], 0);
  const lamp = (x: number, y: number, yaw: number) => s.at(x, y, 0.1, yaw, () => { s.paint(dye("#1b1e1b", 0.6, 0.1, 0.4)).turn([[0.001, -0.17], [0.075, -0.16], [0.09, -0.08], [0.1, 0.13], [0.115, 0.15], [0.115, 0.17], [0.09, 0.16]], [0, 0, 0], 10); s.paint(dye("#7d8588", 0.12, 0, 0)).turn([[0.092, 0.14], [0.001, 0.145]], [0, 0, 0], 10); s.paint(dye("#1b1e1b", 0.6, 0.1, 0.4)).box([0.26, 0.03, 0.02], [0, 0, -0.1], 0); }, 1, [2.1, 0, 0]);
  for (let j = 0; j < 4; j++) lamp(-0.72 + j * 0.48, h - 0.42, (j - 1.5) * 0.25);
  for (let j = 0; j < 2; j++) lamp(-0.4 + j * 0.8, h - 1.17, j - 0.5);
};

export const signpost = (k: Kit) => {
  const s = k.ware;
  s.paint(BOTTLE).turn([[0.17, -0.05], [0.17, 0.06], [0.11, 0.1], [0.09, 0.4], [0.055, 0.46], [0.045, 2.62], [0.07, 2.65], [0.07, 2.69], [0.03, 2.72], [0.055, 2.78], [0.05, 2.84], [0.001, 2.93]], [0, 0, 0], 14);
  const arm = (name: "street" | "bridge" | "yard" | "beds", y: number, yaw: number) => k.put(0, y, 0, yaw, () => {
    s.paint(CREAM).box([0.94, 0.19, 0.026], [0.54, 0, 0], 0.005);
    s.paint(BOTTLE).tube([[0.05, 0.13, 0], [0.4, 0.11, 0], [0.55, 0.16, 0]], 0.008, 4, 8);
    for (const f of [1, -1]) k.panel(name, [0.54, 0, f * 0.0145], 0.9, 0.185, f > 0 ? 0 : Math.PI);
  });
  arm("bridge", 2.42, Math.PI / 2); arm("yard", 2.18, Math.PI / 2 + 0.25); arm("street", 2.3, -Math.PI / 2); arm("beds", 1.98, 0.2);
};

export const rail = (k: Kit, pts: V[], o: { high: number; gap?: number; scroll?: boolean; post?: number }) => {
  const s = k.ware, lite = s.fine < 1, { high, post = 1.8 } = o, gap = (o.gap ?? 0.12) * (s.fine < 0.2 ? 4 : lite ? 2.1 : 1), scroll = o.scroll && !lite;
  s.paint(IRON);
  const low = 0.09, top = scroll ? high - 0.17 : high - 0.03;
  const flat = (a: T.Vector3, b: T.Vector3, y: number, w: number, h: number) => { const d = b.clone().sub(a), l = d.length(); s.at((a.x + b.x) / 2, (a.y + b.y) / 2 + y, (a.z + b.z) / 2, Math.atan2(-d.z, d.x), () => s.box([l + 0.01, h, w], [0, 0, 0], 0), 1, [0, 0, 0]); };
  let run = 0;
  for (let j = 0; j < pts.length - 1; j++) {
    const [a, b] = [new T.Vector3(...pts[j]), new T.Vector3(...pts[j + 1])], l = a.distanceTo(b), n = Math.max(1, Math.round(l / gap)), at = (f: number) => a.clone().lerp(b, f);
    flat(a, b, high, 0.045, 0.022); flat(a, b, low, 0.02, 0.022);
    if (scroll) flat(a, b, top, 0.018, 0.016);
    for (let q = 0; q < n; q++) { const p = at((q + 0.5) / n); s.tube([[p.x, p.y + low, p.z], [p.x, p.y + top, p.z]], s.fine < 0.2 ? 0.0191 : lite ? 0.0136 : 0.0085, 3, 0, false); }
    for (let d = post - run; d < l + 0.001; d += post) { const p = at(Math.min(1, d / l)); s.box([0.045, high + 0.06, 0.045], [p.x, p.y + high / 2, p.z], 0); s.ball(0.034, [p.x, p.y + high + 0.06, p.z], 5); run = l - d; }
    if (post - run > l) run += l;
    if (scroll) { const m = Math.max(1, Math.round(l / 0.3)), mid = (high + top) / 2, dx = (b.x - a.x) / l, dz = (b.z - a.z) / l; for (let q = 0; q < m; q++) { const p = at((q + 0.5) / m), e = (q % 2 ? -1 : 1); s.tube([-1, -0.5, 0.1, 0.75, 0.8, 0.4].map((u, i): V => [p.x + dx * u * 0.15, p.y + mid + e * [0.062, 0.0, -0.058, -0.02, 0.05, 0.04][i], p.z + dz * u * 0.15]), 0.0065, 3, 0, false); } }
  }
  const p = pts[0]; s.box([0.045, high + 0.06, 0.045], [p[0], p[1] + high / 2, p[2]], 0); s.ball(0.034, [p[0], p[1] + high + 0.06, p[2]], 5);
};

export const chain = (k: Kit, pts: V[], rope: boolean) => {
  const s = k.ware;
  pts.forEach((p, j) => {
    if (rope) s.paint({ c: "#6b5138", k: [2, 0.8, 0.5, 0.8] }).turn([[0.055, -0.05], [0.055, 0.68], [0.066, 0.7], [0.066, 0.75], [0.04, 0.79], [0.001, 0.8]], p, 8);
    else s.paint(IRON).turn([[0.085, -0.02], [0.08, 0.04], [0.036, 0.09], [0.03, 0.72], [0.048, 0.75], [0.028, 0.8], [0.044, 0.86], [0.001, 0.93]], p, 7);
    const n = pts[j + 1];
    if (!n) return;
    const h = rope ? 0.66 : 0.75, l = Math.hypot(n[0] - p[0], n[2] - p[2]);
    s.paint(rope ? { c: "#a8906a", k: [2, 0.95, 0, 0.6] } : dye("#1d211e", 0.5, 0.3, 0.4)).tube([0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map((f): V => [p[0] + (n[0] - p[0]) * f, p[1] + (n[1] - p[1]) * f + h - 0.11 * l * (1 - (2 * f - 1) ** 2) * 0.8, p[2] + (n[2] - p[2]) * f]), s.fine < 1 ? 0.0136 : rope ? 0.017 : 0.011, 3, 0, false);
  });
};

const PALE = dye("#a9cfc0", 0.6, 0.05, 0.4), SAGE = dye("#6d9484", 0.55, 0.12, 0.45), SILVERY = dye("#c3d8d2", 0.6, 0.05, 0.3);
export const pen = (k: Kit, p: [number, number][], picture: number, y: number) => {
  const s = k.ware, h = 2.5;
  p.forEach((a, i) => {
    const b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]), out = p.reduce((n, q) => n + (q[0] - a[0]) * Math.sin(yaw) + (q[1] - a[1]) * Math.cos(yaw), 0) > 0 ? -1 : 1;
    k.put(a[0], y, a[1], 0, () => {
      s.paint(SAGE).box([0.13, h + 0.16, 0.13], [0, h / 2 + 0.03, 0], 0.006, [0, yaw, 0]);
      s.turn([[0.09, h + 0.1], [0.09, h + 0.13], [0.055, h + 0.15], [0.001, h + 0.48]], [0, 0, 0], 4, { sharp: 0.3, phase: Math.PI / 4 - yaw });
    });
    const main = i === picture, wide = main ? 2.5 : 0, n = Math.max(1, Math.round((l - wide) / 1.35)), w = (l - wide) / n, cells = Array.from({ length: n }, () => w);
    if (main) cells.splice(n - 1, 0, wide);
    let run = 0;
    for (const c of cells) {
      const f = (run + c / 2) / l, big = main && c === wide;
      run += c;
      k.put(a[0] + (b[0] - a[0]) * f, y, a[1] + (b[1] - a[1]) * f, yaw, () => {
        const z = out * 0.03;
        s.paint(PALE).box([c, h, 0.05], [0, h / 2 - 0.02, 0], 0);
        s.paint(SAGE).box([0.09, h, 0.085], [c / 2, h / 2 - 0.02, 0], 0.004); s.box([c, 0.12, 0.09], [0, h - 0.06, 0], 0.004); s.box([c, 0.035, 0.15], [0, h + 0.015, 0], 0.004); s.box([c, 0.14, 0.08], [0, 0.06, 0], 0.004);
        const u = big ? 1.78 : Math.min(0.76, c - 0.42), t = big ? 1.22 : 1.16, m = big ? 1.42 : 1.45;
        if (u < 0.3) return;
        for (const e of [-1, 1]) { s.box([u + 0.15, 0.075, 0.05], [0, m + (e * (t + 0.075)) / 2, z], 0.006); s.box([0.075, t, 0.05], [(e * (u + 0.075)) / 2, m, z], 0.006); }
        if (big) {
          k.panel("pond", [0, m, z + out * 0.012], u, t, out > 0 ? 0 : Math.PI);
          k.panel("pondcard", [0, 0.48, z + out * 0.012], 0.62, 0.33, out > 0 ? 0 : Math.PI);
          for (const x of [-0.72, 0, 0.72]) { s.paint(IRON).tube([[x - 0.17, 2.27, z + out * 0.13], [x + 0.17, 2.27, z + out * 0.13]], 0.062, 10); s.box([0.05, 0.05, 0.14], [x, 2.29, z + out * 0.05], 0.004); }
          return;
        }
        if (s.fine < 0.2) { s.paint(SILVERY).box([u, t, 0.02], [0, m, z], 0); return; }
        const gap = s.fine === 1 ? 0.105 : 0.21;
        s.paint(SILVERY);
        for (const e of [-1, 1]) for (let q = gap / 2; q < u + t; q += gap) {
          const [q0, q1] = [Math.max(0, q - t), Math.min(u, q)], long = (q1 - q0) * Math.SQRT2;
          s.box([long, 0.026, 0.008], [e * ((q0 + q1) / 2 - u / 2), m - t / 2 + q - (q0 + q1) / 2, z + out * (0.004 + e * 0.004)], 0, [0, 0, (-e * Math.PI) / 4]);
        }
      });
    }
  });
};
export const sail = (k: Kit) => {
  const s = k.ware, r = 1.75;
  s.paint(CREAM).turn([[0.045, 0], [0.04, 3.05], [0.02, 3.12], [0.001, 3.14]], [0, 0, 0], 10);
  ring(4, (c, n, a) => {
    s.paint(CREAM).tube([[0, 2.5, 0], [c * 0.75, 2.86, n * 0.75]], 0.016, 5);
    k.print.paint({ c: "#f6f3ea", wash: 0.02 });
    k.cloth("linen", (u, v) => { const e = a + (1 - u) * (Math.PI / 2), m = Math.abs(u - 0.5) * 2, w = (0.02 + v * 0.98) * r * (0.62 + 0.38 * m ** 1.6); return [Math.cos(e) * w, 3.1 - 0.42 * Math.sin(Math.min(1, v * 1.05) * Math.PI * 0.75) * (1 - m * 0.55) + 0.12 * v * v * m, Math.sin(e) * w]; }, 8, 6, (_u, v) => v * 0.06, 0.8);
  });
};
