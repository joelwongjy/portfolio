import type { P } from "../../core/plan";
import type { Floor, Lot } from "../../core/rides";
import type { Solid } from "../../core/types";
import { along, BACK, climb, COLUMNS, CORE, DOORS, EAST, EDGE_OUT, flat, FOOT, HALL, heightOn, LAST, LEGS, lip, MOUND, MOVER_DESK, PAD, POSTS, RIM, RISE, stage, STAIR, stairAt, treadAt, strip, TOP, WALK, wall, WEST } from "./plan";

const TAU = Math.PI * 2, W = RISE.from - PAD, E = RISE.to + PAD;
export const MONO_DESK = { s: -8.35, n: 2.78 };
const box = (s0: number, s1: number, n0: number, n1: number) => wall([flat(s0, n0), flat(s1, n0), flat(s1, n1), flat(s0, n1)], true);
const disc = (s: number, n: number, r: number): Solid => { const [x, z] = flat(s, n); return { x, z, r }; };
const step = (a: number, b: number, n: number) => strip(a, b, n, 1.6);

export const monoFloors = (doorsOpen: () => boolean): Floor[] => {
  const foot = { in: FOOT.inner, out: FOOT.outer }, half = 0.44, cuts = DOORS.slice(0, 4).sort((a, b) => a - b);
  const rim = (a: number, b: number) => wall(strip(a, b, (s) => lip(s) + 0.02, 2.4));
  const shut: Solid[] = cuts.flatMap((d) => rim(d - half, d + half)), edges = [WEST, ...cuts.flatMap((d) => [d - half, d + half]), EAST];
  const land = STAIR.to + 1.35, back = BACK - 0.06;
  const fixed: Solid[] = [
    ...edges.flatMap((a, i) => (i % 2 ? [] : rim(a, edges[i + 1]))),
    ...wall(step(WEST, STAIR.to, back)), ...wall(step(land, EAST, back)), ...wall([flat(STAIR.to, BACK), flat(STAIR.to, STAIR.inner)]),
    ...wall([flat(STAIR.to, STAIR.outer), flat(land, STAIR.outer - 0.04), flat(land, back)]),
    ...wall([flat(WEST + 0.05, lip(WEST)), flat(WEST + 0.05, BACK)]), ...wall([flat(EAST - 0.05, lip(EAST)), flat(EAST - 0.05, LAST.inner)]), ...wall([flat(EAST, LAST.outer), flat(EAST, BACK)]),
    ...[2, 4, 6, 8].map((i) => disc(-45 + i * 3.54, 3.3, 0.22)), disc(-9.85, 3.3, 0.22),
    ...box(MONO_DESK.s - 0.56, MONO_DESK.s + 0.56, MONO_DESK.n - 0.86, MONO_DESK.n - 0.36),
    ...[-46.4, -32.6, -28.8, -19.4].flatMap((s) => box(s - 0.86, s + 0.86, BACK - 0.72, BACK - 0.1)),
  ];
  const all = [...fixed, ...shut];
  return [
    { id: "monorail.foot", frame: null, y: (x, z) => heightOn(0, along(x, z)), edge: [...step(FOOT.from + 0.7, W, foot.out), ...step(W, RISE.from, RISE.inner), flat(RISE.from, foot.in), ...step(RISE.from, FOOT.from + 0.7, foot.in)],
      walls: [...wall(step(FOOT.from, W, foot.out - 0.07)), ...wall([flat(W + 0.06, foot.out), flat(W + 0.06, RISE.inner)]), ...wall([flat(W, RISE.inner + 0.06), flat(RISE.from, RISE.inner + 0.06)]), ...wall(step(RISE.from, FOOT.from, foot.in + 0.02)), disc(FOOT.from + 0.35, foot.in + 0.6, 0.06)] },
    { id: "monorail.rise", frame: null, y: (x, z) => heightOn(1, along(x, z)), edge: [...step(RISE.from - 0.06, E, RISE.inner), ...step(E, RISE.to, LAST.outer), flat(RISE.to, RISE.outer), ...step(RISE.to, RISE.from - 0.06, RISE.outer)],
      walls: [...wall(step(RISE.from, E, RISE.inner + 0.06)), ...wall([flat(E - 0.06, RISE.inner), flat(E - 0.06, LAST.outer)]), ...wall([flat(E, LAST.outer - 0.06), flat(RISE.to, LAST.outer - 0.06)]), ...wall([flat(RISE.to, LAST.inner), flat(RISE.to, RISE.outer)]), ...wall(step(RISE.to, RISE.from, RISE.outer - 0.05))] },
    { id: "monorail.last", frame: null, y: (x, z) => heightOn(2, along(x, z)), edge: [...step(RISE.to + 0.06, EAST - 0.06, LAST.outer), ...step(EAST - 0.06, RISE.to + 0.06, LAST.inner)], walls: [...wall(step(RISE.to, EAST, LAST.outer - 0.03)), ...wall(step(RISE.to, EAST, LAST.inner + 0.03))] },
    { id: "monorail.deck", frame: null, y: TOP, edge: [...strip(WEST, EAST, (s) => lip(s) - 0.08, 2.4), ...step(EAST, land, BACK), flat(land, STAIR.outer), flat(STAIR.to, STAIR.outer), flat(STAIR.to, BACK), ...step(STAIR.to, WEST, BACK)], get walls() { return doorsOpen() ? fixed : all; } },
    { id: "monorail.stair", frame: null, y: (x, z) => stairAt(along(x, z)), tread: (x, z) => treadAt(along(x, z)), edge: [...step(STAIR.from - 0.6, STAIR.to + 0.06, STAIR.inner), ...step(STAIR.to + 0.06, STAIR.from - 0.6, STAIR.outer)], walls: [...wall(step(STAIR.from, STAIR.to, STAIR.inner + 0.05)), ...wall(step(STAIR.from, STAIR.to, STAIR.outer - 0.05))] },
  ];
};

