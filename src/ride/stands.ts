import { LOTS } from "../core/plan";
import type { Ctx, Solid } from "../core/types";
import type { Box } from "./model";
import { GROVES } from "./street";

/** Whatever stands about and stops a falling body, a rolling bin or somebody out for a walk: [x, z, half width, half length, height]. Things that can be knocked over change their own entry when they are (src/ride/havoc). */
export const SOLID: number[][] = [];
/** Everything from the shop fronts of the street itself is boxes with some depth; the walls, hedges and barriers beyond it are lines, cut into short pieces where they run slantwise. */
export const stands = (ctx: Ctx, boxes: Box[], solids: Solid[]) => {
  if (SOLID.length) return SOLID;
  const street = (x: number, z: number) => Math.abs(x) < 9.5 && z > -98 && z < -2.8, around = solids.filter((o) => !o.loose).flatMap((o): number[][] => {
    if ("r" in o) return [[o.x, o.z, o.r, o.r, o.r < 0.25 ? 3 : 1]];
    const [ax, az] = o.a, [bx, bz] = o.b, x = (ax + bx) / 2, z = (az + bz) / 2, w = Math.abs(ax - bx) / 2, l = Math.abs(az - bz) / 2;
    if (street(x, z) && w < 0.5) { const wall = Math.abs(x) > 6.9, bench = !wall && l > 0.8 && l < 0.95; return [wall ? [x + Math.sign(x) * 0.5, z, 0.5 + w, l, 4] : [x, z, bench ? 0.35 : 0.5, l, bench ? 0.5 : 1.5]]; }
    const n = Math.min(w, l) < 0.2 ? 1 : Math.ceil(Math.hypot(w, l) / 0.45); return Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n; return [ax + (bx - ax) * t, az + (bz - az) * t, w / n + 0.12, l / n + 0.12, 4]; });
  });
  SOLID.push(...boxes.map((b) => [b.x, b.z, b.w, b.l, 1.5]), ...GROVES.map((g) => [g[0], g[1], 0.17, 0.17, 3]), ...around, ...LOTS.filter((l) => Math.abs(l.a[0] - l.b[0]) < 1).map((l) => [(l.a[0] + l.b[0]) / 2 + Math.sign(l.a[0]) * 0.6, (l.a[1] + l.b[1]) / 2, 0.6, Math.abs(l.a[1] - l.b[1]) / 2, 4]));
  return SOLID;
};
/** Where people may be: the street in eight lengths, then the square, the two lanes and the far end. [x0, x1, z0, z1] */
export const ZONES: number[][] = [...Array.from({ length: 8 }, (_, i) => [-6.3, 6.3, -16 - i * 12, -4 - i * 12]), [-8, 8, 1, 13], [-30, -8, 6, 27], [8, 30, 6, 27], [-28, 0, 28, 48], [0, 28, 28, 48], [-27, -9.6, -50, -46], [9.6, 25, -49, -45], [-17, 17, -110, -102]];
export const STREET = 8;
export const zone = (x: number, z: number) => { let best = 0, d0 = 1e9; ZONES.forEach(([a, b, c, e], i) => { const d = Math.hypot(Math.max(a - x, 0, x - b), Math.max(c - z, 0, z - e)); if (d < d0) { d0 = d; best = i; } }); return best; };
