import { clamp, qmul, qnorm, qrot } from "../fall/maths";
import type { World } from "../fall/ragdoll";

/** Points a hard thing touches the world with, in its own axes: x, y, z, radius, and 1 for a wheel (which rolls) . */
export type Dot = [x: number, y: number, z: number, r: number, wheel?: number];
export type Make = { dots: Dot[]; mid: [number, number, number]; mass: number; heft: [number, number, number]; grip: number; bounce: number; drag: number };
const pair = (x: number, y: number, z: number, r: number, w?: number): Dot[] => [[-x, y, z, r, w], [x, y, z, r, w]];
/** The scooter, measured from the ground under its rear axle; it rides towards -z. */
export const SCOOTER: Make = {
  dots: [...pair(0.246, 0.127, -0.8, 0.127, 1), ...pair(0.246, 0.127, 0.06, 0.127, 1), ...pair(0.285, 0.93, -0.44, 0.025), ...pair(0.285, 0.9, -0.88, 0.025), ...pair(0.28, 0.44, 0.2, 0.04), ...pair(0.28, 0.46, -0.2, 0.04), ...pair(0.17, 0.82, 0.24, 0.03), ...pair(0.27, 0.3, -1.0, 0.035), ...pair(0.27, 0.32, 0.3, 0.03)],
  mid: [0, 0.34, -0.34], mass: 58, heft: [8.5, 7.5, 4.2], grip: 0.42, bounce: 0.16, drag: 0.1,
};
/** The scooter as things that a falling body may land on. */
export const BLOCKS = [[0, 0.17, -0.36, 0.28, 0.13, 0.62], [0, 0.47, 0, 0.27, 0.07, 0.22], [0, 0.7, 0.21, 0.18, 0.14, 0.05], [0, 0.6, -0.72, 0.07, 0.27, 0.08], [0, 0.92, -0.62, 0.27, 0.05, 0.2]];

