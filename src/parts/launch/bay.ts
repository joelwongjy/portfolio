import * as T from "three";

import { add, M, type Kit, type Q } from "./kit";
import type { V } from "./path";
import { DESK, EDGE, HIGH, LEG, LOW, RAMP, rampAt, ROOM, SHIFT, ROWS, STAIR, WALK } from "./plan";
import { BOX, row } from "./print";
import { inset } from "./queue";
import { shades, ship } from "./ship";

const { x0, x1, z0, z1, eave, top } = ROOM, WHITE = { c: "#b3b2bb", rough: 0.4, mode: M.panel }, PALE = { c: "#c2c1c9", rough: 0.34 }, DARK = { c: "#121318", rough: 0.7 }, STEEL = { c: "#a6a9b2", rough: 0.24, mode: M.rail }, BRUSH = { c: "#8f929b", rough: 0.3, mode: M.brushed }, GREY = { c: "#5d606a", rough: 0.4 };
const PIT = -1.35, NORTH = z0 + 3.4, SOUTH = z1 - 3.4, mid = (z0 + z1) / 2;
export const POSTS = [3.75, 2.65, 1.55, 0.13, -1.3, -2.4, -3.5];

const louvre = (k: Kit, c: [V, V, V, V], eye: V, tone = "#0d2cff", glow = 1.7) => {
  k.use({ c: "#0a0c12", rough: 0.6 }); k.quad(...c, { eye }); const n = (p: V): V => { const d = [eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]], l = Math.hypot(...d); return add(p, d as V, 0.05 / l); }, w = Math.hypot(...[0, 1, 2].map((i) => c[1][i] - c[0][i])), h = Math.hypot(...[0, 1, 2].map((i) => c[3][i] - c[0][i]));
  k.use({ c: tone, mode: M.louvre, glow }); k.quad(n(c[0]), n(c[1]), n(c[2]), n(c[3]), { eye, uv: [[0, 0], [w, 0], [w, h], [0, h]], cell: 4 });
  k.use({ c: "#3b3e48", rough: 0.4 }); const m = Math.round(w / 1.3); for (let i = 0; i <= m; i++) { const t = i / m, a = c[0].map((v, j) => v + (c[1][j] - v) * t) as V, b = c[3].map((v, j) => v + (c[2][j] - v) * t) as V; k.bar(n(a), n(b), 0.07, 0.1); }
};
const clip = (k: Kit, p: V, way: V) => { k.use(DARK); k.bar(add(p, way, -0.22), add(p, way, 0.22), 0.2, 0.09); };

