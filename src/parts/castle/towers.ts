import { along, dim, Frame, frames, type Kit, type Level, type Mat, rect, rgb, type Rgb, type V2 } from "./kit";
import { BASE, bell, BELFRY, BLOCK, CORAL, DECK, DRUM, FAR, faceted, GL, GOLD, GR, hip, IVORY, LIME, LOZENGE, MID, oct, OAK, PALE, RIDGE, RUSSET, SADDLE, SHEET, STAIR, STONE, TEAL, TRIM, WEST } from "./plan";
import { arrow, bracket, emblem, finial, flag, light, loopSlit, machic, merlons } from "./trim";

type Crown = { r: number; R: number; low: number; spring: number; rise?: number; floor: number; sill: number; top: number; n: number; m?: Mat; c?: Rgb; trim?: Rgb; merlon?: number; wide?: number; slit?: number };
export const crown = (k: Kit, [x, z]: V2, o: Crown) => {
  const { r, R, low, spring, rise = 0, floor, sill, top, n, m = "stone", c = STONE, trim = TRIM, merlon = n, wide = 0.6, slit = 0 } = o, W = 2 * R * Math.tan(Math.PI / n);
  if (k.fine) frames(k, x, z, R - 0.02, n, spring, 0.5).forEach((f) => bracket(f, spring - low, R - r, W * (rise ? 0.24 : 0.36), dim(trim, 0.92 + k.rnd() * 0.14)));
  else k.lathe("paint", x, z, [[r, low], [R, spring]], dim(trim, 0.6));
  if (rise) frames(k, x, z, R, n, spring).forEach((f) => machic(f.at(0, 0, 0, W), { out: R - r, rise, open: 0.78, high: floor - spring, c, m }));
  else k.lathe("paint", x, z, [[r, spring - 0.01, 0.4], [R + 0.03, spring], [R + 0.05, spring + 0.05], [R + 0.05, floor - 0.04], [R, floor]], trim, { seg: 32 });
  const t = 0.17, base: Level[] = [[R, floor], [R, sill], [R - t, sill], [R - t, floor - 0.1, 0.7], [0, floor - 0.1, 0.7]];
  k.lathe(m, x, z, base, c, { seg: 32 });
  if (rise) k.lathe("paint", x, z, [[R, floor - 0.05], [R + 0.045, floor], [R + 0.05, floor + 0.05], [R, floor + 0.08]], trim, { seg: 32 });
  merlons(frames(k, x, z, R, merlon, sill), { wide, h: top - sill - 0.07, d: t, m, c, cap: PALE, slit });
};
const roof = (k: Kit, [x, z]: V2, r0: number, y0: number, r1: number, y1: number, sag: number, o: { tip: number; style?: number; seg?: number; mark?: number }) => {
  k.lathe("paint", x, z, [[r0 - 0.16, y0 - 0.14, 0.6], [r0 - 0.07, y0 - 0.09], [r0 - 0.03, y0 - 0.03], [r0 + 0.01, y0], [r0, y0 + 0.02]], TRIM, { seg: o.seg ?? 28 });
  k.cone(x, z, bell(r0 + 0.02, y0, r1, y1, sag), { seg: o.seg, tile: 0.09 + r0 * 0.045, row: 0.075 + r0 * 0.04, mark: o.mark ?? RUSSET });
  finial(k, x, y1 - 0.02, z, o.tip - y1, r1 * 1.12, o.style ?? 0);
};
const shaft = (k: Kit, m: Mat, [x, z]: V2, p: Level[], c: Rgb, seg = 28) => k.lathe(m, x, z, p, c, { seg });
const slits = (k: Kit, c: V2, r: (y: number) => number, list: [number, number, number][]) => { for (const [deg, y, h] of list) loopSlit(Frame.out(k, c[0], c[1], r(y + h / 2) + 0.012, (deg / 180) * Math.PI), y, h); };