const ring = (r: number, from: number, to: number, n: number): P[] => Array.from({ length: n + 1 }, (_, i) => { const a = from + ((to - from) * i) / n; return stage(Math.sin(a) * r, Math.cos(a) * r); });
const BELT = 0.5;
export const moverFloors = (belt: () => number, spin: () => number): Floor[] => {
  const [z0, z1] = WALK.side, a0 = Math.atan2(Math.sqrt(CORE ** 2 - z0 ** 2), z0), a1 = Math.atan2(Math.sqrt(CORE ** 2 - z1 ** 2), z1), west = Math.PI * 1.5;
  const core = [...ring(CORE, west, a0, 26), stage(WALK.top, z0), stage(WALK.top, z1), ...ring(CORE, a1, west - TAU, 16)];
  const lane = (id: string, [a, b]: P, dir: number): Floor => {
    const x0 = WALK.foot - 0.8, x1 = WALK.top + 0.06;
    return { id, frame: null, y: (x) => climb(x - stage(0, 0)[0]), edge: [stage(x0, a), stage(x1, a), stage(x1, b), stage(x0, b)], walls: [...wall([stage(WALK.foot - 0.5, a), stage(WALK.top + 0.45, a)]), ...wall([stage(WALK.foot - 0.5, b), stage(WALK.top + 0.45, b)])], carry: (x) => { const u = x - stage(0, 0)[0]; return [u > WALK.foot && u < WALK.top ? dir * belt() * BELT : 0, 0]; } };
  };
  const spoke = (deg: number, r0: number, r1: number) => { const a = (deg * Math.PI) / 180; return wall([stage(Math.sin(a) * r0, Math.cos(a) * r0), stage(Math.sin(a) * r1, Math.cos(a) * r1)]); };
  const arc = (from: number, to: number, r: number) => wall(ring(r, (from * Math.PI) / 180, (to * Math.PI) / 180, 10));
  const desk = (() => { const u = [Math.sin(MOVER_DESK), Math.cos(MOVER_DESK)], q = (r: number, w: number) => stage(u[0] * r + u[1] * w, u[1] * r - u[0] * w); return wall([q(6.24, -0.56), q(6.24, 0.56), q(6.74, 0.56), q(6.74, -0.56)], true); })();
  return [
    lane("mover.up", WALK.up, 1), lane("mover.down", WALK.down, -1),
    { id: "mover.hall", frame: null, y: HALL, edge: [...ring(RIM + 0.03, west - TAU, west, 48), ...core], walls: [...wall(ring(CORE + 0.04, west, a0, 26)), ...wall(ring(CORE + 0.04, a1, west - TAU, 16)), ...wall([stage(3.5, z1), stage(WALK.top, z1)]), ...[[z0, WALK.down[0]], [WALK.down[1], WALK.up[0]], [WALK.up[1], z1]].flatMap(([a, b]) => wall([stage(WALK.top, a), stage(WALK.top, b)])), ...COLUMNS.map(([x, z]): Solid => { const [a, b] = stage(x, z); return { x: a, z: b, r: 0.22 }; }), ...arc(150, 208, 6.95), ...arc(228, 260, 6.95), ...[-20, -10, 0, 10, 20].flatMap((d) => spoke(d, 5.45, 6.35)), ...desk] },
    { id: "mover.table", frame: null, y: HALL, edge: [...ring(EDGE_OUT - 0.04, west - TAU, west, 60), ...ring(RIM, west, west - TAU, 40)], walls: wall(ring(EDGE_OUT - 0.1, west - TAU, west, 60)), carry: (x, z) => { const [cx, cz] = stage(0, 0), w = spin(); return [-(z - cz) * w, (x - cx) * w]; } },
  ];
};

