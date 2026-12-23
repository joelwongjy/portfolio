import * as T from "three";

import type { P } from "../../core/plan";
import { T_MONORAIL, T_PEOPLE_MOVER, T_ROOFS, T_WATER } from "../../core/tomorrow-plan";
import { gap, inside, type V } from "../moat/kit";

export const DECK = 5, BAND = 0.24, STAGE: P = [164.6, -172], RING = 9;
export const LAGOON = T_WATER.find((w) => w.n === "Tomorrowland Lagoon")!.p;

export const smooth = (pts: P[], step: number, closed = false): P[] => {
  const c = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z)), closed, "centripetal");
  c.arcLengthDivisions = pts.length * 24;
  const n = Math.max(2, Math.round(c.getLength() / step)), out = c.getSpacedPoints(n).map((q) => [q.x, q.z] as P);
  return closed ? out.slice(0, -1) : out;
};

const RIM = 12.85;
export const OUTLINE = smooth(T_ROOFS.find((r) => r.h === 5 && r.p.length === 68)!.p, 0.5, true).map(([x, z]): P => {
  const r = Math.hypot(x - STAGE[0], z - STAGE[1]), k = x > 146 && r < RIM ? RIM / r : 1;
  return [STAGE[0] + (x - STAGE[0]) * k, STAGE[1] + (z - STAGE[1]) * k];
});
const cell = 4, nearby = new Map<string, number[]>();
OUTLINE.forEach((p, i) => {
  for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) {
    const key = `${Math.floor(p[0] / cell) + a},${Math.floor(p[1] / cell) + b}`;
    nearby.set(key, [...(nearby.get(key) ?? []), i]);
  }
});
export const margin = (x: number, z: number) => {
  let d = 4;
  for (const i of nearby.get(`${Math.floor(x / cell)},${Math.floor(z / cell)}`) ?? []) d = Math.min(d, gap(x, z, OUTLINE[i], OUTLINE[(i + 1) % OUTLINE.length]));
  return d;
};
const SHAPE: P[] = [[0, BAND], [0.07, 0.3], [0.55, 0.37], [1.15, 0.47], [1.4, 0.58], [1.75, 0.64], [9, 0.64]];
export const depth = (d: number) => {
  for (let i = 1; i < SHAPE.length; i++) if (d < SHAPE[i][0]) { const [a, b] = [SHAPE[i - 1], SHAPE[i]]; return a[1] + ((b[1] - a[1]) * (d - a[0])) / (b[0] - a[0]); }
  return 0.64;
};
export const onDeck = (x: number, z: number) => inside(x, z, OUTLINE);

export class Line {
  s = [0];
  length: number;
  constructor(public pts: P[], public y: (x: number, z: number) => number, public closed = false) {
    const n = pts.length;
    for (let i = 1; i < n + (closed ? 1 : 0); i++) this.s.push(this.s[i - 1] + Math.hypot(pts[i % n][0] - pts[i - 1][0], pts[i % n][1] - pts[i - 1][1]));
    this.length = this.s[this.s.length - 1];
  }
  flat(d: number): P {
    if (this.closed) d = ((d % this.length) + this.length) % this.length;
    let [a, b] = [0, this.s.length - 1];
    while (b - a > 1) { const m = (a + b) >> 1; if (this.s[m] <= d) a = m; else b = m; }
    const t = (d - this.s[a]) / (this.s[b] - this.s[a] || 1), [p, q] = [this.pts[a], this.pts[b % this.pts.length]];
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }
  at(d: number, off = 0, up = 0): V {
    const p = this.flat(d);
    if (!off) return [p[0], this.y(...p) + up, p[1]];
    const [a, b] = this.closed ? [this.flat(d - 0.4), this.flat(d + 0.4)] : [this.flat(Math.max(0, d - 0.4)), this.flat(Math.min(this.length, d + 0.4))], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - ((b[1] - a[1]) / l) * off, this.y(...p) + up, p[1] + ((b[0] - a[0]) / l) * off];
  }
  yaw(d: number) { const [a, b] = [this.at(d - 0.4), this.at(d + 0.4)]; return Math.atan2(b[0] - a[0], b[2] - a[2]); }
  near(x: number, z: number) { let [best, at] = [1e9, 0]; for (let d = 0; d < this.length; d += 0.5) { const p = this.flat(d), g = Math.hypot(p[0] - x, p[1] - z); if (g < best) [best, at] = [g, d]; } return at; }
}

const ease = (a: number, b: number, v: number) => T.MathUtils.smoothstep(v, a, b);
const piece = (all: { p: P[] }[], x: number, z: number) => all.find((s) => Math.hypot(s.p[0][0] - x, s.p[0][1] - z) < 0.1)!.p;
const mono = (x: number, z: number) => piece(T_MONORAIL, x, z);
const beamHeight = (x: number, z: number) => 6.15 + 1.5 * ease(300, 332, -z) - 0.85 * ease(240, 266, -z) * (1 - ease(284, 306, -z)) * ease(138, 150, x);
export const BEAM = new Line(smooth([
  ...mono(158.79, -416.67), ...mono(135.59, -399.6).slice(1),
  [203.5, -249.5], [213.5, -256], [217, -263.5], [213, -270], [204, -273.2],
  ...mono(187.87, -273.4), ...mono(162.19, -281.56).slice(1), ...mono(156.61, -288.49).slice(1), ...mono(151.97, -298.08).slice(1), ...mono(132.71, -359.75).slice(1),
  [205.5, -368], [213, -363], [222, -368], [225, -383], [219, -402], [204, -415], [182, -420],
], 1, true), beamHeight, true);
export const STATION = BEAM.near(182, -239.4);

const mover = (x: number, z: number) => piece(T_PEOPLE_MOVER, x, z);
export const NORTH = new Line(smooth([
  ...[...mover(239.95, -255.6), ...mover(139.6, -228.67).slice(1), ...mover(129.24, -227.79).slice(1, 3)].reverse(),
  [250, -259.5], [257, -265.5], ...[...mover(177.81, -391.28)].reverse().filter((_, i) => i < 38),
], 1), (_, z) => DECK - 0.9 * ease(285, 305, -z));

export const SPINE = new Line(smooth([[75.12, -192.22], [71.77, -188.7], [70.35, -185.6], [69.95, -182], [70.2, -178.6], [71.3, -175.2], [72.1, -172.35], [71.2, -169.2], [70.1, -165.6], [69.75, -162], [70.2, -158.6], [71.9, -155.6], [74.48, -152.44]], 0.5), () => 0);
export const AISLE = new Line([[74, -172.35], [150, -172.35]], () => 0);
export const forks: { line: Line; s: number; reach: number }[] = [
  { line: SPINE, s: SPINE.near(72.1, -172.35), reach: 5.2 }, { line: SPINE, s: SPINE.near(71.2, -188.2), reach: 4.2 }, { line: SPINE, s: SPINE.near(71.2, -156.6), reach: 4.2 },
  ...[90, 107, 124, 141].map((x) => ({ line: AISLE, s: x - 74, reach: 5.2 })),
];
