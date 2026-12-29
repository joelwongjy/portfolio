import * as T from "three";

import { DARK, type Shape, shape, type V } from "./kit";

// The boats of Cloudhop are herons on the wing: neck drawn in, legs trailing, the back hollowed out into a seat. Ahead is -z.
export type Coat = { down: string; wing: string; quill: string; cloth: string };
const BLUE = { down: "#f1ebdd", wing: "#8fb1c9", quill: "#54779b" }, SNOW = { down: "#faf6ec", wing: "#e9e6da", quill: "#9fb6c0" }, SLATE = { down: "#dfe6e8", wing: "#7393b2", quill: "#3f5d84" }, SAND = { down: "#f7ead0", wing: "#dcb48c", quill: "#b0714e" };
export const COATS: Coat[] = [
  { ...BLUE, cloth: "#d2573b" }, { ...SNOW, cloth: "#1f8a8c" }, { ...SLATE, cloth: "#e8b23f" }, { ...SAND, cloth: "#2f6ea0" },
  { ...BLUE, cloth: "#a9486f" }, { ...SNOW, cloth: "#df5f3a" }, { ...SLATE, cloth: "#7cc7ac" }, { ...SAND, cloth: "#7d9a45" },
];
export const EYE: V = [0, 1.32, 0.5], STICK: V = [0, 0.62, -0.04];
const LEG = "#8a7a4c", BILL = "#d8912f";

// the outline of a heron flying to the right, about two across, for signs and flags
export const EMBLEM: [number, number][] = [[1, 0.11], [0.64, 0.21], [0.55, 0.28], [0.44, 0.25], [0.4, 0.13], [0.3, 0.12], [0.2, 0.17], [0.08, 0.32], [0, 0.72], [-0.26, 1], [-0.27, 0.78], [-0.41, 0.77], [-0.35, 0.57], [-0.48, 0.5], [-0.37, 0.3], [-0.46, 0.19], [-0.4, 0.08], [-0.55, 0.05], [-1, -0.01], [-1, -0.06], [-0.5, -0.07], [-0.2, -0.2], [0.14, -0.17], [0.36, -0.06], [0.5, 0.05], [0.54, 0.13], [0.64, 0.14]];

const smooth = (rows: number[][], x0: number) => {
  let i = 0; while (i < rows.length - 2 && rows[i + 1][0] < x0) i++;
  const f = Math.min(1, Math.max(0, (x0 - rows[i][0]) / (rows[i + 1][0] - rows[i][0]))), at = (k: number) => rows[Math.min(rows.length - 1, Math.max(0, k))];
  return rows[0].map((_, c) => { const [a, b, d, e] = [at(i - 1)[c], at(i)[c], at(i + 1)[c], at(i + 2)[c]]; return b + 0.5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a))); });
};
// breast to tail: z, belly, back, half width; the seat is an oval cut into the back about SEAT, HOLE either way
const BODY = [[-1.04, 0.56, 0.62, 0.02], [-0.97, 0.36, 0.78, 0.18], [-0.8, 0.18, 0.87, 0.33], [-0.5, 0.08, 0.9, 0.45], [-0.1, 0.03, 0.89, 0.52], [0.3, 0.06, 0.87, 0.52], [0.7, 0.17, 0.86, 0.45], [1.1, 0.36, 0.82, 0.29], [1.45, 0.54, 0.76, 0.14], [1.7, 0.65, 0.7, 0.04]];
const SEAT = 0.33, HOLE = 0.52, NOSE = -1.04, END = 1.7;
const brim = (z: number) => Math.PI - 1.04 * Math.sqrt(Math.max(0, 1 - ((z - SEAT) / HOLE) ** 2));
const round = (a: number, z: number, off = 0): V => { const [, low, top, w] = smooth(BODY, z), mid = low + (top - low) * 0.5; return [Math.sin(a) * (Math.max(0, w) + off), mid - Math.cos(a) * ((top - low) / 2 + off), z]; };
const along = (v: number) => (v < 0.3 ? NOSE + (SEAT - HOLE - NOSE) * Math.sin((v / 0.3) * Math.PI * 0.5) ** 1.1 : v < 0.7 ? SEAT - HOLE * Math.cos(((v - 0.3) / 0.4) * Math.PI) : SEAT + HOLE + (END - SEAT - HOLE) * ((v - 0.7) / 0.3));
const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const blend = (a: string, b: string, t: number) => "#" + new T.Color(a).lerp(new T.Color(b), t).getHexString();

