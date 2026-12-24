import * as T from "three";

import { CELL } from "./leaves";
import { area, BRASS, CREAM, IRON, OAK, RED, RUBBER, SLAT, STEEL, STONE, type Hue, type Kit } from "./kit";
import type { Paint, V } from "./soup";

const FERN: Paint = { c: "#2f5a3e", k: [0, 0.38, 0.45, 0.6] };
const wheel = (k: Kit, at: V, r: number, spokes: number, rim: Paint, tyre: Paint) => k.put(at[0], at[1], at[2], 0, () => {
  const s = k.paint;
  s.paint(tyre).hoop(r - 0.008, 0.013, [0, 0, 0], "z", 32, 7);
  s.paint(rim).hoop(r - 0.03, 0.018, [0, 0, 0], "z", 32, 6);
  for (let j = 0; j < spokes; j++) { const a = (j / spokes) * Math.PI * 2; s.tube([[Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0], [Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 0], [Math.cos(a) * (r - 0.03), Math.sin(a) * (r - 0.03), 0]], (f) => 0.007 + 0.005 * Math.sin(f * 3.1), 5); }
  s.at(0, 0, 0, 0, () => s.turn([[0.001, -0.05], [0.03, -0.045], [0.045, -0.02], [0.045, 0.02], [0.03, 0.045], [0.022, 0.06], [0.001, 0.065]], [0, 0, 0], 12), 1, [Math.PI / 2, 0, 0]);
});
const kernels = (k: Kit, count: number, spot: () => V, size = 0.013, lit = 0.05) => {
  const s = k.glow, r = s.r;
  for (let j = 0; j < count; j++) {
    const [x, y, z] = spot(), g = new T.IcosahedronGeometry(size * (0.85 + r() * 0.4), 0), p = g.attributes.position;
    const key = (i: number) => Math.sin(p.getX(i) * 9177 + p.getY(i) * 7331 + p.getZ(i) * 5519 + j) * 43758.5, wob = (i: number) => 0.62 + 0.75 * Math.abs(key(i) % 1);
    for (let i = 0; i < p.count; i++) { const w = wob(i); p.setXYZ(i, p.getX(i) * w, p.getY(i) * w, p.getZ(i) * w); }
    g.computeVertexNormals();
    s.paint({ c: r() < 0.25 ? "#dfc27c" : "#ece0c0", k: [lit, 1, 0, 0], wash: 0.25 });
    s.at(x, y, z, r() * 6, () => s.geometry(g));
  }
};

