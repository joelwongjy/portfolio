import { bannerRect, SIGNS } from "./atlas";
import { cabinet } from "./desk";
import { BLUE, DARK, GOLD, shape, Shape, smooth, STEEL, TAU, VIOLET, WHITE, type P, type V } from "./kit";
import { ARMS, HUB, LONG, PIVOT } from "./motion";
import { FLY, LANE, railing, spot } from "./yard";

export const DECK = 0.16, POOL = 0.05;
const RAIL = { rail: "#4246a0", bar: "#5a5cb4", knob: GOLD }, RED = "#8f1d33";

const star = (s: Shape, r: number, at: V, rot: V) => s.at(at[0], at[1], at[2], 0, () => {
  const k = [...s.kind];
  for (let i = 0; i < 5; i++) s.at(0, 0, 0, 0, () => s.sheet((u, v) => { const a = (u - 0.5) * (TAU / 5), q = r * (1 - 0.56 * Math.abs(u - 0.5) * 2) * (1 - v * 0.98); return [-Math.sin(a) * -q, Math.cos(a) * q, 0]; }, [0, 0, 1, 1], 2, 1, () => k), 1, [0, 0, (i * TAU) / 5]);
}, 1, rot);

export const flyerStill = () => shape((s) => {
  s.matt("#8d8b88", 0.85, 0.1).arc([[10.1, -0.2], [10.1, DECK], [6.62, DECK]], 0, TAU, 96);
  s.matt("#b9b2a4", 0.8).arc([[6.62, DECK], [6.62, 0.2], [6.36, 0.2], [6.34, -0.1]], 0, TAU, 96);
  s.matt("#b5b7bb", 0.8).arc([[9.36, DECK + 0.004], [9.28, DECK + 0.004]], 0, TAU, 96);
  s.matt("#5e686c", 0.9).arc([[6.4, 0.005], [4.3, 0.005]], 0, TAU, 48);
  s.matt("#a79f92", 0.85).arc([[4.42, 0], [4.42, 0.4], [4.18, 0.42]], 0, TAU, 64);
  s.lacquer("#5a5f9e", 0.5).arc([[4.18, 0.42], [2.2, 0.42]], 0, TAU, 64);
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
    s.metal(GOLD); star(s, 0.15, [0, 0.52, 0.02], [0, 0, 0]); star(s, 0.15, [0, 0.52, -0.02], [0, Math.PI, 0]);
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
  s.at(dx, 0, dz, LANE.desk, () => cabinet(s, "#2b3678", GOLD, true));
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

export const rotor = (q = 1) => shape((s) => {
  s.lacquer(RED, 0.4).arc([[2.5, 0.42], [2.5, 0.54], [2.42, 0.56]], 0, TAU, 64);
  s.lacquer(BLUE, 0.4).arc([[2.4, 0.56], [2.34, 1.16]], 0, TAU, 64);
  s.lacquer(RED, 0.4).arc([[2.4, 1.16], [2.46, 1.18], [2.46, 1.28], [2.1, 1.32]], 0, TAU, 64);
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48;
    s.lacquer(i % 2 ? "#d2557f" : "#6f78bd", 0.4);
    const k = [...s.kind];
    s.sheet((u, v) => { const w = (u - 0.5) * (TAU / 48) * (1 - v * 0.97), y = 0.58 + v * 0.55, r = 2.425 - v * 0.06; return [Math.sin(a + w) * r, y, Math.cos(a + w) * r]; }, [0, 0, 1, 1], 2, 1, () => k);
  }
  s.lacquer(BLUE, 0.38).arc(smooth([[2.2, 1.32], [2.16, 1.7], [1.86, 2.3], [1.68, 2.8], [1.72, 3.2], [1.8, 3.35]], 14), 0, TAU, 48);
  for (let i = 0; i < 48; i++) { const a = (i * 2.399) % TAU, y = 1.75 + ((i * 7) % 11) * 0.12, r = y < 1.75 ? 2.17 : y < 2.3 ? 2.18 - (y - 1.75) * 0.51 : y < 2.8 ? 1.9 - (y - 2.3) * 0.36 : 1.73; s.metal("#e0b34e", 0.3); star(s, 0.06, [Math.sin(a) * r, y, Math.cos(a) * r], [0, a, 0]); }
  s.metal(GOLD).arc([[1.8, 3.3], [2.18, 3.34], [2.21, 3.42], [2.18, 3.5], [1.8, 3.52], [0.7, 3.62], [0.5, 3.9], [0.3, 4.0]], 0, TAU, 48);
  s.lacquer(RED, 0.4).arc([[2.22, 3.36], [2.23, 3.47]], 0, TAU, 48);
  for (let i = 0; i < ARMS; i++) {
    const a = ((i + 0.5) * TAU) / ARMS;
    s.at(Math.sin(a) * 2.05, 3.5, Math.cos(a) * 2.05, a, () => {
      s.metal("#c79a45", 0.3);
      const curl = (e: number) => Array.from({ length: 15 }, (_, k): V => { const t = k / 14, q = t * 4.6, r = 0.2 * (1 - t * 0.72); return [e * (0.2 - Math.cos(q) * r), 0.24 + Math.sin(q) * r, 0]; });
      for (const e of [-1, 1]) s.tube([[0, 0, 0], ...curl(e)], (f) => 0.024 - 0.012 * f, 5, 0, false);
      s.tube([[0, 0, 0], [0, 0.5, 0]], 0.018, 5);
      s.ball(0.045, [0, 0.55, 0], 8);
    });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8, high = i % 2 ? 5.35 : 6.0, out = i % 2 ? 2.05 : 1.45;
    const at = (r: number, y: number): V => [Math.sin(a) * r, y, Math.cos(a) * r];
    s.metal("#a88446", 0.34).tube([at(1.3, 3.5), at(1.75, 4.2), at(out + 0.25, high - 0.75), at(out, high - 0.34)], 0.022, 6, 14);
    s.at(...at(out, high), a, () => {
      s.metal(GOLD).hoop(0.33, 0.026, [0, 0, 0], "z", 24, 6);
      s.hoop(0.2, 0.012, [0, 0, 0], "z", 18, 5);
      s.metal("#cfd6da", 0.25);
      for (let k = 0; k < 8; k++) { const q = (k * TAU) / 8; s.tube([[Math.cos(q) * 0.07, Math.sin(q) * 0.07, 0], [Math.cos(q) * 0.31, Math.sin(q) * 0.31, 0]], (f) => 0.022 - 0.016 * f, 5, 0, false); }
      s.lacquer(["#d9546b", "#2f9f9a"][i % 2], 0.2).ball(0.09, [0, 0, 0], 12, 1);
    });
  }
  s.metal(GOLD).turn([[0.3, 4.0], [0.12, 4.15], [0.07, 4.4], [0.06, 5.9], [0.1, 5.95], [0.05, 6.02]], [0, 0, 0], 14);
  s.matt("#b07a3c", 0.7).turn([[0.2, 6.02], [0.27, 6.05], [0.31, 6.4], [0.35, 6.42], [0.35, 6.48], [0.27, 6.48], [0.24, 6.1]], [0, 0, 0], 20);
  for (let i = 0; i < 4; i++) s.matt("#8a5a2a").hoop(0.285 + i * 0.012, 0.012, [0, 6.12 + i * 0.09, 0], "y", 20, 4);
  const R = 0.74, mid = 7.68, bag = (t: number): P => { const q = Math.PI * t; return [Math.max(0.0001, Math.sin(q) * R * (1 - 0.24 * Math.max(0, Math.cos(q)) ** 1.5)), mid - Math.cos(q) * R * (1 + 0.28 * Math.max(0, Math.cos(q)))]; };
  const hues = ["#7a3f9c", "#2d57b0", "#1f98b4", "#3aa65a", "#e6c534", "#e58a2c", "#d23c3a"];
  hues.forEach((c, i) => {
    const t0 = i ? 0.1 + (0.9 * i) / 7 : 0.08;
    s.lacquer(c, 0.3).arc(Array.from({ length: 5 }, (_, k) => bag(Math.min(1, t0 + ((0.1 + (0.9 * (i + 1)) / 7 - t0) * k) / 4))), 0, TAU, 36);
  });
  s.metal("#d8b25a", 0.4);
  for (let i = 0; i < 16; i++) for (const e of [-1, 1]) s.tube(Array.from({ length: 15 }, (_, k): V => { const t = 0.12 + (k / 14) * 0.84, [r, y] = bag(t), a = (i * TAU) / 16 + e * t * 1.4; return [Math.sin(a) * (r + 0.008), y, Math.cos(a) * (r + 0.008)]; }), 0.008, 3, 0, false);
  for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8, [r, y] = bag(0.12); s.matt("#d9ceb0").tube([[Math.sin(a) * 0.33, 6.46, Math.cos(a) * 0.33], [Math.sin(a) * r, y, Math.cos(a) * r]], 0.008, 4); }
  s.metal(GOLD).turn([[0.1, 8.4], [0.06, 8.46], [0.05, 8.6], [0.09, 8.66], [0.0001, 8.9]], [0, 0, 0], 12);
  s.lacquer("#d9546b", 0.5); const k = [...s.kind];
  for (const e of [1, -1]) s.at(0, 8.72, 0, e > 0 ? 0 : Math.PI, () => s.sheet((u, v) => [e * u * 0.42, (v - 0.5) * 0.24 * (1 - u) + 0.03 * Math.sin(u * 6), 0.02 * e * Math.sin(u * 7)], [0, 0, 1, 1], 8, 1, () => k));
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
  s.lacquer("#c3c9d2", 0.3).box([0.15, 0.22, L * 0.55], [0, 0, L * 0.275], 0.014);
  s.box([0.12, 0.17, L * 0.45], [0, -0.01, L * 0.725], 0.012);
  for (const e of [-1, 1]) s.lacquer("#9aa4b4", 0.4).box([0.012, 0.09, L * 0.84], [e * 0.074, 0, L * 0.5], 0.003);
  s.metal("#8d5a35", 0.36).at(0, 0, L * 0.86, 0, () => s.turn([[0.1, 0], [0.16, 0.03], [0.16, 0.08], [0.11, 0.1], [0.11, 0.16], [0.17, 0.19], [0.17, 0.25], [0.1, 0.28], [0.08, 0.4]], [0, 0, 0], 16), 1, [Math.PI / 2, 0, 0]);
  s.metal(STEEL, 0.3).tube([[0, -0.16, 0.5], [0, -0.13, 1.7]], 0.045, 8);
  s.matt("#24407e", 0.85);
  const k = [...s.kind];
  s.sheet((u, v) => { const a = u * TAU, r = 0.13 + 0.13 * Math.sin(Math.PI * Math.min(0.9, 0.02 + v * 0.9)) ** 0.8 + 0.014 * Math.sin(a * 9 + v * 3) * v + 0.012 * Math.sin(v * 22 + Math.sin(a * 2)); return [Math.cos(a) * r, Math.sin(a) * r, L * 0.905 + v * 0.46]; }, [0, 0, 2, 1], 36, 10, () => k);
  s.metal(GOLD); for (let i = 0; i < 8; i++) { const a = (i * TAU) / 8; s.tube([[Math.cos(a) * 0.15, Math.sin(a) * 0.15, L * 0.9], [Math.cos(a) * 0.205, Math.sin(a) * 0.205, L * 0.9]], 0.014, 5); s.ball(0.026, [Math.cos(a) * 0.215, Math.sin(a) * 0.215, L * 0.9], 8); }
}, q);

export const GRIP = 0.34;

export const stick = (q = 1) => shape((s) => {
  s.matt("#1b1a19", 0.9).turn([[0.055, -0.1], [0.05, -0.04], [0.03, 0.01], [0.016, 0.03]], [0, 0, 0], 14);
  s.metal("#b9bcbb", 0.25).tube([[0, 0, 0], [0, GRIP * 0.6, 0.01], [0, GRIP, 0]], 0.013, 8, 8);
  s.metal("#b9bcbb", 0.25).tube([[-0.15, GRIP, 0], [0.15, GRIP, 0]], 0.012, 8);
  for (const e of [-1, 1]) s.matt("#1b1a19", 0.8).tube([[e * 0.06, GRIP, 0], [e * 0.16, GRIP, 0]], 0.018, 10);
  s.lacquer("#d9546b", 0.25).ball(0.03, [0, GRIP, 0], 12);
}, q);
export { VIOLET, WHITE };
