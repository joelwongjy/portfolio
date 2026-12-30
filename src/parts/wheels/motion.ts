import type { Solid } from "../../core/types";

export type Make = { base: number; front: number; rear: number; half: number; wide: number; mid: number; lock: number; top: number; pull: number };
export type Near = (x: number, z: number) => Solid[];
type Hit = { nx: number; nz: number; depth: number; along: number };
export type Body = { x: number; z: number; r: number };

const toward = (v: number, to: number, by: number) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export class Motion {
  v = 0; angle = 0; gone = 0; pedal = 0; wheel = 0; bumped = 0; yaw = 0; held = false; waiting = false; /** Space is down */ brake = false;
  constructor(public make: Make, public x: number, public z: number, public heading: number) {}
  get reach() { return this.make.half - this.make.wide; }
  centre(x = this.x, z = this.z, h = this.heading): [number, number] { return [x + Math.sin(h) * this.make.mid, z + Math.cos(h) * this.make.mid]; }
  gap(px: number, pz: number, x = this.x, z = this.z, h = this.heading) {
    const [cx, cz] = this.centre(x, z, h), fx = -Math.sin(h), fz = -Math.cos(h), along = clamp((px - cx) * fx + (pz - cz) * fz, -this.reach, this.reach);
    return Math.hypot(px - cx - fx * along, pz - cz - fz * along) - this.make.wide;
  }
  touch(s: Solid): Hit | null {
    const [cx, cz] = this.centre(), fx = -Math.sin(this.heading), fz = -Math.cos(this.heading), { reach } = this, r = this.make.wide;
    if ("r" in s) {
      const along = clamp((s.x - cx) * fx + (s.z - cz) * fz, -reach, reach), dx = cx + fx * along - s.x, dz = cz + fz * along - s.z, d = Math.hypot(dx, dz) || 1e-6, depth = s.r + r - d;
      return depth > 0 ? { nx: dx / d, nz: dz / d, depth, along } : null;
    }
    const [ax, az] = s.a, ex = s.b[0] - ax, ez = s.b[1] - az, len = ex * ex + ez * ez;
    if (len < 1e-9) return this.touch({ x: ax, z: az, r: 0.001 });
    let best = Infinity, out: Hit | null = null;
    const probe = (along: number, t: number) => {
      const dx = cx + fx * along - ax - ex * t, dz = cz + fz * along - az - ez * t, d = Math.hypot(dx, dz);
      if (d < best) { best = d; out = { nx: dx / (d || 1), nz: dz / (d || 1), depth: r - d, along }; }
    };
    for (const h of [-reach, reach]) probe(h, clamp(((cx + fx * h - ax) * ex + (cz + fz * h - az) * ez) / len, 0, 1));
    for (const t of [0, 1]) probe(clamp((ax + ex * t - cx) * fx + (az + ez * t - cz) * fz, -reach, reach), t);
    const cross = fx * ez - fz * ex;
    if (Math.abs(cross) > 1e-6) {
      const h = ((ax - cx) * ez - (az - cz) * ex) / cross, t = ((ax - cx) * fz - (az - cz) * fx) / cross;
      if (Math.abs(h) <= reach && t >= 0 && t <= 1) {
        const l = Math.sqrt(len), side = (cx - ax) * -ez + (cz - az) * ex >= 0 ? 1 : -1, nx = (-ez / l) * side, nz = (ex / l) * side, end = fx * nx + fz * nz < 0 ? reach : -reach;
        return { nx, nz, depth: r + Math.abs((end - h) * (fx * nx + fz * nz)), along: end };
      }
    }
    return out && (out as Hit).depth > 0 ? out : null;
  }
  around(near: Near, more: Solid[]) {
    const [cx, cz] = this.centre(), fx = -Math.sin(this.heading), fz = -Math.cos(this.heading), all = new Set(more), n = Math.ceil((this.reach * 2) / 1.2);
    for (let i = 0; i <= n; i++) { const k = -this.reach + (this.reach * 2 * i) / n; for (const s of near(cx + fx * k, cz + fz * k)) all.add(s); }
    return all;
  }
  deep(near: Near, more: Solid[]) { let d = 0; for (const s of this.around(near, more)) d = Math.max(d, this.touch(s)?.depth ?? 0); return d; }
  clear(people: Body[], way: number, slack: number, grow: number) {
    const { base, rear } = this.make, k = Math.tan(this.angle) / base, [x0, z0] = [this.x + Math.sin(this.heading) * rear, this.z + Math.cos(this.heading) * rear];
    let far = 9;
    for (const p of people) {
      if (Math.hypot(p.x - this.x, p.z - this.z) > this.make.half + 10) continue;
      // somebody who already stands against the side does not hold it: it may go as long as it comes no nearer than that
      const first = this.gap(p.x, p.z) - p.r, near = first < slack ? Math.max(0.02, first - 0.12) : 9; let last = first;
      for (let s = 0.3; s < far; s += 0.3) {
        const d = s * way, h = this.heading + k * d, m = this.heading + (k * d) / 2, bx = x0 - Math.sin(m) * d, bz = z0 - Math.cos(m) * d, g = this.gap(p.x, p.z, bx - Math.sin(h) * rear, bz - Math.cos(h) * rear, h) - p.r;
        if (g < Math.min(near, slack + s * grow) && g < last - 0.004) { far = Math.min(far, s - 0.3); break; }
        last = g;
      }
    }
    return far;
  }
  step(dt: number, near: Near, more: Solid[], people: Body[]) {
    const { base, rear, lock, top, pull } = this.make, pedal = this.brake ? 0 : this.pedal;
    const limit = Math.atan((1.9 * base) / Math.max(0.5, this.v * this.v));
    this.angle = toward(this.angle, clamp(this.wheel * lock, -limit, limit), dt * (Math.abs(this.v) > 3 ? 0.6 : 0.95));
    const way = Math.sign(this.v) || Math.sign(pedal);
    let want = pedal > 0.04 ? pedal * top : pedal < -0.04 ? (this.v > 0.05 ? 0 : pedal * 1.5) : 0;
    let rate = this.brake ? 5 : pedal === 0 || Math.abs(pedal) <= 0.04 ? 0.9 : Math.sign(pedal) !== Math.sign(this.v || pedal) ? 3 : pull * (1 - 0.5 * Math.min(1, Math.abs(this.v) / top));
    this.waiting = false;
    if (way) {
      const wide = this.clear(people, way, 0.3, 0.03), room = wide < 9 ? this.clear(people, way, 0.07, 0.01) : 9, stop = (d: number) => (d < 9 ? Math.sqrt(2 * 2.4 * Math.max(0, d - 0.35)) : top);
      const hard = room < 9 ? Math.sqrt(2 * 6.5 * Math.max(0, room - 0.3)) : top, safe = Math.max(stop(wide), Math.min(hard, stop(wide) * 1.6 + 0.9));
      if (Math.abs(want) > safe) { want = way * safe; this.waiting = safe < 0.6; }
      if (Math.abs(this.v) > safe) { rate = room < 9 ? 7.5 : 4.2; want = way * Math.min(Math.abs(want), safe); if (room < 0.3) { this.v = 0; want = 0; } }
    }
    this.v = toward(this.v, want, rate * dt);
    if (Math.abs(this.v) < 0.015 && !want) this.v = 0;
    this.held = false;
    this.yaw = (this.v * Math.tan(this.angle)) / base;
    if (!this.v) return;
    const was: [number, number, number] = [this.x, this.z, this.heading], before = this.deep(near, more);
    const m = this.heading + (this.yaw * dt) / 2, bx = this.x + Math.sin(this.heading) * rear - Math.sin(m) * this.v * dt, bz = this.z + Math.cos(this.heading) * rear - Math.cos(m) * this.v * dt;
    this.heading += this.yaw * dt;
    this.x = bx - Math.sin(this.heading) * rear;
    this.z = bz - Math.cos(this.heading) * rear;
    const speed = Math.abs(this.v);
    for (let i = 0; i < 6; i++) {
      let any = false;
      for (const s of this.around(near, more)) {
        const h = this.touch(s);
        if (!h || h.depth < 0.0005) continue;
        any = this.held = true;
        const fx = -Math.sin(this.heading), fz = -Math.cos(this.heading), push = Math.min(h.depth + 0.0005, 0.12), swing = Math.min(0.6, speed * 0.5) * dt;
        this.x += h.nx * push;
        this.z += h.nz * push;
        this.heading += clamp(h.along * (fz * h.nx - fx * h.nz) * push, -swing, swing);
        const into = -(fx * h.nx + fz * h.nz) * Math.sign(this.v);
        if (into > 0) { this.bumped = Math.max(this.bumped, into * Math.abs(this.v)); this.v *= Math.max(0, 1 - into * Math.min(1, 0.3 + into)); }
      }
      if (!any) break;
    }
    if (this.held && this.deep(near, more) > Math.max(0.01, before)) {
      // not that way round: straight on or back without turning, if that takes it no deeper; and out of whatever it already stands in
      const [x, z] = [was[0] - Math.sin(was[2]) * this.v * dt, was[1] - Math.cos(was[2]) * this.v * dt]; [this.x, this.z, this.heading] = [x, z, was[2]];
      if (this.deep(near, more) > Math.max(0.01, before + 1e-4)) { [this.x, this.z, this.heading] = was; this.v = 0; }
      if (before > 0.01) { let worst: Hit | null = null; for (const s of this.around(near, more)) { const h = this.touch(s); if (h && h.depth > (worst?.depth ?? 0)) worst = h; } if (worst) { const by = Math.min(worst.depth, 0.6 * dt), at = [this.x, this.z], d = this.deep(near, more); this.x += worst.nx * by; this.z += worst.nz * by; if (this.deep(near, more) > d + 1e-4) [this.x, this.z] = at; } }
    }
    this.gone += this.v * dt;
  }
}
