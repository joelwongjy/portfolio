import { arc, dim, mix, rect, rgb, type Kit, type Mat, type Prof, type Rgb, type V2, type V3 } from "./kit";
import type { Rect } from "./print";

export const PAVE = 0.13, TOP = 3.7;
export const BRASS = rgb("#d9a950"), GOLD = rgb("#e0ab4c"), IRON = rgb("#2b2c2b"), WALNUT = rgb("#6d452b"), OAK = rgb("#9c6d3e"), LEAD = rgb("#7f8483"), CREAM = rgb("#efe3c8"), WARM: Rgb = [1.02, 0.74, 0.46];
export type Tags = { print: Record<string, Rect>; gilt: Record<string, Rect> };
export let tags: Tags = { print: {}, gilt: {} };
export const useTags = (t: Tags) => { tags = t; };
export type Under = (s: string, font: string, h: number, max: number, gap: number, width: number, height: number) => { at: Rect; w: number; h: number; y: number };
export const shades: { under?: Under } = {};
const round = (p: V2[], n = 3): V2[] => !shades.under ? p : p.flatMap((b, i) => { const c = p[i + 1]; if (!c) return [b]; const a = p[i - 1] ?? b, d = p[i + 2] ?? c; return Array.from({ length: n }, (_, j): V2 => { const t = j / n, h = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3); return [Math.max(0, h(0)), h(1)]; }); });

export const card = (k: Kit, name: string, x: number, y: number, z: number, w: number, h: number, o: { mat?: "print" | "gilt"; tint?: Rgb; yaw?: number; rx?: number; rz?: number } = {}) => {
  const mat = o.mat ?? "print", [u0, v0, u1, v1] = tags[mat][name];
  k.at(x, y, z, o.yaw ?? 0, () => k.quad(mat, [-w / 2, -h / 2, 0], [w / 2, -h / 2, 0], [w / 2, h / 2, 0], [-w / 2, h / 2, 0], o.tint ?? [1, 1, 1], { uv: [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] }), o.rx ?? 0, o.rz ?? 0);
};
export const pane = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number) => k.quad("glass", [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [k.rnd(), k.rnd(), k.rnd()], { e: true, uv: rect(x0, x1, y0, y1) });

export const frame = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, t: number, d: number, c: Rgb, mat: Mat = "paint") =>
  k.sweep(mat, rect(x0, x1, y0, y1), [[t, z - d], [t, z - d * 0.42], [t * 0.86, z - d * 0.3], [t * 0.72, z - d * 0.22], [t * 0.62, z - 0.004], [t * 0.56, z], [0.004, z], [0, z - 0.004], [0, z - d]], c, { plane: "xy", closed: true });

const mould = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, c: Rgb, field: Rgb, mat: Mat) => {
  k.sweep(mat, rect(x0, x1, y0, y1), [[0.034, z + 0.004], [0.027, z + 0.014], [0.02, z + 0.031], [0.012, z + 0.037], [0.002, z + 0.034], [-0.004, z + 0.026]], c, { plane: "xy", closed: true });
  const g = Math.min(0.055, (x1 - x0) * 0.2, (y1 - y0) * 0.25), r = g + 0.028;
  k.sweep(mat, rect(x0, x1, y0, y1), [[r, z + 0.018], [g, z + 0.007], [g, z], [0.03, z]], field, { plane: "xy", closed: true });
  k.quad(mat, [x0 + r, y0 + r, z + 0.018], [x1 - r, y0 + r, z + 0.018], [x1 - r, y1 - r, z + 0.018], [x0 + r, y1 - r, z + 0.018], field, { e: true });
};
export const panelled = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, cols: number, c: Rgb, o: { rows?: number; field?: Rgb; bead?: Rgb; t?: number; mat?: Mat; low?: number } = {}) => {
  const t = o.t ?? 0.075, rows = o.rows ?? 1, mat = o.mat ?? "paint", low = o.low ?? t, field = o.field ?? c, bead = o.bead ?? c, w = (x1 - x0 - t) / cols, h = (y1 - y0 - low) / rows;
  for (let i = 0; i <= cols; i++) { const x = x0 + i * w; k.box(mat, x, x + t, y0, y1, z - 0.02, z + 0.026, c, { b: 0.0025, skip: "b" }); }
  for (let i = 0; i < cols; i++) for (let j = 0; j <= rows; j++) { const y = y0 + (j ? low - t + j * h : 0); k.box(mat, x0 + i * w + t, x0 + (i + 1) * w, y, y + (j ? t : low), z - 0.02, z + 0.0252, c, { b: 0.0025, skip: "blr" }); }
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) mould(k, x0 + i * w + t, x0 + (i + 1) * w, y0 + low + j * h, y0 + low - t + (j + 1) * h, z - 0.004, bead, field, mat);
};

export const sillProf = (d = 0.07): Prof => [[0, -0.075], [0.012, -0.072], [0.016, -0.05], [d * 0.55, -0.032], [d * 0.7, -0.026], [d, -0.022], [d + 0.004, -0.004], [d - 0.004, 0.004], [-0.06, 0.016]];
export const stall = (k: Kit, x0: number, x1: number, y1: number, z: number, cols: number, c: Rgb, o: { field?: Rgb; bead?: Rgb; base?: Rgb; sill?: Rgb; rows?: number; stone?: boolean } = {}) => {
  k.box(o.stone === false ? "paint" : "stone", x0, x1, 0.02, 0.27, z - 0.1, z + 0.05, o.base ?? rgb("#a9a193"), { b: 0.008, skip: "bd" });
  panelled(k, x0, x1, 0.27, y1 - 0.06, z, cols, c, { field: o.field, bead: o.bead, rows: o.rows });
  k.sweep("paint", [[x0, z], [x1, z]], sillProf(0.085), o.sill ?? c, { base: y1 });
  k.block([x0, 0, z], [x1 - x0, 0, 0], [0, y1, 0]);
};

