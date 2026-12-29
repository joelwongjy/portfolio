import type { Matrix4 } from "three";

import { FISTS, HOLD } from "./grasp";
import type { Fist } from "./grasp";
import type { Range } from "./herd";
import type { Cast, Clip, Pose, Reach } from "./rig";

export type P3 = [number, number, number];
export type Seat = { hip: P3; back: number; feet: [P3, P3] };
export type Grip = { at: P3; bar?: P3; fwd?: P3; aim?: number; cock?: number; fist: Fist; lap?: boolean };
export type Hero = {
  tip: Matrix4 | null; spill: { t: number; long: number } | null; on: boolean; x: number; y: number; z: number; yaw: number; pace: number; seat: Seat | null; hands: [Grip | null, Grip | null]; bare: number; fists: [number, number]; look: number; nod: number; spin: number; jostle: number; low: number; rush: number; still: number; steps: number; hold: Hold | null; wave: number; bite: number; aim: number; stow: boolean; ground: ((x: number, z: number) => number) | null; firm: boolean; tread: ((x: number, z: number) => number) | null;
};
export type Hold = "popcorn" | "cone" | "cup" | "phone" | "balloon";
export const SIZE = 0.99;
export const WHO = "m001";
export const LOOK = { top: "#4d6f86", kind: 4, low: "#8f7d62", hem: 0.54, shoe: "#c9c6c0", hair: "#1d1713", hat: "#2c3a50", skin: [0.92, 0.9, 0.9] as P3 };

const wrap1 = (v: number) => v - Math.round(v);

