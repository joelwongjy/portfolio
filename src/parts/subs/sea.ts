import * as T from "three";

import { random } from "../../core/tools";
import type { Ctx } from "../../core/types";
import { noise, rough, Soup, type V } from "../moat/kit";
import { apart, caved, LONG, MOUTH, right, TAIL, WL } from "./plan";
import { bubbleMaterial, fishMaterial, jellyMaterial, ORDER, rayMaterial, seaMaterial, veilMaterial } from "./water";

const TAU = Math.PI * 2, step = T.MathUtils.smoothstep, mix = T.MathUtils.lerp;
const range = (n: number, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const BASE = WL - 5.6, FIELD = { x: 124, z: -304, w: 124, h: 72 };
let grid: { d: number; s: number }[] | null = null;
const field = (x: number, z: number) => { const w = FIELD.w + 1, h = FIELD.h + 1; if (!grid) { grid = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) grid.push(apart(FIELD.x + i, FIELD.z + j)); } return grid[Math.max(0, Math.min(h - 1, Math.round(z - FIELD.z))) * w + Math.max(0, Math.min(w - 1, Math.round(x - FIELD.x)))]; };
export const bed = (x: number, z: number) => { const { d } = field(x, z); return BASE + (noise(x * 0.16, z * 0.16) - 0.4) * 0.9 + (noise(x * 0.5, z * 0.5) - 0.5) * 0.25 + step(d, 3, 9) * (0.3 + noise(x * 0.11 + 9, z * 0.11) * 1.7) + step(d, 11, 17) * 1.8; };