export const lights = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, cols: number, rows: number, c: Rgb, o: { t?: number; d?: number; bar?: number; glass?: Rgb[]; mat?: Mat } = {}) => {
  const t = o.t ?? 0.055, d = o.d ?? 0.085, bar = o.bar ?? 0.026, mat = o.mat ?? "paint", X0 = x0 + t, X1 = x1 - t, Y0 = y0 + t, Y1 = y1 - t, w = (X1 - X0) / cols, h = (Y1 - Y0) / rows;
  frame(k, x0, x1, y0, y1, z, t, d, c, mat);
  for (let i = 1; i < cols; i++) k.box(mat, X0 + i * w - bar / 2, X0 + i * w + bar / 2, Y0, Y1, z - d * 0.85, z - 0.012, c, { b: 0.006, skip: "td" });
  for (let j = 1; j < rows; j++) for (let i = 0; i < cols; i++) k.box(mat, X0 + i * w + (i ? bar / 2 : 0), X0 + (i + 1) * w - (i < cols - 1 ? bar / 2 : 0), Y0 + j * h - bar / 2, Y0 + j * h + bar / 2, z - d * 0.85, z - 0.013, c, { b: 0.006, skip: "lr" });
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const a = X0 + i * w, b = a + w, e = Y0 + j * h, f = e + h;
    if (o.glass) leaded(k, a, b, e, f, z - d * 0.55, o.glass, i + j); else pane(k, a, b, e, f, z - d * 0.55);
  }
};
export const leaded = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, cs: Rgb[], seed: number) => {
  const w = x1 - x0, h = y1 - y0, m = Math.min(0.055, h * 0.2), n = Math.max(2, Math.round((w - 2 * m) / (h * 0.62))), q = (w - 2 * m) / n, came = 0.007, cx = (i: number) => x0 + m + q * i;
  const g = (p: V2[], c: Rgb) => { const t = dim(c, 0.75 + k.rnd() * 0.5), a = p.map(([x, y]) => [x, y, z] as V3); k.quad("lead", a[0], a[1], a[2], a[3] ?? a[2], t); };
  const bar = (a: V2, b: V2) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); k.at(a[0], a[1], z, 0, () => k.box("iron", 0, l, -came / 2, came / 2, -0.004, 0.005, LEAD, { b: 0, skip: "blr" }), 0, Math.atan2(b[1] - a[1], b[0] - a[0])); };
  const [edge, field, gem] = [cs[0], cs[1], cs[2] ?? cs[0]];
  g(rect(x0, x1, y0, y0 + m), edge); g(rect(x0, x1, y1 - m, y1), edge); g(rect(x0, x0 + m, y0 + m, y1 - m), gem); g(rect(x1 - m, x1, y0 + m, y1 - m), gem);
  const a = y0 + m, b = y1 - m, c = (a + b) / 2;
  for (let i = 0; i < n; i++) {
    const l = cx(i), r = cx(i + 1), o = (l + r) / 2, gx = q * 0.3, gy = (b - a) * 0.3;
    g([[o, c - gy], [o + gx, c], [o, c + gy], [o - gx, c]], (i + seed) % 2 ? gem : edge);
    g([[l, a], [r, a], [o, c - gy], [o, c - gy]], field); g([[r, a], [r, b], [o + gx, c], [o + gx, c]], field); g([[r, b], [l, b], [o, c + gy], [o, c + gy]], field); g([[l, b], [l, a], [o - gx, c], [o - gx, c]], field);
    g([[r, a], [o + gx, c], [o, c - gy], [o, c - gy]], field); g([[r, b], [o, c + gy], [o + gx, c], [o + gx, c]], field); g([[l, b], [o - gx, c], [o, c + gy], [o, c + gy]], field); g([[l, a], [o, c - gy], [o - gx, c], [o - gx, c]], field);
    bar([o, c - gy], [o + gx, c]); bar([o + gx, c], [o, c + gy]); bar([o, c + gy], [o - gx, c]); bar([o - gx, c], [o, c - gy]); bar([l, a], [o, c - gy]); bar([r, a], [o, c - gy]); bar([l, b], [o, c + gy]); bar([r, b], [o, c + gy]); if (i) bar([l, a], [l, b]);
  }
  bar([x0, a], [x1, a]); bar([x0, b], [x1, b]); bar([x0 + m, y0], [x0 + m, y1]); bar([x1 - m, y0], [x1 - m, y1]);
};

export const spandrel = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, d: number, c: Rgb, mat: Mat = "paint", bead?: Rgb) => {
  const w = (x1 - x0) / 2, cx = x0 + w, rise = y1 - y0 - 0.05, curve = arc(cx, y0, w - 0.02, 0, Math.PI, 16, rise);
  k.extrude(mat, [[x1, y0], [x1, y1], [x0, y1], [x0, y0], ...curve.slice().reverse()], [], z - d, z, c, { b: 0.004 });
  k.sweep(mat, curve.slice().reverse(), [[-0.02, z + 0.002], [-0.015, z + 0.016], [0.004, z + 0.02], [0.012, z + 0.006], [0.012, z]].map(([a, b]) => [-a, b] as V2).reverse(), bead ?? c, { plane: "xy", caps: false });
};

