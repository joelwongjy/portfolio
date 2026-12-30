import * as T from "three";

import { bannerRect, SIGNS } from "./atlas";
import { cabinet } from "./desk";
import { COATS, EMBLEM, wader } from "./heron";
import { GOLD, shape, Shape, smooth, STEEL, TAU, type P, type V } from "./kit";
import { ARMS, HUB, LONG, PIVOT } from "./motion";
import { FLY, LANE, railing, spot } from "./yard";

export const DECK = 0.16, POOL = 0.05;
export const RAIL = { rail: "#2f5663", bar: "#4c7681", knob: GOLD };
const BLUE = "#24505e", RUST = "#a4552f", REED = "#6f8f4e", SAND = "#e4d9ba";

const bird = (s: Shape, r: number, at: V, rot: V) => { const o = new T.Shape(); EMBLEM.forEach(([x, y], i) => (i ? o.lineTo(x * r, y * r) : o.moveTo(x * r, y * r))); s.slab(o, 0.014, at, rot, 1); };

export const flyerStill = () => shape((s) => {
  s.matt("#8d8b88", 0.85, 0.1).arc([[10.1, -0.2], [10.1, DECK], [6.62, DECK]], 0, TAU, 96);
  s.matt("#b9b2a4", 0.8).arc([[6.62, DECK], [6.62, 0.2], [6.36, 0.2], [6.34, -0.1]], 0, TAU, 96);
  s.matt("#b5b7bb", 0.8).arc([[9.36, DECK + 0.004], [9.28, DECK + 0.004]], 0, TAU, 96);
  s.matt("#5e686c", 0.9).arc([[6.4, 0.005], [4.3, 0.005]], 0, TAU, 48);
  s.matt("#a79f92", 0.85).arc([[4.42, 0], [4.42, 0.4], [4.18, 0.42]], 0, TAU, 64);
  s.lacquer("#5f8f86", 0.5).arc([[4.18, 0.42], [2.2, 0.42]], 0, TAU, 64);
  for (let i = 0; i < ARMS; i++) {
    const a = ((i + 0.5) * TAU) / ARMS, [x, z] = spot(a, 4.3);
    s.metal("#8a7a58", 0.4).turn([[0.06, 0], [0.035, 0.03], [0.03, 0.14], [0.05, 0.17], [0.0001, 0.19]], [x, 0.42, z], 8);
    const line = smooth([[4.3, 0.6], [4.75, 1.02], [5.35, 0.8], [5.75, POOL]], 9);
    s.glow("#dfe9ee", 0.12, 0.1).tube(line.map(([r, y]): V => [Math.sin(a) * r, y, Math.cos(a) * r]), (f) => 0.008 + 0.012 * f, 4, 0, false);
    s.glow("#e8eef0", 0.1, 0.2).at(Math.sin(a) * 5.75, POOL + 0.01, Math.cos(a) * 5.75, 0, () => { s.hoop(0.12, 0.014, [0, 0, 0], "y", 12, 4); s.hoop(0.24, 0.009, [0, 0, 0], "y", 14, 4); });
  }
  railing(s, FLY.ring, FLY.gate + FLY.half, FLY.gate - FLY.half + TAU, RAIL, 0.02);
  railing(s, LANE.r, LANE.to, LANE.from + TAU, RAIL, 0);
  for (const a of [LANE.from, LANE.to]) for (let i = 0; i <= 12; i++) {
    const [x, z] = spot(a, FLY.ring + ((LANE.r - FLY.ring) * i) / 12);
    s.lacquer(RAIL.bar, 0.36).box([0.016, 0.96, 0.016], [x, 0.58, z], 0);
    if (!i) for (const y of [0.12, 0.88, 1.05]) { const [u, w] = spot(a, LANE.r); s.lacquer(RAIL.rail, 0.36).tube([[x, y, z], [u, y, w]], 0.02, 5); }
  }
  for (const e of [-1, 1]) {
    const [x, z] = spot(FLY.gate + e * FLY.half * 1.08, FLY.ring);
    s.at(x, 0, z, FLY.gate, () => {
      s.lacquer(BLUE, 0.35).turn([[0.13, 0], [0.13, 0.1], [0.075, 0.16], [0.07, 2.5], [0.1, 2.56], [0.1, 2.62], [0.05, 2.68]], [0, 0, 0], 14);
      s.metal(GOLD).hoop(0.078, 0.014, [0, 1.2, 0], "y", 14, 6);
      s.metal(GOLD).hoop(0.078, 0.014, [0, 2.2, 0], "y", 14, 6);
      s.metal(GOLD).ball(0.1, [0, 2.76, 0], 12);
    });
  }
  const [gx, gz] = spot(FLY.gate, FLY.ring);
  s.at(gx, 2.42, gz, FLY.gate, () => {
    s.lacquer(BLUE, 0.4).box([1.72, 0.5, 0.05], [0, 0, 0], 0.01);
    s.printed(0.45).card([0, 0, 0.0265], 1.66, 0.437, SIGNS.boats);
    s.printed(0.45).card([0, 0, -0.0265], 1.66, 0.437, SIGNS.boats, [0, Math.PI, 0]);
    s.metal(GOLD).tube([[-0.86, 0.26, 0], [-0.4, 0.34, 0], [0, 0.42, 0], [0.4, 0.34, 0], [0.86, 0.26, 0]], 0.02, 6, 16);
    s.metal(GOLD); bird(s, 0.34, [0, 0.5, 0], [0, 0, 0]);
  });
  for (let i = 0; i < 8; i++) {
    const a = FLY.gate + ((i + 0.5) * TAU) / 8, [x, z] = spot(a, FLY.ring);
    s.at(x, 0, z, a, () => {
      s.lacquer(BLUE, 0.35).turn([[0.12, 0], [0.12, 0.12], [0.07, 0.2], [0.055, 0.3], [0.045, 3.1], [0.075, 3.14], [0.03, 3.24]], [0, 0, 0], 12);
      s.metal(GOLD).tube([[-0.33, 3.32, 0], [-0.24, 3.12, 0], [0, 3.24, 0], [0.24, 3.12, 0], [0.33, 3.32, 0]], 0.02, 6, 14);
      for (const e of [-1, 1]) { s.metal(GOLD).turn([[0.03, 0], [0.09, 0.04], [0.08, 0.06]], [e * 0.33, 3.3, 0], 12); s.glow("#eceae4", 0.12, 0.25).ball(0.17, [e * 0.33, 3.5, 0], 16); }
      s.metal(GOLD).tube([[-0.24, 2.96, 0.05], [0.24, 2.96, 0.05]], 0.012, 6);
      s.printed(0.8).card([0, 2.28, 0.058], 0.44, 1.3, bannerRect);
      s.printed(0.8).card([0, 2.28, -0.058], 0.44, 1.3, bannerRect, [0, Math.PI, 0]);
    });
  }
  const [dx, dz] = spot(LANE.desk, LANE.at);
  s.at(dx, 0, dz, LANE.desk, () => cabinet(s, "#24505e", GOLD, true));
});

