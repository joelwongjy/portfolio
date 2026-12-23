import { FLOOR } from "../../core/castle-plan";
import { along, arch, blend, dim, door, Frame, type Kit, rgb, type V2, type V3 } from "./kit";
import { BASE, DECK, DUSK, GOLD, IRON, OAK, OCHRE, PALE, PLANK, STONE, TRIM, WALLS } from "./plan";
import { arrow, band, crested, dome, grow, hang, hole, lantern, loopSlit, merlons, plaque, timberDoor } from "./trim";

export const GATE = { z: -240.35, x0: -3.02, x1: 3.06, cx: -0.1, r: 1.72, spring: 2.4 };
export const HALL = { x0: -1.92, x1: 1.72, south: -241.35, north: -249.43, spring: 2.75, crown: 4.72 };
export const face = (k: Kit, z: number) => new Frame(k, [0, 0, z], 1, 0);
export const back = (k: Kit, z: number) => new Frame(k, [0, 0, z], -1, 0);
export const east = (k: Kit, x: number) => new Frame(k, [x, 0, 0], 0, -1);
export const west = (k: Kit, x: number) => new Frame(k, [x, 0, 0], 0, 1);

export const stones = (f: Frame, p: V2[], o: { wide: number; short: number; w: number; n: number; low: number; tones: [typeof TRIM, typeof TRIM]; back?: number; jamb?: number }) => {
  const { wide, short, w, n, low, tones, back: b = -0.3, jamb = 0.42 } = o, k = f.k, a = p.slice(2), step = Math.max(1, Math.round((a.length - 1) / n));
  for (let i = 0, j = 0; i < a.length - 1; i += step, j++) {
    const part = a.slice(i, i + step + 1), all = grow(a, j % 2 ? short : wide, false).slice(i, i + step + 1);
    f.slab("paint", [...part, ...all.reverse()].reverse(), k.fine ? b : 0, w + (k.fine ? k.rnd() * 0.014 : 0), dim(blend(tones[0], tones[1], k.rnd()), 0.88 + k.rnd() * 0.2));
  }
  const rows = Math.max(1, Math.round((a[0][1] - low) / jamb));
  for (const s of [0, 1]) for (let i = 0; i < rows; i++) {
    const [y0, y1] = [low + ((a[0][1] - low) * i) / rows, low + ((a[0][1] - low) * (i + 1)) / rows], x = s ? a[a.length - 1][0] : a[0][0], q = (i + s) % 2 ? short : wide;
    f.box("paint", s ? x - q : x, s ? x : x + q, y0 + 0.004, y1 - 0.004, k.fine ? b : 0, w + (k.fine ? k.rnd() * 0.012 : 0), dim(blend(tones[0], tones[1], k.rnd()), 0.86 + k.rnd() * 0.2), { worn: 0.012 });
  }
};

type Wall = { top?: number; plaques?: number[]; slits?: [number, number][]; batter?: number; low?: number };
export const wall = (k: Kit, path: V2[], y: number, o: Wall = {}) => {
  const { top = 0.98, batter = 0.1, low = BASE } = o;
  k.sweep("stone", path, [[batter, low], [0, low + 2.7], [0, y - 1.15], [0, y - 0.35, 0.7], [0, y, 0.35]], STONE, false, false);
  k.sweep("paint", path, [[0, y - 0.02, 0.6], [0.05, y], [0.05, y + 0.1], [0.12, y + 0.16], [0.13, y + 0.3], [0.02, y + 0.38]], TRIM, false, false);
  k.sweep("stone", path, [[0.02, y + 0.36, 0.8], [0.02, y + top - 0.34], [-0.2, y + top - 0.34], [-0.2, y + 0.2, 0.7]], STONE, false, false);
  path.slice(1).forEach((q, i) => { const p = path[i], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.88)); merlons(along(k, p, q, n, y + top - 0.34, 0.02), { h: 0.28, wide: 0.6, d: 0.2, cap: PALE }); });
  const f = Frame.between(k, path[0], path[1]);
  for (const u of o.plaques ?? []) plaque(f, f.len * u, y - 0.72, 0.72);
  for (const [u, v] of o.slits ?? []) loopSlit(f, v, 0.85, 0.02, f.len * u);
};