const stone = (k: Soup, x: number, y: number, z: number, w: number, h: number, d: number, c: string, seed: number, dark: number, n = 10) => {
  const f = (u: number, v: number): V => { const a = u * TAU, b = (v - 0.5) * Math.PI, q: V = [Math.cos(a) * Math.cos(b), Math.sin(b), Math.sin(a) * Math.cos(b)], r = 1 + rough(q[0] * 1.3 + seed, q[1] * 1.3 + seed * 1.7, q[2] * 1.3) * 0.75 + (Math.abs(noise(q[0] * 3 + seed, q[1] * 3, q[2] * 3 + seed) - 0.5) - 0.2) * 0.4; return [x + q[0] * r * w, y + q[1] * r * h, z + q[2] * r * d]; };
  k.paint({ c, kind: 0, rough: dark, vary: 0.25 }).sheet(range(n * 2), range(n), f, { ring: true, flip: true });
};
const CORAL = ["#d8663f", "#c9466f", "#d99a35", "#8a5bb0", "#e0c9a0", "#4f9a7e", "#c53a2e", "#d77fa1"], GLOWS = ["#1fd6c4", "#3f8cff", "#9a5cff", "#35e07c", "#ff5ca8"];
const branch = (k: Soup, x: number, y: number, z: number, size: number, r: () => number) => {
  const grow = (p: V, a: number, b: number, l: number, w: number, n: number) => { const q: V = [p[0] + Math.cos(a) * Math.sin(b) * l, p[1] + Math.cos(b) * l, p[2] + Math.sin(a) * Math.sin(b) * l]; k.tube([p, q], (t) => w * (1 - t * 0.3), 4); if (n) for (let i = 0; i < 2 + Number(r() > 0.6); i++) grow(q, a + (r() - 0.5) * 2.8, Math.min(1.2, b + (r() - 0.45) * 0.8), l * (0.66 + r() * 0.2), w * 0.7, n - 1); else k.turn([[w * 0.72, 0], [0, w * 0.9]], q, 4); };
  for (let i = 0; i < 4; i++) grow([x, y - 0.1, z], (i / 5) * TAU + r(), 0.25 + r() * 0.5, size * 0.42, size * 0.055, 2);
};
const brain = (k: Soup, x: number, y: number, z: number, s: number) => k.sheet(range(22), range(6), (u, v) => { const a = u * TAU, b = v * Math.PI * 0.55, g = 1 + 0.05 * Math.sin(a * 11 + Math.sin(b * 9) * 2.4) * Math.sin(b); return [x + Math.cos(a) * Math.sin(b) * s * g, y + Math.cos(b) * s * 0.75 * g, z + Math.sin(a) * Math.sin(b) * s * g]; }, { ring: true });
const pipes = (k: Soup, x: number, y: number, z: number, s: number, r: () => number) => { for (let i = 0; i < 6; i++) { const a = r() * TAU, d = r() * s * 0.4, h = s * (0.6 + r() * 0.8), w = s * (0.1 + r() * 0.05); k.turn([[w * 0.7, 0], [w, h * 0.6], [w * 1.15, h], [w * 0.85, h], [w * 0.7, h * 0.5]], [x + Math.cos(a) * d, y - 0.1, z + Math.sin(a) * d], 8); } };
const plate = (k: Soup, x: number, y: number, z: number, s: number, r: () => number) => { for (let i = 0; i < 3; i++) { const h = s * (0.25 + i * 0.28), w = s * (0.95 - i * 0.24), ox = (r() - 0.5) * s * 0.5, oz = (r() - 0.5) * s * 0.5, t = r() * 9; k.sheet(range(20), range(3), (u, v) => { const a = u * TAU, q = w * v * (1 + 0.13 * Math.sin(a * 5 + t) + 0.07 * Math.sin(a * 11)); return [x + ox + Math.cos(a) * q, y + h + v * v * 0.1 * s + 0.03 * Math.sin(a * 7) * v, z + oz + Math.sin(a) * q]; }, { ring: true }); k.turn([[w * 0.25, -h], [w * 0.1, -0.1], [w * 0.3, 0]], [x + ox, y + h, z + oz], 7); } };
const fan = (k: Soup, x: number, y: number, z: number, s: number, yaw: number, r: () => number) => k.put(x, y, z, yaw, () => { const grow = (px: number, py: number, a: number, l: number, w: number, n: number) => { const [qx, qy] = [px + Math.sin(a) * l, py + Math.cos(a) * l]; k.tube([[px, py, Math.sin(px * 5) * 0.03], [qx, qy, Math.sin(qx * 5) * 0.03]], w, 4); if (n) for (const t of [-0.38, 0.05, 0.42]) grow(qx, qy, a + t + (r() - 0.5) * 0.25, l * 0.72, w * 0.72, n - 1); }; grow(0, -0.05, 0, s * 0.34, s * 0.026, 3); });
const kelp = (k: Soup, x: number, y: number, z: number, h: number, r: () => number) => { const n = Math.round(h * 5), a0 = r() * TAU; k.paint({ c: r() > 0.5 ? "#6d8a2c" : "#8a8a30", kind: 3, rough: 0, vary: 0.3 }); const slip = k.slip; k.tube([[x, y, z], [x, y + h, z]], 0.018, 4); for (let i = 1; i < n; i++) { const t = (i / n) * h, a = a0 + i * 2.4, l = 0.5 + r() * 0.4, w = 0.075 + r() * 0.045; k.look.slip = slip; k.sheet([-1, 0, 1], range(4), (u, v) => { const q = w * Math.sin(Math.min(1, v * 1.15 + 0.08) * Math.PI) ** 0.7 * u, d = v * l; return [x + Math.cos(a) * d - Math.sin(a) * q, y + t + Math.sin(v * 2.2) * 0.13 - v * v * 0.22 + Math.abs(u) * 0.015, z + Math.sin(a) * d + Math.cos(a) * q]; }, { uv: (u) => [u * 0.5 + 0.5, t] }); } };
const tubeUv = (k: Soup, from: number, y: number) => { for (let i = from; i < k.p.length / 3; i++) if (k.k[i * 4 + 2] === 3 && k.t[i * 2 + 1] <= 1.0001 && k.t[i * 2 + 1] >= 0) k.t[i * 2 + 1] = Math.max(0, k.p[i * 3 + 1] - y); };

