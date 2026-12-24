import type { Place } from "./place";
import type { RiderState } from "./rider-types";

export const START = { x: 1.35, z: 3.4, heading: 0 };
export type Box = { x: number; z: number; w: number; l: number };   // half width, half length
export type Ground = { height: (x: number, z: number) => number; kerb: (x: number, z: number) => number; rail: (x: number, z: number) => boolean };
/** steer: 1 is left. drive: 1 is full ahead, -1 brakes and then backs up, 0 lets it roll. brake and go say the same in the words src/ride/crash was written with. */
export type Want = { steer: number; drive: number; boost: boolean; horn: boolean; brake: boolean; go: boolean };
/** What src/ride/crash adds: it is asked about every hard contact, and while he is off the scooter it has the wheel. (nx, nz) points away from what was met. */
export type Crash = { on: boolean; hit: (kind: "face" | "side" | "kerb", nx: number, nz: number, speed: number, box: Box | null) => boolean; step: (dt: number, want: Want) => void };
export type Event = "go" | "kerb" | "rail" | "bounce" | "drift" | "boost" | "splash" | "person" | "park" | "reverse";

const ease = (k: number, dt: number) => 1 - Math.exp(-k * dt), clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const CRUISE = 6.7, QUICK = 9.4, BACKWARDS = 2.4, WIDE = 0.3, LONG = 0.62;

