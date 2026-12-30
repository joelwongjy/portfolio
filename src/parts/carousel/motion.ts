import * as T from "three";

export const TOP = 0.42, LOAD = 24, RUN = 100, GEAR = 6;

export class Motion {
  angle = 0.55 - Math.PI * 2;
  speed = 0;
  dial = 0.75;
  running = false;
  manual = false;
  seated = false;
  bell = 0;
  rings = 0;
  private clock = 0;
  private idle = 0;
  private ridden = false;
  constructor(private calm: boolean) {}
  get still() { return this.speed < 0.012; }
  start() { this.running = true; this.clock = 0; this.idle = 0; this.ridden = this.seated; this.ring(); }
  stop() { this.running = false; this.clock = 0; }
  ring() { this.bell = 1; this.rings++; }
  lift(offset: number) { return Math.sin(this.angle * GEAR + offset); }
  step(dt: number) {
    this.bell = Math.max(0, this.bell - dt * 0.7);
    this.clock += dt;
    this.idle = this.still && !this.running ? this.idle + dt : 0;
    if (!this.seated) this.ridden = false;
    if (!this.manual && !(this.calm && !this.seated)) {
      if (!this.ridden && this.idle > (this.seated ? 5 : LOAD)) this.start();
      if (this.running && this.clock > RUN) this.stop();
    }
    // the last fifth of the dial is past what it was built for
    const wild = Math.max(0, this.dial - 0.8) * 5, goal = this.running ? TOP * (0.2 + 0.8 * Math.min(0.8, this.dial)) + wild * 1.45 : 0, rate = this.running && this.speed <= goal ? 0.05 + wild * 0.2 : Math.max(0.06, this.speed * 0.16);
    this.speed += T.MathUtils.clamp(goal - this.speed, -rate * dt, rate * dt);
    this.angle += this.speed * dt;
  }
}
