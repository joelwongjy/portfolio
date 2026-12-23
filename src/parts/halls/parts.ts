import * as T from "three";

import { dim, mix, NO, rgb, type Kit, type Mat, type Rgb, type V2, type V3 } from "../shops/kit";

export const C = {
  white: rgb("#ece8df"), warm: rgb("#dcd4c4"), teal: rgb("#1a98ae"), orange: rgb("#ab5a22"), ball: rgb("#d2581f"), yellow: rgb("#eaa410"), slate: rgb("#363944"), dark: rgb("#14161c"),
  lavender: rgb("#b3b9c6"), mauve: rgb("#9199ac"), sky: rgb("#8db6da"), mid: rgb("#6484a4"), deep: rgb("#323f5a"), navy: rgb("#1b2a4a"), silver: rgb("#c2c6cb"), steel: rgb("#aab0b6"), cream: rgb("#e4d8bd"), pale: rgb("#a9cde2"),
};
export const GLOW: Rgb = [1, 0.86, 0.62], COOL: Rgb = [0.45, 0.72, 1.1];

export const place = (k: Kit, p: V2, q: V2, make: (L: number) => void) => {
  const L = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / L, z = (q[1] - p[1]) / L, keep = k.m, was = k.base, out = k.outside;
  k.m = new T.Matrix4().set(x, 0, -z, p[0], 0, 1, 0, 0, z, 0, x, p[1], 0, 0, 0, 1); k.base = k.m; k.outside = false; make(L); k.m = keep; k.base = was; k.outside = out;
};
export const lerp = (p: V2, q: V2, t: number): V2 => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
export const smooth = (pts: V2[], n: number): V2[] => {
  const c = new T.CatmullRomCurve3(pts.map(([x, z]) => new T.Vector3(x, 0, z)), false, "centripetal");
  return c.getSpacedPoints(n).map((p) => [p.x, p.z] as V2);
};
export const solid = (k: Kit, pts: V2[]) => { for (let i = 1; i < pts.length; i++) k.solids.push({ a: pts[i - 1], b: pts[i] }); };

