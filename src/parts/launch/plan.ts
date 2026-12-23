import type { Floor, Gate, Lot, V3 } from "../../core/rides";
import type { Solid } from "../../core/types";
import { LOW, SHIFT } from "./path";

export { LOW, SHIFT };

export const G: [number, number] = [163.28, -115.81], TURN = (-22.45 * Math.PI) / 180;
const [C, K] = [Math.cos(TURN), -Math.sin(TURN)];
type P = [number, number];
export const W = (x: number, z: number): P => [G[0] + x * C - z * K, G[1] + x * K + z * C];
export const L = (x: number, z: number): P => { const [a, b] = [x - G[0], z - G[1]]; return [a * C + b * K, b * C - a * K]; };
export const W3 = (x: number, y: number, z: number): V3 => { const [a, b] = W(x, z); return [a, y, b]; };

export const HIGH = 2.2, DECK = 6.25, OVER = -1, MID = 3.05, FOOT = LOW + HIGH;
export const HALL = { half: 2.6, from: -0.9, bend: 9.7, to: 12.4, top: 3.5 };
export const LEG = { to: 14.9, wide: 17.5, south: 20.4, up: 19 };
export const PORT = { x0: 7, x1: 9.6, z0: 36.6, z1: 40, z2: 42.4 };
export const LANE = { x0: -12, x1: -9.4, z0: 45.5, z1: 47.8 };
export const ROOF = { a: 24, b: 25.6, c: 27.2, west: -2 };
export const ROOM = { x0: -13.5, x1: 14, z0: 20.4, z1: 37, eave: 5.2, top: 7.9 };
export const WALK = { z1: 22.75, x0: -12.4, turn: -9.8 };
export const RAMP = { z0: 22.95, z1: 25.1, x0: -9.8, x1: 9 };
export const EDGE = { load: 29.92, exit: 32.08 };
export const ROWS = [3.2, 2.1, 1.0, -0.75, -1.85, -2.95];
export const DESK = { x: 7.2, z: 28.5 };
export const STAIR = { x0: -13.4, x1: -8.2, z0: 34.5, z1: 36.6 };
export const WAY = { x0: -17.5, x1: -15.1, up: 15.6, top: 13.4 };
export const ARCH: P[] = [[-12.07, 6.63], [-16.4, 9.47]];
export const DOOR: P = [(ARCH[0][0] + ARCH[1][0]) / 2, (ARCH[0][1] + ARCH[1][1]) / 2];

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const bank = (v: number, ...p: P[]) => { for (let i = 1; i < p.length; i++) if (v <= p[i][0]) return p[i - 1][1] + (p[i][1] - p[i - 1][1]) * clamp((v - p[i - 1][0]) / (p[i][0] - p[i - 1][0])); return p[p.length - 1][1]; };
export const legOne = (x: number) => bank(x, [4.6, 0], [11.4, MID], [99, MID]);
export const legTwo = (z: number) => bank(z, [HALL.to, MID], [LEG.up, DECK], [99, DECK]);
export const laneOne = (x: number) => bank(x, [LANE.x1, 2.55], [-1.6, 3.15], [4.4, DECK], [99, DECK]);
export const laneTurn = (z: number) => bank(z, [PORT.z2, 2.55], [LANE.z0, 2.2], [99, 2.2]);
export const laneTwo = (x: number) => bank(x, [LANE.x1, 2.2], [0, 1.45], [4.4, -0.75], [LEG.to, FOOT], [99, FOOT]);
export const rampAt = (x: number) => HIGH * (1 - clamp((x - RAMP.x0) / (RAMP.x1 - RAMP.x0)));
export const stairOver = (x: number) => (OVER - LOW) * clamp((STAIR.x1 - x) / (STAIR.x1 - STAIR.x0));
export const stairUp = (z: number) => OVER * clamp((z - WAY.top) / (WAY.up - WAY.top));