export const bench = (k: Kit) => {
  const s = k.paint, w = 0.84;
  for (const e of [-w, 0, w]) {
    s.paint(FERN);
    const p = (z: number, y: number): V => [e, y, z];
    s.tube([p(-0.27, 0.0), p(-0.22, 0.1), p(-0.16, 0.24), p(-0.15, 0.4)], (f) => 0.02 - 0.004 * f, 7, 10);
    s.tube([p(0.25, 0.0), p(0.21, 0.09), p(0.2, 0.2), p(0.23, 0.31), p(0.22, 0.4)], (f) => 0.02 - 0.004 * f, 7, 12);
    s.tube([p(0.24, 0.405), p(0.05, 0.385), p(-0.14, 0.4), p(-0.19, 0.5), p(-0.25, 0.72), p(-0.29, 0.88)], 0.015, 7, 18);
    s.tube([p(-0.15, 0.2), p(-0.04, 0.24), p(0.08, 0.17), p(0.2, 0.2)], 0.011, 6, 12);
    s.hoop(0.055, 0.009, [e, 0.31, 0.03], "x", 16, 5);
    s.hoop(0.032, 0.007, [e, 0.29, 0.135], "x", 12, 5);
    s.hoop(0.032, 0.007, [e, 0.29, -0.08], "x", 12, 5);
    s.box([0.05, 0.02, 0.07], [e, 0.01, -0.27]); s.box([0.05, 0.02, 0.07], [e, 0.01, 0.25]);
    if (e) {
      s.tube([p(-0.21, 0.58), p(-0.08, 0.64), p(0.12, 0.63), p(0.25, 0.61), p(0.29, 0.56), p(0.26, 0.52), p(0.22, 0.55)], 0.014, 7, 22);
      s.tube([p(0.22, 0.4), p(0.2, 0.48), p(0.24, 0.6)], 0.012, 6, 8);
      s.tube([p(-0.12, 0.42), p(0.0, 0.54), p(0.1, 0.5), p(0.07, 0.45), p(0.03, 0.48)], 0.008, 5, 14);
    }
  }
  const seat = [0.2, 0.115, 0.03, -0.055, -0.135], back: [number, number, number][] = [[-0.19, 0.5, -0.24], [-0.222, 0.605, -0.27], [-0.252, 0.71, -0.27], [-0.283, 0.815, -0.28]];
  for (const z of seat) k.wood.paint(SLAT).box([1.86, 0.026, 0.066], [0, 0.425 - 0.012 * Math.cos(z * 9) + (k.wood.r() - 0.5) * 0.004, z], 0.007, [0, 0, (k.wood.r() - 0.5) * 0.004]);
  for (const [z, y, a] of back) k.wood.paint(SLAT).box([1.86, 0.08, 0.024], [0, y, z + 0.024], 0.008, [a, 0, (k.wood.r() - 0.5) * 0.005]);
  s.paint(BRASS);
  for (const e of [-w, 0, w]) { for (const z of seat) s.ball(0.008, [e, 0.434 - 0.012 * Math.cos(z * 9), z], 6, 0.5); for (const [z, y] of back) s.ball(0.007, [e, y, z + 0.038], 6); }
};

export const bin = (k: Kit) => {
  const s = k.paint, [w, d, h] = [0.5, 0.44, 0.84];
  const arch = (x: number, y: number) => { const q = new T.Shape(); q.moveTo(-x / 2, 0); q.lineTo(x / 2, 0); q.lineTo(x / 2, y); q.absellipse(0, y, x / 2, x * 0.42, 0, Math.PI, false, 0); q.lineTo(-x / 2, 0); return q; };
  s.paint({ c: "#2b2f2a", k: [0, 0.6, 0.4, 0.9] }).box([w + 0.03, 0.07, d + 0.03], [0, 0.035, 0], 0.01);
  s.paint(CREAM).slab(arch(w, h - 0.07), d - 0.02, [0, 0.07, -d / 2 + 0.01], [0, 0, 0], 14);
  for (const z of [-1, 1]) for (const x of [-1, 1]) s.paint(CREAM).turn([[0.026, 0.06], [0.026, 0.1], [0.018, 0.115], [0.018, 0.76], [0.026, 0.775], [0.026, 0.8], [0.012, 0.825]], [x * (w / 2 - 0.004), 0, z * (d / 2 - 0.004)], 10);
  for (const f of [0, Math.PI]) k.put(0, 0, 0, f, () => {
    s.paint({ c: "#1a1b19", k: [0, 0.7, 0, 0] }).box([0.36, 0.17, 0.012], [0, 0.87, d / 2 + 0.002], 0.004);
    s.paint({ c: "#2f4a44", k: [0, 0.4, 0.4, 0.6] }).box([0.35, 0.165, 0.014], [0, 0.868, d / 2 + 0.013], 0.005, [0.16, 0, 0]);
    s.paint(BRASS).box([0.14, 0.03, 0.006], [0, 0.82, d / 2 + 0.03], 0.003, [0.16, 0, 0]);
    k.panel("bin", [0, 0.425, d / 2 + 0.0045], 0.36, 0.66);
    s.paint(CREAM);
    for (const x of [-1, 1]) s.box([0.016, 0.67, 0.012], [x * 0.187, 0.425, d / 2 + 0.006], 0.004);
    s.box([0.39, 0.016, 0.012], [0, 0.092, d / 2 + 0.006], 0.004);
  });
  for (const e of [-1, 1]) { s.paint({ c: "#2f4a44", k: [0, 0.42, 0.18, 0.7] }).box([0.008, 0.56, 0.3], [e * (w / 2 + 0.003), 0.42, 0], 0.003); s.paint(CREAM); for (const z of [-1, 1]) s.box([0.014, 0.6, 0.016], [e * (w / 2 + 0.006), 0.42, z * 0.155], 0.004); for (const y of [0.13, 0.71]) s.box([0.014, 0.016, 0.32], [e * (w / 2 + 0.006), y, 0], 0.004); }
  s.paint(BRASS).turn([[0.045, 0], [0.04, 0.012], [0.014, 0.02], [0.012, 0.035], [0.026, 0.055], [0.024, 0.075], [0.001, 0.092]], [0, 0.978 + 0.03, 0], 12);
};

