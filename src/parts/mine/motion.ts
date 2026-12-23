import { HOME, LENGTH, lifting, MARK, point, TRAIN, wrap } from "./plan";

const G = 9.8, ROLL = 0.017, DRAG = 0.0016, CHAIN = 2.6, TOP = 12, CREEP = 2.2, KICK = 2.4, YARD = 40;
export const DWELL = 25;

export const buildMotion = (calm: boolean) => {
  const now = { s: MARK, speed: 0, brake: 0, stopped: true, held: false, hold: DWELL, chain: false, called: false, laps: 0 };
  const a = point(0), b = point(0);
  return {
    now,
    dispatch() { if (now.stopped) { now.called = true; now.held = false; } },
    step(dt: number, waits: boolean) {
      now.chain = false;
      if (now.stopped) {
        if (now.held) return;
        if (!now.called) { if (calm || waits) return; now.hold -= dt; if (now.hold > 0) return; }
        now.stopped = now.called = false; now.hold = DWELL;
      }
      point(now.s, a); point(now.s - TRAIN, b);
      const left = wrap(MARK - now.s), home = left > 1e-6 && left < YARD + 6, away = now.s >= MARK && now.s < HOME + 14;
      let acc = (-G * (a.y - b.y)) / TRAIN - (now.speed > 0 ? G * ROLL + DRAG * now.speed ** 2 : 0) - now.brake * 3.2;
      if (lifting(now.s)) { now.chain = now.speed < CHAIN + 0.05; if (now.speed < CHAIN) acc = Math.max(acc, Math.min(2.2, (CHAIN - now.speed) * 6)); if (now.speed > CHAIN && now.speed < CHAIN + 0.3) acc = Math.max(acc, (CHAIN - now.speed) * 4); }
      else if (home || away) acc = Math.max(acc, Math.min(1.1, (KICK - now.speed) * 3));
      else if (now.speed < CREEP) acc = Math.max(acc, (CREEP - now.speed) * 3);
      if (now.held && now.speed > 0) acc = -2.6;
      now.speed = Math.min(TOP, Math.max(0, now.speed + acc * dt));
      if (home) now.speed = Math.min(now.speed, Math.sqrt(2 * 1.5 * Math.max(0, left)) + 0.05);
      const step = now.speed * dt;
      if (home && step >= left - 0.012) { now.s = MARK; now.speed = 0; now.stopped = true; now.hold = DWELL; now.laps++; return; }
      if (now.held && now.speed < 0.02) { now.speed = 0; now.stopped = true; }
      now.s = wrap(now.s + step);
    },
    left: () => LENGTH - now.s,
  };
};
export type Motion = ReturnType<typeof buildMotion>;
