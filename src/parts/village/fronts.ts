import { arch, blend, dim, door, Frame, frames, type Kit, rect, rgb, type Rgb, type V2, type V3 } from "../castle/kit";
import { bell, hip } from "../castle/plan";
import { band, dome, hole, lantern, light } from "../castle/trim";
import { BEAM, BRICK, BROWN, chimney, CREAM, DARK, FLOOR, gable, GREEN, GREY, hipped, joists, PEACH, PLASTER, PLUM, quoin, ROCK, SAND, spike, TAN, THATCH, timber, voussoirs, WARM, WHITE } from "./kit";
import { TURRETS } from "./plan";

const BRICKS: Rgb = [1, 1, 1], GOLD = rgb(246, 194, 112), TEAL = rgb(122, 170, 180), OXIDE = rgb(150, 74, 58);
const spun = (f: Frame, r: number, n = 28): V2[] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * Math.PI * 2) * r, Math.sin((i / n) * Math.PI * 2) * r]);
const lift = (p: V2[], u: number, v: number): V2[] => p.map(([a, b]) => [a + u, b + v]);

const dial = (f: Frame, u: number, v: number, r: number) => {
  f.slab("paint", lift(spun(f, r), u, v), -0.02, 0.03, TEAL);
  if (!f.k.fine) return;
  band(f, "paint", lift(spun(f, r * 0.97), u, v), r * 0.07, 0, 0.09, dim(TEAL, 0.55), true, 0);
  band(f, "gold", lift(spun(f, r * 0.52), u, v), r * 0.05, 0, 0.08, GOLD, true, 0);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, [s, c] = [Math.sin(a), Math.cos(a)], w = i % 3 ? 0.022 : 0.045, q = (d: number, e: number): V2 => [u + s * d * r + c * e, v + c * d * r - s * e]; f.slab("gold", [q(0.66, -w), q(0.88, -w), q(0.88, w), q(0.66, w)], 0.02, 0.06, GOLD); }
  for (const [a, l, w] of [[-1.35, 0.55, 0.05], [2.75, 0.92, 0.035]]) { const [s, c] = [Math.sin(a), Math.cos(a)], q = (d: number, e: number): V2 => [u + s * d * r + c * e, v + c * d * r - s * e]; f.slab("paint", [q(-0.15, -w), q(l * 0.7, -w), q(l, 0), q(l * 0.7, w), q(-0.15, w)], 0.09, 0.12, DARK); }
  dome(f, "gold", u, v, 0.1, r * 0.1, 0.06, GOLD, 10);
};