export const letterbox = (k: Kit) => {
  const s = k.paint, olive: Paint = { c: "#434f2e", k: [0, 0.4, 0.24, 0.65] }, [w, d] = [0.42, 0.32];
  s.paint(olive).turn([[0.17, 0], [0.17, 0.05], [0.13, 0.08], [0.07, 0.12], [0.052, 0.17], [0.05, 0.6], [0.075, 0.64], [0.13, 0.68]], [0, 0, 0], 20, { flute: 0.18, count: 10, from: 0.16, to: 0.61 });
  const q = new T.Shape(); q.moveTo(-w / 2, 0); q.lineTo(w / 2, 0); q.lineTo(w / 2, 0.44); q.absellipse(0, 0.44, w / 2, 0.15, 0, Math.PI, false, 0); q.lineTo(-w / 2, 0);
  s.slab(q, d, [0, 0.69, -d / 2], [0, 0, 0], 14);
  s.box([w + 0.04, 0.03, d + 0.04], [0, 0.695, 0], 0.008);
  for (const f of [0, Math.PI]) k.put(0, 0, 0, f, () => {
    k.panel("letters", [0, 0.965, d / 2 + 0.0055], 0.36, 0.18);
    s.paint({ c: "#12140f", k: [0, 0.8, 0, 0] }).box([0.26, 0.032, 0.006], [0, 1.125, d / 2 + 0.003], 0.002);
    s.paint(BRASS).box([0.3, 0.03, 0.01], [0, 1.158, d / 2 + 0.018], 0.004, [-0.7, 0, 0]);
    s.paint(olive).box([0.3, 0.13, 0.01], [0, 0.785, d / 2 + 0.004], 0.004);
    s.paint(BRASS).ball(0.012, [0.12, 0.785, d / 2 + 0.012], 8);
  });
};

export const hitch = (k: Kit) => {
  const s = k.paint;
  s.paint(IRON).turn([[0.1, 0], [0.1, 0.05], [0.075, 0.08], [0.06, 0.12], [0.045, 0.15], [0.036, 0.9], [0.055, 0.92], [0.06, 0.95], [0.04, 0.975], [0.035, 1.0], [0.058, 1.03], [0.062, 1.06], [0.045, 1.09], [0.06, 1.1], [0.05, 1.15], [0.02, 1.19], [0.001, 1.215]], [0, 0, 0], 30, { flute: 0.2, count: 8, from: 0.14, to: 0.91 });
  for (const e of [-1, 1]) { s.ball(0.02, [0, 0.935, e * 0.06], 8); s.hoop(0.05, 0.007, [0, 0.885, e * 0.078], "x", 18, 6); }
};

