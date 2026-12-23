import type * as T from "three";

import { deck } from "../../core/castle-plan";
import { blend, dim, type Kit, rgb, type Rgb, type V2, type V3 } from "./kit";
import { GOLD } from "./plan";
import { emblem } from "./trim";

const POLES: V2[] = [[2.56, -229.93], [-2.61, -230.04], [2.38, -235.7], [-2.47, -235.62]];
const SATIN = rgb(196, 164, 92), ROYAL = rgb(24, 46, 140), SKY = rgb(84, 122, 196), FRINGE = rgb(148, 104, 44);
type Spot = { p: V3; t: number };

const banner = (k: Kit, x: number, y: number, z: number, wide: number, key: number) => {
  const s = k.soup("cloth"), fold = 0.72, low = 2.02;
  const cloth = (nu: number, nv: number, at: (u: number, v: number) => Spot, c: (u: number, v: number) => Rgb) => {
    const ids: number[][] = [];
    for (let j = 0; j <= nv; j++) ids.push(Array.from({ length: nu + 1 }, (_, i) => {
      const [u, v] = [i / nu, j / nv], q = at(u, v), e = 0.01, a = at(Math.min(1, u + e), v).p, b = at(Math.max(0, u - e), v).p, d = at(u, Math.max(0, v - e)).p, f = at(u, Math.min(1, v + e)).p;
      const r = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], h = [d[0] - f[0], d[1] - f[1], d[2] - f[2]], n: V3 = [r[1] * h[2] - r[2] * h[1], r[2] * h[0] - r[0] * h[2], r[0] * h[1] - r[1] * h[0]], l = Math.hypot(...n) || 1;
      return s.vert(q.p, [n[0] / l, n[1] / l, n[2] / l], q.p[0], q.p[1], c(u, v), 1, [q.t, key, 1, 0]);
    }));
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { s.tri(ids[j + 1][i], ids[j + 1][i + 1], ids[j][i + 1]); s.tri(ids[j + 1][i], ids[j][i + 1], ids[j][i]); }
  };
  const half = (t: number) => wide * Math.max(0.012, (1 - t ** 1.5) ** 0.72), pelmet = (px: number, t: number): Spot => {
    const w = px / wide, crease = Math.sin(w * 9 + t * 5 + key) * 0.014 * (0.35 + t) + Math.sin(w * 3.1 - t * 7 + key * 2) * 0.012 * (1 - t);
    return { p: [x + px, y - t * fold - Math.cos(w * Math.PI * 5) * 0.008 * (1 - t), z + 0.1 + crease * Math.min(1, t * 6 + 0.3) + 0.03 * t], t: t * 0.8 };
  };
  cloth(k.fine ? 14 : 2, k.fine ? 12 : 3, (u, v) => { const t = v ** 0.85; return pelmet((u * 2 - 1) * half(t), t); }, (u, v) => dim(SATIN, 0.9 + 0.16 * Math.sin(u * 11 + v * 8 + key)));
  for (const side of [-1, 1]) {
    const drape = (u: number, v: number): Spot => { const out = wide * 0.97 * (1 - v) ** 0.92 + 0.05, inn = 0.42 * wide * (1 - v) + 0.02, px = side * (side > 0 ? inn + (out - inn) * u : out + (inn - out) * u), w = side > 0 ? u : 1 - u; return { p: [x + px, y - 0.03 - v * low, z + 0.045 + Math.sin(w * 8.5 + v * 2.2 + key + side) * 0.032 * (1 - v * 0.75)], t: Math.sin(v * Math.PI) * 0.75 }; };
    cloth(k.fine ? 12 : 2, k.fine ? 12 : 3, drape, (u) => { const w = side > 0 ? u : 1 - u; return w < 0.1 || w > 0.9 ? dim(SATIN, 0.92) : side * (key % 2 ? 1 : -1) > 0 ? ROYAL : blend(SKY, ROYAL, w > 0.7 ? 0.75 : 0.1); });
  }
  if (k.fine) {
    for (const side of [-1, 1]) for (let i = 0; i < 34; i++) { const [a, b] = [i / 34, (i + 0.8) / 34], edge = (t: number, far: number) => { const q = pelmet(side * half(t), t), n = 0.055 * far; return { p: [q.p[0] + side * n * 0.35 * (1 - t), q.p[1] - n, q.p[2] + 0.006] as V3, t: q.t }; }; cloth(1, 1, (u, v) => edge(a + (b - a) * (side > 0 ? 1 - u : u), v), () => dim(FRINGE, 0.75 + k.rnd() * 0.5)); }
    for (const shape of emblem(0.2)) { const q = shape.map(([a, b]) => pelmet(a, (0.31 - b) / fold)), ids = q.map((o) => s.vert([o.p[0], o.p[1], o.p[2] + 0.012], [0, 0, 1], o.p[0], o.p[1], ROYAL, 1, [o.t, key, 1, 0])); for (let i = 2; i < ids.length; i++) s.tri(ids[0], ids[i - 1], ids[i]); }
  }
  const iron = rgb(30, 28, 28), bar = y + 0.02;
  k.tube("paint", [[x - wide - 0.1, bar, z + 0.085], [x + wide + 0.1, bar, z + 0.085]], k.fine ? 0.016 : 0.05, iron, 7);
  if (!k.fine) return;
  for (const side of [-1, 1]) k.tube("gold", [[x + side * (wide + 0.08), bar, z + 0.085], [x + side * (wide + 0.12), bar, z + 0.085], [x + side * (wide + 0.2), bar, z + 0.085]], (t) => (t < 0.5 ? 0.028 : 0.004), GOLD, 8);
  k.lathe("paint", x, z, [[0.036, bar - 0.06], [0.056, bar - 0.05], [0.056, bar + 0.05], [0.036, bar + 0.06]], iron, { seg: 12 });
  k.tube("paint", [[x, bar, z], [x, bar, z + 0.09]], 0.018, iron, 6);
  for (let i = 0; i <= 8; i++) { const px = x + (i / 4 - 1) * wide * 0.97; k.tube("gold", [[px, bar + 0.02, z + 0.085], [px, bar - 0.035, z + 0.1]], 0.007, GOLD, 5); }
};

const HEAD = 0.66, usual = (z: number) => deck(z) + 2.78;
export const banners = (k: Kit) => POLES.forEach(([x, z], i) => {
  const from = k.marks();
  banner(k, x, usual(z), z, 0.56, i * 1.7 + 1);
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
