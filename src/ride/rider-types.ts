// The contract between src/ride/rider.ts (rider agent) and src/ride/main.ts (game agent). Scooter only.
import type * as T from "three";
import type { Ctx } from "../core/types";
import type { PoseName, Rig, Shapes } from "./rider/load";
import type { looks } from "./rider/look";
import type { Act, Skeleton } from "./rider/pose";
import type { Scooter } from "./scooter";
export type RiderState = {
  x: number; y: number; z: number;   // scooter centre on the ground, metres
  heading: number;                   // radians; 0 rides towards -z (the castle), positive turns left
  pitch: number; roll: number;       // slope of the ground under the scooter, plus any wheel lift
  speed: number;                     // m/s, 0..10
  steer: number;                     // -1 (right) .. 1 (left), handlebar, already smoothed
  lean: number;                      // -1 (right) .. 1 (left), body shift into the turn, already smoothed
  rush: number;                      // -1 hard braking .. 1 boosting
  bump: number;                      // 0..1 jolt this frame, for suspension and basket
  horn: number;                      // 0..1
  wave: number;                      // 0..1 one-hand wave
  look: number;                      // head yaw, radians
};
export type Rider = {
  group: T.Object3D;                               // rider and scooter; add to the scene
  update: (dt: number, s: RiderState) => void;     // poses body, cloth, wheels, bars, suspension
  chest: T.Vector3;                                // world position for the camera to frame
  hold: ((dt: number) => void) | null;             // src/ride/crash takes the pose over here, after the riding pose has been worked out
  again: (act: Act | null) => void;                // src/ride/steal works this frame's pose out once more, with the hands and trunk busy
  parts: { rig: Rig; poses: PoseName[]; bones: Skeleton; ride: Scooter; look: ReturnType<typeof looks>; shapes: Shapes; rows: Float32Array };
  ready: boolean;                                  // true when final textures are in
};
export type BuildRider = (ctx: Ctx) => Promise<Rider>;