export const gate = (k: Kit) => {
  const { z, x0, x1, cx, r, spring } = GATE, f = face(k, z), n = k.fine ? 20 : 6, p = door(cx, FLOOR - 0.03, spring, r, r, n);
  const slots: V2[][] = [[-1.99, -1.71], [1.65, 1.93]].map(([a, b]) => [[a, 3.82], [b, 3.82], [b, 7.08], [a, 7.08]]);
  const cut = 5.55, foot = slots.map((s) => s.map(([x, y]): V2 => [x, Math.min(y, cut)]));
  f.flat("stone", [[x0, BASE], [x1, BASE], [x1, cut], foot[1][2], foot[1][1], foot[1][0], foot[1][3], foot[0][2], foot[0][1], foot[0][0], foot[0][3], [x0, cut]], [p], 0, STONE);
  for (const [a, b] of [[x0, slots[0][0][0]], [slots[0][1][0], slots[1][0][0]], [slots[1][1][0], x1]]) { f.flat("stone", [[a, cut], [b, cut], [b, 6.76], [a, 6.76]], [], 0, STONE, (_, v) => (v > 6 ? 0.3 : 1)); f.flat("stone", [[a, 6.76], [b, 6.76], [b, 7.14], [a, 7.14]], [], 0, STONE); }
  for (const s of slots) { f.rim("stone", s, -0.42, 0, STONE, { inward: true, a: 0.3 }); hole(f, s, -0.42); }
  for (const [w, a, b] of [[west(k, x0), -243.2, z], [east(k, x1), -z, 243.2]] as const) { w.flat("stone", [[a, BASE], [b, BASE], [b, 7.14], [a, 7.14]], [], 0, STONE); w.box("paint", a, b, 6.76, 7.08, -0.01, 0.07, TRIM, { worn: 0.02 }); merlons([w.at(a + (b - a) * 0.3, 7.14, 0, 1.1), w.at(a + (b - a) * 0.78, 7.14, 0, 1.1)], { h: 0.42, wide: 0.72, d: 0.24, cap: PALE }); }
  f.rim("stone", [...p.slice(1), p[0]], -1, -0.27, STONE, { closed: false, inward: true, a: 0.75 });
  stones(f, p, { wide: 0.5, short: 0.34, w: 0.055, n: 20, low: FLOOR, tones: [OCHRE, blend(OCHRE, TRIM, 0.6)], back: -0.28 });

  for (const [a, b] of [[x0, -2.0], [-1.7, 1.64], [1.94, x1]]) f.at(0, 0, 0).box("paint", a, b, 6.76, 7.08, -0.01, 0.075, TRIM, { worn: 0.025 });
  f.box("stone", x0, x1, 6.9, 7.14, -0.3, -0.29, STONE, { skip: "lr" });
  k.poly("stone", [f.world(x0, 7.14, 0), f.world(x1, 7.14, 0), f.world(x1, 7.14, -0.3), f.world(x0, 7.14, -0.3)], STONE);
  merlons([f.at(-1.36, 7.14, 0, 0.6), f.at(1.29, 7.14, 0, 0.6)], { h: 0.42, wide: 0.9, d: 0.28, cap: PALE });

  const b0 = -0.93, b1 = 0.87, B = f.at(0, 0, 0.33);
  f.box("stone", b0, b1, 6.0, 7.34, 0, 0.33, STONE, { skip: "bt", worn: 0.02 });
  for (const [a, b, t] of [[b0, -0.42, 7.6], [0.36, b1, 7.6], [-0.42, 0.36, 7.34]]) { if (t > 7.4) f.box("stone", a, b, 7.32, t, -0.28, 0.33, STONE, { skip: "d", worn: 0.015 }); f.box("paint", a - 0.03, b + 0.03, t, t + 0.075, -0.3, 0.37, PALE, { skip: "", worn: 0.016 }); }
  f.box("paint", b0, b1, 5.95, 6.03, 0, 0.34, TRIM, { skip: "b", worn: 0.01 });
  for (const u of [b0 + 0.14, b1 - 0.14]) for (const [y0, y1, d] of [[5.74, 5.96, 0.32], [5.56, 5.75, 0.23], [5.4, 5.57, 0.13]]) f.box("paint", u - 0.13, u + 0.13, y0, y1, 0, d, dim(TRIM, 0.96 + k.rnd() * 0.08), { worn: 0.02 });
  arrow(B, 6.45, 0.66, 0.006, -0.03);
  const c = -0.05;
  f.slab("paint", [[c - 0.35, 5.14], [c + 0.35, 5.14], [c + 0.35, 5.9], [c - 0.35, 5.9]], -0.02, 0.05, blend(PALE, TRIM, 0.35));
  band(f, "paint", [[c - 0.3, 5.19], [c + 0.3, 5.19], [c + 0.3, 5.85], [c - 0.3, 5.85]], 0.045, 0.04, 0.085, TRIM, true, 0.04);
  crested(f, c, 5.52, 0.62, 0.05);
  band(f, "paint", arch(-0.03, 5.7, 0.63, 0.2, 8), 0.075, 0, 0.13, TRIM, false);

  for (const [x, s] of [[-2.55, -1], [2.58, 1]]) {
    const q: V2 = [x, z - 0.05];
    k.lathe("paint", ...q, [[0.06, 5.36], [0.12, 5.42], [0.14, 5.55], [0.26, 5.6], [0.28, 5.76], [0.41, 5.82], [0.43, 5.97], [0.57, 6.04], [0.6, 6.12], [0.56, 6.19]], TRIM, { seg: 20 });
    k.lathe("stone", ...q, [[0.55, 6.17], [0.55, 7.56], [0, 7.56]], STONE, { seg: 20 });
    k.lathe("paint", ...q, [[0.55, 7.52], [0.6, 7.55], [0.6, 7.62], [0.56, 7.66], [0, 7.67]], PALE, { seg: 20 });
    arrow(Frame.out(k, ...q, 0.556, Math.PI / 2 - s * 0.1), 6.5, 0.7);
    k.tube("wood", [[x > 0 ? 1.78 : -1.86, 3.96, z - 0.4], [s * 2.22, 4.02, -238.86]], 0.1, OAK, 4);
    const tip: V3 = [s * 2.22, 4.02, -238.98];
    k.tube("paint", [[tip[0], tip[1] + 0.12, tip[2]], [tip[0], tip[1] - 0.13, tip[2]]], 0.022, IRON, 6);
    if (k.fine) for (const dz of [0.05, 0.5, 1]) k.lathe("paint", s * (2.22 - dz * 0.22), tip[2] - dz, [[0.105, 3.9], [0.115, 3.92], [0.115, 3.96], [0.105, 3.98]], IRON, { seg: 10 });
    hang(k, [s * 2.22 + s * 0.02, 3.92, -238.86], 0.92);
  }

  const g = f.at(0, 0, -0.5), half = (y: number) => Math.sqrt(Math.max(0, r * r - Math.max(0, y - spring) ** 2)) + 0.04, low = 3.42;
  const gx = Array.from({ length: 11 }, (_, i) => cx + ((i - 5) / 5) * 1.62);
  for (const x of gx) {
    const t = spring + Math.sqrt(Math.max(0, r * r - (x - cx) ** 2)) + 0.05;
    if (t < low - 0.1) continue;
    const y0 = Math.min(low, t - 0.12);
    g.box("wood", x - 0.045, x + 0.045, y0, t, -0.05, 0.05, dim(rgb(186, 144, 92), 0.85 + k.rnd() * 0.3), { skip: "", worn: 0.008 });
    const q = [g.world(x - 0.05, y0, 0.05), g.world(x + 0.05, y0, 0.05), g.world(x + 0.05, y0, -0.05), g.world(x - 0.05, y0, -0.05)], tip = g.world(x, y0 - 0.24, 0);
    q.forEach((a, i) => k.poly("gold", [a, tip, q[(i + 1) % 4]], dim(GOLD, 0.9)));
  }
  for (const y of [3.55, 3.82]) { const h = half(y); g.box("wood", cx - h, cx + h, y - 0.045, y + 0.045, -0.075, 0.075, dim(rgb(186, 144, 92), 0.85), { skip: "", worn: 0.008 }); if (k.fine) for (const x of gx) if (Math.abs(x - cx) < h - 0.05) { dome(g, "gold", x, y, 0.075, 0.024, 0.018, GOLD, 6); } }

  k.lid("paint", [[x0, z - 0.3], [x1, z - 0.3], [x1, -243.4], [x0, -243.4]], 6.95, DECK);
};

