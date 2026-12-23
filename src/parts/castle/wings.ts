import { FLOOR } from "../../core/castle-plan";
import { along, arch, blend, dim, door, Frame, type Kit, rgb, type V2, type V3 } from "./kit";
import { wall } from "./gate";
import { BASE, bell, DECK, GOLD, IRON, OAK, OCHRE, PALE, PINK, PLANK, SPIRE, STONE, TRIM } from "./plan";
import { pilaster } from "./rear";
import { band, bracket, dome, finial, grow, hole, lantern, light, loopSlit, machic, merlons, ogee, pinnacle, timberDoor } from "./trim";

const DARK = rgb(44, 36, 32);
const clock = (f: Frame, u: number, v: number, r: number) => {
  const ring = (q: number, n = 24): V2[] => Array.from({ length: n }, (_, i) => [u + Math.cos((i / n) * Math.PI * 2) * q, v + Math.sin((i / n) * Math.PI * 2) * q]);
  f.slab("paint", ring(r), -0.02, 0.05, rgb(226, 214, 188));
  band(f, "gold", ring(r), r * 0.16, -0.02, 0.09, GOLD, true, 0.04);
  if (!k0(f)) return;
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, [c, s] = [Math.sin(a), Math.cos(a)], w = i % 3 ? 0.012 : 0.022, q = (d: number, e: number): V2 => [u + c * d + s * e, v + s * d - c * e]; f.flat("paint", [q(r * 0.7, -w), q(r * 0.92, -w), q(r * 0.92, w), q(r * 0.7, w)], [], 0.054, IRON); }
  for (const [a, l, w] of [[-1.05, 0.5, 0.022], [1.05, 0.78, 0.015]]) { const [c, s] = [Math.sin(a), Math.cos(a)], q = (d: number, e: number): V2 => [u + c * d + s * e, v + s * d - c * e]; f.slab("paint", [q(-r * 0.12, -w), q(r * l, -w * 0.4), q(r * l, w * 0.4), q(-r * 0.12, w)], 0.05, 0.064, IRON); }
  dome(f, "gold", u, v, 0.06, 0.025, 0.02, GOLD, 8);
};
const k0 = (f: Frame) => f.k.fine;

const dutch = (k: Kit, p: V2, q: V2) => {
  const f = Frame.between(k, p, q), m = f.len / 2, F = f.at(m, 0, 0.12), a = door(0, FLOOR - 0.04, 2.75, 1.12, 1.45, k.fine ? 9 : 4);
  wall(k, [p, q], 4.6, { low: 0, batter: 0 });
  F.flat("stone", [[-2.02, 0], [2.02, 0], [2.02, 4.66], [-2.02, 4.66]], [a], 0, STONE);
  F.box("stone", -2.02, 2.02, 0, 4.66, -0.14, -0.13, STONE, { skip: "fbtd" });
  F.rim("stone", [...a.slice(1), a[0]], -0.09, 0, STONE, { closed: false, inward: true });
  F.flat("paint", a, [], -0.085, [0.014, 0.013, 0.012]);
  timberDoor(F.at(0, FLOOR, -0.08), 0, 1.08, 2.0, 1.3, 0.03, PLANK);
  band(F, "paint", a.slice(2), 0.4, -0.02, 0.1, (i) => dim(blend(TRIM, i % 2 ? PALE : OCHRE, 0.22), 0.95 + (i % 3) * 0.02), false);
  band(F, "paint", grow(a.slice(2), 0.32, false), 0.1, 0, 0.17, TRIM, false);
  for (const s of [-1, 1]) { const c = F.world(s * 1.4, 0, 0.08); pilaster(k, c[0], c[2], FLOOR - 0.02, 2.78, 0.15); F.box("paint", s * 1.4 - 0.26, s * 1.4 + 0.26, 2.72, 2.95, -0.02, 0.26, TRIM, { worn: 0.02 }); }
  const half: V2[] = [[1.92, 4.62], [1.9, 5.0], [1.72, 5.22], [1.5, 5.34], [1.34, 5.52], [1.28, 5.78], [1.16, 5.8], [1.14, 6.0], [1.0, 6.2], [0.76, 6.36], [0.6, 6.6], [0.54, 6.9], [0.46, 6.93], [0.44, 7.1], [0.3, 7.3], [0, 7.4]];
  const all = [...half, ...half.slice(0, -1).reverse().map(([x, y]): V2 => [-x, y])];
  F.slab("paint", all, -0.3, 0.05, PINK);
  band(F, "paint", all, 0.11, -0.32, 0.12, (i) => dim(PALE, 0.96 + (i % 3) * 0.02), false, 0.04);
  for (const [y, w] of [[4.55, 2.02], [5.78, 1.34], [6.9, 0.62]]) F.box("paint", -w, w, y, y + 0.13, -0.3, 0.17, PALE, { skip: "b", worn: 0.02 });
  for (const [x, y, r] of [[1.62, 5.34, 0.13], [1.24, 5.93, 0.11], [0.56, 7.05, 0.09]]) for (const s of [-1, 1]) { const c = F.world(s * x, y, -0.08); k.lathe("paint", c[0], c[2], [[r * 0.5, y], [r * 0.4, y + r * 0.3], [r * 0.8, y + r * 0.6], [r, y + r * 1.2], [r * 0.8, y + r * 1.8], [0, y + r * 2.1]], PALE, { seg: 12 }); }
  const top = F.world(0, 7.4, -0.08); k.lathe("paint", top[0], top[2], [[0.1, 7.4], [0.06, 7.45], [0.12, 7.52], [0.14, 7.62], [0.1, 7.72], [0, 7.76]], PALE, { seg: 12 });
  if (k.fine) for (const s of [-1, 1]) k.tube("paint", Array.from({ length: 16 }, (_, i): V3 => { const t = i / 15, g = t * 7, r = 0.27 * (1 - t * 0.75); return F.world(s * (1.62 + Math.cos(g) * r), 5.02 + Math.sin(g) * r, 0.09); }), 0.05, PALE, 6);
  light(F, 0, 4.9, 0.3, 5.42, 0.001, { trim: 0.07, w: 0.05, mull: 1, bars: [0.5] });
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) F.box("wood", s * 0.52 - 0.13, s * 0.52 + 0.13, 4.9 + i * 0.105, 4.99 + i * 0.105, 0.05, 0.085, rgb(104, 74, 52), { worn: 0.008 });
  clock(F, 0, 6.32, 0.27);
};

