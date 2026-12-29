import type { Ctx } from "../../core/types";
import { at, EDGES } from "./net";
import type { Edge, Ground } from "./net";
import type { Clip } from "./rig";

export type Fall = { kind: "down" | "trip" | "jolt"; spin: number; t: number; long: number; vx: number; vz: number; fromX: number; fromZ: number };
/** a recorded start, stop or turn that carries them along: t from 0 to 1, how far and how much round it goes for these legs, how much of it shows */
export type Move = { clip: Clip; t: number; rate: number; far: number; size: number; warp: number; add: number; w: number; out: boolean; x: number; z: number; yaw: number; ends: "walk" | "stand" };
export type Agent = {
  x: number; z: number; yaw: number; vx: number; vz: number; r: number; pace: number; group: Group; lat: number; back: number; order: number;
  hx: number; hz: number; hyaw: number; dx: number; dz: number; alert: number; fixed: boolean; rig: boolean; speed: number; far: number; aside?: { x: number; z: number; t: number; e: number; w: number }; flee?: { x: number; z: number; t: number; fromX: number; fromZ: number }; fall?: Fall; hurt?: number; errand?: { x: number; z: number; fx: number; fz: number; pace: number }; soft?: boolean; frail?: boolean; dull?: boolean;
  move?: Move; halt?: "stop" | "held" | "ready" | "go"; late?: number; able?: boolean; round?: number; facing?: boolean;     // round: how fast they are turning
};
export type Group = {
  kind: "walk" | "stand" | "sit" | "staff"; agents: Agent[]; pace: number; seed: number; wide: number; rig: boolean;
  x: number; z: number; hx: number; hz: number; edge: Edge; s: number; dir: number; off: number; lane: number; side: number; file: number; still: boolean;
  spot: Spot | null; fade: number; leaving: boolean; parked: boolean; wait: number; rest?: number; ride?: boolean;
};
export type Spot = { kind: "chat" | "photo" | "look" | "lean" | "alone" | "bench" | "kerb" | "staff" | "table" | "ledge" | "queue"; x: number; z: number; yaw: number; n: number; taken: Group | null; high?: number; chairs?: { x: number; z: number; yaw: number; top?: number }[] };

const TIMES = [0.25, 0.55, 0.9, 1.4, 2, 2.8, 3.8];
const TURNS = [0, 0.26, -0.26, 0.55, -0.55, 0.95, -0.95, 1.45, -1.45, 2.1, -2.1, Math.PI];
let HARD = 1.42;
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const clamp = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));