export const makeHero = (cast: Cast, clips: Record<string, Clip>, falls: { walk: number[]; run: number[]; rest: number }) => {
  const state: Hero = { tip: null, spill: null, on: false, x: 0, y: 0, z: 0, yaw: 0, pace: 0, seat: null, hands: [null, null], bare: 0, fists: [0, 0], look: 0, nod: 0, spin: 0, jostle: 0, low: 0, rush: 0, still: 0, steps: 0, hold: null, wave: 0, bite: 0, aim: 0, stow: false, ground: null, firm: false, tread: null };
  const now = { phase: 0, idle: 0, go: 0, run: 0, look: 0, nod: 0, lean: 0, roll: 0, held: 0, chew: -1, wave: 0, since: 0, glance: 0, glances: 0, tip: 0, t: 0, w: [0, 0], at: [[0, 0, 0], [0, 0, 0]] as number[][], bar: [[1, 0, 0], [-1, 0, 0]] as number[][], fwd: [[0, 0, 1], [0, 0, 1]] as number[][], turn: [0, 0], cock: [0.3, 0.3], aim: [0, 0], grip: [HOLD.grip, HOLD.grip] as number[][] };
  const tall = (cast.rest[1] / 0.92) * SIZE, walk = clips.walkM2, run = clips.runF, idle = clips.idleM1;
  const pose = (p: Pose, reach: Reach[], dt: number) => {
    const s = state, ease = (k: number) => 1 - Math.exp(-dt * k);
    const jog = Math.min(1, Math.max(0, (s.pace - 1.75) / 0.9)), go = Math.min(1, s.pace / 0.75);
    const slow = (k: number, to: number, by: number) => k + (to - k) * ease(by);
    now.t += dt;
    now.go = slow(now.go, go, 8);
    now.run = slow(now.run, jog, 5);
    if (s.still > 2.6 && !s.seat && !s.hold && now.t > now.glance) {
      now.glance = now.t + 1.6 + ((now.t * 7.31) % 1) * 3.4;
      now.glances = Math.sin(now.t * 12.9) * 0.62;
      now.tip = Math.sin(now.t * 5.3) * 0.09;
    }
    const lazy = s.still > 2.6 && !s.hold && !s.seat;
    now.look = slow(now.look, lazy ? now.glances + s.look * 0.3 : s.look, lazy ? 2.4 : 5);
    now.nod = slow(now.nod, s.nod + (lazy ? now.tip : 0) + (s.hold === "phone" && !s.aim ? 0.2 : 0), 5);
    now.lean = slow(now.lean, Math.min(1, s.pace / 3) * 0.07 + Math.max(0, s.pace - 3) * 0.045 + Math.max(-0.05, Math.min(0.08, s.rush * 0.075)) - s.jostle * 0.09, 7);
    s.jostle = Math.max(0, s.jostle - dt * 3.2);
    now.roll = slow(now.roll, Math.max(-0.13, Math.min(0.13, -s.spin * Math.min(3, s.pace) * 0.014)), 6);
    now.held = slow(now.held, s.hold && s.hold !== "balloon" && !(s.seat && s.stow) ? 1 : 0, 6);
    if (s.wave > 0 && now.wave < 0.05) now.since = 0;
    now.since += dt;
    now.wave = slow(now.wave, s.wave > 0 ? 1 : 0, 8);
    s.wave = Math.max(0, s.wave - dt);
    const span = (walk.stride * (1 - now.run) + run.stride * now.run) * tall, was = now.phase;
    now.phase = (now.phase + (s.pace * dt) / (span * Math.max(0.5, now.go))) % 1;
    if (s.pace > 0.35 && !s.seat) for (const i of [0, 1]) {
      const at = falls.walk[i] + wrap1(falls.run[i] - falls.walk[i]) * now.run, k = wrap1(now.phase - at), before = wrap1(was - at);
      if (before < 0 && k >= 0 && k - before < 0.5) s.steps++;
    }
    now.idle += dt / idle.time;
    const rest = 1 - now.go, shift = Math.sin(now.t * 0.42) * Math.min(1, s.still / 3) * rest;
    Object.assign(p, {
      cast, x: s.x, y: s.y, z: s.z, yaw: s.yaw, size: SIZE, look: now.look, nod: now.nod, lean: now.lean, slump: s.seat ? 0 : 0.04, tilt: s.seat ? 0 : Math.sin(now.phase * Math.PI * 2) * 0.03 * now.go + now.roll + shift * 0.035 + s.jostle * 0.1, up: 0, seat: null, perch: null, kerb: 0, bob: 0, arms: null, armsMix: 0, armsSide: 0,
      ground: s.seat ? null : s.ground, tread: s.seat ? null : s.tread, sink: s.seat ? 0 : 0.36 * s.low,
    });
    if (s.seat) {
      Object.assign(p, { a: idle, pa: now.idle, b: null, pb: 0, mix: 0, c: null, lean: 0, perch: s.seat });
    } else Object.assign(p, { a: idle, pa: now.idle, b: walk, pb: now.phase, mix: now.go, c: run, pc: now.phase, more: now.run * now.go });
    if (!s.seat) p.lean += 0.42 * s.low;
    const [fx, fz] = [Math.sin(s.yaw), Math.cos(s.yaw)], place = (side: number, up: number, out: number): P3 => [s.x + fx * out - fz * side, s.y + up, s.z + fz * out + fx * side];
    const eats = s.hold === "popcorn" || s.hold === "cone" || s.hold === "cup";
    if (s.bite > 0 && now.chew < 0) { now.chew = 0; s.bite = 0; }
    if (now.chew >= 0 && (now.chew += dt / clips.drinkM.time) >= 1) now.chew = -1;
    const using: Clip | null = s.hold === "phone" ? (s.aim ? clips.photoM : clips.textM) : eats || now.held > 0.02 ? clips.drinkM : null;
    if (now.held > 0.02 && using && now.wave < 0.02) Object.assign(p, { arms: using, pArms: s.hold === "phone" ? now.idle * 0.7 : falls.rest + Math.max(0, now.chew), armsMix: now.held, armsSide: s.hold === "phone" && s.aim ? 0 : -1 });
    const hail: Grip | null = s.wave > 0.12 && !s.seat ? { at: place(0.47 + Math.sin(now.since * 9.4) * 0.085, 1.7 - Math.abs(Math.sin(now.since * 9.4)) * 0.015, 0.16), fist: "open" } : null;
    const wants: (Grip | null)[] = [s.hands[0], hail ? hail : s.hold === "balloon" && !s.seat ? { at: place(0.24, 1.12 + Math.sin(now.phase * Math.PI * 2) * 0.015, 0.2), fist: "grip" } : s.hold && s.seat ? null : s.hands[1]];
    const [cy, sy] = [fz, fx], near = (v: number[]) => [v[0] * cy - v[2] * sy, v[1], v[0] * sy + v[2] * cy], out = (v: number[]) => [v[0] * cy + v[2] * sy, v[1], -v[0] * sy + v[2] * cy];
    reach.forEach((r, i) => {
      const g = wants[i], cold = now.w[i] < 0.02, blend = (was: number[], to: number[], k: number) => (cold ? to : was.map((v, j) => v + (to[j] - v) * k));
      let off = 0;
      if (g) {
        const at = near([g.at[0] - s.x, g.at[1] - s.y, g.at[2] - s.z]);
        now.at[i] = blend(now.at[i], at, ease(14));
        off = Math.hypot(...now.at[i].map((v, k) => v - at[k]));
        if (g.bar) now.bar[i] = blend(now.bar[i], near(g.bar), ease(12));
        now.fwd[i] = blend(now.fwd[i], g.fwd ? near(g.fwd) : [0, 0, 1], ease(12));
        now.grip[i] = blend(now.grip[i], HOLD[g.fist], ease(14));
        now.cock[i] += ((g.cock ?? 0.3) - now.cock[i]) * ease(12);
        now.aim[i] += ((g.fwd ? g.aim ?? 0.4 : 0) - now.aim[i]) * ease(12);
        now.turn[i] = cold ? (g.bar ? 1 : 0) : now.turn[i] + ((g.bar ? 1 : 0) - now.turn[i]) * ease(10);
      }
      now.w[i] += ((g ? 1 : 0) - now.w[i]) * ease(9);
      if (g && now.w[i] > 0.995) now.w[i] = 1;
      const [x, y, z] = out(now.at[i]), full = i === 1 && s.hold && !(s.seat && s.stow);
      Object.assign(r, { x: x + s.x, y: y + s.y, z: z + s.z, w: now.w[i], turn: now.turn[i], bar: out(now.bar[i]), fwd: out(now.fwd[i]), aim: now.aim[i], cock: now.cock[i], hold: now.grip[i] });
      const fist: Fist = !g || now.w[i] < 0.5 ? (full ? "half" : "open") : g.fist === "open" ? "open" : off > 0.09 || now.w[i] < 0.86 ? "half" : g.fist;
      s.fists[i] = FISTS.indexOf(fist);
    });
  };
  return { state, pose };
};
export type Lods = Range[];
