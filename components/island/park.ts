import { autopia, east, monorail, mover, rocketRoute, south } from "./anaheim";
import { circuit, clamp, Controls, distance, places, Point, Trip } from "./map";

export const carPitch = 6.692;
export const rides = [
  { name: "PeopleMover", speed: 6, path: mover },
  { name: "Space Mountain", speed: 12, path: rocketRoute(1) },
  { name: "Monorail", speed: 18, path: monorail },
  { name: "Autopia", speed: 7, path: autopia },
];
// Face the palm boulevard and the market walk, leaving the track approaches open.
export const shopRows = [
  { z: 18, street: 36, doors: [394, 408, 422] },
  { z: 54, street: 36, doors: [359, 373, 387] },
  { z: 54, street: 36, doors: [429, 443] },
  { z: -57, street: -42, doors: [359, 373, 387] },
  { z: -27, street: -42, doors: [394, 408, 422] },
];

export function onShopWalk(x: number, z: number) {
  return shopRows.some(
    (r) =>
      x >= r.doors[0] - 8 &&
      x <= r.doors[r.doors.length - 1] + 8 &&
      z >= Math.min(r.z, r.street) &&
      z <= Math.max(r.z, r.street)
  );
}

export const discoveries = [
  { x: east(1608), z: south(640), label: "Board PeopleMover", radius: 9 },
  { x: 475, z: 23, label: "Board Space Mountain", radius: 11 },
  { x: 334, z: 36, label: "Board monorail", radius: 10 },
  { x: 185, z: 16, label: "Take the wheel", radius: 7 },
  { x: 228, z: 33, label: "Play a record", radius: 8 },
  { x: 109, z: 9, label: "Start projector", radius: 8 },
  { x: places[4].x - 3.18, z: places[4].z - 6.5, label: "Send a postcard", radius: 6 },
  { x: east(1670), z: south(531), label: "Board monorail", radius: 9 },
  { x: east(1773), z: south(598), label: "Drive Autopia", radius: 8 },
];
export const secondStation = monorail
  .getSpacedPoints(1800)
  .reduce(
    (best, p, i) =>
      distance(p, discoveries[7]) < distance(monorail.getPointAt(best), discoveries[7]) ? i / 1800 : best,
    0
  );
// A platform uses beam-relative coordinates so walking follows the same
// curve as its deck. Positive distance points toward the departure signal.
export function platformPoint(dock: number, d: number, offset: number) {
  const t = (dock + d / monorail.getLength() + 1) % 1;
  const p = monorail.getPointAt(t),
    dir = monorail.getTangentAt(t);
  const yaw = Math.atan2(dir.x, -dir.z),
    side = dock ? 1 : -1;
  return { x: p.x + side * offset * Math.cos(yaw), z: p.z + side * offset * Math.sin(yaw), y: p.y + 0.176, yaw };
}

