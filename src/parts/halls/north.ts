import { dim, mix, rgb, type Kit, type Rgb, type V2, type V3 } from "../shops/kit";
import { art, C, clad, display, frame, hoop, lampDisc, ledge, lerp, mast, pane, place, poster, reveal, room, signText, slab, smooth, solid, type Hole } from "./parts";
import { bore, lip } from "./bore";
import { relief } from "./relief";

export const MOUTH = { low: 4.1, high: 7.4 };
const H = 8.5, TOP = 9.85, TIP: V2 = [82.61, -183.03], K1: V2 = [86.46, -185.12], K2: V2 = [91.21, -180.24], K3: V2 = [98.89, -189.1];
const FRONT = smooth([K3, [100.32, -188.12], [101.34, -187.23], [104.32, -185.37], [107.33, -183.96], [110.43, -183.16], [113.74, -182.65], [116.93, -182.43], [120.44, -182.59], [124.09, -183.13], [131.54, -185.38]], 20);
const BLADE = smooth([[75.8, -190.5], [79.4, -189.55], [82.0, -188.0], [82.85, -185.9], TIP], 24);

export const mouth = (k: Kit, a: V2, b: V2, c: Rgb, top: number, corner = false) => place(k, a, b, (L) => {
  const y0 = MOUTH.low, y1 = MOUTH.high, z = -0.44, q = dim(c, 0.8);
  clad(k, 0, L, 0, y0, c); clad(k, 0, L, y1, top, c);
  k.box("paint", 0, L, y1, y1 + 0.26, -0.44, 0.12, dim(c, 0.92), { b: 0.02, skip: "b" });
  if (!corner) k.quad("paint", [0, y0, 0], [0, y0, z], [0, y1, z], [0, y1, 0], q);
  k.quad("paint", [L, y0, z], [L, y0, 0], [L, y1, 0], [L, y1, z], q); k.quad("paint", [0, y0, 0], [L, y0, 0], [L, y0, z], [0, y0, z], q);
});

const fold = (k: Kit, fine: boolean) => place(k, TIP, K1, (L) => {
  const top = (u: number) => H + 0.1 + (13.6 - H - 0.1) * Math.pow(1 - u, 1.18), bulge = (y: number) => { const t = Math.max(0, Math.min(1, (y - 2.5) / 1.1)); return 0.52 * Math.sin((t * Math.PI) / 2); };
  k.grid("plaster", fine ? 14 : 4, fine ? 26 : 5, (u, v) => { const y = v * top(u), crease = 0.34 * Math.max(0, 1 - Math.abs(u - 0.2) / 0.2) * Math.pow(1 - y / 14, 1.4); return [u * L, y, 0.02 + bulge(y) * Math.min(1, (1 - u) * 6 + 0.25) + crease]; }, C.white, [L, 9]);
  for (let i = 0; i < 10; i++) { const a = i / 10, b = (i + 1) / 10; k.quad("paint", [a * L, top(a), 0.55], [b * L, top(b), 0.5], [b * L, top(b), -0.1], [a * L, top(a), -0.1], C.white); }
  k.block([0, 0, 0], [L, 0, 0], [0, 9, 0]);
});

const louvres = (k: Kit, x0: number, x1: number, fine: boolean, slant?: (y: number) => number, left = false) => {
  for (let i = 0; i < 6; i++) {
    const y = 5.35 + i * 0.52, e = slant ? slant(y) : left ? x0 : x1, a = left ? Math.max(x0, e) : x0, b = left ? x1 : Math.min(x1, e);
    if (b - a < 0.1) continue;
    k.box("plaster", a, b, y, y + 0.1, 0, 0.17, C.white, { b: fine ? 0.012 : 0, skip: "b" });
  }
  k.box("plaster", x0, x1, H - 0.16, H + 0.08, -0.35, 0.2, C.white, { b: 0.015 }); k.box("plaster", x0, x1, H - 0.42, H - 0.3, 0, 0.12, C.white, { b: 0.012, skip: "b" }); k.box("plaster", x0, x1, 4.62, 5.0, 0, 0.14, C.white, { b: 0.02, skip: "b" });
};

