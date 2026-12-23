import type { P } from "../../core/plan";
import type { Floor, Lot } from "../../core/rides";
import type { Solid } from "../../core/types";
import { BACK, DESK, EAST, EDGE, GATE, GATES, LEVEL, local, MOUTH, PATH, place, POSTS, RAIL, SIGN, slope, STREET, WEST } from "./plan";

const run = (pts: P[], closed = false): Solid[] => { const p = pts.map(([x, z]) => place(x, z)); return p.flatMap((a, i): Solid[] => (i + 1 < p.length ? [{ a, b: p[i + 1] }] : closed ? [{ a, b: p[0] }] : [])); };
const dot = (x: number, z: number, r: number): Solid => { const [a, b] = place(x, z); return { x: a, z: b, r }; };
const cuts = [WEST, ...GATES.flatMap((g) => [g - GATE, g + GATE]), EAST];
const [dx, dz] = DESK;
const fixed: Solid[] = [
  ...run([[WEST, EDGE - 0.05], [EAST, EDGE - 0.05], [EAST, BACK + 0.08], [WEST, BACK + 0.08]]), ...run([[WEST, EDGE], [WEST, MOUTH]]),
  ...cuts.flatMap((a, i) => (i % 2 ? [] : run([[a, RAIL], [cuts[i + 1], RAIL]]))),
  ...POSTS.flatMap((x) => [dot(x, RAIL - 0.12, 0.12)]),
  ...run([[dx - 0.56, dz + 0.36], [dx + 0.56, dz + 0.36], [dx + 0.56, dz + 0.86], [dx - 0.56, dz + 0.86]], true),
  ...run([[17.2, BACK], [17.2, BACK + 0.62], [20.6, BACK + 0.62], [20.6, BACK]]),
];
const gates = GATES.flatMap((g) => run([[g - GATE, RAIL], [g + GATE, RAIL]]));
export const floors = (open: () => boolean): Floor[] => [
  { id: "sled.path", frame: null, y: (x, z) => slope(local(x, z)[0]), edge: PATH.map(([x, z]) => place(x, z)), walls: [...run(PATH.slice(1, 3)), ...run(PATH.slice(3, 5))] },
  { id: "sled.platform", frame: null, y: LEVEL, edge: ([[WEST, EDGE], [EAST, EDGE], [EAST, BACK], [WEST, BACK]] as P[]).map(([x, z]) => place(x, z)), get walls() { return open() ? fixed : [...fixed, ...gates]; } },
];
export const lots: Lot[] = [{ id: "sled", at: [72.4, STREET, -315.4], heading: -1.5, reach: 2.6, foot: [74.3, STREET, -314.7] }];
export const solids: Solid[] = [{ a: [75.62, -312.8], b: [75.8, -316.4] }, ...run([[WEST, EDGE], [EAST, EDGE], [EAST, BACK], [WEST, BACK]], true), ...run([[SIGN[0], SIGN[1] - 0.68], [SIGN[0], SIGN[1] + 0.68]])];
