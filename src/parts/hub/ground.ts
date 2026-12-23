import { deck as bridge, FLOOR, WATER_LEVEL } from "../../core/castle-plan";
import { GAUGE, KERB_HEIGHT, type P } from "../../core/plan";
import { beds, castle, decks, footbridges, inner, mainBridge, outer, outline, rocks, sideBridges, tracks, water } from "./plan";
import { ccw, Field, inside, type Poly, type Station } from "./shape";

export type Ramp = { x: number; z: number; heading: number; width: number; depth: number };
export type Slot = Ramp & { flare: number; line: Station[]; s: number };
export const KERB_WIDTH = 0.3, GUTTER = 0.3, HALF = GAUGE / 2, HEAD = 0.058, GROOVE = 0.04, LIP = 0.026, BED = HALF + 0.92, RAIL_TOP = 0.004;
const DIP = 0.04, SPAN = 4.5, FLUSH = 0.006 - DIP;

export const roadOuter: Poly = outline([...outer, outer[0]]);
export const island: Poly = outline(inner);
const X0 = -36, Z0 = -208, W = 289, H = 321, CELL = 0.25;
const edge = new Field(X0, Z0, W, H, CELL, 7);
for (const l of [outer, inner]) for (let i = 1; i < l.length; i++) edge.near(l[i - 1].x, l[i - 1].z, l[i].x, l[i].z, 7);
const lateral = new Field(X0, Z0, W, H, CELL, 3);
for (const l of tracks) for (let i = 1; i < l.length; i++) lateral.near(l[i - 1].x, l[i - 1].z, l[i].x, l[i].z, 3);
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X0 + i * CELL, z = Z0 + j * CELL; if (z < -131 && (!inside(roadOuter, x, z) || inside(island, x, z))) edge.data[j * W + i] *= -1; else if (z >= -131 && (x < -4.2 || x > 3.5)) edge.data[j * W + i] *= -1; }
const held = (x: number, z: number) => x > X0 && x < X0 + (W - 1) * CELL && z > Z0 && z < Z0 + (H - 1) * CELL;
export const kerbDistance = (x: number, z: number) => (held(x, z) ? edge.get(x, z) : -7);
export const railDistance = (x: number, z: number) => (held(x, z) ? lateral.get(x, z) : 3);

const bank = new Field(-66, -258, 254, 218, 0.5, 6);
for (const w of water) w.forEach((a, i) => { const b = w[(i + 1) % w.length]; bank.near(a[0], a[1], b[0], b[1], 6); });
export const bankDistance = (x: number, z: number) => (x > -66 && x < 60 && z > -257 && z < -150 ? bank.get(x, z) : 6);

const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const level = (x: number, z: number) => {
  const rise = Math.abs(x) < 15 ? ease(-243, -250, z) : ease(-243.5, -257, z);
  return KERB_HEIGHT * ease(4.5, 17, Math.hypot(x, z + 222.5)) * (1 - ease(38, 50, x)) * (1 - rise) + FLOOR * rise;
};

