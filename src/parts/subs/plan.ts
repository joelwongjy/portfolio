import { WATER_LEVEL } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import { Line, smooth } from "../track/plan";

export const WL = WATER_LEVEL, DIVE = 2.6;
const A: P = [183.23, -245.12], D: P = [0.9051, -0.4253], OUT: P = [-0.4253, -0.9051];
export const quay = (s: number, w: number): P => [A[0] + D[0] * s + OUT[0] * w, A[1] + D[1] * s + OUT[1] * w];
export const LANE = 2.65, HOME = 9, SILL = 3.65;
export const QUAY_YAW = Math.atan2(D[0], D[1]);

const lane = (s: number) => quay(s, LANE);
const PTS: P[] = [
  lane(HOME), lane(6), lane(2.5), [178.2, -246.1], [171, -244.9], [162, -245.4], [153.5, -248.4], [146, -254], [141, -262], [141.2, -270.6], [146.4, -277.6], [153, -280.9], [161, -281.2], [170, -281.4],
  [179.5, -280.2], [187, -280.4], [194, -283], [201, -284.6], [208.5, -283], [217, -280.4], [225, -277.2], [229.4, -272.4], [226.6, -268.5], lane(42), lane(35), lane(28), lane(21), lane(15), lane(12),
];
export const WAY = new Line(smooth(PTS, 0.5, true), () => WL, true);
export const LONG = WAY.length;
export const MOUTH = WAY.near(181.5, -280.1), TAIL = WAY.near(217, -280.4), RISE = WAY.near(...lane(33));
const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const must = (s: number) => ease(MOUTH - 26, MOUTH - 11, s) * (1 - ease(RISE, RISE + 11, s));
export const may = (s: number) => ease(9, 20, s) * (1 - ease(RISE, RISE + 11, s));
export const caved = (s: number) => ease(MOUTH - 2, MOUTH + 7, s) * (1 - ease(TAIL - 7, TAIL + 2, s));
export const right = (s: number, off: number): P => { const p = WAY.at(s, off); return [p[0], p[2]]; };
const marks = Array.from({ length: Math.floor(LONG) }, (_, i) => WAY.flat(i));
export const apart = (x: number, z: number) => { let [d, at] = [1e9, 0]; marks.forEach((p, i) => { const g = Math.hypot(p[0] - x, p[1] - z); if (g < d) [d, at] = [g, i]; }); return { d, s: at }; };
