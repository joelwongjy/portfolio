import type { P } from "../../core/plan";
import type { Solid } from "../../core/types";
import type { V } from "../moat/kit";
import { BEAM, STAGE, STATION } from "../track/plan";

export const TOP = 6.31;
const EDGE: P[] = [[128, -234.15], [132, -234.52], [140.2, -235.22], [149.4, -235.81], [157, -236.38], [164.6, -236.92], [172.9, -237.88]];
export const at = (s: number, n: number, y: number): V => { const [x, , z] = BEAM.at(STATION + s, -n); return [x, y, z]; };
export const flat = (s: number, n: number): P => { const [x, , z] = at(s, n, 0); return [x, z]; };
export const yaw = (s: number) => BEAM.yaw(STATION + s);
const rim = EDGE.map(([x, z]) => { const s = BEAM.near(x, z), p = BEAM.at(s); return [s - STATION, Math.hypot(x - p[0], z - p[2])] as P; });
export const lip = (s: number) => {
  let i = 1;
  while (i < rim.length - 1 && rim[i][0] < s) i++;
  const [a, b] = [rim[i - 1], rim[i]], t = Math.min(1, Math.max(0, (s - a[0]) / (b[0] - a[0])));
  return a[1] + (b[1] - a[1]) * t;
};

export const WEST = -52, EAST = -7.4, BACK = 4.9;
export const ROOF: P = [-45, -9.6];
export const DOORS = [170.1, 167.3, 162.4, 159.6, 154.3, 151.4, 146.1, 143.3, 138.3, 135.5].map((x) => BEAM.near(x, -236) - STATION);

export type Leg = { id: string; from: number; to: number; inner: number; outer: number };
export const FOOT: Leg = { id: "foot", from: 0, to: -25.4, inner: 2.95, outer: 4.15 };
export const RISE: Leg = { id: "rise", from: -25.4, to: 15.3, inner: 1.6, outer: 2.8 };
export const LAST: Leg = { id: "last", from: 15.3, to: EAST, inner: 3.2, outer: 4.7 };
export const PAD = 1.55;
const SLOPE = 1 / 12, RUN = 9.1;
const length = (l: Leg) => { let d = 0; const n = 40, m = (l.inner + l.outer) / 2; for (let i = 0; i < n; i++) { const [a, b] = [i, i + 1].map((k) => flat(l.from + ((l.to - l.from) * k) / n, m)); d += Math.hypot(a[0] - b[0], a[1] - b[1]); } return d; };
export const LONG = [FOOT, RISE, LAST].map(length);
const rises = (d: number) => { let y = 0; while (d > 0) { y += Math.min(d, RUN) * SLOPE; d -= RUN + 1.5; } return y; };
export const RAW = LONG.map(rises);
const scale = TOP / RAW.reduce((a, b) => a + b, 0);
export const GRADE = SLOPE * scale;
const START = [0, RAW[0] * scale, (RAW[0] + RAW[1]) * scale];
export const heightOn = (i: number, s: number) => {
  const l = [FOOT, RISE, LAST][i], t = Math.min(1, Math.max(0, (s - l.from) / (l.to - l.from)));
  let d = t * LONG[i], y = 0;
  while (d > 0) { y += Math.min(d, RUN) * SLOPE; d -= RUN + 1.5; }
  return START[i] + y * scale;
};
export const breaks = (i: number) => { const l = [FOOT, RISE, LAST][i], out: number[] = []; for (let d = 0; d < LONG[i]; d += RUN + 1.5) for (const e of [d, d + RUN]) if (e > 0 && e < LONG[i]) out.push(l.from + ((l.to - l.from) * e) / LONG[i]); return out; };
export const along = (x: number, z: number) => {
  let [lo, hi] = [-60, 24];
  for (let k = 0; k < 18; k++) { const [a, b] = [lo + (hi - lo) / 3, hi - (hi - lo) / 3], [p, q] = [flat(a, 3), flat(b, 3)]; if (Math.hypot(p[0] - x, p[1] - z) < Math.hypot(q[0] - x, q[1] - z)) hi = b; else lo = a; }
  return (lo + hi) / 2;
};

export const STAIR = { from: -48.6, land: -42.7, step: -41.4, to: -35.5, inner: 5.02, outer: 6.42 };
export const stairAt = (s: number) => { const { from, land, step, to } = STAIR, half = TOP / 2; return s < land ? Math.max(0, ((s - from) / (land - from)) * half) : s < step ? half : Math.min(TOP, half + ((s - step) / (to - step)) * half); };
export const FLIGHT = 18;
export const treadAt = (s: number) => { const { from, land, step, to } = STAIR, half = TOP / 2, rung = (a: number, b: number) => Math.min(FLIGHT, Math.floor(((s - a + 0.02) / (b - a)) * FLIGHT) + 1) / FLIGHT; return s < from - 0.02 ? 0 : s < land ? rung(from, land) * half : s < step - 0.02 ? half : half + rung(step, to) * half; };

export const HALL = 5.22, CORE = 4.74, RIM = 7.3, EDGE_OUT = 10.66;
export const WALK = { foot: -14.7, top: 4.75, down: [0.3, 1.5] as P, up: [1.8, 3] as P, side: [0.12, 3.18] as P };
export const PITCH = HALL / (WALK.top - WALK.foot);
export const climb = (x: number) => Math.min(HALL, Math.max(0, (x - WALK.foot) * PITCH));
export const stage = (x: number, z: number): P => [STAGE[0] + x, STAGE[1] + z];
export const COLUMNS = [38, 90, 142, 218, 270, 322].map((d): P => { const a = (d * Math.PI) / 180; return [Math.sin(a) * 6.9, Math.cos(a) * 6.9]; });
export const MOVER_DESK = (114 * Math.PI) / 180;

export const MOUND = { x: 173.4, z: -228.6, r: 1.55 };
export const LEGS = [-49.5, -34.5, -27.9, -20.6, -13.6];
export const POSTS = [-10.4, -4.4, 4, 7.8, 11.8];
export const wall = (p: P[], closed = false): Solid[] => p.slice(closed ? 0 : 1).map((b, i) => ({ a: closed ? p[(i + p.length - 1) % p.length] : p[i], b }));
export const strip = (a: number, b: number, n: number | ((s: number) => number), step = 2.4): P[] => { const k = Math.max(1, Math.ceil(Math.abs(b - a) / step)); return Array.from({ length: k + 1 }, (_, i) => { const s = a + ((b - a) * i) / k; return flat(s, typeof n === "number" ? n : n(s)); }); };
