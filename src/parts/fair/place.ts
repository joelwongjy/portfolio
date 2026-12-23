import { F_LAMPS } from "../../core/fantasy-plan";
import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import type { Solid } from "../../core/types";
import * as A from "../avenue/things";
import { almonds, lemonade } from "../hub/carts";
import { Kit } from "../hub/kit";
import { type Item, spread } from "../hub/lod";
import { inside } from "../hub/shape";
import { bench } from "../hub/things";
import type { V } from "../hub/soup";
import { height, level, planted } from "./ground";
import { CAROUSEL, CUPS, FLYER, houses, planters, shuts } from "./plan";
import * as O from "./things";

const FINE = [1, 0.4, 0.15];
const set = () => FINE.map((f) => new Kit(f));
const TABLES: P[] = [
  [-50.4, -335.8], [-46, -335.4], [-46.2, -331], [-46.4, -327], [-38, -336.6], [-38.4, -332.6], [-34.4, -334.4], [-30.8, -335.4], [-29.4, -331.6],
  [-20.4, -346.4], [-13.8, -346.6], [-19.8, -350.4],
];
const BINS: [number, number, number][] = [[-11.9, -329.4, 0.8], [11.2, -329, -0.8], [-15.2, -303.6, 0.5], [13.6, -312.6, 0.3], [-9, -336.6, 0.6], [20.4, -331.2, 0], [43.6, -332, 0], [42.6, -337.9, 0], [-29.4, -343, 0.3], [-42.6, -345.4, 0], [72.2, -335.8, 0], [62.6, -311, 0.3], [-12.1, -293.2, 0.3], [10.4, -295, 0.5]];
const SEATS: [number, number, number][] = [[-20.7, -312.4, 1.57], [-20.6, -315.4, 1.57], [-18.5, -331.4, 1.2], [26.2, -329.55, Math.PI], [23.2, -329.4, Math.PI], [30.4, -336.4, 0], [38.6, -339, 0], [47, -339.5, 0], [55, -340, 0]];

export const furnish = () => {
  const kits = set(), items: Item[] = [], solids: Solid[] = [], r = random(1955);
  const track = (draw: (k: Kit, i: number) => void) => { const from = kits.map((k) => k.ware.i.length); kits.forEach(draw); const w = kits.map((k) => k.ware); if (w[0].i.length > from[0]) items.push({ ...spread(w[0].p, w[0].i, from[0], w[0].i.length), levels: w.map((s, i): [number, number] => [from[i], s.i.length - from[i]]) }); };
  const both = (make: (k: Kit) => void) => { const s = Math.floor(r() * 1e6); track((k) => { k.ware.r = k.print.r = random(s); make(k); }); };
  const proto = (make: (k: Kit) => void, seed: number) => set().map((k) => { k.ware.r = k.print.r = random(seed * 77); make(k); return k; });
  const stamp = (o: Kit[], x: number, z: number, yaw: number) => track((k, i) => k.stamp(o[i], x, height(x, z), z, yaw));
  const round = (x: number, z: number, size: number) => solids.push({ x, z, r: size });
  const line = (a: P, b: P) => solids.push({ a, b });
  const chain = (p: P[]) => { for (let i = 1; i < p.length; i++) line(p[i - 1], p[i]); };
  const lift = ([x, z]: P): V => [x, level(x, z), z];
  const long = (p: P[], size: number): P[] => p.flatMap((b, i) => { if (!i) return [b]; const a = p[i - 1], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / size)); return Array.from({ length: n }, (_, j): P => [a[0] + ((b[0] - a[0]) * (j + 1)) / n, a[1] + ((b[1] - a[1]) * (j + 1)) / n]); });

  for (const b of planters) { const l = b.line.filter((_, i) => i % 2 === 0 || i === b.line.length - 1); for (let i = 1; i < l.length; i++) line([l[i - 1].x, l[i - 1].z], [l[i].x, l[i].z]); }
  for (const h of houses) h.forEach((a, i) => { const b = h[(i + 1) % h.length]; if (a[1] + b[1] < -566) line(a, b); });
  for (const { p, kind } of shuts) {
    if (kind === "gate") both((k) => O.gate(k, lift(p[0]), lift(p[1])));
    else { const l = long(p, 4.2); for (let i = 0; i < l.length - 1; i += 2) both((k) => O.fence(k, l.slice(i, i + 3).map(lift), kind)); }
    chain(p);
  }

  const globes = proto(O.globes, 1), hook = proto(O.hook, 2), taken = (x: number, z: number) => houses.some((h) => inside(h, x, z)) || [CAROUSEL, FLYER, CUPS].some(({ c, r: q }) => Math.hypot(x - c[0], z - c[1]) < q + 0.3);
  for (const [x, z] of F_LAMPS) {
    if (x < -56 || x > 76 || z < -357 || z > -292 || taken(x, z) || Math.hypot(x - 55, z + 318.4) < 2.6) continue;
    const near = Math.hypot(x - FLYER.c[0], z - FLYER.c[1]) < 22 || Math.hypot(x - CAROUSEL.c[0], z - CAROUSEL.c[1]) < 22;
    stamp(near ? globes : hook, x, z, near ? Math.atan2(-(z + 330), x) + Math.PI / 2 : z < -336 ? -Math.PI / 2 : Math.atan2(-(z + 334), 40 - x));
    if (!planted(x, z)) round(x, z, 0.22);
  }
  const bin = proto(O.bin, 3), seat = proto(bench, 4), sets = [0, 1, 2].map((i) => proto((k) => A.table(k, i === 2 ? 3 : 4), 5 + i)), shades = ["#6f9fc4", "#8fb3cc", "#5d8fb8"].map((c, i) => proto((k) => A.umbrella(k, c), 8 + i));
  for (const [x, z, yaw] of BINS) if (!planted(x, z) && !taken(x, z)) { stamp(bin, x, z, yaw); round(x, z, 0.46); }
  for (const [x, z, yaw] of SEATS) if (!planted(x, z)) { stamp(seat, x, z, yaw); const [c, s] = [Math.cos(yaw) * 0.95, Math.sin(yaw) * 0.95]; line([x - c, z + s], [x + c, z - s]); }
  TABLES.forEach(([x, z], i) => { if (planted(x, z) || taken(x, z)) return; const yaw = r() * 6; stamp(sets[i % 3], x, z, yaw); stamp(shades[i % 3], x, z, yaw); round(x, z, 1); });
  const stall = (make: (k: Kit) => void, x: number, z: number, yaw: number) => { both((k) => k.put(x, level(x, z), z, yaw, () => make(k))); const c = (u: number, v: number): P => [x + Math.cos(yaw) * u + Math.sin(yaw) * v, z - Math.sin(yaw) * u + Math.cos(yaw) * v], q = [c(-1.1, -0.6), c(1.3, -0.6), c(1.3, 0.6), c(-1.1, 0.6)]; q.forEach((p, i) => line(p, q[(i + 1) % 4])); };
  stall(almonds, -34.5, -346.4, 0); stall(lemonade, 16.6, -333.4, 0.3);
  return { kits, items, solids };
};
