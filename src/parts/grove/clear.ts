import { pace } from "../../core/pace";
import type { Solid } from "../../core/types";
import { levelAt, LOOP } from "../track/loop";
import { LANE } from "../avenue/plan";
import { smooth } from "../hub/shape";
import { monoFloors, moverFloors } from "../stations/rides";
import { BEAM } from "../track/plan";
import { SIGHT } from "../track/sight";
import { Area, walk } from "./space";
import type { Plant, Shape } from "./weave";

type Spot = { x: number; z: number; r: number; y0: number; y1: number };
const CELL = 12, SLACK = 0.25, grid = new Map<string, Spot[]>();
const mark = (x: number, z: number, r: number, y0: number, y1: number) => { const key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`; grid.set(key, [...(grid.get(key) ?? []), { x, z, r, y0, y1 }]); };
for (let s = 0; s < BEAM.length; s += 0.8) { const [x, y, z] = BEAM.at(s); mark(x, z, 1.9, y - 0.9, y + 3); }
for (const c of SIGHT) mark(c.x, c.z, c.r, c.y0, c.y1);     // and the way of the camera that follows it
for (let s = 0; s < LOOP.length; s += 0.8) { const [x, z] = LOOP.flat(s), y = levelAt(s); mark(x, z, 1.5, y - 0.1, y + 2.5); }
for (const f of [...monoFloors(() => false), ...moverFloors(() => 0, () => 0)]) {
  const a = new Area(f.edge), at = (x: number, z: number) => { const y = typeof f.y === "number" ? f.y : f.y(x, z); mark(x, z, 0.45, y - 0.1, y + 2.5); };
  for (let x = a.x0 + 0.3; x < a.x1; x += 0.6) for (let z = a.z0 + 0.3; z < a.z1; z += 0.6) if (a.has(x, z)) at(x, z);
}
walk(LANE, 0.7, (x, z) => mark(x, z, 2.25, -1, 3.4));
for (const q of smooth(LANE, 0.7, false, 2.2, 3)) mark(q.x, q.z, 2.25, -1, 3.4);
for (let x = 198; x < 203.6; x += 0.5) for (let z = -242; z < -235.9; z += 0.5) mark(x, z, 0.36, -1, 3.4);
export const close = (x: number, z: number, reach: number) => {
  const out: Spot[] = [], n = Math.ceil((reach + 2) / CELL), i = Math.floor(x / CELL), j = Math.floor(z / CELL);
  for (let a = i - n; a <= i + n; a++) for (let b = j - n; b <= j + n; b++) for (const s of grid.get(`${a},${b}`) ?? []) if (Math.hypot(s.x - x, s.z - z) < reach + s.r) out.push(s);
  return out;
};

const flat = new WeakMap<Shape, Float32Array>();
const points = (s: Shape) => {
  let had = flat.get(s);
  if (!had) { const p = s.geometry.attributes.position; had = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { had[i * 3] = p.getX(i); had[i * 3 + 1] = p.getY(i); had[i * 3 + 2] = p.getZ(i); } flat.set(s, had); }
  return had;
};
const BIN = 0.4, shells = new WeakMap<Shape, number[]>();
const shell = (s: Shape) => {
  const had = shells.get(s); if (had) return had;
  const p = s.geometry.attributes.position, out: number[] = [];
  for (let i = 0; i < p.count; i++) { const k = Math.max(0, Math.floor(p.getY(i) / BIN)); out[k] = Math.max(out[k] ?? 0, Math.hypot(p.getX(i), p.getZ(i))); }
  const full = Array.from(out, (v) => v ?? 0); shells.set(s, full); return full;
};
export const hits = (shape: Shape, p: { x: number; y: number; z: number; size: number; yaw: number }) => {
  const rings = shell(shape), wide = Math.max(...rings) * p.size + SLACK;
  const maybe = close(p.x, p.z, wide).filter((s) => { const d = Math.hypot(s.x - p.x, s.z - p.z) - s.r; return rings.some((v, k) => v && v * p.size + SLACK > d && p.y + k * BIN * p.size - SLACK < s.y1 && p.y + (k + 1) * BIN * p.size + SLACK > s.y0); });
  if (!maybe.length) return maybe;
  const at = points(shape), c = Math.cos(p.yaw) * p.size, v = Math.sin(p.yaw) * p.size, y0 = Math.min(...maybe.map((s) => s.y0)) - SLACK, y1 = Math.max(...maybe.map((s) => s.y1)) + SLACK, found = new Set<Spot>(), open = maybe.slice();
  for (let i = 0; i < at.length; i += 3) {
    const y = p.y + at[i + 1] * p.size; if (y < y0 || y > y1) continue;
    const a = at[i], b = at[i + 2], x = p.x + a * c + b * v, z = p.z - a * v + b * c;
    for (let k = open.length - 1; k >= 0; k--) { const s = open[k], dx = x - s.x, dz = z - s.z, r = s.r + SLACK; if (dx * dx + dz * dz < r * r && y > s.y0 - SLACK && y < s.y1 + SLACK) { found.add(s); open.splice(k, 1); } }
    if (!open.length) break;
  }
  return [...found];
};
export type Moved = { shrunk: number; moved: number; cut: number };
export const prune = async (shapes: Shape[], plants: Plant[], solids: Solid[], spare?: Set<number>): Promise<Moved> => {
  const count = { shrunk: 0, moved: 0, cut: 0 }, keep: Plant[] = [];
  for (const p of plants) {
    if (pace.due()) await pace.rest();
    const shape = shapes[p.shape], was = [p.x, p.z], own = solids.findIndex((s) => "r" in s && Math.hypot(s.x - p.x, s.z - p.z) < 0.02);
    let bad = hits(shape, p);
    if (!bad.length || spare?.has(p.shape)) { keep.push(p); continue; }
    const full = p.size, near = p.near;
    const fit = (low: number) => { for (let k = 1; k >= low; k -= 0.08) { p.size = full * k; if (!hits(shape, p).length) { p.near = near * k; return true; } } return false; };
    let ok = fit(0.7);
    if (ok) count.shrunk++;
    else {
      const w = bad.reduce((a, s) => (Math.hypot(s.x - p.x, s.z - p.z) < Math.hypot(a.x - p.x, a.z - p.z) ? s : a)), dx = p.x - w.x, dz = p.z - w.z, l = Math.hypot(dx, dz) || 1;
      for (let step = 0.5; !ok && own < 0 && step <= 4; step += 0.5) { p.x = was[0] + (dx / l) * step; p.z = was[1] + (dz / l) * step; ok = fit(0.7); }
      if (ok) count.moved++; else { p.x = was[0]; p.z = was[1]; ok = fit(0.4); if (ok) count.shrunk++; else count.cut++; }
    }
    if (ok) keep.push(p);
    if (own >= 0) { if (!ok) solids.splice(own, 1); else { const s = solids[own]; if ("r" in s) s.r *= p.size / full; } }
  }
  plants.splice(0, plants.length, ...keep);
  return count;
};
