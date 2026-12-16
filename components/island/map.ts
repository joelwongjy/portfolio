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

export const rampForks = [1, -1].map((side) =>
  curve([
    [441, 36],
    [447, 36 + side * 1.5],
    [452, 36 + side * 5.8],
    [458, 36 + side * 6.2],
    [462.8, 36 + side * 10.5],
    [463.3, 36 + side * 14],
    [467, 36 + side * 18],
    [476, 36 + side * 18],
  ])
);
// A continuous promenade links the show buildings to the turntable and lagoon.
export const arcadeWalk = curve([
  [446.7, 219],
  [468, 221],
  [492, 191],
  [496, 163],
  [491, 144],
  [480, 131],
  [472, 100],
  [476, 54],
  [494, 43],
  [495, 17],
  [505, -6],
  [514, -15],
]);
export const motorWalk = curve([
  [514, -15],
  [533, -9],
  [561, 8],
  [584, 7],
]);
const arcadePaving = arcadeWalk.getSpacedPoints(200).concat(motorWalk.getSpacedPoints(60));
export const nearArcade = (x: number, z: number) =>
  (x > 350 && x < 476 && Math.abs(z - 36) < 9) ||
  (x > 380 && x < 465 && Math.abs(z - 36) < 12) ||
  (x > 453 && x < 501 && z > 15 && z < 60) ||
  (x > 478 && x < 533 && z > -38 && z < 0) ||
  (x > 439 && x < 595 && z > -31 && z < 223 && closest({ x, z }, arcadePaving) < 8);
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
    [0, 42],
    [14, 42],
    [30, 42],
    [47, 43],
    [64, 43],
    [80, 42],
    [96, 42],
  ]),
];
export const rail = curve(
  [
    [9, 33],
    [9, 46],
    [12, 58],
    [21, 67],
    [33, 70],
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
export const coachSpacing = 13.25;
export function onRail(d: number) {
  return rail.getPointAt((((d / railLength) % 1) + 1) % 1);
}

// A rigid coach spans its bogies. Local -Z points forward, and the visible
// rotation and collision box both use Three's rotation about Y.
export function trainAt(d: number) {
  const front = onRail(d + 3.35),
    rear = onRail(d - 3.35);
  const dy = height(front.x, front.z) - height(rear.x, rear.z);
  return {
    x: (front.x + rear.x) / 2,
    z: (front.z + rear.z) / 2,
    y: height(rear.x, rear.z) + dy / 2 + 0.13,
    pitch: Math.atan2(dy, distance(front, rear)),
    yaw: Math.atan2(rear.x - front.x, rear.z - front.z),
    // Extend the stop envelope over half the flexible connector.
    w: 1.72,
    d: coachSpacing / 2,
  };
}

// Separating axes of the two oriented footprints. The car can face across
// the tracks, so its bumpers, not just its centre, must clear the train.
export const wheelbase = 2 * 1.639 * 1.104;
export const carSize = { w: 1.435, d: 3.19 };
const carRadius = Math.hypot(carSize.w, carSize.d);
export function carOverlaps(car: Point & { yaw: number }, obstacle: Obstacle) {
  const dx = car.x - obstacle.x,
    dz = car.z - obstacle.z;
  const reach = obstacle.w + obstacle.d + carRadius;
  if (Math.abs(dx) > reach || Math.abs(dz) > reach) return false;
  const yaw = obstacle.yaw ?? 0;
  // Positive steering turns right. Scene objects use the opposite yaw sign.
  const angle = yaw + car.yaw;
  const c = Math.abs(Math.cos(angle)),
    s = Math.abs(Math.sin(angle));
  const { w, d } = carSize;
  const a = Math.cos(yaw),
    b = Math.sin(yaw);
  const u = Math.cos(car.yaw),
    v = Math.sin(car.yaw);
  return (
    Math.abs(dx * a - dz * b) < obstacle.w + w * c + d * s &&
    Math.abs(dx * b + dz * a) < obstacle.d + w * s + d * c &&
    Math.abs(dx * u + dz * v) < w + obstacle.w * c + obstacle.d * s &&
    Math.abs(dz * u - dx * v) < d + obstacle.w * s + obstacle.d * c
  );
}

// On a bend the ends of the two rigid cars leave a wedge between them.
// Anchor the flexible gangway at the same two points as the rendered mesh.
function gangway(front: ReturnType<typeof trainAt>, rear: ReturnType<typeof trainAt>) {
  const end = (p: typeof front, z: number) => {
    const offset = z * Math.cos(p.pitch) + 2.42 * Math.sin(p.pitch);
    return { x: p.x + Math.sin(p.yaw) * offset, z: p.z + Math.cos(p.yaw) * offset };
  };
  const a = end(front, 5.73),
    b = end(rear, -5.73);
  return {
    x: (a.x + b.x) / 2,
    z: (a.z + b.z) / 2,
    yaw: Math.atan2(b.x - a.x, b.z - a.z),
    w: 1.02,
    d: distance(a, b) / 2 + 0.15,
  };
}

// Lift the chase camera when its sightline crosses a coach. Begin before
// the train reaches the car so the view moves smoothly over the roof.
export function trainLift(eye: Vector3, focus: Vector3, coaches: ReturnType<typeof trainAt>[]) {
  let lift = 0;
  for (const p of coaches) {
    if (distance(focus, p) > distance(eye, focus) + 11) continue;
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw);
    for (let i = 1; i <= 32; i++) {
      const t = i / 32;
      const x = focus.x + (eye.x - focus.x) * t - p.x,
        z = focus.z + (eye.z - focus.z) * t - p.z;
      const border = Math.max(Math.abs(x * c - z * s) - p.w, Math.abs(x * s + z * c) - p.d);
      if (border >= 2) continue;
      const top = p.y + 5.03 - (x * s + z * c) * Math.tan(p.pitch);
      const rise = (top - focus.y) / t - (eye.y - focus.y);
      lift = Math.max(lift, Math.min(22, rise) * clamp(1 - border / 2, 0, 1));
    }
  }
  return lift;
}

export const places = [
  { name: "Station", section: "Experience", x: 18, z: 20, arrive: [1, 20, 1.57], color: "#d75131" },
  { name: "Lighthouse", section: "About me", x: -31, z: -23, arrive: [-21, -18, -1.1], color: "#14857d" },
  { name: "Joel’s room", section: "Projects", x: 56, z: -85, arrive: [55, -73, 0.09], color: "#c47516" },
  { name: "Outdoor cinema", section: "YouTube", x: 115, z: 9, arrive: [105, 11, 1.4], color: "#a34c79" },
  { name: "Bay walk", section: "Waterfront", x: 54, z: 94, arrive: [54, 83, Math.PI], color: "#387eae" },
] as const;
export const spawn = { x: -0.6, z: 65, yaw: -0.005 };
// OpenJio shares the projects stamp with the builds on the desk.
// Station Road lots and the counter share a tangent, even after road edits.
export function frontage(road: number, side: number, metres: number) {
  const street = roads[road],
    t = metres / street.getLength();
  const curb = street.getPointAt(t),
    tangent = street.getTangentAt(t);
  const yaw = Math.atan2(-side * tangent.z, side * tangent.x);
  const setback = roadHalfWidth(road) + 6.2;
  return { x: curb.x - setback * Math.sin(yaw), z: curb.z - setback * Math.cos(yaw), yaw, setback };
}
const izakaya = frontage(2, 1, 22);
export const supperTable = {
  x: izakaya.x + Math.sin(izakaya.yaw) * 2.25,
  z: izakaya.z + Math.cos(izakaya.yaw) * 2.25,
  yaw: izakaya.yaw,
};
export const atSupper = (p: Point) => p.z > supperTable.z && distance(p, supperTable) < 9.25;
// These are sights on the route. Neither interrupts driving with an action.
export function coastStamp(p: Point, walking: boolean) {
  if (distance(p, places[1]) < 14) return 1;
  if (walking && distance(p, places[4]) < 6) return 4;
}
// Approach the desk from the street and the screen from the parking area.
// A radius alone leaks actions through the backs of both buildings.
export const atCinema = (p: Point) =>
  p.x < places[3].x && Math.abs(p.z - places[3].z) < 10.5 && distance(p, places[3]) < 19;
export function nearPlace(p: Point) {
  if (atSupper(p)) return 2;
  if (p.x >= -11 && p.x <= 7 && p.z > 5 && p.z < 60) return 0;
  const desk = places[2];
  if (p.z > desk.z && Math.abs(p.x - desk.x) < 7.5 && distance(p, desk) < 19) return 2;
  if (atCinema(p)) return 3;
  return distance(p, places[4]) < 19 ? 4 : -1;
}

export const pierRoad = curve([
  [96, 42],
  [120, 42],
  [159, 42],
  [200, 42],
  [271, 42],
  [288, 40],
  [311, 36],
  [331, 36],
  [352, 36],
]);
export const promenade = curve([
  [208, 64],
  [208, 27],
  [208, 9],
]);
// Common platform level at the two ends of the interchange.
export const deckHeight = 5.176;
const landingZ = 47,
  footZ = 77;
const run = footZ - landingZ,
  slope = Math.atan2(deckHeight, run),
  thickness = 0.42;
// The walk runs along the top face. Offset the box centre along its local normal.
export const rampSlab = {
  x: 317,
  y: deckHeight / 2 - (thickness / 2) * Math.cos(slope),
  z: (landingZ + footZ) / 2 - (thickness / 2) * Math.sin(slope),
  length: Math.hypot(run, deckHeight),
  slope,
  thickness,
};
export const ramp = (x: number, z: number) => Math.abs(x - rampSlab.x) < 2.45 && z >= landingZ && z < footZ;
// A shorter stair on the town side joins the accessible ramp at the landing.
export const stair = (x: number, z: number) => x >= 303 && x < 315.1 && Math.abs(z - 28) < 1.8;
export const onConcourse = (x: number, z: number) =>
  (x > 315 && x < 319 && z >= 24 && z <= 47.1) ||
  (z > 25.35 && z < 30.65 && x > 315 && x < 333.2) ||
  (x > 330.14 && x < 333.2 && z >= 30 && z < 32.1);
// Keep the central wharf and the foot of the station ramp on land.
export const inlets = [
  [157, 197],
  [242, 306],
] as const;
export const quayEdge = 52;
// Each terrace ends just behind the room it serves. Rendering, the map
// and movement all follow this same stepped waterline.
export const wharf = [
  [157, 171, 23],
  [171, 201, 10],
  [201, 215, -5],
  [215, 243, 10],
  [243, 304, 22],
  [304, 312, 13],
] as const;
export const quayOutline = wharf.flatMap(([west, east, z]) => [
  { x: west, z },
  { x: east, z },
]);
export const onPier = (x: number, z: number) =>
  (x >= 157 &&
    x <= 312 &&
    z <= 85 &&
    wharf.some(([a, b, edge]) => x >= a && x <= b && z >= edge) &&
    !(z > quayEdge && inlets.some(([a, b]) => x >= a && x < b))) ||
  (x >= 108 && x < 157 && Math.abs(z - 42) < 5.25) ||
  (x > 312 && x < 650 && z >= -230 && z <= 300);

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
  stair(x, z)
    ? clamp((x - 303) / 11.7, 0, 1) * deckHeight
    : ramp(x, z)
    ? ((footZ - z) * deckHeight) / run
    : x >= 157
    ? 0
    : clamp((157 - x) / 28, 0, 1) *
      (8 * hill(x, z, 96, 3, 44) +
        4.6 * hill(x, z, 43, -51, 34) +
        2.4 * hill(x, z, -32, -25, 17) +
        2 * hill(x, z, 57, 72, 29));

export const roadPoints = roads.flatMap((r) => r.getSpacedPoints(Math.ceil(r.getLength())));
export const trackPoints = rail.getSpacedPoints(Math.ceil(railLength));
export function dirtRoad(p: Point) {
  if (p.x > 111 || (p.x >= 96 && Math.abs(p.z - 42) < 5.45)) return false;
  return closest(p, roadPoints) < 4.3 && closest(p, trackPoints) > 1.95;
}
type PointGrid = {
  length: number;
  cell: number;
  minX: number;
  minZ: number;
  cols: number;
  rows: number;
  buckets: (Point[] | undefined)[];
};
const pointGrids = new WeakMap<Point[], PointGrid>();

function getPointGrid(points: Point[]): PointGrid {
  const cached = pointGrids.get(points);
  if (cached && cached.length === points.length) return cached;
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity;
  for (let i = 0; i < points.length; i++) {
    const q = points[i];
    if (q.x < minX) minX = q.x;
    if (q.x > maxX) maxX = q.x;
    if (q.z < minZ) minZ = q.z;
    if (q.z > maxZ) maxZ = q.z;
  }
  const cell = 12;
  const cols = Math.max(1, Math.floor((maxX - minX) / cell) + 1);
  const rows = Math.max(1, Math.floor((maxZ - minZ) / cell) + 1);
  const buckets: (Point[] | undefined)[] = new Array(cols * rows);
  for (let i = 0; i < points.length; i++) {
    const q = points[i];
    const cx = Math.floor((q.x - minX) / cell);
    const cz = Math.floor((q.z - minZ) / cell);
    const idx = cz * cols + cx;
    const b = buckets[idx];
    if (b) b.push(q);
    else buckets[idx] = [q];
  }
  const grid: PointGrid = { length: points.length, cell, minX, minZ, cols, rows, buckets };
  pointGrids.set(points, grid);
  return grid;
}

export function closest(p: Point, points: Point[]) {
  const n = points.length;
  if (n < 32) {
    let d = Infinity;
    for (let i = 0; i < n; i++) {
      const q = points[i];
      const x = p.x - q.x,
        z = p.z - q.z;
      const dist2 = x * x + z * z;
      if (dist2 < d) d = dist2;
    }
    return Math.sqrt(d);
  }
  const g = getPointGrid(points);
  const gx = clamp(Math.floor((p.x - g.minX) / g.cell), 0, g.cols - 1);
  const gz = clamp(Math.floor((p.z - g.minZ) / g.cell), 0, g.rows - 1);
  let best2 = Infinity;
  const maxRing = Math.max(gx, g.cols - 1 - gx, gz, g.rows - 1 - gz);
  for (let r = 0; r <= maxRing; r++) {
    // Once we have a hit, stop expanding as soon as the nearest point of ring r cannot beat best2.
    if (r > 1 && ((r - 1) * g.cell) ** 2 >= best2) break;
    const x0 = Math.max(0, gx - r),
      x1 = Math.min(g.cols - 1, gx + r);
    const z0 = Math.max(0, gz - r),
      z1 = Math.min(g.rows - 1, gz + r);
    for (let cz = z0; cz <= z1; cz++) {
      const rowOff = cz * g.cols;
      for (let cx = x0; cx <= x1; cx++) {
        if (r > 0 && cx > x0 && cx < x1 && cz > z0 && cz < z1) continue;
        const b = g.buckets[rowOff + cx];
        if (!b) continue;
        for (let i = 0; i < b.length; i++) {
          const q = b[i];
          const dx = p.x - q.x,
            dz = p.z - q.z;
          const d2 = dx * dx + dz * dz;
          if (d2 < best2) best2 = d2;
        }
      }
    }
  }
  return Math.sqrt(best2);
}

export type Obstacle = Point & { w: number; d: number; yaw?: number; overhang?: number };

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
  return (
    land(p.x, p.z) && !ramp(p.x, p.z) && !stair(p.x, p.z) && !obstacles.some((o) => insideObstacle(p.x, p.z, o, 1.05))
  );
}