export const chair = (k: Kit) => {
  const s = k.paint, white: Paint = { c: "#d6d1c2", k: [0, 0.4, 0.2, 0.6] };
  s.paint(white);
  s.hoop(0.185, 0.008, [0, 0.45, 0], "y", 22, 5); s.hoop(0.135, 0.005, [0, 0.2, 0], "y", 18, 4);
  for (let j = 0; j < 4; j++) { const a = j * (Math.PI / 2) + Math.PI / 4, [c, d] = [Math.cos(a), Math.sin(a)]; s.tube([[c * 0.17, 0.45, d * 0.17], [c * 0.13, 0.2, d * 0.13], [c * 0.19, 0, d * 0.19]], 0.0075, 5, 8); }
  s.tube([[-0.16, 0.45, -0.1], [-0.175, 0.68, -0.18], [-0.13, 0.86, -0.22], [0, 0.92, -0.235], [0.13, 0.86, -0.22], [0.175, 0.68, -0.18], [0.16, 0.45, -0.1]], 0.008, 6, 26);
  for (const e of [-1, 1]) s.tube([[0, 0.47, -0.18], [e * 0.02, 0.6, -0.195], [e * 0.1, 0.72, -0.2], [e * 0.1, 0.81, -0.215], [e * 0.045, 0.835, -0.22], [0, 0.76, -0.212]], 0.0055, 5, 18);
  s.paint({ c: "#8a2a26", k: [0, 0.6, 0, 0.3] }).turn([[0.001, 0.44], [0.17, 0.445], [0.18, 0.46], [0.165, 0.482], [0.08, 0.492], [0.001, 0.494]], [0, 0, 0], 22);
};
export const table = (k: Kit) => {
  const s = k.paint;
  s.paint({ c: "#cfc8ba", k: [0, 0.22, 0, 0.25] }).turn([[0.001, 0.715], [0.28, 0.715], [0.3, 0.722], [0.302, 0.732], [0.294, 0.742], [0.001, 0.743]], [0, 0, 0], 32);
  s.paint(IRON).turn([[0.12, 0.712], [0.05, 0.69], [0.026, 0.64], [0.024, 0.4], [0.04, 0.36], [0.026, 0.32], [0.03, 0.16], [0.05, 0.1], [0.03, 0.07]], [0, 0, 0], 14);
  for (let j = 0; j < 3; j++) { const a = (j / 3) * Math.PI * 2 + 0.4, [c, d] = [Math.cos(a), Math.sin(a)]; s.tube([[c * 0.03, 0.14, d * 0.03], [c * 0.12, 0.13, d * 0.12], [c * 0.2, 0.04, d * 0.2], [c * 0.26, 0.012, d * 0.26]], 0.014, 6, 10); }
};
const cup = (k: Kit, at: V) => { k.paint.paint({ c: "#e4dccb", k: [0, 0.5, 0, 0] }).turn([[0.027, 0], [0.038, 0.1], [0.04, 0.103], [0.036, 0.1], [0.034, 0.09], [0.001, 0.088]], at, 14); };
export const tub = (k: Kit, at: V, fill = 60) => k.put(at[0], at[1], at[2], 0.5, () => {
  k.cloth("bucket", (u, v) => { const a = u * Math.PI * 2, r = 0.052 + v * 0.024; return [Math.cos(a) * r, v * 0.15 + (v > 0.95 ? 0.006 * Math.sin(a * 12) : 0), -Math.sin(a) * r]; }, 24, 2, () => 0, 0.3, 0.6);
  k.paint.paint({ c: "#d8bb79", k: [0, 0.8, 0, 0] }).turn([[0.07, 0.13], [0.001, 0.15]], [0, 0, 0], 12);
  const r = k.paint.r;
  kernels(k, fill, () => { const a = r() * 6.283, q = Math.sqrt(r()) * 0.066; return [Math.cos(a) * q, 0.146 + (0.066 - q) * 0.4 + r() * 0.008, Math.sin(a) * q]; }, 0.0105);
});
export const parasol = (k: Kit) => {
  const s = k.paint, [low, top, r] = [2.02, 2.52, 1.02];
  s.paint({ c: "#ddd8c9", k: [0, 0.4, 0.3, 0.4] }).tube([[0, 0.7, 0], [0, 2.58, 0]], 0.017, 8);
  s.paint(BRASS).ball(0.03, [0, 2.6, 0], 8);
  const uv = area("green");
  for (let j = 0; j < 8; j++) {
    const at = (u: number, v: number): V => { const a0 = (j / 8) * Math.PI * 2, a1 = ((j + 1) / 8) * Math.PI * 2, d = 1 - v * 0.985; const x = (Math.cos(a0) * (1 - u) + Math.cos(a1) * u) * r * d, z = (Math.sin(a0) * (1 - u) + Math.sin(a1) * u) * r * d; return [x, low + (top - low) * (1 - d ** 1.25) - Math.sin(u * Math.PI) * 0.03 * d, z]; };
    const bit = j % 8, span = (uv[2] - uv[0]) / 8, q: [number, number, number, number] = [uv[0] + span * bit, uv[1], uv[0] + span * (bit + 1), uv[3]];
    k.cloth(q, at, 4, 5, () => 0.04, 1);
    k.cloth(q, (u, v) => { const [x, y, z] = at(u, 0); return [x * 1.002, y - (1 - v) * (0.1 + 0.045 * Math.abs(Math.sin(u * Math.PI * 2))), z * 1.002]; }, 8, 2, (_, v) => (1 - v) * 0.4, 1);
    const a = (j / 8) * Math.PI * 2;
    s.paint({ c: "#6d5a43", k: [0, 0.6, 0, 0.2] }).tube([[0, 2.2, 0], [Math.cos(a) * r * 0.5, low + 0.29, Math.sin(a) * r * 0.5]], 0.005, 4);
  }
};
export const spread = (k: Kit, i: number) => {
  if (i === 0) { table(k); parasol(k); cup(k, [0.12, 0.743, 0.1]); cup(k, [-0.15, 0.743, -0.05]); tub(k, [0.02, 0.743, -0.17], 45); }
  else { table(k); cup(k, [0.05, 0.743, 0.12]); }
};
export const cafe = (k: Kit) => {
  k.put(0, 0, 0, 0, () => { table(k); parasol(k); });
  k.put(0.03, 0, 0.56, Math.PI + 0.15, () => chair(k)); k.put(-0.04, 0, -0.6, -0.3, () => chair(k));
  cup(k, [0.12, 0.743, 0.1]); cup(k, [-0.15, 0.743, -0.05]); tub(k, [0.02, 0.743, -0.17], 45);
  k.put(-0.04, 0, 1.68, 0.05, () => { table(k); cup(k, [0.05, 0.743, 0.12]); });
  k.put(0, 0, 1.12, 0.2, () => chair(k)); k.put(0.05, 0, 2.3, Math.PI - 0.5, () => chair(k));
};

