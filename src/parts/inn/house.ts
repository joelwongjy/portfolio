import { pace } from "../../core/pace";
import { clad, frame, pane, place, reveal, room, slab, type Hole } from "../halls/parts";
import { dim, mix, rgb, type Kit, type Rgb, type V2, type V3 } from "../shops/kit";
import { along, C, chair, cresting, dormer, EAVE, FLOOR, fret, HEAD, LAMP, lantern, lattice, loft, partOf, PLAN, post, rail, shift, slopes, spiral, table, urn, quiet, word } from "./bits";

export const FRONT: [V2, V2] = [[46.14, -132.2], [40.28, -121.62]];
export const LINE: V2[] = [[0, 0], [3.05, 0], [4.65, 1.6], [7.45, 1.6], [9.05, 0], [12.1, 0]];
const INNER: V2[] = [[-0.96, -0.42], [2.88, -0.42], [4.48, 1.18], [7.62, 1.18], [9.22, -0.42], [13.03, -0.42]];
const GLASS = [rgb("#c98a1c"), rgb("#8d6f9c"), rgb("#2f5fa8"), rgb("#8f9c3a"), rgb("#2f8a4a"), rgb("#b04038")];
const at = (i: number) => PLAN[((i % 41) + 41) % 41];

const bulbs = (k: Kit, path: V2[], y: number, out: number, gap: number) => { const p = shift(path, out, false); for (let i = 1; i < p.length; i++) { const L = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]), n = Math.round(L / gap); for (let j = 0; j < n; j++) { const t = (j + 0.5) / n, x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t; k.lathe("globe", x, y, z, [[0, 0], [0.027, 0.026], [0, 0.052]], 3, dim(LAMP, 0.8), { smooth: 180 }); } } };
const eave = (k: Kit, path: V2[], fine: boolean) => {
  k.sweep("paint", path, fine ? [[-0.12, HEAD + 0], [0.1, HEAD + 0], [0.12, HEAD + 0.03], [0.1, HEAD + 0.06], [0.1, HEAD + 0.25], [0.15, HEAD + 0.28], [0.17, HEAD + 0.31], [0.4, HEAD + 0.35], [0.46, HEAD + 0.39], [0.46, HEAD + 0.44], [0.52, HEAD + 0.47], [0.52, HEAD + 0.53], [0.48, HEAD + 0.55], [-0.6, HEAD + 0.65]] : [[0, HEAD + 0], [0.1, HEAD + 0], [0.1, HEAD + 0.3], [0.5, HEAD + 0.4], [0.5, HEAD + 0.53], [-0.6, HEAD + 0.65]], fine ? [C.white, C.white, C.white, C.frieze, C.white, C.white, C.white, C.white, C.white, C.white, C.white, C.white, C.roof] : [C.white, C.frieze, C.white, C.white, C.roof], { caps: false });
};

const drape = (k: Kit, x: number, w: number, y0: number, y1: number, z: number, side: number) => k.grid("cloth", 10, 4, (u, v) => { const tie = 1 - 0.5 * Math.exp(-(((v - 0.42) / 0.16) ** 2)), q = side > 0 ? u : 1 - u, W = w * tie; return [x + (side > 0 ? q * W : -q * W), y0 + (y1 - y0) * v, z + Math.sin(u * 26) * 0.03]; }, C.drape);
const sash = (k: Kit, h: Hole, fine: boolean, crown = true) => quiet(k, () => {
  const [a, b, d, e] = h, m = (d + e) / 2 + 0.05;
  if (!fine) { k.quad("soft", [a, d, -0.05], [b, d, -0.05], [b, e, -0.05], [a, e, -0.05], C.lead); return; }
  reveal(k, h, 0.12, C.white); frame(k, h, 0.12, 0.05, C.white); k.box("paint", a - 0.18, b + 0.18, d - 0.17, d - 0.1, 0, 0.13, C.white, { b: 0.015, skip: "b" });
  if (crown) { k.box("paint", a - 0.15, b + 0.15, e + 0.12, e + 0.26, 0, 0.07, C.white, { b: 0.012, skip: "b" }); k.box("paint", a - 0.22, b + 0.22, e + 0.26, e + 0.33, 0, 0.15, C.white, { b: 0.02, skip: "b" }); }
  for (const [p, q, r, s, z] of [[a, a + 0.05, d, e, -0.1], [b - 0.05, b, d, e, -0.1], [a, b, m - 0.03, m + 0.03, -0.08], [a, b, d, d + 0.07, -0.1], [a, b, e - 0.05, e, -0.1]]) k.box("paint", p, q, r, s, z - 0.03, z + 0.02, C.white, { b: 0.006, skip: "b" });
  k.box("paint", (a + b) / 2 - 0.013, (a + b) / 2 + 0.013, d, e, -0.12, -0.085, C.white, { b: 0.004, skip: "btd" });
  pane(k, a, b, d, e, -0.11); drape(k, a - 0.02, (b - a) * 0.46, d - 0.05, e + 0.05, -0.32, 1); drape(k, b + 0.02, (b - a) * 0.46, d - 0.05, e + 0.05, -0.32, -1);
});