export const gateLeaf = (w: number, rail: string, bar: string) => shape((s) => {
  for (const y of [0.14, 0.86, 1.04]) s.lacquer(rail, 0.36).tube([[0.02, y, 0], [w, y, 0]], 0.02, 6);
  for (const x of [0.02, w]) s.lacquer(rail, 0.36).box([0.04, 1.0, 0.04], [x, 0.58, 0], 0.004);
  for (let x = 0.14; x < w - 0.05; x += 0.12) s.lacquer(bar, 0.36).box([0.016, 0.88, 0.016], [x, 0.58, 0], 0);
});

const gear = (s: Shape, r: number, n: number, thick: number) => {
  s.turn([[r * 0.3, -thick], [r * 0.34, thick * 1.3], [0.0001, thick * 1.3]], [0, 0, 0], 12);
  s.turn([[r * 0.72, -thick], [r, -thick], [r, thick], [r * 0.72, thick], [r * 0.72, -thick]], [0, 0, 0], 28);
  for (let i = 0; i < n; i++) s.at(0, 0, 0, (i * TAU) / n, () => s.box([r * 0.2, thick * 1.8, r * 0.16], [r * 1.05, 0, 0], 0));
  for (let i = 0; i < 6; i++) s.at(0, 0, 0, (i * TAU) / 6, () => s.box([r * 0.5, thick * 1.2, r * 0.12], [r * 0.52, 0, 0], 0));
};

// a bulrush: stem, brown head and two long leaves
const rush = (s: Shape, a: number, r: number, foot: number, high: number, lean: number) => s.at(Math.sin(a) * r, foot, Math.cos(a) * r, a, () => {
  const h = high - foot, at = (f: number): V => [0.05 * Math.sin(f * 5 + a), h * f, lean * f * f];
  s.matt(REED, 0.7).tube([at(0), at(0.35), at(0.7), at(1)], (f) => 0.034 - 0.018 * f, 5, 6);
  s.matt("#5d3821", 0.85).tube([at(0.8), at(0.96)], 0.075, 8, 3); s.matt("#c9a25a").tube([at(0.97), at(1.06)], (f) => 0.02 - 0.016 * f, 4);
  for (const e of [-1, 1]) { s.matt(e > 0 ? "#83a35a" : "#5f8148", 0.7); const k = [...s.kind], long = h * (e > 0 ? 0.72 : 0.6), side = (o: number) => s.sheet((u, v) => [e * (0.04 + 0.5 * v ** 2.1) + (u - 0.5) * 0.02, long * v * (1 - 0.18 * v ** 3), lean * 0.4 * v * v + o * (u - 0.5) * 0.13 * (1 - v) ** 0.6], [0, 0, 0.2, 1], 1, 7, () => k); side(1); side(-1); }
});