/** A gable whose edges climb in steps, each step capped. `f` stands at the middle of its foot. */
export const stepped = (f: Frame, half: number, y0: number, eave: number, top: number, n: number, deep: number, m: Mat = "stone", c: Rgb = STONE) => {
  const tip = half * 0.17, w = (i: number) => half - ((half - tip) * i) / n, y = (i: number) => eave + 0.35 + ((top - eave - 0.35) * i) / n, right: V2[] = [[half, y0]];
  for (let i = 0; i <= n; i++) { right.push([w(i), y(i)]); if (i < n) right.push([w(i + 1), y(i)]); }
  f.slab(m, [...right, ...right.map(([x, v]): V2 => [-x, v]).reverse()], -deep, 0, c);
  const back = new Frame(f.k, f.world(0, 0, -deep), -f.xx, -f.xz); back.flat(m, [...right, ...right.map(([x, v]): V2 => [-x, v]).reverse()], [], 0, c);
  for (let i = 0; i <= n; i++) for (const s of i < n ? [-1, 1] : [0]) { const [a, b] = s ? [w(i + 1) - 0.02, w(i) + 0.05] : [-w(n) - 0.05, w(n) + 0.05], [l, r] = s < 0 ? [-b, -a] : [a, b]; f.box("paint", l, r, y(i) - 0.01, y(i) + 0.09, -deep - 0.05, 0.05, PALE, { skip: "", worn: 0.014 }); }
};
/** The lark on its perch, turning with the wind. */
const vane = (k: Kit, x: number, y: number, z: number, s: number) => {
  finial(k, x, y, z, s * 0.9, 0.1 * s);
  k.tube("gold", [[x, y + s * 0.8, z], [x, y + s * 1.5, z]], 0.05, GOLD, 6);
  for (const side of [1, -1]) { const f = new Frame(k, [x, y + s * 1.75, z], 0.94 * side, 0.34 * side); for (const p of emblem(0.62 * s)) { const q = side > 0 ? p : p.map(([a, b]): V2 => [-a, b]).reverse(); f.flat("gold", q, [], 0.02, GOLD); } }
};

