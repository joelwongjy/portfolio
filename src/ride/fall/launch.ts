import { clamp } from "./maths";
import type { Ragdoll } from "./ragdoll";

/** How the scooter meets them: its course and speed, how far off its middle line they stood (-1 left edge .. 1 right edge; someone square in the way goes to the right more often, where the camera can see), and a number from 0 to 1 that is theirs alone. */
export type Blow = { fx: number; fz: number; speed: number; off: number; luck: number };
/**
 * The scooter hits at shin height: the legs are swept on ahead while the trunk stays where it was and folds, so they go over sideways, low,
 * come down on a hip or a shoulder, and slide and roll along the road beside the scooter. It is hard, but it never lifts anybody far off the ground.
 */
export const launch = (r: Ragdoll, b: Blow) => {
  const v = b.speed, side = b.off >= (b.luck < 0.7 ? -0.3 : 0.3) ? 1 : -1, edge = clamp(Math.abs(b.off), 0, 1), rx = -b.fz, rz = b.fx, l2 = (b.luck * 7.3) % 1, l3 = (b.luck * 3.7) % 1; // r: the scooter's right
  const over = b.luck > 0.74, on = v * (0.66 + 0.12 * l2) * (1 - 0.3 * edge), out = side * (1.0 + v * 0.17) * (0.8 + 0.35 * edge), up = Math.sqrt(19.62 * ceiling(v)) * 0.86;
  // Over sideways, a little turned: the head goes out to the side, the legs on ahead. Now and then somebody is caught behind the knees and dives forward.
  const roll = ((side * 1.36) / ((up + Math.sqrt(up * up + 15.7)) / 9.81)) * (over ? 0.5 : 1), tip = v * (over ? 0.27 : -0.09 * (0.4 + l3)), spin = side * (0.5 + edge * v * 0.3 + (l3 - 0.5) * 1.6);
  r.fling(b.fx * on + rx * out, up, b.fz * on + rz * out, -rx * tip + b.fx * roll, -spin, -rz * tip + b.fz * roll);
  const sweep = Math.min(v, 7.7) * (over ? -0.06 : 0.2) * (1 - 0.35 * edge), lag = -v * (over ? 0 : 0.07);
  for (const [from, to, k] of [[10, 11, 0.45], [11, 13, 1], [13, 14, 0.45], [14, 16, 1]]) r.shove(b.fx * sweep * k, (over ? 0.1 : 0.4) * k, b.fz * sweep * k, from, to);
  r.shove(b.fx * lag, 0, b.fz * lag, 2, 10);
  return { side, up };
};
/** How far above where it stood the middle of a body may ever get, in metres, after a blow of this speed. */
export const ceiling = (v: number) => 0.05 + 0.0125 * Math.min(v, 7.7) + 0.06 * Math.max(0, v - 7.7);
/** The scooter and its rider as boxes: centre and half size, x right, y up, z back, from the middle of its wheels. The bumper leads; basket and bars are a hand's breadth behind it. */
export const SCOOTER = [[0, 0.2, 0, 0.27, 0.13, 0.64], [0, 0.6, -0.34, 0.08, 0.27, 0.09], [0, 0.82, -0.34, 0.2, 0.12, 0.17], [0, 0.93, -0.22, 0.28, 0.05, 0.1], [0, 0.95, 0.12, 0.22, 0.5, 0.24]];
/** The ground it covers: half width, to the front, to the back. */
export const FOOT = [0.29, 0.66, 0.62] as const;
