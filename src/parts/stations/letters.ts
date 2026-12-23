import * as T from "three";

import type { P } from "../../core/plan";
import type { Look, Soup, V } from "../moat/kit";
import { PLAIN } from "./kit";

const BOWL: P[] = [[0.2, 0.53], [0.47, 0.53], [0.52, 0.58], [0.52, 0.76], [0.47, 0.81], [0.2, 0.81]];
const SHAPES: Record<string, { w: number; out: P[]; hole?: P[] }> = {
  M: { w: 0.96, out: [[0, 0], [0.2, 0], [0.2, 0.58], [0.4, 0.2], [0.54, 0.2], [0.74, 0.58], [0.74, 0], [0.94, 0], [0.94, 1], [0.74, 1], [0.47, 0.5], [0.2, 1], [0, 1]] },
  O: { w: 0.8, out: [[0.14, 0], [0.64, 0], [0.78, 0.15], [0.78, 0.85], [0.64, 1], [0.14, 1], [0, 0.85], [0, 0.15]], hole: [[0.26, 0.19], [0.52, 0.19], [0.58, 0.26], [0.58, 0.74], [0.52, 0.81], [0.26, 0.81], [0.2, 0.74], [0.2, 0.26]] },
  N: { w: 0.77, out: [[0, 0], [0.2, 0], [0.2, 0.6], [0.55, 0], [0.75, 0], [0.75, 1], [0.55, 1], [0.55, 0.42], [0.2, 1], [0, 1]] },
  R: { w: 0.8, out: [[0, 0], [0.2, 0], [0.2, 0.34], [0.34, 0.34], [0.54, 0], [0.78, 0], [0.55, 0.36], [0.72, 0.48], [0.72, 0.86], [0.58, 1], [0, 1]], hole: BOWL },
  A: { w: 0.86, out: [[0, 0], [0.2, 0], [0.26, 0.2], [0.58, 0.2], [0.64, 0], [0.84, 0], [0.56, 1], [0.28, 1]], hole: [[0.32, 0.38], [0.52, 0.38], [0.42, 0.74]] },
  I: { w: 0.22, out: [[0, 0], [0.2, 0], [0.2, 1], [0, 1]] },
  L: { w: 0.62, out: [[0, 0], [0.6, 0], [0.54, 0.19], [0.2, 0.19], [0.2, 1], [0, 1]] },
  P: { w: 0.74, out: [[0, 0], [0.2, 0], [0.2, 0.34], [0.58, 0.34], [0.72, 0.48], [0.72, 0.86], [0.58, 1], [0, 1]], hole: BOWL },
  E: { w: 0.64, out: [[0, 0], [0.6, 0], [0.55, 0.19], [0.2, 0.19], [0.2, 0.41], [0.53, 0.41], [0.53, 0.59], [0.2, 0.59], [0.2, 0.81], [0.62, 0.81], [0.62, 1], [0, 1]] },
  V: { w: 0.84, out: [[0.31, 0], [0.53, 0], [0.84, 1], [0.63, 1], [0.42, 0.3], [0.21, 1], [0, 1]] },
};
const LEAN = 0.26, GAP = 0.1;
export const wordWidth = (word: string) => [...word].reduce((x, c) => x + SHAPES[c].w + GAP, -GAP) + LEAN;

export const carved = (k: Soup, word: string, high: number, deep: number, place: (x: number, y: number, z: number) => V, face: Look, side: Look) => {
  let x = -wordWidth(word) / 2;
  for (const c of word) {
    const { w, out, hole } = SHAPES[c], at = ([u, v]: P, z: number) => place((x + u + v * LEAN) * high, v * high, z), rings = hole ? [out, hole] : [out];
    const tris = T.ShapeUtils.triangulateShape(out.map(([a, b]) => new T.Vector2(a, b)), hole ? [hole.map(([a, b]) => new T.Vector2(a, b))] : []).flat(), pts = rings.flat();
    k.paint(face).mesh(pts.map((q) => at(q, deep)), pts.map(() => PLAIN), tris);
    for (const ring of rings) for (let i = 0; i < ring.length; i++) { const [a, b] = [ring[i], ring[(i + 1) % ring.length]]; k.paint(side).mesh([at(a, 0), at(b, 0), at(b, deep), at(a, deep)], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]); }
    x += w + GAP;
  }
};
export const written = (g: CanvasRenderingContext2D, word: string, cx: number, base: number, most: number, room = Infinity) => {
  const wide = wordWidth(word), high = Math.min(most, room / (wide + LEAN));
  let x = -(wide + LEAN) / 2;
  for (const c of word) {
    const { w, out, hole } = SHAPES[c], p = new Path2D();
    for (const ring of hole ? [out, hole] : [out]) { ring.forEach(([u, v], i) => { const q: P = [cx + (x + u + v * LEAN) * high, base - v * high]; if (i) p.lineTo(...q); else p.moveTo(...q); }); p.closePath(); }
    g.fill(p, "evenodd");
    x += w + GAP;
  }
};
