import { CatmullRomCurve3, Vector3 } from "three";

export type Point = { x: number; z: number };
export const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));
export const distance = (p: Point, q: Point) => Math.hypot(p.x - q.x, p.z - q.z);
export function randomSequence(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

export function curve(coords: number[][], closed = false) {
  const path = new CatmullRomCurve3(
    coords.map(([x, z]) => new Vector3(x, 0, z)),
    closed
  );
  path.arcLengthDivisions = 800;
  return path;
}

export const coast = curve(
  [
    [-10, 43],
    [-9, 17],
    [-19, 0],
    [-39, -10],
    [-43, -24],
    [-36, -36],
    [-13, -42],
    [4, -62],
    [20, -89],
    [61, -96],
    [93, -80],
    [105, -56],
    [129, -32],
    [136, 7],
    [119, 37],
    [124, 73],
    [96, 104],
    [53, 100],
    [26, 113],
    [4, 102],
    [-15, 74],
  ],
  true
).getSpacedPoints(240);
export const roadHalfWidth = (index: number) => (index === 0 ? 4.54 : 3.61);
export const roads = [
  curve(
    [
      [0, 42],
      [0, 12],
      [-4, -10],
      [6, -29],
      [16, -53],
      [40, -73],
      [71, -70],
      [88, -51],
      [106, -15],
      [104, 17],
      [95, 44],
      [96, 75],
      [75, 86],
      [54, 82],
      [37, 83],
      [8, 89],
      [0, 68],
    ],
    true
  ),
  curve([
    [-4, -10],
    [-13, -17],
    [-24, -20],
  ]),
  curve([
    [0, 6],
    [26, 6],
    [44, 0],
    [71, 8],
    [104, 17],
  ]),
  curve([
    [40, -73],
    [44, -44],
    [37, -20],
    [44, 0],
    [55, 31],
    [43, 58],
    [37, 83],
  ]),
  curve([
    [55, 31],
    [77, 44],
    [95, 44],
  ]),
];
export const rail = curve(
  [
    [9, 33],
    [9, 59],
    [22, 70],
    [59, 67],
    [81, 51],
    [88, 15],
    [84, -18],
    [72, -44],
    [48, -55],
    [27, -45],
    [19, -20],
    [9, 0],
  ],
  true
);
export const railLength = rail.getLength();
export function trainAt(d: number) {
  const t = (((d / railLength) % 1) + 1) % 1;
  const { x, z } = rail.getPointAt(t);
  const tangent = rail.getTangentAt(t);
  return { x, z, yaw: Math.atan2(-tangent.x, -tangent.z) };
}

export const places = [
  { name: "Seaside Station", section: "Experience", x: 18, z: 20, arrive: [1, 20, 1.57], color: "#d75131" },
  { name: "Beacon Point", section: "About me", x: -31, z: -23, arrive: [-21, -18, -1.1], color: "#14857d" },
  { name: "Pine Workshop", section: "Projects", x: 56, z: -85, arrive: [55, -73, 0.09], color: "#c47516" },
  { name: "Hilltop Cinema", section: "YouTube", x: 115, z: 9, arrive: [105, 11, 1.4], color: "#a34c79" },
  { name: "Bay Post Office", section: "Links", x: 54, z: 94, arrive: [53, 83, 3.05], color: "#387eae" },
] as const;
export const spawn = { x: 0, z: 42, yaw: -0.22 };
export const nearPlace = (p: Point) => places.findIndex((q) => distance(p, q) < 19);

export const pierRoad = curve([
  [96, 42],
  [120, 42],
  [159, 42],
  [200, 42],
  [271, 42],
]);
export const circuit = curve(
  [
    [177, 13],
    [177, -39],
    [189, -56],
    [226, -56],
    [260, -61],
    [286, -54],
    [296, -30],
    [291, 4],
    [299, 34],
    [287, 62],
    [243, 70],
    [209, 66],
    [185, 55],
    [177, 34],
  ],
  true
);
export const racingLine = circuit.getSpacedPoints(360);
export const promenade = curve([
  [208, 64],
  [208, 27],
  [208, -27],
  [220.5, -68],
]);
export const ramp = (x: number, z: number) => Math.abs(x - 220.5) < 2.45 && z < -68 && z >= -97;
export const onPier = (x: number, z: number) =>
  (x >= 157 && x <= 312 && z >= -85 && z <= 85) ||
  (x >= 108 && x < 157 && Math.abs(z - 42) < 5.25) ||
  ramp(x, z) ||
  (x > 312 && x < 574 && z >= -122 && z <= 85);

// The map, terrain mesh and wheels share the same coast and elevation.
export function land(x: number, z: number) {
  if (onPier(x, z)) return true;
  let inside = false;
  for (let i = 1; i < coast.length; i++) {
    const a = coast[i - 1],
      b = coast[i];
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
  }
  return inside;
}
const hill = (x: number, z: number, cx: number, cz: number, r: number) =>
  Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (r * r));
