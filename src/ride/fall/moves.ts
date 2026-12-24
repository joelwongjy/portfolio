import { clamp, qmul, qrot, qeuler, smooth } from "./maths";
import { C, type Skel } from "./skeleton";
import { bow, chestAt, dirIn, elbow, hand, headAt, hipAt, lean, palm } from "./craft";

// Shapes laid over a living pose. Each takes the stance the person is already in and bends it, so nothing ever pops.
type Ground = (x: number, z: number) => number;

/** Feet that stay where they are put, and take a step when the body has gone too far from them. */
export class Feet {
  private at = new Float32Array(6); private from = new Float32Array(6); private to = new Float32Array(6); private t = [1, 1]; private long = [0.3, 0.3]; private last = 0; on = false;
  begin(c: Float32Array) { for (let i = 0; i < 6; i++) this.at[i] = c[C.foot + i]; this.t[0] = this.t[1] = 1; this.on = true; }
  /** `c` holds the feet where the body would like them; vx, vz is how the body moves. */
  tread(k: Skel, c: Float32Array, dt: number, vx: number, vz: number, ground: Ground, floor: number, quick = 1) {
    if (!this.on) this.begin(c);
    const v = Math.hypot(vx, vz), s = k.size, gap = [0, 1].map((e) => Math.hypot(c[C.foot + e * 3] - this.at[e * 3], c[C.foot + e * 3 + 2] - this.at[e * 3 + 2]));
    for (let e = 0; e < 2; e++) {
      const o = 1 - e, i = e * 3, h = C.foot + i, up = c[h + 1] - floor; // how high this foot stands over the ground in the pose itself
      if (this.t[e] >= 1 && gap[e] > (v > 0.4 ? 0.16 : 0.07) * s && (this.t[o] >= 1 || (gap[e] > 0.6 * s && this.t[o] > 0.45)) && !(gap[o] > gap[e] + 0.02 && this.t[o] >= 1)) {
        for (let m = 0; m < 3; m++) this.from[i + m] = this.at[i + m]; this.t[e] = 0; this.long[e] = clamp(0.34 - v * 0.055, 0.16, 0.34) / quick; this.last = e;
      }
      if (this.t[e] < 1) {
        this.t[e] = Math.min(1, this.t[e] + dt / this.long[e]);
        const u = this.t[e], left = (1 - u) * this.long[e], ahead = 0.1, r = u * u * (3 - 2 * u), X = c[h] + vx * (left + ahead), Z = c[h + 2] + vz * (left + ahead);
        this.to[i] = X; this.to[i + 2] = Z;
        this.at[i] = this.from[i] + (X - this.from[i]) * r; this.at[i + 2] = this.from[i + 2] + (Z - this.from[i + 2]) * r;
        const lift = Math.sin(Math.PI * Math.min(1, u * 1.04)) * (0.05 + Math.min(0.13, v * 0.05)) * s, y0 = this.from[i + 1], y1 = ground(X, Z) + up; this.at[i + 1] = y0 + (y1 - y0) * smooth(0.1, 0.6, u) + lift;
        const tip = Math.sin(Math.PI * u) * 0.5 * Math.min(1, v / 1.5) * (u < 0.5 ? 1 : -0.4); if (Math.abs(tip) > 0.01) { const yaw = Math.atan2(c[C.footFore + i], c[C.footFore + i + 2]); lean(c, C.footUp + i, C.footFore + i, yaw, tip, 0, 0); }
      } else this.at[i + 1] += (ground(this.at[i], this.at[i + 2]) + up - this.at[i + 1]) * Math.min(1, dt * 20);
      const dx = this.at[i] - c[h], dz = this.at[i + 2] - c[h + 2]; c[h] = this.at[i]; c[h + 1] = this.at[i + 1]; c[h + 2] = this.at[i + 2];
      // a leg does not stretch: when a foot is far behind, the hips go down to it
      const far = Math.hypot(dx, dz); if (far > 0.2 * s) c[1] -= Math.min(0.12, (far - 0.2 * s) * 0.3) * s * 0.7;
    }
  }
  get still() { return this.t[0] >= 1 && this.t[1] >= 1; }
}