const signFace = (k: Kit, L: number, flip: boolean, fine: boolean) => {
  const X = (x: number) => (flip ? L - x : x), box = (m: "paint" | "plaster" | "iron", a: number, b: number, y0: number, y1: number, z0: number, z1: number, c: Rgb, bev = 0.02, skip = "b") => { if (!fine && b - a < 0.3) return; k.box(m, Math.min(X(a), X(b)), Math.max(X(a), X(b)), y0, y1, z0, z1, c, { b: fine ? bev : 0, skip }); }, poly = (p: V2[]) => p.map(([x, y]) => [X(x), y] as V2);
  const R = flip ? 6.6 : L - 0.35, s0 = 1.55, s1 = 3.25, y0 = 5.3, y1 = 8.35;
  const at = poly([[s0, y0], [R, y0], [R, y1], [s1, y1]]).map(([x, y]) => [x, y, 0.16] as V3), uv = ([[0, 0], [1, 0], [1, 1], [0.35, 1]] as V2[]).map(([u, v]) => [(1540 + 504 * u) / 2048, 1 - (1208 - 290 * v) / 2048] as V2), turn = flip ? [1, 0, 3, 2] : [0, 1, 2, 3];
  k.quad("print", at[turn[0]], at[turn[1]], at[turn[2]], at[turn[3]], [1.1, 1.1, 1.1], { uv: turn.map((n) => uv[n]) });
  k.extrude("paint", poly([[s0 - 0.34, y0 - 0.14], [s0, y0 - 0.14], [s1 + 0.02, y1], [s1 + 0.02, y1 + 0.24], [s1 - 0.22, y1 + 0.24]]), [], 0, 0.27, C.white, { b: 0.02 }); box("plaster", s1 - 0.1, R + 0.06, y1, y1 + 0.24, 0, 0.27, C.white);
  box("plaster", s0 - 0.3, R + 0.35, 4.68, 5.18, 0, 0.62, C.white, 0.08); box("plaster", s0 - 0.36, R + 0.1, 5.1, 5.3, 0, 0.7, C.white, 0.06);
  const xt = (y: number) => s1 + ((y - 8.6) / 3.9) * 1.75;
  let y = 8.58; for (const [i, h] of [1.12, 0.92, 0.72, 1.15].entries()) { k.extrude("plaster", poly([[xt(y), y], [R - 0.12, y], [R - 0.12, y + h - 0.05], [xt(y + h), y + h - 0.05]]), [], -0.95, 0.05 - i * 0.02, C.white, { b: 0.02, back: true }); if (fine && i < 3) box("paint", xt(y) + 0.7, R + 0.12, y + h - 0.32, y + h - 0.16, 0, 0.32, C.white, 0.012); y += h; }
  k.extrude("plaster", poly([[xt(11.9), 11.9], [R - 0.1, 11.9], [R + 0.3, 12.55], [R + 1.02, 12.55], [R + 1.02, 13.32], [R + 0.2, 13.32]]), [], -0.45, 0.06, C.white, { b: 0.03, back: true });
  if (!fine) { signText(k, "ASTRO BLASTERS", "ray", 1.0, X((s1 + R) / 2 - 0.1), 6.5, 0.16, 0.08, C.yellow, C.navy, { max: 3.9 }); return; }
  const mid = X((s1 + R) / 2 - 0.42), c = C.cream;
  k.box("paint", mid - 0.95, mid + 0.95, 7.36, 7.98, 0.16, 0.25, C.teal, { b: 0.05, skip: "b" }); signText(k, "ASTRO", "ray", 0.46, mid, 7.67, 0.25, 0.07, c, C.navy, { max: 1.7 });
  k.at(mid, 6.28, 0.16, 0, () => { signText(k, "BLASTERS", "ray", 1.22, 0.045, -0.045, 0, 0.05, rgb("#e9edf2"), C.navy, { max: 3.72 }); signText(k, "BLASTERS", "ray", 1.16, 0, 0, 0.05, 0.12, C.yellow, rgb("#b8431c"), { max: 3.56 }); }, 0, 0.05);
  const curve: V3[] = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [mid - 2.1 + t * 4.0, 5.55 + Math.sin(t * Math.PI) * 0.12, 0.22]; }); k.tube("globe", curve, 0.028, 6, [0.2, 0.75, 1.0]);
  for (const h of [6.05, 7.55, 9.35, 10.75]) {
    k.at(X(R + 0.05), h, 0.12, 0, () => { const dir = flip ? -1 : 1; k.extrude("paint", ([[0, -0.1], [0.78, 0.02], [0.78, 0.15], [0, 0.17]] as V2[]).map(([a, b]) => [a * dir, b] as V2), [], -0.05, 0.05, C.orange, { b: 0.012, back: true }); for (let i = 0; i < 3; i++) k.at((0.18 + i * 0.2) * dir, 0.05, 0.05, 0, () => k.lathe("globe", 0, 0, 0, [[0.036, 0], [0.036, 0.012], [0, 0.016]], 8, [1, 0.88, 0.6]), Math.PI / 2); }, 0, flip ? -0.2 : 0.2);
    box("paint", R - 0.95, R + 0.08, h - 0.04, h + 0.12, 0.05, 0.3, C.orange, 0.012);
  }
};

const base = (k: Kit, L: number, flip: boolean, door: Hole | null, fine: boolean) => {
  const X = (x: number) => (flip ? L - x : x), holes = door ? [door] : [];
  clad(k, 0, L, 0, H, C.white, { holes });
  k.extrude("paint", ([[0.75, 3.28], [L + (flip ? 0 : 0.1), 3.28], [L + (flip ? 0 : 0.1), 4.16], [0.95, 4.16], [-0.02, 2.2], [-0.02, 1.0], [0.42, 1.0]] as V2[]).map(([x, y]) => [X(x), y] as V2), [], 0, 0.09, C.teal, { b: 0.012 });
  if (fine) k.box("plaster", 0, L, 0, 0.2, 0, 0.05, dim(C.warm, 0.62), { b: 0.01, skip: "bd" });
};

