import { clamp, curve, deckHeight } from "./map";
import route from "./route.json";

// Japan MLIT N02-23. The route vertices are metres east and south of
// 139.53155 E, 35.35310 N. Distances mark the centres of station segments.
// Survey vertices have very uneven spacing. Fit a single smooth centreline
// for the guideway, platforms and train, keeping the end points fixed.
function guideway() {
  const survey = curve(route);
  survey.arcLengthDivisions = 6500;
  const points = survey.getSpacedPoints(Math.ceil(survey.getLength() / 2));
  const path = curve(
    points.map((p, i) => {
      const radius = Math.min(8, i + 1, points.length - i);
      const q = p.clone().multiplyScalar(radius);
      for (let k = 1; k < radius; k++) {
        q.addScaledVector(points[i - k], radius - k);
        q.addScaledVector(points[i + k], radius - k);
      }
      return [q.x / (radius * radius), q.z / (radius * radius)];
    })
  );
  path.arcLengthDivisions = points.length * 4;
  return path;
}
export const line = guideway();
export const length = line.getLength();
export const stations = [
  { name: "Ōfuna", local: "大船", at: 72.8, place: 1 },
  { name: "Fujimichō", local: "富士見町", at: 984.8, place: 0 },
  { name: "Shōnan-Machiya", local: "湘南町屋", at: 2022.8, place: 2 },
  { name: "Shōnan-Fukasawa", local: "湘南深沢", at: 2682.2, place: 3 },
  { name: "Nishi-Kamakura", local: "西鎌倉", at: 4771.5, place: 0 },
  { name: "Kataseyama", local: "片瀬山", at: 5588.1, place: 2 },
  { name: "Mejiroyamashita", local: "目白山下", at: 6215.4, place: 3 },
  { name: "Shōnan-Enoshima", local: "湘南江の島", at: 6631, place: 4 },
];
// A smooth, illustrative grade profile, independent of the measured plan.
const origin = line.getPointAt(stations[0].at / length),
  heading = line.getTangentAt(stations[0].at / length);
// Rotate the measured alignment as a rigid whole to share a concourse with the Disneyland Monorail.
const profile = (d: number) =>
  13 + 5 * Math.sin(d / 220) + 13 * Math.exp(-(((d - 3900) / 560) ** 2)) + 6 * Math.sin(d / 480);
export const elevation = (d: number) => {
  const t = clamp((d - 100) / 320, 0, 1);
  const base = deckHeight - 0.216;
  return base + (profile(d) - base) * t * t * (3 - 2 * t);
};
export const grade = (d: number) => (elevation(d + 5) - elevation(d - 5)) / 10;
export function pose(d: number) {
  const t = clamp(d / length, 0, 1),
    p = line.getPointAt(t),
    v = line.getTangentAt(t);
  const extra = d - t * length;
  const dx = p.x + extra * v.x - origin.x,
    dz = p.z + extra * v.z - origin.z;
  return {
    x: 320.5 - heading.z * dx + heading.x * dz,
    y: elevation(d),
    z: -heading.x * dx - heading.z * dz,
    yaw: Math.PI + Math.atan2(v.x, v.z) - Math.atan2(heading.x, heading.z),
    pitch: -Math.atan(grade(d)),
  };
}
export function curvature(d: number) {
  const a = pose(d - 10).yaw - pose(d + 10).yaw;
  return Math.atan2(Math.sin(a), Math.cos(a)) / 20;
}
export const notchName = (n: number) => (n === -8 ? "EB" : n < 0 ? "B" + -n : n > 0 ? "P" + n : "N");
// Red set, listed from the Ōfuna end. Lengths in metres, speed in km/h.
// https://www.shonan-monorail.co.jp/fun/monorail5000.html
export const redLine = {
  cars: ["5601", "5201", "5602"],
  carLength: 12.75,
  width: 2.65,
  coupledLength: 40.25,
  bogieSpacing: 7.65,
  maxSpeed: 75,
} as const;
const max = redLine.maxSpeed / 3.6,
  service = 4 / 3.6,
  emergency = 4.5 / 3.6;