export const pilaster = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, d: number, c: Rgb, a: Rgb, o: { style?: "flute" | "panel" | "plain"; stone?: boolean; field?: Rgb; cap?: Rgb } = {}) => {
  const w = x1 - x0, hp = 0.42, U: V2[] = [[x0, z - 0.02], [x0, z + d], [x1, z + d], [x1, z - 0.02]];
  k.box(o.stone ? "stone" : "paint", x0 - 0.03, x1 + 0.03, 0.02, y0 + 0.16, z - 0.02, z + d + 0.03, o.stone ? rgb("#a9a193") : c, { b: 0.008, skip: "bd" });
  k.box("paint", x0 - 0.018, x1 + 0.018, y0 + 0.16, y0 + hp, z - 0.02, z + d + 0.018, c, { b: 0.005, skip: "bd" });
  mould(k, x0 + 0.02, x1 - 0.02, y0 + 0.19, y0 + hp - 0.03, z + d + 0.016, c, o.field ?? a, "paint");
  k.sweep("paint", U, [[0.018, 0], [0.034, 0.008], [0.036, 0.022], [0.018, 0.034], [0.012, 0.05], [0, 0.062]], c, { base: y0 + hp });
  const s0 = y0 + hp + 0.05, s1 = y1 - 0.26;
  k.box("paint", x0, x1, s0, y1, z - 0.02, z + d, c, { b: 0.004, skip: "bdt" });
  if (o.style === "flute") { const n = Math.max(3, Math.round(w / 0.048)), g = (w - 0.03) / n; for (let i = 0; i < n; i++) { const x = x0 + 0.015 + g * i, r = g * 0.36; k.at(x + g / 2, 0, z + d, 0, () => k.grid("paint", 6, 1, (u, v) => [(u - 0.5) * 2 * r, s0 + 0.06 + v * (s1 - s0 - 0.12), 0.0012], dim(c, 0.74)), 0, 0); for (const q of [-1, 1]) k.box("paint", x + g / 2 + q * g * 0.5 - g * 0.13, x + g / 2 + q * g * 0.5 + g * 0.13, s0 + 0.05, s1 - 0.03, z + d, z + d + 0.011, c, { b: 0.004, skip: "bdt" }); } }
  else if (o.style !== "plain") mould(k, x0 + w * 0.14, x1 - w * 0.14, s0 + 0.06, s1 - 0.05, z + d - 0.002, c, o.field ?? c, "paint");
  k.sweep("paint", U, [[0, 0], [0.014, 0.006], [0.016, 0.018], [0.003, 0.026], [0.003, 0.1], [0.012, 0.108], [0.022, 0.125], [0.045, 0.15], [0.05, 0.16], [0.05, 0.2], [0.035, 0.212], [0, 0.216]], [c, c, c, o.cap ?? a, c, c, c, c, c, c, c], { base: y1 - 0.24 });
};

export const column = (k: Kit, x: number, y0: number, y1: number, z: number, r: number, c: Rgb, a: Rgb, style: "turned" | "tuscan" | "iron" = "tuscan", mat: Mat = "paint") => {
  const h = y1 - y0, b = r * 1.55;
  if (style === "turned") {
    k.box(mat, x - b, x + b, y0, y0 + h * 0.2, z - b, z + b, c, { b: 0.008, skip: "d" });
    k.lathe(mat, x, y0 + h * 0.2, z, ([[0.9, 0], [0.95, 0.02], [0.6, 0.05], [0.62, 0.07], [1.02, 0.09], [1.02, 0.12], [0.62, 0.15], [0.56, 0.19], [0.92, 0.3], [0.96, 0.38], [0.8, 0.6], [0.6, 0.84], [0.62, 0.87], [0.95, 0.89], [0.95, 0.92], [0.62, 0.95], [0.9, 1]] as V2[]).map(([q, t]) => [q * r * 1.35, t * h * 0.62] as V2), 20, [c, c, c, a, a, a, c, c, c, c, c, c, a, a, a, c]);
    k.box(mat, x - b, x + b, y0 + h * 0.82, y1, z - b, z + b, c, { b: 0.008, skip: "t" });
    return;
  }
  k.box(mat, x - b, x + b, y0, y0 + 0.07, z - b, z + b, c, { b: 0.006, skip: "d" });
  const cap: V2[] = style === "iron" ? [[r * 0.82, h - 0.2], [r * 1.2, h - 0.19], [r * 1.2, h - 0.17], [r * 0.9, h - 0.155], [r * 1.05, h - 0.12], [r * 1.5, h - 0.06], [r * 1.62, h - 0.04]] : [[r * 0.84, h - 0.19], [r * 1.02, h - 0.18], [r * 1.02, h - 0.162], [r * 0.86, h - 0.15], [r * 0.86, h - 0.1], [r * 1.1, h - 0.085], [r * 1.42, h - 0.05], [r * 1.45, h - 0.04]];
  const base: V2[] = [[b * 0.96, 0.07], [b, 0.085], [b * 0.96, 0.105], [r * 1.12, 0.115], [r * 1.12, 0.125], [r * 1.24, 0.14], [r * 1.12, 0.155], [r, 0.18]], shaft: V2[] = style === "iron" ? [[r, h * 0.3], [r * 1.18, h * 0.305], [r * 1.18, h * 0.325], [r * 0.95, h * 0.335]] : [[r * 1.01, h * 0.35], [r * 0.95, h * 0.65]];
  k.lathe(mat, x, y0, z, [...base, ...shaft, ...cap], style === "iron" ? 14 : 22, [...Array(base.length + shaft.length).fill(c), ...Array(cap.length).fill(a)]);
  k.box(mat, x - r * 1.55, x + r * 1.55, y1 - 0.045, y1, z - r * 1.55, z + r * 1.55, c, { b: 0.004, skip: "t" });
};

