import type * as T from "three";

import type { Cast } from "../../parts/people/rig";
import { qbasis, qmix, qmul, qnorm, qrel, qrot, smooth } from "../fall/maths";
import { skeleton as skel, type Frame, type Skel } from "../fall/skeleton";
import type { PoseName, Rig } from "../rider/load";
import type { Skeleton } from "../rider/pose";

/**
 * The rider as the falling people know a person: 23 bones instead of his 64. Everything that falls, gets up and walks works on those 23;
 * `write` hands the pose back to the full skeleton, spreading twists along arms, legs and neck and closing the fingers.
 */
const FROM = ["root", "root", "spine04", "spine02", "spine01", "neck01", "neck03", "clavicle.L", "upperarm01.L", "lowerarm01.L", "wrist.L", "clavicle.R", "upperarm01.R", "lowerarm01.R", "wrist.R", "upperleg01.L", "lowerleg01.L", "foot.L", "toe.L", "upperleg01.R", "lowerleg01.R", "foot.R", "toe.R"];
// The bone whose turn is the honest one: the lower half of an upper arm or thigh carries all of its twist.
const TURN = FROM.map((n) => n.replace("upperarm01", "upperarm02").replace("upperleg01", "upperleg02").replace("neck03", "head").replace("neck01", "spine01"));
/** Between these two of the 23 (a, b), this far along. */
const BETWEEN: [string, number, number, number][] = [["spine05", 1, 2, 0.5], ["spine03", 2, 3, 0.5], ["neck01", 4, 6, 0.3], ["neck02", 4, 6, 0.52], ["neck03", 4, 6, 0.78]];
const HALF = [["upperarm01.L", 7, 8], ["upperarm01.R", 11, 12], ["upperleg01.L", 1, 15], ["upperleg01.R", 1, 19]] as const, WRING = [["lowerarm02.L", 9, 10], ["lowerarm02.R", 13, 14], ["lowerleg02.L", 16, 17], ["lowerleg02.R", 20, 21]] as const;