export function walking(ctx: Ctx, ground: Ground, groups: Group[], rand: () => number, moved: () => void) {
  const everyone = groups.flatMap((g) => g.agents);
  const agents: Agent[] = [], extras: Agent[] = [];
  const sx = new Float32Array(TIMES.length);
  const sz = new Float32Array(TIMES.length);
  const me = { x: ctx.ride.x, z: ctx.ride.z, h: ctx.ride.heading, spin: 0, horn: 0, v: 0, fx: 0, fz: -1, foot: false };
  let tick = 0;
  const near: Agent[] = [];

  const rapid = () => me.v > 3.2;
  const room = (x: number, z: number, a: Agent) => {
    if ((a.soft || a.frail) && rapid()) return 0.5;
    const [ox, oz] = [x - me.x, z - me.z];
    const d = Math.hypot(ox, oz) || 1;
    if (me.foot) return HARD;
    return HARD + 0.62 * smooth(0.25, 0.7, (ox * me.fx + oz * me.fz) / d);
  };

  const barred = (a: Agent, x: number, z: number) => {
    if ((a.soft || a.frail) && rapid()) return false;
    const d = Math.hypot(x - me.x, z - me.z);
    return d < HARD + a.r - 0.3 && d < Math.hypot(a.x - me.x, a.z - me.z);
  };

  const steer = (a: Agent, px: number, pz: number) => {
    const far = Math.hypot(a.x - me.x, a.z - me.z);
    const watch = !(a.dull && rapid()) && far < 6.8 + Math.abs(me.v) * 1.6 + (me.horn > 0 ? 3 : 0);
    const tight = a.group.kind === "walk" && a.group.edge.narrow;
    const extra = a.r - 0.3;
    const want = Math.hypot(px, pz);
    near.length = 0;
    for (const b of agents) if (b !== a && Math.abs(b.z - a.z) < 3.6 && Math.abs(b.x - a.x) < 3.6) near.push(b);
    let best = Infinity;
    let [bx, bz] = [0, 0];
    let danger = 0;
    const base = want > 0.12 ? Math.atan2(px, pz) : Math.atan2(a.x - me.x || 0.01, a.z - me.z);
    const pace = Math.max(want, a.rig ? 0.7 : a.pace);
    for (let c = -1; c < TURNS.length * 3; c++) {
      const s = c < 0 ? 0 : c % 3 === 0 ? pace : c % 3 === 1 ? pace * 0.55 : watch ? Math.max(Math.abs(me.v) > 2.6 ? 3 : 1.55, pace * 1.35) : -1;
      if (s < 0 || (a.rig && s > 1.2)) continue;
      const h = base + (c < 0 ? 0 : TURNS[Math.floor(c / 3)]);
      const [vx, vz] = [Math.sin(h) * s, Math.cos(h) * s];
      let cost = Math.hypot(vx - px, vz - pz) * 1.1 + Math.hypot(vx - a.vx, vz - a.vz) * 0.35;
      if (s > pace) cost += 0.35;
      if (watch) {
        let risk = 0;
        for (let i = 0; i < TIMES.length; i++) {
          const t = TIMES[i];
          const [x, z] = [a.x + vx * t, a.z + vz * t];
          const [ox, oz] = [x - sx[i], z - sz[i]];
          const d = Math.hypot(ox, oz) || 1;
          const ahead = (ox * me.fx + oz * me.fz) / d;
          const gap = d - HARD - 0.7 * smooth(0.2, 0.7, ahead) - extra - (tight ? 0.12 : 0.45);
          if (gap < 0) risk = Math.max(risk, -gap * (1.25 - t / 5));
        }
        const [ox, oz] = [a.x + vx * 1.6 - me.x, a.z + vz * 1.6 - me.z];
        const ahead = ox * me.fx + oz * me.fz;
        const side = Math.abs(ox * me.fz - oz * me.fx);
        const reach = me.horn > 0 ? 9.5 : 5.2;
        if (ahead > 0 && ahead < reach && side < 1.7 + extra) cost += (1 - ahead / reach) * (1.7 + extra - side) * (me.horn > 0 ? 6 : 1.7);
        cost += risk * 16;
        if (c < 0) danger = risk;
      }
      for (const b of near) {
        const [ox, oz] = [b.x - a.x, b.z - a.z];
        const [wx, wz] = [vx - b.vx, vz - b.vz];
        const w2 = wx * wx + wz * wz;
        const t = w2 < 1e-4 ? 0 : Math.min(3, Math.max(0, (ox * wx + oz * wz) / w2));
        const d = Math.hypot(ox - wx * t, oz - wz * t);
        const kin = b.group === a.group;
        const need = kin ? 0.5 * (a.r + b.r) + 0.12 : a.r + b.r + (tight ? 0.12 : 0.32);
        if (d < need) cost += ((need - d) / need) * (1 - t / 4) * (kin ? 1.6 : 5);
      }
      if (s > 0) {
        const d1 = ground.depth(a.x + vx * 0.5, a.z + vz * 0.5, a.r * 0.85);
        const d2 = ground.depth(a.x + vx * 1.2, a.z + vz * 1.2, a.r * 0.85);
        if (d1 > 0) cost += 5 + d1 * 14;
        if (d2 > 0) cost += 1.4 + d2 * 3;
      }
      if (cost < best) {
        best = cost;
        bx = vx;
        bz = vz;
      }
    }
    a.dx = bx;
    a.dz = bz;
    if (danger > 0.02) a.alert = 2.4;
  };

  const onto = (g: Group, e: Edge, dir: number, s: number) => {
    g.edge = e;
    g.dir = dir;
    g.s = s;
  };
  const inside = () => Math.abs(me.x) < 3.5 && me.z < -210 && me.z > -264;
  const turn = (g: Group) => {
    const node = g.dir > 0 ? g.edge.b : g.edge.a;
    const list = EDGES.flatMap((e) => (e.a === node ? [{ e, dir: 1 }] : e.b === node ? [{ e, dir: -1 }] : [])).filter(({ e }) => e !== g.edge && !(e.narrow && inside() && (g.rig || g.agents.length > 2)));
    if (!list.length) return onto(g, g.edge, -g.dir, g.dir > 0 ? g.edge.long : 0);
    const total = list.reduce((n, l) => n + l.e.busy, 0);
    let r = rand() * total;
    const pick = list.find((l) => (r -= l.e.busy) <= 0) ?? list[0];
    const [px, pz] = [g.x, g.z];
    onto(g, pick.e, pick.dir, pick.dir > 0 ? 0 : pick.e.long);
    const q = at(g.edge, g.s);
    g.off = clamp((px - q.x) * -q.tz + (pz - q.z) * q.tx, -q.w, q.w);
    if (Math.sign(g.lane) !== Math.sign(g.off)) g.lane = -g.lane;
    g.side = 0;
  };

  /** Turning has a beginning and an end. */
  const face = (a: Agent, to: number, most: number, quick: number, dt: number) => {
    const d = wrap(to - a.yaw), want = clamp(d * 5, -most, most), was = a.round ?? 0;
    a.round = was + clamp(want - was, -quick * dt, quick * dt);
    const by = a.round * dt; a.yaw = wrap(a.yaw + (Math.sign(by) === Math.sign(d) && Math.abs(by) > Math.abs(d) ? d : by));
  };
  /** Along with a recorded step: it says how far they get and how far round. */
  const march = (a: Agent, m: Move, dt: number) => {
    m.t = Math.min(1, m.t + (dt * m.rate) / m.clip.time);
    const go = m.clip.go!, n = go.length / 3 - 1, u = m.t * n, f = Math.min(n - 1, Math.floor(u)), k = u - f, at = (j: number) => go[f * 3 + j] * (1 - k) + go[f * 3 + 3 + j] * k, [x, z, y] = [at(0), at(1), at(2)], turn = m.warp ? y * m.warp : m.add * smooth(0, 0.9, m.t);
    const base = a.yaw - m.yaw, way = base + turn - (m.warp ? y : 0), [dx, dz, s, c] = [(x - m.x) * m.far * m.size, (z - m.z) * m.far * m.size, Math.sin(way), Math.cos(way)], [gx, gz] = [dx * c + dz * s, dz * c - dx * s];
    Object.assign(m, { x, z, yaw: turn }); a.yaw = wrap(base + turn); a.round = 0;
    a.vx = a.dx = gx / Math.max(dt, 1e-3); a.vz = a.dz = gz / Math.max(dt, 1e-3); a.speed = Math.hypot(a.vx, a.vz);
    const [nx, nz] = [a.x + gx, a.z + gz]; if (barred(a, nx, nz) || (ground.depth(nx, nz, a.r * 0.7) > 0 && ground.depth(a.x, a.z, a.r * 0.7) <= 0)) { m.out = true; return; }
    a.x = nx; a.z = nz;
  };
  /** Now and then a party stops to look about, and goes on, or back the way it came. */
  const pause = (g: Group, dt: number, wide: number) => {
    if (g.wait > 0) {
      const most = g.agents.some((a) => a.flee || a.errand || a.aside || a.fall); if ((g.wait -= dt) > 0 && !most) return true;
      g.wait = 0; g.rest = 16 + rand() * 50;
      if (rand() < 0.2 && !g.rig && !most) { g.dir = -g.dir; g.hx = -g.hx; g.hz = -g.hz; g.lane = -g.lane; for (const a of g.agents) a.lat = -a.lat; const q = at(g.edge, g.s); g.x = g.agents.reduce((n, a) => n + a.x, 0) / g.agents.length; g.z = g.agents.reduce((n, a) => n + a.z, 0) / g.agents.length; g.off = clamp((g.x - q.x) * -q.tz + (g.z - q.z) * q.tx, -q.w, q.w); }
      return false;
    }
    g.rest = (g.rest ?? rand() * 45) - dt;
    if (g.rest > 0 || g.edge.narrow || wide < 2.4 || g.side || g.fade < 1 || Math.hypot(g.x - me.x, g.z - me.z) < 2.6 || g.agents.some((a) => a.alert > 0 || a.flee || a.fall || a.hurt || a.halt || Math.hypot(a.hx - a.x, a.hz - a.z) > 0.9)) return false;
    g.wait = 5 + rand() * 7; for (const a of g.agents) { a.halt = "stop"; a.facing = false; }
    return true;
  };
  /** where somebody who has stopped turns: half towards the others, or off to one side */
  const toward = (g: Group, a: Agent) => {
    const along = Math.atan2(g.hx, g.hz); if (g.rig) return a.yaw; if (g.agents.length < 2) return along + Math.sin(g.seed * 7) * 0.9;
    let [x, z] = [0, 0]; for (const b of g.agents) { x += b.x / g.agents.length; z += b.z / g.agents.length; }
    return along + clamp(wrap(Math.atan2(x + g.hx * 0.5 - a.x, z + g.hz * 0.5 - a.z) - along), -1.15, 1.15);
  };

  const lead = (g: Group, dt: number) => {
    let lag = 0;
    for (const a of g.agents) lag = Math.max(lag, Math.hypot(a.hx - a.x, a.hz - a.z));
    g.still = ctx.calm;
    let q = at(g.edge, g.s);
    if (pause(g, dt, q.w)) return;
    const gx = q.x - q.tz * g.off;
    const gz = q.z + q.tx * g.off;
    const slip = Math.hypot(gx - g.x, gz - g.z);
    const pace = g.still ? 0 : g.pace * clamp(2 - lag, 0, 1);
    if (slip < 1.2) g.s += g.dir * pace * dt;
    if (g.s < 0 || g.s > g.edge.long) turn(g);
    q = at(g.edge, g.s);
    const [hx, hz] = [q.tx * g.dir, q.tz * g.dir];
    const now = Math.atan2(g.hx, g.hz);
    const bend = clamp(wrap(Math.atan2(hx, hz) - now), -1.3 * dt, 1.3 * dt);
    g.hx = Math.sin(now + bend);
    g.hz = Math.cos(now + bend);
    const far = Math.hypot(g.x - me.x, g.z - me.z);
    const single = g.edge.narrow && far < 18 ? 1 : g.edge.narrow && q.w < 2 ? 0.8 : g.edge.narrow ? 0.45 : 0;
    g.file += clamp(single - g.file, -0.7 * dt, 0.7 * dt);
    const half = (g.wide / 2) * (1 - g.file) + 0.32 * g.file;
    const [lo, hi] = [-q.w + half + (g.edge.narrow ? 0.02 : 0.3), q.w - half - (g.edge.narrow ? 0.02 : 0.3)];
    let to = clamp(g.lane * q.w + Math.sin(g.s * 0.11 + g.seed) * 0.45 * Math.min(1, q.w / 5), lo, hi);
    const [mx, mz] = [me.x - g.x, me.z - g.z];
    const along = mx * g.hx + mz * g.hz;
    if (along > (g.edge.narrow ? -7 : -1.5) && along < 13 + Math.abs(me.v) * 2) {
      const mine = (me.x - q.x) * -q.tz + (me.z - q.z) * q.tx;
      const clear = g.edge.narrow ? 1.6 + (g.rig ? 0.3 : 0) : 2.35 + g.wide / 2;
      if (Math.abs(to - mine) < clear) {
        if (!g.side) {
          const [right, left] = [hi - mine, mine - lo];
          g.side = right < clear && left > right ? -1 : left < clear && right > left ? 1 : g.off < mine ? -1 : 1;
        }
        to = clamp(mine + g.side * clear, lo, hi);
      }
    } else g.side = 0;
    g.off += clamp(to - g.off, -0.75 * dt, 0.75 * dt);
    const [ax, az] = [q.x - q.tz * g.off - g.x, q.z + q.tx * g.off - g.z];
    const l = Math.hypot(ax, az);
    const go = Math.min(l, (g.pace + 0.8) * dt);
    if (l > 1e-5) {
      g.x += (ax / l) * go;
      g.z += (az / l) * go;
    }
  };

  const home = (a: Agent) => {
    const g = a.group;
    const lat = a.lat * (1 - g.file);
    const back = a.back * (1 - g.file) + a.order * 0.85 * g.file;
    a.hx = g.x - g.hz * lat - g.hx * back;
    a.hz = g.z + g.hx * lat - g.hz * back;
  };

  let lone = false;
  return {
    agents, extras, everyone, me, home, rapid,
    scare(x: number, z: number, r: number) {
      for (const a of agents) {
        const d = Math.hypot(a.x - x, a.z - z);
        if (a.fixed || a.rig || a.fall || d > r * 1.8) continue;
        const near = d < r, h = Math.atan2(a.x - x, a.z - z) + (rand() - 0.5) * 0.7;
        a.alert = 3;
        a.flee = { x: Math.sin(h) * (near ? 2.7 : 0), z: Math.cos(h) * (near ? 2.7 : 0), t: (near ? 0.55 + rand() * 0.5 : 0) + 2.4 + rand() * 1.6, fromX: x, fromZ: z };
      }
    },
    shoo(x: number, z: number, fx: number, fz: number, long: number, wide: number) {
      for (const a of agents) {
        if (a.fixed || a.rig || a.fall || a.dull || a.alert > 2.2) continue;
        const [dx, dz] = [a.x - x, a.z - z], along = dx * fx + dz * fz, off = dx * fz - dz * fx;
        if (along < 0.4 || along > long || Math.abs(off) > wide) continue;
        const side = off >= 0 ? 1 : -1, h = Math.atan2(fz * side + fx * 0.35, -fx * side + fz * 0.35) + (rand() - 0.5) * 0.4;
        a.alert = 3;
        a.flee = { x: Math.sin(h) * 2.9, z: Math.cos(h) * 2.9, t: 0.5 + rand() * 0.35 + 1.6 + rand(), fromX: x, fromZ: z };
      }
    },
    update(dt: number) {
      const alone = (ctx.parts.drive?.alone as (() => typeof ctx.ride | null) | undefined)?.() ?? null, r = alone ?? ctx.ride, same = Boolean(alone) === lone;
      lone = Boolean(alone);
      me.foot = Boolean(alone && "foot" in alone);
      HARD = me.foot ? 0.5 : alone && "wide" in alone ? 2.1 : 1.42;
      const turned = wrap(r.heading - me.h);
      me.spin += (clamp(turned / Math.max(dt, 1e-3), -1.5, 1.5) - me.spin) * Math.min(1, dt * 5);
      const went = (r.x - me.x) * -Math.sin(r.heading) + (r.z - me.z) * -Math.cos(r.heading);
      const leap = Math.hypot(r.x - me.x, r.z - me.z);
      me.v = leap > 1 ? 0 : me.v + (went / Math.max(dt, 1e-3) - me.v) * Math.min(1, dt * 8);
      me.x = r.x;
      me.z = r.z;
      me.h = r.heading;
      me.fx = -Math.sin(me.h);
      me.fz = -Math.cos(me.h);
      me.horn = r.horn > 0 ? 2.5 : me.horn - dt;
      if (leap > 1 && same && !alone) moved();
      const v = Math.abs(me.v) < 0.08 ? 0 : me.v;
      for (let i = 0; i < TIMES.length; i++) {
        const t = TIMES[i];
        const h = me.h + me.spin * Math.min(t, 1.2) * 0.5;
        sx[i] = me.x - Math.sin(h) * v * t;
        sz[i] = me.z - Math.cos(h) * v * t;
      }
      tick++;
      agents.length = 0;
      for (const g of groups) {
        if (g.parked) continue;
        if (g.kind === "walk") lead(g, dt);
        for (const a of g.agents) agents.push(a);
      }
      agents.push(...extras);
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        const g = a.group;
        a.far = Math.hypot(a.x - me.x, a.z - me.z);
        if (a.fixed) {
          if (a.fall && (a.fall.t += dt) > a.fall.long) a.fall = undefined;
          continue;
        }
        a.alert = Math.max(0, a.alert - dt);
        if (a.hurt) a.hurt = Math.max(0, a.hurt - dt);
        if (a.fall) {
          a.move = a.halt = undefined; a.round = 0;
          const f = a.fall, slow = Math.exp(-dt * (f.t < 0.42 ? 1.2 : 6));
          f.t += dt;
          f.vx *= slow;
          f.vz *= slow;
          const [nx, nz] = [a.x + f.vx * dt, a.z + f.vz * dt];
          if (ground.depth(nx, nz, 0.24) <= 0) [a.x, a.z] = [nx, nz];
          else f.vx = f.vz = 0;
          a.vx = a.vz = a.dx = a.dz = a.speed = 0;
          if (f.spin) a.yaw = wrap(a.yaw + f.spin * dt * Math.exp(-f.t * 2.6));
          if (f.t > f.long) {
            a.flee = { x: 0, z: 0, t: 2.4, fromX: f.fromX, fromZ: f.fromZ };
            a.fall = undefined;
            if (f.kind === "down") a.hurt = 26;
          }
          continue;
        }
        if (a.move && !a.move.out) {
          if (a.alert > 0 || a.flee || a.aside || a.errand) a.move.out = true;
          else { if (g.kind === "walk") home(a); march(a, a.move, dt); continue; }
        }
        if (a.halt && g.wait <= 0 && a.halt !== "go") { if (a.halt === "held") { a.halt = "ready"; a.late = rand() * 0.35 + a.order * 0.22; } else if (a.halt === "stop") a.halt = undefined; else if ((a.late = (a.late ?? 0) - dt) <= 0) a.halt = "go"; }
        let [px, pz] = [0, 0];
        if (g.kind === "walk") home(a);
        const [ex, ez] = [a.hx - a.x, a.hz - a.z];
        const e = Math.hypot(ex, ez);
        if (g.kind === "walk") {
          const pull = Math.min(0.75, e * 0.9) / (e || 1);
          const on = g.still ? 0 : g.pace * clamp(1.3 + (ex * g.hx + ez * g.hz) / 1.5, 0, 1);
          px = ex * pull + g.hx * on;
          pz = ez * pull + g.hz * on;
          if (g.still && e < 0.3) px = pz = 0;
          if (a.halt) [px, pz] = a.halt === "stop" ? [g.hx * g.pace, g.hz * g.pace] : [0, 0];
        } else if (e > (Math.hypot(a.vx, a.vz) > 0.2 ? 0.08 : 0.3) && (a.alert <= 0 || e > 3)) {
          const s = Math.min(0.85, e * 1.4) / e;
          px = ex * s;
          pz = ez * s;
        }
        if (a.aside) {
          [px, pz] = [a.aside.x, a.aside.z];
          if ((a.aside.t -= dt) <= 0) a.aside = undefined;
        }
        if (a.flee) {
          a.flee.t -= dt;
          const run = a.flee.t > 2.4;
          px = run ? a.flee.x : 0;
          pz = run ? a.flee.z : 0;
          if (!run && a.speed < 0.2) face(a, Math.atan2(a.flee.fromX - a.x, a.flee.fromZ - a.z), 4, 22, dt);
          if (a.flee.t <= 0) a.flee = undefined;
        }
        if (a.errand) { // over to whoever is lying there
          const q = a.errand, dx = q.x - a.x, dz = q.z - a.z, d = Math.hypot(dx, dz), v = d < 0.12 ? 0 : Math.min(q.pace, d * 2.4) / d;
          px = dx * v; pz = dz * v; a.alert = Math.max(a.alert, 0.3);
          if (a.speed < 0.25) face(a, Math.atan2(q.fx - a.x, q.fz - a.z), 4, 22, dt);
        }
        if (a.hurt) { const v = Math.hypot(px, pz), most = a.hurt > 20 ? 0.8 : 1.1; if (v > most) { px *= most / v; pz *= most / v; } }
        if (a.flee || a.aside || a.errand || (tick + i) % (a.far < 9 ? 4 : a.far < 30 ? 11 : 19) === 0) steer(a, px, pz);
        const [cx, cz] = [a.dx - a.vx, a.dz - a.vz];
        const c = Math.hypot(cx, cz);
        const k = Math.min(1, ((a.alert > 0 ? 5 : a.rig ? 1.6 : 2.4) * dt) / (c || 1));
        a.vx += cx * k;
        a.vz += cz * k;
        a.speed = Math.hypot(a.vx, a.vz);
        if (a.speed > 0.14) {
          const d = wrap(Math.atan2(a.vx, a.vz) - a.yaw);
          face(a, a.yaw + d, a.rig ? 1.5 : a.alert > 0 ? 6 : 3.6, a.alert > 0 ? 40 : 14, dt);
          a.speed *= Math.max(a.alert > 0 ? 0.55 : 0.2, Math.cos(Math.min(1.5, Math.abs(d))));
        } else {
          a.speed = 0;
          if (!a.flee && !a.errand && (g.kind !== "walk" || a.halt === "held")) {     // round on the spot, once it is worth moving the feet for
            const to = g.kind === "walk" ? toward(g, a) : a.hyaw, d = Math.abs(wrap(to - a.yaw)); if (d > 0.35) a.facing = true; else if (d < 0.04) a.facing = false;
            if (a.facing) face(a, to, 1.5, 5, dt); else a.round = 0;
          } else if (!a.flee && !a.errand) a.round = 0;
        }
        const f = a.speed / (Math.hypot(a.vx, a.vz) || 1);
        let nx = a.x + a.vx * f * dt;
        let nz = a.z + a.vz * f * dt;
        const hit = ground.depth(nx, nz, a.r * 0.7);
        if (hit > 0 && hit > ground.depth(a.x, a.z, a.r * 0.7)) {
          if (ground.depth(nx, a.z, a.r * 0.7) <= 0) nz = a.z;
          else if (ground.depth(a.x, nz, a.r * 0.7) <= 0) nx = a.x;
          else [nx, nz] = [a.x, a.z];
        }
        if (barred(a, nx, nz)) continue;
        a.x = nx;
        a.z = nz;
      }
      for (let i = 0; i < agents.length; i++) {
        const a = agents[i];
        for (let j = i + 1; j < agents.length; j++) {
          const b = agents[j];
          const oz = b.z - a.z;
          if (oz > 1.4 || oz < -1.4) continue;
          const ox = b.x - a.x;
          if (ox > 1.4 || ox < -1.4 || (a.fixed && b.fixed)) continue;
          const close = a.group === b.group ? (a.group.kind === "stand" ? 0.38 : 0.46) : 0;
          const need = close ? close * ((a.r + b.r) / 0.6) : (a.r + b.r) * 0.95;
          const d2 = ox * ox + oz * oz;
          if (d2 >= need * need || d2 < 1e-6) continue;
          const d = Math.sqrt(d2);
          const k = ((need - d) / d) * Math.min(1, dt * 5);
          const wa = a.fixed ? 0 : b.fixed ? 1 : 0.5;
          const slide = (q: Agent, x: number, z: number) => {
            if (ground.depth(q.x + x, q.z + z, 0.2) > 0 || barred(q, q.x + x, q.z + z)) return;
            q.x += x;
            q.z += z;
          };
          slide(a, -ox * k * wa, -oz * k * wa);
          slide(b, ox * k * (1 - wa), oz * k * (1 - wa));
        }
        if (a.fixed || a.fall) continue;
        const [ox, oz] = [a.x - me.x, a.z - me.z];
        const d = Math.hypot(ox, oz);
        const need = room(a.x, a.z, a) + a.r - 0.3;
        if (d < need && d > 1e-4) {
          const push = Math.min(need - d, (Math.abs(me.v) + 1.3) * dt);
          for (const t of [0, 0.7, -0.7, 1.3, -1.3]) {
            const h = Math.atan2(ox, oz) + t;
            const [nx, nz] = [a.x + Math.sin(h) * push, a.z + Math.cos(h) * push];
            if (ground.depth(nx, nz, 0.2) > 0) continue;
            a.x = nx;
            a.z = nz;
            break;
          }
          a.alert = 2.4;
        }
        a.far = Math.hypot(a.x - me.x, a.z - me.z);
      }
    },
  };
}
export type Sim = ReturnType<typeof walking>;
