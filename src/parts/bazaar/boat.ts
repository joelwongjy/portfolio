import { dim, type Kit, type V2, type V3 } from "../shops/kit";
import { clad, frame, reveal, type Hole } from "../halls/parts";
import { quiet } from "../inn/bits";
import { awning, board, lampion, lath, roof, run, timber } from "./kit";
import { C } from "./look";

export const A: V2 = [-114.01, -87.74], B: V2 = [-85.29, -96.44], LONG = Math.hypot(B[0] - A[0], B[1] - A[1]);
const UX = (B[0] - A[0]) / LONG, UZ = (B[1] - A[1]) / LONG;
export const spot = (x: number, z: number): V2 => [A[0] + UX * x - UZ * z, A[1] + UZ * x + UX * z];
export const DECK = 0.06, X0 = 2, X1 = 28, OUT = 3.2;
const POSTS = [0.2, 4.2, 8.2, 12.2, 17.8, 21.8, 25.8, 29.8], ROWS = [-6.2, -0.15], BACK: [number, number][] = [[8.7, 11.7], [18.3, 21.3]];

export const boat = (k: Kit, fine: boolean) => run(k, A, B, (L) => {
  const wall = (x0: number, x1: number, y0: number, y1: number, holes: Hole[] = []) => clad(k, x0, x1, y0, y1, C.sand, { mat: "brick", holes });
  k.open(() => {
    const seen = (list: V2[]) => { for (let i = 1; i < list.length; i++) k.solids.push({ a: spot(...list[i - 1]), b: spot(...list[i]) }); };
    k.box("wood", X0, X1, DECK - 0.14, DECK, -0.42, OUT, C.grey, { b: 0.01, skip: "bd" });
    if (fine) quiet(k, () => { for (let x = X0; x < X1; x += 0.19) k.box("wood", x + 0.006, x + 0.184, DECK - 0.03, DECK + 0.012, -0.42, OUT + 0.05, dim(C.grey, 0.75 + k.rnd() * 0.5), { b: 0, skip: "db" }); });
    k.box("wood", X0, X1, -0.55, DECK - 0.1, OUT - 0.12, OUT, dim(C.teak, 0.7), { b: 0.02 });
    for (let x = X0; x <= X1 + 0.1; x += 2.6) k.lathe("wood", x, -1.6, OUT + 0.06, [[0.14, 0], [0.14, 1.9], [0.11, 1.98], [0, 2]], fine ? 9 : 5, C.grey);
    const rail = (x0: number, x1: number, z0: number, z1: number) => {
      const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.6)), at = (t: number): V2 => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t];
      for (let i = 0; i <= n; i++) { const [x, z] = at(i / n); k.lathe("wood", x, DECK, z, [[0.055, 0], [0.05, 1.02], [0.06, 1.06], [0, 1.1]], fine ? 7 : 4, C.teak); }
      for (const y of [0.35, 0.68, 1.0]) k.tube("wood", [[x0, DECK + y, z0], [x1, DECK + y, z1]], y > 0.9 ? 0.04 : 0.024, fine ? 6 : 3, y > 0.9 ? C.grey : C.rope);
      seen([[x0, z0], [x1, z1]]);
    };
    rail(X0 + 0.1, 12.4, OUT - 0.12, OUT - 0.12); rail(17.6, X1 - 0.1, OUT - 0.12, OUT - 0.12); rail(X0 + 0.1, X0 + 0.1, 0, OUT - 0.12); rail(X1 - 0.1, X1 - 0.1, 0, OUT - 0.12); rail(12.4, 12.4, 1.5, OUT - 0.12); rail(17.6, 17.6, 1.5, OUT - 0.12);
    rail(0.2, X0, -0.15, 0); rail(X1, L - 0.2, 0, -0.15);
    for (const x of POSTS) for (const z of ROWS) { timber(k, x, z, 0, 3.25, 0.13, C.leaf); for (const s of [-1, 1]) if (x + s * 0.7 > 0 && x + s * 0.7 < L) k.tube("wood", [[x, 2.5, z], [x + s * 0.7, 3.22, z]], 0.06, 4, C.leaf); seen([[x - 0.13, z], [x + 0.13, z]]); }
    k.box("wood", 0, L, 3.2, 3.45, -6.35, 0.05, C.teak, { b: 0.02 });
    if (fine) { for (let x = 0.8; x < L; x += 0.9) k.box("wood", x - 0.05, x + 0.05, 3.05, 3.2, -6.2, 0.5, C.teak, { b: 0.008, skip: "t" }); for (let x = 2.2; x < L; x += 4) { lampion(k, x, 2.2, -0.2, 0.45, 1); lampion(k, x, 2.2, -4.4, 0.45); } }
    const back: Hole[] = BACK.map(([a, b]) => [a, b, 0, 2.7]);
    k.at(0, 0, -6.2, 0, () => { wall(0, L, 0, 3.25, back); for (const h of back) frame(k, h, 0.14, 0.06, C.leaf, { mat: "wood", foot: false }); });
    k.at(L, 0, -6.25, Math.PI, () => { wall(0, L, 0, 3.25, back.map(([a, b, d, e]) => [L - b, L - a, d, e])); for (const [a, b, d, e] of back) frame(k, [L - b, L - a, d, e], 0.14, 0.06, C.leaf, { mat: "wood", foot: false }); });
    seen([[0, -6.2], [BACK[0][0], -6.2]]); seen([[BACK[0][1], -6.2], [BACK[1][0], -6.2]]); seen([[BACK[1][1], -6.2], [L, -6.2]]);
    for (const [x, yaw] of [[0, -Math.PI / 2], [L, Math.PI / 2]] as V2[]) { k.at(x, 0, yaw < 0 ? -6.2 : -0.15, yaw, () => { wall(0, 6.05, 0, 3.25); }); k.at(x + (yaw < 0 ? 0.06 : -0.06), 0, yaw < 0 ? -0.15 : -6.2, -yaw, () => wall(0, 6.05, 0, 3.25)); seen([[x, -6.2], [x, -0.15]]); }
    const storey = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, n: number, m: number) => {
      const sides: [V3, number, number, number][] = [[[x0, 0, z1], 0, x1 - x0, n], [[x1, 0, z1], Math.PI / 2, z1 - z0, m], [[x1, 0, z0], Math.PI, x1 - x0, n], [[x0, 0, z0], -Math.PI / 2, z1 - z0, m]];
      for (const [p, yaw, W, q] of sides) k.at(p[0], 0, p[2], yaw, () => {
        const holes: Hole[] = Array.from({ length: q }, (_, i) => { const c = ((i + 0.5) * W) / q, h = Math.min(0.55, W / q / 2 - 0.35); return [c - h, c + h, y0 + 0.75, y1 - 0.45] as Hole; });
        wall(0, W, y0, y1, holes);
        for (const x of [0.06, W - 0.06]) k.box("wood", x - 0.09, x + 0.09, y0, y1, -0.03, 0.06, C.leaf, { b: 0.012 });
        for (const h of holes) {
          const [a, b, d, e] = h; reveal(k, h, 0.12, C.leaf, "wood"); frame(k, h, 0.09, 0.045, C.leaf, { mat: "wood" }); k.quad("soft", [a, d, -0.12], [b, d, -0.12], [b, e, -0.12], [a, e, -0.12], C.black);
          for (const s of [-1, 1]) { const u = s < 0 ? a - 0.12 - (b - a) / 2 : b + 0.12; k.box("paint", u, u + (b - a) / 2, d - 0.04, e + 0.04, 0.02, 0.055, C.leaf, { b: 0.008 }); if (fine) for (let y = d + 0.05; y < e - 0.04; y += 0.085) k.quad("paint", [u + 0.05, y, 0.078], [u + (b - a) / 2 - 0.05, y, 0.078], [u + (b - a) / 2 - 0.05, y + 0.075, 0.057], [u + 0.05, y + 0.075, 0.057], dim(C.leaf, 0.85)); }
          if (fine) { for (let i = 1; i < 3; i++) k.box("paint", a + ((b - a) * i) / 3 - 0.018, a + ((b - a) * i) / 3 + 0.018, d, e, -0.11, -0.07, C.white, { b: 0.004 }); for (let i = 1; i < 3; i++) k.box("paint", a, b, d + ((e - d) * i) / 3 - 0.018, d + ((e - d) * i) / 3 + 0.018, -0.11, -0.07, C.white, { b: 0.004 }); }
        }
      });
    };
    storey(2, 27.8, -6, -1.6, 3.45, 6.0, 8, 2);
    k.box("wood", 1, 28.8, 3.42, 3.5, -1.6, 0.15, C.grey, { b: 0.01 });
    for (let i = 0; i <= 8; i++) { const x = 1.1 + (27.6 * i) / 8; timber(k, x, 0.05, 3.5, 5.75, 0.06, C.leaf); if (i < 8) { const x1 = 1.1 + (27.6 * (i + 1)) / 8; k.box("wood", x, x1, 4.38, 4.47, 0, 0.1, C.leaf, { b: 0.01 }); if (fine) lath(k, x + 0.08, x1 - 0.08, 3.62, 4.34, 0.05, 0.26, C.white); else k.quad("wood", [x, 3.62, 0.05], [x1, 3.62, 0.05], [x1, 4.38, 0.05], [x, 4.38, 0.05], C.white); } }
    roof(k, { x: 14.9, z: -3.0, w: 29.2, d: 7.6, y: 5.72, rise: 2.05, ridge: 11.6, mat: "tile" }, fine);
    storey(7.9, 11.7, -5.0, -1.2, 6.2, 8.6, 1, 1);
    roof(k, { x: 9.8, z: -3.1, w: 5.4, d: 5.4, y: 8.4, rise: 1.7, ridge: 0.2, mat: "tile" }, fine);
    k.lathe("wood", 9.8, 10.0, -3.1, [[0.05, 0], [0.04, 2.2], [0, 2.25]], 6, C.white);
    roof(k, { x: 15, z: 1.35, w: 7.4, d: 3.6, y: 2.95, rise: 0.9, ridge: 3.1, mat: "tile", c: C.leaf }, fine);
    for (const x of [11.8, 18.2]) { timber(k, x, 2.7, DECK, 3, 0.08, C.leaf); }
    board(k, "RIVER LAUNCHES", "circus", 15, 5.85, 0.45, 6.2, 0.8, C.leaf, C.cream, fine);
    k.at(L, 0, -6.35, Math.PI, () => { board(k, "RIVER LAUNCHES", "circus", L - 10, 3.62, 0.0, 6.6, 0.85, C.leaf, C.cream, fine); awning(k, L - 21.6, L - 18.0, 3.0, 1.3, 0.5, C.leaf, C.cream, fine); awning(k, L - 12.0, L - 8.4, 3.0, 1.3, 0.5, C.leaf, C.cream, fine); });
    const crate = (x: number, z: number, s: number) => { k.box("wood", x - s, x + s, DECK, DECK + s * 1.6, z - s, z + s, C.sand, { b: 0.02 }); if (fine) for (const y of [0.1, 1.4]) k.box("wood", x - s - 0.02, x + s + 0.02, DECK + y * s, DECK + (y + 0.2) * s, z - s - 0.02, z + s + 0.02, C.teak, { b: 0.01 }); k.solids.push({ a: spot(x - s, z + s), b: spot(x + s, z + s) }); };
    crate(3.2, 0.7, 0.42); crate(4.2, 0.55, 0.32); crate(26.6, 0.7, 0.4);
    for (const x of [5.4, 24.6]) k.lathe("wood", x, DECK, 0.6, [[0.27, 0], [0.33, 0.4], [0.27, 0.82], [0.25, 0.82], [0, 0.78]], fine ? 14 : 6, C.teak);
  });
});

export const shelter = (k: Kit, fine: boolean) => k.open(() => {
  roof(k, { x: -90.6, z: -104.9, yaw: 0.3, w: 9.6, d: 6, y: 2.95, rise: 1.6, ridge: 3, }, fine);
  k.at(-90.6, 0, -104.9, 0.3, () => { for (const x of [-4, 0, 4]) for (const z of [-2.3, 2.3]) { k.lathe("wood", x, 0, z, [[0.12, 0], [0.1, 3]], fine ? 9 : 4, C.teak); const p = k.world(x, 0, z); k.solids.push({ a: [p[0] - 0.12, p[2]], b: [p[0] + 0.12, p[2]] }); if (fine) lampion(k, x + 0.5, 2.15, z, 0.4, 1); } });
});
