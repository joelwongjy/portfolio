import * as T from "three";

import { at, beside, gone, wrap } from "./route";

const TOP = 4.2, STAY = 30, clamp = T.MathUtils.clamp, ease = T.MathUtils.smoothstep;
export class Motion {
  s = 0; off = 0; rel = 0; speed = 0; spin = 0; paddle = 0; order = 0; rudder = 0; hold = STAY; piloted = false; begun: boolean; x = 0; z = 0; h = 0; docked = true;
  constructor(calm: boolean) { this.begun = !calm; this.place(); }
  private place() { const [x, z] = beside(this.s, this.off); this.x = x; this.z = z; this.h = at(this.s).h + this.rel; }
  step(dt: number) {
    const left = gone(this.s), close = 1 - ease(Math.abs(left), 14, 62);
    let want = 0, helm = 0;
    if (this.piloted) { want = this.order * TOP * (this.order < 0 ? 0.55 : 1); helm = this.rudder; if (Math.abs(this.order) > 0.02) this.begun = true; }
    else if (this.begun) {
      if (this.hold > 0) { this.hold -= dt; want = 0; }
      else { const togo = left > 0.02 ? 1e3 : Math.max(0, -left); want = Math.min(3.2, togo < 70 ? Math.max(0.12, Math.sqrt(togo * 0.11)) : 3.2); if (left <= 0.02 && left > -0.06 && this.speed > 0) { want = 0; this.hold = STAY; this.speed = 0; this.s = 0; } }
      if (this.hold <= 0 && left >= 0 && left < 0.4) this.s = wrap(0.4);
      helm = clamp(-this.rel * 3 - this.off * 0.12, -1, 1);
    }
    const rate = want === 0 && !this.piloted ? 0.5 : 0.32;
    this.speed += clamp(want - this.speed, -rate * dt, rate * dt);
    const mark = at(this.s), dir = this.speed < 0 ? -1 : 1, port = 4.5 * (1 - close), star = 4.5 - 3.4 * close, max = 0.05 + 0.2 * (1 - close);
    let yaw = helm * 0.17 * clamp(this.speed / 2.2, -1, 1);
    if (!this.piloted) yaw += mark.k * this.speed;
    const hi = this.off > port ? -0.09 : max * Math.min(1, (port - this.off) / 2.5), lo = this.off < -star ? 0.09 : -max * Math.min(1, (this.off + star) / 2.5);
    let next = this.rel + (yaw - mark.k * this.speed) * dt;
    const way = next * dir, soft = 1 - Math.exp(-dt * 1.1 * Math.min(1, Math.abs(this.speed)));
    if (way > hi) next += (hi * dir - next) * soft; else if (way < lo) next += (lo * dir - next) * soft;
    this.spin = dt > 0 ? (next - this.rel) / dt : 0;
    this.rel = clamp(next, -0.34, 0.34);
    this.off = clamp(this.off + this.speed * Math.sin(this.rel) * dt, -5.2, port + 0.35);
    this.s = wrap(this.s + this.speed * Math.cos(this.rel) * dt);
    this.paddle += (this.speed * 1.25 + (want - this.speed) * 0.5) * dt / 2.1;
    this.docked = Math.abs(gone(this.s)) < 0.55 && Math.abs(this.off) < 0.4 && Math.abs(this.speed) < 0.06 && Math.abs(this.rel) < 0.03;
    this.place();
  }
  release() { this.piloted = false; this.order = 0; this.rudder = 0; if (this.docked) this.hold = STAY; else this.hold = 0; }
}
