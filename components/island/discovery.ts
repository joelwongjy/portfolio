import { lagoonDock } from "./lagoon";
import { distance, Point, supperTable } from "./map";
import { rampEntry, discoveries, parkStops } from "./park";

// Learn the geography by passing through it. The train sim uses its own
// coordinates, so a point on the Shōnan line is never a park visit.
export const district = {
  pier: 1,
  station: 2,
  park: 8,
  studio: 16,
  tutorial: 32,
  van: 64,
  openJio: 128,
  mover: 256,
  mountain: 512,
  depot: 1024,
  lagoon: 2048,
} as const;
export const stopBits = [district.mover, district.mountain, district.depot, district.lagoon] as const;
export const knownDistricts = Object.values(district).reduce((mask, bit) => mask | bit, 0);
export const atlasKey = "coast-districts-v1";
export function explore(seen: number, p: Point & { train?: unknown; park?: { onboard: boolean } }) {
  if (p.train) return seen | district.station;
  if (p.x >= 156) seen |= district.pier;
  if (p.x >= 293 && p.x < 352 && p.z >= -16 && p.z <= 81) seen |= district.station;
  if (p.x >= 354 || (p.x >= 337 && p.z < -21)) seen |= district.park;
  // A passing train can reveal a district without counting as a visit
  // to every venue under its beam. Only learn shortcuts at street level.
  if (p.park?.onboard) return seen;
  if (distance(p, discoveries[4]) < 15) seen |= district.studio;
  if (distance(p, supperTable) < 10) seen |= district.openJio;
  if (Math.hypot(p.x - 187, p.z - 31) < 16) seen |= district.tutorial;
  if (Math.hypot(p.x - 228, p.z - 51) < 14) seen |= district.van;
  if (distance(p, rampEntry) < 6) seen |= district.mover;
  if (distance(p, lagoonDock) < 11) seen |= district.lagoon;
  parkStops.forEach((stop, i) => {
    if (distance(p, stop) <= [12, 18, 11, 10][i]) seen |= stopBits[i];
  });
  return seen;
}
