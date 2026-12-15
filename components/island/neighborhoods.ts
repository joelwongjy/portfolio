import { curve, height, insideObstacle, Obstacle, places, roadHalfWidth, roads } from "./map";

// Frontages are measured along the road centreline in metres. Gaps leave the
// workshop, platform, cinema junction and bay walk their own forecourts.
export const streets = [
  { district: "pine", road: 0, side: 1, doors: [113, 125, 137, 161, 173, 185] },
  { district: "hill", road: 0, side: 1, doors: [214, 226, 238] },
  { district: "bay", road: 0, side: 1, doors: [381, 397, 409] },
  { district: "station", road: 2, side: 1, doors: [22, 36] },
  { district: "station", road: 2, side: -1, doors: [27] },
  { district: "garden", road: 3, side: -1, doors: [92, 111, 140] },
] as const;

export const homes = streets.flatMap(({ district, road, side, doors }) => {
  const street = roads[road];
  const setback = roadHalfWidth(road) + 6.2;
  return doors.map((metres, index) => {
    const t = metres / street.getLength();
    const curb = street.getPointAt(t);
    const tangent = street.getTangentAt(t);
    const yaw = Math.atan2(-side * tangent.z, side * tangent.x);
    const x = curb.x - setback * Math.sin(yaw),
      z = curb.z - setback * Math.cos(yaw);
    return { x, z, yaw, road, metres, district, index, setback, w: 3.48, d: 2.9 };
  });
});
export type Home = (typeof homes)[number];

export function atLot(p: Home, across: number, forward: number) {
  const s = Math.sin(p.yaw),
    c = Math.cos(p.yaw);
  return { x: p.x + c * across + s * forward, z: p.z - s * across + c * forward };
}

export function homeModel(h: Home) {
  if (h.district === "bay") return ["BayHouse", "Ryokan", "Boatworks"][h.index];
  if (h.district === "garden") return ["Garden97", "Garden118", "Garden134"][h.index];
  return h.district[0].toUpperCase() + h.district.slice(1) + h.metres;
}

// Stay parallel to the street through bends so the individual paths meet
// one continuous pavement. Continue to the rail at the water’s edge.
export const sidewalks = streets.map(({ road, side, district, doors }) => {
  const street = roads[road];
  const start = district === "bay" ? 360 : doors[0] - 4;
  const end = doors[doors.length - 1] + 4;
  const offset = side * (roadHalfWidth(road) + 0.48);
  const points = Array.from({ length: end - start + 1 }, (_, i) => {
    const t = (start + i) / street.getLength();
    const p = street.getPointAt(t),
      tangent = street.getTangentAt(t);
    return [p.x + tangent.z * offset, p.z - tangent.x * offset];
  });
  if (district === "bay") points.push([8.68, 95.2], [8.06, 96.4], [8, 100.8]);
  return curve(points);
});
export const bayWalk = sidewalks[streets.findIndex((s) => s.district === "bay")];
export const bayRail = { x: 8, z: 102.42, w: 2.52, d: 0.13 };
export const baySeating: Obstacle[] = [
  { x: 50.83, z: 94, w: 1.34, d: 0.45 },
  { x: 57.17, z: 93.65, w: 1.34, d: 0.8 },
  { x: 54, z: 98.33, w: 6.42, d: 0.13 },
];
export const bayLamps = [
  { x: 48.03, z: 88.72 },
  { x: 35.15, z: 89.98 },
  { x: 21.83, z: 94.51 },
  { x: 9.43, z: 96.71 },
].map((p) => ({ ...p, w: 0.16, d: 0.16 }));

export const gardenEdges = (lot: Home) =>
  [-1, 1].map((side) => ({
    ...atLot(lot, 2.54 * side, 4.62),
    yaw: lot.yaw,
    w: 1.48,
    d: 0.37,
  }));

export const camps = [
  { x: 24, z: 31 },
  { x: 33, z: 31 },
  { x: 19, z: 50 },
  { x: 26, z: 50 },
];
export const shops = [
  {
    wall: "#f4b545",
    roof: "#1b7774",
    x: places[0].x,
    z: places[0].z,
    yaw: -Math.PI / 2,
    label: "STATION",
    model: "Seaside",
  },
  { wall: "#62afb1", roof: "#dd4226", x: places[2].x, z: places[2].z, yaw: 0, label: "ROOM", model: "PineWorks" },
  { wall: "#fff1cd", roof: "#dd4226", x: 116, z: 22, yaw: -Math.PI / 2, label: "BOX OFFICE", model: "Tickets" },
];

const yards: Obstacle[] = [
  { x: 8, z: 100.43, w: 2.64, d: 2.25 },
  ...bayLamps,
  { x: 54, z: 94, w: 6.1, d: 5.8 },
  ...homes.map((h) => ({ ...atLot(h, 0, 1.4), yaw: h.yaw, w: 4.4, d: 5.4 })),
  ...shops.map((s) => ({ ...s, w: 6.1, d: 5.8 })),
  { x: 28, z: 42, w: 9, d: 12 },
  { x: 20, z: 29, w: 5, d: 2.2 },
  { x: 12.8, z: 22, w: 2.4, d: 11.6 },
];
export function inYard(x: number, z: number, buffer: number) {
  return yards.some(
    (y) => Math.abs(x - y.x) < 16 + buffer && Math.abs(z - y.z) < 16 + buffer && insideObstacle(x, z, y, buffer)
  );
}