export const bracket = (k: Kit, x: number, y: number, z: number, h: number, d: number, w: number, c: Rgb, a: Rgb) => k.at(x + w / 2, y, z, -Math.PI / 2, () => {
  const s: V2[] = [[0, 0], [0, -h], [d * 0.16, -h], [d * 0.3, -h * 0.94], [d * 0.36, -h * 0.84], [d * 0.28, -h * 0.74], [d * 0.24, -h * 0.62], [d * 0.34, -h * 0.46], [d * 0.6, -h * 0.34], [d * 0.86, -h * 0.29], [d, -h * 0.2], [d, 0]];
  k.extrude("paint", s, [], 0, w, c, { b: 0.006, back: true });
  k.at(0, 0, 0, 0, () => k.lathe("paint", 0, 0, 0, [[0, -0.008], [d * 0.13, -0.008], [d * 0.13, w + 0.008], [0, w + 0.008]], 12, a), Math.PI / 2);
});
export const boss = (k: Kit, x: number, y: number, z: number, r: number, c: Rgb, a: Rgb) => k.at(x, y, z, 0, () => {
  k.lathe("paint", 0, 0, 0, [[r, 0], [r, r * 0.16], [r * 0.86, r * 0.24], [r * 0.72, r * 0.16], [r * 0.66, r * 0.1], [r * 0.3, r * 0.16], [r * 0.24, r * 0.34], [0, r * 0.4]], 18, [c, c, c, a, a, c, c]);
  for (let i = 0; i < 8; i++) k.at(0, r * 0.12, 0, (i * Math.PI) / 4, () => k.lathe("paint", r * 0.48, 0, 0, [[r * 0.12, 0], [r * 0.09, r * 0.09], [0, r * 0.12]], 7, c));
}, Math.PI / 2);

export const crown: Prof = [[0, 0], [0.018, 0.004], [0.022, 0.022], [0.045, 0.036], [0.062, 0.062], [0.066, 0.075], [0.2, 0.082], [0.204, 0.128], [0.214, 0.132], [0.222, 0.15], [0.25, 0.176], [0.27, 0.2], [0.276, 0.222], [0.27, 0.236], [-0.05, 0.25]];
export const entablature = (k: Kit, x0: number, x1: number, z: number, c: Rgb, board: Rgb, o: { a?: Rgb; dentil?: boolean; brackets?: number[]; ends?: boolean; y0?: number; line?: Rgb; soffit?: Rgb; mitre?: [number, number] } = {}) => {
  const mt = o.mitre ?? [0, 0], caps = !o.mitre, y0 = o.y0 ?? 2.92, e = o.ends ? 0.0001 : 0, path: V2[] = e ? [[x0, z - 0.25], [x0, z], [x1, z], [x1, z - 0.25]] : [[x0, z], [x1, z]], a = o.a ?? c;
  k.box("paint", x0 - mt[0] * z, x1 + mt[1] * z, y0, 3.5, z - 0.12, z, board, { b: 0.002, skip: "bt" });
  k.sweep("paint", path, [[0, 0], [0.02, 0.002], [0.022, 0.03], [0.036, 0.034], [0.04, 0.05], [0.028, 0.066], [0.012, 0.074], [0, 0.076]], c, { base: y0, mitre: o.mitre, caps });
  k.sweep("paint", rect(x0 + 0.07, x1 - 0.07, y0 + 0.115, 3.425), [[0.026, z], [0.02, z + 0.012], [0.008, z + 0.016], [0, z + 0.01], [0, z]], o.line ?? GOLD, { plane: "xy", closed: true });
  k.sweep("paint", path, crown, [c, c, c, a, c, c, o.soffit ?? c, c, c, c, c, c, c, dim(LEAD, 0.8)], { base: TOP - 0.25, mitre: o.mitre, caps });
  if (o.dentil !== false) { const n = Math.round((x1 - x0) / 0.105), s = (x1 - x0) / n; for (let i = 0; i < n; i++) k.box("paint", x0 + s * i + s * 0.2, x0 + s * i + s * 0.8, TOP - 0.232, TOP - 0.17, z + 0.02, z + 0.115, c, { b: 0.003, skip: "bt" }); }
  for (const x of o.brackets ?? []) { bracket(k, x, TOP - 0.17, z, 0.62, 0.21, 0.12, c, a); }
  k.block([x0, y0, z], [x1 - x0, 0, 0], [0, TOP - y0, 0]); k.block([x0, TOP, z - 0.02], [x1 - x0, 0, 0], [0, 0, 0.3]);
};

