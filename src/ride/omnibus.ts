import type { P } from "../core/plan";
import type { Shape, V } from "../parts/orbit/kit";
import { type At, BRASS, gloss, HOLE, INK, ink as inked, IRON, lamp, LEATHER, line, range, trumpet, tufted, TYRE, WOOD } from "../parts/wheels/kit";
import { BUS } from "../parts/wheels/omnibus";

// The omnibus as the ride meets it: parked, and seen from behind for half the street. The park's own drives and is boarded, so it keeps its plain back;
// this one has its wheels outside the body, a closed underside and a proper stair and platform.
export const COACH = { front: BUS.front, rear: 1.55, x: [BUS.x, 1.03], r: [BUS.r, 0.48], w: [0.05, 0.068], half: BUS.half, wide: 1.08 };
const G = "#112e23", K = "#ddcda0", GREEN = { ...gloss(G), rough: 0.3, grime: 0.25, vary: 0.05 }, CREAM = { ...gloss(K), rough: 0.36, grime: 0.36 }, GOLD = { ...gloss("#c9a04a"), grime: 0.3 }, DARK = { ...IRON, c: "#121213", rough: 0.8, grime: 0.6 }, OAK = { ...WOOD, c: "#5f4128", grime: 0.6 };
const ink = (c: string) => ({ ...inked(c), rough: 0.3, grime: 0.25 });
const W = 0.98, DECK = 2.5, LOW = 0.6, F = 0.32, A = -1.56, B = 2.2, C = 2.86, D = 3.48, N = 9, X0 = 0.84, X1 = -0.66, Q = 0.84;
const slope = (x: number) => F + ((X0 - x) / (X0 - X1)) * (DECK - F);
const under = (x: number) => slope(x) - 0.17;
const tuck = (y: number) => W - 0.125 * Math.max(0, (1.13 - y) / 0.57) ** 1.5;      // the lower panels curve in towards the sill

