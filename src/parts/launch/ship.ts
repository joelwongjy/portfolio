import * as T from "three";

import { add, cross, M, sub, unit, type Kit, type Look, type Q } from "./kit";
import type { V } from "./path";
import { ROOM } from "./plan";

const HULL: Look = { c: "#cbc8d0", rough: 0.36 }, SKIN: Look = { ...HULL, mode: M.panel }, PLATE: Look = { c: "#dad7dd", rough: 0.32 }, DIM: Look = { c: "#8e8c97", rough: 0.42 }, DARK: Look = { c: "#101116", rough: 0.6 }, GUN: Look = { c: "#34363f", rough: 0.34, mode: M.brushed }, STEEL: Look = { c: "#a6a9b2", rough: 0.24, mode: M.rail }, CREAM: Look = { c: "#e6d9bd", rough: 0.36 }, BRASS: Look = { c: "#c99a4c", rough: 0.24, mode: M.brushed }, WARM: Look = { c: "#ff8636", glow: 1.7 }, TRIM: Look = { c: "#ffbe5c", glow: 0.9 };
const AXIS = 31, MIDST = 5.1;

type Ring = { x: number; p: Q[] };
const loft = (k: Kit, rings: Ring[], ends = true) => {
  const at = (r: Ring, i: number): V => [r.x, r.p[i % r.p.length][1], r.p[i % r.p.length][0]], heart = (r: Ring): V => [r.x, r.p.reduce((s, q) => s + q[1], 0) / r.p.length, r.p.reduce((s, q) => s + q[0], 0) / r.p.length];
  rings.forEach((r, j) => {
    if (!j) return;
    const a = rings[j - 1], m = heart(a).map((v, i) => (v + heart(r)[i]) / 2) as V;
    for (let i = 0; i < r.p.length; i++) { const c = [at(a, i), at(a, i + 1), at(r, i + 1), at(r, i)] as [V, V, V, V], w = [0, 1, 2].map((n) => (c[0][n] + c[1][n] + c[2][n] + c[3][n]) / 4) as V; k.quad(...c, { eye: add(w, sub(w, m), 3)}); }
  });
  if (ends) for (const [r, s] of [[rings[0], -9], [rings[rings.length - 1], 9]] as [Ring, number][]) k.plate(r.p.map((_, i) => at(r, i)), add(heart(r), [s, 0, 0]));
};
const swell = (p: Q[], s: number, cy = 0): Q[] => p.map(([z, y]) => [z * s, cy + (y - cy) * s]);
const mirror = (half: Q[]): Q[] => [...half, ...half.slice().reverse().map(([z, y]): Q => [-z, y])];
const facing = (k: Kit, o: V, right: V, up: V, draw: () => void) => { const r = unit(right), n = unit(cross(r, unit(up))), u = cross(n, r); k.at(new T.Matrix4().makeBasis(new T.Vector3(...r), new T.Vector3(...u), new T.Vector3(...n)).setPosition(...o), draw); };
const slab = (k: Kit, p: Q[], h: number, bevel = 0.02, from = 0) => {
  const m: Q = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length], top = p.map(([x, y]): Q => { const l = Math.hypot(x - m[0], y - m[1]); return [x - ((x - m[0]) / l) * bevel, y - ((y - m[1]) / l) * bevel]; });
  p.forEach((a, i) => { const j = (i + 1) % p.length, b = p[j]; k.quad([a[0], a[1], from], [b[0], b[1], from], [top[j][0], top[j][1], from + h], [top[i][0], top[i][1], from + h], { eye: [a[0] + b[0] - m[0], a[1] + b[1] - m[1], from + 4] }); });
  k.plate(top.map((q): V => [...q, from + h]), [m[0], m[1], 99]);
};
const rect = (x: number, y: number, w: number, h: number, cut = 0): Q[] => { const [a, b] = [w / 2, h / 2]; return cut ? [[x - a + cut, y - b], [x + a - cut, y - b], [x + a, y - b + cut], [x + a, y + b - cut], [x + a - cut, y + b], [x - a + cut, y + b], [x - a, y + b - cut], [x - a, y - b + cut]] : [[x - a, y - b], [x + a, y - b], [x + a, y + b], [x - a, y + b]]; };
const ring = (k: Kit, x: number, y: number, w: number, h: number, t: number, deep: number, cut = 0) => {
  const [a, b] = [rect(x, y, w, h, cut || 0.001), rect(x, y, w - t * 2, h - t * 2, (cut || 0.001) * 0.8)];
  a.forEach((p, i) => { const j = (i + 1) % 8; k.quad([...p, deep], [...a[j], deep], [...b[j], deep], [...b[i], deep], { eye: [x, y, 99] }); k.quad([...p, 0], [...a[j], 0], [...a[j], deep], [...p, deep], { eye: [p[0] * 9 - x * 8, p[1] * 9 - y * 8, 0] }); k.quad([...b[i], 0], [...b[j], 0], [...b[j], deep], [...b[i], deep], { eye: [x, y, deep] }); });
};
const dice = (seed: number) => () => { seed = (seed * 16807 + 11) % 2147483647; return (seed % 10007) / 10007; };
const disc = (n: number, r: number): Q[] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]);
const bulb = (R: number, from = 0.02, n = 9): Q[] => Array.from({ length: n }, (_, i) => { const g = (i / (n - 1)) * Math.PI * 0.5; return [Math.max(0.001, Math.cos(g) * R), from + Math.sin(g) * R]; });

