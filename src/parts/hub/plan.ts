import { BLOCKS, BRIDGES, BUILDINGS, CASTLE, FENCES, FOREST, GARDENS, GRASS, KERBS, MOAT, RAIL, ROCKS, WATER, type Shape } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import { smooth, type Poly, type Station } from "./shape";

const turn = <X>(l: X[]) => [...l].reverse();
export const EDGE = { west: -58, east: 55, south: -131, north: -292 };
const [west, east] = [turn(KERBS[22].p), KERBS[21].p];
const OUTER: P[] = [[-4.2, -131], ...west, ...turn(east.slice(1)), [3.28, -139.86], [3.5, -131]];
const INNER: P[] = KERBS[1].p.slice(0, -1);
export const outer = smooth(OUTER, 1, false, 0.6);
export const inner = smooth(INNER, 1, true, 0.6);

const ring = RAIL[0].p, top = ring.findIndex((p) => p[1] < -194);
const cut = (points: P[], to: P) => { const l = smooth(points, 1, false, 0.45), n = l.reduce((a, q, i) => (Math.hypot(q.x - to[0], q.z - to[1]) < Math.hypot(l[a].x - to[0], l[a].z - to[1]) ? i : a), 0); return l.slice(0, n + 1); };
const stem: P[] = [[0.13, -127], [0.13, -131], [0.1, -135], [0.05, -138]];
export const tracks: Station[][] = [
  cut([...stem, [-0.3, -141], [-1.28, -144.62], [-2.64, -147.2], [-5.2, -149.35], [-10.97, -152.03], [-14.59, -154.84], [-17.77, -158.33], ...ring.slice(0, top + 3)], ring[top]).filter((q) => q.z < -129),
  cut([...stem, [0.42, -141], [1.62, -144.8], [3.0, -147.2], [5.4, -149.35], ...turn(ring.slice(top - 2, 27))], ring[top]).filter((q) => q.z < -129),
];
const strip = (s: Shape): Shape => ({ ...s, p: s.p.filter(([, z]) => z < -207) });
export const open = (p: P[]) => (Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 0.02 ? p.slice(0, -1) : p);
const loop = (s: Shape, side = 1): Station[] => smooth(open(s.p), side, true, 1.2, 2.6);
export const outline = (l: Station[]): Poly => l.slice(0, -1).map((q) => [q.x, q.z]);
export const signed = (s: Shape): Station[] => { const p = open(s.p), a = p.reduce((n, q, i) => { const r = p[(i + 1) % p.length]; return n + q[0] * r[1] - r[0] * q[1]; }, 0); return loop(s, a > 0 ? -1 : 1); };

const within = (s: Shape, x0 = -62, x1 = 60, z0 = -296, z1 = -104) => s.p.some(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1);
export type Bed = { line: Station[]; kind: "quarter" | "middle" | "lawn" | "garden" };
export const beds: Bed[] = [
  ...[47, 49, 50, 51].map((i): Bed => ({ line: signed(GARDENS[i]), kind: "quarter" })),
  { line: signed(GARDENS[48]), kind: "middle" },
  ...GRASS.map((s, i) => ({ s, i })).filter(({ s, i }) => i !== 8 && within(s, -62, 60, -296, -108)).map(({ s }): Bed => ({ line: signed(s), kind: "lawn" })),
  ...GARDENS.map((s, i) => ({ s: i === 3 ? strip(s) : s, i })).filter(({ s, i }) => (i < 47 || i > 51) && within(s)).map(({ s }): Bed => ({ line: signed(s), kind: "garden" })),
  ...FOREST.filter((s) => within(s)).map((s): Bed => ({ line: signed(s), kind: "garden" })),
];
export const water: Poly[] = [open(MOAT), open(WATER[0].p)];
export const rocks: Poly[] = ROCKS.filter((s) => within(s, -57, 55, -290, -131)).map((s) => open(s.p));
export const castle: Poly = open(CASTLE);
export const mainBridge: Poly[] = [open(BRIDGES[1].p), open(BRIDGES[2].p)];
export const sideBridges: Poly[] = [open(BRIDGES[5].p), open(BRIDGES[6].p), open(BRIDGES[7].p), [[22.6, -238.2], [25.45, -238.2], [24.95, -243.1], [22.1, -243.1]], [[-50.6, -175.2], [-44, -175.2], [-44, -169.5], [-50.6, -169.5]]];
export const fences: P[][] = FENCES.map((s, i) => (i === 22 ? strip(s) : s)).filter((s) => within(s, -56, 54, -292, -131)).map((s) => s.p);
export const buildings = BUILDINGS, blocks = BLOCKS;
export const COMPASS: P = [0, -211.95];
export const decks: Poly[] = [open(BRIDGES[6].p), [[31.25, -222.24], [37.94, -226.71], [41.28, -217.02], [37.52, -214.69]], [[-50.6, -175.2], [-44, -175.2], [-44, -169.5], [-50.6, -169.5]]];
export const footbridges: { a: P; b: P; wide: number }[] = [{ a: [24.36, -238.6], b: [23.5, -242.75], wide: 2.3 }, { a: [-21.98, -233.6], b: [-21.09, -231.65], wide: 2.2 }];
