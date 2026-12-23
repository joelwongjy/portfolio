import { dim, mix, rgb, type Kit, type Rgb, type V2, type V3 } from "../shops/kit";
import { bore, lip } from "./bore";
import { mouth } from "./north";
import { art, boxes, C, clad, display, frame, globe, lampDisc, ledge, lerp, mast, pane, place, poster, reveal, robot, room, signText, slab, smooth, solid, toyRocket, type Hole } from "./parts";
import { relief } from "./relief";

const TIP: V2 = [82.83, -160.98], K1: V2 = [84.51, -160.55], K2: V2 = [86.42, -163.15], K3: V2 = [91.75, -167.33], K4: V2 = [99.34, -158.17], K5: V2 = [100.74, -157.03], K6: V2 = [103.94, -158.75], K7: V2 = [108.0, -161.39];
const BLADE = smooth([TIP, [83.75, -159.3], [83.4, -157.0], [80.2, -154.75], [76.35, -152.78]], 24);
const FRONT = smooth([[139.06, -153.92], [134.67, -156.86], [130.06, -159.3], [124.63, -161.2], [121.43, -161.99], [118.1, -162.23], [115.05, -162.15], [111.79, -161.46], [108.67, -160.25]], 18);
const S0: V2 = [150.42, -131.56], S1: V2 = [159.14, -140.19], S2: V2 = [148.59, -151.77], S3: V2 = [142.75, -157.6], S4: V2 = [139.06, -153.92];
export const GATE: V2 = [87.35, -167.5];

