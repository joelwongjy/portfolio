import { clamp, qmul, qrot, qeuler } from "./maths";
import { C, copy, solve, stance, type Frame, type Skel, type Stance } from "./skeleton";
import { dirIn, elbow, hand, palm } from "./craft";

/** Keys of a movement, played through with no stop at any of them unless two are alike. Every number of a stance has its own curve. */
type Key = { t: number; c: Float32Array };
export class Track {
  private slope: Float32Array[] = [];
  constructor(public keys: Key[]) {
    const n = keys.length, d = keys.slice(1).map((k, i) => { const h = Math.max(1e-3, k.t - keys[i].t), o = new Float32Array(C.size); for (let m = 0; m < C.size; m++) o[m] = (k.c[m] - keys[i].c[m]) / h; return o; });
    for (let i = 0; i < n; i++) {
      const o = new Float32Array(C.size);
      if (i > 0 && i < n - 1) for (let m = 0; m < C.size; m++) { const a = d[i - 1][m], b = d[i][m]; o[m] = a * b <= 0 ? 0 : (3 * Math.sign(a) * Math.min(Math.abs(a), Math.abs(b), Math.abs(a + b) / 3)) / 1; o[m] = Math.sign(o[m]) * Math.min(Math.abs(o[m]), Math.abs(a + b) / 2); }
      this.slope.push(o);
    }
  }
  get long() { return this.keys[this.keys.length - 1].t; }
  at(t: number, out: Float32Array) {
    const { keys } = this; let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1], h = b.t - a.t, u = Math.min(1, Math.max(0, (t - a.t) / h)), u2 = u * u, u3 = u2 * u, p = 2 * u3 - 3 * u2 + 1, q = u3 - 2 * u2 + u, r = -2 * u3 + 3 * u2, s = u3 - u2, A = this.slope[i], B = this.slope[i + 1];
    for (let m = 0; m < C.size; m++) out[m] = p * a.c[m] + q * h * A[m] + r * b.c[m] + s * h * B[m];
  }
}

type V3 = [number, number, number];
type Sketch = {
  hip: V3; tilt: V3; chest: V3; head: V3;                 // turns: pitch forward, turn left, roll left; degrees
  hands: [V3, V3]; rest: [Rest, Rest]; elbows?: [V3, V3];
  feet: [V3, V3]; heel: [number, number]; knees: [V3, V3]; // heel: how far the foot is tipped onto its toes, degrees
};
type Rest = "floor" | "knee" | "hang" | "head" | "fist";
const D = Math.PI / 180, Q = new Float64Array(8), T = new Float64Array(3);

/** Draws one key about a place on the ground and a heading. Lengths are for a person of size 1. */
export const sketch = (k: Skel, x: number, z: number, yaw: number, ground: (x: number, z: number) => number, base: number, s: Sketch) => {
  const c = new Float32Array(C.size), g = k.size, at = (p: V3, own = false): V3 => { const d = dirIn(yaw, p[0] * g, 0, p[2] * g), X = x + d[0], Z = z + d[2]; return [X, (own ? ground(X, Z) : base) + p[1] * g, Z]; };
  const turn = (up: number, fore: number, [p, t, r]: V3) => { const h = [0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)]; qmul(Q, 0, h, 0, qeuler(p * D, t * D, -r * D), 0); qrot(T, 0, Q, 0, 0, 1, 0); c.set(T, up); qrot(T, 0, Q, 0, 0, 0, 1); c.set(T, fore); };
  c.set(at(s.hip)); turn(C.hipUp, C.hipFore, s.tilt); turn(C.chestUp, C.chestFore, s.chest); turn(C.headUp, C.headFore, s.head);
  for (let e = 0; e < 2; e++) {
    const o = e ? -1 : 1, r = s.rest[e], w = at(s.hands[e], r === "floor");
    hand(c, e, ...w, 1); const el = s.elbows?.[e] ?? (r === "floor" ? [o * 0.6, 0.35, -0.75] : [o * 0.55, -0.35, -0.8]); elbow(c, e, ...dirIn(yaw, el[0], el[1], el[2]), 1);
    if (r === "floor") { const back = s.hands[e][2] < -0.12; palm(c, e, dirIn(yaw, o * (back ? 0.75 : 0.3), -0.08, back ? -0.6 : 0.95), [0, -1, 0]); }
    else if (r === "knee") palm(c, e, dirIn(yaw, -o * 0.35, -0.35, 0.85), dirIn(yaw, 0, -0.9, 0.2));
    else if (r === "head") palm(c, e, dirIn(yaw, -o * 0.55, 0.75, -0.35), dirIn(yaw, -o * 0.5, -0.1, -0.85));
    else palm(c, e, dirIn(yaw, 0, -1, 0.15), dirIn(yaw, -o, 0, 0.1));
    const f = at(s.feet[e], true); for (let m = 0; m < 3; m++) c[C.foot + e * 3 + m] = f[m];
    const out = o * 0.14, tip = s.heel[e] * D; turn(C.footUp + e * 3, C.footFore + e * 3, [tip / D, out / D, 0]);
    const kn = dirIn(yaw, s.knees[e][0], s.knees[e][1], s.knees[e][2]); for (let m = 0; m < 3; m++) c[C.knee + e * 3 + m] = kn[m];
  }
  return c;
};

