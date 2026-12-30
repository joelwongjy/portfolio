import * as T from "three";

import { LOOK } from "../../core/look";
import { LOW, LOW_E } from "../../core/low";
import { SUN } from "../../core/tools";

export const SUN_COLOUR = new T.Color(...(LOW ? LOW_E : LOOK?.sunColour ?? [1.17, 0.97, 0.7] as [number, number, number]));
export const SUN_POWER = LOW ? 1 : LOOK?.sunPower ?? 8.2;
export const SKY_GAIN = LOOK?.sky.gain ?? 0.8;
export const HAZE = { density: LOOK?.haze.density ?? 0.0007, cool: new T.Vector3(...(LOOK?.haze.cool ?? [0.48, 0.58, 0.72])), warm: new T.Vector3(...(LOOK?.haze.warm ?? [1.04, 0.88, 0.68])) };
export const STREET = { half: 7.9, top: 9.4, north: -78, south: 6 };
export const AMBIENT = LOOK?.ambient ?? {
  skyWest: [0.38, 0.5, 0.72], skyEast: [0.195, 0.275, 0.42], wallEast: [0.82, 0.64, 0.43], wallWest: [0.078, 0.084, 0.102], groundSun: [0.47, 0.4, 0.31], groundShade: [0.052, 0.06, 0.08], court: [0.2, 0.34, 0.57],
} as const;
export const glsl = (v: ArrayLike<number>) => `vec3(${Array.from(v, (n) => n.toFixed(5)).join(",")})`;
export const SUN_GLSL = glsl(SUN.toArray());
export const FLAT = glsl(new T.Vector3(SUN.x, 0, SUN.z).normalize().toArray());
export const f = (n: number) => n.toFixed(5);