export type Controls = { gas: boolean; brake: boolean; left: boolean; right: boolean };
export class Trip {
  car = { ...spawn };
  speed = 0;
  steering = 0;
  pitch = 0;
  roll = 0;
  private pitchRate = 0;
  private rollRate = 0;
  private brakeHeld = false;
  braking = false;
  impact = 0;
  load = 0;
  gear = 1;
  odometer = 0;
  park() {
    this.speed = this.steering = this.load = this.impact = 0;
    this.pitch = this.roll = this.pitchRate = this.rollRate = 0;
    this.brakeHeld = this.braking = false;
    this.gear = 1;
  }
  // Resolve load transfer on the same short steps as the axle, including
  // after the wheels stop. Positive pitch lifts the nose, positive roll
  // compresses the left springs on a right turn.
  private settle(dt: number, acceleration: number) {
    const pitch = clamp(acceleration * 0.0032, -0.048, 0.036);
    const roll = clamp(((this.speed ** 2 * Math.tan(this.wheelAngle)) / wheelbase) * 0.006, -0.063, 0.063);
    this.pitchRate += ((pitch - this.pitch) * 155 - this.pitchRate * 17) * dt;
    this.rollRate += ((roll - this.roll) * 112 - this.rollRate * 15) * dt;
    this.pitch += this.pitchRate * dt;
    this.roll += this.rollRate * dt;
  }
  trainDistance = 0;
  readonly coaches = [trainAt(0), trainAt(-coachSpacing)];
  readonly connector = gangway(this.coaches[0], this.coaches[1]);
  readonly trainObstacles = [...this.coaches, this.connector];
  private trainSpeed = 0;
  get tramSpeed() {
    return this.trainSpeed;
  }
  private positionTrain(d: number) {
    this.trainDistance = d;
    this.coaches.forEach((coach, i) => Object.assign(coach, trainAt(d - i * coachSpacing)));
    Object.assign(this.connector, gangway(this.coaches[0], this.coaches[1]));
  }
  moveTrain(dt: number, walker?: Point, dog?: Point) {
    if (dt > 0.01) {
      const n = Math.ceil(dt / 0.01);
      for (let i = 0; i < n; i++) this.moveTrain(dt / n, walker, dog);
      return;
    }
    if (!this.departed && !walker) return;
    this.departed = true;
    const blocked = (coach: Obstacle) =>
      carOverlaps(this.car, coach) ||
      (walker && insideObstacle(walker.x, walker.z, coach, 0.2)) ||
      (dog && insideObstacle(dog.x, dog.z, coach, 0.49));
    // Brake on approach. Recheck both swept ends each physics step in case
    // somebody steps onto the track while the train is already braking.
    const ahead = this.trainSpeed ** 2 / 8 + 0.35;
    const lead = trainAt(this.trainDistance + ahead);
    const bend = Math.abs(Math.sin(lead.yaw - this.coaches[1].yaw));
    const target =
      blocked(lead) || blocked(trainAt(this.trainDistance + ahead - coachSpacing)) ? 0 : 6.5 - 1.75 * bend * bend;
    this.trainSpeed += clamp(target - this.trainSpeed, -4 * dt, 2.05 * dt);
    if (!this.trainSpeed) return;
    const next = this.trainDistance + dt * this.trainSpeed;
    const front = trainAt(next),
      rear = trainAt(next - coachSpacing);
    const joint = gangway(front, rear);
    if (blocked(front) || blocked(rear) || blocked(joint)) {
      this.trainSpeed = 0;
      return;
    }
    this.trainDistance = next;
    Object.assign(this.coaches[0], front);
    Object.assign(this.coaches[1], rear);
    Object.assign(this.connector, joint);
  }

