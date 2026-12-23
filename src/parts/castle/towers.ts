import { along, blend, dim, Frame, frames, type Kit, type Level, type Mat, rect, rgb, type Rgb, type V2 } from "./kit";
import { BASE, bell, COPPER, DECK, ER, FAR, FL, FLECHE, FR, GL, GOLD, GR, HIGH, hip, HIP, MID, PALE, PINK, PINKT, ROSE, SIDE, SPIRE, SQ, STONE, TALL, TE, TRIM, TW, TWIN, TWIN2, WEST } from "./plan";
import { arrow, bracket, crest, dome, finial, flag, hole, light, loopSlit, machic, merlons } from "./trim";

const BLUE = rgb(48, 74, 138), PLUM = rgb(112, 74, 128), SEA = rgb(108, 158, 172), CREAM = rgb(214, 200, 170);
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
const roof = (k: Kit, [x, z]: V2, r0: number, y0: number, r1: number, y1: number, sag: number, o: { tip: number; style?: number; tint?: Rgb; seg?: number; eave?: Rgb }) => {
  k.lathe("paint", x, z, [[r0 - 0.16, y0 - 0.14, 0.6], [r0 - 0.07, y0 - 0.09], [r0 - 0.03, y0 - 0.03], [r0 + 0.01, y0], [r0, y0 + 0.02]], o.eave ?? TRIM, { seg: o.seg ?? 28 });
  k.cone(x, z, bell(r0 + 0.02, y0, r1, y1, sag), { tint: o.tint, seg: o.seg, tile: 0.09 + r0 * 0.045, row: 0.075 + r0 * 0.04 });
  finial(k, x, y1 - 0.02, z, o.tip - y1, r1 * 1.12, o.style ?? 0);
};
const ribs = (k: Kit, [x, z]: V2, r: number, n: number, y0: number, y1: number, w: number, c: Rgb) => { if (k.fine) frames(k, x, z, r, n, 0, 0.5).forEach((f) => f.box("paint", -w / 2, w / 2, y0, y1, -0.04, 0.05, c, { worn: 0.012 })); };