const hall = (k: Kit, pts: V2[], deep: number, fine: boolean) => {
  if (!fine) return;
  const back = shift(pts, -deep, false), keep = k.base, was = k.front, out = k.outside, poly = [...pts, ...back.slice().reverse()];
  k.outside = false; k.base = k.m.clone(); k.base.elements[8] = 0; k.base.elements[10] = 0; k.front = -1.1;
  slab(k, "soft", poly, 0.5, rgb("#6b3c35")); slab(k, "soft", poly, HEAD + 0.12, rgb("#b9a282"), { down: true });
  const mid = shift(pts, -deep * 0.52, false), last = pts.length - 1; for (const [a, b] of [[back[last], pts[last]], [pts[0], back[0]]]) along(k, a, b, (L) => k.quad("soft", [0, 0.5, 0], [L, 0.5, 0], [L, HEAD + 0.12, 0], [0, HEAD + 0.12, 0], rgb("#a98a6e"), { block: true }));
  for (let i = 1; i < pts.length; i++) {
    along(k, back[i - 1], back[i], (L) => {
      if (L < 0.4) return;
      const n = Math.max(1, Math.round(L / 1.6)), w = L / n; k.quad("soft", [0, 0.5, 0], [L, 0.5, 0], [L, HEAD + 0.12, 0], [0, HEAD + 0.12, 0], rgb("#a98a6e"), { block: true }); k.box("gloss", 0, L, 0.5, 1.35, 0, 0.05, rgb("#6b3322"), { b: 0.01, skip: "bdlr" });
      for (let j = 0; j < n; j++) { const x = (j + 0.5) * w; if (j % 2) { k.lathe("globe", x, 2.15, 0.16, [[0, 0], [0.07, 0.03], [0.09, 0.12], [0.05, 0.17]], 6, LAMP); k.lamp(x, 2.2, 0.35, [0.8, 0.52, 0.28], 0.9); } else { k.box("gloss", x - 0.42, x + 0.42, 1.6, 2.7, 0, 0.05, rgb("#b98a3c"), { b: 0.02, skip: "b" }); k.box("soft", x - 0.34, x + 0.34, 1.68, 2.62, 0.05, 0.056, [rgb("#6d8a94"), rgb("#8a6a4a"), rgb("#5a6e4a")][(i + j) % 3], { b: 0, skip: "b" }); } }
    });
    along(k, mid[i - 1], mid[i], (L) => {
      const n = Math.round(L / 2.7); for (let j = 0; j < n; j++) {
        const x = (L * (j + 0.5)) / n; k.tube("iron", [[x, HEAD + 0.1, 0], [x, 2.75, 0]], 0.014, 4, C.gold); for (let q = 0; q < 5; q++) { const a = (q * Math.PI * 2) / 5, u = x + Math.cos(a) * 0.3, v = Math.sin(a) * 0.3; k.lathe("globe", u, 2.7, v, [[0.03, 0], [0.085, 0.07], [0.05, 0.2]], 6, LAMP); k.tube("iron", [[x, 2.78, 0], [x + Math.cos(a) * 0.16, 2.64, Math.sin(a) * 0.16], [u, 2.7, v]], 0.012, 3, C.gold); }
        k.lamp(x, 2.55, 0, [1.7, 1.2, 0.68], 1.4);
        const z = 0.55 + (j % 2) * 0.35; k.at(x, 0.5, z, 0, () => { table(k, 0, 0, 0, 0.42); chair(k, -0.62, 0.05, 0, Math.PI / 2, C.white, C.white, false); chair(k, 0.62, 0, 0, -Math.PI / 2, C.white, C.white, false); k.lathe("soft", 0, 0.74, 0, [[0.05, 0], [0.035, 0.12], [0.1, 0.2], [0.07, 0.3], [0, 0.32]], 7, C.pale); });
      }
    });
  }
  k.outside = out; k.base = keep; k.front = was;
};

const glazed = (k: Kit, a: V2, b: V2, fine: boolean) => place(k, a, b, (L) => {
  const y0 = 0.86, y1 = HEAD - 0.02, n = Math.max(1, Math.round(L / 1.42)), w = L / n;
  k.box("brick", 0, L, -0.1, 0.7, -0.2, 0.02, C.brick, { b: 0.01, skip: "bdlr" }); k.box("paint", 0, L, 0.7, y0, -0.2, 0.09, C.white, { b: 0.025, skip: "bdlr" });
  if (!fine) { k.quad("soft", [0, y0, 0], [L, y0, 0], [L, y1, 0], [0, y1, 0], rgb("#4a3a30")); for (let i = 0; i <= n; i++) k.box("paint", i * w - 0.07, i * w + 0.07, y0, y1, -0.05, 0.05, C.white, { b: 0, skip: "bdt" }); return; }
  for (let i = 0; i <= n; i++) { const x = Math.min(L - 0.075, Math.max(0.075, i * w)); k.box("paint", x - 0.075, x + 0.075, y0, y1, -0.12, 0.05, C.white, { b: 0.012, skip: "dt" }); quiet(k, () => k.box("paint", x - 0.045, x + 0.045, y0 + 0.12, y1 - 0.14, 0.05, 0.068, C.white, { b: 0.008, skip: "b" })); }
  k.box("paint", 0, L, y1 - 0.08, y1 + 0.04, -0.12, 0.06, C.white, { b: 0.012, skip: "bt" });
  for (let i = 0; i < n; i++) {
    const p = i * w + (i ? 0.075 : 0.15), q = (i + 1) * w - (i < n - 1 ? 0.075 : 0.15), W = q - p, z = -0.045, top = y1 - 0.08, bar = (x0: number, x1: number, v0: number, v1: number) => k.quad("gloss", [x0, v0, z + 0.008], [x1, v0, z + 0.008], [x1, v1, z + 0.008], [x0, v1, z + 0.008], C.lead);
    for (let j = 1; j < 4; j++) bar(p + (W * j) / 4 - 0.011, p + (W * j) / 4 + 0.011, y0, top);
    for (const v of [y0 + 0.62, y0 + 1.22, top - 0.62]) bar(p, q, v - 0.011, v + 0.011);
    for (let j = 0; j < 4; j++) bar(p + (W * (j + 0.5)) / 4 - 0.007, p + (W * (j + 0.5)) / 4 + 0.007, top - 0.62, top);
    const s = k.soup("globe"), u = W / 8; for (let j = 0; j < 8; j++) { const c = dim(GLASS[[0, 0, 1, 1, 2, 3, 4, 5][(j + i) % 8]], 0.5), m = p + (j + 0.5) * u, pts: V2[] = [[m - u / 2, top], [m - u / 2, top - 0.13], ...spiral(m, top - 0.13, u / 2, u / 2, Math.PI, Math.PI, 4), [m + u / 2, top]], ids = pts.map(([x, y]) => k.put(s, [x, y, z + 0.004], [0, 0, 1], x, y, c)); for (let t = 2; t < ids.length; t++) s.tri(ids[0], ids[t - 1], ids[t]); }
    pane(k, p, q, y0, top, z);
  }
  k.block([0, 0, -0.05], [L, 0, 0], [0, 0.8, 0]);
});

