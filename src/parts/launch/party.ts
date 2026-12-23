import type * as T from "three";

import type { Solid } from "../../core/types";
import type { Rider } from "../people";
import type { V } from "./path";
import { LENGTH, S } from "./path";
import { ROWS, SHIFT, STAIR, stairOver, W } from "./plan";
import { CAR } from "./train";
import type { Motion } from "./motion";

type P = [number, number];
const PACE = 1.3, LINE = 28.35, SOUTH = 32.75;
const long = (p: P[]) => p.slice(1).reduce((a, q, i) => a + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
const along = (p: P[], d: number): [number, number, number] => {
  for (let i = 1; i < p.length; i++) { const l = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); if (d < l || i === p.length - 1) { const k = Math.min(1, d / (l || 1)); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k, Math.atan2(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])]; } d -= l; }
  return [0, 0, 0];
};
const soft = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
const mix = (a: V, b: V, k: number, up = 0): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + up * Math.sin(Math.PI * Math.min(1, Math.max(0, k))), a[2] + (b[2] - a[2]) * k];

type Party = { first: number; size: number; state: "away" | "queue" | "in" | "ride" | "out"; t: number; train: number };
export const makeParties = (yard: T.Object3D, cars: T.Matrix4[], low: boolean) => {
  const n = low ? 2 : 6, m = low ? 2 : 5;
  const all: Party[] = [{ first: 0, size: n, state: "queue", t: 40, train: 0 }, { first: n, size: m, state: "ride", t: 0, train: 1 }];
  const row = (p: Party, i: number) => (p.size === 6 ? i : p.size === 5 ? i + (i > 2 ? 1 : 0) : i * 3 + 1), out: Rider[] = Array.from({ length: n + m }, () => null as unknown as Rider), at: Solid[] = [];
  const lane = (r: number, i: number): P[] => [[5.4, 24.1], [8.7, 24.1], [9.9, 24.9], [9.8, 26.2], [ROWS[r] + 1.4 + i * 0.05, 27.6], [ROWS[r], LINE]];
  const seat = (r: number) => ({ car: Math.floor(r / 3), z: CAR.rows[r % 3], x: CAR.seat });
  const sat = (r: number): V => [ROWS[r], CAR.hip - 0.42, 31 + CAR.seat], stand = (x: number, z: number): V => [x, 0.92, z];
  const waits: [number, number, number][] = low ? [] : [[10.2, 22.2, 0.1], [9.5, 21.7, -1.2], [6.1, 22.25, -0.2], [3.2, 21.4, -1.5], [2.4, 22.1, 0.3], [-0.6, 22.25, -0.1], [-3.3, 21.6, -1.6], [-4.2, 22.2, 0.15], [-7.4, 22.1, 0.5], [-10.9, 23.6, 0.9]];
  let last = -1;
  const up: number[] = [];
  const step = (dt: number, motion: Motion, look: boolean) => {
    const ready = motion.ready, now = ready >= 0 ? motion.trains[ready] : null, fresh = ready >= 0 && ready !== last;
    if (fresh) for (const p of all) if (p.state === "ride" && p.train === ready) { p.state = "out"; p.t = 0; }
    last = ready;
    const coming = () => { let [best, at] = [1e9, 0]; motion.trains.forEach((t, i) => { const d = LENGTH + S.stop - t.s; if (!t.still && t.s > 60 && d < best) [best, at] = [d, i]; }); return at; };
    for (const p of all) {
      p.t += dt;
      if (p.state === "ride" && motion.held !== p.train) { const t = motion.trains[p.train]; if (!t.still && t.s > S.door + 2 && t.s < S.two) p.train = coming(); }
      if (p.state === "away" && !all.some((o) => o.state === "queue") && p.t > 1) { p.state = "queue"; p.t = 0; }
      if (p.state === "queue" && now && now.go < 0 && now.wait > (all.some((o) => o.state === "out") ? 4.6 : 2.2) && p.t > 12) { p.state = "in"; p.t = 0; p.train = ready; }
      if (p.state === "in" && p.t > 4.2) p.state = "ride";
      if (p.state === "out" && p.t > 17) { p.state = "away"; p.t = 0; }
    }
    motion.guard = all.some((p) => p.state === "in" || (p.state === "out" && p.t < 5)) || motion.guard;
    if (!look) return out;
    at.length = 0;
    const world = yard.matrixWorld;
    for (const p of all) for (let i = 0; i < p.size; i++) {
      const r = row(p, i), id = p.first + i, q = seat(r), rest = { frame: world, look: 0, back: 0.12 } as Rider;
      out[id] = null as unknown as Rider;
      if (p.state === "away") continue;
      if (p.state === "ride") {
        const f = cars[p.train * 2 + q.car], bar = 0.72, s = motion.trains[p.train].s, bold = (id * 0.618 + 0.1) % 1 < 0.55, want = bold && ((s > S.top + 2 && s < S.top + 60) || (s > S.home - 14 && s < S.home + 16)) ? 1 : 0, g = (up[id] = (up[id] ?? 0) + (want - (up[id] ?? 0)) * (1 - Math.exp(-dt * 5))), sway = Math.sin(p.t * 7 + id * 2) * 0.03 * g, hand = (e: number): V => mix([q.x + e * 0.13, bar + 0.05, q.z - 0.42], [q.x + e * 0.2 + sway, 1.56 + id * 0.008, q.z - 0.16], g);
        out[id] = { frame: f, hip: [q.x, CAR.hip, q.z], feet: [[q.x - 0.1, CAR.floor, q.z - 0.5], [q.x + 0.1, CAR.floor, q.z - 0.5]], yaw: Math.PI, back: 0.14, hands: [hand(-1), hand(1)], nod: -0.05 - 0.2 * g, look: s > S.home - 14 && s < S.home + 16 ? ((id * 0.37) % 1 - 0.5) * 0.5 : 0, fade: 1 };
      } else if (p.state === "queue") {
        const way = lane(r, i), whole = long(way), d = Math.max(0, p.t - i * 0.75) * PACE, [x, z, yaw] = along(way, d), k = soft((d - whole + 0.7) / 0.7);
        if (d <= 0) continue;
        out[id] = { ...rest, walk: d < whole ? 1 : 0, hip: [x, z < 25.2 && x < 9 ? 2.2 * (1 - (x + 9.8) / 18.8) : 0, z], feet: null, yaw: yaw * (1 - k), fade: soft(d / 1.4) };
        const w = W(x, z + SHIFT); if (d > 4) at.push({ x: w[0], z: w[1], r: 0.22 });
      } else {
        const into = p.state === "in", t = p.t - (into ? i * 0.16 : 1 + (p.size - i) * 0.22), side = into ? LINE : SOUTH, edge = into ? 29.55 : 32.4;
        const k = into ? soft((t - 0.9) / 1.25) : soft(t / 1.25), seated = into ? k : 1 - k, hip = mix(stand(ROWS[r], edge), sat(r), seated, 0.1), foot = (e: number, late: number): V => { const j = into ? soft((t - 0.9 - late * 0.35) / 0.8) : 1 - soft((t - late * 0.35) / 0.8), g = into ? [e * 0.1, 0, edge] : [e * 0.1, 0, edge]; return mix([ROWS[r] + g[0], 0, g[2]], [ROWS[r] + 0.5, CAR.floor - 0.42, 31 + CAR.seat + e * 0.1], j, 0.3); };
        if (into && t < 0.9) { const d = Math.min(1, Math.max(0, t / 0.9)); out[id] = { ...rest, walk: t > 0 ? 1 : 0, hip: [ROWS[r], 0, side + (edge - side) * d], feet: null, yaw: 0, fade: 1 }; }
        else if (into || t < 1.25) out[id] = { ...rest, hip, feet: [foot(into ? 1 : -1, into ? 0 : 1), foot(into ? -1 : 1, into ? 1 : 0)], yaw: into ? soft((t - 1.1) / 0.8) * (Math.PI / 2) : (Math.PI / 2) * (1 - soft(t / 0.8)), fade: 1 };
        else {
          const way: P[] = [[ROWS[r], edge], [ROWS[r] - 0.4, SOUTH + 0.25], [STAIR.x1 + 0.9, 34.1], [STAIR.x1 + 0.4, 35.5], [STAIR.x0 + 0.2, 35.5]], d = (t - 1.25) * PACE, [x, z, yaw] = along(way, d), y = stairOver(x);
          if (d > long(way)) continue;
          out[id] = { ...rest, walk: 1, hip: [x, y, z], feet: null, yaw, fade: soft((long(way) - d) / 1) };
        }
      }
    }
    waits.forEach(([x, z, yaw], i) => { out[n + m + i] = { frame: world, look: 0, back: 0.12, hip: [x, 2.2, z], feet: null, yaw, fade: 1 } as Rider; const w = W(x, z + SHIFT); at.push({ x: w[0], z: w[1], r: 0.24 }); });
    return out;
  };
  return { step, all, solids: () => at };
};
