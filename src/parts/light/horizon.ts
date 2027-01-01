import * as T from "three";

import { random } from "../../core/tools";
import { clear } from "../chalet/plan";
import { LOOP, levelAt } from "../track/loop";
import { BEAM } from "../track/plan";
import { inSight } from "../track/sight";
import { hex, type Kit, mul, type Rgb } from "./kit";
import { ROOFS, TAKEN } from "./park";

const noise = (x: number, z: number) => Math.sin(x * 0.071 + 1.3) * Math.cos(z * 0.063 - 0.4) + 0.5 * Math.sin(x * 0.17 + z * 0.13) + 0.25 * Math.sin(x * 0.41 - z * 0.37);
const step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const town = (x: number, z: number) => Math.max(Math.abs(x) - 43, -131 - z, z - 58);
const NEXT = { x0: 55, x1: 216, z0: -310, z1: -10 }, LAGOON = { x0: 200, x1: 253, z0: -317, z1: -238 }, PEAK = { x: 102, z: -281, wide: 33 }, NORTH = { x0: -58, x1: 76, z0: -358, z1: -290 }, COURSE = { x0: 165, x1: 257, z0: -385, z1: -310 };
// what the avenue lays down itself by the lagoon: less than the box above, which also keeps the land level round the lane; the land shows as far as this
const LAID = { x0: 200, x1: 247.6, z0: -310, z1: -238 };
const box = (b: typeof NEXT, x: number, z: number) => Math.max(b.x0 - x, x - b.x1, b.z0 - z, z - b.z1);
const WEST = [{ x0: -290, x1: -58, z0: -345, z1: -35 }, { x0: -58, x1: -40, z0: -150, z1: -35 }];
const west = (x: number, z: number) => Math.min(...WEST.map((b) => box(b, x, z)));
const act = (x: number, z: number) => Math.min(Math.max(-56 - x, x - 55, -292 - z, z + 96), box(NORTH, x, z));
const next = (x: number, z: number) => Math.min(box(NEXT, x, z), box(LAGOON, x, z));
const free = (x: number, z: number) => Math.min(next(x, z), box(COURSE, x, z));
const outside = (x: number, z: number) => Math.max(0, Math.min(town(x, z), act(x, z), next(x, z), west(x, z)));
const reach = (x: number, z: number) => Math.hypot(x, z - Math.min(-40, Math.max(-250, z)));
const lane = (x: number, z: number) => step(-280, -290, z) * step(11, 6, Math.abs(x + 0.5)) * step(-345, -330, z);
const HILL = Array.from({ length: Math.ceil(BEAM.length / 2) }, (_, i) => BEAM.flat(i * 2)).filter(([, z]) => z < -330).map(([x, z]) => [x, z, BEAM.y(x, z) - 4]);
const cutting = (x: number, z: number) => (z > -300 || x < 110 ? 1e9 : HILL.reduce((least, [u, v, y]) => Math.min(least, y + Math.max(0, Math.hypot(x - u, z - v) - 7) * 0.8), 1e9));
const sled = (x: number, z: number) => (x < 60 || x > 145 || z < -345 || z > -225 ? 1 : [4.5, 5.5, 6.5, 7.5, 8.5].filter((grow) => clear(x, z, grow)).length / 5);
export const landHeight = (x: number, z: number) => {
  const out = outside(x, z), park = step(-72, -98, z);
  const berm = (2.1 + noise(x, z) * 0.7) * (1 - park) + (0.5 + noise(x, z) * 0.25) * park;
  const high = -0.42 * (1 - park) - 0.06 * park + step(0, 16, out) * berm * (1 - lane(x, z)) + step(0, 60, out) * step(150, 330, reach(x, z)) * (13 + 6 * noise(x * 0.35, z * 0.35));
  const land = Math.min(-0.06 + (high + 0.06) * step(0, 5, box(COURSE, x, z)), cutting(x, z)), kept = sled(x, z);
  return kept < 1 ? Math.min(land, -0.06 + (land + 0.06) * kept) : land;
};
const RAILS = [LOOP, BEAM].flatMap((line) => Array.from({ length: Math.ceil(line.length) }, (_, s) => s).filter((s) => line === BEAM || levelAt(s) > -3).map((s) => line.flat(s)));
const rail = (x: number, z: number) => { let d = 1e9, a = 0, b = 0; for (let i = 0; i < RAILS.length; i++) { const u = RAILS[i][0] - x, v = RAILS[i][1] - z, g = u * u + v * v; if (g < d) { d = g; a = RAILS[i][0]; b = RAILS[i][1]; } } return { d: Math.sqrt(d), a, b }; };
const berth = (size: number) => Math.max(5.5, size * 0.42 + 2.5);

