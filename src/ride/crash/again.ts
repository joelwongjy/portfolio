import { chestAt, elbow, hand, palm } from "../fall/craft";
import { clamp, qeuler, qmix, qmul, qrot, smooth, wrap } from "../fall/maths";
import { C, type Skel } from "../fall/skeleton";
import type { Rig } from "../rider/load";
import { SCOOTER } from "./wreck";

/**
 * From standing up, sore, to sitting on the scooter again: limps over, heaves it onto its wheels, steps on one foot at a time, turns and sits.
 * Everything is laid out in advance from where he and the scooter came to rest, as keys in time for the body, planned footsteps, and places for the
 * hands to hold. So it can be played at any speed, and no foot or hand slides.
 */
type V3 = [number, number, number];
const T = new Float64Array(12), Q = new Float64Array(16), out3: V3 = [0, 0, 0];

/** Values keyed in time, passed through without stopping and without overshoot. */
class Line {
  t: number[] = []; v: number[][] = []; private s: number[][] | null = null;
  key(t: number, ...v: number[]) { this.t.push(t); this.v.push(v); this.s = null; return this; }
  at(t: number, out: number[] | Float32Array | Float64Array, o = 0) {
    const { t: k, v } = this, n = k.length, d = v[0].length; if (!this.s) { this.s = v.map((_, i) => v[0].map((_2, m) => { if (i === 0 || i === n - 1) return 0; const h0 = k[i] - k[i - 1], h1 = k[i + 1] - k[i], a = (v[i][m] - v[i - 1][m]) / h0, b = (v[i + 1][m] - v[i][m]) / h1; if (a * b <= 0) return 0; const w1 = 2 * h1 + h0, w2 = h1 + 2 * h0; return (w1 + w2) / (w1 / a + w2 / b); })); }
    let i = 0; while (i < n - 2 && t > k[i + 1]) i++; if (n === 1) { for (let m = 0; m < d; m++) out[o + m] = v[0][m]; return; }
    const h = k[i + 1] - k[i], u = clamp((t - k[i]) / h, 0, 1), u2 = u * u, u3 = u2 * u; for (let m = 0; m < d; m++) out[o + m] = (2 * u3 - 3 * u2 + 1) * v[i][m] + (u3 - 2 * u2 + u) * h * this.s[i][m] + (3 * u2 - 2 * u3) * v[i + 1][m] + (u3 - u2) * h * this.s[i + 1][m];
  }
  get end() { return this.v[this.v.length - 1]; }
}
type Foot = { x: number; y: number; z: number; yaw: number };
type Step = { e: number; t0: number; t1: number; from: Foot; to: Foot; lift: number };
/** Where a hand is wanted at a moment: wrist, the way the fingers run, the way the palm looks, the way the elbow points. */
type Hold = { at: V3; fingers: V3; palm: V3; pole: V3; turn?: number[]; fist: number };
type Grab = { t0: number; t1: number; get: (t: number, c: Float32Array) => Hold; lift: number };
export type Place = { x: number; y: number; z: number; q: Float64Array };
export type Ground = (x: number, z: number) => number;

const facing = (c: Float32Array, up: number, fore: number, yaw: number, pitch: number, roll: number) => { Q[0] = 0; Q[1] = Math.sin(yaw / 2); Q[2] = 0; Q[3] = Math.cos(yaw / 2); qmul(Q, 4, Q, 0, qeuler(pitch, 0, -roll), 0); qrot(T, 0, Q, 4, 0, 1, 0); qrot(T, 3, Q, 4, 0, 0, 1); for (let m = 0; m < 3; m++) { c[up + m] = T[m]; c[fore + m] = T[3 + m]; } };
const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

export type Again = ReturnType<typeof again>;
/**
 * `feet` and `hip` are as he stands at the end of getting up; `wreck` is the scooter as it lies; `to` is where it will stand. `bars` takes a point of the
 * bars to the scooter. `hurt`: the leg he favours. Times are in seconds from the first step.
 */