// a sheet turned so that it faces the given way at its middle
const face = (s: Shape, f: (u: number, v: number) => V, to: V, nu: number, nv: number, uv: [number, number, number, number] = [0, 0, 1, 1]) => {
  const k = [...s.kind], q = [f(0.52, 0.5), f(0.48, 0.5), f(0.5, 0.52), f(0.5, 0.48)].map((p) => new T.Vector3(...p)), n = q[0].sub(q[1]).cross(q[2].sub(q[3]));
  s.sheet(n.dot(new T.Vector3(...to)) > 0 ? f : (u, v) => f(1 - u, v), uv, nu, nv, () => k);
};
const feather = (s: Shape, root: V, tip: V, w: number, lift: number, top: string, under: string) => {
  const d = new T.Vector3(tip[0] - root[0], 0, tip[2] - root[2]).normalize(), side: V = [-d.z, 0, d.x];
  const f = (o: number) => (u: number, v: number): V => { const p = mix(root, tip, v), q = (u - 0.5) * 2, wide = w * (0.6 + 0.4 * Math.sin(Math.min(1, v * 1.5) * 1.57)) * Math.sqrt(Math.max(0.03, 1 - Math.max(0, (v - 0.7) / 0.3) ** 2)); return [p[0] + side[0] * q * wide, p[1] + 0.014 * (1 - q * q) + lift * v * v - (o < 0 ? 0.008 : 0), p[2] + side[2] * q * wide]; };
  s.lacquer(top, 0.48); face(s, f(1), [0, 1, 0], 2, 5, [0, 0, w, 1]);
  s.lacquer(under, 0.6); face(s, f(-1), [0, -1, 0], 2, 5, [0, 0, w, 1]);
};
// one spread wing from the shoulder at 0; the arm of it is solid, behind lie the flight feathers, fanned out towards the tip
export const wing = (c: Coat, e: number) => (s: Shape) => {
  const m = (p: V): V => [p[0] * e, p[1], p[2]], WRIST: V = [0.56, 0.17, -0.2], TIP: V = [0.9, 0.25, 0.02];
  const lead = (t: number): V => { const a: V = [-0.03, -0.03, 0], k = 1 - t; return [0, 1, 2].map((i) => k * k * a[i] + 2 * k * t * (WRIST[i] * 1.15 + 0.02) + t * t * TIP[i]) as V; };
  const deep = (t: number) => 0.62 - 0.36 * t, fan = (t: number) => 1.42 * Math.max(0, (t - 0.12) / 0.88) ** 1.5;
  const back = (t: number, l: number, y = 0): V => { const p = lead(t), a = fan(t); return [p[0] + Math.sin(a) * l, p[1] + y, p[2] + Math.cos(a) * l]; };
  const n = 15, pale = blend(c.quill, c.down, 0.72);
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), long = 0.94 + 0.02 * Math.sin(i * 5) - 0.12 * t;
    feather(s, m(back(t, deep(t) * 0.55, -0.012 + i * 0.0022)), m(back(t, long, -0.05 + 0.05 * t)), 0.072 - 0.012 * t, 0.03 + 0.09 * t, blend(c.wing, c.quill, 0.45 + 0.55 * t), pale);
  }
  for (let i = 0; i < 11; i++) { const t = i / 10; feather(s, m(back(t, deep(t) * 0.35, 0.024)), m(back(t, deep(t) + 0.12, 0.012)), 0.075, 0.01, blend(c.wing, c.quill, 0.22), pale); }
  // the arm: rounded in front, thin behind
  const skin = (o: number) => (u: number, v: number): V => { const a = v * 1.571, l = 1 - Math.cos(a), t = u, p = back(t, l * deep(t) * 1.02 - 0.03); return m([p[0], p[1] + 0.006 + o * (0.062 - 0.036 * t) * Math.sin(Math.min(1, v * 2.2) * 1.571) * (1 - v * 0.62), p[2]]); };
  s.lacquer(c.wing, 0.44); face(s, skin(1), [0, 1, 0], 10, 6); s.lacquer(c.down, 0.6); face(s, skin(-1), [0, -1, 0], 10, 6);
};
const head = (s: Shape, c: Coat, at: V, pitch: number, big = 1) => s.at(...at, 0, () => {
  s.lacquer(c.down, 0.4); const k = [...s.kind];
  s.sheet((u, v) => { const a = u * Math.PI * 2, b = v * Math.PI, r = Math.sin(b); return [Math.cos(a) * r * 0.082, Math.sin(a) * r * 0.088 + 0.012 * Math.cos(b), Math.cos(b) * -0.17]; }, [0, 0, 1, 1], 12, 8, () => k);
  s.lacquer(BILL, 0.35); s.tube([[0, -0.012, -0.13], [0, -0.016, -0.3], [0, -0.03, -0.66]], (f) => 0.042 * (1 - f) ** 0.8 + 0.004, 7, 5);
  s.lacquer("#8a5a1e", 0.4).box([0.05, 0.004, 0.3], [0, -0.022, -0.29], 0);
  for (const e of [-1, 1]) {
    s.lacquer(c.quill, 0.45).tube([[e * 0.05, 0.05, -0.12], [e * 0.074, 0.056, 0.0], [e * 0.05, 0.06, 0.13], [e * 0.03, 0.05, 0.3]], (f) => 0.03 - 0.018 * f, 5, 6);
    s.lacquer("#f0c84a", 0.2).ball(0.023, [e * 0.068, 0.012, -0.062], 8); s.lacquer("#0c0e12", 0.08).ball(0.0145, [e * 0.081, 0.012, -0.066], 8);
  }
  for (const e of [-1, 1]) feather(s, [e * 0.014, 0.05, 0.1], [e * 0.05, 0.0, 0.62], 0.014, 0.03, c.quill, c.quill);
}, big, [pitch, 0, 0]);