const belfry = (k: Kit) => {
  const { c, h, top } = BELFRY, [x, z] = c, s = rect(x, z, h), H = h + 0.34;
  k.sweep("stone", s, [[0.26, BASE], [0.1, 3], [0, 6.6], [0, 10.6], [0, top - 0.9, 0.5], [0, top, 0.15]], STONE, true);
  for (const y of [6.75, 10.35]) k.sweep("paint", s, [[0, y - 0.12, 0.6], [0.09, y - 0.03], [0.1, y + 0.08], [0, y + 0.2]], TRIM, true);
  s.forEach((p, i) => {
    const q = s[(i + 1) % 4], f = Frame.between(k, p, q), m = f.len / 2;
    if (k.fine) for (const e of [0, 1]) for (let j = 0; j < 26; j++) { const y = 0.6 + j * 0.52, w = (j + e + i) % 2 ? 0.5 : 0.3; if (y > top - 0.7) break; f.box("paint", e ? f.len - w : 0, e ? f.len : w, y + 0.01, y + 0.5, -0.02, 0.03 + Math.max(0, 0.1 * (1 - y / 6)), dim(TRIM, 0.86 + k.rnd() * 0.16), { worn: 0.014 }); }
    // the great bell openings, a pair a side, with slats
    for (const e of [-1, 1]) { light(f, m + e * 0.62, 11, 0.42, 12.35, 0.52, { trim: 0.13, out: 0.08, c: PALE, kind: 3 }); if (k.fine) for (let j = 0; j < 7; j++) f.box("wood", m + e * 0.62 - 0.4, m + e * 0.62 + 0.4, 11.06 + j * 0.19, 11.15 + j * 0.19, 0, 0.06, dim(OAK, 0.7), { worn: 0.01 }); }
    light(f, m, 7.6, 0.4, 8.7, 0.44, { trim: 0.14, out: 0.07, kind: 1, mull: 1, bars: [0.5], c: PALE });
    loopSlit(f, 4.4, 0.9, 0.05, m);
    if (k.fine) for (const p2 of emblem(0.42)) f.slab("gold", p2.map(([a, b]): V2 => [m + a, 9.72 + b * 0.8]), 0, 0.05, GOLD);
    const [P, Q] = [rect(x, z, H)[i], rect(x, z, H)[(i + 1) % 4]];
    along(k, P, Q, 6, top - 0.55).forEach((g) => { machic(g, { out: H - h, rise: 0.36, open: 0.72, high: 0.62, c: STONE, m: "stone", n: 4 }); if (k.fine) bracket(g, 0.55, H - h, 0.15, TRIM, "paint", -g.len / 2); });
    k.sweep("stone", [P, Q], [[0, top + 0.05], [0, top + 0.75], [-0.24, top + 0.75], [-0.24, top]], STONE, false, false);
    merlons(along(k, P, Q, 5, top + 0.75), { h: 0.55, wide: 0.6, d: 0.24, cap: PALE, slit: 2 });
  });
  k.sweep("paint", rect(x, z, H), [[0, top + 0.02], [0.07, top + 0.06], [0.07, top + 0.14], [0, top + 0.18]], TRIM, true);
  k.lid("paint", rect(x, z, H), top + 0.1, DECK);
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const p: V2 = [x + a * H, z + b * H];
    shaft(k, "paint", p, [[0.05, 12.7], [0.2, 12.95], [0.24, 13.2], [0.42, 13.45], [0.45, 13.7], [0.6, 13.95], [0.62, 14.1]], TRIM, 18);
    shaft(k, "stone", p, [[0.6, 14.08], [0.6, 16.3, 0.7]], STONE, 18);
    k.lathe("paint", ...p, [[0.6, 15.15], [0.65, 15.2], [0.65, 15.28], [0.6, 15.34]], PALE, { seg: 18 });
    roof(k, p, 0.74, 16.35, 0.05, 18.5, 0.08, { tip: 19.2, seg: 20 });
    arrow(Frame.out(k, ...p, 0.606, Math.atan2(b, a)), 15.5, 0.55); arrow(Frame.out(k, ...p, 0.606, b > 0 ? Math.PI / 2 : -Math.PI / 2), 14.4, 0.5);
  }
  // the eight-sided bell stage and its copper
  const o = oct(c, 1.62);
  k.sweep("paint", o, [[0.1, top], [0.1, 15.2], [0, 15.3], [0, 18.1], [0, 18.35, 0.6]], LIME, true);
  o.forEach((p, i) => {
    const f = Frame.between(k, p, o[(i + 1) % 8]), m = f.len / 2;
    light(f, m, 15.95, 0.34, 17.2, 0.42, { trim: 0.1, out: 0.06, kind: 3, c: TRIM });
    if (k.fine) { for (const e of [0, f.len]) f.box("paint", e - 0.09, e + 0.09, 15.3, 18.2, -0.05, 0.06, TRIM, { worn: 0.012 }); f.box("paint", m - 0.34, m + 0.34, 15.95, 16.3, 0, 0.05, GREEN_WOOD, { worn: 0.01 }); }
  });
  k.sweep("paint", o, [[0, 18.1, 0.6], [0.1, 18.2], [0.2, 18.36], [0.22, 18.48], [0, 18.5]], TRIM, true);
  faceted(k, c, [[1.95, 18.44], [1.66, 18.72], [1.52, 19.1], [1.38, 19.6], [1.06, 20.1], [0.7, 20.45], [0.56, 20.7]], SHEET);
  const cup = oct(c, 0.5);
  k.sweep("paint", cup, [[0.08, 20.6], [0.08, 20.78], [0, 20.82], [0, 21.75]], LIME, true);
  if (k.fine) cup.forEach((p, i) => { const f = Frame.between(k, p, cup[(i + 1) % 8]); light(f, f.len / 2, 20.95, 0.1, 21.45, 0.12, { trim: 0.03, bare: true, kind: 3 }); });
  faceted(k, c, [[0.72, 21.7], [0.56, 21.95], [0.42, 22.3], [0.2, 22.7], [0.05, 23.3]], SHEET, { tile: 0.2, row: 0.2 });
  vane(k, x, 23.2, z, 0.85);
};
const BOARD = rgb(208, 168, 124), GREEN_WOOD = dim(TEAL, 0.8);

