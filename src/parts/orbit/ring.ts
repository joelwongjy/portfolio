import type { P } from "../../core/plan";
import type { Floor, Lot, Gate } from "../../core/rides";
import type { Solid } from "../../core/types";
import { gap, inside, range } from "../moat/kit";
import { BRUSHED, PLAIN, PRINT, type Shape, SLAB, type V } from "./kit";
import { ARMS, GATE } from "./motion";
import type { Prints } from "./print";
import { FENCE } from "./solids";

const TAU = Math.PI * 2, D = Math.PI / 180;
export const RIDE: P = [61.3, -172.6], DECK = 0.34;
export const WEST: P = [5.07, -7.35], EAST: P = [6.332, -6.488];
const WIDE = Math.hypot(EAST[0] - WEST[0], EAST[1] - WEST[1]) / 2;
const MID: P = [(WEST[0] + EAST[0]) / 2, (WEST[1] + EAST[1]) / 2];
const ALONG: P = [(EAST[0] - WEST[0]) / 2 / WIDE, (EAST[1] - WEST[1]) / 2 / WIDE], INTO: P = [-ALONG[1], ALONG[0]];
const EDGE = FENCE.map(([x, z]): P => [x - RIDE[0], z - RIDE[1]]);
export const local = (t: number, n: number): P => [MID[0] + ALONG[0] * t + INTO[0] * n, MID[1] + ALONG[1] * t + INTO[1] * n];
const across = (x: number, z: number): P => [(x - MID[0]) * ALONG[0] + (z - MID[1]) * ALONG[1], (x - MID[0]) * INTO[0] + (z - MID[1]) * INTO[1]];
export const world = ([x, z]: P): P => [x + RIDE[0], z + RIDE[1]];
export const TURN = Math.atan2(-ALONG[1], ALONG[0]);
const RAMP = 1.9;

export const deck = (x: number, z: number, low = 0) => {
  const [t, n] = across(x, z), off = Math.max(0, Math.abs(t) - WIDE), up = Math.min(1, Math.max(0, n / RAMP)), side = Math.min(1, off / 0.16);
  return low + (DECK - low) * Math.max(up, side);
};

export const kept = (name: string, c: number, x: number, y: number, z: number) => {
  if (name.startsWith("props")) return true;
  const r = Math.hypot(x, z), [t, n] = across(x, z);
  if (r < 5.2) return c === 37 || c === 16;
  if (c === 24) return false;
  if (y > 0.28 && Math.abs(Math.hypot(x - 0.58, z - 0.66) - 7.1) < 0.4) return false;
  if (c === 25 && t < WIDE) return false;
  return !(Math.abs(t) < WIDE + 0.14 && Math.abs(n) < 0.6);
};
export const moved = (x: number, z: number): P => {
  if (Math.hypot(x, z) > 15) return [0, 0];
  if (x < 0) return z > 0 ? [-0.52, 1.1] : [-0.3, -0.42];
  return z < 0 ? [-0.24, -0.72] : [0, 0];
};
export const gone = (x: number, z: number) => { const [t, n] = across(x, z); return Math.abs(t) < WIDE - 0.1 && Math.abs(n) < 0.4; };
export const tall = (x: number, z: number) => across(x, z)[0] > WIDE;

const rim = (a: number) => {
  const [s, c] = [Math.sin(a), Math.cos(a)];
  let far = 0;
  EDGE.forEach((p, i) => {
    const q = EDGE[(i + 1) % EDGE.length], [ex, ez] = [q[0] - p[0], q[1] - p[1]], k = s * ez - c * ex;
    if (Math.abs(k) < 1e-6) return;
    const r = (p[0] * ez - p[1] * ex) / k, u = (p[0] * c - p[1] * s) / k;
    if (r > 0 && u > -0.001 && u < 1.001) far = Math.max(far, r);
  });
  return far;
};
const at = (a: number, r: number, y: number): V => [Math.sin(a) * r, y, Math.cos(a) * r];