export class Service {
  index = 0;
  direction = 1;
  d = stations[0].at;
  speed = 0;
  notch = -4;
  acceleration = 0;
  sway = 0;
  angularSpeed = 0;
  doors = 1;
  opening = true;
  timer = 0;
  lastError = 0;
  get remaining() {
    return (stations[this.index].at - this.d) * this.direction;
  }
  get stopped() {
    return this.speed < 0.001;
  }
  get locked() {
    return !this.opening && this.doors === 0 && this.timer === 0;
  }
  get aligned() {
    return Math.abs(this.remaining) <= 2.5 && this.stopped;
  }
  get stoppingDistance(): number {
    // Project a B7 application from the actual speed, traction and grade.
    // Include the ramp down from power and the changing gradient ahead.
    if (this.stopped) return 0;
    const predicted = Object.assign(new Service(), this, { notch: -7 });
    for (let i = 0; i < 1600 && !predicted.stopped; i++) predicted.advance(0.025);
    return Math.abs(predicted.d - this.d);
  }
  get limit() {
    let limit: number = redLine.maxSpeed;
    for (let i = 0; i <= 120; i += 20) {
      const k = Math.abs(curvature(this.d + i * this.direction));
      if (k > 0.002) limit = Math.min(limit, Math.max(30, 5 * Math.floor((Math.sqrt(1.56 / k) * 3.6) / 5)));
    }
    return limit;
  }
  jump(index: number, dir = index === stations.length - 1 ? -1 : 1) {
    Object.assign(this, new Service());
    this.index = index;
    this.direction = index === 0 ? 1 : dir;
    this.d = stations[index].at;
  }
  get action() {
    if (!this.locked) return this.opening ? (this.doors === 1 ? "Close doors" : "Opening…") : "Closing…";
    if (this.remaining < -2.5) return "Retry stop";
    if (this.aligned) return "Open doors";
    return this.stopped && this.notch <= 0 ? "Depart" : undefined;
  }
  // The large cab button, E and the touch controls use the same interlock.
  // The physical door switch still operates just the doors.
  operate() {
    switch (this.action) {
      case "Retry stop":
        this.jump(this.index - this.direction, this.direction);
        break;
      case "Depart":
        this.change(this.remaining < 25 ? 1 : 3);
        break;
      case "Open doors":
        this.change(-4);
        return this.door();
      case "Close doors":
        return this.door();
    }
    return false;
  }
  panel(cab: boolean) {
    return {
      cab,
      index: this.index,
      canStand: this.opening && this.doors === 1,
      locked: this.locked,
      notch: this.notch,
      action: this.action,
      limit: this.limit,
      remaining: this.remaining,
      brake:
        this.locked &&
        !this.stopped &&
        this.remaining < 320 &&
        this.remaining < this.stoppingDistance + this.speed * 1.35,
    };
  }
  change(n: number) {
    if (!this.locked) return;
    this.notch = clamp(Math.round(n), -8, 4);
  }
  door() {
    if (this.timer > 0 || !this.aligned) return false;
    if (this.opening && this.doors === 1) {
      this.opening = false;
      this.timer = 0.86;
      this.notch = -4;
      return true;
    }
    if (this.locked && this.notch < 0) {
      this.lastError = this.remaining;
      this.opening = true;
      this.timer = 0.34;
      return true;
    }
    return false;
  }
  private advance(dt: number) {
    // Series 5000: 12 x 55 kW, 50.6 t empty. Power-limited above base speed.
    const v = this.speed;
    const traction = (Math.min(service, 660000 / (50600 * Math.max(1, v))) * Math.max(0, this.notch)) / 4;
    const brake = this.notch === -8 ? emergency : (service * Math.max(0, -this.notch)) / 7;
    const resistance = 0.013 + 0.00014 * v * v;
    const demanded = traction - brake - resistance - 9.81 * grade(this.d) * this.direction;
    const jerk = dt * (this.notch === -8 ? 3 : 1.35);
    this.acceleration += clamp(demanded - this.acceleration, -jerk, jerk);
    const next = v + this.acceleration * dt;
    this.speed = clamp(next, 0, max);
    if (next > max) this.acceleration = 0;
    if (this.stopped && this.notch <= 0) {
      this.speed = 0;
      this.acceleration = 0;
    }
    this.d += (v + this.speed) * 0.5 * dt * this.direction;
  }
  // Leave a moving service in automatic control until its next platform.
  unattended(dt: number) {
    if (this.opening && this.doors === 1) return;
    if (this.locked) {
      const target = Math.min(this.limit / 3.6, Math.sqrt(Math.max(0, this.remaining) * 0.74));
      this.change(this.speed > target + 0.2 ? -6 : this.speed < target - 0.2 ? 3 : 0);
      if (this.remaining < 1.15) {
        this.change(-7);
        if (this.aligned) this.door();
      }
    }
    this.step(dt);
  }
  step(dt: number) {
    if (!this.locked) {
      if (this.timer > 0) {
        this.timer = Math.max(0, this.timer - dt);
        return;
      }
      this.doors = clamp(this.doors + ((this.opening ? 1 : -1) * dt) / 1.63, 0, 1);
      if (this.locked) {
        if (this.index === 0) this.direction = 1;
        if (this.index === stations.length - 1) this.direction = -1;
        this.index += this.direction;
        this.notch = 0;
      }
      return;
    }
    this.advance(dt);
    const v = this.speed;
    const target = clamp(Math.atan((curvature(this.d) * v * v) / 9.81), -0.123, 0.123);
    this.angularSpeed += ((target - this.sway) * 6 - this.angularSpeed * 2.8) * dt;
    this.sway += this.angularSpeed * dt;
    // End of playable rail. Leave overshoots visible for a station retry.
    if (this.remaining < -3) this.notch = -8;
    if (this.remaining < -18 || this.d < 28 || this.d > length - 21) {
      this.d = clamp(this.d, 28, length - 21);
      this.acceleration = this.speed = 0;
    }
  }
}