const ruin = (k: Soup, r: () => number) => {
  const MARBLE = "#b9b39c", s0 = 66, at = (ds: number, off: number) => { const [x, z] = right(s0 + ds, off); return { x, z, y: bed(x, z) }; };
  const drum = (x: number, y: number, z: number, h: number, w: number, tilt = 0, yaw = 0, cap = false) => k.put(x, y, z, yaw, () => { k.paint({ c: MARBLE, kind: 0, vary: 0.12, rough: 0 }).sheet(range(48), range(6), (u, v) => { const a = u * TAU, q = w * (1 - v * 0.14) * (1 - 0.06 * Math.abs(Math.sin(a * 8)) ** 0.6) * (1 - 0.05 * Math.max(0, noise(u * 9, v * 5 + h) - 0.55) * 6); return [Math.sin(a) * q, v * h, Math.cos(a) * q]; }, { ring: true }); k.turn([[w * 1.35, -0.12], [w * 1.35, 0.02], [w * 1.18, 0.1], [w * 1.08, 0.16]], [0, 0, 0], 20); if (cap) { k.turn([[w * 0.86, 0], [w * 1.0, 0.08], [w * 1.25, 0.17], [w * 1.25, 0.2]], [0, h, 0], 20); k.box(0, h + 0.27, 0, w * 2.7, 0.15, w * 2.7, 0.03); } else k.sheet(range(16), [0, 1], (u, v) => [Math.sin(u * TAU) * v * w * 0.86, h - 0.03 + noise(u * 5, v * 3) * 0.12 * v, Math.cos(u * TAU) * v * w * 0.86], { ring: true }); }, tilt);
  for (let i = 0; i < 5; i++) { const p = at(-6 + i * 3, 7.4); drum(p.x, p.y, p.z, [3.4, 3.4, 1.5, 3.4, 2.5][i], 0.34, i === 4 ? 0.09 : 0, i, i < 4 && i !== 2); }
  const [a, b] = [at(-6, 7.4), at(-3, 7.4)]; k.paint({ c: MARBLE, kind: 0, vary: 0.1, rough: 0 }).bar([a.x, a.y + 3.95, a.z], [b.x, b.y + 3.95, b.z], 0.62, 0.42, 0.04); k.bar([a.x, a.y + 4.25, a.z], [b.x, b.y + 4.25, b.z], 0.8, 0.16, 0.03);
  for (let j = 0; j < 3; j++) { const [p, q] = [at(-8, 5.7 + j * 0.45), at(8, 5.7 + j * 0.45)]; for (let i = 0; i < 6; i++) { if (r() < 0.12) continue; const [u, v] = [i / 6, (i + 0.96) / 6], y = BASE - 0.05 + j * 0.24; k.paint({ c: MARBLE, kind: 0, vary: 0.2, rough: 0 }).bar([mix(p.x, q.x, u), y, mix(p.z, q.z, u)], [mix(p.x, q.x, v), y + (r() - 0.5) * 0.06, mix(p.z, q.z, v)], 0.6, 0.3, 0.035); } }
  const fallen = at(3.4, 5); drum(fallen.x, fallen.y + 0.3, fallen.z, 2.2, 0.32, 1.52, 2.1);
  for (let i = 0; i < 16; i++) { const p = at(-9 + r() * 18, 4.6 + r() * 4); k.paint({ c: MARBLE, kind: 0, vary: 0.25, rough: 0 }).put(p.x, p.y + 0.08, p.z, r() * 6, () => k.box(0, 0, 0, 0.3 + r() * 0.5, 0.2 + r() * 0.25, 0.25 + r() * 0.4, 0.04), r() * 0.6, r() * 0.6); }
  const pot = at(-1.7, 4.6); k.paint({ c: "#a8613c", kind: 2, vary: 0.1, rough: 0 }).put(pot.x, pot.y + 0.2, pot.z, 1, () => { k.turn([[0.05, 0], [0.12, 0.08], [0.24, 0.4], [0.2, 0.62], [0.08, 0.78], [0.08, 0.92], [0.13, 0.97], [0.1, 0.97], [0.06, 0.85]], [0, 0, 0], 18); for (const s of [-1, 1]) k.tube([[s * 0.08, 0.9, 0], [s * 0.24, 0.88, 0], [s * 0.21, 0.62, 0]], 0.02, 6); }, 1.35);
  const c = at(0.4, 4.6), dir = right(s0 + 1.2, 0), yaw = Math.atan2(dir[0] - c.x, dir[1] - c.z);
  c.y = Math.max(c.y, WL - 4.05);
  k.paint({ c: MARBLE, kind: 0, vary: 0.05, rough: 0 }).put(c.x, 0, c.z, yaw + 0.1, () => { k.box(0, c.y - 0.13, 0.1, 2.3, 0.26, 1.7, 0.04); k.box(0, c.y - 1.2, 0.1, 1.9, 2.0, 1.35, 0.05); k.box(0, c.y - 2.0, 0.1, 2.5, 0.3, 1.9, 0.05); });
  k.put(c.x, c.y + 0.01, c.z, yaw + 0.25, () => {
    k.paint({ c: "#6b4427", kind: 2, vary: 0.1, rough: 0 }); for (let i = 0; i < 4; i++) { k.box(0, 0.09 + i * 0.125, 0.3, 1.1, 0.118, 0.05, 0.01); k.box(0, 0.09 + i * 0.125, -0.3, 1.1, 0.118, 0.05, 0.01); for (const s of [-1, 1]) k.box(s * 0.53, 0.09 + i * 0.125, 0, 0.05, 0.118, 0.6, 0.01); }
    k.put(0, 0.53, -0.3, 0, () => { k.paint({ c: "#5f3b20", kind: 2, vary: 0.1, rough: 0 }).sheet(range(10, 0, Math.PI), [-0.55, 0.55], (t, x) => [x, Math.sin(t) * 0.26, 0.3 - Math.cos(t) * 0.3]); k.paint({ c: "#b8892f", kind: 5, rough: 0 }); for (const x of [-0.42, 0, 0.42]) k.sheet(range(10, 0, Math.PI), [-0.03, 0.03], (t, o) => [x + o, Math.sin(t) * 0.275, 0.3 - Math.cos(t) * 0.315]); }, -1.15);
    k.paint({ c: "#b8892f", kind: 5, rough: 0 }); for (const x of [-0.42, 0.42]) k.box(x, 0.28, 0.33, 0.06, 0.52, 0.02); k.box(0, 0.4, 0.335, 0.15, 0.18, 0.02, 0.01);
    const coin = (x: number, y: number, z: number) => k.put(x, y, z, r() * 6, () => { k.paint({ c: r() > 0.25 ? "#e8b338" : "#d9cfae", kind: 5, rough: 0, vary: 0.2 }).turn([[0.045, 0], [0.047, 0.005], [0.045, 0.011], [0, 0.011]], [0, 0, 0], 6); }, (r() - 0.5) * 1.5, (r() - 0.5) * 1.5);
    for (let i = 0; i < 170; i++) { const [x, z] = [(r() - 0.5) * 0.96, (r() - 0.5) * 0.5]; coin(x, 0.47 + 0.18 * (1 - (x / 0.5) ** 2) * (1 - (z / 0.27) ** 2) + r() * 0.03, z); }
    for (let i = 0; i < 90; i++) { const a = (r() - 0.5) * 2.4, d = 0.4 + r() ** 1.5 * 0.48; coin(Math.sin(a) * d * 1.15, 0.015 + r() * 0.03, Math.cos(a) * d); }
    for (const [x, z, t] of [[0.2, 0.02, "#c0263a"], [-0.18, 0.1, "#2a7fd0"], [0.05, 0.16, "#2fae62"], [0.6, 0.6, "#c0263a"]] as [number, number, string][]) k.paint({ c: t, kind: 5, vary: 0 }).turn([[0, 0], [0.045, 0.045], [0.032, 0.07], [0, 0.07]], [x, x > 0.5 ? 0.03 : 0.66, z], 6);
  });
};