export const floor = (s: Shape, prints: Prints, low: number) => {
  const turns = [...range(68, 0, 340).map((d) => GATE + (d + 10) * D), ...range(20, 350, 370).map((d) => GATE + d * D).slice(1)];
  turns.unshift(GATE + 10 * D);
  turns.splice(1, 1);
  s.coat({ c: "#6d6b68", kind: SLAB, rough: 0.86, grime: 0.75, vary: 0 });
  s.sheet(turns, [1, 0.97, 0.9, 0.82, 0.74, 0.66, 0.58, 0.48, 0.36, 0.2, 0], (a, k) => {
    const r = 5 + (rim(a) - 5) * k, [x, , z] = at(a, r, 0);
    return [x, deck(x, z, low) + 0.004, z];
  }, { ao: (_, k) => (k > 0.96 ? 0.55 : k < 0.05 ? 0.45 : 1) });
  s.coat({ c: "#2f2d2b", kind: SLAB, rough: 0.95, vary: 0 });
  for (let i = 0; i < ARMS; i++) {
    const a = GATE + ((i + 0.5) * TAU) / ARMS, r1 = rim(a) - 0.2;
    s.sheet([-1, 1], [1, 0], (u, k) => { const r = 6.2 + (r1 - 6.2) * k, w = (u * 0.006) / r, [x, , z] = at(a + w, r, 0); return [x, deck(x, z, low) + 0.008, z]; });
  }
  s.coat({ c: "#c8961a", kind: SLAB, rough: 0.7, grime: 1, vary: 0 });
  s.sheet(range(96, 0, TAU), [1, 0], (a, k) => at(a, 6.62 + k * 0.08, DECK + 0.01));
  s.coat({ c: "#6d6b68", kind: PRINT, rough: 0.8, grime: 1, vary: 0 });
  for (let i = 0; i < ARMS; i++) {
    const a = GATE + (i * TAU) / ARMS;
    s.put(...at(a, 7.02, DECK + 0.012), a, () => s.print(prints.at[`n${i + 1}`], [0, 0, 0], 0.34, 0.41, 0, -Math.PI / 2));
  }
};

