import * as T from "three";

import { pace } from "../../core/pace";
import type { V } from "../dome/soup";
import { spotAt } from "../track/loop";
import { chance, range, turned, type Q, type Zone } from "./bake";
import { bench, pendant, person, rail, room } from "./folk";
import { HALF, meets } from "./passage";
import { frames } from "./south";

export const WORLD = { from: 30, to: 62, sill: 0.28, head: 2.4 };
const LANDS: [string, number[]][] = [
  ["#d9a441", [-168, 66, -156, 71, -128, 70, -108, 68, -94, 72, -82, 68, -80, 62, -94, 60, -92, 57, -82, 55, -79, 52, -78, 62, -64, 60, -56, 52, -66, 48, -61, 46, -70, 43, -76, 35, -81, 31, -80, 25, -84, 30, -94, 29, -97, 25, -97, 20, -91, 19, -87, 21, -88, 16, -83, 15, -83, 10, -79, 8, -85, 10, -96, 16, -105, 20, -109, 26, -115, 32, -122, 37, -124, 47, -132, 55, -148, 60, -158, 56, -166, 60]],
  ["#c9d8d4", [-52, 82, -30, 83, -20, 76, -22, 70, -40, 65, -45, 60, -54, 68, -60, 76]],
  ["#c8573f", [-78, 8, -72, 12, -61, 10, -51, 4, -48, 0, -35, -6, -39, -15, -41, -22, -48, -27, -54, -34, -58, -38, -63, -42, -66, -48, -69, -54, -74, -50, -73, -38, -71, -28, -71, -18, -77, -13, -81, -5]],
  ["#5f8f5a", [-17, 15, -16, 22, -10, 30, -5, 35, 10, 37, 11, 33, 20, 31, 32, 31, 36, 23, 43, 12, 51, 12, 48, 5, 40, -3, 40, -14, 35, -20, 32, -28, 26, -34, 18, -34, 14, -24, 12, -15, 13, -6, 9, 1, 8, 5, -5, 5, -12, 8]],
  ["#d9a441", [-9, 43, -9, 37, -2, 37, 3, 42, 9, 44, 14, 40, 17, 39, 13, 45, 20, 40, 24, 37, 27, 41, 36, 37, 36, 32, 43, 28, 43, 13, 52, 16, 59, 22, 56, 26, 50, 28, 57, 26, 66, 25, 72, 20, 77, 8, 81, 15, 87, 21, 94, 17, 99, 9, 103, 2, 101, 12, 109, 11, 106, 18, 110, 21, 121, 28, 121, 38, 126, 35, 129, 38, 131, 43, 140, 49, 141, 55, 156, 60, 163, 58, 162, 63, 178, 65, 178, 69, 140, 73, 105, 77, 80, 72, 60, 69, 44, 68, 32, 70, 20, 70, 6, 62, 6, 58, 12, 57, 17, 61, 22, 66, 24, 65, 19, 60, 28, 60, 21, 55, 9, 55, 4, 52, -4, 48, 0, 46]],
  ["#c8573f", [114, -22, 122, -17, 130, -12, 137, -12, 136, -16, 141, -17, 143, -11, 147, -19, 153, -26, 150, -37, 143, -39, 137, -35, 131, -31, 122, -34, 115, -34]],
  ["#d9a441", [-5, 50, 1, 51, 1, 53, -3, 58, -6, 57, -4, 54]], ["#c9d8d4", [-22, 65, -14, 66, -14, 64, -20, 63]], ["#5f8f5a", [44, -25, 50, -16, 49, -13, 44, -18]], ["#c8573f", [130, 32, 136, 34, 140, 36, 142, 43, 145, 44, 141, 38, 138, 34]], ["#5f8f5a", [95, 5, 104, -4, 106, -6, 99, 0]], ["#5f8f5a", [109, 1, 117, 6, 118, 0, 113, -4]], ["#5f8f5a", [131, -1, 141, -3, 150, -10, 138, -8]], ["#5f8f5a", [167, -45, 172, -41, 178, -38, 174, -42, 169, -47]], ["#c9d8d4", [-180, -72, -120, -74, -60, -70, 0, -70, 60, -67, 120, -66, 180, -72, 180, -80, -180, -80]],
];
export const world = () => {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, [w, h] = [c.width, c.height] = [1536, 512], X = (o: number) => ((o + 180) / 360) * w, Y = (a: number) => ((84 - a) / 164) * h;
  const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, "#1f5f78"); sky.addColorStop(0.5, "#2c8296"); sky.addColorStop(1, "#1d5872"); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  g.strokeStyle = "rgba(222,236,230,.22)"; g.lineWidth = 1.5; for (let a = -60; a <= 75; a += 15) { g.beginPath(); g.moveTo(0, Y(a)); g.lineTo(w, Y(a)); g.stroke(); } for (let o = -165; o < 180; o += 15) { g.beginPath(); g.moveTo(X(o), 0); g.lineTo(X(o), h); g.stroke(); }
  g.lineJoin = "round";
  for (const [tone, p] of LANDS) for (const pass of [0, 1]) { g.beginPath(); for (let i = 0; i < p.length; i += 2) { const [x, y, x2, y2] = [X(p[i]), Y(p[i + 1]), X(p[(i + 2) % p.length]), Y(p[(i + 3) % p.length])]; if (!i) g.moveTo((x + x2) / 2, (y + y2) / 2); else g.quadraticCurveTo(x, y, (x + x2) / 2, (y + y2) / 2); } g.closePath(); g.strokeStyle = pass ? "#f1e8d2" : "rgba(8,40,52,.45)"; g.lineWidth = pass ? 3 : 12; if (pass) { g.fillStyle = tone; g.fill(); } g.stroke(); }
  g.globalAlpha = 0.07; for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? "#fff" : "#000"; g.fillRect(chance(i) * w, chance(i + 0.5) * h, 40 + chance(i + 0.2) * 120, 1.5); } g.globalAlpha = 1;
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
};
export const north = async (k: Zone, glass: Zone, low: boolean) => {
  if (pace.due()) await pace.rest(); const f = turned([111.4, 0, -204.1], -2.306), roof = 9.2;
  if (pace.due()) await pace.rest(); room(k, [78, 123, 0, roof, -230, -189], "#3f6f78", "#8b7f72", "#2b3338", [2], [meets(78, -1, 66, 78), meets(123, -1, 12, 24)]);
  if (pace.due()) await pace.rest(); const ss = range(13, 78.4, 1.4), o = -HALF - 0.17;
  if (pace.due()) await pace.rest(); k.use({ c: "#3f6f78", rough: 0.8, mode: 1 });
  if (pace.due()) await pace.rest(); for (let i = 1; i < ss.length; i++) { const open = ss[i] > WORLD.from + 0.1 && ss[i] < WORLD.to + 0.6; for (const [a, b, n] of (open ? [[-4.95, WORLD.sill, 4], [WORLD.head, 4.25, 2]] : [[-4.95, 4.25, 6]]) as [number, number, number][]) for (let j = 0; j < n; j++) { const p = (s: number, t: number) => spotAt(s, o, a + (b - a) * t), [t, u] = [j / n, (j + 1) / n], v = (q: number): number => (b - a) * q; k.toward(p(ss[i - 1], t), p(ss[i], t), p(ss[i], u), p(ss[i - 1], u), spotAt(ss[i], -16, 1), [[ss[i - 1], v(t)], [ss[i], v(t)], [ss[i], v(u)], [ss[i - 1], v(u)]]); } }
  if (pace.due()) await pace.rest(); const [W, y0, y1] = [13, 1.1, 8.3], n = 26;
  if (pace.due()) await pace.rest(); k.use({ c: "#fff", rough: 0.75, mode: 11 }); for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) { const [a, b, u, v] = [i / n, (i + 1) / n, j / 6, (j + 1) / 6], p = (s: number, t: number) => f((s - 0.5) * 2 * W, y0 + (y1 - y0) * t, 0); k.toward(p(a, u), p(b, u), p(b, v), p(a, v), f(0, 4, 9), [[a, u], [b, u], [b, v], [a, v]]); }
  if (pace.due()) await pace.rest(); k.use({ c: "#c79a4e", rough: 0.35 }); k.box(f, -W - 0.15, W + 0.15, y0 - 0.18, y0, -0.1, 0.16); k.box(f, -W - 0.15, W + 0.15, y1, y1 + 0.18, -0.1, 0.16); for (const s of [-1, 1]) k.box(f, s * W - 0.12, s * W + 0.12, y0, y1, -0.1, 0.16);
  if (pace.due()) await pace.rest(); k.use({ c: "#2f565e", rough: 0.8, mode: 1 }); k.quad(f(-W - 6, 0, -0.12), f(W + 6, 0, -0.12), f(W + 6, roof, -0.12), f(-W - 6, roof, -0.12));
  if (pace.due()) await pace.rest(); for (let i = 0; i < 9; i++) { const x = -11.2 + i * 2.8; k.use({ c: "#e8dcc0", rough: 0.5 }); k.pipe([f(x, 8.62, 0.05), f(x, 8.62, 0.75)], 0.03, 6); k.use({ c: "#ffe9bf", rough: 0.6, glow: 1.6 }); k.box(f, x - 0.3, x + 0.3, 8.5, 8.62, 0.66, 0.8); k.lamp(f(x, 8.0, 1.5), [1.0, 0.9, 0.72], 2.3); }
  if (pace.due()) await pace.rest(); const tones = ["#c8372f", "#e2ab2f", "#2f69a8", "#f0ead9", "#2d8a62", "#d9702c", "#6b3f86", "#2a9aa3"];
  if (pace.due()) await pace.rest(); for (let i = 0; i < 16; i++) { const x = -12 + i * 1.6, z = 3.6 + (i % 2) * 1.5; k.use({ c: tones[(i * 3) % 8], rough: 0.9 }); k.sheet((u, v) => f(x + (u - 0.5) * 1.15 + 0.03 * Math.sin(v * 7 + i), 8.7 - v * 1.75, z + 0.07 * Math.sin(u * 8 + i + v * 2)), low ? 4 : 8, 3); k.use({ c: "#d3b36b", rough: 0.3 }); k.pipe([f(x - 0.62, 8.72, z), f(x + 0.62, 8.72, z)], 0.022, 5); k.use({ c: "#333", rough: 0.6 }); k.pipe([f(x, 8.72, z), f(x, roof, z)], 0.008, 4); }
  if (pace.due()) await pace.rest(); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
    if (pace.due()) await pace.rest();
    const g = turned(f(s * (10.8 - i * 0.12), 0, 2.4 + i * 1.75), -2.306 - (s * Math.PI) / 2); k.use({ c: ["#d8783a", "#3b7f8c"][i % 2], rough: 0.5 }); k.box(g, -0.42, 0.42, 0.75, 2.15, -0.12, 0); for (const q of [-0.45, 0.42]) k.box(g, q, q + 0.03, 0.75, 2.15, -0.12, 0.42); k.box(g, -0.45, 0.45, 2.15, 2.2, -0.12, 0.42); k.use({ c: "#8f959b", rough: 0.35 }); k.pipe([g(0, 0, -0.06), g(0, 0.75, -0.06)], 0.06, 8);
    k.use({ c: "#22262b", rough: 0.35 }); k.box(g, -0.16, 0.16, 1.2, 1.62, 0, 0.12); k.pipe([g(-0.24, 1.62, 0.12), g(-0.25, 1.42, 0.17), g(-0.24, 1.22, 0.12)], 0.028, 6); k.pipe([g(-0.24, 1.22, 0.12), g(-0.2, 0.98, 0.16), g(-0.05, 1.05, 0.12), g(-0.02, 1.2, 0.1)], 0.008, 4); k.use({ c: "#cfd4d8", rough: 0.3 }); for (let q = 0; q < 12; q++) k.box(g, -0.1 + (q % 3) * 0.075, -0.05 + (q % 3) * 0.075, 1.27 + Math.floor(q / 3) * 0.06, 1.31 + Math.floor(q / 3) * 0.06, 0.12, 0.13); k.use({ c: "#fff2d2", rough: 0.5, glow: 1.3 }); k.box(g, -0.36, 0.36, 2.1, 2.15, 0.1, 0.36);
    if (!low && chance(i + s * 3) > 0.4) person(k, g(0, 0, 0.62), Math.PI - 2.306 - (s * Math.PI) / 2, 300 + i + s * 10, low);
  }
  if (pace.due()) await pace.rest(); const face = -2.306 + Math.PI;
  if (pace.due()) await pace.rest(); for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) { const p = f(-6.3 + i * 4.2, 0, 3.6 + r * 2.5); bench(k, p, face, 3.2, ["#c0693a", "#3d7f86", "#d0a03e"][r]); if (!low) for (let q = 0; q < 4; q++) if (chance(r * 31 + i * 7 + q) > 0.42) person(k, f(-6.3 + i * 4.2 - 1.15 + q * 0.76, 0, 3.6 + r * 2.5), face + (chance(q + i) - 0.5) * 0.4, 200 + r * 40 + i * 8 + q, low, true); }
  if (pace.due()) await pace.rest(); if (!low) for (let i = 0; i < 15; i++) person(k, f(-8.6 + i * 1.22 + chance(i) * 0.5, 0, 11 + chance(i + 50) * 2.2), face + (chance(i + 20) - 0.5) * 2.2, 400 + i, low);
  if (pace.due()) await pace.rest(); rail(k, range(-7.8, 7.8, 1.95).map((x): Q => { const p = f(x, 0, 1.5); return [p[0], p[2]]; }), 0, "#cda45a");
  if (pace.due()) await pace.rest(); for (const [x, z] of [[-7, 5.5], [0, 5.5], [7, 5.5], [-6, 11.5], [2, 11.5], [9, 10.5], [-11.5, 9]] as Q[]) pendant(k, f(x, 6.9, z), roof, [1.25, 1.02, 0.72], 3.1);
  if (pace.due()) await pace.rest(); const e: V = spotAt(46, -3, 3.6); k.lamp(e, [0.35, 0.33, 0.3], 4);
  if (pace.due()) await pace.rest(); frames(k, glass, WORLD, -1, "#c79a4e");
};
