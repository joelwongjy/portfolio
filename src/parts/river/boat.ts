import * as T from "three";

import { pace } from "../../core/pace";
import type { P } from "../../core/plan";
import type { V } from "../moat/kit";
import { back, CABINS, D, front, GATE, half, holes, HOUSE, ringOf, ROOM, side, STACK, STAIRS, STERN, WHEEL, WIDE } from "./shape";
import { BLACK, BRASS, DARK, GOLD, GREEN, RED, TEAK, Yard } from "./soupy";

const mirror = (ps: P[]) => ps.map(([x, z]): P => [-x, z]);
const spread = (deck: number, inset: number): P[] => {
  const line = side(deck, inset), run = [0];
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const n = Math.round(run[run.length - 1] / 2.35);
  return Array.from({ length: n + 1 }, (_, j) => { const d = (run[run.length - 1] * j) / n; let i = 1; while (i < run.length - 1 && run[i] < d) i++; const t = (d - run[i - 1]) / (run[i] - run[i - 1] || 1); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t] as P; });
};

const hull = (s: Yard) => {
  const zs = [-15.2, -15.1, -14.8, -14.2, -13.2, -12, -10.5, -8.6, -5, 0, 6, STERN], at = (z: number, v: number) => Math.max(0.02, half(0, z) * (0.8 + 0.2 * v) - (1 - v) * 0.9 * Math.max(0, 1 - (z + 15.2) / 6));
  for (const e of [-1, 1]) {
    s.white(0.95).sheet(zs, [0.32, 0.5, 0.75, 1], (z, v) => [e * at(z, v), -0.75 + v * 1.62, z + (1 - v) * 1.1 * Math.max(0, 1 - (z + 15.2) / 5)]);
    s.coat(RED, 0.6).sheet(zs, [0, 0.33], (z, v) => [e * at(z, v), -0.75 + v * 1.62, z + (1 - v) * 1.1 * Math.max(0, 1 - (z + 15.2) / 5)]);
    s.coat(GOLD, 0.45); for (let i = 1; i < zs.length; i++) s.bar([e * (at(zs[i - 1], 0.93) + 0.02), 0.77, zs[i - 1]], [e * (at(zs[i], 0.93) + 0.02), 0.77, zs[i]], 0.05, 0.05);
  }
  s.white().box(0, 0.1, STERN - 0.02, 8.3, 1.55, 0.06);
};

const deckAt = (s: Yard, d: number) => {
  const y = D[d], ring = ringOf(d), hole = holes[d];
  s.white(0.8).flat(ring, y - 0.2, hole);
  s.white().skirt([...ring, ring[0]], y - 0.2, y - 0.02);
  if (hole) s.skirt([...hole, hole[0]], y - 0.2, y - 0.01);
  const w = 0.147, n = Math.floor((half(d, 0) * 2) / w);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w, a = front(d, Math.abs(x) + w / 2), b = back(d) - 0.02, cuts: P[] = hole && Math.abs(x) < WIDE + w / 2 ? [[a, hole[0][1]], [hole[2][1], b]] : [[a, b]];
    for (const [p, q] of cuts) { const mid = p + (q - p) * (0.3 + s.r() * 0.4); for (const [u, v] of [[p, mid - 0.004], [mid, q]]) s.plank().mesh([[x - w / 2 + 0.004, y, u], [x + w / 2 - 0.004, y, u], [x + w / 2 - 0.004, y, v], [x - w / 2 + 0.004, y, v]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 2, 1, 0, 3, 2]); }
  }
  s.paint({ c: "#33291f", kind: 3, rough: 0.9 }).flat(ring, y - 0.012, hole);
  s.coat(GOLD, 0.5); const lip = side(d); for (const e of [-1, 1]) for (let i = 1; i < lip.length; i++) s.bar([e * lip[i - 1][0], y - 0.04, lip[i - 1][1]], [e * lip[i][0], y - 0.04, lip[i][1]], 0.05, 0.06);
  const line = side(d, 0.1);
  for (const e of [-1, 1]) {
    const run = e < 0 ? mirror(line) : line, open = d === 0 && e < 0;
    if (open) { const i = run.findIndex(([, z]) => Math.abs(z - GATE.z0) < 0.12 || z > GATE.z0); const fore = run.filter(([, z]) => z < GATE.z0 - 0.02), aft = run.filter(([, z]) => z > GATE.z1 + 0.15); void i; s.rail([...fore, [-half(0, GATE.z0) + 0.1, GATE.z0]], y); s.rail([[-half(0, GATE.z1) + 0.1, GATE.z1], ...aft], y); }
    else s.rail(run, y);
  }
  const f = line[0], b = line[line.length - 1];
  s.rail([mirror([f])[0], f], y); s.rail([mirror([b])[0], b], y);
};

