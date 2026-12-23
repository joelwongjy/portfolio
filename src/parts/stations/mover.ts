import type { P } from "../../core/plan";
import type { Look, Soup, V } from "../moat/kit";
import { STAGE } from "../track/plan";
import { C, pipe, PLAIN, Run, stops } from "./kit";
import { FLOOR, GLOW, METAL, RUBBER, STEEL, WET } from "./mats";
import { climb, COLUMNS, CORE, EDGE_OUT, HALL, MOVER_DESK, PITCH, RIM, WALK } from "./plan";
import { plate } from "./print";

const [CX, CZ] = STAGE, TAU = Math.PI * 2;
const put = (x: number, y: number, z: number): V => [CX + x, y, CZ + z];
const [Z0, Z1] = WALK.side, MID = (WALK.down[1] + WALK.up[0]) / 2;
const TERRAZZO: Look = { c: "#6b6d6b", kind: FLOOR, rough: 0.5, vary: 0.05 };
export const inNotch = (x: number, z: number) => z > Z0 && z < Z1 && x > 0 && x < WALK.top;

const hall = (k: Soup) => {
  const rs = [4.6, 5.2, 5.9, 6.6, RIM - 0.04], n = 72, quad = (r0: number, r1: number, a0: number, a1: number) => {
    const m = 5; let poly: P[] = [];
    for (let i = 0; i <= m; i++) poly.push([Math.sin(a0 + ((a1 - a0) * i) / m) * r1, Math.cos(a0 + ((a1 - a0) * i) / m) * r1]);
    for (let i = m; i >= 0; i--) poly.push([Math.sin(a0 + ((a1 - a0) * i) / m) * r0, Math.cos(a0 + ((a1 - a0) * i) / m) * r0]);
    return poly;
  };
  const clip = (poly: P[], axis: 0 | 1, value: number, side: number) => { const out: P[] = []; poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], s = (a[axis] - value) * side, t = (b[axis] - value) * side; if (s >= 0) out.push(a); if (s * t < 0) { const q = s / (s - t); out.push([a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]); } }); return out; };
  const lay = (poly: P[]) => { if (poly.length < 3) return; const tris: number[] = []; for (let i = 2; i < poly.length; i++) tris.push(0, i - 1, i); k.mesh(poly.map(([x, z]) => put(x, HALL, z)), poly.map(() => PLAIN), tris); };
  for (let i = 0; i < n / 3; i++) for (let j = 0; j < rs.length - 1; j++) {
    const g = 0.004, poly = quad(rs[j] + g, rs[j + 1] - g, (i / 24) * TAU + g / rs[j], ((i + 1) / 24) * TAU - g / rs[j]);
    k.paint(TERRAZZO);
    if (!poly.some(([x, z]) => x > 0 && x < WALK.top + 0.4 && z > Z0 - 0.4 && z < Z1 + 0.4)) { lay(poly); continue; }
    lay(clip(poly, 0, WALK.top, 1));
    const low = clip(poly, 0, WALK.top, -1);
    lay(clip(low, 1, Z0, -1)); lay(clip(low, 1, Z1, 1));
  }
  const around = stops(0, 1, 1 / 72);
  k.paint({ c: "#9a8a5e", kind: STEEL, rough: 0.45, vary: 0 }).sheet(around, [0, 1], (u, v) => put(Math.sin(u * TAU) * (RIM - 0.05 + v * 0.045), HALL + 0.003, Math.cos(u * TAU) * (RIM - 0.05 + v * 0.045)), { uv: () => PLAIN, flip: true });
  k.paint({ c: C.dark, kind: METAL, vary: 0 }).sheet(around, [0, 1], (u, v) => put(Math.sin(u * TAU) * (RIM - 0.005), HALL - 0.2 * v, Math.cos(u * TAU) * (RIM - 0.005)), { uv: () => PLAIN });
};

