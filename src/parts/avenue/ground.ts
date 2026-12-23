import type { P } from "../../core/plan";
import * as hub from "../hub/ground";
import { ccw, Field, inside, type Poly } from "../hub/shape";
import { LAGOON, LAGOON_TOP, planters, POOLS, ponds, shared, WEST } from "./plan";

export const LAGOON_DEEP = -2.2;
const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const zone = (poly: Poly) => { const p = ccw(poly), xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), b = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; return (x: number, z: number) => x > b[0] && x < b[1] && z > b[2] && z < b[3] && inside(p, x, z); };
const [old, pond, bed, pool, lagoon] = [shared.map(zone), ponds.map(zone), planters.map((p) => ({ on: zone(p.poly), high: p.high })), POOLS.map(zone), zone(LAGOON)];
const shore = new Field(128, -303, 242, 134, 0.5, 6);
LAGOON.forEach((a: P, i) => { const b = LAGOON[(i + 1) % LAGOON.length]; shore.near(a[0], a[1], b[0], b[1], 6); });

export const inLagoon = lagoon;
export const shoreDistance = (x: number, z: number) => (x > 128 && x < 248 && z > -303 && z < -237 ? shore.get(x, z) * (lagoon(x, z) ? -1 : 1) : 6);
export const level = (x: number, z: number) => hub.level(WEST, z) * (1 - ease(WEST, WEST + 6, x));
export const planted = (x: number, z: number) => bed.find((q) => q.on(x, z));
export const taken = (x: number, z: number) => old.some((f) => f(x, z)) || pond.some((f) => f(x, z));
export const height = (x: number, z: number) => {
  if (taken(x, z)) return hub.height(x, z);
  const q = planted(x, z);
  if (q) return q.high - 0.06;
  if (lagoon(x, z)) return LAGOON_TOP;
  if (pool.some((f) => f(x, z))) return -0.3;
  return level(x, z);
};
export const surface = (_x: number, _z: number): "road" | "rail" | "pave" | "ramp" => "pave";