const shell = (k: Kit) => {
  const eye: V = [0, 4, mid], n = 5, at = (i: number) => x0 + ((x1 - x0) * i) / n;
  const hole = (z: number, x: number, a: number, b: number, y0: number, y1: number, lo: number, hi: number, c: number, d: number) => { const q = (p: Q, r: Q) => k.quad([x, p[1], p[0]], [x, p[1], r[0]], [x, r[1], r[0]], [x, r[1], p[0]], { eye }); void z; if (a > c) q([c, lo], [a, hi]); if (b < d) q([b, lo], [d, hi]); if (y0 > lo) q([a, lo], [b, y0]); if (y1 < hi) q([a, y1], [b, hi]); };
  for (const x of [x0, x1]) {
    k.use(WHITE);
    if (x === x0) { hole(0, x, 27.05, 33.4, PIT, 2.35, PIT, eave, z0, 33.9); hole(0, x, STAIR.z0, STAIR.z1, 0, 4.9, PIT, eave, 33.9, z1); k.plate([[x + 0.01, 2.36, 33.42], [x + 0.01, 2.36, 32.1], [x + 0.01, -0.9, 33.42]], eye); k.use({ c: "#2a2c34", rough: 0.4 }); for (const [a, b] of [[[27.05, PIT], [27.05, 2.35]], [[27.05, 2.35], [32.1, 2.35]], [[32.1, 2.35], [33.4, -0.9]]] as [Q, Q][]) k.bar([x + 0.06, a[1], a[0]], [x + 0.06, b[1], b[0]], 0.16, 0.2); } else { k.quad([x, 0, 22.75], [x, 0, 29.75], [x, eave, 29.75], [x, eave, 22.75], { eye }); k.quad([x, HIGH + 2.75, z0], [x, HIGH + 2.75, 22.75], [x, eave, 22.75], [x, eave, z0], { eye }); k.quad([x, 0, z0], [x, 0, 22.75], [x, HIGH, 22.75], [x, HIGH, z0], { eye }); k.quad([x, 2.9, 29.75], [x, 2.9, 32.6], [x, eave, 32.6], [x, eave, 29.75], { eye }); k.quad([x, PIT, 32.6], [x, PIT, z1], [x, eave, z1], [x, eave, 32.6], { eye }); k.quad([x, PIT, 29.75], [x, PIT, z0], [x, 0, z0], [x, 0, 29.75], { eye }); }
    k.quad([x, eave, z0], [x, eave, z1], [x, top, SOUTH], [x, top, NORTH], { eye });
    const e = x === x0 ? 0.02 : -0.02, X = x + e;
    for (const s of [-1, 1]) {
      const c = mid + s * 4.4, tri: V[] = [[X, eave + 0.55, c - s * 2.3], [X, eave + 0.55, c + s * 2.1], [X, top - 0.75, c - s * 0.5]]; k.use(PALE); const r = tri.map((p): V => [x + e * 2.4, p[1] + (p[1] > 7 ? 0.42 : -0.24), p[2] + (p[2] - (c - s * 0.2)) * 0.2]); k.plate(r, eye); k.use({ c: "#020206", rough: 0.3, mode: M.void, glow: 1.5 }); k.plate(tri.map((p): V => [x + e * 3.4, p[1], p[2]]), eye, tri.map((p): Q => [p[2] * 2.2, p[1] * 2.2]));
      k.use(PALE); for (let i = 1; i < 4; i++) { const t = i / 4, a = tri[0].map((v, j) => v + (tri[1][j] - v) * t) as V, b = tri[2]; k.bar([x + e * 4, a[1], a[2]], [x + e * 4, a[1] + (b[1] - a[1]) * Math.min(1, 0.92), a[2] + (b[2] - a[2]) * 0.3], 0.07, 0.04); }
      clip(k, [x + e * 5, eave + 0.2, c - s * 3], [0, 0.7, 0.7]); clip(k, [x + e * 5, top - 0.5, c + s * 1.4], [0, 0.2, 0.98]);
    }
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)], g = 0.24, m = (a + b) / 2;
    k.use(WHITE); k.quad([a, HIGH - 0.1, z0], [b, HIGH - 0.1, z0], [b, eave, z0], [a, eave, z0], { eye }); k.quad([a, PIT, z1], [b, PIT, z1], [b, eave, z1], [a, eave, z1], { eye });
    for (const [y, z] of [[z0, NORTH], [z1, SOUTH]]) {
      const s = z > y ? 1 : -1, p = (x: number, t: number): V => [x, eave + (top - eave) * t, y + (z - y) * t];
      k.use(WHITE); k.quad(p(a, 0), p(b, 0), p(b, 1), p(a, 1), { eye });
      louvre(k, [p(a + g + 0.2, 0.2), p(b - g - 0.2, 0.2), p(b - g - 0.45, 0.86), p(a + g + 0.45, 0.86)], eye); void s;
      k.use(BRUSH); k.bar(p(a, 0.02), p(a, 0.98), 0.3, 0.26, [1, 0, 0]);
      for (let q = 0; q < 5; q++) { const c = p(a + g + 0.5 + q * ((b - a - 1.5) / 4), 0.075), l: V = [c[0], c[1] - 0.05, c[2] + s * 0.1]; k.use(DARK); k.box(l[0] - 0.07, l[0] + 0.07, l[1] - 0.05, l[1] + 0.05, l[2] - 0.06, l[2] + 0.06); k.use({ c: q % 2 ? "#ff5a24" : "#ff9a3c", glow: 4 }); k.box(l[0] - 0.045, l[0] + 0.045, l[1] - 0.075, l[1] - 0.052, l[2] - 0.04, l[2] + 0.04); }
      clip(k, [a + 0.5, eave - 0.05, y + s * 0.08], [1, 0, 0]); clip(k, [b - 0.5, eave - 0.05, y + s * 0.08], [1, 0, 0]);
    }
    k.use({ ...WHITE, c: "#8c8b95" }); k.quad([a, top, NORTH], [b, top, NORTH], [b, top, SOUTH], [a, top, SOUTH], { eye });
    for (const s of [-1, 1]) louvre(k, [[a + g, top - 0.02, mid + s * 2], [b - g, top - 0.02, mid + s * 2], [b - g, top - 0.02, mid + s * 4.4], [a + g, top - 0.02, mid + s * 4.4]], eye, "#1030ff", 1.35);
    inset(k, [[a + 0.45, 2.75, z1], [b - 0.45, 2.75, z1], [b - 0.95, eave - 0.45, z1], [a + 0.95, eave - 0.45, z1]], eye, 0.06, PALE, 0.3); inset(k, [[a + 0.35, 0.3, z1], [m - 0.12, 0.3, z1], [m - 0.12, 2.45, z1], [a + 0.35, 2.45, z1]], eye, 0.05, { ...PALE, c: "#aeadb6" }, 0.24); inset(k, [[m + 0.12, 0.3, z1], [b - 0.35, 0.3, z1], [b - 0.35, 2.45, z1], [m + 0.12, 2.45, z1]], eye, 0.05, { ...PALE, c: "#aeadb6" }, 0.24);
    for (const e of [-1, 1]) {
      const c = m + e * 1.28, y = HIGH + 1.52, R = 1.18, oct: V[] = Array.from({ length: 8 }, (_, j) => { const g = (j + 0.5) * Math.PI / 4; return [c + Math.sin(g) * R * 1.02, y + Math.cos(g) * R, z0 + 0.02]; });
      k.use(DARK); k.plate(oct, eye); k.use(PALE); k.plate(oct.map((p): V => [c + (p[0] - c) * 0.95, y + (p[1] - y) * 0.95, z0 + 0.06]), eye);
      k.put(c, y, z0 + 0.06, 0, () => { k.use({ c: "#d6d4dc", rough: 0.3 }); k.turn([[0.98, 0], [0.96, 0.07], [0.86, 0.08], [0.83, 0.02]], [0, 0, 0], 28); k.use({ c: "#2a1830", rough: 0.16, mode: M.dome }); k.turn(Array.from({ length: 9 }, (_, j): Q => { const g = (j / 8) * Math.PI / 2; return [Math.max(0.001, Math.cos(g) * 0.82), 0.03 + Math.sin(g) * 0.46]; }), [0, 0, 0], 28); }, Math.PI / 2);
    }
  }
};