const niche = (f: Frame) => {
  const o = ogee(0, 2.0, 0.62, 1.35), p: V2[] = [[0.62, 1.5], ...o, [-0.62, 1.5]], c = blend(TRIM, OCHRE, 0.12);
  f.flat("paint", [[-0.6, 1.2], [0.6, 1.2], ...arch(0, 2.0, 0.5, 0.9, 6)], [], 0.012, dim(c, 0.62), 0.5);
  band(f, "paint", p, 0.17, -0.02, 0.2, (i) => dim(c, 0.95 + (i % 3) * 0.03), false);
  band(f, "gold", [[0.34, 1.3], ...arch(0, 1.85, 0.34, 0.6, 6), [-0.34, 1.3]], 0.05, 0, 0.12, GOLD, false);
  for (const s of [-1, 1]) f.side("paint", [[0, 1.3], [0.05, 1.3], [0.2, 1.5], [0.24, 1.62], [0, 1.62]], s * 0.7 - 0.14, s * 0.7 + 0.14, c);
  const t = f.world(0, 3.42, 0.12); k0(f) && finial(f.k, t[0], 3.36, t[2], 0.42, 0.09);
  f.box("paint", -0.95, 0.95, 0, 0.95, 0, 0.52, c, { worn: 0.02 }); f.box("paint", -1.02, 1.02, 0.95, 1.06, 0, 0.6, TRIM, { worn: 0.02 }); f.box("paint", -1.05, 1.05, 0, 0.2, 0, 0.62, TRIM, { worn: 0.02 });
  for (const u of [-0.6, 0, 0.6]) band(f, "paint", [[u - 0.22, 0.32], [u + 0.22, 0.32], [u + 0.22, 0.82], [u - 0.22, 0.82]], 0.05, 0.52, 0.555, TRIM, true, 0.52);
  const b = f.world(0, 0, 0.27); f.k.lathe("paint", b[0], b[2], [[0.1, f.o[1] + 1.05], [0.07, f.o[1] + 1.15], [0.16, f.o[1] + 1.28], [0.24, f.o[1] + 1.36], [0.22, f.o[1] + 1.38], [0, f.o[1] + 1.3]], dim(c, 0.9), { seg: 14 });
};

