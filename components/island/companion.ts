import { clamp, distance, insideObstacle, land, Obstacle, Point, ramp } from "./map";

type Aim = Point & { yaw: number };
const copy = ({ x, z }: Point) => ({ x, z });
const ahead = (p: Aim, d: number, side = 0) => ({
  x: p.x + d * Math.sin(p.yaw) + side * Math.cos(p.yaw),
  z: p.z - d * Math.cos(p.yaw) + side * Math.sin(p.yaw),
});

// The path back is the path the player took while the dog was away.
// Shortcuts are possible only when the whole segment is clear.
export class Companion {
  pos?: Point;
  yaw = 0;
  stride = 0;
  pace = 0;
  private trail: Point[] = [];
  private nearby: Obstacle[] = [];
  private last?: Point;
  private shot?: { from: Point; to: Point; age: number };
  carrying = false;
  delivered = false;
  get chasing() {
    return !!this.shot;
  }
  get ball() {
    if (!this.shot) return;
    const { from, to, age } = this.shot;
    const t = clamp(age / 1.18, 0, 1);
    const u = t < 0.7 ? t / 0.7 : (t - 0.7) / 0.3;
    return {
      x: from.x + t * (to.x - from.x),
      z: from.z + t * (to.z - from.z),
      lift: 0.123 + (t < 0.7 ? 1.19 * (1 - u) + 3.33 * u * (1 - u) : 1.33 * u * (1 - u)),
    };
  }
  private open({ x, z }: Point) {
    return land(x, z) && !ramp(x, z) && !this.nearby.some((o) => insideObstacle(x, z, o, 0.29));
  }
  private pass(a: Point, b: Point) {
    const n = Math.max(1, Math.ceil(distance(a, b) / 0.18));
    for (let i = 1; i <= n; i++) {
      if (!this.open({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n })) return false;
    }
    return true;
  }
  reset() {
    this.pos = this.shot = this.last = undefined;
    this.trail.length = 0;
    this.pace = 0;
    this.carrying = this.delivered = false;
  }
  continuous(p: Point) {
    return !!this.last && distance(this.last, p) <= 2;
  }
  prepare(p: Aim, obstacles: Obstacle[]) {
    if (!this.continuous(p)) this.reset();
    const radius = this.pos ? Math.max(15, distance(this.pos, p) + 2) : 15;
    // Keep the tram, parked car and scenery in the same collision query.
    this.nearby = obstacles.filter(
      (o) => Math.abs(o.x - p.x) < radius + o.w + o.d && Math.abs(o.z - p.z) < radius + o.w + o.d
    );
    if (!this.pos) {
      this.pos = [-1, 1, 0].map((s) => ahead(p, s ? 0.78 : -1.12, s * 1.19)).find((q) => this.pass(p, q));
      this.yaw = p.yaw;
    }
    this.last = copy(p);
  }
  aim(p: Aim) {
    if (!this.pos || this.shot || this.carrying || distance(this.pos, p) > 2.5) return;
    const from = ahead(p, 0.33, 0.34);
    if (!this.pass(p, from)) return;
    let to: Point | undefined;
    for (let d = 0.5; d < 11; d += 0.2) {
      const q = ahead(p, d, 0.34);
      if (!this.open(q)) break;
      to = q;
    }
    if (to && distance(from, to) >= 4.5 && this.pass(this.pos, to)) return { from, to };
  }
  throwBall(p: Aim) {
    const aim = this.aim(p);
    if (!aim) return false;
    this.shot = { ...aim, age: 0 };
    this.trail = [copy(this.pos!), copy(p)];
    return true;
  }
  step(dt: number, p: Aim) {
    const pos = this.pos;
    if (!pos) return;
    this.delivered = false;
    // If a gap is too narrow to follow, wait there instead of accumulating
    // a route forever. The dog catches up once the path opens again.
    if (this.trail.length < 192 && (!this.trail.length || distance(this.trail[this.trail.length - 1], p) > 0.23))
      this.trail.push(copy(p));
    if (this.shot) {
      this.shot.age += dt;
      // A train can enter the line of a throw after release.
      if (!this.pass(pos, this.shot.to)) this.shot = undefined;
      else if (this.shot.age >= 1.18 && distance(pos, this.shot.to) < 0.74) {
        this.shot = undefined;
        this.carrying = true;
      }
    }
    if (!this.shot) {
      if (this.pass(pos, p)) this.trail.length = 0;
      else while (this.trail.length > 1 && this.pass(pos, this.trail[1])) this.trail.shift();
    }
    let goal = this.shot?.to ?? this.trail[0] ?? p;
    // Bring the ball back beside the throwing shoulder, in view even
    // when the camera is directly behind the player.
    if (goal === p && distance(pos, p) < 5) {
      const heel = ahead(p, 0.77, -1.12);
      if (this.pass(p, heel) && this.pass(pos, heel)) goal = heel;
    }
    const gap = distance(pos, goal);
    const stop = this.shot ? 0.57 : goal === p ? 1.32 : 0;
    if (!this.trail.length && distance(pos, p) < 1.58 && this.carrying) {
      this.delivered = true;
      this.carrying = false;
    }
    const speed = this.shot ? (this.shot.age > 0.17 ? 8.34 : 0) : this.carrying ? 7.5 : 6.54;
    const d = Math.min(speed * dt, Math.max(0, gap - stop));
    const face = gap < 0.25 && !this.shot ? p : goal;
    const target = Math.atan2(face.x - pos.x, pos.z - face.z);
    const delta = target - this.yaw;
    if (distance(pos, face) > 0.1) this.yaw += Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 14));
    const next = ahead({ ...pos, yaw: Math.atan2(goal.x - pos.x, pos.z - goal.z) }, d);
    const moving = d > 0.0001 && this.open(next);
    if (moving) {
      this.pos = next;
      this.stride += d * 3.67;
    }
    this.pace += ((moving ? 1 : 0) - this.pace) * (1 - Math.exp(-dt * 19));
  }
}
