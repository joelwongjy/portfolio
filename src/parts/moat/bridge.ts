import { deck, WATER_LEVEL } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import { noise, Path, range, type Soup, type V } from "./kit";
import { fence } from "./fence";
import { BUFF, coping, face, pier } from "./masonry";
import { BAYS, EAST, MAIN, WEST } from "./plan";

const THICK = 0.4, HIGH = 0.78, FOOT = 0.12;
export const ARCHES = [{ z: -227.3, a: 0.92, h: 0.88 }, { z: -232.85, a: 1.02, h: 1.12 }];
const half = (a: { a: number; h: number }, y: number) => { const t = (y - WATER_LEVEL) / a.h; return t >= 1 ? 0 : a.a * (1 - Math.max(0, t) ** 1.62); };
const soffit = (z: number) => { for (const q of ARCHES) { const e = Math.abs(z - q.z) / q.a; if (e < 1) return WATER_LEVEL + q.h * (1 - e) ** (1 / 1.62); } return WATER_LEVEL - 0.3; };
export const rim = (side: number, z: number) => { const t = (MAIN.south - z) / 13.18; return side > 0 ? 2.39 - 0.4 * t : -2.42 + 0.32 * t; };
export const IRON = { c: "#141414", kind: 0, rough: 0.48, vary: 0.1 };
const TAR = { c: "#221f1e", kind: 1, rough: 0.62, vary: 0.2 };
export const OAK = ["#77695a", "#6b5e50", "#80725f", "#625649"];
export const PLANK = ["#5b483a", "#524035", "#665243", "#4a3b31"];

export const lamp = (k: Soup, x: number, y: number, z: number, top = 2.72) => k.put(x, y, z, 0.3, () => {
  const n = 8;
  k.paint(IRON).turn([[0.13, 0], [0.13, 0.05], [0.085, 0.08], [0.07, 0.16], [0.045, 0.2], [0.038, 0.24], [0.034, top - 0.2], [0.05, top - 0.17], [0.05, top - 0.13], [0.03, top - 0.1], [0.045, top - 0.04], [0.09, top]], [0, 0, 0], 9);
  k.turn([[0.036, 1.5], [0.054, 1.52], [0.054, 1.56], [0.036, 1.58]], [0, 0, 0], 12);
  const bowl = (t: number): P => [0.07 + 0.15 * Math.sin(Math.min(1, t * 1.15) * 1.5), top + t * 0.36];
  k.paint({ c: "#a87434", kind: 2, rough: 0.6, vary: 0 }).turn(range(6, 0.05, 0.92).map((t): P => { const [r, h] = bowl(t); return [r - 0.022, h]; }), [0, 0, 0], 16);
  k.turn([[0.19, top + 0.33], [0.001, top + 0.36]], [0, 0, 0], 16);
  k.paint(IRON);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, [c, s] = [Math.cos(a), Math.sin(a)], at = (r: number, h: number): V => [c * r, h, s * r];
    k.tube([at(...bowl(0)), at(...bowl(0.3)), at(...bowl(0.65)), at(...bowl(1)), at(0.245, top + 0.45), at(0.285, top + 0.5), at(0.29, top + 0.46)], (f) => 0.0125 * (f > 0.75 ? 1 - (f - 0.75) * 2.6 : 1), 4, 7);
  }
  for (const [t, w] of [[0.32, 0.013], [0.66, 0.013], [1, 0.024]]) { const [r, h] = bowl(t); k.turn([[r - 0.004, h - w], [r + 0.012, h - w], [r + 0.012, h + w], [r - 0.004, h + w], [r - 0.004, h - w]], [0, 0, 0], 20); }
  k.turn([[0.001, top - 0.02], [0.08, top], [0.09, top + 0.03]], [0, 0, 0], 12);
});

