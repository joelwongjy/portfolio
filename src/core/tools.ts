import * as T from "three";

import { LOOK } from "./look";
import { LOW, LOW_SUN } from "./low";

export const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const SUN = new T.Vector3(...((LOW ? LOW_SUN : LOOK?.sun) ?? [-0.44, 0.44, 0.78])).normalize();
export const freshRide = () => ({ x: 1.9, z: 1.2, heading: 0, speed: 0, steer: 0, throttle: 0, dial: 0.8, battery: 0.86, horn: 0, bump: 0, lean: 0, on: false, mode: "title" as const, visited: [], near: null });

export const fill = <A extends T.TypedArray>(to: A, f: (i: number) => number) => { for (let i = 0; i < to.length; i++) to[i] = f(i); return to; };
