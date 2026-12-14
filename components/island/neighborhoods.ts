import { curve, insideObstacle, Obstacle, places, roadHalfWidth, roads } from "./map";

// Frontages are measured along the road centreline in metres. Gaps leave the
// workshop, platform, cinema junction and post office their own forecourts.
export const streets = [
  { district: "pine", road: 0, side: 1, doors: [113, 125, 137, 161, 173, 185] },
  { district: "hill", road: 0, side: 1, doors: [214, 226, 238] },
  { district: "bay", road: 0, side: 1, doors: [381, 397, 409] },
  { district: "station", road: 2, side: 1, doors: [22, 36] },
  { district: "station", road: 2, side: -1, doors: [27] },
  { district: "garden", road: 3, side: -1, doors: [97, 118, 134] },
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

// Stay parallel to the street through bends so the individual paths meet
// one continuous pavement. Extend the bay walk to the post office.
export const sidewalks = streets.map(({ road, side, district, doors }) => {
  const street = roads[road];
  const start = district === "bay" ? 362 : doors[0] - 4;
  const end = doors[doors.length - 1] + 4;
  const offset = side * (roadHalfWidth(road) + 0.48);
  return curve(
    Array.from({ length: end - start + 1 }, (_, i) => {
      const t = (start + i) / street.getLength();
      const p = street.getPointAt(t),
        tangent = street.getTangentAt(t);
      return [p.x + tangent.z * offset, p.z - tangent.x * offset];
    })
  );
});
export const gardenEdges = (lot: Home) =>
  [-1, 1].map((side) => ({
    ...atLot(lot, 2.54 * side, 4.62),
    yaw: lot.yaw,
    w: 1.48,
    d: 0.37,
  }));

export const camps = [
  { x: 24, z: 34 },
  { x: 33, z: 34 },
  { x: 23, z: 47 },
  { x: 31, z: 47 },
];
export const shops = [
  { wall: "#f4b545", roof: "#1b7774", x: places[0].x, z: places[0].z, yaw: -Math.PI / 2, label: "七里ヶ浜" },
  { wall: "#62afb1", roof: "#dd4226", x: places[2].x, z: places[2].z, yaw: 0, label: "WORKSHOP" },
  { wall: "#e65732", roof: "#1b7774", x: places[4].x, z: places[4].z, yaw: Math.PI, label: "POST OFFICE" },
  { wall: "#fff1cd", roof: "#dd4226", x: 116, z: 22, yaw: -Math.PI / 2, label: "BOX OFFICE" },
];

const yards: Obstacle[] = [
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
