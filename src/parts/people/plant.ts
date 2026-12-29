type Foot = { x: number; z: number; turn: number; y: number; on: boolean; shown: [number, number][]; bare: number[][]; roll: number; clear: number; step: number; long: number; high: number; wide: number; level: number; from: [number, number, number] };
export type Plant = { feet: [Foot, Foot]; yaw: number; x: number; z: number; vx: number; vz: number; spin: number; dip: number; idle: number; rested: number; air: number; fresh: boolean };
export type Shoe = { heel: number[]; ball: number[]; tip: number[] };
export type Sole = { at: number[]; heel: number[]; ball: number[]; tip: number[]; floor: number };
export type Tread = { x: number; y: number; z: number; turn: number };

const foot = (): Foot => ({ x: 0, z: 0, turn: 0, y: 0, on: false, shown: [[0, 0], [0, 0], [0, 0]], bare: [[0, 0, 0], [0, 0, 0], [0, 0, 0]], roll: 1, clear: 0, step: -1, long: 0.24, high: 0.05, wide: 0, level: 0, from: [0, 0, 0] });
export const makePlant = (): Plant => ({ feet: [foot(), foot()], yaw: 0, x: 0, z: 0, vx: 0, vz: 0, spin: 0, dip: 0, idle: 0, rested: 0, air: 0, fresh: true });

const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const clamp = (v: number, m: number) => Math.min(m, Math.max(-m, v));
const soft = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
const REACH = 0.15, SWIVEL = 0.5, APART = 0.09;
const lowest = (s: Sole) => Math.min(s.heel[1], s.ball[1], s.tip[1]) - s.floor;

export const settle = (p: Plant, soles: [Sole, Sole], dt: number, above: ((x: number, z: number) => number) | null = null) => {
  soles.forEach((s, i) => {
    const f = p.feet[i], [px, , pz] = f.bare[1], [x, , z] = s.ball, far = dt > 0 && !p.fresh && !f.on ? Math.min(0.2, (Math.hypot(x - px, z - pz) / dt) * 0.06) : 0, l = Math.hypot(x - px, z - pz) || 1;
    if (above) s.floor = f.on ? above(...f.shown[1]) : Math.max(above(x, z), above(x + ((x - px) / l) * far, z + ((z - pz) / l) * far));
    f.level = p.fresh || Math.abs(s.floor - f.level) > 0.5 ? s.floor : f.level + clamp(s.floor - f.level, 3.2 * dt);
    s.floor = f.level;
  });
  const gap = Math.min(lowest(soles[0]), lowest(soles[1]));
  p.air = gap > 0.012 ? p.air + dt : 0;
  return Math.max(0, gap) * soft((p.air - 0.09) / 0.12) * (1 - soft((Math.hypot(p.vx, p.vz) - 0.9) / 0.9));
};