const armour = (k: Kit, w: number, h: number, seed: number, dense = 1) => {
  const r = dice(seed * 7919 + 13), c = 0.1;
  k.use(DARK); k.plate(rect(0, 0, w - 0.05, h - 0.05, c).map((q): V => [...q, 0.006]), [0, 0, 9]);
  const split = 0.32 + r() * 0.3, side = r() > 0.5 ? 1 : -1, y = -h / 2 + h * split, step = h * 0.15, g = 0.022, [X, Y] = [w / 2 - 0.05, h / 2 - 0.05];
  const low: Q[] = [[-X + c, -Y], [X - c, -Y], [X, -Y + c], [X, y - g + step], [X * 0.35, y - g + step], [X * 0.12, y - g], [-X, y - g], [-X, -Y + c]], high: Q[] = [[-X, y + g], [X * 0.09, y + g], [X * 0.32, y + g + step], [X, y + g + step], [X, Y - c], [X - c, Y], [-X + c, Y], [-X, Y - c]], turn = (p: Q[]): Q[] => (side > 0 ? p : p.map(([a, b]): Q => [-a, b]).reverse());
  k.use(HULL); for (const p of [low, high]) { const q = turn(p), m = 0.03, at = q.map(([a, b]): V => [a, b, m]); k.plate(at, [0, 0, 9]); q.forEach((a, i) => { const b = q[(i + 1) % q.length]; k.quad([...a, 0.006], [...b, 0.006], [...b, m], [...a, m], { eye: [a[0] * 3, a[1] * 3, 0.5] }); }); }
  k.use(PLATE); slab(k, rect(-side * w * 0.2, (y + Y) / 2 + 0.03, w * 0.34, (Y - y) * 0.52, 0.05), 0.025, 0.012, 0.03);
  k.use(DARK); slab(k, rect(side * w * 0.24, (y + Y) / 2 + step * 0.55, w * 0.26, 0.05), 0.004, 0, 0.031); slab(k, rect(side * w * 0.24, (y + Y) / 2 + step * 0.55 - 0.09, w * 0.26, 0.022), 0.004, 0, 0.031);
  k.use(DIM); for (let i = 0; i < 3 * dense; i++) slab(k, rect((r() - 0.5) * w * 0.7, -Y + 0.09 + r() * (h * split - 0.22), 0.07 + r() * 0.16, 0.04 + r() * 0.07), 0.018 + r() * 0.02, 0.006, 0.03);
  k.use(DARK); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) slab(k, disc(8, 0.016).map(([p, q]): Q => [p + a * (X - 0.09), q + b * (Y - 0.09)]), 0.003, 0, 0.031);
};
const litter = (k: Kit, w: number, h: number, seed: number, n: number, keep: (x: number, y: number) => boolean = () => true) => {
  const r = dice(seed);
  for (let i = 0; i < n; i++) {
    const [x, y, kind, big] = [(r() - 0.5) * (w - 0.3), (r() - 0.5) * (h - 0.3), r(), r()]; if (!keep(x, y)) continue;
    if (kind < 0.34) { k.use(big > 0.5 ? PLATE : DIM); slab(k, rect(x, y, 0.22 + big * 0.42, 0.14 + r() * 0.24, 0.035), 0.03 + big * 0.03, 0.014); }
    else if (kind < 0.52) { k.use(DARK); slab(k, rect(x, y, 0.2 + big * 0.3, 0.035), 0.004, 0); slab(k, rect(x, y + 0.07, 0.2 + big * 0.3, 0.035), 0.004, 0); slab(k, rect(x, y + 0.14, 0.2 + big * 0.3, 0.035), 0.004, 0); }
    else if (kind < 0.72) { k.use(GUN); slab(k, rect(x, y, 0.1, 0.1 + big * 0.12), 0.07, 0.012); slab(k, rect(x + 0.14, y, 0.07, 0.07), 0.05, 0.01); }
    else if (kind < 0.88) { k.use(DARK); slab(k, disc(14, 0.06 + big * 0.05).map(([a, b]): Q => [a + x, b + y]), 0.004, 0); k.use(DIM); slab(k, disc(12, 0.03 + big * 0.03).map(([a, b]): Q => [a + x, b + y]), 0.03, 0.008); }
    else { k.use(STEEL); const l = 0.4 + big * 0.7; k.pipe([[x, y, 0], [x, y, 0.05], [x + (big > 0.5 ? l : 0), y + (big > 0.5 ? 0 : l * 0.5), 0.05], [x + (big > 0.5 ? l : 0), y + (big > 0.5 ? 0 : l * 0.5), 0]], 0.018, 6); }
  }
};
const globe = (k: Kit, at: V, R: number, look: Look) => k.put(...at, 0, () => {
  k.use(GUN); k.turn([[R * 1.5, -0.06], [R * 1.46, 0.07], [R * 1.3, 0.13], [R * 1.24, 0.1], [R * 1.22, 0.24], [R * 1.08, 0.28], [R * 1.03, 0.2], [R * 1.0, 0.02]], [0, 0, 0], 36);
  k.use(DIM); for (let i = 0; i < 16; i++) { const g = (i / 16) * Math.PI * 2; k.put(Math.sin(g) * R * 1.38, 0.1, Math.cos(g) * R * 1.38, g, () => k.box(-0.035, 0.035, -0.03, 0.05, -0.05, 0.05)); }
  k.use(look); k.turn(bulb(R, 0.1, 12), [0, 0, 0], 36);
}, Math.PI);