/** Arms thrown up and out. `w` how much, `wild` how fast they beat. */
export const fling = (k: Skel, c: Float32Array, yaw: number, w: number, t: number, seed: number, high = 0.18) => {
  if (w <= 0) return; const b = chestAt(k, c), s = k.size;
  for (let e = 0; e < 2; e++) {
    const o = e ? -1 : 1, beat = Math.sin(t * 14 + seed * 7 + e * 2.1), up = high + 0.1 * beat, d = dirIn(yaw, o * (0.5 + 0.04 * beat), 0, 0.24 + 0.08 * Math.sin(t * 11 + e + seed));
    hand(c, e, b[0] + d[0] * s, b[1] + up * s, b[2] + d[2] * s, w); elbow(c, e, ...dirIn(yaw, o * 0.6, -0.7, -0.3), w); palm(c, e, dirIn(yaw, o * 0.35, 0.8, 0.4), dirIn(yaw, 0, 0.1, 1), w);
  }
};
/** Hands up between them and the scooter, face turned away. */
export const flinch = (k: Skel, c: Float32Array, yaw: number, w: number, to: number) => {
  if (w <= 0) return; const s = k.size, away = clamp(-to * 0.4, -0.5, 0.5);
  bow(k, c, yaw, -0.12 * w, clamp(to, -0.7, 0.7) * 0.4 * w, away * 0.5 * w, true); lean(c, C.headUp, C.headFore, yaw, 0.18 * w, away * w, -away * 0.6 * w);
  const b = chestAt(k, c); for (let e = 0; e < 2; e++) { const o = e ? -1 : 1, d = dirIn(yaw + clamp(to, -1, 1) * 0.7, o * 0.19, 0, 0.36); hand(c, e, b[0] + d[0] * s, b[1] + 0.1 * s, b[2] + d[2] * s, w); elbow(c, e, ...dirIn(yaw, o * 0.7, -0.7, -0.1), w); palm(c, e, dirIn(yaw + to * 0.7, -o * 0.1, 1, 0.1), dirIn(yaw + to * 0.7, 0, 0.1, 1), w); }
  c[1] -= 0.05 * w * s;
};

