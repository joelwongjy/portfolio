import * as T from "three";

import { COLS, MARKS } from "./line";

export type V = [number, number, number];
export const HEART = 74.4, RAIL = -0.42;
export const LOW = -3.55, SHIFT = 27.582;
const UNPACK = COLS.map((c) => { let w = 0; return c.split(",").map((d) => (w += Number(d))); });
const pts = UNPACK[0].map((x, i) => new T.Vector3(x / 100, UNPACK[1][i] / 100, UNPACK[2][i] / 100)), SPEED = UNPACK[3].map((v) => v / 10);
const curve = new T.CatmullRomCurve3(pts, true, "centripetal");
curve.arcLengthDivisions = 6000;
const raw0 = curve.getLength(), N = Math.round(raw0 / 0.4), P = curve.getSpacedPoints(N).slice(0, N);
const soften = (rounds: number, keys: ("x" | "y" | "z")[]) => { for (let k = 0; k < rounds; k++) for (const q of keys) { const v = P.map((p, i) => (P[(i + N - 1) % N][q] + 2 * p[q] + P[(i + 1) % N][q]) / 4); v.forEach((w, i) => { P[i][q] = w; }); } };
soften(8, ["y"]); soften(4, ["x", "z"]);
const steps = P.map((p, i) => p.distanceTo(P[(i + 1) % N]));
export const LENGTH = steps.reduce((a, b) => a + b, 0);
const G = LENGTH / N;
export const wrap = (s: number) => ((s % LENGTH) + LENGTH) % LENGTH;
export const point = (s: number, out = new T.Vector3()) => { const x = wrap(s) / G, i = Math.floor(x) % N; return out.lerpVectors(P[i], P[(i + 1) % N], x - Math.floor(x)); };
export const near = (x: number, y: number, z: number) => { let best = 1e9, at = 0; P.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.y - y) ** 2 * 4 + (p.z - z) ** 2; if (d < best) { best = d; at = i; } }); return at * G; };
const a0 = new T.Vector3(), b0 = new T.Vector3(), c0 = new T.Vector3();
export const slope = (s: number) => { point(s + 0.6, a0); point(s - 0.6, b0); return (a0.y - b0.y) / Math.hypot(a0.x - b0.x, a0.z - b0.z); };
export const bend = (s: number) => { point(s + 2, a0); point(s, b0); point(s - 2, c0); const u = Math.atan2(b0.x - c0.x, b0.z - c0.z), v = Math.atan2(a0.x - b0.x, a0.z - b0.z); return Math.atan2(Math.sin(v - u), Math.cos(v - u)) / 2; };
const at = (k: number) => near(...(pts[Math.round(k * pts.length) % pts.length].toArray() as V));
const FROM = LOW + RAIL, LINE = 31 + SHIFT;
export const S = {
  stop: near(2.1, FROM, LINE), gate: near(14, FROM, LINE), door: near(14, FROM, LINE) + 13.3, one: at(MARKS.one0), oneTop: at(MARKS.one1), two: at(MARKS.two0), twoTop: at(MARKS.two1), three: at(MARKS.three0), top: at(MARKS.three1) + 1,
  home: at(MARKS.home), brake: at(MARKS.end) - 1, slow: at(MARKS.end) + 6, back: near(-13.5, FROM, LINE),
};
export const pace = (s: number) => { const x = (wrap(s) / LENGTH) * SPEED.length, i = Math.floor(x) % SPEED.length; return SPEED[i] + (SPEED[(i + 1) % SPEED.length] - SPEED[i]) * (x - Math.floor(x)); };
const LEAN = Array.from({ length: N }, (_, i) => { const s = i * G, v = s > S.top + 2 && s < S.slow + 8 ? Math.max(5, pace(s)) : 3; return T.MathUtils.clamp(Math.atan((v * v * bend(s)) / 2 / 9.81) * 0.85, -0.85, 0.85); });
const roll = LEAN.map((_, i) => { let t = 0, w = 0; for (let j = -16; j <= 16; j++) { const g = 17 - Math.abs(j); t += LEAN[(i + j + N) % N] * g; w += g; } return t / w; });
export const lean = (s: number) => { const x = wrap(s) / G, i = Math.floor(x) % N; return roll[i] + (roll[(i + 1) % N] - roll[i]) * (x - Math.floor(x)); };
const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
export const frame = (s: number, m: T.Matrix4, reach = 0.9) => {
  point(s - reach, a0); point(s + reach, b0);
  Z.subVectors(a0, b0).normalize(); X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X);
  const r = lean(s), c = Math.cos(r), n = Math.sin(r);
  a0.copy(X).multiplyScalar(c).addScaledVector(Y, n); b0.copy(Y).multiplyScalar(c).addScaledVector(X, -n);
  m.makeBasis(a0, b0, Z);
  return m.setPosition(point(s, c0));
};
export const samples = P;
export const STEP = G;
