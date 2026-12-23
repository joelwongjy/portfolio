import type { P } from "../../core/plan";
import { Soup, type V } from "../moat/kit";

export const CAR = { long: 2.3, wide: 1.5, step: 2.65, floor: 0.27, seat: 0.69, eye: 1.44, wall: 0.98, door: 0.32, cover: 1.95, top: 2.08 };
const WHITE = "#e6e5df", STEEL = "#a7abad", DARK = "#1c1d20", LINER = "#c9c8c1", PAD = "#5d6470";
const LONG: P[] = [[0.16, 1.07], [0.3, 1.125], [0.43, 1.15], [0.62, 1.13], [0.8, 1.075], [0.94, 1.015], [0.98, 0.985]];
const WIDE: P[] = [[0.16, 0.645], [0.3, 0.71], [0.43, 0.75], [0.62, 0.737], [0.8, 0.7], [0.94, 0.662], [0.98, 0.64]];
const read = (t: P[], y: number) => { for (let i = 1; i < t.length; i++) if (y <= t[i][0]) { const [a, b] = [t[i - 1], t[i]], k = Math.max(0, (y - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * k; } return t[t.length - 1][1]; };
type Edge = { corner?: [number, number, number]; side?: number; end?: number; at?: number };
const span = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

const round = (turns: number, fine: boolean) => {
  const all: Edge[] = [], D = CAR.door, ends = fine ? [0.56, 0.555, 0.5, 0.36, 0, -0.36, -0.5, -0.555, -0.56] : [0.5, -0.5];
  const corner = (sx: number, sz: number, from: number) => { for (const a of span(from, from + Math.PI / 2, turns)) all.push({ corner: [sx, sz, a] }); };
  all.push({ side: 1, at: D });
  corner(1, 1, 0);
  for (const x of ends) all.push({ end: 1, at: x });
  corner(-1, 1, Math.PI / 2);
  corner(-1, -1, Math.PI);
  for (const x of ends) all.push({ end: -1, at: -x });
  corner(1, -1, Math.PI * 1.5);
  all.push({ side: 1, at: -D });
  return all;
};
const ARCH = 0.4;
const shell = (e: Edge, y: number, inset: number, arch: boolean): V => {
  if (arch && e.end && Math.abs(e.at!) < 0.558) y = Math.max(y, 0.16 + (ARCH - 0.16) * (1 - (Math.abs(e.at!) / 0.56) ** 6));
  const hx = read(WIDE, y) - inset, hz = read(LONG, y) - inset, r = Math.max(0.04, 0.15 - inset);
  if (e.corner) { const [sx, sz, a] = e.corner; return [sx * (hx - r) + Math.cos(a) * r, y, sz * (hz - r) + Math.sin(a) * r]; }
  return e.side ? [e.side * hx, y, e.at!] : [e.at!, y, e.end! * hz];
};

const body = (k: Soup, level: number) => {
  const fine = level === 0, edges = round(fine ? 5 : level === 1 ? 2 : 1, fine), us = edges.map((_, i) => i);
  const ys = fine ? [0.16, 0.2, 0.3, 0.42] : [0.16, 0.3, 0.42], low = (u: number, y: number) => shell(edges[u], y, 0, level < 2);
  const plain = { uv: () => [0, 0] as P, flip: true };
  k.paint({ c: WHITE, vary: 0, rough: 0.24, slip: 0 }).sheet(us, ys, low, { ...plain, ao: (_, y) => 0.7 + 0.3 * Math.min(1, (y - 0.1) / 0.2) });
  k.sheet(us, fine ? [0.63, 0.8, 0.92, 0.94] : level === 1 ? [0.63, 0.8, 0.94] : [0.63, 0.98], (u, y) => shell(edges[u], y, 0, false), plain);
  const onSide = (e: Edge) => !e.end;
  for (const [a, b] of [[0, edges.findIndex((e) => e.end === 1)], [edges.map((e) => e.end === 1).lastIndexOf(true) + 1, edges.findIndex((e) => e.end === -1)], [edges.map((e) => e.end === -1).lastIndexOf(true) + 1, edges.length]]) {
    const run = us.slice(a, b);
    if (!run.every((u) => onSide(edges[u]))) continue;
    if (level < 2) k.paint({ c: DARK, vary: 0, rough: 0.5, slip: 0 }).sheet(run, [0, 1, 2, 3], (u, v) => shell(edges[u], [0.42, 0.432, 0.618, 0.63][v], v === 1 || v === 2 ? 0.014 : 0, false), plain);
    k.paint({ c: "#ffffff", vary: 0, rough: 0.2, kind: 1, slip: 0 }).sheet(run, [0.436, 0.614], (u, y) => shell(edges[u], y, level < 2 ? 0.008 : 0, false), plain);
  }
  for (const s of [1, -1]) {
    const run = us.filter((u) => edges[u].end === s), wide = [run[0] - 1, ...run, run[run.length - 1] + 1];
    k.paint({ c: WHITE, vary: 0, rough: 0.24, slip: 0 }).sheet(wide, [0.42, 0.63], (u, y) => shell(edges[u], y, 0, false), plain);
  }
  if (level === 2) { k.paint({ c: DARK, vary: 0, slip: 0 }).box(0, 0.12, 0, 1, 0.16, 2.5); k.paint({ c: "#77797a", vary: 0, slip: 0 }).box(0, 0.8, 0, 1.2, 0.02, 1.9); return; }
  k.paint({ c: WHITE, vary: 0, rough: 0.3, slip: 0 }).sheet(us, [0, 1, 2, 3], (u, v) => shell(edges[u], [0.94, 0.975, 0.975, 0.93][v], [0, 0.012, 0.052, 0.068][v], false), plain);
  k.paint({ c: LINER, vary: 0, rough: 0.5, slip: 0 }).sheet(us, fine ? [0.93, 0.7, 0.5, CAR.floor] : [0.93, CAR.floor], (u, y) => shell(edges[u], y, 0.068, false), { ...plain, ao: (_, y) => 0.55 + 0.45 * Math.min(1, (y - 0.25) / 0.6) });
  for (const s of [1, -1]) k.paint({ c: "#b9bab6", vary: 0, rough: 0.4, slip: 0 }).sheet([0, 1], [CAR.floor, 0.43, 0.62, 0.8, 0.94, 0.97], (u, y) => [read(WIDE, y) - 0.068 * u, y, s * CAR.door], { ...plain, flip: s < 0 });
  k.paint({ c: "#3a3c3f", vary: 0, rough: 0.8, slip: 0, ao: 0.8 }).sheet([-1, 1], [-1, 1], (u, v) => [u * 0.64, CAR.floor, v * 1.05], { ...plain });
  k.paint({ c: WHITE, vary: 0, rough: 0.4, slip: 0 }).sheet([-CAR.door, CAR.door], [0, 1, 2, 3], (z, v) => [[0.645, 0.705, 0.72, 0.6][v], [0.16, 0.25, CAR.floor + 0.004, CAR.floor + 0.004][v], z], plain);
  if (fine) k.paint({ c: "#8f9495", vary: 0, rough: 0.35, slip: 0 }).box(0.69, CAR.floor + 0.006, 0, 0.05, 0.012, 0.62);
};

const under = (k: Soup, fine: boolean) => {
  k.paint({ c: DARK, vary: 0, rough: 0.85, slip: 0 }).box(0, 0.16, 0, 1.16, 0.2, 2.02);
  k.paint({ c: "#25272a", vary: 0, slip: 0 }).box(0, 0.11, 0, 0.34, 0.07, 2.1);
  for (const s of [1, -1]) {
    if (fine) for (const x of [-0.44, 0.44]) k.paint({ c: "#17181a", vary: 0, rough: 0.9, slip: 0 }).put(x, 0.14, s * 0.92, 0, () => k.turn([[0.05, 0.06], [0.125, 0.06], [0.138, 0.04], [0.138, -0.04], [0.125, -0.06], [0.05, -0.06]], [0, 0, 0], 12), 0, Math.PI / 2);
    k.paint({ c: "#d9d8d1", vary: 0, rough: 0.35, slip: 0 }).box(0, 0.165, s * 1.13, 0.78, 0.115, 0.34, fine ? 0.03 : 0);
    if (fine) k.box(0, 0.25, s * 1.09, 0.64, 0.07, 0.26, 0.025);
    if (fine) k.paint({ c: DARK, vary: 0, slip: 0 }).box(0, 0.16, s * 1.31, 0.1, 0.07, 0.04);
  }
};

const benches = (k: Soup, fine: boolean) => {
  for (const s of [1, -1]) {
    k.paint({ c: LINER, vary: 0, rough: 0.45, slip: 0, ao: 0.85 }).box(0, (CAR.floor + 0.63) / 2, s * 0.76, 1.24, 0.63 - CAR.floor, 0.42, fine ? 0.02 : 0);
    if (!fine) { k.paint({ c: PAD, vary: 0, slip: 0 }).box(0, 0.66, s * 0.74, 1.2, 0.06, 0.44); continue; }
    for (const x of [-0.305, 0.305]) {
      k.paint({ c: PAD, vary: 0.06, rough: 0.6, slip: 0 }).box(x, 0.66, s * 0.735, 0.595, 0.062, 0.46, 0.02);
      k.put(x, 0.82, s * 0.94, 0, () => k.box(0, 0, 0, 0.585, 0.27, 0.05, 0.02), s * 0.22);
    }
  }
};

const canopy = (k: Soup, level: number) => {
  const cut = 0.36, fine = level === 0, wide = 0.8, long = 1.2;
  const corners: P[] = [[wide, long - cut], [wide - cut * 0.72, long], [-wide + cut * 0.72, long], [-wide, long - cut], [-wide, -long + cut], [-wide + cut * 0.72, -long], [wide - cut * 0.72, -long], [wide, -long + cut]];
  const ring: P[] = fine ? corners.flatMap((p, i) => { const a = corners[(i + 7) % 8], b = corners[(i + 1) % 8], to = (q: P, d: number): P => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) * d) / l, p[1] + ((q[1] - p[1]) * d) / l]; }; return [to(a, 0.07), to(b, 0.07)]; }) : corners;
  ring.push(ring[0]);
  const us = ring.map((_, i) => i), at = (prof: P[]) => (u: number, v: number): V => [ring[u][0] * prof[v][0], prof[v][1], ring[u][1] * (1 - (1 - prof[v][0]) * 0.92)];
  const go = (prof: P[], c: string, rough: number, ao = 1) => k.paint({ c, vary: 0, rough, ao, slip: 0 }).sheet(us, prof.map((_, i) => i), at(prof), { ring: true, uv: () => [0, 0], flip: true });
  go(level < 2 ? [[0.975, 1.948], [1, 1.955], [1.004, 1.985], [0.975, 2.008], [0.78, 2.048], [0.45, 2.072], [0.02, 2.08]] : [[1, 1.95], [1, 1.985], [0.7, 2.055], [0.02, 2.08]], "#ece6d6", 0.42);
  go(fine ? [[0.02, 2.02], [0.7, 2.012], [0.93, 1.988], [0.955, 1.95], [0.975, 1.948]] : [[0.02, 2.0], [1, 1.95]], "#d9c7a2", 0.6, 0.85);
  if (fine) k.paint({ c: "#8d7f66", vary: 0, rough: 0.6, ao: 0.8, slip: 0 }).sheet(us, [0, 1, 2, 3], at([[0.6, 2.014], [0.61, 1.99], [0.655, 1.99], [0.665, 2.014]]), { ring: true, uv: () => [0, 0], flip: true });
  for (const s of [1, -1]) {
    k.paint({ c: STEEL, vary: 0, rough: 0.35, slip: 0 }).tube([[0, 0.9, s * 0.9], [0, 2.01, s * 0.9]], 0.03, fine ? 10 : level === 1 ? 5 : 3);
    if (!fine) continue;
    k.paint({ c: "#77766f", vary: 0, slip: 0 }).turn([[0.055, 0.965], [0.055, 0.99], [0.032, 1.0]], [0, 0, s * 0.9], 10);
    k.bar([0, 1.985, s * 0.9], [0.44, 2, s * 0.68], 0.05, 0.03); k.bar([0, 1.985, s * 0.9], [-0.44, 2, s * 0.68], 0.05, 0.03);
  }
};