const veranda = (k: Kit, a: V2, b: V2, fine: boolean, doors: number[], over: [number, number] = [0, 0]) => place(k, a, b, (L) => {
  const D = 1.6, n = Math.round(L / 2.45), w = L / n, holes: Hole[] = [];
  k.front = D - 0.02;
  k.box("brick", 0, L, -0.1, FLOOR - 0.06, -0.2, 0.02, C.brick, { b: 0, skip: "bdtlr" }); k.box("brick", 0, L, FLOOR - 0.09, FLOOR, -0.32, 0.06, dim(C.brick, 0.9), { b: 0.015, skip: "blr" });
  k.quad("paint", [0, FLOOR - 0.01, -0.2], [L, FLOOR - 0.01, -0.2], [L, FLOOR - 0.01, -D], [0, FLOOR - 0.01, -D], C.floor, { block: true }); k.quad("tile", [0, HEAD + 0.02, -D], [L, HEAD + 0.02, -D], [L, HEAD + 0.02, 0], [0, HEAD + 0.02, 0], dim(C.pink, 0.45), { block: true });
  for (let i = 0; i < n; i++) { const m = (i + 0.5) * w; holes.push(doors.includes(i) ? [m - 0.6, m + 0.6, FLOOR, 2.95] : [m - 0.52, m + 0.52, 1.25, 2.9]); }
  k.at(0, 0, -D, 0, () => {
    clad(k, -over[0], L + over[1], 0.4, HEAD + 0.04, C.pink, { mat: "tile", holes }); k.box("paint", 0, L, FLOOR, FLOOR + 0.16, 0, 0.03, C.white, { b: 0.01, skip: "bdlr" });
    holes.forEach((h, i) => { if (!doors.includes(i)) { sash(k, h, fine); return; } if (!fine) { k.quad("soft", [h[0], h[2], -0.05], [h[1], h[2], -0.05], [h[1], h[3], -0.05], [h[0], h[3], -0.05], C.lead); return; } leaves(k, h, 0.12); frame(k, h, 0.12, 0.05, C.white, { foot: false }); });
    if (fine) for (let i = 1; i < n; i++) { const x = i * w; k.box("iron", x - 0.05, x + 0.05, 2.1, 2.35, 0, 0.03, C.black, { b: 0.01, skip: "b" }); lantern(k, x, 2.0, 0.2, 0.0); k.tube("iron", [[x, 2.3, 0.02], [x, 2.46, 0.1], [x, 2.43, 0.2]], 0.012, 4, C.black); k.lamp(x, 2.15, 0.3, [0.9, 0.62, 0.34], 0.8); }
  });
  over.forEach((v, i) => { if (!v) return; const x = i ? L - 0.03 : 0.03, [p, q] = i ? [-D, 0] : [0, -D]; k.quad("tile", [x, FLOOR, p], [x, FLOOR, q], [x, HEAD + 0.03, q], [x, HEAD + 0.03, p], C.pink); });
  for (let i = 0; i <= n; i++) { const x = Math.min(L - 0.28, Math.max(0.28, i * w)); lattice(k, x, -0.1, FLOOR, HEAD, C.white, fine); }
  for (let i = 0; i < n; i++) { const p = i ? i * w + 0.27 : 0.55, q = i < n - 1 ? (i + 1) * w - 0.27 : L - 0.55; if (fine) { rail(k, p, q, FLOOR, -0.1, C.white); k.at(p - 0.06, 0, -0.1, 0, () => fret(k, q - p + 0.12, HEAD, C.white, 0.36)); } else k.quad("paint", [p, FLOOR, -0.1], [q, FLOOR, -0.1], [q, FLOOR + 0.78, -0.1], [p, FLOOR + 0.78, -0.1], C.white); }
  k.front = 0;
});

const leaves = (k: Kit, h: Hole, deep: number, c: Rgb = C.wood) => {
  const [a, b, d, e] = h, m = (a + b) / 2, z = -deep;
  reveal(k, h, deep, c, "gloss", false);
  for (const [p, q, s] of [[a, m, 1], [m, b, -1]]) {
    const g: Hole = [p + 0.13, q - 0.13, d + 0.92, e - 0.14];
    for (const [x0, x1, y0, y1] of [[p, g[0], d, e], [g[1], q, d, e], [g[0], g[1], d, g[2]], [g[0], g[1], g[3], e]]) k.box("gloss", x0, x1, y0, y1, z - 0.05, z, c, { b: 0.006, skip: "b" });
    k.box("gloss", p + 0.15, q - 0.15, d + 0.14, d + 0.78, z, z + 0.02, dim(c, 1.3), { b: 0.012, skip: "b" }); k.box("iron", p + 0.02, q - 0.02, d + 0.02, d + 0.1, z, z + 0.008, C.gold, { b: 0, skip: "b" });
    const gx = (g[0] + g[1]) / 2, gy = (g[2] + g[3]) / 2, H = g[3] - g[2], line = (pts: V2[]) => k.tube("iron", pts.map(([x, y]) => [x, y, z - 0.02] as V3), 0.006, 3, C.gold);
    line([[gx, g[2]], [gx, g[3]]]); for (const q2 of [-1, 1]) { line(spiral(gx + q2 * 0.075, gy, 0.07, 0.03, q2 > 0 ? Math.PI : 0, -q2 * Math.PI * 1.7, 8)); line([[gx, gy + H * 0.36], [gx + q2 * 0.13, gy + H * 0.2], [gx, gy + 0.04]]); line([[gx, gy - H * 0.36], [gx + q2 * 0.13, gy - H * 0.2], [gx, gy - 0.04]]); }
    pane(k, g[0], g[1], g[2], g[3], z - 0.03); k.lathe("iron", s > 0 ? q - 0.07 : p + 0.07, d + 1.02, z + 0.05, [[0, -0.03], [0.03, -0.015], [0.03, 0.015], [0, 0.03]], 8, C.gold); k.box("iron", (s > 0 ? q - 0.07 : p + 0.07) - 0.025, (s > 0 ? q - 0.07 : p + 0.07) + 0.025, d + 0.9, d + 1.16, z, z + 0.01, C.gold, { b: 0, skip: "b" });
  }
};

