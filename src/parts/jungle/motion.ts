import { ahead, BERTH, LENGTH, MARK, spotAt, WATER, wrapS } from "./plan";

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v)), ease = (v: number, to: number, k: number) => v + (to - v) * Math.min(1, k);
export type Boat = { s: number; e: number; psi: number; v: number; yaw: number; x: number; z: number; roll: number; bob: number; side: number };
const PLAY = 1.45;

export class River {
  boats: Boat[] = [0, 0.36, 0.7].map((f, i) => ({ s: wrapS(MARK + f * LENGTH), e: i ? -0.4 : BERTH, psi: 0, v: 0, yaw: 0, x: 0, z: 0, roll: 0, bob: i * 2, side: -1 }));
  throttle = 0; wheel = 0; started = false; docked = true; clock = 0;
  constructor(private calm: boolean) { this.started = !calm; this.boats.forEach((b) => this.pose(b)); }

  pose(b: Boat) {
    const p = spotAt(b.s, b.e);
    b.x = p.x; b.z = p.z; b.yaw = p.yaw + b.psi;
  }
  height(b: Boat) { return WATER + (this.calm ? 0 : Math.sin(this.clock * 0.9 + b.bob) * 0.012); }

  private player(dt: number) {
    const b = this.boats[0], { throttle, wheel } = this, idle = Math.abs(throttle) < 0.06;
    if (this.docked && throttle < 0.06) { b.v = 0; b.psi = ease(b.psi, 0, dt * 2); return; }
    this.docked = false;
    const left = ahead(b.s, MARK), home = idle && left < 26;
    if (home) {
      const want = left < 0.03 ? 0 : clamp(Math.sqrt(0.36 * left), 0.12, 2);
      b.v = b.v < want ? Math.min(want, b.v + dt * 0.35) : ease(b.v, want, dt * 2.4);
      b.e = ease(b.e, BERTH, dt * (0.25 + 1.1 / (1 + left)));
      b.psi = ease(b.psi, clamp((BERTH - b.e) * -0.12, -0.25, 0.25), dt * 1.6);
      if (left < 0.05 || left > LENGTH - 0.3) { b.s = MARK; b.e = BERTH; b.v = 0; b.psi = 0; this.docked = true; }
    } else {
      const top = throttle > 0 ? throttle * 2.9 : throttle * 1.1;
      b.v += clamp(top - b.v, -1.1, 0.75) * dt * (idle ? 0.35 : 0.8);
      const p = spotAt(b.s), room = p.w - PLAY, bend = p.turn * b.v;
      const swing = wheel * (0.2 + 0.16 * Math.abs(b.v)) * Math.sign(b.v || 1) * Math.min(1, Math.abs(b.v) * 1.4);
      b.psi += swing * dt;
      const past = Math.max(0, Math.abs(b.e) - room + 0.9) * Math.sign(b.e), pull = clamp(past * 0.55, -0.5, 0.5);
      b.psi = ease(b.psi, wheel ? clamp(b.psi, -0.62, 0.62) : pull, dt * (wheel ? 1 : 0.55 + Math.abs(past)));
      if (Math.sign(b.psi) !== Math.sign(b.e) && past) b.psi = ease(b.psi, pull, dt * 2.6 * Math.abs(past));
      if (bend && !wheel) b.psi = clamp(b.psi, -0.5, 0.5);
      const bow = Math.asin(clamp((p.w - 0.95 - Math.abs(b.e)) / 4, 0.02, 0.55)), stern = Math.asin(clamp((p.w - 0.6 - Math.abs(b.e)) / 4, 0.05, 0.6));
      b.psi = ease(b.psi, b.e > 0 ? clamp(b.psi, -bow, stern) : clamp(b.psi, -stern, bow), dt * 7);
      b.e = clamp(b.e - Math.sin(b.psi) * b.v * dt, -room, room);
    }
    const k = spotAt(b.s).turn;
    b.s = wrapS(b.s + (Math.cos(b.psi) * b.v * dt) / clamp(1 + k * b.e, 0.5, 1.7));
    b.roll = ease(b.roll, wheel * b.v * 0.012, dt * 1.5);
  }

  step(dt: number) {
    this.clock += dt;
    if (this.throttle > 0.06) this.started = true;
    if (!this.started) return;
    this.player(dt);
    const [me, ...rest] = this.boats;
    rest.forEach((b, i) => {
      const next = rest[1 - i], lead = ahead(b.s, next.s), left = ahead(b.s, me.s), gap = Math.min(left, LENGTH - left), here = spotAt(b.s), room = here.w - PLAY, apart = 2.8 + Math.min(1.5, Math.abs(here.turn) * 9);
      if (gap > 13) b.side = me.e > 0 ? -1 : 1;
      const lane = gap < 24 ? clamp(b.side > 0 ? Math.max(1.4, me.e + apart) : Math.min(-1.4, me.e - apart), -room, room) : -0.35, want = lead < 16 ? 0.5 : gap < 9 && Math.abs(me.e - b.e) < 2.7 ? (left < 9 ? 0.35 : 1.7) : 1.35, was = b.e;
      b.v = ease(b.v, want, dt * 0.6);
      b.e = clamp(b.e + clamp(lane - b.e, -0.42, 0.42) * dt * Math.max(0.6, b.v), -room, room);
      b.psi = ease(b.psi, clamp(-(b.e - was) / Math.max(0.2, b.v * dt || 1), -0.35, 0.35), dt * 1.5);
      b.s = wrapS(b.s + (b.v * dt) / clamp(1 + spotAt(b.s).turn * b.e, 0.5, 1.7));
      const near = Math.min(ahead(b.s, me.s), ahead(me.s, b.s)), d = me.e - b.e;
      if (near < 9.6 && Math.abs(d) < apart) { const push = (apart - Math.abs(d)) * -b.side * Math.min(1, dt * 1.8); b.e = clamp(b.e - push, -room, room); if (!this.docked) { const free = spotAt(me.s).w - PLAY; me.e = clamp(me.e + push, -free, free); } }
    });
    this.boats.forEach((b) => this.pose(b));
  }
}