// A mobility scooter with ideas above its station: instant electric shove, a tight turn, and just enough grip to be cheeky with. It goes wherever it is pointed.
export const ride = (ground: Ground, place: Place, pools: [number, number, number, number][], people: { x: number; z: number }[], tell: (e: Event, force: number) => void) => {
  const s: RiderState = { ...START, y: 0, pitch: 0, roll: 0, speed: 0, steer: 0, lean: 0, rush: 0, bump: 0, horn: 0, wave: 0, look: 0 };
  const more = { time: 0, mode: "wait" as "wait" | "ride", course: 0, drift: 0, twist: 0, sway: 0, swing: 0, lift: 0, side: 0, calm: 0, rail: false, wet: false, since: 0, held: 0, still: 0, stuck: 0, jolt: 0, turn: 0, wobble: 0, aside: 0, parked: true, shy: true, crash: null as Crash | null,
    /** the moment after riding into somebody: seconds of braking left, the nose going down and coming up again, where he looks and whether he raises a hand, and a top speed for a while (src/ride/fall) */
    shock: 0, dive: 0, diving: 0, gaze: null as number | null, sorry: 0, top: 99,
    /** called after every small step: whoever is in the road, or lying in it, stays solid */
    solid: null as ((dt: number) => void) | null };
  const good = { x: START.x, z: START.z };
  const reset = () => {
    good.x = START.x; good.z = START.z;
    Object.assign(s, { ...START, pitch: 0, roll: 0, speed: 0, steer: 0, lean: 0, rush: 0, bump: 0, horn: 0, wave: 0, look: 0 });
    Object.assign(more, { time: 0, mode: "wait", course: 0, drift: 0, twist: 0, sway: 0, swing: 0, lift: 0, side: 0, calm: 0, rail: false, wet: false, since: 0, held: 0, still: 0, stuck: 0, jolt: 0, turn: 0, wobble: 0, aside: 0, parked: true, shock: 0, dive: 0, diving: 0, gaze: null, sorry: 0, top: 99 });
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
  const knock = (side: number, hard: number) => { s.speed *= 0.62; more.shock = 0.3 + Math.min(0.45, hard * 0.05); more.diving -= (Math.sign(s.speed) || 1) * (0.5 + hard * 0.16); more.swing += side * Math.min(1.5, 0.3 + hard * 0.15); more.wobble = Math.min(1, 0.35 + hard * 0.09); more.jolt = Math.max(more.jolt, 0.7); more.calm = 0.7; tell("person", hard); };
  const tilt = { y: 0, pitch: 0, roll: 0 }, seen = { x: 0, z: 0 };
  let wheels = false;
  const step = (dt: number, want: Want) => {
    if (more.crash?.on) { more.time += dt; more.stuck = 0; wheels = ground.kerb(s.x, s.z) < 0; more.crash.step(dt, want); return; }
    s.horn += ((want.horn ? 1 : 0) - s.horn) * ease(want.horn ? 40 : 14, dt);
    if (more.mode === "wait") { more.since += dt; s.look = Math.sin(more.since * 0.9) * 0.16; settle(0); return; }
    more.time += dt;
    const steer = clamp(want.steer, -1, 1), drive = clamp(want.boost && want.drive >= 0 ? 1 : want.drive, -1, 1), boost = want.boost && drive > 0 && more.shock <= 0, was = s.speed;
    // The bars are quick, the body follows them, the chassis rolls last and overshoots a little.
    s.steer += (steer - s.steer) * ease(Math.abs(steer) > Math.abs(s.steer) ? 9 : 12, dt);
    if (boost && more.held <= 0) { tell("boost", 1); more.held = 1; }
    if (!boost) more.held = 0;
    more.shock = Math.max(0, more.shock - dt);
    // Left alone it rolls to a stop and stays there. Pulled back it brakes, and only from a standstill does it back up.
    let push = 0;
    if (more.shock > 0 && s.speed > 2.4) push = -7.5;                                                           // his own hand on the brake
    else if (drive > 0.02) { const top = Math.min(more.top, boost ? QUICK : 1.3 + (CRUISE - 1.3) * drive); push = s.speed < 0 ? 9 : s.speed < top ? Math.min(boost ? 7 : 6.2, (top - s.speed) * (boost ? 2.6 : 2) + 0.25) : (top - s.speed) * 1.3; more.still = 0; if (more.stuck > 0.25 && s.speed > 0.9) push = Math.min(push, 0); }
    else if (drive < -0.02) { if (s.speed > 0.05) push = Math.max(-s.speed / dt, drive * (s.speed > 1.2 ? 8 : 5)); else if ((more.still += dt) > 0.16) { const top = drive * BACKWARDS; if (s.speed > -0.05) tell("reverse", 0); push = clamp((top - s.speed) * 3, -3.4, 3.4); } }
    else { more.still = 0; push = -Math.sign(s.speed) * Math.min(Math.abs(s.speed) / dt, 1.5 + Math.abs(s.speed) * 0.34); }
    if (s.speed > 0) push -= Math.abs(s.steer) ** 2 * (boost ? 0.8 : 0.5) * Math.min(1, s.speed / 3);
    s.speed = clamp(s.speed + push * dt, -BACKWARDS, QUICK + 0.3);
    const quiet = Math.abs(s.speed) < 0.06 && Math.abs(drive) < 0.03;
    if (quiet) s.speed = 0;
    if (quiet !== more.parked) { more.parked = quiet; tell(quiet ? "park" : "go", 0.7); }
    s.rush += (clamp(push / 6.4, -1, 1) - s.rush) * ease(7, dt);

    // Hard braking lets the back step out.
    const loose = drive < -0.5 && s.speed > 3.4 && Math.abs(s.steer) > 0.25, slip = loose ? s.steer * 0.62 * clamp(s.speed / 7, 0, 1) : 0;
    if (loose && more.side === 0) { more.side = Math.sign(s.steer); tell("drift", s.speed); }
    if (!loose) more.side = 0;
    more.drift += (slip - more.drift) * ease(loose ? 5.5 : 4, dt);

    // Full lock turns in its own length at a crawl and opens up with speed.
    const v = s.speed, rate = (s.steer * v) / (1.15 + v * v * 0.085) * (loose ? 1.2 : 1);
    more.course += rate * dt;
    more.wobble *= Math.exp(-dt * 2.4);
    more.turn += (rate - more.turn) * ease(10, dt);
    s.heading = more.course + more.drift + more.twist + more.wobble * 0.16 * Math.sin(more.time * 13);

    const side = clamp((v * more.turn) / 9.4, -1, 1);
    more.swing += ((side * 0.075 - more.sway) * 95 - more.swing * 9) * dt;
    more.sway += more.swing * dt;
    more.lift += (Math.sign(side) * Math.max(0, Math.abs(side) - 0.72) * 0.42 - more.lift) * ease(5, dt);
    s.lean += (clamp(side * 1.25 + s.steer * 0.25 * Math.min(1, Math.abs(v)), -1, 1) - s.lean) * ease(6, dt);

    more.aside *= Math.exp(-dt * 2.2);
    let vx = -Math.sin(more.course) * v, vz = -Math.cos(more.course) * v;
    s.x += (vx + more.aside) * dt; s.z += vz * dt;
    more.calm = Math.max(0, more.calm - dt);
    more.jolt *= Math.exp(-dt * 7);

    // Kerbs are there to be climbed: a thump and some lost speed going up, a hop coming down. Ramps are free.
    const kc = Math.cos(more.course), kn = Math.sin(more.course), end = v < 0 ? 0.42 : -0.42, X = s.x + kn * end, Z = s.z + kc * end, up = ground.kerb(X, Z) < 0;
    if (up !== wheels) {
      wheels = up;
      const e = 0.12, gx = ground.kerb(X + e, Z) - ground.kerb(X - e, Z), gz = ground.kerb(X, Z + e) - ground.kerb(X, Z - e), g = Math.hypot(gx, gz) || 1, high = Math.abs(ground.height(X + (gx / g) * 0.2, Z + (gz / g) * 0.2) - ground.height(X - (gx / g) * 0.2, Z - (gz / g) * 0.2)), hit = Math.abs((vx * gx + vz * gz) / g);
      if (high > 0.05) {
        if (up) { if (hit > 7.6 && more.crash?.hit("kerb", gx / g, gz / g, hit, null)) return; s.speed *= 1 - Math.min(0.42, 0.12 + hit * 0.05); more.swing += (Math.random() - 0.5) * hit * 0.4; }
        if (more.calm <= 0 || hit > 2) tell("kerb", Math.max(0.6, hit * (up ? 1 : 0.6)));
        more.jolt = Math.max(more.jolt, Math.min(1, 0.35 + hit * (up ? 0.14 : 0.08))); more.calm = 0.2;
      }
    }

    // Everything solid: met by three discs along the scooter, pushed out of, slid along or bounced off.
    for (let turn = 0; turn < 2; turn++) {
      const c = Math.cos(s.heading), n = Math.sin(s.heading); let met = false;
      for (const fore of [-0.33, 0, 0.36]) {
        const m = place.touch(s.x + n * fore, s.z + c * fore, WIDE);
        if (!m) continue;
        met = true; vx = -Math.sin(more.course) * s.speed; vz = -Math.cos(more.course) * s.speed;
        const into = -(vx * m.nx + vz * m.nz), along = vx * -m.nz + vz * m.nx, hit = Math.max(0, into), square = hit / Math.max(0.01, Math.hypot(vx, vz)), nose = Math.abs(n * m.nx + c * m.nz) > 0.72;
        if (hit > 0.3 && more.crash?.hit(nose ? "face" : "side", m.nx, m.nz, hit, m.box)) return;
        s.x += m.nx * m.deep; s.z += m.nz * m.deep;
        if (hit <= 0.02) continue;
        const way = Math.sign(s.speed) || 1;
        if (square > 0.8) { s.speed = hit > 1.2 ? -way * Math.min(1.6, hit * 0.24) : 0; more.course += s.steer * way * dt * 1.6; }                         // straight into it
        else { s.speed = way * Math.abs(along) * (1 - 0.12 * square); const to = Math.atan2(-(along * -m.nz) * way, -(along * m.nx) * way), d = Math.atan2(Math.sin(to - more.course), Math.cos(to - more.course)); more.course += clamp(d, -0.5, 0.5) * 0.55; }     // along it
        if (hit > 0.5 && more.calm <= 0) { tell("bounce", hit); more.jolt = Math.max(more.jolt, Math.min(1, 0.25 + hit * 0.2)); more.calm = 0.35; more.swing += (m.nx * c - m.nz * n) * Math.min(1.2, hit * 0.25); }
      }
      if (!met) break;
    }
    // Wherever a fall may have put him down, it is on this side of the walls.
    if (Math.hypot(s.x - good.x, s.z - good.z) > 0.6 && place.sight(good.x, good.z, s.x, s.z) < 1) { const f = place.free(good.x, good.z); s.x = f.x; s.z = f.z; }
    good.x = s.x; good.z = s.z;
    more.solid?.(dt);
    // Pushing and getting nowhere: after a moment it is eased to the nearest free spot. Nothing is said about it.
    if (Math.abs(drive) > 0.4 && Math.hypot(s.x - seen.x, s.z - seen.z) < 0.3) { if ((more.stuck += dt) > 2.4) { const f = place.free(s.x, s.z); s.x += (f.x - s.x) * ease(5, dt); s.z += (f.z - s.z) * ease(5, dt); } if (more.stuck > 4) more.stuck = 0; } else { more.stuck = 0; seen.x = s.x; seen.z = s.z; }

    for (const p of people) {
      const px = p.x - s.x, pz = p.z - s.z, c = Math.cos(s.heading), n = Math.sin(s.heading), side = c * px - n * pz, fore = -n * px - c * pz;
      if (Math.abs(side) > WIDE + 0.2 || Math.abs(fore) > LONG + 0.15) continue;
      if (more.calm <= 0 && Math.abs(s.speed) > 0.8) knock(-Math.sign(side || 1), Math.abs(s.speed));
      if (more.shy) { const d = -Math.sign(side || 1) * (WIDE + 0.2 - Math.abs(side)) * ease(12, dt); s.x += c * d; s.z -= n * d; }
    }
    const onRail = ground.rail(s.x - 0.25, s.z) || ground.rail(s.x + 0.25, s.z), across = Math.abs(vx);
    if (onRail && !more.rail && across > 0.2) { tell("rail", across); more.jolt = Math.max(more.jolt, 0.32); }
    more.rail = onRail;
    const wet = pools.some(([x, z, w, l]) => Math.hypot((s.x - x) / (w + 0.15), (s.z - z) / (l + 0.2)) < 0.8);
    if (wet && !more.wet && Math.abs(s.speed) > 2) tell("splash", Math.abs(s.speed));
    more.wet = wet;
    const fast = clamp(Math.abs(s.speed) / 8, 0, 1);
    s.bump = clamp(more.jolt + fast * (Math.abs(s.x) < 1.38 && s.z < -4 ? 0.16 : 0.06) * (0.5 + 0.5 * Math.sin((s.x + s.z) * 31)), 0, 1);
    // the wheels take a step in the road a little at a time
    const k = more.time < 0.1 ? 1 : ease(Math.abs(s.speed) > 0.05 ? 20 : 30, dt); settle(-more.sway - more.lift);
    s.y += Math.abs(more.lift) * 0.22 + Math.abs(Math.sin(more.jolt * 9)) * more.jolt * 0.035;
    s.pitch += s.rush * 0.018 + more.jolt * 0.02 * Math.sin(more.time * 40);
    tilt.y += (s.y - tilt.y) * k; tilt.pitch += (s.pitch - tilt.pitch) * k; tilt.roll += (s.roll - tilt.roll) * k; if (Math.abs(tilt.y - s.y) > 0.3) Object.assign(tilt, { y: s.y, pitch: s.pitch, roll: s.roll });
    more.diving += (-190 * more.dive - 15 * more.diving) * dt; more.dive += more.diving * dt;
    s.y = tilt.y + Math.abs(more.dive) * 0.43; s.pitch = tilt.pitch + more.dive; s.roll = tilt.roll;
    s.look += ((more.gaze ?? clamp(s.steer * 0.5, -0.5, 0.5)) - s.look) * ease(6, dt); s.wave += (more.sorry - s.wave) * ease(5, dt);
    void was;
  };
  reset();
  return { s, more, reset, step, knock, settle, go: () => { if (more.mode === "wait") { more.mode = "ride"; tell("go", 1); } } };
};
export type Model = ReturnType<typeof ride>;
