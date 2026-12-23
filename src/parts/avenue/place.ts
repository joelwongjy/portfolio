import { FENCES, HUB_LAMPS } from "../../core/castle-plan";
import { T_BENCHES, T_FENCES, T_LAMPS } from "../../core/tomorrow-plan";
import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import type { Solid } from "../../core/types";
import { Kit } from "../hub/kit";
import { type Item, spread } from "../hub/lod";
import { beds as plaza } from "../hub/plan";
import { ORBIT } from "../hub/floor";
import type { V } from "../hub/soup";
import { height, level, planted, taken } from "./ground";
import { ARCS_AT, planters, shuts, SQUARE, WEST, type Shut } from "./plan";
import * as O from "./things";

const ZONES = 5;
const zone = (x: number, z: number) => (x < 92 ? 0 : z < -205 ? 1 : x < 151 ? 2 : z < -179 ? 3 : 4);
const FINE = [1, 0.4, 0.15];
const set = () => FINE.map((f) => new Kit(f));

export const TABLES: P[] = [
  [142.6, -183.6], [144.8, -185.6], [143.4, -186.9], [147.6, -188.2], [155.2, -185.6], [157.8, -184.9], [155.6, -188.4], [158.6, -187.6], [161.4, -186.6], [157.6, -190.9], [160.6, -189.6],
  [164.2, -198.4], [168.2, -198.2], [164.2, -200.8], [168.4, -200.9], [164.4, -208.2], [168.2, -208.1], [164.6, -211], [168.4, -210.8],
  [161.4, -220.3], [164.6, -218.9], [167.9, -218.4], [169.9, -220.6],
  [181.6, -190.6], [185.2, -193.2], [181.8, -194.6], [186.6, -197.4], [182.6, -198.8], [186.4, -207.6], [182.6, -208.4], [185.6, -211.6], [181.6, -212.6], [182.4, -216.2],
  [118.6, -231.2], [123.4, -231.3], [128.4, -231.3], [133.6, -231.4], [139.6, -231.2],
  [178, -121.4], [181.4, -124], [184.4, -127.6], [180.2, -128], [176.4, -125.6],
  [112.6, -172.9], [116.2, -171.5], [119.6, -173], [138.6, -168.3],
  [55.5, -180.5], [60.6, -182.7], [63.9, -182.8],
];
export const BINS: [number, number, number][] = [[103.6, -181, 0], [92.6, -169.2, 0], [130.6, -163.4, 0], [150.4, -181.6, 1.2], [158.6, -194.9, 0.5], [175.6, -194.4, 1.57], [175.4, -212.4, 1.57], [190.2, -203.6, 1.57], [172.8, -224.6, 0], [146.4, -233.6, 0], [108, -233, 0], [96.6, -233.4, 0], [185.4, -120.8, 1.1], [68.6, -160.6, 0.4], [67.6, -186.6, 1], [51.6, -169.3, 1.83]];
const NOOKS: P[] = [[72.8, -189], [95.2, -183.4], [55.2, -219.05], [90.6, -226.6], [92.55, -221.1], [113.9, -231.2], [162.9, -162.3]];
const PRAMS = [198, 206, 214, 222.5, 231, 239], SHADES: P[] = [[78.3, -173.6], [82.2, -172.4], [80.4, -169.9]];
const QUEUE: P[][] = [[[106, -181], [111, -179.9], [117, -179.5], [123, -179.9], [128, -180.9]]];
const KIOSKS: [number, number, number][] = [[101.4, -172, 0], [184.6, -171.4, 1.57]];