/** A flat board cut to an outline (x, y), standing between z0 and z1, darker towards the road. */
const board = (s: Shape, poly: P[], z0: number, z1: number) => {
  const turn = poly.reduce((a, p, i) => { const q = poly[(i + 1) % poly.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0), ps = turn > 0 ? poly : [...poly].reverse(), n = ps.length, shade = (y: number) => Math.min(1, 0.8 + y * 0.25);
  for (const [z, back] of [[z1, false], [z0, true]] as const) s.mesh(ps.map(([x, y]): V => [x, y, z]), ps, range(n - 3, 1, n - 2).flatMap((i) => (back ? [0, i + 1, i] : [0, i, i + 1])), null, ps.map((p) => shade(p[1])));
  ps.forEach((p, i) => { const q = ps[(i + 1) % n]; s.mesh([[p[0], p[1], z1], [p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1]], [], [0, 1, 2, 0, 2, 3], null, [p, p, q, q].map((v) => shade(v[1]))); });
};
/** A raised moulding and a gold line inside it, on a face looking back (+z). */
const panel = (s: Shape, x0: number, x1: number, y0: number, y1: number, z: number, coat = GREEN, gold = true) => {
  const w = 0.024, t = 0.014, x = (x0 + x1) / 2, y = (y0 + y1) / 2, k = 0.03;
  s.coat(coat);
  for (const e of [y0, y1]) s.box(x, e, z, x1 - x0 + w, w, t * 2, 0.005);
  for (const e of [x0, x1]) s.box(e, y, z, w, y1 - y0 - w, t * 2, 0.005);
  if (gold) { s.coat(GOLD); line(s, [[x0 + k, y0 + k, z + 0.003], [x1 - k, y0 + k, z + 0.003], [x1 - k, y1 - k, z + 0.003], [x0 + k, y1 - k, z + 0.003], [x0 + k, y0 + k, z + 0.003]], 0.0035); }
};
/** A mudguard: a rolled strip over the wheel, with a beaded edge. */
const guard = (s: Shape, x: number, y: number, z: number, r: number, from: number, to: number, w: number, fine: boolean) => {
  const at = (a: number, o = 0, k = 0): V => [x + o, y + Math.sin(a) * (r + k), z - Math.cos(a) * (r + k)], as = range(fine ? 18 : 10, from, to);
  s.coat(GREEN).sheet(as, range(4, -1, 1), (a, u) => at(a, (u * w) / 2, 0.022 * (1 - u * u))); s.coat(DARK).sheet(as, range(1, -1, 1), (a, u) => at(a, (u * w) / 2, -0.006), { flip: true });
  s.coat(GREEN); for (const e of [-1, 1]) s.tube(as.map((a) => at(a, (e * w) / 2)), 0.012, fine ? 6 : 5, fine ? 18 : 10);
};
const tail = (s: Shape, x: number, y: number, z: number, k: number, n: number) => s.put(x, y, z, 0, () => {
  s.coat(BRASS).turn([[0, -0.075], [0.042, -0.07], [0.058, -0.045], [0.06, 0.02], [0.07, 0.026], [0.07, 0.038], [0.056, 0.04]].map(([a, b]): P => [a * k, b * k]), [0, 0, 0], n);
  s.coat({ c: "#7d0806", rough: 0.1, grime: 0.15, vary: 0 }).turn([[0.057, 0.03], [0.04, 0.046], [0, 0.053]].map(([a, b]): P => [a * k, b * k]), [0, 0, 0], n);
}, Math.PI / 2);

export const wheel = (s: Shape, r: number, w: number, spokes: number, paint: string, fine: boolean) => s.put(0, 0, 0, 0, () => {
  const a = r - 0.045, b = r - 0.105, n = fine ? 44 : 24;
  s.coat(TYRE).turn([[a, -w], [r - 0.014, -w], [r - 0.002, -w * 0.72], [r, -w * 0.2], [r - 0.012, -w * 0.12], [r - 0.012, w * 0.12], [r, w * 0.2], [r - 0.002, w * 0.72], [r - 0.014, w], [a, w], [a, -w]], [0, 0, 0], n);
  s.coat({ ...gloss(paint), grime: 0.5 }).turn([[b, -w * 0.8], [a + 0.004, -w * 0.86], [a + 0.004, w * 0.86], [b, w * 0.8], [b, -w * 0.8]], [0, 0, 0], n);
  for (let i = 0; i < spokes; i++) { const t = (i / spokes) * Math.PI * 2, c = Math.cos(t), k = Math.sin(t); s.tube([[c * 0.05, 0, k * 0.05], [c * (b + 0.01), 0, k * (b + 0.01)]], (f) => 0.024 - 0.008 * f, fine ? 7 : 5); }
  s.turn([[0, -0.09], [0.075, -0.085], [0.088, 0], [0.075, 0.085], [0, 0.09]], [0, 0, 0], 16);
  s.coat({ ...gloss("#d9ad55"), grime: 0.4 }).turn([[b - 0.002, w * 0.81], [b + 0.007, w * 0.83], [b + 0.016, w * 0.83]], [0, 0, 0], n);
  s.coat(IRON).turn([[0.112, 0.06], [0.112, 0.072], [0.07, 0.09]], [0, 0, 0], 16);
  s.coat(BRASS).turn([[0.056, 0.085], [0.054, 0.105], [0.04, 0.122], [0, 0.126]], [0, 0, 0], 16);
}, 0, -Math.PI / 2);

export const coach = (s: Shape, at: At, fine: boolean) => {
  const n1 = fine ? 10 : 6;
  // ---- frame, axles, springs and a pan that shuts the floor off from the road
  s.coat(DARK).box(0, 0.5, 0.15, 1.34, 0.1, 4.1);
  s.coat(IRON);
  for (const e of [-1, 1]) {
    s.box(e * 0.45, 0.43, -0.2, 0.07, 0.11, 4.7, 0.01);
    s.bar([e * 0.45, 0.43, 2.12], [e * 0.45, 0.2, 2.42], 0.07, 0.1); s.box(e * 0.45, 0.2, 2.9, 0.07, 0.09, 1.05);
    for (const [i, z] of [COACH.front, COACH.rear].entries()) for (const k of [0, 1, 2, 3]) s.tube(range(6).map((u): V => [e * (i ? 0.72 : 0.6), COACH.r[i] + 0.03 - k * 0.018 - 0.07 * Math.sin(u * Math.PI), z - (0.38 - k * 0.07) + u * (0.76 - k * 0.14)]), 0.014, 5, 8);
  }
  s.tube([[-COACH.x[0], COACH.r[0], COACH.front], [COACH.x[0], COACH.r[0], COACH.front]], 0.035, n1);
  s.tube([[-COACH.x[1], COACH.r[1], COACH.rear], [COACH.x[1], COACH.r[1], COACH.rear]], (f) => 0.045 + 0.03 * Math.exp(-(((f - 0.5) * 7) ** 2)), n1, 8);
  s.ball(0, COACH.r[1], COACH.rear, 0.15, 14);
  s.tube([[0, COACH.r[1], COACH.rear], [0, 0.42, -1.2]], 0.032, 8);
  s.tube([[0.27, 0.33, -0.2], [0.27, 0.33, 0.75]], 0.06, n1); s.tube([[0.27, 0.33, 0.75], [0.27, 0.3, 1.2], [0.3, 0.23, 2.1], [0.32, 0.14, 2.6]], 0.02, 7, 10);

  // ---- floors and seats inside
  s.coat(WOOD).box(0, LOW - 0.03, 0.85, 1.7, 0.05, 2.7);
  for (const x of range(9, -0.42, 0.42)) s.box(x, LOW, 0.85, 0.045, 0.012, 2.68);
  s.box(0, 0.73, -1.05, 1.86, 0.04, 1.06);

  for (const e of [-1, 1]) {
    // ---- side: tucked-under panels with half-round beads, a sill, lining out in gold
    const zs = [-0.54, B + 0.02], ys = range(fine ? 7 : 4, 0.55, 1.13);
    s.coat(GREEN).sheet(zs, ys, (z, y) => [e * tuck(y), y, z], { flip: e > 0, ao: (_, y) => 0.55 + 0.45 * Math.min(1, (y - 0.5) * 2) });
    for (const z of [-0.5, 0.84, 2.17]) s.tube(ys.map((y): V => [e * (tuck(y) + 0.002), y, z]), 0.013, 6, fine ? 6 : 4);
    s.box(e * 0.865, 0.545, 0.83, 0.05, 0.05, 2.76, 0.008);
    s.box(e * W, 0.86, -1.08, 0.045, 0.46, 0.94, 0.012);
    s.coat(GOLD);
    for (const [z0, z1] of [[-0.45, 0.79], [0.89, 2.12]]) { const x = (y: number) => e * (tuck(y) + 0.003), [y0, y1] = [0.64, 1.08]; line(s, [[x(y0), y0, z0], [x(0.86), 0.86, z0], [x(y1), y1, z0], [x(y1), y1, z1], [x(0.86), 0.86, z1], [x(y0), y0, z1], [x(y0), y0, z0]], 0.0038); }
    // a locker under the floor, and running boards on their irons
    s.coat(GREEN).box(e * 0.73, 0.39, 0.3, 0.3, 0.26, 1.15, 0.01);
    s.coat(BRASS); for (const z of [0, 0.6]) s.box(e * 0.883, 0.47, z, 0.012, 0.05, 0.03);
    s.coat(OAK).box(e * 0.93, 0.36, -0.83, 0.26, 0.03, 1.24, 0.006);
    s.coat(BRASS).box(e * 1.062, 0.36, -0.83, 0.008, 0.036, 1.25);
    s.coat(GREEN).box(e * 0.8, 0.45, -0.83, 0.02, 0.2, 1.24);
    s.coat(IRON); for (const z of [-1.3, -0.83, -0.36]) s.tube([[e * 0.46, 0.4, z], [e * 0.7, 0.32, z], [e * 1.04, 0.337, z]], 0.012, 5, 5);
    s.coat(CREAM);
    s.box(e * W, 1.17, 0.85, 0.055, 0.1, 2.74, 0.012);
    s.box(e * W, 2.195, 0.33, 0.05, 0.37, 3.78, 0.012);
    for (const z of [-0.5, 0.17, 0.84, 1.51, 2.17]) s.box(e * W, 1.62, z, 0.06, 0.86, 0.075, 0.012);
    for (const z of [-0.5, 0.17, 0.84, 1.51]) for (const k of [0, 1]) s.put(e * W, 2.02, z + (k ? 0.63 : 0.04), 0, () => s.sheet(range(6), [0, 1], (u, v) => { const a = (u * Math.PI) / 2, d = (1 - Math.sin(a)) * 0.13, h = -(1 - Math.cos(a)) * 0.13; return [e * 0.02, v ? 0 : h, (k ? -1 : 1) * d]; }, { flip: (e > 0) === Boolean(k) }));
    s.box(e * W, 1.62, -1.56, 0.06, 1.72, 0.07, 0.012);
    s.coat(ink(K)).print(at.route, [e * (W + 0.0275), 2.17, 0.33], 3.4, 0.2, (e * Math.PI) / 2);
    s.coat(ink(G)).print(at.fleet, [e * (W + 0.026), 0.92, -1.08], 0.42, 0.25, (e * Math.PI) / 2);
    s.print(at.crest, [e * (tuck(0.86) + 0.022), 0.86, 0.17], 0.24, 0.24, (e * Math.PI) / 2, 0.2);
    s.coat(GREEN).box(e * W, DECK + 0.17, 0.32, 0.04, 0.42, 3.8, 0.012);
    s.coat(ink(G)).print(at.side, [e * (W + 0.0215), DECK + 0.18, 0.32], 3.6, 0.355, (e * Math.PI) / 2);
    s.print(at.ad, [e * (W - 0.0215), DECK + 0.2, 0.32], 1.5, 0.21, (-e * Math.PI) / 2);
    s.coat(BRASS);
    s.box(e * (W + 0.002), 1.225, 0.85, 0.06, 0.016, 2.74);
    s.tube([[e * W, DECK + 0.95, A], [e * W, DECK + 0.95, B]], 0.018, 8);
    s.tube([[e * W, DECK + 0.67, A], [e * W, DECK + 0.67, B]], 0.011, 6);
    for (const z of range(6, A, B)) { s.tube([[e * W, DECK + 0.36, z], [e * W, DECK + 0.95, z]], 0.013, 6); s.ball(e * W, DECK + 0.95, z, 0.027, 8); }
    s.tube([[e * 1.0, 1.1, -1.5], [e * 1.03, 1.15, -1.5], [e * 1.03, 1.9, -1.5], [e * 1.0, 1.95, -1.5]], 0.012, 6, 10);
    guard(s, e * 0.87, BUS.r, BUS.front, 0.55, 0.1, 2.7, 0.24, fine);
    guard(s, e * 1.03, COACH.r[1], COACH.rear, 0.555, 0.22, 2.42, 0.21, fine);
    s.coat(IRON).tube([[e * 0.9, 0.62, 2.03], [e * 1.02, 0.6, 2.07]], 0.011, 5);
    lamp(s, [e * 0.52, 1.02, -2.62], 1.25);
    s.coat(BRASS).tube([[e * 0.52, 0.74, -2.5], [e * 0.5, 0.56, -2.5]], 0.014, 8);

    s.coat(WOOD).box(e * 0.72, 0.98, 0.85, 0.4, 0.05, 2.6, 0.012);
    s.box(e * 0.53, 0.8, 0.85, 0.03, 0.34, 2.6);
    s.coat(LEATHER);
    for (const z of range(3, 0.05, 1.68)) s.box(e * 0.73, 1.03, z, 0.38, 0.07, 0.52, 0.025);
    s.coat(BRASS).tube([[e * 0.42, 2.2, -0.4], [e * 0.42, 2.2, 2.1]], 0.014, 8);

    // ---- back of the saloon, either side of the door: a panelled dado and a window over it
    const m = (x: number) => e * x, z = B + 0.02;
    s.coat(GREEN); board(s, [[m(0.34), F], [m(0.84), F], [m(tuck(0.6)), 0.6], [m(tuck(0.8)), 0.8], [m(tuck(0.96)), 0.96], [m(W), 1.13], [m(W), 1.24], [m(0.34), 1.24]], B - 0.02, z);
    const [x0, x1] = e > 0 ? [0.41, 0.85] : [-0.85, -0.41];
    panel(s, x0, x1, 0.45, 1.04, z);
    s.coat(CREAM).box(m(0.66), 1.17, B, 0.66, 0.085, 0.075, 0.012);
    s.box(m(0.955), 1.68, B, 0.07, 0.96, 0.06, 0.012); s.box(m(0.375), 1.68, B, 0.075, 0.96, 0.07, 0.012);
    s.coat(OAK).box(m(0.665), 1.255, B, 0.51, 0.05, 0.05, 0.008); s.box(m(0.665), 2.075, B, 0.51, 0.05, 0.05, 0.008); for (const x of [0.43, 0.9]) s.box(m(x), 1.665, B, 0.04, 0.78, 0.05, 0.008);
    s.coat({ c: "#26302e", rough: 0.07, grime: 0.12, vary: 0 }).box(m(0.665), 1.665, B, 0.44, 0.78, 0.012);
    s.coat(BRASS).tube([[m(0.31), 0.95, z + 0.01], [m(0.31), 1.0, z + 0.05], [m(0.31), 1.75, z + 0.05], [m(0.31), 1.8, z + 0.01]], 0.012, 6, 10);
    s.coat(CREAM).put(m(0.34), 2.12, B, 0, () => s.sheet(range(6), [0, 1], (u, v) => { const a = (u * Math.PI) / 2, r = 0.16; return [-e * (1 - Math.sin(a)) * r, v ? 0 : -(1 - Math.cos(a)) * r, 0.02]; }, { flip: e > 0 }));
  }
  s.coat(CREAM).box(0, 2.235, B, 1.98, 0.25, 0.065, 0.014);
  s.coat(ink(K)).print(at.route, [0, 2.235, B + 0.035], 1.8, 0.115);
  s.coat(INK).print(at.rule, [-0.63, 0.75, B + 0.024], 0.34, 0.1);
  s.coat(ink(G)).print(at.crest, [0.63, 0.75, B + 0.024], 0.24, 0.24);
  s.coat(GREEN).box(0, 0.46, B + 0.005, 0.7, 0.28, 0.03);
  s.coat(BRASS).box(0, LOW, B + 0.01, 0.68, 0.016, 0.06);

  s.coat(CREAM).box(0, DECK - 0.09, 0.32, 1.98, 0.08, 3.84, 0.015);
  s.coat(WOOD);
  for (const x of range(11, -0.88, 0.88)) s.box(x, DECK - 0.02, 0.32, 0.15, 0.04, 3.78, 0.004);
  for (const z of range(3, -0.9, 1.5)) for (const e of [-1, 1]) {
    for (const k of [0, 1, 2, 3]) s.coat(WOOD).box(e * 0.63, DECK + 0.44, z - 0.14 + k * 0.1, 0.6, 0.025, 0.08, 0.006);
    for (const k of [0, 1, 2]) s.box(e * 0.63, DECK + 0.6 + k * 0.12, z + 0.24 + k * 0.025, 0.6, 0.085, 0.022, 0.006);
    s.coat(IRON);
    for (const x of [0.36, 0.9]) { s.tube([[e * x, DECK, z - 0.15], [e * x, DECK + 0.42, z - 0.12], [e * x, DECK + 0.42, z + 0.2], [e * x, DECK + 0.92, z + 0.31]], 0.013, 6, 12); s.tube([[e * x, DECK, z + 0.24], [e * x, DECK + 0.42, z + 0.14]], 0.013, 6); }
    s.coat(BRASS).ball(e * 0.36, DECK + 0.93, z + 0.31, 0.022, 10);
  }

  s.coat(GREEN).box(0, 0.98, -0.52, 1.94, 0.76, 0.045, 0.01);
  s.coat(CREAM).box(0, 2.25, -0.52, 1.94, 0.24, 0.05, 0.01);
  for (const x of [-0.94, 0, 0.94]) s.box(x, 1.75, -0.52, 0.06, 0.8, 0.05, 0.01);
  s.coat(GREEN).box(0, DECK + 0.17, A, 1.96, 0.42, 0.04, 0.012);
  s.box(0.33, DECK + 0.17, B, 1.3, 0.42, 0.04, 0.012);
  panel(s, -0.24, 0.9, DECK + 0.03, DECK + 0.32, B + 0.02, GREEN, false);
  s.coat(ink(G)).print(at.ad, [0.33, DECK + 0.175, B + 0.0235], 1.08, 0.15);
  s.coat(BRASS);
  for (const [x0, x1, z] of [[-W, W, A], [-0.3, W, B]]) for (const [y, r] of [[0.95, 0.018], [0.67, 0.011]]) s.tube([[x0, DECK + y, z], [x1, DECK + y, z]], r, 8);
  for (const x of [-0.3, 0.33]) s.tube([[x, DECK, B], [x, DECK + 0.95, B]], 0.014, 6);
  s.coat(gloss("#17181a")).box(0, DECK + 0.2, A - 0.035, 0.86, 0.24, 0.05, 0.01);
  s.coat(INK).print(at.dest, [0, DECK + 0.2, A - 0.0615], 0.8, 0.2, Math.PI);

  // ---- the platform: boards on a shut pan, skirts, a bumper, and a waist-high back
  s.coat(DARK).box(0, 0.22, (B + D) / 2, Q * 2 - 0.06, 0.12, D - B - 0.02);
  s.coat(OAK);
  for (let i = 0; i < 9; i++) s.box(-Q + 0.093 + i * 0.1867, F - 0.02, (B + D) / 2, 0.18, 0.04, D - B - 0.03, fine ? 0.004 : 0);
  s.coat(GREEN);
  for (const e of [-1, 1]) s.box(e * Q, 0.235, (B + D) / 2, 0.035, 0.17, D - B, 0.01);
  s.box(0, 0.235, D, Q * 2 + 0.035, 0.17, 0.035, 0.01);
  s.coat(GOLD); line(s, [[-Q + 0.03, 0.185, D + 0.019], [Q - 0.03, 0.185, D + 0.019], [Q - 0.03, 0.285, D + 0.019], [-Q + 0.03, 0.285, D + 0.019], [-Q + 0.03, 0.185, D + 0.019]], 0.0035);
  s.coat(BRASS).box(Q + 0.004, F + 0.002, (B + C) / 2, 0.04, 0.012, C - B); s.box(0, F, D + 0.008, Q * 2 + 0.03, 0.014, 0.03);
  s.coat(IRON).tube([[-Q - 0.06, 0.2, D - 0.16], [-Q - 0.03, 0.2, D + 0.06], [-Q + 0.12, 0.2, D + 0.085], [Q - 0.12, 0.2, D + 0.085], [Q + 0.03, 0.2, D + 0.06], [Q + 0.06, 0.2, D - 0.16]], 0.024, 8, fine ? 28 : 18);
  for (const x of [-0.45, 0.45]) s.box(x, 0.2, D + 0.04, 0.06, 0.05, 0.07);
  for (const x of [-0.68, 0.68]) tail(s, x, 0.24, D + 0.035, 0.62, fine ? 18 : 9);
  const top = 1.02, edge = (y: number) => X0 - ((y + 0.17 - F) / (DECK - F)) * (X0 - X1) + 0.02;
  s.coat(GREEN); board(s, [[-Q, F], [edge(F), F], [edge(top), top], [-Q, top]], D - 0.03, D);
  s.box(-Q, (F + top) / 2, (B + D) / 2, 0.03, top - F, D - B, 0.008);
  s.coat(CREAM).box((-Q + edge(top)) / 2, top + 0.012, D - 0.015, edge(top) + Q + 0.03, 0.035, 0.055, 0.01); s.box(-Q, top + 0.012, (B + D) / 2, 0.055, 0.035, D - B, 0.01);
  panel(s, -Q + 0.07, 0.12, F + 0.09, top - 0.07, D);
  s.coat(GREEN); for (const z of [B + 0.09, D - 0.09]) s.box(-Q - 0.018, (F + top) / 2, z, 0.014, top - F - 0.14, 0.024); for (const y of [F + 0.08, top - 0.07]) s.box(-Q - 0.018, y, (B + D) / 2, 0.014, 0.024, D - B - 0.18);
  s.coat(GOLD); { const x = -Q - 0.018, [z0, z1, y0, y1] = [B + 0.13, D - 0.13, F + 0.12, top - 0.11]; line(s, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], [x, y0, z0]], 0.0035); }
  s.coat(gloss("#141516")).box(-0.4, 0.52, D + 0.012, 0.35, 0.165, 0.016, 0.004); s.coat(INK).print(at.plate, [-0.4, 0.52, D + 0.0215], 0.32, 0.144);
  s.coat(ink(G)).print(at.fleet, [-0.4, 0.765, D + 0.004], 0.4, 0.24);
  // the corner post that carries the landing
  s.coat(GREEN).tube([[-Q, F, D - 0.02], [-Q - 0.03, DECK - 0.1, D - 0.02]], 0.026, n1);
  s.coat(BRASS).tube([[-Q - 0.01, top + 0.03, D - 0.02], [-Q - 0.024, 1.95, D - 0.02]], 0.03, n1); tail(s, -Q + 0.02, 1.2, D + 0.075, 1.05, fine ? 20 : 12); s.coat(IRON).box(-Q + 0.01, 1.2, D + 0.01, 0.03, 0.05, 0.08);
  s.coat(BRASS).tube([[Q - 0.03, F, B + 0.07], [Q - 0.03, 1.9, B + 0.07], [Q - 0.02, 2.0, B + 0.03]], 0.015, 7, 8);

  // ---- the stair: cut strings with a tread end over each bracket, risers behind, boarded underneath
  const step = (X0 - X1) / N, z0 = C + 0.02, deep = D - C - 0.05;
  for (let i = 0; i < N; i++) {
    const xr = X0 - i * step, xl = xr - step, y = F + ((i + 1) / N) * (DECK - F), last = i === N - 1;
    s.coat(OAK); if (!last) s.box((xl + xr) / 2 + 0.012, y - 0.016, z0 + deep / 2 + 0.012, step + 0.03, 0.032, deep + 0.075, fine ? 0.006 : 0);
    if (!last) s.coat(BRASS).box(xr + 0.03, y - 0.014, z0 + deep / 2 + 0.012, 0.012, 0.038, deep + 0.078);
    s.coat({ ...GREEN, ao: 0.7 }).box(xr - 0.006, y - (DECK - F) / N / 2 - 0.016, z0 + deep / 2, 0.016, (DECK - F) / N, deep);
    s.coat(GREEN);
    for (const z of [C, D - 0.026]) board(s, [[xl, Math.max(F, under(xl))], [xr, Math.max(F, under(xr))], [xr, y - 0.03], [xl, y - 0.03]], z, z + 0.028);
    if (!last) { s.coat(CREAM); board(s, [[xr - 0.01, y - 0.036], [xl + 0.045, y - 0.036], [xl + 0.047, y - 0.05], ...range(fine ? 6 : 3).map((u): P => [xr - 0.026 - 0.09 * (1 - Math.sin(u * Math.PI / 2)), y - 0.052 - 0.085 * (1 - Math.cos(u * Math.PI / 2))]), [xr - 0.024, y - 0.15], [xr - 0.01, y - 0.15]], D, D + 0.01); }
    for (const [z, k] of [[C + 0.012, 1], [D - 0.012, fine ? 2 : 1]] as const) for (let j = 0; j < k; j++) { const x = xr - step * ((j + 0.5) / k); if (!last) s.coat(IRON).tube([[x, y, z], [x, slope(x) + 0.95, z]], 0.0085, 5); }
  }
  const foot = X0 - ((0.17) / (DECK - F)) * (X0 - X1);
  s.coat(CREAM); for (const z of [C + 0.014, D - 0.012]) s.bar([foot, F + 0.01, z], [X1, under(X1), z], 0.04, 0.026);
  s.bar([foot, F + 0.03, z0 + deep / 2], [X1, under(X1) + 0.02, z0 + deep / 2], deep, 0.018);
  s.coat(BRASS);
  for (const z of [C + 0.012, D - 0.012]) s.tube([[X0 + 0.05, F + 1.06, z], [X0 - 0.04, slope(X0) + 1.02, z], [0.5, slope(0.5) + 0.97, z], [0, slope(0) + 0.96, z], [X1 + 0.12, slope(X1 + 0.12) + 0.95, z], [X1 - 0.08, DECK + 0.965, z], [-0.95, DECK + 0.95, z]], 0.017, 8, fine ? 34 : 16);
  for (const z of [C + 0.012, D - 0.012]) { s.coat(GREEN).turn([[0.03, 0], [0.034, 0.03], [0.022, 0.05], [0.02, 0.5], [0.026, 0.54], [0.019, 0.58], [0.018, 1.02], [0.03, 1.04], [0.03, 1.06]], [X0 + 0.05, F, z], fine ? 12 : 8); s.coat(BRASS).ball(X0 + 0.05, F + 1.095, z, 0.036, fine ? 12 : 8); }

  // ---- the landing, on brackets, boarded below and edged like the deck
  s.coat(WOOD).box(-0.64, DECK - 0.025, (B + C) / 2, 0.68, 0.05, C - B, 0.004); s.box(-0.815, DECK - 0.025, (C + D) / 2, 0.33, 0.05, D - C, 0.004);
  s.coat(CREAM).box(-0.64, DECK - 0.075, (B + C) / 2 + 0.01, 0.66, 0.05, C - B); s.box(-0.815, DECK - 0.075, (C + D) / 2, 0.3, 0.05, D - C);
  s.coat(GREEN).box(-0.975, DECK - 0.055, (B + D) / 2, 0.03, 0.13, D - B + 0.03, 0.008); s.box(-0.815, DECK - 0.055, D, 0.33, 0.13, 0.03, 0.008); s.box(-0.3, DECK - 0.055, (B + C) / 2, 0.03, 0.13, C - B, 0.008);
  s.coat(GOLD); line(s, [[-0.992, DECK - 0.09, B], [-0.992, DECK - 0.09, D + 0.017], [-0.66, DECK - 0.09, D + 0.017]], 0.0035);
  s.coat(IRON); for (const x of [-0.9, -0.36]) { s.tube([[x, 1.98, B + 0.04], [x, 2.12, B + 0.09], [x, 2.3, B + 0.28], [x, 2.38, B + 0.58]], 0.013, 6, 8); s.box(x, 2.17, B + 0.042, 0.035, 0.42, 0.012); }
  s.coat(BRASS);
  for (const [y, r] of [[0.95, 0.017], [0.64, 0.011], [0.33, 0.011]]) s.tube([[-W, DECK + y, B], [-W, DECK + y, D - 0.012]], r, 7);
  for (const z of [C, D - 0.012]) { s.tube([[-W, DECK - 0.03, z], [-W, DECK + 0.95, z]], 0.014, 7); s.ball(-W, DECK + 0.95, z, 0.027, 8); }
  for (const [y, r] of [[0.64, 0.011], [0.33, 0.011]]) s.tube([[-W, DECK + y, D - 0.012], [X1, DECK + y, D - 0.012]], r, 6);
  s.tube([[-0.3, DECK, C], [-0.3, DECK + 0.95, C], [-0.3, DECK + 0.95, B]], 0.014, 7, 16);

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