const rails = (k: Soup, fine: boolean) => {
  const r = 0.012, X = 0.625, Z = 0.95, c = 0.14, sides = fine ? 5 : 3;
  const walk = (pts: P[], y: number): V[] => pts.map(([x, z]) => [x, y, z]);
  const bend = (sx: number, sz: number, on: boolean): P[] => { const all = span(0, Math.PI / 2, fine ? 3 : 1).map((a) => [sx * (X - c + Math.cos(a) * c), sz * (Z - c + Math.sin(a) * c)] as P); return on ? all : all.reverse(); };
  const way: P[] = [[X, 0.36], ...bend(1, 1, true), ...bend(-1, 1, false), ...bend(-1, -1, true), ...bend(1, -1, false), [X, -0.36]];
  k.paint({ c: STEEL, vary: 0, rough: 0.32, slip: 0 });
  for (const y of [1.17, 1.38]) for (let i = 1; i < way.length; i++) { const [a, b] = walk([way[i - 1], way[i]], y); if (Math.hypot(a[0] - b[0], a[2] - b[2]) > 0.01) k.tube([a, b], r, sides); }
  for (const [x, z] of [[X, 0.36], [X, -0.36], [X, 0.8], [X, -0.8], [-X, 0.8], [-X, 0.27], [-X, -0.27], [-X, -0.8], [0.4, Z], [-0.4, Z], [0.4, -Z], [-0.4, -Z]]) k.tube([[x, 0.95, z], [x, 1.385, z]], r, sides);
};

