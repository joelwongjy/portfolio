import { LINE, LONG, MARK, span, wrap } from "./plan";

export const FAST = 12, CRUISE = 7.6, DWELL = 25;
const PULL = 0.55, STOP = 1.5, YARD = 4.2, SIDE = 1.5;
const N = Math.ceil(LONG), turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const LIMIT = (() => {
  const raw = Array.from({ length: N }, (_, s) => {
    let v = FAST;
    for (const o of [-34, -17, 0]) { const bend = Math.abs(turn(LINE.yaw(s + o + 4) - LINE.yaw(s + o - 4))) / 8; v = Math.min(v, Math.sqrt(SIDE / Math.max(bend, 1e-4))); }
    const d = span(MARK, s);
    return d > -55 && d < 40 ? Math.min(v, YARD) : v;
  });
  for (let n = 0; n < 2 * N; n++) { const i = (2 * N - 1 - n) % N; raw[i] = Math.min(raw[i], Math.sqrt(raw[(i + 1) % N] ** 2 + 2 * 0.5)); }
  return raw;
})();
export const limitAt = (s: number) => { s = wrap(s); const i = Math.floor(s) % N; return LIMIT[i] + (LIMIT[(i + 1) % N] - LIMIT[i]) * (s % 1); };

export const buildMotion = (calm: boolean) => {
  const now = { s: MARK, speed: 0, mode: "auto" as "auto" | "driver", regulator: 0, brake: 0, power: 0, hold: DWELL, stopped: true, atMark: true, steam: 0.82, turned: 0 };
  let push = 0, gone = false;
  const settle = () => { now.stopped = now.speed < 0.01; now.atMark = now.stopped && Math.abs(span(now.s, MARK)) < 0.6; };
  return {
    now,
    jump(s: number, speed = 0) { now.s = wrap(s); now.speed = speed; push = 0; gone = false; now.hold = DWELL; settle(); },
    setMode(mode: "auto" | "driver") { if (mode === now.mode) return; now.mode = mode; now.regulator = now.brake = 0; now.hold = now.atMark ? 12 : 0; gone = false; },
    step(dt: number) {
      const auto = now.mode === "auto", left = span(now.s, MARK);
      let a = 0;
      if (auto) {
        if (now.atMark && !gone) { if (!calm) now.hold -= dt; if (now.hold <= 0) gone = true; else { now.speed = 0; push = 0; now.power = 0; settle(); return; } }
        const near = !gone && left > -0.5 && left < 90 ? Math.sqrt(2 * 0.42 * Math.max(0, left - now.speed * 0.2)) + (left > 0.03 ? 0.05 : 0) : 99, goal = Math.min(CRUISE, limitAt(now.s + now.speed * 0.4), near);
        a = Math.max(-0.95, Math.min(PULL, (goal - now.speed) * 2));
      } else {
        a = now.regulator * PULL * Math.min(1, (FAST + 0.4 - now.speed) / 3) - now.brake * STOP - (now.speed > 0 ? 0.03 + 0.0006 * now.speed ** 2 : 0);
      }
      push += (a - push) * Math.min(1, dt * (auto ? 6 : 2.6));
      now.speed = Math.max(0, now.speed + push * dt);
      const cap = !auto && now.regulator < 0.05 && left > 0 && left < 16 ? Math.min(limitAt(now.s), Math.sqrt(0.9 * left) + 0.04) : limitAt(now.s);
      if (now.speed > cap) now.speed = Math.max(cap, now.speed - 1.6 * dt);
      if (now.speed < 0.03 && push <= 0) now.speed = 0;
      now.power = Math.max(0, push) / PULL;
      now.steam += (0.86 - now.power * 0.12 - now.steam) * dt * 0.08;
      now.s = wrap(now.s + now.speed * dt);
      now.turned += now.speed * dt;
      if ((auto ? !gone : now.regulator < 0.05) && now.speed < 0.1 && Math.abs(span(now.s, MARK)) < 0.05) { now.speed = 0; push = 0; now.hold = DWELL; }
      if (gone && Math.abs(span(now.s, MARK)) > 4) { gone = false; now.hold = DWELL; }
      settle();
    },
  };
};
export type Motion = ReturnType<typeof buildMotion>;
