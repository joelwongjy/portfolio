import * as T from "three";

import type { P } from "../../core/plan";
import { inside, LENGTH, point } from "../sleds/path";

const A: P = [79.7, -308.8], U: P = [0.9376, -0.3477];
export const LEVEL = 0.15, STREET = 0.55, YAW = Math.atan2(-U[1], U[0]);
export const place = (x: number, z: number): P => [A[0] + x * U[0] - z * U[1], A[1] + x * U[1] + z * U[0]];
export const local = (x: number, z: number): P => [(x - A[0]) * U[0] + (z - A[1]) * U[1], -(x - A[0]) * U[1] + (z - A[1]) * U[0]];
export const FRAME = new T.Matrix4().makeRotationY(YAW).setPosition(A[0], 0, A[1]);

export const WEST = 5.2, MOUTH = -3.75, EAST = 22.4, EDGE = -0.85, RAIL = -1.62, BACK = -5.6;
export const GATES = [10.25, 12.6, 14.95], GATE = 0.52;
export const POSTS = [5.5, 9, 11.43, 13.78, 16.2, 19.2, 22.2];
export const EAVE: P = [-0.98, 3.08], RIDGE: P = [-3.45, 5.25], REAR: P = [-6.35, 2.75];
export const DESK: P = [7.3, -3.15];
export const PATH: P[] = [[-3.7, -4.55], [-2.9, -5.05], [WEST + 0.1, MOUTH], [WEST + 0.1, BACK + 0.05], [-1.62, -8.55], [-2.35, -9.25]];
export const slope = (x: number) => STREET + (LEVEL - STREET) * Math.min(1, Math.max(0, (x + 1.7) / 6.6));
export const SIGN: P = [-1.95, -9.8];

const track: P[] = [];
for (let s = 0; s < LENGTH; s += 1.5) if (!inside(s)) { const p = point(s); track.push([p.x, p.z]); }
export const clear = (x: number, z: number, grow = 0) => {
  const [u, v] = local(x, z);
  if (u > -4.2 - grow && u < 24 + grow && v > -9.4 - grow && v < 3.6 + grow) return false;
  return track.every(([a, b]) => Math.hypot(a - x, b - z) > 2 + grow);
};