const H = 1 / 240, I = new Float64Array(24);
type Heard = (force: number, x: number, z: number, dot: number) => void;
/** One hard thing let go in the street. */
export class Loose {
  /** middle of the weight, turn, speed, turning speed */
  x = new Float64Array(3); q = new Float64Array(4); v = new Float64Array(3); w = new Float64Array(3); still = 0; age = 0; slide = 0; asleep = false; spin = [0, 0]; private left = 0; private rest = 0; private last = new Float64Array(3);
  constructor(public m: Make, public heard: Heard) { this.q[3] = 1; }
  /** Starts from a pose (origin and turn) and a movement about the middle of the weight. */
  begin(p: ArrayLike<number>, q: ArrayLike<number>, v: number[], w: number[]) { this.q.set([q[0], q[1], q[2], q[3]]); qrot(I, 0, this.q, 0, ...this.m.mid); for (let m = 0; m < 3; m++) { this.x[m] = p[m] + I[m]; this.v[m] = v[m]; this.w[m] = w[m]; } this.still = this.age = this.slide = this.left = this.rest = 0; this.asleep = false; }
  /** where its own origin is now */
  origin(out: Float64Array | number[]) { qrot(I, 0, this.q, 0, ...this.m.mid); for (let m = 0; m < 3; m++) out[m] = this.x[m] - I[m]; }
  private twist(x: number, y: number, z: number) { const { q, m } = this; I[12] = -q[0]; I[13] = -q[1]; I[14] = -q[2]; I[15] = q[3]; qrot(I, 16, I, 12, x, y, z); qrot(I, 20, q, 0, I[16] / m.heft[0], I[17] / m.heft[1], I[18] / m.heft[2]); }
  private kick(rx: number, ry: number, rz: number, x: number, y: number, z: number, speed: number, most: number) { // an impulse at a point that changes its speed along (x, y, z) by `speed`
    const tx = ry * z - rz * y, ty = rz * x - rx * z, tz = rx * y - ry * x; this.twist(tx, ty, tz); const n = clamp(speed / (1 / this.m.mass + tx * I[20] + ty * I[21] + tz * I[22]), 0, most), k = n / this.m.mass;
    this.v[0] += x * k; this.v[1] += y * k; this.v[2] += z * k; this.w[0] += I[20] * n; this.w[1] += I[21] * n; this.w[2] += I[22] * n; return n;
  }
  private step(world: World, near: number[][]) {
    const { x, v, w, q, m } = this; v[1] -= 9.81 * H; let touching = 0, slid = 0, rolls = 0; const air = 1 - m.drag * H; v[0] *= air; v[2] *= air;
    qrot(I, 8, q, 0, 1, 0, 0); const ax = I[8], ay = I[9], az = I[10]; // the axle
    for (let i = 0; i < m.dots.length; i++) {
      const d = m.dots[i]; qrot(I, 4, q, 0, d[0] - m.mid[0], d[1] - m.mid[1], d[2] - m.mid[2]); const cx = I[4], cy = I[5], cz = I[6], X = x[0] + cx, Y = x[1] + cy, Z = x[2] + cz, r = d[3];
      const meet = (nx: number, ny: number, nz: number, deep: number) => {
        // a wheel is flat: lying on its side it rests on the wall of the tyre, not on a ball
        let rr = r; if (d[4]) { const c = Math.abs(nx * ax + ny * ay + nz * az); rr = Math.max(0.036, r * Math.sqrt(Math.max(0, 1 - c * c)) + 0.034 * c); deep -= r - rr; if (deep <= 0) return; }
        const rx = cx - nx * rr, ry = cy - ny * rr, rz = cz - nz * rr; let ux = v[0] + w[1] * rz - w[2] * ry, uy = v[1] + w[2] * rx - w[0] * rz, uz = v[2] + w[0] * ry - w[1] * rx; const into = ux * nx + uy * ny + uz * nz; touching = 1;
        if (into < -0.7 && this.age > 0.03) this.heard(-into, X, Z, i);
        const n = this.kick(rx, ry, rz, nx, ny, nz, Math.max(0, into < -0.6 ? -into * (1 + m.bounce) : 0, Math.min(ny > 0.5 ? 0.55 : 1.3, Math.max(0, deep - 0.002) * 14) - into), 1e4);
        ux = v[0] + w[1] * rz - w[2] * ry; uy = v[1] + w[2] * rx - w[0] * rz; uz = v[2] + w[0] * ry - w[1] * rx; const g = ux * nx + uy * ny + uz * nz; ux -= g * nx; uy -= g * ny; uz -= g * nz; let grip = m.grip;
        if (d[4]) { // rolls along, grips across
          const c = ax * nx + ay * ny + az * nz, tx = ax - c * nx, ty = ay - c * ny, tz = az - c * nz, l = Math.hypot(tx, ty, tz); rolls = 1; if (l > 0.5) { const s = (ux * tx + uy * ty + uz * tz) / (l * l), k = 0.06; ux = s * tx + (ux - s * tx) * k; uy = s * ty + (uy - s * ty) * k; uz = s * tz + (uz - s * tz) * k; grip = 0.62; } }
        const s = Math.hypot(ux, uy, uz); if (s > 1e-4) { this.kick(rx, ry, rz, -ux / s, -uy / s, -uz / s, s, n * grip + 0.004 * m.mass * H); if (!d[4]) slid = Math.max(slid, s); }
      };
      const h = world.height(X, Z), k = world.kerb(X, Z);
      if (Math.abs(k) < r + 0.05 && Y < h + 0.4) { // the edge of the pavement
        const e = 0.05, sx = (world.kerb(X + e, Z) - world.kerb(X - e, Z)) / (2 * e), sz = (world.kerb(X, Z + e) - world.kerb(X, Z - e)) / (2 * e), l = Math.hypot(sx, sz); if (l > 0.3) { const nx = sx / l, nz = sz / l, top = world.height(X - nx * (k + 0.06), Z - nz * (k + 0.06)); if (k > 0 && k < r && Y < top && top - h > 0.04) meet(nx, 0, nz, r - k); else if (k > 0 && k < r && Y >= top && Y < top + r) { const l2 = Math.hypot(k, Y - top); if (l2 < r) meet((nx * k) / l2, (Y - top) / l2, (nz * k) / l2, r - l2); } } }
      if (Y - r < h) { if (h - Y + r > 0.1 && k < 0.02 && k > -0.12) { const e = 0.05, sx = world.kerb(X + e, Z) - world.kerb(X - e, Z), sz = world.kerb(X, Z + e) - world.kerb(X, Z - e), l = Math.hypot(sx, sz) || 1; meet(sx / l, 0, sz / l, -k + 0.02); } else meet(0, 1, 0, h - Y + r); }
      for (const [bx, bz, bw, bl, tall, turned, si = 0] of near) { const co = turned ?? 1, px = X - bx, pz = Z - bz, dx = px * co - pz * si, dz = px * si + pz * co, ox = Math.abs(dx) - bw - r, oz = Math.abs(dz) - bl - r; if (ox > 0 || oz > 0 || Y - r > (turned === undefined ? h : 0) + tall) continue; const e = Math.sign(ox > oz ? dx : dz) || 1; if (ox > oz) meet(e * co, 0, -e * si, -ox); else meet(e * si, 0, e * co, -oz); }
    }
    const s = Math.hypot(w[0], w[1], w[2]), t = Math.hypot(v[0], v[1], v[2]); if (s > 30) for (let i = 0; i < 3; i++) w[i] *= 30 / s; if (t > 12) for (let i = 0; i < 3; i++) v[i] *= 12 / t; if (rolls) { const g = Math.hypot(v[0], v[2]), f = g > 0.01 ? Math.max(0, 1 - (3 * H) / g) : 0; v[0] *= f; v[2] *= f; } if (touching) { const f = 1 - 0.9 * H; for (let i = 0; i < 3; i++) w[i] *= f; }
    for (let i = 0; i < 3; i++) x[i] += v[i] * H; I[0] = w[0] * H * 0.5; I[1] = w[1] * H * 0.5; I[2] = w[2] * H * 0.5; I[3] = 0; qmul(I, 4, I, 0, q, 0); for (let i = 0; i < 4; i++) q[i] += I[4 + i]; qnorm(q, 0); this.slide = slid;
    return touching;
  }
  /** Struck at a point (from the middle of its weight) until that point moves `speed` faster along (x, y, z); gives back how hard. */
  push(rx: number, ry: number, rz: number, x: number, y: number, z: number, speed: number) { return this.kick(rx, ry, rz, x, y, z, speed, 1e4); }
  wake() { this.asleep = false; this.still = 0; }
  run(dt: number, world: World) {
    this.age += dt; if (this.asleep) { this.slide = 0; this.v.fill(0); this.w.fill(0); return; }
    const near = world.solids.filter((s) => { const e = s.length > 5 ? s[2] + s[3] : 0; return Math.abs(s[0] - this.x[0]) < (e || s[2]) + 1.3 && Math.abs(s[1] - this.x[2]) < (e || s[3]) + 1.3; }); this.left = Math.min(this.left + dt, 0.08); let touching = 0;
    while (this.left >= H) { touching += this.step(world, near); this.left -= H; }
    const e = Math.hypot(this.v[0], this.v[1], this.v[2]) + 0.3 * Math.hypot(this.w[0], this.w[1], this.w[2]); if (touching && this.age > 0.4 && e < 0.8) { this.rest += dt; const f = Math.exp(-dt * 5); for (let m = 0; m < 3; m++) { if (m !== 1) this.v[m] *= f; this.w[m] *= f; } } else this.rest = 0;
    let gone = 0; for (let m = 0; m < 3; m++) gone += Math.abs(this.x[m] - this.last[m]); if (gone > 0.012) { this.last.set(this.x); this.still = 0; } else this.still += dt; if (this.still > 0.25 && this.rest > 0.15) this.asleep = true;
  }
}
