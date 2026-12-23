import type { Floor, Lot } from "../../core/rides";
import type { Solid } from "../../core/types";
import { TAU, type P, type Shape, type V } from "./kit";

export type Yard = { x: number; z: number; gate: number; half: number; ring: number; lot: number };
export const FLY: Yard = { x: 4.45, z: -346.55, gate: -0.35, half: 0.075, ring: 9.95, lot: 13.4 };
export const TEA: Yard = { x: 63.1, z: -324.7, gate: -0.95, half: 0.085, ring: 8.95, lot: 12.2 };
export const LANE = { r: 11.8, from: -0.52, to: 0.1, desk: -0.09, at: 10.72 };
export const HUT = { a: -1.235, r: 10.45, desk: -1.165, at: 9.75, w: 3.1, d: 2.3 };
export const spot = (a: number, r: number): P => [Math.sin(a) * r, Math.cos(a) * r];
export const world = (y: Yard, a: number, r: number): P => [y.x + Math.sin(a) * r, y.z + Math.cos(a) * r];

const run = (y: Yard, r: number, a0: number, a1: number, step = 0.12): Solid[] => {
  const n = Math.max(1, Math.ceil((a1 - a0) / step));
  return Array.from({ length: n }, (_, i): Solid => ({ a: world(y, a0 + ((a1 - a0) * i) / n, r), b: world(y, a0 + ((a1 - a0) * (i + 1)) / n, r) }));
};
const block = (y: Yard, a: number, r: number, w: number, d: number): Solid[] => {
  const [x, z] = world(y, a, r), c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): P => [x + c * u + s * v, z - s * u + c * v];
  const q = [at(-w / 2, -d / 2), at(w / 2, -d / 2), at(w / 2, d / 2), at(-w / 2, d / 2)];
  return q.map((p, i) => ({ a: p, b: q[(i + 1) % 4] }));
};
export const hutPosts = (): P[] => {
  const c = Math.cos(HUT.a), s = Math.sin(HUT.a), [x, z] = spot(HUT.a, HUT.r);
  return [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([u, v]) => [x + (c * u * HUT.w) / 2 + (s * v * HUT.d) / 2, z - (s * u * HUT.w) / 2 + (c * v * HUT.d) / 2]);
};
export const solids = (): Solid[] => [
  ...run(FLY, FLY.ring, 0, TAU), ...run(FLY, LANE.r, LANE.to, LANE.from + TAU),
  { a: world(FLY, LANE.from, FLY.ring), b: world(FLY, LANE.from, LANE.r) }, { a: world(FLY, LANE.to, FLY.ring), b: world(FLY, LANE.to, LANE.r) },
  ...block(FLY, LANE.desk, LANE.at, 0.74, 0.44),
  ...run(TEA, TEA.ring, 0, TAU), ...block(TEA, HUT.desk, HUT.at, 0.74, 0.44), ...hutPosts().map(([x, z]) => ({ x: TEA.x + x, z: TEA.z + z, r: 0.09 })),
];
export const floor = (id: string, y: Yard, top: number, inner: Solid[], open: () => boolean): Floor => {
  const a0 = y.gate + y.half, a1 = y.gate - y.half + TAU, edge: P[] = [], out = y.ring + 0.42;
  for (let i = 0; i <= 60; i++) edge.push(world(y, a0 + ((a1 - a0) * i) / 60, y.ring));
  edge.push(world(y, y.gate - y.half, out), world(y, y.gate + y.half, out));
  const side = (e: number): Solid => ({ a: world(y, y.gate + e * y.half, y.ring), b: world(y, y.gate + e * y.half, out) });
  return { id, frame: null, edge, y: top, walls: [...run(y, y.ring, a0, a1), side(-1), side(1), ...inner], open };
};
export const lot = (id: string, y: Yard, height: (x: number, z: number) => number, at = y.lot, foot = y.ring + 0.9): Lot => {
  const [x, z] = world(y, y.gate, at), [fx, fz] = world(y, y.gate, foot);
  return { id, at: [x, height(x, z), z], heading: y.gate + Math.PI / 2, reach: 3, foot: [fx, height(fx, fz), fz] };
};

export const railing = (s: Shape, r: number, a0: number, a1: number, c: { rail: string; bar: string; knob: string }, y0 = 0, high = 1.08, gap = 0.135) => {
  const long = (a1 - a0) * r, posts = Math.max(1, Math.round(long / 1.9)), n = posts * Math.max(2, Math.round(long / posts / gap));
  const at = (a: number, y: number): V => [Math.sin(a) * r, y, Math.cos(a) * r];
  for (const [y, w] of [[y0 + high - 0.03, 0.026], [y0 + high - 0.19, 0.014], [y0 + 0.11, 0.018]] as P[]) s.lacquer(c.rail, 0.36).tube(Array.from({ length: posts * 4 + 1 }, (_, i) => at(a0 + ((a1 - a0) * i) / (posts * 4), y)), w, 4, 0, false);
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n, [x, , z] = at(a, 0);
    if (i % (n / posts) === 0) {
      s.at(x, 0, z, a, () => { s.lacquer(c.rail, 0.36).box([0.07, high + 0.06, 0.07], [0, y0 + (high + 0.06) / 2, 0], 0.006); (c.knob === c.bar ? s.lacquer(c.knob, 0.36) : s.metal(c.knob)).ball(0.048, [0, y0 + high + 0.095, 0], 8); });
      continue;
    }
    s.at(x, 0, z, a, () => {
      s.lacquer(c.bar, 0.36).box([0.016, high - 0.14, 0.016], [0, y0 + high / 2 + 0.04, 0], 0);
      if (i % 2) s.lacquer(c.rail, 0.36).box([0.05, 0.05, 0.012], [0, y0 + high - 0.11, 0], 0, [0, 0, Math.PI / 4]);
    });
  }
};
