import { BEAM, STATION } from "./plan";

const TOP = 15.6, SIDEWAYS = 2.6, POWER = 0.95, BRAKE = 1.35, STOP = 2.4, SLOW = 0.85, YARD = 6, DWELL = 20;
export const MARK = STATION - 6;
const N = Math.ceil(BEAM.length), wrap = (d: number) => ((d % BEAM.length) + BEAM.length) % BEAM.length;
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const ahead = (from: number, to: number) => wrap(to - from);

const LIMIT = (() => {
  const raw = Array.from({ length: N }, (_, s) => {
    let v = TOP;
    for (const o of [-14, -7, 0]) { const bend = Math.abs(turn(BEAM.yaw(s + o + 3.5) - BEAM.yaw(s + o - 3.5))) / 7; v = Math.min(v, Math.sqrt(SIDEWAYS / Math.max(bend, 1e-4))); }
    return ahead(MARK - 62, s) < 82 ? Math.min(v, YARD) : v;
  });
  for (let n = 0; n < 2 * N; n++) { const i = (2 * N - 1 - n) % N, j = (i + 1) % N; raw[i] = Math.min(raw[i], Math.sqrt(raw[j] ** 2 + 2 * SLOW)); }
  return raw;
})();
export const limitAt = (s: number) => { s = wrap(s); const i = Math.floor(s) % N; return LIMIT[i] + (LIMIT[(i + 1) % N] - LIMIT[i]) * (s % 1); };

export const buildMotion = (calm: boolean) => {
  const now = { s: calm ? MARK : 25, speed: 0, limit: TOP, doors: calm ? 1 : 0, mode: "auto" as "auto" | "driver", lever: 0, power: 0, braking: 0, horn: false, light: true, stopped: true, atMark: calm, hold: calm ? DWELL : 0 };
  let want = calm, emergency = false, push = 0, skip = false, leaving = false;
  const gap = () => { const d = ahead(now.s, MARK); return d > BEAM.length / 2 ? d - BEAM.length : d; };
  const settle = () => { now.stopped = now.speed < 0.01; now.atMark = now.stopped && Math.abs(gap()) < 1; now.limit = limitAt(now.s); };
  if (!calm) now.speed = limitAt(now.s);
  settle();
  return {
    now,
    jump(s: number) { now.s = wrap(s); if (Math.abs(gap()) > 1) { now.doors = 0; want = false; now.hold = 0; } else { now.speed = 0; push = 0; } skip = leaving = false; settle(); },
    setMode(mode: "auto" | "driver") { if (mode === now.mode) return; now.mode = mode; now.lever = 0; skip = leaving = false; emergency = false; if (mode === "auto") now.hold = now.atMark ? Math.max(now.hold, 8) : 0; },
    setLever(v: number) { now.lever = Math.max(-1, Math.min(1, v)); if (now.lever > 0.3 && now.mode === "driver") want = false; },
    setDoors(open: boolean) { if (!open || now.atMark) { want = open; if (now.mode === "auto") now.hold = open ? Math.max(now.hold, DWELL) : Math.min(now.hold, 0.01); } return want; },
    setHorn(on: boolean) { now.horn = on; },
    setLight(on: boolean) { now.light = on; },
    emergency() { emergency = true; },
    step(dt: number) {
      const still = calm && now.mode === "auto";
      if (now.mode === "auto" && now.atMark && !skip) {
        if (now.hold > 0) { leaving = false; want = true; if (now.doors > 0.99 && !still) now.hold = Math.max(0, now.hold - dt); if (now.hold === 0) { want = false; leaving = true; } }
        else if (!leaving && now.doors === 0) now.hold = DWELL;
        else { want = false; leaving = true; }
        if (leaving && now.doors === 0) skip = true;
      }
      now.doors = Math.max(0, Math.min(1, now.doors + (want ? dt : -dt) / 2.1));
      const locked = now.doors > 0 || want || (now.mode === "auto" && (still || (now.atMark && !skip)));
      let a = 0;
      if (emergency) { a = -STOP; if (now.speed <= 0.01) { emergency = false; now.lever = Math.min(0, now.lever); } }
      else if (now.mode === "auto") {
        const d = gap(), brakes = d > -0.5 && d < 60 && !skip ? Math.sqrt(2 * 0.62 * Math.max(0, d - now.speed * 0.16)) + (d > 0.03 ? 0.04 : 0) : 99, goal = Math.min(limitAt(now.s + now.speed * 0.3), brakes);
        a = Math.max(-1.6, Math.min(POWER, (goal - now.speed) * 2.6));
      } else a = now.lever > 0 ? now.lever * POWER * Math.min(1, (TOP + 0.4 - now.speed) / 3) : now.lever * BRAKE;
      if (locked) a = Math.min(a, now.speed > 0 ? -BRAKE : 0);
      push += (a - push) * Math.min(1, dt * (emergency || now.mode === "auto" ? 9 : 3.2));
      const drag = now.mode === "driver" && now.speed > 0 ? 0.035 + 0.0007 * now.speed ** 2 : 0;
      now.speed = Math.max(0, now.speed + (push - drag) * dt);
      const cap = limitAt(now.s);
      if (now.speed > cap) now.speed = Math.max(cap, now.speed - 2.2 * dt);
      if (now.speed < 0.02 && push <= 0) now.speed = 0;
      now.power = Math.max(0, push) / POWER; now.braking = now.speed > 0 ? Math.max(0, -push) / BRAKE : 0;
      now.s = wrap(now.s + now.speed * dt);
      if (now.mode === "auto" && !skip && now.speed < 0.08 && Math.abs(gap()) < 0.04) { now.speed = 0; push = 0; }
      settle();
      if (skip && Math.abs(gap()) > 3) { skip = false; leaving = false; }
    },
  };
};
export type Motion = ReturnType<typeof buildMotion>;
