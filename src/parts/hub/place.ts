import { CatmullRomCurve3, Vector3 } from "three";

import { BLOCKS, BUILDINGS, FENCES, HUB_BENCHES, HUB_BOXES, HUB_HYDRANTS, HUB_LAMPS, HUB_POLES, WALLS } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import type { Solid } from "../../core/types";
import { almonds, lemonade } from "./carts";
import * as G from "./ground";
import { Kit, type Hue } from "./kit";
import { beds, inner, open as unclosed, outer } from "./plan";
import { BUFF, coping, courses, Path, pier, STONES, type Rock } from "./rock";
import { type Item, spread } from "./lod";
import { inside, type Station } from "./shape";
import type { V } from "./soup";
import * as O from "./things";

const floor = (x: number, z: number) => (G.onWater(x, z) ? G.level(x, z) : G.inBed(x, z) ? Math.max(G.soil(x, z), G.level(x, z) - 0.1) : G.base(x, z));
const free = (x: number, z: number) => !G.inBed(x, z) && !G.onWater(x, z) && G.kerbDistance(x, z) < -0.1 && Math.abs(x) < 57;
const thin = (l: Station[], step: number) => { const out: Station[] = [l[0]]; for (let i = 1; i < l.length - 1; i++) { const q = l[i], o = out[out.length - 1]; if (Math.hypot(q.x - o.x, q.z - o.z) > step || (q.nx * o.nx + q.nz * o.nz < 0.93 && Math.hypot(q.x - o.x, q.z - o.z) > 0.25)) out.push(q); } out.push(l[l.length - 1]); return out; };

const GLOBE = new Map<number, Hue | null>(([[17, "pink"], [83, "pink"], [76, "mixed"], [86, "mixed"], [81, "mixed"], [85, "pink"], [87, "mixed"], [88, "pink"], [109, "warm"], [110, "warm"], [111, "warm"], [112, "warm"], [7, "pink"], [102, "pink"], [99, "mixed"], [21, "mixed"], [46, "pink"], [48, "mixed"], [27, "pink"], [74, "mixed"]] as [number, Hue][]).concat([5, 23, 108, 15, 55, 56, 100, 101, 113, 114, 115, 116, 90, 91, 92, 93, 94, 95, 70].map((i) => [i, null as unknown as Hue])));
const PARK = [75, 77, 78, 79, 80, 82, 84, 89], TORCH = [9, 96, 39, 40, 1, 36, 0, 2, 97, 35, 18, 47, 28, 29, 30, 31, 32, 98, 62, 63, 57, 58, 59, 60, 61, 105, 106, 107, 25], ON_PIER = [8, 10, 11, 14];
const OTHERS = new Set([65, 9, 10, 12, 13, 17, 18, 32, 33, 6, 15, 54, 59, 60, 61, 48, 49]);

const AREAS: [number, number, number, number][] = [[-25, 0, -172, -100], [0, 25, -172, -100], [-25, 0, -206, -172], [0, 25, -206, -172], [-25, 25, -243, -206], [-25, 25, -300, -243], [-70, -25, -300, -100], [25, 70, -300, -100]];
const zone = (x: number, z: number) => AREAS.findIndex(([a, b, c, d]) => x >= a && x < b && z > c && z <= d);
type Pair = Kit[];
const set = () => [1, 0.4, 0.15].map((fine) => new Kit(fine));

