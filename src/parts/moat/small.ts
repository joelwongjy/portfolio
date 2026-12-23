import type { P } from "../../core/plan";
import { WATER_LEVEL } from "../../core/castle-plan";
import { IRON } from "./bridge";
import { inside, range, type Soup, type V } from "./kit";
import { rocks, shore, wet } from "./plan";

const GREY = ["#8b8074", "#7c7166", "#998d80", "#6f655b", "#857868"];

const footbridge = (w: Soup, a: P, b: P, wide: number, hearts: boolean) => {
  const long = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), rise = (t: number) => 0.012 + Math.sin(t * Math.PI) * 0.1;
  const solids: { a: P; b: P }[] = [];
  w.put(a[0], 0, a[1], yaw, () => {
    const n = Math.round(long / 0.14), at = (t: number) => t * long;
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; w.paint({ c: GREY[Math.floor(w.r() * 5)], kind: 1, rough: 0.86, vary: 0.3 }).box(0, rise(t) - 0.025, at(t), wide, 0.05, long / n - 0.01); }
    for (const x of [-wide / 2 + 0.12, 0, wide / 2 - 0.12]) w.paint({ c: GREY[3], kind: 1, ao: 0.6 }).bar([x, -0.12, 0], [x, -0.12, long], 0.14, 0.2);
    w.paint({ c: GREY[3], kind: 1, ao: 0.7 });
    for (const x of [-wide / 2 + 0.2, wide / 2 - 0.2]) w.box(x, -0.7, long / 2, 0.2, 1.2, 0.2, 0.01);
    for (const side of [-1, 1]) {
      const x = side * (wide / 2 - 0.06), bays = Math.max(2, Math.round(long / 1.2)), rail = (h: number, t: number) => rise(t) + h + Math.sin(t * Math.PI) * 0.14;
      for (let i = 0; i <= bays; i++) {
        const t = i / bays, end = i === 0 || i === bays, s = end ? 0.15 : 0.11, h = rail(end ? 0.94 : 0.9, t);
        w.paint({ c: GREY[i % 5], kind: 1, rough: 0.84 }).box(x, h / 2, at(t), s, h, s, 0.014);
        w.box(x, 0.05, at(t), s + 0.06, 0.1, s + 0.06, 0.014);
        if (end) w.turn([[0.05, h], [0.078, h + 0.03], [0.085, h + 0.08], [0.07, h + 0.14], [0.035, h + 0.19], [0.001, h + 0.21]], [x, 0, at(t)], 10);
      }
      for (const [h, d] of [[0.9, 0.06], [0.72, 0.05], [0.13, 0.06]]) for (let i = 0; i < 8; i++) w.paint({ c: GREY[(i + 1) % 5], kind: 1, rough: 0.84, vary: 0.08 }).bar([x, rail(h, i / 8), at(i / 8)], [x, rail(h, (i + 1) / 8), at((i + 1) / 8) + 0.004], 0.075, d);
      const pickets = Math.round(long / 0.135);
      for (let i = 1; i < pickets; i++) { const t = i / pickets; if (Math.abs(((t * bays) % 1) - 0.5) > 0.44) continue; w.paint({ c: GREY[Math.floor(w.r() * 5)], kind: 1, rough: 0.84 }).box(x, (rail(0.13, t) + rail(0.72, t)) / 2, at(t), 0.028, rail(0.59, t) - rail(0, t) , 0.036); }
      if (hearts) for (let i = 0; i < bays; i++) for (const f of [0.3, 0.7]) {
        const t = (i + f) / bays, y = rail(0.36, t), pts: V[] = [[0, 0, 0]];
        for (let j = 0; j <= 22; j++) { const s = (j / 22) * Math.PI * 2; pts.push([0.0072 * 16 * Math.sin(s) ** 3, 0.0072 * (13 * Math.cos(s) - 5 * Math.cos(2 * s) - 2 * Math.cos(3 * s) - Math.cos(4 * s)), 0]); }
        const tris: number[] = []; for (let j = 1; j < pts.length - 1; j++) tris.push(0, j + 1, j);
        for (const face of [0, Math.PI]) w.put(x + (face ? -1 : 1) * 0.034, y, at(t), Math.PI / 2 + face, () => w.paint({ c: "#6a4e4e", kind: 1, rough: 0.7, vary: 0.1 }).mesh(pts, pts.map((p): P => [p[0] * 2, p[1]]), tris));
      }
      const [s, c] = [Math.sin(yaw), Math.cos(yaw)], world = (z: number): P => [a[0] + x * c + z * s, a[1] - x * s + z * c];
      solids.push({ a: world(0), b: world(long) });
    }
  });
  return solids;
};

