import { CatmullRomCurve3, Vector3 } from "three";

import beam from "./beam.json";

// Local plan coordinates. Reference points are in the same 2048 × 1479 frame
// over Anaheim, from (-117.929,33.816) to (-117.914,33.807). Tracks are
// illustrated at park scale. Hidden sections and vertical profiles are inferred.
export const east = (u: number) => 334 + (u - 604) * 0.18;
export const south = (v: number) => 36 + (v - 1074) * 0.18;
function alignment(points: number[][]) {
  const path = new CatmullRomCurve3(
    points.map(([u, v, h]) => new Vector3(east(u), h, south(v))),
    true
  );
  path.arcLengthDivisions = 2500;
  return path;
}
// © OpenStreetMap contributors (ODbL), via OpenFreeMap. Omit the maintenance spur.
// Widen the two parallel beam clearances for the scaled vehicles.
const plan = alignment(
  beam.map(([u, v], i) => {
    const alongHarbor = i > beam.length / 2 && u >= 1830 && v >= 561 && v < 1020;
    return [alongHarbor ? u + 12 : u, v, 5 + 3 * Math.min(1, Math.max(0, (u - 720) / 350))];
  })
);
// Grade separation where the outbound beam crosses the lagoon loops.
export const monorail = new CatmullRomCurve3(
  plan
    .getSpacedPoints(900)
    .slice(0, -1)
    .map((p, j) => {
      const d = (j * plan.getLength()) / 900;
      const weight = Math.min(1, Math.max(0, Math.min((d - 277) / 29, (404 - d) / 34)));
      p.y += 3.68 * weight * weight * (3 - 2 * weight);
      return p;
    }),
  true
);
monorail.arcLengthDivisions = 2600;
export const mover = alignment([
  [1608, 640, 5],
  [1588, 650, 5],
  [1543, 649, 5],
  [1505, 649, 5],
  [1481, 664, 5],
  [1489, 694, 5],
  [1511, 717, 5],
  [1548, 728, 5],
  [1588, 717, 5],
  [1621, 732, 5],
  [1677, 735, 5.7],
  [1702, 698, 7.9],
  [1728, 671, 8.7],
  [1731, 636, 8.5],
  [1708, 609, 6.7],
  [1679, 615, 5],
  [1662, 642, 5],
  [1673, 672, 5],
  [1718, 674, 5],
  [1748, 647, 5.1],
  [1754, 601, 7.3],
  [1761, 564, 8.45],
  [1768, 544, 6.3],
  [1777, 522, 4.68],
  [1777, 469, 5],
  [1762, 425, 5],
  [1734, 400, 5],
  [1705, 401, 5],
  [1687, 430, 5],
  [1652, 447, 5],
  [1615, 440, 5],
  [1591, 414, 5],
  [1583, 370, 5],
  [1600, 338, 5],
  [1637, 315, 5],
  [1679, 325, 5],
  [1718, 353, 5],
  [1764, 373, 5],
  [1800, 389, 5],
  [1811, 452, 5],
  [1818, 506, 5],
  [1810, 556, 5],
  [1782, 569, 5],
  [1741, 567, 5],
  [1705, 550, 4.67],
  [1656, 535, 4.67],
  [1604, 550, 5],
  [1554, 552, 5],
  [1510, 561, 5],
  [1491, 577, 5],
  [1480, 596, 5],
  [1484, 612, 5],
  [1487, 630, 5],
  [1513, 634, 5],
  [1575, 633, 5],
]);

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

export const mountainCenter = { x: 475, z: -7 };
export function rocketRoute(side: number) {
  const section = [
    [4, 1.4, 19],
    [4, 1.4, 12],
    [4, 2, 7],
    [4, 5, 2],
    [4, 10, -4],
    [4, 15, -10],
    [5, 17, -14],
    [9, 17.4, -15],
    [13, 16, -11],
    [16, 15, -4],
    [17, 13, 4],
    [13, 10, 13],
    [7, 9, 15],
    [3, 9, 11],
    [2, 9, 6],
    [6, 9, 3],
    [11, 8, 5],
    [12, 6, 10],
    [9, 5, 15],
    [4, 5, 17],
    [1.8, 5, 14],
    [1.8, 5.7, 7],
    [2, 3.6, 0],
    [5, 3, -3],
    [9, 5.6, -5],
    [15, 6, -8],
    [18, 5, -4],
    [17, 4, 2],
    [13, 3, 3],
    [10, 2.6, -1],
    [11, 2.4, -8],
    [15, 2, -12],
    [19, 2, -8],
    [21, 1.4, 2],
    [20, 1.4, 9],
    [15, 1.4, 17],
    [9, 1.4, 21],
    [5, 1.4, 21],
  ];
  return new CatmullRomCurve3(
    section.map(([x, y, z]) => new Vector3(mountainCenter.x + x * side, y, mountainCenter.z + z)),
    true
  );
}
