import { B, BONES } from "../../parts/people/rig";
import { clamp, qmul, qnorm, qrel, qrot } from "./maths";
import { follow, type Frame, type Skel } from "./skeleton";

/**
 * Sixteen rigid bodies on fifteen joints, solved in small steps (extended position based dynamics).
 * Fixed step of 1/480 s, so a run at 30 frames a second falls exactly as one at 60.
 */
export const H = 1 / 480;
export const N = 16;
export const P = { pelvis: 0, belly: 1, chest: 2, head: 3, armL: 4, foreL: 5, handL: 6, armR: 7, foreR: 8, handR: 9, thighL: 10, calfL: 11, footL: 12, thighR: 13, calfR: 14, footR: 15 };
/** The bone each body moves as. */
export const BONE = [1, 3, 5, 6, 8, 9, 10, 12, 13, 14, 15, 16, 17, 19, 20, 21];
const HOST = [0, 0, 0, 1, 2, 2, 3, 2, 4, 5, 6, 2, 7, 8, 9, 10, 11, 12, 12, 13, 14, 15, 15];      // bone -> body
const UP = [-1, 0, 1, 2, 2, 4, 5, 2, 7, 8, 0, 10, 11, 0, 13, 14];                                    // body -> parent body
const PIVOT = [1, 3, 4, 6, 8, 9, 10, 12, 13, 14, 15, 16, 17, 19, 20, 21];                          // bone whose joint holds the body to its parent
const MASS = [13, 9, 17, 5.2, 2.1, 1.4, 0.6, 2.1, 1.4, 0.6, 9.6, 3.6, 1.2, 9.6, 3.6, 1.2];
// Turning resistance across and along the bone. Small parts are given a little more than nature does: it keeps wrists and ankles calm.
const HEFT = [[0.12, 0.12], [0.075, 0.075], [0.17, 0.15], [0.03, 0.026], [0.016, 0.006], [0.0095, 0.0045], [0.0042, 0.003], [0.016, 0.006], [0.0095, 0.0045], [0.0042, 0.003], [0.15, 0.045], [0.052, 0.014], [0.009, 0.007], [0.15, 0.045], [0.052, 0.014], [0.009, 0.007]];

const D = Math.PI / 180;
type Limit = { kind: 0 | 1; cone: number; twist: [number, number]; mid: [number, number, number]; bone: number; fold: [number, number] };
// kind 0: a ball joint, whose bone may lean `cone` away from `mid` (in the parent's axes) and turn about itself within `twist`.
// kind 1: a hinge, which folds within `fold`, and may turn about itself within `twist` but never lean sideways.
const side = (s: number): Limit[] => [
  { kind: 0, cone: 98 * D, twist: [-80 * D, 80 * D], mid: [s * 0.62, -0.42, 0.66], bone: 0, fold: [0, 0] },
  { kind: 1, cone: 0, twist: [-85 * D, 85 * D], mid: [0, 0, 0], bone: 1, fold: [-20 * D, 128 * D] },
  { kind: 0, cone: 62 * D, twist: [-28 * D, 28 * D], mid: [0, 0, 0], bone: 1, fold: [0, 0] },
];
const leg = (s: number): Limit[] => [
  { kind: 0, cone: 66 * D, twist: [-32 * D, 32 * D], mid: [s * 0.16, -0.68, 0.72], bone: 2, fold: [0, 0] },
  { kind: 1, cone: 0, twist: [-12 * D, 12 * D], mid: [0, 0, 0], bone: 3, fold: [0, 138 * D] },
  { kind: 0, cone: 36 * D, twist: [-18 * D, 18 * D], mid: [0, 0, 0], bone: 4, fold: [0, 0] },
];
const spine = (cone: number, twist: number): Limit => ({ kind: 0, cone: cone * D, twist: [-twist * D, twist * D], mid: [0, 1, 0], bone: 5, fold: [0, 0] });
export const LIMITS: Limit[] = [spine(0, 0), spine(30, 16), spine(30, 26), { ...spine(46, 58) }, ...side(1), ...side(-1), ...leg(1), ...leg(-1)];

/** Something hard that moves: the scooter. Boxes are centre and half size in its own axes (x right, y up, z back). One that has fallen over has a full `turn` in place of a heading, and turns about all axes (`roll`, radians a second). */
export type Mover = { x: number; y: number; z: number; heading: number; vx: number; vz: number; spin: number; boxes: number[][]; turn?: Float64Array; roll?: number[] };
export type World = {
  height: (x: number, z: number) => number;
  /** distance to the kerb; only near one does the slope of the ground matter */
  kerb: (x: number, z: number) => number;
  /** upright posts and boxes: x, z, half width, half length, height, and for a wall, which may stand at any angle, the cosine and sine of its turn; the height of a wall is that of its top, since there is no ground known behind it */
  solids: number[][];
  mover: Mover | null;
};
type Dot = { b: number; x: number; y: number; z: number; r: number };

let SLID = 0, INTO = 0;
const T = new Float64Array(24), Q = new Float64Array(16), TURN = new Float64Array(4);

