import { B, BONES } from "../../parts/people/rig";
import type { Cast } from "../../parts/people/rig";
import { qbasis, qmix, qmul, qnorm, qpair, qrel, qrot, type Arr } from "./maths";

/** Bones as the people are rigged. Every turn here is measured from the bind pose, so an upright person facing +z is all zeros. */
export const PARENTS = [-1, 0, 1, 2, 3, 4, 5, 5, 7, 8, 9, 5, 11, 12, 13, 2, 15, 16, 17, 2, 19, 20, 21];
const ARM = [[B.armL, B.foreL, B.handL], [B.armR, B.foreR, B.handR]] as const, LEG = [[B.thighL, B.calfL, B.footL, B.toeL], [B.thighR, B.calfR, B.footR, B.toeR]] as const;

/**
 * A stance is a pose told the way an animator would: where the hips, chest and head point, and where hands and feet are.
 * Any pose can be read into one and written back without loss (what the few numbers cannot say is kept as small extra turns per bone),
 * and two stances can be mixed without a hand or a foot sliding off its mark.
 */
export const C = { hip: 0, hipUp: 3, hipFore: 6, chestUp: 9, chestFore: 12, headUp: 15, headFore: 18, hand: 21, handUp: 27, handFore: 33, elbow: 39, foot: 45, footUp: 51, footFore: 57, knee: 63, size: 69 };
export type Stance = { c: Float32Array; o: Float32Array };
export const stance = (): Stance => { const s = { c: new Float32Array(C.size), o: new Float32Array(BONES * 4) }; for (let b = 0; b < BONES; b++) s.o[b * 4 + 3] = 1; return s; };
export const copy = (to: Stance, from: Stance) => { to.c.set(from.c); to.o.set(from.o); };
export const mix = (to: Stance, a: Stance, b: Stance, t: number) => { for (let i = 0; i < C.size; i++) to.c[i] = a.c[i] + (b.c[i] - a.c[i]) * t; for (let i = 0; i < BONES; i++) qmix(to.o, i * 4, a.o, i * 4, b.o, i * 4, t); };

export type Skel = { cast: Cast; size: number; j: Float32Array; hinge: Float32Array; dir: Float32Array; long: Float32Array };
/** hinge: the axis each elbow and knee folds about, in the bind pose; positive turns fold it. */
export const skeleton = (cast: Cast, size: number): Skel => {
  const j = Float32Array.from(cast.joint), hinge = new Float32Array(12), dir = new Float32Array(24), long = new Float32Array(8);
  const way = (o: number, a: number, b: number) => { const v = [0, 1, 2].map((m) => j[b * 3 + m] - j[a * 3 + m]), l = Math.hypot(...v); v.forEach((x, m) => (dir[o * 3 + m] = x / l)); long[o] = l * size; };
  for (let s = 0; s < 2; s++) {
    way(s * 2, ARM[s][0], ARM[s][1]); way(s * 2 + 1, ARM[s][1], ARM[s][2]); way(4 + s * 2, LEG[s][0], LEG[s][1]); way(5 + s * 2, LEG[s][1], LEG[s][2]);
    const u = dir.subarray(s * 6), f = dir.subarray(s * 6 + 3), a = [u[1] * f[2] - u[2] * f[1], u[2] * f[0] - u[0] * f[2], u[0] * f[1] - u[1] * f[0]], l = Math.hypot(...a);
    a.forEach((v, m) => (hinge[s * 3 + m] = v / l)); hinge[6 + s * 3] = 1;
  }
  return { cast, size, j, hinge, dir, long };
};

/** World turns and joint places of one person; the working form that everything below reads and writes. */
export type Frame = { q: Float32Array; p: Float32Array };
export const frame = (): Frame => { const q = new Float32Array(BONES * 4); for (let b = 0; b < BONES; b++) q[b * 4 + 3] = 1; return { q, p: new Float32Array(BONES * 3) }; };