export const SHOULDER: V = [0.47, 0.72, -0.32];
export const heron = (c: Coat, q = 1) => shape((s) => {
  const fine = q === 1, rows = fine ? 40 : 20 / q;
  s.lacquer(c.down, 0.42); face(s, (u, v) => { const z = along(v); return round((u * 2 - 1) * brim(z), z); }, [0, -1, 0], fine ? 24 : 14 / q, rows, [0, 0, 2, 3]);
  // the grey of the back lies over the shoulders and round the seat, ending in scallops
  s.lacquer(c.wing, 0.45);
  for (const e of [-1, 1]) face(s, (u, v) => { const z = along(0.1 + v * 0.9), a = 1.3 + (fine ? 0.07 * Math.abs(Math.sin(v * 31)) : 0.03) + 1.68 * Math.min(1, Math.max(0, (-0.15 - z) / 0.46)) ** 1.7; return round(e * (a + (Math.max(a, brim(z)) - a) * u), z, 0.009); }, [e, 0.6, 0], fine ? 8 : 4 / q, fine ? 54 : rows);
  // the well: its rolled edge, lining, seat and the post for the stick
  const lip = (a: number, off = 0): V => { const z = SEAT - HOLE * Math.cos(a), g = Math.min(1, Math.abs(Math.sin(a)) * 1); return round((Math.sin(a) < 0 ? -1 : 1) * (Math.PI - 1.04 * g), z, off); };
  s.matt(blend(c.cloth, "#3a2c22", 0.55), 0.85); face(s, (u, v) => { const p = lip(u * Math.PI * 2), d = Math.min(1, v / 0.75), k = v < 0.75 ? 1 - 0.4 * d ** 3 : 0.6 * (1 - (v - 0.75) / 0.25); return [p[0] * k, p[1] + (0.17 - p[1]) * Math.sin(d * 1.571), SEAT + (p[2] - SEAT) * k]; }, [0, 0, -1], fine ? 28 : 14 / q, fine ? 8 : 5 / q);
  s.lacquer(c.cloth, 0.4).tube(Array.from({ length: 30 }, (_, i): V => lip((i / 28) * Math.PI * 2, 0.008)), 0.031, 8, 0, false);
  s.matt(c.cloth, 0.62); s.box([0.6, 0.2, 0.42], [0, 0.42, 0.55], 0.05); s.box([0.52, 0.5, 0.1], [0, 0.76, 0.76], 0.045, [0.2, 0, 0]);
  s.lacquer(DARK, 0.5).box([0.16, 0.42, 0.12], [0, 0.36, STICK[2]], 0.02);
  // the neck grows out of the breast and folds back on itself in flight; a collar in the cloth's colour
  const neck: V[] = [[0, 0.5, -0.5], [0, 0.6, -0.82], [0, 0.8, -1.07], [0, 1.0, -1.08], [0, 1.13, -0.95], [0, 1.27, -0.89], [0, 1.36, -0.99], [0, 1.37, -1.1]], thick = (f: number) => 0.066 + 0.205 * (1 - f) ** 1.7;
  s.lacquer(c.down, 0.42).tube(neck, thick, 12, 24);
  if (fine) { s.lacquer(c.quill, 0.5); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) s.ball(0.017, [e * 0.05, 0.86 + i * 0.05, -1.2 + i * 0.014 + Math.max(0, i - 2) * 0.03], 6); }
  const curve = new T.CatmullRomCurve3(neck.map((p) => new T.Vector3(...p)), false, "centripetal"), o = curve.getPoint(0.5), d = curve.getTangent(0.5), up = new T.Vector3(1, 0, 0).cross(d).normalize(), r = thick(0.5) + 0.008;
  s.lacquer(c.cloth, 0.4).tube(Array.from({ length: 13 }, (_, i): V => { const a = (i / 12) * Math.PI * 2; return [Math.cos(a) * r, o.y + up.y * Math.sin(a) * r, o.z + up.z * Math.sin(a) * r]; }), 0.03, 6, 0, false);
  head(s, c, [0, 1.39, -1.16], 0.1);
  for (let i = -3; i < 4; i++) feather(s, [i * 0.03, 0.69 - Math.abs(i) * 0.008, 1.28], [i * 0.1, 0.62 - Math.abs(i) * 0.012, 1.86 - Math.abs(i) * 0.05], 0.058, 0.02, blend(c.wing, c.quill, 0.5), blend(c.quill, c.down, 0.6));
  s.lacquer(LEG, 0.5); for (const e of [-1, 1]) { s.tube([[e * 0.1, 0.42, 1.05], [e * 0.09, 0.42, 1.4], [e * 0.08, 0.4, 1.72]], (f) => 0.034 - 0.014 * f, 6, 4); for (const x of [-0.05, 0, 0.05]) s.tube([[e * 0.08, 0.4, 1.7], [e * 0.08 + x, 0.36, 1.9]], 0.011, 3, 0, false); }
}, q);
export const flight = (c: Coat, e: number, q = 1) => shape(wing(c, e), q);