const rail = (k: Kit, line: V[], solid: boolean | "amber" = true) => {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / 1.5)), p = (t: number, y: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t];
    for (let j = 0; j <= n; j++) { k.use(STEEL); k.pipe([p(j / n, 0), p(j / n, 1.04)], 0.027, 8); }
    k.use({ c: "#c3c5cc", rough: 0.2, mode: M.rail }); k.pipe([p(0, 1.06), p(1, 1.06)], 0.034, 10);
    if (solid) { for (let j = 0; j < n; j++) { k.use(solid === "amber" ? { c: "#ff6400", rough: 0.4, glow: 0.42 } : { c: "#b7a9ac", rough: 0.35, glow: 0.05 }); k.bar(p((j + 0.05) / n, 0.5), p((j + 0.95) / n, 0.5), 0.03, 0.74); } k.use({ c: "#4b74ff", glow: 1.8 }); k.bar(p(0, 0.93), p(1, 0.93), 0.035, 0.022); } else { k.use(STEEL); for (const y of [0.3, 0.62]) k.pipe([p(0, y), p(1, y)], 0.016, 6); }
  }
};

const post = (k: Kit, x: number, z: number, lit = "#6f97ff") => { k.use({ ...BRUSH, c: "#989ba5" }); k.box(x - 0.07, x + 0.07, 0, 0.86, z - 0.16, z + 0.16); k.box(x - 0.085, x + 0.085, 0.86, 0.9, z - 0.18, z + 0.18); k.use({ c: lit, glow: 2.4 }); k.quad([x - 0.06, 0.93, z - 0.14], [x + 0.06, 0.93, z - 0.14], [x + 0.06, 1.0, z + 0.14], [x - 0.06, 1.0, z + 0.14], { eye: [x, 9, z] }); k.use({ c: "#c9ccd6", rough: 0.2 }); k.quad([x - 0.075, 0.9, z + 0.17], [x + 0.075, 0.9, z + 0.17], [x + 0.075, 1.0, z + 0.17], [x - 0.075, 1.0, z + 0.17], { eye: [x, 1, z + 9] }); };