const porch = (k: Kit, fine: boolean) => place(k, FRONT[0], FRONT[1], (W) => {
  const D = 2.6, foot: V2[] = [[2.5, 0.0], [4.6, 1.66], [7.5, 1.66], [9.6, 0.0]], stair: V2[] = [];
  for (let i = 0; i < 5; i++) { const y = i * 0.152, z = 1.36 - i * 0.34; stair.push([z, i ? y : -0.1], [z, y + 0.152]); }
  stair.push([-0.5, FLOOR]);
  k.front = D - 0.02;
  k.sweep("brick", foot, stair, C.brick, { caps: fine });
  slab(k, "paint", [[0, -D], [0, 0], ...LINE.slice(1, 5), [W, 0], [W, -D]], FLOOR - 0.004, C.floor); slab(k, "tile", [[0, -D], ...INNER, [W, -D]], HEAD + 0.02, dim(C.pink, 0.42), { down: true });
  k.block([0, HEAD + 0.04, -D], [W, 0, 0], [0, 0, D]); k.block([0, FLOOR - 0.05, -D], [W, 0, 0], [0, 0, D]);
  for (const [a, b] of [[-0.12, 3.0], [9.1, W + 0.2]]) { k.box("brick", a, b, -0.1, FLOOR - 0.06, -0.2, 0.02, C.brick, { b: 0, skip: "bdt" }); k.box("brick", a, b, FLOOR - 0.09, FLOOR, -0.32, 0.06, dim(C.brick, 0.9), { b: 0.015, skip: "b" }); if (fine) rail(k, Math.max(0.5, a), Math.min(11.6, b), FLOOR, -0.47, C.white); else k.quad("paint", [a, FLOOR, 0], [b, FLOOR, 0], [b, 1.54, 0], [a, 1.54, 0], C.white); }
  const posts: V2[] = [[0.35, -0.47], [1.05, -0.47], [2.88, -0.47], [4.5, 1.13], [7.6, 1.13], [9.22, -0.47], [11.05, -0.47], [11.75, -0.47]];
  for (const p of posts) post(k, p[0], p[1], FLOOR, HEAD, C.white, fine);
  if (fine) for (let i = 1; i < posts.length; i++) along(k, posts[i - 1], posts[i], (L) => fret(k, L, HEAD, C.white));

  const doors: Hole[] = [[3.35, 4.95, FLOOR, 2.72], [5.15, 6.95, FLOOR, 2.72], [7.15, 8.75, FLOOR, 2.72]];
  k.at(0, 0, -D, 0, () => {
    clad(k, -0.3, 2.95, 0.5, HEAD + 0.04, C.pink, { mat: "tile", step: 0.9 }); clad(k, 9.15, W + 0.3, 0.5, HEAD + 0.04, C.pink, { mat: "tile", step: 0.9 });
    k.block([3, 0.5, -0.4], [6.1, 0, 0], [0, 3, 0]);
    if (!fine) { k.quad("soft", [2.95, FLOOR, 0], [9.15, FLOOR, 0], [9.15, HEAD, 0], [2.95, HEAD, 0], C.wood); return; }
    clad(k, 2.95, 9.15, FLOOR, HEAD + 0.04, C.wood, { mat: "gloss", holes: [...doors, ...doors.map((h) => [h[0], h[1], 2.8, 3.42] as Hole)], step: 0.7, block: false });
    k.quad("paint", [2.95, FLOOR, 0], [2.95, FLOOR, 0.16], [2.95, HEAD, 0.16], [2.95, HEAD, 0], C.white); for (const x of [2.95, 5.05, 7.05, 9.15]) { k.box("gloss", x - 0.1, x + 0.1, FLOOR, HEAD, 0, 0.12, C.wood, { b: 0.02, skip: "bdt" }); k.box("gloss", x - 0.13, x + 0.13, FLOOR, FLOOR + 0.32, 0, 0.15, dim(C.wood, 1.2), { b: 0.02, skip: "bd" }); k.box("gloss", x - 0.13, x + 0.13, 2.66, 2.8, 0, 0.16, dim(C.wood, 1.3), { b: 0.02, skip: "b" }); }
    for (const h of doors) { leaves(k, h, 0.16); const t: Hole = [h[0], h[1], 2.8, 3.42]; reveal(k, t, 0.1, C.wood, "gloss"); pane(k, t[0], t[1], t[2], t[3], -0.08); for (let i = 1; i < 6; i++) { const x = t[0] + ((t[1] - t[0]) * i) / 6; k.tube("iron", [[x, 2.8, -0.07], [x, 3.42, -0.07]], 0.007, 3, C.gold); } }
    k.front = D; room(k, 3, 9.1, FLOOR - 0.02, HEAD, -0.3, -3.6, rgb("#c99a70"), { floor: rgb("#7a3a34"), roof: rgb("#d8bd96") });
    for (const x of [4.15, 6.05, 7.95]) { for (let q = 0; q < 6; q++) { const a = (q * Math.PI) / 3; k.lathe("globe", x + Math.cos(a) * 0.26, 2.55, -1.8 + Math.sin(a) * 0.26, [[0.03, 0], [0.08, 0.07], [0.05, 0.18]], 7, LAMP); } k.tube("iron", [[x, HEAD, -1.8], [x, 2.6, -1.8]], 0.015, 3, C.gold); k.lathe("iron", x, 2.5, -1.8, [[0, 0], [0.28, 0.04], [0, 0.1]], 8, C.gold); k.lamp(x, 2.3, -1.8, [2.2, 1.55, 0.92], 1.5); k.box("gloss", x - 0.5, x + 0.5, FLOOR, 1.65, -3.2, -2.8, rgb("#5a2a1a"), { b: 0.02, skip: "d" }); k.lathe("soft", x, 1.65, -3, [[0.1, 0], [0.07, 0.2], [0.28, 0.42], [0.2, 0.66], [0, 0.72]], 9, C.pale); }
    k.front = D - 0.02;
    for (const x of [1.45, 10.65]) {
      const o = (r: number): V2[] => spiral(x, 1.98, r, r, 0, Math.PI * 2, 24).slice(0, -1).map(([u, v]) => [x + (u - x) * 1.45, v]); k.extrude("paint", o(0.4), [], 0, 0.05, C.sage, { b: 0.015 }); k.extrude("paint", o(0.34), [], 0.05, 0.062, C.cream, { b: 0.004 });
      quiet(k, () => { word(k, "THE", "goudy", 0.075, x, 2.2, 0.062, 0.012, C.drape, { keep: 0.05 }); word(k, "LINDEN INN", "circus", 0.13, x, 2.02, 0.062, 0.014, C.drape, { max: 0.82, keep: 0.05 }); word(k, "SUPPERS DAILY", "goudy", 0.055, x, 1.82, 0.062, 0.008, tintOf(C.sage), { keep: 0.06 }); });
    }
    for (const x of [0.55, 2.55, 9.55, 11.55]) { k.box("iron", x - 0.05, x + 0.05, 2.42, 2.66, 0, 0.03, C.black, { b: 0.01, skip: "b" }); k.tube("iron", [[x, 2.6, 0.02], [x, 2.72, 0.14], [x, 2.62, 0.24], [x, 2.6, 0.24]], 0.012, 4, C.black); lantern(k, x, 2.18, 0.24, 0); k.lamp(x, 2.2, 0.36, [1.2, 0.85, 0.5], 0.8); }
  });
  if (fine) { for (const [x, z] of [[2.0, -1.0], [6.05, 0.4], [10.1, -1.0]]) { lantern(k, x, 2.55, z, HEAD - 2.97); k.lamp(x, 2.5, z, [1.0, 0.72, 0.42], 1.0); } }
  k.bake();

  const cx = 6.05, UP = 5.5, side = (half: V2[]): V2[] => [...half.map(([x, z]) => [cx - x, z] as V2), ...half.slice().reverse().map(([x, z]) => [cx + x, z] as V2)];
  const band = side([[5.72, -8.8], [5.72, -4.62], [4.69, -3.58], [2.78, -3.58], [2.78, -2.88]]);
  k.sweep("paint", band, fine ? [[0, 4.18], [0, 4.36], [0.04, 4.38], [0.04, 4.44], [0, 4.46], [0, 5.16], [0.04, 5.18], [0.06, 5.24], [0.28, 5.28], [0.33, 5.33], [0.33, 5.4], [0.38, 5.43], [0.38, 5.49], [-1.2, 5.53]] : [[0, 4.18], [0, 5.2], [0.36, 5.34], [0.38, 5.49], [-1.2, 5.53]], fine ? [C.white, C.white, C.white, C.white, C.pink, C.white, C.white, C.white, C.white, C.white, C.white, C.white, C.white] : C.white, { caps: false });
  if (fine) quiet(k, () => { for (let i = 2; i < band.length - 1; i++) along(k, band[i - 1], band[i], (L) => { if (L < 0.8) return; const n = Math.max(1, Math.round(L / 0.95)); for (let j = 0; j <= n; j++) { const x = 0.08 + ((L - 0.16) * j) / n; k.box("paint", x - 0.065, x + 0.065, 5.04, 5.27, 0, 0.25, C.white, { b: 0.015, skip: "bt" }); k.box("paint", x - 0.065, x + 0.065, 4.76, 5.04, 0, 0.13, C.white, { b: 0.02, skip: "b" }); } }); });
  slab(k, "paint", band, UP, C.roof);
  const zb = -2.86, Y = UP - 4.78;
  for (const x of [cx - 2.5, cx + 2.5]) { k.box("paint", x - 0.31, x + 0.31, UP, UP + 0.12, zb - 0.31, zb + 0.31, C.white, { b: 0.02, skip: "d" }); k.box("paint", x - 0.27, x + 0.27, UP + 0.12, UP + 0.62, zb - 0.27, zb + 0.27, C.white, { b: 0.015, skip: "d" }); k.box("paint", x - 0.33, x + 0.33, UP + 0.62, UP + 0.72, zb - 0.33, zb + 0.33, C.white, { b: 0.025 }); if (fine) frame(k, [x - 0.15, x + 0.15, UP + 0.24, UP + 0.52], 0.03, 0.02, C.white, { z: zb + 0.27 }); urn(k, x, UP + 0.72, zb, 0.88, fine); }
  k.box("paint", 3.8, 8.3, UP + 0.02, UP + 0.15, zb - 0.07, zb + 0.07, C.white, { b: 0.015, skip: "lrd" }); k.box("paint", 3.8, 8.3, UP + 0.52, UP + 0.62, zb - 0.09, zb + 0.09, C.white, { b: 0.02, skip: "lr" });
  if (fine) { for (const x of [5.32, 6.78]) k.box("paint", x - 0.12, x + 0.12, 4.93 + Y, 5.3 + Y, zb - 0.08, zb + 0.08, C.white, { b: 0.012, skip: "dt" }); const ring = (x: number, a: number, b: number) => k.tube("paint", spiral(0, 0, 1, 1, 0, Math.PI * 2, 12).slice(0, -1).map(([u, v]) => [x + u * a, 5.115 + Y + v * b, zb] as V3), 0.026, 4, C.white, true); for (let i = 0; i < 6; i++) for (const s of [0, 1]) ring((s ? 7.02 : 3.95) + i * 0.225 + 0.02, 0.14, 0.16); for (const x of [5.72, 6.38]) ring(x, 0.22, 0.13); k.quad("paint", [5.44, 4.93 + Y, zb - 0.03], [6.66, 4.93 + Y, zb - 0.03], [6.66, 5.3 + Y, zb - 0.03], [5.44, 5.3 + Y, zb - 0.03], C.white); }
  else k.quad("paint", [3.8, UP + 0.1, zb], [8.3, UP + 0.1, zb], [8.3, UP + 0.55, zb], [3.8, UP + 0.55, zb], C.white);

  const flank = [side([[5.68, -8.8], [5.68, -4.36], [4.7, -3.34]]), side([[4.45, -8.2], [4.45, -4.98], [4.21, -4.7]])];
  const ftop = loft(k, flank, [UP, 7.57], "stone", [1, 1, 1], C.white, (i) => i < 5);
  k.sweep("paint", ftop, [[0.02, 7.5], [0.1, 7.54], [0.12, 7.66], [0.22, 7.72], [0.22, 7.83], [-0.5, 7.87]], C.white, { closed: true }); slab(k, "paint", ftop, 7.83, C.roof); if (fine) cresting(k, shift(ftop, 0.08), 7.85, 0.44, true, 0.42, (i) => i < 5);
  const cz = -5.83, eight = (f: number, z: number, s: number, o: number): V2[] => [[cx - s, z], [cx - f, o], [cx + f, o], [cx + s, z], [cx + s, 2 * cz - z], [cx + f, 2 * cz - o], [cx - f, 2 * cz - o], [cx - s, 2 * cz - z]];
  const ttop = loft(k, [eight(1.44, -4.61, 2.6, -2.8), eight(0.72, -4.91, 1.26, -4.45)], [UP, 9.64], "stone", [1, 1, 1], C.white);
  k.sweep("paint", ttop, fine ? [[0, 9.52], [0.1, 9.56], [0.12, 9.68], [0.04, 9.72], [0.04, 10.02], [0.08, 10.06], [0.1, 10.12], [0.18, 10.2], [0.22, 10.26], [0.22, 10.36], [0.18, 10.39], [-0.8, 10.44]] : [[0, 9.52], [0.12, 9.68], [0.05, 10.02], [0.28, 10.22], [0.28, 10.38], [-0.8, 10.44]], fine ? [C.white, C.white, C.white, C.pink, C.white, C.white, C.white, C.white, C.white, C.white, C.roof] : C.white, { closed: true }); slab(k, "paint", shift(ttop, 0.1), 10.4, C.roof);
  dormer(k, cx, 6.18, -2.92, 0.93, 1.5, fine);
  if (fine) {
    cresting(k, shift(ttop, 0.12), 10.4, 0.78, true, 0.4);
    k.tube("iron", [[cx, 10.4, cz], [cx, 12.86, cz]], 0.024, 6, C.black); k.lathe("iron", cx, 12.12, cz, [[0, 0], [0.09, 0.09], [0, 0.18]], 8, C.black); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.3; k.tube("iron", [[cx, 12.55, cz], [cx + Math.cos(a) * 0.42, 12.55, cz + Math.sin(a) * 0.42]], 0.012, 3, C.black); k.lathe("iron", cx + Math.cos(a) * 0.45, 12.5, cz + Math.sin(a) * 0.45, [[0, 0], [0.04, 0.05], [0, 0.1]], 4, C.black); }
    k.at(cx, 12.82, cz, 0.5, () => { k.lathe("paint", 0, 0.02, 0, [[0, 0], [0.08, 0.08], [0, 0.16]], 8, C.gold); k.extrude("paint", [[-0.05, 0.16], [0.05, 0.16], [0.1, 0.26], [0.2, 0.36], [0.19, 0.5], [0.24, 0.56], [0.2, 0.6], [0.17, 0.68], [0.12, 0.62], [0.08, 0.46], [-0.04, 0.4], [-0.14, 0.58], [-0.27, 0.6], [-0.3, 0.46], [-0.2, 0.42], [-0.16, 0.28]], [], -0.03, 0.03, C.gold, { b: 0.012, back: true }); });
    bulbs(k, INNER, EAVE - 0.03, 0.55, 0.34); bulbs(k, band.slice(1, 9), 5.46, 0.41, 0.34); bulbs(k, [...ttop, ttop[0]], 10.33, 0.24, 0.3);
  }
  k.front = 0; k.bake();
});
const tintOf = (c: Rgb) => mix(c, C.black, 0.55);

