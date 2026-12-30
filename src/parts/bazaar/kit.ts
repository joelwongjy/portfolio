import { dim, mix, NO, rgb, type Kit, type Mat, type Rgb, type V2, type V3 } from "../shops/kit";
import { place, slab, solid } from "../halls/parts";
import { quiet, word } from "../inn/bits";
import { C } from "./look";

export const run = (k: Kit, a: V2, b: V2, make: (L: number) => void) => place(k, a, b, make);
export const area = (p: V2[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);
export const turn = (p: V2[]): V2[] => (area(p) < 0 ? p : p.slice().reverse());
export const loop = (k: Kit, p: V2[]) => solid(k, [...p, p[0]]);
const wob = (x: number, z: number) => { const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return s - Math.floor(s); };

type Roof = { x: number; z: number; w: number; d: number; y: number; rise: number; ridge?: number; yaw?: number; mat?: "stone" | "tile"; c?: Rgb; courses?: number; sag?: number; under?: Rgb; sides?: string; hair?: number };
export const roof = (k: Kit, o: Roof, fine: boolean) => k.at(o.x, 0, o.z, o.yaw ?? 0, () => {
  const mat = o.mat ?? "stone", thatch = mat === "stone", c = o.c ?? (thatch ? C.straw : C.tin), n = o.courses ?? (thatch ? (fine ? Math.max(2, Math.round(Math.hypot(o.d / 2, o.rise) / 0.95)) : 1) : 1), X = o.w / 2, Z = o.d / 2, R = Math.min(X, o.ridge ?? X), sag = o.sag ?? (thatch ? 0.1 : 0.03), lift = thatch ? 0.11 : 0.02;
  const at = (t: number): V3 => [X + (R - X) * t, o.y + o.rise * (t - sag * Math.sin(Math.PI * t)), Z * (1 - t)];
  const s = k.soup(mat), corner = (i: number, t: number): V3 => { const [x, y, z] = at(t); return i === 0 ? [-x, y, z] : i === 1 ? [x, y, z] : i === 2 ? [x, y, -z] : [-x, y, -z]; };
  for (let i = 0; i < 4; i++) {
    if (o.sides && !o.sides.includes("srnl"[i])) continue;
    const gable = i % 2 === 1 && R > X - 0.4;
    for (let j = 0; j < n; j++) {
      const t0 = j / n, t1 = (j + 1) / n, a = corner(i, t0), b = corner((i + 1) % 4, t0), d = corner((i + 1) % 4, t1), e = corner(i, t1), L = Math.hypot(b[0] - a[0], b[2] - a[2]), H = Math.hypot(Z / n, o.rise / n), m = fine && thatch ? Math.max(1, Math.round(L / 0.8)) : 1;
      if (gable) { k.quad(thatch ? "gloss" : "brick", [a[0], a[1], a[2]], [b[0], b[1], b[2]], [d[0], d[1], d[2]], [e[0], e[1], e[2]], thatch ? C.old : C.grey, { uv: [[a[2], a[1]], [b[2], b[1]], [d[2], d[1]], [e[2], e[1]]] }); continue; }
      if (L < 0.02) continue;
      const mid = (p: V3, q: V3, f: number): V3 => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f], out: V3 = i === 0 ? [0, 0, 1] : i === 1 ? [1, 0, 0] : i === 2 ? [0, 0, -1] : [-1, 0, 0], drop = (p: V3): V3 => [p[0] + out[0] * 0.05, p[1] + lift + (thatch && fine ? (wob(p[0] + j, p[2]) - 0.5) * 0.07 : 0), p[2] + out[2] * 0.05];
      for (let q = 0; q < m; q++) {
        const p0 = drop(mid(a, b, q / m)), p1 = drop(mid(a, b, (q + 1) / m)), u0 = mid(e, d, q / m), u1 = mid(e, d, (q + 1) / m), w0 = (L * q) / m + i * 7.3, w1 = (L * (q + 1)) / m + i * 7.3; u0[1] += 0.02; u1[1] += 0.02;
        k.quad(mat, p0, p1, u1, u0, c, { uv: [[w0, 0], [w1, 0], [w1, H], [w0, H]], e: [[NO, NO, NO, H], [NO, NO, NO, H], [NO, NO, NO, 0], [NO, NO, NO, 0]] });
        const l0: V3 = [p0[0] - out[0] * 0.04, p0[1] - lift - 0.03, p0[2] - out[2] * 0.04], l1: V3 = [p1[0] - out[0] * 0.04, p1[1] - lift - 0.03, p1[2] - out[2] * 0.04];
        k.quad(mat, l0, l1, p1, p0, dim(c, thatch ? 0.72 : 0.5), { uv: [[w0, 0], [w1, 0], [w1, 0.2], [w0, 0.2]] });
      }
      if (fine && thatch) {
        const count = Math.round(L / (j ? 0.15 : 0.042)) * (o.hair ?? 1);
        for (let q = 0; q < count; q++) {
          const f = (q + k.rnd()) / count, p = drop(mid(a, b, f)), len = (j ? 0.05 : 0.09) + k.rnd() ** 2 * (j ? 0.12 : 0.24), h = 0.009 + k.rnd() * 0.014, ux = (b[0] - a[0]) / L, uz = (b[2] - a[2]) / L, sw = (k.rnd() - 0.5) * 0.1, tone = dim(c, 0.62 + k.rnd() * 0.6), y = p[1] - lift * 0.4, z0 = 0.02 + k.rnd() * 0.03;
          const v = [[p[0] - ux * h + out[0] * z0, y + 0.05, p[2] - uz * h + out[2] * z0], [p[0] + ux * sw + out[0] * (z0 + 0.03), y - len, p[2] + uz * sw + out[2] * (z0 + 0.03)], [p[0] + ux * h + out[0] * z0, y + 0.05, p[2] + uz * h + out[2] * z0]].map((w, g) => k.put(s, w as V3, [out[0] * 0.8, 0.6, out[2] * 0.8], f * L, g === 1 ? 0 : len, tone));
          s.tri(v[0], v[1], v[2]);
        }
      }
    }
  }
  const top = at(1);
  if (R > 0.1 && !o.sides) k.tube(mat, [[-R - 0.12, top[1] + 0.02, 0], [0, top[1] + 0.02, 0], [R + 0.12, top[1] + 0.02, 0]], thatch ? 0.17 : 0.07, fine ? 8 : 4, dim(c, 0.85));
  if (thatch && fine && !o.sides) for (let x = -R + 0.3; x <= R - 0.2; x += 1.1) for (const q of [-1, 1]) k.tube("gloss", [[x - 0.12 * q, top[1] - 0.42, 0.36], [x, top[1] + 0.22, 0], [x + 0.12 * q, top[1] - 0.42, -0.36]].map((v) => v as V3), 0.028, 5, dim(C.cane, 0.8 + 0.3 * wob(x, q)));
  if (!o.sides) { const u = o.under ?? (thatch ? dim(C.old, 1.1) : C.grey); k.quad("wood", [-X, o.y + 0.02, -Z], [X, o.y + 0.02, -Z], [X, o.y + 0.02, Z], [-X, o.y + 0.02, Z], u, { block: true });
    if (fine) quiet(k, () => { const N = Math.round(o.w / 0.6); for (let i = 0; i <= N; i++) { const x = -X + 0.06 + ((o.w - 0.12) * i) / N; for (const q of [-1, 1]) if (thatch) k.tube("gloss", [[x, o.y - 0.02, q * (Z - 0.04)], [x, o.y - 0.02, q * Math.max(0, Z - 1.5)]], 0.04, 5, dim(C.old, 0.8 + 0.4 * wob(x, q))); else k.box("wood", x - 0.04, x + 0.04, o.y - 0.09, o.y + 0.03, q > 0 ? Z - 1.5 : -Z + 0.03, q > 0 ? Z - 0.03 : -Z + 1.5, C.teak, { b: 0, skip: "t" }); } }); }
});