export type Sore = "head" | "hip" | "knee" | "elbow" | "dust" | "dizzy" | "wave" | "fist" | "help" | "crouch" | "show" | "bag" | "gasp" | "laugh" | "pick";
export const LONG: Record<Sore, number> = { head: 2.5, hip: 2.4, knee: 2.6, elbow: 2.2, dust: 2.4, dizzy: 2.6, wave: 1.5, fist: 2.6, help: 3, crouch: 3, show: 2, bag: 9, gasp: 1.1, laugh: 2.5, pick: 2.7 };
/** Picking something up: when the hand has it, and when it is back where it belongs. */
export const PICK = { grab: 0.75, home: 2.05 };
const Q = new Float64Array(8), V = new Float64Array(3); void Q; void qmul; void qrot; void qeuler; void V;
/** Where a hand hangs that has just reached down to the ground in front of its owner. */
const pickedAt = (k: Skel, c: Float32Array, yaw: number) => { const s = k.size, d = dirIn(yaw, -0.04, 0, 0.36), f = C.foot; return [(c[f] + c[f + 3]) / 2 + d[0] * s, Math.min(c[f + 1], c[f + 4]) + 0.02 * s, (c[f + 2] + c[f + 5]) / 2 + d[2] * s]; };
/** One gesture, `t` seconds in, at strength `w`. `at` is somebody else's place when the gesture is about them. */
export const gesture = (kind: Sore, k: Skel, c: Float32Array, yaw: number, t: number, w: number, side: number, at?: ArrayLike<number>, solo = false) => {
  if (w <= 0) return; const s = k.size, e = side > 0 ? 0 : 1, o = e ? -1 : 1, rub = Math.sin(t * 8.5), rub2 = Math.cos(t * 8.5);
  if (kind === "head") {
    bow(k, c, yaw, 0.1 * w, 0, o * 0.05 * w); lean(c, C.headUp, C.headFore, yaw, 0.24 * w, o * 0.12 * w, o * 0.16 * w);
    const h = headAt(k, c, o * 0.055 + 0.016 * rub2, 0.185 + 0.014 * rub, -0.075); hand(c, e, ...h, w); elbow(c, e, ...dirIn(yaw, o * 0.9, 0.1, 0.35), w); palm(c, e, dirIn(yaw, -o * 0.7, 0.55, -0.3), dirIn(yaw, -o * 0.35, -0.55, 0.7), w);
  } else if (kind === "hip") {
    bow(k, c, yaw, -0.1 * w, 0, o * 0.07 * w); lean(c, C.headUp, C.headFore, yaw, 0.12 * w, 0, 0);
    for (let i = 0; i < 2; i++) { const q = i ? -1 : 1, h = hipAt(k, c, yaw, q * 0.155, 0.13 + (i === e ? 0.018 * rub : 0), -0.1); hand(c, i, ...h, w * (i === e ? 1 : 0.92)); elbow(c, i, ...dirIn(yaw, q * 0.85, 0.05, -0.6), w); palm(c, i, dirIn(yaw, -q * 0.65, -0.55, -0.2), dirIn(yaw, -q * 0.35, 0.05, 0.9), w); }
  } else if (kind === "knee") {
    bow(k, c, yaw, 0.78 * w, 0, -o * 0.05 * w, true); c[1] -= 0.04 * s * w;
    const f = C.foot + e * 3; for (let i = 0; i < 2; i++) { const q = i ? -1 : 1, h = dirIn(yaw, q * 0.045 + (i === e ? 0.012 * rub2 : 0), 0, 0.13); hand(c, i, c[f] + h[0] * s, c[f + 1] + (0.42 + (i === e ? 0.02 * rub : 0.05)) * s, c[f + 2] + h[2] * s, w); elbow(c, i, ...dirIn(yaw, q * 0.75, 0.2, -0.5), w); palm(c, i, dirIn(yaw, -q * 0.2, -0.9, 0.25), dirIn(yaw, -q * 0.3, -0.1, -0.9), w); }
  } else if (kind === "elbow") {
    const b = chestAt(k, c), h = dirIn(yaw, o * 0.1, 0, 0.27); hand(c, e, b[0] + h[0] * s, b[1] - 0.25 * s, b[2] + h[2] * s, w); elbow(c, e, ...dirIn(yaw, o * 0.55, -0.8, 0.1), w); palm(c, e, dirIn(yaw, -o * 0.4, 0.75, 0.3), dirIn(yaw, -o * 0.2, 0, -1), w);
    const u = dirIn(yaw, o * 0.245 + 0.012 * rub, 0, 0.055 + 0.012 * rub2); hand(c, 1 - e, b[0] + u[0] * s, b[1] - 0.285 * s, b[2] + u[2] * s, w); elbow(c, 1 - e, ...dirIn(yaw, -o * 0.6, -0.75, 0.2), w); palm(c, 1 - e, dirIn(yaw, o * 0.95, 0.05, -0.2), dirIn(yaw, 0, 0.6, -0.6), w);
    lean(c, C.headUp, C.headFore, yaw, 0.26 * w, o * 0.45 * w, 0); bow(k, c, yaw, 0.06 * w, o * 0.08 * w, 0);
  } else if (kind === "dust") {
    const beat = t * 9.5, bend = 0.34 + 0.1 * Math.sin(t * 2.1); bow(k, c, yaw, bend * w, 0.12 * Math.sin(t * 2.6) * w, 0, true); lean(c, C.headUp, C.headFore, yaw, 0.2 * w, 0, 0);
    for (let i = 0; i < 2; i++) { const q = i ? -1 : 1, p = Math.sin(beat + i * Math.PI), h = hipAt(k, c, yaw, q * 0.13, -0.17 - 0.09 * p, 0.13 + 0.05 * Math.max(0, Math.cos(beat + i * Math.PI))); hand(c, i, ...h, w); elbow(c, i, ...dirIn(yaw, q * 0.8, 0, -0.6), w); palm(c, i, dirIn(yaw, 0, -0.95, 0.25), dirIn(yaw, -q * 0.1, -0.1, -0.95), w); }
  } else if (kind === "dizzy") {
    const a = t * 3.6, r = 0.1 * w * (1 - 0.4 * smooth(1.6, 2.6, t)), d = dirIn(yaw, Math.sin(a) * 0.09, 0, Math.cos(a) * 0.05); c[0] += d[0] * w * s; c[2] += d[2] * w * s; c[1] -= 0.015 * w * s;
    bow(k, c, yaw, Math.cos(a) * r, 0, Math.sin(a) * r * 1.2); lean(c, C.headUp, C.headFore, yaw, 0.1 * w + Math.cos(a - 0.7) * r * 1.3, 0, Math.sin(a - 0.7) * r * 1.7);
    const h = headAt(k, c, o * 0.075, 0.1, 0.08); hand(c, e, ...h, w); elbow(c, e, ...dirIn(yaw, o * 0.8, -0.5, 0.3), w); palm(c, e, dirIn(yaw, -o * 0.35, 0.8, -0.1), dirIn(yaw, -o * 0.5, -0.1, -0.8), w);
    const b = chestAt(k, c), u = dirIn(yaw, -o * (0.36 + 0.05 * Math.sin(a)), 0, 0.16); hand(c, 1 - e, b[0] + u[0] * s, b[1] + (-0.3 + 0.05 * Math.cos(a)) * s, b[2] + u[2] * s, w * 0.9);
  } else if (kind === "wave") {
    // never mind: the hand flaps down and away
    const b = chestAt(k, c), p = smooth(0.1, 0.45, t) * (1 - smooth(0.45, 0.75, t)) + smooth(0.8, 1.05, t) * (1 - smooth(1.05, 1.4, t)), h = dirIn(yaw, o * 0.24, 0, 0.36 + 0.08 * (1 - p)); hand(c, e, b[0] + h[0] * s, b[1] + (-0.08 + 0.26 * p) * s, b[2] + h[2] * s, w); elbow(c, e, ...dirIn(yaw, o * 0.7, -0.7, 0), w); palm(c, e, dirIn(yaw, 0, -0.5 + 1.3 * p, 0.8), dirIn(yaw, 0, -0.6, 0.6), w); lean(c, C.headUp, C.headFore, yaw, 0.08 * w, 0.18 * o * Math.sin(t * 7) * w, 0);
  } else if (kind === "fist") {
    const b = chestAt(k, c), sh = Math.sin(t * 15), pow = 0.5 + 0.5 * Math.sin(t * 2.2); bow(k, c, yaw, (0.1 + 0.05 * pow) * w, 0, 0); const h = dirIn(yaw, o * 0.2, 0, 0.36 + 0.05 * sh); hand(c, e, b[0] + h[0] * s, b[1] + (0.22 + 0.05 * sh) * s, b[2] + h[2] * s, w); elbow(c, e, ...dirIn(yaw, o * 0.7, -0.75, 0.1), w); palm(c, e, dirIn(yaw, -o * 0.1, 0.9, -0.2), dirIn(yaw, -o * 0.8, 0, 0.5), w);
    const g = hipAt(k, c, yaw, -o * 0.17, 0.11, -0.02); hand(c, 1 - e, ...g, w); elbow(c, 1 - e, ...dirIn(yaw, -o * 0.95, 0.05, -0.35), w);
  } else if (kind === "laugh") {
    // it was funny, on reflection: head back first, then doubled up with a hand on the stomach
    const over = smooth(0.55, 1.15, t), ha = Math.sin(t * 27) * (0.5 + 0.5 * Math.cos(t * 2.4)); bow(k, c, yaw, (-0.1 + 0.52 * over + 0.03 * ha) * w, 0, o * 0.05 * w, true); lean(c, C.headUp, C.headFore, yaw, (-0.3 + 0.32 * over + 0.05 * ha) * w, 0, o * 0.1 * Math.sin(t * 3) * w); c[1] -= 0.03 * over * s * w;
    const h = hipAt(k, c, yaw, o * 0.03, 0.17 + 0.008 * ha, 0.17); hand(c, e, ...h, w); elbow(c, e, ...dirIn(yaw, o * 0.9, -0.1, -0.15), w); palm(c, e, dirIn(yaw, -o * 0.95, 0.05, 0.2), dirIn(yaw, 0, 0, -1), w);
    const l = hipAt(k, c, yaw, -o * 0.13, -0.24, 0.2), u = w * over; hand(c, 1 - e, ...l, u); elbow(c, 1 - e, ...dirIn(yaw, -o * 0.8, 0.15, -0.4), u); palm(c, 1 - e, dirIn(yaw, 0, -0.75, 0.5), dirIn(yaw, 0, -0.5, -0.8), u);
  } else if (kind === "gasp") {
    // a start, and one hand to the breastbone
    bow(k, c, yaw, -0.05 * w, 0, 0); const b = chestAt(k, c), h = dirIn(yaw, o * 0.02, 0, 0.17); hand(c, e, b[0] + h[0] * s, b[1] - 0.07 * s, b[2] + h[2] * s, w); elbow(c, e, ...dirIn(yaw, o * 0.75, -0.75, 0.05), w); palm(c, e, dirIn(yaw, -o * 0.8, 0.45, 0.15), dirIn(yaw, 0, 0, -1), w);
  } else if (kind === "pick" && at) {
    // down with a bent back and bent knees, a hand on the thigh; then up with it, and on it goes
    const low = smooth(0.05, PICK.grab, t) * (1 - smooth(PICK.grab + 0.08, PICK.home - 0.5, t)), g = [at[0], at[1] + 0.07 * s, at[2]]; bow(k, c, yaw, 0.95 * low * w, 0, o * -0.06 * low, true); c[1] -= 0.34 * low * w * s; lean(c, C.headUp, C.headFore, yaw, 0.12 * low, 0, 0);
    const on = smooth(PICK.home - 0.6, PICK.home - 0.05, t), h = headAt(k, c, -0.09, 0.19, 0.06), b = chestAt(k, c), m0 = dirIn(yaw, -0.16, 0, 0.3), mid = [b[0] + m0[0] * s, b[1] - 0.2 * s, b[2] + m0[2] * s];
    const rest = [0, 1, 2].map((m) => mid[m] + (h[m] - mid[m]) * on), down = t < PICK.grab ? g : pickedAt(k, c, yaw), use = [0, 1, 2].map((m) => rest[m] + (down[m] - rest[m]) * low);
    const u = w * smooth(0.02, 0.45, t); hand(c, 1, use[0], use[1], use[2], u); elbow(c, 1, ...dirIn(yaw, -0.7, -0.5 + 0.3 * on, -0.3), u); palm(c, 1, dirIn(yaw, 0.1, -0.9 + 1.5 * on, 0.5), dirIn(yaw, 0.5, -0.1, -0.4), u);
    const l = hipAt(k, c, yaw, 0.13, -0.26, 0.16); hand(c, 0, ...l, low * w); elbow(c, 0, ...dirIn(yaw, 0.8, 0.1, -0.5), low * w);
  } else if (at) {
    // help, crouch, show: leaning over somebody, a hand on their arm
    const p = kind === "show" ? 0.12 : kind === "help" ? 0.4 : 0.62; bow(k, c, yaw, p * w, 0, 0, true); if (kind !== "show") c[1] -= (kind === "crouch" ? 0.3 : 0.07) * w * s;
    lean(c, C.headUp, C.headFore, yaw, 0.1 * w, 0, 0); { const S0 = chestAt(k, c), sh = dirIn(yaw, o * 0.16, 0, 0.03), X = at[0] - S0[0] - sh[0] * s, Y = at[1] - S0[1], Z = at[2] - S0[2] - sh[2] * s, d = Math.hypot(X, Y, Z), more = clamp(d - 0.52 * s, 0, 0.3) * w; if (d > 0.01) { c[0] += (X / d) * more; c[1] += Math.min(0, Y / d) * more * 0.6; c[2] += (Z / d) * more; } }
    hand(c, e, at[0], at[1] + 0.05 * s, at[2], w); const b = chestAt(k, c), h = dirIn(yaw, -o * 0.12, 0, 0.3); const far = Math.hypot(at[0] - b[0], at[1] - b[1], at[2] - b[2]); if (kind !== "show" && !solo) hand(c, 1 - e, at[0] * 0.5 + (b[0] + h[0] * s) * 0.5, (at[1] + b[1] - 0.2 * s) / 2, at[2] * 0.5 + (b[2] + h[2] * s) * 0.5, w * smooth(1.3, 0.8, far));
    for (let i = 0; i < 2; i++) { if (solo && i !== e) continue; const q = i ? -1 : 1; elbow(c, i, ...dirIn(yaw, q * 0.7, -0.5, -0.4), w); palm(c, i, dirIn(yaw, -q * 0.15, -0.6, 0.75), dirIn(yaw, -q * 0.3, -0.75, -0.3), w); }
  }
};
