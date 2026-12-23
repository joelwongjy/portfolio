import type * as T from "three";

import type { P } from "../../core/plan";
import type { Floor } from "../../core/rides";
import type { Solid } from "../../core/types";
import { DOCK } from "./land";
import { back, block, CABINS, chain, D, GATE, half, HOUSE, outline, ringOf, ROOM, side, STACK, STAIRS, WIDE } from "./shape";

const span = (a: number, b: number): [number, number] => [Math.min(a, b), Math.max(a, b)];
const well = (i: number, out: number): Solid[] => { const { from, to } = STAIRS[i], w = WIDE + out; return [...chain([[-w, from], [-w, to]]), ...chain([[w, from], [w, to]])]; };
export const makeFloors = (frame: T.Object3D, docked: () => boolean): Floor[] => {
  const stack: Solid[] = [-1, 1].map((e) => ({ x: e * STACK.x, z: STACK.z, r: 0.42 }));
  const rail = (d: number): Solid[] => chain(ringOf(d, 0.12), true);
  const gated = (() => { const s = side(0, 0.12), port = s.map(([x, z]): P => [-x, z]), x = half(0, GATE.z0) - 0.12; return [...chain([...port.filter(([, z]) => z < GATE.z0 - 0.02), [-x, GATE.z0]]), ...chain([[-x, GATE.z1], ...port.filter(([, z]) => z > GATE.z1 + 0.1), ...[...s].reverse(), port[0]])]; })();
  const under = (i: number): Solid[] => { const { from, to } = STAIRS[i]; return [...well(i, 0), ...chain([[-WIDE, to], [WIDE, to]]), ...chain([[-WIDE, from + (to - from) * 0.45], [WIDE, from + (to - from) * 0.45]])]; };
  const over = (i: number): Solid[] => { const { from } = STAIRS[i]; return [...well(i, 0.02), ...chain([[-WIDE, from], [WIDE, from]])]; };
  const cargo: Solid[] = [-1, 1].map((e) => ({ x: e * 2.3, z: -6.75, r: 0.75 }));
  const main = [...stack, ...block(CABINS[0].x, CABINS[0].z0, CABINS[0].z1), ...under(0), ...cargo], open = [...gated, ...main], shut = [...rail(0), ...main];
  const { x, z0, z1, door } = ROOM, room = [...chain([[-door, z1], [-x, z1], [-x, z0], [x, z0], [x, z1], [door, z1]])];
  const stair = (i: number): Floor => { const { from, to, y0, y1 } = STAIRS[i], [a, b] = span(from, to), w = WIDE; return { id: `river.stair${i + 1}`, frame, edge: [[-w, a - 0.04], [w, a - 0.04], [w, b + 0.04], [-w, b + 0.04]], y: (_, z) => y0 + (y1 - y0) * Math.min(1, Math.max(0, (z - from) / (to - from))), walls: well(i, -0.02), open: docked }; };
  return [
    { id: "river.main", frame, edge: outline(0), y: D[0], get walls() { return docked() ? open : shut; }, open: docked },
    stair(0),
    { id: "river.promenade", frame, edge: outline(1), y: D[1], walls: [...rail(1), ...stack, ...block(CABINS[1].x, CABINS[1].z0, CABINS[1].z1), ...over(0), ...under(1)], open: docked },
    stair(1),
    { id: "river.texas", frame, edge: outline(2), y: D[2], walls: [...rail(2), ...stack, ...block(CABINS[2].x, CABINS[2].z0, CABINS[2].z1), ...over(1), ...room], open: docked },
    { id: "river.house", frame, edge: [[-x, z0], [x, z0], [x, z1 + 0.05], [-x, z1 + 0.05]], y: HOUSE, walls: [...room, ...chain([[-0.95, -9.2], [1.1, -9.2]]), { x: -1.2, z: z1 - 0.28, r: 0.32 }], open: docked },
    { id: "river.dock", frame: null, edge: [[DOCK.x0, DOCK.z0], [DOCK.x1 + 0.8, DOCK.z0], [DOCK.x1 + 0.8, DOCK.z1], [DOCK.x0, DOCK.z1]], y: 0.12, get walls() { return docked() ? quay : closed; } },
  ];
};
const quay: Solid[] = [], closed: Solid[] = [];
export const wharf = (walls: Solid[]) => { quay.push(...walls.filter((w) => "r" in w || w.a[0] < DOCK.x1 + 0.1)); closed.push(...quay, { a: [DOCK.x0 + 0.28, -187.1], b: [DOCK.x0 + 0.28, -185.3] }); };
void back;