export const tread = (p: Plant, soles: [Sole, Sole], x: number, z: number, yaw: number, size: number, dt: number, out: [Tread, Tread]) => {
  const far = Math.hypot(x - p.x, z - p.z), spun = wrap(yaw - p.yaw), speed = dt > 0 ? far / dt : 0, fresh = p.fresh || far > 0.6 || dt <= 0 || dt > 0.12, ease = fresh ? 1 : 1 - Math.exp(-dt * 14);
  p.vx += ((fresh ? 0 : (x - p.x) / dt) - p.vx) * ease;
  p.vz += ((fresh ? 0 : (z - p.z) / dt) - p.vz) * ease;
  p.spin += ((fresh ? 0 : spun / dt) - p.spin) * ease;
  p.x = x;
  p.z = z;
  p.yaw = yaw;
  p.fresh = false;
  p.idle = speed < 0.12 && Math.abs(spun) < 0.4 * dt ? p.idle + dt : 0;
  p.rested += dt;
  const slow = 1 - soft((speed - 0.5) / 0.7), down = (0.016 + 0.012 * slow) * size, up = (0.03 + 0.012 * slow) * size, reach = (REACH + 0.03 * Math.min(3, speed)) * size;
  const calm = speed < 0.35 && Math.abs(p.spin) < 0.7;
  const ahead = [clamp(p.vx * 0.1, 0.14), clamp(p.vz * 0.1, 0.14), clamp(p.spin * 0.09, 0.42)];
  const [lx, lz] = [Math.cos(yaw), -Math.sin(yaw)], inward = (i: number) => (i ? 1 : -1) * (p.feet[i].x * lx + p.feet[i].z * lz);
  const natural = (soles[0].at[0] - soles[1].at[0]) * lx + (soles[0].at[2] - soles[1].at[2]) * lz;
  const tight = () => Math.min(natural, APART * size) - (natural - inward(0) - inward(1));
  soles.forEach((s, i) => {
    const f = p.feet[i], other = p.feet[1 - i], low = lowest(s);
    const point = (q: number[], turn: number): [number, number] => { const [dx, dz] = [q[0] - s.at[0], q[2] - s.at[2]], c = Math.cos(turn), n = Math.sin(turn); return [s.at[0] + dx * c + dz * n, s.at[2] - dx * n + dz * c]; };
    if (fresh) return void Object.assign(f, { x: 0, z: 0, turn: 0, y: 0, step: -1, clear: 0, wide: 0, on: low < down });
    if (f.step >= 0) {
      f.step = Math.min(1, f.step + dt / f.long);
      const k = soft((f.step - 0.14) / 0.72);
      [f.x, f.z, f.turn] = f.from.map((v, j) => v * (1 - k) + ahead[j] * k);
      if (f.step >= 1) { f.step = -1; f.on = low < up; p.rested = 0; }
      return;
    }
    const points = [s.heel, s.ball, s.tip], least = points[0][1] < points[1][1] ? (points[0][1] < points[2][1] ? 0 : 2) : points[1][1] < points[2][1] ? 1 : 2, pace = Math.hypot(points[least][0] - f.bare[least][0], points[least][2] - f.bare[least][2]) / dt, brisk = speed > 0.9 ? 1.2 + 0.45 * speed : 3.2;
    const lands = !f.on && low < down && pace < Math.min(brisk, 1.1 + 0.4 * speed);
    if (calm ? !f.on && low + f.y < 0.006 * size : f.on ? low > up || (pace > brisk && speed > 0.9) : lands) f.on = !f.on;
    f.clear = f.on ? 0 : 0.019 * size * soft((pace - 0.6) / 0.9);
    if (!f.on || lands) {
      const k = !lands && low + f.y < 0.015 * size && f.clear > 0 ? 1 : Math.exp(-dt * 11);
      f.x *= k;
      f.z *= k;
      f.turn *= k;
      f.roll = least;
      return;
    }
    const twist = wrap(f.turn - spun);
    f.turn = clamp(twist, SWIVEL * 1.15);
    if (Math.abs(twist) > SWIVEL) f.roll = 1;
    else if (points[least][1] < points[f.roll][1] - 0.004 * size) f.roll = least;
    const at = point(points[f.roll], f.turn), was = f.shown[f.roll], [cx, cz] = [was[0] - at[0], was[1] - at[1]], gone = Math.hypot(cx, cz);
    [f.x, f.z] = [cx, cz];
    const crossed = tight() > 0.05 * size && inward(i) >= inward(1 - i), strained = gone > reach || Math.abs(twist) > SWIVEL || crossed, uneasy = p.idle > 0.12 && p.rested > 0.1 && (gone > 0.045 * size || Math.abs(f.turn) > 0.22);
    if ((strained || uneasy) && other.step < 0 && (other.on || !strained || gone > reach * 1.4)) Object.assign(f, { step: 0, on: false, from: [f.x, f.z, f.turn], long: strained ? Math.max(0.13, 0.27 - speed * 0.03 - Math.abs(p.spin) * 0.02) : 0.32, high: (strained ? 0.055 : 0.03) * size });
    else if (gone > reach * 1.7) { const k = (reach * 1.7) / gone; f.x *= k; f.z *= k; }
  });
  const narrow = tight(), free = p.feet.map((f) => !f.on);
  soles.forEach((s, i) => {
    const f = p.feet[i], room = free[i] ? Math.max(0, narrow) / (free[1 - i] ? 2 : 1) : 0, low = lowest(s), c = Math.cos(f.turn), n = Math.sin(f.turn);
    const want = f.on || f.step >= 0 || calm ? -low : Math.max(0, f.clear - low);
    f.y = Math.max(-low, fresh ? want : f.y + (want - f.y) * (1 - Math.exp(-dt * (calm && !f.on ? 9 : f.on ? 22 : 60))));
    f.wide = fresh || f.on ? 0 : f.wide + (room - f.wide) * (1 - Math.exp(-dt * 20));
    const [ox, oz] = [f.x + (i ? -lx : lx) * f.wide, f.z + (i ? -lz : lz) * f.wide];
    const put = (q: number[]): [number, number] => { const [dx, dz] = [q[0] - s.at[0], q[2] - s.at[2]]; return [s.at[0] + dx * c + dz * n + ox, s.at[2] - dx * n + dz * c + oz]; };
    f.bare = [[...s.heel], [...s.ball], [...s.tip]];
    f.shown = [put(s.heel), put(s.ball), put(s.tip)];
    Object.assign(out[i], { x: s.at[0] + ox, y: s.at[1] + f.y + (f.step >= 0 ? f.high * Math.sqrt(Math.sin(Math.PI * f.step)) : 0), z: s.at[2] + oz, turn: f.turn });
  });
};