const rails = (w: Soup, a: P, b: P) => {
  const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5), at = (t: number, y: number): V => [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t];
  for (let i = 0; i <= n; i++) w.paint({ c: GREY[i % 5], kind: 1, rough: 0.84 }).box(...at(i / n, 0.5), 0.11, 1.0, 0.11, 0.012);
  for (const h of [0.95, 0.55, 0.15]) w.paint({ c: GREY[2], kind: 1, rough: 0.84 }).bar(at(0, h), at(1, h), 0.06, 0.09, 0.008);
  w.paint(IRON);
  return [{ a, b }];
};

export const buildSmall = (w: Soup) => [
  ...footbridge(w, [24.36, -238.6], [23.5, -242.75], 2.3, true),
  ...footbridge(w, [-21.98, -233.6], [-21.09, -231.65], 2.2, false),
  ...rails(w, [-50.1, -169.5], [-44.5, -169.5]),
  ...rails(w, [-50.1, -175.2], [-44.5, -175.2]),
];

export const buildLitter = (s: Soup, few: boolean) => {
  const spot = (deepest: number, x0 = -27, x1 = 37, z0 = -252, z1 = -196): P | null => {
    for (let i = 0; i < 60; i++) { const x = x0 + s.r() * (x1 - x0), z = z0 + s.r() * (z1 - z0); if (!wet(x, z) || rocks.some((r) => inside(x, z, r)) || (Math.abs(x) < 3.4 && z > -241)) continue; const d = shore(x, z); if (d > 0.95 && d < deepest) return [x, z]; }
    return null;
  };
  const y = WATER_LEVEL + 0.006;
  for (let i = 0; i < (few ? 160 : 300); i++) {
    const p = spot(s.r() < 0.75 ? 2 : 6);
    if (!p) continue;
    const l = 0.022 + s.r() * 0.035, wd = l * (0.32 + s.r() * 0.25), curl = s.r() * 0.35, yaw = s.r() * 6.283;
    s.paint({ c: ["#7a5a2a", "#8f7434", "#5e4020", "#6c6d2c", "#9a6a30", "#4f5a26"][Math.floor(s.r() * 6)], vary: 0.4, rough: 0.7 }).put(p[0], y, p[1], yaw, () => s.sheet([-1, 0, 1], [-1, -0.4, 0.3, 1], (u, v) => [u * wd * (1 - Math.abs(v) ** 1.7), (Math.abs(u) + v * v) * l * curl, -v * l]));
  }
  for (const [x, z, n] of [[-10.6, -222.4, 13], [11.4, -222.6, 12], [-18.6, -235.6, 9], [28.9, -240.6, 8], [16.2, -232.2, 8], [-25.6, -213.5, 7], [-41, -190, 9], [-55, -157.5, 9]]) {
    const placed: [number, number, number][] = [];
    for (let i = 0; i < 80 && placed.length < n; i++) {
      const a = s.r() * 6.283, d = Math.sqrt(s.r()) * 1.35, r = 0.09 + s.r() * 0.12, px = x + Math.cos(a) * d * 1.3, pz = z + Math.sin(a) * d;
      if (!wet(px, pz) || shore(px, pz) < 0.8 || placed.some((q) => Math.hypot(q[0] - px, q[1] - pz) < (q[2] + r) * 0.86)) continue;
      placed.push([px, pz, r]);
      const seed = s.r() * 20, dark = s.r() < 0.15 ? "#7b6a2c" : ["#3f5a26", "#4a6a2c", "#37512a", "#55702f"][Math.floor(s.r() * 4)];
      s.paint({ c: dark, vary: 0.3, rough: 0.42 }).put(px, y + placed.length * 0.0009, pz, s.r() * 6.283, () => s.sheet(range(12, 0.05, 0.95), [1, 0.84, 0.02], (u, v) => { const t = u * Math.PI * 2, q = v * r * (1 + Math.sin(t * 5 + seed) * 0.02); return [Math.sin(t) * q, v > 0.9 ? 0.007 + Math.sin(t * 3 + seed) * 0.006 : Math.sin(t * 9) * 0.0012 * v, Math.cos(t) * q]; }, { ao: (u, v) => (0.72 + 0.28 * Math.abs(Math.sin(u * Math.PI * 9))) * (v < 0.1 ? 0.7 : 1) }));
      if (placed.length % 5 === 2) for (let ring = 0; ring < 3; ring++) for (let j = 0; j < 9; j++) s.paint({ c: ring > 1 ? "#f2d9d6" : "#e9b9c4", vary: 0.08, rough: 0.6 }).put(px + r * 0.7, y + 0.02 + ring * 0.008, pz, (j / 9) * 6.283 + ring * 0.35, () => s.sheet([-1, 0, 1], [0, 0.5, 1], (u, v) => [u * 0.016 * Math.sin((v * 0.82 + 0.12) * Math.PI), v * v * (0.02 + ring * 0.018) + Math.abs(u) * 0.004, -v * (0.066 - ring * 0.016)]), 0);
    }
  }
};
