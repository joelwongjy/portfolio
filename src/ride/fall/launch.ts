import { clamp } from "./maths";
import type { Ragdoll } from "./ragdoll";

/** How the scooter meets them: its course and speed, how far off its middle line they stood (-1 left edge .. 1 right edge; someone square in the way goes to the right more often, where the camera can see), and a number from 0 to 1 that is theirs alone. */
export type Blow = { fx: number; fz: number; speed: number; off: number; luck: number };
/**
 * The scooter's nose is low and its bars are at the waist, so people are bowled along ahead of it and off to the side, never under it.
 * A blow in the middle tips them over; one near the edge spins them round.
 */
export const launch = (r: Ragdoll, b: Blow) => {
  const v = b.speed, side = b.off >= (b.luck < 0.7 ? -0.3 : 0.3) ? 1 : -1, edge = clamp(Math.abs(b.off), 0, 1), rx = -b.fz, rz = b.fx; // r: the scooter's right
  // Low nose: it takes the legs from under them, so most sit down on thin air and land on their back. Now and then the bars catch them first and they go over head first.
  const over = b.luck > 0.7, on = v * (over ? 1 : 0.84 + 0.1 * b.luck) * (1 - 0.32 * edge), out = side * (0.8 + v * (0.17 + 0.09 * edge)), up = 0.45 + v * (over ? 0.15 : 0.105) * (1 - 0.4 * edge) + 0.35 * ((b.luck * 7.3) % 1);
  const tip = v * (1 - 0.45 * edge) * (over ? 0.4 : -0.4 - 0.12 * ((b.luck * 3.7) % 1)), spin = side * (edge * v * 0.85 + ((b.luck * 5.1) % 1 - 0.5) * 2.2), roll = side * (0.2 + v * 0.06);
  // tipping about the scooter's right-hand axis sends the head on ahead; rolling sends it out to the side
  r.fling(b.fx * on + rx * out, up, b.fz * on + rz * out, -rx * tip + b.fx * roll, -spin, -rz * tip + b.fz * roll);
  return { side, up };
};
/** The scooter and its rider as five boxes: centre and half size, x right, y up, z back. */
export const SCOOTER = [[0, 0.24, 0, 0.27, 0.17, 0.6], [0, 0.6, -0.44, 0.1, 0.25, 0.1], [0, 0.8, -0.62, 0.19, 0.13, 0.14], [0, 0.95, -0.34, 0.27, 0.07, 0.08], [0, 0.95, 0.12, 0.22, 0.5, 0.24]];