// a length of bamboo. One lying across shows its sawn ends: a pale rim round a dark hollow
export const cane = (k: Kit, a: V3, b: V3, r: number, fine: boolean, c: Rgb = C.cane) => {
  const col = dim(c, 0.78 + k.rnd() * 0.42), L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) || 1, t: V3 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L, (b[2] - a[2]) / L], flat = fine && Math.abs(t[1]) < 0.7;
  k.tube("gloss", [a, b], r, fine ? (flat ? 14 : 8) : 3, col);
  if (!flat) return;
  const s = k.soup("soft"), h = Math.hypot(t[0], t[2]), x: V3 = [-t[2] / h, 0, t[0] / h], y: V3 = [x[1] * t[2] - x[2] * t[1], x[2] * t[0] - x[0] * t[2], x[0] * t[1] - x[1] * t[0]], n = 14;
  for (const [p, e] of [[a, -1], [b, 1]] as [V3, number][]) {
    const N: V3 = [t[0] * e, t[1] * e, t[2] * e], ring = (R: number, tone: Rgb) => Array.from({ length: n }, (_, i) => { const q = (i / n) * Math.PI * 2, u = Math.cos(q) * R, v = Math.sin(q) * R; return k.put(s, [p[0] + x[0] * u + y[0] * v, p[1] + x[1] * u + y[1] * v, p[2] + x[2] * u + y[2] * v], N, u, v, tone); });
    const rim = [ring(r, dim(C.straw, 1.1)), ring(r * 0.66, dim(C.straw, 0.95)), ring(r * 0.64, C.dark)], mid = k.put(s, p, N, 0, 0, dim(C.dark, 0.6)), tri = (i: number, j: number, m: number) => (e < 0 ? s.tri(i, j, m) : s.tri(i, m, j));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; for (const w of [0, 1]) { tri(rim[w][i], rim[w][j], rim[w + 1][j]); tri(rim[w][i], rim[w + 1][j], rim[w + 1][i]); } tri(rim[2][i], rim[2][j], mid); }
  }
};
export const lash = (k: Kit, x: number, y: number, z: number, r: number) => { for (let i = -2; i <= 2; i++) k.lathe("soft", x, y + i * 0.022, z, [[r + 0.002, -0.012], [r + 0.014, 0], [r + 0.002, 0.012]], 8, dim(C.rope, 0.8 + 0.1 * (i % 2))); };
export const timber = (k: Kit, x: number, z: number, y0: number, y1: number, r: number, c: Rgb = C.teak) => k.box("wood", x - r, x + r, y0, y1, z - r, z + r, c, { b: 0.012, skip: "d" });

