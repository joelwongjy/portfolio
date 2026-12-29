import type { P } from "../../core/plan";
import type { Floor } from "../../core/rides";
import type { Solid } from "../../core/types";
import type { Shape, V } from "../orbit/kit";
import { type At, BRASS, gloss, HOLE, INK, ink, IRON, lamp, LEATHER, line, pipe, plate, range, screen, trumpet, tufted, wing, WOOD } from "./kit";

export const BUS = { base: 3.4, front: -2.05, rear: 1.35, r: 0.45, x: 0.86, half: 3.2, wide: 1.02, mid: 0.33, lock: 0.66, top: 5, pull: 0.95, eye: [-0.42, 1.88, -0.88] as V, from: 1.55, fromZ: -0.9 };
const G = "#123527", K = "#e4d5a9", GREEN = gloss(G), CREAM = gloss(K), W = 0.98, DECK = 2.5, LOW = 0.6, STEP = 0.28, A = -1.56, B = 2.2, C = 2.86, D = 3.5;
const stair = (x: number) => STEP + Math.min(1, Math.max(0, (0.85 - x) / 1.5)) * (DECK - STEP);
// worn brass a hand has dulled: thick and matt enough not to sparkle from across the street
const RAIL = { ...BRASS, rough: 0.36, grime: 0.32 };
const wall = (...p: P[]): Solid[] => p.slice(1).map((b, i) => ({ a: p[i], b }));

export const busFloors = (frame: Floor["frame"], open: () => boolean): Floor[] => [
  { id: "wheels.step", frame, edge: [[-1, B], [1, B], [1, C], [-1, C]], y: STEP, walls: [...wall([-1, C], [0.3, C]), ...wall([-1, B], [-0.34, B]), ...wall([0.34, B], [1, B])], open },
  { id: "wheels.inside", frame, edge: [[-0.9, -0.5], [0.9, -0.5], [0.9, B], [-0.9, B]], y: LOW, walls: [...wall([-0.34, B], [-0.5, B], [-0.5, -0.5], [0.5, -0.5], [0.5, B], [0.34, B])], open },
  { id: "wheels.stair", frame, edge: [[-0.97, C], [1, C], [1, D], [-0.97, D]], y: (x) => stair(x), walls: [...wall([-0.97, D], [1, D], [1, C]), ...wall([-0.3, C], [0.3, C]), ...wall([-0.97, C], [-0.97, D])], open },
  { id: "wheels.deck", frame, edge: [[-0.97, A], [0.97, A], [0.97, B], [-0.3, B], [-0.3, C], [-0.62, C], [-0.62, D], [-0.97, D]], y: DECK, walls: [...wall([-0.3, C], [-0.3, B], [0.97, B], [0.97, A], [-0.97, A], [-0.97, D], [-0.62, D]), ...wall([-0.31, -1.2], [-0.31, 1.75]), ...wall([0.31, -1.2], [0.31, 1.75])], open },
];