const cabin = (s: Yard, d: number) => {
  const { z0, z1, x } = CABINS[d], y = D[d], top = d === 2 ? y + 2.45 : D[d + 1] - 0.2;
  s.lap([x, z0], [x, z1], y, top); s.lap([-x, z1], [-x, z0], y, top); s.lap([-x, z0], [x, z0], y, top); s.lap([x, z1], [-x, z1], y, top);
  s.white(); for (const [a, b] of [[x, z0], [-x, z0], [x, z1], [-x, z1]]) s.box(a, (y + top) / 2, b, 0.16, top - y, 0.16, 0.01);
  s.coat(GREEN, 0.6); for (const e of [-1, 1]) s.box(e * (x + 0.02), y + 0.1, (z0 + z1) / 2, 0.07, 0.2, z1 - z0); s.box(0, y + 0.1, z0 - 0.02, x * 2, 0.2, 0.07); s.box(0, y + 0.1, z1 + 0.02, x * 2, 0.2, 0.07);
  const n = Math.round((z1 - z0) / 2);
  for (let i = 0; i < n; i++) for (const e of [-1, 1]) {
    const z = z0 + ((i + 0.5) * (z1 - z0)) / n, yaw = (e * Math.PI) / 2;
    if (i % 3 === 1) s.door(e * (x + 0.01), y, z, yaw); else s.window(e * (x + 0.02), y + 1.42, z, yaw, 0.72, 1.25, d !== 2);
  }
  if (d !== 2) for (const e of [-1, 1]) { s.window(e * 1.55, y + 1.42, z0 - 0.02, Math.PI, 0.7, 1.25); s.window(e * 1.55, y + 1.42, z1 + 0.02, 0, 0.7, 1.25); }
  s.door(0, y, z1 + 0.01, 0);
  if (d !== 1 || true) s.door(0, y, z0 - 0.01, Math.PI);
  if (d === 2) {
    s.white().box(0, top + 0.05, (z0 + z1) / 2, x * 2 + 0.7, 0.12, z1 - z0 + 0.7, 0.02);
    s.paint({ c: "#6d6a62", kind: 0, rough: 0.9 }).box(0, top + 0.13, (z0 + z1) / 2, x * 2 + 0.5, 0.05, z1 - z0 + 0.5);
    s.white().box(0, top + 0.35, (z0 + z1) / 2, 1.5, 0.45, z1 - z0 - 1.2); s.paint({ c: "#6d6a62", kind: 0, rough: 0.9 }).box(0, top + 0.6, (z0 + z1) / 2, 1.8, 0.06, z1 - z0 - 0.9);
    for (let i = 0; i < 8; i++) for (const e of [-1, 1]) s.paint({ c: "#5a1f1c", kind: 2, rough: 0.15 }).box(e * 0.755, top + 0.36, z0 + 1.1 + i * 0.76, 0.02, 0.24, 0.5);
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) s.lace([e * (x + 0.33), z0 - 0.3 + (i * (z1 - z0 + 0.6)) / 3], [e * (x + 0.33), z0 - 0.3 + ((i + 1) * (z1 - z0 + 0.6)) / 3], top, 0.12);
  }
};

