// Quaternions are [x, y, z, w] inside flat arrays; every function takes an offset so nothing is allocated in a frame.
export type Arr = Float32Array | Float64Array | number[];
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const ease = (k: number, dt: number) => 1 - Math.exp(-k * dt);

export const qmul = (o: Arr, i: number, a: Arr, j: number, b: Arr, k: number) => {
  const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3];
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz;
};
/** o = conj(a) * b */
export const qrel = (o: Arr, i: number, a: Arr, j: number, b: Arr, k: number) => {
  const ax = -a[j], ay = -a[j + 1], az = -a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3];
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz;
};
export const qrot = (o: Arr, i: number, q: Arr, j: number, x: number, y: number, z: number) => {
  const a = q[j], b = q[j + 1], c = q[j + 2], w = q[j + 3], u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), t = 2 * (a * y - b * x);
  o[i] = x + w * u + b * t - c * v; o[i + 1] = y + w * v + c * u - a * t; o[i + 2] = z + w * t + a * v - b * u;
};
export const qnorm = (q: Arr, i: number) => { const l = 1 / (Math.sqrt(q[i] * q[i] + q[i + 1] * q[i + 1] + q[i + 2] * q[i + 2] + q[i + 3] * q[i + 3]) || 1); q[i] *= l; q[i + 1] *= l; q[i + 2] *= l; q[i + 3] *= l; };
/** Shortest-way blend of two turns, normalised. */
export const qmix = (o: Arr, i: number, a: Arr, j: number, b: Arr, k: number, t: number) => {
  const s = a[j] * b[k] + a[j + 1] * b[k + 1] + a[j + 2] * b[k + 2] + a[j + 3] * b[k + 3] < 0 ? -t : t, r = 1 - t;
  for (let m = 0; m < 4; m++) o[i + m] = a[j + m] * r + b[k + m] * s;
  qnorm(o, i);
};
/** From a 3x3 whose columns are the turned x, y and z axes. */
export const qbasis = (o: Arr, i: number, xx: number, xy: number, xz: number, yx: number, yy: number, yz: number, zx: number, zy: number, zz: number) => {
  const t = xx + yy + zz;
  if (t > 0) { const s = 2 * Math.sqrt(t + 1); o[i] = (yz - zy) / s; o[i + 1] = (zx - xz) / s; o[i + 2] = (xy - yx) / s; o[i + 3] = s / 4; }
  else if (xx > yy && xx > zz) { const s = 2 * Math.sqrt(1 + xx - yy - zz); o[i] = s / 4; o[i + 1] = (yx + xy) / s; o[i + 2] = (zx + xz) / s; o[i + 3] = (yz - zy) / s; }
  else if (yy > zz) { const s = 2 * Math.sqrt(1 + yy - xx - zz); o[i] = (yx + xy) / s; o[i + 1] = s / 4; o[i + 2] = (zy + yz) / s; o[i + 3] = (zx - xz) / s; }
  else { const s = 2 * Math.sqrt(1 + zz - xx - yy); o[i] = (zx + xz) / s; o[i + 1] = (zy + yz) / s; o[i + 2] = s / 4; o[i + 3] = (xy - yx) / s; }
};
export const qaxis = (o: Arr, i: number, x: number, y: number, z: number, a: number) => { const s = Math.sin(a / 2) / (Math.sqrt(x * x + y * y + z * z) || 1); o[i] = x * s; o[i + 1] = y * s; o[i + 2] = z * s; o[i + 3] = Math.cos(a / 2); };
/** Turns about x, then y, then z of the parent (body axes: x to the person's left, y up, z ahead). */
export const qeuler = (x: number, y: number, z: number) => {
  const a = [0, 0, 0, 1], b = [0, 0, 0, 1], c = [0, 0, 0, 1], t = [0, 0, 0, 1];
  qaxis(a, 0, 1, 0, 0, x); qaxis(b, 0, 0, 1, 0, y); qaxis(c, 0, 0, 0, 1, z);
  qmul(t, 0, b, 0, a, 0); qmul(a, 0, c, 0, t, 0);
  return a;
};
/** The turn that takes the pair (u, a) to (v, b): u lands on v exactly, a as near b as it can. */
export const qpair = (o: Arr, i: number, u: Arr, ui: number, a: Arr, ai: number, v: Arr, vi: number, b: Arr, bi: number) => {
  frame(F, 0, u, ui, a, ai); frame(F, 9, v, vi, b, bi);
  const m = (r: number, c: number) => F[9 + r] * F[c] + F[12 + r] * F[3 + c] + F[15 + r] * F[6 + c];
  qbasis(o, i, m(0, 0), m(1, 0), m(2, 0), m(0, 1), m(1, 1), m(2, 1), m(0, 2), m(1, 2), m(2, 2));
};
const F = new Float64Array(18);
const frame = (o: Arr, i: number, u: Arr, ui: number, a: Arr, ai: number) => {
  let x = u[ui], y = u[ui + 1], z = u[ui + 2], l = 1 / (Math.sqrt(x * x + y * y + z * z) || 1); x *= l; y *= l; z *= l;
  let p = a[ai], q = a[ai + 1], r = a[ai + 2]; const d = p * x + q * y + r * z; p -= d * x; q -= d * y; r -= d * z;
  l = Math.sqrt(p * p + q * q + r * r);
  if (l < 1e-5) { if (Math.abs(y) < 0.9) { p = -y * x; q = 1 - y * y; r = -y * z; } else { p = 1 - x * x; q = -x * y; r = -x * z; } l = Math.sqrt(p * p + q * q + r * r); }
  p /= l; q /= l; r /= l;
  o[i] = x; o[i + 1] = y; o[i + 2] = z; o[i + 3] = p; o[i + 4] = q; o[i + 5] = r; o[i + 6] = y * r - z * q; o[i + 7] = z * p - x * r; o[i + 8] = x * q - y * p;
};