const YARD = -5.4;
const wedge = (k: Kit) => {
  const [a, b, f, r, h] = [x0 + 0.5, -8.8, 32.5, 33.75, 1.85], eye: V = [-10, 4, 28], slab = (p: number, q: number, y0: number, y1: number): [V, V, V, V] => { const z = (y: number) => f + ((r - f) * y) / h; return [[p, y0, z(y0)], [q, y0, z(y0)], [q, y1, z(y1)], [p, y1, z(y1)]]; };
  k.use({ ...WHITE, c: "#c6c0c6" }); k.quad(...slab(a - 0.2, b + 0.2, 0, h), { eye }); k.quad([a - 0.2, h, r], [b + 0.2, h, r], [b + 0.2, h, r + 0.6], [a - 0.2, h, r + 0.6], { eye }); for (const [x, e] of [[a - 0.2, -1], [b + 0.2, 1]]) k.plate([[x, 0, f], [x, h, r], [x, h, r + 0.6], [x, 0, r + 0.6]], [x + e, 1, r]); k.quad([a - 0.2, 0, r + 0.6], [b + 0.2, 0, r + 0.6], [b + 0.2, h, r + 0.6], [a - 0.2, h, r + 0.6], { eye: [-10, 1, 40] });
  const n = 3, w = (b - a) / n; for (let i = 0; i < n; i++) { const s = slab(a + i * w + 0.08, a + (i + 1) * w - 0.08, 0.2, h - 0.2).map((p): V => [p[0], p[1] + 0.02, p[2] - 0.03]) as [V, V, V, V]; k.use({ c: "#ff6200", rough: 0.35, glow: 0.62 }); k.quad(...s, { eye }); }
  k.lamp([-10.6, 1.6, 31.9], [1.1, 0.22, 0.03], 1.5);
};
const platforms = (k: Kit) => {
  const wood = { c: "#262932", rough: 0.4, mode: M.floor }, eye: V = [0, 4, mid], E = EDGE;
  k.use(wood); k.floor([[YARD, RAMP.z1], [x1, RAMP.z1], [x1, E.load], [YARD, E.load]], 0); k.floor([[x0, RAMP.z1], [YARD, RAMP.z1], [YARD, 27], [x0, 27]], 0); k.floor([[RAMP.x1, WALK.z1], [x1, WALK.z1], [x1, RAMP.z1], [RAMP.x1, RAMP.z1]], 0);
  k.floor([[x0, E.exit], [x1, E.exit], [x1, STAIR.z0], [x0, STAIR.z0]], 0); k.floor([[STAIR.x1, STAIR.z0], [x1, STAIR.z0], [x1, z1], [STAIR.x1, z1]], 0); k.floor([[x0, STAIR.z1], [STAIR.x1, STAIR.z1], [STAIR.x1, z1], [x0, z1]], 0);
  k.floor([[LEG.to, z0], [x1, z0], [x1, WALK.z1], [LEG.to, WALK.z1]], HIGH); k.floor([[WALK.x0, z0], [x1 + 0.9, z0], [x1 + 0.9, WALK.z1], [WALK.x0, WALK.z1]], HIGH); k.floor([[WALK.x0, WALK.z1], [RAMP.x0, WALK.z1], [RAMP.x0, RAMP.z1], [WALK.x0, RAMP.z1]], HIGH); k.floor([[RAMP.x0, RAMP.z0], [RAMP.x1, RAMP.z0], [RAMP.x1, RAMP.z1], [RAMP.x0, RAMP.z1]], (x) => rampAt(x) + 0.004);
  k.use({ c: "#15161b", rough: 0.6, mode: M.floor }); k.floor([[x0, 27], [YARD, 27], [YARD, E.load], [x0, E.load]], PIT); k.use({ c: "#2b2830", rough: 0.6, mode: M.panel }); k.quad([x0, PIT, 27], [YARD, PIT, 27], [YARD, 0, 27], [x0, 0, 27], { eye: [-9, 0, 31] }); k.quad([YARD, PIT, 27], [YARD, PIT, E.load], [YARD, 0, E.load], [YARD, 0, 27], { eye: [-12, 0, 28] });
  k.use({ c: "#5c6f8c", rough: 0.35, mode: M.rail }); for (const z of [27.6, 28.6]) k.pipe([[x0, -0.47, z], [YARD + 0.1, -0.47, z]], 0.055, 6); for (let x = x0 + 0.3; x < YARD; x += 0.75) { k.box(x - 0.1, x + 0.1, -0.62, -0.52, 27.55, 28.65); k.box(x - 0.06, x + 0.06, PIT, -0.62, 28.02, 28.18); }
  k.use({ c: "#07080b", rough: 0.9 }); k.floor([[x0, E.load], [x1, E.load], [x1, E.exit], [x0, E.exit]], PIT); for (const [z, from] of [[E.load, YARD], [E.exit, x0]]) k.quad([from, PIT, z], [x1, PIT, z], [x1, 0, z], [from, 0, z], { eye: [0, -0.5, 31] });
  for (const [z, s, x0] of [[E.load, -1, YARD], [E.exit, 1, ROOM.x0]]) { k.use({ c: "#c9a24a", rough: 0.5 }); k.box(x0, x1, -0.05, 0.012, Math.min(z, z + s * 0.12), Math.max(z, z + s * 0.12)); k.use({ c: "#ff9a4a", glow: 1.5 }); k.box(x0, x1, -0.12, -0.08, Math.min(z, z - s * 0.012), Math.max(z, z - s * 0.012)); }
  const skirt = (a: V, b: V, y0: number, y1: number, e: V) => k.quad([a[0], 0, a[2]], [b[0], 0, b[2]], [b[0], y1, b[2]], [a[0], y0, a[2]], { eye: e });
  k.use({ ...WHITE, c: "#a9a8b2" }); skirt([RAMP.x0, 0, RAMP.z1 + 0.02], [RAMP.x1, 0, RAMP.z1 + 0.02], HIGH, 0, eye); skirt([WALK.x0, 0, RAMP.z1 + 0.02], [RAMP.x0, 0, RAMP.z1 + 0.02], HIGH, HIGH, eye); skirt([RAMP.x0, 0, WALK.z1 + 0.02], [x1, 0, WALK.z1 + 0.02], HIGH, HIGH, eye); skirt([WALK.x0, 0, z0], [WALK.x0, 0, RAMP.z1], HIGH, HIGH, [-20, 2, 24]); 
  k.quad([x0, 0, z0], [x0, 0, RAMP.z1], [x0, HIGH, RAMP.z1], [x0, HIGH, z0], { eye }); k.quad([x0, 0, z0], [WALK.x0, 0, z0], [WALK.x0, HIGH, z0], [x0, HIGH, z0], { eye }); k.use(wood); k.floor([[x0, z0], [WALK.x0, z0], [WALK.x0, RAMP.z1], [x0, RAMP.z1]], 0);
  rail(k, [[LEG.wide - 2.6, HIGH, WALK.z1 + 0.04], [RAMP.x0, HIGH, WALK.z1 + 0.04]]); rail(k, [[RAMP.x0, HIGH, RAMP.z1 + 0.02], [WALK.x0, HIGH, RAMP.z1 + 0.02], [WALK.x0, HIGH, z0]]); rail(k, [[RAMP.x0, HIGH, RAMP.z1 + 0.02], [RAMP.x1, 0, RAMP.z1 + 0.02]]);
  const rim = E.load - 0.62; rail(k, [[x0, 0, 26.9], [YARD + 0.1, 0, 26.9], [YARD + 0.1, 0, rim], [POSTS[6], 0, rim]], true); wedge(k); rail(k, [[POSTS[0], 0, rim], [x1, 0, rim]], true); rail(k, [[-8.4, 0, E.exit + 0.2], [POSTS[6] - 0.5, 0, E.exit + 0.2]], "amber"); rail(k, [[POSTS[0] + 0.5, 0, E.exit + 0.2], [x1, 0, E.exit + 0.2]], false); rail(k, [[STAIR.x1, 0, STAIR.z0 - 0.04], [STAIR.x0, 0, STAIR.z0 - 0.04]], true);
  POSTS.forEach((x) => post(k, x, rim + 0.1)); for (let i = 0; i < 6; i++) { k.use({ c: "#fff", mode: M.print, glow: 0.5 }); k.card([ROWS[i], 0.012, rim - 0.85], [-1, 0, 0], [0, 0, 1], 0.52, 0.52, row(i)); for (const z of [rim - 0.35, rim - 1.6]) { k.use({ c: "#5b79d8", glow: 0.7 }); k.box(ROWS[i] - 0.3, ROWS[i] + 0.3, 0.002, 0.01, z, z + 0.03); } }
  for (const x of [POSTS[0] + 0.62, POSTS[6] - 0.62]) for (const z of [26.4, 27.7]) { k.use(STEEL); k.turn([[0.17, 0], [0.17, 0.02], [0.03, 0.05], [0.027, 0.95], [0.04, 0.96], [0.04, 1.02], [0.001, 1.03]], [x, 0, z], 14); }
  for (const [x, z, t] of [[x0 + 0.16, 27.6, 1], [x1 - 0.16, 26.2, -1]]) { k.use({ c: "#17181d", rough: 0.5 }); k.box(Math.min(x, x - t * 0.13), Math.max(x, x - t * 0.13), 1.5, 2.7, z - 0.98, z + 0.98); k.use({ c: "#fff", mode: M.screen, glow: 1.5 }); k.card([x + t * 0.012, 2.1, z], [0, 0, -t], [0, 1, 0], 1.72, 1.04, t > 0 ? BOX.next : BOX.chart); }
  k.use({ c: "#fff", mode: M.print, glow: 1.6 }); k.card([STAIR.x1 - 1.2, 2.55, STAIR.z0 + 0.0], [1, 0, 0], [0, 1, 0], 0.72, 0.29, BOX.exit); k.card([STAIR.x1 - 1.2, 2.55, STAIR.z0 - 0.02], [-1, 0, 0], [0, 1, 0], 0.72, 0.29, BOX.exit); k.use(DARK); k.pipe([[STAIR.x1 - 1.2, 2.7, STAIR.z0 - 0.01], [STAIR.x1 - 1.2, eave, STAIR.z0 - 0.01]], 0.015, 6);
};

