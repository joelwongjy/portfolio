import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import type { Solid } from "../../core/types";
import { W_BENCHES, W_LAMPS } from "../../core/west-plan";
import { Kit } from "../hub/kit";
import { type Item, spread } from "../hub/lod";
import { beds } from "../hub/plan";
import { inside } from "../hub/shape";
import type { V } from "../hub/soup";
import { chain } from "../hub/things";
import { garden, height, lagoon, level, planted, within } from "./ground";
import { houses, jungle, planters, SHORE, shuts } from "./plan";
import * as O from "./things";

const set = () => [1, 0.4, 0.15].map((f) => new Kit(f));
const BARRELS: [number, number, number][] = [[-61.6, -176.6, 2], [-60.2, -167.2, 1], [-79.6, -183.6, 3], [-90.6, -186.9, 2], [-104.6, -173, 2], [-118.6, -173.2, 3], [-133.9, -190.4, 3], [-133.7, -207, 2], [-133.8, -172, 2], [-133.9, -150.5, 3], [-133.8, -119, 2], [-133.8, -101.5, 3], [-83.2, -128.4, 2], [-99.8, -119.6, 2]];
const SEATS: [number, number, number][] = [[-133.6, -181, -1.57], [-133.6, -166.5, -1.57], [-133.6, -144, -1.57], [-133.6, -134.6, -1.57], [-133.6, -112, -1.57], [-109, -175.4, 0], [-122, -176.2, 0], [-106, -184.8, Math.PI], [-120.4, -184.2, Math.PI], [-98.8, -106.2, 0], [-112, -106.4, 0]];
const BINS: P[] = [[-63.2, -176.4], [-86.6, -183.8], [-103.6, -186.2], [-114.8, -176], [-133.5, -198.4], [-133.5, -160.6], [-133.5, -127.4], [-75.6, -150.6], [-73.2, -128], [-84.4, -118.4], [-104.6, -104.4], [-128.2, -101.2]];

export const furnish = () => {
  const kits = set(), items: Item[] = [], solids: Solid[] = [], r = random(1956);
  const track = (draw: (k: Kit, i: number) => void) => { const from = kits.map((k) => k.ware.i.length); kits.forEach(draw); const w = kits.map((k) => k.ware); if (w[0].i.length > from[0]) items.push({ ...spread(w[0].p, w[0].i, from[0], w[0].i.length), levels: w.map((s, i): [number, number] => [from[i], s.i.length - from[i]]) }); };
  const both = (make: (k: Kit) => void) => { const s = Math.floor(r() * 1e6); track((k) => { k.ware.r = k.print.r = random(s); make(k); }); };
  const proto = (make: (k: Kit) => void, seed: number) => set().map((k) => { k.ware.r = k.print.r = random(seed * 77); make(k); return k; });
  const stamp = (o: Kit[], x: number, z: number, yaw: number, up = 0) => track((k, i) => k.stamp(o[i], x, height(x, z) + up, z, yaw));
  const round = (x: number, z: number, size: number) => solids.push({ x, z, r: size });
  const line = (a: P, b: P) => solids.push({ a, b });
  const lift = ([x, z]: P): V => [x, level(x, z), z];
  const long = (p: P[], size: number): P[] => p.flatMap((b, i) => { if (!i) return [b]; const a = p[i - 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / size)); return Array.from({ length: n }, (_, j): P => [a[0] + ((b[0] - a[0]) * (j + 1)) / n, a[1] + ((b[1] - a[1]) * (j + 1)) / n]); });
  const free = (x: number, z: number) => within(x, z) && !planted(x, z) && !garden(x, z) && !lagoon(x, z) && !houses.some((h) => inside(h.poly, x, z));

  for (const b of planters) { const l = b.line.filter((q, i, a) => { if (!i || i === a.length - 1 || i % 2 === 0) return true; const [o, n] = [a[i - 1], a[i + 1]]; return o.nx * n.nx + o.nz * n.nz < 0.965; }); for (let i = 1; i < l.length; i++) line([l[i - 1].x, l[i - 1].z], [l[i].x, l[i].z]); }
  for (const b of beds) for (let i = 1; i < b.line.length; i++) { const [p, q] = [b.line[i - 1], b.line[i]]; if (p.x + q.x < -113) line([p.x, p.z], [q.x, q.z]); }
  const walls = houses.map(({ name, poly: h }) => ({ name, lines: h.map((a, i): Solid => ({ a, b: h[(i + 1) % h.length] })) }));
  for (const { p, kind, leaves } of shuts) {
    if (kind === "open") for (const [a, b] of leaves ?? []) { both((k) => O.gate(k, lift(a), lift(b))); line(a, b); }
    else if (kind === "gate") both((k) => O.gate(k, lift(p[0]), lift(p[1])));
    else { const l = long(p, 2.1).filter((q, i, a) => !i || i === a.length - 1 || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 0.5); for (let i = 0; i < l.length - 1; i += 3) { const pts = l.slice(i, i + 4).map(lift); both((k) => (kind === "rope" ? chain(k, pts, true) : O[kind](k, pts))); } }
    for (let i = 1; i < p.length; i++) line(p[i - 1], p[i]);
  }

  const lamp = proto(O.lamp, 1), torch = proto(O.torch, 2);
  const post = (x: number, z: number, yaw: number) => { stamp(jungle(x, z) ? torch : lamp, x, z, yaw); if (!planted(x, z)) round(x, z, 0.16); };
  for (const [x, z] of W_LAMPS) if (within(x, z) && x < -58.4 && z < -96 && !garden(x, z) && !houses.some((h) => inside(h.poly, x, z))) post(x, z, x < -112 ? Math.PI : z < -172 ? -Math.PI / 2 : Math.PI / 2);
  for (let z = -208; z < -96; z += 13.8) post(SHORE + 0.45, z, 0);
  const barrel = proto(O.barrel, 3), crate = proto(O.crate, 4), seat = proto(O.settle, 5), bin = proto(O.bin, 6);
  for (const [x, z, n] of BARRELS) for (let j = 0; j < n; j++) { const a = j * 2.2 + x, q: P = j ? [x + Math.cos(a) * 0.68, z + Math.sin(a) * 0.68] : [x, z]; if (!free(...q)) continue; stamp(j === 2 ? crate : barrel, ...q, r() * 6); round(...q, j === 2 ? 0.46 : 0.32); }
  const sit = (x: number, z: number, yaw: number) => { stamp(seat, x, z, yaw); const [c, s] = [Math.cos(yaw) * 0.92, Math.sin(yaw) * 0.92]; line([x - c, z + s], [x + c, z - s]); };
  for (const [x, z, yaw] of SEATS) if (free(x, z)) sit(x, z, yaw);
  for (const [x, z] of W_BENCHES) if (x < -59 && within(x, z) && free(x, z)) sit(x, z, x > -78 && z < -138 ? Math.PI / 2 : 0);
  for (const [x, z] of BINS) if (free(x, z)) { stamp(bin, x, z, r() < 0.5 ? 0 : 1.57); round(x, z, 0.46); }
  return { kits, items, solids, walls };
};
