import { F_BUILDINGS, F_FENCES, F_GARDENS, F_GRASS, F_PARTS, F_ROOFS, F_WALLS } from "../../core/fantasy-plan";
import type { P } from "../../core/plan";
import { area, type Poly, type Station } from "../hub/shape";
import { open, outline, signed } from "../hub/plan";

export const WEST = -58, EAST = 77.5, SOUTH = -292, NORTH = -358;
export const CAROUSEL = { c: [0, -315] as P, r: 10.8 }, FLYER = { c: [4.45, -346.55] as P, r: 11.9 }, CUPS = { c: [63.1, -324.7] as P, r: 9.1 };
export const RIDES = [CAROUSEL, FLYER, CUPS];
const HUT = [51.3, 55.5, -323.8, -319.2];

const aside = ([x, z]: P): P => {
  for (const { c, r } of RIDES) { const d = Math.hypot(x - c[0], z - c[1]); if (d < r + 0.12) return [c[0] + ((x - c[0]) / d) * (r + 0.12), c[1] + ((z - c[1]) / d) * (r + 0.12)]; }
  if (x > HUT[0] && x < HUT[1] && z > HUT[2] && z < HUT[3]) return x - HUT[0] < HUT[1] - x ? [HUT[0], z] : [HUT[1], z];
  return [x, z];
};
const tidy = (p: P[]): P[] => { const q = open(p).map(aside).filter((a, i, l) => !i || Math.hypot(a[0] - l[i - 1][0], a[1] - l[i - 1][1]) > 0.12); while (q.length > 3 && Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]) < 0.12) q.pop(); return q; };

export type Planter = { id: number; line: Station[]; poly: Poly; high: number; stone: boolean };
const planter = (id: number, p: P[], high: number): Planter => { const line = signed({ p }); return { id, line, poly: outline(line), high, stone: high > 0.2 }; };
const TALL: Record<number, number> = { 0: 0.42, 1: 0.45, 4: 0.46, 5: 0.42, 12: 0.4, 13: 0.42, 16: 0.45, 17: 0.4, 19: 0.46, 35: 0.42, 36: 0.45, 98: 0.45, 99: 0.42, 100: 0.42, 107: 0.42, 113: 0.42, 114: 0.42, 118: 0.42, 121: 0.42, 124: 0.42, 137: 0.42, 140: 0.46 };
const LOW = [2, 3, 18, 32, 33, 37, 40, 42, 45, 46, 101, 102, 103, 104, 105, 106, 109, 112, 120, 122, 125, 132, 133, 134, 138, 139];
const shape = (i: number): P[] => (i === 5 ? F_GARDENS[5].p.filter(([x]) => x > 57.7) : F_GARDENS[i].p);
export const planters: Planter[] = [
  ...[...Object.keys(TALL).map(Number), ...LOW].map((i) => ({ i, p: tidy(shape(i)) })).filter(({ p }) => p.length > 2 && Math.abs(area(p)) > 0.5).map(({ i, p }) => planter(i, p, TALL[i] ?? 0.15)),
  planter(1003, tidy(F_GRASS[3].p), 0.15),
];

export const houses: Poly[] = [...[5, 7, 8, 9, 11, 13, 14, 15, 18, 22, 27, 32, 33].map((i) => F_PARTS[i].p), ...[3, 7, 8, 11, 70, 72].map((i) => F_BUILDINGS[i].p), F_ROOFS[1].p, F_ROOFS[6].p].map(open);

export type Shut = { p: P[]; kind: "canal" | "iron" | "gate" | "mint" };
const f = (i: number, back = false): P[] => (back ? [...F_FENCES[i].p].reverse() : F_FENCES[i].p);
export const shuts: Shut[] = [
  { p: [[-53.9, -339.7], [-50.4, -352]], kind: "gate" },
  { p: [[-54.7, -338.2], [-53.9, -339.7]], kind: "iron" },
  { p: F_WALLS[2].p, kind: "canal" },
  { p: [[-22.4, -344], [-21.6, -342.7]], kind: "iron" },
  { p: [[-14.9, -342.4], [-12, -344.2]], kind: "iron" },
  { p: [[-10.5, -345.4], [-7.6, -345.4]], kind: "iron" },
  { p: [[15.2, -336.7], [18.45, -339.4]], kind: "iron" },
  { p: [[23.6, -340.2], ...f(36, true).slice(2, -5)], kind: "canal" },
  { p: [[64.2, -340.2], [65.4, -340.2]], kind: "canal" },
  { p: [[67.1, -340.4], [76, -338.4]], kind: "gate" },
  { p: [[76, -338.4], [76.2, -330], [76, -321], [75.79, -316.2]], kind: "canal" },
  { p: [[75.64, -313], [75.6, -312], [75.9, -303.6]], kind: "canal" },
  { p: [[75.9, -303.6], [67.5, -303.6]], kind: "gate" },
  { p: [[62.1, -309.6], [60.7, -309.3]], kind: "mint" },
  { p: [[48.4, -314.9], [47.5, -315.7]], kind: "mint" },
  { p: [[31, -329], ...f(46)], kind: "iron" },
  { p: [[18.8, -325], ...f(12), ...f(13).slice(1)], kind: "iron" },
  { p: [[21.62, -319.67], ...f(16, true), [17.7, -309.7]], kind: "iron" },
  { p: [...F_WALLS[11].p], kind: "iron" }, { p: [...F_WALLS[38].p], kind: "iron" }, { p: [...F_WALLS[39].p], kind: "iron" },
  { p: [[-28.4, -326], [-26.2, -326.4]], kind: "gate" },
  { p: [[5.1, -327.7], [4.4, -324.6]], kind: "iron" },
  { p: [[-23.8, -326.6], [-22.4, -324.9]], kind: "iron" },
  { p: f(15), kind: "iron" },
];