const drum = (k: Kit) => {
  const c = DRUM, R = 2.2;
  shaft(k, "stone", c, [[1.86, BASE], [1.74, 0.5], [1.72, 5.2], [1.72, 8.2, 0.5], [1.72, 9.1, 0.15]], STONE, 36);
  k.lathe("paint", ...c, [[1.72, 5.6], [1.82, 5.68], [1.82, 5.8], [1.72, 5.9]], TRIM, { seg: 36 });
  slits(k, c, () => 1.75, [[60, 3, 0.95], [115, 4.2, 0.85], [15, 3.6, 0.9]]);
  for (const a of [30, 80, 130]) light(Frame.out(k, ...c, 1.715, (a / 180) * Math.PI), 0, 6.6, 0.26, 7.5, 0.3, { trim: 0.11, kind: 1, mull: 1, bars: [0.5], c: PALE, out: 0.08 });
  // a timber fighting gallery carried on struts right round
  if (k.fine) frames(k, ...c, 1.7, 14, 9.1).forEach((f) => f.side("wood", [[0, -0.9], [0.1, -0.9], [R - 1.7, -0.1], [R - 1.7, 0], [0, 0]], -0.07, 0.07, dim(BOARD, 0.75 + k.rnd() * 0.3)));
  k.lathe("wood", ...c, [[1.6, 9.08], [R + 0.06, 9.08], [R + 0.06, 9.2], [R, 9.22]], dim(BOARD, 0.8), { seg: 28 });
  k.lathe("wood", ...c, [[R - 0.04, 9.2], [R - 0.04, 10.75, 0.7]], dim(BOARD, 0.95), { seg: 28 });
  if (k.fine) frames(k, ...c, R - 0.03, 28, 9.2).forEach((f, i) => { const w = f.len / 2; f.box("wood", -w + 0.012, w - 0.012, 0.02, i % 4 === 1 ? 0.62 : 1.5, -0.02, 0.035, dim(BOARD, 0.78 + k.rnd() * 0.34), { skip: "bd", worn: 0.008 }); if (i % 4 === 1) { f.face("glass", [[-w * 0.8, 0.66, 0.02], [w * 0.8, 0.66, 0.02], [w * 0.8, 1.2, 0.02], [-w * 0.8, 1.2, 0.02]], [1, 1, 1], { uv: [[-0.1, -0.2], [0.1, -0.2], [0.1, 0.2], [-0.1, 0.2]], e: [0, 0, 0, 0].map(() => [3, 0.4, 0.3, 0.5]) }); f.box("wood", -w, w, 1.2, 1.5, -0.02, 0.04, BOARD, { worn: 0.008 }); } });
  for (const y of [9.95, 10.68]) k.lathe("wood", ...c, [[R, y - 0.05], [R + 0.05, y - 0.03], [R + 0.05, y + 0.05], [R, y + 0.07]], dim(BOARD, 0.7), { seg: 28 });
  roof(k, c, R + 0.38, 10.72, 0.1, 15.5, 0.1, { tip: 16.3, seg: 34, mark: LOZENGE });
  flag(k, c[0], 16.2, c[1], 1.5, CORAL, IVORY, [-0.04, 0.02]);
  // two little hooded lights in the cone
  for (const a of [70, 160]) { const f = Frame.out(k, ...c, 1.75, (a / 180) * Math.PI, 11.7); f.box("paint", -0.22, 0.22, -0.1, 0.55, -0.7, 0.06, LIME, { skip: "bd" }); light(f, 0, 0.05, 0.12, 0.32, 0.12, { trim: 0.05, w: 0.06 }); k.pitch(f.world(0.34, 0.42, 0.22), f.world(0.34, 0.42, -0.9), f.world(0, 0.95, -0.9), f.world(0, 0.95, 0.22), { mark: RUSSET, tile: 0.12, row: 0.1 }); k.pitch(f.world(-0.34, 0.42, -0.9), f.world(-0.34, 0.42, 0.22), f.world(0, 0.95, 0.22), f.world(0, 0.95, -0.9), { mark: RUSSET, tile: 0.12, row: 0.1 }); }
};