const marks = (k: Soup, fine: boolean) => {
  const plate = (at: (u: number, v: number) => V, flip: boolean) => k.paint({ c: "#2b2e36", kind: 2, vary: 0, rough: 0.45, slip: 0 }).sheet([0, 2], [0, 1], at, { uv: (u, v) => [u, v], flip });
  for (const s of [1, -1]) {
    const from = s > 0 ? 0.88 : 0.5, y = (v: number) => 0.735 + v * 0.13;
    plate((u, v) => [s * (read(WIDE, y(v)) + 0.004), y(v), from - s * u * 0.19], false);
    if (fine) plate((u, v) => [s * (0.12 + u * 0.19), y(v), s * (read(LONG, y(v)) + 0.004)], false);
  }
  if (!fine) return;
  for (const x of [1, -1]) for (const z of [1, -1]) k.paint({ c: z > 0 ? "#6e1512" : "#a59a8a", vary: 0, rough: 0.15, slip: 0 }).sheet([0.86, 0.99], [0.45, 0.6], (u, y) => [x * (read(WIDE, y) + 0.001), y, z * u], { uv: () => [0, 0], flip: x * z > 0 });
};

export const SEATS: V[] = [[-0.31, CAR.seat, 0.72], [0.31, CAR.seat, 0.72], [-0.31, CAR.seat, -0.72], [0.31, CAR.seat, -0.72]];
const riders = (k: Soup, fine: boolean) => SEATS.forEach(([x, y, z], n) => {
  const slip = 0.4 + n * 0.1, n1 = fine ? 10 : 6, oval = (c: V, r: V, rows: number, from = 0, to = Math.PI) => k.sheet(span(0, 1, n1), span(from, to, rows), (u, v) => [c[0] + Math.sin(u * 6.2832) * Math.sin(v) * r[0], c[1] + Math.cos(v) * r[1], c[2] + Math.cos(u * 6.2832) * Math.sin(v) * r[2]], { ring: true, uv: () => [0, 0], flip: true });
  k.put(x, y, z, z > 0 ? 0 : Math.PI, () => {
    k.paint({ c: "#ffffff", kind: 3, vary: 0, rough: 0.9, slip });
    k.sheet(span(0, 1, n1), fine ? [0, 0.12, 0.28, 0.42, 0.5, 0.55] : [0, 0.25, 0.44, 0.55], (u, v) => { const a = u * 6.2832, w = v < 0.42 ? 0.165 + v * 0.1 : 0.207 * Math.max(0.28, 1 - ((v - 0.42) / 0.15) ** 1.6), d = v < 0.42 ? 0.125 : 0.115 * Math.max(0.5, 1 - (v - 0.42) * 3.4); return [Math.sin(a) * w, v, Math.cos(a) * d + 0.05 + v * 0.09]; }, { ring: true, uv: () => [0, 0], flip: true });
    k.paint({ c: "#ffffff", kind: 4, vary: 0, rough: 0.65, slip });
    if (fine) k.tube([[0, 0.5, 0.1], [0, 0.61, 0.09]], 0.052, 8);
    oval([0, 0.685, 0.075], [0.076, 0.112, 0.094], fine ? 6 : 4);
    if (fine) k.sheet([-0.012, 0, 0.012], [0.66, 0.69], (u, v) => [u, v, -0.018 - (u === 0 ? 0.018 : 0)], { uv: () => [0, 0], flip: false });
    k.paint({ c: "#ffffff", kind: 5, vary: 0, rough: 0.8, slip });
    k.put(0, 0.7, 0.092, 0, () => { oval([0, 0, 0], [0.085, 0.112, 0.093], fine ? 4 : 3, 0, 1.75); }, 0.38);
    for (const s of [1, -1]) {
      if (fine) {
        k.paint({ c: "#ffffff", kind: 3, vary: 0, rough: 0.9, slip }).tube([[s * 0.19, 0.455, 0.08], [s * 0.235, 0.3, 0.05], [s * 0.225, 0.22, 0.0]], (f) => 0.054 - f * 0.01, 6, 3);
        k.paint({ c: "#ffffff", kind: 4, vary: 0, rough: 0.65, slip }).tube([[s * 0.225, 0.23, 0.0], [s * 0.17, 0.17, -0.14], [s * 0.1, 0.145, -0.23]], (f) => 0.04 - f * 0.012, 5, 4);
        k.paint({ c: ["#39465e", "#6d675a", "#2d3036", "#7d7364"][n], vary: 0, rough: 0.9, slip }).tube([[s * 0.09, 0.07, 0.05], [s * 0.105, 0.09, -0.36], [s * 0.105, -0.02, -0.41], [s * 0.1, -0.37, -0.36]], (f) => 0.078 - f * 0.026, 6, 7);
        k.paint({ c: "#d8d6d0", vary: 0, slip }).box(s * 0.1, -0.385, -0.42, 0.085, 0.07, 0.24);
      }
    }
  });
});