export const awning = (k: Kit, x0: number, x1: number, y: number, z: number, cs: [Rgb, Rgb], o: { proj?: number; drop?: number; stripe?: number; valance?: number; sag?: number; plain?: boolean } = {}) => {
  const proj = o.proj ?? 1.12, drop = o.drop ?? 0.62, L = x1 - x0, n = Math.round(L / (o.stripe ?? 0.15)), w = L / n, bays = Math.max(1, Math.round(L / 1.25)), sag = o.sag ?? 0.045, val = o.valance ?? 0.24, seed = k.rnd() * 9;
  const wob = (x: number) => Math.sin(x * 3.1 + seed) * 0.006 + Math.sin(x * 7.7 + seed * 2) * 0.004;
  const top = (x: number, v: number): V3 => { const b = Math.abs(Math.sin(((x - x0) / L) * bays * Math.PI)); return [x, y - drop * v - b * sag * Math.sin(v * Math.PI) * 1.1 - b * 0.02 * v + wob(x) * v, z + 0.05 + proj * v - b * 0.012 * v]; };
  const edge = (x: number) => top(x, 1);
  for (let i = 0; i < n; i++) {
    const a = x0 + w * i, c = o.plain ? cs[0] : cs[i % 2], d = dim(c, 0.95 + k.rnd() * 0.08);
    k.grid("cloth", 2, 7, (u, v) => top(a + w * u, 1 - v), d, [w, 1.3]);
    const wide = o.plain ? w : w, m = 8;
    k.grid("cloth", m, 2, (u, v) => { const x = a + wide * u, e = edge(x), scallop = val * (0.66 + 0.34 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2))), t = 1 - v; return [x, e[1] - scallop * t, e[2] + Math.sin(x * 9 + seed) * 0.012 * t + 0.01 * t]; }, dim(d, 0.96), [w, val]);
    k.tube("cloth", Array.from({ length: m + 1 }, (_, j) => { const u = j / m, x = a + w * u, e = edge(x), s = val * (0.66 + 0.34 * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2))); return [x, e[1] - s, e[2] + Math.sin(x * 9 + seed) * 0.012 + 0.01] as V3; }), 0.006, 4, o.plain ? rgb("#e9d9b0") : cs[(i + 1) % 2]);
  }
  k.tube("iron", Array.from({ length: bays * 4 + 1 }, (_, i) => { const e = edge(x0 + (L * i) / (bays * 4)); return [e[0], e[1] - 0.026, e[2] - 0.034] as V3; }), 0.011, 6, IRON);
  for (let i = 0; i <= bays; i++) { const x = Math.min(x1 - 0.03, Math.max(x0 + 0.03, x0 + (L * i) / bays)), e = edge(x); k.tube("iron", [[x, y - 0.02, z + 0.05], [x, e[1] - 0.012, e[2] - 0.01]], 0.0085, 5, IRON); if (i && i < bays) continue; k.tube("iron", [[x, y - 0.55 - drop * 0.4, z + 0.03], [x, e[1] - 0.1, z + proj * 0.55], [x, e[1] - 0.022, e[2] - 0.02]], 0.0095, 6, IRON); k.box("iron", x - 0.02, x + 0.02, y - 0.62 - drop * 0.4, y - 0.48 - drop * 0.4, z, z + 0.035, IRON, { b: 0.004, skip: "b" }); }
  k.box("paint", x0 - 0.02, x1 + 0.02, y - 0.03, y + 0.05, z, z + 0.09, cs[1], { b: 0.008, skip: "b" });
  k.block([x0, y, z], [L, 0, 0], [0, -drop, proj]);
};