export const lots: Lot[] = [
  { id: "monorail", at: [178.2, 0, -227.6], heading: 0.5, reach: 2.6, foot: [179.3, 0, -229.4] },
  { id: "monorail.stair", at: [128.6, 0, -241.6], heading: -1.3, reach: 2.6, foot: [130.6, 0, -240.2] },
  { id: "mover", at: [145.4, 0, -165.4], heading: -0.7, reach: 2.6, foot: [147.2, 0, -167.2] },
];

const post = (s: number, n: number, r: number) => disc(s, n, r);
export const solids: Solid[] = [
  ...LEGS.map((s) => post(s, 4.42, 0.45)), ...POSTS.slice(2).map((s) => post(s, 3, 0.32)), post(15.8, 3, 0.32),
  ...wall(step(FOOT.from, W, FOOT.outer + 0.05)), ...wall([flat(W, FOOT.outer), flat(W, RISE.inner)]), ...wall(step(W, -12, RISE.inner - 0.05)), ...wall([flat(-12, RISE.inner), flat(-12, FOOT.inner)]), ...wall(step(-12, FOOT.from, FOOT.inner - 0.06)), post(FOOT.from + 0.35, FOOT.inner + 0.6, 0.09),
  ...wall(step(STAIR.from, -42.5, STAIR.inner)), ...wall(step(STAIR.from, -42.5, STAIR.outer)), ...wall([flat(-42.5, STAIR.inner), flat(-42.5, STAIR.outer)]), post(STAIR.to - 0.15, STAIR.outer - 0.2, 0.2), post(STAIR.step - 0.2, STAIR.outer - 0.2, 0.16), post(STAIR.step - 0.2, STAIR.inner + 0.2, 0.16),
  { x: MOUND.x, z: MOUND.z, r: 1.95 }, post(1.1, 4, 0.06), post(EAST + 1.1, LAST.outer + 0.2, 0.12),
  ...[WALK.side[0], (WALK.down[1] + WALK.up[0]) / 2, WALK.side[1]].flatMap((z) => wall([stage(WALK.foot - 0.6, z), stage(-8.2, z)])),
];