const hull = (k: Kit) => {
  const cut = mirror([[1.2, -1.4], [2.3, -0.38], [2.3, 0.42], [1.25, 1.45]]);
  k.use(SKIN); loft(k, [{ x: -12.55, p: swell(cut, 0.66, 0.1) }, { x: -11.7, p: cut }, { x: -6.35, p: cut }, { x: -6.25, p: swell(cut, 0.96) }]);
  for (const x of [-11.62, -9.05, -6.5]) { k.use(PLATE); loft(k, [{ x: x - 0.09, p: swell(cut, 1.005) }, { x: x - 0.06, p: swell(cut, 1.03) }, { x: x + 0.06, p: swell(cut, 1.03) }, { x: x + 0.09, p: swell(cut, 1.005) }], false); }
  facing(k, [-9.05, -1.4, 0], [1, 0, 0], [0, 0, 1], () => litter(k, 5, 2.3, 71, 74, (x, y) => Math.hypot(x + 1.25, y) > 1 && Math.hypot(x - 1.55, y) > 0.72));
  for (const e of [-1, 1]) {
    const slope = Math.hypot(1.02, 1.1);
    for (let i = 0; i < 2; i++) {
      const x = -10.33 + i * 2.55, mid: V = [x, -0.89, e * 1.75];
      facing(k, mid, [e, 0, 0], [0, 1.02, 1.1 * e], () => { armour(k, 2.2, slope - 0.12, 5 + i + e * 2, 2); k.use(WARM); slab(k, rect(0.5 * e, -slope * 0.36, 0.9, 0.05), 0.006, 0, 0.032); });
      facing(k, [x, 0.02, e * 2.3], [e, 0, 0], [0, 1, 0], () => { k.use(GUN); slab(k, rect(0, 0, 2.2, 0.52, 0.06), 0.02, 0.01); k.use(DIM); for (let j = 0; j < 11; j++) slab(k, rect(-0.95 + j * 0.19, 0, 0.1, 0.36), 0.05, 0.012, 0.02); });
      facing(k, [x, 0.935, e * 1.775], [e, 0, 0], [0, 1.03, -1.05 * e], () => armour(k, 2.2, 1.36, 11 + i + e * 3));
    }
    k.use({ c: e > 0 ? "#ff3a1c" : "#3a78ff", glow: 4 }); for (const x of [-11.62, -6.5]) k.box(x - 0.03, x + 0.03, -0.06, 0.06, e * 2.38 - 0.02, e * 2.38 + 0.02);
  }
  globe(k, [-10.3, -1.4, 0], 0.62, { c: "#ff6204", glow: 1.0 });
  globe(k, [-7.5, -1.4, 0], 0.42, { c: "#2a1830", rough: 0.16, mode: M.dome });
  k.lamp([-10.3, -2.75, 0], [0.95, 0.2, 0.04], 1.5);
};

