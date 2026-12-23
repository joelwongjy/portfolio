import { GAUGE, KERB_HEIGHT, type P } from "../../core/plan";
import { EAST, GUTTER, HUB_EAST, HUB_WEST, ISLAND, KERB_WIDTH, LINES, NORTH_EAST, SOUTH, WEST } from "./layout";
import { Field, inside, smooth, type Poly, type Station } from "./shape";

export type Ramp = { x: number; z: number; heading: number; width: number; depth: number };
type Slot = Ramp & { line: Station[]; s: number };
export const HALF = GAUGE / 2;
export const HEAD = 0.058, GROOVE = 0.04, LIP = 0.026, BED = HALF + 0.92;
export const RAIL_TOP = 0.004;
export const FLARE = 0.5, DEPTH = 1.45;
const DIP = 0.04, SPAN = 4.5;

export const kerbs = {
  west: smooth(WEST, 1), east: smooth(EAST, -1), north: smooth(NORTH_EAST, -1), south: smooth(SOUTH, 1, false, 0.8), island: smooth(ISLAND, -1, true), hubWest: smooth(HUB_WEST, 1, false, 0.8), hubEast: smooth(HUB_EAST, -1, false, 0.8),
};
export const tracks = LINES.map((l) => smooth(l.points, 1, false, 0.35).filter((q) => q.z <= l.from + 1 && q.z >= l.to - 1 || l.from === 99 && q.z >= l.to - 1));
const pts = (l: Station[]): Poly => l.map((q) => [q.x, q.z]);
export const road: Poly = [...pts(kerbs.west), ...pts(kerbs.hubWest), ...pts(kerbs.hubEast).reverse(), ...pts(kerbs.north).reverse(), ...pts(kerbs.east).reverse(), ...pts(kerbs.south)];
export const island: Poly = pts(kerbs.island).slice(0, -1);

const X0 = -46, Z0 = -133, W = 369, H = 761, CELL = 0.25;
const edge = new Field(X0, Z0, W, H, CELL, 6);
for (const l of Object.values(kerbs)) for (let i = 1; i < l.length; i++) edge.near(l[i - 1].x, l[i - 1].z, l[i].x, l[i].z, 6);
const lateral = new Field(X0, Z0, W, H, CELL, 3);
for (const l of tracks) for (let i = 1; i < l.length; i++) lateral.near(l[i - 1].x, l[i - 1].z, l[i].x, l[i].z, 3);
const paved = (poly: Poly, invert: boolean) => {
  for (let j = 0; j < H; j++) {
    const z = Z0 + j * CELL + 1e-4, hits: number[] = [];
    for (let i = 0, k = poly.length - 1; i < poly.length; k = i++) { const [ax, az] = poly[i], [bx, bz] = poly[k]; if (az > z !== bz > z) hits.push(((bx - ax) * (z - az)) / (bz - az) + ax); }
    hits.sort((a, b) => a - b);
    let c = 0;
    for (let i = 0; i < W; i++) { while (c < hits.length && hits[c] < X0 + i * CELL) c++; if ((c % 2 === 1) === invert) edge.data[j * W + i] = -Math.abs(edge.data[j * W + i]); }
  }
};
paved(road, false);
{
  const keep = Float32Array.from(edge.data);
  paved(island, true);
  for (let i = 0; i < keep.length; i++) if (keep[i] < 0) edge.data[i] = keep[i];
}
export const kerbDistance = (x: number, z: number) => edge.get(x, z);
export const railDistance = (x: number, z: number) => lateral.get(x, z);

const slot = (line: Station[], x: number, z: number, width: number): Slot => {
  let q = line[0];
  for (const p of line) if (Math.hypot(p.x - x, p.z - z) < Math.hypot(q.x - x, q.z - z)) q = p;
  return { x: q.x, z: q.z, heading: Math.atan2(q.nx, q.nz), width, depth: DEPTH, line: line.filter((p) => Math.abs(p.s - q.s) < width / 2 + FLARE + 2.6), s: q.s };
};
export const slots: Slot[] = [slot(kerbs.west, -5.3, -2.15, 1.5), slot(kerbs.east, 6.35, -3, 1.6), slot(kerbs.west, -4.93, -46.1, 1.8), slot(kerbs.east, 5.75, -41.78, 1.7), slot(kerbs.north, 5.85, -47.86, 1.7)];
export const ramps: Ramp[] = slots.map(({ x, z, heading, width, depth }) => ({ x, z, heading, width, depth }));

const local = (r: Slot, x: number, z: number): P => {
  let best = 1e9, s = 0, t = 0;
  for (let i = 1; i < r.line.length; i++) {
    const a = r.line[i - 1], b = r.line[i], dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1, f = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / l)), ox = x - a.x - dx * f, oz = z - a.z - dz * f, d = Math.hypot(ox, oz);
    if (d < best) { best = d; s = a.s + (b.s - a.s) * f - r.s; t = ox * a.nx + oz * a.nz < 0 ? -d : d; }
  }
  return [s, t];
};
export const drop = (x: number, z: number) => {
  let m = 0;
  for (const r of slots) {
    if (Math.abs(x - r.x) > 3 || Math.abs(z - r.z) > 3) continue;
    const [s, t] = local(r, x, z), side = 1 - Math.min(1, Math.max(0, (Math.abs(s) - r.width / 2) / FLARE));
    if (t < DEPTH) m = Math.max(m, side * (1 - Math.max(0, t) / DEPTH));
  }
  return m;
};
export const camber = (d: number) => -DIP * (1 - Math.min(1, Math.max(0, d) / SPAN)) ** 2;
const TOP = KERB_HEIGHT;
export const deck = (x: number, z: number) => TOP + (0.006 - DIP - TOP) * drop(x, z);
export const base = (x: number, z: number) => { const d = kerbDistance(x, z); return d >= 0 ? camber(d) : deck(x, z); };

export const height = (x: number, z: number) => {
  const y = base(x, z), l = railDistance(x, z);
  if (l > 0.6 || l < 0.36) return y;
  const g = Math.abs(l - HALF + GROOVE / 2), h = Math.abs(l - HALF - HEAD / 2);
  return y + (h < HEAD / 2 ? RAIL_TOP : g < GROOVE ? -0.005 * (1 - g / GROOVE) : 0);
};
export const surface = (x: number, z: number): "road" | "rail" | "pave" | "ramp" => {
  if (kerbDistance(x, z) < 0) return drop(x, z) > 0.03 ? "ramp" : "pave";
  return Math.abs(railDistance(x, z) - HALF) < 0.07 ? "rail" : "road";
};
export { DEPTH as RAMP_DEPTH, GUTTER, KERB_WIDTH, inside };
