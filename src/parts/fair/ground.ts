import { FLOOR } from "../../core/castle-plan";
import { level as east } from "../avenue/ground";
import { ccw, inside, type Poly } from "../hub/shape";
import { EAST, NORTH, planters, SOUTH, WEST } from "./plan";

const zone = (poly: Poly) => { const p = ccw(poly), xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), b = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; return (x: number, z: number) => x > b[0] && x < b[1] && z > b[2] && z < b[3] && inside(p, x, z); };
const bed = planters.map((p) => ({ on: zone(p.poly), high: p.high }));
export const within = (x: number, z: number) => x > WEST && x < EAST && z < SOUTH && z > NORTH - 8;
export const level = (x: number, z: number) => {
  if (x < 55 || z < -302) return FLOOR;
  const t = Math.min(1, Math.max(0, (z + 302) / (302 + SOUTH - 0.5)));
  return FLOOR + (east(x, z) - FLOOR) * t * t * (3 - 2 * t);
};
export const planted = (x: number, z: number) => bed.find((q) => q.on(x, z));
export const height = (x: number, z: number) => level(x, z) + Math.max(0, (planted(x, z)?.high ?? 0) - 0.05);
export const surface = (_x: number, _z: number): "road" | "rail" | "pave" | "ramp" => "pave";
