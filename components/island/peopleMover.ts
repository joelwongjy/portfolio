import { CatmullRomCurve3, Vector3 } from "three";
import survey from "./peopleMover.json";

// © OpenStreetMap contributors, ODbL. One world unit is one metre.
// Local east/south tangent plane at Anaheim (WGS84 radii at 33.8122°).
export const loading = { x: 476, z: 36 };
export const mountainCenter = { x: 446.7, z: 160.8 };
export const worldX = (longitude: number) => loading.x + (longitude + 117.91718277994792) * 92587.59635782118;
export const worldZ = (latitude: number) => loading.z + (33.81209634888438 - latitude) * 110918.99848303612;
const ease = (t: number) => {
  const f = Math.max(0, Math.min(1, t));
  return f * f * (3 - 2 * f);
};

// Keep every shared node, including both ends of the straight entrance lanes.
// Rotate the closed list to put distance zero at boarding on the east rim.
const first = 264;
const nodes = [...survey.points.slice(first), ...survey.points.slice(0, first)].map(
  ([lon, lat]) => new Vector3(worldX(lon), 5, worldZ(lat))
);
// Long straights have no intermediate map nodes. Insert collinear guides
// so a tangent from a bend cannot pull opposing lanes into each other.
const resolution = 64;
const offsets: number[] = [];
const points: Vector3[] = [];
nodes.forEach((p, i) => {
  offsets[(i + first) % nodes.length] = points.length * resolution;
  const next = nodes[(i + 1) % nodes.length];
  points.push(p);
  if (p.distanceTo(next) > 35) {
    const step = 2 / p.distanceTo(next);
    for (const f of [step, 2 * step, 1 - 2 * step, 1 - step]) points.push(p.clone().lerp(next, f));
  }
});
export const mover = new CatmullRomCurve3(points, true);
mover.arcLengthDivisions = points.length * resolution;
const index = (node: number) => offsets[node];
const plan = mover.getLengths();
// The map records no elevations. Ease over the Skyway and down under the beam.
points.forEach((p, i) => {
  const s = plan[i * resolution];
  const grade = (a: number, b: number) => ease((s - plan[index(a)]) / (plan[index(b)] - plan[index(a)]));
  p.y += 2.3 * grade(103, 109) - 2.84 * grade(113, 118) + 0.54 * grade(221, 226);
});
mover.updateArcLengths();
const lengths = mover.getLengths();
export const chainage = (node: number) => lengths[index(node)];
export const tour = {
  terminal: chainage(16),
  shop: chainage(32),
  mountain: chainage(42),
  exit: chainage(68),
  tunnel: chainage(88),
  daylight: chainage(108),
  skyway: chainage(112),
  woods: chainage(157),
  lagoon: chainage(219),
  circle: chainage(228),
  avenue: chainage(246),
};

// Briefly lead the view into each show as it comes alongside the open car.
// Moving the mouse or dragging takes over from this bias.
export function tourLook(d: number) {
  const glance = (start: number, end: number) => ease((d - start) / 8) * ease((end - d) / 8);
  return (
    -0.57 * glance(tour.terminal - 5, tour.shop - 9) +
    0.48 * glance(tour.shop - 4, tour.shop + 36) +
    1.19 * glance(tour.mountain + 1, tour.exit - 2) -
    0.49 * glance(tour.circle, tour.avenue - 8)
  );
}
