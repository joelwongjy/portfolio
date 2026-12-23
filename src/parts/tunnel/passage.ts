import type { V } from "../dome/soup";
import { LOOP, spotAt } from "../track/loop";
import { range, turned, type Q, type Zone } from "./bake";

export const HALF = 1.75, HIGH = 2.95, LOW = -0.05;
type Gap = { from: number; to: number; sill: number; head: number };
export type Tone = { wall: string; roof: string; lamp: V; glow: string };

export const at = (s: number) => turned(spotAt(s), LOOP.yaw(s) + Math.PI);
export const meets = (x: number, side: number, from: number, to: number) => { for (let s = from; s < to; s += 0.1) { const [a, b] = [spotAt(s, side * (HALF + 0.17)), spotAt(s + 0.1, side * (HALF + 0.17))]; if ((a[0] - x) * (b[0] - x) <= 0) return a[2] - 0.05; } return spotAt(to, side * HALF)[2]; };
export const floor = (k: Zone, from: number, to: number, half = HALF, ss = range(from, to, 1.6)) => {
  k.use({ c: "#ffffff", rough: 0.8, mode: 2 }); k.strip(ss, [-half, LOW], [half, LOW], 6);
  for (const side of [-1, 1]) { k.use({ c: "#6f6d69", rough: 0.4 }); for (const [a, b] of [[[0.575, 0.0], [0.575, 0.08]], [[0.575, 0.08], [0.665, 0.08]], [[0.665, 0.08], [0.665, 0.0]]] as [Q, Q][]) k.strip(ss, [side * a[0], LOW + a[1]], [side * b[0], LOW + b[1]]); k.use({ c: "#3b3d42", rough: 0.8 }); k.strip(ss, [side * (half - 0.22), LOW + 0.22], [side * half, LOW + 0.22]); k.strip(ss, [side * (half - 0.22), LOW], [side * (half - 0.22), LOW + 0.22]); }
};
export const passage = (k: Zone, from: number, to: number, tone: Tone, gaps: { left?: Gap[]; right?: Gap[] } = {}) => {
  const holes = [...(gaps.left ?? []), ...(gaps.right ?? [])].flatMap((g) => [g.from, g.to]), all = [...range(from, to, 1.4).filter((s) => !holes.some((h) => Math.abs(h - s) < 0.05)), ...holes].sort((p, q) => p - q);
  floor(k, from, to, HALF, all);
  for (const side of [-1, 1]) {
    const list = (side < 0 ? gaps.left : gaps.right) ?? [], cuts = [from, ...list.flatMap((g) => [g.from, g.to]), to];
    for (let i = 0; i < cuts.length - 1; i++) {
      const gap = i % 2 ? list[(i - 1) / 2] : null, ss = all.filter((s) => s >= cuts[i] - 1e-6 && s <= cuts[i + 1] + 1e-6);
      if (cuts[i + 1] - cuts[i] < 0.05) continue;
      k.use({ c: tone.wall, rough: 0.6, mode: 1 });
      if (!gap) { k.strip(ss, [side * HALF, LOW], [side * HALF, 2.55], 4); continue; }
      k.strip(ss, [side * HALF, LOW], [side * HALF, gap.sill], 2); if (gap.head < 2.55) k.strip(ss, [side * HALF, gap.head], [side * HALF, 2.55]);
    }
    const ss = all;
    k.use({ c: tone.roof, rough: 0.8, mode: 1 }); k.strip(ss, [side * HALF, 2.55], [side * 1.35, HIGH]);
    k.use({ c: "#54585f", rough: 0.35 }); for (const [o, h, r] of [[1.2, 2.72, 0.05], [1.06, 2.78, 0.032]]) k.pipe(ss.map((s) => spotAt(s, side * o, h)), r, 6);
  }
  k.use({ c: tone.roof, rough: 0.85, mode: 1 }); k.strip(all, [-1.35, HIGH], [1.35, HIGH], 2);
  let side = 1;
  for (let s = from + 1.6; s < to - 0.5; s += 4.8) {
    side = -side;
    const f = at(s), gap = ((side < 0 ? gaps.left : gaps.right) ?? []).some((g) => s > g.from - 0.3 && s < g.to + 0.3);
    k.use({ c: "#3a3e47", rough: 0.55 });
    for (const q of [-1, 1]) if (!((q < 0 ? gaps.left : gaps.right) ?? []).some((g) => s > g.from - 0.2 && s < g.to + 0.2)) k.box(f, q * HALF - (q > 0 ? 0.1 : 0), q * HALF + (q > 0 ? 0 : 0.1), LOW, 2.6, -0.11, 0.11);
    k.box(f, -1.5, 1.5, HIGH - 0.12, HIGH, -0.11, 0.11);
    if (gap) continue;
    const x = side * (HALF - 0.05), g = at(s + 2.4);
    k.use({ c: "#24262b", rough: 0.5 }); k.box(g, x - 0.06, x + 0.06, 0.42, 0.62, -0.2, 0.2);
    k.use({ c: tone.glow, rough: 0.6, glow: 2.4 }); k.box(g, x - side * 0.07 - 0.012, x - side * 0.07 + 0.012, 0.45, 0.59, -0.17, 0.17);
    k.lamp(g(x - side * 0.4, 0.55, 0), tone.lamp, 1.5);
  }
};
export const portal = (k: Zone, s: number, outer: [number, number, number, number], hole: Q[], c: string, thick = 0.5, mode = 0) => {
  const f = at(s), o = (q: Q): Q => { const d: Q = [q[0], q[1] - 1.3], t = Math.min(d[0] ? (d[0] > 0 ? outer[1] : -outer[0]) / Math.abs(d[0]) : 99, d[1] ? (d[1] > 0 ? outer[3] - 1.3 : 1.3 - outer[2]) / Math.abs(d[1]) : 99); return [d[0] * t, 1.3 + d[1] * t]; };
  const ring: Q[] = []; for (let i = 0; i < hole.length; i++) { const [a, b] = [hole[i], hole[(i + 1) % hole.length]]; for (let j = 0; j < 6; j++) ring.push([a[0] + ((b[0] - a[0]) * j) / 6, a[1] + ((b[1] - a[1]) * j) / 6]); }
  for (let i = 0; i < ring.length; i++) { const [a, b] = [ring[i], ring[(i + 1) % ring.length]], [p, q] = [o(a), o(b)]; k.use({ c, rough: 0.7, mode }); for (const z of [0, -thick]) k.toward(f(a[0], a[1], z), f(b[0], b[1], z), f(q[0], q[1], z), f(p[0], p[1], z), f(0, 1.3, z ? -20 : 20)); k.use({ c: "#7d8088", rough: 0.4 }); k.toward(f(a[0], a[1], 0), f(b[0], b[1], 0), f(b[0], b[1], -thick), f(a[0], a[1], -thick), f(0, 1.3, -thick / 2)); }
};
export const HOLE: Q[] = [[-HALF, LOW], [-HALF, 2.55], [-1.35, HIGH], [1.35, HIGH], [HALF, 2.55], [HALF, LOW]];