const ground = (k: Kit) => {
  const green = hex("#48622c"), dry = hex("#6a7038"), far = hex("#3f4f35"), path = hex("#8f8478");
  const line = (marks: number[], lo: number, hi: number) => {
    const all = [...marks];
    for (let i = 1; i < marks.length; i++) { const n = Math.ceil((marks[i] - marks[i - 1]) / 6); for (let j = 1; j < n; j++) all.push(marks[i - 1] + ((marks[i] - marks[i - 1]) * j) / n); }
    for (let d = 3, v = marks[0]; v > lo; d *= 1.17) all.push((v -= d));
    for (let d = 3, v = marks[marks.length - 1]; v < hi; d *= 1.17) all.push((v += d));
    return all.sort((a, b) => a - b);
  };
  const xs = line([-290, -58, -56, -43, 43, 55, 76, 80, 84, 88, 92, 96, 100, 104, 108, 112, 116, 120, 124, 165, 200, 216, 247.6, 253, 257], -460, 560), zs = line([-385, -358, -345, -330, -326, -322, -317, -313.5, -310, -292, -290, -238, -150, -131, -96, -35, -10, 58], -720, 420), id = new Map<string, number>();
  const at = (i: number, j: number) => {
    const key = `${i}/${j}`, had = id.get(key);
    if (had !== undefined) return had;
    const x = xs[i], z = zs[j], e = 0.6, nx = landHeight(x - e, z) - landHeight(x + e, z), nz = landHeight(x, z - e) - landHeight(x, z + e), l = Math.hypot(nx, 2 * e, nz);
    const m = Math.min(1, Math.max(0, 0.45 + 0.4 * noise(x * 2.3, z * 2.1))), d = step(120, 260, reach(x, z)), on = lane(x, z);
    const c = green.map((g, n) => { const v = g + (dry[n] - g) * m * 0.7, w = v + (far[n] - v) * d; return w + (path[n] - w) * on; }) as Rgb;
    const n = k.vert([x, landHeight(x, z), z], [nx / l, (2 * e) / l, nz / l], x, z, c, "grass");
    id.set(key, n);
    return n;
  };
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const x = (xs[i] + xs[i + 1]) / 2, z = (zs[j] + zs[j + 1]) / 2;
    if (town(x, z) < 0 || act(x, z) < 0 || Math.min(box(NEXT, x, z), box(LAID, x, z)) < 0 || west(x, z) < 0) continue;
    const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
    k.i.push(a, d, b, d, c, b);
  }
};