const cave = (k: Soup, r: () => number) => {
  const [a, b] = [MOUTH - 1, TAIL + 1], ss = range(Math.round((b - a) / 0.9), a, b);
  const wall = (u: number, s: number): V => {
    const t = u * TAU, edge = Math.min(s - a, b - s), flare = step(edge, 1.6, 0) * 0.7, w = 5.2 + 1.8 * Math.sin((s - a) * 0.22) * step(edge, 0, 6) - 0.9, [px, py] = [Math.cos(t), Math.sin(t)], n = rough(px * 1.5 + s * 0.3, py * 1.5, s * 0.33) * 2.3 + (Math.abs(noise(px * 4 + s * 0.8, py * 4, s * 0.8) - 0.5) - 0.2) * 0.9;
    const q = right(s, px * (w + n + flare)), y = WL - 3.4 + py * (py > 0 ? 2.7 + n * 0.5 + flare : 2.9 + n * 0.5); return [q[0], y, q[1]];
  };
  k.paint({ c: "#5a4c40", kind: 0, rough: 0.93, vary: 0 }).sheet(range(34), ss, wall, { ring: true });
  for (const [s, out] of [[a, -1], [b, 1]]) k.paint({ c: "#6d5f4e", kind: 0, rough: 0.25, vary: 0 }).sheet(range(34), range(9), (u, v) => { const p = wall(u, s), q = right(s, 0), t = u * TAU, d = v * v * 15 * (0.55 + noise(u * 7 % 7, s) * 0.9), n = rough(p[0] * 0.3 + v * 4, u * 9, v * 5) * 3 * Math.min(1, v * 3), e = right(s + out * (n - v * 0.8), Math.cos(t) * d); return [p[0] + e[0] - q[0], p[1] + Math.sin(t) * d * 0.8, p[2] + e[1] - q[1]]; }, { ring: true });
  const glow = (c: string) => k.paint({ c, kind: 4, rough: 1, vary: 0.2 });
  for (let i = 0; i < 132; i++) {
    const s = mix(a + 4, b - 4, r()), side = r() < 0.72 ? 1 : -1, t = side > 0 ? -0.75 + r() * 1.25 : Math.PI + 0.9 - r() * 1.5, p = wall((t / TAU + 1) % 1, s), m = right(s, 0), d: V = [m[0] - p[0], WL - 3.4 - p[1], m[1] - p[2]], l = Math.hypot(...d), n = d.map((v) => v / l) as V, c = GLOWS[Math.floor(r() * 5)];
    if (i % 4 === 0) for (let j = 0; j < 14; j++) { glow(c); const w = 0.025 + r() * 0.05, q: V = [p[0] + (r() - 0.5) * 1.3 + n[0] * 0.15, p[1] + (r() - 0.5) * 1.1 + n[1] * 0.15, p[2] + (r() - 0.5) * 1.3 + n[2] * 0.15]; k.turn([[0, -w], [w * 0.8, -w * 0.6], [w, 0], [w * 0.7, w * 0.7], [0, w]], q, 6); }
    else if (i % 4 === 1) for (let j = 0; j < 12; j++) { glow(c); const q: V = [n[0] + (r() - 0.5) * 1.5, n[1] + 0.35 + (r() - 0.5) * 1.3, n[2] + (r() - 0.5) * 1.5], h = 0.35 + r() * 0.35; k.tube([p, [p[0] + q[0] * h * 0.6, p[1] + q[1] * h * 0.5, p[2] + q[2] * h * 0.6], [p[0] + q[0] * h, p[1] + q[1] * h + 0.14, p[2] + q[2] * h]], (f) => 0.016 + 0.012 * step(f, 0.8, 1), 4, 4); }
    else if (i % 4 === 2) for (let j = 0; j < 5; j++) { const h = 0.25 + r() * 0.5, w = 0.12 + r() * 0.16, q: V = [p[0] + (r() - 0.5) * 0.9 + n[0] * 0.2, p[1], p[2] + (r() - 0.5) * 0.9 + n[2] * 0.2]; k.paint({ c: "#6f7f92", kind: 2, rough: 0.7, vary: 0.1 }).turn([[0.03, 0], [0.022, h]], q, 6); glow(c).turn([[0, h + w * 0.6], [w * 0.6, h + w * 0.48], [w, h + w * 0.1], [w * 0.93, h], [0.03, h + w * 0.2]], q, 14); }
    else { glow(c); fan(k, p[0] + n[0] * 0.1, p[1], p[2] + n[2] * 0.1, 0.9 + r() * 0.5, Math.atan2(n[0], n[2]), r); }
  }
};

