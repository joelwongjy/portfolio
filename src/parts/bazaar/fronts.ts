import { clad, frame, reveal, room, type Hole } from "../halls/parts";
import { dim, rgb, type Kit, type Rgb, type V2 } from "../shops/kit";
import { quiet } from "../inn/bits";
import { awning, basket, board, lampion, lath, pot, roof, run } from "./kit";
import { C } from "./look";

export type Front = { a: V2; b: V2; h: number; wall: Rgb; trim: Rgb; cloth: [Rgb, Rgb]; door?: number[]; sign?: string; font?: string; top: "thatch" | "tin" | "flat"; balcony?: number[]; low?: boolean; bay?: number; over?: number; shut?: Rgb; food?: boolean };
const DYES: Rgb[] = [C.red, C.saffron, C.jade, C.indigo, C.rose, C.leaf, C.cream, C.ochre];

const shutter = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, c: Rgb, fine: boolean) => {
  k.box("paint", x0, x1, y0, y1, z, z + 0.035, c, { b: 0.006, skip: "b" }); if (!fine) return;
  const n = Math.round((y1 - y0 - 0.16) / 0.075);
  for (let i = 0; i < n; i++) { const y = y0 + 0.08 + (i * (y1 - y0 - 0.16)) / n; k.quad("paint", [x0 + 0.05, y, z + 0.06], [x1 - 0.05, y, z + 0.06], [x1 - 0.05, y + 0.066, z + 0.037], [x0 + 0.05, y + 0.066, z + 0.037], dim(c, 0.86)); }
};
const wares = (k: Kit, x0: number, x1: number, seed: number) => {
  const W = x1 - x0, z = -1.55;
  k.box("wood", x0 + 0.08, x1 - 0.08, 0, 0.82, -0.95, -0.4, C.teak, { b: 0.012, skip: "d" });
  for (const y of [1.35, 1.95]) k.box("wood", x0, x1, y, y + 0.04, z - 0.2, z + 0.16, C.teak, { b: 0.004, skip: "lr" });
  const n = Math.round(W / 0.36);
  for (let i = 0; i < n; i++) {
    const x = x0 + (W * (i + 0.5)) / n, c = DYES[(i * 3 + seed) % 8], d = DYES[(i + seed * 2 + 3) % 8];
    if ((i + seed) % 3 === 0) basket(k, x, 0.82, -0.68, 0.95, c); else if ((i + seed) % 3 === 1) pot(k, x, 0.82, -0.7, 0.8 + k.rnd() * 0.3, d); else for (let j = 0; j < 4; j++) k.box("soft", x - 0.15, x + 0.15, 0.82 + j * 0.055, 0.87 + j * 0.055, -0.86, -0.5, DYES[(i + j * 3 + seed) % 8], { b: 0 });
    pot(k, x, 1.39, z, 0.7 + k.rnd() * 0.4, c); for (let j = 0; j < 3; j++) k.lathe("soft", x + (j - 1) * 0.1, 1.99, z + 0.05, [[0.045, 0], [0.045, 0.34], [0, 0.35]], 6, DYES[(i * 2 + j + seed) % 8]);
  }
  for (let i = 0; i < 3; i++) { const x = x0 + (W * (i + 0.5)) / 3; if ((seed + i) % 2) k.grid("soft", 5, 3, (u, v) => [x - 0.24 + u * 0.48, 1.75 + v * 0.85, -0.3 + Math.sin(u * 14) * 0.02], DYES[(seed + i * 3) % 8]); else lampion(k, x, 2.1, -0.4, 0.25, i); }
  k.lamp((x0 + x1) / 2, 2.35, -0.7, [1.9, 1.25, 0.68], 1.5);
};