  departed = false;
  constructor(public obstacles: Obstacle[]) {}
  jump(id: number) {
    if (id < 0) {
      this.car = { ...spawn };
      this.positionTrain(0);
      this.trainSpeed = 0;
      this.departed = false;
    } else {
      const [x, z, yaw] = places[id].arrive;
      this.car = { x, z, yaw };
      // On fast travel, let the rear carriage clear the station entrance.
      if (id === 0 && distance(trainAt(this.trainDistance), places[0]) < 32) this.positionTrain(31);
    }
    this.park();
  }
  releaseBrake() {
    this.brakeHeld = false;
  }
  step(dt: number, input: Controls) {
    if (dt <= 0) return;
    // Bound integration even for slow frames and callers outside the render loop.
    if (dt > 0.01) {
      const n = Math.ceil(dt / 0.01);
      for (let i = 0; i < n; i++) this.step(dt / n, input);
      return;
    }
    const previous = this.speed;
    // Braking to a standstill keeps the brake applied. A fresh press at
    // rest selects reverse. Both pedals together always request a stop.
    if (!input.brake) this.brakeHeld = false;
    else if (previous > 0 || input.gas) this.brakeHeld = true;
    this.braking = this.brakeHeld || (input.gas && previous < 0);
    const throttle = this.braking ? 0 : Number(input.gas) - Number(input.brake);
    this.impact *= Math.exp(-dt * 8);
    if (throttle) this.departed = true;
    this.moveTrain(dt);
    const v = this.car;
    const lane =
      nearArcade(v.x, v.z) ||
      (v.x >= 96 && Math.abs(v.z - (42 - 6 * clamp((v.x - 271) / 40, 0, 1))) < 5.45) ||
      Math.abs(v.x - 208) < 6 ||
      (v.x <= 110 && closest(v, roadPoints) < 4.6);
    // Let the Chevy open up on the causeway, easing off before the station curve.
    const openRoad =
      lane && throttle > 0 && Math.abs(v.z - 42) < 5.3 ? clamp(Math.min((v.x - 92) / 32, (300 - v.x) / 42), 0, 1) : 0;
    const magnitude = Math.abs(previous);
    const grip = lane ? 1 : 0.74;
    if (this.braking || !throttle) {
      // A rolling stop uses much less deceleration than the service brake.
      const drag = this.braking ? 14.5 * grip : (lane ? 1.12 : 2.25) + magnitude * (lane ? 0.5 : 0.8);
      this.speed = Math.sign(previous) * Math.max(0, magnitude - drag * dt);
    } else {
      const thrust = (9 + 4 * openRoad) * grip;
      const resistance = lane ? 0.49 - 0.055 * openRoad : 0.7;
      this.speed = Math.max(-4.6, (previous + throttle * thrust * dt) * Math.exp(-dt * resistance));
    }
    this.load += (Math.abs(throttle) - this.load) * (1 - Math.exp(-dt * 9));
    // Separate upshift and downshift thresholds avoid hunting on bends.
    this.gear =
      this.gear === 1
        ? this.speed > 8
          ? 2
          : 1
        : this.gear === 2
        ? this.speed < 6.1
          ? 1
          : this.speed > 16
          ? 3
          : 2
        : this.speed < 13
        ? 2
        : 3;
    const direction = Number(input.right) - Number(input.left);
    const response = !direction || direction * this.steering < 0 ? 13 : 10 - 4 * clamp(magnitude / 19, 0, 1);
    this.steering += (direction - this.steering) * (1 - Math.exp(-dt * response));
    // Integrate around the rear axle. Wheel angle falls with speed and
    // reversing follows the same arc backwards. Never slide along world axes.
    const travel = this.speed * dt;
    if (!travel) {
      this.speed = 0;
      this.settle(dt, 0);
      return;
    }
    const turn = (travel * Math.tan(this.wheelAngle)) / wheelbase;
    const mid = v.yaw + turn / 2;
    const next = {
      x: v.x + Math.sin(mid) * travel + Math.cos(mid) * wheelbase * Math.sin(turn / 2),
      z: v.z - Math.cos(mid) * travel + Math.sin(mid) * wheelbase * Math.sin(turn / 2),
      yaw: v.yaw + turn,
    };
    if (
      this.trainObstacles.some((o) => carOverlaps(next, o)) ||
      !land(next.x, next.z) ||
      ramp(next.x, next.z) ||
      stair(next.x, next.z) ||
      this.obstacles.some((o) => carOverlaps(next, o))
    ) {
      if (magnitude > 1.3) {
        this.impact = magnitude;
        this.pitchRate -= clamp(previous * 0.057, -0.42, 0.82);
      }
      this.speed = this.load = 0;
      this.settle(dt, 0);
      return;
    }
    this.odometer += travel;
    this.settle(dt, (this.speed - previous) / dt);
    Object.assign(v, next);
  }
  get wheelAngle() {
    return this.steering * Math.atan(wheelbase / (5.45 + 0.077 * this.speed ** 2));
  }
}
