import * as T from "three";

import { CELL } from "./leaves";
import { BRASS, IRON, type Hue, type Kit } from "./kit";
import type { V } from "./soup";

const post = (k: Kit, top: number) => {
  const s = k.paint;
  s.paint(IRON);
  s.turn([[0.185, -0.14], [0.185, 0.1], [0.172, 0.125], [0.172, 0.2], [0.15, 0.235], [0.142, 0.26], [0.132, 0.6], [0.146, 0.625], [0.15, 0.665], [0.138, 0.69], [0.112, 0.73]], [0, 0, 0], 8, { phase: Math.PI / 8, sharp: 0.3 });
  for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2; s.at(Math.cos(a) * 0.128, 0.42, Math.sin(a) * 0.128, Math.PI / 2 - a, () => { s.box([0.062, 0.25, 0.012], [0, 0, 0], 0.005, [-0.03, 0, 0]); s.ball(0.013, [0, 0.0, 0.008], 6); }); }
  s.turn([[0.112, 0.72], [0.118, 0.745], [0.112, 0.77], [0.084, 0.79], [0.078, 0.83], [0.092, 0.85], [0.092, 0.87], [0.07, 0.895]], [0, 0, 0], 20);
  s.turn([[0.068, 0.89], [0.066, 0.93], [0.047, top - 0.08], [0.045, top - 0.04]], [0, 0, 0], 60, { flute: 0.2, count: 12, from: 0.92, to: top - 0.07 });
  s.turn([[0.045, top - 0.06], [0.06, top - 0.045], [0.063, top - 0.03], [0.05, top - 0.012], [0.05, top + 0.05], [0.082, top + 0.12], [0.086, top + 0.14], [0.06, top + 0.15], [0.04, top + 0.17], [0.036, top + 0.24]], [0, 0, 0], 20);
  s.turn([[0.058, 1.62], [0.07, 1.635], [0.07, 1.665], [0.056, 1.68]], [0, 0, 0], 20);
  for (let j = 0; j < 8; j++) { const a = (j / 8) * Math.PI * 2 + 0.2, c = Math.cos(a), n = Math.sin(a); s.tube([[c * 0.045, top - 0.01, n * 0.045], [c * 0.062, top + 0.06, n * 0.062], [c * 0.092, top + 0.115, n * 0.092], [c * 0.106, top + 0.1, n * 0.106]], (f) => 0.012 * (1 - f * 0.55), 5, 6); }
};

const basket = (k: Kit, at: V, hue: Hue) => {
  const r = 0.17;
  k.put(at[0], at[1], at[2], 0, () => {
    k.paint.paint({ c: "#3a2f1e", k: [0, 0.95, 0, 0.3] }).turn([[0.001, -r * 0.95], [r * 0.6, -r * 0.8], [r * 0.95, -r * 0.35], [r, 0], [0.001, 0.03]], [0, 0, 0], 12);
    k.paint.paint(IRON).hoop(r + 0.006, 0.005, [0, 0, 0], "y", 18, 4);
    for (let j = 0; j < 3; j++) { const a = (j / 3) * Math.PI * 2; k.paint.tube([[Math.cos(a) * r, 0, Math.sin(a) * r], [0, 0.36, 0]], 0.0025, 3); }
    const q = k.leaves.r;
    k.bloom(() => { const a = q() * 6.283, h = q() ** 0.7, n = new T.Vector3(Math.cos(a) * (1.1 - h * 0.7), h * 1.2 - 0.35, Math.sin(a) * (1.1 - h * 0.7)).normalize(); return { p: n.clone().multiplyScalar(r * (1.0 + q() * 0.35)).add(new T.Vector3(0, 0.02, 0)), n }; }, 76, 92, hue, { leaf: 0.1, head: 0.026, lift: 0.055 });
    for (let j = 0; j < 20; j++) { const a = q() * 6.283, d = new T.Vector3(Math.cos(a), 0, Math.sin(a)); k.leaves.add({ at: d.clone().multiplyScalar(r * 0.95), dir: d.clone().multiplyScalar(0.28).add(new T.Vector3(0, -1, 0)), out: d, flat: d, size: 0.08 + q() ** 2 * 0.13, cell: CELL.ivy[j % 2], tint: ["#7f9070", "#98a884", "#6c7f62"][j % 3], ao: 0.6 + q() * 0.4, flex: 0.9, soft: 0.4 }); }
  });
};

