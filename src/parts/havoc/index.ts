import * as T from "three";

import type { Loose } from "../../core/loose";
import { HYDRANTS, KERB_HEIGHT } from "../../core/plan";
import type { Build, Ctx } from "../../core/types";
import { HALF, RADIUS } from "../drive/ride";
import { looks } from "../green/look";
import { flight, popcorn } from "./burst";
import { geyser } from "./geyser";
import { LET } from "../drive/foot";
import { pitcher } from "./pitch";
import { passengers } from "./riders";
import { trail } from "./trail";
import { yard } from "./yard";

type Hit = { x: number; z: number; held: string | null };
type Slick = { x: number; z: number; r: number; till: number };
type People = {
  knock: (o: { x: number; z: number; fx: number; fz: number; half: number; r: number; v: number; foot: boolean; step?: boolean }) => Hit[]; palm?: T.Vector3; hero?: { on: boolean; jostle: number }; slip: (x: number, z: number, r: number) => number; hurt?: { spilt: Slick[]; list: { x: number; z: number; state: string; g: unknown }[]; wrecks: { state: string; at: { x: ArrayLike<number>; v: ArrayLike<number> } }[] } | null;
  scare: (x: number, z: number, r: number) => void; gawk: (r: number) => number;
  groups: { parked: boolean; agents: { x: number; z: number; fall?: unknown }[] }[]; survey: { depth: (x: number, z: number, r: number) => number; height: (x: number, z: number) => number };
};
type Drive = {
  foot: { toss?: () => boolean; s: { mode: "ride" | "foot" | "spot"; real: number; pace: number; wish: number; burst: number; low: number; face: number; yaw: number; pitch: number; at: { floor: unknown } }; here: () => [number, number, number]; rise: number; land: (to: { floor: null; x: number; y: number; z: number }) => void };
  noise: (name: string, loud: number, x: number, z: number) => void; shade: (word: string | null) => void;
};
const RAPID = 3.2, CHARGE = 3.7;     // riding at the first, or running at the second, one takes people off their feet