const cage = (k: Kit) => {
  const [a, b] = [-6.3, -3.55], L = b - a, m = (a + b) / 2;
  k.use(GUN); loft(k, [{ x: a, p: mirror([[0.5, -0.95], [0.72, 0], [0.5, 1.1]]) }, { x: b, p: mirror([[0.5, -0.8], [0.72, 0], [0.5, 0.95]]) }]);
  for (const e of [-1, 1]) {
    facing(k, [m, 0.74, e * 1.62], [e, 0, 0], [0, 1, -0.32 * e], () => { k.use(HULL); ring(k, 0, 0, L, 1.42, 0.17, 0.2, 0.26); k.use(PLATE); ring(k, 0, 0, L - 0.06, 1.36, 0.05, 0.225, 0.24); });
    facing(k, [m, -0.8, e * 1.6], [e, 0, 0], [0, 1, 0.42 * e], () => { k.use(HULL); ring(k, 0, 0, L, 1.3, 0.16, 0.24, 0.24); k.use(PLATE); ring(k, 0, 0, L - 0.06, 1.24, 0.045, 0.265, 0.22); });
    k.use(HULL); k.quad([a + 0.1, 0.1, e * 1.75], [a + 1.25, 0.1, e * 0.7], [a + 1.05, 1.3, e * 0.6], [a + 0.1, 1.3, e * 1.4], { eye: [b, 0.6, e * 4] }); k.quad([a + 0.1, -1.35, e * 1.3], [a + 1.05, -1.3, e * 0.6], [a + 1.25, -0.15, e * 0.7], [a + 0.1, -0.15, e * 1.75], { eye: [b, -0.6, e * 4] });
    k.use(DARK); for (const [t, y] of [[0.3, 0.42], [0.62, 0.95], [0.4, -0.55], [0.66, -1.02]]) { const x = a + 0.1 + t * 1.1, z = 1.74 - t * 1.02; facing(k, [x + 0.03, y, e * (z + 0.03)], [e, 0, -1], [0, 1, 0], () => slab(k, disc(16, 0.1), 0.012, 0)); }
    k.use(WARM); k.bar([a + 1.35, -0.2, e * 0.86], [b - 0.25, -0.2, e * 0.86], 0.05, 0.09); k.bar([a + 0.35, -1.3, e * 1.16], [b - 0.3, -1.3, e * 1.16], 0.09, 0.03); k.bar([a + 1.38, 0.18, e * 0.82], [a + 1.38, 1.05, e * 0.7], 0.035);
    k.lamp([m, -0.7, e * 1.35], [1.5, 0.6, 0.2], 0.9);
  }
  k.use(GUN); k.box(a, b, -1.5, -1.36, -0.95, 0.95); facing(k, [m, -1.5, 0], [1, 0, 0], [0, 0, 1], () => litter(k, L, 1.8, 311, 26)); k.use(HULL); k.box(a, b, 1.3, 1.42, -1.25, 1.25);
};

