import { lagoonView } from "./lagoon";
import type { Drum } from "./tape";
import { autopia, east, flight, monorail, mover, south } from "./anaheim";
import { loading, mountainCenter, tour, passage } from "./peopleMover";
import { flightSpeed } from "./flight";
import { atCinema, clamp, Controls, distance, places, Point, Trip } from "./map";

export const carPitch = 6.692;
export const driveTires = 517;
export const moverDuration = 16 * 60;
export const rides = [
  { name: "PeopleMover", speed: mover.getLength() / moverDuration, path: mover },
  { name: "Space Mountain", speed: 14.3, path: flight },
  { name: "Monorail", speed: 18, path: monorail },
  { name: "Autopia", speed: 7, path: autopia },
];
export const rampEntry = { x: loading.x - 24, z: loading.z };
export const discoveries = [
  { ...loading, label: "Board PeopleMover", radius: 20 },
  { x: mountainCenter.x, z: 206, label: "Board Space Mountain", radius: 14 },
  { x: 334, z: 36, label: "Disneyland Monorail", radius: 10 },
  { x: east(1773), z: south(598), label: "Drive Autopia", radius: 8 },
  { x: 228, z: 33, label: "Start rehearsal", radius: 8 },
  { x: places[3].x, z: places[3].z, label: "Watch film", radius: 19 },
  { x: 514, z: -20, label: "Disneyland Monorail", radius: 8.5 },
];
// Leave the northeast corner cantilevered over the exit bend.
export const autopiaPosts = [
  [-3.2, -3.15],
  [0, -3.15],
  [-4.2, 2.91],
  [4.2, 2.91],
].map(([dx, dz]) => ({ x: discoveries[3].x + dx, z: discoveries[3].z + dz }));