const portals = (k: Kit) => {
  for (const [x, s, lo, hi, tone] of [[x1, -1, 29.75, 32.6, "#3f6bff"]] as [number, number, number, number, string][]) {
    const h = s < 0 ? 2.9 : 2.55, a: Q[] = [[lo - 0.5, 0], [lo - 0.75, h * 0.6], [lo + 0.15, h + 0.75], [hi - 0.15, h + 0.75], [hi + 0.75, h * 0.6], [hi + 0.5, 0]], b: Q[] = [[lo, -0.4], [lo, h * 0.62], [lo + 0.5, h], [hi - 0.5, h], [hi, h * 0.62], [hi, -0.4]], p = (q: Q, d: number): V => [x + s * d, q[1], q[0]], eye: V = [0, 1.4, 31];
    for (let i = 0; i < 5; i++) { k.use({ ...BRUSH, c: "#a3a5ae" }); k.quad(p(a[i], 0.32), p(a[i + 1], 0.32), p(b[i + 1], 0.12), p(b[i], 0.12), { eye }); k.quad(p(a[i], 0), p(a[i + 1], 0), p(a[i + 1], 0.32), p(a[i], 0.32), { eye: add(eye, [0, 12, i < 2 ? -40 : i > 2 ? 40 : 0]) }); k.use({ c: tone, glow: 3 }); const m = (t: number, j: number): Q => [a[j][0] + (b[j][0] - a[j][0]) * t, a[j][1] + (b[j][1] - a[j][1]) * t], d = (t: number) => 0.33 - 0.2 * t; k.quad(p(m(0.42, i), d(0.42)), p(m(0.42, i + 1), d(0.42)), p(m(0.6, i + 1), d(0.6)), p(m(0.6, i), d(0.6)), { eye }); }
    k.lamp([x + s * 1.1, 1.9, 31.1], s < 0 ? [0.2, 0.32, 1.3] : [1.2, 0.32, 0.12], 1.6);
  }
};