const lamppost = (k: Kit, x: number, z: number) => {
  k.lathe("paint", x, 0, z, [[0.5, 0], [0.5, 0.12], [0.43, 0.15], [0.43, 2.86], [0.45, 2.88], [0.45, 2.94]], 20, C.white); k.lathe("paint", x, 2.94, z, [[0.42, 0], [0.42, 1.36], [0.4, 1.4], [0.3, 1.4]], 20, C.yellow); k.lathe("paint", x, 4.34, z, [[0.31, 0], [0.31, 0.24], [0.27, 0.27], [0.11, 0.27]], 24, rgb("#3fa9bd"));
  k.lathe("paint", x, 4.61, z, [[0.1, 0], [0.1, 0.2], [0.42, 0.3], [0.56, 0.38], [0.42, 0.45], [0.13, 0.5], [0.13, 0.6], [0.42, 0.68], [0.54, 0.76], [0.4, 0.83], [0.12, 0.88], [0.08, 0.98], [0.035, 1.5], [0, 1.52]], 20, C.white);
  for (const [y, r] of [[4.99, 0.6], [5.37, 0.58]]) k.tube("globe", Array.from({ length: 24 }, (_, i) => [x + Math.cos((i * Math.PI) / 12) * r, y, z + Math.sin((i * Math.PI) / 12) * r] as V3), 0.02, 6, [0.25, 0.6, 1.0], true);
};

const facet = (k: Kit, i: number, L: number) => {
  const kind = "PDDDPWWWPAAAPWWWPEEP"[i], y0 = 0.78, y1 = 2.72, h: Hole | null = kind === "W" ? [0, L, y0, y1] : kind === "D" || kind === "A" ? [0, L, 0, 2.86] : kind === "E" ? [0.1, L - 0.1, 0, 2.3] : null;
  const at = (n: number) => "PDDDPWWWPAAAPWWWPEEP"[n] === kind, first = !at(i - 1), last = !at(i + 1), ends = (first ? "l" : "") + (last ? "r" : "");
  clad(k, 0, L, 0, 4.2, C.white, { holes: h ? [h] : [], uv: i * L });
  if (!h || h[2]) k.box("paint", 0, L, 0, 0.16, 0, 0.05, C.slate, { b: 0.01, skip: "bd" });
  if (h && kind !== "E") { if (first) k.box("paint", -0.07, 0.07, h[2], h[3], -0.22, 0.09, C.teal, { b: 0.012 }); if (last) k.box("paint", L - 0.07, L + 0.07, h[2], h[3], -0.22, 0.09, C.teal, { b: 0.012 }); k.box("paint", 0, L, h[3], h[3] + 0.12, -0.12, 0.09, C.teal, { b: 0.012, skip: "lr" }); }
  if (kind === "W") {
    k.box("paint", 0, L, y0 - 0.1, y0, -0.12, 0.16, C.teal, { b: 0.012, skip: "lr" }); if (!last) k.box("iron", L - 0.025, L + 0.025, y0, y1, -0.05, 0.03, C.silver, { b: 0.005 });
    pane(k, 0, L, y0, y1, -0.02); room(k, 0, L, y0 - 0.02, y1 + 0.1, -0.03, -1.15, rgb(i < 9 ? "#27466f" : "#6b3a2e"), { floor: C.cream, ends }); k.lamp(L / 2, 2.62, -0.42, [2.1, 1.85, 1.5], 0.95, true); lampDisc(k, L / 2, 2.8, -0.42, 0.09); display(k, 0.12, L - 0.12, y0, -0.45, i);
    for (let q = 0; q < 3; q++) k.at(0.4 + q * 0.5, 1.7 + (q % 2) * 0.4, -1.13, 0, () => k.lathe("soft", 0, 0, 0, [[0.09 + q * 0.04, 0], [0.09 + q * 0.04, 0.012], [0, 0.016]], 14, [C.yellow, C.teal, C.cream][(q + i) % 3]), Math.PI / 2);
  }
  if (kind === "D" || kind === "A") {
    const deep = kind === "D" ? -3.2 : -3.6, wall = kind === "D" ? rgb("#232f58") : rgb("#4d5870"); k.quad("soft", [0, 0.02, 0.02], [L, 0.02, 0.02], [L, 0.02, deep], [0, 0.02, deep], rgb("#4a4640"), { block: true });
    room(k, 0, L, 0.02, 2.95, 0, deep, wall, { ends, floor: rgb("#4a4640") }); lampDisc(k, L / 2, 2.94, -0.7, 0.1); k.lamp(L / 2, 2.6, -0.7, [1.5, 1.2, 0.85], 1.0); 
    if (kind === "D") { k.tube("globe", [[0, 2.5, deep + 0.05], [L, 2.5, deep + 0.05]], 0.03, 6, [0.15, 0.45, 1.0]); k.lamp(L / 2, 2.3, deep + 0.5, [0.25, 0.6, 1.5], 1.1); if (i !== 2) { k.box("paint", 0.2, L - 0.2, 0.02, 2.2, deep, deep + 0.06, C.mauve, { b: 0.01, skip: "bd" }); k.box("iron", 0.35, 0.42, 0.9, 1.3, deep + 0.06, deep + 0.11, C.silver, { b: 0.01 }); } if (!last) for (const y of [0.95, 0.55]) k.tube("iron", [[L, y, 0.5], [L, y, deep + 0.3]], 0.022, 6, C.steel); }
    else { for (const y of [0.6, 1.15, 1.7]) { k.box("soft", 0.05, L - 0.05, y, y + 0.03, deep, deep + 0.4, C.cream, { b: 0 }); display(k, 0.1, L - 0.1, y + 0.03, deep + 0.22, i + Math.round(y * 5)); } k.lamp(L / 2, 2.5, deep + 0.7, [1.5, 1.15, 0.8], 1.1); lampDisc(k, L / 2, 2.94, deep + 0.7, 0.1); if (i === 10) { k.box("paint", 0.2, L - 0.2, 0.02, 0.86, -1.7, -1.15, C.teal, { b: 0.02, skip: "d" }); k.box("paint", 0.12, L - 0.12, 0.86, 0.92, -1.78, -1.07, C.cream, { b: 0.01 }); display(k, 0.3, L - 0.3, 0.92, -1.42, 3); k.lamp(L / 2, 2.3, -1.3, [1.4, 1.1, 0.8], 0.9); } }
  }
  if (kind === "E" && h) { reveal(k, h, 0.12, C.white, "paint", false); k.box("paint", h[0], h[1], 0.03, h[3], -0.2, -0.12, C.teal, { b: 0.01, skip: "b" }); k.box("iron", h[0] + 0.2, h[1] - 0.2, 1.0, 1.05, -0.12, -0.07, C.silver, { b: 0.01 }); k.box("iron", h[0] + 0.05, h[1] - 0.05, 0.06, 0.3, -0.12, -0.11, C.steel, { b: 0.002, skip: "b" }); frame(k, h, 0.08, 0.04, C.silver, { mat: "iron", foot: false }); }
  if (kind === "P" && i && i < 19) poster(k, L / 2, 0.86, 1.12, [0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 0, 4, 0, 0, 0, 1][i] ?? 0, 0, C.teal);
  k.block([0, 3.6, 0], [L, 0, 0], [0, 0, 0.7]);
  if (i % 2) { lampDisc(k, L / 2, 3.56, 0.36, 0.1); k.lamp(L / 2, 3.3, 0.5, [0.34, 0.27, 0.18], 0.9); }
};

