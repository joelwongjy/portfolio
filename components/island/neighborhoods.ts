import { frontage, curve, height, insideObstacle, Obstacle, places, roadHalfWidth, roads } from "./map";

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

const lots = streets.flatMap(({ district, road, side, doors }) => {
  return doors.map((metres, index) => ({
    ...frontage(road, side, metres),
    road,
    metres,
    district,
    index,
    w: 3.48,
    d: 2.9,
  }));
});
export const headland = lots.find((lot) => lot.district === "pine" && lot.metres === 125)!;
export const allotment = lots.find((lot) => lot.district === "garden" && lot.metres === 92)!;
export const homes = lots.filter((lot) => lot !== headland && lot !== allotment);
export type Home = (typeof lots)[number];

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

export function gardenEdges(lot: Home): Obstacle[] {
  // The inn has an open colonnade, the boat shop has oars and the
  // izakaya has stools. Only the other plots have flower boxes.
  const name = homeModel(lot);
  if (name === "Station22")
    return [-1, 1].map((side) => ({ ...atLot(lot, side * 1.46, 2.95), yaw: lot.yaw, w: 0.37, d: 0.37 }));
  if (name === "Ryokan")
    return [-3.23, -1.16, 1.16, 3.23].map((x) => ({ ...atLot(lot, x, 4.04), yaw: lot.yaw, w: 0.15, d: 0.15 }));
  if (name === "Boatworks")
    return [-1, 1].map((side) => ({ ...atLot(lot, side * 2.13, 4.1), yaw: lot.yaw, w: 0.85, d: 0.19 }));
  const shop = ["Hill238", "Garden118", "Pine137"].includes(name);
  return [-1, 1].map((side) => ({
    ...atLot(lot, side * (shop ? 2.59 : 2.36), shop ? 4.54 : 4.23),
    yaw: lot.yaw,
    w: shop ? 1.31 : 1.23,
    d: shop ? 0.29 : 0.54,
  }));
}

export const beds = [-2.08, 0, 2.08].flatMap((f) =>
  [-1, 1].map((side) => ({
    ...atLot(allotment, side * 2.12, f),
    yaw: allotment.yaw,
    w: 1.36,
    d: 0.59,
    side,
    f,
  }))
);
export const bench = { ...atLot(headland, -1.94, 0.38), yaw: headland.yaw, w: 1.29, d: 0.43 };
export const headlandRail = { ...atLot(headland, 0, -2.76), yaw: headland.yaw, w: 3.93, d: 0.095 };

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
  ...lots.map((h) => ({ ...atLot(h, 0, 1.4), yaw: h.yaw, w: 4.4, d: 5.4 })),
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
