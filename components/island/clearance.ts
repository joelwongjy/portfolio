import { carSize, clamp, Point, Obstacle } from "./map";

export const townGate = { x: 354, z: 36, y: 5.45 };
export const interchangeBoards = [
  { x: 316.85, z: 30, width: 4.06, front: "Shōnan ↑   │   Park →", back: "← Park   │   Exit ↑" },
  { x: 329.76, z: 25.3, width: 4.61, front: "← Shōnan   │   Park ↓", back: "Exit →" },
];

// Bring the camera down before the lens reaches a low beam. Use the
// whole sightline so a long zoom cannot put the deck in front of the car.
const overhead = [
  [378, 588, -192, 195, 2.94],
  [313, 343, 20, 69, 3.27],
  [344, 364, 24, 43, 3.61],
  [townGate.x - 1, townGate.x + 1, 27, 45, 3.53],
];
export function driveCeiling(eye: Point & { y: number }, focus: Point) {
  // Only the lens passes close to the bunting. Leave the long opening
  // shot alone until the lens itself approaches the market entrance.
  const gate = clamp((Math.hypot(eye.x + 0.57, eye.z - 59.65) - 7.5) / 8, 0, 1);
  let y = Math.min(eye.y, 3.48 + (eye.y - 3.48) * gate * gate * (3 - 2 * gate));

  for (const [west, east, north, south, limit] of overhead) {
    const gap = Math.max(
      0,
      west - Math.max(eye.x, focus.x),
      Math.min(eye.x, focus.x) - east,
      north - Math.max(eye.z, focus.z),
      Math.min(eye.z, focus.z) - south
    );
    const t = clamp(gap / 13, 0, 1);
    y = Math.min(y, limit + (eye.y - limit) * t * t * (3 - 2 * t));
  }
  return y;
}

// Clip the chase arm against each building in its own coordinate system.
// A sweep covers thin walls even at full zoom. The extra clearance includes
// projecting eaves and the near plane, independently of the driving footprint.
export function clearArm(focus: Point, eye: Point, walls: readonly Obstacle[]) {
  const vx = eye.x - focus.x,
    vz = eye.z - focus.z;
  const length = Math.hypot(vx, vz);
  let limit = 1;
  for (const wall of walls) {
    const padding = wall.overhang;
    if (padding === undefined) continue;
    const dx = focus.x - wall.x,
      dz = focus.z - wall.z;
    const reach = wall.w + wall.d + 2 * (padding + 0.32) + length * limit;
    if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
    const c = Math.cos(wall.yaw ?? 0),
      s = Math.sin(wall.yaw ?? 0);
    const x = dx * c - dz * s,
      z = dx * s + dz * c;
    // A car can pull in under a deep awning. Don't let the padded
    // footprint swallow the focus and disable the entire sweep.
    const skin = Math.min(padding + 0.32, Math.max(0, Math.max(Math.abs(x) - wall.w, Math.abs(z) - wall.d) - 0.3));
    const w = wall.w + skin,
      d = wall.d + skin;
    const u = vx * c - vz * s,
      v = vx * s + vz * c;
    // Parallel arms never enter a slab they start outside of.
    if ((Math.abs(u) < 1e-8 && Math.abs(x) > w) || (Math.abs(v) < 1e-8 && Math.abs(z) > d)) continue;
    const enterX = Math.abs(u) < 1e-8 ? -Infinity : (-Math.sign(u) * w - x) / u;
    const exitX = Math.abs(u) < 1e-8 ? Infinity : (Math.sign(u) * w - x) / u;
    const enterZ = Math.abs(v) < 1e-8 ? -Infinity : (-Math.sign(v) * d - z) / v;
    const exitZ = Math.abs(v) < 1e-8 ? Infinity : (Math.sign(v) * d - z) / v;
    const enter = Math.max(enterX, enterZ);
    if (enter >= 0 && enter < limit && enter <= Math.min(exitX, exitZ)) limit = enter;
  }
  return length * limit;
}

// Project the rotated half-extents onto the screen, with room for the
// nearer corners of the bumpers and the depth of the bonnet.
export function driveFov(base: number, aspect: number, range: number, angle: number) {
  const span = carSize.w * Math.abs(Math.cos(angle)) + carSize.d * Math.abs(Math.sin(angle));
  return clamp((360 / Math.PI) * Math.atan((span * 1.22) / (range * aspect)), base, 101);
}