const modules = (k: Kit) => {
  const cut = mirror([[0.92, -1.02], [1.48, -0.42], [1.48, 0.72], [1.05, 1.12]]), wide = 1.22, pitch = 1.47, x0 = -3.45;
  k.use(DARK); k.box(x0 - 0.2, 2.6, -0.72, 0.8, -1.02, 1.02);
  for (let i = 0; i < 4; i++) {
    const x = x0 + i * pitch, m = x + wide / 2, s = 1 - i * 0.028;
    k.use(HULL); loft(k, [{ x, p: swell(cut, 0.93 * s) }, { x: x + 0.09, p: swell(cut, s) }, { x: x + wide - 0.09, p: swell(cut, s) }, { x: x + wide, p: swell(cut, 0.93 * s) }]);
    for (const e of [-1, 1]) {
      facing(k, [m, 0.15 * s, e * 1.48 * s], [e, 0, 0], [0, 1, 0], () => armour(k, wide - 0.2, 1.1 * s, 23 + i * 3 + e));
      facing(k, [m, -0.72 * s, e * 1.2 * s], [e, 0, 0], [0, 0.6, 0.56 * e], () => { k.use(DARK); slab(k, rect(0, 0, wide - 0.26, 0.56, 0.06), 0.012, 0); k.use({ ...WARM, glow: 1.9 }); slab(k, rect(0, 0.08, wide - 0.42, 0.17), 0.012, 0.004, 0.012); k.use(GUN); for (let j = 0; j < 4; j++) slab(k, rect(-0.3 + j * 0.2, 0.08, 0.018, 0.2), 0.02, 0, 0.012); k.use({ c: i % 2 ? "#ff3a1c" : "#2f74ff", glow: 5 }); slab(k, disc(10, 0.028).map(([a, b]): Q => [a - e * 0.4, b - 0.15]), 0.02, 0.004, 0.012); });
      facing(k, [m, 0.92 * s, e * 1.265 * s], [e, 0, 0], [0, 0.4, -0.43 * e], () => { k.use(PLATE); slab(k, rect(0, 0, wide - 0.4, 0.34, 0.05), 0.03, 0.012); });
    }
    facing(k, [m, -1.02 * s, 0], [1, 0, 0], [0, 0, 1], () => { armour(k, wide - 0.22, 1.7 * s, 41 + i); litter(k, wide - 0.1, 1.5, 97 + i * 5, 6); });
    facing(k, [m, 1.12 * s, 0], [1, 0, 0], [0, 0, -1], () => { armour(k, wide - 0.22, 1.9 * s, 61 + i); });
    if (i < 3) for (const [y, z] of [[0.5, 1.12], [-0.3, 1.12], [0.95, 0.5]]) for (const e of [-1, 1]) { k.use(STEEL); k.pipe([[x + wide - 0.05, y, e * z], [x + pitch + 0.05, y, e * z]], 0.045, 8); }
    k.use({ c: "#ff8a2c", glow: 0.9 }); k.box(x + wide + 0.02, x + pitch - 0.02, -0.76, -0.735, -0.8, 0.8);
  }
  for (const e of [-1, 1]) { k.use(HULL); k.pod(-2.7, -1.28, e * 0.98, 0.44, 0.34, 0.5, 0.08); k.at(new T.Matrix4().makeRotationY(Math.PI / 2).setPosition(-1.55, -1.24, e * 0.98), () => { k.use(HULL); k.pod(0, 0, 0, 0.44, 0.32, 2.7, 0.08); }); k.use({ c: "#ff7400", glow: 1.2 }); k.box(-2.75, -0.35, -1.29, -1.2, e * 1.202 - 0.004, e * 1.202 + 0.004); }
  for (const e of [-1, 1]) for (let i = 0; i < 2; i++) k.lamp([-1.9 + i * 3, -1.15, e * 1.95], [0.95, 0.36, 0.1], 0.75);
  k.lamp([-1.2, -1.75, 0], [0.6, 0.22, 0.08], 1.1).lamp([1.6, -1.6, 0], [0.6, 0.24, 0.08], 1);
};