// The same few functions again, for this file's own arrays only: kept apart from the general ones they run twice as fast.
const mul = (o: Float64Array, i: number, a: Float64Array, j: number, b: Float64Array, k: number) => {
  const ax = a[j], ay = a[j + 1], az = a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3];
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz;
};
const rel = (o: Float64Array, i: number, a: Float64Array, j: number, b: Float64Array, k: number) => {
  const ax = -a[j], ay = -a[j + 1], az = -a[j + 2], aw = a[j + 3], bx = b[k], by = b[k + 1], bz = b[k + 2], bw = b[k + 3];
  o[i] = aw * bx + ax * bw + ay * bz - az * by; o[i + 1] = aw * by - ax * bz + ay * bw + az * bx; o[i + 2] = aw * bz + ax * by - ay * bx + az * bw; o[i + 3] = aw * bw - ax * bx - ay * by - az * bz;
};
const rot = (o: Float64Array, i: number, q: Float64Array, j: number, x: number, y: number, z: number) => {
  const a = q[j], b = q[j + 1], c = q[j + 2], w = q[j + 3], u = 2 * (b * z - c * y), v = 2 * (c * x - a * z), t = 2 * (a * y - b * x);
  o[i] = x + w * u + b * t - c * v; o[i + 1] = y + w * v + c * u - a * t; o[i + 2] = z + w * t + a * v - b * u;
};
const norm = (q: Float64Array, i: number) => { const l = 1 / (Math.sqrt(q[i] * q[i] + q[i + 1] * q[i + 1] + q[i + 2] * q[i + 2] + q[i + 3] * q[i + 3]) || 1); q[i] *= l; q[i + 1] *= l; q[i + 2] *= l; q[i + 3] *= l; };
export class Ragdoll {
  x = new Float64Array(N * 3); q = new Float64Array(N * 4); v = new Float64Array(N * 3); w = new Float64Array(N * 3);
  private px = new Float64Array(N * 3); private pq = new Float64Array(N * 4);
  private axis = new Float64Array(N * 3); private ax = new Float64Array(N * 3); private im = new Float64Array(N); private it = new Float64Array(N); private il = new Float64Array(N);
  private com = new Float64Array(N * 3); private r1 = new Float64Array(N * 3); private r2 = new Float64Array(N * 3);
  private way = new Float64Array(N * 3); private mid = new Float64Array(N * 3); private hinge = new Float64Array(N * 3); private slack = new Float64Array(N);
  private off = new Float32Array(BONES * 4);
  /** what the muscles want: each body's turn relative to its parent; how hard they pull (N m / rad); how much they resist quick movement */
  want = new Float64Array(N * 4); pull = new Float64Array(N); hold = new Float64Array(N);
  dots: Dot[] = []; private dr = new Float64Array(0); private at = new Float64Array(0); private was = new Float64Array(0); private floor = new Float64Array(0); private nrm = new Float64Array(0); private wall = new Float64Array(0);
  /** how far each dot has been pressed and dragged on the ground (metres), and against the scooter: for scuffs and sounds */
  rub = new Float64Array(0); touch = new Uint8Array(0);
  pairs: [number, number, number][] = [];
  /** when the trunk last came to ground; 0 while it is in the air */
  /** what struck the ground since somebody last listened: [body, metres a second] */
  blows: [number, number][] = [];
  landed = 0;
  age = 0; calm = 0; hitBy = 0; knock = 0; private left = 0; private freed = 0; private close: number[][] = []; private since = 0; private watch = 0; private last = new Float64Array(N * 3);
  constructor(public k: Skel, pack: boolean) {
    const { j } = k, s = k.size, J = (b: number) => [j[b * 3], j[b * 3 + 1], j[b * 3 + 2]], along = (a: number, b: number, t: number) => J(a).map((v, m) => v + (J(b)[m] - v) * t);
    const hipY = j[4], chestY = j[16], headY = j[19];
    const c = [[0, hipY + 0.07, -0.015], [0, (j[10] + j[13]) / 2 + 0.01, -0.02], [0, chestY - 0.06, -0.035], [0, headY + 0.1, -0.03], along(8, 9, 0.45), along(9, 10, 0.45), along(9, 10, 1.33), along(12, 13, 0.45), along(13, 14, 0.45), along(13, 14, 1.33), along(15, 16, 0.42), along(16, 17, 0.42), [j[51] + 0.018, 0.045, j[53] + 0.05], along(19, 20, 0.42), along(20, 21, 0.42), [j[63] - 0.018, 0.045, j[65] + 0.05]];
    c.forEach((p, i) => p.forEach((v, m) => (this.com[i * 3 + m] = v)));
    const line = (i: number, a: number, b: number) => { const v = J(b).map((q, m) => q - J(a)[m]), l = Math.hypot(...v); v.forEach((q, m) => (this.axis[i * 3 + m] = q / l)); };
    for (const i of [0, 1, 2, 3]) this.axis[i * 3 + 1] = 1;
    line(4, 8, 9); line(5, 9, 10); line(6, 9, 10); line(7, 12, 13); line(8, 13, 14); line(9, 13, 14); line(10, 15, 16); line(11, 16, 17); line(13, 19, 20); line(14, 20, 21); this.axis[12 * 3 + 2] = this.axis[15 * 3 + 2] = 1;
    for (let i = 0; i < N; i++) { this.im[i] = 1 / MASS[i]; this.it[i] = 1 / HEFT[i][0]; this.il[i] = 1 / HEFT[i][1]; }
    // Where a ball joint points: the child's own bone, seen in the bind pose.
    for (let i = 1; i < N; i++) {
      const l = LIMITS[i], a = this.axis.subarray(i * 3, i * 3 + 3), n = Math.hypot(...l.mid);
      for (let m = 0; m < 3; m++) { this.way[i * 3 + m] = a[m]; this.mid[i * 3 + m] = n ? l.mid[m] / n : a[m]; }
      const h = i === 5 ? 0 : i === 8 ? 3 : i === 11 ? 6 : i === 14 ? 9 : -1;
      if (h >= 0) for (let m = 0; m < 3; m++) this.hinge[i * 3 + m] = k.hinge[h + m];
    }
    const dot = (b: number, p: number[], r: number) => this.dots.push({ b, x: (p[0] - this.com[b * 3]) * s, y: (p[1] - this.com[b * 3 + 1]) * s, z: (p[2] - this.com[b * 3 + 2]) * s, r: r * s });
    for (const e of [1, -1]) { dot(0, [e * 0.062, hipY + 0.01, -0.036], 0.113); dot(1, [e * 0.045, c[1][1], -0.022], 0.112); dot(2, [e * 0.075, chestY - 0.09, -0.036], 0.112); dot(2, [e * 0.108, chestY - 0.025, -0.05], 0.078); }
    dot(3, [0, k.cast.eye[1] + 0.03, k.cast.eye[2] - 0.085], 0.1); dot(3, [0, k.cast.eye[1] - 0.07, k.cast.eye[2] - 0.012], 0.042);
    for (const i of [0, 1]) {
      const a = 4 + i * 3, t = 10 + i * 3, [u, f, h] = i ? [12, 13, 14] : [8, 9, 10], [th, ca, fo, to] = i ? [19, 20, 21, 22] : [15, 16, 17, 18], e = i ? -1 : 1;
      dot(a, along(u, f, 0.96), 0.044); dot(a + 1, along(f, h, 0.94), 0.031); dot(a + 2, along(f, h, 1.36), 0.026); dot(a + 2, along(f, h, 1.62), 0.017);
      dot(t, along(th, ca, 0.5), 0.076); const kn = along(th, ca, 0.985); kn[2] += 0.004; dot(t, kn, 0.056);
      const mid = along(ca, fo, 0.36); mid[2] -= 0.012; dot(t + 1, mid, 0.052); dot(t + 1, along(ca, fo, 0.93), 0.042);
      dot(t + 2, [j[fo * 3] - e * 0.004, 0.036, j[fo * 3 + 2] - 0.022], 0.036); dot(t + 2, [j[to * 3] - e * 0.03, 0.032, j[to * 3 + 2] - 0.01], 0.032); dot(t + 2, [j[to * 3] - e * 0.008, 0.026, j[to * 3 + 2] + 0.035], 0.024);
    }
    if (pack) dot(2, [0, chestY - 0.24, -0.19], 0.062); // a soft thing: it gives
    const n = this.dots.length;
    this.dr = Float64Array.from(this.dots.flatMap((d) => [d.x, d.y, d.z, d.r])); this.at = new Float64Array(n * 3); this.was = new Float64Array(n * 3); this.floor = new Float64Array(n); this.nrm = new Float64Array(n * 3); this.wall = new Float64Array(n * 4); this.rub = new Float64Array(n); this.touch = new Uint8Array(n);
    const of = (b: number) => this.dots.flatMap((d, i) => (d.b === b ? [i] : [])), pair = (a: number[], b: number[]) => { for (const i of a) for (const m of b) this.pairs.push([i, m, 0]); };
    const trunk = [...of(0), ...of(1), ...of(2), ...of(3)];
    for (const i of [0, 1]) { const a = 4 + i * 3; pair([of(a)[0]], trunk.slice(0, 4)); pair([...of(a + 1), of(a + 2)[0]], trunk); pair([...of(a + 1), of(a + 2)[0]], [...of(10), ...of(13)]); }
    pair([of(10)[1], ...of(11), of(12)[0], of(12)[1]], [of(13)[1], ...of(14), of(15)[0], of(15)[1]]); pair([...of(5), of(6)[0]], [...of(8), of(9)[0]]);
    pair([of(10)[1], of(13)[1]], [...of(2), ...of(3)]);
  }

