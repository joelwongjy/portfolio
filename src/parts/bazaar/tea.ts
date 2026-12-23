import { dim, type Kit, type V2, type V3 } from "../shops/kit";
import { clad, slab, type Hole } from "../halls/parts";
import { awning, basket, block, board, cane, lampion, lash, lath, loop, pot, roof, run, screen, turn } from "./kit";
import { carved } from "./gate";
import { C } from "./look";

const HALL: V2[] = turn([[-54.5, -111.6], [-55.01, -110.4], [-65.2, -110.56], [-65.32, -116.35], [-66.66, -116.5], [-66.55, -126.28], [-64.37, -126.36], [-64.36, -132.32], [-53.03, -132.33], [-52.6, -112]]);
export const SIDE: V2[] = turn([[-52.6, -112.6], [-53.03, -132.33], [-52.82, -135.56], [-48.47, -136.4], [-47.93, -128.01], [-49.73, -124.45], [-49.58, -119.15], [-46.67, -118.57]]);
export const BACK: V2[] = turn([[-44.8, -106.36], [-52.07, -113.42], [-46.67, -118.57], [-49.58, -119.15], [-49.67, -123.04], [-44.86, -123.04], [-36.99, -115], [-36.88, -107.96], [-41.62, -108.08]]);
const SOUTH: V2[] = turn([[-55.8, -94.94], [-50.55, -94.25], [-49.05, -95.62], [-48.14, -92.68], [-42.83, -87.3], [-42.64, -82.67], [-49.91, -88.53], [-56.47, -89.5], [-58.4, -92.31], [-59.71, -93.07], [-59.09, -95.94]]);

export const tea = (k: Kit, fine: boolean) => {
  block(k, HALL, 3.7, C.sand); block(k, SOUTH, 4.6, C.sand);
  HALL.forEach((a, i) => run(k, a, HALL[(i + 1) % HALL.length], (L) => {
    if (L < 1.2) return;
    const n = Math.max(1, Math.round(L / 2.6)), w = L / n;
    k.box("wood", 0, L, 0, 0.55, 0, 0.1, dim(C.grey, 0.8), { b: 0.02, skip: "bd" });
    for (let j = 0; j < n; j++) { const x0 = j * w + 0.16, x1 = (j + 1) * w - 0.16; screen(k, x0, x1, 0.55, 3.3, 0.05, fine, j % 2 ? C.cane : C.straw); }
    for (let j = 0; j <= n; j++) { const x = Math.min(L - 0.12, Math.max(0.12, j * w)); if (fine) { k.lathe("gloss", x, 0, 0.12, [[0.1, 0], [0.095, 3.6]], 8, dim(C.old, 1.05)); lash(k, x, 1.95, 0.12, 0.098); lash(k, x, 3.2, 0.12, 0.096); } else k.box("wood", x - 0.08, x + 0.08, 0, 3.6, 0, 0.2, C.old, { b: 0, skip: "bdt" }); }
    cane(k, [0, 3.36, 0.18], [L, 3.36, 0.18], 0.07, fine, C.old);
  }));
  k.open(() => {
    roof(k, { x: -59.8, z: -121.2, yaw: Math.PI / 2, w: 24.6, d: 15.6, y: 3.3, rise: 3.1, ridge: 8.2 }, fine);
    roof(k, { x: -59.8, z: -121.2, yaw: Math.PI / 2, w: 17.6, d: 9.6, y: 5.7, rise: 4.3, ridge: 7.6 }, fine);
    if (fine) for (const s of [-1, 1]) for (const q of [-1, 1]) k.tube("wood", [[-59.8 + q * 0.5, 9.6, -121.2 + s * 7.3], [-59.8, 10.2, -121.2 + s * 7.55], [-59.8 - q * 0.5, 10.95, -121.2 + s * 7.8]] as V3[], (t) => 0.1 - t * 0.05, 6, C.teak);
    roof(k, { x: -58.8, z: -133.9, w: 10.6, d: 4, y: 3.05, rise: 1.5, ridge: 4.2 }, fine);
    for (const x of [-63.4, -60.4, -57.2, -54.2]) { carved(k, x, -135.3, 3.1, 0.15, fine, C.saffron, C.jade); k.solids.push({ a: [x - 0.15, -135.3], b: [x + 0.15, -135.3] }); if (fine) lampion(k, x + 0.9, 2.2, -135.2, 0.5, 1); }
    for (const p of [[[-50.11, -102.12], [-50.43, -105.25], [-47.09, -108.65], [-44.8, -106.36], [-44.12, -106.27], [-44.17, -102.67], [-44.46, -99.71], [-49.53, -100.38]], [[-56.67, -108.62], [-55.01, -110.18], [-52.07, -113.42], [-47.09, -108.65], [-51.78, -103.87]]] as V2[][]) {
      slab(k, "wood", turn(p), 3.25, C.grey); slab(k, "wood", turn(p), 3.12, C.teak, { down: true });
      const q = turn(p); q.forEach((a, i) => run(k, a, q[(i + 1) % q.length], (L) => k.box("wood", 0, L, 3.08, 3.3, -0.1, 0.02, C.teak, { b: 0.015 })));
      q.forEach(([x, z], i) => { if (i % 2) return; const cx = q.reduce((s, v) => s + v[0], 0) / q.length, cz = q.reduce((s, v) => s + v[1], 0) / q.length, u = x + (cx - x) * 0.08, v = z + (cz - z) * 0.08; k.lathe("wood", u, 0, v, [[0.11, 0], [0.1, 3.12]], fine ? 9 : 4, C.teak); k.solids.push({ a: [u - 0.1, v], b: [u + 0.1, v] }); });
    }
  });
  juice(k, fine);
};