export const ledge = (k: Kit, x0: number, x1: number, z: number, z0 = 0) => { const p = (x: number, d: number): V2 => { const w = k.world(x, 0, d); return [w[0], w[2]]; }; solid(k, [p(x0, z0), p(x0, z), p(x1, z), p(x1, z0)]); };
export type Hole = [number, number, number, number];
export const clad = (k: Kit, x0: number, x1: number, y0: number, y1: number, c: Rgb, o: { holes?: Hole[]; mat?: Mat; z?: number; step?: number; block?: boolean; uv?: number } = {}) => {
  const holes = o.holes ?? [], z = o.z ?? 0, step = o.step ?? 1.8, cuts = (a: number, b: number, at: number[]) => {
    const s = [...new Set([a, b, ...at.filter((v) => v > a && v < b)])].sort((p, q) => p - q), out: number[] = [s[0]];
    for (let i = 1; i < s.length; i++) { const n = Math.max(1, Math.round((s[i] - s[i - 1]) / step)); for (let j = 1; j <= n; j++) out.push(s[i - 1] + ((s[i] - s[i - 1]) * j) / n); }
    return out;
  };
  const xs = cuts(x0, x1, holes.flatMap((h) => [h[0], h[1]])), ys = cuts(y0, y1, holes.flatMap((h) => [h[2], h[3]])), u = o.uv ?? 0;
  for (let i = 1; i < xs.length; i++) for (let j = 1; j < ys.length; j++) {
    const a = xs[i - 1], b = xs[i], d = ys[j - 1], e = ys[j], mx = (a + b) / 2, my = (d + e) / 2;
    if (holes.some((h) => mx > h[0] && mx < h[1] && my > h[2] && my < h[3])) continue;
    const lid = Math.min(y1, ...holes.filter((h) => mx > h[0] && mx < h[1] && h[2] >= e - 1e-4).map((h) => h[2]));
    k.quad(o.mat ?? "plaster", [a, d, z], [b, d, z], [b, e, z], [a, e, z], c, { uv: [[a + u, d], [b + u, d], [b + u, e], [a + u, e]], e: [[NO, NO, NO, lid - d], [NO, NO, NO, lid - d], [NO, NO, NO, lid - e], [NO, NO, NO, lid - e]] });
  }
  if (o.block !== false) k.block([x0, y0, z - 0.05], [x1 - x0, 0, 0], [0, y1 - y0, 0]);
};
export const reveal = (k: Kit, h: Hole, depth: number, c: Rgb, mat: Mat = "paint", sill = true) => {
  const [a, b, d, e] = h, z = -depth;
  k.quad(mat, [a, d, 0], [a, d, z], [a, e, z], [a, e, 0], c); k.quad(mat, [b, d, z], [b, d, 0], [b, e, 0], [b, e, z], c); k.quad(mat, [a, e, z], [b, e, z], [b, e, 0], [a, e, 0], c);
  if (sill) k.quad(mat, [a, d, 0], [b, d, 0], [b, d, z], [a, d, z], c);
};
export const frame = (k: Kit, h: Hole, w: number, d: number, c: Rgb, o: { mat?: Mat; z?: number; foot?: boolean } = {}) => {
  const [a, b, y0, y1] = h, m = o.mat ?? "paint", z = o.z ?? 0, foot = o.foot === false ? 0 : w;
  k.box(m, a - w, a, y0 - foot, y1 + w, z, z + d, c, { b: 0.012, skip: "b" }); k.box(m, b, b + w, y0 - foot, y1 + w, z, z + d, c, { b: 0.012, skip: "b" });
  k.box(m, a, b, y1, y1 + w, z, z + d, c, { b: 0.012, skip: "blr" }); if (foot) k.box(m, a, b, y0 - w, y0, z, z + d, c, { b: 0.012, skip: "blr" });
};
export const room = (k: Kit, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Rgb, o: { floor?: Rgb; roof?: Rgb; ends?: string } = {}) => {
  const f = o.floor ?? dim(c, 0.6), t = o.roof ?? dim(c, 0.7), ends = o.ends ?? "lr";
  k.quad("soft", [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], c, { block: true });
  k.quad("soft", [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], f, { block: true }); k.quad("soft", [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], t, { block: true });
  if (ends.includes("l")) k.quad("soft", [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], c, { block: true });
  if (ends.includes("r")) k.quad("soft", [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], c, { block: true });
};
export const pane = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number) => k.quad("glass", [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [k.rnd(), k.rnd(), k.rnd()], { e: true });
export const art = (k: Kit, mat: Mat, at: Hole, uv: Hole, z: number, c: Rgb = [1, 1, 1]) => {
  const [u0, u1, v0, v1] = [uv[0] / 2048, uv[1] / 2048, 1 - uv[3] / 2048, 1 - uv[2] / 2048];
  k.quad(mat, [at[0], at[2], z], [at[1], at[2], z], [at[1], at[3], z], [at[0], at[3], z], c, { uv: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] });
};
const PICTURES: Hole[] = [[1536, 1792, 1216, 1536], [1792, 2048, 1216, 1536], [1007, 1327, 722, 1122], [177, 437, 145, 470], [86, 406, 1030, 1430]];
export const poster = (k: Kit, x: number, y: number, w: number, which: number, z: number, c: Rgb) => { const h = w * 1.25; art(k, "print", [x - w / 2, x + w / 2, y, y + h], PICTURES[which], z + 0.02); frame(k, [x - w / 2, x + w / 2, y, y + h], 0.07, 0.06, c, { z }); };
export const slab = (k: Kit, mat: Mat, pts: V2[], y: number, c: Rgb, o: { down?: boolean; uv?: (x: number, z: number) => V2; lit?: boolean } = {}) => {
  const tris = T.ShapeUtils.triangulateShape(pts.map(([x, z]) => new T.Vector2(x, z)), []), s = k.soup(mat), ids = pts.map(([x, z]) => k.put(s, [x, y, z], [0, o.down ? -1 : 1, 0], ...(o.uv ? o.uv(x, z) : ([x, z] as V2)), c));
  for (const [a, b, d] of tris) {
    const u = (pts[b][0] - pts[a][0]) * (pts[d][1] - pts[a][1]) - (pts[b][1] - pts[a][1]) * (pts[d][0] - pts[a][0]);
    if (u > 0 === Boolean(o.down)) s.tri(ids[a], ids[b], ids[d]); else s.tri(ids[a], ids[d], ids[b]);
  }
};
export const lampDisc = (k: Kit, x: number, y: number, z: number, r: number, c: Rgb = GLOW) => { k.lathe("globe", x, y - 0.012, z, [[0, 0], [r, 0], [r, 0.012]], 12, c); k.lathe("iron", x, y - 0.03, z, [[r, 0.03], [r, 0], [r * 1.25, 0], [r * 1.25, 0.03]], 12, C.steel); };

