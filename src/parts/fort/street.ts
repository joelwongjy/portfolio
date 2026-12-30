import { clad, frame, pane, place, reveal, solid, type Hole } from "../halls/parts";
import { lantern, rail, word } from "../inn/bits";
import { arc, dim, mix, rgb, type Kit, type Mat, type Rgb, type V2, type V3 } from "../shops/kit";
import { C, lid, log, shade, shakes } from "./timber";

type Front = { h: number; col: Rgb; trim: Rgb; low: string; up?: string; top?: "flat" | "step" | "curve" | "gable" | "none"; rise?: number; name?: string; font?: string; ink?: Rgb; plate?: Rgb; sub?: string; porch?: number; roof?: "shake" | "deck" | "none"; mat?: Mat; bare?: boolean };
const SIZE: Record<string, [number, number, number]> = { w: [1.15, 0.85, 1.65], s: [2.1, 0.6, 2.0], d: [1.05, 0.04, 2.6], D: [1.8, 0.04, 2.7], b: [1.9, 0.04, 2.7], u: [1.0, 4.35, 1.75], U: [1.1, 3.75, 2.3] };

const fill = (k: Kit, kind: string, h: Hole, trim: Rgb, leaf: Rgb, fine: boolean) => {
  const [a, b, y0, y1] = h, m = (a + b) / 2, z = -0.1, door = "dDbU".includes(kind), hole = dim(C.night, 0.8);
  k.quad("soft", [a, y0, -0.75], [b, y0, -0.75], [b, y1, -0.75], [a, y1, -0.75], hole, { a: 0.4 });
  reveal(k, h, 0.75, dim(trim, 0.5), "paint");
  if (!fine) { pane(k, a, b, y0, y1, z); return; }
  frame(k, h, 0.13, 0.06, trim, { foot: !door });
  k.box("paint", a - 0.2, b + 0.2, y1 + 0.13, y1 + 0.21, 0, 0.13, trim, { b: 0.02, skip: "b" });
  if (!door) k.box("paint", a - 0.18, b + 0.18, y0 - 0.18, y0 - 0.1, 0, 0.12, trim, { b: 0.015, skip: "b" });
  const bar = (x0: number, x1: number, v0: number, v1: number, d = 0.05, c = trim) => k.box("paint", x0, x1, v0, v1, z - 0.02, z + d, c, { b: 0.006, skip: "b" });
  if (kind === "b") {
    for (const s of [-1, 1]) k.at(m + s * (b - a) / 2, 0, -0.12, s * 0.22, () => { const w = (b - a) / 2 - 0.03, x = s > 0 ? -w : 0; k.extrude("paint", [[x, 0.55], [x + w, 0.55], [x + w, s > 0 ? 1.75 : 1.5], [x + w / 2, 1.62], [x, s > 0 ? 1.5 : 1.75]], [], -0.02, 0.02, leaf, { back: true, b: 0.004 }); for (let i = 0; i < 10; i++) k.box("paint", x + 0.09, x + w - 0.09, 0.66 + i * 0.078, 0.71 + i * 0.078, 0.02, 0.035, dim(leaf, i % 2 ? 0.8 : 1.12), { b: 0.004, skip: "b" }); });
    k.box("floor", a, b, 0.02, 0.05, -0.75, 0, C.deck, { b: 0 });
    k.quad("wall", [a, y0, -0.74], [b, y0, -0.74], [b, y1, -0.74], [a, y1, -0.74], rgb("#4a2c1c"), { a: 0.6 });
    for (const y of [1.25, 1.7, 2.15]) { k.box("paint", a, b, y - 0.03, y, -0.74, -0.56, rgb("#6a4226"), { b: 0 }); for (let i = 0; i < 9; i++) k.lathe("soft", a + 0.13 + (i * (b - a - 0.26)) / 8, y, -0.64, [[0.035, 0], [0.035, 0.16], [0.013, 0.22], [0.013, 0.29], [0, 0.29]], 6, [rgb("#3d5a3c"), rgb("#7a4a1c"), rgb("#8f8a76")][(i + Math.round(y * 4)) % 3]); }
    k.box("paint", a, b, 0.05, 1.0, -0.72, -0.5, rgb("#5b3420"), { b: 0.02 });
    return;
  }
  if (door) {
    const leaves = b - a > 1.4 ? 2 : 1, top = y0 + 2.1, w = (b - a) / leaves;
    bar(a, b, top, top + 0.1); pane(k, a, b, top + 0.1, y1, z);
    for (let i = 0; i < leaves; i++) { const x = a + i * w; k.box("paint", x + 0.01, x + w - 0.01, y0, top, z - 0.04, z, leaf, { b: 0.008, skip: "b" }); k.quad("soft", [x + 0.17, y0 + 1.0, z + 0.004], [x + w - 0.17, y0 + 1.0, z + 0.004], [x + w - 0.17, top - 0.16, z + 0.004], [x + 0.17, top - 0.16, z + 0.004], hole); pane(k, x + 0.17, x + w - 0.17, y0 + 1.0, top - 0.16, z + 0.012); k.box("paint", x + 0.17, x + w - 0.17, y0 + 0.2, y0 + 0.82, z, z + 0.025, dim(leaf, 1.15), { b: 0.02, skip: "b" }); k.lathe("iron", i ? x + 0.1 : x + w - 0.1, y0 + 1.0, z + 0.05, [[0.02, -0.04], [0.034, 0], [0.02, 0.04]], 6, C.gold); }
    return;
  }
  const shop = kind === "s", nx = shop ? 3 : 2, ny = shop ? 2 : 2;
  for (const [p, q] of [[a, a + 0.06], [b - 0.06, b]]) bar(p, q, y0, y1); for (const [p, q] of [[y0, y0 + 0.07], [y1 - 0.06, y1]]) bar(a, b, p, q);
  for (let i = 1; i < nx; i++) bar(a + ((b - a) * i) / nx - 0.018, a + ((b - a) * i) / nx + 0.018, y0, y1, 0.03); for (let i = 1; i < ny; i++) bar(a, b, y0 + (y1 - y0) * (shop ? 0.72 : 0.5) - 0.022, y0 + (y1 - y0) * (shop ? 0.72 : 0.5) + 0.022, 0.035);
  pane(k, a, b, y0, y1, z);
  if (shop) for (const [y, n] of [[y0 + 0.02, 5], [y0 + 0.62, 6]] as V2[]) { k.box("floor", a, b, y - 0.03, y, -0.7, -0.22, C.raw, { b: 0 }); for (let i = 0; i < n; i++) { const x = a + ((i + 0.5) * (b - a)) / n, c = [rgb("#5a3024"), rgb("#8a7040"), rgb("#34474a"), rgb("#9a8f78"), rgb("#54482f")][Math.floor(k.rnd() * 5)], hh = 0.2 + k.rnd() * 0.22; if (k.rnd() < 0.5) k.lathe("soft", x, y, -0.42, [[0.1, 0], [0.12, 0.03], [0.12, hh * 0.7], [0.06, hh], [0, hh]], 8, c); else k.box("soft", x - 0.13, x + 0.13, y, y + hh * 0.8, -0.55, -0.3, c); } }
  else for (const s of [-1, 1]) k.grid("soft", 6, 1, (u, v) => { const w = 0.34 * (b - a), x = s < 0 ? a + u * w : b - w + u * w; return [x, y0 + v * (y1 - y0), -0.24 + Math.sin(u * 19) * 0.03]; }, C.cream);
};

