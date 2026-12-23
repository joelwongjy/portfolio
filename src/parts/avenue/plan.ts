import { AVENUE_WEST, T_FOREST, T_GARDENS, T_WATER } from "../../core/tomorrow-plan";
import type { P } from "../../core/plan";
import { beds, open, outline, signed, water } from "../hub/plan";
import { smooth, type Poly, type Station } from "../hub/shape";

export const WEST = AVENUE_WEST, STAGE: P = [164.6, -172], SQUARE: P = [174.5, -141];
export const RING: P = [11.7, 12.04];
export const LAGOON: Poly = open(T_WATER[4].p), POOLS: Poly[] = [T_WATER[5], T_WATER[6]].map((w) => open(w.p));
export const LAGOON_TOP = -0.9;

export type Style = "glaze" | "mint" | "kerb" | "tan";
export type Planter = { line: Station[]; poly: Poly; high: number; style: Style };
const planter = (p: P[], high: number, style: Style): Planter => { const line = signed({ p }); return { line, poly: outline(line), high, style }; };
export const EAST: P[][] = [[[177.4, -109.5], [183, -112], [188.5, -119]], [[193, -129], [195, -142], [193.6, -154]], [[192.6, -160], [191.8, -170], [193, -181], [198, -189]], [[201.5, -214], [200.8, -226], [199.5, -236]]];
const BORDER = EAST;
export const FOOT: P[] = [[70.2, -242.2], [72.7, -240.8], [75.3, -239.8], [77.6, -239.3], [81.8, -239.5], [92.5, -239.7], [98.1, -239.1], [104.3, -239.6], [118.4, -240.2], [122.1, -240.8], [124.9, -242.5], [124.6, -249.5]];
const thick = (l: P[], d: number): P[] => [...l, ...l.map((q, i): P => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0] - ((b[1] - a[1]) / m) * d, q[1] + ((b[0] - a[0]) / m) * d]; }).reverse()];
export const ARCS_AT = [0, 1, 2, 3].map((j) => (j / 4) * Math.PI * 2 + 0.4 + Math.PI / 4);
const ARCS: P[][] = [0, 1, 2, 3].map((j) => { const from = ARCS_AT[j] - 0.6, to = ARCS_AT[j] + 0.6, at = (r: number, k: number): P => { const a = from + ((to - from) * k) / 6; return [SQUARE[0] + Math.sin(a) * r, SQUARE[1] - Math.cos(a) * r]; }; return [...[0, 1, 2, 3, 4, 5, 6].map((k) => at(8.2, k)), ...[6, 5, 4, 3, 2, 1, 0].map((k) => at(5.4, k))]; });
const GARDEN: Record<number, [number, Style]> = {
  1: [0.55, "glaze"], 6: [0.45, "glaze"], 7: [0.45, "glaze"], 8: [0.5, "glaze"], 9: [0.45, "glaze"], 10: [0.45, "glaze"], 13: [0.16, "kerb"], 18: [0.16, "kerb"], 19: [0.16, "kerb"], 20: [0.62, "mint"], 22: [0.45, "glaze"],
  23: [0.5, "glaze"], 24: [0.16, "kerb"], 25: [0.82, "glaze"], 29: [0.45, "glaze"], 32: [0.5, "mint"], 33: [0.55, "glaze"], 34: [0.16, "kerb"], 36: [0.16, "kerb"], 38: [0.45, "glaze"], 39: [0.45, "glaze"], 40: [0.45, "glaze"],
};
const ring = T_GARDENS[25].p, find = (x: number) => ring.findIndex((q) => q[0] === x);
const SPLIT: Record<number, P[][]> = { 25: [
  [[146.6, -169.95], ...ring.slice(find(140.97), find(153.84) + 1), [153.9, -172.1], [146.6, -172.1]],
  [...ring.slice(0, find(152.39) + 1), [150.76, -168.55], [154.37, -168.55], ...ring.slice(find(154.81))],
] };
export const planters: Planter[] = [
  ...Object.entries(GARDEN).flatMap(([i, [h, s]]) => (SPLIT[+i] ?? [T_GARDENS[+i].p]).map((p) => planter(p, h, s))),
  ...[0, 1].map((i) => planter(T_FOREST[i].p, 0.16, "kerb")),
  ...BORDER.map((p) => planter(thick(p, 3), 0.55, "glaze")),
  ...ARCS.map((p) => planter(p, 0.5, "tan")),
  planter([...FOOT, [118, -252], [84, -252], [83.6, -248.9], [82.9, -246.1], [82.2, -245.5], [80.7, -245.1], [79, -245.3], [73.8, -247.1], [71.3, -248.2]], 0.16, "kerb"),
  planter([[153.8, -117.3], [159.4, -117.6], [159.6, -119], [154, -118.8]], 0.42, "glaze"),
  planter([[167.8, -113.5], [169.9, -111.9], [172.3, -110.9], [172.8, -112.2], [170.6, -113.2], [168.7, -114.6]], 0.42, "glaze"),
];
export const shared: Poly[] = beds.map((b) => outline(b.line)).filter((p) => p.some(([x]) => x > WEST));
export const ponds: Poly[] = water.filter((p) => p.some(([x]) => x > WEST));

