import type { RiderState } from "./rider-types";

export const COURSE = { start: 3.4, finish: -83, stop: -91.5 };
export type Box = { x: number; z: number; w: number; l: number };   // half width, half length
export type Ground = { height: (x: number, z: number) => number; kerb: (x: number, z: number) => number; rail: (x: number, z: number) => boolean };
export type Want = { steer: number; brake: boolean; boost: boolean; horn: boolean; go?: boolean };
/** What src/ride/crash adds: it is asked about every hard contact, and while he is off the scooter it has the wheel. (nx, nz) points away from what was met. */
export type Crash = { on: boolean; hit: (kind: "face" | "side" | "kerb", nx: number, nz: number, speed: number, box: Box | null) => boolean; step: (dt: number, want: Want) => void };
export type Event = "go" | "kerb" | "rail" | "bounce" | "drift" | "boost" | "splash" | "person" | "finish" | "stop" | "park";

const ease = (k: number, dt: number) => 1 - Math.exp(-k * dt), clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const CRUISE = 7.7, QUICK = 9.4, WIDE = 0.3, LONG = 0.62;

// A mobility scooter with ideas above its station: instant electric shove, a wide lazy sway, and just enough grip to be cheeky with.
export const ride = (ground: Ground, boxes: Box[], pools: [number, number, number, number][], people: { x: number; z: number }[], tell: (e: Event, force: number) => void) => {
  const s: RiderState = { x: 1.35, y: 0, z: COURSE.start, heading: 0, pitch: 0, roll: 0, speed: 0, steer: 0, lean: 0, rush: 0, bump: 0, horn: 0, wave: 0, look: 0 };
  const more = { time: 0, mode: "wait" as "wait" | "ride" | "finish" | "done", course: 0, drift: 0, twist: 0, sway: 0, swing: 0, lift: 0, side: 0, calm: 0, rail: false, wet: false, since: 0, held: 0, still: 0, best: 0, jolt: 0, turn: 0, wobble: 0, aside: 0, parked: false, shy: true, crash: null as Crash | null };
  const reset = () => {
    Object.assign(s, { x: 1.35, z: COURSE.start, heading: 0, pitch: 0, roll: 0, speed: 0, steer: 0, lean: 0, rush: 0, bump: 0, horn: 0, wave: 0, look: 0 });
    Object.assign(more, { time: 0, mode: "wait", course: 0, drift: 0, twist: 0, sway: 0, swing: 0, lift: 0, side: 0, calm: 0, rail: false, wet: false, since: 0, held: 0, still: 0, best: 0, jolt: 0, turn: 0, wobble: 0, aside: 0, parked: false });
    settle(0);
  };
  const settle = (lift: number) => {
    const c = Math.cos(s.heading), n = Math.sin(s.heading), at = (side: number, fore: number) => ground.height(s.x + c * side - n * fore, s.z - n * side - c * fore);
    const [fl, fr, bl, br] = [at(-0.25, 0.43), at(0.25, 0.43), at(-0.25, -0.43), at(0.25, -0.43)];
    s.y = (fl + fr + bl + br) / 4;
    s.pitch = Math.atan2((fl + fr - bl - br) / 2, 0.86);
    s.roll = Math.atan2((fr + br - fl - bl) / 2, 0.5) + lift;
  };
  // Riding into somebody costs speed and balance, never the ride.
  const knock = (side: number, hard: number) => { s.speed *= 0.6; more.swing += side * Math.min(1.5, 0.3 + hard * 0.15); more.wobble = Math.min(1, 0.35 + hard * 0.09); more.jolt = Math.max(more.jolt, 0.7); more.calm = 0.7; tell("person", hard); };
  const step = (dt: number, want: Want) => {
    if (more.crash?.on) { more.time += dt; more.crash.step(dt, want); return; }
    s.horn += ((want.horn ? 1 : 0) - s.horn) * ease(want.horn ? 40 : 14, dt);
    if (more.mode === "wait") { more.since += dt; s.look = Math.sin(more.since * 0.9) * 0.16; settle(0); return; }
    more.time += dt;
    const ending = more.mode === "finish" || more.mode === "done", steer = ending ? clamp((0.95 - s.x) * -0.55 - more.course * 1.6, -0.5, 0.5) : clamp(want.steer, -1, 1);
    // The bars are quick, the body follows them, the chassis rolls last and overshoots a little.
    s.steer += (steer - s.steer) * ease(Math.abs(steer) > Math.abs(s.steer) ? 9 : 12, dt);
    const boost = want.boost && !ending && !want.brake, brake = (want.brake && !ending) || ending;
    if (boost && more.held <= 0) { tell("boost", 1); more.held = 1; }
    if (!boost) more.held = 0;
    const top = boost ? QUICK : CRUISE, room = Math.max(0.12, s.z - COURSE.stop), was = s.speed;
    // Braked to a standstill, the scooter waits there for as long as you care to watch.
    if (more.parked && (boost || want.go || ending)) { more.parked = false; tell("go", 0.7); }
    let push: number;
    if (ending) push = s.speed > 0.2 ? -Math.max(1.1, Math.min(6.5, (s.speed * s.speed) / (2 * room))) : -s.speed / Math.max(dt, 1e-3);
    else if (more.parked) push = -s.speed / Math.max(dt, 1e-3);
    else if (brake) { push = s.speed > 1.2 ? -7.2 : -3.4; if (s.speed + push * dt <= 0) { push = -s.speed / Math.max(dt, 1e-3); more.parked = true; more.course *= 0.6; tell("park", 0); } }
    else push = s.speed < top ? Math.min(boost ? 7 : 6.2, (top - s.speed) * (boost ? 2.6 : 1.75) + 0.25) : (top - s.speed) * 1.3;
    push -= Math.abs(s.steer) ** 2 * (boost ? 0.8 : 0.5);
    s.speed += push * dt;
    if (!ending) s.speed = clamp(s.speed, -2.5, QUICK + 0.3);
    s.rush += (clamp(ending ? push / 9 : push / 6.4, -1, 1) - s.rush) * ease(7, dt);
    more.best = Math.max(more.best, s.speed);

    // Hard braking lets the back step out.
    const loose = !ending && want.brake && s.speed > 3.4 && Math.abs(s.steer) > 0.25, slip = loose ? s.steer * 0.62 * clamp(s.speed / 7, 0, 1) : 0;
    if (loose && more.side === 0) { more.side = Math.sign(s.steer); tell("drift", s.speed); }
    if (!loose) more.side = 0;
    more.drift += (slip - more.drift) * ease(loose ? 5.5 : 4, dt);

    const grip = clamp(s.speed / 3.2, -0.6, 1), rate = ending ? (s.steer * 0.9 * grip - more.course * 1.2) : s.steer * 1.42 * grip * (loose ? 1.25 : 1) - more.course * (0.9 + (1 - Math.abs(s.steer)) * 2.1);
    more.course = clamp(more.course + rate * dt, -0.66, 0.66);
    more.wobble *= Math.exp(-dt * 2.4);
    more.turn += (rate - more.turn) * ease(10, dt);
    // The last few metres are a slow half pirouette, so the ride ends face to face with the castle behind.
    if (ending) { const t = clamp((COURSE.finish - 1.2 - s.z) / (COURSE.finish - 1.2 - COURSE.stop), 0, 1), e = t * t * (3 - 2 * t); more.twist = -2.5 * e; }
    s.heading = more.course + more.drift + more.twist + more.wobble * 0.16 * Math.sin(more.time * 13);

    const side = clamp((s.speed * more.turn) / 9.4, -1, 1);
    more.swing += ((side * 0.075 - more.sway) * 95 - more.swing * 9) * dt;
    more.sway += more.swing * dt;
    more.lift += ((ending ? 0 : Math.sign(side) * Math.max(0, Math.abs(side) - 0.62) * 0.42) - more.lift) * ease(5, dt);
    s.lean += (clamp(side * 1.25 + s.steer * 0.25, -1, 1) - s.lean) * ease(6, dt);

    const vx = -Math.sin(more.course) * s.speed, vz = -Math.cos(more.course) * s.speed;
    // after a bump the scooter shuffles towards the open road, so holding one key never leaves you nosing the same cart
    more.aside *= Math.exp(-dt * 2.2);
    s.x += (vx + more.aside) * dt; s.z += vz * dt;
    more.calm = Math.max(0, more.calm - dt);
    more.jolt *= Math.exp(-dt * 7);

    const edge = ground.kerb(s.x, s.z), gap = 0.42;
    if (edge < gap) {
      const e = 0.1, slope = ground.kerb(s.x + e, s.z) - ground.kerb(s.x - e, s.z), out = Math.sign(slope) || -Math.sign(s.x), hit = Math.abs(vx);
      s.x += out * (gap - edge);
      if (more.crash?.hit("kerb", out, 0, hit, null)) return;
      if (hit > 0.4 && more.calm <= 0) { tell("kerb", hit); more.jolt = Math.min(1, 0.4 + hit * 0.22); more.calm = 0.3; s.speed *= 1 - Math.min(0.16, hit * 0.04); more.swing += -out * hit * 0.35; }
      more.course = -out * Math.min(0.2, Math.abs(more.course) * 0.5 + 0.04);
    }
    for (const b of boxes) {
      const px = s.x - b.x, pz = s.z - b.z, dx = Math.abs(px) - b.w - WIDE, dz = Math.abs(pz) - b.l - LONG;
      if (dx >= 0 || dz >= 0) continue;
      const hit = Math.abs(s.speed), out = Math.sign(px) || 1;
      if (dx > dz * 0.8 ? more.crash?.hit("side", out, 0, Math.abs(vx), b) : more.crash?.hit("face", 0, Math.sign(pz), Math.abs(vz), b)) return;
      if (dx > dz * 0.8) { s.x -= out * dx; more.course = -out * Math.max(0.05, Math.abs(more.course) * 0.35); s.speed *= 0.86; }
      else { s.z -= Math.sign(pz) * dz; s.speed = -Math.min(2.2, hit * 0.3); const open = Math.sign(-b.x) || 1; more.course = 0; more.aside = open * 1.9; more.swing += open * 0.8; }
      if (more.calm <= 0) { tell("bounce", hit); more.jolt = 1; more.calm = 0.35; }
    }
    for (const p of people) {
      const px = p.x - s.x, pz = p.z - s.z, c = Math.cos(s.heading), n = Math.sin(s.heading), side = c * px - n * pz, fore = -n * px - c * pz;
      if (Math.abs(side) > WIDE + 0.2 || Math.abs(fore) > LONG + 0.15) continue;
      if (more.calm <= 0 && s.speed > 0.8) knock(-Math.sign(side || 1), s.speed);
      if (more.shy) s.x -= Math.sign(side || 1) * (WIDE + 0.2 - Math.abs(side)) * ease(12, dt);
    }
    const onRail = ground.rail(s.x - 0.25, s.z) || ground.rail(s.x + 0.25, s.z);
    if (onRail && !more.rail && Math.abs(vx) > 0.2) { tell("rail", Math.abs(vx)); more.jolt = Math.max(more.jolt, 0.32); }
    more.rail = onRail;
    const wet = pools.some(([x, z, w, l]) => Math.hypot((s.x - x) / (w + 0.15), (s.z - z) / (l + 0.2)) < 0.8);
    if (wet && !more.wet && s.speed > 2) tell("splash", s.speed);
    more.wet = wet;
    const fast = clamp(Math.abs(s.speed) / 8, 0, 1);
    s.bump = clamp(more.jolt + fast * (Math.abs(s.x) < 1.38 ? 0.16 : 0.06) * (0.5 + 0.5 * Math.sin(s.z * 31)), 0, 1);
    settle(-more.sway - more.lift);
    s.y += Math.abs(more.lift) * 0.22 + Math.abs(Math.sin(more.jolt * 9)) * more.jolt * 0.035;
    s.pitch += s.rush * 0.018 + more.jolt * 0.02 * Math.sin(more.time * 40);
    if (ending) {
      if (s.speed < 0.15 && more.mode === "finish") { s.speed = 0; more.mode = "done"; tell("stop", 0); }
      if (more.mode === "done") more.still += dt;
      s.wave += ((more.still > 0.5 && more.still < 3.4 ? 1 : 0) - s.wave) * ease(5, dt);
      s.look += ((more.mode === "done" ? -0.42 : 0.1) - s.look) * ease(3, dt);
    } else { s.look += (clamp(s.steer * 0.5, -0.5, 0.5) - s.look) * ease(6, dt); if (s.z < COURSE.finish) { more.mode = "finish"; tell("finish", more.time); } }
    void was;
  };
  reset();
  return { s, more, reset, step, knock, settle, go: () => { if (more.mode === "wait") { more.mode = "ride"; tell("go", 1); } } };
};
export type Model = ReturnType<typeof ride>;
