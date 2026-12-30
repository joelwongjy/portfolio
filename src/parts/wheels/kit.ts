import * as T from "three";

import type { P } from "../../core/plan";
import { BRUSHED, type Coat, HIDE, LAMP, PLAIN, PRINT, RUBBER, type Shape, type V } from "../orbit/kit";

export type At = Record<string, number[]>;
const flat = { vary: 0, kind: PLAIN };
export const BRASS: Coat = { c: "#c4933f", rough: 0.2, metal: 1, kind: BRUSHED, grime: 0.22, vary: 0 };
export const IRON: Coat = { c: "#1a1a1b", rough: 0.55, metal: 0.3, grime: 0.35, ...flat };
export const TYRE: Coat = { c: "#24221f", rough: 0.9, kind: RUBBER, grime: 0.5, vary: 0 };
export const HOLE: Coat = { c: "#090807", rough: 0.95, grime: 0, ao: 0.4, ...flat };
export const LEATHER: Coat = { c: "#4a1a13", rough: 0.46, kind: HIDE, grime: 0.25, vary: 0 };
export const WOOD: Coat = { c: "#6e4425", rough: 0.55, kind: HIDE, grime: 0.35, vary: 0.12 };
export const INK: Coat = { c: "#ffffff", rough: 0.42, kind: PRINT, grime: 0.18, vary: 0 };
export const ink = (c: string): Coat => ({ ...INK, c });
export const LENS: Coat = { c: "#f3e6bd", rough: 0.12, kind: LAMP, grime: 0, vary: 0 };
export const gloss = (c: string): Coat => ({ c, rough: 0.27, grime: 0.18, ...flat });
export const range = (n: number, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
export const ring = (s: Shape, R: number, r: number, at: V = [0, 0, 0], n = 40, m = 8) => s.turn(range(m, 0, Math.PI * 2).map((t): P => [R + Math.cos(t) * r, Math.sin(t) * r]), at, n);

export const wheel = (s: Shape, r: number, w: number, spokes: number, paint: string, tyre = TYRE) => s.put(0, 0, 0, 0, () => {
  const a = r - 0.05, b = r - 0.115;
  s.coat(tyre).turn([[a, -w], [r - 0.012, -w * 0.9], [r, 0], [r - 0.012, w * 0.9], [a, w], [a, -w]], [0, 0, 0], 36);
  s.coat(gloss(paint)).turn([[b, -w * 0.8], [a + 0.004, -w * 0.8], [a + 0.004, w * 0.8], [b, w * 0.8], [b, -w * 0.8]], [0, 0, 0], 36);
  for (let i = 0; i < spokes; i++) { const t = (i / spokes) * Math.PI * 2, c = Math.cos(t), k = Math.sin(t); s.tube([[c * 0.05, 0, k * 0.05], [c * (b + 0.01), 0, k * (b + 0.01)]], (f) => 0.021 - 0.007 * f, 6); }
  s.turn([[0, -0.075], [0.075, -0.07], [0.082, 0], [0.075, 0.07], [0, 0.075]], [0, 0, 0], 16);
  s.coat(BRASS);
  for (const e of [-1, 1]) s.put(0, e * 0.07, 0, 0, () => s.turn([[0.058, 0], [0.056, 0.03], [0.04, 0.052], [0, 0.056]], [0, 0, 0], 16), e < 0 ? Math.PI : 0);
}, 0, Math.PI / 2);

export const helm = (s: Shape, R: number) => {
  s.coat({ ...WOOD, c: "#3a1d10", rough: 0.3 });
  ring(s, R, 0.0135, [0, 0, 0], 56, 10);
  s.coat(BRASS);
  for (const a of range(3, 0, Math.PI * 1.5)) s.tube([[Math.sin(a) * 0.026, -0.018, Math.cos(a) * 0.026], [Math.sin(a) * (R - 0.004), 0, Math.cos(a) * (R - 0.004)]], 0.0065, 8);
  s.turn([[0.03, -0.035], [0.034, -0.02], [0.03, -0.004], [0.012, 0.004], [0, 0.005]], [0, 0, 0], 20);
};

export const lever = (s: Shape, tall: number) => {
  s.coat({ ...IRON, metal: 0.8 }).tube([[0, 0, 0], [0, tall - 0.01, 0]], (f) => 0.012 - 0.003 * f, 10);
  s.coat(BRASS).ball(0, tall, 0, 0.016, 12);
  s.coat({ ...WOOD, c: "#2c160c", rough: 0.3 }).tube([[-0.058, tall, 0], [-0.03, tall, 0], [0.03, tall, 0], [0.058, tall, 0]], (f) => 0.0125 + 0.004 * Math.sin(f * Math.PI), 12, 8);
};

export const bulb = (s: Shape) => {
  s.coat({ ...TYRE, c: "#16110f", rough: 0.6, grime: 0.2 }).turn([[0, -0.052], [0.026, -0.045], [0.041, -0.018], [0.041, 0.012], [0.026, 0.04], [0.013, 0.056]], [0, 0, 0], 20);
};
export const trumpet = (s: Shape, from: V) => {
  const [x, y, z] = from;
  s.coat(BRASS).tube([[x, y, z], [x, y + 0.02, z - 0.06], [x + 0.035, y + 0.02, z - 0.13], [x, y + 0.02, z - 0.2], [x - 0.02, y + 0.02, z - 0.13], [x, y + 0.02, z - 0.1], [x, y + 0.02, z - 0.3]], 0.0085, 10, 40);
  s.put(x, y + 0.02, z - 0.29, 0, () => s.turn([[0.01, 0], [0.014, 0.05], [0.026, 0.085], [0.05, 0.11], [0.056, 0.112], [0.046, 0.106], [0.02, 0.07], [0, 0.05]], [0, 0, 0], 24), -Math.PI / 2);
};

export const lamp = (s: Shape, at: V, k = 1) => s.put(...at, 0, () => {
  s.coat(BRASS).put(0, 0, 0, 0, () => s.turn([[0, -0.1], [0.05, -0.095], [0.082, -0.07], [0.09, -0.02], [0.092, 0.05], [0.104, 0.062], [0.104, 0.078], [0.09, 0.08], [0.085, 0.068]].map(([r, y]): P => [r * k, y * k]), [0, 0, 0], 24), -Math.PI / 2);
  s.turn([[0.04, 0.08], [0.04, 0.12], [0.055, 0.125], [0.05, 0.145], [0.022, 0.165], [0, 0.168]].map(([r, y]): P => [r * k, y * k]), [0, 0, 0.01], 16);
  s.tube([[0, -0.08 * k, 0.02], [0, -0.17 * k, 0.03], [0, -0.21 * k, 0.09]], 0.011, 8);
  s.coat(LENS).put(0, 0, 0, 0, () => s.turn([[0.086, 0.068], [0.06, 0.084], [0, 0.093]].map(([r, y]): P => [r * k, y * k]), [0, 0, 0], 24), -Math.PI / 2);
});

export const tufted = (s: Shape, x: number, y: number, z: number, w: number, h: number, pitch: number, yaw = 0, nx = 6, ny = 3, deep = 0.05) => s.put(x, y, z, yaw, () => {
  const f = (u: number, v: number): V => {
    const a = Math.abs(Math.sin(u * nx * Math.PI)), b = Math.abs(Math.sin(v * ny * Math.PI)), rim = Math.min(1, Math.min(u, 1 - u, v, 1 - v) * 14);
    return [(u - 0.5) * w, (v - 0.5) * h, rim * deep * (0.45 + 0.55 * Math.sqrt(a * b))];
  };
  s.sheet(range(nx * 6), range(ny * 6), f, { ao: (u, v) => 0.6 + 0.4 * Math.sqrt(Math.abs(Math.sin(u * nx * Math.PI) * Math.sin(v * ny * Math.PI))) });
  s.box(0, 0, -0.03, w, h, 0.06, 0.012);
}, pitch);

export const wing = (s: Shape, x: number, y: number, z: number, r: number, from: number, to: number, w: number, paint: Coat) => {
  const ps = range(12, from, to).map((a): V => [x, y + Math.sin(a) * r, z - Math.cos(a) * r]);
  s.coat(paint);
  for (let i = 1; i < ps.length; i++) s.bar(ps[i - 1], ps[i], w, 0.018);
  s.tube(ps.map(([, b, c]): V => [x - w / 2, b, c]), 0.012, 6, 16);
  s.tube(ps.map(([, b, c]): V => [x + w / 2, b, c]), 0.012, 6, 16);
};
export const screen = (s: Shape, x: number, y: number, z: number, w: number, h: number, yaw = 0) => s.put(x, y, z, yaw, () => s.sheet([-w / 2, w / 2], [-h / 2, h / 2], (u, v) => [u, v, 0]));
export const line = (s: Shape, pts: V[], r = 0.004) => { for (let i = 1; i < pts.length; i++) s.tube([pts[i - 1], pts[i]], r, 4); };
// a bent pipe: dead straight between corners, each corner a true arc
export const pipe = (s: Shape, pts: V[], r: number, bend = 0.08, sides = 12) => {
  const at = pts.map((p) => new T.Vector3(...p)), way: T.Vector3[] = [at[0]];
  for (let i = 1; i < at.length - 1; i++) {
    const a = at[i - 1].clone().sub(at[i]), b = at[i + 1].clone().sub(at[i]), la = a.length(), lb = b.length();
    a.divideScalar(la); b.divideScalar(lb);
    const half = Math.acos(Math.min(1, Math.max(-1, a.dot(b)))) / 2, cut = Math.min(bend / Math.tan(half), la * 0.45, lb * 0.45), R = cut * Math.tan(half), mid = a.clone().add(b).normalize().multiplyScalar(R / Math.sin(half)).add(at[i]);
    const from = a.multiplyScalar(cut).add(at[i]).sub(mid), to = b.multiplyScalar(cut).add(at[i]).sub(mid), sweep = Math.PI - half * 2, n = Math.max(2, Math.ceil(sweep / 0.2));
    for (let j = 0; j <= n; j++) { const f = j / n; way.push(from.clone().multiplyScalar(Math.sin((1 - f) * sweep) / Math.sin(sweep)).addScaledVector(to, Math.sin(f * sweep) / Math.sin(sweep)).add(mid)); }
  }
  way.push(at.at(-1)!);
  const along = way.map((p, i) => way[Math.min(way.length - 1, i + 1)].clone().sub(way[Math.max(0, i - 1)]).normalize()), up = new T.Vector3(Math.abs(along[0].x) < 0.8 ? 1 : 0, 0, Math.abs(along[0].x) < 0.8 ? 0 : 1), frames = along.map((d) => { up.addScaledVector(d, -up.dot(d)).normalize(); return [up.clone(), d.clone().cross(up)]; });
  s.sheet(range(sides), range(way.length - 1, 0, way.length - 1), (u, v) => { const j = Math.round(v), a = u * Math.PI * 2, [o, e] = frames[j], c = Math.cos(a) * r, k = Math.sin(a) * r; return [way[j].x + o.x * c + e.x * k, way[j].y + o.y * c + e.y * k, way[j].z + o.z * c + e.z * k]; }, { ring: true });
};
// a flat plate cut to an outline, standing across z
export const plate = (s: Shape, ps: P[], z0: number, z1: number) => {
  const flat = ps.map(([x, y]) => new T.Vector2(x, y)), out = T.ShapeUtils.area(flat) < 0 ? flat.reverse() : flat, tris = T.ShapeUtils.triangulateShape(out, []).flat(), uv = out.map((q): P => [q.x, q.y]);
  s.mesh(out.map((q): V => [q.x, q.y, z1]), uv, tris);
  s.mesh(out.map((q): V => [q.x, q.y, z0]), uv, tris.slice().reverse());
  out.forEach((a, i) => { const b = out[(i + 1) % out.length]; s.mesh([[a.x, a.y, z0], [b.x, b.y, z0], [b.x, b.y, z1], [a.x, a.y, z1]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 2, 0, 2, 3]); });
};