export const screen = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, fine: boolean, c: Rgb = C.cane) => {
  if (!fine) { k.quad("gloss", [x0, y0, z + 0.03], [x1, y0, z + 0.03], [x1, y1, z + 0.03], [x0, y1, z + 0.03], c, { uv: [[y0, x0], [y0, x1], [y1, x1], [y1, x0]] }); return; }
  const n = Math.max(2, Math.round((x1 - x0) / 0.085));
  for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n; k.lathe("gloss", x, y0, z, [[0.042, 0], [0.042, y1 - y0]], 5, dim(c, 0.72 + k.rnd() * 0.5), { from: -0.3, to: Math.PI + 0.3 }); }
  for (const y of [y0 + 0.14, (y0 + y1) / 2, y1 - 0.14]) k.tube("gloss", [[x0, y, z + 0.055], [x1, y, z + 0.055]], 0.03, 6, dim(c, 0.8));
};
export const lath = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, gap: number, c: Rgb) => quiet(k, () => {
  const W = x1 - x0, H = y1 - y0, t = 0.018;
  for (const s of [1, -1]) for (let v = -W; v < H; v += gap) {
    const u0 = Math.max(0, -v), u1 = Math.min(W, H - v); if (u1 - u0 < 0.05) continue;
    const f = (u: number) => (s > 0 ? x0 + u : x1 - u), p: V3 = [f(u0), y0 + v + u0, z + s * 0.007], q: V3 = [f(u1), y0 + v + u1, z + s * 0.007], a: V3[] = [[p[0], p[1] - t, p[2]], [q[0], q[1] - t, q[2]], [q[0], q[1] + t, q[2]], [p[0], p[1] + t, p[2]]];
    if (s > 0) k.quad("wood", a[0], a[1], a[2], a[3], c); else k.quad("wood", a[1], a[0], a[3], a[2], c);
    if (s > 0) k.quad("wood", a[1], a[0], a[3], a[2], c); else k.quad("wood", a[0], a[1], a[2], a[3], c);
  }
  for (const [a, b, d, e] of [[x0 - 0.03, x1 + 0.03, y0 - 0.05, y0 + 0.02], [x0 - 0.03, x1 + 0.03, y1 - 0.02, y1 + 0.05]]) k.box("wood", a, b, d, e, z - 0.035, z + 0.035, c, { b: 0 });
});
export const awning = (k: Kit, x0: number, x1: number, y: number, out: number, drop: number, a: Rgb, b: Rgb, fine: boolean) => {
  const n = Math.max(2, Math.round((x1 - x0) / 0.24)), w = (x1 - x0) / n, m = fine ? 3 : 1;
  for (let i = 0; i < n; i++) { const c = i % 2 ? a : b, x = x0 + i * w; for (let j = 0; j < m; j++) { const f = (t: number): [number, number] => [y - drop * t - 0.1 * Math.sin(Math.PI * t), 0.04 + (out - 0.04) * t], [ya, za] = f(j / m), [yb, zb] = f((j + 1) / m); k.quad("cloth", [x, yb, zb], [x + w, yb, zb], [x + w, ya, za], [x, ya, za], c); } const e = y - drop, h = 0.17 + 0.05 * (i % 2); k.quad("cloth", [x + 0.03, e - h, out + 0.01], [x + w - 0.03, e - h, out + 0.01], [x + w, e, out], [x, e, out], c); }
  if (!fine) return;
  k.tube("iron", [[x0, y - drop, out], [x1, y - drop, out]], 0.018, 5, C.black);
  for (const x of [x0 + 0.04, x1 - 0.04]) k.tube("iron", [[x, y - drop, out], [x, y - drop - 0.25, 0.03]], 0.014, 4, C.black);
};
export const lampion = (k: Kit, x: number, y: number, z: number, hang: number, kind = 0) => {
  k.tube("iron", [[x, y + 0.36, z], [x, y + 0.36 + hang, z]], 0.008, 3, C.black);
  const g = mix(C.lamp, [1, 0.55, 0.25], kind % 2 ? 0.6 : 0); k.lathe("globe", x, y, z, [[0.05, 0.03], [0.09, 0.055], [0.12, 0.1], [0.135, 0.17], [0.13, 0.22], [0.1, 0.28], [0.05, 0.33]], 16, dim(g, 0.6));
  k.lathe("iron", x, y, z, [[0, -0.05], [0.03, -0.02], [0.065, 0], [0.065, 0.04]], 8, C.teak); k.lathe("iron", x, y + 0.31, z, [[0.14, 0], [0.07, 0.05], [0.02, 0.08], [0, 0.1]], 8, C.teak);
  for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; k.tube("iron", [[x + Math.cos(a) * 0.055, y + 0.03, z + Math.sin(a) * 0.055], [x + Math.cos(a) * 0.14, y + 0.19, z + Math.sin(a) * 0.14], [x + Math.cos(a) * 0.055, y + 0.32, z + Math.sin(a) * 0.055]], 0.006, 3, C.black); }
};
export const board = (k: Kit, str: string, font: string, x: number, y: number, z: number, w: number, h: number, back: Rgb, ink: Rgb, fine: boolean) => {
  k.box("wood", x - w / 2, x + w / 2, y - h / 2, y + h / 2, z, z + 0.06, back, { b: 0.015 }); if (!fine) return;
  for (const s of [-1, 1]) { k.box("wood", x - w / 2 - 0.04, x + w / 2 + 0.04, y + s * (h / 2) - 0.035, y + s * (h / 2) + 0.035, z, z + 0.09, dim(back, 0.6), { b: 0.012 }); k.tube("gloss", [[x + s * (w / 2 + 0.02), y - h / 2 - 0.12, z + 0.06], [x + s * (w / 2 + 0.02), y + h / 2 + 0.12, z + 0.06]], 0.04, 7, C.cane); }
  word(k, str, font, h * 0.52, x, y, z + 0.055, 0.03, ink, { max: w * 0.86, side: dim(ink, 0.5) });
};
export const pot = (k: Kit, x: number, y: number, z: number, s: number, c: Rgb) => k.lathe("soft", x, y, z, ([[0.09, 0], [0.14, 0.04], [0.175, 0.1], [0.2, 0.2], [0.185, 0.27], [0.15, 0.33], [0.08, 0.39], [0.11, 0.44], [0.09, 0.44], [0.06, 0.38]] as V2[]).filter((_, i) => i !== 8 && i !== 9).map(([r, h]) => [r * s, h * s]), 18, c);
export const basket = (k: Kit, x: number, y: number, z: number, s: number, fill: Rgb) => { k.lathe("soft", x, y, z, ([[0.13, 0], [0.19, 0.16], [0.21, 0.17], [0.21, 0.2], [0.18, 0.19]] as V2[]).map(([r, h]) => [r * s, h * s]), 16, dim(C.rope, 0.8)); for (let i = 0; i < 5; i++) { const a = i * 1.5, r = (i ? 0.1 : 0) * s; k.lathe("soft", x + Math.cos(a) * r, y + (0.13 + (i ? 0 : 0.05)) * s, z + Math.sin(a) * r, [[0, 0], [0.035 * s, 0.01 * s], [0.05 * s, 0.035 * s], [0.05 * s, 0.065 * s], [0.035 * s, 0.09 * s], [0, 0.1 * s]], 9, dim(fill, 0.8 + 0.4 * k.rnd())); } };

export const block = (k: Kit, poly: V2[], h: number, c: Rgb, skip: number[] = [], mat: Mat = "plaster", lid: Rgb = rgb("#8a8379")) => {
  poly.forEach((a, i) => { if (!skip.includes(i)) run(k, a, poly[(i + 1) % poly.length], (L) => { if (L < 0.05) return; k.quad(mat, [0, 0, 0], [L, 0, 0], [L, h, 0], [0, h, 0], c, { block: true }); k.box("wood", -0.03, L + 0.03, h - 0.02, h + 0.1, -0.22, 0.07, C.grey, { b: 0.01, skip: "d" }); }); });
  slab(k, "soft", poly, h - 0.12, lid); loop(k, poly);
};
