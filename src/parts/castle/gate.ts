import { FLOOR } from "../../core/castle-plan";
import { along, arch, blend, dim, door, Frame, type Kit, rect, rgb, type V2, type V3 } from "./kit";
import { BASE, DUSK, GOLD, hip, IRON, IVORY, LIME, OAK, oct, PALE, PLANK, RIDGE, RUSSET, STONE, TRIM, WALLS } from "./plan";
import { band, crested, dome, finial, grow, hang, lantern, light, loopSlit, merlons, plaque, timberDoor } from "./trim";

const CLAY = rgb(178, 92, 62);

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
  const { z, x0, x1, cx, r, spring } = GATE, f = face(k, z), n = k.fine ? 20 : 6, p = door(cx, FLOOR - 0.03, spring, r, r, n), TOP = 5.9;
  f.flat("stone", [[x0, BASE], [x1, BASE], [x1, TOP], [x0, TOP]], [p], 0, STONE, (_, v) => (v > 5.8 ? 0.4 : 1));
  for (const [w, a, b] of [[west(k, x0), -243.4, z], [east(k, x1), -z, 243.4]] as const) w.flat("stone", [[a, BASE], [b, BASE], [b, TOP], [a, TOP]], [], 0, STONE);
  f.rim("stone", [...p.slice(1), p[0]], -1, -0.27, STONE, { closed: false, inward: true, a: 0.75 });
  // the arch: honey and ivory blocks turn about, inside a plain moulding
  stones(f, p, { wide: 0.5, short: 0.5, w: 0.055, n: 22, low: FLOOR, tones: [IVORY, blend(IVORY, TRIM, 0.4)], back: -0.28 });
  if (k.fine) { const a = p.slice(2), out = grow(a, 0.5, false), inn = grow(a, 0.002, false), step = Math.max(1, Math.round((a.length - 1) / 22)); for (let i = 0, j = 0; i < a.length - 1; i += step, j++) if (j % 2) f.slab("paint", [...inn.slice(i, i + step + 1), ...out.slice(i, i + step + 1).reverse()].reverse(), 0, 0.074, dim(CLAY, 0.9 + k.rnd() * 0.2)); }
  band(f, "paint", grow(p.slice(2), 0.52, false), 0.12, 0, 0.15, TRIM, false);

  // eight-sided piers hold the corners and end in stone caps
  for (const x of [x0 + 0.12, x1 - 0.12]) {
    const q: V2 = [x, z + 0.02], o = oct(q, 0.56);
    k.sweep("stone", o, [[0.14, BASE], [0.12, 0.5], [0.12, 1.5], [0, 1.75], [0, 5.3]], STONE, true);
    k.sweep("paint", o, [[0, 1.68], [0.05, 1.72], [0.02, 1.86]], TRIM, true); k.sweep("paint", o, [[0, 3.9], [0.06, 3.96], [0.06, 4.06], [0, 4.14]], TRIM, true);
    k.sweep("paint", o, [[0, 5.22], [0.07, 5.3], [0.07, 5.42], [-0.2, 5.8], [-0.5, 6.05]], PALE, true);
    const s = Math.sign(x), tip: V3 = [s * 2.22, 4.02, -238.98];
    k.tube("wood", [[x > 0 ? 1.78 : -1.86, 3.96, z - 0.4], [s * 2.22, 4.02, -238.86]], 0.1, OAK, 6);
    k.tube("paint", [[tip[0], tip[1] + 0.12, tip[2]], [tip[0], tip[1] - 0.13, tip[2]]], 0.022, IRON, 6);
    if (k.fine) for (const dz of [0.05, 0.5, 1]) k.lathe("paint", s * (2.22 - dz * 0.22), tip[2] - dz, [[0.105, 3.9], [0.115, 3.92], [0.115, 3.96], [0.105, 3.98]], IRON, { seg: 10 });
    hang(k, [s * 2.22 + s * 0.02, 3.92, -238.86], 0.92);
  }
  crested(f, cx, 5.24, 0.78, 0.06);

  // the watch gallery: oak and limewash jettied out over the gate, under a steep hipped roof
  const y0 = 6.1, y1 = 8.0, J = 0.5, deep = -243.75, w0 = x0 - 0.28, w1 = x1 + 0.28, mid = (w0 + w1) / 2, hw = (w1 - w0) / 2, box = rect(mid, (z + J + deep) / 2, hw, (z + J - deep) / 2), dark = dim(OAK, 0.72);
  k.lid("wood", box, TOP, dim(PLANK, 0.6), true);
  k.sweep("wood", box, [[-0.02, TOP - 0.02], [0.05, TOP], [0.05, y0 + 0.02], [0, y0 + 0.05]], dark, true);
  k.sweep("paint", box, [[0, y0], [0, y1, 0.6]], LIME, true);
  if (k.fine) for (let i = 0; i < 9; i++) f.at(w0 + 0.3 + (i * (w1 - w0 - 0.6)) / 8, TOP, 0).side("wood", [[0, -0.52], [0.07, -0.52], [J - 0.08, -0.1], [J, 0], [0, 0]], -0.075, 0.075, dim(OAK, 0.66 + k.rnd() * 0.2));
  box.forEach((q, i) => {
    if (i === 2) return;
    const g = Frame.between(k, q, box[(i + 1) % 4]), m = i ? 4 : 7, w = g.len / m;
    for (let j = 0; j < m; j++) {
      const open = i ? j === 1 : j % 2 === 1, a = j * w, c = a + w / 2;
      if (open) light(g, c, y0 + 0.62, w * 0.34, y1 - 0.42, 0.001, { trim: 0.05, kind: 1, mull: 1, bars: [0.5], c: OAK, frame: OAK, out: 0.05 });
      else if (k.fine) band(g, "wood", [[c, y0 + 0.5], [c + w * 0.3, y0 + 0.98], [c, y0 + 1.46], [c - w * 0.3, y0 + 0.98]], 0.075, 0, 0.045, dark);
    }
    if (k.fine) for (let j = 0; j <= m; j++) g.box("wood", Math.max(0, j * w - 0.075), Math.min(g.len, j * w + 0.075), y0, y1, -0.02, 0.06, dim(dark, 0.85 + k.rnd() * 0.3), { skip: "btd", worn: 0.012 });
    for (const v of [y0 + 0.02, y0 + 0.42, y1 - 0.2]) g.box("wood", 0, g.len, v, v + 0.13, -0.02, 0.07, dark, { worn: 0.012 });
  });
  k.sweep("wood", box, [[0, y1 - 0.1, 0.5], [0.16, y1 - 0.02, 0.5], [0.32, y1 + 0.06, 0.7]], dark, true);
  for (const l of hip(k, mid, (z + J + deep) / 2, hw + 0.36, (z + J - deep) / 2 + 0.36, y1 + 0.05, 10.9, 3.1, 0.14, { mark: RUSSET, tile: 0.16, row: 0.14 })) k.tube("slate", l, 0.04, RIDGE, 6);
  k.tube("slate", [[mid - 1.55, 10.93, (z + J + deep) / 2], [mid + 1.55, 10.93, (z + J + deep) / 2]], 0.07, RIDGE, 6);
  for (const s of [-1, 1]) finial(k, mid + s * 1.5, 10.9, (z + J + deep) / 2, 1.1, 0.1, 1);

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
  k.lid("stone", [[-5.86, -249.35], [5.46, -249.35], [5.46, -252.62], [-5.86, -252.62]], FLOOR, dim(STONE, 0.94));
  k.lid("stone", [[x0 - 0.1, GATE.z + 0.02], [x1 + 0.1, GATE.z + 0.02], [x1 + 0.1, -249.4], [x0 - 0.1, -249.4]], FLOOR, dim(STONE, 0.94));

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
    band(d, "stone", [[0.56, 0.02], [0.56, 1.95], [-0.56, 1.95], [-0.56, 0.02]], 0.26, -0.02, 0.09, STONE, false);
    d.box("paint", -0.56, 0.56, 0, 1.95, -0.02, 0.012, [0.012, 0.011, 0.01]);
    timberDoor(d, 0, 0.53, 1.74, 0.18, 0.045, u % 2 > 1 ? PLANK : OAK);
  }
  const L = [[east(k, x0), -(south - 2.72)], [west(k, x1), south - 2.72], [east(k, x0), -(south - 5.36)], [west(k, x1), south - 5.36]] as const;
  for (const [w, u] of L) lantern(w, u + 0.42, 2.42, 0.85, 0.24);
  hang(k, [cx, crown - 0.35, (bays[1] + bays[2]) / 2], 1.35);
  if (k.fine) k.tube("paint", [[cx, crown - 0.1, (bays[1] + bays[2]) / 2], [cx, crown - 0.36, (bays[1] + bays[2]) / 2]], 0.012, IRON, 5);

};