const canopy = (f: Frame) => {
  f.box("paint", -0.55, 0.55, 0, 2.05, -0.02, 0.014, [0.012, 0.011, 0.01]);
  band(f, "stone", [[0.55, 0], [0.55, 2.05], [-0.55, 2.05], [-0.55, 0]], 0.22, -0.02, 0.08, [1.1, 1.06, 1], false);
  timberDoor(f, 0, 0.53, 1.85, 0.18, 0.045, OAK);
  const n = k0(f) ? 9 : 1, cols = [rgb(96, 128, 160), rgb(204, 186, 146)];
  for (let i = 0; i < n; i++) { const [a, b] = [-0.85 + (1.7 * i) / n, -0.85 + (1.7 * (i + 1)) / n], m = (a + b) / 2, c = dim(cols[i % 2], 0.9 + f.k.rnd() * 0.12); f.face("paint", [[a, 2.36, 0.95], [b, 2.36, 0.95], [b, 3.0, 0.03], [a, 3.0, 0.03]], c); f.face("paint", [[a, 3.0, 0.02], [b, 3.0, 0.02], [b, 2.35, 0.94], [a, 2.35, 0.94]], dim(c, 0.5)); f.face("paint", [[a, 2.36, 0.95], [a, 2.24, 0.96], [m, 2.18, 0.96], [b, 2.24, 0.96], [b, 2.36, 0.95]], c); }
  for (const s of [-1, 1]) { f.k.tube("paint", [f.world(s * 0.84, 2.36, 0.94), f.world(s * 0.84, 3.6, 0.02)], 0.014, IRON, 5); f.k.tube("paint", [f.world(s * 0.84, 2.36, 0.94), f.world(s * 0.84, 1.9, 0.02)], 0.014, IRON, 5); }
};

const curtain = (k: Kit, path: V2[]) => {
  const top = 6.35;
  k.sweep("stone", path, [[0.16, BASE], [0, 1], [0, top - 0.45, 0.85]], STONE);
  k.sweep("paint", path, [[0, top - 0.46, 0.6], [0.06, top - 0.42], [0.08, top - 0.28], [0, top - 0.22]], TRIM, false, false);
  k.sweep("stone", path, [[0, top - 0.24], [0, top], [-0.9, top], [-0.9, 0]], STONE);
  path.slice(1).forEach((q, i) => { const p = path[i], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.12)); merlons(along(k, p, q, n, top), { h: 0.55, wide: 0.6, d: 0.34, cap: PALE, slit: 2 }); const f = Frame.between(k, p, q); if (f.len > 4) for (const t of [0.3, 0.7]) loopSlit(f, 3.1, 1, 0.02, f.len * t); });
};

