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
// All distances are along the guideway. The exit from the arcade
// continues straight into the mountain, without a break for daylight.
export const passage = {
  glass: 398,
  balcony: 455,
  pictures: 1206,
  lobby: 1255,
  exit: 1292,
};
export const enclosures = [
  [terminal.entry, passage.balcony],
  [tour.tunnel, tour.daylight],
  [passage.pictures, passage.exit],
] as const;
export function rideShade(d: number) {
  return Math.max(
    inTerminal(d),
    fade(d, terminal.exit - 15, passage.glass + 6, 10),
    fade(d, tour.tunnel - 1, tour.daylight + 2, 6),
    fade(d, passage.pictures - 1, passage.exit + 1, 6)
  );
}

// A few long looks, with a forward view between them. Positive is left.
// Keep the subject in view as the train curves past it.
const glances = [
  // start, end, ease distance, yaw, pitch, lean
  [140, 182, 10, 1.54, -0.115, 1],
  [207, 233, 9, 1.04, -0.445, 1],
  [283, 385, 20, 1.39, 0.04, 0.65],
  [414, 451, 12, 1.03, -0.22, 0.71],
  [458, 508, 14, 0.85, -0.09, 0.55],
  [538, 595, 13, 0.8, 0.04, 0.4],
  [606, 660, 13, 1.54, -0.088, 0.79],
  [679, 717, 13, -1.12, -0.38, -0.88],
  [762, 795, 12, 0.98, -0.22, 0.81],
  [848, 879, 12, -0.68, -0.28, -0.78],
  [891, 937, 15, -1.09, -0.31, -0.79],
  [936, 972, 12, -1.22, 0.31, -0.75],
  [970, 1048, 17, -1.43, -0.183, -0.87],
  [1069, 1096, 10, 0.63, -0.19, 0.42],
  [1103, 1164, 16, -1.29, -0.175, -0.9],
  [1165, 1204, 12, -0.77, 0.19, -0.69],
  [1206, 1289, 10, 1.52, -0.03, 0.84],
  [1303, 1334, 10, 1.29, -0.03, 0.59],
  [1335, 1385, 13, 1.15, -0.04, 0.65],
  [1393, 1425, 11, 0.54, -0.06, 0.31],
] as const;
function glance(d: number) {
  const sign = Math.atan2(6, 102.4 - Math.min(106, d));
  const approach = 0.84 + (sign - 0.84) * ease((d - 69) / 17);
  let yaw = approach * fade(d, 30, 119, 13);
  let pitch = -0.095 * fade(d, 41, 119, 13);
  let lean = 0.65 * fade(d, 30, 119, 15);
  for (const [start, end, edge, y, p, l] of glances) {
    if (d <= start || d >= end) continue;
    const w = fade(d, start, end, edge);
    yaw += w * y;
    pitch += w * p;
    lean += w * l;
  }
  yaw += 0.75 * ease((d - 160) / 11) * fade(d, 140, 182, 10) + 0.58 * ease((d - 214) / 11) * fade(d, 207, 233, 9);
  // Follow the red title briefly as it passes the side of the car.
  const title = Math.PI / 2 + Math.atan2(d - 1217.34, 3.95);
  yaw += (title - yaw) * fade(d, 1211, 1223, 5);
  yaw -= 0.28 * fade(d, 1221, 1286, 9);
  yaw -= 0.48 * fade(d, 1313, 1325, 5);
  yaw += 0.37 * fade(d, 1324, 1334, 5);
  pitch -= 0.15 * fade(d, 1250, 1288, 10);
  return { yaw, pitch, lean };
}
// Looking farther left must always turn the camera farther left, even
// during the guided look back through the second window. Compress the
// remaining angle on the near side and keep the opposite side reachable.
export function seatView(d: number, orbit: number, tilt: number) {
  const { yaw, pitch, lean } = glance(d);
  const range = 1.98;
  const turn = Math.min(1, Math.abs(orbit) / range);
  const edge = Math.max(range, Math.abs(yaw) + 0.52);
  const target = Math.sign(orbit) === Math.sign(yaw) ? Math.sign(orbit) * edge : Math.sign(orbit) * range;
  const heading = yaw + (target - yaw) * turn + Math.sign(orbit) * Math.max(0, Math.abs(orbit) - range);
  const follow = 1 - ease(Math.abs(heading - yaw) / 1.7);
  return { heading, pitch: tilt + follow * pitch, lean: follow * lean };
}