const flag = (k: Kit, side: number, y: number) => {
  const l = 0.62, a = 0.72, [dx, dy] = [Math.sin(a) * side, Math.cos(a)];
  k.paint.paint({ c: "#7b5a33", k: [0, 0.5, 0.3, 0.3] }).tube([[0.04 * side, y, 0], [0.04 * side + dx * l, y + dy * l, 0]], 0.006, 5);
  k.paint.paint(BRASS).ball(0.013, [0.04 * side + dx * l, y + dy * l, 0], 7);
  k.cloth("flag", (u, v) => { const t = l * (0.44 + 0.52 * v), h = u * 0.33; return [0.04 * side + dx * t + side * h * 0.42, y + dy * t - h * 0.86 - 0.02 * Math.sin(v * 3 + u * 4), 0.028 * Math.sin(u * 7 + v * 2.5) * u]; }, 7, 4, (u) => u * 0.75, 1);
};

export const lantern = (k: Kit, n: number) => {
  const top = 2.86;
  post(k, top);
  const s = k.paint, y = top + 0.24;
  s.paint(IRON);
  s.tube([[-0.36, top - 0.13, 0], [0.36, top - 0.13, 0]], 0.0115, 7);
  for (const e of [-1, 1]) { s.ball(0.022, [e * 0.36, top - 0.13, 0], 8); s.tube([[e * 0.05, top - 0.3, 0], [e * 0.1, top - 0.24, 0], [e * 0.19, top - 0.2, 0], [e * 0.23, top - 0.145, 0]], 0.007, 5, 8); }
  for (let j = 0; j < 4; j++) { const a = j * (Math.PI / 2) + 0.78, [c, d] = [Math.cos(a), Math.sin(a)]; s.tube([[c * 0.03, y - 0.03, d * 0.03], [c * 0.13, y - 0.02, d * 0.13], [c * 0.155, y + 0.05, d * 0.155], [c * 0.125, y + 0.1, d * 0.125]], 0.009, 5, 8); }
  s.turn([[0.03, y + 0.05], [0.12, y + 0.075], [0.138, y + 0.09], [0.138, y + 0.115], [0.12, y + 0.125]], [0, 0, 0], 18);
  const [b, t, h] = [y + 0.12, y + 0.58, 0.46];
  for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2, [c, d] = [Math.cos(a), Math.sin(a)]; s.tube([[c * 0.128, b, d * 0.128], [c * 0.188, t, d * 0.188]], 0.0065, 4); }
  k.glass.paint({ c: "#e6eee9", k: [0, 0, 0, 0] }).turn([[0.126, b], [0.186, b + h]], [0, 0, 0], 18);
  s.turn([[0.18, t - 0.01], [0.198, t], [0.202, t + 0.03], [0.188, t + 0.05]], [0, 0, 0], 24);
  for (let j = 0; j < 18; j++) { const a = (j / 18) * Math.PI * 2, [c, d] = [Math.cos(a), Math.sin(a)]; s.turn([[0.012, 0], [0.015, 0.02], [0.004, 0.032], [0.012, 0.046], [0.001, 0.068]], [c * 0.196, t + 0.035, d * 0.196], 5); }
  s.turn([[0.19, t + 0.04], [0.175, t + 0.08], [0.13, t + 0.14], [0.085, t + 0.17], [0.075, t + 0.2], [0.08, t + 0.25], [0.105, t + 0.262], [0.105, t + 0.275], [0.06, t + 0.32], [0.022, t + 0.345], [0.016, t + 0.38], [0.026, t + 0.405], [0.02, t + 0.43], [0.002, t + 0.475]], [0, 0, 0], 20);
  k.lit("#efe4cf", 0.5).turn([[0.03, b + 0.02], [0.052, b + 0.08], [0.05, b + 0.16], [0.033, b + 0.26], [0.03, b + 0.34]], [0, 0, 0], 14);
  s.paint(BRASS).turn([[0.045, b - 0.01], [0.045, b + 0.02], [0.03, b + 0.03]], [0, 0, 0], 12);
  if (n % 2 === 0) {
    for (const face of [1, -1]) k.put(0, 0, 0, face > 0 ? 0 : Math.PI, () => {
      const wide = (v: number) => 0.13 + 0.05 * v;
      k.cloth("banner", (u, v) => { const x = (u - 0.5) * 2, w = wide(v); return [x * w, 1.5 + v * 1.12 - (v < 0.02 ? 0.09 * (1 - Math.abs(x)) : 0), 0.085 - 0.05 * x * x + 0.012 * Math.sin(v * 9 + x * 2) * (1 - v)]; }, 6, 9, (_, v) => (1 - v) * 0.32, 0.7);
      s.paint(BRASS).tube([[-0.19, 2.625, 0.05], [0.19, 2.625, 0.05]], 0.008, 6);
      for (const e of [-1, 1]) s.ball(0.014, [e * 0.19, 2.625, 0.05], 7);
    });
    for (const e of [-1, 1]) flag(k, e, top + 0.02);
  } else for (const e of [-1, 1]) basket(k, [e * 0.36, top - 0.5, 0], n % 4 === 1 ? "pink" : "warm");
};