const saddle = (k: Kit) => {
  const [x, z] = SADDLE, h = 1.12, s = rect(x, z, h), eave = 7.9, top = 10.4;
  k.sweep("stone", s, [[0.2, BASE], [0.12, 2], [0, 5.6], [0, eave, 0.7]], STONE, true);
  k.sweep("paint", s, [[0, 5.7, 0.6], [0.08, 5.78], [0.08, 5.9], [0, 6]], TRIM, true);
  for (const e of [1, -1]) {
    const f = new Frame(k, [x, 0, z + e * (h + 0.04)], e, 0);
    stepped(f, h + 0.1, 6, eave, top + 0.3, 4, 0.3);
    light(f, 0, 6.5, 0.26, 7.35, 0.3, { trim: 0.12, kind: 1, mull: 1, bars: [0.5], c: PALE, w: 0.01 });
    arrow(f, 8.6, 0.6, 0.01); loopSlit(f, 3.3, 0.85, 0.12);
    const g = new Frame(k, [x + e * h, 0, z], 0, -e); light(g, 0, 6.5, 0.26, 7.35, 0.3, { trim: 0.12, kind: 1, mull: 1, bars: [0.5], c: PALE });
  }
  const a = z + h - 0.24, b = z - h + 0.24, w = h + 0.24, y = eave - 0.1, o = { mark: RUSSET, tile: 0.15, row: 0.13, bell: 0.08 };
  k.pitch([x + w, y, a], [x + w, y, b], [x, top, b], [x, top, a], o); k.pitch([x - w, y, b], [x - w, y, a], [x, top, a], [x, top, b], o);
  k.tube("slate", [[x, top + 0.02, a], [x, top + 0.02, b]], 0.06, RIDGE, 6);
};

const bastion = (k: Kit, p: V2, s: number) => {
  shaft(k, "stone", p, [[1.62, BASE], [1.52, 0.2], [1.4, 2.6], [1.34, 5], [1.34, 5.5, 0.4]], STONE);
  crown(k, p, { r: 1.34, R: 1.56, low: 4.75, spring: 5.2, rise: 0.3, floor: 5.66, sill: 5.98, top: 6.5, n: 12, merlon: 9, wide: 0.62 });
  slits(k, p, (y) => 1.34 + (5 - y) * 0.03, [[90 + s * 14, 2.7, 0.85], [90 - s * 44, 3.7, 0.7]]);
  flag(k, p[0], 5.6, p[1], 3.1, s < 0 ? TEAL : CORAL, IVORY, [s * 0.02, 0.02]);
};