export const skirt = (s: Shape) => {
  const rows: [number, number, string, number][] = [[5.06, 0.33, "#2a2624", 0.5], [5.06, 0.38, "#2a2624", 0.8], [5.0, 0.41, "#2a2624", 0.9], [4.98, 0.415, "#7c2430", 0.9], [4.06, 0.93, "#7c2430", 1], [4.03, 0.945, "#211f1e", 1], [3.88, 0.965, "#211f1e", 1], [3.86, 0.965, "#8d8c86", 1], [1.4, 0.975, "#807f7a", 0.45]];
  rows.slice(1).forEach(([r1, y1, c], i) => {
    const [r0, y0, , ao] = rows[i], glossy = i > 1 && i < 5;
    s.coat({ c, kind: i > 5 ? SLAB : PLAIN, rough: glossy ? 0.42 : 0.8, grime: 0.7, vary: 0 });
    s.sheet(range(48, 0, TAU), [0, 1], (a, k) => at(a, r0 + (r1 - r0) * k, y0 + (y1 - y0) * k), { ring: true, ao: (_, k) => ao + (rows[i + 1][3] - ao) * k });
  });
  for (let i = 0; i < ARMS; i++) {
    const a = GATE + (i * TAU) / ARMS, h = TAU / ARMS / 2, up = (r: number) => 0.415 + ((4.98 - r) / 0.92) * 0.515 + 0.005;
    s.coat({ c: "#b9a9a2", rough: 0.5, grime: 0.8, vary: 0 });
    for (const [u0, u1, r0, r1] of [[-0.78, 0.78, 4.86, 4.835], [-0.78, 0.78, 4.2, 4.175]]) s.sheet(range(4, u0, u1), [r0, r1], (u, r) => at(a + u * h, r, up(r)));
    for (const e of [-1, 1]) s.sheet([e * 0.78 - 0.012, e * 0.78 + 0.012], [4.86, 4.175], (u, r) => at(a + u * h, r, up(r)));
    s.coat({ c: "#211f1e", rough: 0.8, vary: 0 });
    s.sheet([-0.02, 0.02], [4.98, 4.06], (u, r) => at(a + h + u * h, r, up(r) + 0.002));
    const top: V[] = [at(a - h, 1.3, 2.05), at(a, 1.3, 2.05), at(a + h, 1.3, 2.05), at(a - h, 2.2, 1.78), at(a, 3.62, 1.16), at(a + h, 2.2, 1.78)], foot = (p: V): V => [p[0], 0.97, p[2]];
    const face = (pts: V[], shade: number[]) => s.mesh(pts, [], pts.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], null, shade);
    s.coat({ c: "#2c62b8", rough: 0.36, metal: 0.1, grime: 0.45, vary: 0.08 });
    face([top[0], top[3], top[1]], [0.4, 0.9, 0.5]); face([top[3], top[4], top[1]], [0.9, 1, 0.5]); face([top[1], top[4], top[5]], [0.5, 1, 0.9]); face([top[1], top[5], top[2]], [0.5, 0.9, 0.4]);
    s.coat({ c: "#4a3324", rough: 0.55, grime: 0.6, vary: 0.05 });
    face([foot(top[3]), foot(top[4]), top[4], top[3]], [0.3, 0.7, 0.9, 0.6]);
    face([foot(top[4]), foot(top[5]), top[5], top[4]], [0.7, 0.3, 0.6, 0.9]);
    const b = a + h, w: V[] = [at(b - 0.17, 2.72, 1.42), at(b, 3.5, 1.1), at(b + 0.17, 2.72, 1.42)];
    s.coat({ c: "#2c62b8", rough: 0.36, metal: 0.1, grime: 0.45, vary: 0.08 });
    face(w, [0.9, 1, 0.9]);
    s.coat({ c: "#4a3324", rough: 0.55, grime: 0.6, vary: 0.05 });
    face([foot(w[0]), foot(w[1]), w[1], w[0]], [0.4, 0.8, 1, 0.8]);
    face([foot(w[1]), foot(w[2]), w[2], w[1]], [0.8, 0.4, 0.8, 1]);
    face([foot(w[2]), foot(w[0]), w[0], w[2]], [0.3, 0.3, 0.6, 0.6]);
    s.put(...at(b, 2.95, 1.334), b, () => {
      s.coat({ c: "#b58a3a", metal: 0.8, rough: 0.35, grime: 0.4 }).turn([[0.13, 0], [0.13, 0.018], [0.115, 0.024], [0.108, 0.014], [0.05, 0.012], [0.045, 0.03], [0, 0.036]], [0, 0, 0], 20);
      for (let j = 0; j < 8; j++) s.put(0, 0.014, 0, (j * TAU) / 8, () => s.box(0, 0, 0.078, 0.012, 0.012, 0.055));
    }, 0.41);
  }
};