export const furnish = (rock: Rock) => {
  const zones: Pair[] = AREAS.map(set);
  const solids: Solid[] = [], benches: { x: number; z: number; yaw: number }[] = [], r = zones[0][0].ware.r;
  const items: Item[][] = AREAS.map(() => []);
  const track = (n: number, draw: (k: Kit, i: number) => void) => { const from = zones[n].map((k) => k.ware.i.length); zones[n].forEach(draw); const w = zones[n].map((k) => k.ware); if (w[0].i.length > from[0]) items[n].push({ ...spread(w[0].p, w[0].i, from[0], w[0].i.length), levels: w.map((s, i): [number, number] => [from[i], s.i.length - from[i]]) }); };
  const both = (x: number, z: number, make: (k: Kit) => void) => { const s = Math.floor(r() * 1e6); track(zone(x, z), (k) => { k.ware.r = k.leaf.r = k.print.r = random(s); make(k); }); };
  const stamp = (o: Pair, x: number, y: number, z: number, yaw: number, lean = 0) => track(zone(x, z), (k, i) => k.stamp(o[i], x, y, z, yaw, lean));
  const proto = (make: (k: Kit) => void, seed: number): Pair => set().map((p) => { p.ware.r = p.leaf.r = p.print.r = random(seed * 77); make(p); return p; });
  const round = (x: number, z: number, size: number) => solids.push({ x, z, r: size });
  const line = (a: P, b: P) => solids.push({ a, b });
  round(-9.7, -156.7, 0.45); round(21.9, -256.2, 0.4);

  const globes = new Map<string, Pair>(), bare = proto((q) => O.globe(q, null), 0);
  for (const [i, hue] of GLOBE) { const [x, z] = HUB_LAMPS[i], key = String(hue); if (hue && !globes.has(key)) globes.set(key, proto((q) => O.globe(q, hue), 3)); stamp(hue ? globes.get(key)! : bare, x, floor(x, z), z, r() * 6, (r() - 0.5) * 0.012); round(x, z, 0.36); }
  const park = [proto((q) => O.lantern(q, "mixed"), 1), proto((q) => O.lantern(q, "pink"), 2)];
  PARK.forEach((i, j) => { const [x, z] = HUB_LAMPS[i]; stamp(park[j % 2], x, floor(x, z), z, Math.atan2(x - 0, z + 172) + Math.PI / 2); round(x, z, 0.3); });
  const tall = proto((q) => O.torch(q, true), 1), short = proto((q) => O.torch(q, false), 1);
  for (const i of TORCH) { const [x, z] = HUB_LAMPS[i]; stamp(tall, x, floor(x, z), z, r()); round(x, z, 0.24); }

  const seat = proto(O.bench, 1);
  const sit = (x: number, z: number, yaw: number, wood = true) => { benches.push({ x, z, yaw }); if (wood) stamp(seat, x, floor(x, z), z, yaw); const [c, s] = [Math.cos(yaw) * 0.95, Math.sin(yaw) * 0.95]; line([x - c, z + s], [x + c, z - s]); };
  const open = (x: number, z: number) => { let best = 0, far = -1; for (let j = 0; j < 24; j++) { const a = (j / 24) * Math.PI * 2; let d = 0; for (const e of [-0.35, 0, 0.35]) for (let t = 0.6; t < 6 && free(x + Math.sin(a + e) * t, z + Math.cos(a + e) * t); t += 0.4) d += e ? 0.6 : 1; if (d > far) { far = d; best = a; } } return best; };
  HUB_BENCHES.forEach(([x, z], i) => { if (i > 3) { const yaw = i > 9 ? Math.PI : open(x, z), q = free(x, z) ? 0.35 : 0.75; sit(x + Math.sin(yaw) * q, z + Math.cos(yaw) * q, yaw); } });
  const rows: [P, P, number[]][] = [[[-2.39, -164.32], [-3.68, -153.63], [0.2, 0.4, 0.6, 0.8]], [[2.33, -164.13], [3.73, -153.52], [0.2, 0.4, 0.6, 0.8]], [[-3.08, -190.35], [-2.06, -179.52], [0.3, 0.68]], [[2.94, -190.32], [1.57, -179.61], [0.3, 0.68]], [[-18.51, -168.32], [-7.76, -170.45], [0.34, 0.68]], [[-18.62, -175.73], [-7.62, -174.05], [0.34, 0.68]], [[18.5, -169.13], [7.84, -170.09], [0.34, 0.68]], [[18.47, -174.85], [7.91, -173.44], [0.34, 0.68]]];
  for (const [a, b, at] of rows) for (const f of at) { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), m: P = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; let n: P = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; if (Math.abs(a[0] - b[0]) < 4 ? n[0] * m[0] > 0 : n[1] * (m[1] + 172) > 0) n = [-n[0], -n[1]]; sit(m[0] + n[0] * 0.52, m[1] + n[1] * 0.52, Math.atan2(n[0], n[1])); }

  const pen = unclosed(BUILDINGS[40].p), middle: P = [46.2, -183.2];
  both(...middle, (k) => O.pen(k, pen, pen.length - 1, G.level(...middle)));
  both(44.1, -184.9, (k) => k.put(44.1, floor(44.1, -184.9), -184.9, 0.6, () => O.sail(k)));
  pen.forEach((a, i) => line(a, pen[(i + 1) % pen.length]));

  const edges = beds.map((b) => b.line);
  const beside = (x: number, z: number, off: number) => { let best = 1e9, out = { x, z, yaw: 0 }; for (const l of edges) for (const q of l) { const d = Math.hypot(q.x - x, q.z - z); if (d < best) for (const e of [off, -off]) if (free(q.x + q.nx * e, q.z + q.nz * e)) { best = d; out = { x: q.x + q.nx * e, z: q.z + q.nz * e, yaw: Math.atan2(q.nx * e, q.nz * e) }; } } return out; };
  const bin = proto(O.bin, 1), bins: P[] = [[5.7, -153.6], [-5.8, -154.2], [17.9, -166.8], [-17.8, -178.4], [5.4, -190.2], [-5.9, -189.9], [9.2, -141], [-9.6, -140.4], [15.8, -204.8], [-20.6, -201.2], [24, -198.6], [-26.5, -211.5], [30.5, -221], [6.5, -259], [-8.5, -262], [38.6, -205.5]];
  bins.forEach(([x, z], j) => { const q = beside(x, z, 0.46), n = j % 3 ? 2 : 1; for (let e = 0; e < n; e++) { const u = (e - (n - 1) / 2) * 0.62, [bx, bz] = [q.x + Math.cos(q.yaw) * u, q.z - Math.sin(q.yaw) * u]; stamp(bin, bx, floor(bx, bz), bz, q.yaw + (r() - 0.5) * 0.08); round(bx, bz, 0.34); } });
  const one = (make: (k: Kit) => void, x: number, z: number, yaw: number, size: number) => { both(x, z, (k) => k.put(x, floor(x, z), z, yaw, () => make(k))); round(x, z, size); };
  HUB_HYDRANTS.forEach(([x, z]) => { if (z < -131) one(O.hydrant, x, z, open(x, z), 0.22); });
  HUB_BOXES.forEach(([x, z]) => one(O.letterbox, x, z, open(x, z), 0.28));
  const drink = beside(13.4, -141.6, 0.5), sign = [beside(-19.4, -201.2, 0.5), beside(4.9, -141.5, 0.5)];
  one(O.tap, drink.x, drink.z, drink.yaw, 0.3);
  sign.forEach((q) => one(O.signpost, q.x, q.z, 0, 0.18));
  const mast = proto(O.pole, 1);
  for (const [x, z] of HUB_POLES) if (z > -262) { stamp(mast, x, floor(x, z), z, Math.atan2(-x, -212 - z)); round(x, z, 0.25); }
  const stall = (make: (k: Kit) => void, x: number, z: number, yaw: number) => { both(x, z, (k) => k.put(x, floor(x, z), z, yaw, () => make(k))); const c = (u: number, v: number): P => [x + Math.cos(yaw) * u + Math.sin(yaw) * v, z - Math.sin(yaw) * u + Math.cos(yaw) * v], q = [c(-1, -0.5), c(1.25, -0.5), c(1.25, 0.5), c(-1, 0.5)]; q.forEach((p, i) => line(p, q[(i + 1) % 4])); };
  stall(lemonade, -8.5, -155.9, 0.42); stall(almonds, -14.4, -181.6, -2.35 + Math.PI);

  const runs = <X>(l: X[], n: number): X[][] => { const out: X[][] = []; for (let i = 0; i < l.length - 1; i += n) out.push(l.slice(i, i + n + 1)); return out; };
  const step = (pts: P[]): P[] => pts.flatMap((b, i) => { if (!i) return [b]; const a = pts[i - 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5.4)); return Array.from({ length: n }, (_, j): P => [a[0] + ((b[0] - a[0]) * (j + 1)) / n, a[1] + ((b[1] - a[1]) * (j + 1)) / n]); });
  const fence = (pts: P[], o: { high: number; gap?: number; scroll?: boolean; post?: number }) => { for (const l of runs(step(pts), 2)) both(...l[l.length >> 1], (k) => O.rail(k, l.map(([x, z]): V => [x, floor(x, z), z]), o)); for (let i = 1; i < pts.length; i++) line(pts[i - 1], pts[i]); };
  for (const b of beds) if (b.kind === "quarter" || b.kind === "middle") { const side = G.inBed(b.line[2].x + b.line[2].nx * 0.4, b.line[2].z + b.line[2].nz * 0.4) ? 1 : -1, l = thin(b.line, 1.1); for (const e of runs(l, 5)) both(e[e.length >> 1].x, e[e.length >> 1].z, (k) => O.rail(k, e.map((q): V => { const [x, z] = [q.x + q.nx * 0.2 * side, q.z + q.nz * 0.2 * side]; return [x, G.level(x, z) + 0.03, z]; }), { high: b.kind === "middle" ? 0.62 : 0.72, gap: 0.135, post: 1.9 })); }
  FENCES.forEach(({ p }, i) => {
    let q = p.filter(([x, z]) => z < -131 && z > -292 && x > -57 && x < 55 && (i !== 22 || z < -207));
    if (OTHERS.has(i) || q.length < 2) return;
    const wet = q.filter(([x, z]) => G.bankDistance(x, z) < 2.6).length / q.length, long = q.reduce((n, a, j) => (j ? n + Math.hypot(a[0] - q[j - 1][0], a[1] - q[j - 1][1]) : 0), 0);
    if (long < 1.3) return;
    if (wet > 0.4) fence(q, { high: 1.02, scroll: Math.min(...q.map(([x, z]) => Math.hypot(x, z + 222))) < 26, gap: 0.125 });
    else {
      const posts: P[] = [q[0]];
      for (let j = 1; j < q.length; j++) { const a = q[j - 1], b = q[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.9)); for (let e = 1; e <= n; e++) posts.push([a[0] + ((b[0] - a[0]) * e) / n, a[1] + ((b[1] - a[1]) * e) / n]); }
      const kept = posts.filter((a, j) => !j || j === posts.length - 1 || Math.hypot(a[0] - posts[j - 1][0], a[1] - posts[j - 1][1]) > 0.7);
      for (const e of runs(kept, 4)) both(...e[e.length >> 1], (k) => O.chain(k, e.map(([x, z]): V => [x, floor(x, z), z]), kept[0][0] < -24));
      for (let j = 1; j < q.length; j++) line(q[j - 1], q[j]);
    }
  });

  const seatWall = (i: number, out: number) => {
    const p = WALLS[i].p, path = new Path(new CatmullRomCurve3(p.map(([x, z]) => new Vector3(x, 0, z)), false, "centripetal").getSpacedPoints(40).map((q): P => [q.x, q.z])), top = () => 0.13 + 0.43;
    for (const [off, side] of [[0, -1], [0.42, 1]] as const) courses(rock, path, { off: off * out, out: side * out, top, low: () => 0.02, tall: 0.22, long: 0.55, plain: true, depth: 0.04 });
    coping(rock, path, { off: 0, wide: 0.42 * out, top, tall: 0.1 });
    for (let j = 1; j < p.length; j++) line(p[j - 1], p[j]);
    for (const q of [p[0], p[p.length - 1]]) { pier(rock, q[0], q[1], Math.atan2(q[0], q[1] + 212), 0, 1.06, true); round(q[0], q[1], 0.5); stamp(short, q[0], 1.06 + 0.17, q[1], 0.4); }
  };
  seatWall(2, 1); seatWall(3, 1);
  for (const i of [0, 3]) { const [x, z] = HUB_BENCHES[i], yaw = Math.atan2(-x, -z - 212 + 4), c = Math.sin(yaw), s = Math.cos(yaw), q = 0.62; benches.push({ x: x + c * q, z: z + s * q, yaw }); }
  for (const i of [1, 2]) { const [x, z] = HUB_BENCHES[i]; benches.push({ x: x - Math.sign(x) * 0.2, z, yaw: Math.atan2(-x, -z - 212) }); }
  const ledge = (x: number, z: number, yaw: number) => rock.put(x, 0, z, yaw, () => { for (const e of [-0.5, 0.5]) rock.paint({ c: STONES[2], rough: 0.9 }).box(e, 0.18, 0, 0.42, 0.5, 0.34, 0.012); rock.paint({ c: BUFF[1], kind: 1, rough: 0.8 }).box(0, 0.47, 0, 1.7, 0.1, 0.46, 0.02); });
  for (const b of benches.slice(-4, -2)) { ledge(b.x, b.z, b.yaw); line([b.x - Math.cos(b.yaw) * 0.85, b.z + Math.sin(b.yaw) * 0.85], [b.x + Math.cos(b.yaw) * 0.85, b.z - Math.sin(b.yaw) * 0.85]); }
  for (const i of [0, 5, 7, 11, 12, 13, 14, 15, 23, 28]) {
    const path = new Path(WALLS[i].p.filter(([x]) => x > -57 && x < 55)), n = Math.round(path.length / 0.85), h = 0.5;
    for (let j = 0; j < n; j++) {
      const a = path.spot((j / n) * path.length), b = path.spot(((j + 1) / n) * path.length), y = G.level(a[0], a[1]);
      for (const row of [0, 1]) rock.paint({ c: STONES[Math.floor(rock.r() * STONES.length)], rough: 0.9, vary: 0.22 }).bar([a[0], y + 0.05 + row * 0.24, a[1]], [b[0], y + 0.05 + row * 0.24, b[1]], 0.34 + rock.r() * 0.02, 0.232);
      rock.paint({ c: BUFF[j % 4], kind: 1, rough: 0.8 }).bar([a[0], y + h, a[1]], [b[0], y + h, b[1]], 0.44, 0.09);
      line(a, b);
    }
  }

  for (const b of beds) { const l = thin(b.line, 1.8); for (let i = 1; i < l.length; i++) { const [p, q] = [l[i - 1], l[i]], x = (p.x + q.x) / 2, z = (p.z + q.z) / 2; if (x > -57 && x < 55 && z > -292) line([p.x, p.z], [q.x, q.z]); } }
  const built = [...BUILDINGS, ...BLOCKS].map((b) => b.p), shut = (x: number, z: number) => G.inBed(x, z) || G.onWater(x, z) || built.some((b) => inside(b, x, z));
  for (const [a, b] of [[[53.4, -101.6], [53.4, -146]], [[53.4, -246], [53.4, -290]], [[-55.4, -290], [-55.4, -175.1]], [[-55.4, -169.5], [-55.4, -152]], [[-55.4, -140], [-55.4, -101.6]], [[-55.4, -290.4], [-10.4, -290.4]], [[9, -290.4], [53.4, -290.4]], [[-55.4, -101.6], [-29.2, -101.6]], [[23.4, -99.4], [23.4, -101.6]], [[23.4, -101.6], [53.4, -101.6]]] as [P, P][]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(l / 0.5), at = (i: number): P => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n];
    line(a, b);
    let from = -1;
    for (let i = 0; i <= n + 1; i++) {
      const go = i <= n && !shut(...at(i));
      if (go && from < 0) from = i;
      if (go || from < 0) continue;
      const [p, q] = [at(Math.max(0, from - 1)), at(Math.min(n, i))], m = Math.max(1, Math.round(((i - from) * 0.5) / 2.1));
      for (const e of runs(Array.from({ length: m + 1 }, (_, j): V => { const [x, z]: P = [p[0] + ((q[0] - p[0]) * j) / m, p[1] + ((q[1] - p[1]) * j) / m]; return [x, z > -131 ? G.level(x, z) : floor(x, z), z]; }), 4)) both(e[e.length >> 1][0], e[e.length >> 1][2], (k) => O.chain(k, e, false));
      from = -1;
    }
  }
  const kerbs: Solid[] = [];
  for (const l of [outer, inner]) { const q = l; for (let i = 1; i < q.length; i++) { const [a, b] = [q[i - 1], q[i]]; if (b.z < -131 && G.drop((a.x + b.x) / 2, (a.z + b.z) / 2) < 0.35) kerbs.push({ a: [a.x, a.z], b: [b.x, b.z] }); } }
  return { zones, items, track, solids: [...solids, ...kerbs], kerbs, benches };
};
