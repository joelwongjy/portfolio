import * as T from "three";

import { pace } from "../../core/pace";
import { random } from "../../core/tools";
import type { Ctx } from "../../core/types";
import { fans, palm } from "../beds/trees";
import { looks } from "../grove/look";
import { LEAFY } from "../grove/trees";
import { GROVE, hex, Thicket, vary, Weave, type N3, type Plant, type Shape, type Tint } from "../grove/weave";
import { dockGap, ground, inward, near, REGION, TEMPLE, WATER, way, wrapS } from "./plan";

const { ELM, LAUREL, OLIVE } = LEAFY, GERANIUM = [6, 7], IVY = [8, 9], BLADE = [10, 11], FERN = GROVE + 10, BLOOM = GROVE + 12;
const norm = (x: number, y: number, z: number): N3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const pick = <V>(a: V[], r: () => number) => a[Math.floor(r() * a.length)];
const DEEP = ["#7f8f5c", "#6f8050", "#8c9a66", "#647548"].map(hex), FRESH = ["#98a468", "#889659", "#a8b274"].map(hex);

const BROADLEAF = ["#6d8a5c", "#5d7a4e", "#7c9668", "#688452"].map(hex);
const paddle = (w: Weave, r: () => number, at: N3, a: number, o: { long: number; wide: number; rise: number; sag: number; stalk: number; tint: Tint; rank: number }) => {
  const c = Math.cos(a), s = Math.sin(a), m = 5, step = o.long / m; let e = o.rise, x = 0, y = 0;
  const line: number[] = [];
  for (let i = 0; i <= 3; i++) { line.push(at[0] + c * x, at[1] + y, at[2] + s * x, 0.018 + 0.012 * (o.stalk > 0.6 ? 1 : 0)); if (i < 3) { x += (Math.cos(e) * o.stalk) / 3; y += (Math.sin(e) * o.stalk) / 3; e -= 0.05; } }
  if (o.stalk > 0.05) w.tube(line, 3, vary(hex("#6f8a45"), r, 0.1), o.rank, 0.2, 0.8);
  const u0 = 0.75 + 0.125 * Math.floor(r() * 2), v0 = 0.125 * Math.floor(r() * 2), roll = (r() - 0.5) * 0.9; let last: number[] = [];
  for (let i = 0; i <= m; i++) {
    const f = i / m, row: number[] = [], nx = -Math.sin(e), ny = Math.cos(e);
    for (const k of [-1, 0, 1]) {
      const half = o.wide / 2, dy = Math.abs(k) * half * 0.34 + k * half * roll * 0.5, px = x + nx * dy, py = y + ny * dy, side = k * half, tilt = -k * 0.42;
      const out = norm(c * nx - s * tilt, ny + 0.35, s * nx + c * tilt);
      row.push(w.point(at[0] + c * px - s * side, at[1] + py, at[2] + s * px + c * side, ...out, u0 + 0.0625 + k * 0.056, v0 + 0.006 + f * 0.112, o.tint, 0.62 + 0.38 * f, 0.25 + 0.6 * f, 0, 0.62, ...at, o.rank));
    }
    if (i) for (const k of [0, 1]) w.faces.push({ rank: o.rank, i: [last[k], last[k + 1], row[k + 1], last[k], row[k + 1], row[k]] });
    last = row; x += Math.cos(e) * step; y += Math.sin(e) * step; e -= (o.sag / m) * (0.4 + f * 1.2);
  }
};
const banana = (seed: number, high: number, long: number, n: number): Shape => {
  const r = random(seed), w = new Weave(random(seed + 3));
  for (let s = 0; s < 3; s++) {
    const a0 = s * 2.1 + r(), x = Math.cos(a0) * 0.28 * s, z = Math.sin(a0) * 0.28 * s, h = high * (s ? 0.45 + r() * 0.35 : 1);
    w.tube([x, -0.1, z, 0.13, x + 0.03, h * 0.5, z, 0.1, x, h, z, 0.06], 7, hex("#8d8a5a"), 0, 0, 0.75);
    for (let i = 0; i < n; i++) { const f = i / n; paddle(w, r, [x, h - 0.1 - (1 - f) * 0.35, z], i * 2.4 + r() * 0.5, { long: long * (0.75 + r() * 0.4), wide: long * 0.3, rise: 0.15 + f * 1.15, sag: 1.3 + r() * 0.8, stalk: 0.3, tint: vary(pick(BROADLEAF, r), r, 0.16), rank: 0 }); }
  }
  return w.build();
};
const taro = (seed: number, high: number, leaf: number, n: number): Shape => {
  const r = random(seed), w = new Weave(random(seed + 3));
  for (let i = 0; i < n; i++) { const f = i / n; paddle(w, r, [Math.cos(i * 2.4) * 0.1, 0, Math.sin(i * 2.4) * 0.1], i * 2.4 + r() * 0.6, { long: leaf * (0.7 + r() * 0.5), wide: leaf * (0.62 + r() * 0.12), rise: 0.6 + f * 0.8, sag: 2.3 + r() * 0.6, stalk: high * (0.55 + r() * 0.5), tint: vary(pick(BROADLEAF, r), r, 0.18), rank: 0 }); }
  return w.build();
};
const ferns = (seed: number, size: number, n: number): Shape => {
  const r = random(seed), w = new Weave(random(seed + 3));
  for (let i = 0; i < n; i++) { const a = i * 2.4 + r(), up = 0.3 + r() * 1.1; w.spray({ at: [Math.cos(a) * 0.06, 0.02, Math.sin(a) * 0.06], dir: norm(Math.cos(a), up, Math.sin(a)), out: norm(-Math.cos(a) * 0.4, 1, -Math.sin(a) * 0.4), size: size * (0.7 + r() * 0.5), wide: 0.62, cell: FERN, tint: vary(pick(FRESH, r), r, 0.18), rank: i / n, ao: 0.5 + 0.4 * Math.min(1, up), flex: 0.5, shine: 0.4, lie: true, bend: 0.42 }); }
  return w.build();
};
const reeds = (seed: number, high: number, n: number): Shape => {
  const r = random(seed), w = new Weave(random(seed + 3));
  for (let i = 0; i < n; i++) { const a = r() * 6.283, l = Math.sqrt(r()) * 0.4, b = a + r() - 0.5; w.spray({ at: [Math.cos(a) * l, -0.2, Math.sin(a) * l], dir: norm(Math.cos(b) * 0.35 * r(), 1, Math.sin(b) * 0.35 * r()), out: norm(Math.cos(b), 0.5, Math.sin(b)), size: high * (0.6 + r() * 0.5), wide: 0.42, cell: pick(BLADE, r), tint: vary(pick(FRESH, r), r, 0.2), rank: i / n, ao: 0.75, flex: 0.7, shine: 0.45, bend: 0.24 }); }
  return w.build();
};
const bamboo = (seed: number, high: number, culms: number, leaves: number): Shape => {
  const r = random(seed), w = new Weave(random(seed + 3)), cane = ["#8f9a4e", "#a3a55a", "#7c8c45", "#b3a964"].map(hex);
  for (let i = 0; i < culms; i++) {
    const a = i * 2.4 + r(), l = 0.12 + Math.sqrt(i / culms) * 0.75, x = Math.cos(a) * l, z = Math.sin(a) * l, h = high * (0.65 + r() * 0.4), out = 0.5 + r() * 1.7, line: number[] = [];
    for (let j = 0; j <= 6; j++) { const f = j / 6, b = out * f ** 2.4; line.push(x + Math.cos(a) * b, f * h * (1 - 0.05 * f), z + Math.sin(a) * b, 0.045 * (1 - 0.75 * f)); }
    w.tube(line, 5, vary(pick(cane, r), r, 0.15), i < culms * 0.5 ? 0 : 0.2 * r(), 0.12, 0.8);
    const each = Math.round(leaves / culms);
    for (let q = 0; q < each; q++) { const f = 0.3 + 0.7 * r() ** 0.7, b = out * f ** 2.4, y = f * h, g = r() * 6.283, d = 0.15 + r() * 0.55; w.spray({ at: [x + Math.cos(a) * b + Math.cos(g) * d * 0.5, y, z + Math.sin(a) * b + Math.sin(g) * d * 0.5], dir: norm(Math.cos(g), -0.25 - r() * 0.5, Math.sin(g)), out: norm(Math.cos(g) * 0.4, 1, Math.sin(g) * 0.4), size: 0.5 + r() * 0.4, cell: pick(OLIVE, r), tint: vary(pick(FRESH, r), r, 0.2), rank: 0.02 + r() * 0.98, ao: 0.45 + 0.55 * r(), flex: 0.6, shine: 0.4 }); }
  }
  return w.build();
};
const mass = (seed: number, wide: number, high: number, n: number, cells: number[], tints: Tint[], size: number): Shape => {
  const r = random(seed), w = new Weave(random(seed + 3)), rows = 5, cols = 9, bumps = [...Array(10)].map(() => ({ d: norm(r() - 0.5, r() * 0.8, r() - 0.5), a: r() * 0.34 }));
  const swell = (d: N3) => { let k = 0.72; for (const b of bumps) k += b.a * Math.max(0, d[0] * b.d[0] + d[1] * b.d[1] + d[2] * b.d[2]) ** 5; return k; };
  let last: number[] = [];
  for (let j = 0; j <= rows; j++) {
    const row: number[] = [], t = (j / rows) * 1.5708;
    for (let i = 0; i <= cols; i++) { const a = ((i % cols) / cols) * 6.283, d: N3 = [Math.cos(a) * Math.cos(t), Math.sin(t), Math.sin(a) * Math.cos(t)], k = swell(d) * 0.8; row.push(w.point(d[0] * wide * k, d[1] * high * k - 0.1, d[2] * wide * k, ...d, 90, 0.9, vary(tints[1], r, 0.1), 0.4 + 0.5 * (j / rows), 0, 0, 0.5, d[0] * wide * k, d[1] * high * k, d[2] * wide * k, 0)); }
    if (j) for (let i = 0; i < cols; i++) w.faces.push({ rank: 0, i: [last[i], row[i + 1], last[i + 1], last[i], row[i], row[i + 1]] });
    last = row;
  }
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, y = r() ** 0.8, c = Math.sqrt(1 - y * y), d: N3 = [Math.cos(a) * c, y, Math.sin(a) * c], k = swell(d) * (0.8 + r() * 0.3);
    w.spray({ at: [d[0] * wide * k, Math.max(0.1, d[1] * high * k), d[2] * wide * k], dir: norm(d[0] + (r() - 0.5) * 1.2, d[1] * 0.6 + 0.15 + (r() - 0.5) * 0.9, d[2] + (r() - 0.5) * 1.2), out: norm(d[0], d[1] + 0.5, d[2]), size: size * (0.65 + r() * 0.7), cell: pick(cells, r), tint: vary(pick(tints, r), r, 0.24), rank: r(), ao: 0.35 + 0.65 * y ** 0.5, flex: 0.35, shine: 0.45 });
  }
  return w.build();
};
const canopy = (seed: number, high: number, wide: number, n: number, cells: number[], tints: Tint[]): Shape => {
  const r = random(seed), w = new Weave(random(seed + 3)), bark = hex("#7c7262"), lobes = [...Array(6)].map((_, i) => { const a = i * 2.4 + r(), l = i ? wide * (0.42 + r() * 0.16) : 0; return { p: [Math.cos(a) * l, high * (0.72 + r() * 0.16 + (i ? 0 : 0.12)), Math.sin(a) * l] as N3, s: wide * (0.42 + r() * 0.16) }; });
  w.tube([0, -0.3, 0, 0.46, 0.1, high * 0.2, 0.05, 0.27, -0.1, high * 0.5, 0.1, 0.2, 0, high * 0.8, 0, 0.1], 8, bark, 0, 0, 0.8);
  for (const { p } of lobes.slice(1)) w.tube([-0.05, high * 0.42, 0.06, 0.13, p[0] * 0.5, high * 0.58, p[2] * 0.5, 0.09, ...p, 0.04], 5, bark, 0, 0, 0.7);
  for (const { p, s } of lobes) {
    let last: number[] = [];
    for (let j = 0; j <= 5; j++) { const row: number[] = [], t = (j / 5) * 3.1416; for (let i = 0; i <= 8; i++) { const a = ((i % 8) / 8) * 6.283, d: N3 = [Math.cos(a) * Math.sin(t), -Math.cos(t), Math.sin(a) * Math.sin(t)], k = s * (0.56 + 0.13 * Math.sin(a * 3 + p[0]) * Math.sin(t)); row.push(w.point(p[0] + d[0] * k, p[1] + d[1] * k * 0.66, p[2] + d[2] * k, ...d, 90, 0.8, tints[1], 0.35 + 0.5 * (j / 5), 0, 0, 0.5, ...p, 0)); } if (j) for (let i = 0; i < 8; i++) w.faces.push({ rank: 0, i: [last[i], row[i + 1], last[i + 1], last[i], row[i], row[i + 1]] }); last = row; }
    for (let i = 0; i < n / 6; i++) { const y = r() * 2 - 1, a = r() * 6.283, c = Math.sqrt(1 - y * y), d: N3 = [Math.cos(a) * c, y, Math.sin(a) * c], k = s * (0.62 + r() * 0.42); w.spray({ at: [p[0] + d[0] * k, p[1] + d[1] * k * 0.68, p[2] + d[2] * k], dir: norm(d[0] + (r() - 0.5) * 1.3, d[1] * 0.5 - 0.1 + (r() - 0.5), d[2] + (r() - 0.5) * 1.3), out: norm(d[0], d[1] + 0.4, d[2]), size: 1.15 * (0.65 + r() * 0.7), cell: pick(cells, r), tint: vary(pick(tints, r), r, 0.24), rank: r(), ao: 0.45 + 0.3 * (y + 1) * 0.9, flex: 0.4, shine: 0.42 }); }
  }
  return w.build();
};
const lianas = (seed: number, wide: number, down: number, n: number): Shape => {
  const r = random(seed), w = new Weave(random(seed + 3)), cord = hex("#6f6248");
  for (let s = 0; s < 7; s++) {
    const x = (s / 6 - 0.5) * wide + (r() - 0.5) * 0.3, z = (r() - 0.5) * 0.9, long = down * (0.35 + r() * 0.65);
    w.tube([x, 0.3, z, 0.016, x + 0.06, -long * 0.5, z + 0.05, 0.012, x + (r() - 0.5) * 0.2, -long, z, 0.006], 3, cord, 0, 0.3, 0.7);
    for (let i = 0; i < n / 7; i++) { const f = r(); w.spray({ at: [x + (r() - 0.5) * 0.18, 0.2 - f * long, z + (r() - 0.5) * 0.18], dir: norm((r() - 0.5) * 0.8, -1, (r() - 0.5) * 0.8), out: norm(r() - 0.5, 0.3, r() - 0.5), size: 0.3 + r() * 0.22, cell: pick(IVY, r), hang: true, tint: vary(pick(DEEP, r), r, 0.22), rank: r(), ao: 0.6 + r() * 0.4, flex: 0.8 * f, shine: 0.45 }); }
  }
  return w.build();
};
const flowering = (seed: number, tint: string[]): Shape => {
  const r = random(seed), w = new Weave(random(seed + 3)), dye = tint.map(hex);
  for (let i = 0; i < 260; i++) { const a = r() * 6.283, y = r(), l = (0.4 + 0.6 * r()) * 0.8 * Math.sqrt(1 - y * y * 0.6), bloom = i < 38; w.spray({ at: [Math.cos(a) * l, 0.15 + y * 1.0, Math.sin(a) * l], dir: norm(Math.cos(a) + r() - 0.5, 0.5, Math.sin(a) + r() - 0.5), out: norm(Math.cos(a), 0.8, Math.sin(a)), size: bloom ? 0.13 : 0.3, cell: bloom ? BLOOM : pick(LAUREL, r), quarter: bloom ? 0 : undefined, lie: bloom, tint: vary(pick(bloom ? dye : DEEP, r), r, 0.16), rank: bloom ? r() * 0.4 : r(), ao: 0.45 + 0.55 * y, flex: 0.35, shine: bloom ? 0 : 0.5 }); }
  return w.build();
};