const sided = (k: Kit, a: V2, b: V2, fine: boolean, y1: number, wins: number[], doors: number[] = []) => place(k, a, b, (L) => {
  const holes = wins.map((t) => [t * L - 0.5, t * L + 0.5, 1.15, 2.9] as Hole), open = doors.map((t) => [t * L - 0.62, t * L + 0.62, 0.05, 2.6] as Hole);
  clad(k, 0, L, 0.55, y1, C.pink, { mat: "tile", holes: [...holes, ...open.map((h) => [h[0], h[1], 0.55, h[3]] as Hole)] }); for (const [p, q] of [...open.map((h) => [h[0], h[1]]), [L, L]].reduce<[number, number][]>((o, h) => { const from = o.length ? o[o.length - 1][1] : 0; o.push([from, h[0]]); o[o.length - 1][1] = h[0]; o.push([h[1], h[1]]); return o; }, [])) if (q - p > 0.05) k.box("brick", p, q, -0.1, 0.56, -0.1, 0.05, C.brick, { b: 0.012, skip: "bd" });
  for (const h of holes) sash(k, h, fine); if (!fine) return;
  for (const h of holes) { room(k, h[0] - 0.3, h[1] + 0.3, 0.9, 3.1, -0.14, -1.6, rgb("#c99a70")); k.lathe("globe", (h[0] + h[1]) / 2, 2.4, -1.1, [[0, 0], [0.1, 0.05], [0.12, 0.16], [0, 0.22]], 8, LAMP); k.lamp((h[0] + h[1]) / 2, 2.3, -1.0, [1.8, 1.3, 0.75], 1.0); }
  for (const h of open) { leaves(k, h, 0.1, rgb("#6c7f70")); frame(k, h, 0.13, 0.06, C.white, { foot: false }); k.quad("soft", [h[0], 0.05, -0.3], [h[1], 0.05, -0.3], [h[1], h[3], -0.3], [h[0], h[3], -0.3], C.lead); lantern(k, h[0] - 0.4, 2.0, 0.2, 0.0); k.tube("iron", [[h[0] - 0.4, 2.42, 0.2], [h[0] - 0.4, 2.5, 0.1], [h[0] - 0.4, 2.36, 0.01]], 0.012, 4, C.black); }
  for (const x of [0.06, L - 0.06]) k.box("paint", x - 0.06, x + 0.06, 0.55, y1, 0, 0.04, C.white, { b: 0.01, skip: "bdt" }); k.box("paint", 0, L, HEAD - 0.12, HEAD, 0, 0.04, C.white, { b: 0.01, skip: "blr" });
});
const plain = (k: Kit, a: V2, b: V2, fine: boolean, i: number) => place(k, a, b, (L) => {
  clad(k, 0, L, -0.1, 5.2, C.stucco, { mat: "paint", step: 2.6 }); k.box("paint", 0, L, 5.12, 5.3, -0.25, 0.08, C.white, { b: 0.02, skip: "lrd" }); if (!fine) return;
  k.box("paint", 0, L, -0.1, 0.4, 0, 0.04, dim(C.stucco, 0.6), { b: 0.01, skip: "bdlr" }); if (L < 3) return;
  for (let x = 1.1 + (i % 3) * 0.7; x < L - 1; x += 5.6) { k.tube("paint", [[x, 5.0, 0.07], [x, 0.3, 0.07], [x, 0.15, 0.2]], 0.05, 6, C.stucco); if (x + 2.6 < L) { k.box("paint", x + 1.3, x + 2.3, 0.02, 2.15, 0, 0.05, rgb("#7d8d80"), { b: 0.012, skip: "bd" }); frame(k, [x + 1.3, x + 2.3, 0.02, 2.15], 0.08, 0.07, C.white, { foot: false }); k.box("globe", x + 1.68, x + 1.92, 2.42, 2.54, 0, 0.12, LAMP, { b: 0.01 }); } if (x + 4.4 < L) for (let q = 0; q < 6; q++) k.box("paint", x + 3.3, x + 4.2, 3.4 + q * 0.13, 3.49 + q * 0.13, 0, 0.06, dim(C.stucco, 0.75), { b: 0.012, skip: "blr" }); }
});