export const flanks = (k: Kit) => {
  wall(k, WALLS[0].p, 5.62, { plaques: [0.3, 0.72] });
  wall(k, WALLS[1].p, 5.7, { plaques: [0.22, 0.68] });
  wall(k, [[-5.2, -242.72], [-2.95, -242.72]], 5.62);
  wall(k, [[3.0, -242.72], [5.1, -242.72]], 5.7);
  wall(k, [[11.35, -245.9], [12.0, -249.6]], 4.95, { slits: [[0.5, 2.6]] });
  wall(k, WALLS[2].p, 5.35, { slits: [[0.5, 3]] });
  wall(k, WALLS[3].p, 5.35, { slits: [[0.45, 2.8]] });
};

export const passage = (k: Kit) => {
  const { x0, x1, south, north, spring, crown } = HALL, cx = (x0 + x1) / 2, half = (x1 - x0) / 2, p = door(cx, FLOOR, spring, half, crown - spring, k.fine ? 9 : 4), f = face(k, south), len = south - north;
  f.rim("stone", [...p.slice(1), p[0]], -len, 0, DUSK, { closed: false, inward: true });
  const outer = door(GATE.cx, FLOOR - 0.03, GATE.spring, GATE.r, GATE.r, k.fine ? 20 : 6);
  back(k, south).flat("stone", [[-x1 - 0.3, FLOOR - 0.1], [-x0 + 0.3, FLOOR - 0.1], [-x0 + 0.3, crown + 0.3], [-x1 - 0.3, crown + 0.3]], [outer.map(([x, y]): V2 => [-x, y])], 0, DUSK);
  k.lid("stone", [[-5.86, -249.35], [5.46, -249.35], [5.46, -252.62], [-5.86, -252.62]], FLOOR, [0.92, 0.88, 0.84]);
  k.lid("stone", [[x0 - 0.1, GATE.z + 0.02], [x1 + 0.1, GATE.z + 0.02], [x1 + 0.1, -249.4], [x0 - 0.1, -249.4]], FLOOR, [0.92, 0.88, 0.84]);

  const bays = [south - 0.16, south - 2.72, south - 5.36, north + 0.2];
  for (const z of bays) {
    const g = face(k, z), a = arch(cx, spring, half + 0.01, crown - spring + 0.01, k.fine ? 9 : 4);
    if (!k.fine) continue;
    for (let i = 0; i < a.length - 1; i++) {
      const inn = grow(a, -0.13, false);
      for (const [w, flip] of [[0.1, false], [-0.1, true]] as const) { const q: V3[] = [[...a[i], w], [...a[i + 1], w], [...inn[i + 1], w], [...inn[i], w]]; g.face("paint", flip ? q.reverse() : q, TRIM, { n: [0, 0, Math.sign(w)] }); }
      g.face("paint", [[...inn[i], 0.1], [...inn[i + 1], 0.1], [...inn[i + 1], -0.1], [...inn[i], -0.1]], dim(TRIM, 0.95));
    }
    for (const [x, s] of [[x0, 1], [x1, -1]]) k.lathe("paint", x + s * 0.03, z, [[0.012, 1.95], [0.05, 2.0], [0.06, 2.1], [0.04, 2.16], [0.1, 2.5], [0.13, 2.56], [0.2, 2.66], [0.2, 2.78], [0.12, 2.8]], TRIM, { seg: 12 });
  }
  if (k.fine) for (let b = 0; b < 3; b++) for (const s of [0, 1]) {
    const pts = Array.from({ length: 15 }, (_, i): V3 => { const t = i / 14, a = t * Math.PI, x = cx - Math.cos(a) * (half - 0.03), y = spring + Math.sin(a) * (crown - spring - 0.04), q = s ? 1 - t : t; return [x, y, bays[b] - 0.08 + (bays[b + 1] - bays[b] + 0.16) * q]; });
    k.tube("paint", pts, 0.05, TRIM, 6);
  }
  if (k.fine) for (let b = 0; b < 3; b++) k.lathe("gold", cx, (bays[b] + bays[b + 1]) / 2, [[0.01, crown - 0.2], [0.09, crown - 0.16], [0.14, crown - 0.08], [0.14, crown]], dim(GOLD, 0.8), { seg: 10 });

  for (const [w, u] of [[east(k, x0), -(south - 1.45)], [west(k, x1), south - 1.45], [east(k, x0), -(south - 4.05)], [west(k, x1), south - 6.7]] as const) {
    const d = w.at(u, FLOOR, 0);
    band(d, "stone", [[0.56, 0.02], [0.56, 1.95], [-0.56, 1.95], [-0.56, 0.02]], 0.26, -0.02, 0.09, [1.12, 1.08, 1.02], false);
    d.box("paint", -0.56, 0.56, 0, 1.95, -0.02, 0.012, [0.012, 0.011, 0.01]);
    timberDoor(d, 0, 0.53, 1.74, 0.18, 0.045, u % 2 > 1 ? PLANK : OAK);
  }
  const L = [[east(k, x0), -(south - 2.72)], [west(k, x1), south - 2.72], [east(k, x0), -(south - 5.36)], [west(k, x1), south - 5.36]] as const;
  for (const [w, u] of L) lantern(w, u + 0.42, 2.42, 0.85, 0.24);
  hang(k, [cx, crown - 0.35, (bays[1] + bays[2]) / 2], 1.35);
  if (k.fine) k.tube("paint", [[cx, crown - 0.1, (bays[1] + bays[2]) / 2], [cx, crown - 0.36, (bays[1] + bays[2]) / 2]], 0.012, IRON, 5);

};
