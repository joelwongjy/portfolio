import * as T from "three";

import { face, spot } from "../dome/peak";

export type V = [number, number, number];
const D = Math.PI / 180, L0 = 19.4;
export const HALF = 1.45, HEAD = 2.35, FEET = -0.75;

const around = (az: number, y: number) => { const q: number[] = []; for (let d = -9; d <= 9; d += 3) for (const h of [0, 1.2, 2.4]) q.push(face(az + d, y + h).raw); return [Math.min(...q), q.reduce((a, b) => a + b) / q.length]; };
const DROP: [number, number][] = [[0, L0], [40, 17.8], [100, 16.2], [150, 15.6], [190, 14.4], [215, 13.6], [250, 11.4], [300, 9.8], [345, 9], [380, 8.2], [430, 7.6], [490, 7.2], [548, 6.6], [600, 4.8], [640, 3.2], [668, 2.1]];
const level = (t: number) => { let i = 1; while (i < DROP.length - 1 && t > DROP[i][0]) i++; const [a, b] = [DROP[i - 1], DROP[i]], k = (t - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; };
const TOP_AZ = 113, SWEEP = 645;
const LOOKS: [number, number][] = [[95, 170], [235, 335], [400, 470], [545, 625]];
const open = (t: number) => { let k = 0; for (const [a, b] of LOOKS) k = Math.max(k, Math.min(1, (t - a + 14) / 14, (b + 14 - t) / 14)); return Math.max(0, k); };
const spiral = (): V[] => {
  const n = 65, step = SWEEP / n, want = Array.from({ length: n + 1 }, (_, i) => { const t = i * step; const k = open(t), [low, mid] = around(TOP_AZ - t, level(t)); return i < 5 ? 15 : Math.min(21.5 + 4 * k, Math.max(9.5, (low - 2.8) * (1 - k) + (mid - 0.4) * k)); });
  const held = want.map((_, i) => Math.min(...want.map((w, j) => w + 1.35 * Math.abs(i - j))));
  let r = held;
  for (let k = 0; k < 3; k++) r = r.map((_, i) => { let s = 0, w = 0; for (let j = -3; j <= 3; j++) if (r[i + j] !== undefined) { const g = 4 - Math.abs(j); s += r[i + j] * g; w += g; } return s / w; });
  return r.map((q, i): V => spot(TOP_AZ - i * step, level(i * step), q)).slice(5);
};
const Y0 = 0.12;
const STATION: V[] = [[106.4, 0.27, -317.2], [100.8, Y0, -316.62], [95.7, Y0, -314.74], [90.4, Y0, -312.77], [85, Y0, -310.77]];
const ENTRY: V[] = [[81.4, Y0, -309.1], [79.5, Y0, -306.2], [78.7, Y0, -301.6], [78.55, Y0, -295.4], [78.7, 0.2, -288.8], [80, 0.36, -283], [82.3, 0.65, -280]];
const LIFT = Array.from({ length: 9 }, (_, i): V => { const t = i / 8; return [84.6 + 22.9 * t, 1.3 + 17.6 * t, -278.6 + 8.6 * t]; });
const CREST: V[] = [[110.8, 19.4, -269.6], [113.9, 19, -271.1], [115.8, 18.5, -273.9], [116.2, 18, -277.2]];
const RETURN: V[] = [[106.8, 2.1, -252.4], [112.4, 1.3, -250.8], [117.6, 0.55, -251], [121.8, 0.02, -253.8], [124.9, -0.16, -258.4], [128.7, 0.2, -264.9], [132.3, 0.36, -272.4], [133.5, 0.42, -280], [132.6, 0.44, -288], [129.6, 0.44, -295.8], [125, 0.42, -303], [119.4, 0.34, -310.6], [113.2, 0.34, -315.4]];

const curve = new T.CatmullRomCurve3([...STATION, ...ENTRY, ...LIFT, ...CREST, ...spiral(), ...RETURN].map((p) => new T.Vector3(...p)), true, "centripetal");
curve.arcLengthDivisions = 4000;
export const LENGTH = curve.getLength();
const N = Math.round(LENGTH / 0.4), P = curve.getSpacedPoints(N).slice(0, N);
for (let k = 0; k < 14; k++) { const y = P.map((p, i) => (P[(i + N - 1) % N].y + 2 * p.y + P[(i + 1) % N].y) / 4); y.forEach((v, i) => { P[i].y = v; }); }
const G = LENGTH / N, wrap = (s: number) => ((s % LENGTH) + LENGTH) % LENGTH;
export const point = (s: number, out = new T.Vector3()) => { const x = wrap(s) / G, i = Math.floor(x) % N; return out.lerpVectors(P[i], P[(i + 1) % N], x - Math.floor(x)); };
export const near = (x: number, y: number, z: number) => { let best = 1e9, at = 0; for (let i = 0; i < N; i++) { const p = P[i], d = (p.x - x) ** 2 + (p.y - y) ** 2 * 4 + (p.z - z) ** 2; if (d < best) { best = d; at = i; } } return at * G; };
const a0 = new T.Vector3(), b0 = new T.Vector3(), c0 = new T.Vector3();
export const slope = (s: number) => { point(s + 0.6, a0); point(s - 0.6, b0); return (a0.y - b0.y) / Math.hypot(a0.x - b0.x, a0.z - b0.z); };
export const bend = (s: number) => { point(s + 2, a0); point(s, b0); point(s - 2, c0); const u = Math.atan2(b0.x - c0.x, b0.z - c0.z), v = Math.atan2(a0.x - b0.x, a0.z - b0.z); return Math.atan2(Math.sin(v - u), Math.cos(v - u)) / 2; };
export const S = { stop: near(91.5, Y0, -313.18), lift: near(84.6, 1.3, -278.6), top: near(108.5, 19.1, -269.8), out: near(112.4, 1.3, -250.8), splash: near(121.6, 0.28, -252.2), wet: near(127, 0.05, -263), brake: near(129.6, 0.25, -295.8) };

const raw = Array.from({ length: N }, (_, i) => { const s = i * G, k = s > S.top + 1 && s < S.brake ? bend(s) : 0; return T.MathUtils.clamp(k * (s < S.splash ? 7.5 : 3), -0.44, 0.44); });
const roll = raw.map((_, i) => { let t = 0; for (let j = -10; j <= 10; j++) t += raw[(i + j + N) % N]; return t / 21; });
export const lean = (s: number) => { const x = wrap(s) / G, i = Math.floor(x) % N; return roll[i] + (roll[(i + 1) % N] - roll[i]) * (x - Math.floor(x)); };
const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
export const frame = (s: number, m: T.Matrix4, reach = 0.7) => {
  point(s - reach, a0); point(s + reach, b0);
  Z.subVectors(a0, b0).normalize(); X.crossVectors(UP, Z).normalize(); Y.crossVectors(Z, X);
  const r = lean(s), c = Math.cos(r), n = Math.sin(r);
  a0.copy(X).multiplyScalar(c).addScaledVector(Y, n); b0.copy(Y).multiplyScalar(c).addScaledVector(X, -n);
  m.makeBasis(a0, b0, Z);
  return m.setPosition(point(s, c0));
};
export const side = (s: number, off: number, up: number): V => { point(s + 0.6, a0); point(s - 0.6, b0); const dx = a0.x - b0.x, dz = a0.z - b0.z, l = Math.hypot(dx, dz); point(s, c0); return [c0.x - (dz / l) * off, c0.y + up, c0.z + (dx / l) * off]; };

export const inside = (s: number) => s > S.lift - 5 && s < S.out - 3;
export const polar = (s: number) => { point(s, c0); const x = c0.x - 104, z = c0.z + 275; return { az: (Math.atan2(x, -z) / D + 360) % 360, r: Math.hypot(x, z), y: c0.y }; };

const gaps = P.map((_, i) => { const s = i * G; if (s < S.top + 2 || s > S.out - 3) return 99; const { az, r, y } = polar(s); return Math.max(face(az, y + 0.7).raw, face(az, y + 1.6).raw) - r; });
const wide = gaps.map((g) => (g < 5 ? Math.max(HALF + 0.5, g + 1.6) : 0));
for (let i = 0; i < N; i++) if (wide[i]) { let a = i; while (wide[(a + N - 1) % N] && i - a < 20) a--; let b = i; while (wide[(b + 1) % N] && b - i < 20) b++; if (b - a < 8) wide[i] = 0; }
export const gapAt = (s: number) => gaps[Math.floor(wrap(s) / G) % N];
export const openTo = (s: number) => wide[Math.floor(wrap(s) / G) % N];
const T0 = P.map((_, i) => { const a = P[(i + 1) % N], b = P[(i + N - 1) % N], l = Math.hypot(a.x - b.x, a.z - b.z); return [(a.x - b.x) / l, (a.z - b.z) / l]; });
const CELL = 3, cells = new Map<number, number[]>(), tile = (a: number, b: number) => (a + 4096) * 8192 + b + 4096;
P.forEach((p, i) => { const s = i * G; for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const k = tile(Math.floor(p.x / CELL) + a, Math.floor(p.z / CELL) + b), c = cells.get(k); if (c) c.push(i); else cells.set(k, [i]); } });
export const opening = (x: number, y: number, z: number, grow = 0) => {
  for (const i of cells.get(tile(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
    const p = P[i], dx = x - p.x, dz = z - p.z, [tx, tz] = T0[i];
    if (Math.abs(dx * tx + dz * tz) > 0.5) continue;
    const off = -dx * tz + dz * tx, h = y - p.y;
    const slim = i * G > S.out + 11 || i * G < S.lift - 4, big = Math.abs(i * G - 232) < 11 ? 2 : 0;
    if (Math.abs(off) < (slim ? 1.05 : HALF + 1.3 + big) + grow && h > FEET - grow && h < HEAD + (slim ? 0.3 : 1.25 + big) + grow) return true;
    if (wide[i] && off > 0 && off < wide[i] + grow && h > -0.25 - grow && h < HEAD + 0.45 + grow) return true;
  }
  return false;
};