export const rope = (k: Kit, posts: V[]) => {
  const s = k.paint;
  posts.forEach((p, j) => {
    s.paint(BRASS).turn([[0.001, 0], [0.15, 0.002], [0.152, 0.016], [0.13, 0.026], [0.05, 0.05], [0.026, 0.075], [0.02, 0.1], [0.02, 0.86], [0.034, 0.87], [0.036, 0.91], [0.022, 0.925], [0.02, 0.94], [0.036, 0.965], [0.034, 0.99], [0.001, 1.012]], p, 18);
    const n = posts[j + 1];
    if (!n) return;
    const [a, b] = [new T.Vector3(p[0], p[1] + 0.885, p[2]), new T.Vector3(n[0], n[1] + 0.885, n[2])];
    const at = (f: number) => a.clone().lerp(b, 0.03 + f * 0.94).add(new T.Vector3(0, -0.2 * (1 - (2 * f - 1) ** 2) * (0.85 + s.r() * 0.02), 0));
    s.paint({ c: "#6d1420", k: [0, 0.95, 0, 0.12] }).tube([...Array(15)].map((_, q) => at(q / 14)), 0.017, 8);
    s.paint(BRASS).tube([at(0), at(0.06)], 0.021, 8); s.tube([at(0.94), at(1)], 0.021, 8);
  });
};

