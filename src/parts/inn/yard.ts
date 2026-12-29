import * as Q from "three";

import { place } from "../halls/parts";
import { dim, mix, rgb, type Kit, type Rgb, type V2, type V3 } from "../shops/kit";
import { C, chair, fringe, LAMP, spiral, table, quiet, umbrella, word } from "./bits";
import { FRONT } from "./house";

const T = Math.PI, GROUND = 0.08, SKY = rgb("#6f97ad");
export const TABLES: [number, number, number][] = [[45.0, -142.6, 0.2], [44.6, -136.3, 0.5], [41.2, -142.0, 0.9], [40.4, -137.3, 0.1], [41.6, -146.2, 0.6], [46.2, -147.8, 0.3], [37.2, -141.6, 0.4], [50.8, -148.8, 0.8], [55.6, -149.0, 0.2], [37.0, -145.6, 0.7], [34.6, -121.8, 0.3], [30.8, -122.6, 0.6], [27.6, -123.6, 0.1], [28.4, -118.6, 0.8], [26.2, -114.6, 0.4], [30.12, -106.48, 0.2],
  // and the bakery's terrace across the plaza, inside its hedge
  [-20.6, -110.2, 0.7], [-19.2, -116.0, 0.1], [-24.6, -108.8, 0.5], [-23.6, -113.6, 0.9], [-22.4, -120.6, 0.2], [-25.4, -124.2, 0.4]];
const lift = (x: number) => (x < 0 ? 0.13 : GROUND);
export const CHAIRS = TABLES.flatMap(([x, z, a], i) => Array.from({ length: 3 + (i % 2) }, (_, q) => { const t = a * 3 + (q * T * 2) / (3 + (i % 2)) + ((i * 7 + q * 5) % 9) * 0.03, r = 0.78 + ((i + q * 2) % 4) * 0.05; return { x: x + Math.cos(t) * r, y: lift(x) + 0.465, z: z + Math.sin(t) * r, yaw: Math.atan2(-Math.cos(t), -Math.sin(t)), table: i }; }));
export const GATE: [V2, V2] = [[34.85, -135.3], [32.0, -131.0]];

export const canopy = (k: Kit, fine: boolean) => place(k, FRONT[0], FRONT[1], () => {
  k.outside = true;
  const cx = 5.9, w = 1.28, z0 = 1.25, z1 = 9.75, y = 3.05, rise = 0.66, n = fine ? 14 : 5, m = fine ? 12 : 1;
  const skin = (off: number, c: Rgb) => k.grid("cloth", n, m, (u, v) => { const a = T - u * T, bay = (v * 4) % 1, sag = fine ? 0.035 * Math.sin(bay * T) ** 2 * Math.sin(a) : 0; return [cx + Math.cos(a) * (w - off), y + Math.pow(Math.max(0, Math.sin(a)), 0.82) * (rise - off) - sag, z1 + (z0 - z1) * v]; }, c, [2.9, 8.5]);
  skin(0, C.rose); if (fine) skin(0.02, C.red);
  const end = k.soup("cloth"), rim = spiral(cx, y, 1, 1, T, -T, n).map(([x, v]) => [cx + (x - cx) * w, y + Math.pow(Math.max(0, v - y), 0.82) * rise] as V2);
  const ids = rim.map(([x, v]) => [k.put(end, [x, v, z1 + 0.005], [0, 0, 1], x, v, C.white), k.put(end, [cx + (x - cx) * 0.86, y + (v - y) * 0.72 - 0.04, z1 + 0.005], [0, 0, 1], x, v, C.white)]); for (let i = 1; i < ids.length; i++) { const [a, b] = ids[i - 1], [d, e] = ids[i]; end.tri(b, e, d); end.tri(b, d, a); }
  k.block([cx - w, y + 0.4, z0], [w * 2, 0, 0], [0, 0, z1 - z0]);
  if (fine) for (const s of [-1, 1]) k.at(cx + s * w, 0, s > 0 ? z1 : z0, (s * T) / 2, () => fringe(k, z1 - z0, y + 0.02, 0.006, 0.36, C.white, 0.36, C.sage)); else for (const s of [-1, 1]) k.quad("cloth", [cx + s * w, y - 0.32, z0], [cx + s * w, y - 0.32, z1], [cx + s * w, y, z1], [cx + s * w, y, z0], C.white);
  for (const s of [-1, 1]) {
    const x = cx + s * (w - 0.05); for (const z of [3.3, 5.45, 7.6, 9.68]) { k.tube("paint", [[x, 0, z], [x, y, z]], 0.026, fine ? 8 : 3, C.white); if (fine) { k.lathe("paint", x, 0.05, z, [[0.09, 0], [0.09, 0.05], [0.04, 0.09]], 6, C.white); const p = k.world(x, 0, z); k.solids.push({ a: [p[0] - 0.06, p[2]], b: [p[0] + 0.06, p[2]] }); } }
    k.tube("paint", [[x, y, z0], [x, y, z1]], 0.022, fine ? 6 : 3, C.white);
    if (fine) { const up = (z: number) => 0.76 * Math.min(1, Math.max(0, (3.05 - z) / 1.36)); for (const h of [0.14, 0.95]) k.tube("paint", [1.5, 1.72, 3.02, 3.75].map((z) => [x, up(z) + h, z] as V3), h > 0.5 ? 0.024 : 0.016, 5, C.white); for (let q = 0; q <= 14; q++) { const z = 1.5 + q * 0.16; k.tube("paint", [[x, up(z) + (q % 7 ? 0.14 : 0), z], [x, up(z) + 0.95, z]], q % 7 ? 0.009 : 0.02, q % 7 ? 3 : 5, C.white); } }
  }
  if (fine) for (const z of [3.3, 5.45, 7.6]) { k.tube("paint", spiral(cx, y, w - 0.05, w - 0.05, T, -T, 10).map(([x, v]) => [x, y + Math.pow(Math.max(0, (v - y) / (w - 0.05)), 0.82) * (rise - 0.05), z] as V3), 0.018, 5, C.white); k.tube("paint", [[cx - w + 0.05, y, z], [cx + w - 0.05, y, z]], 0.016, 5, C.white); }
});