export const furnish = () => {
  const zones = Array.from({ length: ZONES }, set), items: Item[][] = zones.map(() => []), solids: Solid[] = [], r = random(2055);
  const track = (n: number, draw: (k: Kit, i: number) => void) => { const from = zones[n].map((k) => k.ware.i.length); zones[n].forEach(draw); const w = zones[n].map((k) => k.ware); if (w[0].i.length > from[0]) items[n].push({ ...spread(w[0].p, w[0].i, from[0], w[0].i.length), levels: w.map((s, i): [number, number] => [from[i], s.i.length - from[i]]) }); };
  const both = (x: number, z: number, make: (k: Kit) => void) => { const s = Math.floor(r() * 1e6); track(zone(x, z), (k) => { k.ware.r = k.print.r = random(s); make(k); }); };
  const proto = (make: (k: Kit) => void, seed: number) => set().map((k) => { k.ware.r = k.print.r = random(seed * 77); make(k); return k; });
  const stamp = (o: Kit[], x: number, z: number, yaw: number) => track(zone(x, z), (k, i) => k.stamp(o[i], x, height(x, z), z, yaw));
  const round = (x: number, z: number, size: number) => solids.push({ x, z, r: size });
  const line = (a: P, b: P) => solids.push({ a, b });
  const chain = (p: P[]) => { for (let i = 1; i < p.length; i++) line(p[i - 1], p[i]); };
  const lift = ([x, z]: P): V => [x, Math.max(0, level(x, z)), z];

  for (const b of planters) { const l = b.line.filter((_, i) => i % 2 === 0 || i === b.line.length - 1); for (let i = 1; i < l.length; i++) line([l[i - 1].x, l[i - 1].z], [l[i].x, l[i].z]); }
  for (const b of plaza) { const l = b.line; for (let i = 2; i < l.length; i += 2) if ((l[i].x + l[i - 2].x) / 2 >= WEST) line([l[i - 2].x, l[i - 2].z], [l[i].x, l[i].z]); }

  const runs = (p: P[], size: number): P[][] => { const out: P[][] = [[p[0]]]; let go = 0; for (let i = 1; i < p.length; i++) { out[out.length - 1].push(p[i]); go += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (go > size && i < p.length - 1) { out.push([p[i]]); go = 0; } } return out; };
  const long = (p: P[], size: number): P[] => p.flatMap((b, i) => { if (!i) return [b]; const a = p[i - 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / size)); return Array.from({ length: n }, (_, j): P => [a[0] + ((b[0] - a[0]) * (j + 1)) / n, a[1] + ((b[1] - a[1]) * (j + 1)) / n]); });
  const railing = (p: P[], o: Parameters<typeof O.rails>[2]) => { for (const l of runs(long(p, 6), 6)) both(...l[l.length >> 1], (k) => O.rails(k, l.map(lift), o)); chain(p); };
  const pairs = (p: P[], size: number, make: (k: Kit, a: V, b: V) => void) => { const l = long(p, size); for (let i = 1; i < l.length; i++) both((l[i][0] + l[i - 1][0]) / 2, (l[i][1] + l[i - 1][1]) / 2, (k) => make(k, lift(l[i - 1]), lift(l[i]))); chain(p); };
  const close: Record<Shut["kind"], (p: P[]) => void> = {
    panel: (p) => pairs(p, 5, O.panel), lattice: (p) => pairs(p, 4.5, O.lattice), gate: (p) => pairs(p, 1e3, O.gate),
    shore: (p) => railing(p, O.SHORE), low: (p) => railing(p, O.LOW), pipe: (p) => railing(p, O.PIPE), queue: (p) => { both(...p[p.length >> 1], (k) => O.stanchions(k, long(p, 2).map(lift))); chain(p); },
  };
  for (const s of shuts) close[s.kind](s.p);
  for (const i of [10, 11, 16, 17, 18, 20, 21]) close.pipe(T_FENCES[i].p);
  for (const i of [4, 7, 40]) railing(T_FENCES[i].p, O.SEAT);
  for (const i of [19, 35, 46]) for (const p of [FENCES[i].p.filter(([x]) => x > WEST - 1)]) railing(p, O.LOW);
  close.low([[65.85, -207.2], [67.7, -207.2]]);
  for (const [x, z] of NOOKS) round(x, z, 0.4);
  QUEUE.forEach(close.queue);

  const lamp = proto(O.lamp, 1), seat = proto(O.bench, 2), bin = proto(O.bin, 3), sets = [proto((k) => O.table(k, 4), 4), proto((k) => O.table(k, 4), 5), proto((k) => O.table(k, 3), 6)], shades = O.BLUES.map((c, i) => proto((k) => O.umbrella(k, c), 7 + i)), stall = proto(O.kiosk, 12);
  for (const [x, z] of T_LAMPS) if (x > WEST + 0.5 && !(z > -119.5 && x < 160) && !HUB_LAMPS.some((q) => Math.hypot(q[0] - x, q[1] - z) < 1.5)) { stamp(lamp, x, z, Math.atan2(174 - x, -172 - z)); if (!planted(x, z)) round(x, z, 0.24); }
  const sit = (x: number, z: number, yaw: number) => { stamp(seat, x, z, yaw); const [c, s] = [Math.cos(yaw) * 1.15, Math.sin(yaw) * 1.15]; line([x - c, z + s], [x + c, z - s]); };
  for (const [x, z] of T_BENCHES) if (x > WEST && !(x > 146 && x < 147 && z < -169)) sit(x, z, z < -200 ? Math.PI * 0 : Math.atan2(-Math.sin(1), 1));
  for (const a of ARCS_AT) for (const e of [-0.4, -0.135, 0.13]) { const b = a + e, d = 8.75; sit(SQUARE[0] + Math.sin(b) * d, SQUARE[1] - Math.cos(b) * d, Math.PI - b); }
  const arcs = ARCS_AT.map((a): [number, number, number] => [SQUARE[0] + Math.sin(a + 0.42) * 8.9, SQUARE[1] - Math.cos(a + 0.42) * 8.9, Math.PI - a - 0.42]);
  for (const [x, z, yaw] of [...BINS, ...arcs]) for (const e of [-0.34, 0.34]) { const [bx, bz] = [x + Math.cos(yaw) * e, z - Math.sin(yaw) * e]; stamp(bin, bx, bz, yaw + (r() - 0.5) * 0.06); round(bx, bz, 0.38); }
  TABLES.forEach(([x, z], i) => { const yaw = r() * 6; stamp(sets[i % 3], x, z, yaw); if ((i < 11 || i > 18) && !(z > -174 && z < -170)) stamp(shades[Math.floor(r() * 4)], x, z, yaw); round(x, z, 1.0); });
  const wide = proto((k) => O.umbrella(k, O.BLUES[1], 1.85), 13), prams = [0, 1, 2].map((i) => proto((k) => O.pram(k, i), 14 + i));
  for (const [x, z] of SHADES) stamp(wide, x, z, 0.3);
  PRAMS.forEach((d, i) => { const a = (d * Math.PI) / 180, [x, z] = [ORBIT[0] + Math.sin(a) * 10.35, ORBIT[1] - Math.cos(a) * 10.35]; stamp(prams[i % 3], x, z, -a + (r() - 0.5) * 0.3); round(x, z, 0.5); });
  for (const b of planters) if (b.style === "glaze") { let next = 1.4; for (const q of b.line) { if (q.s < next) continue; next = q.s + 3; if (!taken(q.x - q.nx * 0.5, q.z - q.nz * 0.5)) both(q.x, q.z, (k) => O.stud(k, [q.x, b.high * 0.6, q.z], Math.atan2(-q.nx, -q.nz))); } }
  for (const [x, z, yaw] of KIOSKS) { stamp(stall, x, z, yaw); const c = (u: number, v: number): P => [x + Math.cos(yaw) * u + Math.sin(yaw) * v, z - Math.sin(yaw) * u + Math.cos(yaw) * v], q = [c(-1.7, -0.95), c(1.7, -0.95), c(1.7, 0.95), c(-1.7, 0.95)]; q.forEach((p, i) => line(p, q[(i + 1) % 4])); }
  const row = (from: number, to: number) => Array.from({ length: 7 }, (_, i): V => { const a = from + ((to - from) * i) / 6; return [SQUARE[0] + Math.sin(a) * 8.04, 0.48, SQUARE[1] - Math.cos(a) * 8.04]; });
  for (const a of ARCS_AT) both(SQUARE[0] + Math.sin(a) * 8, SQUARE[1] - Math.cos(a) * 8, (k) => O.rails(k, row(a - 0.57, a + 0.57), { high: 0.36, bars: 1, paint: O.STEEL, thick: 0.016, post: 1.5 }));
  both(...SQUARE, (k) => k.put(SQUARE[0], 0, SQUARE[1], 0, () => O.fountain(k))); round(...SQUARE, 0.95);
  return { zones, items, solids };
};