export const wings = (k: Kit) => {
  curtain(k, [[-30.6, -264], [-23.8, -256.1], [-19.5, -258.6], [-18, -256.6]]);
  curtain(k, [[18.8, -256.6], [20, -258.6], [24, -255.7], [26.8, -259.8]]);

  const A: V2 = [-5.85, -252.55], B: V2 = [-9.9, -252.5], C: V2 = [-13.47, -256.07], D: V2 = [-13.01, -260.9];
  wall(k, [A, B, C], 5.2, { low: 0, batter: 0 });
  dutch(k, C, D);
  wall(k, [D, [-14.69, -261.43], [-19.48, -258.74]], 5.2, { low: 0, batter: 0 });
  const w1 = Frame.between(k, A, B, FLOOR), w2 = Frame.between(k, B, C, FLOOR);
  const s = w1.at(2.1, 0, 0), sp = door(0, 0.02, 1.7, 0.6, 0.85, 7);
  s.flat("paint", sp, [], 0.012, [0.012, 0.011, 0.01]);
  timberDoor(s, 0, 0.57, 1.65, 0.8, 0.045, OAK);
  band(s, "paint", sp.slice(1).concat([sp[0]]), 0.2, -0.02, 0.1, (i) => dim(blend(TRIM, i % 2 ? PALE : OCHRE, 0.2), 0.96), false);
  band(s, "paint", ogee(0, 1.95, 0.84, 1.5), 0.09, 0, 0.17, TRIM, false);
  const tip = s.world(0, 0, 0.1); finial(k, tip[0], FLOOR + 3.42, tip[2], 0.5, 0.08, 1);
  for (const u of [0.85, 3.4]) light(w1, u, 1.0, 0.3, 1.75, 0.5, { trim: 0.12, w: 0.03, kind: 1, mull: 1, bars: [0.55] });
  lantern(w1, 1.35, 2.4, 1.3, 0.36); lantern(w2, 2.55, 2.5, 1.2, 0.34);
  niche(w2.at(1.35, 0, 0.03)); canopy(w2.at(3.75, 0, 0.03));
  loopSlit(w1, 3.55, 0.7, 0.03, 3.4);
  k.lid("paint", [A, B, C, D, [-14.69, -261.43], [-19.48, -258.74], [-17.2, -256.6], [-15.6, -254.8], [-12, -252.2], [-9.6, -250], [-5.85, -250]], 5.5, DECK);

  const P: V2 = [12.0, -249.5], Q: V2 = [16.95, -254.65], R1: V2 = [11.3, -252.7], R2: V2 = [15.4, -256.5], S1: V2 = [10.6, -255.2], S2: V2 = [14.1, -257.9], T: V2 = [9.95, -252.0], out = Frame.between(k, P, Q), eave = 4.5, ridge = 6.7;
  k.sweep("stone", [P, Q], [[0.12, BASE], [0, 1], [0, 3.75, 0.5]], STONE, false, false);
  const n = 17;
  along(k, P, Q, n, 3.24, 0.28).forEach((f) => { machic(f, { out: 0.28, rise: 0.26, open: 0.68, high: 0.44, c: TRIM, m: "paint", n: 4 }); if (k.fine) bracket(f, 0.38, 0.26, 0.13, TRIM, "paint", -f.len / 2); });
  k.sweep("paint", [P, Q], [[0.28, 3.64], [0.34, 3.68], [0.34, 3.76], [0.26, 3.8]], TRIM, false, false);
  k.sweep("stone", [P, Q], [[0.26, 3.76], [0.26, 4.5, 0.6]], STONE, false, false);
  for (const u of [0.9, 4.9, 6.2]) { const g = out.at(u, 0, 0.26), q: V2[] = [[-0.17, 4.0], [0.17, 4.0], [0.17, 4.28], [-0.17, 4.28]]; hole(g, q, 0.008); if (k.fine) band(g, "stone", q, 0.08, 0, 0.03, STONE); }
  loopSlit(out, 1.2, 1, 0.03, 1.6); loopSlit(out, 1.4, 1, 0.03, 5.4);
  const at = (p: V2, y: number): V3 => [p[0], y, p[1]], e0 = out.world(-0.1, eave, 0.46), e1 = out.world(out.len + 0.05, eave, 0.46), court = Frame.between(k, S2, S1), c0 = court.world(0, 4.55, 0.55), c1 = court.world(court.len + 0.25, 4.55, 0.55), o = { bell: 0.16, tile: 0.17, row: 0.15 };
  k.pitch(e0, e1, at(R2, ridge), at(R1, ridge), o);
  k.pitch(c0, c1, at(R1, ridge), at(R2, ridge), o);
  const hipEnd = k.pitch(c1, [T[0] - 0.35, 4.55, T[1] + 0.3], at(R1, ridge), at(R1, ridge), o);
  k.tube("slate", hipEnd.edge(c1, at(R1, ridge)), 0.04, dim(SPIRE, 0.42), 5);
  k.tube("slate", [at(R1, ridge + 0.01), at(R2, ridge + 0.01)], 0.05, dim(SPIRE, 0.42), 6);
  k.poly("stone", [at(S2, 4.5), at(R2, ridge), at(Q, 4.5)], STONE);

  const d = out.at(out.len * 0.45, 0, 0.36), hw = 0.68;
  d.slab("paint", [[-hw, 3.95], [hw, 3.95], [hw, 5.45], [0, 6.72], [-hw, 5.45]], -0.05, 0.05, PINK);
  for (const s of [-1, 1]) { const q: V3[] = [[s * hw, 3.95, 0], [s * hw, 3.95, -0.6], [s * hw, 5.45, -1.5], [s * hw, 5.45, 0]]; d.face("paint", s > 0 ? q : q.reverse(), PINK, { a: 0.9 }); }
  for (const s of [-1, 1]) d.slab("paint", (s > 0 ? [[hw + 0.1, 5.26], [hw + 0.12, 5.42], [0, 6.92], [0, 6.66]] : [[0, 6.66], [0, 6.92], [-hw - 0.12, 5.42], [-hw - 0.1, 5.26]]) as V2[], -0.06, 0.12, PALE);
  light(d, 0, 4.2, 0.27, 5.02, 0.001, { trim: 0.13, w: 0.05, mull: 1, bars: [0.6], frame: TRIM });
  band(d, "paint", arch(0, 5.42, 0.3, 0.3, 6), 0.09, 0.04, 0.1, TRIM, false);
  k.pitch(d.world(hw + 0.12, 5.36, 0.02), d.world(hw + 0.12, 5.36, -1.4), d.world(0, 6.72, -2.6), d.world(0, 6.72, 0.02), { row: 0.13, tile: 0.15 });
  k.pitch(d.world(-hw - 0.12, 5.36, -1.4), d.world(-hw - 0.12, 5.36, 0.02), d.world(0, 6.72, 0.02), d.world(0, 6.72, -2.6), { row: 0.13, tile: 0.15 });
  const dt = d.world(0, 0, 0.03); pinnacle(k, dt[0], dt[2], 6.7, 6.92, 8.0, 0.1, TRIM);

  k.sweep("stone", [S2, S1, T], [[0.06, 0], [0, 2], [0, 4.5, 0.6]], STONE, false, false);
  const J = court.at(0, 0, 0.36), len = court.len - 0.5;
  J.box("paint", 0.1, len, 3.1, 4.55, -0.36, 0, PINK, { skip: "b", a: 0.95 });
  J.box("wood", 0.05, len + 0.05, 2.96, 3.14, -0.4, 0.05, DARK, { skip: "b", worn: 0.015 }); J.box("wood", 0.05, len + 0.05, 4.36, 4.56, -0.36, 0.05, DARK, { skip: "b", worn: 0.015 });
  for (const u of [0.12, 0.95, 2.5, 3.6, len - 0.08]) J.box("wood", u - 0.075, u + 0.075, 3.1, 4.4, -0.02, 0.045, DARK, { worn: 0.012 });
  if (k.fine) for (const [a, b] of [[0.2, 0.88], [3.68, len - 0.16]]) { const m = (a + b) / 2, y = 3.75, h = 0.58; band(J, "wood", [[m, y - h], [b, y], [m, y + h], [a, y]], 0.075, 0, 0.04, DARK); for (const [p, q] of [[a, y - h], [b, y - h]]) J.box("wood", p - 0.02, p + 0.05, q, q + 1.2, 0, 0.03, DARK); }
  for (let i = 0; i < 7; i++) { const u = 0.35 + (i * (len - 0.7)) / 6; J.at(u, 2.96, -0.36).side("wood", [[0, -0.42], [0.06, -0.42], [0.34, -0.12], [0.38, 0], [0, 0]], -0.07, 0.07, DARK); }
  light(J, 1.72, 3.42, 0.36, 4.05, 0.001, { trim: 0.07, mull: 2, bars: [0.5], c: OAK });
  const g = court.at(0, FLOOR, 0.05), cp = door(1.5, 0.02, 1.3, 0.55, 0.7, 7);
  g.flat("paint", cp, [], 0.012, [0.012, 0.011, 0.01]); timberDoor(g, 1.5, 0.52, 1.28, 0.66, 0.045, PLANK);
  band(g, "stone", cp.slice(1).concat([cp[0]]), 0.2, -0.02, 0.09, [1.08, 1.04, 1], false);
  light(g, 3.1, 0.85, 0.42, 1.6, 0.35, { trim: 0.12, mull: 2, bars: [0.5], kind: 1 });
  lantern(g, 2.35, 1.75, 1, 0.3);
  const tx = 10.88, tz = -255.46;
  k.lathe("paint", tx, tz, [[0.02, 1.95], [0.1, 2.1], [0.16, 2.35], [0.34, 2.72], [0.47, 2.88], [0.5, 2.96], [0.43, 3.04]], TRIM, { seg: 20 });
  k.lathe("paint", tx, tz, [[0.42, 3.02], [0.42, 5.4, 0.8]], PINK, { seg: 20 });
  k.lathe("paint", tx, tz, [[0.42, 5.3], [0.52, 5.4], [0.54, 5.48]], TRIM, { seg: 20 });
  k.cone(tx, tz, bell(0.56, 5.46, 0.04, 7.5, 0.08), { seg: 20, tile: 0.13, row: 0.11 });
  finial(k, tx, 7.46, tz, 0.8, 0.05, 1);
  light(Frame.out(k, tx, tz, 0.424, -2.2), 0, 4.1, 0.06, 4.55, 0.06, { trim: 0.04, bare: true });
  const cx = 13.6, cz = -255.6; k.sweep("paint", [[cx - 0.2, cz + 0.2], [cx + 0.2, cz + 0.2], [cx + 0.2, cz - 0.2], [cx - 0.2, cz - 0.2]], [[0.03, 5.9], [0, 6.2], [0, 7.2], [0.07, 7.26], [0.07, 7.36], [-0.1, 7.4]], PALE, true);
  k.tube("paint", [[cx, 7.3, cz], [cx, 7.9, cz]], 0.06, IRON, 8);
  wall(k, [[18.9, -256.7], S2], 3.9, { low: 0 });
  k.lid("paint", [Q, S2, [18.9, -256.7], [18.6, -255]], 4.2, DECK);
};