const open = (x: number, z: number) => Math.hypot(x - TEMPLE.x + 5, z - TEMPLE.z - 5) < 8.5;
export type Keep = (x: number, z: number, wide: number) => boolean;

export const nursery = (low: boolean) => {
  const k = low ? 0.5 : 1, n = (v: number) => Math.round(v * k), shapes: Shape[] = [], id: Record<string, number> = {}, reach: Record<string, number> = {};
  const add = (name: string, s: Shape, d: number) => { id[name] = shapes.length; reach[name] = d; shapes.push(s); };
  add("banana", banana(5, 2.6, 2.3, 9), 40); add("banana2", banana(9, 1.5, 1.9, 8), 34);
  add("taro", taro(11, 1.0, 0.8, 13), 26); add("taro2", taro(12, 0.6, 0.55, 15), 20);
  add("fern", ferns(21, 0.9, 30), 11); add("reed", reeds(31, 1.3, 46), 11);
  add("bamboo", bamboo(41, 8.5, 22, n(1500)), 17); add("bamboo2", bamboo(43, 5.5, 14, n(800)), 14);
  add("palm", palm({ seed: 12, high: 9, lean: 2.2, foot: 0.2, neck: 0.12, head: 0.17, bark: 1, barkTint: "#9a9080", per: 5, fronds: 24, long: 3.7, wide: 1.3, cell: 1, up: [1.4, -0.4], sag: 1.9, vee: 0.3, tints: ["#8a9a68", "#7c8c5c", "#98a674"], dead: 3 }), 26);
  add("palm2", palm({ seed: 17, high: 4.2, lean: 0.9, foot: 0.15, neck: 0.11, head: 0.16, bark: 1, barkTint: "#8f8676", per: 5, fronds: 22, long: 3.0, wide: 1.15, cell: 0, up: [1.4, -0.3], sag: 1.8, vee: 0.3, tints: ["#8a9a68", "#788a58", "#9caa78"], dead: 2 }), 22);
  add("fan", fans({ seed: 31, high: 3.4, foot: 0.12, neck: 0.1, count: 28, size: 1.05, tints: ["#7f8f60", "#708252", "#8f9e6c"], skirt: 5 }), 20);
  add("tree", canopy(23, 11.5, 5.2, n(2400), ELM, DEEP), 18); add("tree2", canopy(27, 9, 4.4, n(2000), LAUREL, FRESH), 18);
  add("mass", mass(51, 2.3, 2.5, n(900), LAUREL, DEEP, 0.62), 14); add("mass2", mass(52, 2.0, 1.9, n(700), GERANIUM, FRESH, 0.6), 14); add("mass3", mass(53, 3.2, 5.0, n(1300), ELM, DEEP, 0.95), 16);
  add("liana", lianas(61, 2.6, 4.2, n(330)), 14);
  add("red", flowering(71, ["#d8322c", "#e8503a", "#c02040"]), 12); add("gold", flowering(72, ["#f0a020", "#f4c040"]), 12);
  return { shapes, id, reach };
};
export const buildPlants = async (ctx: Ctx, clear: Keep, { shapes, id, reach }: ReturnType<typeof nursery>) => {
  const plants: Plant[] = [], r = random(90210), xs = REGION.map((p) => p[0]), zs = REGION.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
  const put = (name: string, x: number, z: number, size: number, cast = true, y = ground(x, z)) => plants.push({ shape: id[name], x, y, z, yaw: r() * 6.283, size: size * (open(x, z) && /tree|mass3|palm$|bamboo$/.test(name) ? 0.6 : 1), tint: vary([1, 1, 1], r, 0.16), near: reach[name] * (cast ? 1 : -1), tilt: 0 });
  const scatter = async (step: number, wide: number, fn: (x: number, z: number, q: number, edge: number, s: number) => void) => {
    for (let z = z0; z < z1; z += step) { if (pace.due()) await pace.rest(); for (let x = x0; x < x1; x += step) {
      const px = x + r() * step, pz = z + r() * step, edge = inward(px, pz);
      if (edge < 0.3 || dockGap(px, pz) < 4.2) continue;
      const { q, s } = near(px, pz);
      if (q < -0.35 || !clear(px, pz, wide)) continue;
      fn(px, pz, q, edge, s);
    } }
  };
  const patch = (s: number, f: number) => Math.sin((wrapS(s) + f * 17) * 0.11 * f) > 0.1;
  await scatter(0.95, 0.5, (x, z, q, edge, s) => {
    if (q > 3.2) return;
    const v = r();
    if (q < 0.55) { if (v < 0.62) put(patch(s, 1) ? "reed" : "taro", x, z, 0.7 + r() * 0.5, false, Math.max(WATER - 0.15, ground(x, z))); }
    else if (edge > 0.5) put(v < 0.3 ? "fern" : v < 0.5 ? "taro2" : v < 0.66 ? "taro" : v < 0.72 ? "red" : v < 0.77 ? "gold" : "fern", x, z, 0.75 + r() * 0.6, v < 0.5);
  });
  await scatter(2.2, 1.2, (x, z, q, edge, s) => {
    if (q < 1.5 || edge < 1.2) return;
    const v = r();
    if (q < 6) put(v < 0.24 ? "banana" : v < 0.42 ? "banana2" : v < 0.55 ? "fan" : v < 0.72 ? "mass2" : patch(s, 2) ? "mass" : "taro", x, z, 0.75 + r() * 0.5);
  });
  await scatter(3.5, 1.6, (x, z, q, edge) => {
    if (q < 2.6 || edge < 2) return;
    const v = r();
    put(q > 5 ? (v < 0.62 ? "mass3" : v < 0.8 ? "palm" : "bamboo") : v < 0.2 ? "bamboo" : v < 0.36 ? "bamboo2" : v < 0.62 ? "palm2" : v < 0.8 ? "palm" : "mass", x, z, 0.8 + r() * 0.4);
  });
  await scatter(6.2, 2, (x, z, q, edge) => { if (q > 2.4 && edge > 1.6) put(r() < 0.5 ? "tree" : "tree2", x, z, 0.8 + r() * 0.4); });
  for (let i = 0; i < REGION.length; i++) {
    const a = REGION[i], b = REGION[(i + 1) % REGION.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l;
    for (let t = 0.8; t < l; t += 2.3) for (const off of [1.1, 3]) {
      const px = a[0] + ((b[0] - a[0]) * t) / l, pz = a[1] + ((b[1] - a[1]) * t) / l, k = within2(px + nx * off, pz + nz * off) ? 1 : -1, x = px + nx * off * k, z = pz + nz * off * k, { q } = near(x, z);
      if (q < (off > 2 ? 2.4 : 1.2) || dockGap(x, z) < 4.6 || !clear(x, z, 1.4)) continue;
      put(off > 2 ? "mass3" : r() < 0.5 ? "mass" : "mass2", x, z, off > 2 ? 0.85 + r() * 0.4 : 0.5 + r() * 0.25);
    }
  }
  for (let i = 0; i < 46; i++) { const p = way[Math.floor((i / 46) * way.length)], e = (i % 2 ? 1 : -1) * (p.w + 0.1 - r() * 0.9), x = p.x - p.tz * e, z = p.z + p.tx * e; if (dockGap(x, z) > 9 && clear(x, z, 0.8) && !open(x, z) && Math.hypot(x + 60, z + 42) > 7) put("liana", x, z, 0.8 + r() * 0.35, true, 4.4 + r() * 1.2); }
  for (let i = 0; i < REGION.length; i++) {
    const a = REGION[i], b = REGION[(i + 1) % REGION.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let t = 1.5; t < l; t += 4.2) { const px = a[0] + ((b[0] - a[0]) * t) / l, pz = a[1] + ((b[1] - a[1]) * t) / l, nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, k = inward(px + nx, pz + nz) > 0 ? 1 : -1, x = px + nx * k * 1.7, z = pz + nz * k * 1.7; if (near(x, z).q > 1.2 && dockGap(x, z) > 6) put(r() < 0.6 ? "tree" : "tree2", x, z, 0.75 + r() * 0.35); }
  }
  const full = { value: 1 }, want = { value: 0.35 }, look = looks(ctx, { full, palm: "beds/palm.webp" }).plant(0.09, [2.4, 2.2]);
  const mesh = new Thicket(shapes, plants, look.body, look.depth, full, want, ctx.camera, look.shade, 0.02);
  mesh.name = "jungle"; 
  const goal = ctx.low ? 45000 : 105000;
  return { mesh, plants, update: () => { if (mesh.seen > 0) { const next = Math.min(1.6, want.value * (goal / mesh.seen)); want.value += (Math.max(0.03, next) - want.value) * (next < want.value ? 0.6 : 0.2); } } };
};
const within2 = (x: number, z: number) => inward(x, z) > 0;
