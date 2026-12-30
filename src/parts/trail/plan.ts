import type { P } from "../../core/plan";
import { W_BUILDINGS, W_FENCES, W_FOREST, W_GARDENS, W_ROCKS, W_WALLS } from "../../core/west-plan";
import { DOCK, REGION } from "../jungle/plan";
import { beds, open, outline, signed, water } from "../hub/plan";
import { area, type Poly, type Station } from "../hub/shape";

export const WEST = -141, EAST = -58, NORTH = -216, SOUTH = -86, SHORE = -139.8, DECK = -134.6;
export const PATIO = { west: -114, east: -84, north: -224 };
export const GATE = { west: -79.5, z: -153 };
export const jungle = (x: number, z: number) => z > (x < -124 ? -139 : x > GATE.west ? GATE.z : -146.5);

const tidy = (p: P[]): P[] => { const q = open(p).filter((a, i, l) => !i || Math.hypot(a[0] - l[i - 1][0], a[1] - l[i - 1][1]) > 0.12); while (q.length > 3 && Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]) < 0.12) q.pop(); return q; };
export type Planter = { id: string; line: Station[]; poly: Poly; high: number; stone: boolean; wild: boolean };
const planter = (id: string, p: P[], high: number): Planter => { const line = signed({ p: tidy(p) }); return { id, line, poly: outline(line), high, stone: high > 0.2, wild: jungle(p[0][0], p[0][1]) }; };
export const planters: Planter[] = [
  ...([[71, 0.4], [70, 0.4], [35, 0.38], [37, 0.42], [38, 0.36], [1, 0.4], [15, 0.4], [67, 0.34], [14, 0.34]] as const).map(([i, h]) => planter(`f${i}`, W_FENCES[i].p, h)),
  ...([[58, 0.4], [59, 0.4]] as const).map(([i, h]) => planter(`w${i}`, W_WALLS[i].p, h)),
  ...([[7, 0.4], [8, 0.4], [13, 0.44], [14, 0.44], [15, 0.46], [16, 0.46], [17, 0.46]] as const).map(([i, h]) => planter(`t${i}`, W_FOREST[i].p, h)),
  ...([[45, 0.4], [46, 0.4], [40, 0.36], [36, 0.36], [6, 0.36], [30, 0.36]] as const).map(([i, h]) => planter(`g${i}`, W_GARDENS[i].p, h)),
  planter("r0", W_ROCKS[0].p, 0.36),
  planter("n0", [[-131.2, -163.5], [-128.9, -163.1], [-128.2, -160.2], [-128.6, -156.6], [-130, -155.8], [-131.4, -157.6]], 0.4),
  planter("n1", [[-130.2, -147.6], [-128.2, -147.2], [-127.6, -144], [-128.4, -140.4], [-130.1, -140.2], [-131, -143.8]], 0.4),
  planter("n2", [[-131.6, -131.2], [-129.6, -132], [-128.6, -129.2], [-129.4, -125.8], [-131.2, -125.2], [-132.4, -128]], 0.44),
];

const near = (p: P[]) => p.some(([x, z]) => x < EAST + 1 && x > WEST && z > PATIO.north && z < SOUTH);
export const houses: { id: number; name: string; poly: Poly }[] = W_BUILDINGS.map((b, id) => ({ id, name: b.n ?? "", poly: open(b.p), l: b.l })).filter((b) => near(b.poly) && (!b.l || b.name === "River Launches") && Math.abs(area(b.poly)) > 3);
const [[ax, az], [bx, bz]] = DOCK;
export const shore: Poly[] = [open(REGION), [[ax, az], [bx, bz], [bx - 0.93, bz - 3.06], [ax - 0.93, az - 3.06]]];
export const plaza: Poly[] = [...beds.map((b) => outline(b.line)), ...water].filter((p) => p.some(([x]) => x < EAST));

export type Shut = { name: string; p: P[]; kind: "log" | "rope" | "rail" | "gate" | "bamboo" | "open"; leaves?: [P, P][] };
export const shuts: Shut[] = [
  { name: "mine", p: [[SHORE, -213.75], [-131.3, -213.6], [-131.1, -213.1]], kind: "open", leaves: [[[-139.55, -213.7], [-139.55, -211.6]], [[-130.9, -212.8], [-129.2, -214.1]]] },
  { name: "north", p: W_FENCES[17].p, kind: "log" },
  { name: "terrace", p: [...W_WALLS[30].p, [-94.7, -222.5]], kind: "log" },
  { name: "boat", p: [[SHORE, -203], [-140.02, -202.8], [-140.02, -197.2], [SHORE, -197]], kind: "open", leaves: [[[-139.58, -203.1], [-139.58, -205.2]], [[-139.58, -196.9], [-139.58, -194.9]]] },
  { name: "shore", p: [[SHORE, -214], [SHORE, -203]], kind: "rail" },
  { name: "shore", p: [[SHORE, -197], [SHORE, -92]], kind: "rail" },
  { name: "south", p: [[SHORE, -92], [-131, -92], [-122.5, -97.4]], kind: "bamboo" },
  { name: "lagoon", p: [[-122.5, -97.4], [-121.6, -95.7], [-116.4, -97]], kind: "bamboo" },
  { name: "nook", p: [[-109.1, -98.2], [-110.6, -97.4]], kind: "bamboo" },
  { name: "cruise", p: [[-87.15, -102.4], [-80.1, -103.5]], kind: "bamboo" },
  { name: "launch", p: [[-99.75, -88.82], [-98.55, -89.18]], kind: "open" },
  { name: "lagoon", p: [[-73.9, -101.5], [-73.5, -98.6], [-69, -97.4], [-58.6, -96.4], [-55.4, -101.6]], kind: "bamboo" },
  { name: "tree", p: [[-72.4, -104.7], [-65.3, -110.6]], kind: "bamboo" },
  { name: "tree", p: [[-77.4, -111.1], [-81.4, -109.3], [-81.3, -107.1], [-81.2, -105.5], [-81, -103.6], [-80.1, -103.5]], kind: "bamboo" },
  { name: "tree", p: [[-75, -115.7], [-78.2, -113.4]], kind: "bamboo" },
  { name: "tree", p: [[-72.9, -121.7], [-72.1, -124.4]], kind: "bamboo" },
  { name: "alley", p: [[-121.8, -133.3], [-117.2, -131.9]], kind: "gate" },
  { name: "yard", p: [[-85.79, -202.7], [-83.4, -197.57]], kind: "gate" },
  { name: "garden", p: W_WALLS[1].p, kind: "log" },
  { name: "garden", p: W_FENCES[39].p, kind: "rope" },
  { name: "garden", p: W_WALLS[11].p, kind: "rope" },
  { name: "stream", p: [...W_WALLS[0].p, [-66.27, -184.62]], kind: "log" },
];