export const house = async (k: Kit, fine: boolean) => {
  if (pace.due()) await pace.rest(); k.chunk = "all"; porch(k, fine);
  if (pace.due()) await pace.rest(); const world = ([x, z]: V2): V2 => { const [a, b] = FRONT, l = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dz = (b[1] - a[1]) / l; return [a[0] + dx * x - dz * z, a[1] + dz * x + dx * z]; }, front = [...PLAN.slice(0, 14), ...INNER.map(world), ...PLAN.slice(22, 30)]; eave(k, front, fine); if (fine) bulbs(k, front.slice(11, 15), EAVE - 0.03, 0.55, 0.62);
  if (pace.due()) await pace.rest(); slab(k, "paint", PLAN, EAVE + 0.12, C.roof); k.block([44, HEAD + 0.2, -142], [18, 0, 0], [0, 0, 16]);
  if (pace.due()) await pace.rest(); const north = PLAN.slice(8, 15), west = PLAN.slice(21, 28); hall(k, north, 5, fine); hall(k, west, 5, fine);
  if (pace.due()) await pace.rest(); k.block([34, HEAD + 0.3, -118], [12, 0, 0], [0, 0, 14]);
  if (pace.due()) await pace.rest(); for (const i of [8, 9, 10, 11, 12]) glazed(k, at(i), at(i + 1), fine); k.bake(); for (const i of [22, 23, 24, 25]) glazed(k, at(i), at(i + 1), fine); k.bake();
  if (pace.due()) await pace.rest(); veranda(k, at(13), at(14), fine, [2], [0, 1.25]); k.bake(); veranda(k, at(21), at(22), fine, [2], [1.25, 0]); k.bake();
  if (pace.due()) await pace.rest(); for (const p of [[[46.9, -133.2], [46.9, -132.0], [46.1, -132.2], [45.6, -131.3], [48.6, -129.9], [48.9, -133.2]], [[40.7, -122.4], [40.1, -121.5], [41.1, -121.1], [40.2, -120.6], [41.2, -118.9], [43.4, -120.9]]] as V2[][]) { slab(k, "paint", p, FLOOR - 0.02, C.floor); }
  if (pace.due()) await pace.rest(); for (const p of [[[46.95, -133.2], [46.91, -132.35], [46.18, -131.03], [48.6, -129.9], [48.9, -133.2]], [[41.33, -122.29], [40.56, -120.89], [41.2, -118.9], [43.4, -120.9]]] as V2[][]) slab(k, "tile", p, HEAD + 0.05, dim(C.pink, 0.42), { down: true });
  if (pace.due()) await pace.rest(); for (const i of [14, 20]) place(k, at(i), at(i + 1), (L) => { k.box("brick", -0.08, L + 0.08, -0.1, FLOOR, -0.1, 0.03, C.brick, { b: 0, skip: "bd" }); clad(k, 0, L, FLOOR, HEAD, C.pink, { mat: "tile" }); for (const x of [0, L]) k.box("paint", x - 0.06, x + 0.06, FLOOR, HEAD, -0.06, 0.03, C.white, { b: 0.01, skip: "bdt" }); });
  if (pace.due()) await pace.rest(); const wins: Record<number, [number[], number[]]> = { 0: [[0.5], []], 1: [[], []], 2: [[0.5], []], 3: [[], []], 4: [[], []], 5: [[], []], 6: [[0.25, 0.7], []], 7: [[0.25], [0.7]], 26: [[], []], 27: [[0.12, 0.3, 0.48, 0.66], [0.87]], 28: [[0.5], []] };
  if (pace.due()) await pace.rest(); for (const [i, [w, d]] of Object.entries(wins)) sided(k, at(+i), at(+i + 1), fine, HEAD + 0.05, w, d); k.bake();
  if (pace.due()) await pace.rest(); for (let i = 29; i < 41; i++) plain(k, at(i), at(i + 1), fine, i);

  if (pace.due()) await pace.rest(); const whole = partOf(16), dir: V2 = [(FRONT[1][0] - FRONT[0][0]) / 12.095, (FRONT[1][1] - FRONT[0][1]) / 12.095], local = (p: V2): V2 => { const a = p[0] - FRONT[0][0], b = p[1] - FRONT[0][1]; return [a * dir[0] + b * dir[1], -a * dir[1] + b * dir[0]]; }, head = whole.findIndex((p, i) => { const q = local(p), o = local(whole[(i + whole.length - 1) % whole.length]); return q[0] > 11 && q[0] < 13 && q[1] > -5 && o[0] < 11; });
  if (pace.due()) await pace.rest(); const turn = [...whole.slice(head), ...whole.slice(0, head)], cut = turn.findIndex((p) => { const q = local(p); return q[0] > -1 && q[0] < 0.5 && q[1] > -5.2 && q[1] < -4; }), part = turn.slice(0, cut + 1), out = (a: V2, b: V2): V2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [a[0] - ((b[0] - a[0]) / l) * 2.6, a[1] - ((b[1] - a[1]) / l) * 2.6]; }, wing = [out(part[0], part[1]), ...part.slice(1, -1), out(part[cut], part[cut - 1])], low = 4.62, high = 5.78, edge = wing.length - 1, skin = (d: number): V2[] => shift(wing, d, false);
  if (pace.due()) await pace.rest(); for (let i = 0; i < edge; i++) place(k, wing[i], wing[i + 1], (L) => clad(k, 0, L, EAVE, low, C.white, { mat: "tile", step: 3 }));
  if (pace.due()) await pace.rest(); k.sweep("paint", wing, [[0, low - 0.12], [0.06, low - 0.1], [0.22, low - 0.02], [0.24, low + 0.06], [-0.2, low + 0.1]], C.white, { caps: false });
  if (pace.due()) await pace.rest(); const top = loft(k, [skin(0.08), skin(-0.62)], [low + 0.02, high], "stone", [1, 1, 1], C.white, (i) => i < edge);
  if (pace.due()) await pace.rest(); k.sweep("paint", top, fine ? [[0, high - 0.08], [0.1, high - 0.04], [0.12, high + 0.04], [0.03, high + 0.08], [0.03, high + 0.36], [0.1, high + 0.4], [0.24, high + 0.48], [0.24, high + 0.56], [-0.5, high + 0.6]] : [[0, high - 0.08], [0.1, high], [0.05, high + 0.38], [0.24, high + 0.5], [-0.5, high + 0.6]], C.white, { caps: false }); slab(k, "paint", [...top, [48.6, -126.4], [47.2, -123.2]], high + 0.55, C.roof);
  if (pace.due()) await pace.rest(); const seen = (a: V2, b: V2) => (a[0] + b[0]) / 2 < 56 && !(a[1] > -112 && a[0] > 41 && b[0] > 41);
  if (pace.due()) await pace.rest(); if (fine) cresting(k, skin(-0.54), high + 0.56, 0.42, false, 0.66, (i) => seen(wing[i], wing[i + 1]));
  if (pace.due()) await pace.rest(); for (let i = 0; i < edge; i++) { const a = wing[i], b = wing[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 5 || (a[0] + b[0]) / 2 > 55) continue; place(k, a, b, () => { const n = Math.max(1, Math.round(L / 4.2)); for (let j = 0; j < n; j++) dormer(k, (L * (j + 0.5)) / n, low + 0.08, 0.05, 0.72, 0.8, fine); }); }
  if (pace.due()) await pace.rest(); for (const id of [14, 18]) {
    const loop = partOf(id), rows: [number, number][] = [[-0.45, 4.22], [-0.43, 4.4], [-0.28, 4.8], [0.08, 5.18], [0.6, 5.45], [1.3, 5.6]], rings = rows.map(([d]) => shift(loop, -d));
    slab(k, "paint", slopes(k, loop, fine ? rows : [rows[0], rows[3], rows[5]], "paint", C.green, null), 5.6, C.green); if (!fine) continue;
    loop.forEach((_, i) => { if (id === 14 && i !== 1 && loop[i][1] > -143) return; const j = (i + 1) % loop.length, n = Math.round(tall2(loop, i) / 0.6); for (let m = 0; m <= n; m++) k.tube("paint", rows.map(([, y], r) => { const f = m / n; return [rings[r][i][0] + (rings[r][j][0] - rings[r][i][0]) * f, y + 0.005, rings[r][i][1] + (rings[r][j][1] - rings[r][i][1]) * f] as V3; }), 0.022, 3, dim(C.green, 0.9)); });
    k.sweep("paint", shift(loop, 0.45), [[0, 4.18], [0.1, 4.22], [0.1, 4.32], [0, 4.36]], C.white, { closed: true });
  }
  if (pace.due()) await pace.rest(); const rear = partOf(17); slab(k, "stone", slopes(k, rear, [[-0.2, 6.1], [2.0, 7.4]], "stone", [1, 1, 1], C.white), 7.4, [1, 1, 1]);
  if (pace.due()) await pace.rest(); const yard: V2[] = [...PLAN.slice(29, 41), at(0), [60.31, -138.89], [61.43, -126.78], [52, -110.58]]; slab(k, "paint", yard, 5.1, C.roof); for (const [a, b] of [[at(0), yard[13]], [yard[15], at(29)]] as [V2, V2][]) place(k, a, b, (L) => clad(k, 0, L, EAVE, 5.2, C.stucco, { mat: "paint", step: 4 }));
  if (pace.due()) await pace.rest(); if (fine) for (const [x, z, s] of [[68, -122, 1.3], [74, -130, 1.1], [64, -106, 1.4], [70, -100, 1.0]]) k.box("paint", x - s, x + s, 5.1, 5.1 + s, z - s * 0.7, z + s * 0.7, dim(C.roof, 1.1), { b: 0.03, skip: "d" });
  if (pace.due()) await pace.rest(); const shed: V2[] = [[50.75, -94.79], [52.16, -97.17], [68.85, -87.32], [74.31, -96.5], [77.73, -94.5], [69.76, -80.78], [58.1, -87.72], [59.3, -89.72]]; slab(k, "paint", shed, 3.55, dim(C.green, 0.9)); slab(k, "paint", shed, 3.2, C.white, { down: true }); for (let i = 3; i < 8; i++) for (const [a, b] of [[shed[i], shed[(i + 1) % 8]], [shed[(i + 1) % 8], shed[i]]] as [V2, V2][]) place(k, a, b, (L) => k.quad("paint", [0, 3.18, 0], [L, 3.18, 0], [L, 3.58, 0], [0, 3.58, 0], C.white));
  if (pace.due()) await pace.rest(); for (const [x, z] of [[77.3, -94.6], [73.5, -88.0], [69.7, -81.5], [64.2, -84.6], [58.6, -87.9], [59.0, -89.4], [55.0, -91.8]]) { post(k, x, z, 0, 3.2, C.white, fine && z > -90); k.solids.push({ a: [x - 0.16, z], b: [x + 0.16, z] }, { a: [x, z - 0.16], b: [x, z + 0.16] }); }
  if (pace.due()) await pace.rest(); k.bake();
};
const tall2 = (l: V2[], i: number) => { const a = l[i], b = l[(i + 1) % l.length]; return Math.hypot(b[0] - a[0], b[1] - a[1]); };