const stairs = (s: Yard) => {
  for (const { from, to, y0, y1 } of STAIRS) {
    const n = 15, run = (to - from) / n, rise = (y1 - y0) / n;
    for (let i = 0; i < n; i++) {
      const z = from + (i + 0.5) * run, y = y0 + (i + 1) * rise;
      s.plank(0.15).box(0, y - 0.025, z, WIDE * 2 - 0.1, 0.05, Math.abs(run) + 0.03, 0.008);
      s.white(0.85).box(0, y - 0.13, z + run * 0.45, WIDE * 2 - 0.12, rise, 0.02);
      s.metal(BRASS, 0.35).box(0, y + 0.001, z - run * 0.45, WIDE * 2 - 0.2, 0.012, 0.03);
    }
    for (const e of [-1, 1]) {
      const x = e * (WIDE - 0.03);
      s.white().mesh([[x, y0, from], [x, y1, to], [x, y1 - 0.42, to], [x, y0, from + run * 2]].map((q) => q as V), [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 2, 0, 2, 3]);
      s.bar([x, y0 + 0.02, from], [x, y1 + 0.02, to], 0.07, 0.34);
      s.coat(TEAK, 0.35).bar([x, y0 + 0.98, from], [x, y1 + 0.98, to], 0.08, 0.06, 0.01);
      for (let i = 0; i < n * 2; i++) { const t = (i + 0.5) / (n * 2); s.white().baluster(x, y0 + (y1 - y0) * t + 0.18, from + (to - from) * t, Math.PI / 2, 0.78); }
      s.coat(TEAK, 0.35).box(x, y0 + 0.55, from, 0.13, 1.1, 0.13, 0.015); s.metal(BRASS).turn([[0.001, -0.02], [0.07, 0.03], [0.075, 0.09], [0.001, 0.16]], [x, y0 + 1.12, from], 10);
      s.coat(TEAK, 0.35).box(x, y1 + 0.55, to, 0.11, 1.1, 0.11, 0.012);
    }
    const a = Math.min(from, to), b = Math.max(from, to), lift = y1, end = to < from ? b : a;
    s.rail([[-WIDE - 0.03, a], [-WIDE - 0.03, b]], lift); s.rail([[WIDE + 0.03, a], [WIDE + 0.03, b]], lift); s.rail([[-WIDE, end], [WIDE, end]], lift);
  }
};

const house = (s: Yard) => {
  const { z0, z1, x, door } = ROOM, y = HOUSE, mid = (z0 + z1) / 2, top = y + 2.35;
  s.white().box(0, y - 0.17, mid, x * 2 + 0.16, 0.26, z1 - z0 + 0.16);
  for (let i = 0; i < 20; i++) { const px = -x + 0.08 + (i * (x * 2 - 0.16)) / 19, gap = Math.abs(px) < 0.13; for (const [a, b] of gap ? [[z0, -9.98], [-8.98 + 0.28, z1]] : [[z0, z1]]) s.plank(0.2).box(px, y - 0.02, (a + b) / 2, 0.158, 0.04, b - a); }
  s.plank(0.1).box(0, y - 0.16, z1 + 0.18, 1.1, 0.05, 0.36);
  const wall = (a: P, b: P) => { s.lap(a, b, y, y + 0.92); s.lap([b[0], b[1]], [a[0], a[1]], y, y + 0.92); s.coat(TEAK, 0.35).bar([a[0], y + 0.94, a[1]], [b[0], y + 0.94, b[1]], 0.16, 0.05, 0.01); s.white().bar([a[0], top - 0.12, a[1]], [b[0], top - 0.12, b[1]], 0.12, 0.26); };
  wall([-x, z0], [x, z0]); wall([x, z0], [x, z1]); wall([-x, z1], [-x, z0]); wall([x, z1], [door, z1]); wall([-door, z1], [-x, z1]);
  s.white();
  const posts: P[] = [[-x, z0], [-0.62, z0], [0.62, z0], [x, z0], [x, mid], [-x, mid], [x, z1], [-x, z1], [door + 0.03, z1], [-door - 0.03, z1]];
  for (const [a, b] of posts) s.box(a, y + 1.15, b, 0.09, 2.3, 0.09, 0.01);
  s.box(0, top - 0.12, z1, door * 2, 0.26, 0.1);
  s.coat(RED, 0.5).box(door + 0.05, y + 1.0, z1 + 0.44, 0.05, 2.0, 0.82, 0.01);
  s.white().box(0, top + 0.05, mid, x * 2 + 0.9, 0.1, z1 - z0 + 0.9, 0.02);
  s.paint({ c: "#8d3a2c", kind: 1, rough: 0.6 }); 
  const c: V[] = [[-x - 0.4, top + 0.1, z0 - 0.4], [x + 0.4, top + 0.1, z0 - 0.4], [x + 0.4, top + 0.1, z1 + 0.4], [-x - 0.4, top + 0.1, z1 + 0.4], [0, top + 0.75, mid]];
  s.mesh([c[0], c[1], c[4], c[1], c[2], c[4], c[2], c[3], c[4], c[3], c[0], c[4]], Array.from({ length: 12 }, (): P => [0, 0]), [0, 2, 1, 3, 5, 4, 6, 8, 7, 9, 11, 10]);
  s.metal(GOLD, 0.35).turn([[0.16, 0], [0.09, 0.12], [0.05, 0.3], [0.13, 0.42], [0.13, 0.52], [0.03, 0.66], [0.02, 1.15], [0.001, 1.2]], [0, top + 0.68, mid], 12);
  const eave: P[] = [[-x - 0.42, z0 - 0.42], [0, z0 - 0.42], [x + 0.42, z0 - 0.42], [x + 0.42, z1 + 0.42], [0, z1 + 0.42], [-x - 0.42, z1 + 0.42], [-x - 0.42, z0 - 0.42]];
  for (let i = 1; i < eave.length; i++) s.lace(eave[i - 1], eave[i], top + 0.02, 0.1);
  s.coat(TEAK, 0.4).box(-1.2, y + 0.45, z1 - 0.28, 0.6, 0.06, 0.42, 0.01); s.box(-1.2, y + 0.22, z1 - 0.28, 0.5, 0.44, 0.34, 0.01);
};