const UPK: [V3, V3] = [[0.14, 0.8, 0.6], [-0.14, 0.8, 0.6]], FWD: [V3, V3] = [[0.1, 0.1, 1], [-0.1, 0.1, 1]];
export type Way = "back" | "front" | "side";
export type Rise = { way: Way; track: Track; yaw: number; x: number; z: number; pause: [number, number]; first: Stance };

/** Chooses how to get up from how they lie, and lays out the whole movement from that very pose. */
export const rise = (k: Skel, from: Stance, ground: (x: number, z: number) => number, mood: number, hurt: "head" | "hip" | "knee" | "elbow", tired: number): Rise => {
  const c = from.c, u = C.hipUp, f = C.hipFore, belly = c[f + 1] * 0.6 + c[C.chestFore + 1] * 0.4, way: Way = belly > 0.3 ? "back" : belly < -0.42 ? "front" : "side";
  let dx: number, dz: number;
  if (way === "back") { dx = -(c[u] + c[C.chestUp]); dz = -(c[u + 2] + c[C.chestUp + 2]); } else if (way === "front") { dx = c[u] + c[C.chestUp]; dz = c[u + 2] + c[C.chestUp + 2]; } else { dx = c[f] + c[C.chestFore]; dz = c[f + 2] + c[C.chestFore + 2]; }
  const yaw = Math.atan2(dx, dz), x = c[0], z = c[2], base = ground(x, z), first = stance(); copy(first, from);
  // the lower side, for someone lying on it
  const lx = c[u + 1] * c[f + 2] - c[u + 2] * c[f + 1], ly = c[u + 2] * c[f] - c[u] * c[f + 2], low = ly < 0 ? 0 : 1, o = low ? -1 : 1; void lx;
  const slow = 1 + tired * 0.35 + ((mood * 0.37) % 1) * 0.18, keys: Key[] = [{ t: 0, c: Float32Array.from(c) }]; let t = 0;
  const flip = (s: Sketch): Sketch => { const m = (v: V3): V3 => [-v[0], v[1], v[2]], r = (v: V3): V3 => [v[0], -v[1], -v[2]], q = (v: [V3, V3]): [V3, V3] => [m(v[1]), m(v[0])]; return { hip: m(s.hip), tilt: r(s.tilt), chest: r(s.chest), head: r(s.head), hands: q(s.hands), rest: [s.rest[1], s.rest[0]], elbows: s.elbows && q(s.elbows), feet: q(s.feet), heel: [s.heel[1], s.heel[0]], knees: q(s.knees) }; };
  const other = (mood * 1.7) % 1 < 0.5, add = (dt: number, s: Sketch, mirror = other) => { t += dt * slow; keys.push({ t, c: sketch(k, x, z, yaw, ground, base, mirror ? flip(s) : s) }); };
  const pause: [number, number] = [0, 0], breath = 0.35 + ((mood * 0.73) % 1) * 0.6 + tired * 0.5, sore = hurt === "head";
  if (way === "back") {
    add(0.62, { hip: [0, 0.118, 0], tilt: [-58, 0, 0], chest: [-30, 6, 3], head: [4, 8, 0], hands: [[0.31, 0.045, -0.34], [-0.33, 0.045, -0.3]], rest: ["floor", "floor"], feet: [[0.13, 0.09, 0.7], [-0.15, 0.09, 0.62]], heel: [-22, -8], knees: UPK });
    pause[0] = t + 0.4 * slow;
    const sit: Sketch = { hip: [0, 0.118, 0.02], tilt: [-14, 0, 0], chest: [16, sore ? 0 : 10, -4], head: [30, 6, 5], hands: [sore ? [0.09, 0.79, 0.21] : [0.17, 0.47, 0.42], [-0.3, 0.045, -0.2]], rest: [sore ? "head" : "knee", "floor"], elbows: [sore ? [0.8, -0.5, 0.3] : [0.7, -0.3, -0.4], [-0.6, 0.3, -0.8]], feet: [[0.14, 0.1, 0.5], [-0.14, 0.1, 0.62]], heel: [0, -8], knees: UPK };
    add(0.62, sit); add(breath, { ...sit, chest: [20, sore ? -4 : 6, -2], head: [36, -4, -3] }); pause[1] = t;
    add(0.52, { hip: [-0.05, 0.125, 0.08], tilt: [16, 0, -8], chest: [36, 4, -10], head: [22, 0, 0], hands: [[0.15, 0.5, 0.36], [-0.34, 0.045, 0.02]], rest: ["knee", "floor"], feet: [[0.14, 0.1, 0.32], [-0.11, 0.1, 0.36]], heel: [0, 0], knees: UPK });
    add(0.46, { hip: [-0.03, 0.36, 0.2], tilt: [40, 0, -8], chest: [66, 6, -10], head: [36, 0, 0], hands: [[0.16, 0.48, 0.44], [-0.27, 0.045, 0.2]], rest: ["knee", "floor"], feet: [[0.14, 0.1, 0.32], [-0.11, 0.1, 0.36]], heel: [10, 14], knees: UPK });
    add(0.42, { hip: [0, 0.62, 0.22], tilt: [36, 0, 0], chest: [54, 0, 0], head: [28, 0, 0], hands: [[0.17, 0.52, 0.47], [-0.15, 0.52, 0.5]], rest: ["knee", "knee"], feet: [[0.14, 0.1, 0.32], [-0.11, 0.1, 0.36]], heel: [0, 0], knees: FWD });
    add(0.6, { hip: [0, 0.885, 0.31], tilt: [6, 0, 0], chest: [9, 0, 0], head: [10, 0, 0], hands: [[0.27, 0.8, 0.36], [-0.27, 0.8, 0.36]], rest: ["hang", "hang"], feet: [[0.14, 0.1, 0.32], [-0.11, 0.1, 0.36]], heel: [0, 0], knees: FWD });
  } else {
    const m = way === "side" ? low === 1 : other;
    if (way === "front") add(0.66, { hip: [0, 0.135, 0], tilt: [84, 0, 0], chest: [60, 6, 0], head: [30, 10, 0], hands: [[0.27, 0.045, 0.4], [-0.27, 0.045, 0.36]], rest: ["floor", "floor"], elbows: [[0.8, 0.5, -0.4], [-0.8, 0.5, -0.4]], feet: [[0.12, 0.1, -0.78], [-0.12, 0.1, -0.74]], heel: [62, 62], knees: [[0.1, -1, 0.2], [-0.1, -1, 0.2]] }, m);
    else add(0.68, { hip: [0, 0.14, 0], tilt: [28, 0, 46], chest: [36, -8, 26], head: [24, -14, 6], hands: [[0.36, 0.045, 0.08], [0.1, 0.045, 0.4]], rest: ["floor", "floor"], elbows: [[0.7, 0.5, -0.5], [-0.6, 0.6, -0.3]], feet: [[-0.1, 0.075, -0.2], [-0.24, 0.085, -0.34]], heel: [40, 52], knees: [[0.35, 0.1, 1], [-0.05, 0.1, 1]] }, m);
    const four: Sketch = { hip: [0, 0.465, -0.08], tilt: [74, 0, 0], chest: [76, 0, 0], head: [58, 0, 0], hands: [[0.23, 0.045, 0.42], [-0.23, 0.045, 0.4]], rest: ["floor", "floor"], elbows: [[0.7, 0.2, -0.6], [-0.7, 0.2, -0.6]], feet: [[0.12, 0.1, -0.46], [-0.12, 0.1, -0.46]], heel: [66, 66], knees: [[0.06, -0.5, 1], [-0.06, -0.5, 1]] };
    add(0.7, four, m); pause[0] = t - 0.1; add(breath * 0.8, { ...four, hip: [0.01, 0.45, -0.11], head: [74, 6, 0] }, m); pause[1] = t;
    add(0.56, { hip: [0.03, 0.5, -0.04], tilt: [42, 0, 4], chest: [52, 0, 4], head: [30, 0, 0], hands: [[0.24, 0.045, 0.36], [-0.12, 0.52, 0.28]], rest: ["floor", "knee"], feet: [[0.12, 0.1, -0.42], [-0.13, 0.1, 0.24]], heel: [66, 0], knees: [[0.06, -0.4, 1], [-0.12, 0.7, 0.8]] }, m);
    add(0.46, { hip: [0.02, 0.53, 0.01], tilt: [16, 0, 0], chest: [26, 0, 0], head: [16, 0, 0], hands: [[-0.02, 0.56, 0.32], [-0.16, 0.55, 0.3]], rest: ["knee", "knee"], feet: [[0.12, 0.1, -0.42], [-0.13, 0.1, 0.24]], heel: [62, 0], knees: [[0.06, -0.3, 1], [-0.12, 0.7, 0.8]] }, m);
    add(0.5, { hip: [-0.02, 0.73, 0.15], tilt: [26, 0, 0], chest: [40, 0, 0], head: [22, 0, 0], hands: [[0.02, 0.6, 0.38], [-0.15, 0.58, 0.36]], rest: ["knee", "knee"], feet: [[0.13, 0.2, -0.1], [-0.13, 0.1, 0.24]], heel: [34, 0], knees: FWD }, m);
    add(0.56, { hip: [0, 0.885, 0.2], tilt: [6, 0, 0], chest: [9, 0, 0], head: [10, 0, 0], hands: [[0.27, 0.8, 0.24], [-0.27, 0.8, 0.24]], rest: ["hang", "hang"], feet: [[0.13, 0.1, 0.18], [-0.13, 0.1, 0.24]], heel: [0, 0], knees: FWD }, m);
  }
  const d = dirIn(yaw, 0, 0, (way === "back" ? 0.33 : 0.2) * k.size);
  return { way, track: new Track(keys), yaw, x: x + d[0], z: z + d[2], pause, first };
};