const keel = (k: Kit) => {
  const [a, b] = [2.35, 9.35], base = 0.02;
  k.use(DARK); k.box(a, b, base, base + 0.34, -0.86, 0.86); k.use(DIM); k.box(a, b, base + 0.34, base + 0.6, -0.62, 0.62);
  const n = 8, L = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const x = a + (i + 0.5) * L, drop = base - 0.1 - (i % 2) * 0.05;
    for (const e of [-1, 1]) {
      const z = e * 0.56;
      facing(k, [x, drop, z], [1, 0, 0], [0, 0, 1], () => {
        k.use(CREAM); slab(k, rect(0, 0, L - 0.1, 0.56, 0.05), 0.09, 0.02, -0.02); const lit = i % 4 !== 3;
        for (const [j, on] of [[-1, lit], [1, false]] as [number, boolean][]) { const at = (p: Q[]): Q[] => p.map(([u, v]): Q => [u + j * L * 0.21, v]); k.use(DIM); slab(k, at(disc(18, 0.145)), 0.018, 0.008, 0.07); k.use(on ? { c: "#ffc27a", glow: 2.7 } : DARK); slab(k, at(disc(16, 0.112)), 0.002, 0, 0.089); if (!on) { k.use(GUN); slab(k, at(disc(10, 0.05)), 0.02, 0.01, 0.089); } }
      });
      k.use(GUN); k.box(x - L / 2 + 0.02, x - L / 2 + 0.08, base - 0.08, base + 0.3, e * 0.56 - 0.34, e * 0.56 + 0.34);
      if (i % 3 === 1) { k.use({ c: "#fff1dc", glow: 2.6 }); k.box(x - 0.34, x + 0.34, base + 0.02, base + 0.08, e * 0.93 - 0.03, e * 0.93 + 0.03); }
    }
  }
  k.use({ c: "#16171c", rough: 0.5 }); k.pipe(Array.from({ length: 29 }, (_, i): V => [a + ((b - a) * i) / 28, base - 0.02 - 0.05 * Math.abs(Math.sin(i * 0.45)), Math.sin(i * 0.8) * 0.05]), 0.055, 8);
  for (const e of [-1, 1]) {
    k.use(HULL); k.bar([5.1, 0.12, e * 1.0], [6.5, 0.2, e * 1.42], 0.3, 0.2); k.use({ c: "#a64bff", glow: 0.8 }); k.bar([5.15, 0.0, e * 1.02], [6.45, 0.08, e * 1.43], 0.05, 0.02);
    const [p, q]: V[] = [[2.5, 0.62, e * 1.95], [8.7, 0.12, e * 1.55]];
    k.use(HULL); k.bar(p, q, 0.34, 0.42); k.use(PLATE); k.bar(add(p, [0, -0.24, e * 0.04]), add(q, [0, -0.24, e * 0.04]), 0.42, 0.07); k.use(TRIM); for (const w of [-0.19, 0.24]) k.bar(add(p, [0.05, -0.285, e * w]), add(q, [-0.05, -0.285, e * w]), 0.03, 0.02);
    k.use(DARK); for (let i = 1; i < 5; i++) { const c = p.map((v, j) => v + (q[j] - v) * (i / 5)) as V; k.box(c[0] - 0.02, c[0] + 0.02, c[1] - 0.24, c[1] + 0.22, c[2] - 0.185, c[2] + 0.185); }
    k.use(BRASS); k.bar([7.3, 0.12, e * 0.84], [8.35, 0.02, e * 1.62], 0.16, 0.2); k.bar([3.6, 0.24, e * 0.84], [2.8, 0.55, e * 1.95], 0.16, 0.2);
  }
  k.lamp([4.4, -0.75, 0], [0.75, 0.44, 0.2], 1).lamp([7.6, -0.75, 0], [0.75, 0.44, 0.2], 1);
};