export const gateposts = (s: Shape, prints: Prints, low: number) => {
  s.coat({ c: "#8f8173", kind: SLAB, rough: 0.9, grime: 0.8 }).turn([[0.36, 0], [0.36, 0.335], [0.34, 0.352], [0, 0.352]], [4.66, 0, -7.22], 28);
  s.put(MID[0], 0, MID[1], TURN, () => {
    for (const e of [-1, 1]) {
      s.coat({ c: "#8f8173", kind: SLAB, rough: 0.9, grime: 0.8 });
      s.box(e * (WIDE + 0.36), 0.18, 0, 0.72, 0.36, 0.38, 0.012);
      s.box(e * (WIDE + 0.36), 0.395, 0, 0.74, 0.08, 0.46, 0.016);
      s.coat({ c: "#3b2c22", rough: 0.5, metal: 0.4, grime: 0.6 });
      s.box(e * (WIDE + 0.05), 0.96, 0, 0.09, 1.12, 0.09, 0.006);
      s.box(e * (WIDE + 0.05), 0.45, 0, 0.17, 0.03, 0.17, 0.004);
      s.coat({ c: "#b08a48", rough: 0.42, metal: 0.6, grime: 0.5 });
      s.turn([[0.07, 1.5], [0.075, 1.53], [0.05, 1.56], [0.072, 1.6], [0.068, 1.65], [0.03, 1.69], [0, 1.695]], [e * (WIDE + 0.05), 0, 0], 14);
      s.coat({ c: "#c3c5c3", kind: BRUSHED, rough: 0.3, metal: 0.9, grime: 0.3 });
      s.tube([[e * (WIDE + 0.05), 1.5, 0], [e * (WIDE + 0.5), 1.5, 0]], 0.039, 12);
      s.coat({ c: "#3b2c22", rough: 0.5, metal: 0.4, grime: 0.6 });
      s.box(e * (WIDE + 0.3), 0.52, 0, 0.42, 0.022, 0.02); s.box(e * (WIDE + 0.3), 1.26, 0, 0.42, 0.022, 0.02);
      for (const k of [0.16, 0.29, 0.42]) s.box(e * (WIDE + k), 0.89, 0, 0.016, 0.74, 0.016);
    }
    s.coat({ c: "#2b2725", rough: 0.5, metal: 0.3, grime: 0.6 }).box(WIDE + 0.05, 1.06, -0.075, 0.13, 0.2, 0.06, 0.008);
    s.coat({ c: "#8a8d8f", kind: BRUSHED, metal: 0.9, rough: 0.35, grime: 0.6 }).sheet([-WIDE, WIDE], [0.05, -0.05], (x, z) => [x, low + 0.012, z]);
    s.coat({ c: "#c8961a", kind: PRINT, rough: 0.6, grime: 0.7, vary: 0 }).print(prints.at.wait, [0, deck(...local(0, 1.55), low) + 0.014, 1.55], 0.9, 0.13, Math.PI, -Math.PI / 2 + Math.atan(DECK / RAMP));
  });
};

export const leaf = (s: Shape, prints: Prints) => {
  const w = WIDE * 2 - 0.05, iron = { c: "#3b2c22", rough: 0.5, metal: 0.4, grime: 0.6 };
  s.coat(iron);
  for (const x of [0.03, w - 0.03]) s.box(x, 0.79, 0, 0.045, 1.38, 0.045, 0.004);
  for (const y of [0.14, 0.5, 1.2]) s.box(w / 2, y, 0, w - 0.06, 0.03, 0.026, 0.003);
  for (let i = 1; i < 12; i++) s.box((w * i) / 12, 0.67, 0, 0.016, 1.06, 0.016);
  s.coat({ c: "#c3c5c3", kind: BRUSHED, rough: 0.3, metal: 0.9, grime: 0.3 }).tube([[0.02, 1.46, 0], [w - 0.02, 1.46, 0]], 0.03, 12);
  s.coat({ c: "#b08a48", rough: 0.42, metal: 0.6, grime: 0.5 });
  for (let k = 0; k < 2; k++) for (const e of [-1, 1]) {
    const c = (w * (k * 2 + 1)) / 4;
    s.tube(range(12, 0, 1).map((t): V => { const a = 3.6 - t * 7.2, q = 0.095 - 0.066 * t ** 1.5; return [c + e * (0.17 + q * Math.cos(a) * 1.35), 1.33 + q * Math.sin(a), 0]; }), 0.009, 5, 24);
  }
  s.coat({ c: "#5c4a3a", rough: 0.4, metal: 0.8 });
  for (const y of [0.35, 1.1]) s.turn([[0.03, y - 0.05], [0.032, y - 0.04], [0.032, y + 0.04], [0.03, y + 0.05]], [-0.012, 0, 0], 10);
  s.coat({ c: "#2b2725", rough: 0.45, metal: 0.4, grime: 0.5 }).box(w - 0.09, 1.02, 0, 0.12, 0.17, 0.07, 0.008);
  s.coat({ c: "#c9c9c4", kind: BRUSHED, rough: 0.28, metal: 0.95 });
  for (const e of [-1, 1]) { s.tube([[w - 0.09, 1.03, e * 0.03], [w - 0.09, 1.03, e * 0.075]], 0.011, 8); s.tube([[w - 0.09, 1.03, e * 0.075], [w - 0.2, 1.03, e * 0.08]], 0.01, 8); }
};
export const HINGE = local(-WIDE + 0.025, 0);