const door = (k: Soup, fine: boolean) => {
  const D = CAR.door + 0.012, leaf = (ys: number[], c: string, kind: number, inset: number, rough = 0.24) => k.paint({ c, kind, rough, vary: 0, slip: 0.2 }).sheet([-D, D], ys, (z, y) => [read(WIDE, y) - inset, y, z], { uv: () => [0, 0], flip: false });
  leaf([0.28, 0.42], WHITE, 0, 0.012); leaf([0.42, 0.63], "#ffffff", 1, 0.014, 0.2); leaf([0.63, 0.8, 0.95], WHITE, 0, 0.012);
  if (!fine) return;
  leaf([0.28, 0.6, 0.95], LINER, 0, 0.045, 0.5);
  k.paint({ c: WHITE, vary: 0, rough: 0.3, slip: 0.2 }).sheet([-D, D], [0.012, 0.045], (z, u) => [read(WIDE, 0.95) - u, 0.95, z], { uv: () => [0, 0] });
  for (const z of [-D, D]) k.sheet([0.012, 0.045], [0.28, 0.6, 0.95], (u, y) => [read(WIDE, y) - u, y, z], { uv: () => [0, 0] });
};

export const buildCar = (level: number) => {
  const k = new Soup();
  body(k, level);
  door(k, level === 0);
  if (level < 2) { under(k, level === 0); benches(k, level === 0); rails(k, level === 0); marks(k, level === 0); riders(k, level === 0); }
  canopy(k, level);
  return k;
};