export const mast = (k: Kit, x: number, z: number, y0: number, y1: number, top: Rgb, lattice: boolean, fine: boolean, tip = 4.4) => {
  const seg = fine ? 14 : 6;
  if (lattice) { for (const q of [-0.2, 0.2]) k.tube("paint", [[x + q, y0, z], [x + q, y1, z]], 0.075, fine ? 8 : 4, C.silver); if (fine) for (let y = y0 + 0.4; y < y1; y += 0.62) { k.box("paint", x - 0.27, x + 0.27, y, y + 0.09, z - 0.06, z + 0.06, C.silver, { b: 0.01 }); k.tube("paint", [[x - 0.2, y + 0.09, z + 0.03], [x + 0.2, y + 0.62, z + 0.03]], 0.02, 4, C.steel); } }
  else { k.lathe("paint", x, 0, z, [[0.115, y0], [0.115, y1]], seg, C.silver); if (fine) for (let y = y0 + 1.6; y < y1; y += 2.4) k.lathe("paint", x, y, z, [[0.115, 0], [0.145, 0.01], [0.145, 0.12], [0.115, 0.13]], seg, C.silver); }
  k.lathe("paint", x, y1, z, Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 8; return [Math.cos(a) * (lattice ? 0.22 : 0.36), (1 + Math.sin(a)) * (lattice ? 0.22 : 0.34)] as V2; }), fine ? 20 : 8, top);
  const b = y1 + 0.4; k.lathe("paint", x, b, z, [[0.06, 0], [0.045, tip * 0.45], [0.02, tip * 0.7], [0.006, tip]], 6, C.white);
  if (!fine) return;
  const ring = (y: number, r: number, tilt: number, t = 0.022) => k.tube("paint", Array.from({ length: 20 }, (_, i) => { const a = (i * Math.PI) / 10; return [x + Math.cos(a) * r, y + Math.sin(a) * r * tilt, z + Math.sin(a) * r * 0.99] as V3; }), t, 5, C.silver, true);
  if (lattice) for (let i = 0; i < 5; i++) ring(y1 - 0.1 + i * 0.24, 0.42 - i * 0.055, 0.12, 0.026); else for (const y of [b + tip * 0.2, b + tip * 0.34]) { ring(y, 0.21, 0.1); ring(y + 0.09, 0.21, 0.1); k.box("iron", x - 0.2, x + 0.2, y + 0.03, y + 0.07, z - 0.012, z + 0.012, C.white, { b: 0 }); }
};
export const hoop = (k: Kit, x: number, y: number, z: number, r: number, c: Rgb) => { for (const h of [0, 0.13]) k.tube("iron", Array.from({ length: 20 }, (_, i) => [x + Math.cos((i * Math.PI) / 10) * r, y + h, z + Math.sin((i * Math.PI) / 10) * r] as V3), 0.019, 5, c, true); for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; k.tube("iron", [[x, y + 0.06, z], [x + Math.cos(a) * r, y + 0.06, z + Math.sin(a) * r]], 0.011, 4, c); } };