const SAGE = rgb("#cfd4c8");
export const frames: { a: V2; b: V2; y0: number; y1: number }[] = [];
const service = (k: Kit, a: V2, b: V2, top: number) => place(k, a, b, (L) => {
  const w3 = (x: number): V2 => { const p = k.world(x, 0, 0.12); return [p[0], p[2]]; }, doors = L > 15 ? [0.2] : [0.5], free = (x0: number, x1: number) => doors.every((d) => d * L + 1.1 < x0 || d * L - 1.1 > x1), bay = L / Math.round(L / 3.4), rust = rgb("#8a7a66"), trim = mix(SAGE, C.white, 0.35);
  k.box("plaster", 0, L, 0, 0.62, 0, 0.09, dim(SAGE, 0.72), { b: 0.02, skip: "bd" }); k.box("paint", 0, L, 4.62, 4.74, 0, 0.06, trim, { b: 0.012, skip: "bdlr" });
  for (let i = 0; i < Math.round(L / bay); i++) {
    const x0 = i * bay, m = x0 + bay / 2;
    k.box("plaster", x0 - 0.17, x0 + 0.17, 0, top, 0, 0.16, trim, { b: 0.02, skip: "bd" }); for (const y of [2.55, 6.6]) k.box("soft", x0 + 0.17, x0 + bay - 0.17, y - 0.008, y + 0.008, 0, 0.004, dim(SAGE, 0.5), { b: 0, skip: "blrdt" });
    if (i % 3 === 1) { k.tube("paint", [[x0 + 0.42, top - 0.1, 0.02], [x0 + 0.42, top - 0.25, 0.14], [x0 + 0.42, 0.45, 0.14], [x0 + 0.42, 0.24, 0.3]], 0.055, 8, trim); for (const y of [1.4, 3.6, 5.8, 7.6]) k.box("iron", x0 + 0.35, x0 + 0.49, y, y + 0.05, 0, 0.21, C.steel, { b: 0.005 }); k.box("paint", x0 + 0.29, x0 + 0.55, top - 0.3, top - 0.05, 0, 0.24, trim, { b: 0.02 }); }
    if (free(x0 + 0.2, x0 + bay - 0.2) && i % 2 === 0) { const f0 = x0 + 0.55, f1 = x0 + bay - 0.4, y0 = 0.7, y1 = 4.45; frames.push({ a: w3(f0), b: w3(f1), y0, y1 }); for (const [p, q, r, s] of [[f0, f1, y0, y0 + 0.05], [f0, f1, y1 - 0.05, y1], [f0, f0 + 0.05, y0, y1], [f1 - 0.05, f1, y0, y1]]) k.box("paint", p, q, r, s, 0.1, 0.15, C.slate, { b: 0, skip: "b" }); for (let q = 1; q < 5; q++) k.tube("iron", [[f0 + ((f1 - f0) * q) / 5, y0, 0.12], [f0 + ((f1 - f0) * q) / 5, y1, 0.12]], 0.008, 3, C.steel); for (let q = 1; q < 7; q++) k.tube("iron", [[f0, y0 + ((y1 - y0) * q) / 7, 0.13], [f1, y0 + ((y1 - y0) * q) / 7, 0.13]], 0.008, 3, C.steel); }
    if (i % 4 === 3) { frame(k, [m - 0.6, m + 0.6, 5.2, 6.1], 0.07, 0.07, trim); for (let q = 0; q < 8; q++) k.box("paint", m - 0.6, m + 0.6, 5.22 + q * 0.11, 5.3 + q * 0.11, 0.0, 0.05, dim(SAGE, 0.62), { b: 0.012, skip: "blr" }); k.quad("soft", [m - 0.16, 4.8, 0.005], [m + 0.18, 4.8, 0.005], [m + 0.24, 5.13, 0.005], [m - 0.26, 5.13, 0.005], mix(SAGE, rust, 0.45)); }
    if (i % 5 === 2) { k.box("paint", m + 0.3, m + 0.85, 1.1, 1.95, 0, 0.2, dim(trim, 0.85), { b: 0.02, skip: "b" }); k.tube("paint", [[m + 0.58, 1.95, 0.1], [m + 0.58, 4.5, 0.1], [m + 0.58, 4.56, 0.12]], 0.022, 6, dim(trim, 0.85)); k.box("print", m + 0.45, m + 0.7, 1.55, 1.72, 0.2, 0.204, C.yellow, { b: 0, skip: "b" }); }
  }
  k.tube("paint", [[0.2, 4.56, 0.12], [L - 0.2, 4.56, 0.12]], 0.02, 5, dim(trim, 0.85));
  for (const d of doors) { const x = d * L; k.box("paint", x - 0.85, x + 0.85, 2.5, 2.58, 0, 0.75, trim, { b: 0.015, skip: "b" }); k.box("globe", x - 0.14, x + 0.14, 2.66, 2.78, 0.04, 0.14, [1, 0.85, 0.6], { b: 0.01 }); k.box("plaster", x - 0.95, x + 0.95, 0, 0.09, 0, 0.85, dim(C.warm, 0.6), { b: 0.02, skip: "bd" }); k.box("iron", x - 0.45, x + 0.45, 0.12, 0.42, -0.1, -0.09, C.steel, { b: 0, skip: "b" }); k.tube("paint", [[x + 0.8, 0.05, 0.75], [x + 0.8, 1.0, 0.75], [x + 0.8, 1.0, 0.1]], 0.025, 6, C.yellow); }
});