export const rotor = (q = 1) => shape((s) => {
  s.lacquer(RUST, 0.4).arc([[2.5, 0.42], [2.5, 0.54], [2.42, 0.56]], 0, TAU, 64);
  s.lacquer(BLUE, 0.4).arc([[2.4, 0.56], [2.34, 1.16]], 0, TAU, 64);
  s.lacquer(RUST, 0.4).arc([[2.4, 1.16], [2.46, 1.18], [2.46, 1.28], [2.1, 1.32]], 0, TAU, 64);
  // three lines of ripples round the foot
  for (const [y, c, w, n] of [[0.7, SAND, 0.03, 16], [0.86, "#8fbfb2", 0.024, 16], [1.01, SAND, 0.018, 16]] as [number, string, number, number][]) s.lacquer(c, 0.4).tube(Array.from({ length: 97 }, (_, i): V => { const a = (i / 96) * TAU, r = 2.405 - (y - 0.56) * 0.1; return [Math.sin(a) * r, y + 0.045 * Math.sin(a * n + y * 9), Math.cos(a) * r]; }), w, 4, 0, false);
  s.lacquer(BLUE, 0.38).arc(smooth([[2.2, 1.32], [2.16, 1.7], [1.86, 2.3], [1.68, 2.8], [1.72, 3.2], [1.8, 3.35]], 14), 0, TAU, 48);
  // reeds painted up the drum between the ribs
  for (let i = 0; i < ARMS; i++) for (const [d, h, c] of [[-0.07, 1.5, "#8fbfb2"], [0, 1.85, SAND], [0.07, 1.35, "#8fbfb2"]] as [number, number, string][]) {
    const a = ((i + 0.5) * TAU) / ARMS + d, line = smooth([[2.2, 1.34], [2.17, 1.7], [1.87, 2.3], [1.69, 2.8], [1.73, 3.2]], 7).filter(([, y]) => y < 1.34 + h);
    s.lacquer(c, 0.42).tube(line.map(([r, y]): V => [Math.sin(a) * (r + 0.012), y, Math.cos(a) * (r + 0.012)]), (f) => 0.03 - 0.02 * f, 4, 0, false);
  }
  s.metal("#b7773f").arc([[1.8, 3.3], [2.18, 3.34], [2.21, 3.42], [2.18, 3.5], [1.8, 3.52]], 0, TAU, 48);
  s.matt("#4d6f49", 0.85).arc([[1.84, 3.5], [1.6, 3.62], [0.9, 3.74], [0.3, 3.8]], 0, TAU, 32);
  // the reed bed, the pollard and the nest
  for (let i = 0; i < 26; i++) { const a = i * 2.399, r = 0.75 + ((i * 7) % 11) * 0.1, tall = 5.05 + ((i * 5) % 9) * 0.17 - r * 0.35; rush(s, a, r, 3.55, tall, 0.22 + 0.12 * (i % 3)); }
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; s.lacquer("#79a05c", 0.5).at(Math.sin(a) * 1.93, 3.545, Math.cos(a) * 1.93, a, () => { s.turn([[0.2, 0], [0.19, 0.02], [0.0001, 0.015]], [0, 0, 0], 12); if (i % 3 === 0) { s.lacquer("#f2ece0", 0.4); for (let k = 0; k < 7; k++) s.at(0, 0.02, 0, (k * TAU) / 7, () => s.turn([[0.0001, 0], [0.035, 0.05], [0.0001, 0.13]], [0, 0, 0.03], 5), 1, [0.55, 0, 0]); s.lacquer("#e0b34e").ball(0.03, [0, 0.06, 0], 6); } }); }
  s.matt("#6b5138", 0.9).turn([[0.42, 3.7], [0.31, 4], [0.27, 4.8], [0.3, 5.3], [0.44, 5.62], [0.3, 5.7]], [0, 0, 0], 12, { flute: 0.14, count: 5 });
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3; s.matt("#6b5138", 0.9).tube([[Math.sin(a) * 0.2, 5.2, Math.cos(a) * 0.2], [Math.sin(a) * 0.5, 5.5, Math.cos(a) * 0.5], [Math.sin(a) * 0.72, 5.86, Math.cos(a) * 0.72]], (f) => 0.09 - 0.05 * f, 6, 5); }
  s.matt("#8a6a42", 0.9).turn([[0.3, 5.62], [0.68, 5.72], [0.86, 5.95], [0.8, 6.04], [0.5, 5.92], [0.0001, 5.9]], [0, 0, 0], 20);
  for (let i = 0; i < 44; i++) { const a = i * 2.399, y = 5.72 + ((i * 7) % 10) * 0.032, r = 0.66 + (y - 5.7) * 0.6, w = 0.34 + (i % 4) * 0.09, t = (i % 5) * 0.05 - 0.08; s.matt(["#a88253", "#6f5030", "#8d6b45"][i % 3], 0.9).tube([[Math.sin(a - w) * r, y - t, Math.cos(a - w) * r], [Math.sin(a) * (r + 0.05), y, Math.cos(a) * (r + 0.05)], [Math.sin(a + w) * (r + 0.02), y + t, Math.cos(a + w) * (r + 0.02)]], 0.019, 4, 0, false); }
  s.at(0, 5.9, 0, 0.9, () => wader(s, COATS[0]), 1.28);
}, q);