  /** Takes over a person exactly as they are, at the speed every part of them already has. `past` is the pose of the last frame. */
  seize(now: Frame, past: Frame | null, dt: number, vx: number, vz: number) {
    const { k } = this, s = k.size;
    for (let i = 0; i < N; i++) {
      const b = BONE[i];
      for (let m = 0; m < 4; m++) this.q[i * 4 + m] = now.q[b * 4 + m];
      qrot(T, 0, now.q, b * 4, (this.com[i * 3] - k.j[b * 3]) * s, (this.com[i * 3 + 1] - k.j[b * 3 + 1]) * s, (this.com[i * 3 + 2] - k.j[b * 3 + 2]) * s);
      for (let m = 0; m < 3; m++) this.x[i * 3 + m] = now.p[b * 3 + m] + T[m];
      this.v[i * 3] = vx; this.v[i * 3 + 1] = 0; this.v[i * 3 + 2] = vz; this.w[i * 3] = this.w[i * 3 + 1] = this.w[i * 3 + 2] = 0;
      if (past && dt > 0) {
        qrot(T, 3, past.q, b * 4, (this.com[i * 3] - k.j[b * 3]) * s, (this.com[i * 3 + 1] - k.j[b * 3 + 1]) * s, (this.com[i * 3 + 2] - k.j[b * 3 + 2]) * s);
        for (let m = 0; m < 3; m++) this.v[i * 3 + m] = clamp((this.x[i * 3 + m] - past.p[b * 3 + m] - T[3 + m]) / dt, -4, 4);
        qrel(Q, 0, past.q, b * 4, past.q, b * 4); // identity, then the turn between the two poses in the world
        Q[4] = -past.q[b * 4]; Q[5] = -past.q[b * 4 + 1]; Q[6] = -past.q[b * 4 + 2]; Q[7] = past.q[b * 4 + 3]; qmul(Q, 0, now.q, b * 4, Q, 4); const f = (Q[3] < 0 ? -2 : 2) / dt;
        for (let m = 0; m < 3; m++) this.w[i * 3 + m] = clamp(Q[m] * f, -9, 9);
      }
    }
    for (let i = 1; i < N; i++) {
      const p = UP[i], b = PIVOT[i];
      for (const [r, o] of [[this.r1, p], [this.r2, i]] as const) { Q[0] = -this.q[o * 4]; Q[1] = -this.q[o * 4 + 1]; Q[2] = -this.q[o * 4 + 2]; Q[3] = this.q[o * 4 + 3]; qrot(r, i * 3, Q, 0, now.p[b * 3] - this.x[o * 3], now.p[b * 3 + 1] - this.x[o * 3 + 1], now.p[b * 3 + 2] - this.x[o * 3 + 2]); }
      qrel(this.want, i * 4, this.q, p * 4, this.q, i * 4); this.pull[i] = 0; this.hold[i] = 0;
    }
    for (let b = 0; b < BONES; b++) qrel(this.off, b * 4, this.q, HOST[b] * 4, now.q, b * 4);
    this.place(); this.was.set(this.at); this.rub.fill(0); this.touch.fill(0);
    for (const p of this.pairs) { const d = Math.hypot(this.at[p[0] * 3] - this.at[p[1] * 3], this.at[p[0] * 3 + 1] - this.at[p[1] * 3 + 1], this.at[p[0] * 3 + 2] - this.at[p[1] * 3 + 2]); p[2] = Math.min(d - 0.001, this.dots[p[0]].r + this.dots[p[1]].r); }
    // whatever the animation did that a real joint would not is allowed at first and taken back over a quarter of a second
    this.slack.fill(1); this.blows.length = 0; this.landed = this.age = this.calm = this.left = this.hitBy = this.knock = 0; this.since = 9;
  }
  /** Hands the pose back to the skeleton. The bones hang from the hips, so nothing can ever stretch. */
  give(f: Frame) {
    const { k } = this;
    for (let b = 0; b < BONES; b++) { qmul(Q, 0, this.q, HOST[b] * 4, this.off, b * 4); for (let m = 0; m < 4; m++) f.q[b * 4 + m] = Q[m]; qnorm(f.q, b * 4); }
    qrot(T, 0, this.q, 0, (k.j[3] - this.com[0]) * k.size, (k.j[4] - this.com[1]) * k.size, (k.j[5] - this.com[2]) * k.size);
    for (let m = 0; m < 3; m++) f.p[m] = this.x[m] + T[m];
    for (let b = 1; b < BONES; b++) follow(k, f, b);
  }
  private place() {
    const { dots, dr, at, x, q } = this;
    for (let i = 0; i < dots.length; i++) { const b = dots[i].b; qrot(at, i * 3, q, b * 4, dr[i * 4], dr[i * 4 + 1], dr[i * 4 + 2]); at[i * 3] += x[b * 3]; at[i * 3 + 1] += x[b * 3 + 1]; at[i * 3 + 2] += x[b * 3 + 2]; }
  }
  /** Where each dot meets the ground. A kerb is felt as a short round edge. */
  private feel(w: World) {
    const { at, floor, nrm, dots } = this;
    for (let i = 0; i < dots.length; i++) {
      const x = at[i * 3], z = at[i * 3 + 2], r = dots[i].r;
      if (at[i * 3 + 1] - r > 0.6) { floor[i] = -9; nrm[i * 3 + 1] = 1; continue; }
      const h = w.height(x, z), d = w.kerb(x, z), o = i * 3; floor[i] = h; nrm[o] = nrm[o + 2] = 0; nrm[o + 1] = 1; this.wall[i * 4 + 3] = 0;
      if (Math.abs(d) > 0.18) continue;
      const e = 0.05, sx = (w.kerb(x + e, z) - w.kerb(x - e, z)) / (2 * e), sz = (w.kerb(x, z + e) - w.kerb(x, z - e)) / (2 * e), l = Math.sqrt(sx * sx + sz * sz); if (l < 0.3) continue;
      const nx = sx / l, nz = sz / l, top = w.height(x - nx * (d + 0.06), z - nz * (d + 0.06)), low = w.height(x - nx * (d - 0.06), z - nz * (d - 0.06));
      if (top - low < 0.04) continue;
      if (at[o + 1] < top) { floor[i] = low; this.wall[i * 4] = nx; this.wall[i * 4 + 1] = nz; this.wall[i * 4 + 2] = x * nx + z * nz - d; this.wall[i * 4 + 3] = 1; }
      else if (d > 0 && d < r) floor[i] = Math.max(low, top - r + Math.sqrt(r * r - d * d)); else floor[i] = d > 0 ? low : top;
    }
  }
  private soft(i: number, x: number, y: number, z: number) { // squared-length weight of a turn about a unit axis
    const { ax, it, il } = this, d = ax[i * 3] * x + ax[i * 3 + 1] * y + ax[i * 3 + 2] * z;
    return it[i] * (x * x + y * y + z * z) + (il[i] - it[i]) * d * d;
  }
  private spin(i: number, x: number, y: number, z: number, s: number) { // turn body i by the angular push s*(x,y,z)
    const { ax, it, il, q } = this, d = (il[i] - it[i]) * (ax[i * 3] * x + ax[i * 3 + 1] * y + ax[i * 3 + 2] * z), h = 0.5 * s, a = (it[i] * x + d * ax[i * 3]) * h, b = (it[i] * y + d * ax[i * 3 + 1]) * h, c = (it[i] * z + d * ax[i * 3 + 2]) * h, o = i * 4, X = q[o], Y = q[o + 1], Z = q[o + 2], W = q[o + 3];
    q[o] = X + a * W + b * Z - c * Y; q[o + 1] = Y + b * W + c * X - a * Z; q[o + 2] = Z + c * W + a * Y - b * X; q[o + 3] = W - a * X - b * Y - c * Z;
  }
  /** Turn body j against its parent i about a unit axis by `angle`; softness 0 is rigid. */
  private twistBy(i: number, j: number, x: number, y: number, z: number, angle: number, soft: number) {
    const s = angle / (this.soft(i, x, y, z) + this.soft(j, x, y, z) + soft);
    this.spin(i, x, y, z, -s); this.spin(j, x, y, z, s);
  }
  private push(i: number, rx: number, ry: number, rz: number, x: number, y: number, z: number) {
    const m = this.im[i], o = i * 3; this.x[o] += x * m; this.x[o + 1] += y * m; this.x[o + 2] += z * m;
    this.spin(i, ry * z - rz * y, rz * x - rx * z, rx * y - ry * x, 1);
  }
  private give1(i: number, rx: number, ry: number, rz: number, x: number, y: number, z: number) { return this.im[i] + this.soft(i, ry * z - rz * y, rz * x - rx * z, rx * y - ry * x); }