export const board = (k: Kit, art: "board" | "today") => {
  const [w, h] = art === "board" ? [0.5, 0.79] : [0.5, 0.52], tilt = 0.2;
  for (const f of [0, Math.PI]) k.put(0, 0, 0, f, () => {
    const b = 0.16;
    k.put(0, b + h / 2, 0.02 + (h / 2) * Math.sin(tilt) * 1.02, 0, () => {
      k.panel(art, [0, 0, 0.012], w, h);
      k.wood.paint(OAK).box([w, h, 0.014], [0, 0, 0], 0.002);
      for (const e of [-1, 1]) k.wood.paint(OAK).box([0.044, h + 0.24, 0.032], [e * (w / 2 + 0.02), -0.065, 0.002], 0.005);
      for (const e of [-1, 1]) k.wood.paint(OAK).box([w, 0.044, 0.03], [0, e * (h / 2 + 0.02), 0.002], 0.005);
    }, [-tilt, 0, 0]);
  });
  k.paint.paint(BRASS).box([0.05, 0.02, 0.07], [0.17, 0.16 + h + 0.03, 0], 0.003); k.paint.box([0.05, 0.02, 0.07], [-0.17, 0.16 + h + 0.03, 0], 0.003);
};

export const planter = (k: Kit, hue: Hue, topiary: boolean) => {
  const s = k.paint, green: Paint = { c: "#26402f", k: [0, 0.45, 0.5, 0.75] }, w = 0.42;
  for (const e of [-1, 1]) for (const f of [-1, 1]) { s.paint(green).box([0.05, 0.46, 0.05], [e * (w / 2 - 0.02), 0.23, f * (w / 2 - 0.02)], 0.006); s.ball(0.03, [e * (w / 2 - 0.02), 0.48, f * (w / 2 - 0.02)], 10); }
  for (let f = 0; f < 4; f++) k.put(0, 0, 0, f * (Math.PI / 2), () => { for (let j = 0; j < 4; j++) s.paint(green).box([w / 4 - 0.022, 0.32, 0.018], [(j - 1.5) * (w / 4 - 0.018), 0.235, w / 2 - 0.022], 0.004); for (const y of [0.075, 0.4]) s.paint(green).box([w - 0.08, 0.045, 0.03], [0, y, w / 2 - 0.02], 0.005); });
  s.paint({ c: "#2c2118", k: [0, 1, 0, 0] }).box([w - 0.05, 0.02, w - 0.05], [0, 0.39, 0], 0);
  const r = k.leaves.r;
  if (topiary) {
    s.paint({ c: "#5d4a34", k: [0, 0.9, 0, 0.2] }).tube([[0, 0.38, 0], [0.008, 0.62, 0.004]], 0.02, 7);
    ball(k, [0, 0.86, 0], 0.26, 420);
  }
  k.bloom(() => { const x = (r() - 0.5) * (w + 0.05), z = (r() - 0.5) * (w + 0.05), e = Math.max(Math.abs(x), Math.abs(z)) / (w / 2); return { p: new T.Vector3(x, 0.43 + (topiary ? 0.03 : 0.17) * (1 - e * e) + r() * 0.05, z), n: new T.Vector3(x * 2.4, 0.8, z * 2.4).normalize() }; }, topiary ? 84 : 140, topiary ? 96 : 190, hue, { leaf: 0.12, head: 0.028, lift: 0.06 });
};
export const ball = (k: Kit, at: V, r: number, count: number) => {
  k.leaves.paint({ c: "#ffffff" });
  k.paint.paint({ c: "#131b0d", k: [0, 1, 0, 0] }).ball(r * 0.82, at, 12);
  for (let j = 0; j < count; j++) {
    const y = 1 - (2 * (j + 0.5)) / count, a = j * 2.39996, q = Math.sqrt(1 - y * y), n = new T.Vector3(Math.cos(a) * q, y, Math.sin(a) * q), t = k.leaves.r;
    const dir = n.clone().multiplyScalar(0.75).add(new T.Vector3(t() - 0.5, t() - 0.2, t() - 0.5).multiplyScalar(1.5)).normalize();
    k.leaves.add({ at: n.clone().multiplyScalar(r * (0.8 + t() * 0.08)).add(new T.Vector3(...at)), dir, out: n, size: 0.055 + t() * 0.04, cell: CELL.box[j % 2], tint: j % 7 === 0 ? "#c6cf98" : "#8c9c70", ao: 0.62 + 0.38 * t(), flex: 0.08, soft: 0.6, steps: [1, 1] });
  }
};

