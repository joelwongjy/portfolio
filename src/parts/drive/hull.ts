import type * as T from "three";

import type { Hull } from "../../core/motion";
import type { Floor, Spot } from "../../core/rides";

const TRAIN: Hull = [[-1.9, -1, -12], [1.9, 3.2, 12]], WHEELS: Hull = [[-1.4, 0.12, -4.2], [1.4, 4.6, 4.2]], STEAMER: Hull = [[-6, 0.25, -24], [6, 16, 24]], SMALL: Hull = [[-1.9, 0.2, -7], [1.9, 3.8, 7]];
const KNOWN: [RegExp, Hull][] = [[/^launch\.seat/, [[-1.05, -0.3, -3.2], [1.05, 1.75, 2]]], [/^monorail/, TRAIN], [/^wheels/, WHEELS], [/^river/, STEAMER], [/^(subs|jungle)/, SMALL], [/^course/, [[-0.9, 0.1, -2], [0.9, 1.7, 1.7]]], [/^rails/, [[-1.7, 0.2, -9], [1.7, 4.2, 9]]], [/^mover/, [[-1, -0.1, -3.4], [1, 2.6, 3.4]]]];
export const SCOOTER: Hull = [[-0.5, 0.05, -0.8], [0.5, 1.85, 0.95]];
const made = new Map<string, Hull>();
export const hullOf = (o: Spot | Floor): { frame: T.Object3D; hull: Hull } | null => {
  if (!o.frame) return null;
  let hull = KNOWN.find(([k]) => k.test(o.id))?.[1] ?? made.get(o.id);
  if (!hull) {
    if ("eye" in o && Array.isArray(o.eye)) { const [x, y, z] = o.eye, back = Math.abs((o as Spot).yaw) > 2; hull = [[x - 1.3, y - 1.25, z - (back ? 1.4 : 2.6)], [x + 1.3, y + 1.1, z + (back ? 2.6 : 1.4)]]; }
    else { const { edge } = o as Floor, xs = edge.map((p) => p[0]), zs = edge.map((p) => p[1]), y = (o as Floor).y; hull = [[Math.min(...xs) - 0.3, (typeof y === "number" ? y : 0) - 0.4, Math.min(...zs) - 0.3], [Math.max(...xs) + 0.3, (typeof y === "number" ? y : 1) + 2.8, Math.max(...zs) + 0.3]]; }
    made.set(o.id, hull);
  }
  return { frame: o.frame, hull };
};