// the old bird that stands on the nest in the middle
export const wader = (s: Shape, c: Coat) => {
  s.at(0, 1.08, 0.05, 0, () => {
    s.lacquer(c.down, 0.42); face(s, (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI, r = Math.sin(b) ** 0.8; return [Math.cos(a) * r * 0.26, Math.sin(a) * r * 0.27, Math.cos(b) * -0.6]; }, [-1, 0, 0], 16, 12);
    for (const e of [-1, 1]) s.at(e * 0.16, 0.16, -0.3, 0, () => wing(c, e)(s), 1.1, [0, 0, e * 0.55]);
    for (let i = -2; i < 3; i++) feather(s, [i * 0.03, 0.02, 0.5], [i * 0.07, -0.05, 0.92], 0.06, 0, c.quill, c.quill);
  }, 1, [0.5, 0, 0]);
  s.lacquer(c.down, 0.42).tube([[0, 1.16, -0.3], [0, 1.36, -0.56], [0, 1.58, -0.5], [0, 1.76, -0.36], [0, 1.98, -0.38], [0, 2.1, -0.5]], (f) => 0.15 - 0.09 * Math.min(1, f * 1.3), 9, 16);
  head(s, c, [0, 2.12, -0.58], 0.12);
  s.lacquer(LEG, 0.5); for (const e of [-1, 1]) s.tube([[e * 0.1, 0.94, 0.14], [e * 0.1, 0.5, 0.2], [e * 0.1, 0, 0.08]], (f) => 0.036 - 0.012 * f, 6, 5);
};