const loop = (k: Kit, x: number, y: number, z: number, r: number, a0: number, a1: number, t: number, c: Rgb, cut: [number, number, number, number]) => {
  let pts: V3[] = []; const flush = () => { if (pts.length > 2) k.tube("paint", pts, t, 5, c); pts = []; };
  for (let i = 0; i <= 44; i++) { const a = a0 + ((a1 - a0) * i) / 44, p: V3 = [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; if (p[0] > cut[0] && p[0] < cut[1] && p[1] > cut[2] && p[1] < cut[3]) pts.push(p); else flush(); }
  flush();
};

const gate = (k: Kit, L: number, fine: boolean) => {
  const m = L / 2, front = 1.55, blue = C.mid;
  const door: Hole = [m - 1.75, m + 1.75, 0, 2.95];
  clad(k, 0, L, 0, 8.6, C.deep, { mat: "paint", holes: fine ? [door] : [] });
  const F = (w: number, h: number, c: number): V2[] => [[-w, -h + c], [-w + c * 1.5, -h], [w - c * 1.5, -h], [w, -h + c], [w, h - c], [w - c * 1.5, h], [-w + c * 1.5, h], [-w, h - c]], cy = 4.42;
  k.at(m, cy, front, 0, () => {
    k.extrude("iron", F(2.3, 0.98, 0.62), [F(1.86, 0.62, 0.42)], -0.32, 0.12, C.silver, { b: fine ? 0.09 : 0 }); k.extrude("paint", F(1.9, 0.66, 0.42), [], -0.3, -0.2, C.navy, { b: 0 });
    if (fine) { for (const y of [-0.36, 0.36]) k.box("paint", -1.7, 1.7, y - 0.014, y + 0.014, -0.2, -0.17, C.mid, { b: 0 }); for (const x of [-1.3, 1.3]) k.box("paint", x - 0.014, x + 0.014, -0.55, 0.55, -0.2, -0.17, C.mid, { b: 0 }); }
    signText(k, "STAR TOURS", "wide", 0.5, 0, 0.02, -0.17, 0.2, rgb("#eef1f4"), C.steel, { max: 3.25, mat: "paint" });
    if (fine) for (const y of [0.5, -0.47]) k.tube("globe", [[-1.35, y, -0.12], [1.35, y, -0.12]], 0.022, 6, [0.25, 0.6, 1.0]);
  });
  const lo = cy - 0.98, hi = cy + 0.98, wing = (s: number) => {
    const P = (x: number, y: number, z: number): V3 => [m + s * x, y, z], q = (a: V3, b: V3, c: V3, d: V3, col: Rgb) => (s > 0 ? k.quad("paint", a, b, c, d, col, { e: true }) : k.quad("paint", b, a, d, c, col, { e: true }));
    q(P(2.2, lo + 0.5, front - 0.1), P(3.75, lo - 0.05, 0.05), P(3.35, hi - 0.35, 0.05), P(2.2, hi - 0.5, front - 0.1), C.silver); q(P(1.2, hi - 0.05, front - 0.2), P(2.2, hi - 0.5, front - 0.1), P(3.35, hi - 0.35, 0.05), P(1.7, hi + 0.55, 0.05), mix(C.silver, C.lavender, 0.3)); q(P(1.2, lo + 0.04, front - 0.2), P(3.75, lo - 0.28, 0.05), P(3.75, lo - 0.05, 0.05), P(2.2, lo + 0.5, front - 0.1), blue);
    if (fine) k.tube("paint", [P(2.75, lo + 0.3, front - 0.66), P(2.75, hi - 0.45, front - 0.62)], 0.018, 5, C.mauve);
  };
  wing(1); wing(-1);
  k.quad("paint", [m - 1.2, hi - 0.05, front - 0.2], [m + 1.2, hi - 0.05, front - 0.2], [m + 1.7, hi + 0.55, 0.05], [m - 1.7, hi + 0.55, 0.05], C.lavender, { e: true }); k.quad("paint", [m - 3.75, lo - 0.28, 0.05], [m + 3.75, lo - 0.28, 0.05], [m + 1.2, lo + 0.03, front - 0.2], [m - 1.2, lo + 0.03, front - 0.2], C.navy, { block: true });
  if (!fine) return;
  for (const x of [-0.8, 0.8]) lampDisc(k, m + x, lo - 0.1, 0.75, 0.1); k.lamp(m, lo - 0.35, 0.8, [0.9, 0.8, 0.65], 1.1);
  const O = (w: number, h: number, c: number): V2[] => [[-w, 0], [w, 0], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c]];
  const ring = (w: number, h: number, c: number, t: number, z0: number, z1: number, col: Rgb, mat: "paint" | "iron" = "paint") => k.at(m, 0.01, 0, 0, () => { const o = O(w + t, h + t, c), i = O(w, h, c); for (let n = 1; n < 6; n++) { const a = o[n], b = o[(n + 1) % 6], p = i[n], q = i[(n + 1) % 6]; k.quad(mat, [a[0], a[1], z1], [b[0], b[1], z1], [q[0], q[1], z1], [p[0], p[1], z1], col, { e: true }); k.quad(mat, [p[0], p[1], z1], [q[0], q[1], z1], [q[0], q[1], z0], [p[0], p[1], z0], dim(col, 0.85), { e: true }); k.quad(mat, [b[0], b[1], z1], [a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], dim(col, 0.8), { e: true }); } });
  for (const s of [-1, 1]) k.extrude("paint", [[m + s * 1.3, 2.97], [m + s * 1.77, 2.5], [m + s * 1.77, 2.97]], [], -0.05, 0.004, C.deep, { b: 0 });
  for (const s of [-1, 1]) { const X = (x: number) => m + s * x, seam = (p: V2[]) => k.tube("paint", p.map(([x, y]) => [X(x), y, 0.012] as V3), 0.022, 4, C.mid); seam([[2.08, 2.5], [2.35, 2.78], [L / 2 - 0.05, 2.78]]); seam([[2.3, 0.22], [2.3, 0.55], [L / 2 - 0.05, 0.55]]); k.box("paint", X(L / 2 - 0.1) - 0.09, X(L / 2 - 0.1) + 0.09, 0.2, 3.35, 0, 0.12, C.mauve, { b: 0.02, skip: "b" }); }
  ring(1.72, 2.72, 0.62, 0.3, -0.5, 0.16, C.lavender); ring(1.5, 2.55, 0.55, 0.23, -1.0, -0.34, C.mauve); ring(1.28, 2.38, 0.46, 0.24, -1.5, -0.8, C.steel, "iron");
  k.quad("soft", [m - 1.75, 0.015, 0.1], [m + 1.75, 0.015, 0.1], [m + 1.75, 0.015, -6], [m - 1.75, 0.015, -6], rgb("#4b4c52"), { block: true }); room(k, m - 1.5, m + 1.5, 0.015, 2.62, -1.5, -6.4, rgb("#36466a"), { floor: rgb("#4b4c52"), roof: rgb("#20283c") });
  for (const x of [-1.49, 1.49]) { k.tube("globe", [[m + x * 0.985, 2.3, -1.6], [m + x * 0.985, 2.3, -6.3]], 0.035, 6, [0.2, 0.5, 1.0]); k.box("iron", m + x - 0.03, m + x + 0.03, 0.95, 1.02, -6.2, -1.6, C.silver, { b: 0.01 }); }
  for (const z of [-2.2, -3.6, -5.0]) { k.lamp(m, 2.3, z, [0.3, 0.62, 1.4], 1.3); k.box("iron", m - 1.5, m + 1.5, 2.48, 2.6, z - 0.06, z + 0.06, C.steel, { b: 0.01 }); } k.lamp(m, 1.9, -5.6, [1.5, 0.9, 0.4], 1.1);
  k.box("paint", m - 0.62, m + 0.62, 0.02, 2.2, -6.38, -6.3, C.orange, { b: 0.02, skip: "b" }); for (const y of [0.7, 1.45]) k.box("paint", m - 0.5, m + 0.5, y, y + 0.55, -6.3, -6.27, dim(C.orange, 0.7), { b: 0.01, skip: "b" });
  k.box("paint", m - 1.27, m - 0.42, 0.03, 2.3, -1.36, -1.28, C.lavender, { b: 0.015 }); for (const y of [0.35, 1.0, 1.65]) k.box("paint", m - 1.15, m - 0.54, y, y + 0.46, -1.28, -1.25, C.mid, { b: 0.012, skip: "b" });
  art(k, "gilt", [m - 0.62, m + 0.62, 2.76, 3.02], [10, 502, 1942, 2044], 0.17, [0.8, 0.9, 1]);
  poster(k, L - 0.68, 0.85, 0.84, 1, 0.03, C.silver); k.box("paint", 0.12, 1.0, 0.75, 2.3, 0, 0.09, C.lavender, { b: 0.03, skip: "b" }); k.box("paint", 0.22, 0.9, 1.5, 2.18, 0.09, 0.11, C.navy, { b: 0.01, skip: "b" }); for (let i = 0; i < 6; i++) k.lathe("globe", 0.34 + (i % 3) * 0.22, 1.0 + Math.floor(i / 3) * 0.2, 0.09, [[0.035, -0.01], [0.035, 0.012]], 8, i % 2 ? [1, 0.5, 0.15] : [0.3, 0.7, 1]);
  k.box("paint", 0, L, 0, 0.2, 0, 0.06, C.slate, { b: 0.01, skip: "bd" });
  const cut: Hole = [0.05, L - 0.05, 5.6, 8.4]; for (const [r, t] of [[1.7, 0.05], [2.15, 0.03], [2.9, 0.06], [3.3, 0.025]]) loop(k, 1.4, 5.7, 0.05, r, 0, Math.PI, t, r > 2.5 ? C.mauve : C.mid, cut);
};