export const omnibus = (s: Shape, at: At) => {
  s.coat(IRON);
  for (const e of [-1, 1]) {
    s.box(e * 0.45, 0.5, 0.05, 0.07, 0.11, 5.2, 0.01);
    for (const z of [BUS.front, BUS.rear]) for (const k of [0, 1, 2, 3]) s.tube(range(6).map((u): V => [e * 0.6, 0.47 - k * 0.018 - 0.07 * Math.sin(u * Math.PI), z - (0.46 - k * 0.08) + u * (0.92 - k * 0.16)]), 0.013, 6, 10);
  }
  for (const z of [BUS.front, BUS.rear]) s.tube([[-BUS.x, BUS.r, z], [BUS.x, BUS.r, z]], 0.035, 10);

  s.coat(WOOD).box(0, LOW - 0.03, 0.85, 1.9, 0.05, 2.7);
  for (const x of range(9, -0.42, 0.42)) s.box(x, LOW, 0.85, 0.045, 0.012, 2.68);
  s.box(0, 0.73, -1.05, 1.86, 0.04, 1.06);
  s.box(0, STEP - 0.02, 2.53, 1.96, 0.04, 0.66);
  s.coat(IRON);
  for (const x of range(18, -0.9, 0.9)) s.box(x, STEP + 0.002, 2.53, 0.03, 0.008, 0.62);

  for (const e of [-1, 1]) {
    s.coat(GREEN);
    s.box(e * W, 0.83, 0.85, 0.045, 0.6, 2.72, 0.012);
    s.box(e * W, 0.86, -1.08, 0.045, 0.46, 0.94, 0.012);
    s.sheet(range(10, -0.52, 2.2), range(6), (z, v) => [e * (W + 0.024 + 0.03 * Math.sin(v * Math.PI)), 0.56 + v * 0.34, z], { flip: e > 0 });
    s.coat(CREAM);
    s.box(e * W, 1.17, 0.85, 0.055, 0.1, 2.74, 0.012);
    s.box(e * W, 2.16, 0.33, 0.05, 0.3, 3.78, 0.012);
    for (const z of [-0.5, 0.17, 0.84, 1.51, 2.17]) s.box(e * W, 1.62, z, 0.06, 0.86, 0.075, 0.012);
    for (const z of [-0.5, 0.17, 0.84, 1.51]) for (const k of [0, 1]) s.put(e * W, 2.02, z + (k ? 0.63 : 0.04), 0, () => s.sheet(range(6), [0, 1], (u, v) => { const a = (u * Math.PI) / 2, d = (1 - Math.sin(a)) * 0.13, h = -(1 - Math.cos(a)) * 0.13; return [e * 0.02, v ? 0 : h, (k ? -1 : 1) * d]; }, { flip: (e > 0) === Boolean(k) }));
    s.box(e * W, 1.62, -1.56, 0.06, 1.72, 0.07, 0.012);
    s.coat(ink(K)).print(at.route, [e * (W + 0.0275), 2.17, 0.33], 3.4, 0.2, (e * Math.PI) / 2);
    s.coat(ink(G)).print(at.fleet, [e * (W + 0.026), 0.92, -1.08], 0.42, 0.25, (e * Math.PI) / 2);
    s.print(at.crest, [e * (W + 0.0275), 0.98, 0.5], 0.2, 0.2, (e * Math.PI) / 2);
    s.coat(GREEN).box(e * W, DECK + 0.17, 0.32, 0.04, 0.42, 3.8, 0.012);
    s.coat(ink(G)).print(at.side, [e * (W + 0.0215), DECK + 0.18, 0.32], 3.6, 0.355, (e * Math.PI) / 2);
    s.print(at.ad, [e * (W - 0.0215), DECK + 0.2, 0.32], 1.5, 0.21, (-e * Math.PI) / 2);
    s.coat(BRASS);
    s.box(e * (W + 0.002), 1.225, 0.85, 0.06, 0.016, 2.74);
    s.coat(RAIL).tube([[e * W, DECK + 0.95, A], [e * W, DECK + 0.95, B]], 0.021, 12);
    s.tube([[e * W, DECK + 0.67, A], [e * W, DECK + 0.67, B]], 0.014, 10);
    for (const z of range(6, A, B)) { s.tube([[e * W, DECK + 0.36, z], [e * W, DECK + 0.95, z]], 0.016, 10); s.ball(e * W, DECK + 0.95, z, 0.03, 12); }
    if (e < 0) s.tube([[-0.96, STEP + 0.02, 2.82], [-0.96, DECK - 0.06, 2.82]], 0.019, 12); else pipe(s, [[0.96, STEP + 0.02, 2.82], [0.96, 1.95, 2.82], [0.96, 1.95, B]], 0.019, 0.1);
    s.tube([[e * 1.0, 0.95, 2.24], [e * 1.03, 1.0, 2.24], [e * 1.03, 1.7, 2.24], [e * 1.0, 1.75, 2.24]], 0.012, 8, 12);
    s.tube([[e * 1.0, 1.1, -1.5], [e * 1.03, 1.15, -1.5], [e * 1.03, 1.9, -1.5], [e * 1.0, 1.95, -1.5]], 0.012, 8, 12);
    s.coat(gloss("#c9a04a"));
    for (const [z0, z1] of [[-0.44, 0.75], [0.93, 2.12]]) line(s, [[e * 1.006, 0.94, z0], [e * 1.006, 1.1, z0], [e * 1.006, 1.1, z1], [e * 1.006, 0.94, z1], [e * 1.006, 0.94, z0]], 0.003);
    wing(s, e * 0.87, BUS.r, BUS.front, 0.55, 0.1, 2.7, 0.24, GREEN);
    wing(s, e * 0.92, BUS.r, BUS.rear, 0.55, 0.3, 2.85, 0.2, GREEN);
    s.coat(WOOD).box(e * 0.9, 0.4, -0.75, 0.24, 0.03, 1.3, 0.008);
    lamp(s, [e * 0.52, 1.02, -2.62], 1.25);
    s.coat(BRASS).tube([[e * 0.52, 0.74, -2.5], [e * 0.5, 0.56, -2.5]], 0.014, 8);

    s.coat(WOOD).box(e * 0.72, 0.98, 0.85, 0.4, 0.05, 2.6, 0.012);
    s.box(e * 0.53, 0.8, 0.85, 0.03, 0.34, 2.6);
    s.coat(LEATHER);
    for (const z of range(3, 0.05, 1.68)) s.box(e * 0.73, 1.03, z, 0.38, 0.07, 0.52, 0.025);
    s.coat(BRASS).tube([[e * 0.42, 2.2, -0.4], [e * 0.42, 2.2, 2.1]], 0.014, 8);
  }

  s.coat(CREAM).box(0, DECK - 0.09, 0.32, 1.98, 0.08, 3.84, 0.015);
  s.coat(WOOD);
  for (const x of range(11, -0.88, 0.88)) s.box(x, DECK - 0.02, 0.32, 0.15, 0.04, 3.78, 0.004);
  s.box(-0.64, DECK - 0.03, 2.53, 0.68, 0.06, 0.66, 0.006);
  s.box(-0.8, DECK - 0.03, 3.18, 0.36, 0.06, 0.66, 0.006);
  for (const z of range(3, -0.9, 1.5)) for (const e of [-1, 1]) {
    for (const k of [0, 1, 2, 3]) s.coat(WOOD).box(e * 0.63, DECK + 0.44, z - 0.14 + k * 0.1, 0.6, 0.025, 0.08, 0.006);
    for (const k of [0, 1, 2]) s.box(e * 0.63, DECK + 0.6 + k * 0.12, z + 0.24 + k * 0.025, 0.6, 0.085, 0.022, 0.006);
    s.coat(IRON);
    for (const x of [0.36, 0.9]) { s.tube([[e * x, DECK, z - 0.15], [e * x, DECK + 0.42, z - 0.12], [e * x, DECK + 0.42, z + 0.2], [e * x, DECK + 0.92, z + 0.31]], 0.013, 6, 12); s.tube([[e * x, DECK, z + 0.24], [e * x, DECK + 0.42, z + 0.14]], 0.013, 6); }
    s.coat(BRASS).ball(e * 0.36, DECK + 0.93, z + 0.31, 0.022, 10);
  }

  s.coat(GREEN);
  for (const e of [-1, 1]) s.box(e * 0.68, 1.36, B, 0.62, 1.96, 0.045, 0.01);
  s.box(0, 0.98, -0.52, 1.94, 0.76, 0.045, 0.01);
  s.coat(CREAM).box(0, 2.25, -0.52, 1.94, 0.24, 0.05, 0.01);
  s.box(0, 2.38, B, 0.76, 0.1, 0.05);
  for (const x of [-0.94, 0, 0.94]) s.box(x, 1.75, -0.52, 0.06, 0.8, 0.05, 0.01);
  s.coat(GREEN).box(0, DECK + 0.17, A, 1.96, 0.42, 0.04, 0.012);
  s.box(0.33, DECK + 0.17, B, 1.28, 0.42, 0.04, 0.012);
  s.coat(RAIL);
  for (const [x0, x1, z] of [[-W, W, A], [-0.3, W, B]]) for (const [y, r] of [[0.95, 0.021], [0.67, 0.014]]) s.tube([[x0, DECK + y, z], [x1, DECK + y, z]], r, 12);
  for (const x of [-0.3, 0.33]) s.tube([[x, DECK, B], [x, DECK + 0.95, B]], 0.017, 10);
  s.coat(gloss("#17181a")).box(0, DECK + 0.2, A - 0.035, 0.86, 0.24, 0.05, 0.01);
  s.coat(INK).print(at.dest, [0, DECK + 0.2, A - 0.0615], 0.8, 0.2, Math.PI);
  s.print(at.rule, [-0.68, 1.6, B + 0.024], 0.4, 0.116);
  s.print(at.plate, [0.62, 0.72, D + 0.03], 0.32, 0.144);

  const n = 9, tread = (i: number) => STEP + ((i + 1) / n) * (DECK - STEP), nose = (i: number) => 0.85 - (i / n) * 1.5, tall = (x: number) => stair(x) + 0.93;
  for (let i = 0; i < n; i++) {
    const x = (nose(i) + nose(i + 1)) / 2, y = tread(i), under = i ? tread(i - 1) : STEP;
    s.coat(WOOD).box(x + 0.008, y - 0.017, 3.19, 0.196, 0.034, 0.58, 0.008);
    s.coat({ ...IRON, rough: 0.8 }); for (const u of [-0.045, -0.01, 0.025]) s.box(x + u, y + 0.0015, 3.19, 0.016, 0.005, 0.46);
    s.coat(RAIL).tube([[x + 0.106, y - 0.014, 2.91], [x + 0.106, y - 0.014, 3.47]], 0.015, 10);
    s.coat(GREEN).box(nose(i) - 0.012, (y - 0.034 + under) / 2, 3.19, 0.012, y - 0.034 - under, 0.57);
  }
  // cut stringers: the steps show along the top edge, the lower edge runs straight
  const saw: P[] = [[0.93, STEP - 0.02]];
  for (let i = 0; i < n; i++) saw.push([nose(i), i ? tread(i - 1) - 0.034 : STEP - 0.02], [nose(i), tread(i) - 0.034]);
  saw.push([-0.66, DECK - 0.034], [-0.66, DECK - 0.24], [0.77, STEP - 0.02]);
  for (const z of [C + 0.03, D - 0.012]) {
    s.coat(GREEN); plate(s, saw, z - 0.013, z + 0.013);
    s.coat(gloss("#c9a04a")).bar([0.735, STEP + 0.075, z + (z > 3 ? 0.0135 : -0.0135)], [-0.645, DECK - 0.185, z + (z > 3 ? 0.0135 : -0.0135)], 0.004, 0.011);
    s.coat(GREEN); for (let i = 0; i < n; i++) s.ball(nose(i) - 0.075, tread(i) - 0.075, z + (z > 3 ? 0.012 : -0.012), 0.012, 8);
  }
  s.coat(RAIL);
  pipe(s, [[0.93, STEP - 0.02, D], [0.93, tall(0.85), D], [-0.6, DECK + 0.95, D], [-W, DECK + 0.95, D], [-W, DECK + 0.95, B]], 0.021, 0.09);
  pipe(s, [[0.45, tread(2) - 0.02, C + 0.03], [0.45, tall(0.45), C + 0.03], [-0.3, tall(-0.3), C + 0.03]], 0.021, 0.07);
  for (const [x, y, z] of [[-0.3, tall(-0.3), C + 0.03], [-W, DECK + 0.95, D]]) s.ball(x, y, z, 0.027, 14);
  for (const i of [1, 3, 5, 7]) { const x = (nose(i) + nose(i + 1)) / 2; s.tube([[x, tread(i), D], [x, tall(0.85) + ((0.93 - x) / 1.53) * (DECK + 0.95 - tall(0.85)), D]], 0.0135, 10); }
  for (const i of [4, 6]) { const x = (nose(i) + nose(i + 1)) / 2; s.tube([[x, tread(i), C + 0.03], [x, tall(x), C + 0.03]], 0.0135, 10); }
  for (const [x, y, z] of [[0.93, STEP, D], [0.45, tread(2), C + 0.03]]) s.turn([[0.042, 0], [0.042, 0.008], [0.028, 0.018], [0.022, 0.03]], [x, y, z], 14);
  s.tube([[-W, DECK + 0.5, B], [-W, DECK + 0.5, D]], 0.014, 10);
  for (const z of [C, D]) s.tube([[-W, DECK - 0.03, z], [-W, DECK + 0.95, z]], 0.017, 10);
  pipe(s, [[-0.3, DECK, C], [-0.3, DECK + 0.95, C], [-0.3, DECK + 0.95, B]], 0.018, 0.08);
  s.coat(IRON).tube([[-0.95, STEP, D], [-0.95, DECK, D]], 0.025, 10);
  s.box(0, STEP - 0.03, 3.18, 1.99, 0.04, 0.68, 0.008); s.turn([[0.05, 0], [0.05, 0.008], [0.034, 0.02], [0.026, 0.035]], [-0.95, STEP - 0.01, D], 14);

  const hood = (z: number, k: number) => range(16, 0, Math.PI).map((a): V => [Math.cos(a) * 0.42 * k * (0.86 + 0.14 * Math.min(1, Math.abs(Math.sin(a)) * 3)), 0.8 + Math.sin(a) ** 0.55 * 0.48 * k, z]);
  const [h0, h1] = [hood(-2.64, 0.94), hood(-1.62, 1.06)], us = range(16, 0, 16);
  s.coat(GREEN).sheet(us, [0, 1], (u, v) => (v ? h1 : h0)[u]);
  for (const e of [-1, 1]) { s.coat(GREEN).box(e * 0.39, 0.7, -2.13, 0.05, 0.24, 1.02, 0.01); s.coat(HOLE); for (const z of range(11, -2.5, -1.78)) s.box(e * 0.414, 0.95, z, 0.01, 0.17, 0.022); }
  s.coat(BRASS);
  for (const h of [h0, h1]) s.tube(h, 0.015, 8, 28);
  s.tube([[0, 1.255, -2.64], [0, 1.315, -1.62]], 0.01, 8);
  const mask = (u: number, k: number): P => [h0[u][0] * k, 0.8 + (h0[u][1] - 0.8) * k];
  s.sheet(us, [0, 1], (u, v) => [...mask(u, 1.05 - 0.18 * v), -2.71] as V);
  s.sheet(us, [0, 1], (u, v) => [...mask(u, 1.05), -2.71 + v * 0.08] as V, { flip: true });
  s.box(0, 0.72, -2.675, 0.84, 0.18, 0.07, 0.014);
  s.turn([[0.05, 0], [0.05, 0.035], [0.06, 0.04], [0.06, 0.058], [0.025, 0.08], [0, 0.083]], [0, 1.27, -2.67], 18);
  s.coat(HOLE).box(0, 0.94, -2.68, 0.7, 0.32, 0.03);
  s.box(0, 1.02, -2.68, 0.5, 0.34, 0.03);
  s.coat({ ...BRASS, rough: 0.4, grime: 0.5 });
  for (const x of range(26, -0.33, 0.33)) s.box(x, 0.99, -2.698, 0.006, 0.42 - Math.max(0, Math.abs(x) - 0.22) * 1.2, 0.006);
  s.coat(ink(G)).print(at.crest, [0, 0.72, -2.716], 0.12, 0.12, Math.PI);
  s.coat(IRON).box(0, 0.5, -2.78, 1.7, 0.09, 0.05, 0.015);

  s.coat(WOOD).box(0, 1.08, -1.58, 1.92, 0.72, 0.04, 0.012);
  s.coat(BRASS);
  s.tube([[-0.95, 1.45, -1.58], [0.95, 1.45, -1.58]], 0.014, 8);
  s.tube([[0, 1.45, -1.58], [0, 2.0, -1.58]], 0.011, 8);
  s.tube([[-0.95, 2.0, -1.58], [0.95, 2.0, -1.58]], 0.012, 8);
  s.put(0.08, 1.28, -1.56, 0, () => s.turn([[0.076, 0], [0.076, 0.02], [0.066, 0.028], [0.064, 0.018]], [0, 0, 0], 28), Math.PI / 2);
  s.coat(INK).put(0.08, 1.28, -1.558, 0, () => s.disc(at.gauge, 0.067, 0.014, 28), Math.PI / 2);
  s.print(at.quadrant, [0.08, 1.1, -1.558], 0.14, 0.086);
  s.coat(BRASS).tube([[BUS.eye[0], 1.41, -1.4], [BUS.eye[0], 1.1, -1.62]], 0.02, 12);
  s.box(BUS.eye[0] + 0.29, 0.765, BUS.eye[2] - 0.36, 0.08, 0.03, 0.22, 0.006);
  trumpet(s, [-0.82, 1.42, -1.44]);
  s.tube([[-0.82, 1.42, -1.44], [-0.8, 1.3, -1.55], [-0.8, 1.2, -1.57]], 0.009, 8);
  s.coat(WOOD).box(0, 0.92, -0.74, 1.8, 0.36, 0.4, 0.01);
  s.coat(LEATHER).box(0, 1.1, -0.77, 1.78, 0.08, 0.44, 0.03);
  tufted(s, 0, 1.4, -0.57, 1.76, 0.44, 0.06, Math.PI, 10, 3);
};

export const panes = (s: Shape) => {
  s.coat({ c: "#ffffff" });
  for (const e of [-1, 1]) for (const z of [-0.165, 0.505, 1.175, 1.84]) screen(s, e * W, 1.62, z, 0.6, 0.8, (e * Math.PI) / 2);
  screen(s, 0, 1.72, -1.58, 1.88, 0.54);
  screen(s, 0, 1.75, -0.52, 1.86, 0.78);
};