const pairs = (f: number[]) => Array.from({ length: f.length / 2 }, (_, i) => new T.Vector2(f[i * 2], f[i * 2 + 1]));
const WALL = ["#c9b79c", "#b8a58c", "#a9b3a4", "#c7a58e", "#b7b2a6", "#94a0a6"].map(hex), ROOF = ["#6d6259", "#5a6468", "#7a5748", "#66705f", "#716a60"].map(hex), TRIM = hex("#ddd3c0"), DARK = hex("#2a2f33");
const middle = (f: number[]) => [0, 1].map((o) => f.reduce((s, v, i) => s + (i % 2 === o ? v : 0), 0) / (f.length / 2));
const KEPT = ROOFS.filter(([, flat]) => { const [x, z] = middle(flat); return west(x, z) > 0 && box(NORTH, x, z) > 0 && box(COURSE, x, z) > 0 && pairs(flat).every((q) => clear(q.x, q.y, 0.5)) && clear(x, z, 2); });
const roofs = (k: Kit) => KEPT.forEach(([h, flat, n]) => {
  const p = pairs(flat), cx = p.reduce((s, q) => s + q.x, 0) / p.length, cz = p.reduce((s, q) => s + q.y, 0) / p.length, y = landHeight(cx, cz) - 1.2, top = h + 0.6, wall = WALL[n % WALL.length], roof = ROOF[(n * 3) % ROOF.length];
  const mean = p.reduce((s, q) => s + Math.hypot(q.x - cx, q.y - cz), 0) / p.length, round = p.length > 7 && p.every((q) => Math.abs(Math.hypot(q.x - cx, q.y - cz) - mean) < mean * 0.09);
  if (round) {
    k.at(cx, y, cz, 0, () => {
      const cream = hex("#e6dcc4"), teal = hex("#6f9c9a"), rose = hex("#b9726a"), eave = 5.4;
      k.lathe([[mean * 0.96, 0], [mean * 0.96, 1.5], [0, 1.5]], hex("#8d7f70"), "plain", 32);
      k.lathe([[mean * 0.3, 1.5], [mean * 0.3, eave]], rose, "plain", 20);
      k.ring(18, mean * 0.9, (i) => { k.lathe([[0.13, 1.5], [0.13, eave]], cream, "plain", 6); k.box(0, eave - 0.55, 0, (Math.PI * 2 * mean * 0.9) / 18 + 0.1, 0.7, 0.12, i % 2 ? cream : rose); });
      k.ring(18, mean * 0.66, () => k.box(0, 2 + 0.5, 0, 0.35, 0.8, 1.3, cream));
      k.lathe([[mean, eave - 0.05], [0.2, eave - 0.1]].reverse() as [number, number][], hex("#54483f"), "plain", 32);
      k.lathe([[mean, eave - 0.1], [mean * 1.04, eave + 0.25], [mean * 0.62, eave + 2.1], [mean * 0.3, eave + 3.5], [0.35, eave + 4.6], [0.35, eave + 5.1], [0, eave + 6.6]], teal, "slate", 36);
    });
    return;
  }
  const outer = p.map((q) => [q.x, q.y] as const);
  outer.forEach((a, i) => {
    const b = outer[(i + 1) % outer.length], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (long < 0.05) return;
    const nx = (b[1] - a[1]) / long, nz = -(b[0] - a[0]) / long;
    const quad = (y0: number, y1: number, s0: number, s1: number, o: number, c: Rgb, kind: "clap" | "plain") => { const x = (s: number) => a[0] + (b[0] - a[0]) * (s / long) + nx * o, z = (s: number) => a[1] + (b[1] - a[1]) * (s / long) + nz * o; k.poly([[x(s1), y + y0, z(s1)], [x(s0), y + y0, z(s0)], [x(s0), y + y1, z(s0)], [x(s1), y + y1, z(s1)]], c, kind); };
    quad(0, top, 0, long, 0, wall, n % 3 ? "plain" : "clap");
    quad(top - 0.55, top + 0.12, -0.12, long + 0.12, 0.16, TRIM, "plain");
    const count = Math.floor(long / 4.2);
    for (let w = 0; w < count; w++) { const s = ((w + 0.5) / count) * long; quad(top - 3.1, top - 1.3, s - 0.75, s + 0.75, 0.04, TRIM, "plain"); quad(top - 3, top - 1.4, s - 0.62, s + 0.62, 0.07, DARK, "plain"); }
  });
  const pitch = p.length < 16 ? 2.2 : 1.1, area = T.ShapeUtils.triangulateShape(p, []), lift = (q: T.Vector2) => { let d = 1e9; p.forEach((a, i) => { const b = p[(i + 1) % p.length], e = b.clone().sub(a), t = Math.min(1, Math.max(0, q.clone().sub(a).dot(e) / Math.max(1e-6, e.lengthSq()))); d = Math.min(d, q.distanceTo(a.clone().addScaledVector(e, t))); }); return Math.min(pitch, d * 0.55); };
  const split = (a: T.Vector2, b: T.Vector2, c: T.Vector2, deep: number) => {
    const ab = a.distanceTo(b), bc = b.distanceTo(c), ca = c.distanceTo(a), most = Math.max(ab, bc, ca);
    if (deep && most > 7) { if (most === ab) { const m = a.clone().lerp(b, 0.5); split(a, m, c, deep - 1); split(m, b, c, deep - 1); } else if (most === bc) { const m = b.clone().lerp(c, 0.5); split(a, b, m, deep - 1); split(a, m, c, deep - 1); } else { const m = c.clone().lerp(a, 0.5); split(a, b, m, deep - 1); split(m, b, c, deep - 1); } return; }
    const turn = (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x), v = (q: T.Vector2): [number, number, number] => [q.x, y + top + lift(q), q.y];
    k.poly(turn > 0 ? [v(a), v(c), v(b)] : [v(a), v(b), v(c)], mul(roof, 0.92 + 0.16 * (n % 2)), "slate");
  };
  for (const [a, b, c] of area) split(p[a], p[b], p[c], 7);
});