const sail = (k: Kit, L: number, fine: boolean) => {
  const P: V2[] = [[0.85, 7.6], [0.85, 15.2], [1.7, 14.5], [6.3, 7.6]], z = -0.05;
  k.extrude("paint", P, [], z - 0.12, z, C.mauve, { b: 0, back: true });
  const line = (a: V2, b: V2, t: number, c: Rgb) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); k.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, 0, () => k.box("paint", -d / 2, d / 2, -t, t, -0.22, 0.12, c, { b: fine ? 0.012 : 0 }), 0, Math.atan2(b[1] - a[1], b[0] - a[0])); };
  for (let i = 0; i < 4; i++) line(P[i], P[(i + 1) % 4], 0.09, C.pale);
  if (fine) { for (const [a, b] of [[[0.85, 9.2], [4.9, 9.8]], [[0.85, 11.2], [3.7, 11.6]], [[0.85, 13.0], [2.6, 13.2]], [[0.85, 8.0], [4.2, 10.8]], [[0.85, 10.2], [3.0, 12.6]], [[2.2, 7.6], [5.2, 9.2]], [[0.85, 12.2], [2.0, 14.0]]] as [V2, V2][]) line(a, b, 0.035, C.lavender); k.extrude("paint", [[0.95, 9.3], [2.8, 9.55], [3.55, 11.45], [0.95, 11.1]], [], z, z + 0.02, C.lavender, { b: 0 }); k.extrude("paint", [[0.95, 7.7], [2.0, 7.7], [4.6, 9.7], [2.6, 9.4], [0.95, 8.1]], [], z, z + 0.02, C.deep, { b: 0 }); k.extrude("paint", [[0.95, 11.3], [2.7, 11.5], [2.2, 13.05], [0.95, 12.9]], [], z, z + 0.02, C.mid, { b: 0 }); }
  mast(k, 0.35, -0.05, 5.2, 16.0, C.silver, true, fine, 4.2);
};

const facet = (k: Kit, i: number, L: number, h: number) => {
  const kind = "PVEEVWWWVPSSSPVEVP"[i], hole: Hole | null = kind === "W" || kind === "S" ? [0, L, 0.72, 2.75] : kind === "E" ? [0.04, L - 0.04, 0, 2.5] : null, seq = "PVEEVWWWVPSSSPVEVP", first = seq[i - 1] !== kind, last = seq[i + 1] !== kind;
  clad(k, 0, L, 0, 3.55, C.deep, { mat: "paint", holes: hole ? [hole] : [] }); k.box("paint", 0, L, 0, 0.2, 0, 0.06, C.slate, { b: 0.01, skip: hole && !hole[2] ? "bdft" : "bd" });
  if (kind === "V") for (let q = 0; q < 13; q++) k.box("paint", 0.14, L - 0.14, 0.42 + q * 0.17, 0.53 + q * 0.17, 0, 0.09, q % 6 === 5 ? C.lavender : C.mid, { b: 0.02, skip: "b" });
  if (kind === "P") { k.box("iron", L / 2 - 0.62, L / 2 + 0.62, 0.55, 2.9, 0, 0.12, C.mauve, { b: 0.05, skip: "b" }); poster(k, L / 2, 0.98, 1.0, i === 0 ? 1 : i === 9 ? 2 : i === 13 ? 4 : 1, 0.12, C.silver); }
  if (hole && kind !== "E") {
    if (first) k.box("iron", -0.1, 0.05, 0.6, 2.87, -0.2, 0.14, C.silver, { b: 0.03 }); if (last) k.box("iron", L - 0.05, L + 0.1, 0.6, 2.87, -0.2, 0.14, C.silver, { b: 0.03 }); k.box("iron", 0, L, 2.75, 2.88, -0.12, 0.14, C.silver, { b: 0.03, skip: "lr" }); k.box("iron", 0, L, 0.6, 0.72, -0.12, 0.18, C.silver, { b: 0.03, skip: "lr" }); if (!last) k.box("iron", L - 0.025, L + 0.025, 0.72, 2.75, -0.06, 0.03, C.silver, { b: 0.006 });
    pane(k, 0, L, 0.72, 2.75, -0.03); room(k, 0, L, 0.7, 2.85, -0.04, -1.3, kind === "W" ? rgb("#2d3d66") : rgb("#4a3f5e"), { floor: C.lavender, ends: (first ? "l" : "") + (last ? "r" : "") }); k.lamp(L / 2, 2.6, -0.45, [1.7, 1.6, 1.5], 0.95, true); lampDisc(k, L / 2, 2.84, -0.45, 0.09);
    if (kind === "W") { for (const q of [0, 1]) toyRocket(k, 0.5 + q * 0.75, 1.0 + q * 0.12, -0.55 - q * 0.2, 1.15, [C.silver, C.cream][(q + i) % 2], [C.orange, rgb("#a93a34")][(q + i) % 2], 16); k.box("soft", 0.15, L - 0.15, 0.72, 1.0, -0.95, -0.3, C.navy, { b: 0.02, skip: "d" }); globe(k, L - 0.3, 1.0, -0.42, 0.12, C.teal); } else display(k, 0.14, L - 0.14, 0.72, -0.5, i);
  }
  if (kind === "E" && hole) { reveal(k, hole, 0.16, C.lavender, "paint", false); for (const s of [0, 1]) { const a = s ? L / 2 + 0.01 : 0.05, b = s ? L - 0.05 : L / 2 - 0.01; k.box("paint", a, b, 0.03, 2.48, -0.24, -0.16, C.lavender, { b: 0.012, skip: "b" }); k.box("paint", a + 0.16, b - 0.16, 1.35, 2.1, -0.16, -0.15, C.navy, { b: 0.004, skip: "b" }); k.box("iron", s ? a + 0.06 : b - 0.1, s ? a + 0.1 : b - 0.06, 0.85, 1.25, -0.16, -0.1, C.silver, { b: 0.01 }); k.box("iron", a + 0.04, b - 0.04, 0.05, 0.3, -0.16, -0.15, C.steel, { b: 0.002, skip: "b" }); } }
  k.block([0, 3.0, 0], [L, 0, 0], [0, 0, 0.85]); if (i % 2) { lampDisc(k, L / 2, 3.05, 0.45, 0.1); k.lamp(L / 2, 2.8, 0.55, [0.62, 0.52, 0.4], 1.0); }
};