  private joints() {
    const { q, ax, axis, x } = this;
    for (let i = 0; i < N; i++) rot(ax, i * 3, q, i * 4, axis[i * 3], axis[i * 3 + 1], axis[i * 3 + 2]);
    for (let i = 1; i < N; i++) {
      const p = UP[i], L = LIMITS[i], o = i * 4, n = i * 3;
      // muscle
      if (this.pull[i] > 0.01) {
        mul(Q, 0, q, p * 4, this.want, o); Q[4] = -Q[0]; Q[5] = -Q[1]; Q[6] = -Q[2]; Q[7] = Q[3]; mul(Q, 8, q, o, Q, 4);
        const s = Q[11] < 0 ? -1 : 1, a = Q[8] * s, b = Q[9] * s, c = Q[10] * s, l = Math.sqrt(a * a + b * b + c * c);
        if (l > 1e-5) this.twistBy(p, i, a / l, b / l, c / l, -2 * Math.atan2(l, Math.abs(Q[11])), 1 / (this.pull[i] * H * H));
      }
      // limits
      const loose = this.slack[i];
      if (loose < 1) {
        const stiff = loose * loose * 800;
        rel(Q, 0, q, p * 4, q, o); if (Q[3] < 0) { Q[0] = -Q[0]; Q[1] = -Q[1]; Q[2] = -Q[2]; Q[3] = -Q[3]; }
        const wx = this.way[n], wy = this.way[n + 1], wz = this.way[n + 2];
        rot(T, 0, q, o, wx, wy, wz); // the child's bone in the world
        if (L.kind === 0) {
          rot(T, 3, q, p * 4, this.mid[n], this.mid[n + 1], this.mid[n + 2]);
          const a = T[1] * T[5] - T[2] * T[4], b = T[2] * T[3] - T[0] * T[5], c = T[0] * T[4] - T[1] * T[3], l = Math.sqrt(a * a + b * b + c * c), lean = Math.atan2(l, T[0] * T[3] + T[1] * T[4] + T[2] * T[5]);
          if (lean > L.cone && l > 1e-6) this.twistBy(p, i, a / l, b / l, c / l, lean - L.cone, stiff);
        } else {
          // fold angle about the hinge, and any sideways lean of the bone out of the plane of the fold
          const hx = this.hinge[n], hy = this.hinge[n + 1], hz = this.hinge[n + 2];
          rot(T, 3, q, p * 4, hx, hy, hz);
          const lean = Math.asin(clamp(T[0] * T[3] + T[1] * T[4] + T[2] * T[5], -1, 1)) - Math.asin(clamp(wx * hx + wy * hy + wz * hz, -1, 1));
          { const a = T[1] * T[5] - T[2] * T[4], b = T[2] * T[3] - T[0] * T[5], c = T[0] * T[4] - T[1] * T[3], l = Math.sqrt(a * a + b * b + c * c) || 1; this.twistBy(p, i, a / l, b / l, c / l, -lean, stiff); }
          const fold = this.fold(i), over = fold < L.fold[0] ? L.fold[0] - fold : fold > L.fold[1] ? L.fold[1] - fold : 0;
          if (over) this.twistBy(p, i, T[3], T[4], T[5], over, stiff);
        }
        const turn = 2 * Math.atan2(Q[0] * wx + Q[1] * wy + Q[2] * wz, Q[3]), over = turn < L.twist[0] ? L.twist[0] - turn : turn > L.twist[1] ? L.twist[1] - turn : 0;
        if (over) this.twistBy(p, i, T[0], T[1], T[2], over, stiff);
      }
    }
    // The joints themselves, last, so that they are what is truest at the end of the step.
    for (let i = 1; i < N; i++) {
      const p = UP[i], n = i * 3;
      rot(T, 6, q, p * 4, this.r1[n], this.r1[n + 1], this.r1[n + 2]); rot(T, 9, q, i * 4, this.r2[n], this.r2[n + 1], this.r2[n + 2]);
      let a = x[p * 3] + T[6] - x[n] - T[9], b = x[p * 3 + 1] + T[7] - x[n + 1] - T[10], c = x[p * 3 + 2] + T[8] - x[n + 2] - T[11]; const l = Math.sqrt(a * a + b * b + c * c);
      if (l < 1e-7) continue;
      a /= l; b /= l; c /= l;
      const s = l / (this.give1(p, T[6], T[7], T[8], a, b, c) + this.give1(i, T[9], T[10], T[11], a, b, c));
      this.push(p, T[6], T[7], T[8], -a * s, -b * s, -c * s); this.push(i, T[9], T[10], T[11], a * s, b * s, c * s);
    }
  }
  /** How far a hinge is folded, radians; 0 is the bind pose. */
  fold(i: number) {
    const n = i * 3; rel(Q, 12, this.q, UP[i] * 4, this.q, i * 4);
    rot(T, 12, Q, 12, this.way[n], this.way[n + 1], this.way[n + 2]);
    const hx = this.hinge[n], hy = this.hinge[n + 1], hz = this.hinge[n + 2], ux = this.way[n], uy = this.way[n + 1], uz = this.way[n + 2];
    return Math.atan2(hx * (uy * T[14] - uz * T[13]) + hy * (uz * T[12] - ux * T[14]) + hz * (ux * T[13] - uy * T[12]), ux * T[12] + uy * T[13] + uz * T[14] - (hx * ux + hy * uy + hz * uz) ** 2);
  }
  private contact(i: number, nx: number, ny: number, nz: number, deep: number, vx: number, vz: number, grip: number, most: number) {
    const b = this.dots[i].b, o = i * 3, { at, was, x } = this;
    const rx = at[o] - x[b * 3] - nx * this.dots[i].r, ry = at[o + 1] - x[b * 3 + 1] - ny * this.dots[i].r, rz = at[o + 2] - x[b * 3 + 2] - nz * this.dots[i].r;
    let mx = at[o] - was[o] - vx * H, my = at[o + 1] - was[o + 1], mz = at[o + 2] - was[o + 2] - vz * H; const into = mx * nx + my * ny + mz * nz;
    const fix = Math.min(deep, Math.max(0, -into) + most * H), s = fix / this.give1(b, rx, ry, rz, nx, ny, nz);
    this.push(b, rx, ry, rz, nx * s, ny * s, nz * s);
    mx -= into * nx; my -= into * ny; mz -= into * nz; const slide = Math.sqrt(mx * mx + my * my + mz * mz);
    if (slide > 1e-7) { mx /= slide; my /= slide; mz /= slide; const t = Math.min(slide / this.give1(b, rx, ry, rz, mx, my, mz), s * grip); this.push(b, rx, ry, rz, -mx * t, -my * t, -mz * t); }
    SLID = slide; INTO = into;
  }
  private meet(world: World) {
    const { at, dots, floor, nrm } = this, m = world.mover;
    this.place();
    for (const [a, b, far] of this.pairs) {
      const A = a * 3, C = b * 3; let x = at[A] - at[C], y = at[A + 1] - at[C + 1], z = at[A + 2] - at[C + 2]; const d = x * x + y * y + z * z;
      if (d >= far * far || d < 1e-8) continue;
      const l = Math.sqrt(d); x /= l; y /= l; z /= l; const i = dots[a].b, j = dots[b].b, X = this.x, rx = at[A] - X[i * 3], ry = at[A + 1] - X[i * 3 + 1], rz = at[A + 2] - X[i * 3 + 2], sx = at[C] - X[j * 3], sy = at[C + 1] - X[j * 3 + 1], sz = at[C + 2] - X[j * 3 + 2];
      const s = Math.min(far - l, 3 * H) / (this.give1(i, rx, ry, rz, x, y, z) + this.give1(j, sx, sy, sz, x, y, z));
      this.push(i, rx, ry, rz, x * s, y * s, z * s); this.push(j, sx, sy, sz, -x * s, -y * s, -z * s);
    }
    for (let i = 0; i < dots.length; i++) {
      const o = i * 3, r = dots[i].r, deep = (floor[i] - at[o + 1]) * nrm[o + 1] + r;
      if (deep > 0) {
        this.contact(i, nrm[o], nrm[o + 1], nrm[o + 2], deep, 0, 0, dots[i].b === 12 || dots[i].b === 15 ? 0.85 : 0.6, deep > 0.03 ? 2.2 : 0.7);
        this.rub[i] += SLID; if (!(this.touch[i] & 1)) { this.touch[i] |= 1; if (-INTO > H && this.blows.length < 48) this.blows.push([dots[i].b, -INTO / H]); this.knock = Math.max(this.knock, (-INTO / H) * MASS[dots[i].b]); }
      }
      if (this.wall[i * 4 + 3]) { const nx = this.wall[i * 4], nz = this.wall[i * 4 + 1], gap = r - (at[o] * nx + at[o + 2] * nz - this.wall[i * 4 + 2]); if (gap > 0) this.contact(i, nx, 0, nz, gap, 0, 0, 0.5, 1.2); }
      for (const [bx, bz, w, l, tall, c, n = 0] of this.close) {
        const k = c ?? 1, px = at[o] - bx, pz = at[o + 2] - bz, dx = px * k - pz * n, dz = px * n + pz * k, ox = Math.abs(dx) - w - r, oz = Math.abs(dz) - l - r;
        if (ox > 0 || oz > 0 || at[o + 1] - r > (c === undefined ? floor[i] : 0) + tall) continue;
        const e = Math.sign(ox > oz ? dx : dz) || 1; if (ox > oz) this.contact(i, e * k, 0, -e * n, -ox, 0, 0, 0.4, 1.2); else this.contact(i, e * n, 0, e * k, -oz, 0, 0, 0.4, 1.2);
      }
    }
    if (!m || this.freed > 0) return;
    const c = Math.cos(m.heading), n = Math.sin(m.heading);
    for (let i = 0; i < dots.length; i++) {
      const o = i * 3, r = dots[i].r, dx = at[o] - m.x, dz = at[o + 2] - m.z; if (Math.abs(dx) > 1.4 || Math.abs(dz) > 1.4 || (m.turn && (dots[i].b === 6 || dots[i].b === 9))) continue; // a hand is never pinned under what tumbles
     
      let lx = dx * c - dz * n, lz = dx * n + dz * c, ly = at[o + 1] - m.y; if (m.turn) { if (Math.abs(ly) > 1.4) continue; TURN[0] = -m.turn[0]; TURN[1] = -m.turn[1]; TURN[2] = -m.turn[2]; TURN[3] = m.turn[3]; rot(T, 12, TURN, 0, dx, ly, dz); lx = T[12]; ly = T[13]; lz = T[14]; }
      for (const [bx, by, bz, hx, hy, hz] of m.boxes) {
        const px = lx - bx, py = ly - by, pz = lz - bz, ex = Math.abs(px) - hx, ey = Math.abs(py) - hy, ez = Math.abs(pz) - hz;
        if (ex > r || ey > r || ez > r) continue;
        let u = 0, v = 0, w = 0, deep = 0;
        const gx = Math.max(0, ex), gy = Math.max(0, ey), gz = Math.max(0, ez), g = Math.sqrt(gx * gx + gy * gy + gz * gz);
        if (g > 0) { if (g >= r) continue; u = (Math.sign(px) * gx) / g; v = (Math.sign(py) * gy) / g; w = (Math.sign(pz) * gz) / g; deep = r - g; }
        else if (ez > ex && ez > ey) { w = Math.sign(pz) || -1; deep = r - ez; } else if (ex > ey) { u = Math.sign(px) || 1; deep = r - ex; } else { v = Math.sign(py) || 1; deep = r - ey; }
        // the point of the scooter that is touched moves with it, and round with it
        const dy = at[o + 1] - m.y, vx = m.vx + m.spin * dz - (m.roll ? m.roll[2] * dy : 0), vz = m.vz - m.spin * dx + (m.roll ? m.roll[0] * dy : 0); if (m.turn) rot(T, 12, m.turn, 0, u, v, w); else { T[12] = u * c + w * n; T[13] = v; T[14] = -u * n + w * c; }
        this.contact(i, T[12], T[13], T[14], deep, vx, vz, 0.35, this.at[o + 1] - r < floor[i] + 0.02 && dots[i].b > 10 ? 1 : m.turn ? 1.1 : 2.4); this.touch[i] |= 2; this.hitBy = this.age;
        break;
      }
    }
  }
  private step(world: World) {
    const { x, q, v, w, px, pq } = this;
    this.was.set(this.at); px.set(x); pq.set(q);
    for (let i = 0; i < N; i++) {
      const n = i * 3; v[n + 1] -= 9.81 * H;
      x[n] += v[n] * H; x[n + 1] += v[n + 1] * H; x[n + 2] += v[n + 2] * H;
      const o = i * 4, a = w[n] * H * 0.5, b = w[n + 1] * H * 0.5, c = w[n + 2] * H * 0.5, X = q[o], Y = q[o + 1], Z = q[o + 2], W = q[o + 3];
      q[o] = X + a * W + b * Z - c * Y; q[o + 1] = Y + b * W + c * X - a * Z; q[o + 2] = Z + c * W + a * Y - b * X; q[o + 3] = W - a * X - b * Y - c * Z;
      norm(q, o);
    }
    this.joints(); this.meet(world);
    // Once the tumble is over, what is left of it is soaked up by cloth and flesh.
    const spent = this.landed ? clamp((this.age - this.landed - 0.35) / 0.6, 0, 1) : 0, still = 1 - spent * 5 * H, quiet = 1 - spent * 9 * H;
    for (let i = 0; i < N; i++) {
      const n = i * 3, o = i * 4; norm(q, o);
      for (let m = 0; m < 3; m++) v[n + m] = (x[n + m] - px[n + m]) / H;
      Q[4] = -pq[o]; Q[5] = -pq[o + 1]; Q[6] = -pq[o + 2]; Q[7] = pq[o + 3]; mul(Q, 0, q, o, Q, 4); const f = (Q[3] < 0 ? -2 : 2) / H;
      for (let m = 0; m < 3; m++) w[n + m] = Q[m] * f;
      // nothing on a street is ever moved faster than this
      const s = Math.sqrt(v[n] * v[n] + v[n + 1] * v[n + 1] + v[n + 2] * v[n + 2]), t = Math.sqrt(w[n] * w[n] + w[n + 1] * w[n + 1] + w[n + 2] * w[n + 2]); if (s > 11) { v[n] *= 11 / s; v[n + 1] *= 11 / s; v[n + 2] *= 11 / s; } if (t > 26) { w[n] *= 26 / t; w[n + 1] *= 26 / t; w[n + 2] *= 26 / t; }
      if (spent) for (let m = 0; m < 3; m++) { v[n + m] *= still; w[n + m] *= quiet; }
    }
    for (let i = 1; i < N; i++) { // flesh and tendon: neighbours come to move alike
      const p = UP[i], n = i * 3, a = p * 3, k = Math.min(0.5, this.hold[i] * H); if (k <= 0) continue;
      const si = this.it[i] / (this.it[i] + this.it[p]), sp = 1 - si;
      for (let m = 0; m < 3; m++) { const d = (w[n + m] - w[a + m]) * k; w[n + m] -= d * si; w[a + m] += d * sp; }
    }
    this.age += H;
  }
  /** Advances by dt. The remainder, at most one step, waits for the next frame. */
  run(dt: number, world: World) {
    this.left = Math.min(this.left + dt, 0.07); this.close.length = 0; for (const s of world.solids) { const e = s.length > 5 ? s[2] + s[3] : 0; if (Math.abs(s[0] - this.x[0]) < (e || s[2]) + 1.7 && Math.abs(s[1] - this.x[2]) < (e || s[3]) + 1.7) this.close.push(s); }
    const m = world.mover, x0 = m ? m.x : 0, z0 = m ? m.z : 0, n = Math.floor(this.left / H);
    for (let i = 1; i < N; i++) this.slack[i] = Math.max(0, 1 - this.age / 0.22) * (this.age === 0 ? 1 : 0.98);
    for (let k = 0; k < n; k++) {
      if (++this.since >= 4) { this.place(); this.feel(world); this.since = 0; }
      if (m) { const back = (n - 1 - k) * H; m.x = x0 - m.vx * back; m.z = z0 - m.vz * back; }
      this.step(world);
    }
    if (m) { m.x = x0; m.z = z0; }
    this.left -= n * H;
    // somebody caught between the scooter and the street: flesh gives, so the scooter lets go for a moment
    this.freed = Math.max(0, this.freed - dt);
    if (m) for (let i = 1; i < N; i++) { const p = UP[i] * 3, o = i * 3; qrot(T, 6, this.q, UP[i] * 4, this.r1[o], this.r1[o + 1], this.r1[o + 2]); qrot(T, 9, this.q, i * 4, this.r2[o], this.r2[o + 1], this.r2[o + 2]); const a = this.x[p] + T[6] - this.x[o] - T[9], b = this.x[p + 1] + T[7] - this.x[o + 1] - T[10], c = this.x[p + 2] + T[8] - this.x[o + 2] - T[11]; if (a * a + b * b + c * c > 0.0012) { this.freed = 0.12; break; } }
    // at rest: nothing has gone anywhere for a while
    this.watch += dt; let far = 0; for (let i = 0; i < N * 3; i++) far = Math.max(far, Math.abs(this.x[i] - this.last[i]) * (i < 9 ? 2 : 1));
    if (far > 0.034) { this.last.set(this.x); this.watch = 0; } this.calm = this.landed ? this.watch : 0;
    for (const p of this.pairs) p[2] = Math.min(this.dots[p[0]].r + this.dots[p[1]].r, p[2] + dt * 0.4);
  }
  /** A shove through the middle of the body, metres a second. */
  shove(x: number, y: number, z: number, from = 0, to = N) { for (let i = from; i < to; i++) { this.v[i * 3] += x; this.v[i * 3 + 1] += y; this.v[i * 3 + 2] += z; } }
  /** Adds one movement to the whole body, as if it were solid: a speed, and a turn about its middle. */
  fling(x: number, y: number, z: number, a: number, b: number, c: number) {
    let m = 0, mx = 0, my = 0, mz = 0; for (let i = 0; i < N; i++) { m += MASS[i]; mx += this.x[i * 3] * MASS[i]; my += this.x[i * 3 + 1] * MASS[i]; mz += this.x[i * 3 + 2] * MASS[i]; } mx /= m; my /= m; mz /= m;
    for (let i = 0; i < N; i++) { const n = i * 3, rx = this.x[n] - mx, ry = this.x[n + 1] - my, rz = this.x[n + 2] - mz; this.v[n] += x + b * rz - c * ry; this.v[n + 1] += y + c * rx - a * rz; this.v[n + 2] += z + a * ry - b * rx; this.w[n] += a; this.w[n + 1] += b; this.w[n + 2] += c; }
  }
  /** The middle of the whole body: its height and how fast that rises. */
  get middle() { let m = 0, y = 0, v = 0; for (let i = 0; i < N; i++) { m += MASS[i]; y += this.x[i * 3 + 1] * MASS[i]; v += this.v[i * 3 + 1] * MASS[i]; } return { y: y / m, v: v / m }; }
  /** Sees to it that the middle of the body never rises above `top`. */
  tame(top: number) { const { y, v } = this.middle, most = Math.sqrt(Math.max(0, top - y) * 19.62); if (v > most) this.shove(0, most - v, 0); }
  /** Where a dot was last pressed, in the bind pose: the place on the clothes that got dirty. */
  mark(i: number, out: Float32Array) { const b = this.dots[i].b; qrot(T, 0, this.q, b * 4, 0, 1, 0); Q[0] = -this.q[b * 4]; Q[1] = -this.q[b * 4 + 1]; Q[2] = -this.q[b * 4 + 2]; Q[3] = this.q[b * 4 + 3]; qrot(T, 0, Q, 0, 0, -1, 0); const s = 1 / this.k.size, d = this.dots[i]; out[0] = this.com[b * 3] + (d.x + T[0] * d.r) * s; out[1] = this.com[b * 3 + 1] + (d.y + T[1] * d.r) * s; out[2] = this.com[b * 3 + 2] + (d.z + T[2] * d.r) * s; }

