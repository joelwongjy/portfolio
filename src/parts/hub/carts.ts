import { BRASS, dye, IRON, lit, OAK, RUBBER, type Area, type Kit } from "./kit";
import type { Paint, V } from "./soup";

const wheel = (k: Kit, at: V, r: number, spokes: number, rim: Paint) => k.put(at[0], at[1], at[2], 0, () => {
  const s = k.ware;
  s.paint(RUBBER).hoop(r - 0.008, 0.014, [0, 0, 0], "z", 20, 4);
  s.paint(rim).hoop(r - 0.034, 0.02, [0, 0, 0], "z", 20, 3);
  for (let j = 0; j < spokes; j++) { const a = (j / spokes) * Math.PI * 2; s.tube([[Math.cos(a) * 0.03, Math.sin(a) * 0.03, 0], [Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5, 0], [Math.cos(a) * (r - 0.03), Math.sin(a) * (r - 0.03), 0]], (f) => 0.008 + 0.006 * Math.sin(f * 3.1), 3, 0, false); }
  s.at(0, 0, 0, 0, () => s.paint(BRASS).turn([[0.001, -0.06], [0.03, -0.055], [0.05, -0.02], [0.05, 0.02], [0.03, 0.055], [0.001, 0.07]], [0, 0, 0], 10), 1, [Math.PI / 2, 0, 0]);
});

const awning = (k: Kit, cell: Area, w: number, d: number, y: number, rise: number) => {
  const arch = (u: number) => Math.sin(u * Math.PI) * rise;
  k.cloth(cell, (u, v) => [(v - 0.5) * w, y + arch(u), (u - 0.5) * d], 9, 1, () => 0.02, 0.9);
  for (const e of [-1, 1]) {
    k.cloth(cell, (u, v) => [(u - 0.5) * w, y - (1 - v) * (0.13 + 0.035 * Math.abs(Math.sin(u * Math.PI * 9))), e * (d / 2 + 0.004)], 36, 1, (_, v) => (1 - v) * 0.3, 0.9);
    k.cloth(cell, (u, v) => [e * (w / 2 + 0.003), y + (v - 1) * 0.13 + v * arch(u), (u - 0.5) * d], 9, 1, () => 0.02, 0.9);
    for (const x of [-1, 1]) k.ware.paint(BRASS).tube([[x * (w / 2 - 0.05), 0.98, e * (d / 2 - 0.12)], [x * (w / 2 - 0.05), y, e * (d / 2 - 0.03)]], 0.015, 6);
  }
};

const crate = (k: Kit, at: V, w: number, d: number, fruit: string[], r: number, tilt = 0) => k.put(at[0], at[1], at[2], 0, () => {
  const s = k.ware;
  for (const e of [-1, 1]) for (const y of [0.035, 0.105]) { s.paint(OAK).box([w, 0.06, 0.012], [0, y, (e * d) / 2], 0.002); s.paint(OAK).box([0.012, 0.06, d], [(e * w) / 2, y, 0], 0.002); }
  s.paint(dye("#3a2a18", 0.9, 0, 0)).box([w, 0.02, d], [0, 0.07, 0], 0);
  const [nx, nz] = [Math.floor((w - 0.02) / (r * 2.02)), Math.floor((d - 0.02) / (r * 2.02))];
  for (let layer = 0; layer < 2; layer++) for (let i = 0; i < nx - layer; i++) for (let j = 0; j < nz - layer; j++) {
    if (!layer && i && j && i < nx - 1 && j < nz - 1) continue;
    const x = (i - (nx - layer - 1) / 2) * r * 2.04 + (s.r() - 0.5) * 0.008, z = (j - (nz - layer - 1) / 2) * r * 2.04 + (s.r() - 0.5) * 0.008;
    s.paint({ c: fruit[Math.floor(s.r() * fruit.length)], k: [0, 0.42, 0, 0.05], wash: 0.16 }).at(x, 0.09 + r + layer * r * 1.35, z, s.r() * 6, () => s.ball(r, [0, 0, 0], 7, 1.08), 1, [s.r() * 2, 0, s.r() * 2]);
  }
}, [tilt, 0, 0]);