const clock = (k: Kit) => {
  const [x, z] = TURRETS.clock, H = 2.35, y1 = 3.35, y2 = 7.2;
  const s = rect(x, z, H - 0.22);
  for (let i = 0; i < 4; i++) {
    const f = Frame.between(k, s[i], s[(i + 1) % 4], 0), m = f.len / 2, g = f.at(m, 0, 0), a = arch(0, 2.0, 1.12, 0.92, 7), foot: V2[] = [[-m, y1], [-m, -0.6], [-1.12, -0.6], ...[...a].reverse(), [1.12, -0.6], [m, -0.6], [m, y1]];
    g.flat(PLASTER, foot, [], 0, PEACH);
    g.rim(PLASTER, [[1.12, -0.6], ...a, [-1.12, -0.6]], -0.85, 0, PEACH, { closed: false, inward: true, a: 0.7 });
    g.flat(PLASTER, foot.map(([u, v]): V2 => [u * 0.82, v]), [], -0.85, dim(PEACH, 0.7));
    if (k.fine) voussoirs(g, [[1.12, 1.55], ...a, [-1.12, 1.55]], 0.36, WARM, 0.08);
    for (const d of [-1, 1]) g.face(PLASTER, d > 0 ? [[m - 0.6, -0.6, 0.18], [m + 0.18, -0.6, 0.18], [m, 1.7, 0.001], [m - 0.6, 1.7, 0.001]] : [[-m - 0.18, -0.6, 0.18], [-m + 0.6, -0.6, 0.18], [-m + 0.6, 1.7, 0.001], [-m, 1.7, 0.001]], PEACH);
    const F = g.at(0, 0, 0.0);
    F.flat(PLASTER, [[-m, y1], [m, y1], [m, y2], [-m, y2]], [], 0, PEACH);
    if (k.fine) {
      quoin(F, -m, 1, y1 + 0.3, y2 - 0.55, blend(WARM, PEACH, 0.35)); quoin(F, m, -1, y1 + 0.3, y2 - 0.55, blend(WARM, PEACH, 0.35));
      for (let j = 0; j < 9; j++) { const u = -m * 0.92 + ((j + 0.5) / 9) * m * 1.84; F.slab("paint", [[u + 0.19, y2 - 0.3], [u + 0.2, y2 - 0.12], [u - 0.2, y2 - 0.12], [u - 0.19, y2 - 0.3], [u, y2 - 0.46]], 0, 0.05, GREEN); }
      for (const [v, n] of [[y1 + 0.55, 9]] as const) for (let j = 0; j < n; j++) { const u = -m * 0.7 + (j / (n - 1)) * m * 1.4; dome(F, "paint", u, v + Math.sin(j * 2.1) * 0.09, 0, 0.055, 0.02, j % 2 ? rgb(152, 140, 192) : rgb(186, 170, 92), 6); }
      dial(F, 0, 5.35, 0.92);
    }
  }
  k.sweep("paint", s, [[0, y1 - 0.2, 0.6], [0.16, y1 - 0.08], [0.18, y1 + 0.06], [0.06, y1 + 0.16], [0, y1 + 0.24]], dim(PEACH, 0.86), true);
  k.sweep("paint", s, [[0, y2 - 0.12, 0.6], [0.12, y2 - 0.04], [0.34, y2 + 0.1], [0.36, y2 + 0.24], [0, y2 + 0.26]], dim(PEACH, 0.8), true);
  k.lid(PLASTER, rect(x, z, H - 0.3), y1 - 0.12, dim(PEACH, 0.4), true);
  hip(k, x, z, H + 0.35, H + 0.35, y2 + 0.2, y2 + 3.2, 0.5, 0.34, { tint: GREEN, tile: 0.2, row: 0.17 });
  spike(k, x, z, y2 + 3.15, 1.2);
};

