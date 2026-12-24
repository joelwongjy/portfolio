import type * as T from "three";

import type { Guest } from "../parts/people/guests";
import type { Ctx } from "../core/types";
import type { Box, Ground, Model } from "./model";
import type { Place } from "./place";
import type { Rider } from "./rider-types";

// What anything that adds to the ride (src/ride/fall/index.ts, if it exists) is given and must give back.
export type Contact = {
  dt: number; real: number;                          // seconds of ride time and of wall time since the last frame
  x: number; y: number; z: number; heading: number; speed: number; vx: number; vz: number;
  half: [wide: number, long: number];                // the scooter's footprint, half sizes in metres, turned by heading
  visitors: Guest[];                                 // each has .agent {x, z, yaw, speed, group.fade}
};
export type Hooks = {
  ctx: Ctx; model: Model; rider: Rider; ground: Ground;
  place: Place;                                      // everything solid, for any heading: solids and boxes may be moved or taken out while riding
  boxes?: Box[];                                     // parked things, half sizes: fallen people come to rest against them
  pace: { scale: number };                           // 1 is real time; 0.3 is slow motion for everything but the hud
  shake: (amount: number) => void;                   // 0..1, dies away on its own; ignored with reduced motion
  knock: (side: number, speed: number) => void;      // -40% speed and a wobble; side is where the scooter is thrown
  warm: (o: T.Object3D) => void;                     // compile what will be shown later
};
export type Extra = {
  group?: T.Object3D;
  contacts?: boolean;                                // true: this module finds the contacts and calls knock itself
  step: (c: Contact) => void;                        // after the visitors and the scooter have moved, before drawing
  reset: () => void;                                 // puts everything back; the page itself never asks for it, only tests do
  canGrab?: (() => boolean) | boolean;               // something is in reach: shows the Grab button
  grab?: () => void;                                 // the button, or the E key
};
export type BuildExtra = (h: Hooks) => Promise<Extra> | Extra;
