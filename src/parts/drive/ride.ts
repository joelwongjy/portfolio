import type { Ride, Solid } from "../../core/types";

export const LENGTH = 1.17;
export const WIDTH = 0.57;
export const RADIUS = WIDTH / 2;
export const HALF = LENGTH / 2 - RADIUS;
export const BASE = 0.86;
export const HARE = 8.85 / 3.6;
export const OPEN = 5.8;
export const SPRINT = 9.5;
export const TORTOISE = 2 / 3.6;
const REAR = Math.sqrt(1.07 ** 2 - (BASE / 2) ** 2);
export const LOCK = Math.atan(BASE / REAR);

export type Levers = { go: number; turn: number };
export type Hit = { nx: number; nz: number; depth: number; along: number };
export type Drive = { rate: number; yaw: number; hit: number; soft: number; fence?: boolean; jam?: number; free?: number; boost?: number; /** the brake is held */ brake?: boolean; /** how squarely it met what it met, 0 to 1 */ into?: number; halt?: boolean };

export const topSpeed = (dial: number, free = 0) => TORTOISE + (HARE + (OPEN - HARE) * free - TORTOISE) * (1 - (1 - Math.min(1, Math.max(0, dial))) ** (1 + 1.5 * free));
const toward = (v: number, to: number, by: number) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));

export const contact = (x: number, z: number, fx: number, fz: number, s: Solid): Hit | null => {
  if ("r" in s) {
    const along = Math.max(-HALF, Math.min(HALF, (s.x - x) * fx + (s.z - z) * fz));
    const dx = x + fx * along - s.x, dz = z + fz * along - s.z, d = Math.hypot(dx, dz), depth = s.r + RADIUS - d;
    if (depth <= 0) return null;
    return d > 1e-6 ? { nx: dx / d, nz: dz / d, depth, along } : { nx: -fx, nz: -fz, depth, along };
  }
  const [ax, az] = s.a, ex = s.b[0] - ax, ez = s.b[1] - az, len = ex * ex + ez * ez;
  if (len < 1e-9) return contact(x, z, fx, fz, { x: ax, z: az, r: 0.001 });
  let best = Infinity, out: Hit | null = null;
  const probe = (along: number, t: number) => {
    const dx = x + fx * along - (ax + ex * t), dz = z + fz * along - (az + ez * t), d = Math.hypot(dx, dz);
    if (d < best) {
      best = d;
      const l = Math.sqrt(len);
      out = d > 1e-6 ? { nx: dx / d, nz: dz / d, depth: RADIUS - d, along } : { nx: -ez / l, nz: ex / l, depth: RADIUS, along };
    }
  };
  const drop = (px: number, pz: number) => Math.min(1, Math.max(0, ((px - ax) * ex + (pz - az) * ez) / len));
  for (const h of [-HALF, HALF]) probe(h, drop(x + fx * h, z + fz * h));
  for (const t of [0, 1]) probe(Math.max(-HALF, Math.min(HALF, (ax + ex * t - x) * fx + (az + ez * t - z) * fz)), t);
  const cross = fx * ez - fz * ex;
  if (Math.abs(cross) > 1e-6) {
    const h = ((ax - x) * ez - (az - z) * ex) / cross, t = ((ax - x) * fz - (az - z) * fx) / cross;
    if (Math.abs(h) <= HALF && t >= 0 && t <= 1) {
      const l = Math.sqrt(len), side = (x - ax) * -ez + (z - az) * ex >= 0 ? 1 : -1;
      const nx = (-ez / l) * side, nz = (ex / l) * side, end = fx * nx + fz * nz < 0 ? HALF : -HALF;
      return { nx, nz, depth: RADIUS + Math.abs((end - h) * (fx * nx + fz * nz)), along: end };
    }
  }
  return out && (out as Hit).depth > 0 ? out : null;
};