const spread = (L: number, row: string) => { const total = [...row].reduce((n, c) => n + SIZE[c][0], 0), gap = (L - total) / (row.length + 0.6); let x = gap * 0.8; return [...row].map((c) => { const [w, y, h] = SIZE[c], out: [string, Hole] = [c, [x, x + w, y, y + h]]; x += w + gap; return out; }); };

export const front = (k: Kit, p: V2, q: V2, s: Front, fine: boolean) => place(k, p, q, (L) => {
  k.outside = true;
  const mat = s.mat ?? "wall", bays = [...spread(L, s.low), ...(s.up ? spread(L, s.up) : [])].filter(([, h]) => h[1] < L - 0.05 && h[0] > 0.05), rise = s.rise ?? 1.3, top = s.top ?? "flat", H = s.h, crown = top === "none" ? H : H + rise;
  if (!s.bare) clad(k, 0, L, 0, H, s.col, { mat, step: 2.4, holes: bays.map((b) => b[1]), block: false });
  for (const [c, h] of bays) fill(k, c, h, s.trim, "bD".includes(c) ? rgb("#5b3420") : dim(s.trim, 0.72), fine);
  for (const x of [0, L]) k.box("paint", x - 0.09, x + 0.09, 0, H, -0.06, 0.05, s.trim, { b: 0.012, skip: "bd" });
  k.box("paint", -0.05, L + 0.05, 0, 0.22, -0.02, 0.05, dim(s.trim, 0.7), { b: 0.015, skip: "bd" });
  if (top !== "none") {
    const e = rise, line: V2[] = top === "step" ? [[L, H], [L, H + e * 0.55], [L * 0.78, H + e * 0.55], [L * 0.78, H + e], [L * 0.22, H + e], [L * 0.22, H + e * 0.55], [0, H + e * 0.55], [0, H]] : top === "curve" ? [[L, H], [L, H + e * 0.45], [L * 0.82, H + e * 0.45], ...arc(L / 2, H + e * 0.45, L * 0.32, 0, Math.PI, fine ? 14 : 6, e * 0.55), [L * 0.18, H + e * 0.45], [0, H + e * 0.45], [0, H]] : top === "gable" ? [[L, H], [L, H + 0.2], [L / 2, H + e], [0, H + 0.2], [0, H]] : [[L, H], [L, H + e], [0, H + e], [0, H]];
    k.extrude(mat, line, [], -0.14, 0, s.col, { b: 0.004, back: true });
    const edge = line.slice(1, -1).reverse(), prof: V2[] = fine ? [[0, -0.2], [0, 0.03], [0.03, 0.05], [0.05, 0.13], [0.1, 0.17], [0.16, 0.18], [0.16, -0.2], [0, -0.2]] : [[0, -0.18], [0, 0.17], [0.15, 0.17], [0.15, -0.18]];
    k.sweep("paint", edge, prof, s.trim, { plane: "xy" });
    if (fine && top === "flat") for (let i = 0, n = Math.round(L / 0.75); i <= n; i++) { const x = 0.12 + ((L - 0.24) * i) / n; k.box("paint", x - 0.06, x + 0.06, H + rise - 0.34, H + rise, 0, 0.15, s.trim, { b: 0.02, skip: "b" }); k.box("paint", x - 0.045, x + 0.045, H + rise - 0.46, H + rise - 0.34, 0, 0.08, s.trim, { b: 0.015, skip: "b" }); }
  }
  if (s.name) {
    const y = top === "none" ? H - 0.6 : H + rise * (top === "gable" ? 0.42 : 0.47), wide = Math.min(L - 0.7, top === "step" || top === "curve" ? L * 0.56 : 99, s.name.length * 0.5 + 1), tall = Math.min(0.82, rise * 0.62);
    if (s.plate) { k.box("paint", L / 2 - wide / 2, L / 2 + wide / 2, y - tall / 2, y + tall / 2, 0.02, 0.09, s.plate, { b: 0.012, skip: "b" }); if (fine) for (const v of [y - tall / 2, y + tall / 2]) k.box("paint", L / 2 - wide / 2 - 0.05, L / 2 + wide / 2 + 0.05, v - 0.035, v + 0.035, 0.02, 0.13, s.trim, { b: 0.012, skip: "b" }); }
    const both = s.sub && fine; word(k, s.name, s.font ?? "bevan", tall * (both ? 0.44 : 0.56), L / 2, y + (both ? tall * 0.13 : 0), s.plate ? 0.09 : 0.01, 0.025, s.ink ?? C.cream, { max: wide - 0.4, keep: fine ? 0.02 : 0.08 });
    if (both) word(k, s.sub!, "goudy", tall * 0.17, L / 2, y - tall * 0.29, s.plate ? 0.09 : 0.01, 0.015, s.ink ?? C.cream, { max: wide - 0.4, gap: 0.12, keep: 0.05 });
  }
  if (s.porch) {
    const d = s.porch, deck = s.roof === "deck", y = deck ? 3.55 : 2.95, n = Math.max(1, Math.round(L / 2.9)), xs = Array.from({ length: n + 1 }, (_, i) => 0.14 + ((L - 0.28) * i) / n);
    k.box("floor", 0, L, 0, 0.035, 0, d + 0.08, C.deck, { b: 0.008, skip: "bd" });
    shade(k, -0.1, L + 0.1, -0.2, y - 0.02, -0.9, d - 0.15, 0.55);
    for (const x of xs) {
      const w = k.world(x, 0, d); k.solids.push({ a: [w[0] - 0.1, w[2]], b: [w[0] + 0.1, w[2]] });
      if (deck) { k.box("paint", x - 0.13, x + 0.13, 0.03, 0.85, d - 0.13, d + 0.13, s.trim, { b: 0.015, skip: "d" }); k.lathe("paint", x, 0.85, d, [[0.13, 0], [0.13, 0.05], [0.09, 0.09], [0.105, 0.4], [0.08, 2.15], [0.115, 2.2], [0.115, 2.27], [0.085, 2.3], [0.085, 2.5]], fine ? 10 : 5, s.trim); }
      else log(k, [x, 0, d], [x, y - 0.1, d], 0.1, C.old, { seg: fine ? 8 : 5, ends: "" });
      if (fine) for (const q of [-1, 1]) { if ((q < 0 && x < 0.5) || (q > 0 && x > L - 0.5)) continue; if (deck) { const r: V2[] = arc(x + q * 0.62, y - 0.72, 0.54, q > 0 ? Math.PI : 0, Math.PI / 2, 6); k.extrude("paint", [[x + q * 0.08, y - 0.72], ...r, [x + q * 0.62, y - 0.1], [x + q * 0.08, y - 0.1]], [], d - 0.025, d + 0.025, s.trim, { back: true, b: 0.004 }); } else log(k, [x, y - 0.75, d], [x + q * 0.6, y - 0.16, d], 0.055, C.old, { seg: 6, ends: "" }); }
    }
    if (deck) {
      k.box("paint", -0.02, L + 0.02, y - 0.12, y + 0.16, d - 0.1, d + 0.1, s.trim, { b: 0.015 }); k.box("floor", 0, L, y, y + 0.1, 0, d, C.deck, { b: 0, skip: "b" });
      if (fine) for (let i = 0, m = Math.round(L / 0.6); i < m; i++) { const x = ((i + 0.5) * L) / m; k.box("floor", x - 0.04, x + 0.04, y - 0.13, y, 0.02, d - 0.1, dim(C.cream, 0.8), { b: 0, skip: "tbf" }); }
      if (fine) for (let i = 0; i < n; i++) rail(k, xs[i] + 0.09, xs[i + 1] - 0.09, y + 0.12, d, s.trim); else k.box("paint", 0, L, y + 0.75, y + 0.92, d - 0.05, d + 0.05, s.trim, { b: 0 });
      for (const x of xs) { k.box("paint", x - 0.08, x + 0.08, y + 0.1, y + 1.05, d - 0.08, d + 0.08, s.trim, { b: 0.012 }); if (fine) k.lathe("paint", x, y + 1.05, d, [[0.1, 0], [0.1, 0.03], [0.04, 0.06], [0.085, 0.14], [0.05, 0.22], [0, 0.24]], 8, C.gold); }
    } else {
      log(k, [-0.15, y - 0.06, d], [L + 0.15, y - 0.06, d], 0.1, C.old, { seg: fine ? 7 : 4 });
      if (s.roof !== "none") {
        const e = d + 0.42, a: V3 = [-0.12, y - 0.04, e], b: V3 = [L + 0.12, y - 0.04, e], c: V3 = [L + 0.12, y + 0.8, 0.02], f: V3 = [-0.12, y + 0.8, 0.02];
        shakes(k, a, b, c, f, fine); k.quad("floor", f, c, b, a, dim(C.deck, 0.75)); for (const [m, o] of [[a, f], [c, b]]) k.quad("wood", [m[0], m[1] - 0.12, m[2]], m, o, [o[0], o[1] - 0.12, o[2]], C.old);
        if (fine) for (let i = 0, m = Math.round(L / 0.9); i <= m; i++) { const x = (i * L) / m; log(k, [x, y - 0.12, e - 0.02], [x, y + 0.7, 0], 0.045, C.old, { seg: 5, ends: "a" }); }
      }
    }
    if (fine) for (let i = 0; i < n; i += 2) lantern(k, (xs[i] + xs[i + 1]) / 2, deck ? 2.55 : 2.2, d * 0.62, 0.45);
  }
});