export const read = (k: Skel, from: Float32Array, row: number, f: Frame) => {
  const s = 1 / k.size;
  for (let b = 0; b < BONES; b++) {
    const o = (row * BONES + b) * 12, x = k.j[b * 3], y = k.j[b * 3 + 1], z = k.j[b * 3 + 2];
    qbasis(f.q, b * 4, from[o] * s, from[o + 4] * s, from[o + 8] * s, from[o + 1] * s, from[o + 5] * s, from[o + 9] * s, from[o + 2] * s, from[o + 6] * s, from[o + 10] * s); qnorm(f.q, b * 4);
    for (let m = 0; m < 3; m++) f.p[b * 3 + m] = from[o + m * 4] * x + from[o + m * 4 + 1] * y + from[o + m * 4 + 2] * z + from[o + m * 4 + 3];
  }
};
export const write = (k: Skel, f: Frame, to: Float32Array, row: number) => {
  const s = k.size;
  for (let b = 0; b < BONES; b++) {
    const i = b * 4, x = f.q[i], y = f.q[i + 1], z = f.q[i + 2], w = f.q[i + 3], o = (row * BONES + b) * 12, X = k.j[b * 3], Y = k.j[b * 3 + 1], Z = k.j[b * 3 + 2];
    const a = (1 - 2 * (y * y + z * z)) * s, c = 2 * (x * y - z * w) * s, d = 2 * (x * z + y * w) * s, e = 2 * (x * y + z * w) * s, g = (1 - 2 * (x * x + z * z)) * s, h = 2 * (y * z - x * w) * s, l = 2 * (x * z - y * w) * s, m = 2 * (y * z + x * w) * s, n = (1 - 2 * (x * x + y * y)) * s;
    to[o] = a; to[o + 1] = c; to[o + 2] = d; to[o + 3] = f.p[b * 3] - a * X - c * Y - d * Z;
    to[o + 4] = e; to[o + 5] = g; to[o + 6] = h; to[o + 7] = f.p[b * 3 + 1] - e * X - g * Y - h * Z;
    to[o + 8] = l; to[o + 9] = m; to[o + 10] = n; to[o + 11] = f.p[b * 3 + 2] - l * X - m * Y - n * Z;
  }
};
const t3 = new Float64Array(12), t4 = new Float64Array(12);
export const follow = (k: Skel, f: Frame, b: number) => {
  const a = PARENTS[b], s = k.size;
  qrot(t3, 0, f.q, a * 4, (k.j[b * 3] - k.j[a * 3]) * s, (k.j[b * 3 + 1] - k.j[a * 3 + 1]) * s, (k.j[b * 3 + 2] - k.j[a * 3 + 2]) * s);
  for (let m = 0; m < 3; m++) f.p[b * 3 + m] = f.p[a * 3 + m] + t3[m];
};
const bare = frame();
/** The pose a stance asks for. */
export const solve = (k: Skel, s: Stance, f: Frame) => {
  const { c, o } = s, { q, p } = f, extra = (b: number, from: Arr, i: number) => { qmul(q, b * 4, from, i, o, b * 4); };
  const face = (to: Arr, i: number, up: number, fore: number) => { axes(to, i, c, up, fore); };
  face(t4, 0, C.hipUp, C.hipFore); face(t4, 4, C.chestUp, C.chestFore); face(t4, 8, C.headUp, C.headFore);
  for (let m = 0; m < 3; m++) p[m] = p[3 + m] = c[C.hip + m];
  extra(0, t4, 0); extra(1, t4, 0); follow(k, f, 2); extra(2, t4, 0);
  const mid = M; qmix(mid, 0, t4, 0, t4, 4, 0.5);
  follow(k, f, 3); extra(3, mid, 0); follow(k, f, 4); extra(4, t4, 4); follow(k, f, 5); extra(5, t4, 4); follow(k, f, 6); extra(6, t4, 8);
  for (let i = 0; i < 2; i++) {
    const [u, l, h] = ARM[i];
    follow(k, f, u - 1); extra(u - 1, t4, 4); follow(k, f, u);
    limb(k, f, u, l, h, c, C.hand + i * 3, C.elbow + i * 3, i * 2, i * 3, o);
    axes(q, h * 4, c, C.handUp + i * 3, C.handFore + i * 3); turnBy(q, h * 4, o, h * 4);
    const [t, s2, a, toe] = LEG[i];
    follow(k, f, t);
    limb(k, f, t, s2, a, c, C.foot + i * 3, C.knee + i * 3, 4 + i * 2, 6 + i * 3, o);
    axes(q, a * 4, c, C.footUp + i * 3, C.footFore + i * 3); turnBy(q, a * 4, o, a * 4);
    follow(k, f, toe); extra(toe, q, a * 4);
  }
};
const M = new Float64Array(4), W = new Float64Array(12);
const turnBy = (q: Arr, i: number, o: Arr, j: number) => { qmul(W, 0, q, i, o, j); for (let m = 0; m < 4; m++) q[i + m] = W[m]; };
const axes = (to: Arr, i: number, c: Arr, up: number, fore: number) => {
  let x = c[up], y = c[up + 1], z = c[up + 2], l = 1 / (Math.hypot(x, y, z) || 1); x *= l; y *= l; z *= l;
  let a = c[fore], b = c[fore + 1], d = c[fore + 2]; const n = a * x + b * y + d * z; a -= n * x; b -= n * y; d -= n * z;
  l = Math.hypot(a, b, d); if (l < 1e-4) { a = -x * z; b = -y * z; d = 1 - z * z; l = Math.hypot(a, b, d) || 1; } a /= l; b /= l; d /= l;
  qbasis(to, i, y * d - z * b, z * a - x * d, x * b - y * a, x, y, z, a, b, d);
};
const L = new Float64Array(15);
// Two bones to a mark, folding toward the pole. The upper bone turns with the plane of the fold, as a real thigh or upper arm does.
const limb = (k: Skel, f: Frame, a: number, b: number, e: number, c: Arr, to: number, pole: number, d: number, h: number, extra: Arr) => {
  const p = f.p, l1 = k.long[d], l2 = k.long[d + 1];
  let x = c[to] - p[a * 3], y = c[to + 1] - p[a * 3 + 1], z = c[to + 2] - p[a * 3 + 2];
  const raw = Math.hypot(x, y, z) || 1e-4, r = Math.min(Math.max(raw, Math.abs(l1 - l2) * 1.05 + 0.02), (l1 + l2) * 0.9995); x /= raw; y /= raw; z /= raw;
  let u = c[pole], v = c[pole + 1], w = c[pole + 2]; const n = u * x + v * y + w * z; u -= n * x; v -= n * y; w -= n * z;
  let l = Math.hypot(u, v, w); if (l < 1e-4) { u = -x * z; v = -y * z; w = 1 - z * z; l = Math.hypot(u, v, w) || 1; } u /= l; v /= l; w /= l;
  const g = (l1 * l1 + r * r - l2 * l2) / (2 * r), up = Math.sqrt(Math.max(0, l1 * l1 - g * g));
  L[0] = x * g + u * up; L[1] = y * g + v * up; L[2] = z * g + w * up;
  L[3] = x * r - L[0]; L[4] = y * r - L[1]; L[5] = z * r - L[2];
  L[6] = v * z - w * y; L[7] = w * x - u * z; L[8] = u * y - v * x;
  qpair(f.q, a * 4, k.dir, d * 3, k.hinge, h, L, 0, L, 6); qpair(f.q, b * 4, k.dir, d * 3 + 3, k.hinge, h, L, 3, L, 6);
  turnBy(f.q, a * 4, extra, a * 4); turnBy(f.q, b * 4, extra, b * 4);
  follow(k, f, b); follow(k, f, e);
};
const put = (c: Float32Array, i: number, q: Arr, j: number, x: number, y: number, z: number) => { qrot(L, 12, q, j, x, y, z); c[i] = L[12]; c[i + 1] = L[13]; c[i + 2] = L[14]; };
/** Reads a pose into a stance. */
export const capture = (k: Skel, f: Frame, s: Stance) => {
  const { c, o } = s, { q, p } = f, both = (up: number, b: number, fore: number) => { put(c, up, q, b * 4, 0, 1, 0); put(c, fore, q, b * 4, 0, 0, 1); };
  for (let m = 0; m < 3; m++) c[m] = p[3 + m];
  both(C.hipUp, 2, C.hipFore); both(C.chestUp, 5, C.chestFore); both(C.headUp, 6, C.headFore);
  for (let i = 0; i < 2; i++) {
    const pole = (a: number, e: number, h: number, to: number) => {
      let x = p[e * 3] - p[a * 3], y = p[e * 3 + 1] - p[a * 3 + 1], z = p[e * 3 + 2] - p[a * 3 + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      qrot(L, 12, q, a * 4, k.hinge[h], k.hinge[h + 1], k.hinge[h + 2]);
      let u = y * L[14] - z * L[13], v = z * L[12] - x * L[14], w = x * L[13] - y * L[12];
      // where the joint is plainly folded, the fold itself is the better witness
      const [m, r] = [a + 1, Math.hypot(u, v, w) || 1]; u /= r; v /= r; w /= r;
      let ex = p[m * 3] - p[a * 3], ey = p[m * 3 + 1] - p[a * 3 + 1], ez = p[m * 3 + 2] - p[a * 3 + 2]; const d = ex * x + ey * y + ez * z; ex -= d * x; ey -= d * y; ez -= d * z;
      const g = Math.hypot(ex, ey, ez), t = Math.min(1, Math.max(0, (g - 0.015) / 0.03)); if (t > 0) { u += (ex / g - u) * t; v += (ey / g - v) * t; w += (ez / g - w) * t; }
      c[to] = u; c[to + 1] = v; c[to + 2] = w;
    };
    const [u, , h] = ARM[i], [t, , a] = LEG[i];
    for (let m = 0; m < 3; m++) { c[C.hand + i * 3 + m] = p[h * 3 + m]; c[C.foot + i * 3 + m] = p[a * 3 + m]; }
    pole(u, h, i * 3, C.elbow + i * 3); pole(t, a, 6 + i * 3, C.knee + i * 3);
    both(C.handUp + i * 3, h, C.handFore + i * 3); both(C.footUp + i * 3, a, C.footFore + i * 3);
  }
  // Extra turns, from the trunk outwards, so that the limbs are measured from shoulders that are already in their true place.
  for (let b = 0; b < BONES; b++) { o[b * 4] = o[b * 4 + 1] = o[b * 4 + 2] = 0; o[b * 4 + 3] = 1; }
  solve(k, s, bare);
  for (const b of TRUNK) qrel(o, b * 4, bare.q, b * 4, q, b * 4);
  solve(k, s, bare);
  for (const b of LIMBS) qrel(o, b * 4, bare.q, b * 4, q, b * 4);
  for (let i = 0; i < 2; i++) { const a = LEG[i][2], t = LEG[i][3]; qrel(o, t * 4, q, a * 4, q, t * 4); }
  // one of the two ways to write a turn, always the same one, so that it can fade to nothing
  for (let b = 0; b < BONES; b++) if (o[b * 4 + 3] < 0) for (let m = 0; m < 4; m++) o[b * 4 + m] *= -1;
};
const TRUNK = [0, 1, 2, 3, 4, 5, 6, 7, 11], LIMBS = [8, 9, 12, 13, 15, 16, 19, 20];
export const HANDS = [B.handL, B.handR], FEET = [B.footL, B.footR], TOES = [B.toeL, B.toeR];
