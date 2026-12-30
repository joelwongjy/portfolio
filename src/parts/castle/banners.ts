import type * as T from "three";

import { deck } from "../../core/castle-plan";
import { dim, type Kit, rgb, type Rgb, type V2, type V3 } from "./kit";
import { CORAL, GOLD, IVORY, TEAL } from "./plan";
import { emblem } from "./trim";

const POLES: V2[] = [[2.56, -229.93], [-2.61, -230.04], [2.38, -235.7], [-2.47, -235.62]];
const FRINGE = rgb(196, 148, 70);
type Spot = { p: V3; t: number };

// Larkmere's colours: a long banner with two tails, teal and ivory side by side with a coral chief and the gold lark
const banner = (k: Kit, x: number, y: number, z: number, wide: number, key: number) => {
  const s = k.soup("cloth"), long = 2.25, cut = 0.42;
  const cloth = (nu: number, nv: number, at: (u: number, v: number) => Spot, c: (u: number, v: number) => Rgb) => {
    const ids: number[][] = [];
    for (let j = 0; j <= nv; j++) ids.push(Array.from({ length: nu + 1 }, (_, i) => {
      const [u, v] = [i / nu, j / nv], q = at(u, v), e = 0.01, a = at(Math.min(1, u + e), v).p, b = at(Math.max(0, u - e), v).p, d = at(u, Math.max(0, v - e)).p, f = at(u, Math.min(1, v + e)).p;
      const r = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], h = [d[0] - f[0], d[1] - f[1], d[2] - f[2]], n: V3 = [r[1] * h[2] - r[2] * h[1], r[2] * h[0] - r[0] * h[2], r[0] * h[1] - r[1] * h[0]], l = Math.hypot(...n) || 1;
      return s.vert(q.p, [n[0] / l, n[1] / l, n[2] / l], q.p[0], q.p[1], c(u, v), 1, [q.t, key, 1, 0]);
    }));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { s.tri(ids[j + 1][i], ids[j + 1][i + 1], ids[j][i + 1]); s.tri(ids[j + 1][i], ids[j][i + 1], ids[j][i]); }
  };
  // px across from the middle, t down from 0 to 1 at the points of the tails
  const hang = (px: number, t: number): Spot => ({ p: [x + px, y - 0.03 - t * long, z + 0.085 + Math.sin((px / wide) * 7 + t * 2.4 + key) * 0.03 * (0.3 + t) + Math.sin(t * 5 + key) * 0.02], t: t * 0.75 });
  const foot = (px: number) => 1 - (cut / long) * (1 - Math.abs(px) / wide);
  const m = key % 2 > 1 ? 1 : -1;
  for (const side of [-1, 1]) {
    const px = (u: number) => (side > 0 ? u : u - 1) * wide, tone = side * m > 0 ? TEAL : IVORY;
    cloth(k.fine ? 8 : 2, k.fine ? 4 : 1, (u, v) => hang(px(u), v * 0.2), () => CORAL);
    cloth(k.fine ? 8 : 2, k.fine ? 14 : 3, (u, v) => hang(px(u), 0.2 + v * (foot(px(u)) - 0.2)), () => tone);
    if (!k.fine) continue;
    cloth(8, 1, (u, v) => { const q = hang(px(u), 0.19 + v * 0.02); q.p[2] += 0.008; return q; }, () => FRINGE);
    cloth(1, 14, (u, v) => { const q = hang(side * wide * (side > 0 ? 0.95 + u * 0.06 : 1.01 - u * 0.06), v * foot(wide)); q.p[2] += 0.007; return q; }, () => FRINGE);
    for (let i = 0; i < 26; i++) { const a = i / 26, b = (i + 0.8) / 26; cloth(1, 1, (u, v) => { const w = px(a + (b - a) * u), q = hang(w, foot(w)); q.p[1] -= v * 0.075; return q; }, () => dim(FRINGE, 0.7 + k.rnd() * 0.5)); }
  }
  if (k.fine) for (const shape of emblem(0.36)) { const ids = shape.map(([a, b]) => { const q = hang(a, 0.52 - b / long); return s.vert([q.p[0], q.p[1], q.p[2] + 0.014], [0, 0, 1], q.p[0], q.p[1], FRINGE, 1, [q.t, key, 1, 0]); }); for (let i = 2; i < ids.length; i++) s.tri(ids[0], ids[i - 1], ids[i]); }
  const iron = rgb(30, 28, 28), bar = y + 0.02;
  k.tube("paint", [[x - wide - 0.1, bar, z + 0.085], [x + wide + 0.1, bar, z + 0.085]], k.fine ? 0.022 : 0.05, iron, 8);
  if (!k.fine) return;
  for (const side of [-1, 1]) k.tube("gold", [[x + side * (wide + 0.08), bar, z + 0.085], [x + side * (wide + 0.12), bar, z + 0.085], [x + side * (wide + 0.2), bar, z + 0.085]], (t) => (t < 0.5 ? 0.032 : 0.004), GOLD, 8);
  k.lathe("paint", x, z, [[0.036, bar - 0.06], [0.056, bar - 0.05], [0.056, bar + 0.05], [0.036, bar + 0.06]], iron, { seg: 12 });
  k.tube("paint", [[x, bar, z], [x, bar, z + 0.09]], 0.018, iron, 6);
};

const HEAD = 0.66, usual = (z: number) => deck(z) + 2.78;
export const banners = (k: Kit) => POLES.forEach(([x, z], i) => {
  const from = k.marks();
  banner(k, x, usual(z), z, 0.46, i * 1.7 + 1);
  k.hung.push({ pole: i, from, to: k.marks() });
});
export const lifts = (moat?: T.Object3D) => {
  const tops = POLES.map(() => 0);
  moat?.traverse((o) => {
    if (o.name !== "wood" || !(o as T.Mesh).isMesh) return;
    const p = (o as T.Mesh).geometry.attributes.position;
    for (let i = 0; i < p.count; i++) POLES.forEach(([x, z], j) => { if (Math.hypot(p.getX(i) - x, p.getZ(i) - z) < 0.45) tops[j] = Math.max(tops[j], p.getY(i)); });
  });
  return POLES.map(([, z], i) => (tops[i] > deck(z) + 2 ? tops[i] - HEAD - usual(z) : 0));
};
