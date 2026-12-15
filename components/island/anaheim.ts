import { CatmullRomCurve3, Vector3 } from "three";

import beam from "./beam.json";

import { worldX, worldZ } from "./peopleMover";

// Beam and motor course coordinates use a 2048 × 1479 reference frame.
export const east = (u: number) => worldX(-117.929 + (u * 0.015) / 2048);
export const south = (v: number) => worldZ(33.816 - (v * 0.009) / 1479);
function alignment(points: number[][]) {
  const path = new CatmullRomCurve3(
    points.map(([u, v, h]) => new Vector3(east(u), h, south(v))),
    true
  );
  path.arcLengthDivisions = 2500;
  return path;
}
// © OpenStreetMap contributors (ODbL), via OpenFreeMap. Omit the maintenance spur.
// Only the off-site connector goes to the island interchange.
const mappedBeam = beam.map(([u, v]) => new Vector3(east(u), 8, south(v)));
const stationBeam = ([u, v]: number[]) => new Vector3(334 + (u - 604) * 0.18, 5, 36 + (v - 1074) * 0.18);
const plan = new CatmullRomCurve3(
  [
    ...beam.slice(0, 7).map(stationBeam),
    new Vector3(349, 5.6, 9),
    new Vector3(359, 6.4, 13),
    new Vector3(369, 7.7, 34),
    new Vector3(380, 8, 130),
    new Vector3(396, 8, 198),
    new Vector3(430, 8, 236),
    new Vector3(481, 8, 255),
    ...mappedBeam.slice(36, 143),
    new Vector3(631, 8, 211),
    new Vector3(603, 8, 270),
    new Vector3(534, 8, 283),
    new Vector3(395, 8, 268),
    new Vector3(348, 8, 228),
    new Vector3(334.9, 6, 166),
    new Vector3(334.9, 5, 85),
    ...beam.slice(178).map(stationBeam),
  ],
  true
);
plan.arcLengthDivisions = 8000;
// Anchor the overhead crossing to the unchanged east side of the loop.
const crossing = plan.getSpacedPoints(2400).findIndex((p) => p.x > 610 && p.z < 102);
const approachLength = (plan.getLength() * crossing) / 2400;
// Grade separation where the outbound beam crosses the lagoon loops.
export const monorail = new CatmullRomCurve3(
  plan
    .getSpacedPoints(3000)
    .slice(0, -1)
    .map((p, j) => {
      const d = (j * plan.getLength()) / 3000 - approachLength;
      const weight = Math.min(1, Math.max(0, Math.min((d - 2) / 69, (608 - d) / 128)));
      p.y += 3.68 * weight * weight * (3 - 2 * weight);
      // Clear the Circle-Vision roof along the south side of the lagoon.
      if (p.z < 0) p.y += 2.3 * Math.min(1, Math.max(0, (497 - p.x) / 30)) * Math.min(1, Math.max(0, (p.z + 74) / 35));
      return p;
    }),
  true
);
monorail.arcLengthDivisions = 9000;
export { mover, mountainCenter } from "./peopleMover";

// A guide-rail motor course threading between the elevated alignments.
export const autopia = alignment([
  [1773, 598, 0.22],
  [1787, 563, 0.22],
  [1799, 503, 0.22],
  [1782, 447, 0.22],
  [1767, 395, 0.22],
  [1779, 358, 0.22],
  [1749, 321, 0.22],
  [1689, 306, 0.22],
  [1656, 310, 0.22],
  [1617, 315, 0.22],
  [1593, 359, 0.22],
  [1610, 399, 0.22],
  [1647, 418, 0.22],
  [1690, 412, 0.22],
  [1715, 393, 0.22],
  [1706, 368, 0.22],
  [1657, 360, 0.22],
  [1644, 369, 0.22],
  [1659, 386, 0.22],
  [1629, 387, 0.22],
  [1622, 352, 0.22],
  [1657, 339, 0.22],
  [1711, 346, 0.22],
  [1746, 384, 0.22],
  [1728, 423, 0.22],
  [1747, 462, 0.22],
  [1767, 501, 0.22],
  [1752, 541, 0.22],
  [1753, 588, 0.22],
]);

// The show building uses its own interior scale. All cues below are measured
// along this single continuous centreline, including the return to the dock.
const flightPlan = [
  [0, 0, 0],
  [0, 0, -12],
  [0, 0, -20],
  [3, 0, -28],
  [11, 0, -31],
  [18, 1, -31],
  [32, 6, -31],
  [40, 6.5, -31],
  [57, 6.5, -31],
  [65, 7, -31],
  [84, 15, -31],
  [103, 23, -31],
  [111, 24, -31],
  [121, 24, -27],
  [125, 24, -17],
  [121, 24, -7],
  [111, 24, -3],
  [100, 25, -3],
  [88, 29, -3],
  [80, 29, -3],
  [67, 26, -6],
  [54, 20, -16],
  [41, 18, -17],
  [29, 19, -10],
  [25, 19, 3],
  [31, 17, 17],
  [45, 13, 24],
  [63, 14, 24],
  [86, 17, 16],
  [105, 16, 14],
  [119, 13, 20],
  [125, 12, 33],
  [120, 12, 46],
  [107, 11, 52],
  [89, 10, 50],
  [70, 9, 39],
  [54, 8, 24],
  [46, 7, 7],
  [50, 6, -7],
  [62, 6, -13],
  [80, 5, -10],
  [96, 4, 2],
  [98, 4, 16],
  [89, 3, 27],
  [74, 3, 27],
  [62, 3, 20],
  [48, 2, 17],
  [32, 1, 24],
  [22, 0, 37],
  [12, 0, 40],
  [3, 0, 36],
  [0, 0, 27],
  [0, 0, 15],
];
export const flight = new CatmullRomCurve3(
  flightPlan.map(([x, y, z]) => new Vector3(x, y, z)),
  true
);
flight.arcLengthDivisions = flightPlan.length * 96;
const at = (index: number) => flight.getLengths()[index * 96];
export const cues = {
  depart: at(1),
  lift: at(4),
  transfer: at(7),
  climb: at(9),
  crest: at(12),
  countdown: at(17),
  release: at(19),
  reentry: at(45),
  brakes: at(48),
  dock: at(52),
};
