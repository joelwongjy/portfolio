import { dim, mix, type Kit, type Rgb, type V2, type V3 } from "../shops/kit";
import { word } from "../inn/bits";
import { cane, lampion, lash, roof, run } from "./kit";
import { C } from "./look";

export const PIERS: V2[] = [[-61.9, -151.2], [-59.7, -142.4]];

const chip = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// a post turned from one trunk: rings at the joints and, by turns between them, leaves standing in two rows, a slow twist, and three swells of water. The mesh runs along each cut, so the paint ends where the carving does
export const carved = (k: Kit, x: number, z: number, h: number, r: number, fine: boolean, a: Rgb, b: Rgb, foot = 0) => {
  const n = Math.max(3, Math.round(h / 0.62)), u = h / n, ring = 0.05, tau = Math.PI * 2;
  if (!fine) { const prof: V2[] = [[r * 1.12, 0]], col: Rgb[] = []; for (let i = 0; i < n; i++) { prof.push([r * 1.06, (i + 0.88) * u], [r * 1.14, (i + 1) * u]); col.push(mix(C.teak, i % 3 === 1 ? b : a, 0.4), C.teak); } k.lathe("wood", x, 0, z, prof, 9, col); return; }
  const start = Math.floor(chip(z, x) * 3), body = (y: number) => (0.97 - 0.08 * (y / h)) * r, on = (t: number, R: number, y: number): V3 => [x + Math.cos(t) * R, y, z + Math.sin(t) * R];
  for (let i = 0; i <= n; i++) {
    const y = i * u, R = body(y); if (y >= foot - 0.05) k.lathe("wood", x, y, z, [[R * 0.98, -ring - 0.012], [R * 1.05, -ring], [R + 0.016, -ring * 0.9], [R + 0.031, -ring * 0.62], [R + 0.038, -ring * 0.2], [R + 0.038, ring * 0.2], [R + 0.031, ring * 0.62], [R + 0.016, ring * 0.9], [R * 1.05, ring], [R * 0.98, ring + 0.012]], 28, dim(C.teak, 1.05 + 0.2 * chip(i, x)), { smooth: 60 });
    if (i === n || y + u < foot) continue;
    const y0 = y + ring, tall = u - ring * 2, kind = (i + start) % 3, age = (0.62 + 0.24 * chip(i + 3, z)) * Math.min(1, 0.55 + y * 0.4), first = mix(C.teak, a, age), second = mix(C.teak, b, age), turn = chip(i, z) * tau;
    if (kind === 1) k.grid("wood", 48, 8, (p, v) => { const w = Math.abs(Math.cos(p * tau * 3)), yy = y0 + tall * v; return on(turn - p * tau + v * 0.9, body(yy) + r * 0.17 * w ** 0.7 * Math.sin(Math.PI * Math.min(1, Math.max(0, v))) ** 0.35, yy); }, (p) => { const w = Math.abs(Math.cos(p * tau * 3)); return w < 0.45 ? dim(second, 0.75 + 0.5 * w) : dim(C.teak, 0.85 + 0.45 * w); }, [tau * r, tall]);
    else if (kind === 2) k.grid("wood", 32, 18, (p, v) => { const w = 0.5 - 0.5 * Math.cos(v * tau * 3), yy = y0 + tall * (v + 0.05 * Math.sin(p * tau * 4) * Math.sin(Math.PI * v)); return on(turn - p * tau, body(yy) + r * 0.15 * w ** 0.8, yy); }, (_, v) => { const w = 0.5 - 0.5 * Math.cos(v * tau * 3); return w < 0.3 ? dim(first, 0.7 + w) : dim(C.teak, 0.75 + 0.5 * w); }, [tau * r, tall]);
    else {
      k.lathe("wood", x, y0 - 0.01, z, [[body(y0), 0], [body(y0 + tall), tall + 0.02]], 28, dim(second, 0.7));
      for (const [off, from, long, out] of [[0.5, 0.14, 0.88, 0.05], [0, 0.0, 0.84, 0.13]]) for (let q = 0; q < 4; q++) {
        const t0 = turn + ((q + off) * tau) / 4, tone = dim(first, (out > 0.1 ? 1.12 : 0.78) + 0.12 * chip(q, i));
        k.grid("wood", 8, 9, (p, v) => {
          const s = 1 - 2 * p, wide = 0.74 * Math.max(0.002, Math.sin(Math.PI * (0.06 + 0.94 * v) ** 0.72)) ** 0.75, yy = y0 + tall * (from + long * v), rib = Math.max(0, 1 - Math.abs(s) * 4);
          return on(t0 + s * wide, body(yy) + r * (Math.abs(s) > 0.99 ? -0.03 : out + 0.05 * v + 0.05 * Math.abs(s) + 0.06 * rib * (1 - v * 0.6)), yy);
        }, (p) => { const s = Math.abs(1 - 2 * p); return s > 0.99 ? dim(C.teak, 0.55) : s < 0.1 ? mix(tone, C.cream, 0.35) : tone; }, [0.2, tall]);
      }
    }
  }
};
// a dressed block under each group of posts, its corners and lip rounded off
const footing = (k: Kit, x: number, steps: V2[], c: Rgb) => {
  const s = k.soup("wood"), R = 0.06, n = 4, ring = [0, 1, 2, 3].flatMap((q) => Array.from({ length: n + 1 }, (_, i) => ({ q, a: ((q + i / n) * Math.PI) / 2 }))), slope = (j: number): V2 => { const p = steps[Math.max(0, j)], q = steps[Math.min(steps.length - 1, j + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / l, (p[0] - q[0]) / l]; };
  const row = (w: number, y: number, m: V2) => Array.from({ length: ring.length + 1 }, (_, i) => { const e = ring[i % ring.length], o = Math.PI / 4 + (e.q * Math.PI) / 2, f = (w - R) * Math.SQRT2, X = Math.cos(o) * f + Math.cos(e.a) * R, Z = Math.sin(o) * f + Math.sin(e.a) * R; return k.put(s, [x + X, y, Z], [Math.cos(e.a) * m[0], m[1], Math.sin(e.a) * m[0]], m[1] > 0.7 ? X : e.q % 2 ? X : Z, m[1] > 0.7 ? Z : y, c); });
  for (let j = 1; j < steps.length; j++) { const m = slope(j - 1), lo = row(steps[j - 1][0], steps[j - 1][1], m), hi = row(steps[j][0], steps[j][1], m); for (let i = 0; i < ring.length; i++) { s.tri(lo[i], hi[i + 1], lo[i + 1]); s.tri(lo[i], hi[i], hi[i + 1]); } }
};

export const gate = (k: Kit, fine: boolean) => {
  for (const [x, z] of PIERS) k.solids.push(...[0, 1, 2, 3].map((i) => { const c: V2[] = [[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85]], p = c[i], q = c[(i + 1) % 4]; return { a: [x + p[0], z + p[1]] as V2, b: [x + q[0], z + q[1]] as V2 }; }));
  run(k, PIERS[1], PIERS[0], (L) => k.open(() => {
    for (const x of [0, L]) {
      for (const [q, s] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]] as V2[]) carved(k, x + q, s, 4.75, 0.17, fine, C.jade, C.red, fine ? 0.58 : 0);
      if (fine) { footing(k, x, [[0.87, 0], [0.87, 0.06], [0.84, 0.085], [0.84, 0.44], [0.85, 0.455], [0.85, 0.485], [0.835, 0.5], [0.07, 0.5]], dim(C.grey, 0.8)); footing(k, x, [[0.75, 0.5], [0.75, 0.575], [0.735, 0.595], [0.71, 0.6], [0.07, 0.6]], C.teak); } else k.box("wood", x - 0.85, x + 0.85, 0, 0.55, -0.85, 0.85, dim(C.grey, 0.8), { b: 0 });
      const n = fine ? 9 : 4; for (const s of [-0.5, 0.5]) for (let i = 0; i < n; i++) { cane(k, [x - 0.42 + (0.84 * i) / (n - 1), 0.55, s], [x - 0.42 + (0.84 * i) / (n - 1), 4.3, s], fine ? 0.05 : 0.1, fine); cane(k, [x + s, 0.55, -0.42 + (0.84 * i) / (n - 1)], [x + s, 4.3, -0.42 + (0.84 * i) / (n - 1)], fine ? 0.05 : 0.1, fine); }
      if (fine) for (const y of [1.1, 2.4, 3.7]) for (const s of [-0.58, 0.58]) { cane(k, [x - 0.8, y, s], [x + 0.8, y, s], 0.045, true); cane(k, [x + s, y + 0.09, -0.8], [x + s, y + 0.09, 0.8], 0.045, true); }
      roof(k, { x, z: 0, w: 3.3, d: 3.3, y: 4.7, rise: 2.2, ridge: 0.25 }, fine);
      if (fine) for (const s of [-1, 1]) lampion(k, x + (x ? -1.15 : 1.15), 3.3, s * 0.55, 0.55, s + 1);
    }
    for (const z of [-0.62, 0.62]) for (const y of [4.45, 5.4]) cane(k, [-0.6, y, z], [L + 0.6, y, z], 0.1, fine, C.old);
    const m = fine ? Math.round(L / 0.16) : 12;
    for (let i = 0; i < m; i++) { const x = 0.7 + ((L - 1.4) * (i + 0.5)) / m; cane(k, [x, 4.42, 0.5], [x, 5.5, 0.5], fine ? 0.055 : 0.3, fine, C.old); cane(k, [x, 4.42, -0.5], [x, 5.5, -0.5], fine ? 0.055 : 0.3, fine, C.old); }
    roof(k, { x: L / 2, z: 0, w: L - 1.6, d: 2.7, y: 5.35, rise: 1.35, ridge: L / 2 - 0.8 }, fine);
    for (const s of [1, -1]) k.at(L / 2, 0, 0, s > 0 ? 0 : Math.PI, () => {
      k.box("wood", -2.75, 2.75, 4.0, 4.98, 0.7, 0.8, C.teak, { b: 0.03 }); for (const y of [4.0, 4.98]) cane(k, [-2.95, y, 0.82], [2.95, y, 0.82], 0.06, fine); for (const x of [-2.75, 2.75]) cane(k, [x, 3.82, 0.84], [x, 5.16, 0.84], 0.06, fine);
      if (!fine) return;
      word(k, "TRADEWIND COVE", "nouveau", 0.56, 0, 4.49, 0.79, 0.07, C.saffron, { max: 4.9, side: C.red, keep: 0.006 });
      for (const x of [-2.75, 2.75]) for (const y of [4.0, 4.98]) lash(k, x, y, 0.83, 0.07);
      for (const x of [-1.9, 1.9]) k.tube("iron", [[x, 4.98, 0.75], [x, 5.4, 0.6]] as V3[], 0.018, 4, C.black);
    });
    if (fine) for (const s of [-1, 1]) for (const x of [0.8, L - 0.8]) { const d = x < 1 ? 1 : -1; k.tube("gloss", [[x, 3.1, s * 0.55], [x + d * 0.75, 4.0, s * 0.55], [x + d * 1.3, 4.4, s * 0.55]], 0.05, 6, mix(C.cane, C.old, 0.4)); }
  }));
};