export const again = (k: Skel, rig: Rig, start: { feet: [Foot, Foot]; hip: V3; yaw: number }, wreck: Place, to: Place, heading: number, bars: ArrayLike<number>, height: Ground, hurt: number, solids: number[][]) => {
  const local = (p: Place, v: ArrayLike<number>, out: number[] | V3 = [0, 0, 0]) => { qrot(T, 6, p.q, 0, v[0], v[1], v[2]); out[0] = p.x + T[6]; out[1] = p.y + T[7]; out[2] = p.z + T[8]; return out as V3; };
  const onBars = (v: ArrayLike<number>): V3 => [bars[0] * v[0] + bars[4] * v[1] + bars[8] * v[2] + bars[12], bars[1] * v[0] + bars[5] * v[1] + bars[9] * v[2] + bars[13], bars[2] * v[0] + bars[6] * v[1] + bars[10] * v[2] + bars[14]];
  // ---- how it lies: which way its top points, and so which side he goes to
  qrot(T, 0, wreck.q, 0, 0, 1, 0); const up = [T[0], T[1], T[2]], fallen = up[1] < 0.93, cs = Math.cos(heading), sn = Math.sin(heading), right: V3 = [cs, 0, -sn], fore: V3 = [-sn, 0, -cs];
  const mid = local(wreck, [0, 0.4, -0.3]); let side = fallen ? Math.sign(up[0] * right[0] + up[2] * right[2]) || 1 : Math.sign((start.hip[0] - mid[0]) * right[0] + (start.hip[2] - mid[2]) * right[2]) || 1; if (fallen && Math.abs(up[0] * right[0] + up[2] * right[2]) < 0.05) side = 1;
  const at = (x: number, z: number): V3 => local(to, [x, 0, z]), spot = (x: number, z: number): V3 => { const p = at(x, z); p[1] = height(p[0], p[2]); return p; };
  // the line of the lower wheels, about which it comes up
  const axle = (p: Place): V3 => local(p, [side * 0.27, 0.02, -0.37]);
  const foot0 = axle(wreck), foot1 = axle(to), topAt = local(wreck, [0, 0.95, -0.1]), stand = Math.atan2(right[0] * side, right[2] * side), lay = fallen ? Math.atan2(topAt[0] - foot0[0], topAt[2] - foot0[2]) : stand, swing = wrap(stand - lay), reach0 = fallen ? Math.min(1.34, Math.hypot(topAt[0] - foot0[0], topAt[2] - foot0[2]) + 0.36) : 0.42;
  const place: Place = { x: 0, y: 0, z: 0, q: new Float64Array(4) };
  const heft = new Line(); // how far up it is, over the heave
  const pose = (tt: number): Place => { heft.at(tt, out3); return raised(out3[0]); };
  const raised = (e: number): Place => { // the scooter, so far up
    const u = clamp(e, 0, 1); if (e <= 0) { place.x = wreck.x; place.y = wreck.y; place.z = wreck.z; place.q.set(wreck.q); return place; }
    qmix(place.q, 0, wreck.q, 0, to.q, 0, e); if (u < 1 || e > 1) { const a: V3 = [foot0[0] + (foot1[0] - foot0[0]) * u, 0, foot0[2] + (foot1[2] - foot0[2]) * u]; qrot(T, 6, place.q, 0, side * 0.27, 0.02, -0.37); place.x = a[0] - T[6]; place.z = a[2] - T[8]; place.y = 0; let low = -9; for (const d of SCOOTER.dots) { qrot(T, 9, place.q, 0, d[0], d[1], d[2]); let r = d[3]; if (d[4]) { qrot(Q, 12, place.q, 0, 1, 0, 0); r = d[3] * Math.sqrt(Math.max(0, 1 - Q[13] * Q[13])) + 0.034 * Math.abs(Q[13]); } low = Math.max(low, height(place.x + T[9], place.z + T[11]) + r - T[10]); } const w = smooth(0, 0.12, u) * smooth(1.0001, 0.93, u); place.y = low * w + (u < 0.5 ? wreck.y : to.y) * (1 - w); if (e > 1) place.y = to.y; const m = smooth(0, 0.15, u); place.x = wreck.x + (place.x - wreck.x) * m; place.z = wreck.z + (place.z - wreck.z) * m; const m1 = smooth(0.85, 1, u); place.x += (to.x - place.x) * m1; place.z += (to.z - place.z) * m1; }
    else { place.x = to.x; place.y = to.y; place.z = to.z; }
    return place;
  };
  // which way it leans while it comes up; at the end, where he will stand
  const lies = (e: number) => { const plain = lay + swing * e, w = fallen ? smooth(0.92, 0.6, e) : 0; if (w <= 0) return plain; const p = raised(e), a = local(p, [0, 0.95, -0.1]), b = axle(p); return plain + wrap(Math.atan2(a[0] - b[0], a[2] - b[2]) - plain) * w; };
  // ---- the walk
  const by = (e: number, deg: number) => ({ x: foot0[0] + (foot1[0] - foot0[0]) * e, z: foot0[2] + (foot1[2] - foot0[2]) * e, a: lies(e) + deg });
  const seatOff = (e: number, r: number, along: number): V3 => { const b = by(e, 0), s = Math.sin(b.a), c = Math.cos(b.a), o = side; return [b.x + s * r + c * along * o, 0, b.z + c * r - s * along * o]; }; // `along` is towards its front wheels
  const goal = seatOff(0, reach0, 0.05), face = lay + Math.PI, steps: Step[] = [], hip = new Line(), hipT = new Line(), chest = new Line(), head = new Line(), feet: [Foot, Foot] = [{ ...start.feet[0] }, { ...start.feet[1] }];
  const put = (e: number, t0: number, t1: number, x: number, z: number, yaw: number, lift: number, y?: number) => { const f: Foot = { x, y: y ?? height(x, z) + 0.1, z, yaw }; f.yaw = feet[e].yaw + wrap(yaw - feet[e].yaw); steps.push({ e, t0, t1, from: feet[e], to: f, lift }); feet[e] = f; };
  // round the wreck, not over it
  const path: V3[] = [[start.hip[0], 0, start.hip[2]]], cut = (a: V3, b: V3, p: V3) => { const dx = b[0] - a[0], dz = b[2] - a[2], l2 = dx * dx + dz * dz || 1, t = clamp(((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / l2, 0, 1); return Math.hypot(a[0] + dx * t - p[0], a[2] + dz * t - p[2]); };
  if (cut(path[0], goal, mid) < 0.8 && fallen) { const f = local(wreck, [0, 0, -1]), g = local(wreck, [0, 0, 0]), L = Math.hypot(f[0] - g[0], f[2] - g[2]) || 1, ex = (f[0] - g[0]) / L, ez = (f[2] - g[2]) / L, lead = (path[0][0] - mid[0]) * ex + (path[0][2] - mid[2]) * ez >= 0 ? 1 : -1, w: V3 = [mid[0] + ex * lead * 1.2 + Math.sin(lay) * 0.25, 0, mid[2] + ez * lead * 1.2 + Math.cos(lay) * 0.25]; path.push(w); }
  else if (cut(path[0], goal, mid) < 0.6) { const w = seatOff(0, reach0 + 0.1, 0.9 * ((start.hip[0] - mid[0]) * fore[0] + (start.hip[2] - mid[2]) * fore[2] > 0 ? 1 : -1)); path.push(w); }
  path.push(goal);
  // and round whatever else stands there
  const met = (a: number[], b: number[]) => { const n1 = Math.ceil(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.12); for (let i = 1; i < n1; i++) { const X = a[0] + ((b[0] - a[0]) * i) / n1, Z = a[2] + ((b[2] - a[2]) * i) / n1; for (const o of solids) if (Math.abs(X - o[0]) < o[2] + 0.27 && Math.abs(Z - o[1]) < o[3] + 0.27) return o; } return null; };
  for (let i = 0, tries = 0; i < path.length - 1 && tries < 3; i++) { const a = path[i], b = path[i + 1], o = met(a, b); if (!o) continue; tries++; let best: V3 | null = null, far = 1e9; for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p: V3 = [o[0] + u * (o[2] + 0.36), 0, o[1] + v * (o[3] + 0.36)], d = Math.hypot(p[0] - a[0], p[2] - a[2]) + Math.hypot(b[0] - p[0], b[2] - p[2]) + (met(a, p) ? 3 : 0) + (met(p, b) ? 2 : 0); if (d < far) { far = d; best = p; } } if (best) { path.splice(i + 1, 0, best); i--; } }
  const span = path.slice(1).map((p, i) => Math.hypot(p[0] - path[i][0], p[2] - path[i][2])), whole = span.reduce((a, b) => a + b, 0), curve = new Line(); { let s = 0; path.forEach((p, i) => { curve.key(s, p[0], p[2]); s += Math.max(0.01, span[i] ?? 0); }); }
  const n = Math.max(1, Math.round(whole / clamp(0.46 + whole * 0.05, 0.46, 0.66))), beat = clamp(0.44 - whole * 0.03, 0.33, 0.42); let yaw = start.yaw, t = 0; const spotAt = (s: number) => { curve.at(clamp(s, 0, whole), T); return [T[0], T[1]]; };
  const first = whole < 0.3 ? 0 : (() => { const [x, z] = spotAt(0.3), a = Math.atan2(x - path[0][0], z - path[0][2]); return wrap(a - start.yaw) > 0 ? 0 : 1; })();
  hip.key(0, ...start.hip); hipT.key(0, yaw, 0.1, 0); chest.key(0, yaw, 0.15, 0); head.key(0, yaw, 0.17, 0);
  const lookTo = (x: number, z: number) => Math.atan2(mid[0] - x, mid[2] - z);
  for (let i = 0; i < n; i++) {
    const e = i % 2 ? 1 - first : first, other = 1 - e, s = (whole * (i + 1)) / (n + 0.001), [x, z] = spotAt(s), [x0, z0] = spotAt(s - 0.12), last = i >= n - 1, dir = last ? face : whole < 0.3 ? face : Math.atan2(x - x0, z - z0), y1 = yaw + wrap(dir - yaw), o = e ? -1 : 1, long = beat * (other === hurt ? 0.84 : 1.14), t1 = t + long, sore = other === hurt ? 1 : 0;
    const lx = Math.cos(y1) * 0.1 * o, lz = -Math.sin(y1) * 0.1 * o; put(e, t + long * 0.1, t1, x + lx, z + lz, y1 + o * 0.1, 0.05 + (e === hurt ? 0.015 : 0.03));
    // over the standing foot at the middle of the step, and lower on the leg that hurts
    const sf = feet[other], [mx, mz] = spotAt(s - (whole / n) * 0.93), [ex, ez] = spotAt(s - (whole / n) * 0.46), low = 0.89 - (whole / n) * 0.07; hip.key(t + long * 0.5, mx + (sf.x - mx) * 0.3, height(mx, mz) + (sore ? 0.875 : 0.905), mz + (sf.z - mz) * 0.3); hip.key(t1, ex, height(ex, ez) + low, ez);
    const hs = hurt ? -1 : 1, tip = sore ? hs * 0.15 : -hs * 0.03; hipT.key(t + long * 0.5, (yaw + y1) / 2 - o * 0.05, 0.12, sore ? -hs * 0.06 : hs * 0.03); chest.key(t + long * 0.5, (yaw + y1) / 2 + o * 0.07, 0.2 + sore * 0.1, tip); const hy = (yaw + y1) / 2 + clamp(wrap(lookTo(mx, mz) - (yaw + y1) / 2), -0.8, 0.8); head.key(t + long * 0.5, hy, 0.28 + sore * 0.06, tip * 0.4); yaw = y1; t = t1;
  }
  // the other foot comes alongside, both square to the scooter
  { const e = n % 2 ? 1 - first : first, o = e ? -1 : 1, f = face, y1 = yaw + wrap(f - yaw), base = seatOff(0, reach0 + 0.12, 0.05);
    put(e, t + 0.02, t + beat * 0.95, base[0] + Math.cos(f) * 0.2 * o + Math.sin(f) * 0.06, base[2] - Math.sin(f) * 0.2 * o + Math.cos(f) * 0.06, y1 + o * 0.2, 0.05); yaw = y1; t += beat; }
  const walked = t;
  // ---- the heave: down to it, both hands on, up on the legs, and it drops onto its wheels
  const squat = fallen ? clamp(1.1 - up[1], 0.25, 1) : 0.12, D = fallen ? 0.26 : 0.05, U = fallen ? 0.86 + Math.max(0, Math.abs(swing) - 0.45) * 0.5 : 0.35, grab = t - beat * 0.3 + D, lift0 = t + D, done = lift0 + U;
  const bowl = (tt: number, e: number, r: number, y: number, p: number, cp: number, hp: number, along = 0.05, tilt = 0) => { const s = seatOff(e, r, along), a = lies(e) + Math.PI, w = yaw + wrap(a - yaw); hip.key(tt, s[0], y + height(s[0], s[2]), s[2]); hipT.key(tt, w, p, 0); chest.key(tt, w, cp, tilt); head.key(tt, w, hp, 0); yaw = w; };
  heft.key(lift0, 0).key(lift0 + U * 0.22, fallen ? 0.05 : 0.2).key(lift0 + U * 0.55, 0.52).key(lift0 + U * 0.86, 1.02).key(done, 1).key(done + 0.1, 1);
  bowl(lift0, 0, reach0 + 0.1, 0.9 - 0.3 * squat, 0.2 + 0.62 * squat, 0.3 + 0.82 * squat, 0.3 + 0.42 * squat);
  const r1 = 0.48, mixed = (a: number, b: number, u: number) => a + (b - a) * u; for (const w of [0.28, 0.42, 0.55, 0.68, 0.84]) { heft.at(lift0 + U * w, out3); const q = clamp(out3[0], 0, 1), l = smooth(0, 0.85, w); bowl(lift0 + U * w, q, mixed(reach0 + 0.13, r1, smooth(0.1, 1, q)), 0.92 - 0.27 * squat * (1 - l), mixed(0.2 + 0.58 * squat, 0.16, l), mixed(0.3 + 0.72 * squat, 0.32, l), mixed(0.25 + 0.36 * squat, 0.38, l), 0.04, 0.05 * Math.sin(l * 6.28)); }
  bowl(done, 1, r1, 0.905, 0.12, 0.26, 0.42, 0.05); bowl(done + 0.12, 1, r1, 0.9, 0.1, 0.2, 0.36, 0.06);
  if (fallen) { // short steps in under it as it comes, more of them when it has to be swung round as well
    const far = Math.abs(swing) > 0.45, list: [number, number, number, number][] = far ? [[hurt, 0.12, 0.32, 0.42], [1 - hurt, 0.32, 0.52, 0.6], [hurt, 0.52, 0.72, 1], [1 - hurt, 0.72, 0.94, 1]] : [[hurt, 0.36, 0.62, 1], [1 - hurt, 0.62, 0.92, 1]];
    for (const [e, a, b, q] of list) { const o = e ? -1 : 1, h = lies(q) + Math.PI, p = seatOff(q, reach0 + 0.1 + (r1 - reach0 - 0.08) * q, 0.05); put(e, lift0 + U * a, lift0 + U * b, p[0] + Math.cos(h) * 0.15 * o, p[2] - Math.sin(h) * 0.15 * o, h + o * 0.16, 0.06); } }
  // ---- on: the outer foot turns, the inner one steps onto the deck, the outer one follows, and down
  t = done + 0.02; const ahead = heading + Math.PI, inner = side > 0 ? 0 : 1, outer = 1 - inner, hy = (a: number) => yaw + wrap(a - yaw), deck = (e: number) => { const f = e ? rig.feet.R : rig.feet.L, p = local(to, f.at); return p; }, toe = (e: number) => { const f = e ? rig.feet.R : rig.feet.L; qmul(Q, 0, to.q, 0, f.quat, 0); qrot(T, 0, Q, 0, 0, 0, 1); return Math.atan2(T[0], T[2]); };
  const body = (tt: number, x: number, y: number, z: number, turn: number, p: number, cp: number, hp: number, cr = 0) => { const q = local(to, [x, y, z]), w = hy(turn); hip.key(tt, q[0], q[1], q[2]); hipT.key(tt, w, p, 0); chest.key(tt, w, cp, cr); head.key(tt, w, hp, 0); yaw = w; };
  { const p = spot(side * 0.55, -0.4); put(outer, t, t + 0.27, p[0], p[2], ahead + side * -0.12, 0.05); }
  body(t + 0.25, side * 0.6, 0.905, -0.24, ahead + side * 0.55, 0.12, 0.26, 0.42, side * 0.04);
  { const p = deck(inner); put(inner, t + 0.22, t + 0.56, p[0], p[2], toe(inner), 0.17, p[1]); }
  body(t + 0.54, side * 0.4, 0.93, -0.36, ahead + side * 0.12, 0.18, 0.34, 0.4, side * 0.1);
  { const p = deck(outer); put(outer, t + 0.54, t + 0.86, p[0], p[2], toe(outer), 0.1, p[1]); }
  body(t + 0.76, side * 0.08, 0.975, -0.3, ahead, 0.3, 0.5, 0.3, side * 0.03); body(t + 0.98, 0, 0.84, -0.06, ahead, 0.34, 0.6, 0.24); body(t + 1.2, 0, 0.676, 0.05, ahead, 0.02, 0.3, 0.12); body(t + 1.32, 0, 0.69, 0.05, ahead, -0.16, 0.16, 0.05); body(t + 1.55, 0, 0.688, 0.05, ahead, -0.2, 0.15, 0.05);
  const total = t + 1.55, home0 = t + 1.16;
  // ---- hands
  const away = (tt: number): V3 => { heft.at(tt, out3); const a = lies(clamp(out3[0], 0, 1)) + Math.PI; return [Math.sin(a), 0, Math.cos(a)]; };
  const holding = (p: V3, slope: number, o: number): Grab["get"] => (tt) => { pose(tt); const w = local(place, p), d = away(tt), f = norm([d[0], slope, d[2]]); return { at: [w[0] - f[0] * 0.095, w[1] - f[1] * 0.095 + 0.022, w[2] - f[2] * 0.095], fingers: f, palm: [d[0] * 0.25, -1, d[2] * 0.25], pole: norm([-d[0] * 0.5 + d[2] * o * 0.6, -0.35, -d[2] * 0.5 - d[0] * o * 0.6]), fist: 0.85 }; };
  const barMid = onBars([side * 0.1, 1.0, -0.51]), front = side > 0 ? 1 : 0, rear = 1 - front; // the hand nearer the front wheels as he faces the scooter
  const grip = (e: number): Grab["get"] => () => { const g = e ? rig.hands.R : rig.hands.L; pose(1e9); const p = local(place, onBars(g.at)); qbars(bars, Q, 8); qmul(Q, 0, place.q, 0, Q, 8); qmul(Q, 4, Q, 0, g.quat, 0); qrot(T, 0, place.q, 0, (e ? 1 : -1) * 0.75, -0.75, 0.3); return { at: p, fingers: [0, 0, 1], palm: [0, -1, 0], pole: [T[0], T[1], T[2]], turn: [Q[4], Q[5], Q[6], Q[7]], fist: 1 }; };
  // while he walks: one hand to the side that hurts, the other swinging
  const beside = (e: number): Grab["get"] => (tt, c) => { hipT.at(tt, out3); const a = out3[0], s = Math.sin(a), co = Math.cos(a), o = e ? -1 : 1, near = e === hurt ? 1 : 0, sw = Math.sin((tt / beat) * Math.PI + (e === first ? 0 : Math.PI)) * 0.13 * smooth(0, 0.3, tt), x = near ? o * 0.17 : o * 0.27, y = near ? 0.1 : -0.1, z = near ? -0.055 : 0.05 + sw;
    const d = (u: number, v: number, w: number): V3 => [co * u + s * w, v, -s * u + co * w], p = d(x, y, z); return { at: [c[0] + p[0], c[1] + p[1], c[2] + p[2]], fingers: near ? d(-o * 0.6, -0.6, -0.15) : d(-o * 0.05, -0.95, 0.25), palm: near ? d(-o * 0.4, 0.05, 0.9) : d(-o, -0.1, 0.05), pole: near ? d(o * 0.85, 0.05, -0.6) : d(o * 0.5, -0.4, -0.8), fist: near ? 0.15 : 0.35 }; };
  const grabs: [Grab[], Grab[]] = [[], []]; for (const e of [0, 1]) grabs[e].push({ t0: -1, t1: -0.9, get: beside(e), lift: 0 });
  const seatTop: V3 = [side * 0.05, 0.85, 0.235]; grabs[front].push({ t0: walked - beat * 0.6, t1: grab, get: holding(barMid, -0.35, front ? -1 : 1), lift: 0 }); grabs[rear].push({ t0: walked - beat * 0.45, t1: grab + 0.06, get: holding(seatTop, -0.3, rear ? -1 : 1), lift: 0 });
  // the outer hand takes its own grip as he turns; the inner one follows across
  grabs[outer].push({ t0: t + 0.02, t1: t + 0.3, get: grip(outer), lift: 0.05 }); grabs[inner].push({ t0: t + 0.26, t1: t + 0.7, get: grip(inner), lift: 0.09 });

  const H3 = new Float64Array(3), fists = [0, 0];
  // nor are the legs: the hips come after a foot that is nearly out of reach, gently from a little before it is
  const legs = (c: Float32Array) => {
    for (let go = 0; go < 3; go++) for (let e = 0; e < 2; e++) {
      const j = (15 + e * 4) * 3, X = k.j[j] - k.j[3], Y = k.j[j + 1] - k.j[4], Z = k.j[j + 2] - k.j[5], ux = c[C.hipUp], uy = c[C.hipUp + 1], uz = c[C.hipUp + 2], fx = c[C.hipFore], fy = c[C.hipFore + 1], fz = c[C.hipFore + 2], i = C.foot + e * 3;
      const x = c[i] - c[0] - (uy * fz - uz * fy) * X - ux * Y - fx * Z, y = c[i + 1] - c[1] - (uz * fx - ux * fz) * X - uy * Y - fy * Z, z = c[i + 2] - c[2] - (ux * fy - uy * fx) * X - uz * Y - fz * Z, l = Math.hypot(x, y, z), d = l - (k.long[4 + e * 2] + k.long[5 + e * 2]) * 0.992 + 0.035; if (d <= 0) continue;
      const m = (d < 0.07 ? (d * d) / 0.14 : d - 0.035) / l; c[0] += x * m; c[1] += y * m; c[2] += z * m;
    }
  };
  const solve = (tt: number, c: Float32Array) => {
    hip.at(tt, c, C.hip); hipT.at(tt, H3); facing(c, C.hipUp, C.hipFore, H3[0], H3[1], H3[2]); chest.at(tt, H3); facing(c, C.chestUp, C.chestFore, H3[0], H3[1], H3[2]); head.at(tt, H3); facing(c, C.headUp, C.headFore, H3[0], H3[1], H3[2]); hipT.at(tt, H3); const yawNow = H3[0];
    for (let e = 0; e < 2; e++) {
      let f: Foot = start.feet[e], roll = 0, i = C.foot + e * 3, x = f.x, y = f.y, z = f.z, w = f.yaw;
      for (const s of steps) if (s.e === e && tt > s.t0) { const u = clamp((tt - s.t0) / (s.t1 - s.t0), 0, 1), g = smooth(0.05, 1, u); x = s.from.x + (s.to.x - s.from.x) * g; z = s.from.z + (s.to.z - s.from.z) * g; const rise = s.to.y - s.from.y, yu = rise > 0.04 ? smooth(0, 0.62, u) : rise < -0.04 ? smooth(0.35, 1, u) : u; y = s.from.y + rise * yu + Math.sin(Math.PI * Math.min(1, u * 1.03)) * s.lift; w = s.from.yaw + (s.to.yaw - s.from.yaw) * smooth(0.1, 0.85, u); const far = Math.min(1, Math.hypot(s.to.x - s.from.x, s.to.z - s.from.z) / 0.6); roll = u < 1 ? (Math.sin(Math.PI * smooth(0, 0.55, u)) * 0.5 - Math.sin(Math.PI * smooth(0.5, 1, u)) * 0.25) * far : 0; f = s.to; }
      c[i] = x; c[i + 1] = y + Math.max(0, roll) * 0.06; c[i + 2] = z; facing(c, C.footUp + e * 3, C.footFore + e * 3, w, roll, 0);
      const a = yawNow + wrap(w - yawNow) * 0.5 + (e ? -0.12 : 0.12), kx = Math.sin(a), kz = Math.cos(a); i = C.knee + e * 3; c[i] = kx; c[i + 1] = 0.25; c[i + 2] = kz;
      const list = grabs[e]; let n = 0; while (n < list.length - 1 && tt > list[n + 1].t0) n++;
      const lay1 = (h: Hold, k1: number, up1: number) => { hand(c, e, h.at[0], h.at[1] + up1, h.at[2], k1); elbow(c, e, h.pole[0], h.pole[1], h.pole[2], k1); if (h.turn) { qrot(T, 0, h.turn, 0, 0, 1, 0); qrot(T, 3, h.turn, 0, 0, 0, 1); for (let m = 0; m < 3; m++) { const p1 = C.handUp + e * 3 + m, p2 = C.handFore + e * 3 + m; c[p1] += (T[m] - c[p1]) * k1; c[p2] += (T[3 + m] - c[p2]) * k1; } } else palm(c, e, h.fingers, h.palm, k1); fists[e] += (h.fist - fists[e]) * k1; };
      const g = list[n], u = smooth(g.t0, g.t1, tt); if (n && u < 1) lay1(list[n - 1].get(tt, c), 1, 0); lay1(g.get(tt, c), n ? u : 1, n ? Math.sin(Math.PI * u) * g.lift : 0); if (n && u < 1) c[C.hand + e * 3 + 1] += Math.sin(Math.PI * u) * g.lift;
    }
    legs(c);
    // nobody's arms are longer than they are: he leans and shifts his weight until the hands arrive
    if (tt > walked - beat) for (let go = 0; go < 3; go++) {
      const b = chestAt(k, c), ux = c[C.chestUp], uy = c[C.chestUp + 1], uz = c[C.chestUp + 2], fx = c[C.chestFore], fy = c[C.chestFore + 1], fz = c[C.chestFore + 2], lx = uy * fz - uz * fy, ly = uz * fx - ux * fz, lz = ux * fy - uy * fx; let sx = 0, sy = 0, sz = 0;
      for (let e = 0; e < 2; e++) { if (fists[e] < 0.4) continue; const o = e ? -0.175 : 0.175, g = smooth(0.4, 0.85, fists[e]), x = c[C.hand + e * 3] - b[0] - lx * o, y = c[C.hand + e * 3 + 1] - b[1] - ly * o, z = c[C.hand + e * 3 + 2] - b[2] - lz * o, l = Math.hypot(x, y, z), m = (Math.max(0, l - 0.505) / l) * g * 0.62; sx += x * m; sy += y * m; sz += z * m; }
      const h = Math.hypot(sx, sz), turn = Math.min(0.22, h * 0.9), a = Math.atan2(sx, sz); if (h > 1e-3) { Q[0] = Math.cos(a) * Math.sin(turn / 2); Q[1] = 0; Q[2] = -Math.sin(a) * Math.sin(turn / 2); Q[3] = Math.cos(turn / 2); for (const i of [C.chestUp, C.chestFore]) { qrot(T, 0, Q, 0, c[i], c[i + 1], c[i + 2]); c[i] = T[0]; c[i + 1] = T[1]; c[i + 2] = T[2]; } }
      c[0] += sx * 0.6; c[1] += Math.max(-0.12, sy * 0.6); c[2] += sz * 0.6; legs(c);
    }
    return fists;
  };
  return { swing, solve, pose, total, home: home0, walked, heaving: [lift0, done] as const, seated: t + 1.2, side, plants: steps.map((s) => s.t1), step: beat, dropped: lift0 + U * 0.86 };
};
const qbars = (b: ArrayLike<number>, o: Float64Array, i: number) => { const w = Math.sqrt(Math.max(0, 1 + b[0] + b[5] + b[10])) / 2; o[i] = (b[6] - b[9]) / (4 * w); o[i + 1] = (b[8] - b[2]) / (4 * w); o[i + 2] = (b[1] - b[4]) / (4 * w); o[i + 3] = w; };