const wall = (...p: P[]): Solid[] => p.slice(1).map((q, i) => ({ a: W(...p[i]), b: W(...q) }));
const edge = (...p: P[]) => p.map((q) => W(...q));
const wallB = (...p: P[]) => wall(...p.map(([x, z]): P => [x, z + SHIFT])), edgeB = (...p: P[]) => edge(...p.map(([x, z]): P => [x, z + SHIFT]));
const by = (f: (v: number) => number, axis: 0 | 1) => (x: number, z: number) => f(L(x, z)[axis]);

export const floors = (o: { gates: () => boolean; door: () => boolean; closed: () => Solid[] }): Floor[] => {
  const h = HALL.half, e = 0.05, R = ROOF, posts = [3.75, 2.65, 1.55, 0.13, -1.3, -2.4, -3.5];
  const rim = EDGE.load - 0.62, load: Solid[] = [
    ...wallB([ROOM.x0, RAMP.z1 + 0.05], [RAMP.x1 + 0.1, RAMP.z1 + 0.05]), ...wallB([ROOM.x0, RAMP.z1], [ROOM.x0, EDGE.exit]), ...wallB([ROOM.x1, WALK.z1], [ROOM.x1, EDGE.exit]), ...wallB([RAMP.x1, WALK.z1 + 0.1], [ROOM.x1, WALK.z1 + 0.1]),
    ...wallB([ROOM.x0, rim], [posts[6], rim]), ...wallB([posts[0], rim], [ROOM.x1, rim]), ...posts.flatMap((x) => wallB([x, rim - 0.1], [x, EDGE.load])), ...wallB([posts[6], rim], [posts[6], EDGE.load], [posts[0], EDGE.load], [posts[0], rim]),
    ...wallB([DESK.x - 0.6, DESK.z - 0.02], [DESK.x + 0.6, DESK.z - 0.02], [DESK.x + 0.6, DESK.z + 0.5], [DESK.x - 0.6, DESK.z + 0.5], [DESK.x - 0.6, DESK.z - 0.02]),
    ...wallB([ROOM.x0, 26.8], [-5.2, 26.8], [-5.2, EDGE.load]),
  ], shut = wallB([posts[6], rim], [posts[0], rim]), all = [...load, ...shut];
  const foot: Solid[] = [...wallB([ROOM.x0, 32.4], [-8.5, 32.4], [-8.5, 34.5]), ...wallB([ROOM.x0, EDGE.exit + 0.25], [ROOM.x1, EDGE.exit + 0.25]), ...wallB([ROOM.x1, EDGE.exit], [ROOM.x1, ROOM.z1], [STAIR.x1, ROOM.z1 - 0.1]), ...wallB([STAIR.x1, STAIR.z0 - 0.05], [ROOM.x0, STAIR.z0 - 0.05]), ...wallB([ROOM.x0, EDGE.exit], [ROOM.x0, STAIR.z0])];
  return [
    { id: "launch.hall", frame: null, y: 0, edge: edge([-h, -3.1], [h, -3.1], [h, HALL.bend], [3.06, HALL.bend], [3.06, HALL.to], [-h, HALL.to]), walls: [...wall([-h - 0.3, -2.5], [-h, -0.8], [-h, HALL.to], [3.1, HALL.to]), ...wall([h + 0.3, -2.5], [h, -0.8], [h, HALL.bend], [3.1, HALL.bend])] },
    { id: "launch.one", frame: null, y: by(legOne, 0), edge: edge([3, HALL.bend], [LEG.to + e, HALL.bend], [LEG.to + e, HALL.to], [3, HALL.to]), walls: [...wall([2.6, HALL.bend], [LEG.to + 0.3, HALL.bend]), ...wall([2.6, HALL.to], [LEG.to, HALL.to])] },
    { id: "launch.bend", frame: null, y: MID, edge: edge([LEG.to, HALL.bend], [LEG.wide, HALL.bend], [LEG.wide, HALL.to + e], [LEG.to, HALL.to + e]), walls: [...wall([LEG.to - 0.3, HALL.bend], [LEG.wide, HALL.bend], [LEG.wide, HALL.to + 0.3]), ...wall([LEG.to, HALL.to], [LEG.to, HALL.to + 0.3])] },
    { id: "launch.two", frame: null, y: by(legTwo, 1), edge: edge([LEG.to, HALL.to], [LEG.wide, HALL.to], [LEG.wide, LEG.up + e], [LEG.to, LEG.up + e]), walls: [...wall([LEG.wide, HALL.to - 0.3], [LEG.wide, LEG.up + 0.3]), ...wall([LEG.to, HALL.to], [LEG.to, LEG.up])] },
    { id: "launch.roof", frame: null, y: DECK, edge: edge([LEG.to, LEG.up], [LEG.wide, LEG.up], [LEG.wide, R.b], [PORT.x1, R.b], [PORT.x1, PORT.z0 + e], [PORT.x0, PORT.z0 + e], [PORT.x0, R.c], [R.west, R.c], [R.west, R.a], [LEG.to, R.a]), walls: [...wall([LEG.wide, LEG.up - 0.3], [LEG.wide, R.b], [0.2, R.b]), ...wall([PORT.x1, R.b], [PORT.x1, PORT.z0 + 0.3]), ...wall([LEG.to, LEG.up - 0.3], [LEG.to, R.a], [R.west, R.a], [R.west, R.c], [PORT.x0, R.c], [PORT.x0, PORT.z0 + 0.3])] },
    { id: "launch.port", frame: null, y: by(laneOne, 0), edge: edge([PORT.x1, PORT.z0], [PORT.x1, PORT.z2], [LANE.x1 - e, PORT.z2], [LANE.x1 - e, PORT.z1], [PORT.x0, PORT.z1], [PORT.x0, PORT.z0]), walls: [...wall([PORT.x1, PORT.z0 - 0.3], [PORT.x1, PORT.z2], [LANE.x1, PORT.z2]), ...wall([PORT.x0, PORT.z0 - 0.3], [PORT.x0, PORT.z1], [LANE.x1, PORT.z1])] },
    { id: "launch.turn", frame: null, y: by(laneTurn, 1), edge: edge([LANE.x0, PORT.z1], [LANE.x1, PORT.z1], [LANE.x1, LANE.z1], [LANE.x0, LANE.z1]), walls: [...wall([LANE.x1 + 0.3, PORT.z1], [LANE.x0, PORT.z1], [LANE.x0, LANE.z1], [LANE.x1 + 0.3, LANE.z1]), ...wall([LANE.x1, PORT.z2], [LANE.x1, LANE.z0])] },
    { id: "launch.lane", frame: null, y: by(laneTwo, 0), edge: edge([LANE.x1 - e, LANE.z0], [LEG.wide, LANE.z0], [LEG.wide, 48.05], [LEG.to, 48.05], [LEG.to, LANE.z1], [LANE.x1 - e, LANE.z1]), walls: [...wall([LANE.x1 - 0.3, LANE.z0], [LEG.wide, LANE.z0], [LEG.wide, 48.3]), ...wall([LANE.x1 - 0.3, LANE.z1], [LEG.to, LANE.z1], [LEG.to, 48.3])] },
    { id: "launch.balcony", frame: null, y: LOW + HIGH, edge: edgeB([LEG.wide, LEG.south], [LEG.wide, WALK.z1], [RAMP.x0 + e, WALK.z1], [RAMP.x0 + e, RAMP.z1], [WALK.x0, RAMP.z1], [WALK.x0, LEG.south]), walls: [...wallB([LEG.wide, LEG.south - 0.3], [LEG.wide, WALK.z1], [RAMP.x0, WALK.z1], [RAMP.x0, RAMP.z0]), ...wallB([RAMP.x0 + 0.3, RAMP.z1], [WALK.x0, RAMP.z1], [WALK.x0, LEG.south], [LEG.to, LEG.south], [LEG.to, LEG.south - 0.3])] },
    { id: "launch.ramp", frame: null, y: by((x) => LOW + rampAt(x), 0), edge: edgeB([RAMP.x0, RAMP.z0], [RAMP.x1 + e, RAMP.z0], [RAMP.x1 + e, RAMP.z1], [RAMP.x0, RAMP.z1]), walls: [...wallB([RAMP.x0 - 0.3, RAMP.z0], [RAMP.x1 + 0.3, RAMP.z0]), ...wallB([RAMP.x0 - 0.3, RAMP.z1], [RAMP.x1, RAMP.z1])] },
    { id: "launch.load", frame: null, y: LOW, edge: edgeB([ROOM.x0, RAMP.z1], [RAMP.x1, RAMP.z1], [RAMP.x1, WALK.z1], [ROOM.x1, WALK.z1], [ROOM.x1, EDGE.load], [ROOM.x0, EDGE.load]), get walls() { return [...(o.gates() ? load : all), ...o.closed()]; } },
    { id: "launch.exit", frame: null, y: LOW, edge: edgeB([ROOM.x0, EDGE.exit], [ROOM.x1, EDGE.exit], [ROOM.x1, ROOM.z1], [STAIR.x1 - e, ROOM.z1], [STAIR.x1 - e, STAIR.z0], [ROOM.x0, STAIR.z0]), walls: foot },
    { id: "launch.down", frame: null, y: by((x) => LOW + stairOver(x), 0), edge: edgeB([STAIR.x0 - e, STAIR.z0], [STAIR.x1, STAIR.z0], [STAIR.x1, STAIR.z1], [STAIR.x0 - e, STAIR.z1]), walls: [...wallB([STAIR.x0 - 0.3, STAIR.z0], [STAIR.x1, STAIR.z0]), ...wallB([STAIR.x0 - 0.3, STAIR.z1], [STAIR.x1 + 0.1, STAIR.z1])] },
    { id: "launch.under", frame: null, y: OVER, edge: edge([WAY.x0, WAY.up - e], [WAY.x1, WAY.up - e], [WAY.x1, STAIR.z0 + SHIFT], [STAIR.x0, STAIR.z0 + SHIFT], [STAIR.x0, STAIR.z1 + SHIFT], [WAY.x0, STAIR.z1 + SHIFT]), walls: [...wall([WAY.x0, WAY.up - 0.3], [WAY.x0, STAIR.z1 + SHIFT], [STAIR.x0 + 0.3, STAIR.z1 + SHIFT]), ...wall([WAY.x1, WAY.up - 0.3], [WAY.x1, STAIR.z0 + SHIFT], [STAIR.x0 + 0.3, STAIR.z0 + SHIFT])] },
    { id: "launch.up", frame: null, y: by(stairUp, 1), edge: edge([WAY.x0, WAY.top], [WAY.x1, WAY.top], [WAY.x1, WAY.up], [WAY.x0, WAY.up]), walls: [...wall([WAY.x0, WAY.top - 0.3], [WAY.x0, WAY.up + 0.3]), ...wall([WAY.x1, WAY.top - 0.3], [WAY.x1, WAY.up + 0.3])] },
    { id: "launch.way", frame: null, y: 0, edge: edge([WAY.x0, WAY.top + e], [WAY.x1, WAY.top + e], [-12.07, 10.6], ...OUT, [WAY.x0, 11.2]), get walls() { return o.door() ? out : [...out, ...bolt]; } },
  ];
};
const inward: P = [0.545, 0.839], along: P = [0.839, -0.545], off = (a: number, d: number): P => [DOOR[0] + along[0] * a + inward[0] * d, DOOR[1] + along[1] * a + inward[1] * d];
const OUT: P[] = [off(2.55, 0), off(1.25, 0), off(1.25, -2.4), off(-1.25, -2.4), off(-1.25, 0), off(-2.55, 0)];
const out: Solid[] = [...wall([WAY.x0, WAY.top + 0.3], [WAY.x0, 11.2], off(-2.55, 0), off(-1.25, 0), off(-1.25, -2.4)), ...wall([WAY.x1, WAY.top + 0.3], [WAY.x1, WAY.top], [-12.07, 10.6], off(2.55, 0), off(1.25, 0), off(1.25, -2.4))];
const bolt = wall(off(-1.3, 0), off(1.3, 0));
export const doorway = off;
export const lots: Lot[] = [{ id: "launch", at: W3(4.4, 0, -5.4), heading: TURN * -1 + Math.PI, reach: 2.8, foot: W3(2.2, 0, -4.4) }];
export const gates: Gate[] = [];