export const handle = (k: Kit, x: number, y: number, z: number, long = 0.32) => {
  k.box("brass", x - 0.03, x + 0.03, y - long * 0.6, y + long * 0.6, z, z + 0.006, BRASS, { b: 0.002, skip: "b" });
  k.tube("brass", [[x, y - long * 0.42, z], [x, y - long * 0.4, z + 0.035], [x, y - long * 0.22, z + 0.055], [x, y, z + 0.06], [x, y + long * 0.22, z + 0.055], [x, y + long * 0.4, z + 0.035], [x, y + long * 0.42, z]], (t) => 0.007 + 0.005 * Math.sin(t * Math.PI), 8, BRASS);
};
export const knob = (k: Kit, x: number, y: number, z: number, r = 0.028) => k.at(x, y, z, 0, () => k.lathe("brass", 0, 0, 0, [[r * 1.25, 0], [r * 1.2, 0.006], [r * 0.45, 0.01], [r * 0.4, 0.028], [r * 0.85, 0.036], [r, 0.05], [r * 0.8, 0.066], [0, 0.072]], 14, BRASS), Math.PI / 2);
export type Leaf = { mat?: Mat; field?: Rgb; low?: number; glass?: "clear" | "arch" | "none"; plate?: string; push?: boolean; cols?: number; rows?: number; side?: 1 | -1 };
export const leaf = (k: Kit, w: number, h: number, c: Rgb, o: Leaf = {}) => {
  const mat = o.mat ?? "paint", t = 0.11, th = 0.024, low = o.low ?? 0.86, field = o.field ?? c, side = o.side ?? 1;
  for (const f of [0, 1]) k.at(f ? w : 0, 0, 0, f ? Math.PI : 0, () => {
    k.box(mat, 0, t, 0, h, 0, th, c, { b: 0.003, skip: "b" }); k.box(mat, w - t, w, 0, h, 0, th, c, { b: 0.003, skip: "b" });
    const rail = (a: number, b: number) => k.box(mat, t, w - t, a, b, 0, th - 0.0006, c, { b: 0.003, skip: "blr" });
    rail(0, 0.2); rail(h - 0.13, h);
    if (o.glass === "none") { rail(low - 0.05, low + 0.09); rail(h * 0.72, h * 0.72 + 0.09); const m = w / 2; for (const [a, b] of [[0.2, low - 0.05], [low + 0.09, h * 0.72], [h * 0.72 + 0.09, h - 0.13]]) { k.box(mat, m - 0.045, m + 0.045, a, b, 0, th - 0.001, c, { b: 0.003, skip: "btd" }); mould(k, t, m - 0.045, a, b, 0, c, field, mat); mould(k, m + 0.045, w - t, a, b, 0, c, field, mat); } }
    else {
      rail(low - 0.07, low + 0.07); mould(k, t, w - t, 0.2, low - 0.07, 0, c, field, mat);
      if (o.glass === "arch") spandrel(k, t, w - t, h - 0.13 - (w - 2 * t) * 0.32, h - 0.13, th - 0.002, th - 0.004, c, mat);
      k.sweep(mat, rect(t, w - t, low + 0.07, h - 0.13), [[0.016, 0.002], [0.016, 0.008], [0.004, th - 0.004], [0, th - 0.004]], c, { plane: "xy", closed: true });
      const cs = o.cols ?? 1, rs = o.rows ?? 1; for (let i = 1; i < cs; i++) { const x = t + ((w - 2 * t) * i) / cs; k.box(mat, x - 0.011, x + 0.011, low + 0.07, h - 0.13, 0.002, th - 0.006, c, { b: 0.004, skip: "btd" }); } for (let i = 1; i < rs; i++) { const y = low + 0.07 + ((h - 0.2 - low) * i) / rs; k.box(mat, t, w - t, y - 0.011, y + 0.011, 0.002, th - 0.007, c, { b: 0.004, skip: "blr" }); }
    }
    k.box("brass", 0.06, w - 0.06, 0.035, 0.17, th, th + 0.003, BRASS, { b: 0.001, skip: "b" });
    const hx = (f ? -side : side) > 0 ? w - t / 2 : t / 2; if (o.push !== false) handle(k, hx, low + 0.2, th); else knob(k, hx, low, th);
    if (o.plate && !f) { k.box("brass", w / 2 - 0.13, w / 2 + 0.13, low - 0.03, low + 0.035, th, th + 0.008, BRASS, { b: 0.003, skip: "b" }); k.box("iron", w / 2 - 0.1, w / 2 + 0.1, low - 0.008, low + 0.014, th + 0.008, th + 0.0095, dim(IRON, 0.4), { b: 0, skip: "b" }); }
  });
  if (o.glass !== "none") pane(k, t, w - t, low + 0.07, h - 0.13, 0.001);
  for (const y of [0.25, h * 0.5, h - 0.25]) k.at(side > 0 ? 0 : w, y, th, 0, () => k.lathe("brass", 0, -0.05, 0, [[0.009, 0], [0.009, 0.1], [0, 0.104]], 8, BRASS));
};
export const doorway = (...a: Parameters<typeof hang>) => a[0].open(() => hang(...a));
const hang = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, c: Rgb, door: Rgb, o: Leaf & { leaves?: 1 | 2; open?: number; head?: number; number?: string; leadC?: Rgb[] } = {}) => {
  const t = 0.08, head = o.head ?? 0.42, dh = y1 - y0 - head - (head ? t : 0) - t * 0.6, n = o.leaves ?? 1, w = (x1 - x0 - 2 * t) / n, open = o.open ?? 0;
  for (const [a, b] of [[x0, x0 + t], [x1 - t, x1]]) k.box("paint", a, b, y0, y1, z - 0.09, z + 0.045, c, { b: 0.006, skip: "d" });
  k.box("paint", x0 + t, x1 - t, y1 - t * 0.6, y1, z - 0.09, z + 0.044, c, { b: 0.006, skip: "lr" });
  if (head) { const y = y0 + dh; k.box("paint", x0 + t, x1 - t, y, y + t, z - 0.09, z + 0.05, c, { b: 0.006, skip: "lr" }); k.sweep("paint", [[x0 + t, z + 0.05], [x1 - t, z + 0.05]], [[0, 0.02], [0.012, 0.026], [0.02, 0.05], [0.022, 0.064], [0, 0.07]], c, { base: y }); lights(k, x0 + t, x1 - t, y + t, y1 - t * 0.6, z + 0.01, 1, 1, door, { t: 0.04, d: 0.05, glass: o.leadC }); if (o.number) card(k, o.number, (x0 + x1) / 2, (y + t + y1 - t * 0.6) / 2, z - 0.012, head * 1.5, head * 0.62, { mat: "gilt" }); }
  k.box("stone", x0, x1, y0 - 0.12, y0 + 0.012, z - 0.14, z + 0.07, rgb("#b3aa9a"), { b: 0.01, skip: "bd" });
  for (let i = 0; i < n; i++) { const side = n === 1 ? (o.side ?? 1) : i ? -1 : 1, hx = side > 0 ? x0 + t + w * i : x0 + t + w * (i + 1), a = open * (n === 1 ? 1 : 0.86 + 0.14 * i); k.at(hx, y0 + 0.012, z - 0.02, side > 0 ? -a * -1 : -a, () => k.at(side > 0 ? 0 : -w, 0, 0, 0, () => leaf(k, w - 0.004, dh - 0.016, door, { ...o, side: side as 1 | -1 }))); }
};

