import type { Point } from "./map";

// Learn the geography by passing through it. The train sim uses its own
// coordinates, so a point on the Shōnan line is never a park visit.
export const district = { pier: 1, station: 2, supper: 4, park: 8 } as const;
export const atlasKey = "coast-districts-v1";
export function explore(seen: number, p: Point & { train?: unknown }) {
  if (p.train) return seen | district.station;
  if (p.x >= 156) seen |= district.pier;
  if (p.x >= 293 && p.x < 352 && p.z >= -16 && p.z <= 81) seen |= district.station;
  if (p.x >= 350 && p.x <= 440 && Math.abs(p.z - 36) < 21) seen |= district.supper;
  if (p.x >= 442 || (p.x >= 425 && p.z < -21)) seen |= district.park;
  return seen;
}