export const buildTable = (k: Soup) => {
  const n = 40, r0 = RIM + 0.012, r1 = EDGE_OUT, y = HALL, ring = (a: number, r: number, h: number): V => [Math.sin(a) * r, h, Math.cos(a) * r];
  for (let i = 0; i < n; i++) {
    const [a, b] = [(i / n) * TAU, ((i + 1) / n) * TAU];
    for (const [p, q] of [[r0 + 0.05, 8.4], [8.4, 9.5], [9.5, r1 - 0.13]]) { const g = 0.005; k.paint({ c: i % 2 ? "#575a59" : "#4f5352", kind: FLOOR, rough: 0.6, vary: 0.1 }).sheet([a + g / p, (a + b) / 2, b - g / p], [p + g, q - g], (t, r) => ring(t, r, y), { uv: () => PLAIN }); }
    for (const r of [7.62, 8.9, 10.2]) for (const t of [a + 0.012, b - 0.012]) k.paint({ c: "#8d9191", kind: STEEL, rough: 0.4, vary: 0.1 }).turn([[0.018, 0.004], [0, 0.006]], ring(t, r, y), 6);
  }
  const around = stops(0, 1, 1 / 120), hoop = (look: Look, a: [number, number], b: [number, number]) => k.paint(look).sheet(around, [0, 1], (u, v) => ring(u * TAU, v ? b[0] : a[0], v ? b[1] : a[1]), { uv: () => PLAIN });
  hoop({ c: "#8b8f90", kind: STEEL, rough: 0.4, vary: 0 }, [r0, y + 0.003], [r0 + 0.05, y + 0.003]);
  hoop({ c: "#c39c2e", kind: METAL, rough: 0.6, vary: 0 }, [r1 - 0.13, y + 0.002], [r1 - 0.035, y + 0.002]);
  hoop({ c: "#8b8f90", kind: STEEL, rough: 0.4, vary: 0 }, [r1 - 0.035, y + 0.004], [r1, y]);
  hoop({ c: "#2a2c2e", kind: RUBBER, vary: 0 }, [r1, y], [r1, y - 0.09]);
  hoop({ c: C.slate, kind: METAL, vary: 0 }, [r1 - 0.03, y - 0.09], [r1 - 0.03, y - 0.26]);
  k.paint({ c: "#1c1d20", kind: WET, vary: 0 }).sheet(around, [0, 1], (u, v) => ring(u * TAU, v ? r1 - 0.03 : r0, y - 0.03), { uv: () => PLAIN, flip: true });
  hoop({ c: C.dark, kind: METAL, vary: 0 }, [r0, y], [r0, y - 0.2]);
};

