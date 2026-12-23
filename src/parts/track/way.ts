import * as T from "three";

import type { P } from "../../core/plan";
import type { Soup } from "../moat/kit";
import { NORTH } from "./plan";
import { LOOP, S, spotAt } from "./loop";

const PLAIN: P = [-999, 0], L = LOOP.length;
const line = (from: number, to: number, step: number) => { const n = Math.max(1, Math.round((to - from) / step)); return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n); };
const JOIN = LOOP.near(...NORTH.pts[0]), TROUGH: P[] = [[-1.45, 0.08], [-1.45, -0.24], [-0.95, -0.4], [0.95, -0.4], [1.45, -0.24], [1.45, 0.08], [1.33, 0.08], [1.33, 0], [-1.33, 0], [-1.33, 0.08], [-1.45, 0.08]];
const HIGH = 2.38;
export const DIM = { from: S.south + 2, to: S.up - 5 };
export const TUBE = { half: 1.62, low: -0.02, high: 2.75, from: S.down - 10, to: S.up - 5 };
const MOUTH = 7;

export const buildWay = (k: Soup, fine: boolean) => {
  for (const [a, b] of [[JOIN, S.north + 1], [S.south - 1, S.down - 8]]) for (let j = 1; j < TROUGH.length; j++) k.paint({ c: j > 6 && j < 9 ? "#8b877b" : "#c9c1ad", vary: 0, rough: 0.85 }).sheet(line(a, b, fine ? 1.5 : 8), [j - 1, j], (s, v) => spotAt(s, TROUGH[v][0], TROUGH[v][1]), { uv: (s, v) => [s, TROUGH[v][0]] });
  if (!fine) return;
  const open = line(S.up - 6, L + S.down - 8, 1.4), wide = open.filter((_, i) => i % 2 === 0);
  const strip = (us: number[], prof: P[], c: string, rough: number) => { for (let j = 1; j < prof.length; j++) k.paint({ c, kind: 1, rough, vary: 0 }).sheet(us, [j - 1, j], (s, v) => spotAt(s, prof[v][0], prof[v][1]), { uv: () => PLAIN, flip: false }); };
  for (const side of [-1, 1]) {
    strip(open, [[side * 0.62 - 0.045, 0.006], [side * 0.62 - 0.045, 0.085], [side * 0.62 + 0.045, 0.085], [side * 0.62 + 0.045, 0.006]], "#77736a", 0.55);
    strip(wide, side > 0 ? [[0.36, 0.008], [0.55, 0.008]] : [[-0.55, 0.008], [-0.36, 0.008]], "#3a3936", 0.8);
  }
  strip(wide, [[-0.2, 0.012], [0.2, 0.012]], "#a39c8b", 0.7);
  const hump: P[] = [[-0.17, 0.012], [-0.12, 0.045], [-0.045, 0.062], [0.045, 0.062], [0.12, 0.045], [0.17, 0.012]];
  for (let s = S.up - 4, i = 0; s < L + S.down - 9; s += 2.7, i++) {
    const [x, y, z] = spotAt(s), flat = { uv: () => PLAIN, flip: true };
    k.paint({ c: "#262524", kind: 1, rough: 0.8, vary: 0.2 }).put(x, y, z, LOOP.yaw(s), () => {
      k.sheet([-0.2, 0.52], [-0.36, 0.36], (u, v) => [u, 0.014, v], flat);
      k.paint({ c: "#121212", kind: 1, rough: 0.9, vary: 0 }).sheet([-0.075, 0.075], [0, 1, 2, 3, 4, 5], (u, v) => [u, hump[v][1], hump[v][0]], flat);
      k.paint({ c: "#8a8c88", kind: 1, rough: 0.5, vary: 0.25 }).sheet([0, 1, 2, 3], [-0.16, 0.16], (u, v) => [[0.12, 0.14, 0.46, 0.48][u], [0.012, 0.05, 0.05, 0.012][u], v], flat);
      k.paint({ c: "#5c5e5b", kind: 1, rough: 0.5, vary: 0 }).sheet([0.14, 0.46], [0, 1], (u, v) => [u, v ? 0.05 : 0.012, 0.16], { uv: () => PLAIN });
    });
  }
  const box: P[] = [[-1.95, -1.6], [-1.95, 2.1], [-1.65, HIGH + 0.2], [1.65, HIGH + 0.2], [1.95, 2.1], [1.95, -1.6]], hole: P[] = [[-1.62, -0.35], [-1.62, 1.95], [-1.4, HIGH], [1.4, HIGH], [1.62, 1.95], [1.62, -0.35]];
  const face = (s: number) => { for (let j = 1; j < box.length; j++) k.paint({ c: "#b5b09e", vary: 0, rough: 0.9 }).sheet([0, 1], [j - 1, j], (u, v) => spotAt(s, ...(u ? hole[v] : box[v])), { uv: () => PLAIN }); };
  for (const [from, to, mouth, way] of [[S.down - 15, S.down + 52, S.down - 15, 1], [S.up - 60, S.up, S.up, -1]]) {
    for (let j = 1; j < box.length; j++) k.paint({ c: "#a9a594", vary: 0, rough: 0.9 }).sheet(line(from, to, 2.4), [j - 1, j], (s, v) => { const p = spotAt(s, ...box[v]); return v === 0 || v === box.length - 1 ? [p[0], Math.min(p[1], -0.4), p[2]] : p; }, { uv: (s, v) => [s, box[v][0] + box[v][1]] });
    face(mouth);
    for (let j = 1; j < hole.length; j++) k.paint({ c: "#5b584f", vary: 0, rough: 0.95 }).sheet(line(mouth, mouth + way * MOUTH, 1.5), [j - 1, j], (s, v) => spotAt(s, hole[v][0], hole[v][1]), { uv: () => PLAIN, ao: (s) => 0.12 + 0.88 * (1 - T.MathUtils.smoothstep(Math.abs(s - mouth), 0, MOUTH - 1)) });
  }
  for (const s of [441, 453, 465, 477, 489]) { const [x, y, z] = spotAt(s); k.paint({ c: "#cfcab9", rough: 0.85, vary: 0.08 }).put(x, 0, z, LOOP.yaw(s), () => { k.box(0, y / 2 - 0.3, 0, 0.5, y - 0.1, 0.42, 0.03); k.box(0, y - 0.55, 0, 1.7, 0.34, 0.46, 0.03); }); }
};

export const buildCap = () => {
  const cap = (s: number) => { const g = new T.PlaneGeometry(3.24, 2.7), p = spotAt(s, 0, 1.05); g.rotateY(LOOP.yaw(s)); g.translate(...p); return g; };
  const a = cap(TUBE.to - 0.5), b = cap(TUBE.from + 0.5), g = new T.BufferGeometry(), n = a.attributes.position.count;
  g.setAttribute("position", new T.Float32BufferAttribute([...a.attributes.position.array, ...b.attributes.position.array], 3));
  g.setIndex([...a.index!.array, ...[...b.index!.array].map((i) => i + n)]);
  const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: "#030303", side: T.DoubleSide, fog: false }));
  m.name = "cap";
  return m;
};