export const gate = (k: Kit, fine: boolean) => place(k, GATE[0], GATE[1], (L) => {
  k.outside = true;
  const mid = L / 2 + 0.2, foot = 2.62, high = 1.72, n = fine ? 14 : 5, curve = (p: V2[]): V2[] => { const half = new Q.CatmullRomCurve3(p.map(([x, y]) => new Q.Vector3(x, y, 0)), false, "centripetal").getSpacedPoints(n).map((v) => [v.x, v.y] as V2); half[0][0] = 0; return [...half.slice(1).reverse().map(([x, y]) => [mid - x, y] as V2), ...half.map(([x, y]) => [mid + x, y] as V2)]; };
  const up = curve([[0, 4.76], [0.55, 4.72], [1.1, 4.53], [1.65, 4.16], [2.1, 3.62], [2.42, 3.2], [2.72, 2.98], [3.0, 2.98]]), low = curve([[0, 4.34], [0.5, 4.3], [0.98, 4.12], [1.45, 3.76], [1.85, 3.27], [2.15, 2.86], [2.42, 2.68], [2.68, 2.66]]);
  const bar = (p: V2[], r: number, s = 4, z = 0) => k.tube("iron", p.map(([x, y]) => [x, y, z] as V3), r, s, C.bronze);
  for (const l of [low, up]) for (const z of fine ? [-0.06, 0.06] : [0]) bar(l, 0.03, fine ? 5 : 3, z);
  for (const x of [mid - 2.74, mid + 2.74]) {
    if (!fine) { k.box("iron", x - 0.13, x + 0.13, 0, 2.6, -0.13, 0.13, C.bronze, { b: 0, skip: "dt" }); continue; }
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box("iron", x + a * 0.15 - 0.022, x + a * 0.15 + 0.022, 0, 2.62, b * 0.15 - 0.022, b * 0.15 + 0.022, C.bronze, { b: 0.004, skip: "d" });
    for (let i = 0; i < 6; i++) { const y = 0.5 + i * 0.38, s = i % 2 ? 1 : -1, c = [...spiral(s * 0.035, 0.095, 0.025, 0.09, s > 0 ? 0 : T, s * T * 1.5, 9), ...spiral(-s * 0.035, -0.095, 0.09, 0.025, T * 0.5, -s * T * 1.5, 9)] as V2[]; for (const z of [-0.15, 0.15]) bar(c.map(([u, v]) => [x + u, y + v] as V2), 0.009, 3, z); }
    k.box("iron", x - 0.2, x + 0.2, 2.6, 2.68, -0.2, 0.2, C.bronze, { b: 0.015 }); k.box("paint", x - 0.24, x + 0.24, 0, 0.3, -0.24, 0.24, dim(C.brick, 0.4), { b: 0.02, skip: "d" }); const p = k.world(x, 0, 0); k.solids.push({ a: [p[0] - 0.25, p[2] - 0.25], b: [p[0] + 0.25, p[2] + 0.25] }, { a: [p[0] - 0.25, p[2] + 0.25], b: [p[0] + 0.25, p[2] - 0.25] });
    k.at(x + Math.sign(mid - x) * 0.14, 1.45, 0.2, 0, () => { k.box("iron", -0.26, 0.26, -0.36, 0.36, -0.03, 0.02, C.bronze, { b: 0 }); k.box("soft", -0.22, 0.22, -0.32, 0.32, 0.02, 0.026, C.cream, { b: 0, skip: "b" }); quiet(k, () => word(k, "MENU", "circus", 0.075, 0, 0.23, 0.026, 0.006, C.drape, { keep: 0.05 })); for (let q = 0; q < 9; q++) k.box("soft", -0.17 + (q % 3 === 0 ? 0.05 : 0), 0.17 - (q % 2) * 0.05, 0.13 - q * 0.048, 0.143 - q * 0.048, 0.026, 0.028, C.bronze, { b: 0, skip: "b" }); });
  }
  if (fine) {
    const gaps = low.map((p, i) => (i ? Math.hypot(p[0] - low[i - 1][0], p[1] - low[i - 1][1]) : 0)), sums = gaps.map((_, i) => gaps.slice(0, i + 1).reduce((x, y) => x + y, 0)), total = sums[sums.length - 1], count = 18;
    for (let i = 0; i < count; i++) {
      const run = ((i + 0.5) * total) / count, j = Math.max(1, sums.findIndex((x) => x >= run)), f = (run - sums[j - 1]) / gaps[j], on = (p: V2[]): V2 => [p[j - 1][0] + (p[j][0] - p[j - 1][0]) * f, p[j - 1][1] + (p[j][1] - p[j - 1][1]) * f], a = on(low), b = on(up), h = Math.hypot(b[0] - a[0], b[1] - a[1]), vx = (b[0] - a[0]) / h, vy = (b[1] - a[1]) / h, s = i < count / 2 ? 1 : -1, flip = i % 2 ? 1 : -1;
      const put = (p: V2[], r: number) => bar(p.map(([u, v]) => { const y = 0.5 + flip * (v - 0.5); return [a[0] + (u * s * vy + y * vx) * h, a[1] + (-u * s * vx + y * vy) * h] as V2; }), r, 3);
      put([[-0.46, 0.02], [-0.2, 0.05], ...spiral(0.02, 0.36, 0.33, 0.1, -T * 0.42, T * 2.1, 12)], 0.012); put([[-0.42, 0.98], [-0.3, 0.8], ...spiral(-0.2, 0.68, 0.15, 0.05, T * 0.75, -T * 1.8, 6)], 0.01); put(spiral(0.24, 0.83, 0.15, 0.05, T * 0.5, -T * 1.7, 6), 0.01);
    }
    const top = foot + high + 0.42;
    for (const s of [1, -1]) { bar([[mid, top + 0.62], ...spiral(mid + s * 0.13, top + 0.62, 0.09, 0.03, T / 2 + (s * T) / 2, -s * T * 1.6, 8)], 0.012, 4); bar([[mid + s * 0.04, top + 0.55], [mid + s * 0.16, top + 0.32], [mid + s * 0.5, top + 0.16], [mid + s * 1.0, top - 0.04]], 0.018, 5); for (const [x, y, r] of [[0.2, 0.15, 0.13], [0.52, 0.02, 0.11], [0.84, -0.08, 0.09]]) bar(spiral(mid + s * x, top + y, r, r * 0.25, -T / 2, s * T * 2.3, 11), 0.012, 4); }
    k.lathe("iron", mid, top - 0.45, 0, [[0.045, 0], [0.035, 0.1], [0.03, 1.15], [0.07, 1.2], [0.08, 1.24], [0.05, 1.28]], 8, C.bronze); k.lathe("globe", mid, top + 0.82, 0, [[0.05, 0], [0.14, 0.06], [0.18, 0.18], [0.14, 0.31], [0, 0.37]], 14, dim(LAMP, 0.95));
    for (const s of [-1, 1]) k.box("iron", mid + s * 0.62 - 0.02, mid + s * 0.62 + 0.02, 4.05, 4.5, -0.02, 0.02, C.bronze, { b: 0, skip: "dt" });
  } else k.lathe("globe", mid, foot + high + 1.2, 0, [[0, 0], [0.18, 0.18], [0, 0.36]], 5, LAMP);
  const lens = (rx: number, ry: number, q: number): V2[] => { const out: V2[] = [], N = q; for (let i = 0; i < N; i++) { const a = (i / N) * T * 2, c = Math.cos(a), s = Math.sin(a); out.push([Math.sign(c) * Math.pow(Math.abs(c), 1.02) * rx, Math.sign(s) * Math.pow(Math.abs(s), 1.04) * ry]); } return out; };
  k.at(mid, 3.56, 0, 0, () => {
    const q = fine ? 32 : 12; for (const back of fine ? [0, T] : [0]) k.at(0, 0, 0, back, () => {
      k.extrude("paint", lens(1.62, 0.64, q), [], 0, 0.11, C.moss, { b: 0.02 }); k.extrude("paint", lens(1.5, 0.54, q), [], 0.11, 0.122, C.sign, { b: 0.004 });
      k.extrude("paint", spiral(0, -0.62, 0.44, 0.44, 0, T * 2, q / 2).slice(0, -1).map(([x, y]) => [x * 1.12, y] as V2), [], 0.01, 0.13, C.moss, { b: 0.02 }); if (!fine) return;
      k.extrude("paint", spiral(0, -0.62, 0.35, 0.35, 0, T * 2, 24).slice(0, -1).map(([x, y]) => [x * 1.12, y] as V2), [], 0.13, 0.142, C.cream, { b: 0.004 });
      word(k, "THE LINDEN INN", "circus", 0.36, 0, 0.1, 0.122, 0.05, C.white, { max: 2.52, gap: 0.07, side: C.gold, keep: back ? 0.03 : 0.012 });
      word(k, "L", "circus", 0.34, 0, -0.62, 0.142, 0.02, C.rose, { keep: 0.01 });
      for (const s of [-1, 1]) { const f = (p: V2[], r: number) => k.tube("paint", p.map(([x, y]) => [x, y, 0.126] as V3), r, 4, C.moss); f([[s * 0.42, -0.2], [s * 0.62, -0.26], ...spiral(s * 0.84, -0.22, 0.07, 0.025, T / 2, -s * T * 1.7, 8)], 0.014); f([[s * 0.5, -0.32], [s * 0.7, -0.33], [s * 0.95, -0.27], [s * 1.16, -0.16]], 0.011); f(spiral(s * 0.6, -0.17, 0.05, 0.02, -T / 2, s * T * 1.6, 7), 0.01); f(spiral(s * 0.27, -0.6, 0.06, 0.025, -T / 2, s * T * 1.6, 7).map(([x, y]) => [x, y] as V2), 0.02); }
    });
  });
});

export const yard = (k: Kit, fine: boolean) => {
  k.outside = true;
  TABLES.forEach(([x, z, a], i) => {
    umbrella(k, x, z, lift(x), 0.98 + (i % 3) * 0.02, a, fine, x < 0 ? SKY : undefined); if (!fine) return;
    table(k, x, z, lift(x), 0.52); for (const c of CHAIRS) if (c.table === i) chair(k, c.x, c.z, lift(x), c.yaw, C.white, mix(C.white, C.sage, 0.3));
  });
  k.bake();
};