export const pushchair = (k: Kit) => {
  const s = k.paint, frame: Paint = { c: "#9a9c9e", k: [1, 0.35, 0.1, 0.4] };
  for (const e of [-1, 1]) {
    s.paint(frame).tube([[e * 0.23, 1.02, -0.46], [e * 0.235, 0.82, -0.3], [e * 0.23, 0.13, 0.36]], 0.011, 7);
    s.tube([[e * 0.235, 0.62, -0.1], [e * 0.24, 0.12, -0.34]], 0.011, 7);
    for (const z of [0.37, -0.35]) for (const o of [-0.022, 0.022]) k.put(e * 0.235 + o, 0.085, z, Math.PI / 2, () => { s.paint(RUBBER).hoop(0.072, 0.013, [0, 0, 0], "z", 18, 7); s.paint({ c: "#55585b", k: [0, 0.5, 0, 0.4] }).turn([[0.001, -0.008], [0.06, -0.006], [0.06, 0.006], [0.001, 0.01]], [0, 0, 0], 12); });
    s.paint(RUBBER).tube([[e * 0.23, 1.02, -0.46], [e * 0.23, 1.045, -0.55]], 0.017, 8);
  }
  s.paint(frame).tube([[-0.235, 0.34, 0.16], [0.235, 0.34, 0.16]], 0.009, 6); s.tube([[-0.235, 0.3, -0.25], [0.235, 0.3, -0.25]], 0.009, 6);
  s.paint(RUBBER).tube([[-0.23, 0.62, 0.02], [-0.22, 0.64, 0.17], [0, 0.645, 0.22], [0.22, 0.64, 0.17], [0.23, 0.62, 0.02]], 0.014, 7, 18);
  k.cloth("charcoal", (u, v) => { const x = (u - 0.5) * 0.44, f = v; const z = f < 0.5 ? 0.18 - f * 0.62 : -0.13 - (f - 0.5) * 0.44, y = f < 0.5 ? 0.42 - Math.sin(f * 6.28) * 0.04 : 0.42 + (f - 0.5) * 0.98; return [x, y - 0.03 * (1 - (2 * u - 1) ** 2), z]; }, 6, 14, () => 0, 0.2);
  k.cloth("navy", (u, v) => { const a = v * 1.75 + 0.15, x = (u - 0.5) * 0.47; return [x, 0.72 + Math.sin(a) * 0.29 * (1 - (2 * u - 1) ** 4 * 0.12), -0.24 + Math.cos(a) * 0.34 - 0.03]; }, 8, 10, () => 0.03, 0.5);
  k.cloth("charcoal", (u, v) => [(u - 0.5) * 0.4, 0.2 - 0.05 * Math.sin(u * 3.14) * Math.sin(v * 3.14), -0.26 + v * 0.42], 6, 6, () => 0, 0.1);
  k.cloth("canvas", (u, v) => { const b = Math.sin(v * 3.14) * 0.035; return [(u - 0.5) * (0.28 + 0.04 * v), 0.6 + v * 0.27, -0.41 - b * (1 - (2 * u - 1) ** 4)]; }, 6, 6, () => 0.05, 0.2);
};

export const paperMap = (k: Kit) => { const uv = area("map"); k.cloth(uv, (u, v) => [(u - 0.5) * 0.3, 0.012 + 0.018 * Math.abs(((u * 4) % 2) - 1) + 0.01 * v * v, -(v - 0.5) * 0.22], 8, 2, () => 0.02, 0.6); };