const swoosh = (k: Kit, L: number, y0: number, y1: number, from: number, fine: boolean) => {
  const n = fine ? 26 : 6, H = y1 - y0, f = (x: number, a: number, b: number) => y0 + H * Math.max(0, Math.min(1, a * Math.pow(Math.max(0, x + from) / 20, b)));
  for (let i = 0; i < n; i++) { const a = (L * i) / n, b = (L * (i + 1)) / n, cols: [number, number, Rgb][] = [[1.3, 0.42, mix(C.sky, C.pale, 0.4)], [1.265, 0.42, mix(C.silver, C.pale, 0.4)], [0.42, 1.1, mix(C.mauve, C.sky, 0.38)]]; let la = y1, lb = y1; for (const [p, q, c] of cols) { const ya = f(a, p, q), yb = f(b, p, q); if (la - ya > 0.01 || lb - yb > 0.01) k.quad("plaster", [a, ya, 0], [b, yb, 0], [b, lb, 0], [a, la, 0], c, { uv: [[a, ya], [b, yb], [b, lb], [a, la]], e: [[8, 8, 8, y1 - ya], [8, 8, 8, y1 - yb], [8, 8, 8, y1 - lb], [8, 8, 8, y1 - la]] }); la = ya; lb = yb; } if (la > y0 + 0.01) k.quad("plaster", [a, y0, 0], [b, y0, 0], [b, lb, 0], [a, la, 0], mix(C.lavender, C.sky, 0.3), { uv: [[a, y0], [b, y0], [b, lb], [a, la]] }); }
  k.block([0, y0, 0], [L, 0, 0], [0, H, 0]);
};
const wire = (k: Kit, x: number, y: number, s: number, kind: number) => {
  const z = 0.16, t = 0.026, c = rgb("#5f6f8c"), ring = (cx: number, cy: number, rx: number, ry: number, rot = 0) => k.tube("iron", Array.from({ length: 22 }, (_, i) => { const a = (i * Math.PI) / 11, u = Math.cos(a) * rx, v = Math.sin(a) * ry; return [x + (cx + u * Math.cos(rot) - v * Math.sin(rot)) * s, y + (cy + u * Math.sin(rot) + v * Math.cos(rot)) * s, z] as V3; }), t, 5, c, true), path = (p: V2[]) => k.tube("iron", p.map(([u, v]) => [x + u * s, y + v * s, z] as V3), t, 5, c, true);
  if (kind === 0) { ring(0, 0, 0.5, 0.5); ring(0, 0, 0.92, 0.22, 0.35); ring(0, 0, 0.2, 0.5); } else if (kind === 1) { path([[-0.9, -0.36], [-0.5, -0.32], [0.2, 0.02], [0.85, 0.52], [0.05, 0.34], [-0.62, -0.02]]); path([[-0.5, -0.32], [-0.35, -0.72], [-0.02, -0.12]]); path([[-0.62, -0.02], [-0.9, 0.34], [-0.2, 0.22]]); ring(0.1, 0.14, 0.12, 0.12); } else { path(Array.from({ length: 10 }, (_, i) => { const a = (i * Math.PI) / 5 + 0.3, r = i % 2 ? 0.26 : 0.66; return [Math.cos(a) * r, Math.sin(a) * r] as V2; })); ring(0, 0, 0.16, 0.16); }
  for (const q of [-0.4, 0.4]) k.box("iron", x + q * s - 0.01, x + q * s + 0.01, y - 0.01, y + 0.01, 0, z, c, { b: 0 });
};
const eave = (k: Kit, L: number, top: number, ends: V2) => {
  const over = 2.7, up = 1.1, a = -ends[0] * over, b = L + ends[1] * over, n = 5, y0 = top - 0.5, y1 = top + up - 0.35;
  for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n; k.quad("paint", [a + (b - a) * p, y1, over], [L * p, y0, 0], [L * q, y0, 0], [a + (b - a) * q, y1, over], C.slate); }
  k.box("paint", a, b, y1, top + up, over - 0.06, over + 0.12, C.lavender, { b: 0.02 }); k.quad("plaster", [a, top + up, over], [b, top + up, over], [L, top - 0.1, -1.2], [0, top - 0.1, -1.2], C.lavender);
};
const shop = (k: Kit, L: number, plan: string, from: number, fine: boolean, sign: number | null, ends: V2) => {
  const top = 8.7, unit = L / plan.length, body = mix(C.sky, C.mid, 0.25);
  swoosh(k, L, 3.5, top, from, fine);
  eave(k, L, top, ends);
  k.box("plaster", 0, L, 3.22, 3.56, 0, 1.35, C.lavender, { b: 0.04, skip: "b" }); k.block([0, 3.2, 0], [L, 0, 0], [0, 0, 1.35]);
  if (!fine) { clad(k, 0, L, 0, 3.4, C.navy, { mat: "paint", step: 6 }); if (sign !== null) signText(k, "THE STAR TRADER", "small", 0.6, sign, 6, 0, 0.1, C.slate, C.slate, { max: 4.4 }); return; }
  if (sign !== null) { signText(k, "THE STAR", "small", 0.44, sign, 6.62, 0.1, 0.1, C.slate, C.silver, { mat: "iron" }); signText(k, "TRADER", "small", 0.44, sign + 0.34, 5.95, 0.1, 0.1, C.slate, C.silver, { mat: "iron" }); for (let i = 0; i < 3; i++) k.at(sign - 2.72 + i * 0.13, 6.25 - i * 0.05, 0.05, 0, () => k.extrude("iron", [[-0.05, -1.0 + i * 0.2], [0.05, -1.0 + i * 0.2], [0.09, 0.8 - i * 0.12], [0.0, 1.0 - i * 0.12]], [], 0, 0.12, C.slate, { b: 0.015 }), 0, -0.42); }
  for (let i = 0; i < plan.length; ) {
    const c = plan[i]; let j = i + 1; if (c !== "P") while (plan[j] === c) j++;
    const a = i * unit, b = j * unit;
    if (c === "P") { k.box("paint", a, b, 0, 3.24, -0.55, 0.16, C.slate, { b: 0.03, skip: "bd" }); for (let q = 0; q < 14; q++) k.box("paint", a + 0.07, b - 0.07, 0.3 + q * 0.2, 0.47 + q * 0.2, 0.16, 0.21, body, { b: 0.018, skip: "b" }); k.block([a, 0, 0.1], [b - a, 0, 0], [0, 3.2, 0]); }
    if (c === "B") {
      const d = 0.75, y0 = 0.72, y1 = 2.98, P: V2[] = [[a, 0], [a + 0.7, d], [b - 0.7, d], [b, 0]], keep = k.base;
      for (let q = 0; q < 3; q++) k.at(P[q][0], 0, P[q][1], Math.atan2(P[q][1] - P[q + 1][1], P[q + 1][0] - P[q][0]), () => { const l = Math.hypot(P[q + 1][0] - P[q][0], P[q + 1][1] - P[q][1]), n = q === 1 ? Math.max(1, Math.round(l / 1.0)) : 1; k.box("plaster", 0, l, 0, y0 - 0.08, -0.05, 0.02, body, { b: 0.01, skip: "bd" }); k.box("paint", -0.03, l + 0.03, y0 - 0.1, y0, -0.12, 0.09, C.white, { b: 0.015 }); k.box("paint", 0, l, y1, 3.24, -0.12, 0.04, C.silver, { b: 0.012, skip: "b" }); for (let m = 0; m <= n; m++) k.box("paint", (l * m) / n - 0.04, (l * m) / n + 0.04, y0, y1, -0.05, 0.05, C.silver, { b: 0.01 }); for (let m = 0; m < n; m++) pane(k, (l * m) / n + 0.04, (l * (m + 1)) / n - 0.04, y0, y1, 0); });
      k.base = keep; k.front = 0; const deck: V2[] = [P[0], P[1], P[2], P[3], [b, -1.1], [a, -1.1]]; const s = k.soup("soft"), ids = deck.map(([x, z]) => k.put(s, [x, y0 - 0.02, z], [0, 1, 0], x, z, C.cream)); for (const [p, q, r] of [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]]) s.tri(ids[p], ids[q], ids[r]);
      room(k, a, b, y0 - 0.02, 3.1, 0, -1.1, rgb("#33415f"), { floor: C.cream }); display(k, a + 0.75, b - 0.75, y0, 0.32, 1); display(k, a + 0.35, b - 0.35, y0 + 0.02, -0.42, 4); robot(k, a + 1.3, y0, -0.05, 1.25, rgb("#c79a35"), 0.25); toyRocket(k, b - 1.2, y0, -0.1, 1.6, C.silver, rgb("#b83a30"), 16);
      for (const x of [a + 0.9, b - 0.9]) { k.lamp(x, 2.9, 0.2, [1.7, 1.45, 1.1], 1.0); lampDisc(k, x, 3.08, 0.1, 0.09); }
    }
    if (c === "W") {
      const y0 = 0.72, y1 = 2.9; clad(k, a, b, 0, 3.3, body, { holes: [[a + 0.12, b - 0.12, y0, y1]] }); frame(k, [a + 0.12, b - 0.12, y0, y1], 0.09, 0.09, C.white); const n = Math.max(1, Math.round((b - a) / 1.2)); for (let m = 1; m < n; m++) { const x = a + 0.12 + ((b - a - 0.24) * m) / n; k.box("paint", x - 0.03, x + 0.03, y0, y1, -0.05, 0.05, C.silver, { b: 0.01 }); }
      pane(k, a + 0.12, b - 0.12, y0, y1, -0.03); room(k, a + 0.1, b - 0.1, y0 - 0.02, 3.0, -0.04, -1.2, rgb("#5c4a3a"), { floor: C.cream }); for (let m = 0; m < n; m++) { const x = a + ((b - a) * (m + 0.5)) / n; k.lamp(x, 2.75, -0.4, [1.9, 1.6, 1.2], 0.95, true); lampDisc(k, x, 2.99, -0.4, 0.08); } display(k, a + 0.25, b - 0.25, y0, -0.45, Math.round(a) + 2); k.box("soft", a + 0.2, b - 0.2, 1.72, 1.75, -1.15, -0.75, C.cream, { b: 0 }); display(k, a + 0.3, b - 0.3, 1.75, -0.95, Math.round(a) + 4);
    }
    if (c === "O") {
      const deep = -4.6; k.quad("soft", [a, 0.015, 0.1], [b, 0.015, 0.1], [b, 0.015, deep], [a, 0.015, deep], rgb("#5a5048"), { block: true }); room(k, a, b, 0.015, 3.22, 0, deep, rgb("#39404f"), { floor: rgb("#5a5048"), roof: rgb("#1c1f28") });
      const n = Math.max(2, Math.round((b - a) / 1.3)); for (const y of [0.45, 1.05, 1.65, 2.25]) { k.box("soft", a + 0.05, b - 0.05, y, y + 0.035, deep, deep + 0.42, C.cream, { b: 0 }); for (let m = 0; m < n; m++) { const x = a + ((b - a) * (m + 0.5)) / n; if ((m + Math.round(y * 5)) % 3 === 0) boxes(k, x, y + 0.035, deep + 0.22, 2); else display(k, x - 0.4, x + 0.4, y + 0.035, deep + 0.22, m + Math.round(y * 9)); } }
      for (let m = 0; m < n; m++) { const x = a + ((b - a) * (m + 0.5)) / n; k.lamp(x, 2.7, deep + 0.9, [1.5, 1.1, 0.7], 1.2); lampDisc(k, x, 3.2, deep + 0.9, 0.09); lampDisc(k, x, 3.2, -0.9, 0.09); k.lamp(x, 2.9, -0.9, [0.9, 0.72, 0.5], 1.1); }
      const m = (a + b) / 2; k.box("paint", m - 0.75, m + 0.75, 0.02, 0.78, -2.1, -1.15, C.mid, { b: 0.03, skip: "d" }); k.box("paint", m - 0.85, m + 0.85, 0.78, 0.84, -2.2, -1.05, C.cream, { b: 0.012 }); display(k, m - 0.65, m + 0.65, 0.84, -1.35, 2); boxes(k, m, 0.84, -1.85, 4); k.lamp(m, 2.3, -1.4, [1.7, 1.35, 0.95], 1.05);
      const rx = a + 0.62; k.lathe("iron", rx, 0.02, 0.05, [[0.28, 0], [0.28, 0.03], [0.03, 0.05], [0.03, 1.75], [0, 1.78]], 12, C.steel); for (let t = 0; t < 4; t++) { const y = 0.4 + t * 0.4; k.tube("iron", Array.from({ length: 16 }, (_, q) => [rx + Math.cos((q * Math.PI) / 8) * 0.25, y, 0.05 + Math.sin((q * Math.PI) / 8) * 0.25] as V3), 0.009, 4, C.steel, true); for (let q = 0; q < 6; q++) toyRocket(k, rx + Math.cos(q * 1.05) * 0.25, y - 0.02, 0.05 + Math.sin(q * 1.05) * 0.25, 0.28, [rgb("#c23a2e"), C.yellow, C.teal][(q + t) % 3], C.silver, 6); }
      frame(k, [a, b, 0.02, 3.2], 0.05, 0.1, C.slate, { foot: false });
    }
    i = j;
  }
};