const cook = (k: Kit, x0: number, x1: number, seed: number) => {
  const W = x1 - x0, n = Math.round(W / 0.16);
  k.box("iron", x0 + 0.1, x1 - 0.1, 0.4, 0.98, -1.5, -0.95, C.black, { b: 0.02 }); k.box("globe", x0 + 0.16, x1 - 0.16, 0.985, 0.995, -1.44, -1.02, [0.95, 0.24, 0.05], { b: 0 });
  for (let i = 0; i < n; i++) { const x = x0 + 0.12 + ((W - 0.24) * i) / (n - 1); k.tube("iron", [[x, 1.04, -1.46], [x, 1.04, -1.0]], 0.007, 3, C.black); }
  for (let i = 0; i < n; i++) { const x = x0 + 0.2 + ((W - 0.4) * i) / (n - 1), c = [rgb("#7a3a1c"), rgb("#8f5122"), rgb("#5f7a2c")][(i + seed) % 3]; k.tube("wood", [[x, 1.07, -1.42], [x, 1.07, -0.86]], 0.005, 3, C.cane); for (let j = 0; j < 4; j++) k.box("gloss", x - 0.028, x + 0.028, 1.045, 1.1, -1.4 + j * 0.095, -1.32 + j * 0.095, dim(c, 0.8 + k.rnd() * 0.5), { b: 0, skip: "d" }); }
  k.extrude("iron", [[x0 + 0.05, 1.95], [x1 - 0.05, 1.95], [x1 - 0.35, 2.55], [x0 + 0.35, 2.55]], [], -1.6, -0.9, C.tin, { b: 0.02 });
  k.box("wood", x0, x1, 0.8, 0.86, -0.7, -0.24, C.teak, { b: 0.01 });
  for (let i = 0; i < 5; i++) { const x = x0 + 0.2 + ((W - 0.4) * i) / 4; if (i % 2) basket(k, x, 0.86, -0.45, 0.8, [C.saffron, C.red, C.leaf][(i + seed) % 3]); else { k.lathe("soft", x, 0.86, -0.45, [[0.13, 0], [0.16, 0.015], [0.16, 0.025], [0, 0.015]], 12, C.cream); for (let j = 0; j < 3; j++) k.tube("soft", [[x - 0.12, 0.905, -0.5 + j * 0.05], [x + 0.12, 0.905, -0.5 + j * 0.05]], 0.02, 5, rgb("#80421f")); } }
  k.lamp((x0 + x1) / 2, 1.3, -1.15, [2.4, 1.0, 0.3], 1.2); k.lamp((x0 + x1) / 2, 2.4, -0.6, [1.7, 1.2, 0.7], 1.4); lampion(k, x0 + 0.35, 2.05, -0.5, 0.3, 1); lampion(k, x1 - 0.35, 2.05, -0.5, 0.3, 1);
};

