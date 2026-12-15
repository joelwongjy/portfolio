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

// The 1990 on-ride recording enters the passage around 1:29. The
// first opening follows about ten seconds later, with a second view
// beyond the divider. Distances are measured from the boarding point.
export const terminal = {
  entry: 137.4,
  exit: 264.4,
  windows: [
    [148.5, 163.2],
    [166.8, 174.2],
    [213.6, 226.5],
  ],
} as const;
const fade = (d: number, a: number, b: number, edge: number) => ease((d - a) / edge) * ease((b - d) / edge);
export const inTerminal = (d: number) => fade(d, terminal.entry - 0.8, terminal.exit + 1.4, 3.6);
export const arcadeLight = (d: number) => fade(d, terminal.windows[2][0] - 6, terminal.windows[2][1] + 6, 6);
export function tourLook(d: number) {
  // The approach is straight. Track the centre of the projecting sign,
  // six metres to the left, until the train starts turning at the end.
  const sign = Math.atan2(6, 102.4 - Math.min(106, d));
  const approach = 0.84 + (sign - 0.84) * ease((d - 69) / 17);
  return (
    approach * fade(d, 30, 119, 13) +
    (1.54 + 0.75 * ease((d - 160) / 11)) * fade(d, 140, 182, 10) +
    (1.04 + 0.58 * ease((d - 214) / 11)) * fade(d, 207, 233, 9) +
    1.19 * fade(d, tour.mountain + 1, tour.exit - 2, 8) -
    0.49 * fade(d, tour.circle, tour.avenue - 8, 8)
  );
}
export function tourPitch(d: number) {
  return -0.095 * fade(d, 41, 119, 13) - 0.115 * fade(d, 142, 181, 9) - 0.445 * fade(d, 208, 232, 8);
}
// Lean toward the open side to see over the sill on downward views.
export function tourLean(d: number) {
  return 0.65 * fade(d, 30, 119, 15) + fade(d, 141, 181, 8) + fade(d, 206, 234, 9);
}

// Looking farther left must always turn the camera farther left, even
// during the guided look back through the second window. Compress the
// remaining angle on the near side and keep the opposite side reachable.
export function seatView(d: number, orbit: number, tilt: number) {
  const yaw = tourLook(d);
  const range = 1.98;
  const turn = Math.min(1, Math.abs(orbit) / range);
  const edge = Math.max(range, Math.abs(yaw) + 0.52);
  const target = Math.sign(orbit) === Math.sign(yaw) ? Math.sign(orbit) * edge : Math.sign(orbit) * range;
  const heading = yaw + (target - yaw) * turn + Math.sign(orbit) * Math.max(0, Math.abs(orbit) - range);
  const follow = 1 - ease(Math.abs(heading - yaw) / 1.7);
  return { heading, pitch: tilt + follow * tourPitch(d), lean: follow * tourLean(d) };
}