export class PlatformWalk {
  distance = 2.6;
  offset = 3.62;
  constructor(public dock: number) {}
  get point() {
    return platformPoint(this.dock, this.distance, this.offset);
  }
  get pilot() {
    return this.distance > -3.5;
  }
  step(dt: number, heading: number, input: Controls) {
    const forward = Number(input.gas) - Number(input.brake),
      across = Number(input.right) - Number(input.left);
    const a = heading - this.point.yaw,
      scale = (dt * 3.26) / Math.max(1, Math.hypot(forward, across));
    this.distance = clamp(this.distance + (Math.cos(a) * forward - Math.sin(a) * across) * scale, -28.2, 4.31);
    this.offset = clamp(
      this.offset + (this.dock ? 1 : -1) * (Math.sin(a) * forward + Math.cos(a) * across) * scale,
      1.69,
      4.78
    );
  }
}
export const gates = Array.from({ length: 12 }, (_, j) => circuit.getPointAt(j / 12));
export type ParkStatus = {
  platform: boolean;
  action: string;
  ride?: string;
  onboard: boolean;
  dispatch: boolean;
  racing: boolean;
  result: string;
  guest: boolean;
  passenger: boolean;
  locked: boolean;
};
export class Park {
  platform?: PlatformWalk;
  id = -1;
  active = false;
  guest = true;
  dock = 0;
  boardingDock = 0;
  parkedDock = 0;
  // An express already out on the beam finishes its trip even when the
  // player changes vehicle. Its distance is independent of the next ride.
  private running?: { d: number; speed: number; stop: number };
  get expressDistance() {
    return this.running?.d ?? (this.platform?.dock ?? this.parkedDock) * monorail.getLength();
  }
  get inService() {
    return !!this.running;
  }
  private finishExpress(dt: number) {
    if (!this.running) return;
    const run = this.running;
    const left = run.stop - run.d;
    const limit = Math.min(16, Math.sqrt(Math.max(0, 6 * left)));
    run.speed = clamp(run.speed + clamp(limit - run.speed, -4 * dt, 2 * dt), 0, 18);
    run.d += run.speed * dt;
    if (run.d >= run.stop - 0.025) {
      this.parkedDock = run.stop >= monorail.getLength() ? 0 : secondStation;
      this.running = undefined;
    }
  }
  coach = 1;
  handle = 0;
  passenger = false;
  doorOpen = 1;
  get locked() {
    return this.restraint === 1 && this.doorOpen === 0;
  }
  cycleView() {
    if (this.id === 1) return;
    if (this.id === 2 && this.guest && !this.passenger) {
      this.passenger = true;
      return;
    }
    this.guest = !this.guest;
    this.passenger = false;
  }
  get remaining() {
    if (!this.aboard) return 0;
    return (
      rides[this.id].path.getLength() * (this.id === 2 ? (this.dock === 0 ? secondStation : 1 - secondStation) : 1) -
      this.travel
    );
  }
  setHandle(n: number) {
    if (this.id !== 2 || !this.restraint) return;
    this.handle = clamp(Math.round(n), -4, 4);
  }
  restraint = 0;
  steering = 0;
  offset = 0;
  travel = 0;
  speed = 0;
  lap = 0;
  gate = 0;
  best = 0;
  finish = 0;
  movie = false;
  record = false;
  mail = false;
  result = "";
  get aboard() {
    return this.id >= 0;
  }
  get dusk() {
    return this.movie || this.record;
  }
  get position() {
    return rides[this.id].path.getPointAt((this.dock + this.travel / rides[this.id].path.getLength()) % 1);
  }
  nearby(p: Point) {
    return discoveries.findIndex((d) => distance(p, d) < d.radius);
  }
  status(p: Point, trip: Trip, onFoot = false, transferring = false): ParkStatus {
    const i = this.nearby(p);
    let action = discoveries[i]?.label ?? "";
    if ((i === 2 || i === 7) && onFoot) action = "Enter platform";
    if (transferring) action = "";
    if (i === 4 && this.record) action = "Stop record";
    if (i === 5 && this.movie) action = "Stop projector";
    if (i === 6 && this.mail) action = "Check mailbox";
    if (trip.racing) action = "Return to Chevy";
    if (this.aboard)
      action = this.active
        ? "End ride"
        : this.restraint < 1
        ? this.id === 2
          ? "Close doors"
          : "Lock gates"
        : "Dispatch";
    if (this.platform) action = this.platform.pilot ? "Take controls" : "Board cabin";
    if (this.running && (this.platform || (!this.aboard && (i === 2 || i === 7))) && !transferring)
      action = "Express en route";
    return {
      platform: !!this.platform,
      action,
      ride: rides[this.id]?.name,
      onboard: this.aboard,
      dispatch: this.active,
      racing: trip.racing,
      result: this.result,
      guest: this.guest,
      passenger: this.passenger,
      locked: this.locked,
    };
  }
  private parked?: Trip["car"];
  leave(trip: Trip) {
    if (this.parked) {
      trip.car = this.parked;
      this.parked = undefined;
    }
    trip.racing = false;
    if (this.id === 2 && this.active) {
      const length = monorail.getLength();
      this.running = {
        d: this.dock * length + this.travel,
        speed: this.speed,
        stop: (this.dock ? 1 : secondStation) * length,
      };
    } else if (this.platform || this.id === 2) this.parkedDock = this.dock;
    this.platform = undefined;
    this.coach = 1;
    this.id = -1;
    this.doorOpen = 1;
    this.passenger = false;
    this.handle = 0;
    this.active = false;
    this.restraint = 0;
    this.guest = true;
    this.speed = this.travel = 0;
    this.result = "";
    trip.speed = trip.steering = 0;
  }
  interact(p: Point, trip: Trip, onFoot = false) {
    if (this.platform) {
      if (this.running) return;
      this.id = 2;
      this.passenger = !this.platform.pilot;
      this.coach = clamp(Math.round(-this.platform.distance / carPitch), 1, 3);
      this.platform = undefined;
      return;
    }
    if (this.id === 2) {
      if (!this.active) {
        this.restraint = 1 - this.restraint;
        this.handle = 0;
        this.result = "";
      }
      return;
    }
    if (trip.racing || this.active) {
      this.leave(trip);
      return;
    }
    if (this.aboard) {
      if (this.restraint < 1) {
        this.restraint = 1;
        this.result = "Gates locked";
        return;
      }
      this.active = true;
      this.result = "";
      return;
    }
    const i = this.nearby(p);
    if (i < 0 || (this.running && (i === 2 || i === 7))) return;
    trip.speed = 0;
    if (i < 3 || i === 7 || i === 8) {
      this.id = i === 7 ? 2 : i === 8 ? 3 : i;
      this.steering = this.offset = 0;
      this.dock = i === 7 ? secondStation : 0;
      this.boardingDock = this.dock;
      if (this.id === 2 && onFoot) {
        this.id = -1;
        this.platform = new PlatformWalk(this.dock);
      }
      this.restraint = 0;
      this.travel = this.speed = 0;
      this.result = "";
      return;
    }
    if (i === 3) {
      this.parked = trip.car;
      trip.car = { x: 177, z: 20, yaw: 0 };
      trip.racing = true;
      this.lap = this.gate = this.finish = 0;
      this.result = "Cross the line to start";
    } else if (i === 4) this.record = !this.record;
    else if (i === 5) this.movie = !this.movie;
    else if (i === 6) this.mail = !this.mail;
  }
  step(dt: number, input: Controls, trip: Trip) {
    this.finishExpress(dt);
    if (this.aboard) {
      this.doorOpen = clamp(this.doorOpen + ((this.restraint ? -1 : 1) * dt) / 0.91, 0, 1);
      if (this.id === 2 && this.locked && this.handle > 0) {
        this.active = true;
        this.result = "";
      }
    }
    if (this.active && this.locked) {
      const ride = rides[this.id],
        length = ride.path.getLength();
      const left = this.remaining;
      const slope = ride.path.getTangentAt((this.dock + this.travel / length) % 1).y;
      const max = ride.speed * (input.gas ? 1.34 : 0.82);
      if (this.id === 3) {
        this.steering += (Number(input.right) - Number(input.left) - this.steering) * (1 - Math.exp(-dt * 6));
        this.offset = clamp(this.offset + this.steering * this.speed * dt * 0.53, -0.736, 0.736);
      }
      const lift = this.id === 1 && this.travel < 40;
      const target = input.brake
        ? 0
        : Math.min(lift ? 3.32 : this.id === 3 && !input.gas ? 0 : max, Math.sqrt(7 * left));
      const gravity = this.id === 1 && !lift ? -slope * 9.81 : 0;
      const acceleration = clamp((target - this.speed) * (this.id === 1 && !lift ? 0.612 : 2.5) + gravity, -6, 4);
      if (this.id === 2) {
        const power = this.handle > 0 ? this.handle * 0.782 : this.handle * 1.126 - 0.245;
        const ahead = ride.path.getTangentAt((this.dock + (this.travel + 6) / length) % 1);
        const tangent = ride.path.getTangentAt((this.dock + this.travel / length) % 1);
        const limit = Math.min(ride.speed, Math.sqrt(22 / Math.max(0.01, tangent.angleTo(ahead))), Math.sqrt(7 * left));
        this.speed = clamp(this.speed + (this.speed > limit ? -4.44 : power) * dt, 0, ride.speed);
      } else
        this.speed = clamp(
          this.speed + (input.brake ? -12 : acceleration) * dt,
          0,
          this.id === 1 ? 12.07 : ride.speed * 1.35
        );
      this.travel += dt * this.speed;
      if (left < 0.12 || this.remaining <= 0) {
        if (this.id === 2) {
          this.dock = this.dock === 0 ? secondStation : 0;
          this.handle = 0;
        }
        this.restraint = 0;
        this.travel = this.speed = 0;
        this.active = false;
        this.result = this.id === 2 ? (this.dock ? "Tomorrowland" : "Downtown") : "Back at the station";
      }
    }
    if (!trip.racing) return;
    if (this.gate > 0) this.lap += dt;
    if (distance(trip.car, gates[this.gate % gates.length]) < 6.6) {
      if (this.gate === gates.length) {
        this.finish = this.lap;
        this.best = this.best ? Math.min(this.best, this.lap) : this.lap;
        this.lap = 0;
        this.gate = 0;
      }
      this.gate++;
    }
    if (this.gate > 0)
      this.result =
        this.finish && this.lap < 4
          ? "Lap " + this.finish.toFixed(2) + "s  ·  Best " + this.best.toFixed(2) + "s"
          : this.lap.toFixed(1) + "s  ·  Gate " + this.gate + " / " + gates.length;
  }
}