export const rib = (q = 1) => shape((s) => {
  for (const e of [-1, 1]) {
    s.metal("#8f6838", 0.36).at(e * 0.15, 0, 0, 0, () => {
      const line = smooth([[2.34, 1.28], [2.36, 1.75], [2.16, 2.3], [2.02, 2.8], [2.16, 3.2], [2.14, 3.42]], 16);
      s.tube(line.map(([r, y]): V => [0, y, r]), (f) => 0.085 - 0.03 * Math.abs(f - 0.3), 4, 0, false);
    });
    s.metal("#8d5a35", 0.38).at(e * 0.2, PIVOT, HUB, 0, () => gear(s, 0.3, 14, 0.02), 1, [0, 0, (-e * Math.PI) / 2]);
  }
  s.metal(STEEL, 0.4).tube([[-0.26, PIVOT, HUB], [0.26, PIVOT, HUB]], 0.05, 10);
}, q);

export const arm = (q = 1) => shape((s) => {
  const L = LONG - 0.62;
  s.lacquer("#dfd5b8", 0.4).box([0.15, 0.22, L * 0.55], [0, 0, L * 0.275], 0.014);
  s.box([0.12, 0.17, L * 0.45], [0, -0.01, L * 0.725], 0.012);
  for (const e of [-1, 1]) s.lacquer(BLUE, 0.4).box([0.012, 0.09, L * 0.84], [e * 0.074, 0, L * 0.5], 0.003);
  s.metal("#8d5a35", 0.36).at(0, 0, L * 0.86, 0, () => s.turn([[0.1, 0], [0.16, 0.03], [0.16, 0.08], [0.11, 0.1], [0.11, 0.16], [0.17, 0.19], [0.17, 0.25], [0.1, 0.28], [0.08, 0.4]], [0, 0, 0], 16), 1, [Math.PI / 2, 0, 0]);
  s.metal(STEEL, 0.3).tube([[0, -0.16, 0.5], [0, -0.13, 1.7]], 0.045, 8);
  s.matt("#4c8286", 0.85);
  const k = [...s.kind];
  s.sheet((u, v) => { const a = u * TAU, r = 0.11 + 0.075 * Math.sin(Math.PI * Math.min(0.9, 0.02 + v * 0.9)) ** 0.8 + 0.014 * Math.sin(a * 9 + v * 3) * v + 0.012 * Math.sin(v * 22 + Math.sin(a * 2)); return [Math.cos(a) * r, Math.sin(a) * r, L * 0.905 + v * 0.46]; }, [0, 0, 2, 1], 36, 10, () => k);
  s.metal(GOLD); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; s.tube([[Math.cos(a) * 0.15, Math.sin(a) * 0.15, L * 0.9], [Math.cos(a) * 0.205, Math.sin(a) * 0.205, L * 0.9]], 0.014, 5); s.ball(0.026, [Math.cos(a) * 0.215, Math.sin(a) * 0.215, L * 0.9], 8); }
}, q);

export const GRIP = 0.34;

export const stick = (q = 1) => shape((s) => {
  s.matt("#1b1a19", 0.9).turn([[0.055, -0.1], [0.05, -0.04], [0.03, 0.01], [0.016, 0.03]], [0, 0, 0], 14);
  s.metal("#b9bcbb", 0.25).tube([[0, 0, 0], [0, GRIP * 0.6, 0.01], [0, GRIP, 0]], 0.013, 8, 8);
  s.metal("#b9bcbb", 0.25).tube([[-0.15, GRIP, 0], [0.15, GRIP, 0]], 0.012, 8);
  for (const e of [-1, 1]) s.matt("#1b1a19", 0.8).tube([[e * 0.06, GRIP, 0], [e * 0.16, GRIP, 0]], 0.018, 10);
  s.lacquer("#c4573f", 0.25).ball(0.03, [0, GRIP, 0], 12);
}, q);
