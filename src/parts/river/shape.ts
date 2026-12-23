import type { P } from "../../core/plan";
import type { Solid } from "../../core/types";

export const D = [1.0, 4.0, 6.9] as const, HOUSE = 7.2, BOW = -15.2, STERN = 12.2;
export const WHEEL = { z: 14.5, y: 1.55, r: 2.25, half: 3.0 };
export const GATE = { z0: -8.9, z1: -7.3 };
export const STAIRS = [{ from: -12.2, to: -8, y0: D[0], y1: D[1] }, { from: -2.4, to: -6.4, y0: D[1], y1: D[2] }] as const;
export const WIDE = 0.86;
export const CABINS = [{ z0: -5.6, z1: 10.4, x: 2.75 }, { z0: -0.9, z1: 9.7, x: 2.6 }, { z0: -1.1, z1: 6.4, x: 1.75 }] as const;
export const ROOM = { z0: -10.5, z1: -7.35, x: 1.62, door: 0.48 };
export const STACK = { x: 2.62, z: -11.15 };
const FRONT = [BOW, -13.4, -11.9], BACK = [STERN, STERN, 9.8], FULL = [4.4, 4.25, 4.0], NOSE = [0.7, 2.7, 3.0], RUN = [6.6, 2.2, 1.0];
export const half = (deck: number, z: number) => {
  const t = Math.min(1, Math.max(0, (z - FRONT[deck]) / RUN[deck]));
  return NOSE[deck] + (FULL[deck] - NOSE[deck]) * Math.sqrt(1 - (1 - t) ** 2);
};
export const front = (deck: number, x: number) => {
  let z = FRONT[deck];
  while (half(deck, z) < Math.abs(x) && z < 0) z += 0.05;
  return z;
};
export const back = (deck: number) => BACK[deck];
export const side = (deck: number, inset = 0): P[] => {
  const zs = [0, 0.04, 0.12, 0.25, 0.42, 0.65, 1].map((t) => FRONT[deck] + inset + t * RUN[deck]);
  if (deck === 0) zs.push(GATE.z0, GATE.z1);
  zs.push(BACK[deck] - inset);
  return zs.sort((a, b) => a - b).map((z) => [half(deck, z - inset * 0.4) - inset, z]);
};
export const ringOf = (deck: number, inset = 0): P[] => { const s = side(deck, inset); return [...s, ...s.map(([x, z]): P => [-x, z]).reverse()]; };
const hole = (i: number): P[] => { const { from, to } = STAIRS[i], [a, b] = [Math.min(from, to), Math.max(from, to)]; return [[-WIDE, a], [WIDE, a], [WIDE, b], [-WIDE, b]]; };
export const holes = [null, hole(0), hole(1)];
export const outline = (deck: number): P[] => {
  const ring = ringOf(deck), h = holes[deck];
  if (!h) return ring;
  const top = ring[ring.length - 1], entry: P = [-half(deck, FRONT[deck]) * 0.5, FRONT[deck]];
  return [entry, ...ring.slice(0, -1), top, entry, h[0], h[3], h[2], h[1], h[0]];
};
export const chain = (ps: P[], shut = false): Solid[] => (shut ? [...ps, ps[0]] : ps).slice(1).map((b, i) => ({ a: ps[i], b }));
export const block = (x: number, z0: number, z1: number) => chain([[-x, z0], [x, z0], [x, z1], [-x, z1]], true);