const body = (k: Kit, w: number, d: number, main: Paint, trim: Paint, sign: Area) => {
  const s = k.ware;
  s.paint(main).box([w, 0.44, d], [0, 0.74, 0], 0.012);
  for (const y of [0.53, 0.945]) s.paint(trim).box([w + 0.035, 0.035, d + 0.035], [0, y, 0], 0.01);
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.paint(trim).turn([[0.024, 0.54], [0.024, 0.58], [0.015, 0.61], [0.024, 0.74], [0.015, 0.87], [0.024, 0.9], [0.024, 0.94]], [x * (w / 2), 0, z * (d / 2)], 8);
  for (const f of [0, Math.PI]) k.put(0, 0, 0, f, () => k.panel(sign, [0, 0.738, d / 2 + 0.003], w * 0.82, w * 0.205));
  s.paint(OAK).box([w + 0.16, 0.036, d + 0.16], [0, 0.98, 0], 0.01);
};

export const lemonade = (k: Kit) => {
  const s = k.ware, [w, d] = [1.7, 0.74], cream = dye("#d8ceb2", 0.42, 0.35, 0.7), green = dye("#24503a", 0.4, 0.4, 0.6);
  for (const z of [-1, 1]) wheel(k, [-0.42, 0.39, z * (d / 2 + 0.05)], 0.39, 12, green);
  s.paint(IRON).tube([[-0.42, 0.39, -0.42], [-0.42, 0.39, 0.42]], 0.018, 6);
  for (const z of [-0.26, 0.26]) s.paint(OAK).box([0.07, 0.53, 0.07], [0.66, 0.265, z], 0.008);
  for (const z of [-0.3, 0.3]) s.paint(OAK).tube([[0.8, 0.56, z], [1.05, 0.66, z], [1.28, 0.84, z]], (f) => 0.03 - f * 0.01, 6, 8);
  s.paint(OAK).tube([[1.26, 0.83, -0.32], [1.26, 0.83, 0.32]], 0.018, 6);
  body(k, w, d, green, cream, "lemon");
  crate(k, [-0.57, 1.0, 0.16], 0.4, 0.33, ["#d9b21e", "#e0bd2e", "#cfa818"], 0.034, 0.22);
  crate(k, [-0.14, 1.0, 0.16], 0.36, 0.33, ["#5f8a24", "#739c30", "#4f7a22"], 0.03, 0.22);
  crate(k, [-0.36, 1.0, -0.2], 0.56, 0.27, ["#d0701a", "#d97d24", "#c4641a"], 0.041, -0.2);
  s.paint({ c: "#c7c9c5", k: [1, 0.22, 0, 0.1] }).turn([[0.14, 1.0], [0.145, 1.03], [0.13, 1.05], [0.135, 1.36], [0.145, 1.37], [0.13, 1.4], [0.06, 1.45], [0.02, 1.46], [0.02, 1.5], [0.001, 1.52]], [0.3, 0, 0.02], 22);
  s.paint(BRASS).tube([[0.3, 1.1, 0.15], [0.3, 1.1, 0.23], [0.3, 1.06, 0.24]], 0.012, 6, 5); s.box([0.05, 0.012, 0.012], [0.3, 1.13, 0.2], 0.002);
  s.paint(IRON).turn([[0.05, 1.0], [0.05, 1.02], [0.02, 1.03], [0.018, 1.22], [0.045, 1.24]], [0.62, 0, 0.12], 10);
  s.paint(BRASS).turn([[0.045, 1.24], [0.09, 1.27], [0.095, 1.29], [0.001, 1.26]], [0.62, 0, 0.12], 12); s.tube([[0.62, 1.38, 0.12], [0.62, 1.42, 0.05], [0.72, 1.4, -0.05]], 0.01, 5, 6);
  for (let j = 0; j < 6; j++) for (let q = 0; q < 2; q++) s.paint({ c: "#e2dccb", k: [0, 0.5, 0, 0] }).turn([[0.028, 0], [0.036, 0.09 + q * 0.03], [0.034, 0.09 + q * 0.03], [0.001, 0.08]], [0.5 + (j % 3) * 0.085, 1.0, -0.15 - Math.floor(j / 3) * 0.09], 9);
  awning(k, "green", w + 0.36, d + 0.62, 2.12, 0.24);
  s.paint(OAK).box([0.03, 0.44, 0.36], [-0.86, 1.23, 0], 0.004); k.put(-0.88, 1.23, 0, -Math.PI / 2, () => k.panel("menuA", [0, 0, 0], 0.32, 0.4));
  k.bloom([0.86, 0.72, 0.3], 0.12, 18, 22, "gold", 0.8, 5);
};