const engines = (k: Kit) => {
  k.use(BRASS); k.box(9.3, 9.62, -0.28, 0.42, -0.72, 0.72); k.use(GUN); k.box(9.62, 9.72, -0.16, 0.3, -0.5, 0.5); k.use(BRASS); k.box(9.2, 9.8, -0.5, -0.3, -0.42, 0.42);
  for (const e of [-1, 1]) {
    k.at(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(-0.24, -0.42, e * 0.88).normalize())).setPosition(9.5, -0.02, e * 0.62), () => {
      k.use(BRASS); k.turn([[0.001, -0.02], [0.3, 0], [0.34, 0.05], [0.34, 0.3], [0.31, 0.32], [0.31, 0.38], [0.34, 0.4], [0.34, 1.12], [0.37, 1.14], [0.37, 1.26], [0.3, 1.3], [0.24, 1.3], [0.22, 1.16], [0.001, 1.16]], [0, 0, 0], 28); k.use(GUN); for (let i = 0; i < 6; i++) { const g = (i / 6) * Math.PI * 2; k.pipe([[Math.sin(g) * 0.35, 0.44, Math.cos(g) * 0.35], [Math.sin(g) * 0.35, 1.08, Math.cos(g) * 0.35]], 0.018, 6); }
      k.use({ c: "#ff2f6a", glow: 1.5 }); k.turn([[0.21, 1.17], [0.14, 1.27], [0.001, 1.31]], [0, 0, 0], 20);
    });
    k.put(9.42, 0.34, e * 0.92, 0, () => { k.use(GUN); k.turn([[0.36, -0.1], [0.36, 0.02], [0.3, 0.05]], [0, 0, 0], 24); k.use({ c: "#ff2f6e", glow: 0.75 }); k.turn(bulb(0.31, 0.02, 9), [0, 0, 0], 24); k.use({ c: "#8c1440", rough: 0.3, glow: 0.12 }); for (let i = 0; i < 8; i++) { const g = (i / 8) * Math.PI * 2; k.pipe(bulb(0.32, 0.02, 8).map(([r, y]): V => [Math.sin(g) * r, y, Math.cos(g) * r]), 0.016, 5); } }, 0, e * 0.35);
    k.lamp([9.2, 0.5, e * 1.5], [1.1, 0.16, 0.5], 0.9);
  }
};

const mast = (k: Kit) => {
  const x = -3.6, lid = ROOM.top - MIDST;
  k.use(GUN); k.turn([[0.62, 1.2], [0.62, 1.45], [0.46, 1.5], [0.4, 1.56], [0.4, lid - 0.62], [0.5, lid - 0.56], [0.5, lid - 0.42], [0.78, lid - 0.36], [0.82, lid - 0.12]], [x, 0, 0], 28);
  k.use(STEEL); for (let i = 0; i < 7; i++) { const g = (i / 7) * Math.PI * 2 + 0.2, [s, c] = [Math.sin(g), Math.cos(g)]; k.pipe([[x + s * 0.55, 1.4, c * 0.55], [x + s * 0.49, 1.75, c * 0.49], [x + s * 0.49, lid - 0.7, c * 0.49], [x + s * 0.68, lid - 0.32, c * 0.68]], i % 2 ? 0.045 : 0.03, 8); }
  k.use(BRASS); for (const y of [1.7, 2.05]) k.turn([[0.42, y], [0.47, y + 0.02], [0.47, y + 0.09], [0.42, y + 0.11]], [x, 0, 0], 24);
  k.use(PLATE); k.turn([[0.8, lid - 0.2], [1.35, lid - 0.24], [1.42, lid - 0.18], [1.42, lid]], [x, 0, 0], 44); k.use(DARK); for (let i = 0; i < 24; i++) { const g = (i / 24) * Math.PI * 2; k.put(x + Math.sin(g) * 1.1, lid - 0.225, Math.cos(g) * 1.1, g, () => k.box(-0.05, 0.05, -0.012, 0, -0.14, 0.14)); }
};

export const ship = (k: Kit) => k.put(0, MIDST, AXIS, 0, () => { hull(k); cage(k); modules(k); keel(k); engines(k); mast(k); });
export const shades = (k: Kit) => k.block([-12.2, MIDST - 1, AXIS - 1.4], [-3.6, MIDST + 1, AXIS + 1.4]).block([-3.4, MIDST - 0.7, AXIS - 0.95], [2.4, MIDST + 0.7, AXIS + 0.95]);
