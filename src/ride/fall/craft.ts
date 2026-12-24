import { qmul, qpair, qrot, qeuler, clamp } from "./maths";
import { C, type Skel } from "./skeleton";

/** Small tools for shaping a stance by hand. All positions are in the world; `e` is 0 for left and 1 for right. */
const FINGER = [0.46, -0.86, 0.17, -0.46, -0.86, 0.17], PALM = [-0.85, -0.5, -0.15, 0.85, -0.5, -0.15];
const Q = new Float64Array(12), V = new Float64Array(6), T = new Float64Array(6);
type Vec = readonly [number, number, number];
/** Turns the hand so the fingers run along `f` and the palm faces `p`. */
export const palm = (c: Float32Array, e: number, f: Vec, p: Vec, w = 1) => {
  V[0] = f[0]; V[1] = f[1]; V[2] = f[2]; V[3] = p[0]; V[4] = p[1]; V[5] = p[2];
  qpair(Q, 0, FINGER, e * 3, PALM, e * 3, V, 0, V, 3); qrot(T, 0, Q, 0, 0, 1, 0); qrot(T, 3, Q, 0, 0, 0, 1);
  for (let m = 0; m < 3; m++) { c[C.handUp + e * 3 + m] += (T[m] - c[C.handUp + e * 3 + m]) * w; c[C.handFore + e * 3 + m] += (T[3 + m] - c[C.handFore + e * 3 + m]) * w; }
};
export const hand = (c: Float32Array, e: number, x: number, y: number, z: number, w: number) => { const i = C.hand + e * 3; c[i] += (x - c[i]) * w; c[i + 1] += (y - c[i + 1]) * w; c[i + 2] += (z - c[i + 2]) * w; };
export const elbow = (c: Float32Array, e: number, x: number, y: number, z: number, w: number) => { const i = C.elbow + e * 3; c[i] += (x - c[i]) * w; c[i + 1] += (y - c[i + 1]) * w; c[i + 2] += (z - c[i + 2]) * w; };
/** Turns a facing (hips, chest or head) about world axes given in the person's own heading: pitch forward, yaw left, roll to the left shoulder. */
export const lean = (c: Float32Array, up: number, fore: number, yaw: number, pitch: number, turn: number, roll: number) => {
  const h = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], q = qeuler(pitch, turn, -roll);
  qmul(Q, 0, h, 0, q, 0); h[1] = -h[1]; qmul(Q, 4, Q, 0, h, 0);
  for (const i of [up, fore]) { qrot(T, 0, Q, 4, c[i], c[i + 1], c[i + 2]); c[i] = T[0]; c[i + 1] = T[1]; c[i + 2] = T[2]; }
};
/** Bends the whole trunk from the hips by the given amount; hands follow the chest unless `free`. */
export const bow = (k: Skel, c: Float32Array, yaw: number, pitch: number, turn: number, roll: number, free = false) => {
  const s = k.size, before = chestAt(k, c), rel: number[][] = [];
  if (!free) for (let e = 0; e < 2; e++) { const i = C.hand + e * 3; rel.push([c[i] - before[0], c[i + 1] - before[1], c[i + 2] - before[2]]); }
  lean(c, C.hipUp, C.hipFore, yaw, pitch * 0.4, turn * 0.35, roll * 0.5); lean(c, C.chestUp, C.chestFore, yaw, pitch, turn, roll); lean(c, C.headUp, C.headFore, yaw, pitch * 0.55, turn, roll * 0.4);
  // the seat goes back as the chest goes forward, so the feet stay under the weight
  c[0] -= Math.sin(yaw) * Math.sin(pitch) * 0.13 * s; c[2] -= Math.cos(yaw) * Math.sin(pitch) * 0.13 * s; c[1] -= Math.abs(pitch) * 0.03 * s;
  if (free) return;
  const after = chestAt(k, c), h = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], q = qeuler(pitch * 0.75, turn, -roll);
  qmul(Q, 0, h, 0, q, 0); h[1] = -h[1]; qmul(Q, 4, Q, 0, h, 0);
  for (let e = 0; e < 2; e++) { const i = C.hand + e * 3; qrot(T, 0, Q, 4, rel[e][0], rel[e][1], rel[e][2]); c[i] = after[0] + T[0]; c[i + 1] = after[1] + T[1]; c[i + 2] = after[2] + T[2]; }
};
export const chestAt = (k: Skel, c: Float32Array) => { const s = k.size, a = k.j[10] - k.j[4], b = k.j[16] - k.j[10]; return [c[0] + (c[C.hipUp] * a + c[C.chestUp] * b) * s, c[1] + (c[C.hipUp + 1] * a + c[C.chestUp + 1] * b) * s, c[2] + (c[C.hipUp + 2] * a + c[C.chestUp + 2] * b) * s]; };
/** A point on or by the head: x to the left, y up from the neck joint, z ahead. */
export const headAt = (k: Skel, c: Float32Array, x: number, y: number, z: number): [number, number, number] => {
  const s = k.size, n = chestAt(k, c), b = k.j[19] - k.j[16], u = C.headUp, f = C.headFore, lx = c[u + 1] * c[f + 2] - c[u + 2] * c[f + 1], ly = c[u + 2] * c[f] - c[u] * c[f + 2], lz = c[u] * c[f + 1] - c[u + 1] * c[f];
  z -= 0.0; return [n[0] + (c[C.chestUp] * b + lx * x + c[u] * y + c[f] * z) * s, n[1] + (c[C.chestUp + 1] * b + ly * x + c[u + 1] * y + c[f + 1] * z) * s, n[2] + (c[C.chestUp + 2] * b + lz * x + c[u + 2] * y + c[f + 2] * z) * s];
};
/** A point about the hips in the way they face: x left, y up, z ahead. */
export const hipAt = (k: Skel, c: Float32Array, yaw: number, x: number, y: number, z: number): [number, number, number] => { const s = k.size, a = Math.sin(yaw), b = Math.cos(yaw); return [c[0] + (b * x + a * z) * s, c[1] + y * s, c[2] + (-a * x + b * z) * s]; };
export const dirIn = (yaw: number, x: number, y: number, z: number): [number, number, number] => { const a = Math.sin(yaw), b = Math.cos(yaw); return [b * x + a * z, y, -a * x + b * z]; };
export { clamp };