export const almonds = (k: Kit) => {
  const s = k.ware, [w, d] = [1.55, 0.72], maroon = dye("#6d1b1f", 0.36, 0.4, 0.55), gold = dye("#a87e2f", 0.44, 0.35, 0.6), copper: Paint = { c: "#9c5a34", k: [1, 0.26, 0.15, 0.2] };
  for (const z of [-1, 1]) { wheel(k, [-0.46, 0.41, z * (d / 2 + 0.05)], 0.41, 14, gold); wheel(k, [0.54, 0.28, z * (d / 2 + 0.05)], 0.28, 10, gold); }
  for (const [x, y] of [[-0.46, 0.41], [0.54, 0.28]]) s.paint(IRON).tube([[x, y, -0.42], [x, y, 0.42]], 0.018, 6);
  body(k, w, d, maroon, gold, "nuts");
  s.paint(copper).turn([[0.19, 1.0], [0.2, 1.03], [0.2, 1.3], [0.215, 1.32], [0.2, 1.35], [0.13, 1.45], [0.07, 1.49], [0.062, 1.54], [0.062, 2.5], [0.09, 2.52], [0.09, 2.55], [0.06, 2.6], [0.11, 2.66], [0.001, 2.74]], [-0.5, 0, 0], 20);
  s.paint(BRASS).hoop(0.206, 0.01, [-0.5, 1.12, 0], "y", 20, 4); s.box([0.17, 0.13, 0.02], [-0.5, 1.2, 0.2], 0.006); s.paint(lit("#c2541a", 1.1)).box([0.11, 0.07, 0.012], [-0.5, 1.2, 0.212], 0.002);
  s.paint(copper).turn([[0.001, 1.0], [0.17, 1.01], [0.24, 1.07], [0.255, 1.1], [0.245, 1.1], [0.16, 1.045], [0.001, 1.04]], [0.02, 0, 0.1], 22);
  const heap = (x: number, z: number, y: number, r: number, n: number, tints: string[], size: number) => { s.paint({ c: tints[0], k: [0, 0.9, 0, 0] }).turn([[r, 0], [r * 0.6, r * 0.28], [0.001, r * 0.42]], [x, y, z], 12); for (let j = 0; j < n; j++) { const a = j * 2.4, q = Math.sqrt((j + 0.5) / n) * r; s.paint({ c: tints[j % tints.length], k: [0, 0.5, 0, 0], wash: 0.3 }).at(x + Math.cos(a) * q, y + (r - q) * 0.45 + size * 0.4, z + Math.sin(a) * q, s.r() * 6, () => s.ball(size, [0, 0, 0], 5, 0.62), 1, [s.r() - 0.5, 0, s.r() - 0.5]); } };
  heap(0.02, 0.1, 1.06, 0.2, 70, ["#7a4320", "#8d5128", "#6a3818"], 0.018);
  for (let j = 0; j < 3; j++) { const x = 0.42 + (j % 3) * 0.17 - 0.03; k.cloth("sack", (u, v) => { const a = u * 6.283, r = 0.068 + 0.012 * Math.sin(v * 3.1) + (v > 0.85 ? 0.012 : 0); return [x + Math.cos(a) * r, 1.0 + v * 0.17, 0.19 - Math.sin(a) * r]; }, 12, 4, () => 0, 0.1, 0.95); heap(x, 0.19, 1.13, 0.062, 14, [["#a8703a", "#b98048"], ["#4a2413", "#5a2d18"], ["#c29a62", "#b58c54"]][j], 0.014); }
  for (let j = 0; j < 8; j++) k.cloth("claret", (u, v) => { const a = u * 6.283, r = 0.004 + v * 0.036; return [0.36 + (j % 4) * 0.1 + Math.cos(a) * r, 1.0 + v * 0.15, -0.14 - Math.floor(j / 4) * 0.1 - Math.sin(a) * r]; }, 8, 1, () => 0, 0.2, 0.7);
  awning(k, "claret", w + 0.36, d + 0.6, 2.16, 0.22);
  for (let j = 0; j < 7; j++) for (const e of [-1, 1]) s.paint(lit("#f1cf95", 1.1)).ball(0.02, [-0.75 + j * 0.25, 2.12, e * (d / 2 + 0.27)], 6);
  k.put(0.84, 1.24, 0, Math.PI / 2, () => { k.panel("menuB", [0, 0, 0.018], 0.32, 0.4); s.paint(OAK).box([0.36, 0.44, 0.03], [0, 0, 0], 0.004); });
  s.paint(IRON).tube([[0.78, 0.6, 0.2], [0.98, 0.66, 0.2], [1.06, 0.95, 0.2]], 0.014, 5, 8); s.tube([[0.78, 0.6, -0.2], [0.98, 0.66, -0.2], [1.06, 0.95, -0.2]], 0.014, 5, 8); s.paint(OAK).tube([[1.06, 0.95, -0.27], [1.06, 0.95, 0.27]], 0.02, 6);
};
