import { BRIDGES, CASTLE, MOAT, ROCKS, WALLS, WATER, type Shape } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import type { Solid } from "../../core/types";
import { area, inside, reach } from "./kit";

const open = (ps: P[]) => { const out = ps.slice(); const [a, b] = [out[0], out[out.length - 1]]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-3) out.pop(); return area(out) > 0 ? out : out.reverse(); };
export const RINGS: P[][] = [open(MOAT), open(WATER[0].p)];
export const wet = (x: number, z: number) => RINGS.some((r) => inside(x, z, r));
export const shore = (x: number, z: number) => Math.min(...RINGS.map((r) => reach(x, z, r)));
export const castle = open(CASTLE);
export const rocks = ROCKS.map((r) => open(r.p));

const box = (x0: number, x1: number, z0: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const MAIN = { west: -2.36, east: 2.32, south: -223.4, gate: -236.58, north: -240.34 };
export const ROUTES = {
  main: box(-2.2, 2.2, -242, -222),
  frontier: open(BRIDGES[6].p),
  timber: open(BRIDGES[7].p),
  east: [[31.25, -222.24], [37.94, -226.71], [41.28, -217.02], [37.52, -214.69]] as P[],
  grotto: [[22.9, -238.2], [25.45, -238.2], [24.65, -243.1], [22.1, -243.1]] as P[],
  west: box(-50.6, -44, -175.2, -169.5),
};
export const crossed = (x: number, z: number, more = 0) => Object.values(ROUTES).some((r) => inside(x, z, r) || (more > 0 && reach(x, z, r) < more));

export const edges = (): Solid[] => {
  const out: Solid[] = [];
  for (const ring of RINGS) for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2));
    const at = (k: number): P => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
    let from = -1;
    for (let k = 0; k <= n; k++) {
      const free = k < n && !crossed(...at(k + 0.5));
      if (free && from < 0) from = k;
      if (!free && from >= 0) { out.push({ a: at(from), b: at(k) }); from = -1; }
    }
  }
  return out;
};

const tidy = (ps: P[]) => ps.filter((p, i) => !i || Math.hypot(p[0] - ps[i - 1][0], p[1] - ps[i - 1][1]) > 0.02);
const bays = (ps: P[]) => {
  const out: P[] = [];
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i], edge = Math.abs(p[0]) < 2.45 && p[1] < -228, bulge = Math.abs(p[0]) > 2.45 && p[1] < -228;
    if (!bulge) { out.push(p); continue; }
    const a = out[out.length - 1];
    let j = i;
    while (Math.abs(ps[j][0]) > 2.45) j++;
    const b = ps[j], side = Math.sign(p[0]), c: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r = Math.abs(a[1] - b[1]) / 2;
    for (let k = 1; k < 12; k++) { const t = (k / 12) * Math.PI; out.push([c[0] + side * Math.sin(t) * r, c[1] + Math.cos(t) * r]); }
    i = j - 1;
    if (edge) continue;
  }
  return out;
};
const find = (list: Shape[], x: number, z: number) => list.find((s) => Math.hypot(s.p[0][0] - x, s.p[0][1] - z) < 0.05)!.p;
export const EAST = bays(tidy([...find(WALLS, 8.19, -217.31), ...find(WALLS, 2.39, -223.4)]));
export const WEST = bays(tidy([...find(WALLS, -9.09, -216.93), ...find(WALLS, -2.42, -223.48)]));
export const BAYS: { x: number; z: number; r: number; side: number }[] = [[2.22, -229.93, 1], [2.04, -235.7, 1], [-2.27, -230.04, -1], [-2.13, -235.62, -1]].map(([x, z, side]) => ({ x, z, side, r: 0.87 }));