const wall = (k: Kit, path: V2[], h: number, col: Rgb, mat: Mat = "wall") => { for (let i = 1; i < path.length; i++) place(k, path[i - 1], path[i], (L) => { k.outside = true; clad(k, 0, L, 0, h, col, { mat, step: 5, block: false }); k.box("paint", -0.03, L + 0.03, h - 0.02, h + 0.12, -0.16, 0.06, dim(col, 0.7), { b: 0 }); }); };

const MERCH: V2[] = [[-77.94, -142.86], [-77.92, -145.27], [-78.25, -154.96], [-73, -155.11], [-72.71, -160.45], [-73.58, -160.48], [-73.56, -161.75], [-75.15, -161.69], [-81.89, -168.58], [-84.04, -168.58], [-84.33, -171.2], [-93.2, -171.1], [-99.69, -171.02], [-99.65, -169.59], [-108.93, -169.57], [-108.93, -169.96]];
const SALOON: V2[] = [[-108.93, -169.96], [-122.33, -169.96], [-128.07, -162.71], [-125.04, -152.9], [-124.83, -151.01]];
const REAR: V2[] = [[-124.83, -151.62], [-125.7, -151.64], [-125.71, -142.43], [-122.24, -142.39], [-121.82, -133.27], [-118.72, -133.97], [-115.4, -136.47], [-111.06, -139.02], [-108.87, -139.9], [-99.82, -141.0], [-98.23, -142.76]];
const TRADE: V2[] = [[-76.5, -183.98], [-71.1, -179.25], [-66.27, -184.62], [-68.06, -186.24], [-64.47, -190.19], [-67.93, -193.32]];
const RANGE: V2[] = [[-67.93, -193.32], [-66.33, -195.26], [-70.85, -198.71], [-73.33, -201.55], [-72.74, -203.89], [-76.84, -207.21], [-83.4, -197.57], [-87.93, -190.59], [-86.48, -189.53], [-85.81, -190.42], [-76.5, -183.98]];