const stacks = (s: Yard) => {
  for (const e of [-1, 1]) {
    const x = e * STACK.x, z = STACK.z;
    s.paint({ c: BLACK, kind: 5, rough: 0.7 }).turn([[0.37, 0], [0.37, 13.2]], [x, D[0], z], 18);
    s.metal(GOLD, 0.35); for (const y of [6.1, 6.25, 9.6, 11.9]) s.turn([[0.37, 0], [0.42, 0.02], [0.42, 0.1], [0.37, 0.12]], [x, D[0] + y, z], 18);
    s.coat(BLACK, 0.45);
    for (let i = 0; i < 14; i++) s.sheet([0, 0.5, 1], [0, 0.45, 0.75, 1], (u, v) => { const a = ((i + 0.5 + (u - 0.5) * (1 - 0.75 * Math.max(0, v - 0.4) ** 1.2 * 1.6)) / 14) * Math.PI * 2, r = 0.37 + 0.34 * v ** 1.8; return [x + Math.sin(a) * r, D[0] + 13.2 + v * 0.85, z + Math.cos(a) * r]; });
    s.metal("#5a5a5c", 0.5);
    for (const [a, b] of [[e * 3.7, -8.2], [e * 3.7, -11.5], [e * 0.9, -4]]) s.tube([[x, D[0] + 11.6, z], [a, a * e > 1 ? D[2] + 0.1 : HOUSE + 0.1, b]], 0.014, 4);
  }
  s.coat(BLACK, 0.5).bar([-STACK.x, 11.2, STACK.z], [STACK.x, 11.2, STACK.z], 0.05, 0.05); s.bar([-STACK.x, 12.2, STACK.z], [STACK.x, 12.2, STACK.z], 0.05, 0.05);
  for (let i = 0; i < 4; i++) { const a = -STACK.x + (i * STACK.x) / 2; s.bar([a, 11.2, STACK.z], [a + STACK.x / 2, 12.2, STACK.z], 0.03, 0.03); s.bar([a, 12.2, STACK.z], [a + STACK.x / 2, 11.2, STACK.z], 0.03, 0.03); }
  s.metal(GOLD, 0.35).turn([[0.46, -0.03], [0.5, 0], [0.46, 0.03], [0.4, 0], [0.46, -0.03]], [0, 0, 0], 4);
};

