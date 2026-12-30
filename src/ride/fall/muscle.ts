import { clamp, qaxis, qeuler, qpair, qrot, smooth } from "./maths";
import { P, type Ragdoll } from "./ragdoll";

/** What a body does about it. Nobody falls like a sack: arms go out, the chin tucks, the legs pedal, and only then does everything let go. */
export type Nerve = { seed: number; hard: number; sharp: number;
  /** knocked over low rather than thrown: legs trail, arms go for the ground instead of the sky */
  low?: boolean };
const T = new Float64Array(12), Q = new Float64Array(12), A = new Float64Array(6);
const set = (r: Ragdoll, i: number, x: number, y: number, z: number, pull: number, hold: number) => { const q = qeuler(x, y, z); for (let m = 0; m < 4; m++) r.want[i * 4 + m] = q[m]; r.pull[i] = pull; r.hold[i] = hold; };
const bend = (r: Ragdoll, i: number, h: number, angle: number, pull: number, hold: number) => { qaxis(r.want, i * 4, r.k.hinge[h], r.k.hinge[h + 1], r.k.hinge[h + 2], angle); r.pull[i] = pull; r.hold[i] = hold; };
/** Points an upper arm along a world direction, its elbow folding toward a pole; returned in the axes of the chest. */
const aim = (r: Ragdoll, s: number, x: number, y: number, z: number, px: number, py: number, pz: number, pull: number, hold: number) => {
  const c = P.chest * 4; Q[0] = -r.q[c]; Q[1] = -r.q[c + 1]; Q[2] = -r.q[c + 2]; Q[3] = r.q[c + 3];
  qrot(A, 0, Q, 0, x, y, z); qrot(A, 3, Q, 0, py * z - pz * y, pz * x - px * z, px * y - py * x);
  const i = s ? P.armR : P.armL; qpair(r.want, i * 4, r.k.dir, s * 6, r.k.hinge, s * 3, A, 0, A, 3); r.pull[i] = pull; r.hold[i] = hold;
};
export const muscles = (r: Ragdoll, n: Nerve, ground: number) => {
  const t = r.age, c = P.chest, s = r.k.size, vx = r.v[c * 3], vy = r.v[c * 3 + 1], vz = r.v[c * 3 + 2], high = (r.x[c * 3 + 1] - ground) / s;
  qrot(T, 0, r.q, c * 4, 0, 1, 0); qrot(T, 3, r.q, c * 4, 0, 0, 1); qrot(T, 6, r.q, 0, 0, 0, 1);
  // the way the top of the body is going over
  let dx = T[0] * 2.2 + vx * 0.3, dz = T[2] * 2.2 + vz * 0.3; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
  const fl = Math.hypot(T[3], T[5]) || 1, fx = T[3] / fl, fz = T[5] / fl, fore = dx * fx + dz * fz, left = dx * fz - dz * fx;
  const landed = r.touch.some((v, i) => (v & 1) === 1 && r.dots[i].b < 4) ? 1 : 0;
  if (landed && !r.landed) r.landed = t; if (!landed) r.landed = 0;
  const since = r.landed ? t - r.landed : 0, tense = 1 - smooth(0.12, 0.75, since), speed = Math.hypot(vx, vy, vz);
  // alarm: how much of the first jolt is still in them; reach: how soon the ground comes
  const alarm = (1 - smooth(0.16, 0.42, t)) * (1 - landed), reach = smooth(1.5, 1.05, high) * (1 - smooth(0.05, 0.4, since)), roll = landed * smooth(1.2, 3, speed) * tense;
  const k = 0.12 + 0.88 * tense, wob = Math.sin(t * 13 + n.seed * 7) * tense, wob2 = Math.sin(t * 11 + n.seed * 3 + 1.7) * tense;

  // trunk: folds over the blow, then curls a little so the back takes it and not the head
  const curl = fore > 0 ? 0.1 - reach * 0.18 : 0.16 + reach * 0.16;
  set(r, 1, curl + roll * 0.16, 0, -left * 0.1, 210 * k + 14, 9 + 14 * (1 - tense)); set(r, 2, curl + roll * 0.16, -left * 0.12, -left * 0.12, 190 * k + 12, 9 + 14 * (1 - tense));
  // head: away from the ground, always
  const chin = fore > 0.25 ? -0.5 * reach : 0.62 * reach + 0.12;
  set(r, 3, chin * (0.4 + 0.6 * tense) + roll * 0.3, left * 0.35 * reach, left * 0.5 * reach * (Math.abs(fore) < 0.8 ? 1 : 0.4), 46 * k + 3.5, 13);

  for (let e = 0; e < 2; e++) {
    const g = e ? -1 : 1, a = 4 + e * 3, sx = T[3 + 2] / fl * g, sz = -T[3] / fl * g; // out to that side: left is up x fore
    const near = clamp(0.5 + left * g * 0.9, 0, 1); // the arm on the side the ground is coming from does most of the work
    const up = n.low ? alarm * (-0.2 + 0.2 * near) - (1 - alarm) * 0.55 : alarm * (0.45 + 0.35 * near) + (1 - alarm) * -0.1, w = (e ? wob : wob2) * 0.4 * (1 - reach);
    // thrown out and round, then down and toward the ground
    let x = (sx * (0.8 + 0.2 * n.sharp) + fx * (0.45 + w)) * (1 - reach) + (dx * 0.85 + sx * 0.4) * reach, y = (up + w * 0.5) * (1 - reach) - 0.86 * reach, z = (sz * (0.8 + 0.2 * n.sharp) + fz * (0.45 + w)) * (1 - reach) + (dz * 0.85 + sz * 0.4) * reach;
    // rolling: arms come in across the chest
    if (roll > 0) { x += (fx * 0.9 - sx * 0.25 - x) * roll; y += (-0.45 - y) * roll; z += (fz * 0.9 - sz * 0.25 - z) * roll; }
    // spent: they lie where they fall
    const p = landed ? (roll > 0.3 ? 40 : 60 * (1 - smooth(0.02, 0.3, since)) * near + 34 * tense + 1.2) : (n.low ? 90 : 58) + 40 * reach * near;
    aim(r, e, x, y, z, -fx * 0.5 + sx * 0.4, -0.6, -fz * 0.5 + sz * 0.4, p, landed ? 3 + 6 * (1 - tense) : 5);
    // elbows give when the hand meets the ground: a straight arm is a broken arm
    const el = 0.35 + 0.5 * alarm + 0.95 * roll + (landed ? 0.35 : 0) + 0.15 * (e ? wob2 : wob);
    bend(r, a + 1, e * 3, el, landed ? 20 * tense + 1.4 : 30 + 26 * reach, landed ? 4 + 5 * (1 - tense) : 4);
    set(r, a + 2, 0, 0, 0, 0, 7); // the wrist is cocked back to meet the ground with the palm
    { const q = r.want, o = (a + 2) * 4, h = r.k.hinge; qaxis(q, o, h[e * 3], h[e * 3 + 1], h[e * 3 + 2], -0.75 * reach + 0.18 * (1 - reach)); r.pull[a + 2] = 7 * tense + 1.2; }
  }
  // legs: they hold for an instant, buckle, pedal in the air, then one stays drawn up
  const air = (1 - landed) * smooth(0.02, 0.15, t), lead = n.seed % 1 < 0.5 ? 1 : 0, back = clamp(-fore, 0, 1);
  for (let e = 0; e < 2; e++) {
    const i = 10 + e * 3, one = e === lead ? 1 : 0, g = e ? -1 : 1, pedal = Math.sin(t * 9 + e * Math.PI + n.seed * 5) * (n.low ? 0.16 : 0.42) * air;
    const hip = 0.12 + air * (n.low ? 0.12 + 0.26 * one : 0.4 + 0.6 * one + back * 0.4) + pedal + roll * 0.75 + (landed ? 0.18 + 0.34 * one : 0), knee = 0.22 + air * (n.low ? 0.2 + 0.4 * one : 0.45 + 0.75 * one) - pedal * 0.8 + roll * 0.9 + (landed ? 0.25 + 0.75 * one : 0);
    const h = landed ? 125 * tense + 6 : 110; set(r, i, -hip, g * 0.12, g * (0.06 + 0.1 * (landed ? one : 0)), h, landed ? 5 + 7 * (1 - tense) : 5);
    bend(r, i + 1, 6 + e * 3, knee, landed ? 90 * tense + 4 : 80, landed ? 5 + 6 * (1 - tense) : 4);
    set(r, i + 2, 0.32 * air + 0.2 * landed, 0, 0, 12 * tense + 3, 8);
  }
  // and at last nothing pulls at all: the joints only drag
  const limp = smooth(0.6, 1.05, since); if (limp > 0) for (let i = 1; i < 16; i++) { r.pull[i] *= 1 - limp; r.hold[i] += 26 * limp; }
};