export const towers = (k: Kit) => {
  belfry(k); drum(k); saddle(k); bastion(k, GL, -1); bastion(k, GR, 1);

  shaft(k, "stone", FAR, [[1.35, BASE], [1.16, 1], [1.06, 3], [1.02, 7.7]], STONE);
  k.lathe("paint", ...FAR, [[1.02, 7.5], [1.14, 7.6], [1.18, 7.78], [1.06, 7.86]], TRIM);
  k.cone(...FAR, [[1.26, 7.8], [1.16, 8.1], [1.14, 8.45], [0.98, 8.85], [0.62, 9.25], [0.3, 9.6], [0.14, 10.1], [0.06, 10.6]], { mark: SHEET, tile: 0.22, row: 0.24 });
  finial(k, FAR[0], 10.55, FAR[1], 0.9, 0.08, 1);
  slits(k, FAR, () => 1.05, [[70, 4.6, 0.7], [110, 2.4, 0.9]]);

  shaft(k, "stone", MID, [[1.75, BASE], [1.6, 1], [1.5, 6.6], [1.5, 8.6, 0.4], [1.5, 9.05, 0.15]], STONE);
  crown(k, MID, { r: 1.5, R: 1.8, low: 8.45, spring: 8.76, rise: 0.32, floor: 9.2, sill: 9.56, top: 10.05, n: 13, merlon: 11 });
  shaft(k, "paint", MID, [[1.2, 9.1], [1.2, 9.95]], LIME);
  roof(k, MID, 1.34, 9.95, 0.09, 12.7, 0.08, { tip: 13.4 });
  slits(k, MID, () => 1.55, [[160, 4.2, 0.9], [200, 2.6, 0.9], [270, 5.4, 0.8]]);
  for (const a of [100, 160, 220]) light(Frame.out(k, ...MID, 1.5, (a / 180) * Math.PI), 0, 6.9, 0.2, 7.7, 0.24, { trim: 0.1, kind: 1, bars: [0.5], c: PALE });

  shaft(k, "stone", WEST, [[1.85, BASE], [1.65, 1], [1.54, 4.7], [1.54, 6.7, 0.4], [1.54, 7.1, 0.2]], STONE, 32);
  crown(k, WEST, { r: 1.54, R: 1.86, low: 6.45, spring: 6.8, rise: 0.32, floor: 7.26, sill: 7.62, top: 8.15, n: 14, merlon: 10 });
  flag(k, WEST[0], 7.2, WEST[1], 3.2, TEAL, IVORY, [0.03, 0.03]);
  slits(k, WEST, () => 1.6, [[100, 3.2, 0.9], [160, 3.8, 0.8]]);

  const b = rect(...BLOCK, 1.5);
  k.sweep("stone", b, [[0.16, BASE], [0.05, 2], [0, 5.9], [0, 6.1, 0.6]], STONE, true);
  k.sweep("paint", b, [[0, 6], [0.07, 6.06], [0.07, 6.2], [0, 6.28]], TRIM, true); k.sweep("paint", b, [[0, 6.26], [0, 8.1, 0.7]], LIME, true);
  b.forEach((p, i) => { const f = Frame.between(k, p, b[(i + 1) % 4]); if (k.fine) for (const u of [0.1, f.len - 0.1]) f.box("paint", u - 0.13, u + 0.13, 6.28, 8.05, -0.02, 0.04, TRIM, { worn: 0.014 }); light(f, f.len / 2, 6.75, 0.34, 7.6, 0.001, { trim: 0.11, kind: 1, mull: 1, bars: [0.5], c: TRIM }); });
  k.sweep("paint", b, [[0, 7.96, 0.5], [0.12, 8.04], [0.18, 8.14]], TRIM, true);
  for (const l of hip(k, ...BLOCK, 1.84, 1.84, 8.12, 10.9, 0.5, 0.16, { row: 0.13, tile: 0.15, mark: RUSSET })) k.tube("slate", l, 0.03, RIDGE, 5);
  for (const d of [-0.25, 0.25]) finial(k, BLOCK[0] + d, 10.86, BLOCK[1], 0.7, 0.05, 0);

  // the stair turret that climbs from the porch roof to the attic, seen from the village
  const st = oct(STAIR, 0.78);
  k.sweep("stone", st, [[0, 6.4], [0, 12.4, 0.7]], STONE, true);
  for (const y of [8.3, 10.4]) k.sweep("paint", st, [[0, y - 0.07], [0.06, y], [0.06, y + 0.09], [0, y + 0.15]], TRIM, true);
  k.sweep("paint", st, [[0, 12.3, 0.6], [0.1, 12.4], [0.16, 12.52], [0, 12.54]], TRIM, true);
  if (k.fine) st.forEach((p, i) => { const f = Frame.between(k, p, st[(i + 1) % 8]); light(f, f.len / 2, 11.2, 0.14, 11.8, 0.16, { trim: 0.06, bare: true }); if (i % 2) arrow(f, 8.9 + (i % 3) * 0.3, 0.55, 0.01, f.len / 2); });
  faceted(k, STAIR, [[1.02, 12.5], [0.8, 12.9], [0.66, 13.4], [0.34, 14.1], [0.06, 15]], SHEET, { tile: 0.2, row: 0.24 });
  finial(k, STAIR[0], 14.95, STAIR[1], 0.8, 0.07, 1);
};