export const buildBoat = async () => {
  if (pace.due()) await pace.rest(); const s = new Yard();
  if (pace.due()) await pace.rest(); hull(s);
  if (pace.due()) await pace.rest(); for (const d of [0, 1, 2]) { if (pace.due()) await pace.rest(); deckAt(s, d); if (pace.due()) await pace.rest(); cabin(s, d); }
  if (pace.due()) await pace.rest(); for (const d of [0, 1]) for (const e of [-1, 1]) {
    const ps = spread(d + 1, 0.16).map(([x, z]): P => [e * x, z]);
    ps.forEach(([x, z], i) => { if (!(d === 0 && e < 0 && z > GATE.z0 - 0.05 && z < GATE.z1 + 0.05)) s.post(x, z, D[d], D[d + 1] - 0.2); if (i) s.lace(ps[i - 1], [x, z], D[d + 1] - 0.2); });
    if (e > 0) s.lace([-ps[0][0], ps[0][1]], ps[0], D[d + 1] - 0.2, 0.4);
  }
  if (pace.due()) await pace.rest(); stairs(s); house(s); stacks(s);
  if (pace.due()) await pace.rest(); s.coat(BLACK, 0.5).tube([[0, 1, -13.9], [0, 5.2, -14.3], [0, 9.4, -14.6]], (f) => 0.07 - f * 0.035, 8); s.metal(GOLD).turn([[0.001, 0], [0.1, 0.1], [0.001, 0.2]], [0, 9.38, -14.6], 10);
  if (pace.due()) await pace.rest(); for (const e of [-1, 1]) {
    s.white().box(e * 3.35, 1.35, 13.4, 0.42, 0.75, 3.2, 0.03); s.coat(GOLD, 0.5).box(e * 3.58, 1.35, 13.4, 0.03, 0.12, 3.0);
    s.coat(RED, 0.5).tube([[e * 3.8, 4.2, 9], [e * 3.7, 6.2, 11.8], [e * 3.4, 1.9, 15]], 0.045, 6);
    for (let i = 0; i < 5; i++) s.coat("#6b4a2f", 0.8).turn([[0.3, 0], [0.36, 0.3], [0.36, 0.5], [0.3, 0.8], [0.001, 0.8]], [e * (1.9 + (i % 2) * 0.75), D[0], -6.3 - Math.floor(i / 2) * 0.72 + (e > 0 ? 0 : 0.2)].map((v, k) => (k === 2 ? Math.max(v, e < 0 ? -6.4 : -7.6) : v)) as V, 12);
  }
  return s.geometry();
};

export const buildWheel = () => {
  const s = new Yard(), { r, half: w } = WHEEL;
  s.metal(DARK, 0.5).put(0, 0, 0, 0, () => s.turn([[0.14, -w - 0.5], [0.14, w + 0.5]], [0, 0, 0], 12), 0, Math.PI / 2);
  for (const x of [-w, -w / 3, w / 3, w]) {
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6, b = a + Math.PI / 6, at = (t: number, q: number): V => [x, Math.cos(t) * q, Math.sin(t) * q]; s.coat(RED, 0.5, 0.14).bar(at(a, 0.12), at(a, r - 0.02), 0.09, 0.12); s.bar(at(a, r - 0.3), at(b, r - 0.3), 0.07, 0.12); s.bar(at(a, r * 0.52), at(b, r * 0.52), 0.05, 0.08); }
    s.metal(DARK, 0.5).put(x, 0, 0, 0, () => s.turn([[0.3, -0.08], [0.34, 0], [0.3, 0.08], [0.14, 0.08]], [0, 0, 0], 12), 0, Math.PI / 2);
  }
  for (let i = 0; i < 12; i++) s.put(0, 0, 0, 0, () => { s.coat(RED, 0.55, 0.2).box(0, r - 0.26, 0.05, w * 2 + 0.3, 0.24, 0.05); s.coat(RED, 0.55, 0.2).box(0, r - 0.01, 0.05, w * 2 + 0.3, 0.24, 0.05); }, (i * Math.PI) / 6);
  return s.geometry();
};