export const south = async (k: Kit, fine: boolean, rest: () => Promise<void> | undefined) => {
  k.chunk = "south";
  relief(k, BLADE, (t) => { const u = 1 - t; return 8.2 + 5.2 * Math.pow(Math.max(0, (u - 0.42) / 0.58), 1.55) + 2.9 * Math.pow(Math.max(0, (0.42 - u) / 0.42), 1.5); }, false, fine, C.lavender); await rest(); mouth(k, [76.22, -152.7], [72.69, -151.01], C.mauve, 8.9); await rest(); bore(k, [lip([76.22, -152.7], [72.69, -151.01], 349)], 349.6, 434.6, [lip([135.4, -125.62], [140.73, -124.26], 436)], fine);
  await rest();
  const side = smooth([K2, [84.9, -161.75], [83.9, -161.05], TIP], 10); await rest(); for (let i = 0; i < 10; i++) place(k, side[i], side[i + 1], (L) => { const h = (t: number) => 8.6 + 4.8 * Math.pow(t, 1.7), a = h(i / 10), b = h((i + 1) / 10), n = 5; for (let j = 0; j < n; j++) { const u = j / n, v = (j + 1) / n; k.quad("plaster", [0, a * u, 0], [L, b * u, 0], [L, b * v, 0], [0, a * v, 0], mix(C.mid, C.lavender, 0.35), { uv: [[i * L, a * u], [i * L + L, b * u], [i * L + L, b * v], [i * L, a * v]], e: [[8, 8, 8, a * (1 - u)], [8, 8, 8, b * (1 - u)], [8, 8, 8, b * (1 - v)], [8, 8, 8, a * (1 - v)]] }); } });
  await rest();
  k.bake();
  await rest();
  place(k, K3, K2, (L) => { gate(k, L, fine); sail(k, L, fine); k.box("paint", 0, L, 8.42, 8.66, -0.3, 0.2, C.silver, { b: 0.02 }); });
  await rest();
  k.bake();
  await rest();
  place(k, K4, K3, (L) => {
    const box: Hole = [4.4, 8.6, 0.5, 6.4]; clad(k, 0, L, 0, 8.6, C.deep, { mat: "paint" }); k.box("paint", 0, L, 8.42, 8.66, -0.3, 0.2, C.silver, { b: 0.02 }); if (!fine) return;
    for (let i = 1; i < 6; i++) k.box("paint", (L * i) / 6 - 0.03, (L * i) / 6 + 0.03, 0.2, 8.4, 0, 0.05, C.mid, { b: 0.008, skip: "bd" }); for (const [r, t] of [[1.1, 0.05], [1.6, 0.03], [2.3, 0.07], [3.1, 0.03], [3.5, 0.03]]) loop(k, 9.6, 5.6, 0.07, r, 0, Math.PI * 2, t, r > 2.2 ? C.mauve : C.sky, [0.1, L - 0.1, 3.4, 8.3]);
    k.extrude("paint", ([[0, 0.4], [0.5, 0], [3.7, 0], [4.2, 0.4], [4.2, 5.4], [3.7, 5.9], [0.5, 5.9], [0, 5.4]] as V2[]).map(([x, y]) => [x + box[0], y + box[2]] as V2), [], 0, 0.85, C.lavender, { b: 0.07 }); ledge(k, box[0], box[1], 0.95); k.box("iron", 4.85, 8.15, 1.15, 2.95, 0.85, 0.93, C.silver, { b: 0.03, skip: "b" }); art(k, "print", [5.0, 6.35, 1.24, 2.86], [1792, 2048, 1216, 1536], 0.94); art(k, "print", [6.65, 8.0, 1.24, 2.86], [1536, 1792, 1216, 1536], 0.94); for (const y of [3.5, 4.0, 4.5, 5.0]) k.box("paint", 5.0, 8.0, y, y + 0.18, 0.85, 0.92, C.mid, { b: 0.03, skip: "b" });
    k.box("paint", 0, L, 0, 0.2, 0, 0.06, C.slate, { b: 0.01, skip: "bd" }); poster(k, 1.1, 0.95, 1.1, 4, 0, C.silver); poster(k, 2.7, 0.95, 1.1, 3, 0, C.silver); for (let q = 0; q < 12; q++) k.box("paint", 9.1, 11.4, 0.4 + q * 0.17, 0.51 + q * 0.17, 0, 0.08, C.mid, { b: 0.02, skip: "b" });
  });
  await rest();
  const plain = (a: V2, b: V2, h: number, c: Rgb, o: { mat?: "paint" | "plaster"; doors?: number[]; posts?: number; band?: Rgb } = {}) => place(k, a, b, (L) => { const holes = (o.doors ?? []).map((x) => [x * L - 0.6, x * L + 0.6, 0, 2.25] as Hole); clad(k, 0, L, 0, h, c, { mat: o.mat ?? "plaster", holes: fine ? holes : [] }); k.box("paint", 0, L, h - 0.2, h + 0.06, -0.3, 0.16, C.silver, { b: 0.015, skip: "lr" }); if (!fine) return; if (o.band) k.box("paint", 0, L, 3.2, 3.55, 0, 0.1, o.band, { b: 0.012, skip: "blr" }); k.box("paint", 0, L, 0, 0.18, 0, 0.04, C.slate, { b: 0.008, skip: "bdlr" }); for (const q of holes) { reveal(k, q, 0.1, C.lavender, "paint", false); k.box("paint", q[0], q[1], 0.02, 2.25, -0.16, -0.1, C.mauve, { b: 0.01, skip: "b" }); k.box("iron", q[1] - 0.2, q[1] - 0.12, 0.9, 1.2, -0.1, -0.05, C.silver, { b: 0.01 }); frame(k, q, 0.07, 0.035, C.silver, { foot: false }); } const n = o.posts ?? 0; for (let i = 1; i < n; i++) { const x = (L * i) / n; k.box("plaster", x - 0.17, x + 0.17, 0.18, h - 0.2, 0, 0.13, mix(c, C.white, 0.2), { b: 0.015, skip: "b" }); } });
  plain(K5, K4, 8.6, C.deep, { mat: "paint" }); await rest(); plain(K6, K5, 7.4, C.mid, { mat: "paint", doors: [0.5], band: C.lavender }); await rest(); plain(K7, K6, 7.4, C.mid, { mat: "paint", doors: [0.5], band: C.lavender });
  await rest();
  place(k, FRONT[18], K7, (L) => clad(k, 0, L, 0, 9.4, C.lavender)); await rest(); place(k, lerp(FRONT[18], K7, 0.98), [K7[0] - 0.4, K7[1] + 0.2], (L) => clad(k, 0, L, 0, 9.4, C.lavender));
  await rest();
  k.bake();
  await rest();
  const h = 9.4; for (let i = 0; i < 18; i++) place(k, FRONT[i], FRONT[i + 1], (L) => { if (fine) facet(k, i, L, h); else clad(k, 0, L, 0, 3.6, C.deep, { mat: "paint", step: 5 }); k.quad("print", [0, 3.5, 0.05], [L, 3.5, 0.05], [L, h - 0.3, 0.05], [0, h - 0.3, 0.05], [1, 1, 1], { uv: [[i / 18, 114 / 2048], [(i + 1) / 18, 114 / 2048], [(i + 1) / 18, 510 / 2048], [i / 18, 510 / 2048]], e: [[8, 8, 8, 5.6], [8, 8, 8, 5.6], [8, 8, 8, 0], [8, 8, 8, 0]], block: true }); if (fine) { k.box("iron", -0.03, 0.03, 3.5, h - 0.3, 0.05, 0.12, C.mauve, { b: 0.008, skip: "bdt" }); } });
  await rest();
  k.sweep("paint", FRONT, [[0, h - 0.3], [0.46, h - 0.3], [0.5, h - 0.26], [0.5, h + 0.02], [0.46, h + 0.06], [-0.4, h + 0.06]], C.silver); await rest(); if (fine) k.sweep("paint", FRONT, [[0, 3.05], [0.8, 3.05], [0.85, 3.1], [0.85, 3.44], [0.81, 3.5], [0, 3.54]], C.lavender);
  await rest();
  k.bake();
  await rest();
  place(k, S1, S2, (L) => shop(k, L, "PBBBPOOOOPOOOP", 0, fine, 2.9, [0.95, 1.05])); await rest(); k.bake(); await rest(); place(k, S2, S3, (L) => shop(k, L, "PWWWPWWP", 15.7, fine, null, [1.05, 0])); await rest(); k.bake();
  await rest();
  if (fine) { place(k, S1, S2, () => { [[6.0, 5.0, 0], [7.6, 5.9, 1], [9.4, 5.6, 2], [11.0, 6.6, 0], [12.7, 6.3, 1], [14.4, 7.2, 2], [7.0, 4.75, 2, 0.6], [8.3, 4.9, 0, 0.6], [8.75, 6.75, 1, 0.65], [10.2, 6.75, 2, 0.6], [11.0, 5.3, 1, 0.65], [12.2, 7.3, 0, 0.6], [13.4, 5.5, 2, 0.6], [13.7, 7.5, 1, 0.6]].forEach(([x, y, t, s]) => wire(k, x, y, s ?? 1, t)); }); place(k, S2, S3, () => { [[1.2, 6.6, 1], [3.2, 7.3, 0], [5.2, 6.5, 2], [7.0, 7.1, 1]].forEach(([x, y, t]) => wire(k, x, y, 1.0, t)); }); }
  await rest();
  place(k, S0, S1, (L) => shop(k, L, "PWWPOOOPWWP", 4, fine, null, [0, 0.95])); await rest(); place(k, S3, S4, (L) => { swoosh(k, L, 3.5, 8.7, 24, fine); eave(k, L, 8.7, [0, 0]); clad(k, 0, L, 0, 3.5, C.mid); if (fine) { poster(k, 1.5, 0.95, 1.15, 2, 0, C.white); poster(k, 3.4, 0.95, 1.15, 1, 0, C.white); k.box("paint", 0, L, 0, 0.2, 0, 0.05, C.slate, { b: 0.01, skip: "bd" }); } });
  await rest();
  k.bake();
  await rest();
  const E: V2[] = [[142.34, -117.95], [144.58, -117.46], [147.95, -119.96], [148.96, -121.06], S0], W: V2[] = [[72.69, -151.01], [84.6, -137.54], [92.7, -128.39], [92.34, -115.81], [87.07, -98.95], [89.99, -98.24]], back: V2[] = [[89.72, -88.07], [106.42, -87.46], [107.06, -100.43], [119.28, -125.3], [131.43, -121.53], [135.4, -125.62]];
  plain(E[0], E[1], 7.4, C.lavender); await rest(); plain(E[1], E[2], 7.4, C.lavender); await rest(); plain(E[2], E[3], 7.4, C.lavender); await rest(); plain(E[3], E[4], 7.4, C.lavender, { doors: [0.3, 0.75], posts: 5, band: C.mid });
  await rest();
  for (let i = 1; i < W.length; i++) plain(W[i - 1], W[i], 8.6, C.warm, { posts: i < 3 ? 6 : 3, doors: i < 3 ? [0.4] : [] }); await rest(); plain(W[5], back[0], 8.6, C.warm);
  await rest();
  for (let i = 1; i < back.length; i++) plain(back[i - 1], back[i], 8.6, C.warm); await rest(); mouth(k, back[5], [140.73, -124.26], C.lavender, 8.6); await rest(); plain([140.73, -124.26], E[0], 7.4, C.lavender);
  await rest();
  const roof: V2[] = [...W, ...back, [140.73, -124.26], ...E, S1, S2, S3, S4, ...FRONT.slice(1), K7, K6, K5, K4, K3, K2, [84.8, -160.8], ...BLADE.slice(4)];
  await rest();
  slab(k, "plaster", roof, 7.45, mix(C.warm, C.slate, 0.4)); await rest(); if (fine) for (const [x, z, s] of [[100, -146, 1.6], [118, -152, 1.4], [128, -140, 1.7], [98, -112, 1.5], [142, -146, 1.2]]) k.box("paint", x - s, x + s, 7.45, 7.45 + s, z - s * 0.7, z + s * 0.7, C.steel, { b: 0.03, skip: "d" });
  await rest();
  k.bake();
  await rest();
  if (!fine) return;
  solid(k, [...E, S1, S2, S3, S4, ...FRONT.filter((_, i) => i && i % 3 === 0), K7, K6, K5, K4, K3, K2, K1, ...BLADE.filter((_, i) => i % 4 === 0), ...W, ...back, [140.73, -124.26], E[0]]);
  await rest();
  place(k, S1, S2, (L) => { const u = L / 14; const p = (x: number, z: number): V2 => { const w = k.world(x, 0, z); return [w[0], w[2]]; }; solid(k, [p(u, 0), p(u + 0.7, 0.8), p(4 * u - 0.7, 0.8), p(4 * u, 0)]); });
};