export const north = async (k: Kit, fine: boolean, rest: () => Promise<void> | undefined) => {
  k.chunk = "north";
  relief(k, BLADE, (t) => 8.3 + 5.4 * Math.pow(Math.max(0, (t - 0.42) / 0.58), 1.55) + 2.9 * Math.pow(Math.max(0, (0.42 - t) / 0.42), 1.5), true, fine, rgb("#8fb0c6")); await rest(); mouth(k, [73.97, -193.47], [75.72, -190.7], C.white, 8.9); await rest(); k.bake();
  await rest();
  fold(k, fine);
  await rest();
  place(k, K1, K2, (L) => { const door: Hole = [2.35, 4.55, 0, 2.4]; base(k, L, false, fine ? door : null, fine); louvres(k, 0, L, fine, (y) => 1.2 + ((y - 5.3) / 3.05) * 1.7); signFace(k, L, false, fine); if (!fine) return;
    reveal(k, door, 0.5, C.warm, "paint", false); frame(k, door, 0.16, 0.1, C.warm, { foot: false }); for (let i = 0; i < 14; i++) k.box("iron", door[0], door[1], 0.03 + i * 0.17, 0.19 + i * 0.17, -0.5, -0.46, C.steel, { b: 0.012, skip: "blr" }); k.box("iron", 3.3, 3.6, 0.1, 0.16, -0.46, -0.4, C.slate, { b: 0.01 });
    lampDisc(k, 5.6, 3.26, 0.3, 0.09); k.box("paint", 4.95, 5.35, 1.15, 1.75, 0, 0.06, C.teal, { b: 0.01, skip: "b" }); });
  await rest();
  place(k, K2, K3, (L) => { base(k, L, true, null, fine); louvres(k, 0, L, fine, (y) => L - (1.2 + ((y - 5.3) / 3.05) * 1.7) - 3.1, true); k.at(0, 0, 0, 0, () => signFace(k, 6.95, true, fine)); if (!fine) return;
    for (const x of [2.1, 4.2, 6.3]) poster(k, x, 0.95, 1.25, x === 4.2 ? 0 : x < 4 ? 3 : 2, 0, C.white); k.box("paint", 7.6, 9.0, 0.03, 2.25, 0, 0.05, C.white, { b: 0.012, skip: "bd" }); frame(k, [7.6, 9.0, 0.03, 2.25], 0.07, 0.07, C.teal, { foot: false }); k.box("iron", 8.72, 8.8, 0.95, 1.15, 0.05, 0.1, C.silver, { b: 0.01 }); });
  await rest();
  const out: V2 = [0.7, 0.06], cx = K2[0] + out[0], cz = K2[1] + out[1] + 0.1, seg = fine ? 28 : 8;
  k.lathe("plaster", cx, 0, cz, [[0.44, 0], [0.44, 0.1], [0.37, 0.14], [0.37, 2.75], [0.41, 2.8], [0.48, 2.95], [0.48, 3.12]], seg, C.white); await rest(); k.lathe("plaster", cx, 3.1, cz, [[0.3, 0], [0.74, 0], [0.76, 0.04], [0.76, 1.96], [0.72, 2.0], [0.42, 2.0]], seg, C.white); await rest(); k.lathe("plaster", cx, 5.1, cz, [[0.42, 0], [0.42, 0.66], [0.38, 0.7], [0.1, 0.7]], seg, C.warm);
  await rest();
  k.at(cx, 0, cz, 0.78, () => k.box("plaster", 0.6, 1.25, 3.95, 5.2, -0.2, 0.22, C.white, { b: 0.02 }));
  await rest();
  mast(k, cx, cz, 5.7, 12.95, C.ball, false, fine); await rest(); if (fine) for (const y of [6.15, 7.65, 9.45, 10.85]) hoop(k, cx, y, cz, 0.5, C.slate);
  await rest();
  k.bake();

  await rest();
  const uy = 4.2, my = TOP - 0.25;
  for (let i = 0; i < 20; i++) place(k, FRONT[i], FRONT[i + 1], (L) => {
    if (fine) facet(k, i, L); else clad(k, 0, L, 0, uy, C.white, { step: 5 });
    k.quad("wall", [0, uy, 0.06], [L, uy, 0.06], [L, my, 0.06], [0, my, 0.06], [1, 1, 1], { uv: [[i / 20, 0], [(i + 1) / 20, 0], [(i + 1) / 20, 1], [i / 20, 1]], e: [[8, 8, 8, my - uy], [8, 8, 8, my - uy], [8, 8, 8, 0], [8, 8, 8, 0]], block: true });
  });
  await rest();
  k.sweep("paint", FRONT, [[0, my], [0.2, my], [0.22, my + 0.02], [0.22, TOP + 0.04], [0.2, TOP + 0.06], [-0.4, TOP + 0.06]], C.white, { caps: false });
  await rest();
  if (fine) { k.sweep("plaster", FRONT, [[0.66, 3.62], [0.7, 3.62], [0.73, 3.66], [0.73, 4.12], [0.69, 4.17], [0, 4.22]], C.white); k.sweep("paint", FRONT, [[0, 3.55], [0.64, 3.55], [0.66, 3.57], [0.66, 3.62]], C.teal, { caps: false }); }
  await rest();
  if (fine) {
    const a = FRONT[1], b = FRONT[4]; place(k, a, b, (L) => {
      const z = 1.5; for (const x of [-0.35, L + 0.35]) lamppost(k, x, z);
      k.box("paint", 0, L, 3.3, 3.98, z - 0.16, z + 0.16, C.slate, { b: 0.025, skip: "lr" }); for (let i = 0; i < 12; i++) for (const y of [3.38, 3.9]) k.lathe("iron", 0.35 + (i * (L - 0.7)) / 11, y, z + 0.16, [[0.014, -0.008], [0.014, 0.008]], 5, C.silver);
      k.extrude("paint", ([[-1.6, -0.3], [-1.35, 0.42], [-0.3, 0.52], [1.45, 0.42], [1.7, -0.22], [0.2, -0.44]] as V2[]).map(([x, y]) => [x + L / 2, y + 3.66] as V2), [], z + 0.1, z + 0.24, C.teal, { b: 0.03 }); signText(k, "ASTRO BLASTERS", "ray", 0.5, L / 2, 3.67, z + 0.24, 0.07, C.yellow, rgb("#b8431c"), { max: 2.55 });
      k.box("paint", 0.05, L - 0.05, 2.82, 3.24, z - 0.09, z + 0.09, rgb("#5cb8cf"), { b: 0.015 }); art(k, "gilt", [L / 2 - 1.05, L / 2 + 1.05, 2.86, 3.2], [10, 502, 1942, 2044], z + 0.095, [0.9, 0.9, 0.9]); for (const x of [L * 0.2, L * 0.8]) k.box("print", x - 0.42, x + 0.42, 2.87, 3.19, z + 0.085, z + 0.094, C.navy, { b: 0, skip: "b" });
      for (const x of [-0.35, L + 0.35]) { const p = k.world(x, 0, z), r = 0.52; for (let i = 0; i < 6; i++) { const q = (n: number): V2 => [p[0] + Math.cos((n * Math.PI) / 3) * r, p[2] + Math.sin((n * Math.PI) / 3) * r]; k.solids.push({ a: q(i), b: q(i + 1) }); } }
    });
  }
  await rest();
  k.bake();

  await rest();
  const E0 = FRONT[20], E1: V2 = [130.97, -187.14], E2: V2 = [134.42, -189.02], E3: V2 = [137.73, -191.97], E4: V2 = [138.51, -190.91], E5: V2 = [141.21, -188.92], E6: V2 = [144.0, -192.04], E7: V2 = [145.72, -190.57], E8: V2 = [151.01, -193.03], E9: V2 = [155.95, -195.98];
  place(k, E0, lerp(E0, E1, 0.98), (L) => { clad(k, 0, L, 0, TOP, C.lavender); });
  await rest();
  const fin: V2 = [132.5, -185.05]; place(k, E0, fin, (L) => { k.extrude("plaster", [[0, 0], [L, 0], [L + 0.55, 10.2], [0.1, 10.9]], [], -0.3, 0.25, C.lavender, { b: 0.02, back: true }); if (fine) ledge(k, 0, L + 0.1, 0.28, -0.32); });
  await rest();
  const wall = (a: V2, b: V2, h: number, c: Rgb, o: { doors?: number[]; band?: boolean; posters?: number[]; open?: number } = {}) => place(k, a, b, (L) => {
    const holes = (o.doors ?? []).map((x) => [x * L - 0.55, x * L + 0.55, 0, 2.2] as Hole); const from = o.open === undefined ? L : L - o.open, slot: Hole[] = from < L ? [[Math.max(0, from), L, MOUTH.low, Math.min(h, MOUTH.high)]] : []; clad(k, 0, L, 0, h, c, { holes: fine ? [...holes, ...slot] : slot }); if (h > MOUTH.high || from > 0) k.box("paint", 0, h > MOUTH.high ? L : from, h - 0.22, h + 0.06, -0.3, 0.16, C.white, { b: 0.015, skip: "lr" });
    if (from < L) { const x = Math.max(0, from); k.quad("paint", [x, MOUTH.low, 0], [L, MOUTH.low, 0], [L, MOUTH.low, -0.5], [x, MOUTH.low, -0.5], dim(c, 0.8)); k.box("paint", x, L, MOUTH.high, MOUTH.high + 0.26, -0.44, 0.12, dim(c, 0.92), { b: 0.02, skip: "b" }); if (x) { k.box("paint", x - 0.16, x, MOUTH.low, 8.66, -0.5, 0.12, dim(c, 0.92), { b: 0.02, skip: "b" }); k.box("plaster", x, L, MOUTH.high + 0.2, 8.6, -0.3, 0, c, { b: 0.01, skip: "b" }); k.box("paint", x - 0.16, L, 8.38, 8.66, -0.3, 0.16, C.white, { b: 0.015 }); } } if (o.band) k.box("paint", 0, L, 3.3, 3.72, 0, 0.08, C.teal, { b: 0.012, skip: "blr" }); if (!fine) return;
    k.box("paint", 0, L, 0, 0.18, 0, 0.04, dim(C.slate, 1.2), { b: 0.008, skip: "bdlr" });
    for (const h of holes) { reveal(k, h, 0.1, C.white, "paint", false); k.box("paint", h[0], h[1], 0.02, 2.2, -0.16, -0.1, C.mid, { b: 0.01, skip: "b" }); k.box("iron", h[1] - 0.2, h[1] - 0.12, 0.9, 1.2, -0.1, -0.05, C.silver, { b: 0.01 }); frame(k, h, 0.07, 0.035, C.white, { foot: false }); }
    (o.posters ?? []).forEach((x, i) => poster(k, x * L, 0.95, 1.1, 2 + ((i + Math.round(a[0])) % 2), 0, C.white));
  });
  wall(E1, E2, 7.2, C.white, { band: true, posters: [0.5] }); await rest(); wall(E2, E3, 7.2, C.white, { band: true, doors: [0.35, 0.7] }); await rest(); wall(E3, E4, 6.6, C.white, { band: true }); await rest(); wall(E4, E5, 6.6, C.white, { band: true, posters: [0.5] }); await rest(); wall(E5, E6, 6.6, C.white, { band: true, doors: [0.5] }); await rest(); wall(E6, E7, 6.6, C.white, { band: true }); await rest(); wall(E7, E8, 6.6, C.white, { band: true, posters: [0.24, 0.5], doors: [0.78] }); await rest(); wall(E8, E9, 6.6, C.white, { band: true, posters: [0.35, 0.7] });
  await rest();
  const N: V2[] = [[156.04, -213.4], [151.92, -213.48], [135.45, -228.01], [129.53, -227.15]], B: V2[] = [[128.74, -229.62], [119.06, -229.52], [92.83, -229.78], [93.89, -216.03], [73.96, -194.73], [73.97, -193.47]];
  if (fine) { service(k, B[1], B[2], 8.4); service(k, B[0], B[1], 8.4); }
  await rest();
  wall(N[0], N[1], 7, C.warm); await rest(); wall(N[1], N[2], 7, C.white, { band: true, doors: [0.3, 0.62], posters: [0.45], open: 2.9 }); await rest(); wall(N[2], N[3], 8.6, C.warm, { open: 99 }); await rest(); mouth(k, N[3], B[0], C.warm, 8.6, true);
  await rest();
  bore(k, [{ l: [137.62, -226.09], r: [137.62, -226.09], open: true }, { l: [136.4, -226.55], r: N[2], open: true }, { l: [132.5, -226.3], r: lerp(N[2], N[3], 0.5), open: true }, { l: [129.3, -226.05], r: N[3], open: true }, { l: [128.34, -226.0], r: [128.34, -229.49] }], 13, 77.8, [lip([73.97, -193.47], [75.72, -190.7], 78)], fine); await rest(); wall(B[0], B[1], 8.6, SAGE, { doors: [0.5] }); await rest(); wall(B[1], B[2], 8.6, SAGE, { doors: [0.2] }); await rest(); wall(B[2], B[3], 8.6, C.warm); await rest(); wall(B[3], B[4], 8.6, C.warm); await rest(); wall(B[4], B[5], 8.6, C.warm);
  await rest();
  if (fine) for (const [a, b, n] of [[N[1], N[2], 5], [B[3], B[4], 7]] as [V2, V2, number][]) place(k, a, b, (L) => { for (let i = 1; i < n; i++) { const x = (L * i) / n; k.box("plaster", x - 0.16, x + 0.16, 0.18, a === N[1] ? 6.8 : 8.4, 0, 0.13, C.white, { b: 0.015, skip: "b" }); if (i % 3 === 1) k.tube("iron", [[x + 0.4, 0.1, 0.1], [x + 0.4, 6.7, 0.1]], 0.05, 6, C.warm); } });
  await rest();
  if (fine) { solid(k, Array.from({ length: 9 }, (_, i) => [K2[0] + 0.7 + Math.cos((i * Math.PI) / 4) * 0.5, K2[1] + 0.16 + Math.sin((i * Math.PI) / 4) * 0.5] as V2)); solid(k, [[73.96, -194.73], [73.97, -193.47], ...BLADE.filter((_, i) => i % 4 === 0), K1, K2, K3]); solid(k, FRONT.filter((_, i) => i % 2 === 0)); solid(k, [E0, E1, E2, E3, E4, E5, E6, E7, E8, E9]); solid(k, [...N, ...B]); }
  await rest();
  k.bake();

  await rest();
  const roof = [...B.slice().reverse(), ...N.slice().reverse(), E9, E8, E7, E6, E3, E2, E1, ...FRONT.slice().reverse(), K3, [91.0, -181.2], K1, [82.7, -186], [81.0, -188.6]] as V2[];
  await rest();
  slab(k, "plaster", roof, 8.35, mix(C.warm, C.slate, 0.35)); await rest(); if (fine) { slab(k, "plaster", [...FRONT, [128, -200], [104, -200]] as V2[], TOP - 0.05, mix(C.warm, C.slate, 0.3)); place(k, [131, -199.6], [101, -199.6], (L) => k.quad("plaster", [0, 8.3, 0], [L, 8.3, 0], [L, TOP, 0], [0, TOP, 0], C.warm)); k.lathe("plaster", 117.5, 8.3, -210.7, [[15.2, 0], [15.2, 2.6], [15.6, 2.7], [15.6, 3.1], [0, 3.6]], 40, C.white); for (const [x, z, s] of [[99, -206, 1.6], [138, -214, 1.3], [88, -204, 1.2], [140, -201, 1.4], [106, -192, 1.1]]) k.box("paint", x - s, x + s, 8.35, 8.35 + s, z - s * 0.7, z + s * 0.7, C.steel, { b: 0.03, skip: "d" }); }
  await rest();
  k.bake();
};