const slot = (line: Station[], x: number, z: number, width: number, depth = 1.45, flare = 0.5, pick = line): Slot => {
  let q = pick[0];
  for (const p of pick) if (Math.hypot(p.x - x, p.z - z) < Math.hypot(q.x - x, q.z - z)) q = p;
  return { x: q.x, z: q.z, heading: Math.atan2(q.nx, q.nz), width, depth, flare, line: line.filter((p) => Math.abs(p.s - q.s) < width / 2 + flare + 3.5), s: q.s };
};
const round = (l: Station[]): Station[] => { const n = l.length - 1, total = l[n].s; return [...l.slice(0, n).map((q) => ({ ...q, s: q.s - total })), ...l.slice(0, n), ...l.map((q) => ({ ...q, s: q.s + total }))]; };
const ring = round(inner);
export const slots: Slot[] = [
  slot(outer, -4.15, -138, 2.2), slot(outer, 3.35, -138, 2.2), slot(outer, -29.9, -172.2, 4.4, 2.4, 0.9), slot(outer, 29.5, -172.2, 4.2, 2.4, 0.9),
  slot(outer, -21.8, -192.2, 2.6), slot(outer, -23.4, -153.6, 2.6), slot(outer, 22.4, -152.9, 2.6), slot(outer, 0, -201.75, 15, 4.5, 2.5), slot(outer, 18.1, -194.9, 6.4, 3.4, 1.2),
  slot(ring, 0.2, -150.2, 4.6, 1.6, 0.8, inner), slot(ring, 0, -192.93, 3.6, 1.6, 0.8, inner), slot(ring, 21.84, -172.2, 3.4, 1.6, 0.8, inner), slot(ring, -21.1, -172.2, 3.4, 1.6, 0.8, inner),
];
export const ramps: Ramp[] = slots.map(({ x, z, heading, width, depth }) => ({ x, z, heading, width, depth }));
export const wide = (q: Slot) => q.depth > 2;
export const local = (r: Slot, x: number, z: number): P => {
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
    const reach = r.width / 2 + r.flare + r.depth;
    if (Math.abs(x - r.x) > reach || Math.abs(z - r.z) > reach) continue;
    const [s, t] = local(r, x, z), side = 1 - Math.min(1, Math.max(0, (Math.abs(s) - r.width / 2) / r.flare));
    if (t < r.depth && t > -0.8) m = Math.max(m, side * (1 - Math.max(0, t) / r.depth));
  }
  return m;
};
export const camber = (d: number) => -DIP * (1 - Math.min(1, Math.max(0, d) / SPAN)) ** 2;
export const deck = (x: number, z: number) => { const y = level(x, z); return y + (FLUSH - y) * drop(x, z); };
export const base = (x: number, z: number) => { const d = kerbDistance(x, z); return d >= 0 ? camber(d) : deck(x, z); };

const bounds = (p: Poly) => { const xs = p.map((q) => q[0]), zs = p.map((q) => q[1]); return [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; };
const area = (p: Poly) => { const poly = ccw(p), b = bounds(poly); return (x: number, z: number) => x > b[0] && x < b[1] && z > b[2] && z < b[3] && inside(poly, x, z); };
const [wet, side, keep, plot] = [water.map(area), [...sideBridges, ...decks].map(area), area(castle), beds.map((b) => area(outline(b.line)))];
export const onWater = (x: number, z: number) => wet.some((f) => f(x, z));
const spans = mainBridge.map(area), over = (x: number, z: number) => (Math.abs(x) < 2.36 && z < -236 && z > -242) || spans.some((f) => f(x, z));
export const inBed = (x: number, z: number) => plot.some((f) => f(x, z));
const toe = (x: number, z: number) => x > 3 && x < 15 && z > -249 && z < -238.5;
export const soil = (x: number, z: number) => Math.min(level(x, z) + 0.045, toe(x, z) ? (onWater(x, z) ? -1.3 : bankDistance(x, z) * 1.15 - 1.05) : bankDistance(x, z) * 0.32 - 0.012);
const stones = rocks.map(area);
const plank = (x: number, z: number) => {
  for (const { a, b, wide } of footbridges) {
    const [u, v] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(u, v), t = ((x - a[0]) * u + (z - a[1]) * v) / (l * l);
    if (t > 0 && t < 1 && Math.abs((x - a[0]) * v - (z - a[1]) * u) / l < wide / 2) return 0.012 + Math.sin(t * Math.PI) * 0.1;
  }
  return -9;
};
export const height = (x: number, z: number) => {
  if (over(x, z)) return bridge(z);
  const wood = plank(x, z);
  if (wood > -9) return onWater(x, z) || inBed(x, z) || stones.some((f) => f(x, z)) ? wood : Math.max(level(x, z), wood);
  if (side.some((f) => f(x, z))) return level(x, z);
  if (keep(x, z)) return z > -243 ? bridge(z) : FLOOR;
  if (onWater(x, z)) return WATER_LEVEL;
  if (inBed(x, z)) return soil(x, z);
  const y = base(x, z), l = railDistance(x, z);
  if (l > 0.6 || l < 0.36) return y;
  const g = Math.abs(l - HALF + GROOVE / 2), h = Math.abs(l - HALF - HEAD / 2);
  return y + (h < HEAD / 2 ? RAIL_TOP : g < GROOVE ? -0.005 * (1 - g / GROOVE) : 0);
};
export const surface = (x: number, z: number): "road" | "rail" | "pave" | "ramp" => {
  if (kerbDistance(x, z) < 0) return drop(x, z) > 0.03 ? "ramp" : "pave";
  return Math.abs(railDistance(x, z) - HALF) < 0.07 ? "rail" : "road";
};