/**
 * Solves a pose near the ground: elbows and knees swing round to where the pose wants them no faster than a body could,
 * and are lifted aside when they would go through the street. `hold` keeps the last poles between frames (24 zeros to begin).
 */
export const grounded = (k: Skel, s: Stance, f: Frame, hold: Float32Array, dt: number, ground: (x: number, z: number) => number) => {
  const { c } = s;
  for (let i = 0; i < 4; i++) {
    const at = i < 2 ? C.elbow + i * 3 : C.knee + (i - 2) * 3, h = i * 3; let x = c[at], y = c[at + 1], z = c[at + 2]; const l = Math.hypot(x, y, z);
    if (l < 1e-4) { x = hold[h]; y = hold[h + 1]; z = hold[h + 2]; } else { x /= l; y /= l; z /= l; }
    if (hold[h] || hold[h + 1] || hold[h + 2]) near(hold, h, x, y, z, Math.min(1, dt * 7) * 1); else { hold[h] = x; hold[h + 1] = y; hold[h + 2] = z; }
    c[at] = hold[h]; c[at + 1] = hold[h + 1]; c[at + 2] = hold[h + 2];
  }
  solve(k, s, f);
  let again = false;
  for (let i = 0; i < 4; i++) {
    const [a, b, e] = LIMB[i], at = i < 2 ? C.elbow + i * 3 : C.knee + (i - 2) * 3, { p } = f, r = (i < 2 ? 0.05 : 0.066) * k.size, need = ground(p[b * 3], p[b * 3 + 2]) + r;
    if (p[b * 3 + 1] >= need) continue;
    // the joint may only travel round the circle that shoulder and hand (or hip and foot) leave it: go as far round as it takes
    let x = p[e * 3] - p[a * 3], y = p[e * 3 + 1] - p[a * 3 + 1], z = p[e * 3 + 2] - p[a * 3 + 2]; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
    let u = p[b * 3] - p[a * 3], v = p[b * 3 + 1] - p[a * 3 + 1], w = p[b * 3 + 2] - p[a * 3 + 2]; const d = u * x + v * y + w * z; u -= d * x; v -= d * y; w -= d * z; const R = Math.hypot(u, v, w); if (R < 0.01) continue; u /= R; v /= R; w /= R;
    const mid = p[a * 3 + 1] + d * y, side = z * u - x * w, A = Math.hypot(v, side) * R, phi = Math.atan2(side, v), room = Math.acos(Math.max(-1, Math.min(1, (need - mid) / (A || 1)))), turn = phi > 0 ? Math.max(0, phi - room) : Math.min(0, phi + room), cs = Math.cos(turn), sn = Math.sin(turn);
    c[at] = u * cs + (y * w - z * v) * sn; c[at + 1] = v * cs + side * sn; c[at + 2] = w * cs + (x * v - y * u) * sn; again = true;
    for (let m = 0; m < 3; m++) hold[i * 3 + m] = c[at + m];
  }
  if (again) solve(k, s, f); again = false;
  // however it came about, no elbow or knee swings faster than this
  for (let i = 0; i < 4; i++) {
    const [a0, b0, e0] = LIMB[i], at = i < 2 ? C.elbow + i * 3 : C.knee + (i - 2) * 3, h = 12 + i * 3, { p } = f;
    let u = p[e0 * 3] - p[a0 * 3], v = p[e0 * 3 + 1] - p[a0 * 3 + 1], w = p[e0 * 3 + 2] - p[a0 * 3 + 2]; const l = Math.hypot(u, v, w) || 1; u /= l; v /= l; w /= l;
    let x = p[b0 * 3] - p[a0 * 3], y = p[b0 * 3 + 1] - p[a0 * 3 + 1], z = p[b0 * 3 + 2] - p[a0 * 3 + 2]; const d = x * u + y * v + z * w; x -= d * u; y -= d * v; z -= d * w; const n = Math.hypot(x, y, z); if (n < 0.02) continue; x /= n; y /= n; z /= n;
    { const g = hold[h] * u + hold[h + 1] * v + hold[h + 2] * w, X = hold[h] - g * u, Y = hold[h + 1] - g * v, Z = hold[h + 2] - g * w, N = Math.hypot(X, Y, Z); if (N > 0.05) { hold[h] = X / N; hold[h + 1] = Y / N; hold[h + 2] = Z / N; } } // carried along as the limb itself swings
    if (hold[h] || hold[h + 1] || hold[h + 2]) { const a = Math.acos(clamp(x * hold[h] + y * hold[h + 1] + z * hold[h + 2], -1, 1)), most = dt * 11; near(hold, h, x, y, z, a > most ? most / a : 1); if (a > most) { for (let m = 0; m < 3; m++) c[at + m] = hold[i * 3 + m] = hold[h + m]; again = true; } } else { hold[h] = x; hold[h + 1] = y; hold[h + 2] = z; }
  }
  if (again) solve(k, s, f);
};
const LIMB = [[8, 9, 10], [12, 13, 14], [15, 16, 17], [19, 20, 21]];
// Turns the unit vector at h toward (x, y, z), a share of the way, by the shortest arc; opposite vectors go over the top.
const near = (h: Float32Array, i: number, x: number, y: number, z: number, t: number) => {
  let d = h[i] * x + h[i + 1] * y + h[i + 2] * z, a = x - h[i] * d, b = y - h[i + 1] * d, c = z - h[i + 2] * d; let l = Math.hypot(a, b, c);
  if (l < 0.05) { if (d > 0) return; a = -h[i + 1] * h[i]; b = 1 - h[i + 1] ** 2; c = -h[i + 1] * h[i + 2]; l = Math.hypot(a, b, c) || 1; }
  const turn = Math.atan2(l, d) * t, s = Math.sin(turn) / l; d = Math.cos(turn);
  h[i] = h[i] * d + a * s; h[i + 1] = h[i + 1] * d + b * s; h[i + 2] = h[i + 2] * d + c * s; const n = 1 / Math.hypot(h[i], h[i + 1], h[i + 2]); h[i] *= n; h[i + 1] *= n; h[i + 2] *= n;
};