export const buildBelts = () => {
  const p: number[] = [], uv: number[] = [], way: number[] = [], ix: number[] = [], n = 24;
  for (const [z, dir] of [[WALK.down, -1], [WALK.up, 1]] as [P, number][]) for (let i = 0; i <= n; i++) {
    const x = WALK.foot + 0.1 + ((WALK.top - 0.2 - WALK.foot) * i) / n, b = p.length / 3;
    for (const e of z) { p.push(CX + x, climb(x) + 0.004, CZ + e); uv.push((x - WALK.foot) * Math.hypot(1, PITCH), e); way.push(dir); }
    if (i < n) ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  return { p, uv, way, ix };
};

const walkway = (k: Soup) => {
  const xs = [WALK.foot - 0.55, WALK.foot, ...stops(WALK.foot + 0.6, WALK.top - 0.6, 1.4), WALK.top, WALK.top + 0.5], y = (x: number) => climb(x), S = xs.map((_, i) => i);
  const walls = [[Z0, WALK.down[0]], [WALK.down[1], WALK.up[0]], [WALK.up[1], Z1]];
  for (const [a, b] of walls) {
    const m = (a + b) / 2, h = 0.86;
    for (const z of [a, b]) {
      const out = z === Z0 || z === Z1;
      k.paint({ c: out ? "#c9c4b4" : "#a9aeae", kind: out ? METAL : STEEL, rough: out ? 0.6 : 0.34, vary: 0 }).sheet(S, [0, 1], (i, v) => put(xs[i], v ? y(xs[i]) + h : Math.max(0, y(xs[i]) - (out ? 0.55 : 0.02)), z), { uv: () => PLAIN });
      if (out) { k.paint({ c: C.slate, kind: METAL, vary: 0 }); const e = z === Z0 ? -0.012 : 0.012; k.sheet(S, [0, 1], (i, v) => put(xs[i], y(xs[i]) + (v ? 0.06 : -0.1), z + e), { uv: () => PLAIN }); for (let i = 2; i < xs.length - 1; i++) k.bar(put(xs[i], y(xs[i]) + 0.06, z + e), put(xs[i], y(xs[i]) + h, z + e), 0.03, 0.02); }
    }
    k.paint({ c: "#9a9f9f", kind: STEEL, rough: 0.36, vary: 0 }).sheet(S, [0, 1], (i, v) => put(xs[i], y(xs[i]) + h, v ? b : a), { uv: () => PLAIN });
    for (const x of [xs[0], xs[xs.length - 1]]) k.sheet([0, 1], [0, 1], (u, v) => put(x, y(x) + v * h, a + (b - a) * u), { uv: () => PLAIN });
    const end = xs.length - 1, rail: V[] = [put(xs[0] + 0.1, 0.55, m), put(xs[0] - 0.08, 0.7, m), put(xs[0] - 0.02, 0.95, m), put(xs[0] + 0.25, 0.985, m), ...xs.slice(1, -1).map((x) => put(x, y(x) + 0.985, m)), put(xs[end] - 0.25, HALL + 0.985, m), put(xs[end] + 0.02, HALL + 0.95, m), put(xs[end] + 0.08, HALL + 0.7, m), put(xs[end] - 0.1, HALL + 0.55, m)];
    k.paint({ c: "#1a1a1c", kind: RUBBER, rough: 0.6, vary: 0 }); pipe(k, new Run(rail), 0, 0.043);
    k.paint({ c: "#5e6263", kind: STEEL, vary: 0 }).sheet(S.slice(1, -1), [0, 1], (i, v) => put(xs[i], y(xs[i]) + 0.95 - 0.09 * v, m), { uv: () => PLAIN });
  }
  for (const [a, b] of [WALK.down, WALK.up]) for (const [x0, x1, h] of [[WALK.foot - 0.55, WALK.foot + 0.12, 0.012], [WALK.top - 0.12, WALK.top + 0.02, HALL + 0.006]]) {
    k.paint({ c: "#8d9293", kind: STEEL, rough: 0.42, vary: 0 }).sheet([x0, x1], [a, b], (x, z) => put(x, h, z), { uv: () => PLAIN, flip: true });
    for (let i = 0; i < 12; i++) k.paint({ c: "#c0a040", kind: METAL, vary: 0.1 }).box(...put(x1 > 0 ? x0 - 0.03 : x1 + 0.03, h + 0.002, a + 0.05 + (i * (b - a - 0.1)) / 11), 0.07, 0.008, 0.045);
  }
  const lining = { c: "#8f9698", kind: METAL, rough: 0.6, vary: 0 }, side = stops(-8.6, -3.9, 0.94);
  for (const z of [Z0 - 0.02, Z1 + 0.02]) {
    k.paint(lining).sheet(side, [0, 1], (x, v) => put(x, v ? 4.95 : 0, z), { uv: () => PLAIN });
    for (const x of side.slice(1)) k.paint({ c: "#6e7577", kind: METAL, vary: 0 }).bar(put(x, y(x) + 0.9, z), put(x, 4.9, z), 0.03, 0.02);
  }
  k.paint({ c: "#767d80", kind: METAL, vary: 0 }).sheet([-8.6, -6.3, -4.5], [Z0 - 0.03, Z1 + 0.03], (x, z) => put(x, x > -5 ? 4.94 : 4.33, z), { uv: () => PLAIN });
  for (const x of [-7.9, -6.6, -5.4]) k.paint({ c: "#f0e2bd", kind: GLOW, vary: 0.1 }).box(...put(x, x > -6.3 ? 4.6 : 4.3, (Z0 + Z1) / 2), 0.14, 0.03, 2.2);
  const jamb = { c: C.cream, kind: WET, rough: 0.75, vary: 0 };
  for (const z of [Z0 - 0.165, Z1 + 0.165]) { const r = Math.sqrt(8.2 * 8.2 - z * z); k.paint(jamb).box(...put(-r + 0.15, 2.18, z), 1.1, 4.36, 0.24); }
};

const drum = (k: Soup) => {
  const R = 4.55, door = [Math.atan2(4.55, Z1 + 0.05), Math.atan2(4.72, Z0 - 0.05)], n = 56, all = stops(0, 1, 1 / n).map((u) => door[1] + u * (TAU - (door[1] - door[0])));
  k.paint({ c: "#10131c", kind: METAL, rough: 0.7, vary: 0 }).sheet(all, [0, 1], (a, v) => put(Math.sin(a) * R, v ? 8.3 : 4.94, Math.cos(a) * R), { uv: () => PLAIN });
  k.sheet(stops(door[0], door[1], 0.1), [7.42, 8.3], (a, h) => put(Math.sin(a) * R, h, Math.cos(a) * R), { uv: () => PLAIN });
  k.paint({ c: "#0c0e14", kind: METAL, vary: 0 }).sheet(stops(0, TAU, 0.3), [0, 1], (a, v) => put(Math.sin(a) * R * v, 8.24, Math.cos(a) * R * v), { uv: () => PLAIN });
  k.paint({ c: "#2c3038", kind: METAL, rough: 0.7, vary: 0 });
  for (const [za, zb] of [[-R, Z0], [Z1, R]]) { const pts: P[] = [], N = 20; for (let i = 0; i <= N; i++) { const z = za + ((zb - za) * i) / N, x = Math.sqrt(Math.max(0, R * R - z * z)); pts.push([x, z]); } for (let i = N; i >= 0; i--) pts.push([-pts[i][0], pts[i][1]]); k.sheet(stops(0, 1, 1 / N), [-1, 1], (u, v) => { const [x, z] = pts[Math.round(u * N)]; return put(x * v, HALL, z); }, { uv: () => PLAIN }); }
  for (const z of [Z0 - 0.012, Z1 + 0.012]) { const x = Math.sqrt(R * R - z * z); k.paint({ c: "#22262e", kind: METAL, vary: 0 }).sheet(stops(-x, x, 1), [0, 1], (u, v) => put(u, v ? HALL + 0.92 : Math.min(HALL, climb(u)), z), { uv: () => PLAIN }); }
  for (let i = 0; i < 16; i++) { const a = door[1] + ((i + 0.5) / 16) * (TAU - (door[1] - door[0])), [x, z] = [Math.sin(a) * (R - 0.05), Math.cos(a) * (R - 0.05)]; k.paint({ c: i % 4 === 1 ? "#3c5a86" : "#8fb4d8", kind: GLOW, vary: 0.3 }).put(CX + x, 0, CZ + z, a, () => k.box(0, 6.7, 0, 0.05, 1.5, 0.04)); k.paint({ c: "#262b36", kind: METAL }).put(CX + x, 0, CZ + z, a, () => k.box(0, 6.7, 0.01, 0.13, 1.62, 0.03)); }
  for (const a of door) { const [x, z] = [Math.sin(a) * 4.64, Math.cos(a) * 4.64]; k.paint({ c: C.cream, kind: METAL, rough: 0.6, vary: 0 }).put(CX + x, 0, CZ + z, a, () => k.box(0, 6.31, 0, 0.1, 2.2, 0.26)); }
  k.paint({ c: C.cream, kind: METAL, rough: 0.6, vary: 0 }).sheet(stops(door[0], door[1], 0.08), [0, 1, 2, 3], (a, v) => { const [r, h] = [[4.77, 7.36], [4.77, 7.5], [4.5, 7.5], [4.5, 7.36]][v]; return put(Math.sin(a) * r, h, Math.cos(a) * r); }, { uv: () => PLAIN });
};

const cladding = (k: Soup, print: Soup) => {
  const n = 26, R = 4.705, [d0, d1] = [Math.atan2(3.45, Z1 + 0.2), Math.atan2(4.72, Z0 - 0.2)];
  for (let i = 0; i < n; i++) {
    const g = (d1 - d0), a0 = d1 + (i / n) * (TAU - g) + 0.004, a1 = d1 + ((i + 1) / n) * (TAU - g) - 0.004, m = (a0 + a1) / 2, spot = (a: number, h: number, r = R): V => put(Math.sin(a) * r, h, Math.cos(a) * r);
    k.paint({ c: ["#232a38", "#262d3b", "#20262f"][i % 3], kind: METAL, rough: 0.52, vary: 0.12 }).sheet([a0, m, a1], [5.62, 8.22], (a, h) => spot(a, h), { uv: () => PLAIN });
    k.paint({ c: "#4c4a45", kind: METAL, rough: 0.6, vary: 0.1 }).sheet([a0, m, a1], [HALL, 5.58], (a, h) => spot(a, h, R + 0.025), { uv: () => PLAIN });
    k.paint({ c: "#8a6f4a", kind: METAL, vary: 0 }).sheet([a0, m, a1], [0, 1], (a, v) => spot(a, 5.58 + 0.04 * v, R + 0.03), { uv: () => PLAIN });
    for (const h of [5.7, 6.9, 8.12]) for (const a of [a0 + 0.014, a1 - 0.014]) k.paint({ c: "#7d8286", kind: STEEL, vary: 0.2 }).put(...spot(a, h), a, () => k.box(0, 0, 0.003, 0.016, 0.016, 0.006));
    if (i % 5 === 2) k.put(...spot(m, 7.75), m, () => { k.paint({ c: "#14171d", kind: METAL, vary: 0 }).box(0, 0, 0.005, 0.7, 0.4, 0.01); k.paint({ c: "#39414f", kind: METAL }); for (let j = 0; j < 8; j++) k.box(0, -0.17 + j * 0.048, 0.016, 0.66, 0.014, 0.024); });
    if (i % 6 === 4) { k.put(...spot(m, 6.85), m, () => k.paint({ c: "#8d9193", kind: STEEL, rough: 0.35, vary: 0 }).box(0, 0, 0.012, 0.98, 0.3, 0.024)); plate(print, i % 12 === 4 ? "hold" : "tag", (u, v) => { const [x, y, z] = spot(m, 6.85 + v, R + 0.026); return [x + Math.cos(m) * u, y, z - Math.sin(m) * u]; }, i % 12 === 4 ? 0.8 : 0.6, i % 12 === 4 ? 0.25 : 0.256); }
  }
  for (const [from, to] of [[2.7, 3.5], [3.9, 4.5]]) for (let j = 0; j < 4; j++) { const r = CORE + 0.12 + j * 0.095; k.paint({ c: "#7a5a3c", kind: METAL, rough: 0.6, vary: 0.12 }).sheet(stops(from, to, 0.1), [0, 1, 2, 3], (a, v) => put(Math.sin(a) * (r + (v === 1 || v === 2 ? 0.08 : 0)), HALL + 0.44 - (v > 1 ? 0.035 : 0), Math.cos(a) * (r + (v === 1 || v === 2 ? 0.08 : 0))), { uv: () => PLAIN }); }
  for (const a of [2.75, 3.1, 3.45, 3.95, 4.2, 4.45]) k.paint({ c: "#3b3f45", kind: METAL }).put(CX + Math.sin(a) * (CORE + 0.3), 0, CZ + Math.cos(a) * (CORE + 0.3), a, () => { k.box(0, HALL + 0.2, 0, 0.05, 0.4, 0.3); k.box(0, HALL + 0.012, 0, 0.1, 0.024, 0.36); });
};

const queue = (k: Soup) => {
  for (let i = 0; i < 7; i++) for (const r of [5.55, 6.5]) {
    const a = ((-66 + i * 13) * Math.PI) / 180;
    if (r < 6 && i > 2) continue;
    if (COLUMNS.some(([x, z]) => Math.hypot(x - Math.sin(a) * r, z - Math.cos(a) * r) < 0.75)) continue;
    k.paint({ c: "#a4aaab", kind: STEEL, rough: 0.28, vary: 0.05 }).put(CX + Math.sin(a) * r, HALL, CZ + Math.cos(a) * r, a, () => { k.tube([[-0.55, 0, 0], [-0.55, 0.78, 0], [-0.47, 0.9, 0], [0.47, 0.9, 0], [0.55, 0.78, 0], [0.55, 0, 0]], 0.022, 6, 18); k.tube([[-0.55, 0.45, 0], [0.55, 0.45, 0]], 0.014, 5); for (const e of [-0.55, 0.55]) k.turn([[0.055, 0], [0.055, 0.012], [0.024, 0.02]], [e, 0, 0], 8); });
  }
  const arc = (from: number, to: number, r: number) => stops(from, to, 6).map((d) => { const a = (d * Math.PI) / 180; return put(Math.sin(a) * r, HALL, Math.cos(a) * r); });
  for (const [from, to] of [[150, 208], [228, 260]]) {
    const run = new Run(arc(from, to, 6.95)), n = Math.round(run.length / 0.13);
    k.paint({ c: "#cfccc0", kind: METAL, rough: 0.5, vary: 0.04 });
    for (let i = 0; i <= n; i++) { const p = run.at((i / n) * run.length); k.put(...p, run.yaw((i / n) * run.length), () => k.box(0, 0.48, 0, 0.012, 0.72, 0.045)); }
    for (const up of [0.13, 0.84]) for (let i = 0; i < 12; i++) k.bar(run.at((i / 12) * run.length, up), run.at(((i + 1) / 12) * run.length, up), 0.035, 0.035);
    for (let i = 0; i <= 5; i++) { const p = run.at((i / 5) * run.length); k.put(...p, 0, () => k.box(0, 0.45, 0, 0.05, 0.9, 0.05)); }
    k.paint({ c: C.gold, kind: METAL, rough: 0.55, vary: 0 }); pipe(k, run, 0.95, 0.024);
  }
};

const signs = (k: Soup, print: Soup) => {
  const hang = (x: number, y: number, z: number, turn: number, name: string, w: number, h: number, drop: number) => {
    k.paint({ c: C.slate, kind: METAL, rough: 0.5, vary: 0 }).put(x, y, z, turn, () => { k.box(0, 0, 0, w + 0.1, h + 0.1, 0.16, 0.012); k.paint({ c: "#2b2d31", kind: METAL }); for (const e of [-0.32, 0.32]) { k.tube([[e * w, h / 2, 0], [e * w, h / 2 + drop, 0]], 0.026, 6); k.box(e * w, h / 2 + drop - 0.01, 0, 0.16, 0.02, 0.16); } });
    for (const d of [1, -1]) plate(print, name, (u, v) => [x + Math.cos(turn) * u * d + Math.sin(turn) * 0.084 * d, y + v, z - Math.sin(turn) * u * d + Math.cos(turn) * 0.084 * d], w, h);
  };
  hang(147.6, 3.62, -170.75, 0.12, "mover", 3.6, 0.6, 0.4);
  hang(147.6, 3.62, -174.3, -0.06, "mover", 3.6, 0.6, 0.4);
  hang(CX - 9.4, 3.72, CZ + (Z0 + Z1) / 2, -Math.PI / 2, "moverSmall", 2.2, 0.33, 0.5);
  for (const [z, name] of [[(WALK.down[0] + WALK.down[1]) / 2, "wayOut"], [(WALK.up[0] + WALK.up[1]) / 2, "wayIn"]] as [number, string][]) { const x = CX + Math.sqrt(4.8 * 4.8 - z * z) + 0.02; plate(print, name, (u, v) => [x + 0.09, 7.66 + v, CZ + z - u], 0.72, 0.18); k.paint({ c: C.slate, kind: METAL, vary: 0 }).box(x + 0.04, 7.66, CZ + z, 0.08, 0.24, 0.8); }
  plate(print, "hold", (u, v) => [CX + WALK.foot - 0.565, 0.6 + v, CZ + MID - u], 0.28, 0.0875);
};

export const buildMover = (k: Soup, print: Soup) => { hall(k); walkway(k); drum(k); cladding(k, print); queue(k); signs(k, print); };
export const deskAt = (r: number, side = 0): P => [CX + Math.sin(MOVER_DESK) * r + Math.cos(MOVER_DESK) * side, CZ + Math.cos(MOVER_DESK) * r - Math.sin(MOVER_DESK) * side];