export type Shut = { p: P[]; kind: "panel" | "gate" | "lattice" | "shore" | "low" | "pipe" | "queue" };
const shore = (i: number, off: number): P => { const [x, z] = LAGOON[i], m = Math.hypot(x - 165, z + 268); return [x + ((x - 165) / m) * off, z + ((z + 268) / m) * off]; };
export const LANE: P[] = [[200.6, -236.6], [203.2, -247.6], [210.5, -250.4], [218, -254.6], [230, -258.6], [240.5, -262.4], [248, -268.6], [250.4, -277], [248.6, -286], [247, -296], [242, -304.5], [234, -309.6], [222, -311.3], [208, -311.9], [201, -312], [185.4, -311.9]];
const beside = (off: number): P[] => smooth(LANE, 1, false, 2.2, 3).filter((_, i, l) => i % 2 === 0 || i === l.length - 1).map((q): P => [q.x + q.nx * off, q.z + q.nz * off]);
const inner = beside(-1.75), outer = beside(1.75);
export const shuts: Shut[] = [
  { p: [[64.6, -148.9], [66.9, -152.2]], kind: "gate" },
  { p: [[172.5, -111], [177.5, -109.6]], kind: "pipe" },
  { p: [[188.5, -119], [193, -129]], kind: "gate" },
  { p: [[193.6, -154], [192.6, -160]], kind: "panel" },
  { p: [[198, -189], [200.6, -196]], kind: "panel" }, { p: [[200.6, -196], [202, -206]], kind: "gate" }, { p: [[202, -206], [201.5, -214]], kind: "panel" },
  { p: [[199.05, -241], [198, -252.4]], kind: "panel" },
  { p: [[202.4, -236.4], ...inner.filter(([x, z]) => z < -238 && (z > -310 || x > 204)), [201.9, -313.4]], kind: "pipe" },
  { p: [[199.05, -241], ...outer.filter(([, z]) => z < -244), [185.7, -313.4]], kind: "pipe" },
  { p: [[198, -251.5], [195.5, -250.33]], kind: "shore" }, { p: [[193.9, -249.58], shore(20, 0.5), shore(19, 0.1), [180.2, -243]], kind: "shore" },
  { p: [...[16, 15, 14, 13, 12, 11].map((i) => shore(i, 0.5)), [139.4, -256.3]], kind: "shore" },
  { p: [[193.85, -313.25], [194.15, -313.25]], kind: "pipe" },
  { p: [[139.4, -256.3], [124.8, -246.5]], kind: "gate" },
  { p: [[70.9, -247.6], [53.2, -249.6]], kind: "lattice" },
  { p: FOOT, kind: "low" },
];
