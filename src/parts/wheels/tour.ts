import type { Motion } from "./motion";

type P = [number, number];
const PATH: P[] = [
  [2.4, -3], [2.7, -10], [2.8, -25], [2.8, -40], [2.8, -55], [2.7, -75], [2.6, -95], [2.4, -104], [1.9, -114], [1.8, -125], [1.8, -138], [3.2, -145], [8, -149.2], [14, -152.4], [19.6, -157], [23, -162], [25, -168], [25.6, -174], [24.8, -180], [22.3, -186], [18, -190.5], [12, -194.3], [4, -196.6],
  [-4, -196.6], [-11, -194.6], [-16.8, -190.2], [-21.8, -184.5], [-24.6, -178], [-25.6, -172], [-24.7, -165], [-22.4, -159], [-18.5, -154.3], [-12.5, -150.6], [-6.4, -147.8], [-2.8, -144], [-1.9, -137], [-1.9, -125], [-2, -114], [-1.9, -104], [-1.9, -95], [-1.9, -75], [-2, -60], [-2.2, -40], [-2.1, -20], [-1.6, -9], [-2, -3],
  [-4.8, 1.8], [-9.6, 5.4], [-16, 9], [-21, 14], [-23.6, 20], [-23.8, 27], [-22, 33.5], [-17, 38.6], [-9, 41.3], [0, 41.8], [9, 41.2], [17.5, 38.2], [23, 33], [25, 27], [24, 20], [20.6, 13], [15.4, 8.6], [9.2, 5], [4.8, 1.2],
];
const STOPS: P[] = [[2.8, -57.5], [6, -196.2], [-1.9, -62], [-6, 41.6]];
const STEP = 0.5, CRUISE = 2.7;
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

const line = (() => {
  const raw: P[] = [], n = PATH.length;
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [PATH[(i + n - 1) % n], PATH[i], PATH[(i + 1) % n], PATH[(i + 2) % n]], steps = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 0.1);
    for (let k = 0; k < steps; k++) {
      const t = k / steps, w = [-t + 2 * t * t - t ** 3, 2 - 5 * t * t + 3 * t ** 3, t + 4 * t * t - 3 * t ** 3, -t * t + t ** 3];
      raw.push([0, 1].map((e) => (a[e] * w[0] + b[e] * w[1] + c[e] * w[2] + d[e] * w[3]) / 2) as P);
    }
  }
  const out: P[] = [raw[0]];
  let left = STEP;
  for (let i = 1; i <= raw.length; i++) {
    const p = raw[i - 1], q = raw[i % raw.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    let at = left;
    while (at <= l) { out.push([p[0] + ((q[0] - p[0]) * at) / l, p[1] + ((q[1] - p[1]) * at) / l]); at += STEP; }
    left = at - l;
  }
  return out;
})();
const N = line.length, LONG = N * STEP, at = (s: number): P => { const u = (((s / STEP) % N) + N) % N, i = Math.floor(u), k = u - i, a = line[i], b = line[(i + 1) % N]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
const nearest = (x: number, z: number, from = 0, to = LONG) => { let [best, far] = [from, Infinity]; for (let s = from; s < to; s += STEP) { const p = at(s), d = Math.hypot(p[0] - x, p[1] - z); if (d < far) [best, far] = [s, d]; } return best; };
const bend = line.map((_, i) => { const [a, b, c] = [line[(i + N - 4) % N], line[i], line[(i + 4) % N]]; return Math.abs(wrap(Math.atan2(c[0] - b[0], c[1] - b[1]) - Math.atan2(b[0] - a[0], b[1] - a[1]))) / (4 * STEP); });
const stops = STOPS.map(([x, z]) => nearest(x, z));

export class Tour {
  s = stops[0]; next = 0; wait = 16; stuck = 0; honk = false; called = -1; line = line;
  get stopped() { return this.wait > 0; }
  call() { if (this.wait <= 0) this.called = this.s + 4.2; }
  resume(m: Motion) { this.s = nearest(...this.axle(m)); this.wait = Math.max(this.wait, 5); this.stuck = 0; this.called = -1; this.next = this.after(this.s); }
  private after(s: number) { let [best, far] = [0, Infinity]; stops.forEach((v, i) => { const d = (((v - s) % LONG) + LONG) % LONG; if (d > 6 && d < far) [best, far] = [i, d]; }); return best; }
  private axle(m: Motion): P { return [m.x + Math.sin(m.heading) * m.make.rear, m.z + Math.cos(m.heading) * m.make.rear]; }
  steer(m: Motion, dt: number, hold: boolean) {
    this.honk = false;
    const [ax, az] = this.axle(m);
    this.s = nearest(ax, az, this.s - 1.5, this.s + 5);
    if (this.wait > 0) {
      m.pedal = 0;
      m.v = Math.max(0, m.v - dt * 1.4);
      if (!hold) this.wait -= dt;
      if (this.wait <= 0) { this.next = this.after(this.s); this.called = -1; }
      return;
    }
    const look = 3 + m.v * 0.9, [tx, tz] = at(this.s + look), off = wrap(Math.atan2(-(tx - ax), -(tz - az)) - m.heading);
    m.wheel = Math.max(-1, Math.min(1, Math.atan((m.make.base * 2 * Math.sin(off)) / look) / m.make.lock));
    let left = (((stops[this.next] - m.make.rear - this.s) % LONG) + LONG) % LONG;
    if (left > LONG - 8) left = 0;
    if (this.called >= 0) left = Math.min(left, Math.max(0, this.called - this.s));
    let want = CRUISE;
    for (let k = 0; k < 6; k += STEP) want = Math.min(want, Math.max(1.5, Math.sqrt(0.62 / Math.max(0.02, bend[Math.floor((((this.s + look * 0.5 + k) / STEP) % N + N) % N)]))));
    want = Math.min(want, Math.sqrt(2 * 0.5 * left) + 0.12);
    if (left < 0.25) { this.wait = this.called >= 0 ? 9 : 15; this.called = -1; return; }
    m.pedal = m.v > want + 0.12 ? 0 : Math.max(0.05, want / m.make.top);
    if (m.v > want + 0.12) m.v = Math.max(want, m.v - dt * 0.9);
    this.stuck = m.v < 0.12 ? this.stuck + dt : 0;
    if (this.stuck > 1.8) { this.stuck = -2.5; this.honk = true; }
  }
}
