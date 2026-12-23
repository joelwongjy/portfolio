import { dim, mix, type Kit, type Rgb, type V2, type V3 } from "../shops/kit";
import { word } from "../inn/bits";
import { cane, lampion, lash, roof, run } from "./kit";
import { C } from "./look";

export const PIERS: V2[] = [[-61.9, -151.2], [-59.7, -142.4]];

export const carved = (k: Kit, x: number, z: number, h: number, r: number, fine: boolean, a: Rgb, b: Rgb) => {
  const seg = fine ? 12 : 6, n = Math.max(3, Math.round(h / 0.62)), u = h / n, prof: V2[] = [[r * 1.12, 0]], col: Rgb[] = [];
  for (let i = 0; i < n; i++) { const y = i * u, q = i % 3; if (q === 0) { prof.push([r * 1.12, y + u * 0.2], [r, y + u * 0.3], [r, y + u * 0.8], [r * 1.12, y + u]); col.push(C.teak, a, dim(C.teak, 1.2), C.teak); } else if (q === 1) { prof.push([r * 0.86, y + u * 0.16], [r * 1.04, y + u * 0.5], [r * 0.86, y + u * 0.84], [r * 1.1, y + u]); col.push(C.dark, b, b, C.dark); } else { prof.push([r * 0.94, y + u * 0.12], [r * 0.94, y + u * 0.88], [r * 1.12, y + u]); col.push(C.teak, dim(C.teak, 1.3), a); } }
  k.lathe("wood", x, 0, z, prof, seg, col);
  if (!fine) return;
  for (let i = 0; i < n; i++) {
    const y = i * u; if (i % 3 === 0) for (let j = 0; j < 8; j++) { const t = (j * Math.PI) / 4; k.at(x + Math.cos(t) * r * 0.99, y + u * 0.55, z + Math.sin(t) * r * 0.99, Math.PI / 2 - t, () => k.extrude("wood", [[0, -u * 0.22], [r * 0.3, 0], [0, u * 0.22], [-r * 0.3, 0]], [], -0.02, 0.035, j % 2 ? b : C.cream, { b: 0.012 })); }
    if (i % 3 === 2) for (let j = 0; j < 12; j++) { const t = (j * Math.PI) / 6; k.at(x + Math.cos(t) * r * 0.93, y + u * 0.5, z + Math.sin(t) * r * 0.93, Math.PI / 2 - t, () => k.box("wood", -r * 0.1, r * 0.1, -u * 0.3, u * 0.3, -0.02, 0.04, j % 2 ? C.dark : C.teak, { b: 0.012 }), 0, 0.35); }
  }
};

export const gate = (k: Kit, fine: boolean) => {
  for (const [x, z] of PIERS) k.solids.push(...[0, 1, 2, 3].map((i) => { const c: V2[] = [[-0.85, -0.85], [0.85, -0.85], [0.85, 0.85], [-0.85, 0.85]], p = c[i], q = c[(i + 1) % 4]; return { a: [x + p[0], z + p[1]] as V2, b: [x + q[0], z + q[1]] as V2 }; }));
  run(k, PIERS[1], PIERS[0], (L) => k.open(() => {
    for (const x of [0, L]) {
      for (const [q, s] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]] as V2[]) carved(k, x + q, s, 4.75, 0.17, fine, C.jade, C.red);
      k.box("wood", x - 0.85, x + 0.85, 0, 0.5, -0.85, 0.85, dim(C.grey, 0.8), { b: 0.05 }); k.box("wood", x - 0.75, x + 0.75, 0.5, 0.6, -0.75, 0.75, C.teak, { b: 0.02 });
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
      word(k, "ADVENTURELAND", "nouveau", 0.56, 0, 4.49, 0.79, 0.07, C.saffron, { max: 4.9, side: C.red, keep: 0.006 });
      for (const x of [-2.75, 2.75]) for (const y of [4.0, 4.98]) lash(k, x, y, 0.83, 0.07);
      for (const x of [-1.9, 1.9]) k.tube("iron", [[x, 4.98, 0.75], [x, 5.4, 0.6]] as V3[], 0.018, 4, C.black);
    });
    if (fine) for (const s of [-1, 1]) for (const x of [0.8, L - 0.8]) { const d = x < 1 ? 1 : -1; k.tube("gloss", [[x, 3.1, s * 0.55], [x + d * 0.75, 4.0, s * 0.55], [x + d * 1.3, 4.4, s * 0.55]], 0.05, 6, mix(C.cane, C.old, 0.4)); }
  }));
};
