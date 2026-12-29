import { FLOOR } from "../../core/castle-plan";
import { along, arch, blend, dim, door, Frame, type Kit, rgb, type V2, type V3 } from "./kit";
import { back, east, face, HALL, wall, west } from "./gate";
import { CORAL, DECK, DUSK, GOLD, IRON, IVORY, LIME, OAK, OCHRE, PALE, PLANK, STONE, TE, TEAL, TRIM, TW } from "./plan";
import { band, emblem, grow, hang, lantern, light, merlons, ogee, pane, pinnacle, shield, timberDoor } from "./trim";

const Z = -252.6, Z1 = -252.08, SPRING = 3.35, BAYS = [{ c: -2.45, h: 0.95, r: 1.76 }, { c: 0.35, h: 1.43, r: 2.38 }, { c: 3.065, h: 0.885, r: 1.76 }];
export const COLUMNS: V2[] = [[1.3, Z + 0.26], [-1.98, Z + 0.26]];
const candles = (k: Kit, p: V3, s: number) => {
  if (!k.fine) return;
  const [x, y, z] = p;
  k.tube("paint", [[x, y + 1.1 * s, z], [x, y - 0.12 * s, z]], 0.016 * s, IRON, 5);
  k.lathe("paint", x, z, [[0.01, y - 0.3 * s], [0.06 * s, y - 0.24 * s], [0.03 * s, y - 0.1 * s], [0.07 * s, y + 0.05 * s], [0.02 * s, y + 0.2 * s]], IRON, { seg: 15 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, [c, d] = [Math.cos(a), Math.sin(a)], r = 0.5 * s;
    k.tube("paint", [[x, y, z], [x + c * r * 0.4, y - 0.13 * s, z + d * r * 0.4], [x + c * r * 0.85, y - 0.1 * s, z + d * r * 0.85], [x + c * r, y + 0.03 * s, z + d * r]], 0.012 * s, IRON, 4);
    k.lathe("paint", x + c * r, z + d * r, [[0.012, y + 0.02 * s], [0.045 * s, y + 0.04 * s], [0.02 * s, y + 0.05 * s], [0.02 * s, y + 0.15 * s]], blend(PALE, IRON, 0.1), { seg: 12 });
    for (let j = 0; j < 3; j++) { const f = new Frame(k, [x + c * r, y + 0.15 * s, z + d * r], Math.cos(a + (j * Math.PI * 2) / 3), Math.sin(a + (j * Math.PI * 2) / 3)); pane(f, [[-0.018 * s, 0], [0.018 * s, 0], [0, 0.075 * s]], 0.006, 2); }
  }
};
export const pilaster = (k: Kit, x: number, z: number, y0: number, y1: number, r: number) => {
  k.lathe("paint", x, z, [[r * 1.7, y0], [r * 1.7, y0 + 0.36], [r * 1.35, y0 + 0.46], [r * 1.35, y0 + 0.56], [r, y0 + 0.66]], TRIM, { seg: 20 });
  const n = Math.max(1, Math.round((y1 - y0 - 1.3) / 0.5)), at = (i: number) => y0 + 0.66 + ((y1 - y0 - 1.36) * i) / n;
  for (let i = 0; i < n; i++) k.lathe("paint", x, z, [[r - 0.004, at(i)], [r, at(i) + 0.01], [r, at(i + 1) - 0.01], [r - 0.004, at(i + 1)]], blend(TRIM, i % 2 ? OCHRE : PALE, 0.1 + k.rnd() * 0.3), { seg: 20 });
  capital(k, x, z, y1 - 0.7, y1, r);
};
const capital = (k: Kit, x: number, z: number, y0: number, y1: number, r: number) => {
  const h = y1 - y0;
  k.lathe("gold", x, z, [[r, y0 - 0.02], [r * 1.18, y0], [r * 1.18, y0 + h * 0.08], [r * 1.02, y0 + h * 0.12], [r * 1.1, y0 + h * 0.5], [r * 1.45, y0 + h * 0.8], [r * 1.5, y0 + h * 0.84]], dim(GOLD, 0.8), { seg: 20 });
  k.lathe("paint", x, z, [[r * 1.5, y0 + h * 0.83], [r * 1.72, y0 + h * 0.88], [r * 1.72, y1], [0, y1]], TRIM, { seg: 20 });
  if (!k.fine) return;
  for (let j = 0; j < 2; j++) for (let i = 0; i < 9; i++) { const f = Frame.out(k, x, z, r * (1.08 + j * 0.12), ((i + j * 0.5) / 9) * Math.PI * 2, y0 + h * (0.14 + j * 0.32)), w = r * 0.32; f.face("gold", [[-w, 0, 0], [w, 0, 0], [w * 0.9, h * 0.24, 0.02], [0, h * 0.36, 0.06], [-w * 0.9, h * 0.24, 0.02]], GOLD); }
};

export const porch = (k: Kit) => {
  const R = back(k, Z), I = face(k, Z1), n = k.fine ? 10 : 4, arcs = BAYS.map((b) => arch(b.c, SPRING, b.h, b.r, n)), hole1: V2[] = [[-3.4, FLOOR - 0.04], [3.95, FLOOR - 0.04], ...arcs[2], ...arcs[1], ...arcs[0]];
  R.flat("stone", [[-5.45, 0], [5.85, 0], [5.85, 6.82], [-5.45, 6.82]], [hole1], 0, STONE, (_, v) => (v > 6.7 ? 0.7 : 1));
  I.flat("stone", [[-5.85, 0], [5.45, 0], [5.45, 6.4], [-5.85, 6.4]], [hole1.map(([x, y]): V2 => [-x, y])], 0, DUSK);
  R.rim("stone", [...hole1.slice(1), hole1[0]], Z - Z1, 0, STONE, { closed: false, inward: true, a: 0.7 });
  arcs.forEach((a, i) => {
    const big = i === 1, w = big ? 0.075 : 0.055, tone = (j: number) => dim(blend(TRIM, j % 2 ? PALE : OCHRE, 0.18 + ((j * 13) % 7) * 0.05), 0.95 + ((j * 5) % 4) * 0.03);
    band(R, "paint", grow(a, -0.015, false), big ? 0.44 : 0.38, -0.01, w, tone, false, -0.5);
    if (k.fine) { band(R, "paint", a, 0.13, 0, w + 0.045, tone, false, w); band(R, "paint", grow(a, big ? 0.36 : 0.3, false), 0.09, 0, w + 0.05, tone, false, w); }
    band(I, "paint", grow(a.map(([x, y]): V2 => [-x, y]).reverse(), -0.012, false), 0.24, -0.01, 0.05, TRIM, false);
  });
  for (const [u, s] of [[-3.4, -1], [3.95, 1]]) {
    for (let i = 0; i < 6; i++) { const y0 = FLOOR + 0.45 + (i * (SPRING - FLOOR - 0.45)) / 6; R.box("paint", s > 0 ? u - 0.014 : u - 0.38, s > 0 ? u + 0.38 : u + 0.014, y0, y0 + (SPRING - FLOOR - 0.45) / 6, -0.5, 0.055, dim(blend(TRIM, i % 2 ? PALE : OCHRE, 0.2 + k.rnd() * 0.25), 0.94 + k.rnd() * 0.08), { worn: 0.01 }); }
    R.box("paint", Math.min(u, u + s * 0.46), Math.max(u, u + s * 0.46), FLOOR - 0.05, FLOOR + 0.46, -0.5, 0.12, TRIM, { worn: 0.02 });
  }
  for (const [x, z] of COLUMNS) {
    const r = 0.135, y0 = FLOOR + 0.5, y1 = SPRING - 0.55;
    k.lathe("paint", x, z, [[0.3, FLOOR - 0.02], [0.3, FLOOR + 0.18], [0.25, FLOOR + 0.24], [0.22, FLOOR + 0.3], [0.24, FLOOR + 0.36], [0.2, FLOOR + 0.44], [0.17, FLOOR + 0.5]], TRIM, { seg: 20 });
    k.lathe("paint", x, z, [[r, y0], [r, y1 + 0.03]], TRIM, { seg: 14 });
    if (k.fine) for (let j = 0; j < 4; j++) k.tube("paint", Array.from({ length: 22 }, (_, i): V3 => { const t = i / 21, a = (j / 4) * Math.PI * 2 + t * 5.5; return [x + Math.cos(a) * r * 0.86, y0 + (y1 - y0) * t, z + Math.sin(a) * r * 0.86]; }), 0.062, blend(TRIM, PALE, 0.35), 7);
    capital(k, x, z, y1, SPRING, 0.17);
    k.poly("paint", [[x - 0.24, SPRING - 0.001, z + 0.3], [x + 0.24, SPRING - 0.001, z + 0.3], [x + 0.24, SPRING + 0.001, z - 0.3], [x - 0.24, SPRING + 0.001, z - 0.3]], TRIM);
    k.poly("paint", [[x - 0.24, SPRING - 0.02, z - 0.3], [x + 0.24, SPRING - 0.02, z - 0.3], [x + 0.24, SPRING - 0.02, z + 0.3], [x - 0.24, SPRING - 0.02, z + 0.3]], TRIM);
  }
  const rim: V2[] = [[5.45, -249.3], [5.45, Z], [-5.85, Z], [-5.85, -249.3]];
  k.sweep("stone", [rim[0], rim[1]], [[0, 0], [0, 6.82]], STONE, false, false); k.sweep("stone", [rim[2], rim[3]], [[0, 0], [0, 6.82]], STONE, false, false);
  k.sweep("paint", rim, [[0, 6.72, 0.6], [0.06, 6.76], [0.06, 6.86], [0.13, 6.92], [0.2, 7.0], [0.2, 7.08], [0.02, 7.14]], TRIM);
  k.sweep("stone", rim, [[0.02, 7.12, 0.8], [0.02, 7.52], [-0.2, 7.52], [-0.2, 6.6]], STONE);
  merlons([...along(k, [5.0, Z], [0.95, Z], 5, 7.52, 0.02), ...along(k, [-1.5, Z], [-5.4, Z], 5, 7.52, 0.02), ...along(k, rim[0], [5.45, -252.2], 3, 7.52, 0.02), ...along(k, [-5.85, -252.2], rim[3], 3, 7.52, 0.02)], { h: 0.28, wide: 0.62, d: 0.21, cap: PALE });

  const B = R.at(0.29, 0, 0.36), wide = 1.08;
  R.box("paint", 0.29 - wide, 0.29 + wide, 7.12, 7.9, 0, 0.36, LIME, { skip: "b" });
  R.box("paint", 0.29 - wide - 0.06, 0.29 + wide + 0.06, 7.88, 7.98, -0.1, 0.42, PALE, { skip: "b", worn: 0.02 });
  R.box("paint", 0.29 - wide - 0.07, 0.29 + wide + 0.07, 7.0, 7.14, -0.1, 0.45, TRIM, { skip: "b", worn: 0.02 });
  if (k.fine) band(B, "paint", [[-0.98, 7.24], [0.98, 7.24], [0.98, 7.8], [-0.98, 7.8]], 0.05, 0, 0.035, PALE);
  const shades = [TEAL, IVORY, CORAL];
  shades.forEach((c, i) => shield(B, (i - 1) * 0.6, 7.53, 0.4, 0.01, c, i === 1 ? TEAL : IVORY, PALE, i, "paint"));
  for (const u of [-0.72, 0, 0.72]) for (const [y0, y1, d] of [[6.78, 7.0, 0.4], [6.58, 6.78, 0.29], [6.4, 6.58, 0.18]]) R.box("paint", 0.29 + u - 0.14, 0.29 + u + 0.14, y0, y1, 0, d, dim(TRIM, 0.96 + k.rnd() * 0.08), { worn: 0.025 });
  for (const u of [-1.32, 2.0]) {
    R.slab("paint", [[u - 0.27, 5.42], [u + 0.27, 5.42], [u + 0.27, 6.12], [u - 0.27, 6.12]], -0.02, 0.045, PALE);
if (k.fine) for (const p of emblem(0.24)) R.slab("gold", p.map(([a, b]): V2 => [u + a, 5.78 + b]), 0.04, 0.08, GOLD);
  }
  for (const u of [-4.55, 5.0]) lantern(R, u, 3.7, 1.75, 0.5);
  for (const u of [-2.45, 3.1]) lantern(R, u, 6.1, 0.95, 0.24);
  for (const [a, b] of [[-5.1, -3.86], [4.42, 5.5]]) R.side("paint", [[0, FLOOR - 0.05], [0.24, FLOOR - 0.05], [0.24, FLOOR + 0.3], [0.05, FLOOR + 0.44], [0, FLOOR + 0.44]], a, b, TRIM);
  pilaster(k, TE[0] - 0.12, Z - 0.02, FLOOR - 0.02, 6.86, 0.2); pilaster(k, TW[0] + 0.12, Z - 0.02, FLOOR - 0.02, 6.86, 0.2);

  const W = back(k, HALL.north), cx = (HALL.x0 + HALL.x1) / 2, inner = door(-cx, FLOOR - 0.04, HALL.spring, (HALL.x1 - HALL.x0) / 2, HALL.crown - HALL.spring, k.fine ? 9 : 4);
  W.flat("stone", [[-5.15, 0], [5.6, 0], [5.6, 6.4], [-5.15, 6.4]], [inner], 0, DUSK, (_, v) => (v > 5.5 ? 0.5 : 1));
  band(W, "paint", inner.slice(1).concat([inner[0]]), 0.32, -0.02, 0.08, (i) => dim(blend(TRIM, i % 2 ? PALE : OCHRE, 0.25), 0.95), false);
  west(k, 5.1).flat("stone", [[Z1, 0], [-249.4, 0], [-249.4, 6.4], [Z1, 6.4]], [], 0, DUSK);
  east(k, -5.55).flat("stone", [[249.4, 0], [-Z1, 0], [-Z1, 6.4], [249.4, 6.4]], [], 0, DUSK);
  for (const [f, u] of [[W, -3.5], [W, 3.7], [west(k, 5.1), -250.75], [east(k, -5.55), 250.75]] as const) {
    const d = f.at(u, FLOOR, 0), p = door(0, 0.02, 1.55, 0.55, 0.75, 7);
    d.flat("paint", p, [], 0.01, [0.012, 0.011, 0.01]);
    band(d, "paint", p.slice(1).concat([p[0]]), 0.2, -0.02, 0.09, (i) => dim(blend(TRIM, i % 2 ? PALE : OCHRE, 0.2), 0.96), false);
    timberDoor(d, 0, 0.52, 1.5, 0.72, 0.045, f === W ? PLANK : OAK);
    light(d, 0, 1.42, 0.14, 1.62, 0.2, { trim: 0.035, w: 0.06, out: 0.02, kind: 1, sill: false, c: IRON });
    lantern(f, u + 0.98, FLOOR + 1.85, 0.95, 0.26);
  }
  k.lid("wood", [[-5.6, -249.35], [5.15, -249.35], [5.15, Z1], [-5.6, Z1]], 6.32, dim(PLANK, 0.7), true);
  for (let i = 0; i < 9; i++) { const x = -5.1 + i * 1.23; face(k, -250.72).box("wood", x - 0.09, x + 0.09, 6.08, 6.33, -1.36, 1.32, dim(OAK, 0.6 + k.rnd() * 0.25), { skip: "bt", worn: 0.012 }); }
  candles(k, [-0.33, 4.75, -250.95], 1.05);
  hang(k, [-3.1, 4.6, -250.9], 1.1); hang(k, [2.45, 4.6, -250.9], 1.1);

  const p: V2[] = [[8.7, -252.05], [5.45, -252.05]];
  wall(k, p, 4.72, { top: 0.95, low: 0, batter: 0 });
  const E = back(k, -252.05);
  light(E, -7.2, 2.0, 0.38, 3.0, 0.62, { trim: 0.16, kind: 1, mull: 1, bars: [0.5], w: 0.03 });
  const rake = back(k, -251.7), slope = (x: number) => 7.35 - (x - 5.5) * 0.5;
  rake.slab("paint", [[-8.75, 5.3], [-5.5, 5.3], [-5.5, slope(5.5)], [-8.75, slope(8.75)]], -0.2, 0, LIME);
  rake.slab("paint", [[-8.8, slope(8.8) - 0.03], [-5.45, slope(5.45) - 0.03], [-5.45, slope(5.45) + 0.12], [-8.8, slope(8.8) + 0.12]], -0.26, 0.07, PALE);
  if (k.fine) for (let i = 0; i < 5; i++) { const x = 5.85 + i * 0.6; rake.box("paint", -x - 0.045, -x + 0.045, 5.3, slope(x), 0, 0.06, TRIM); const q = door(-x - 0.3, 5.75, slope(x + 0.3) - 0.55, 0.19, 0.24, 4); band(rake, "paint", q, 0.04, 0, 0.045, TRIM); }
  for (const x of [6.4, 7.5, 8.6]) { const q = rake.world(-x, 0, -0.1); pinnacle(k, q[0], q[2], slope(x), slope(x) + 0.22, slope(x) + 0.95, 0.075, PALE); }
  const D = back(k, -252.17).at(-10, FLOOR, 0);
  D.box("paint", -0.52, 0.52, 0, 1.9, -0.02, 0.012, [0.012, 0.011, 0.01]);
  band(D, "paint", [[0.52, 0], [0.52, 1.72], ...ogee(0, 1.72, 0.52, 0.5).slice(1, -1), [-0.52, 1.72], [-0.52, 0]], 0.24, -0.02, 0.1, (i) => dim(TRIM, 0.92 + ((i * 3) % 5) * 0.03), false);
  timberDoor(D, 0, 0.5, 1.7, 0.24, 0.04, PLANK);
  lantern(D, -0.98, 1.75, 1.05, 0.3);
  k.lid("paint", [[-5.85, -249.3], [5.45, -249.3], [5.45, Z], [-5.85, Z]], 6.6, DECK);
};
