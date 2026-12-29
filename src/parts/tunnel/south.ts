import { pace } from "../../core/pace";
import type { V } from "../dome/soup";
import { spotAt } from "../track/loop";
import { chance, range, turned, type Q, type Zone } from "./bake";
import { bench, pendant, person, rail, room } from "./folk";
import { at, HALF, meets } from "./passage";

export const LENS = { from: 368, to: 388, sill: 0.28, head: 2.4 }, STORE = { from: 394, to: 421, sill: 0.28, head: 2.4 };
export const frames = (k: Zone, glass: Zone | null, g: { from: number; to: number; sill: number; head: number }, side: number, c: string, step = 2.4) => {
  const ss = range(g.from, g.to, step), fine = range(g.from, g.to, 1.2), x = side * HALF;
  k.use({ c, rough: 0.4 });
  for (const [y0, y1] of [[g.sill - 0.07, g.sill + 0.05], [g.head - 0.05, g.head + 0.09]]) { k.strip(fine, [x - side * 0.09, y0], [x - side * 0.09, y1]); k.strip(fine, [x - side * 0.09, y1], [x + side * 0.16, y1], 1, y1 + 5); k.strip(fine, [x - side * 0.09, y0], [x + side * 0.16, y0], 1, y0 - 5); }
  for (const s of ss) k.box(at(s), Math.min(x - side * 0.09, x + side * 0.12), Math.max(x - side * 0.09, x + side * 0.12), g.sill, g.head, -0.035, 0.035);
  if (glass) glass.strip(fine, [x + side * 0.03, g.sill], [x + side * 0.03, g.head]);
};
const skin = (k: Zone, from: number, to: number, sill: number, head: number, side: number, base: number, top: number, c: string) => {
  const ss = range(from, to, 1.2), o = side * (HALF + 0.17), far = side * 16;
  k.use({ c, rough: 0.8, mode: 1 });
  for (const [a, b, n] of [[base, sill, 4], [head, top, 2]] as [number, number, number][]) for (let i = 1; i < ss.length; i++) for (let j = 0; j < n; j++) { const p = (s: number, t: number) => spotAt(s, o, a + (b - a) * t), [t, u] = [j / n, (j + 1) / n]; k.toward(p(ss[i - 1], t), p(ss[i], t), p(ss[i], u), p(ss[i - 1], u), spotAt(ss[i], far, 1), [[ss[i - 1], (b - a) * t], [ss[i], (b - a) * t], [ss[i], (b - a) * u], [ss[i - 1], (b - a) * u]]); }
};
const pod = (k: Zone, p: V, size: number, c: string, v: number, phase: number, span: number, low: boolean) => {
  const uv = (): Q[] => [[phase, span], [phase, span], [phase, span], [phase, span]], sides = low ? 8 : 14, rows = [-1, -0.9, -0.6, -0.2, 0.3, 0.7, 0.92, 1];
  const f = (r: number, a: number, h: number): V => [p[0] + h * 0.62 * size, p[1] + 0.5 * size + Math.sin(a) * r * size * 0.5, p[2] + Math.cos(a) * r * size * 0.55];
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < sides; i++) { const [a, b] = [(i / sides) * Math.PI * 2, ((i + 1) / sides) * Math.PI * 2], [h, g] = [rows[j - 1], rows[j]], [r, q] = [Math.sqrt(1 - h * h), Math.sqrt(1 - g * g)], up = Math.sin((a + b) / 2) > 0.2, front = h > -0.3; k.use({ c: up && front ? "#1d2a38" : c, rough: up && front ? 0.15 : 0.35, mode: 10, glow: v }); const n = (r: number, a: number, h: number): V => { const l = Math.hypot(h, r) || 1; return [h / l, (Math.sin(a) * r) / l, (Math.cos(a) * r) / l]; }; k.quad(f(r, a, h), f(r, b, h), f(q, b, g), f(q, a, g), uv(), [n(r, a, h), n(r, b, h), n(q, b, g), n(q, a, g)]); }
};
const hall = (k: Zone, glass: Zone, low: boolean) => {
  const y = 0, [x, z] = [98.4, -124.6], turn = (r: number, a: number, h: number, o: V): V => [o[0] + Math.cos(a) * r, o[1] + h, o[2] + Math.sin(a) * r], n = low ? 16 : 28;
  room(k, [84.6, 107.5, y, 9.2, -148, -111], "#27506b", "#6b6f77", "#1c2430", [2], [meets(84.6, 1, 350, 372), meets(107.5, 1, 380, 396)]);
  skin(k, 364.5, 388.8, LENS.sill, LENS.head, 1, -4.95, 4.25, "#27506b");
  k.use({ c: "#d8dde2", rough: 0.3 }); k.lathe((r, a, h) => turn(r, a, h, [x, y, z]), [[3.1, 0], [3.1, 0.22], [2.85, 0.34], [2.6, 0.95], [2.4, 1.05], [0.01, 1.06]], n);
  k.use({ c: "#c8893c", rough: 0.25 }); k.lathe((r, a, h) => turn(r, a, h, [x, y, z]), [[2.42, 1.05], [2.5, 1.1], [2.42, 1.16]], n);
  k.use({ c: "#e6e9ea", rough: 0.28 });
  const arm = Array.from({ length: 13 }, (_, i): V => { const a = -0.5 + (i / 12) * 2.35; return [x - 0.55 - Math.cos(a) * 2.1 + 0.5, y + 3.35 + Math.sin(a) * 2.7, z + 0.2]; });
  for (let i = 1; i < arm.length; i++) k.bar(arm[i - 1], arm[i], 0.95, 0.7);
  k.box(turned([x, y, z], 0), -1.5, 1.5, 1.95, 2.2, -1.25, 1.25);
  k.use({ c: "#2c3540", rough: 0.4 }); for (const s of [-1, 1]) { k.box(turned([x, y, z], 0), s * 1.1 - 0.12, s * 1.1 + 0.12, 1.05, 1.95, -0.5, 0.5); k.lathe((r, a, h) => [x - 1.55 + Math.cos(a) * r, 3.1 + Math.sin(a) * r, z + 0.2 + s * h], [[0.62, 0.35], [0.62, 0.62], [0.5, 0.68], [0.01, 0.68]], 18); }
  const lean = -0.2, tubeAt = (r: number, a: number, h: number): V => [x + 0.5 + Math.cos(a) * r + (h - 2.6) * lean, h, z + Math.sin(a) * r];
  k.use({ c: "#e9ecee", rough: 0.2 }); k.lathe(tubeAt, [[0.34, 2.75], [0.42, 3.05], [0.42, 3.35], [0.85, 3.65], [0.92, 3.85], [0.92, 6.5], [0.72, 6.75], [0.72, 7.7], [0.86, 7.8], [0.86, 8.15], [0.6, 8.25], [0.01, 8.2]], n);
  k.use({ c: "#c8893c", rough: 0.22 }); for (const h of [3.9, 5.1, 6.4, 7.72]) { const r = h > 6.5 ? 0.78 : 0.97; k.lathe(tubeAt, [[r - 0.05, h - 0.08], [r, h - 0.04], [r, h + 0.04], [r - 0.05, h + 0.08]], n); }
  k.use({ c: "#7fe0ff", rough: 0.3, glow: 2 }); k.lathe(tubeAt, [[0.01, 2.72], [0.33, 2.74]], n); k.lathe((r, a, h) => turn(r, a, h, [x + 0.45, 2.21, z]), [[0.62, 0.01], [0.01, 0.02]], n); k.lamp([x + 0.4, 2.6, z - 0.9], [0.5, 1.3, 1.7], 1.2);
  const track = z - 1.75;
  k.use({ c: "#363c45", rough: 0.5 }); k.box(turned([0, 0, 0], 0), 84.6, x - 2.2, 0.24, 0.42, track - 0.7, track + 0.7); k.use({ c: "#e0a43a", rough: 0.5, glow: 0.3 }); k.box(turned([0, 0, 0], 0), 84.6, x - 2.2, 0.42, 0.46, track - 0.72, track - 0.62);
  k.use({ c: "#1a2028", rough: 0.6 }); k.box(turned([0, 0, 0], 0), x - 2.6, x - 0.2, 0.3, 2.2, track - 1.05, track + 1.05); k.use({ c: "#7fe0ff", rough: 0.4, glow: 1.4 }); for (const h of [0.42, 2.02]) k.box(turned([0, 0, 0], 0), x - 2.66, x - 2.6, h, h + 0.08, track - 0.9, track + 0.9); for (const q of [-0.92, 0.86]) k.box(turned([0, 0, 0], 0), x - 2.66, x - 2.6, 0.42, 2.1, track + q, track + q + 0.06); k.use({ c: "#05070a", rough: 0.9 }); k.box(turned([0, 0, 0], 0), x - 2.64, x - 2.6, 0.5, 2.02, track - 0.86, track + 0.86);
  for (let i = 0; i < 6; i++) pod(k, [84, 0.42, track], 1.15, "#3f86c9", 0.55, i * 2.05, 12.3, low);
  const ty = 2.62; k.use({ c: "#c4c9ce", rough: 0.3 }); for (const s of [0, 0.5, 1]) k.lathe((r, a, h) => [x + 1.0 + s * 8 + h, ty + Math.sin(a) * r, track + Math.cos(a) * r], [[0.33, -0.05], [0.37, -0.05], [0.37, 0.05], [0.33, 0.05]], 18); for (const s of [0.5, 0.97]) k.pipe([[x + 1 + s * 8, 0, track], [x + 1 + s * 8, ty - 0.35, track]], 0.05, 6);
  k.use({ c: "#8fe4ff", rough: 0.4, glow: 0.8 }); k.box(turned([0, 0, 0], 0), x + 0.2, 107.5, ty - 0.3, ty - 0.27, track - 0.05, track + 0.05);
  glass.use({ c: "#bfe8ff" }); glass.lathe((r, a, h) => [x + 0.2 + h, ty + Math.sin(a) * r, track + Math.cos(a) * r], [[0.33, 0], [0.33, 9]], 20);
  for (let i = 0; i < 14; i++) pod(k, [x + 0.3, ty - 0.24, track], 0.27, "#3f86c9", 0.3, i * 0.62, 8.68, true);
  for (let r = 0; r < 4; r++) rail(k, range(87, 105, 3).map((q): Q => [q, -133.6 - r * 1.25 + 2.6]).map(([a, b]): Q => [a, b + 0]), 0);
  if (!low) for (let i = 0; i < 26; i++) { const r = i % 3; person(k, [87.4 + (i * 0.68), 0, -130.4 - r * 1.25 + (chance(i) - 0.5) * 0.3], (r % 2 ? 1.57 : -1.57) + (chance(i + 9) - 0.5), i, low); }
  for (let i = 0; i < 4; i++) { k.use({ c: ["#d7a13b", "#b9503f", "#3d8e88", "#e4ddcc"][i], rough: 0.7 }); k.lathe((r, a, h) => [89 + i * 5.3 + Math.cos(a) * r, 5.9 + Math.sin(a) * r, -111.1 - h], [[1.6, 0], [1.6, 0.1], [0.01, 0.1]], 28); k.use({ c: "#eef1f2", rough: 0.5 }); for (let q = 0; q < 3; q++) k.pipe(Array.from({ length: 25 }, (_, m): V => { const a = (m / 24) * Math.PI * 2, u = Math.cos(a) * 1.3, v = Math.sin(a) * 0.5, t = (q * Math.PI) / 3 + i; return [89 + i * 5.3 + u * Math.cos(t) - v * Math.sin(t), 5.9 + u * Math.sin(t) + v * Math.cos(t), -111.24]; }), 0.035, 5); }
  for (const [a, b] of [[88, -132], [94, -133.5], [100.5, -134], [104.5, -131], [88.5, -119], [104, -118], [96, -115]]) pendant(k, [a, 7.4, b], 9.2, [1.25, 1.15, 0.95], 3.4);
  k.lamp([x, 8.7, z - 3], [1.1, 1.2, 1.3], 3.6);
};
const goods = (k: Zone, o: V, turn: number, wide: number, levels: number, seed: number, deep = 0.45) => {
  const f = turned(o, turn); k.use({ c: "#e2ddd0", rough: 0.6 }); k.box(f, -wide / 2, wide / 2, 0, 0.16, -deep, 0); k.box(f, -wide / 2, wide / 2, 0.16, levels * 0.46 + 0.2, -deep, -deep + 0.03); for (const s of [-1, 1]) k.box(f, (s * wide) / 2 - 0.03, (s * wide) / 2 + 0.03, 0, levels * 0.46 + 0.24, -deep, 0);
  const tone = ["#c8443a", "#e0a63b", "#31689b", "#e8e2d2", "#3b8c80", "#7a4d8a", "#d9763a", "#23303f"];
  for (let l = 0; l < levels; l++) { const y = 0.16 + l * 0.46; k.use({ c: "#efeadc", rough: 0.5 }); if (l) k.box(f, -wide / 2, wide / 2, y - 0.03, y, -deep, 0.01); const kind = tone[Math.floor(chance(seed + l * 7) * 8)]; for (let x = -wide / 2 + 0.08, i = 0; x < wide / 2 - 0.2; i++) { const w = 0.12 + 0.13 * chance(seed + l * 31 + Math.floor(i / 3)), h = 0.14 + 0.24 * chance(seed * 3 + l * 13 + Math.floor(i / 3)); if (chance(seed + i * 17 + l) > 0.12) { k.use({ c: chance(seed + l + Math.floor(i / 3) * 5) > 0.45 ? kind : tone[Math.floor(chance(seed + l + Math.floor(i / 3) * 9) * 8)], rough: 0.5 }); k.box(f, x, x + w, y, y + h, -deep + 0.1, -0.05 - 0.08 * chance(i + l)); } x += w + 0.025; } }
};
const rocket = (k: Zone, p: V, h: number, c: string, fin: string, tilt = 0) => { const f = (r: number, a: number, y: number): V => [p[0] + Math.cos(a) * r * h + y * h * Math.sin(tilt), p[1] + y * h * Math.cos(tilt), p[2] + Math.sin(a) * r * h]; k.use({ c, rough: 0.3 }); k.lathe(f, [[0.05, 0.05], [0.1, 0.2], [0.125, 0.45], [0.1, 0.7], [0.05, 0.88], [0.004, 1]], 14); k.use({ c: fin, rough: 0.4 }); k.lathe(f, [[0.052, 0.88], [0.03, 0.94], [0.004, 1.01]], 12); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.4; k.both(f(0.1, a, 0.32), f(0.3, a, 0.02), f(0.27, a, 0), f(0.06, a, 0.1)); } };
const shop = (k: Zone, low: boolean) => {
  const y = 0.3; room(k, [107.8, 135, y, 8.6, -152, -119], "#7d5a45", "#b7aa95", "#4a4038", [2], [meets(107.8, 1, 380, 396), meets(135, 1, 414, 432)]);
  skin(k, 388.8, 427, STORE.sill, STORE.head, 1, -4.65, 3.65, "#8a6750");
  for (let i = 0; i < 8; i++) goods(k, [110 + i * 3.1, y, -119.1], Math.PI, 2.9, 5, i * 5);
  for (const [x, t] of [[108, Math.PI / 2], [134.8, -Math.PI / 2]] as Q[]) for (let i = 0; i < 4; i++) goods(k, [x, y, -122 - i * 3.4], t, 3.1, 5, x + i * 9);
  for (let i = 0; i < 4; i++) for (const s of [0, 1]) goods(k, [113 + i * 6.3, y, s ? -126.05 : -125.1], s ? Math.PI : 0, 3.6, 3, 80 + i * 4 + s);
  for (const [x, z, i] of [[113, -134.5, 0], [119.5, -136.5, 1], [126, -135, 2], [116.5, -129.8, 3], [123.2, -130, 4], [131.5, -130.5, 5]]) {
    const f = (r: number, a: number, h: number): V => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r]; k.use({ c: "#e9e3d5", rough: 0.4 }); k.lathe(f, [[0.6, 0], [0.6, 0.08], [0.16, 0.14], [0.16, 0.7], [1.2, 0.78], [1.25, 0.84], [0.01, 0.85]], 24); k.lathe(f, [[0.5, 0.85], [0.5, 1.15], [0.01, 1.16]], 20);
    rocket(k, [x, y + 1.16, z], 1.5, "#dfe2e4", ["#c4402f", "#2c6ca3", "#d99a2f"][i % 3]); for (let q = 0; q < 14; q++) { const a = (q / 14) * Math.PI * 2, g = turned(f(0.86, a, 0.85), -a); k.use({ c: ["#d8523c", "#3b7fb0", "#e2b144", "#4f9a7f"][(q + i) % 4], rough: 0.5 }); k.box(g, -0.12, 0.12, 0, 0.16 + 0.14 * chance(q + i), -0.1, 0.1); }
  }
  const c = turned([129.6, y, -138.2], 0.75); k.use({ c: "#3c6e74", rough: 0.5 }); k.box(c, -1.7, 1.7, 0, 1, -0.35, 0.35); k.use({ c: "#efe9da", rough: 0.3 }); k.box(c, -1.8, 1.8, 1, 1.06, -0.45, 0.45); k.use({ c: "#2a2d32", rough: 0.4 }); k.box(c, -0.7, -0.2, 1.06, 1.36, -0.2, 0.2); person(k, c(0, 0, 0.9), 0.75 + Math.PI, 77, low);
  if (!low) for (const [x, z, t, i] of [[114.8, -133.2, 2.5, 1], [111.4, -135.6, 1, 2], [121.4, -135.2, -1.9, 3], [118.6, -132.2, 0.4, 4], [124.5, -137, 0.9, 5], [127.9, -133.8, -2, 6], [120, -127.4, 0, 7], [115.2, -127.2, 0.3, 8], [128.8, -127.4, 0, 9], [130.6, -135.2, 0.7, 10], [122.4, -121, 0, 12], [112.2, -121.2, 0, 13], [118.4, -139.4, 2.9, 14], [123.4, -140.4, 0.2, 15], [115.4, -139.8, 1.4, 16], [133.6, -128.8, -1.2, 17]]) person(k, [x, y, z], t, i * 3 + 100, low);
  for (const [x, z, t] of [[117, -141, 0.5], [126.5, -139, -0.4], [111, -131, 0.6]]) { rocket(k, [x, 5.0, z], 2.3, "#e8e4d8", "#c4402f", t); k.use({ c: "#1f2125", rough: 0.6 }); k.pipe([[x, 6.6, z], [x, 8.6, z]], 0.01, 4); }
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) pendant(k, [111.5 + i * 7, 5.6 - (j === 2 ? 0.4 : 0), -122.5 - j * 6.6], 8.6, [1.7, 1.35, 0.92], 2.7);
  k.use({ c: "#5b4c40", rough: 0.7 }); for (let i = 0; i < 6; i++) k.box(turned([0, 0, 0], 0), 107.8, 135, 8.2, 8.6, -121 - i * 5.2, -120.75 - i * 5.2);
  bench(k, [133.6, y, -131.4], -Math.PI / 2, 2, "#8a5a34");
};
export const south = async (k: Zone, glass: Zone, low: boolean) => { hall(k, glass, low); if (pace.due()) await pace.rest(); shop(k, low); if (pace.due()) await pace.rest(); frames(k, glass, LENS, 1, "#c9ced4"); frames(k, glass, STORE, 1, "#c98f4a"); };