const STAND: V2[] = turn([[-55.2, -140.9], [-59.0, -140.45], [-59.35, -143.1], [-55.5, -143.55]]);
const juice = (k: Kit, fine: boolean) => {
  loop(k, STAND);
  STAND.forEach((a, i) => run(k, a, STAND[(i + 1) % 4], (L) => {
    const holes: Hole[] = [[0.3, L - 0.3, 1.05, 2.45]];
    clad(k, 0, L, 0, 2.8, C.teak, { mat: "brick", holes }); screen(k, 0.05, L - 0.05, 0.05, 1.0, 0.05, fine);
    k.box("wood", 0.1, L - 0.1, 1.0, 1.08, -0.35, 0.32, C.grey, { b: 0.02 });
    if (fine) { const n = Math.round(L / 0.55); for (let j = 0; j < n; j++) { const x = 0.45 + ((L - 0.9) * j) / Math.max(1, n - 1); if ((j + i) % 3 === 0) basket(k, x, 1.08, -0.08, 0.9, C.saffron); else if ((j + i) % 3 === 1) { k.lathe("glass", x, 1.08, 0, [[0.05, 0], [0.06, 0.18]], 8, [0.5, 0.5, 0.5]); k.lathe("soft", x, 1.09, 0, [[0.044, 0], [0.052, 0.14], [0, 0.14]], 8, C.saffron); k.tube("soft", [[x, 1.15, 0], [x + 0.04, 1.34, 0]], 0.006, 4, C.red); } else pot(k, x, 1.08, -0.1, 0.7, C.jade); } lampion(k, 0.5, 2.0, -0.1, 0.3); lampion(k, L - 0.5, 2.0, -0.1, 0.3, 1); }
    awning(k, 0.1, L - 0.1, 2.72, 0.9, 0.35, C.leaf, C.cream, fine);
    if (i % 2 === 0) k.open(() => board(k, "JUICE BAR", "nouveau", L / 2, 2.98, 0.42, 2.5, 0.46, C.dark, C.saffron, fine));
    for (const x of [0.06, L - 0.06]) k.lathe("gloss", x, 0, 0.04, [[0.08, 0], [0.08, 2.85]], fine ? 8 : 4, C.old);
  }));
  const [a, b] = [STAND[0], STAND[2]], c: V2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], q = STAND.findIndex((p, i) => Math.hypot(p[0] - STAND[(i + 1) % 4][0], p[1] - STAND[(i + 1) % 4][1]) > 3.4), p = STAND[q], r = STAND[(q + 1) % 4], yaw = Math.atan2(-(r[1] - p[1]), r[0] - p[0]);
  slab(k, "soft", STAND, 0.12, C.teak); slab(k, "soft", STAND, 2.75, C.dark, { down: true });
  k.at(c[0], 0, c[1], yaw, () => { k.box("wood", -0.9, 0.9, 0.1, 2.75, -0.25, 0.25, C.dark, { b: 0.02 }); if (fine) for (const s of [-1, 1]) for (let i = 0; i < 5; i++) for (const y of [1.2, 1.7]) pot(k, -0.7 + i * 0.35, y, s * 0.4, 0.6, i % 2 ? C.red : C.cream); });
  k.open(() => roof(k, { x: c[0], z: c[1], yaw, w: 6, d: 4.9, y: 2.85, rise: 2.1, ridge: 0.9 }, fine));
};