const pan = (k: Kit) => {
  const [x, z] = TURRETS.pan, y = 2.35, e = 4.35, n = 8, oct = (r: number): V2[] => Array.from({ length: n }, (_, i) => { const a = -((i + 0.5) / n) * Math.PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
  k.sweep("stone", oct(1.62), [[0.32, -1], [0.3, 0.95], [0.12, 1.1], [0, 1.2], [0, y]], ROCK, true);
  k.sweep("wood", oct(2.02), [[-0.42, y - 0.12, 0.4], [0.05, y], [0.05, y + 0.18], [0, y + 0.2], [0, e]], DARK, true);
  k.sweep("cast", oct(2.02), [[0, e - 0.16, 0.6], [0.1, e - 0.1], [0.14, e + 0.05], [0.34, e + 0.2], [0.36, e + 0.32], [0, e + 0.34]], TAN, true);
  oct(2.02).forEach((p, i, all) => {
    const f = Frame.between(k, p, all[(i + 1) % n], 0), m = f.len / 2;
    if (k.fine) {
      for (const u of [0, f.len]) f.box("wood", u - 0.1, u + 0.1, y + 0.15, e - 0.1, -0.04, 0.07, dim(DARK, 0.8), { skip: "btd" });
      f.box("wood", 0, f.len, y + 0.78, y + 0.9, -0.02, 0.08, dim(DARK, 0.8));
      band(f, "gold", [[m - 0.42, y + 0.34], [m + 0.42, y + 0.34], [m + 0.42, y + 0.66], [m - 0.42, y + 0.66]], 0.035, 0, 0.04, GOLD, true, 0);
      light(f, m, y + 1, 0.55, e - 0.28, 0.001, { trim: 0.05, mull: 1, bars: [0.5], c: OXIDE, frame: DARK });
      for (const u of [m]) for (const v of [0.24, 0]) f.at(0, y - 0.1 - v, -0.4).box("cast", u - 0.3 + v * 0.4, u + 0.3 - v * 0.4, -0.22, 0, -0.1, 0.34 - v, TAN, { worn: 0.03 });
    }
    const top = [x, z] as V2, at = (r: number, h: number, q: V2): V3 => [top[0] + ((q[0] - x) / 2.02) * r, h, top[1] + ((q[1] - z) / 2.02) * r], q = all[(i + 1) % n], o = { tint: PLUM, tile: 0.22, row: 0.17 };
    k.pitch(at(2.42, e + 0.26, p), at(2.42, e + 0.26, q), at(1.35, e + 1.0, q), at(1.35, e + 1.0, p), o);
    k.pitch(at(1.36, e + 0.98, p), at(1.36, e + 0.98, q), at(0.05, e + 4.2, q), at(0.05, e + 4.2, p), { ...o, bell: 0.16 });
    k.tube("slate", [at(1.36, e + 1.0, p), at(0.62, e + 2.4, p), at(0.06, e + 4.2, p)], 0.045, dim(PLUM, 0.6), 5);
  });
  k.lathe("paint", x, z, [[0.16, e + 3.75], [0.05, e + 4.45], [0.03, e + 4.7]], dim(DARK, 0.9), { seg: 10 });
  spike(k, x, z, e + 4.65, 1.15);
};

const tower = (k: Kit) => {
  const [x, z] = TURRETS.tower, s = rect(x, z, 1.5), y = 4.3, e = 6.6;
  k.sweep("stone", s, [[0.16, -1], [0.1, 1.1], [0, 1.2], [0, y]], ROCK, true);
  const w = rect(x, z, 1.75);
  k.lid("wood", w, y, dim(DARK, 0.5), true);
  for (let i = 0; i < 4; i++) {
    const f = Frame.between(k, w[i], w[(i + 1) % 4], 0);
    timber(f, { u0: 0, u1: f.len, v0: y, v1: e, c: WHITE, b: DARK, every: 1.17, glaze: 3 });
    joists(f.at(0, 0, -0.25, f.len), y, 0.25, DARK, 0.7);
    if (k.fine) { const g = Frame.between(k, s[i], s[(i + 1) % 4], 0); light(g, 1.5, 2.3, 0.3, 3.2, 0.3, { trim: 0.12, mull: 1, bars: [0.5], c: TAN, frame: DARK, kind: 1 }); }
  }
  hip(k, x, z, 2.15, 2.15, e - 0.05, e + 3.1, 0.4, 0.26, { tint: PLUM, tile: 0.2, row: 0.17 });
  spike(k, x, z, e + 3.05, 1);
};

const queen = (k: Kit) => {
  const a: V2 = [-16.2, -293.9], b: V2 = [-16.2, -298.8], f = Frame.between(k, a, b, 0), m = f.len / 2, y = 3.75, e = 6.7, O = 0.55, F = f.at(m, 0, O), w = 2.45, c = 1.5;
  const plan: V2[] = [[-w, -0.9], [-c, 0], [c, 0], [w, -0.9]].map(([u, d]) => { const p = F.world(u, 0, d); return [p[0], p[2]]; }), all: V2[] = [...plan, ...[[w, -4.4], [-w, -4.4]].map(([u, d]): V2 => { const p = F.world(u, 0, d); return [p[0], p[2]]; })];
  k.sweep("cast", all, [[-0.5, y - 0.75, 0.5], [-0.42, y - 0.5], [-0.1, y - 0.2], [0.05, y], [0.05, y + 0.18], [0, y + 0.24]], TAN, true);
  k.sweep(PLASTER, all, [[0, y + 0.2], [0, e]], WHITE, true);
  k.sweep("cast", all, [[0, e - 0.2, 0.6], [0.1, e - 0.12], [0.2, e], [0.22, e + 0.12], [0, e + 0.14]], TAN, true);
  if (k.fine) for (let i = 0; i < 9; i++) f.at(m - 2 + i * 0.5, y - 0.12, 0).side("cast", [[0, -0.55], [0.1, -0.55], [0.36, -0.22], [0.5, 0], [0, 0]], -0.12, 0.12, TAN);
  const sides = [0, 2].map((i) => Frame.between(k, plan[i], plan[i + 1], 0));
  for (const s of sides) if (k.fine) { for (const u of [0.1, s.len - 0.1]) s.box("cast", u - 0.1, u + 0.1, y + 0.2, e - 0.2, -0.02, 0.07, TAN); light(s, s.len / 2, y + 1.0, 0.2, y + 1.6, 0.25, { trim: 0.1, c: TEAL, bars: [0.5] }); for (const v of [y + 0.35, y + 2.2]) band(s, "cast", [[s.len / 2, v], [s.len / 2 + 0.3, v + 0.24], [s.len / 2, v + 0.48], [s.len / 2 - 0.3, v + 0.24]], 0.07, 0, 0.05, TAN, true, 0); }
  F.slab(PLASTER, [[-1.05, y + 0.2], [1.05, y + 0.2], [1.05, e + 0.35], [0, e + 1.7], [-1.05, e + 0.35]], -0.4, 0.05, WARM);
  if (k.fine) {
    const p = door(0, y + 0.4, e - 0.5, 0.68, 1.55, 8);
    light(F, 0, y + 0.4, 0.68, e - 0.5, 1.55, { trim: 0.1, w: 0.07, kind: 1, mull: 1, c: TEAL, frame: OXIDE, out: 0.06 });
    band(F, "cast", [...p.slice(1), p[0]].map(([u, v]): V2 => [u * 1.18, v + (v > e ? 0.1 : 0)]), 0.2, 0.02, 0.2, TAN, false);
    for (const s of [-1, 1]) { const q = F.world(s * 1.2, 0, 0.1); k.lathe("cast", q[0], q[2], [[0.12, y - 0.4], [0.2, y], [0.13, y + 0.1], [0.12, e - 0.5], [0.19, e - 0.3], [0.19, e - 0.15]], TAN, { seg: 12 }); }
  }
  const at = (u: number, v: number, d: number) => F.world(u, v, d), o = { tint: GREY, tile: 0.2, row: 0.17 };
  k.pitch(at(1.25, e + 0.2, 0.25), at(1.25, e + 0.2, -2), at(0, e + 1.95, -2), at(0, e + 1.95, 0.25), o); k.pitch(at(-1.25, e + 0.2, -2), at(-1.25, e + 0.2, 0.25), at(0, e + 1.95, 0.25), at(0, e + 1.95, -2), o);
  const top = e + 5, r: V2[] = [[-0.55, -2.1], [0.55, -2.1]], eave: V2[] = [[-w - 0.2, -1], [-c - 0.1, 0.22], [c + 0.1, 0.22], [w + 0.2, -1], [w + 0.2, -4.6], [-w - 0.2, -4.6]], ends = [0, 0, 1, 1, 1, 0];
  eave.forEach((p, i) => { const j = (i + 1) % 6, q = eave[j]; k.pitch(at(p[0], e + 0.1, p[1]), at(q[0], e + 0.1, q[1]), at(r[ends[j]][0], top, r[ends[j]][1]), at(r[ends[i]][0], top, r[ends[i]][1]), { ...o, bell: 0.14 }); });
  for (const p of r) { const q = at(p[0], top, p[1]); spike(k, q[0], q[2], top, 0.9); }
  const g = f.at(m, FLOOR, 0.02), gate = door(0, 0.02, 1.55, 1.0, 1.05, 7);
  hole(g, gate, 0.02);
  if (k.fine) { voussoirs(g, [...gate.slice(1), gate[0]], 0.36, TAN, 0.16); band(g, "cast", arch(0, 1.55, 1.36, 1.42, 7), 0.12, 0, 0.26, dim(TAN, 0.9), false); for (const s of [-1, 1]) lantern(g, s * 1.75, 1.9, 1.2, 0.34); }
};

const garret = (k: Kit) => {
  const s = rect(-15.9, -292.4, 1.85), y = 4.6, e = 6.5;
  k.sweep("stone", s, [[-0.3, y - 0.3, 0.6], [0, y], [0, e]], SAND, true);
  if (k.fine) for (let i = 0; i < 4; i++) { const f = Frame.between(k, s[i], s[(i + 1) % 4], 0); joists(f.at(0, y, -0.32, f.len), 0, 0.3, TAN, 0.6, 0.34); hole(f, [[1.6, 5.35], [2.1, 5.35], [2.1, 6.05], [1.6, 6.05]], 0.012); band(f, "stone", [[1.6, 5.35], [2.1, 5.35], [2.1, 6.05], [1.6, 6.05]], 0.13, 0, 0.05, SAND); }
  k.sweep("cast", s, [[0, e - 0.1, 0.6], [0.12, e], [0.12, e + 0.1], [0, e + 0.12]], TAN, true);
  hip(k, -15.9, -292.4, 2.2, 2.2, e + 0.04, e + 1.95, 0.02, 0.25, { tint: GREY, tile: 0.2, row: 0.17 });
  spike(k, -15.9, -292.4, e + 1.9, 0.7);
  const f = Frame.between(k, [-17.2, -285.4], [-17.4, -290.9], FLOOR);
  for (const u of [1.4, 4.0]) { const p = door(u, 0.02, 1.2, 1.05, 1.0, 7); hole(f, p, 0.015); if (k.fine) voussoirs(f, [...p.slice(1), p[0]], 0.38, TAN, 0.14); }
};

const toad = (k: Kit) => {
  const f = Frame.between(k, [24.1, -319.2], [20.4, -313.3], 0), L = f.len;
  gable(f, 0.7, L - 0.7, 6, 4.5, 3, { m: BRICK, c: BRICKS, b: OXIDE, plain: true, tint: BROWN, light: 0.42, over: 0.5, out: 0.45 });
  const B = f.at(0, 0, 0.45);
  B.box(BRICK, 0.7, L - 0.7, -1, 4.5, -0.6, 0, BRICKS, { skip: "bd" });
  if (k.fine) {
    quoin(B, 0.7, 1, 0.9, 4.4); quoin(B, L - 0.7, -1, 0.9, 4.4);
    light(B, L / 2, 1.55, 1.25, 3.7, 0.001, { trim: 0.18, w: 0.06, mull: 4, bars: [0.33, 0.67], c: TAN, frame: TAN });
    B.box("cast", L / 2 - 1.6, L / 2 + 1.6, 3.95, 4.12, -0.02, 0.24, TAN, { worn: 0.02 });
  }
  const [x, z] = TURRETS.round;
  k.lathe(BRICK, x, z, [[1.8, -1], [1.75, 0.9], [1.75, 8.3]], BRICKS, { seg: 24 });
  k.lathe("cast", x, z, [[1.75, 7.9], [1.86, 8], [1.92, 8.22], [2, 8.32], [1.9, 8.4]], TAN, { seg: 24 });
  for (const y of [3.1, 6.4]) k.lathe("cast", x, z, [[1.75, y], [1.84, y + 0.05], [1.84, y + 0.17], [1.75, y + 0.22]], TAN, { seg: 24 });
  k.cone(x, z, bell(2.15, 8.32, 0.05, 11.4, 0.05), { tint: BROWN, tile: 0.22, row: 0.18, seg: 28 });
  spike(k, x, z, 11.35, 0.9);
  if (k.fine) for (const g of frames(k, x, z, 1.76, 8, 0)) light(g, 0, 6.8, 0.2, 7.4, 0.2, { trim: 0.1, bars: [0.5], c: TAN, frame: DARK });
  const e = Frame.between(k, [16.4, -305.2], [13.6, -300.1], 0);
  gable(e, 0.6, e.len - 0.6, 5.5, 5.0, 2.6, { m: BRICK, c: BRICKS, b: OXIDE, plain: true, tint: BROWN, light: 0.36, over: 0.42, out: 0.2 });
  for (const [a, b, y, r, m, c] of [[25.6, -316.6, 9.2, 0.42, "stone", ROCK], [23.2, -313.6, 10.2, 0.34, BRICK, BRICKS], [24.2, -313.1, 10.2, 0.34, BRICK, BRICKS], [20.2, -304.2, 11.2, 0.36, BRICK, BRICKS], [17.2, -300.6, 9.7, 0.44, "cast", TAN], [28.6, -312.2, 8.7, 0.4, BRICK, BRICKS], [32.6, -311.4, 8.4, 0.4, "stone", ROCK]] as [number, number, number, number, "stone", Rgb][]) chimney(k, a, b, 4, y, r, m, c, 2, 0.05);
  const back = [[27.2, -309.5], [24.6, -305.0], [20.6, -299.2]] as V2[];
  k.sweep("stone", back.slice().reverse(), [[0, 4], [0, 7.5], [-0.4, 7.5], [-0.4, 4]], ROCK); k.sweep("stone", back, [[0, 4], [0, 7.5]], ROCK, false, false);
  for (let i = 0; i < 2; i++) { const g = Frame.between(k, back[i], back[i + 1], 7.5), n = 5; for (let j = 0; j < n; j++) g.box("stone", (j + 0.2) * (g.len / n), (j + 0.8) * (g.len / n), 0, 0.6, 0, 0.4, ROCK, { skip: "d" }); }
};

const wendy = (k: Kit) => {
  const f = Frame.between(k, [10.8, -301.8], [8.5, -298], 0), F = f.at(0, 0, 0.32);
  gable(F, -0.12, f.len + 0.12, 6, 5.2, 3, { c: WHITE, b: DARK, tint: PLUM, light: 0.34 });
  for (const [a, b, y] of [[13.6, -297.2, 10], [14.2, -284.2, 9.2], [12.4, -270.4, 9]]) chimney(k, a, b, 4, y, 0.42, "stone", ROCK, 2, 0.22);
};

const hat = (k: Kit) => {
  const o = { tint: THATCH, mark: 5, tile: 4, row: 0.3, bell: 0.2, over: 0.6 }, f = Frame.between(k, [40.2, -326.4], [33.5, -322.8], 0), g = Frame.between(k, [45.9, -316.7], [44.5, -322.8], 0);
  timber(f.at(0, 0, 0.25), { u0: 0, u1: f.len, v0: 2.5, v1: 3.7, c: WHITE, b: BEAM, every: 1.25, glaze: 3 });
  joists(f, 2.5, 0.25, BEAM);
  hipped(f, -0.2, f.len + 0.3, 7, 3.5, 3.5, o);
  hipped(g, 0, g.len + 0.6, 6, 3.4, 3, o);
  const s = Frame.between(k, [32.5, -322.3], [32.3, -317.3], 0);
  hipped(s, 0, s.len + 0.8, 8, 3.45, 3.2, o);
  const d = f.at(f.len * 0.5, 0, 0.3);
  gable(d, -1.5, 1.5, 3.6, 3.7, 2.1, { ...o, bell: 0.1, over: 0.4, c: WHITE, b: BEAM, light: 0.32 });
  d.flat(PLASTER, [[-1.5, 2.6], [1.5, 2.6], [1.5, 3.7], [-1.5, 3.7]], [], 0, WHITE);
  chimney(k, 38.4, -320.6, 4, 9, 0.46, "stone", ROCK, 2, 0.4);
};

const alpine = (k: Kit) => {
  const o = { tint: BROWN, c: CREAM, b: BEAM, light: 0.4 }, a = Frame.between(k, [-12.8, -301.1], [-15.5, -305.3], 0), b = Frame.between(k, [-22.3, -309], [-24.1, -312.3], 0), c = Frame.between(k, [-28.4, -320.2], [-27.7, -324], 0);
  gable(a.at(0, 0, 0.32), -0.12, a.len + 0.12, 6, 5, 2.9, o);
  gable(b.at(0, 0, 0.32), -0.12, b.len + 0.12, 5, 5, 2.6, o);
  gable(c.at(0, 0, 0.32), -0.4, c.len + 0.3, 6, 5, 2.9, o);
  for (const [p, q] of [[[-35.7, -328], [-38.6, -325.8]], [[-51.5, -330.8], [-54.9, -332.2]], [[-60.8, -332.4], [-66.8, -332.4]], [[59.9, -291.7], [53.8, -295.7]], [[44.6, -310.4], [47.7, -315.7]]] as V2[][]) { const f = Frame.between(k, p, q, 0); gable(f.at(0, 0, 0.32), -0.1, f.len + 0.1, 5.5, p[0] > 0 ? 4.6 : 4.4, Math.min(3.2, f.len * 0.72), o); }
  const [x, z] = TURRETS.stair;
  k.lathe("stone", x, z, [[2.55, -1], [2.42, 1.1], [2.38, 1.2], [2.38, 4.6]], SAND, { seg: 28 });
  k.lathe("cast", x, z, [[2.38, 4.2], [2.5, 4.35], [2.62, 4.6], [2.62, 4.75], [2.4, 4.8]], TAN, { seg: 28 });
  k.cone(x, z, bell(2.85, 4.7, 0.05, 9.1, 0.1), { tint: BROWN, tile: 0.24, row: 0.19, seg: 30 });
  spike(k, x, z, 9.05, 1);
  if (k.fine) frames(k, x, z, 2.4, 6, FLOOR).forEach((f, i) => { if (i % 2) light(f, 0, 1.3, 0.34, 2.3, 0.34, { trim: 0.14, mull: 1, bars: [0.5], c: TAN, frame: DARK }); });
  const [u, v] = TURRETS.alice, s = rect(u, v, 2);
  k.sweep(PLASTER, s, [[0, 3], [0, 6]], WARM, true); k.lathe(PLASTER, u, v, [[1.5, 5.6], [1.5, 7.6]], CREAM, { seg: 20 });
  hip(k, u, v, 2.3, 2.3, 5.9, 7, 2.4, 0.1, { tint: BROWN, tile: 0.24, row: 0.2 });
  k.cone(u, v, bell(1.9, 7.5, 0.05, 10.3, 0.1), { tint: BROWN, tile: 0.22, row: 0.18, seg: 24 });
  spike(k, u, v, 10.25, 0.9);
  if (k.fine) for (const f of frames(k, u, v, 1.51, 8, 0)) light(f, 0, 6.75, 0.2, 7.15, 0.15, { trim: 0.08, bars: [0.5], c: TAN, frame: DARK });
  for (const [p, q, y] of [[48.9, -291.2, 9.4], [-25.4, -305.6, 9.4], [-31.8, -323.6, 9.4], [-44.6, -320.6, 9], [-57.2, -326.6, 9]]) chimney(k, p, q, 4, y, 0.42, "stone", ROCK, 2, 0.28);
};

export const fronts = (k: Kit) => { for (const part of [clock, pan, tower, queen, garret, toad, wendy, hat, alpine]) part(k); };