export const towers = (k: Kit) => {
  const shaft = (m: Mat, [x, z]: V2, p: Level[], c: Rgb, seg = 28) => k.lathe(m, x, z, p, c, { seg });
  const slits = (c: V2, r: (y: number) => number, list: [number, number, number][]) => { for (const [deg, y, h] of list) loopSlit(Frame.out(k, c[0], c[1], r(y + h / 2) + 0.012, (deg / 180) * Math.PI), y, h); };
  for (const [p, s] of [[GL, -1], [GR, 1]] as const) {
    shaft("stone", p, [[1.56, BASE], [1.44, 0.2], [1.3, 2.5], [1.1, 5], [1.06, 6.4], [1.03, 7.3, 0.4], [1.03, 8.05, 0.1]], STONE);
    crown(k, p, { r: 1.03, R: 1.42, low: 7.3, spring: 7.68, rise: 0.34, floor: 8.14, sill: 8.5, top: 8.86, n: 10, wide: 0.62 });
    roof(k, p, 0.86, 8.45, 0.1, 9.86, 0.12, { tip: 10.95, style: 1 });
    slits(p, (y) => 1.1 + (5 - y) * 0.08, [[90 + s * 14, 2.7, 0.85], [90 - s * 44, 4.7, 0.7]]);
  }
  shaft("stone", ER, [[1.6, BASE], [1.42, 0.4], [1.24, 3], [1.1, 5.7], [1.1, 6.6, 0.4], [1.1, 7.1, 0.15]], STONE, 32);
  crown(k, ER, { r: 1.1, R: 1.68, low: 6.55, spring: 7.1, floor: 7.32, sill: 7.74, top: 8.13, n: 12, merlon: 10, wide: 0.66 });
  shaft("paint", ER, [[0.97, 7.2, 0.6], [0.97, 7.7], [0.97, 8.9]], PINK);
  roof(k, ER, 1.08, 8.93, 0.1, 11.46, 0.05, { tip: 12.05 });
  flag(k, ER[0], 12.0, ER[1], 1.7, PLUM, SEA, [-0.05, 0.02]);
  slits(ER, (y) => 1.24 - (y - 3) * 0.04, [[72, 3.0, 0.95], [128, 4.6, 0.75], [10, 3.8, 0.9]]);
  for (const a of [60, 120, 0, 180, 270]) light(Frame.out(k, ...ER, 0.97, (a / 180) * Math.PI), 0, 8.26, 0.07, 8.45, 0.07, { trim: 0.045, bare: true });

  shaft("stone", FAR, [[1.35, BASE], [1.16, 1], [1.06, 3], [1.02, 7.2]], STONE);
  k.lathe("paint", ...FAR, [[1.02, 7.05], [1.1, 7.14], [1.1, 7.26], [1.06, 7.36]], TRIM);
  roof(k, FAR, 1.17, 7.45, 0.08, 10.17, 0.05, { tip: 10.75 });
  flag(k, FAR[0], 10.7, FAR[1], 1.8, BLUE, SEA, [0.04, 0.03]);
  slits(FAR, () => 1.05, [[70, 4.6, 0.7], [110, 2.4, 0.9]]);

  shaft("stone", MID, [[1.75, BASE], [1.6, 1], [1.5, 6.6], [1.5, 7.5, 0.4], [1.5, 8.05, 0.15]], STONE);
  crown(k, MID, { r: 1.5, R: 1.76, low: 7.45, spring: 7.76, rise: 0.32, floor: 8.2, sill: 8.56, top: 8.95, n: 13, merlon: 11 });
  roof(k, MID, 0.98, 8.85, 0.09, 10.8, 0.06, { tip: 11.35 });
  shaft("paint", MID, [[0.86, 8.05], [0.86, 8.85]], PINK);
  flag(k, MID[0], 11.3, MID[1], 2.3, PLUM, BLUE, [0.03, 0.05]);
  slits(MID, () => 1.55, [[160, 4.2, 0.9], [200, 2.6, 0.9], [270, 5.4, 0.8]]);

  shaft("stone", WEST, [[1.85, BASE], [1.65, 1], [1.54, 4.7], [1.54, 5.5, 0.4], [1.54, 6.1, 0.2]], STONE, 32);
  if (k.fine) frames(k, ...WEST, 1.66, 16, 6.02, 0.5).forEach((f) => bracket(f, 0.52, 0.14, 0.2, dim(TRIM, 0.92 + k.rnd() * 0.12)));
  k.lathe("paint", ...WEST, [[1.54, 5.99, 0.4], [1.68, 6.0], [1.7, 6.1], [1.66, 6.2]], TRIM, { seg: 32 });
  shaft("stone", WEST, [[1.66, 6.2], [1.66, 6.86, 0.6]], STONE, 32);
  k.cone(...WEST, [[1.88, 6.82], [1.4, 7.16], [1.02, 7.6]], { tile: 0.15, row: 0.12 });
  shaft("paint", WEST, [[1.02, 7.5, 0.7], [1.02, 7.8], [1.02, 8.36]], PINK);
  roof(k, WEST, 1.14, 8.36, 0.09, 10.87, 0.05, { tip: 11.35 });
  flag(k, WEST[0], 11.3, WEST[1], 1.75, SEA, BLUE, [0.05, 0.04]);
  for (const a of [40, 100, 160, 270, 320]) light(Frame.out(k, ...WEST, 1.02, (a / 180) * Math.PI), 0, 7.86, 0.08, 8.04, 0.02, { trim: 0.045, bare: true });
  slits(WEST, () => 1.6, [[100, 3.2, 0.9], [160, 3.8, 0.8]]);

  const [sx, sz] = SQ, h = 1.04, H = 1.54;
  k.sweep("stone", rect(sx, sz, h), [[0.22, BASE], [0.14, 2], [0.02, 5.9], [0, 6.95, 0.35], [0, 8.1, 0.06]], STONE, true);
  const sides = (hh: number) => { const r = rect(sx, sz, hh); return r.map((p, i): [V2, V2] => [p, r[(i + 1) % 4]]); };
  for (const [p, q] of sides(H)) {
    along(k, p, q, 4, 7.56).forEach((f) => { machic(f, { out: H - h, rise: 0.36, open: 0.74, high: 0.68, c: STONE, m: "stone", n: 5 }); });
    if (k.fine) for (let i = 0; i <= 4; i++) { const f = Frame.between(k, p, q, 7.56); bracket(f, 0.62, H - h, 0.15, STONE, "stone", Math.min(f.len - 0.09, Math.max(0.09, (i / 4) * f.len))); }
    if (k.fine) along(k, p, q, 13, 8.24).forEach((f) => f.box("paint", -0.062, 0.062, 0.03, 0.17, -0.02, 0.1, TRIM, { worn: 0.01 }));
  }
  if (k.fine) for (const a of [-1, 1]) for (const b of [-1, 1]) k.sweep("stone", rect(sx + a * 1.25, sz + b * 1.25, 0.25), [[-0.22, 7.0, 0.6], [-0.12, 7.25, 0.6], [-0.005, 7.5, 0.7], [-0.005, 8.2, 0.7]], STONE, true);
  k.lid("paint", rect(sx, sz, H), 8.16, dim(DECK, 0.3), true);
  k.sweep("paint", rect(sx, sz, H), [[0, 8.2], [0.05, 8.24], [0.05, 8.42], [0.13, 8.46], [0.19, 8.58], [0.19, 8.66], [0, 8.67]], TRIM, true);
  k.lid("paint", rect(sx, sz, 1.72), 8.665, DECK);
  for (const [p, q] of sides(1.66)) crest(k, [p[0], 8.66, p[1]], [q[0], 8.66, q[1]], 0.2, COPPER, 0.17);
  shaft("paint", SQ, [[0.9, 8.6, 0.6], [0.9, 8.9], [0.9, 9.2]], PINK);
  roof(k, SQ, 0.98, 9.2, 0.08, 10.64, 0.14, { tip: 11.2 });
  flag(k, sx, 11.15, sz, 1.75, SEA, PLUM, [0.06, 0.02]);
  const front = new Frame(k, [sx, 0, sz + h + 0.075], 1, 0), west = new Frame(k, [sx - h - 0.075, 0, sz], 0, 1);
  loopSlit(front, 4.2, 0.8, 0.03, 0.1); loopSlit(west, 4.9, 0.75, 0.03, 0); loopSlit(front, 1.7, 0.9, 0.085, -0.35);

  k.sweep("stone", rect(...HIP, 1.4), [[0.2, BASE], [0.05, 2], [0, 7.2], [0, 8.05, 0.4], [0, 8.6, 0.2]], STONE, true);
  const hs = rect(...HIP, 1.62), body = rect(...HIP, 1.62);
  hs.forEach((p, i) => {
    const q = hs[(i + 1) % 4], f = Frame.between(k, p, q);
    if (k.fine) along(k, p, q, 7, 8.6).forEach((g) => { bracket(g, 0.52, 0.22, 0.24, dim(TRIM, 0.9 + k.rnd() * 0.15)); });
    const slots = [0.45, 1.62, 2.79].map((u): V2[] => [[u - 0.16, 9.26], [u + 0.16, 9.26], [u + 0.16, 9.66], [u - 0.16, 9.66]]);
    f.flat("stone", [[0, 8.72], [f.len, 8.72], [f.len, 9.8], [0, 9.8]], k.fine ? slots : [], 0, STONE, (_, v) => (v > 9.7 ? 0.55 : 1));
    if (k.fine) for (const s of slots) { f.rim("stone", s, -0.24, 0, STONE, { inward: true, a: 0.6 }); hole(f, s, -0.24); }
    const g = Frame.between(k, rect(...HIP, 1.4)[i], rect(...HIP, 1.4)[(i + 1) % 4]);
    if (i !== 1) light(g, 1.4, 6.5, 0.3, 7.35, 0.02, { trim: 0.13, w: 0.02, grid: true });
  });
  k.sweep("paint", body, [[-0.22, 8.58, 0.4], [0.02, 8.6], [0.05, 8.68], [0.02, 8.76]], TRIM, true);
  const lines = hip(k, ...HIP, 1.88, 1.88, 9.78, 12.6, 0.62, 0.22, { row: 0.13, tile: 0.15 });
  k.sweep("paint", rect(...HIP, 1.62), [[0, 9.72, 0.4], [0.2, 9.75, 0.6], [0.26, 9.79, 0.8]], TRIM, true);
  for (const l of lines) k.tube("slate", l, 0.03, dim(SPIRE, 0.42), 5);
  for (const d of [-0.3, 0.3]) finial(k, HIP[0] + d, 12.55, HIP[1], 1.05, 0.055, 1);
  const df = new Frame(k, [HIP[0], 9.84, HIP[1] - 1.86], -1, 0), at = (u: number, v: number, w: number) => df.world(u, v, w);
  df.box("paint", -0.5, 0.5, 0, 1.02, -1.1, 0.06, PINK, { skip: "bt" });
  light(df, 0, 0.16, 0.24, 0.66, 0.16, { trim: 0.08, w: 0.06 });
  df.flat("paint", [[-0.5, 1.02], [0.5, 1.02], [0, 1.62]], [], 0.06, PINK);
  for (const s of [-1, 1]) df.at(s * 0.44, 1.0, 0.04).side("paint", [[0, -0.75], [0.06, -0.75], [0.3, -0.16], [0.34, 0], [0, 0]], -0.05, 0.05, PINK);
  k.pitch(at(0.72, 0.84, 0.4), at(0.72, 0.84, -1.35), at(0, 1.7, -1.75), at(0, 1.7, 0.4), { row: 0.12, tile: 0.14 });
  k.pitch(at(-0.72, 0.84, -1.35), at(-0.72, 0.84, 0.4), at(0, 1.7, 0.4), at(0, 1.7, -1.75), { row: 0.12, tile: 0.14 });

  for (const p of [FL, FR]) {
    shaft("paint", p, [[0.1, 8.86], [0.2, 8.92], [0.22, 9.05], [0.3, 9.1], [0.31, 9.26], [0.4, 9.33], [0.41, 9.5], [0.5, 9.58], [0.51, 9.78], [0.47, 9.86]], TRIM, 20);
    shaft("paint", p, [[0.46, 9.84], [0.46, 11.5, 0.75], [0.46, 11.62, 0.6]], ROSE, 20);
    k.lathe("paint", ...p, [[0.46, 9.86], [0.485, 9.88], [0.485, 10.26], [0.46, 10.28]], blend(TRIM, PALE, 0.4), { seg: 20 });
    if (k.fine) frames(k, ...p, 0.487, 16, 10.07).forEach((f) => { for (const s of [-1, 1]) f.flat("gold", [[-0.085 * s, -0.15], [-0.055 * s, -0.17], [0.085 * s, 0.15], [0.055 * s, 0.17]], [], 0.004, GOLD); dome(f, "gold", 0, 0, 0.004, 0.024, 0.02, GOLD, 5); });
    for (const y of [9.87, 10.27]) k.lathe("gold", ...p, [[0.47, y - 0.02], [0.5, y - 0.01], [0.5, y + 0.02], [0.47, y + 0.03]], GOLD, { seg: 20 });
    roof(k, p, 0.55, 11.62, 0.045, 13.36, 0.12, { tip: 14.36, style: 1, seg: 22, eave: PALE });
    for (const a of [90, p === FL ? 180 : 0]) arrow(Frame.out(k, ...p, 0.468, (a / 180) * Math.PI), 10.72, 0.46);
  }

  const pale = dim(HIGH, 0.98), cream = rgb(206, 192, 192);
  shaft("paint", TALL, [[1.0, 6], [1.0, 14.3], [1.0, 14.6, 0.75], [1.0, 15.3, 0.25], [1.0, 15.74, 0.2]], HIGH, 32);
  ribs(k, TALL, 1.0, 8, 10.6, 14.55, 0.17, PALE);
  crown(k, TALL, { r: 1.0, R: 1.37, low: 14.45, spring: 15.2, rise: 0.34, floor: 15.72, sill: 16.0, top: 16.46, n: 16, merlon: 12, m: "paint", c: cream, trim: cream, wide: 0.62, slit: 2 });
  shaft("paint", TALL, [[0.87, 15.5, 0.6], [0.87, 16.2], [0.87, 17.3], [0.87, 18.1, 0.3]], HIGH, 28);
  crown(k, TALL, { r: 0.87, R: 1.05, low: 17.42, spring: 17.86, rise: 0.27, floor: 18.26, sill: 18.6, top: 18.96, n: 12, merlon: 10, m: "paint", c: cream, trim: cream });
  shaft("paint", TALL, [[0.78, 18.1, 0.6], [0.78, 18.7], [0.78, 19.6]], HIGH, 28);
  roof(k, TALL, 0.86, 19.58, 0.09, 22, 0.08, { tip: 23.05, tint: SPIRE, eave: GOLD });
  for (const a of [60, 120, 180, 0, 270]) light(Frame.out(k, ...TALL, 0.78, (a / 180) * Math.PI), 0, 19.08, 0.075, 19.28, 0.01, { trim: 0.04, bare: true });
  for (const [a, y] of [[80, 16.62], [170, 16.62], [260, 16.62], [350, 16.62], [95, 13.0], [190, 12.2], [280, 13.2]]) light(Frame.out(k, ...TALL, y > 15 ? 0.87 : 1.0, (a / 180) * Math.PI), 0, y, 0.12, y + 0.32, 0.12, { trim: 0.055, bare: true });

  shaft("paint", SIDE, [[0.03, 18.03], [0.12, 18.12], [0.14, 18.26], [0.24, 18.36], [0.26, 18.54], [0.33, 18.62], [0.31, 18.7]], PALE, 14);
  shaft("paint", SIDE, [[0.31, 18.68], [0.31, 20.2, 0.8]], HIGH, 14);
  roof(k, SIDE, 0.4, 20.2, 0.03, 21.28, 0.1, { tip: 22.3, tint: SPIRE, seg: 14, eave: PALE });
  for (const a of [60, 330, 250]) arrow(Frame.out(k, ...SIDE, 0.318, (a / 180) * Math.PI), 19.2, 0.42);

  const [px, pz] = PINKT;
  k.sweep("paint", rect(px, pz, 0.82), [[0, 6], [0, 10.9], [0, 12.0, 0.3], [0, 12.22, 0.2]], PINK, true);
  rect(px, pz, 1.12).forEach((p, i, all) => {
    const q = all[(i + 1) % 4], f = Frame.between(k, p, q, 11.62);
    if (k.fine) for (let j = 0; j < 4; j++) bracket(f, 0.5, 0.3, 0.17, TRIM, "paint", Math.min(f.len - 0.08, Math.max(0.08, (j / 3) * f.len)));
    along(k, p, q, 3, 11.62).forEach((g) => { machic(g, { out: 0.3, rise: 0.46, open: 0.74, high: 0.62, c: ROSE, m: "paint", n: 5 }); });
    f.flat("paint", [[0, 0.62], [f.len, 0.62], [f.len, 1.5], [0, 1.5]], [], 0, ROSE, (_, v) => (v > 1.4 ? 0.6 : 1));
    for (const t of [0.2, 0.5, 0.8]) light(f, f.len * t, 0.93, 0.085, 1.1, 0.085, { trim: 0.045, bare: true });
  });
  k.sweep("paint", rect(px, pz, 1.12), [[0, 12.2], [0.05, 12.23], [0.05, 12.3], [0, 12.33]], TRIM, true);
  k.sweep("paint", rect(px, pz, 1.12), [[0, 12.98, 0.6], [0.16, 13.03], [0.24, 13.1]], TRIM, true);
  for (const l of hip(k, px, pz, 1.4, 1.4, 13.1, 15.5, 0.06, 0.3, { tile: 0.13, row: 0.11 })) k.tube("slate", l, 0.025, dim(SPIRE, 0.42), 5);
  finial(k, px, 15.46, pz, 1.54, 0.14, 1);

  shaft("paint", TWIN, [[0.46, 12], [0.46, 15.3], [0.46, 15.9, 0.4]], HIGH, 16);
  ribs(k, TWIN, 0.46, 6, 13, 15.4, 0.1, PALE);
  crown(k, TWIN, { r: 0.46, R: 0.6, low: 15.42, spring: 15.72, rise: 0.17, floor: 15.96, sill: 16.24, top: 16.5, n: 9, m: "paint", c: pale, trim: PALE });
  shaft("paint", TWIN, [[0.33, 15.9], [0.33, 17]], HIGH, 14);
  roof(k, TWIN, 0.4, 17, 0.03, 18, 0.08, { tip: 19.02, tint: SPIRE, seg: 14, eave: PALE });
  shaft("paint", TWIN2, [[0.17, 14], [0.17, 17]], HIGH, 10);
  roof(k, TWIN2, 0.22, 17, 0.02, 17.85, 0.08, { tip: 18.4, tint: SPIRE, seg: 10, eave: PALE });

  for (const p of [TE, TW]) {
    shaft("paint", p, [[0.12, 6.85], [0.3, 6.95], [0.38, 7.15], [0.4, 7.24], [0.34, 7.3]], TRIM, 14);
    shaft("stone", p, [[0.34, 7.28], [0.33, 8.98, 0.8]], STONE, 14);
    roof(k, p, 0.5, 8.96, 0.05, 10.78, 0.06, { tip: 11.35, seg: 16 });
    for (const a of [270, p === TE ? 330 : 210]) loopSlit(Frame.out(k, ...p, 0.34, (a / 180) * Math.PI), 7.9, 0.5);
  }

  const [fx, fz] = FLECHE;
  k.lathe("gold", fx, fz, [[0.36, 10.7], [0.3, 11.0], [0.34, 11.05], [0.34, 11.12], [0.2, 11.2]], GOLD, { seg: k.fine ? 8 : 12 });
  k.lathe("wood", fx, fz, [[0.12, 11.2], [0.12, 12.6]], rgb(74, 56, 36), { seg: k.fine ? 8 : 12 });
  if (k.fine) frames(k, fx, fz, 0.21, 8, 0).forEach((f) => { f.box("gold", -0.025, 0.025, 11.2, 12.6, -0.04, 0.02, GOLD); f.flat("gold", [[-0.08, 12.1], [0.08, 12.1], [0.05, 12.35], [0, 12.55], [-0.05, 12.35]], [], -0.02, GOLD); f.box("gold", -0.02, 0.02, 12.6, 13.05, 0.03, 0.07, GOLD); });
  for (const y of [11.75, 12.58]) k.lathe("gold", fx, fz, [[0.2, y - 0.04], [0.29, y], [0.29, y + 0.05], [0.2, y + 0.1]], GOLD, { seg: 16 });
  k.lathe("gold", fx, fz, [[0.21, 12.66], [0.17, 13.2], [0.045, 15.5]], dim(GOLD, 0.82), { seg: k.fine ? 8 : 12 });
  if (k.fine) for (let j = 0; j < 9; j++) { const y = 12.95 + j * 0.28, r = 0.19 - j * 0.0165; k.lathe("gold", fx, fz, [[r, y - 0.02], [r + 0.025, y], [r, y + 0.03]], GOLD, { seg: 16 }); frames(k, fx, fz, r + 0.01, 4, y).forEach((f) => dome(f, "gold", 0, 0.06, 0, 0.03, 0.04, GOLD, 5)); }
  finial(k, fx, 15.46, fz, 0.94, 0.06, 1);
};