const pulled = EDGE.map(([x, z]): P => { const r = Math.hypot(x, z), k = (r - 0.36) / r; return [x * k, z * k]; });
const cut = pulled.findIndex(([x, z], i) => { const q = pulled[(i + 1) % pulled.length]; return gap(...local(0, 0.3), [x, z], q) < 0.25; });
const ring: P[] = [...pulled.slice(0, cut + 1), local(WIDE - 0.16, 0.3), local(WIDE - 0.16, -1.9), local(-WIDE + 0.16, -1.9), local(-WIDE + 0.16, 0.3), ...pulled.slice(cut + 1)];
export const DESK = GATE - 11.6 * D;
const mouth = cut + 2;
const wall = (a: P, b: P): Solid => ({ a: world(a), b: world(b) });

export const within = (x: number, y: number, z: number) => y < 3 && y > 0.8 && inside(x - RIDE[0], z - RIDE[1], ring.filter((_, i) => i !== mouth && i !== mouth + 1)) && Math.hypot(x - RIDE[0], z - RIDE[1]) > 5;

export const floors = (low: (x: number, z: number) => number, open: () => boolean): Floor[] => {
  const y = (x: number, z: number) => { const [lx, lz] = [x - RIDE[0], z - RIDE[1]], g = low(x, z); return across(lx, lz)[1] < 0 ? g : deck(lx, lz, g); };
  const walls: Solid[] = ring.flatMap((p, i) => (i === mouth ? [] : [wall(p, ring[(i + 1) % ring.length])]));
  return [
    { id: "orbit.ring", frame: null, edge: ring.map(world), y, walls: [...walls, { x: RIDE[0], z: RIDE[1], r: 6.3 }, ...lamps, ...bench], open },
  ];
};
const lamps: Solid[] = ([[4.66, -7.22], [4.6, 7.85], [-3.55, 7.7]] as P[]).map(([x, z]) => { const [wx, wz] = world([x, z]); return { x: wx, z: wz, r: 0.24 }; });
const seat = (u: number, r: number): P => { const c = Math.cos(DESK), s = Math.sin(DESK); return [s * r + c * u, c * r - s * u]; };
const bench: Solid[] = [[-0.5, 7.2, 0.5, 7.2], [-0.5, 7.2, -0.5, 7.66], [0.5, 7.2, 0.5, 7.66], [-0.5, 7.66, 0.5, 7.66]].map(([a, b, c, d]) => wall(seat(a, b), seat(c, d)));

export const gateAt = (height: (x: number, z: number) => number, open: () => boolean, push: () => void): Gate => {
  const [x, z] = world(local(WIDE * 0.35, 0));
  return { id: "orbit.leaf", at: [x, height(x, z) + 1, z], reach: 1.5, open, push };
};
export const lot = (height: (x: number, z: number) => number): Lot => {
  const [x, z] = world(local(1.7, -2.1)), [fx, fz] = world(local(0, -1.25));
  return { id: "orbit.gate", at: [x, height(x, z), z], heading: Math.atan2(-ALONG[0], -ALONG[1]), reach: 2.6, foot: [fx, height(fx, fz), fz] };
};