export const build: Build = (ctx: Ctx) => {
  const group = new T.Group(), props = yard(looks(ctx), group), corn = popcorn(ctx, group), track = trail(ctx, group), [hx, hz] = HYDRANTS[0], jet = geyser(ctx, group, hx, KERB_HEIGHT, hz);
  const drive = () => ctx.parts.drive as unknown as Drive | undefined, people = () => ctx.parts.people as unknown as People | undefined;
  let kites: ReturnType<typeof flight> | null = null, heat = 0, quiet = 0, wasFast = 0, bumped = -9, cart: (Loose & { moved?: boolean }) | null = null, watched = 0, stare = 0;

  const slicks: Slick[] = [], flung = new Map<object, { x: number; z: number }>();
  const stir = (n: number) => { heat = Math.min(3.6, heat + n); quiet = 0; };
  const noise = (name: string, loud: number, x: number, z: number) => drive()?.noise(name, loud, x, z);
  const riders = passengers(ctx, stir), hand = new T.Vector3(), own = new T.Vector3(), tow = { frame: null as T.Object3D | null, x: 0, z: 0, vx: 0, vz: 0 };
  type Folk = { act: string; agent: { x: number; z: number; vx: number; vz: number; fall?: unknown; group: { parked: boolean; fade: number } } };
  const folk = () => ((ctx.parts.people as unknown as { guests?: Folk[] } | undefined)?.guests ?? []).filter((g) => !g.agent.group.parked && g.agent.group.fade >= 1 && !g.agent.fall), high = (x: number, z: number) => people()?.survey.height(x, z) ?? 0;
  const arm = pitcher(ctx, group, {
    ground: high,
    marks: () => [...riders.marks().map((p) => ({ x: p.x, y: p.y + 0.35, z: p.z, vx: 0, vz: 0 })), ...folk().map(({ act, agent: a }) => ({ x: a.x, y: high(a.x, a.z) + (act === "sit" ? 0.8 : 1.15), z: a.z, vx: a.vx, vz: a.vz }))],
    hit(p, v) {
      if (riders.struck(p, v)) return true;
      const c = people(), l = Math.hypot(v.x, v.z) || 1; if (!c || p.y > high(p.x, p.z) + 1.95) return false;
      const got = c.knock({ x: p.x, z: p.z, fx: v.x / l, fz: v.z / l, half: 0, r: 0.12, v: 4.4, foot: false, step: true });
      if (got.length) { stir(0.22); noise("thud", 0.4, p.x, p.z); } return got.length > 0;
    },
    burst(kind, p, v) {
      if (kind === "corn") corn.throw(p.x, p.y + 0.1, p.z, v.x * 0.14, v.z * 0.14, 90, 0.2); else slicks.push({ x: p.x, z: p.z, r: 0.7, till: ctx.time + 25 });
      noise("spill", 0.35, p.x, p.z); people()?.scare(p.x, p.z, 2.6);
    },
  });
  // the things that go about on wheels, half as long and half as wide as they are: whoever is in the way of one goes down
  const WHEELS: Record<string, [number, number]> = { "wheels.omnibus": [2.7, 1.0], "wheels.carriage": [1.5, 0.8], "course.car": [1.2, 0.7], "rails.cab": [3.2, 1.25] };
  let blown = false, winding: { t: number; near: boolean } | null = null;
  const part = {
    group, riders, pitch() {
      const d = drive(); if (!d || winding || arm.busy) return; const [x, , z] = d.foot.here(), e = ctx.camera.position, near = Math.hypot(e.x - x, e.z - z) < 1.2;
      if (!d.foot.toss?.()) return;
      winding = { t: 0, near }; arm.take();
    },
    /** at the end of the wind-up it leaves the hand */
    cast(near: boolean) {
      const d = drive(); if (!d) return; const [x, y, z] = d.foot.here(), e = ctx.camera.position, palm = people()?.palm;
      if (!near && palm && people()?.hero?.on && Math.hypot(palm.x - x, palm.z - z) < 1.6) arm.held(hand); else if (near) { ctx.camera.getWorldDirection(hand); hand.multiplyScalar(0.5).add(e); hand.y -= 0.15; } else hand.set(x, y + (d.foot.s.mode === "ride" ? 1.35 : 1.55), z);
      own.set(tow.vx, 0, tow.vz); if (d.foot.s.mode === "ride") own.set(-Math.sin(ctx.ride.heading) * ctx.ride.speed, 0, -Math.cos(ctx.ride.heading) * ctx.ride.speed);
      if (arm.throw(hand, own)) noise("flap", 0.4, x, z);
    },
    late(dt: number) {
      riders.update(dt);
      // while the arm swings, what is thrown is in the hand: the real one, or in front of one's own eyes
      if (!winding) return; winding.t += dt; const palm = people()?.palm, w = winding;
      if (w.near) { const e = ctx.camera, k = Math.min(1, w.t / LET), up = k * k * (3 - 2 * k); hand.set(0.34 - 0.06 * up, -0.52 + 0.38 * up, -0.62 + 0.14 * Math.sin(Math.PI * k)).applyQuaternion(e.quaternion).add(e.position); arm.carry(hand, 1.4 * (1 - k)); }
      else if (palm) arm.carry(hand.copy(palm), 0.5);
      if (w.t >= LET) { winding = null; part.cast(w.near); }
    },
    loose: props.loose, solids: props.solids, yard: true, wet: null as number[] | null,
    get heat() { return heat; }, set heat(v: number) { heat = v; quiet = 0; },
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
        else if (b.id === "wagon") { corn.throw(x, 1.5, z, fx * v * 0.5, fz * v * 0.5, 420, 0.5); noise("spill", 1, x, z); people()?.scare(x, z, 5); stir(0.55); slicks.push({ x: x + fx * v * 0.25, z: z + fz * v * 0.25, r: 1.7, till: ctx.time + 90 }); }
        else if (b.id === "balloons") { cart = b; kites?.go(fx * v, fz * v); people()?.scare(x, z, 5); stir(0.5); }
        else stir(0.09 + Math.min(0.08, v * 0.015));
      };
    },
    update(dt: number) {
      const d = drive(), crowd = people();
      if (dt <= 0 || !d || !crowd?.knock) return;
      const { ride } = ctx, { s } = d.foot, [px, , pz] = d.foot.here(), driving = s.mode === "ride", v = driving ? Math.max(Math.abs(ride.speed), wasFast) : s.mode === "foot" ? s.real : 0;
      const face0 = driving ? ride.heading : s.face, way = driving && ride.speed < 0 ? -1 : 1, [fx, fz] = [-Math.sin(face0) * way, -Math.cos(face0) * way];
      if ((driving && v > RAPID) || (s.mode === "foot" && !s.at.floor && v > 2.55)) {
        const o = driving ? { x: ride.x, z: ride.z, fx, fz, half: HALF, r: RADIUS, v, foot: false } : { x: px, z: pz, fx, fz, half: 0, r: v > CHARGE ? 0.3 : 0.26, v: v > CHARGE ? v * 0.85 : v, foot: v <= CHARGE, step: true };
        for (const h of crowd.knock(o)) {
          stir(driving ? 0.45 : v > CHARGE ? 0.25 : 0.1);
          if (!driving) { noise("thud", v > CHARGE ? 0.6 : 0.35, h.x, h.z); if (v > CHARGE) { s.pace *= 0.62; s.wish *= 0.62; s.real *= 0.62; s.burst *= 0.3; crowd.scare(h.x, h.z, 2.6); if (crowd.hero) crowd.hero.jostle = 1; } continue; }
          ride.speed *= 0.72;
          ride.bump = Math.max(ride.bump, ctx.calm ? 0 : 0.9);
          bumped = ctx.time;
          crowd.scare(h.x, h.z, 3.2);
        }
      }
      if (s.mode === "foot" && !s.at.floor && d.foot.rise > 2.2 && ctx.time > stare) { stare = ctx.time + 2.6; if (crowd.gawk(15) > 1) stir(0.16); }
      arm.update(dt);
      const spot = s.mode === "spot" ? (d.foot.s as unknown as { spot: { id: string; frame: T.Object3D | null; controls: { id: string; value: number; min: number }[] } | null }).spot : null, f0 = spot?.frame ?? null;
      if (f0) {
        const m = f0.matrixWorld.elements; if (tow.frame === f0) { tow.vx += ((m[12] - tow.x) / dt - tow.vx) * 0.5; tow.vz += ((m[14] - tow.z) / dt - tow.vz) * 0.5; } else tow.vx = tow.vz = 0;
        Object.assign(tow, { frame: f0, x: m[12], z: m[14] }); const v1 = Math.hypot(tow.vx, tow.vz), size = WHEELS[spot!.id];
        if (size && v1 > 1.6 && v1 < 25) for (const h of crowd.knock({ x: m[12], z: m[14], fx: tow.vx / v1, fz: tow.vz / v1, half: size[0], r: size[1], v: Math.min(9, v1 * 1.15 + 1), foot: false })) { stir(0.45); crowd.scare(h.x, h.z, 5); noise("thud", 0.7, h.x, h.z); }
        // a blast of the horn, and everybody by the way jumps
        const loud = spot!.controls.some((c) => /horn|whistle/i.test(c.id) && c.value > 0.5); if (loud && !blown) { crowd.scare(m[12], m[14], 17); if (crowd.gawk(20) > 0) stir(0.1); } blown = loud;
      } else { tow.frame = null; tow.vx = tow.vz = 0; blown = false; }
      // one thing leads to the next: what flies hits whoever is there, and what is spilt has the next one off their feet
      const strewn = (ctx.parts.loose as unknown as { bodies?: (Loose & { p: T.Vector3; v: T.Vector3; awake: boolean; half: T.Vector3 })[] } | undefined)?.bodies ?? [];
      const fly = (x: number, z: number, vx: number, vz: number, r: number, mass: number) => {
        const v1 = Math.hypot(vx, vz);
        if (!(v1 >= 1.8 && Math.hypot(x - px, z - pz) <= 25)) return false; // written so that a number gone bad hits nobody
        const got = crowd.knock({ x, z, fx: vx / v1, fz: vz / v1, half: 0, r, v: Math.min(6, v1 * (0.55 + 0.6 * Math.min(1, mass))), foot: v1 * mass < 1.1 });
        if (got.length) { stir(0.2); noise("thud", 0.4, x, z); }
        return got.length > 0;
      };
      for (const b of strewn) if (b.awake && b.p.y < 1.6 && fly(b.p.x, b.p.z, b.v.x, b.v.z, Math.min(0.5, Math.max(b.half.x, b.half.z) * 0.85), b.mass)) b.v.multiplyScalar(0.55);
      const h = crowd.hurt;
      if (h) {
        for (const w of h.wrecks) if (w.state === "loose") fly(w.at.x[0], w.at.x[2], w.at.v[0], w.at.v[2], 0.42, 1);
        for (const q of h.list) {
          if (q.state !== "down") { flung.delete(q); continue; }
          const was = flung.get(q); if (was) fly(q.x, q.z, (q.x - was.x) / dt, (q.z - was.z) / dt, 0.3, 0.45);
          flung.set(q, { x: q.x, z: q.z });
        }
        for (const q of h.spilt) if (q.till > ctx.time && crowd.slip(q.x, q.z, q.r)) { stir(0.12); noise("thud", 0.25, q.x, q.z); }
      }
      for (let i = slicks.length - 1; i >= 0; i--) if (slicks[i].till < ctx.time) slicks.splice(i, 1); else if (crowd.slip(slicks[i].x, slicks[i].z, slicks[i].r)) { stir(0.12); noise("thud", 0.25, slicks[i].x, slicks[i].z); }
      if (jet.on && crowd.slip(jet.x, jet.z, 2.6)) stir(0.12);
      quiet += dt;
      if (quiet > 5) heat = Math.max(0, heat - dt * 0.05);
      wasFast = driving ? Math.abs(ride.speed) : 0;
      jet.update(dt);
      part.wet = jet.on ? [jet.x, jet.z] : null;
      if (jet.on && ctx.time > watched) { watched = ctx.time + 2.2; crowd.scare(jet.x, jet.z, 2.4); }
      if (kites?.up) { kites.update(dt, ctx.time); if (cart && !cart.moved) { kites.home(); cart = null; } }
      corn.update(dt, crowd.survey.height);
      track.update(dt, crowd.survey.height, driving);
      const eye = ctx.camera.position;
      for (const l of props.loose) { const o = l.group; o.visible = Math.abs(o.position.x - eye.x) < 80 && Math.abs(o.position.z - eye.z) < 80; }
    },
    state: () => ({ heat, bumped, up: kites?.up ?? false, jet: jet.on }),
  };
  return part;
};