export type RoomOpt = { cut?: (x: number) => number; wall: string; dado: string; ceil?: string; floor?: Mat; floorC?: string; h?: number; rail?: string; y0?: number };
export const room = (k: Kit, x0: number, x1: number, z0: number, z1: number, o: RoomOpt) => {
  const y0 = o.y0 ?? 0.14, h = o.h ?? 3.05, w = dim(mix(rgb(o.wall), [0.16, 0.14, 0.12], 0.62), 0.8), d = dim(rgb(o.dado), 0.75), rail = rgb(o.rail ?? "#5b3a24"), dh = 1.02, flat = { block: true };
  const step = 1.3, nx = Math.max(1, Math.round((x1 - x0) / step)), nz = Math.max(1, Math.round((z0 - z1) / step));
  const cut = (x: number, z: number) => (o.cut ? z1 + ((z - z1) * (o.cut(x) - z1)) / (z0 - z1) : z), sheet = (m: Mat, a: V3, u: V3, v: V3, nu: number, nv: number, c: Rgb) => { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const p = (s: number, t: number): V3 => [a[0] + (u[0] * s) / nu + (v[0] * t) / nv, a[1] + (u[1] * s) / nu + (v[1] * t) / nv, a[2] + (u[2] * s) / nu + (v[2] * t) / nv].map((q, n, l) => (n === 2 ? cut(l[0], q) : q)) as V3; k.quad(m, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), c); } k.block(a, u, v); };
  void flat;
  const D = z0 - z1, W = x1 - x0;
  sheet(o.floor ?? "floor", [x0, y0, z0], [W, 0, 0], [0, 0, -D], nx * 2, nz * 2, rgb(o.floorC ?? "#8f6a45"));
  sheet("soft", [x0, h, z1], [W, 0, 0], [0, 0, D], nx, nz, rgb(o.ceil ?? "#a8a69c"));
  for (let i = 1; i < nx * 2; i++) k.box("soft", x0 + (W * i) / (nx * 2) - 0.025, x0 + (W * i) / (nx * 2) + 0.025, h - 0.035, h, z1, cut(x0 + (W * i) / (nx * 2) + 0.03, z0), rgb(o.ceil ?? "#b0ada2"), { b: 0.006, skip: "tfb" });
  for (let i = 1; i < nz * 2; i++) k.box("soft", x0, o.cut ? x0 + W * 0.86 : x1, h - 0.03, h, z1 + (D * i) / (nz * 2) - 0.025, z1 + (D * i) / (nz * 2) + 0.025, rgb(o.ceil ?? "#b0ada2"), { b: 0.006, skip: "tlr" });
  for (const [a, u, n] of [[[x0, y0, z1], [W, 0, 0], nx * 2], [[x0, y0, z0], [0, 0, -D], nz * 2], [[x1, y0, z1], [0, 0, D], nz * 2]] as [V3, V3, number][]) {
    sheet("wood", a, u, [0, dh, 0], n, 1, d); sheet("wall", [a[0], y0 + dh, a[2]], u, [0, h - y0 - dh, 0], n, 2, w);
  }
  const path: V2[] = [[x0, z0], [x0, z1], [x1, z1], [x1, cut(x1, z0)]];
  k.sweep("wood", path, [[0, 0], [0.02, 0.005], [0.035, 0.03], [0.03, 0.05], [0, 0.06]].map(([a, b]) => [a, b] as V2), rail, { base: y0 + dh - 0.02 }); k.sweep("wood", path, [[0, 0], [0.025, 0], [0.025, 0.14], [0.012, 0.16], [0, 0.165]], rail, { base: y0 });
  k.sweep("soft", path, [[0, 0], [0.012, 0.01], [0.05, 0.06], [0.1, 0.1], [0.12, 0.12]], mix(rgb(o.ceil ?? "#d3d2ca"), [1, 1, 1], 0.1), { base: h - 0.12 });
  for (let i = 1; i < nx * 2; i++) k.box("wood", x0 + (W * i) / (nx * 2) - 0.02, x0 + (W * i) / (nx * 2) + 0.02, y0 + 0.16, y0 + dh - 0.02, z1, z1 + 0.012, dim(d, 0.85), { b: 0.002, skip: "btd" });
};
export const pendant = (k: Kit, x: number, y: number, z: number, len: number, o: { style?: "opal" | "green" | "bulb"; c?: Rgb; reach?: number } = {}) => {
  const y1 = y - len; k.lathe("brass", x, y - 0.03, z, [[0, 0], [0.05, 0.004], [0.055, 0.016], [0.05, 0.03]], 12, BRASS); k.tube("iron", [[x, y, z], [x + 0.002, (y + y1) / 2, z], [x, y1, z]], 0.006, 5, dim(BRASS, 0.4));
  if (o.style === "green") { k.lathe("gloss", x, y1 - 0.12, z, [[0.19, 0], [0.185, 0.02], [0.13, 0.07], [0.05, 0.1], [0.035, 0.15]], 18, rgb("#1f4a38")); k.lathe("gloss", x, y1 - 0.121, z, [[0.034, 0.145], [0.048, 0.096], [0.128, 0.066], [0.183, 0.018], [0.188, 0]].map(([a, b]) => [a * 0.985, b] as V2), 18, CREAM); k.lathe("globe", x, y1 - 0.14, z, [[0, 0], [0.03, 0.01], [0.038, 0.035], [0.02, 0.07], [0.014, 0.1]], 10, [1, 0.8, 0.45]); }
  else if (o.style === "bulb") { k.lathe("brass", x, y1 - 0.05, z, [[0.016, 0], [0.018, 0.04], [0.008, 0.06]], 8, BRASS); k.lathe("globe", x, y1 - 0.13, z, [[0, 0], [0.028, 0.012], [0.036, 0.036], [0.022, 0.07], [0.013, 0.085]], 10, [1, 0.78, 0.42]); }
  else { k.lathe("brass", x, y1 - 0.03, z, [[0.075, 0], [0.078, 0.02], [0.03, 0.045], [0.02, 0.09]], 14, BRASS); k.lathe("globe", x, y1 - 0.2, z, round([[0, 0], [0.07, 0.012], [0.118, 0.06], [0.122, 0.1], [0.09, 0.145], [0.072, 0.17]]), shades.under ? 24 : 16, [0.95, 0.8, 0.56]); }
  k.lamp(x, y1 - 0.24, z, o.c ?? WARM, o.reach ?? 1.15);
};
export const sconce = (k: Kit, x: number, y: number, z: number, glow = 0.5) => {
  k.at(x, y, z, 0, () => k.lathe("brass", 0, 0, 0, [[0.055, 0], [0.05, 0.012], [0.025, 0.02], [0, 0.024]], 14, BRASS), Math.PI / 2);
  k.tube("brass", [[x, y, z + 0.02], [x, y - 0.02, z + 0.1], [x, y + 0.02, z + 0.18], [x, y + 0.1, z + 0.2]], 0.009, 7, BRASS);
  k.lathe("brass", x, y + 0.09, z + 0.2, [[0.012, 0], [0.05, 0.016], [0.058, 0.03]], 12, BRASS);
  k.lathe("globe", x, y + 0.12, z + 0.2, round([[0.05, 0], [0.085, 0.04], [0.095, 0.085], [0.075, 0.14], [0.05, 0.165], [0.056, 0.185]]), shades.under ? 24 : 16, [0.85 * glow * 1.6, 0.72 * glow * 1.6, 0.5 * glow * 1.6]);
};
export const shelves = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, d: number, rows: number, c: Rgb, fill: (row: number, y: number, x0: number, x1: number, z: number) => void, bays = 1, mat: Mat = "wood") => {
  for (let i = 0; i <= bays; i++) { const x = x0 + ((x1 - x0 - 0.03) * i) / bays; k.box(mat, x, x + 0.03, y0, y1, z, z + d, c, { b: 0.003, skip: "bd" }); }
  for (let j = 0; j <= rows; j++) { const y = y0 + ((y1 - y0 - 0.03) * j) / rows; k.box(mat, x0 + 0.03, x1 - 0.03, y, y + 0.03, z, z + d - 0.003, c, { b: 0.003, skip: "blr" }); if (j < rows) for (let i = 0; i < bays; i++) fill(j * bays + i, y + 0.03, x0 + 0.04 + ((x1 - x0) * i) / bays, x0 - 0.02 + ((x1 - x0) * (i + 1)) / bays, z + d * 0.55); }
  k.quad(mat, [x0, y0, z + 0.004], [x1, y0, z + 0.004], [x1, y1, z + 0.004], [x0, y1, z + 0.004], dim(c, 0.6)); k.sweep(mat, [[x0 - 0.01, z], [x0 - 0.01, z + d], [x1 + 0.01, z + d], [x1 + 0.01, z]], [[0, 0], [0.02, 0.01], [0.035, 0.04], [0.045, 0.05], [0.045, 0.065], [0, 0.07]], c, { base: y1 });
  k.block([x0, y0, z], [x1 - x0, 0, 0], [0, y1 - y0, 0]);
};
export const curtain = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, c: Rgb, o: { pull?: number; folds?: number; depth?: number } = {}) => {
  const n = o.folds ?? Math.max(4, Math.round((x1 - x0) / 0.09)), dep = o.depth ?? 0.03, s = k.rnd() * 6;
  k.grid("cloth", n * 4, 6, (u, v) => { const g = (o.pull ?? 0) * Math.sin(v * Math.PI) * 0.35, x = x0 + (x1 - x0) * (g > 0 ? u * (1 - g) : 1 - (1 - u) * (1 + g)); return [x, y0 + (y1 - y0) * v, z + Math.sin(u * n * Math.PI * 2 + s + Math.sin(v * 3) * 0.4) * dep * (0.6 + 0.4 * (1 - v))]; }, (u) => dim(c, 0.86 + 0.14 * Math.sin(u * n * Math.PI * 2 + s)), [2, 2]);
};
export const siding = (k: Kit, x0: number, x1: number, y0: number, y1: number, z: number, c: Rgb) => {
  const e = 0.112, n = Math.ceil((y1 - y0) / e);
  for (let i = 0; i < n; i++) { const a = y0 + i * e, b = Math.min(y1, a + e); let x = x0; while (x < x1 - 0.001) { let q = x + 1.4 + k.rnd() * 2.4; if (x1 - q < 0.5) q = x1; const t = dim(c, 0.95 + k.rnd() * 0.08), l = 0.02 + k.rnd() * 0.003; k.quad("paint", [x, a, z + l], [q, a, z + l], [q, b + 0.004, z + 0.002], [x, b + 0.004, z + 0.002], t, { e: [[8, 8, 0, -(b - a)], [8, 8, 0, -(b - a)], [8, 8, b - a, 0], [8, 8, b - a, 0]].map((r) => r) }); k.quad("paint", [x, a, z], [q, a, z], [q, a, z + l], [x, a, z + l], dim(t, 0.6)); x = q; } }
  k.block([x0, y0, z], [x1 - x0, 0, 0], [0, y1 - y0, 0]);
};
export const solidLine = (k: Kit, x0: number, z0: number, x1: number, z1: number) => { const a = k.world(x0, 0, z0), b = k.world(x1, 0, z1); k.solids.push({ a: [a[0], a[2]], b: [b[0], b[2]] }); };