export type Body = ReturnType<typeof body>;
export const body = (rig: Rig, bones: Skeleton) => {
  const N = rig.names.length, id = bones.id, up = rig.up, head = Float64Array.from(rig.head.flat()), step = Float64Array.from(rig.step.flat()), at = FROM.map((n) => id[n]), turn = TURN.map((n) => id[n]);
  const joint = at.flatMap((i) => rig.head[i]), k: Skel = skel({ joint, eye: [0.031, 1.69, 0.13] } as unknown as Cast, 1);
  const q = new Float64Array(N * 4), p = new Float64Array(N * 3), dq = new Float64Array(N * 4), dp = new Float64Array(N * 3), Q = new Float64Array(16), V = new Float64Array(12), known = new Int8Array(N).fill(-1);
  at.forEach((i, b) => { if (b) known[i] = b; });
  const fingers = rig.names.flatMap((n, i) => (n.startsWith("finger") ? [i] : [])), local = (pose: PoseName, i: number) => rig.poses[pose].quats[i];
  // the open left hand of the wave, and its mirror image, against the fist round the bars
  const open = new Float64Array(N * 4), fist = new Float64Array(N * 4);
  for (const i of fingers) { const left = rig.names[i].endsWith(".L"), w = local("wave", id[rig.names[i].replace(".R", ".L")]); open.set(left ? w : [w[0], -w[1], -w[2], w[3]], i * 4); fist.set(local("sit", i), i * 4); }
  const place = (i: number) => { qrot(V, 0, q, up[i] * 4, step[i * 3], step[i * 3 + 1], step[i * 3 + 2]); for (let m = 0; m < 3; m++) p[i * 3 + m] = p[up[i] * 3 + m] + V[m]; };
  const swing = (o: number, parent: number, child: number, f: Frame) => { // the parent's turn, plus the shortest swing that brings the bone where it is, plus half of the twist
    const a = at[child] * 3, e = at[child + 1] * 3, x = head[e] - head[a], y = head[e + 1] - head[a + 1], z = head[e + 2] - head[a + 2], l = Math.hypot(x, y, z);
    qrot(V, 0, f.q, parent * 4, x / l, y / l, z / l); qrot(V, 3, f.q, child * 4, x / l, y / l, z / l);
    Q[0] = V[1] * V[5] - V[2] * V[4]; Q[1] = V[2] * V[3] - V[0] * V[5]; Q[2] = V[0] * V[4] - V[1] * V[3]; Q[3] = 1 + V[0] * V[3] + V[1] * V[4] + V[2] * V[5]; if (Q[3] < 1e-3) { for (let m = 0; m < 4; m++) q[o * 4 + m] = f.q[child * 4 + m]; return; }
    qnorm(Q, 0); qmul(Q, 4, Q, 0, f.q, parent * 4); qmix(q, o * 4, Q, 4, f.q, child * 4, 0.5);
  };
  const wring = (o: number, a: number, b: number, f: Frame) => { // the forearm turns with the hand, but only about itself
    const i = at[a] * 3, e = at[b] * 3, x = head[e] - head[i], y = head[e + 1] - head[i + 1], z = head[e + 2] - head[i + 2], l = Math.hypot(x, y, z);
    qrel(Q, 0, f.q, a * 4, f.q, b * 4); const d = (Q[0] * x + Q[1] * y + Q[2] * z) / l, w = Q[3] < 0 ? -1 : 1, t = Math.atan2(d * w, Q[3] * w) * 0.55, s = Math.sin(t) / l; Q[0] = x * s; Q[1] = y * s; Q[2] = z * s; Q[3] = Math.cos(t); qmul(q, o * 4, f.q, a * 4, Q, 0);
  };
  const halves = HALF.map(([n, a, b]) => [id[n], a, b] as const), wrings = WRING.map(([n, a, b]) => [id[n], a, b] as const), between = BETWEEN.map(([n, a, b, t]) => [id[n], a, b, t] as const), grips = [0, 0];
  const done = new Int8Array(N); for (const i of [...at, ...turn, ...fingers, ...halves.map((h) => h[0]), ...wrings.map((h) => h[0]), ...between.map((h) => h[0])]) done[i] = 1;
  const hands = fingers.map((i) => (rig.names[i].endsWith(".L") ? 0 : 1)), straight = turn.map((i, b) => [i, b] as const).filter(([, b]) => b && b !== 5);
  const fill = (f: Frame) => {
    for (const [i, b] of straight) for (let m = 0; m < 4; m++) q[i * 4 + m] = f.q[b * 4 + m];
    for (const [i, a, b, t] of between) qmix(q, i * 4, f.q, a * 4, f.q, b * 4, t);
    for (const [i, a, b] of halves) swing(i, a, b, f);
    for (const [i, a, b] of wrings) wring(i, a, b, f);
    for (let i = 0; i < N; i++) { const b = known[i]; if (b >= 0) for (let m = 0; m < 3; m++) p[i * 3 + m] = f.p[b * 3 + m]; else if (i) place(i); if (i && !done[i]) for (let m = 0; m < 4; m++) q[i * 4 + m] = q[up[i] * 4 + m]; }
    fingers.forEach((i, n) => { const g = grips[hands[n]]; qmix(Q, 0, open, i * 4, fist, i * 4, g); qmul(q, i * 4, q, up[i] * 4, Q, 0); place(i); });
  };
  /** The pose the riding code has just worked out, carried into the world by the scooter's body. */
  const world = (m: T.Matrix4, oq: Float64Array, op: Float64Array) => {
    const e = m.elements, r = Q; // the scooter's body never scales
    { const t = e[0] + e[5] + e[10]; if (t > 0) { const s = 2 * Math.sqrt(t + 1); r[12] = (e[6] - e[9]) / s; r[13] = (e[8] - e[2]) / s; r[14] = (e[1] - e[4]) / s; r[15] = s / 4; } else if (e[0] > e[5] && e[0] > e[10]) { const s = 2 * Math.sqrt(1 + e[0] - e[5] - e[10]); r[12] = s / 4; r[13] = (e[4] + e[1]) / s; r[14] = (e[8] + e[2]) / s; r[15] = (e[6] - e[9]) / s; } else if (e[5] > e[10]) { const s = 2 * Math.sqrt(1 + e[5] - e[0] - e[10]); r[12] = (e[4] + e[1]) / s; r[13] = s / 4; r[14] = (e[9] + e[6]) / s; r[15] = (e[8] - e[2]) / s; } else { const s = 2 * Math.sqrt(1 + e[10] - e[0] - e[5]); r[12] = (e[8] + e[2]) / s; r[13] = (e[9] + e[6]) / s; r[14] = s / 4; r[15] = (e[1] - e[4]) / s; } }
    for (let i = 0; i < N; i++) {
      const t = bones.turn[i], a = bones.at[i]; r[8] = t.x; r[9] = t.y; r[10] = t.z; r[11] = t.w; qmul(oq, i * 4, r, 12, r, 8);
      op[i * 3] = e[0] * a.x + e[4] * a.y + e[8] * a.z + e[12]; op[i * 3 + 1] = e[1] * a.x + e[5] * a.y + e[9] * a.z + e[13]; op[i * 3 + 2] = e[2] * a.x + e[6] * a.y + e[10] * a.z + e[14];
    }
  };
  const lq = new Float64Array(N * 4), lp = new Float64Array(N * 3);
  const put = (rows: Float32Array) => {
    for (let i = 0; i < N; i++) {
      const o = i * 16, a = q[i * 4], b = q[i * 4 + 1], c = q[i * 4 + 2], w = q[i * 4 + 3], x = head[i * 3], y = head[i * 3 + 1], z = head[i * 3 + 2];
      const m0 = 1 - 2 * (b * b + c * c), m1 = 2 * (a * b + c * w), m2 = 2 * (a * c - b * w), m4 = 2 * (a * b - c * w), m5 = 1 - 2 * (a * a + c * c), m6 = 2 * (b * c + a * w), m8 = 2 * (a * c + b * w), m9 = 2 * (b * c - a * w), m10 = 1 - 2 * (a * a + b * b);
      rows[o] = m0; rows[o + 1] = m1; rows[o + 2] = m2; rows[o + 3] = 0; rows[o + 4] = m4; rows[o + 5] = m5; rows[o + 6] = m6; rows[o + 7] = 0; rows[o + 8] = m8; rows[o + 9] = m9; rows[o + 10] = m10; rows[o + 11] = 0;
      rows[o + 12] = p[i * 3] - m0 * x - m4 * y - m8 * z; rows[o + 13] = p[i * 3 + 1] - m1 * x - m5 * y - m9 * z; rows[o + 14] = p[i * 3 + 2] - m2 * x - m6 * y - m10 * z; rows[o + 15] = 1;
    }
  };
  let keep = 0;
  const get = (sq: Float64Array, sp: Float64Array, f: Frame) => { for (let b = 0; b < 23; b++) { for (let m = 0; m < 4; m++) f.q[b * 4 + m] = sq[turn[b] * 4 + m]; for (let m = 0; m < 3; m++) f.p[b * 3 + m] = sp[at[b] * 3 + m]; } for (let m = 0; m < 4; m++) f.q[4 * 5 + m] = f.q[4 * 4 + m]; };
  return {
    k, grips, q, p,
    /** Reads back the matrices of a frame that has been drawn; `row` is where they begin. */
    was(rows: Float32Array, row: number, f: Frame) {
      for (let b = 0; b < 23; b++) {
        let o = row + turn[b] * 16; qbasis(f.q, b * 4, rows[o], rows[o + 1], rows[o + 2], rows[o + 4], rows[o + 5], rows[o + 6], rows[o + 8], rows[o + 9], rows[o + 10]); qnorm(f.q, b * 4);
        const i = at[b] * 3; o = row + at[b] * 16; for (let m = 0; m < 3; m++) f.p[b * 3 + m] = rows[o + m] * head[i] + rows[o + 4 + m] * head[i + 1] + rows[o + 8 + m] * head[i + 2] + rows[o + 12 + m];
      }
      for (let m = 0; m < 4; m++) f.q[20 + m] = f.q[16 + m];
    },
    /** Reads the riding pose into 23 bones. */
    live(m: T.Matrix4, f: Frame) { world(m, lq, lp); get(lq, lp, f); },
    /** From here on the pose is ours; whatever 23 bones cannot say about the present one is kept and let go little by little. */
    seize(f: Frame) { grips[0] = grips[1] = 1; fill(f); for (let i = 0; i < N; i++) { qrel(dq, i * 4, q, i * 4, lq, i * 4); for (let m = 0; m < 3; m++) dp[i * 3 + m] = lp[i * 3 + m] - p[i * 3 + m]; } keep = 1; },
    /** `rest`: how much of the kept difference remains; `home`: how far the pose has gone over to the riding one (after `live`). */
    write(f: Frame, rows: Float32Array, rest: number, home: number) {
      fill(f);
      if (keep && rest > 0) for (let i = 0; i < N; i++) { Q[0] = Q[1] = Q[2] = 0; Q[3] = 1; qmix(Q, 4, Q, 0, dq, i * 4, rest); qmul(Q, 8, q, i * 4, Q, 4); for (let m = 0; m < 4; m++) q[i * 4 + m] = Q[8 + m]; for (let m = 0; m < 3; m++) p[i * 3 + m] += dp[i * 3 + m] * rest; }
      if (home > 0) for (let i = 0; i < N; i++) { qmix(q, i * 4, q, i * 4, lq, i * 4, home); for (let m = 0; m < 3; m++) p[i * 3 + m] += (lp[i * 3 + m] - p[i * 3 + m]) * home; }
      put(rows);
    },
    /** How far the clothes should fall as they do on somebody standing: 0 seated, 1 upright. */
    tall(f: Frame) { let s = 0; for (const [a, b] of [[15, 16], [19, 20]]) { const x = f.p[b * 3] - f.p[a * 3], y = f.p[b * 3 + 1] - f.p[a * 3 + 1], z = f.p[b * 3 + 2] - f.p[a * 3 + 2], l = Math.hypot(x, y, z) || 1; qrot(V, 6, f.q, 4, 0, -1, 0); s += Math.acos(Math.max(-1, Math.min(1, (x * V[6] + y * V[7] + z * V[8]) / l))) / 2; } return smooth(1.25, 0.35, s); },
    /** How far the arms are out ahead or up: 0 hanging, 1 level or higher. */
    out(f: Frame) { let s = 0; for (const [a, b] of [[8, 9], [12, 13]]) { const x = f.p[b * 3] - f.p[a * 3], y = f.p[b * 3 + 1] - f.p[a * 3 + 1], z = f.p[b * 3 + 2] - f.p[a * 3 + 2], l = Math.hypot(x, y, z) || 1; qrot(V, 6, f.q, 20, 0, -1, 0); s += Math.acos(Math.max(-1, Math.min(1, (x * V[6] + y * V[7] + z * V[8]) / l))) / 2; } return smooth(0.45, 1.5, s); },
  };
};