export const globes = (k: Kit, n: number) => {
  const top = 2.62;
  post(k, top);
  const s = k.paint;
  s.paint(IRON).turn([[0.036, top + 0.2], [0.05, top + 0.25], [0.036, top + 0.32], [0.024, top + 0.5], [0.05, top + 0.54], [0.062, top + 0.57], [0.045, top + 0.6]], [0, 0, 0], 14);
  const globe = (x: number, y: number, z: number, r: number) => {
    s.paint(IRON).turn([[0.022, y - 0.085], [0.034, y - 0.05], [0.07, y - 0.02], [0.074, y + 0.012]], [x, 0, z], 12);
    k.lit("#efe6d4", 0.42).ball(r, [x, y + r * 0.93, z], 26);
    s.paint(BRASS).ball(0.012, [x, y + r * 1.95, z], 6);
  };
  for (let j = 0; j < 5; j++) {
    const a = (j / 5) * Math.PI * 2 + 0.3, [c, d] = [Math.cos(a), Math.sin(a)], p = (r: number, y: number): V => [c * r, top + y, d * r];
    s.paint(IRON).tube([p(0.03, 0.16), p(0.13, 0.08), p(0.27, 0.1), p(0.37, 0.2), p(0.4, 0.3)], (f) => 0.021 - f * 0.007, 7, 14);
    s.tube([p(0.17, 0.09), p(0.2, 0.19), p(0.27, 0.2), p(0.27, 0.15), p(0.235, 0.155)], 0.007, 5, 12);
    for (const [r, y] of [[0.1, 0.1], [0.22, 0.09], [0.33, 0.16]]) s.tube([p(r, y), p(r + 0.02, y + 0.05), p(r + 0.06, y + 0.055)], (f) => 0.012 * (1 - 0.8 * f), 4, 4);
    globe(c * 0.4, top + 0.36, d * 0.4, 0.145);
  }
  globe(0, top + 0.64, 0, 0.165);
  for (const e of [-1, 1]) { s.paint(IRON).tube([[0, top - 0.24, 0], [e * 0.2, top - 0.17, 0], [e * 0.33, top - 0.2, 0]], 0.009, 5, 8); basket(k, [e * 0.33, top - 0.56, 0], n % 2 ? "mixed" : "warm"); }
};
