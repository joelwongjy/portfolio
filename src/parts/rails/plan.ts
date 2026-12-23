import type { P } from "../../core/plan";
import { landHeight } from "../light/horizon";
import type { V } from "../moat/kit";
import { Line, smooth } from "../track/plan";

export const GAUGE = 0.914, FLOOR = 0.62, STOP_X = -19, TRACK_Z = 66.5;
const POINTS: P[] = [
  [40, 66.5], [20, 66.5], [0, 66.5], [-20, 66.5], [-38, 66.5], [-62, 63], [-92, 52], [-126, 31], [-162, 4], [-200, -34], [-240, -80], [-274, -126], [-296, -172], [-303, -230], [-302, -290], [-290, -328], [-262, -348], [-220, -352], [-185, -350],
  [-152, -352.5], [-139.8, -357.3], [-130.6, -363.2], [-123.2, -369.4], [-116, -377.5], [-109.9, -388.3], [-106.3, -397.6], [-104, -404.8], [-102, -413.3], [-94.2, -443.6],
  [-80, -462], [-50, -473], [0, -476], [60, -476], [130, -474], [190, -467], [240, -451], [270, -424], [283, -388], [286, -340], [286, -280], [284, -220], [279, -160], [268, -100], [248, -45], [215, 0], [170, 35], [125, 55], [80, 65],
];
export const LINE = new Line(smooth(POINTS, 1, true), () => 0, true);
export const LONG = LINE.length;
export const wrap = (s: number) => ((s % LONG) + LONG) % LONG;
export const span = (a: number, b: number) => wrap(b - a + LONG / 2) - LONG / 2;
export const MARK = LINE.near(STOP_X, TRACK_Z);
export const TOP = 2.5;
const N = Math.ceil(LONG / 4), away = (i: number) => Math.abs(span(MARK, (i / N) * LONG));
const LEVEL = (() => {
  let out = Array.from({ length: N }, (_, i) => { const [x, z] = LINE.flat((i / N) * LONG); return away(i) < 52 ? TOP : Math.min(9, 1.5 + landHeight(x, z) * 0.5); });
  for (let k = 0; k < 260; k++) out = out.map((v, i) => (away(i) < 52 ? TOP : (out[(i + N - 1) % N] + 2 * v + out[(i + 1) % N]) / 4));
  return out;
})();
export const level = (s: number) => { const f = (wrap(s) / LONG) * N, i = Math.floor(f) % N; return LEVEL[i] + (LEVEL[(i + 1) % N] - LEVEL[i]) * (f % 1); };
export const spot = (s: number, off = 0, up = 0): V => { const [x, , z] = LINE.at(s, off); return [x, level(s) + up, z]; };
export const slope = (s: number) => Math.atan2(level(s + 2) - level(s - 2), 4);
export { landHeight };

export const TENDER = 4.2, CARS = [10, 18.1, 26.2, 34.3], CAR_LONG = 7.6, CAB_DOOR = [1.62, 2.42] as const, CAR_DOOR = 0.5;
export const PLATFORM = { x0: -31.6, x1: 31.6, z0: 60.25, z1: TRACK_Z - 1.2, y: TOP + FLOOR };
export const STAIR = { in: 27.2, out: 30.6, z0: 53.9, z1: 60.25, steps: 19 };
export const GATES = [STOP_X + (CAB_DOOR[0] + CAB_DOOR[1]) / 2, ...CARS.map((c) => STOP_X + c)];
export const HALF_GATE = 0.48;
