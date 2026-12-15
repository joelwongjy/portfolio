import { CatmullRomCurve3, Vector3 } from "three";
import survey from "./peopleMover.json";

// © OpenStreetMap contributors (ODbL). The ways are joined by common node
// IDs, starting at the westbound exit from the Anaheim turntable. Keep the
// survey in the same local frame as the Disneyland Monorail (see anaheim.ts).
export const loading = { x: 400, z: -42 };
export const mountainCenter = { x: 387, z: 6 };
const ease = (t: number) => {
  const f = Math.max(0, Math.min(1, t));
  return f * f * (3 - 2 * f);
};
// The turntable, cabins and show buildings use a larger scale than the
// outdoor railway. Blend the two frames across the Skyway and the lagoon.
// Separate the two entrance lanes by a full canopy width plus a walkway.
const projected = survey.points.map(([u, v], i) => {
  const north = ease((-v - 47) / 22);
  const returnLane = i >= 225 && i <= 251;
  const outbound = i <= 16;
  const x = loading.x + (u - 427.7) * 1.6;
  const z =
    loading.z +
    (v + 41.85) * 1.44 +
    (i >= 7 && i <= 20 ? 1.55 * ease((i - 7) / 6) * ease((20 - i) / 4) : 0) -
    (i >= 232 && i <= 245 ? 2.42 * ease((i - 232) / 4) * ease((245 - i) / 6) : 0);
  const split =
    (outbound ? 1 : returnLane ? -1 : 0) *
    ease((u - 402.4) / 2.4) *
    ease((425.5 - u) / 2) *
    ease((6 - Math.abs(v + 41.85)) / 5);
  const y = 5 - 0.58 * ease((-v - 48) / 10);
  return new Vector3(
    x + (u - x) * north + (i > 115 && i < 139 ? 1.2 * ease((i - 115) / 8) * ease((139 - i) / 10) : 0),
    y,
    z + (v - z) * ease((-v - 44) / 12) + split * 1.39
  );
});
// Round off survey kinks before sweeping the vehicle-width guideway.
// Subdivide long straight spans first to keep the portals in position.
let points: Vector3[] = [];
projected.forEach((p, i) => {
  const q = projected[(i + 1) % projected.length];
  const count = Math.ceil(p.distanceTo(q) / 1.25);
  for (let j = 0; j < count; j++) points.push(p.clone().lerp(q, j / count));
});
// Even samples give a consistent turning radius at the tight Skyway bend.
const line = new CatmullRomCurve3(points, true);
line.arcLengthDivisions = 2400;
points = line.getSpacedPoints(Math.ceil(line.getLength() / 0.44)).slice(0, -1);
for (let pass = 0; pass < 30; pass++)
  points = points.map((p, i) => {
    const previous = points[(i + points.length - 1) % points.length],
      next = points[(i + 1) % points.length];
    const skyway = ease((p.x - 425) / 5) * ease((-p.z - 42) / 5) * ease((p.z + 60) / 7);
    const bend = ease((367 - p.x) / 6);
    const amount = pass < 8 ? 0.5 : Math.max(0.49 * skyway, 0.17 * bend);
    return previous
      .clone()
      .lerp(next, 0.5)
      .lerp(p, 1 - amount);
  });
// Rise above the Skyway, then descend beneath the station canopy.
// Grade follows distance even where survey nodes are very close together.
const summit = points.reduce(
  (best, p, i) => (p.distanceToSquared(projected[103]) < points[best].distanceToSquared(projected[103]) ? i : best),
  0
);
let run = 0;
for (let i = summit; i > 0 && run < 25; i--) {
  const step = points[i].distanceTo(points[i - 1]);
  points[i].y += 1.62 * ease(1 - run / 25);
  run += step;
}
run = 0;
for (let i = summit + 1; i < points.length && run < 18; i++) {
  run += Math.hypot(points[i].x - points[i - 1].x, points[i].z - points[i - 1].z);
  points[i].y += 1.62 * ease(1 - run / 18);
}
// Board halfway around the ring, with the opening doors on the inside.
const first = points.reduce(
  (best, p, i) => (p.distanceToSquared(projected[264]) < points[best].distanceToSquared(projected[264]) ? i : best),
  0
);
export const mover = new CatmullRomCurve3([...points.slice(first), ...points.slice(0, first)], true);
mover.arcLengthDivisions = 4200;
const samples = mover.getSpacedPoints(2000);
const chainage = (node: number) => {
  const p = projected[node];
  const i = samples.reduce((best, q, j) => (q.distanceToSquared(p) < samples[best].distanceToSquared(p) ? j : best), 0);
  return (mover.getLength() * i) / 2000;
};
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
    -0.47 * glance(tour.terminal - 5, tour.shop - 9) +
    0.92 * glance(tour.mountain + 1, tour.exit - 2) -
    0.49 * glance(tour.circle, tour.avenue - 8)
  );
}
