import { clamp, Point } from "./map";

export const townGate = { x: 442, z: 36, y: 5.45 };
export const interchangeBoards = [
  { x: 316.85, z: 30, width: 4.06, front: "Ōfuna ↑   │   Park →", back: "← Park   │   Exit ↑" },
  { x: 329.76, z: 25.3, width: 4.61, front: "← Ōfuna   │   Park ↓", back: "Exit →" },
];

// Bring the camera down before the lens reaches a low beam. Use the
// whole sightline so a long zoom cannot put the deck in front of the car.
const overhead = [
  [505, 540, -60, -24, 2.94],
  [313, 343, 20, 69, 3.27],
  [344, 389, 24, 43, 3.61],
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
