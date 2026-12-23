import { KERB_HEIGHT } from "../../core/plan";
import { height as hub } from "../hub/ground";
import { ccw, inside, type Poly } from "../hub/shape";
import { EAST, NORTH, PATIO, plaza, planters, shore, SOUTH, WEST } from "./plan";

const zone = (poly: Poly) => { const p = ccw(poly), xs = p.map((q) => q[0]), zs = p.map((q) => q[1]), b = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]; return (x: number, z: number) => x > b[0] && x < b[1] && z > b[2] && z < b[3] && inside(p, x, z); };
const bed = planters.map((p) => ({ on: zone(p.poly), high: p.high })), old = plaza.map(zone), wet = shore.map(zone);
export const lagoon = (x: number, z: number) => wet.some((f) => f(x, z));
export const within = (x: number, z: number) => x > WEST && x <= EAST && z < SOUTH && (z > NORTH || (z > PATIO.north && x > PATIO.west && x < PATIO.east));
export const level = (_x: number, _z: number) => KERB_HEIGHT;
export const planted = (x: number, z: number) => bed.find((q) => q.on(x, z));
export const garden = (x: number, z: number) => old.some((f) => f(x, z));
export const height = (x: number, z: number) => (garden(x, z) ? hub(x, z) : level(x, z) + Math.max(0, (planted(x, z)?.high ?? 0) - 0.05));
export const surface = (_x: number, _z: number): "road" | "rail" | "pave" | "ramp" => "pave";