const SOLID = [...KEPT.map((r) => r[1]), ...TAKEN];
const built = (x: number, z: number) => SOLID.some((f) => { let hit = false; for (let i = 0, j = f.length - 2; i < f.length; j = i, i += 2) if (f[i + 1] > z !== f[j + 1] > z && x < ((f[j] - f[i]) * (z - f[i + 1])) / (f[j + 1] - f[i + 1]) + f[i]) hit = !hit; return hit; });

export type Tree = { x: number; z: number; y: number; size: number; cell: number };
export const plantTrees = () => {
  const r = random(911), list: Tree[] = [], range = (a: number, b: number) => a + r() * (b - a);
  const put = (x: number, z: number, size: number, cell: number) => { if (z > -92 && act(x, z) > 0) list.push({ x, z, y: Math.max(0, landHeight(x, z)) - 0.12, size, cell }); };
  const leafy = () => [0, 1, 2, 3, 4, 0, 1][Math.floor(r() * 7)];
  for (let i = 0; i < 130; i++) { const a = (i / 130) * Math.PI * 2 + range(-0.05, 0.05), d = range(112, 152), x = Math.cos(a) * d * 0.72, z = Math.sin(a) * d - 42; if (Math.hypot(x, z + 152) > 25) put(x, z, range(9, 19) * (0.85 + 0.3 * r()), r() < 0.2 ? 5 : leafy()); }
  for (let i = 0; i < 150; i++) { const a = (i / 150) * Math.PI * 2 + range(-0.05, 0.05), d = range(160, 220); put(Math.cos(a) * d * 0.8, Math.sin(a) * d - 42, range(15, 24), r() < 0.35 ? 5 : leafy()); }
  for (const s of [-1, 1]) for (let i = 0; i < 16; i++) put(s * range(47, 62), 2 + i * 4 + range(-1.5, 1.5), range(11, 17), r() < 0.2 ? 5 : leafy());
  for (let i = 0; i < 24; i++) put((i - 11.5) * 4.4 + range(-1.5, 1.5), range(60, 68), range(12, 18), r() < 0.25 ? 5 : leafy());
  for (const s of [-1, 1]) for (let i = 0; i < 14; i++) put(s * range(44, 58), -4 - i * 7 + range(-2, 2), range(10, 16), leafy());

  const add = (x: number, z: number, size: number, cell: number, clear = 2.5) => {
    const base = Math.hypot(x - PEAK.x, z - PEAK.z), room = act(x, z) > size * 0.3 && Math.min(town(x, z), act(x, z)) > 2 && lane(x, z) < 0.05 && base > PEAK.wide * 0.9;
    if (room && ![[0, 0], [clear, 0], [-clear, 0], [0, clear], [0, -clear]].some(([a, b]) => built(x + a, z + b))) list.push({ x, z, y: Math.max(-0.05, landHeight(x, z)) - 0.12, size, cell });
  };
  for (const [off, gap, lo, hi] of [[5, 5.5, 8, 13], [13, 6, 11, 17], [26, 7, 13, 19], [44, 8, 15, 22], [70, 9, 16, 24], [100, 10, 18, 26]]) {
    for (const s of [-1, 1]) for (let z = -98; z > -300 - off; z -= gap) add(s < 0 ? -56 - off + range(-3, 3) : 54 + off + range(-3, 3), z + range(-2, 2), range(lo, hi), r() < 0.25 ? 5 : leafy());
    for (let x = -56 - off; x < 54 + off; x += gap) add(x + range(-2, 2), -294 - off + range(-3, 3), range(lo, hi), r() < 0.25 ? 5 : leafy());
  }
  for (let i = 0; i < 54; i++) { const a = range(0, 1) * Math.PI * 2, d = PEAK.wide * range(0.95, 1.25); add(PEAK.x + Math.cos(a) * d, PEAK.z + Math.sin(a) * d, range(7, 14), 5, 0.5); }
  for (let i = 0; i < 90; i++) add(range(0, 1) < 0.5 ? range(-66, -58) : range(56, 64), range(-296, -98), range(2.2, 4), 7, 1);
  for (let i = 0; i < 40; i++) add(range(61, 72), range(-276, -238), range(22, 27), r() < 0.2 ? 5 : leafy(), 1.5);
  const kept = list.filter((t) => west(t.x, t.z) > 0 && next(t.x, t.z) > 2 && box(COURSE, t.x, t.z) > t.size * 0.28), belt = (x: number, z: number, size: number) => { if (free(x, z) > size * 0.28 && act(x, z) > 2 && !built(x, z)) kept.push({ x, z, y: Math.max(-0.05, landHeight(x, z)) - 0.12, size, cell: r() < 0.3 ? 5 : leafy() }); };
  for (const [off, gap, lo, hi] of [[6, 5.5, 9, 14], [15, 6.5, 13, 19], [28, 8, 17, 24], [46, 10, 20, 27]]) {
    for (let z = 10; z > -238; z -= gap) belt(216 + off + range(-2, 2), z + range(-2, 2), range(lo, hi));
    for (let z = -232; z > -330 - off; z -= gap) belt(253 + off + range(-2, 2), z + range(-2, 2), range(lo, hi));
    for (let x = 124; x < 250 + off; x += gap) belt(x + range(-2, 2), -310 - off + range(-2, 2), range(lo, hi));
    for (let x = 60; x < 218 + off; x += gap) belt(x + range(-2, 2), -10 + off + range(-2, 2), range(lo, hi));
  }
  for (const [off, gap, lo, hi] of [[7, 6, 11, 16], [17, 7, 15, 21], [30, 9, 18, 26]]) {
    for (let x = 118; x < 262 + off; x += gap) belt(x + range(-2, 2), -385 - off + range(-2, 2), range(lo, hi));
    for (let z = -304; z > -390 - off; z -= gap) belt(257 + off + range(-2, 2), z + range(-2, 2), range(lo, hi));
  }
  const legal = (t: Tree) => west(t.x, t.z) > 0 && (t.z > -92 || (act(t.x, t.z) > 1 && free(t.x, t.z) > t.size * 0.28 && !built(t.x, t.z)));
  const open = (t: Tree) => rail(t.x, t.z).d >= berth(t.size) && clear(t.x, t.z, t.size * 0.3) && !inSight(t.x, t.z, t.size * 0.42, t.y + t.size);
  return kept.flatMap((t) => {
    if (open(t)) return [t];
    for (const scale of [1, 0.8, 0.62]) for (let far = 1; far < 15; far += 1.5) for (let k = 0; k < 12; k++) {
      const { a, b } = rail(t.x, t.z), turn = Math.atan2(t.z - b, t.x - a) + (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 0.52, x = t.x + Math.cos(turn) * far, z = t.z + Math.sin(turn) * far, moved = { ...t, x, z, size: t.size * scale, y: Math.max(-0.05, landHeight(x, z)) - 0.12 };
      if (open(moved) && legal(moved)) return [moved];
    }
    return [];
  });
};

export const buildHorizon = (k: Kit) => {
  ground(k);
  roofs(k);
};
