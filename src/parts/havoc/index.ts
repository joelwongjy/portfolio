import * as T from "three";

import type { Loose } from "../../core/loose";
import { HYDRANTS, KERB_HEIGHT } from "../../core/plan";
import type { Build, Ctx } from "../../core/types";
import { HALF, RADIUS } from "../drive/ride";
import { looks } from "../green/look";
import { at, EDGES } from "../people/net";
import { flight, popcorn } from "./burst";
import { geyser } from "./geyser";
import { yard } from "./yard";

type Hit = { x: number; z: number; held: string | null };
type People = {
  knock: (o: { x: number; z: number; fx: number; fz: number; half: number; r: number; v: number; foot: boolean }) => Hit[]; post: (list: Beat[]) => void; scare: (x: number, z: number, r: number) => void; gawk: (r: number) => number;
  groups: { parked: boolean; agents: { x: number; z: number; fall?: unknown }[] }[]; survey: { depth: (x: number, z: number, r: number) => number; height: (x: number, z: number) => number };
};
type Drive = {
  foot: { s: { mode: "ride" | "foot" | "spot"; real: number; low: number; face: number; yaw: number; pitch: number; at: { floor: unknown } }; here: () => [number, number, number]; rise: number; land: (to: { floor: null; x: number; y: number; z: number }) => void };
  noise: (name: string, loud: number, x: number, z: number) => void; shade: (word: string | null) => void;
};
type Beat = { on: boolean; x: number; z: number; yaw: number; pace: number; fall: number; sign: "" | "stop" | "scold"; vx: number; vz: number; side: number; best: number; stuck: number; stay: number; away: boolean };