export const toyRocket = (k: Kit, x: number, y: number, z: number, h: number, c: Rgb, fin: Rgb, seg = 12) => {
  k.lathe("gloss", x, y + h * 0.12, z, ([[0.05, 0], [0.07, 0.02], [0.105, 0.18], [0.12, 0.34], [0.105, 0.52], [0.06, 0.7], [0.018, 0.82], [0.01, 0.88]] as V2[]).map(([r, t]) => [r * h, t * h]), seg, [c, c, fin, c, c, c, fin]);
  for (let i = 0; i < 3; i++) k.at(x, y, z, (i * Math.PI * 2) / 3 + 0.4, () => k.extrude("gloss", [[0.05 * h, 0.16 * h], [0.09 * h, 0.4 * h], [0.17 * h, 0.2 * h], [0.2 * h, 0], [0.16 * h, 0.02 * h]], [], -0.008 * h, 0.012 * h, fin, { b: 0, back: true }));
};
export const robot = (k: Kit, x: number, y: number, z: number, h: number, c: Rgb, yaw = 0) => k.at(x, y, z, yaw, () => {
  const b = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, col: Rgb) => k.box("gloss", x0 * h, x1 * h, y0 * h, y1 * h, z0 * h, z1 * h, col, { b: 0.006 });
  b(-0.2, 0.2, 0.3, 0.68, -0.13, 0.13, c); b(-0.13, 0.13, 0.72, 0.95, -0.11, 0.11, C.silver); for (const s of [-1, 1]) { b(s * 0.12 - 0.07, s * 0.12 + 0.07, 0, 0.3, -0.09, 0.12, C.silver); b(s * 0.26 - 0.045, s * 0.26 + 0.045, 0.28, 0.66, -0.05, 0.06, dim(c, 0.7)); k.lathe("globe", s * 0.06 * h, 0.85 * h, 0.112 * h, [[0, 0.026 * h], [0.024 * h, 0], [0, -0.026 * h]], 8, [1, 0.7, 0.25]); }
  b(-0.12, 0.12, 0.42, 0.6, 0.13, 0.142, C.yellow); k.lathe("iron", 0, 0.95 * h, 0, [[0.01 * h, 0], [0.01 * h, 0.1 * h], [0.03 * h, 0.12 * h], [0, 0.15 * h]], 6, C.silver);
});
export const globe = (k: Kit, x: number, y: number, z: number, r: number, c: Rgb) => { k.lathe("iron", x, y, z, [[r * 0.6, 0], [r * 0.55, 0.02], [0.012, 0.05], [0.012, r * 0.5]], 12, C.steel); k.lathe("gloss", x, y + r * 0.45, z, Array.from({ length: 9 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 8; return [Math.cos(a) * r, (1 + Math.sin(a)) * r] as V2; }), 16, [c, mix(c, C.cream, 0.4), c, dim(c, 0.7), mix(c, C.cream, 0.6), c, dim(c, 0.8), c]); k.tube("iron", Array.from({ length: 18 }, (_, i) => { const a = (i * Math.PI) / 9; return [x + Math.cos(a) * r * 1.55, y + r * 1.45 + Math.cos(a) * r * 0.4, z + Math.sin(a) * r * 1.5] as V3; }), 0.008, 5, C.yellow, true); };
export const boxes = (k: Kit, x: number, y: number, z: number, n: number) => { let h = y; for (let i = 0; i < n; i++) { const w = 0.3 - i * 0.03 + k.rnd() * 0.05, t = 0.15 + k.rnd() * 0.05, id = Math.floor(k.rnd() * 4), col = [rgb("#a83c22"), rgb("#174a80"), rgb("#d9922f"), rgb("#2b7c78")][id]; k.at(x, h, z, (k.rnd() - 0.5) * 0.5, () => { k.box("soft", -w / 2, w / 2, 0, t, -0.11, 0.11, col, { b: 0.003, skip: "d" }); art(k, "print", [-w / 2 + 0.008, w / 2 - 0.008, 0.008, t - 0.008], [1028 + id * 256, 1276 + id * 256, 1938, 2046], 0.1125); }); h += t; } };
export const radio = (k: Kit, x: number, y: number, z: number, c: Rgb, yaw: number) => k.at(x, y, z, yaw, () => { k.box("gloss", -0.17, 0.17, 0.02, 0.24, -0.06, 0.06, c, { b: 0.025 }); k.box("soft", -0.15, 0.0, 0.05, 0.21, 0.06, 0.066, C.cream, { b: 0.003, skip: "b" }); for (let i = 0; i < 4; i++) k.box("soft", -0.14, -0.01, 0.07 + i * 0.035, 0.08 + i * 0.035, 0.066, 0.07, dim(c, 0.4), { b: 0, skip: "b" }); k.at(0.085, 0.15, 0.06, 0, () => k.lathe("iron", 0, 0, 0, [[0.05, 0], [0.045, 0.012], [0, 0.014]], 14, C.silver), Math.PI / 2); k.tube("iron", [[0.12, 0.23, -0.03], [0.2, 0.5, -0.05]], 0.004, 4, C.steel); });
export const display = (k: Kit, x0: number, x1: number, y: number, z: number, seed: number) => {
  const n = Math.max(2, Math.round((x1 - x0) / 0.42)), col = [rgb("#b83a30"), rgb("#e4e2da"), rgb("#2c6fa0"), rgb("#d9922f"), rgb("#3f8a80")];
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n, kind = (i * 3 + seed) % 7, q = z + (k.rnd() - 0.5) * 0.16, c = col[(i + seed) % 5], up = i % 2 ? 0.16 : 0;
    if (up) k.box("soft", x - 0.17, x + 0.17, y, y + up, q - 0.15, q + 0.15, C.cream, { b: 0.006, skip: "d" });
    if (kind === 0 || kind === 4) toyRocket(k, x, y + up, q, 0.62 + k.rnd() * 0.2, c, col[(i + seed + 2) % 5]); else if (kind === 1) robot(k, x, y + up, q, 0.5, c, 0.3 - k.rnd() * 0.6); else if (kind === 2) boxes(k, x, y + up, q, 3); else if (kind === 3) globe(k, x, y + up, q, 0.14, c);
    else radio(k, x, y + up, q, c, kind === 5 ? 0.3 : -0.25);
  }
};
export const signText = (k: Kit, str: string, font: string, h: number, x: number, y: number, z: number, depth: number, face: Rgb, side: Rgb, o: { max?: number; mat?: Mat; gap?: number } = {}) => k.text(o.mat ?? "paint", str, font, h, x, y, z, depth, face, { max: o.max, side, b: Math.min(0.02, h * 0.024), gap: o.gap });