export const HELM = { y: HOUSE + 0.5, z: -9.38, r: 0.8 };
export const buildHelm = () => {
  const s = new Yard(), { r } = HELM, n = 10;
  const around = (q: number, a: number, x = 0): V => [Math.sin(a) * q, Math.cos(a) * q, x];
  s.coat(TEAK, 0.3); const rim = Array.from({ length: 41 }, (_, i) => around(r, (i / 40) * Math.PI * 2)); s.sheet(Array.from({ length: 9 }, (_, i) => i / 8), Array.from({ length: 41 }, (_, i) => i), (u, v) => { const a = u * Math.PI * 2, [x, y] = rim[v], k = 1 + (Math.cos(a) * 0.045) / r; return [x * k, y * k, Math.sin(a) * 0.03]; });
  s.metal(BRASS, 0.3).sheet([0, 1], Array.from({ length: 41 }, (_, i) => i), (u, v) => { const [x, y] = rim[v], k = 1 + (u - 0.5) * 0.03; return [x * k, y * k, 0.034]; });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2; s.put(0, 0, 0, 0, () => { s.coat(i ? TEAK : "#9a6a3a", 0.3).turn([[0.03, 0.1], [0.028, 0.2], [0.04, 0.3], [0.024, 0.42], [0.024, 0.66], [0.034, 0.74], [0.034, r + 0.05], [0.017, r + 0.07], [0.026, r + 0.13], [0.022, r + 0.2], [0.001, r + 0.23]], [0, 0, 0], 8); }, 0, a);
  }
  s.coat(TEAK, 0.3).put(0, 0, 0, 0, () => s.turn([[0.001, -0.06], [0.15, -0.06], [0.16, 0], [0.13, 0.05], [0.001, 0.05]], [0, 0, 0], 16), Math.PI / 2);
  s.metal(BRASS, 0.25).put(0, 0, 0.05, 0, () => s.turn([[0.07, 0], [0.06, 0.03], [0.001, 0.04]], [0, 0, 0], 14), Math.PI / 2);
  return s.geometry();
};
export const POST = { x: 0.98, z: -9.5, y: HOUSE + 1.08 };
export const buildStand = () => {
  const s = new Yard();
  s.coat(TEAK, 0.35).box(0, HOUSE + 0.27, HELM.z - 0.3, 0.42, 0.54, 0.12, 0.02);
  s.metal(DARK, 0.4).put(0, HELM.y, HELM.z - 0.16, 0, () => s.turn([[0.04, -0.12], [0.04, 0.14]], [0, 0, 0], 10), Math.PI / 2);
  s.metal(BRASS, 0.3).turn([[0.17, 0], [0.17, 0.03], [0.07, 0.08], [0.055, 0.5], [0.055, 0.8], [0.09, 0.88]], [POST.x, HOUSE, POST.z], 16);
  s.put(POST.x, POST.y, POST.z, 0, () => {
    s.metal(BRASS, 0.28).put(0, 0, 0, 0, () => { s.turn([[0.001, -0.07], [0.18, -0.07], [0.2, -0.05], [0.2, 0.05], [0.18, 0.07], [0.165, 0.07]], [0, 0, 0], 28); }, 0, -Math.PI / 2);
    for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { const a0 = -1.22 + i * 0.349, dye = ["#8f2a20", "#8f2a20", "#d9d2bd", "#ece4cc", "#d9d2bd", "#2c5444", "#2c5444"][i]; s.paint({ c: dye, kind: 2, rough: 0.35, vary: 0 }).sheet([0, 0.5, 1], [0.05, 0.16], (u, v) => { const a = -(a0 + u * 0.33); return [e * 0.073, Math.cos(a) * v, Math.sin(a) * v]; }); }
  });
  s.metal(BRASS, 0.3).tube([[-0.62, HOUSE + 2.3, -9.35], [-0.62, HOUSE + 2.05, -9.35]], 0.006, 5); s.tube([[0.5, HOUSE + 2.3, -9.35], [0.5, HOUSE + 2.05, -9.35]], 0.006, 5);
  return s.geometry();
};
export const buildLever = () => {
  const s = new Yard();
  s.metal(BRASS, 0.25); for (const e of [-1, 1]) s.box(e * 0.09, 0.13, 0, 0.012, 0.3, 0.032, 0.004); s.box(0, 0.285, 0, 0.19, 0.016, 0.034, 0.004);
  s.coat(TEAK, 0.3).turn([[0.001, 0], [0.018, 0.003], [0.022, 0.05], [0.026, 0.1], [0.001, 0.125]], [0, 0.29, 0], 12);
  return s.geometry();
};
export const buildPull = () => { const s = new Yard(); s.coat(TEAK, 0.35).put(0, 0, 0, 0, () => s.turn([[0.001, -0.075], [0.016, -0.07], [0.02, 0], [0.016, 0.07], [0.001, 0.075]], [0, 0, 0], 10), 0, Math.PI / 2); s.metal("#c9bfa2", 0.8).tube([[0, 0, 0], [0, 0.14, 0]], 0.005, 5); return s.geometry(); };
export const buildBell = () => { const s = new Yard(); s.metal(BRASS, 0.22).turn([[0.27, -0.3], [0.25, -0.26], [0.18, -0.12], [0.16, 0.02], [0.1, 0.09], [0.001, 0.11]], [0, 0, 0], 20); s.metal(DARK, 0.4).turn([[0.001, -0.36], [0.045, -0.32], [0.02, -0.2], [0.02, 0]], [0, 0, 0], 8); return s.geometry(); };
export const glassy = () => {
  const s = new Yard(), { z0, z1, x, door } = ROOM, [a, b] = [HOUSE + 0.97, HOUSE + 2.1];
  s.quad([-x, z0], [-0.62, z0], a, b); s.quad([0.62, z0], [x, z0], a, b); s.quad([x, z0], [x, z1], a, b); s.quad([-x, z0], [-x, z1], a, b); s.quad([door, z1], [x, z1], a, b); s.quad([-x, z1], [-door, z1], a, b);
  return s.geometry();
};