const CSS = `#ui .wanted{position:absolute;right:calc(26px + env(safe-area-inset-right));top:calc(24px + env(safe-area-inset-top));display:flex;gap:5px;opacity:0;transition:opacity .4s ease;pointer-events:none;filter:drop-shadow(0 1px 3px #0008)}
#ui .wanted.on{opacity:1}
#ui .wanted svg{width:22px;height:22px;fill:#fff0;stroke:#ffffffb0;stroke-width:1.6;stroke-linejoin:round;transition:fill .25s ease}
#ui .wanted svg.lit{fill:#fff;stroke:#fff}
#ui .wanted.lost svg.lit{animation:wanted 1s steps(2,jump-none) infinite}
@keyframes wanted{from{fill:#fff}to{fill:#fff2}}
@media (prefers-reduced-motion:reduce){#ui .wanted.lost svg.lit{animation:none;fill:#fff6}}`;
const STAR = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>`;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const TRY = [0, 0.35, 0.7, 1.1, 1.6, 2.2];
const RAPID = 3.2;

export const build: Build = (ctx: Ctx) => {
  const group = new T.Group(), props = yard(looks(ctx), group), corn = popcorn(ctx, group), [hx, hz] = HYDRANTS[0], jet = geyser(ctx, group, hx, KERB_HEIGHT, hz);
  const style = document.createElement("style"), box = document.createElement("div");
  style.textContent = CSS;
  document.head.append(style);
  box.className = "wanted";
  box.innerHTML = STAR.repeat(3);
  ctx.ui.append(box);
  const stars = [...box.querySelectorAll("svg")], count = ctx.low ? 2 : 3;
  const beats: Beat[] = Array.from({ length: count }, () => ({ on: false, x: 0, z: 0, yaw: 0, pace: 0, fall: -1, sign: "", vx: 0, vz: 0, side: 1, best: 99, stuck: 0, stay: 0, away: false }));
  const drive = () => ctx.parts.drive as unknown as Drive | undefined, people = () => ctx.parts.people as unknown as People | undefined;
  const view = new T.Vector3();
  let kites: ReturnType<typeof flight> | null = null, heat = 0, quiet = 0, wanted = false, unseen = 0, tryAt = 0, blowAt = 0, near = 0, wasFast = 0, held: { t: number; done: boolean } | null = null, grab = 0, bumped = -9, cart: (Loose & { moved?: boolean }) | null = null, watched = 0, stare = 0;

  const stir = (n: number) => { heat = Math.min(3.6, heat + n); quiet = 0; };
  const noise = (name: string, loud: number, x: number, z: number) => drive()?.noise(name, loud, x, z);
  const seen = (x: number, z: number) => {
    const { camera } = ctx, dx = x - camera.position.x, dz = z - camera.position.z, d = Math.hypot(dx, dz) || 1;
    camera.getWorldDirection(view);
    return (dx * view.x + dz * view.z) / (d * (Math.hypot(view.x, view.z) || 1)) > 0.45;
  };
  const free = (x: number, z: number, r = 0.32) => people()!.survey.depth(x, z, r) <= 0;
  const packed = (x: number, z: number) => people()!.groups.some((g) => !g.parked && g.agents.some((a) => Math.abs(a.x - x) < 0.6 && Math.abs(a.z - z) < 0.6 && !a.fall));
  const enter = (b: Beat, px: number, pz: number) => {
    let best = Infinity, spot: [number, number] | null = null;
    for (let i = 0; i < 46; i++) {
      const e = EDGES[Math.floor(Math.random() * EDGES.length)], q = at(e, Math.random() * e.long), d = Math.hypot(q.x - px, q.z - pz);
      if (d < 13 || d > 42 || !free(q.x, q.z)) continue;
      const cost = Math.abs(d - 19) + (seen(q.x, q.z) ? 40 : 0) + beats.filter((o) => o !== b && o.on && Math.hypot(o.x - q.x, o.z - q.z) < 5).length * 9;
      if (cost < best) [best, spot] = [cost, [q.x, q.z]];
    }
    if (!spot || (best > 40 && Math.hypot(spot[0] - px, spot[1] - pz) < 22)) return false;
    Object.assign(b, { on: true, x: spot[0], z: spot[1], yaw: Math.atan2(px - spot[0], pz - spot[1]), pace: 0, fall: -1, sign: "", vx: 0, vz: 0, best: 99, stuck: 0, stay: 0, away: false });
    return true;
  };
  const walk = (b: Beat, tx: number, tz: number, pace: number, dt: number) => {
    const [dx, dz] = [tx - b.x, tz - b.z], far = Math.hypot(dx, dz), want = Math.atan2(dx, dz);
    let go = want, ok = false;
    for (const k of TRY) {
      for (const s of k ? [b.side, -b.side] : [1]) {
        const h = want + k * s, [sx, sz] = [Math.sin(h), Math.cos(h)];
        if (!free(b.x + sx * 0.5, b.z + sz * 0.5) || packed(b.x + sx * 0.8, b.z + sz * 0.8) || !free(b.x + sx * 1.3, b.z + sz * 1.3)) continue;
        go = h;
        if (k) b.side = s;
        ok = true;
        break;
      }
      if (ok) break;
    }
    const v = ok ? pace : pace * 0.3;
    b.pace += (v - b.pace) * (1 - Math.exp(-dt * 4));
    const d = wrap(go - b.yaw);
    b.yaw = wrap(b.yaw + Math.max(-5 * dt, Math.min(5 * dt, d)));
    const step = b.pace * dt * Math.max(0.25, Math.cos(Math.min(1.4, Math.abs(d)))), [nx, nz] = [b.x + Math.sin(b.yaw) * step, b.z + Math.cos(b.yaw) * step];
    if (free(nx, nz, 0.2) || !free(b.x, b.z, 0.2)) [b.x, b.z] = [nx, nz];
    b.stuck = far < b.best - 0.05 ? 0 : b.stuck + dt;
    b.best = Math.min(b.best + dt * 0.25, far);
  };
  const face = (b: Beat, tx: number, tz: number, dt: number) => {
    b.pace *= Math.exp(-dt * 9);
    const d = wrap(Math.atan2(tx - b.x, tz - b.z) - b.yaw);
    b.yaw = wrap(b.yaw + Math.max(-4 * dt, Math.min(4 * dt, d)));
  };
  const calm = () => { heat = 0; wanted = false; unseen = 0; for (const b of beats) b.away = true; };

  const bust = (dt: number) => {
    const q = held!, d = drive()!, { ride } = ctx, was = q.t;
    q.t += dt;
    ride.speed = 0;
    if (was === 0) { d.shade("Escorted out"); noise("peep", 0.7, ride.x, ride.z); }
    if (q.t > 1.1 && !q.done) {
      q.done = true;
      Object.assign(ride, { x: 1.9, z: 1.2, heading: 0, speed: 0, throttle: 0, steer: 0 });
      let [px, pz] = [1.9, 1.2];
      if (d.foot.s.mode === "foot") {
        [px, pz] = [0.75, 1.3];
        d.foot.land({ floor: null, x: px, y: people()!.survey.height(px, pz), z: pz });
        Object.assign(d.foot.s, { yaw: 0, face: 0, pitch: 0, real: 0 });
      }
      calm();
      beats.forEach((b, i) => Object.assign(b, i ? { on: false } : { on: true, x: px - 0.9, z: pz - 2.3, yaw: Math.atan2(0.9, 2.3), pace: 0, fall: -1, sign: "scold", stay: 5.5, away: true, best: 99, stuck: 0 }));
      kites?.up && kites.home();
    }
    if (q.t > 2.7) { d.shade(null); held = null; }
  };

  const part = {
    group, loose: props.loose, solids: props.solids, yard: true, wet: null as number[] | null,
    get heat() { return heat; }, set heat(v: number) { heat = v; quiet = 0; }, beats,
    after() {
      const road = ctx.parts.road as unknown as { height?: (x: number, z: number) => number } | undefined, green = ctx.parts.green as unknown as { air?: T.InstancedMesh; strings?: T.Object3D } | undefined;
      for (const l of props.loose) l.group.position.y = Math.max(0, road?.height?.(l.group.position.x, l.group.position.z) ?? 0);
      const heap = ctx.parts.loose as unknown as { adopt: (l: Loose[]) => void; heard: (b: Loose & { p: T.Vector3 }, v: number) => void } | undefined;
      if (!heap) return;
      heap.adopt(props.loose);
      if (green?.air && green.strings) kites = flight(green.air, green.strings, group);
      heap.heard = (b, v) => {
        const [fx, fz] = [-Math.sin(ctx.ride.heading), -Math.cos(ctx.ride.heading)], { x, z } = b.p;
        if (b.id === "hydrant") { jet.burst(); noise("gush", 1, x, z); people()?.scare(x, z, 6.5); stir(0.7); }
        else if (b.id === "wagon") { corn.throw(x, 1.5, z, fx * v * 0.5, fz * v * 0.5, 420, 0.5); noise("spill", 1, x, z); people()?.scare(x, z, 5); stir(0.55); }
        else if (b.id === "balloons") { cart = b; kites?.go(fx * v, fz * v); people()?.scare(x, z, 5); stir(0.5); }
        else stir(0.09 + Math.min(0.08, v * 0.015));
      };
    },
    update(dt: number) {
      const d = drive(), crowd = people();
      if (dt <= 0 || !d || !crowd?.knock) return;
      crowd.post(beats);
      const { ride } = ctx, { s } = d.foot, [px, , pz] = d.foot.here(), driving = s.mode === "ride", aboard = s.mode === "spot", v = driving ? Math.max(Math.abs(ride.speed), wasFast) : s.mode === "foot" ? s.real : 0;
      const face0 = driving ? ride.heading : s.face, way = driving && ride.speed < 0 ? -1 : 1, [fx, fz] = [-Math.sin(face0) * way, -Math.cos(face0) * way];
      if (held) { bust(dt); }
      else {
        const push = (x: number, z: number, hard: boolean) => {
          noise("thud", hard ? 0.9 : 0.35, x, z);
          if (!hard) return;
          ride.speed *= 0.6;
          ride.bump = Math.max(ride.bump, ctx.calm ? 0 : 0.9);
          bumped = ctx.time;
        };
        if ((driving && v > RAPID) || (s.mode === "foot" && !s.at.floor && v > 2.55)) {
          const o = driving ? { x: ride.x, z: ride.z, fx, fz, half: HALF, r: RADIUS, v, foot: false } : { x: px, z: pz, fx, fz, half: 0, r: 0.26, v, foot: true };
          for (const h of crowd.knock(o)) {
            push(h.x, h.z, driving);
            stir(driving ? 0.45 : 0.1);
            if (driving) crowd.scare(h.x, h.z, 4.5);
            if (h.held === "popcorn") { corn.throw(h.x, 1.25, h.z, fx * v * 0.4, fz * v * 0.4, 70, 0.1); noise("spill", 0.7, h.x, h.z); }
          }
          for (const b of beats) {
            if (!b.on || b.fall >= 0 || !driving) continue;
            const [dx, dz] = [b.x - ride.x, b.z - ride.z], along = Math.max(-HALF, Math.min(HALF, dx * fx + dz * fz)), [nx, nz] = [dx - fx * along, dz - fz * along], far = Math.hypot(nx, nz) || 1e-4;
            if (far > RADIUS + 0.28) continue;
            const way = Math.min(5, v * 0.72), side = dz * fx - dx * fz >= 0 ? 1 : -1;
            Object.assign(b, { fall: 0, vx: fx * way - fz * side * 3.1, vz: fz * way + fx * side * 3.1, pace: 0 });
            push(b.x, b.z, true);
            stir(0.8);
          }
        }
        const high = s.mode === "foot" && !s.at.floor && d.foot.rise > 2.2;
        if (high && ctx.time > stare) { stare = ctx.time + 2.6; if (crowd.gawk(15) > 1) stir(0.16); }
        quiet += dt;
        if (!wanted && quiet > 5) heat = Math.max(0, heat - dt * 0.05);
        if (!wanted && heat >= 1) { wanted = true; unseen = 0; blowAt = 0; tryAt = 0; for (const b of beats) b.away = false; }
      }
      wasFast = driving ? Math.abs(ride.speed) : 0;
      const level = wanted ? Math.min(count, Math.max(1, Math.floor(heat))) : 0;
      let gap = 99, by = 0;
      for (const [i, b] of beats.entries()) {
        const need = wanted && !held && i < level;
        if (!b.on) {
          if (need && ctx.time > tryAt) { tryAt = ctx.time + 0.35; enter(b, px, pz); }
          continue;
        }
        const far = Math.hypot(b.x - px, b.z - pz);
        if (b.fall >= 0) {
          b.fall += dt;
          const slow = Math.exp(-dt * (b.fall < 0.42 ? 1.2 : 6));
          b.vx *= slow; b.vz *= slow;
          if (free(b.x + b.vx * dt, b.z + b.vz * dt, 0.24)) { b.x += b.vx * dt; b.z += b.vz * dt; }
          if (b.fall > 3.4) b.fall = -1;
          continue;
        }
        if (b.stay > 0) { b.stay -= dt; face(b, px, pz, dt); b.sign = b.stay > 1 ? "scold" : ""; continue; }
        if (b.away) {
          b.sign = "";
          if (wanted && need) b.away = false;
          else if (far > 34 || (far > 10 && !seen(b.x, b.z))) b.on = false;
          else walk(b, b.x + (b.x - px) * 2, b.z + (b.z - pz) * 2, 1.25, dt);
          continue;
        }
        if (far < gap) [gap, by] = [far, i];
        if (!need && !held) { b.away = true; continue; }
        const stand = aboard ? 3.4 : 0.9;
        if (far < stand || held) face(b, px, pz, dt);
        else walk(b, px, pz, far > 9 ? 3.35 : far > 3 ? 3.1 : 2.2, dt);
        b.sign = far < 5 ? "stop" : "";
        if ((far > 46 || b.stuck > 2.6) && !seen(b.x, b.z)) b.on = false;
      }
      if (wanted && !held) {
        near = gap;
        if (gap < 24 && ctx.time > blowAt) { blowAt = ctx.time + 5 + Math.random() * 5; noise("peep", 0.85, beats[by].x, beats[by].z); }
        unseen = gap > 21 || (s.low > 0.6 && gap > 6) || (d.foot.rise > 4 && gap > 9) ? unseen + dt : Math.max(0, unseen - dt * 2);
        if (aboard) heat = Math.max(0, heat - dt * 0.05);
        if (unseen > 9 || heat <= 0.02) calm();
        grab = gap < 1.45 && v < 1.4 && !aboard ? grab + dt : 0;
        if (grab > 0.55) { grab = 0; held = { t: 0, done: false }; }
      }
      box.classList.toggle("on", wanted);
      box.classList.toggle("lost", wanted && unseen > 1.5);
      stars.forEach((q, i) => q.classList.toggle("lit", i < level));

      jet.update(dt);
      part.wet = jet.on ? [jet.x, jet.z] : null;
      if (jet.on && ctx.time > watched) { watched = ctx.time + 2.2; crowd.scare(jet.x, jet.z, 2.4); }
      if (kites?.up) { kites.update(dt, ctx.time); if (cart && !cart.moved) { kites.home(); cart = null; } }
      corn.update(dt, crowd.survey.height);
      const eye = ctx.camera.position;
      for (const l of props.loose) { const o = l.group; o.visible = Math.abs(o.position.x - eye.x) < 80 && Math.abs(o.position.z - eye.z) < 80; }
    },
    state: () => ({ heat, wanted, near, unseen, held: held?.t ?? null, bumped, up: kites?.up ?? false, jet: jet.on, guards: beats.filter((b) => b.on).length }),
  };
  return part;
};