const gallery = (k: Kit, fine: boolean) => {
  const col = rgb("#a08a63"), trim = rgb("#6b3b26");
  place(k, [-85.81, -190.42], [-76.5, -183.98], (L) => {
    k.outside = true;
    const a = 0.8, b = L - 0.8, y0 = 1.02, y1 = 3.0, D = 5.2;
    clad(k, 0, L, 0, 4, col, { mat: "wall", step: 2.4, holes: [[a, b, y0, y1]], block: false }); frame(k, [a, b, y0, y1], 0.16, 0.07, trim);
    k.box("floor", a - 0.2, b + 0.2, y0 - 0.02, y0 + 0.07, -0.45, 0.34, C.deck, { b: 0.015 });
    shade(k, a, b, y0 + 0.08, 4, -D - 0.1, -0.1, 0.72); shade(k, -0.1, L + 0.1, 0, 2.9, -0.1, 1.7, 0.6);
    k.grid("soft", 14, 8, (u, v) => { const t = (u - 0.5) * 2; return [L / 2 + t * (L / 2 - 0.2), v * 4, -D + Math.pow(Math.abs(t), 3) * 1.6]; }, (_, v) => mix(rgb("#e2b27c"), rgb("#6fa3bd"), Math.min(1, Math.max(0, v - 0.3) * 1.7)));
    for (const [z, h, c, w] of [[-4.7, 1.7, "#a4664a", 1.1], [-4.1, 1.25, "#8d4d35", 1.7]] as [number, number, string, number][]) { const pts: V2[] = [[0.4, 0]]; pts.push([L - 0.4, 0]); for (let i = 26; i >= 0; i--) { const u = i / 26, m = Math.sin(u * 6.3 * w + z) * 0.5 + 0.5; pts.push([0.4 + u * (L - 0.8), h * (0.62 + 0.55 * Math.min(1, Math.max(0, (m - 0.45) * 5)))]); } k.extrude("soft", pts, [], z - 0.05, z, rgb(c), { b: 0 }); }
    k.quad("soft", [0.2, 0.35, 0], [L - 0.2, 0.35, 0], [L - 0.2, 0.75, -D], [0.2, 0.75, -D], rgb("#b08555")); k.quad("soft", [0, y1 + 0.2, -D], [L, y1 + 0.2, -D], [L, y1 + 0.2, 0], [0, y1 + 0.2, 0], C.dark);
    for (const x of [0.1, L - 0.1]) k.quad("wall", ...((x < 1 ? [[x, 0, 0], [x, 0, -D], [x, 4, -D], [x, 4, 0]] : [[x, 0, -D], [x, 0, 0], [x, 4, 0], [x, 4, -D]]) as [V3, V3, V3, V3]), C.raw);
    if (fine) {
      const green = rgb("#5f7a4a"), tin = rgb("#b9b4a6");
      for (const [x, z, s] of [[2, -3.1, 1], [5.3, -3.6, 1.2], [8.7, -2.9, 0.85]]) { k.tube("soft", [[x, 0.5, z], [x, 0.5 + 1.5 * s, z], [x, 0.62 + 1.5 * s, z]], (t) => (t > 0.9 ? 0.05 : 0.11 * s), 8, green); for (const q of [-1, 1]) k.tube("soft", [[x, 1.1 * s, z], [x + q * 0.3 * s, 1.12 * s, z], [x + q * 0.34 * s, 1.3 * s, z], [x + q * 0.34 * s, 1.65 * s, z]], 0.065 * s, 6, green); }
      for (const [x0, x1, y, z] of [[2.7, 4.6, 1.3, -2.6], [6, 8, 1.45, -3]]) { k.box("floor", x0, x1, y - 0.06, y, z - 0.1, z + 0.1, C.raw); for (const x of [x0 + 0.1, x1 - 0.1]) k.box("wood", x - 0.05, x + 0.05, 0.4, y, z - 0.05, z + 0.05, C.old); for (let i = 0; i < 5; i++) k.lathe("iron", x0 + 0.22 + (i * (x1 - x0 - 0.44)) / 4, y, z, i % 2 ? [[0.06, 0], [0.06, 0.17], [0.025, 0.24], [0.025, 0.32], [0, 0.32]] : [[0.08, 0], [0.08, 0.2], [0, 0.2]], 8, i % 2 ? rgb("#6d8a55") : tin); }
      const wheel = (x: number, y: number, z: number, r: number) => { k.tube("wood", Array.from({ length: 20 }, (_, i) => [x + Math.cos(i * 0.31416) * r, y + Math.sin(i * 0.31416) * r, z] as V3), 0.045, 5, C.old, true); for (let i = 0; i < 10; i++) k.tube("wood", [[x, y, z], [x + Math.cos(i * 0.62832) * r, y + Math.sin(i * 0.62832) * r, z]], 0.022, 4, C.old); k.lathe("wood", x, y - 0.08, z, [[0.09, 0], [0.09, 0.16], [0, 0.16]], 8, C.old); };
      wheel(9.6, 1.05, -3.3, 0.55); wheel(1.2, 1.0, -2.2, 0.5);
      k.tube("iron", Array.from({ length: 13 }, (_, i) => [a + ((b - a) * i) / 12, 1.42 - Math.sin((i / 12) * Math.PI) * 0.16, 0.05] as V3), 0.014, 4, C.black); k.box("paint", L / 2 - 0.55, L / 2 + 0.55, 1.02, 1.3, 0.05, 0.08, C.cream); word(k, "BACK SOON", "bevan", 0.12, L / 2, 1.16, 0.08, 0.01, trim, { max: 0.95, keep: 0.05 });
    }
  });
  front(k, [-85.81, -190.42], [-76.5, -183.98], { h: 4, col, trim, low: "", top: "none", porch: 1.75, bare: true }, fine);
  place(k, [-85.81, -190.42], [-76.5, -183.98], (L) => { k.outside = true; k.extrude("wall", [[0, 4], [L, 4], [L, 5.2], [L * 0.75, 5.2], [L * 0.75, 5.7], [L * 0.25, 5.7], [L * 0.25, 5.2], [0, 5.2]], [], -0.14, 0, col, { back: true }); k.sweep("paint", [[0, 5.2], [L * 0.25, 5.2], [L * 0.25, 5.7], [L * 0.75, 5.7], [L * 0.75, 5.2], [L, 5.2]], [[0, -0.18], [0, 0.06], [0.06, 0.14], [0.14, 0.15], [0.14, -0.18]], trim, { plane: "xy" }); k.box("paint", L * 0.27, L * 0.73, 4.45, 5.3, 0.02, 0.08, trim, { b: 0.015 }); word(k, "TIN CAN GALLERY", "circus", 0.42, L / 2, 4.88, 0.08, 0.025, rgb("#f0d9a2"), { max: L * 0.42, keep: fine ? 0.02 : 0.08 }); });
};

