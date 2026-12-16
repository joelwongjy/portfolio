import { carOverlaps, clamp, distance, Point } from "./map";
import { allotment, atLot, bayWalk, headland, homes, homeModel } from "./neighborhoods";

const bayHouse = homes.find((lot) => homeModel(lot) === "BayHouse")!;
const boatShop = homes.find((lot) => homeModel(lot) === "Boatworks")!;
const waterfront = (metres: number) => bayWalk.getPointAt(metres / bayWalk.getLength());
const facing = (a: Point, b: Point) => Math.atan2(b.x - a.x, b.z - a.z);

// Routes stay in walkable space. Bearings at rest point to the subject
// (the plants, boats or shop window), independent of the approach.
export const errands = {
  gardener: {
    point: (d: number) => atLot(allotment, 0, d),
    ends: [-2.08, 2.08],
    speed: 0.89,
    look: [allotment.yaw - Math.PI / 2, allotment.yaw + Math.PI / 2],
    pause: 4.3,
  },
  photographer: {
    point: (d: number) => atLot(headland, d, -1.38),
    ends: [-2.59, 2.36],
    speed: 1.08,
    look: [headland.yaw + Math.PI + 0.54, headland.yaw + Math.PI - 0.34],
    pause: 6.7,
  },
  shopper: {
    point: waterfront,
    ends: [18, 46],
    speed: 1.32,
    look: [facing(waterfront(18), bayHouse), facing(waterfront(46), boatShop)],
    pause: 3.7,
  },
};
export type Errand = keyof typeof errands;

export class Resident {
  readonly route;
  readonly body;
  private along: number;
  private destination = 1;
  private delay = 0;
  private blocked = 0;
  yaw: number;
  stride = 0;
  pace = 0;
  work = 0;
  constructor(public job: Errand) {
    const route = (this.route = errands[job]);
    this.along = route.ends[0];
    this.delay = route.pause;
    this.yaw = route.look[0];
    const { x, z } = route.point(this.along);
    this.body = { x, z, w: 0.35, d: 0.35 };
  }
  step(dt: number, car: Point & { yaw: number }, walker?: Point, dog?: Point) {
    const route = this.route;
    const remaining = route.ends[this.destination] - this.along;
    const dir = Math.sign(remaining);
    let target = this.yaw,
      travel = 0;
    this.work = 0;
    if (this.delay > 0) {
      this.delay = Math.max(0, this.delay - dt);
      target = route.look[1 - this.destination];
      const elapsed = route.pause - this.delay;
      this.work = clamp(Math.min((elapsed - 0.86) * 2, this.delay * 2), 0, 1);
    } else {
      // Turn in place before setting off. Advance the stride only by
      // distance travelled, even if a parked car cuts off the pavement.
      const next = this.along + dir * Math.min(Math.abs(remaining), dt * route.speed);
      const p = route.point(next);
      target = facing(this.body, p);
      if (Math.cos(target - this.yaw) > 0.93) {
        if (
          (walker && distance(p, walker) < 0.85) ||
          (dog && distance(p, dog) < 0.95) ||
          carOverlaps(car, { x: p.x, z: p.z, w: 0.54, d: 0.54 })
        ) {
          this.blocked += dt;
          if (this.blocked > 1.5 && Math.abs(this.along - route.ends[1 - this.destination]) > 0.9) {
            this.destination = 1 - this.destination;
            this.blocked = 0;
          }
        } else {
          this.blocked = 0;
          travel = Math.abs(next - this.along);
          this.along = next;
          this.body.x = p.x;
          this.body.z = p.z;
          if (next === route.ends[this.destination]) {
            this.delay = route.pause;
            this.destination = 1 - this.destination;
          }
        }
      }
    }
    const turn = target - this.yaw;
    this.yaw += clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -dt * 3.9, dt * 3.9);
    this.stride += (travel * Math.PI) / 0.59;
    this.pace += ((travel > 0 ? 1 : 0) - this.pace) * (1 - Math.exp(-dt * 13));
  }
}
