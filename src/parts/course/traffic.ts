import { BERTH, bay, bend, LONG, slope, span, wrap } from "./road";

export const MINE = 0, COUNT = 10, TOP = 4.4;
const SPACE = 3.5, PLAY = 0.3;
export type Car = { s: number; v: number; want: number; off: number; drift: number; yaw: number; tilt: number; pitch: number };

export class Traffic {
  cars: Car[] = Array.from({ length: COUNT }, (_, i) => ({ s: i ? wrap(BERTH + 22 + ((i - 1) * (LONG - 40)) / (COUNT - 1)) : BERTH, v: 0, want: 2.75 + ((i * 7) % 5) * 0.12, off: 0, drift: 0, yaw: 0, tilt: 0, pitch: 0 }));
  pedal = 0;
  wheel = 0;
  aboard = false;
  /** the brake is held down */
  brake = false;
  /** left out on the road by itself: it goes round to the platform like the others */
  home = false;
  bump = 0;
  knocks = 0;
  laps = 0;
  odo = 0;
  constructor() { this.cars.forEach((c, i) => { if (i) c.v = c.want; }); }
  get mine() { return this.cars[MINE]; }
  get docked() { return Math.abs(span(BERTH, this.mine.s)) < 5.6 && Math.abs(this.mine.v) < 0.06; }
  private busy(s: number) { return Math.abs(span(BERTH, s)) > 6.5 && bay(s) < 1.9; }
  private room(i: number, back = false) {
    const me = this.cars[i], out = this.busy(me.s);
    let best = 1e9;
    this.cars.forEach((c, k) => {
      if (k === i) return;
      if (i === MINE ? !out : k === MINE && !this.busy(c.s)) return;
      const d = back ? span(c.s, me.s) : span(me.s, c.s);
      if (d > 0 && d < best) best = d;
    });
    return best - SPACE;
  }
  private clear() {
    const { s } = this.mine, d = span(BERTH, s);
    if (d < 4.5 || d > 8) return true;
    return !this.cars.some((c, i) => i && span(s, c.s) > -7 && span(s, c.s) < 4.5);
  }
  private knock(v: number) { if (v < 0.12) return; this.bump = Math.min(1, v); this.knocks++; }
  step(dt: number, calm: boolean) {
    this.cars.forEach((c, i) => {
      const was = c.v, gap = this.room(i);
      if (i === MINE) this.drive(dt, gap);
      else {
        const want = Math.min(c.want * (1 - Math.min(0.35, Math.abs(bend(c.s)) * 1.4)), Math.max(0, gap * 0.8));
        c.v += Math.max(-4 * dt, Math.min(1.3 * dt, want - c.v));
        if (gap < 0.05) c.v = 0;
        c.off = 0.06 * Math.sin(c.s * 0.31 + i * 2) * Math.min(1, c.v);
      }
      c.s = wrap(c.s + c.v * dt);
      const go = calm ? 0 : 1, sway = -bend(c.s) * c.v * c.v * 0.035;
      c.tilt += (go * Math.max(-0.05, Math.min(0.05, sway)) - c.tilt) * Math.min(1, dt * 5);
      c.pitch += (go * Math.max(-0.035, Math.min(0.035, ((c.v - was) / Math.max(dt, 1e-3)) * 0.012)) - c.pitch) * Math.min(1, dt * 7);
    });
    this.bump *= Math.exp(-dt * 7);
  }
  private drive(dt: number, gap: number) {
    const c = this.mine, p = this.aboard && !this.brake ? this.pedal : 0, grade = Math.sin(slope(c.s));
    if (!this.aboard) {
      const d = span(BERTH, c.s), out = Math.abs(d) >= 5, want = !out ? -d * 0.8 : this.home ? Math.min(2.7, Math.max(0, gap * 0.8), this.clear() ? 9 : 0) : 0;
      c.v += Math.max(-2 * dt, Math.min(2 * dt, want - c.v));
      if (Math.abs(d) < 0.01) c.v = 0;
      c.drift = 0;
      c.off *= Math.exp(-dt * 3);
      c.yaw *= Math.exp(-dt * 4);
      return;
    }
    if (this.brake) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), 5.5 * dt);
    else if (p > 0.03) c.v += (c.v < 0 ? 4 : 1.9 * p * (1 - c.v / (TOP * (0.35 + 0.65 * p)))) * dt;
    else if (p < -0.03) c.v += (c.v > 0.05 ? 4.2 * p : 1.2 * p * (1 + c.v / 1.3)) * dt;
    else c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), (0.55 + Math.abs(c.v) * 0.16 + (Math.abs(c.v) < 0.5 ? 1 : 0)) * dt);
    const left = span(c.s, BERTH);
    if (!this.brake && Math.abs(p) <= 0.03 && left > 0 && left < 20 && c.v < 1) c.v = Math.min(1, left * 0.8 + 0.01, c.v + 1.4 * dt);
    if (!this.brake && Math.abs(c.v) > 0.3) c.v -= grade * 1.4 * dt;
    if (c.v > 0) {
      const most = this.clear() ? Math.max(0, gap * 1.9) : 0;
      if (c.v > most) { if (gap < 0.25 && c.v > 0.5) this.knock(c.v * 0.3); c.v = Math.max(most, c.v - 7 * dt); }
      if (gap < 0) c.v = 0;
    } else if (c.v < 0) {
      if (this.room(MINE, true) < 0.3) c.v = 0;
    }
    const turn = this.wheel, speed = Math.abs(c.v), aim = -turn * 0.3 * Math.min(1, speed / 1.2);
    c.drift += (aim * speed * 0.62 + bend(c.s) * c.v * speed * 0.16 - c.drift) * Math.min(1, dt * 5);
    c.off += c.drift * dt;
    if (Math.abs(c.off) > PLAY) {
      this.knock(Math.abs(c.drift) * 1.9);
      c.off = Math.sign(c.off) * PLAY;
      c.drift *= -0.55;
      c.v *= 1 - Math.min(0.12, this.bump * 0.12);
    }
    c.yaw += (Math.max(-0.12, Math.min(0.12, -c.drift * 0.34 - this.bump * Math.sign(c.off) * -0.03)) - c.yaw) * Math.min(1, dt * 8);
    this.odo += speed * dt;
    const was = span(BERTH, c.s), now = was + c.v * dt;
    if (was < 0 && was > -2 && now >= 0 && this.odo > LONG * 0.8) { this.laps++; this.odo = 0; }
  }
}