export const street = (k: Kit, fine: boolean) => {
  const f = (p: V2, q: V2, s: Front) => front(k, p, q, s, fine), M = MERCH, S = SALOON, white = C.white, W = { h: 7.0, col: white, trim: rgb("#efe7d4") };
  f(M[1], M[2], { h: 4.4, col: rgb("#9c7b4d"), trim: rgb("#51372a"), low: "wdw", top: "step", name: "SADDLES & TACK", font: "bevan", plate: rgb("#51372a"), ink: rgb("#e9cf95"), porch: 1.5 });
  f(M[2], M[3], { h: 4.4, col: rgb("#7f8a78"), trim: rgb("#e2d8c0"), low: "w", top: "none" });
  f(M[3], M[4], { h: 4.4, col: rgb("#7f8a78"), trim: rgb("#e2d8c0"), low: "wd", top: "gable", rise: 1.7, name: "MAPS & CHARTS", font: "goudy", ink: C.dark });
  wall(k, [M[0], M[1]], 4.6, rgb("#9c7b4d")); wall(k, M.slice(4, 8), 4.6, rgb("#7f8a78")); wall(k, M.slice(8, 11), 5.4, rgb("#7e4032"));
  f(M[7], M[8], { h: 4.6, col: rgb("#7e4032"), trim: rgb("#e6d6b4"), low: "sDs", top: "curve", rise: 2.3, name: "DROVERS", sub: "GENERAL MERCHANDISE", font: "circus", plate: rgb("#21403d"), ink: rgb("#efcf85"), porch: 1.45 });
  f(M[10], M[11], { h: 4.8, col: rgb("#a5875a"), trim: rgb("#3c4a3a"), low: "sDs", top: "flat", rise: 1.6, name: "PRAIRIE OUTFITTERS", font: "bevan", plate: rgb("#3c4a3a"), ink: rgb("#efd08a"), porch: 1.7 });
  f(M[11], M[12], { h: 4.2, col: rgb("#5f7a7c"), trim: rgb("#e2d5b8"), low: "wdw", top: "step", rise: 1.9, name: "HATS & BOOTS", font: "circus", plate: rgb("#7a2f22"), ink: rgb("#f2dca6"), porch: 1.7 });
  wall(k, [M[12], M[13]], 6.6, rgb("#a9795a")); wall(k, [M[14], M[15]], 6.6, white);
  f(M[13], M[14], { h: 6.6, col: rgb("#a9795a"), trim: rgb("#ead9b7"), low: "wdsw", up: "uuuu", top: "flat", rise: 1.1, name: "COTTONWOOD HOUSE", sub: "ROOMS * MEALS * BATHS".replace(/\*/g, "-"), font: "goudy", plate: rgb("#3a2b24"), ink: rgb("#e6c885"), porch: 1.75, roof: "deck" });
  f(S[0], S[1], { ...W, low: "wwbww", up: "uuUuu", top: "curve", rise: 2.0, name: "THE GILDED STIRRUP", sub: "SALOON - SONG - SARSAPARILLA", font: "circus", plate: rgb("#e9dfc6"), ink: rgb("#8f5d16"), porch: 1.85, roof: "deck" });
  f(S[1], S[2], { ...W, low: "wbw", up: "uUu", top: "flat", rise: 1.3, name: "THE GILDED STIRRUP", font: "circus", plate: rgb("#e9dfc6"), ink: rgb("#8f5d16"), porch: 1.85, roof: "deck" });
  f(S[2], S[3], { ...W, low: "wwdw", up: "uuUu", top: "flat", rise: 1.3, porch: 1.85, roof: "deck" });
  wall(k, [S[3], S[4]], 7, white); wall(k, REAR.slice(0, 2), 5.2, rgb("#8d7a64")); wall(k, REAR.slice(2, 4), 5.2, rgb("#8d7a64")); wall(k, REAR.slice(4), 5.2, rgb("#8d7a64"));
  f(REAR[1], REAR[2], { h: 5.2, col: rgb("#6f7f6c"), trim: rgb("#e6dcc2"), low: "wsDsw", top: "step", rise: 1.7, name: "STEAMBOAT SUPPLY CO.", sub: "ROPE - LAMPS - TIN WARE", font: "bevan", plate: rgb("#2c3a42"), ink: rgb("#efd08a"), porch: 1.6 });
  f(REAR[3], REAR[4], { h: 5.2, col: rgb("#a06a48"), trim: rgb("#e6d6b4"), low: "sdws", top: "curve", rise: 1.9, name: "PRALINES", sub: "MADE THIS MORNING", font: "circus", plate: rgb("#4d2430"), ink: rgb("#f0d9a2") });
  for (const [i, sg] of [[1, 1], [2, 1]]) { const c = S[i], n = (a: V2, b: V2): V2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, p = n(S[i - 1], c), q = n(c, S[i + 1]), d = 1.85, t = 1 + p[0] * q[0] + p[1] * q[1], A: V3 = [c[0] + p[0] * d, 0, c[1] + p[1] * d], B: V3 = [c[0] + ((p[0] + q[0]) / t) * d, 0, c[1] + ((p[1] + q[1]) / t) * d], D: V3 = [c[0] + q[0] * d, 0, c[1] + q[1] * d]; if (!sg) continue;
    for (const [y, up] of [[3.65, true], [3.52, false], [0.034, true]] as [number, boolean][]) { const o: V3 = [c[0], y, c[1]], l = [A, B, D].map((v) => [v[0], y, v[2]] as V3); if (up) k.quad("floor", o, l[2], l[1], l[0], C.deck); else k.quad("floor", o, l[0], l[1], l[2], C.cream); }
    for (const [u, v] of [[A, B], [B, D]]) place(k, [u[0], u[2]], [v[0], v[2]], (L) => { k.outside = true; k.box("paint", 0, L, 3.43, 3.71, -0.1, 0.1, W.trim); if (fine) rail(k, 0, L, 3.67, 0, W.trim); else k.box("paint", 0, L, 4.3, 4.47, -0.05, 0.05, W.trim); }); }
  if (fine) for (const [i, L] of [[0, 13.4], [1, 9.25], [2, 10.27]]) place(k, S[i], S[i + 1], () => { k.outside = true; k.box("paint", 0, L, 6.72, 6.8, 0, 0.09, C.gold, { b: 0.01 }); k.box("paint", 0, L, 6.92, 6.97, 0, 0.06, C.gold, { b: 0.01 }); k.box("paint", 0, L, 3.6, 3.65, 1.95, 1.97, C.gold, { b: 0 }); k.box("paint", 0, L, 3.46, 3.49, 1.95, 1.97, C.gold, { b: 0 }); });
  const T = TRADE;
  f(T[0], T[1], { h: 4, col: rgb("#7c5d40"), trim: rgb("#3b2a20"), low: "sds", top: "flat", rise: 1.4, name: "LONG TRAIL TRADING CO.", font: "bevan", plate: rgb("#2f4a4a"), ink: rgb("#efd08a"), porch: 1.75 });
  f(T[1], T[2], { h: 4, col: rgb("#7c5d40"), trim: rgb("#3b2a20"), low: "wsw", top: "gable", rise: 1.9, porch: 1.3 });
  gallery(k, fine); wall(k, T.slice(2), 4.6, rgb("#7c5d40")); wall(k, RANGE.slice(0, 10), 4.6, rgb("#8d7a64"));
  const ridge = (p: V2, q: V2, y: number, back: number, rise: number) => place(k, p, q, (L) => {
    k.outside = true; const z0 = -0.2, z1 = -back, m = (z0 + z1) / 2, A: V3 = [0.1, y, z0], B: V3 = [L - 0.1, y, z0], D: V3 = [L - 0.1, y, z1], E: V3 = [0.1, y, z1], a: V3 = [0.1, y + rise, m], b: V3 = [L - 0.1, y + rise, m];
    shakes(k, A, B, b, a, false); shakes(k, D, E, a, b, false); k.quad("wall", E, A, a, a, rgb("#8d7a64")); k.quad("wall", B, D, b, b, rgb("#8d7a64"));
    if (fine) { k.box("paint", L * 0.3, L * 0.3 + 0.6, y + rise * 0.4, y + rise + 0.7, m - 1.2, m - 0.6, rgb("#7a4a38"), { b: 0.02 }); k.lathe("iron", L * 0.7, y + rise * 0.6, m + 0.8, [[0.12, 0], [0.12, rise * 0.4 + 0.7], [0.22, rise * 0.4 + 0.72], [0, rise * 0.4 + 0.95]], 8, C.black); }
  });
  ridge(M[10], M[11], 4.4, 13, 1.5); ridge(M[11], M[12], 4.3, 12, 1.6); ridge(M[13], M[14], 6.5, 13, 1.0); ridge(S[0], S[1], 6.9, 15, 1.7); ridge(M[1], M[2], 4.3, 10, 1.1); ridge(M[7], M[8], 4.4, 10, 1.5);
  ridge(TRADE[0], TRADE[1], 4, 9, 1.3); ridge([-85.81, -190.42], [-76.5, -183.98], 4, 14, 1.6);
  const cover = rgb("#7a7268"); lid(k, [...MERCH, [-104, -141.5]], 4.3, cover); lid(k, [...SALOON, ...REAR.slice(1), [-104, -155]], 5.15, cover); lid(k, [...TRADE, ...RANGE.slice(1, 10)], 3.95, cover);
  for (const l of [[...MERCH], [...SALOON, ...REAR.slice(1)], TRADE, RANGE]) solid(k, l);
};