export const hydrant = (k: Kit) => {
  const s = k.paint, red: Paint = { c: "#a3271f", k: [0, 0.4, 0.62, 0.7] };
  s.paint({ c: "#6e6a62", k: [0, 0.8, 0.5, 0.9] }).turn([[0.17, 0], [0.17, 0.03], [0.12, 0.04]], [0, 0, 0], 20);
  s.paint(red).turn([[0.13, 0.03], [0.13, 0.07], [0.105, 0.085], [0.1, 0.14], [0.095, 0.44], [0.105, 0.46], [0.108, 0.52], [0.135, 0.535], [0.135, 0.565], [0.115, 0.575], [0.11, 0.62], [0.085, 0.68], [0.05, 0.715], [0.03, 0.725], [0.03, 0.765], [0.001, 0.77]], [0, 0, 0], 24);
  for (let j = 0; j < 8; j++) { const a = (j / 8) * 6.283; s.ball(0.013, [Math.cos(a) * 0.15, 0.04, Math.sin(a) * 0.15], 6); s.ball(0.011, [Math.cos(a) * 0.12, 0.572, Math.sin(a) * 0.12], 6); }
  for (const a of [0, Math.PI / 2, Math.PI]) { const b = a === Math.PI / 2 ? 1.35 : 1; s.at(0, 0.47, 0, a, () => { s.paint(red).turn([[0.045 * b, 0.08], [0.045 * b, 0.13], [0.056 * b, 0.135], [0.056 * b, 0.165], [0.03, 0.18], [0.016, 0.185], [0.016, 0.205], [0.001, 0.206]], [0, 0, 0], 14); }, 1, [Math.PI / 2, 0, 0]); }
  s.paint(STEEL).tube([[0.13, 0.43, 0.03], [0.17, 0.36, 0.05], [0.1, 0.33, 0.09]], 0.005, 4, 10);
};

export const mast = (k: Kit, high: number) => {
  k.paint.paint({ c: "#e2ddd0", k: [0, 0.35, 0.15, 0.3] }).turn([[0.11, 0], [0.1, high * 0.3], [0.045, high]], [0, 0, 0], 14);
  k.paint.paint(BRASS).ball(0.1, [0, high + 0.08, 0], 12);
  k.cloth("flag", (u, v) => { const a = -0.5; const sag = u * u * 0.5; return [0.06 + u * 2.4 * Math.cos(a), high - 1.65 + v * 1.5 - sag, u * 2.4 * Math.sin(a) + 0.16 * Math.sin(u * 7 + v * 1.4) * u]; }, 18, 8, (u) => u * 2.2, 1);
};

export const fence = (k: Kit, pts: V[], high = 0.42) => {
  const s = k.paint;
  s.paint(IRON);
  for (let j = 0; j < pts.length - 1; j++) {
    const [a, b] = [new T.Vector3(...pts[j]), new T.Vector3(...pts[j + 1])], l = a.distanceTo(b), n = Math.max(1, Math.round(l / 0.13));
    for (const y of [0.08, high - 0.07]) s.tube([a.clone().setY(a.y + y), b.clone().setY(b.y + y)], 0.007, 4, 0, false);
    for (let q = 0; q < n; q++) { const p = a.clone().lerp(b, q / n), thick = q === 0 ? 0.014 : 0.0055; s.tube([[p.x, p.y, p.z], [p.x, p.y + high + (q ? 0 : 0.05), p.z]], thick, q ? 4 : 7, 0, false); s.turn([[thick, 0], [thick * 1.9, 0.012], [0.001, 0.045]], [p.x, p.y + high + (q ? 0 : 0.05), p.z], q ? 4 : 7); }
  }
};
export const guard = (k: Kit) => {
  const s = k.paint;
  s.paint(IRON);
  for (let j = 0; j < 10; j++) { const a = (j / 10) * 6.283, [c, d] = [Math.cos(a), Math.sin(a)]; s.tube([[c * 0.2, 0, d * 0.2], [c * 0.2, 1.05, d * 0.2], [c * 0.225, 1.2, d * 0.225], [c * 0.26, 1.24, d * 0.26]], 0.0065, 5, 7); }
  for (const y of [0.1, 0.62, 1.08]) s.hoop(0.203, 0.008, [0, y, 0], "y", 24, 5);
};
export { wheel, kernels, FERN, RED, STONE };