type Cast = { extra: Record<string, [Float32Array, number]>; many: number };
export const depths = async (low: boolean) => {
  const k = new Soup(), r = random(77);
  const g = low ? 2 : 1.25, xs = range(Math.round(FIELD.w / g), FIELD.x, FIELD.x + FIELD.w), zs = range(Math.round(FIELD.h / g), FIELD.z, FIELD.z + FIELD.h);
  k.paint({ c: "#c9b68a", kind: 1, rough: 0, vary: 0 }).sheet(xs, zs, (x, z) => [x, bed(x, z), z], { flip: true });
  for (let i = 0; i < k.p.length / 3; i++) { const q = field(k.p[i * 3], k.p[i * 3 + 2]); if (q.d < 10) k.k[i * 4 + 3] = caved(q.s); }
  const free = (s: number) => caved(s) < 0.01 && (s < MOUTH - 4 || s > TAIL + 4), ruins = (s: number, off: number) => off > 0 && s > 55 && s < 77, ROCK = ["#7d6f5c", "#6c6458", "#8a7761", "#5f5b52"];
  for (let s = 0; s < LONG; s += low ? 3.2 : 1.7) for (const side of [1, -1]) {
    if (!free(s)) continue;
    const off = side * (3.2 + r() ** 1.2 * 5.5), w = 0.35 + r() ** 2.2 * 1.9, [x, z] = right(s + r(), off);
    if (field(x, z).d < 2.3 + w * 0.75 || (ruins(s, off) && Math.abs(off) < 9.5)) continue;
    const y = bed(x, z), h = w * (0.7 + r() * 0.8), c = ROCK[Math.floor(r() * 4)]; stone(k, x, y + h * 0.35, z, w, h, w * (0.7 + r() * 0.5), c, r() * 50, 0, w > 0.9 ? 8 : 5);
    if (w > 0.8 && r() < 0.6) stone(k, x + w * (r() - 0.5) * 2, y + 0.1, z + w * (r() - 0.5) * 2, w * 0.45, w * 0.4, w * 0.5, c, r() * 50, 0, 7);
    for (let i = 0; i < (w > 0.8 ? 2 : 1); i++) {
      const a = r() * TAU, d = w * (0.75 + r() * 0.6), [cx, cz] = [x + Math.cos(a) * d, z + Math.sin(a) * d]; if (field(cx, cz).d < 2.2) continue;
      const cy = bed(cx, cz) + (d < w ? h * 0.4 : 0), size = 0.45 + r() * 0.75, kind = Math.floor(r() * 5); k.paint({ c: CORAL[Math.floor(r() * CORAL.length)], kind: 2, rough: 0, vary: 0.25 });
      if (kind === 0) branch(k, cx, cy, cz, size, r); else if (kind === 1) brain(k, cx, cy, cz, size * 0.6); else if (kind === 2) pipes(k, cx, cy, cz, size * 0.8, r); else if (kind === 3) plate(k, cx, cy, cz, size, r); else fan(k, cx, cy, cz, size * 1.3, r() * 6, r);
    }
  }
  for (let i = 0; i < (low ? 40 : 150); i++) {
    const s = r() * LONG, off = (r() < 0.68 ? 1 : -1) * (2.5 + r() * 2.6); if (!free(s) || (ruins(s, off) && off > 3.4)) continue;
    const [x, z] = right(s, off); if (field(x, z).d < 2.1) continue; const y = bed(x, z), size = 0.4 + r() * 0.7, kind = Math.floor(r() * 5); if (r() < 0.5) stone(k, x, y, z, size * 0.7, size * 0.6, size * 0.8, ROCK[i % 4], r() * 50, 0, 5);
    k.paint({ c: CORAL[Math.floor(r() * CORAL.length)], kind: 2, rough: 0, vary: 0.25 }); const up = y + size * 0.3;
    if (kind === 0) branch(k, x, up, z, size * 1.3, r); else if (kind === 1) brain(k, x, y, z, size * 0.8); else if (kind === 2) pipes(k, x, y, z, size * 1.2, r); else if (kind === 3) plate(k, x, y, z, size * 1.3, r); else fan(k, x, up, z, size * 1.8, r() * 6, r);
  }
  for (let i = 0; i < (low ? 14 : 34); i++) { const s = [18, 40, 92, LONG - 30][i % 4] + (r() - 0.5) * 13, side = r() < 0.7 ? 1 : -1; if (!free(s) || ruins(s, side)) continue; const [x, z] = right(s, side * (3.6 + r() * 3.4)), y = bed(x, z), from = k.p.length / 3; kelp(k, x, y, z, 2.8 + r() * 2, r); tubeUv(k, from, y); }
  ruin(k, r); cave(k, r);
  const ground = k.geometry();

  const fishy = new Soup(), prof = (z: number) => { const v = 0.5 - z; return [0.075 * Math.sin(Math.min(1, v * 1.35) * Math.PI) ** 0.75, 0.2 * Math.sin(Math.min(1, v * 1.22 + 0.02) * Math.PI) ** 0.7]; }, tail = -0.3;
  fishy.sheet(range(8), [0.5, 0.46, 0.36, 0.2, 0, -0.17, tail], (u, z) => { const [w, h] = prof(z); return [Math.cos(u * TAU) * Math.max(w, 0.008), Math.sin(u * TAU) * Math.max(h, z < 0 ? 0.035 : 0.004), z]; }, { ring: true });
  fishy.sheet(range(2, -1, 1), [0, 1], (u, v) => [0, u * (0.035 + v * 0.17), tail - v * (0.13 + 0.09 * Math.abs(u))]); fishy.sheet(range(4), [0, 1], (u, v) => { const z = 0.2 - u * 0.4; return [0, prof(z)[1] * 0.93 + v * 0.1 * Math.sin(Math.min(1, u * 0.85 + 0.12) * Math.PI), z - v * 0.05]; }); fishy.sheet(range(4), [0, 1], (u, v) => { const z = -0.02 - u * 0.2; return [0, -prof(z)[1] * 0.93 - v * 0.08 * Math.sin(Math.min(1, u * 0.85 + 0.12) * Math.PI), z - v * 0.05]; }); for (const s of [-1, 1]) fishy.sheet([0, 1], [0, 1], (u, v) => [s * (0.07 + v * 0.07), -0.03 - u * 0.07 - v * 0.02, 0.18 - v * 0.13]);
  const home: number[] = [], way: number[] = [], swim: number[] = [], skin: number[] = [], stripe: number[] = [], tone = new T.Color();
  const KINDS: [number, number, number, string, string][] = [[0.3, 1.25, 0, "#f2b705", "#14161c"], [0.24, 0.8, 1, "#c9d6dc", "#2f79c9"], [0.34, 1.05, 2, "#2458c9", "#f3c21b"], [0.5, 0.75, 3, "#8fa3a8", "#4d6167"], [0.26, 1.15, 0, "#ee7a2c", "#3a1a55"], [0.2, 0.7, 1, "#e35d7a", "#f3d9c0"]];
  const school = (s: number, off: number, y: number, n: number, kind: number, wide: number, pace: number) => { const [x, z] = right(s, off), [size, tall, type, a, b] = KINDS[kind], turn = r() < 0.5 ? 1 : -1, base = r() * TAU; for (let i = 0; i < n; i++) { home.push(x + (r() - 0.5) * wide, WL - y + (r() - 0.5) * wide * 0.7, z + (r() - 0.5) * wide, size * (1 + r() * 0.6)); const w = wide * (0.8 + r() * 0.35) + 0.6; way.push(w, 0.15 + r() * 0.15, w, 0); swim.push(turn * pace * (0.92 + r() * 0.1), base + r() * 1.7, tall, type); tone.set(a).toArray(skin, skin.length); tone.set(b).toArray(stripe, stripe.length); } };
  for (let s = 6, i = 0; s < LONG; s += low ? 14 : 4.6, i++) { if (!free(s)) continue; const kind = (i * 5 + 1) % 6; school(s, 3.1 + r() * 2.2, 1.5 + r() * 2.0, kind === 3 ? 5 : kind === 1 || kind === 5 ? 26 : 11, kind, 0.9 + r() * 1.3, 0.7 + r() * 0.5); if (i % 2) school(s + 3, -4.6 - r() * 3, 2 + r() * 2, 9, (kind + 2) % 6, 1.4, 0.8); }
  const cast = (geometry: T.BufferGeometry, lists: Record<string, [number[], number]>, many: number): Cast & { geometry: T.BufferGeometry } => ({ geometry, many, extra: Object.fromEntries(Object.entries(lists).map(([n, [list, size]]) => [n, [new Float32Array(list), size]])) });
  const fish = cast(fishy.geometry(), { aHome: [home, 4], aWay: [way, 4], aSwim: [swim, 4], aSkin: [skin, 3], aBand: [stripe, 3] }, home.length / 4);

  const bell = new Soup(); bell.sheet(range(20), range(7), (u, v) => { const a = u * TAU, b = v * Math.PI * 0.56, w = Math.sin(b) * 0.5 * (1 + 0.04 * v * Math.cos(a * 8)); return [Math.cos(a) * w, Math.max(0, Math.cos(b) * 0.46 + 0.06), Math.sin(a) * w]; }, { ring: true }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, d = i % 2 ? 0.44 : 0.12, l = i % 2 ? 1.5 : 0.9; bell.sheet([-1, 1], range(8), (u, v) => [Math.cos(a) * d * (1 - v * 0.3) + u * (i % 2 ? 0.008 : 0.05 * (1 - v)), -0.03 - v * l, Math.sin(a) * d * (1 - v * 0.3) + u * 0.01 * Math.sin(v * 20)]); }
  const jelly: number[] = [], tint: number[] = []; for (let i = 0; i < (low ? 8 : 18); i++) { const s = mix(MOUTH + 6, TAIL - 5, (i + r()) / (low ? 8 : 18)), [x, z] = right(s, r() < 0.75 ? 2.5 + r() * 1.8 : -2.6 - r() * 1.6); jelly.push(x, WL - 1.9 - r() * 2.4, z, 0.45 + r() * 0.6); tone.set(GLOWS[Math.floor(r() * 5)]).toArray(tint, tint.length); }
  const jellies = cast(bell.geometry(), { aHome: [jelly, 4], aSkin: [tint, 3] }, jelly.length / 4);

  const rays = new Soup(); for (let i = 0; i < 26; i++) { const s = (i / 26) * LONG; if (!free(s)) continue; const [x, z] = right(s, 3.4 + r() * 5), a = 0.4 + r() * 0.5; rays.sheet(range(4), [0, 1], (u, v) => [x + (u - 0.5) * 7 * Math.cos(a) - (1 - v) * 0 + v * -2.2, WL - 5.6 + v * 5.5, z + (u - 0.5) * 7 * Math.sin(a) + v * 1.9], { uv: (u, v) => [i * 6 + u * 6, v] }); }
  

  const drops: number[] = []; for (let i = 0; i < 26; i++) { const s = r() * LONG; if (!free(s)) continue; const [x, z] = right(s, 3.4 + r() * 3); for (let j = 0; j < 9; j++) drops.push(x + (r() - 0.5) * 0.25, r(), z + (r() - 0.5) * 0.25, 0.012 + r() ** 2 * 0.03); }
  for (let i = 0; i < (low ? 160 : 520); i++) { const [x, z] = right(MOUTH - 2.6 + r() * 1.1, (r() - 0.5) * 9); drops.push(x, r(), z, 0.015 + r() ** 2 * 0.055); }
  for (let i = 0; i < 150; i++) { const a = r() * TAU, d = 1.3 + r() * 1.6; drops.push(Math.cos(a) * d, r(), Math.sin(a) * d * 2, 10.012 + r() ** 2 * 0.045); }
  return { bed: ground, fish, jellies, rays: rays.geometry(), bubbles: cast(new T.PlaneGeometry(2, 2), { aHome: [drops, 4] }, drops.length / 4) };
};
export const buildSea = (ctx: Ctx, made: Awaited<ReturnType<typeof depths>>) => {
  const group = new T.Group();
  group.name = "sea"; group.visible = false;
  const add = (name: string, geometry: T.BufferGeometry, m: T.Material, order: number) => { const mesh = new T.Mesh(geometry, m); mesh.name = name; mesh.frustumCulled = false; mesh.renderOrder = order; mesh.matrixAutoUpdate = false; group.add(mesh); return mesh; };
  const cast = ({ geometry: src, extra, many }: Cast & { geometry: T.BufferGeometry }) => { const o = new T.InstancedBufferGeometry(); o.setIndex(src.index); o.setAttribute("position", src.attributes.position); if (src.attributes.normal) o.setAttribute("normal", src.attributes.normal); for (const [name, [list, size]] of Object.entries(extra)) o.setAttribute(name, new T.InstancedBufferAttribute(list, size)); o.instanceCount = many; return o; };
  add("veil", new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), veilMaterial(), ORDER.veil);
  add("bed", made.bed, seaMaterial(ctx), ORDER.sea);
  add("fish", cast(made.fish), fishMaterial(), ORDER.sea + 1);
  add("jelly", cast(made.jellies), jellyMaterial(), ORDER.mist);
  add("rays", made.rays, rayMaterial(), ORDER.mist);
  const bubbles = bubbleMaterial(); add("bubbles", cast(made.bubbles), bubbles, ORDER.mist + 1);
  return { group, bubbles };
};