export const height = (x: number, z: number) =>
  ramp(x, z)
    ? ((-68 - z) * 7.65) / 29
    : x >= 157
    ? 0
    : clamp((157 - x) / 28, 0, 1) *
      (8 * hill(x, z, 96, 3, 44) +
        4.6 * hill(x, z, 43, -51, 34) +
        2.4 * hill(x, z, -32, -25, 17) +
        2 * hill(x, z, 57, 72, 29));

export const roadPoints = roads.flatMap((r) => r.getSpacedPoints(Math.ceil(r.getLength())));
export const trackPoints = rail.getSpacedPoints(Math.ceil(railLength));
export function closest(p: Point, points: Point[]) {
  let d = Infinity;
  for (let i = 0; i < points.length; i++) {
    const q = points[i];
    const x = p.x - q.x,
      z = p.z - q.z;
    d = Math.min(d, x * x + z * z);
  }
  return Math.sqrt(d);
}

export type Obstacle = Point & { w: number; d: number; yaw?: number };

// Rotate the query into the building's local frame. A world-aligned box would
// block the verge at bends and leave the rear corners passable.
export function insideObstacle(x: number, z: number, o: Obstacle, margin: number) {
  const dx = x - o.x,
    dz = z - o.z;
  if (!o.yaw) return Math.abs(dx) < o.w + margin && Math.abs(dz) < o.d + margin;
  const c = Math.cos(o.yaw),
    s = Math.sin(o.yaw);
  return Math.abs(dx * c - dz * s) < o.w + margin && Math.abs(dx * s + dz * c) < o.d + margin;
}
export function clear(p: Point, obstacles: Obstacle[]) {
  return land(p.x, p.z) && !ramp(p.x, p.z) && !obstacles.some((o) => insideObstacle(p.x, p.z, o, 1.05));
}

export type Controls = { gas: boolean; brake: boolean; left: boolean; right: boolean };
export class Trip {
  car = { ...spawn };
  speed = 0;
  steering = 0;
  trainDistance = 0;

  racing = false;
  departed = false;
  constructor(public obstacles: Obstacle[]) {}
  jump(id: number) {
    this.racing = false;
    if (id < 0) {
      this.car = { ...spawn };
      this.trainDistance = 0;
      this.departed = false;
    } else {
      const [x, z, yaw] = places[id].arrive;
      this.car = { x, z, yaw };
      // On fast travel, let the rear carriage clear the station entrance.
      if (id === 0 && distance(trainAt(this.trainDistance), places[0]) < 32) this.trainDistance = 31;
    }
    this.speed = this.steering = 0;
  }
  step(dt: number, input: Controls) {
    const throttle = Number(input.gas) - Number(input.brake);
    const braking = throttle * this.speed < 0;
    if (throttle) this.departed = true;
    if (this.departed) this.trainDistance += dt * 6.5;
    const v = this.car;
    const lane =
      v.x > 110
        ? Math.abs(v.z - 42) < 5 || closest(v, racingLine) < 5.8 || Math.abs(v.x - 208) < 6
        : closest(v, roadPoints) < 4.6;
    this.speed += throttle * (braking ? (this.racing ? 26 : 14) : this.racing ? 15 : 9) * dt;
    this.speed *= Math.exp(-dt * (throttle ? (lane ? (this.racing ? 0.415 : 0.49) : 0.88) : 1.55));
    this.speed = Math.max(-6, this.speed);
    if (!throttle && Math.abs(this.speed) < 0.07) this.speed = 0;
    this.steering +=
      (Number(input.right) - Number(input.left) - this.steering) * (1 - Math.exp(-dt * (this.racing ? 14 : 10)));
    v.yaw += this.steering * clamp(this.speed * 0.31, -1.78, this.racing ? 2.05 : 1.78) * dt;
    const x = v.x + Math.sin(v.yaw) * this.speed * dt,
      z = v.z - Math.cos(v.yaw) * this.speed * dt;
    if (clear({ x, z }, this.obstacles)) {
      v.x = x;
      v.z = z;
    } else if (clear({ x: v.x, z }, this.obstacles)) {
      v.z = z;
      this.speed *= Math.exp(-dt * 4);
    } else if (clear({ x, z: v.z }, this.obstacles)) {
      v.x = x;
      this.speed *= Math.exp(-dt * 4);
    } else this.speed = 0;
  }
}