const chain = (k: Soup, a: V, b: V, size = 0.075) => {
  const n = Math.round(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / (size * 0.74));
  const u = range(6), v = range(3);
  k.paint({ ...IRON, c: "#26211c", rough: 0.6 });
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, y = a[1] + (b[1] - a[1]) * t;
    k.put(a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t, i % 2 ? Math.PI / 2 : 0, () => k.sheet(u, v, (p, q) => {
      const s = p * Math.PI * 2, c = q * Math.PI * 2, r = size * 0.3 + Math.cos(c) * size * 0.115;
      return [Math.cos(s) * r, Math.sin(s) * r + Math.sign(Math.sin(s)) * Math.min(1, Math.abs(Math.sin(s)) * 3) * size * 0.19, Math.sin(c) * size * 0.115];
    }, { ring: true }));
  }
};

export const POLE = 3.42;
export const buildBridge = (k: Soup, w: Soup, wall: Soup, net: Soup) => {
  const solids: { a: P; b: P }[] = [], parapets: { a: P; b: P }[] = [];
  for (const [pts, side] of [[EAST, 1], [WEST, -1]] as const) {
    const path = new Path(pts), off = 0;
    const zAt = (s: number) => path.spot(s)[1];
    const top = (s: number) => deck(zAt(s)) + HIGH;
    const start = path.s[pts.findIndex((p) => p[1] <= -223.3)];
    const base = (s: number) => deck(zAt(s));
    face(wall, path, { off, out: -side, top, low: (s) => deck(zAt(s)) - 0.03, base, size: 0.98, tone: "#ffffff", contact: true });
    face(wall, path, { off: side * THICK, out: side, top, low: (s) => (s < start ? -0.12 : deck(zAt(s)) - FOOT), base, size: 0.98 });
    coping(k, path, { off, wide: side * THICK, top });
    fence(net, w, path, side * (THICK - 0.07), (z) => deck(z) + HIGH + 0.14);
    const [hx, hz] = pts[0], next = pts[1], turn = Math.atan2(next[0] - hx, next[1] - hz);
    pier(wall, k, hx + side * 0.12, hz + 0.18, turn, -0.05, 0.98);
    parapets.push(...pts.slice(1).map((b, i) => ({ a: pts[i], b })));
    solids.push({ a: [hx - 0.4, hz + 0.55], b: [hx + 0.4, hz + 0.55] });

    const front = (z: number) => rim(side, z) + side * (THICK - 0.005), straight = new Path([[front(MAIN.south + 0.15), MAIN.south + 0.15], [front(MAIN.gate - 0.02), MAIN.gate - 0.02]]);
    const zs = (s: number) => MAIN.south + 0.15 - s;
    face(wall, straight, { off: 0, out: side, top: (s) => deck(zs(s)) - FOOT + 0.02, low: (s) => Math.min(soffit(zs(s)), deck(zs(s)) - FOOT), base: (s) => deck(zs(s)), step: 0.055, shift: start, size: 0.98 });
  }
  for (const arch of ARCHES) {
    const span = [rim(-1, arch.z) - THICK - 0.02, rim(1, arch.z) + THICK + 0.02];
    for (const e of [-1, 1]) wall.paint({ c: "#ffffff", vary: 0 }).sheet(range(3, span[0], span[1]), range(16), (x, t) => { const y = WATER_LEVEL - 0.3 + (arch.h + 0.3) * t; return [x, y, arch.z + e * half(arch, y)]; }, { flip: e > 0, uv: (x, t) => [x / 0.98, (t * (arch.h + 0.3)) / 0.98 - 0.5] });
  }
  for (const b of BAYS) {
    const y0 = deck(b.z) - FOOT + 0.02, R = b.r + THICK, inner = b.side > 0 ? 0 : Math.PI;
    const tiers: P[][] = [[[R - 0.1, y0 + 0.03], [R + 0.04, y0 + 0.025], [R + 0.06, y0 - 0.01], [R + 0.05, y0 - 0.05], [R - 0.1, y0 - 0.06]]];
    for (let j = 0; j < 5; j++) { const r = R - 0.04 - j * 0.14, y = y0 - 0.055 - j * 0.132; tiers.push([[r, y], [r + 0.014, y - 0.03], [r, y - 0.092], [r - 0.04, y - 0.126], [j === 4 ? 0.01 : r - 0.22, y - 0.132]]); }
    for (const tier of tiers) k.paint({ c: "#c4b89f", kind: 1, rough: 0.82, vary: 0.08 }).turn(tier.reverse(), [b.x, 0, b.z], 14, inner, inner + Math.PI);
    const y = deck(b.z) + 0.003;
    k.paint({ c: "#87827a", kind: 1 }).turn([[0.93, y], [0.46, y + 0.001], [0.001, y + 0.002]], [b.x, 0, b.z], 14, inner, inner + Math.PI);
    const cx = b.x + b.side * 0.34;
    k.paint({ c: BUFF[1], kind: 1, rough: 0.8 }).turn([[0.36, y - 0.02], [0.36, y + 0.09], [0.34, y + 0.11], [0.25, y + 0.12], [0.25, y + 0.2], [0.235, y + 0.22], [0.001, y + 0.225]], [cx, 0, b.z], 8);
    lamp(w, cx, y + 0.22, b.z, POLE);
  }
  for (const [x, z] of [[2.73, -220.34], [-2.93, -220.21]] as P[]) {
    k.paint({ c: BUFF[1], kind: 1, rough: 0.8 }).turn([[0.42, -0.02], [0.42, 0.13], [0.4, 0.15], [0.28, 0.16], [0.28, 0.28], [0.26, 0.3], [0.001, 0.305]], [x, 0, z], 8);
    lamp(w, x, 0.3, z);
    solids.push({ a: [x - 0.35, z], b: [x + 0.35, z] });
  }

  k.paint({ c: "#4e4a44", ao: 0.6, kind: 1 }).sheet([-1, 1], range(26, MAIN.south, MAIN.gate), (x, z) => [rim(x, z) + x * 0.12, deck(z) - 0.01, z]);
  let z = MAIN.south, row = 0;
  while (z > MAIN.gate + 0.05) {
    const deep = Math.min(0.36 + k.r() * 0.12, z - MAIN.gate), zn = z - deep < MAIN.gate + 0.15 ? MAIN.gate : z - deep;
    const x0 = rim(-1, z) - 0.12, x1 = rim(1, z) + 0.12;
    let x = x0 - (row % 2 ? 0.42 : 0.1) - k.r() * 0.1;
    while (x < x1) {
      const n = x + 0.62 + k.r() * 0.34, a = Math.max(x0, x) + 0.006, b = Math.min(x1, n) - 0.006, [za, zb] = [z - 0.006, zn + 0.006], f = k.r() * 50;
      x = n;
      if (b - a < 0.06) continue;
      const e = 0.014 / (b - a), g = 0.014 / (za - zb);
      k.paint({ c: ["#8a867f", "#7f7c77", "#948d83", "#86817c", "#8f8a86"][Math.floor(k.r() * 5)], kind: 1, rough: 0.84, vary: 0.24 }).sheet([0, e, 1 - e, 1], [0, g, 1 - g, 1], (u, v) => {
        const edge = u === 0 || u === 1 || v === 0 || v === 1, pz = za + (zb - za) * v;
        return [a + (b - a) * u, deck(pz) + (edge ? -0.009 : 0.002 + (noise(u * 2 + f, v * 2) - 0.5) * 0.004), pz];
      }, { ao: (u, v) => (u === 0 || u === 1 || v === 0 || v === 1 ? 0.55 : 1) });
    }
    z = zn; row++;
  }
  const north = new Path([[rim(-1, MAIN.gate) - THICK, MAIN.gate - 0.02], [rim(1, MAIN.gate) + THICK, MAIN.gate - 0.02]]);
  face(wall, north, { off: 0, out: -1, top: () => deck(MAIN.gate) - 0.02, low: () => WATER_LEVEL - 0.3 });

  const [wx, ex] = [-2.14, 2.02], planks = 27, deep = (MAIN.gate - MAIN.north - 0.02) / planks;
  for (let i = 0; i < planks; i++) {
    const pz = MAIN.gate - 0.01 - (i + 0.5) * deep, drop = k.r() * 0.003;
    w.paint({ c: PLANK[Math.floor(w.r() * 4)], kind: 1, rough: 0.62, vary: 0.34 }).box((wx + ex) / 2 + (w.r() - 0.5) * 0.02, deck(pz) - 0.032 - drop, pz, ex - wx, 0.064, deep - 0.008, 0.006);
    for (const x of [wx + 0.16, 0, ex - 0.16]) w.paint({ ...IRON, c: "#2a2420" }).turn([[0.013, 0], [0.001, 0.005]], [x, deck(pz) - drop, pz + (w.r() - 0.5) * 0.02], 6);
  }
  for (const x of [wx + 0.1, -1.05, 0, 1, ex - 0.1]) w.paint({ c: OAK[3], kind: 1, ao: 0.6 }).bar([x, deck(-236.6) - 0.17, -236.55], [x, deck(-240.4) - 0.17, -240.4], 0.16, 0.2, 0.012);
  for (const x of [wx - 0.02, ex + 0.02]) {
    w.paint({ ...IRON, c: "#231f1c" }).bar([x, deck(-236.65) - 0.08, -236.62], [x, deck(-240.2) - 0.08, -240.3], 0.02, 0.15, 0.004);
    const side = Math.sign(x), rx = x - side * 0.09, posts = [-236.74, -237.92, -239.1, -240.24], y = (pz: number) => deck(pz);
    for (const pz of posts) {
      w.paint(TAR).box(rx, y(pz) + 0.5, pz, 0.1, 1.04, 0.1, 0.012);
      w.paint(IRON).box(rx, y(pz) + 0.05, pz, 0.115, 0.05, 0.115, 0.004);
    }
    for (const h of [0.14, 0.97]) w.paint(TAR).bar([rx, y(posts[0]) + h, posts[0]], [rx, y(posts[3]) + h, posts[3]], 0.055, 0.085, 0.01);
    for (let i = 0; i < 3; i++) {
      const [a, b] = [posts[i] - 0.05, posts[i + 1] + 0.05];
      w.paint(TAR).bar([rx - 0.012, y(a) + 0.18, a], [rx - 0.012, y(b) + 0.93, b], 0.035, 0.07, 0.008);
      w.paint(TAR).bar([rx + 0.016, y(a) + 0.93, a], [rx + 0.016, y(b) + 0.18, b], 0.035, 0.07, 0.008);
      w.paint(IRON).put(rx, y((a + b) / 2) + 0.555, (a + b) / 2, side > 0 ? -Math.PI / 2 : Math.PI / 2, () => w.turn([[0.03, 0], [0.026, 0.012], [0.001, 0.02]], [0, 0, 0.03], 8), Math.PI / 2);
    }
    w.paint(IRON);
    for (let i = 0; i < 31; i++) { const pz = -236.8 - i * 0.113; w.bar([rx + side * 0.075, y(pz) - 0.02, pz], [rx + side * 0.075, y(pz) + 0.9, pz], 0.013, 0.013); }
    for (const h of [0.08, 0.84]) w.bar([rx + side * 0.075, y(-236.7) + h, -236.7], [rx + side * 0.075, y(-240.28) + h, -240.28], 0.03, 0.012);
    const foot: V = [x + side * 0.05, deck(-238.95) - 0.04, -238.95], head: V = [side * 2.22, 3.95, -238.98];
    w.paint(IRON).put(foot[0], foot[1], foot[2], 0, () => { w.box(0, 0, 0, 0.05, 0.16, 0.12, 0.008); w.tube([[0, 0.06, -0.05], [side * 0.05, 0.11, -0.03], [side * 0.05, 0.11, 0.03], [0, 0.06, 0.05]], 0.012, 6, 8); });
    chain(w, [head[0], head[1], head[2]], [foot[0] + side * 0.03, foot[1] + 0.12, foot[2]]);
    parapets.push({ a: [rx - side * 0.05, MAIN.gate], b: [rx - side * 0.05, MAIN.north] });
  }
  return { solids, parapets };
};