export const front = (k: Kit, f: Front, fine: boolean, seed: number) => run(k, f.a, f.b, (L) => {
  const n = Math.max(1, Math.round(L / (f.bay ?? 2.9))), w = L / n, ground: Hole[] = [], up: Hole[] = [], tall = !f.low;
  for (let i = 0; i < n; i++) { const m = (i + 0.5) * w, g = Math.min(1.1, w / 2 - 0.28); ground.push([m - g, m + g, f.door?.includes(i) ? 0.02 : 0.02, 2.62]); if (tall) { const u = Math.min(0.5, w / 2 - 0.55); up.push([m - u, m + u, f.balcony?.includes(i) ? 3.55 : 4.0, 5.5]); } }
  clad(k, 0, L, 0, f.h, f.wall, { holes: [...ground, ...up], mat: "plaster" });
  ground.forEach((h, i) => {
    const [a, b, d, e] = h;
    reveal(k, h, 0.24, dim(f.wall, 0.9), "plaster", false); frame(k, h, 0.12, 0.05, f.trim, { mat: "wood", foot: false });
    room(k, a - 0.1, b + 0.1, d, e + 0.3, -0.24, -1.85, dim(C.ochre, 0.5), { floor: dim(C.teak, 0.7), roof: C.dark });
    if (fine) quiet(k, () => (f.food ? cook : wares)(k, a, b, seed + i * 2));
    if (f.door?.includes(i)) { if (fine) for (const [x, s] of [[a, 1], [b, -1]]) k.at(x, 0, -0.05, s > 0 ? 0.25 : Math.PI - 0.25, () => { k.box("wood", 0, 0.62, 0.04, 2.5, -0.025, 0.025, f.trim, { b: 0.01 }); for (const y of [0.3, 1.4]) k.box("wood", 0.1, 0.52, y, y + 0.9, -0.035, 0.035, dim(f.trim, 0.75), { b: 0.01 }); }); }
    else { k.box("wood", a, b, 0, 0.72, -0.16, -0.02, f.trim, { b: 0.01, skip: "d" }); k.box("wood", a - 0.05, b + 0.05, 0.72, 0.79, -0.24, 0.14, dim(f.trim, 0.8), { b: 0.012 }); if (fine) lath(k, a + 0.06, b - 0.06, 0.12, 0.64, 0.0, 0.17, dim(f.trim, 1.25)); }
    awning(k, a - 0.22, b + 0.22, 3.12, 1.15, 0.62, f.cloth[0], f.cloth[1], fine);
  });
  if (tall) {
    k.box("wood", -0.02, L + 0.02, 3.24, 3.42, 0, 0.09, f.trim, { b: 0.015, skip: "b" });
    up.forEach((h, i) => {
      const [a, b, d, e] = h, g = b - a; reveal(k, h, 0.16, dim(f.wall, 0.9), "plaster"); frame(k, h, 0.08, 0.04, f.trim, { mat: "wood", foot: !f.balcony?.includes(i) });
      k.quad("soft", [a, d, -0.16], [b, d, -0.16], [b, e, -0.16], [a, e, -0.16], C.black); if (fine) { k.box("paint", a, b, (d + e) / 2, (d + e) / 2 + 0.05, -0.15, -0.1, f.cloth[0], { b: 0.004 }); k.box("paint", (a + b) / 2 - 0.025, (a + b) / 2 + 0.025, d, e, -0.15, -0.1, f.cloth[0], { b: 0.004 }); k.quad("glass", [a, d, -0.12], [b, d, -0.12], [b, e, -0.12], [a, e, -0.12], [k.rnd(), k.rnd(), k.rnd()], { e: true }); }
      shutter(k, a - 0.1 - g / 2, a - 0.1, d, e, 0.02, f.shut ?? f.cloth[0], fine); shutter(k, b + 0.1, b + 0.1 + g / 2, d, e, 0.02, f.shut ?? f.cloth[0], fine);
      if (!f.balcony?.includes(i)) return;
      const x0 = i * w + 0.18, x1 = (i + 1) * w - 0.18, z = 0.95; k.box("wood", x0, x1, 3.4, 3.5, 0, z, dim(f.trim, 0.8), { b: 0.012 });
      for (const x of [x0 + 0.05, x1 - 0.05]) { k.box("wood", x - 0.05, x + 0.05, 3.5, 5.75, z - 0.1, z, f.trim, { b: 0.01, skip: "d" }); k.tube("wood", [[x, 2.95, 0.03], [x, 3.4, 0.7]], 0.045, 4, f.trim); if (fine) k.box("wood", x - 0.03, x + 0.03, 4.36, 4.43, 0, z - 0.1, f.trim, { b: 0.006 }); }
      k.box("wood", x0, x1, 4.36, 4.44, z - 0.09, z - 0.01, f.trim, { b: 0.01 }); if (fine) lath(k, x0 + 0.1, x1 - 0.1, 3.6, 4.33, z - 0.05, 0.2, f.trim); else k.quad("wood", [x0, 3.6, z - 0.05], [x1, 3.6, z - 0.05], [x1, 4.36, z - 0.05], [x0, 4.36, z - 0.05], dim(f.trim, 0.8));
      awning(k, x0 - 0.08, x1 + 0.08, 6.0, 1.15, 0.3, f.cloth[1], f.cloth[0], fine);
    });
  }
  if (fine) for (let i = 0; i <= n; i++) { const x = Math.min(L - 0.16, Math.max(0.16, i * w)); k.tube("iron", [[x, 2.75, 0], [x, 2.82, 0.2], [x, 2.72, 0.32]], 0.012, 4, C.black); lampion(k, x, 2.18, 0.32, 0.18, i); }
  k.box("wood", -0.05, L + 0.05, f.h - 0.03, f.h + 0.12, -0.25, 0.1, f.trim, { b: 0.015 });
  if (f.top !== "flat") k.open(() => roof(k, { x: L / 2, z: -0.35 - (f.over ?? 0), w: L + 0.7, d: 2.6, y: f.h - 0.35, rise: 1.15, mat: f.top === "tin" ? "tile" : "stone", ridge: L / 2 + 0.35, courses: f.top === "tin" ? 1 : fine ? 2 : 1 }, fine));
  if (f.sign) { const W = Math.min(L * 0.8, f.sign.length * 0.36 + 0.6), y = tall ? f.h + 0.42 : f.h + 0.72, z = tall ? 0.72 : 1.35; board(k, f.sign, f.font ?? "circus", L / 2, y, z, W, 0.66, C.dark, C.saffron, fine); for (const s of [-1, 1]) k.box("wood", L / 2 + s * W * 0.36 - 0.05, L / 2 + s * W * 0.36 + 0.05, f.h - 0.3, y + 0.2, z - 0.1, z, f.trim, { b: 0.01 }); }
});