export const advance = (ride: Ride, levers: Levers, dt: number, near: (x: number, z: number) => Solid[], moving: Solid[], state: Drive, soft?: Set<Solid>, fence?: Set<Solid>) => {
  const go = ride.on && !state.brake ? levers.go : 0, boost = state.boost ?? 0, ease = topSpeed(ride.dial, state.free), top = ease + Math.max(0, SPRINT - ease) * boost;
  ride.throttle = toward(ride.throttle, go, dt * 9);
  ride.steer = toward(ride.steer, levers.turn, dt * (Math.sign(levers.turn) === Math.sign(ride.steer) && levers.turn ? 2.6 : 4));
  const fast = Math.min(1, Math.max(0, (Math.abs(ride.speed) - HARE) / 0.5)), grip = 1.25 + 0.75 * fast + 3 * boost;
  const bite = LOCK + (Math.min(LOCK, Math.atan((grip * 1.2 * BASE) / Math.max(0.1, ride.speed ** 2))) - LOCK) * fast;
  const angle = Math.tan(Math.max(-bite, Math.min(bite, ride.steer * LOCK)));
  const tight = Math.abs(angle) / BASE;
  const corner = tight > 1e-4 ? Math.sqrt(grip / tight) : Infinity;
  const want = go > 0 ? Math.min(top * go, corner) : go < 0 ? Math.max(top * go * 0.5, -corner) : 0;
  const braking = go === 0 || Math.sign(want) !== Math.sign(ride.speed || want);
  // a strong motor on a small battery: a push in the back at once, less and less of it towards its walking pace
  const pull = state.brake || state.halt ? 6.5 : braking ? 2.6 : Math.abs(want) < Math.abs(ride.speed) ? 1.6 : 2.8 * (1 - 0.6 * Math.min(1, Math.abs(ride.speed) / HARE)) + 0.45 * fast + 3.4 * boost;
  state.rate = toward(state.rate, pull, dt * (state.brake ? 45 : braking ? 14 : 9));
  if (go !== 0 && ride.speed === 0) state.rate = 0.9;
  const before = ride.speed;
  ride.speed = toward(ride.speed, want, state.rate * dt);
  if (go === 0 && Math.abs(ride.speed) < 0.02) ride.speed = 0;

  const was = [ride.x, ride.z, ride.heading];
  let fx = -Math.sin(ride.heading), fz = -Math.cos(ride.heading);
  const rx = ride.x - (fx * BASE) / 2, rz = ride.z - (fz * BASE) / 2;
  const turn = (ride.speed * angle) / BASE;
  state.yaw = turn;
  ride.heading += turn * dt;
  if ((state.jam ?? 0) > 0.35 && go !== 0 && levers.turn !== 0) ride.heading += levers.turn * Math.sign(go) * 1.1 * dt;
  const mid = ride.heading - (turn * dt) / 2;
  const bx = rx - Math.sin(mid) * ride.speed * dt, bz = rz - Math.cos(mid) * ride.speed * dt;
  fx = -Math.sin(ride.heading);
  fz = -Math.cos(ride.heading);
  ride.x = bx + (fx * BASE) / 2;
  ride.z = bz + (fz * BASE) / 2;

  state.hit = state.soft = state.into = 0;
  state.fence = false;
  const settle = (list: Solid[], give: number) => {
    let any = false;
    for (const s of list) {
      if ("r" in s) {
        if (Math.abs(s.x - ride.x) > s.r + 0.62 || Math.abs(s.z - ride.z) > s.r + 0.62) continue;
      } else if ((s.a[0] < ride.x - 0.62 && s.b[0] < ride.x - 0.62) || (s.a[0] > ride.x + 0.62 && s.b[0] > ride.x + 0.62) || (s.a[1] < ride.z - 0.62 && s.b[1] < ride.z - 0.62) || (s.a[1] > ride.z + 0.62 && s.b[1] > ride.z + 0.62)) continue;
      const h = contact(ride.x, ride.z, fx, fz, s);
      if (!h) continue;
      any = true;
      const push = Math.min(h.depth + 0.0005, give);
      ride.x += h.nx * push;
      ride.z += h.nz * push;
      const lever = h.along * (fz * h.nx - fx * h.nz);
      const swing = Math.min(1.4, Math.abs(before)) * dt;
      ride.heading += Math.max(-swing, Math.min(swing, lever * push * 2.2));
      fx = -Math.sin(ride.heading);
      fz = -Math.cos(ride.heading);
      const into = -(fx * h.nx + fz * h.nz) * Math.sign(ride.speed);
      if (into > 0 && ride.speed !== 0) {
        const kind = fence?.has(s) ? null : soft?.has(s) ? "soft" : "hit";
        if (kind) { state[kind] = Math.max(state[kind], into * Math.abs(before)); if (kind === "hit") state.into = Math.max(state.into!, into); }
        else state.fence = true;
        ride.speed *= Math.max(0, 1 - into * Math.min(1, 0.25 + into));
      }
    }
    return any;
  };
  let held = false;
  const slack = Math.max(0.004, Math.abs(ride.speed) * dt * 1.2 + 0.4 * dt);
  if (ride.speed !== 0 || go !== 0) held = settle(moving, slack);
  for (let i = 0; i < 5 && settle(near(ride.x, ride.z), Infinity); i++) held = true;
  if (held) {
    const depth = penetration(ride, near(ride.x, ride.z)), moved = Math.hypot(ride.x - was[0], ride.z - was[1]);
    if (depth > 0.02 || moved > Math.abs(before) * dt + 0.12) {
      const now = [ride.x, ride.z, ride.heading];
      [ride.x, ride.z, ride.heading] = was;
      if (penetration(ride, near(ride.x, ride.z)) >= depth) [ride.x, ride.z, ride.heading] = now;
      else ride.speed = 0;
    }
  }
  state.jam = go !== 0 && held && Math.abs(ride.speed) < 0.3 ? Math.min(2.5, (state.jam ?? 0) + dt) : Math.max(0, (state.jam ?? 0) - dt * 0.8);
  ride.lean += (Math.max(-1, Math.min(1, (ride.speed * turn) / 1.6)) - ride.lean) * Math.min(1, dt * 6);
};

export const penetration = (ride: Ride, solids: Solid[]) => {
  const fx = -Math.sin(ride.heading), fz = -Math.cos(ride.heading);
  let worst = 0;
  for (const s of solids) worst = Math.max(worst, contact(ride.x, ride.z, fx, fz, s)?.depth ?? 0);
  return worst;
};