// The street entrance is offset from the stop mark on the curved beam.
const lagoonStop = { x: east(1670), z: south(531) };
export const secondStation = monorail
  .getSpacedPoints(1800)
  .reduce(
    (best, p, i) => (distance(p, lagoonStop) < distance(monorail.getPointAt(best), lagoonStop) ? i / 1800 : best),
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
export const parkStops = [
  { name: "PeopleMover", x: loading.x, z: loading.z + 18, yaw: 0 },
  { name: "Space Mountain", x: mountainCenter.x, z: 215, yaw: 0 },
  { name: "Tomorrowland Monorail", x: 514, z: -15, yaw: 0 },
  { name: "Submarine Lagoon", ...lagoonView },
] as const;
export const moverColors = ["Lemon", "Sky", "Poppy", "Mint"] as const;
export const moverPaint = ["#f8c72e", "#2879ba", "#db3a32", "#5cbb9e"] as const;
export const moverTrains = 62;
// Longitudinal spacing includes the inside overhang of the roofs on bends.
export const moverPitch = 3.06;
export const moverScale = 0.83;
export const moverWidth = 0.71;
export const platformSpeed = (4 * moverPitch * moverTrains) / moverDuration;
export const rocketPitch = 4.42;
export const moverLength = mover.getLength();
// The platform is on the right of the moving train. Slide the leaves apart
// for each car as it reaches the platform, not for the whole train at once.
export function moverDoor(distance: number) {
  const gap = Math.abs(distance - Math.round(distance / moverLength) * moverLength);
  const t = clamp((15 - gap) / 3, 0, 1);
  return t * t * (3 - 2 * t);
}
// Estimate the undocumented drive zones. Solve for cruise speed once so the
// timetable closes exactly and adjacent trains match speed on the turntable.
const intervals = 4096;
const spacing = moverLength / intervals;
const times = new Float64Array(intervals + 1);
// Constrain the uninterrupted stretches in the recordings. Fit the
// remaining outdoor cruise to the full turntable period, since the
// footage cuts between locations and does not time an entire circuit.
const stretches = [
  [35, tour.terminal + 5, 1.77],
  [tour.terminal - 9, 236, 1.146],
  [222, 405, 3.02],
  [391, tour.tunnel + 7, 2.21],
  [tour.tunnel - 7, tour.daylight + 7, 1.16],
  [passage.pictures - 7, passage.exit + 7, 1.43],
];

const zones = Array.from({ length: intervals }, (_, i) => {
  const d = (i + 0.5) * spacing;
  const t = clamp((Math.min(d, moverLength - d) - 21) / 22, 0, 1);
  const show = (a: number, b: number) => clamp(Math.min(d - a, b - d) / 14, 0, 1);
  let weight = 0,
    speed = 0;
  for (const [a, b, rate] of stretches) {
    const w = show(a, b);
    weight += w;
    speed += w * rate;
  }
  return { blend: t * t * (3 - 2 * t), weight, speed };
});
let slow = platformSpeed,
  fast = 7 * 0.44704;
for (let pass = 0; pass < 48; pass++) {
  const cruise = (slow + fast) / 2;
  zones.forEach(({ blend, weight, speed }, i) => {
    times[i + 1] = times[i] + spacing / (platformSpeed + (speed + cruise * (1 - weight) - platformSpeed) * blend);
  });
  if (times[intervals] > moverDuration) slow = cruise;
  else fast = cruise;
}
function moverPhase(raw: number) {
  const laps = Math.floor(raw / moverLength);
  const seconds = (raw - laps * moverLength) / rides[0].speed;
  let lo = 0,
    hi = intervals;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (times[mid] < seconds) lo = mid;
    else hi = mid;
  }
  return laps * moverLength + spacing * (lo + (seconds - times[lo]) / (times[hi] - times[lo]));
}
export function moverDistance(phase: number, car: number) {
  // Apply easing to the lead car only so the drawbars retain their pitch.
  const raw = phase + (Math.floor(car / 4) * moverLength) / moverTrains;
  return (moverPhase(raw) - (car % 4) * moverPitch + moverLength) % moverLength;
}
// The lead enters the boarding zone two metres before the station centre.
const boardingPhase = (() => {
  let low = 0,
    high = 12;
  for (let i = 0; i < 20; i++) {
    const mid = (low + high) / 2;
    if (moverPhase(mid) < 2) low = mid;
    else high = mid;
  }
  return high;
})();
export type ParkStatus = {
  platform: boolean;
  waiting: boolean;
  action: string;
  ride?: string;
  onboard: boolean;
  dispatch: boolean;
  result: string;
  guest: boolean;
  passenger: boolean;
  locked: boolean;
  power: boolean;
  closing: boolean;
  atStudio: boolean;
  rehearsing: boolean;
  movie: boolean;
  destination?: string;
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
  private sendExpress() {
    const length = monorail.getLength();
    this.running = { d: this.parkedDock * length, speed: 0, stop: (this.parkedDock ? 1 : secondStation) * length };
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
      this.nextDeparture = this.elapsed + 20;
      // Keep going around the loop if the guest is waiting at the
      // other end. A parked model must never jump across the map.
      if (this.platform && this.platform.dock !== this.parkedDock) this.sendExpress();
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
    if (this.id === 1 || this.waiting) return;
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
  launchTime = 0;
  restraint = 0;
  steering = 0;
  offset = 0;
  travel = 0;
  speed = 0;
  // The same belt drives all trains, including the one the player boards.
  belt = 0;
  beltSeconds = 0;
  boarded = 0;
  elapsed = 0;
  movie = false;
  record = false;
  private strikes: Record<Drum, number> = { kick: -10, snare: -10, hat: -10 };
  strike(part: Drum) {
    this.strikes[part] = this.elapsed;
  }
  ageOf(part: Drum) {
    return this.elapsed - this.strikes[part];
  }
  accent(part: Drum) {
    return Math.exp(-10 * this.ageOf(part));
  }
  result = "";
  get waiting() {
    return this.id === 0 && this.travel < -2;
  }
  get aboard() {
    return this.id >= 0;
  }
  get dusk() {
    return this.movie || this.record;
  }
  get position() {
    if (this.id === 1) return discoveries[1];
    return rides[this.id].path.getPointAt((1 + this.dock + this.travel / rides[this.id].path.getLength()) % 1);
  }
  private nextDeparture = 0;
  updateVenue(p: Point) {
    // The empty express runs between stops while the player is out beyond
    // the gateway. Never take a train away from someone on the platform.
    if (
      !this.aboard &&
      !this.platform &&
      !this.running &&
      this.elapsed >= this.nextDeparture &&
      p.x >= 353 &&
      p.x < 410 &&
      Math.abs(p.z - 36) < 17
    ) {
      this.sendExpress();
    }
    if (this.platform && !this.running && this.platform.dock !== this.parkedDock && this.nextDeparture > 0)
      this.sendExpress();
    if (this.record && this.nearby(p) !== 4) this.record = false;
    if (this.movie && this.nearby(p) !== 5) this.movie = false;
  }
  nearby(p: Point) {
    if (distance(p, rampEntry) < 6) return 0;
    return discoveries.findIndex((d, i) => (i === 5 ? atCinema(p) : distance(p, d) < d.radius));
  }
  status(p: Point, onFoot = false, transferring = false): ParkStatus {
    const i = this.nearby(p);
    let action = discoveries[i]?.label ?? "";
    if ((i === 2 || i === 6) && onFoot) action = "Enter platform";
    if (transferring) action = "";
    if (i === 4 && this.record) action = "End rehearsal";
    if (i === 5 && this.movie) action = "Leave drive-in";
    if (this.aboard)
      action = this.active
        ? "End ride"
        : this.id === 2 && this.restraint < 1
        ? "Close doors"
        : this.id === 3
        ? "Drive again"
        : "Dispatch";
    if (this.platform) action = this.platform.pilot ? "Take controls" : "Board cabin";
    let arrival = "";
    if (this.running && (this.platform || (!this.aboard && (i === 2 || i === 6))) && !transferring) {
      const seconds = Math.ceil((this.running.stop - this.running.d) / 16 + (16 - this.running.speed) ** 2 / 64 + 2.5);
      action = this.platform ? "" : "Enter platform";
      if (this.platform) {
        const otherEnd = (this.running.stop >= monorail.getLength() ? 0 : secondStation) !== this.platform.dock;
        const extra = otherEnd
          ? Math.ceil((monorail.getLength() * (this.platform.dock || 1 - secondStation)) / 16 + 6.7)
          : 0;
        arrival = "Next train in " + (seconds + extra) + "s";
      }
    }
    return {
      platform: !!this.platform,
      waiting: this.waiting,
      action,
      ride: rides[this.id]?.name,
      onboard: this.aboard,
      dispatch: this.active,
      result:
        arrival ||
        (this.waiting
          ? "Next train in " +
            Math.max(
              1,
              Math.ceil((((moverLength - this.belt) % (moverLength / moverTrains)) - boardingPhase) / rides[0].speed)
            ) +
            "s"
          : this.result),
      guest: this.guest,
      passenger: this.passenger,
      locked: this.locked,
      power: this.handle > 0,
      closing: !!this.restraint && this.doorOpen > 0,
      movie: this.movie,
      atStudio: i === 4,
      rehearsing: i === 4 && this.record && !this.aboard,
      destination: this.id === 2 || this.platform ? (this.dock ? "Interchange" : "Tomorrowland") : undefined,
    };
  }
  leave(trip: Trip) {
    this.movie = this.record = false;
    if (this.id === 2 && this.active) {
      const length = monorail.getLength();
      this.running = {
        d: this.dock * length + this.travel,
        speed: this.speed,
        stop: (this.dock ? 1 : secondStation) * length,
      };
    } else if (!this.running && (this.platform || this.id === 2)) this.parkedDock = this.dock;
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
    trip.park();
  }
  interact(p: Point, trip: Trip, onFoot = false) {
    if (this.movie) {
      this.movie = false;
      return;
    }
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
    if (this.active) {
      this.leave(trip);
      return;
    }
    if (this.aboard) {
      this.restraint = 1;
      if (this.id === 3) this.doorOpen = 0;
      this.active = true;
      this.launchTime = 0;
      this.result = "";
      return;
    }
    const i = this.nearby(p);
    if (i < 0) return;
    trip.park();
    if (i <= 3 || i === 6) {
      this.guest = true;
      this.id = i === 6 ? 2 : i;
      this.steering = this.offset = 0;
      this.dock = i === 6 ? secondStation : 0;
      this.boardingDock = this.dock;
      if (this.id === 2 && (onFoot || this.running)) {
        this.id = -1;
        this.platform = new PlatformWalk(this.dock);
      }
      this.restraint = 0;
      this.travel = this.speed = 0;
      if (i === 3) {
        this.active = true;
        this.restraint = 1;
        this.doorOpen = 0;
      }
      if (i === 1) {
        this.doorOpen = 1;
        this.launchTime = 0;
      }
      if (i === 0) {
        // Pick the next train approaching the loading platform. Keep the
        // moving fleet in phase when changing camera or leaving mid-loop.
        this.boarded = (moverTrains - Math.ceil((this.belt * moverTrains) / moverLength)) % moverTrains;
        const d = moverDistance(this.belt, this.boarded * 4);
        this.travel = d === 0 ? 0 : d - moverLength;
        this.active = true;
        const raw = this.belt + (this.boarded * moverLength) / moverTrains;
        this.speed = (rides[0].speed * (moverPhase(raw + 0.01) - moverPhase(raw))) / 0.01;
        this.doorOpen = 0;
        this.restraint = 1;
      }
      this.result = "";
      return;
    }
    if (i === 4) this.record = !this.record;
    else if (i === 5) this.movie = true;
  }
  step(dt: number, input: Controls, beltDt = dt) {
    this.elapsed += dt;
    if (input.gas || input.brake || input.left || input.right) this.movie = this.record = false;
    const phase = this.belt + (this.boarded * moverLength) / moverTrains;
    this.beltSeconds += beltDt;
    const advance = beltDt * rides[0].speed;
    this.belt = (this.belt + advance) % moverLength;
    this.finishExpress(dt);
    if (this.id === 0) {
      const delta = moverPhase(phase + advance) - moverPhase(phase);
      if (beltDt > 0) this.speed = delta / beltDt;
      this.travel += delta;
      if (this.travel >= moverLength - 1e-8) {
        this.id = -1;
        this.guest = true;
        this.active = false;
        this.speed = this.travel = this.restraint = 0;
        this.doorOpen = 1;
      }
      return;
    }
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

      if (this.id === 3) {
        this.steering += (Number(input.right) - Number(input.left) - this.steering) * (1 - Math.exp(-dt * 6));
        this.offset = clamp(this.offset + this.steering * this.speed * dt * 0.53, -0.736, 0.736);
      }
      if (this.id === 1) {
        this.launchTime += dt;
        if (this.launchTime < 2.25) return;
        const probe = this.travel + Math.max(0.5 * this.speed * dt, 0.5 * dt * dt);
        this.speed = flightSpeed(probe);
      } else if (this.id === 2) {
        const power = this.handle > 0 ? this.handle * 0.782 : this.handle * 1.126 - 0.245;
        const ahead = ride.path.getTangentAt((this.dock + (this.travel + 6) / length) % 1);
        const tangent = ride.path.getTangentAt((this.dock + this.travel / length) % 1);
        const limit = Math.min(ride.speed, Math.sqrt(22 / Math.max(0.01, tangent.angleTo(ahead))), Math.sqrt(7 * left));
        this.speed = clamp(this.speed + (this.speed > limit ? -4.44 : power) * dt, 0, ride.speed);
      } else {
        const target = input.gas ? Math.min(ride.speed * 1.34, Math.sqrt(7 * left)) : 0;
        const acceleration = clamp((target - this.speed) * 2.5, -6, 4);
        this.speed = clamp(this.speed + (input.brake ? -12 : acceleration) * dt, 0, ride.speed * 1.35);
      }
      this.travel += dt * this.speed;
      if (left < (this.id === 1 ? 0.001 : 0.12) || this.remaining <= 0) {
        if (this.id === 2) {
          this.dock = this.dock === 0 ? secondStation : 0;
          this.handle = 0;
        }
        this.restraint = 0;
        this.launchTime = 0;
        this.travel = this.speed = 0;
        this.active = false;
        this.result = this.id === 2 ? (this.dock ? "Tomorrowland" : "Interchange") : "Back at the station";
      }
    }
  }
}