  /** For the test: the worst joint gap (m), limit overrun (degrees), and depth of any dot under the ground (m). */
  audit(world: World) {
    let gap = 0, over = 0, deep = 0, where = 0, dot = 0, joint = 0; this.place(); this.feel(world);
    for (let i = 1; i < N; i++) {
      const p = UP[i], n = i * 3, L = LIMITS[i]; qrot(T, 6, this.q, p * 4, this.r1[n], this.r1[n + 1], this.r1[n + 2]); qrot(T, 9, this.q, i * 4, this.r2[n], this.r2[n + 1], this.r2[n + 2]);
      const g = Math.hypot(this.x[p * 3] + T[6] - this.x[n] - T[9], this.x[p * 3 + 1] + T[7] - this.x[n + 1] - T[10], this.x[p * 3 + 2] + T[8] - this.x[n + 2] - T[11]); if (g > gap) { gap = g; joint = i; }
      let e = 0; if (L.kind) { const f = this.fold(i); e = Math.max(L.fold[0] - f, f - L.fold[1]); } else { qrot(T, 0, this.q, i * 4, this.way[n], this.way[n + 1], this.way[n + 2]); qrot(T, 3, this.q, p * 4, this.mid[n], this.mid[n + 1], this.mid[n + 2]); e = Math.acos(clamp(T[0] * T[3] + T[1] * T[4] + T[2] * T[5], -1, 1)) - L.cone; }
      if (e > over) { over = e; where = i; }
    }
    this.dots.forEach((d, i) => { const e = this.floor[i] + d.r - this.at[i * 3 + 1]; if (e > deep) { deep = e; dot = i; } });
    return { gap, over: over / D, where, deep, dot, joint };
  }
  get facing() { qrot(T, 15, this.q, P.chest * 4, 0, 0, 1); qrot(T, 18, this.q, P.chest * 4, 0, 1, 0); return { fx: T[15], fy: T[16], fz: T[17], ux: T[18], uy: T[19], uz: T[20] }; }
}
export { UP, PIVOT, MASS };