const dressing = (k: Kit) => {
  k.block([WALK.x0, HIGH - 0.25, z0], [x1, HIGH - 0.02, WALK.z1]);
  const blue: V = [0.035, 0.06, 0.4], violet: V = [0.62, 0.1, 0.34];
  for (const x of [-9.5, -3.2, 3.2, 9.5]) { k.lamp([x, 6.6, z0 + 2.6], blue, 4.2); k.lamp([x, 6.6, z1 - 2.6], blue, 4.2); }
  k.lamp([-4.2, 6.6, 27.2], violet, 3.8).lamp([4.4, 6.6, 34], violet, 3.6).lamp([0.8, 6.8, 26.6], [0.6, 0.32, 0.7], 2.8).lamp([-9, 5, 23.5], [1.2, 0.3, 0.55], 2.8).lamp([8.6, 5, 23.5], [0.9, 0.22, 0.55], 2.6);
  k.lamp([-7.8, 1.2, 33.4], [1.2, 0.4, 0.1], 1.7).lamp([9.4, 4.6, 27.2], [0.5, 0.42, 0.42], 2.1).lamp([-7.6, 3.6, 27.6], [0.34, 0.3, 0.42], 2.1).lamp([1, 3.3, 28], [0.4, 0.36, 0.42], 1.8).lamp([-10.8, 4.6, 22.6], [0.95, 0.3, 0.12], 1.5).lamp([2, HIGH + 2.6, z0 + 0.5], [0.3, 0.2, 0.55], 1.8).lamp([-10.6, 2.2, 35.4], [0.4, 0.5, 0.5], 1.3);
  k.lamp([12.2, 5.6, 27.4], [0.55, 0.14, 0.62], 2.4).lamp([12.4, 5.4, 34.4], [0.12, 0.2, 0.95], 2.4).lamp([12.6, 1.2, 28], [0.2, 0.3, 1.1], 1.5).lamp([-12, 5.6, 28.4], [0.8, 0.22, 0.2], 2.2);
  void DESK;
};
export const bay = [shell, platforms, portals, ship, shades, dressing].map((draw) => (k: Kit) => void k.put(0, LOW, SHIFT, 0, () => draw(k)));
