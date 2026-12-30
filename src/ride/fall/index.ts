import * as T from "three";

import type { Guest } from "../../parts/people/guests";
import { MARKS, TEXELS, type Herd } from "../../parts/people/herd";
import { B, BONES, type Cast, type Clip } from "../../parts/people/rig";
import type { Agent } from "../../parts/people/walk";
import type { BuildExtra, Contact } from "../hooks";
import { SOLID, stands, STREET, zone, ZONES } from "../stands";
import { bits, type Bits, type Kind } from "./bits";
import { caption } from "./caption";
import { town, type Habit, type Person } from "./folk";
import { ceiling, FOOT, launch, SCOOTER } from "./launch";
import { clamp, qrot, smooth, wrap } from "./maths";
import { Feet, fling, flinch, gesture, LONG, PICK, type Sore } from "./moves";
import { bow } from "./craft";
import { muscles } from "./muscle";
import { noises } from "./noise";
import { Ragdoll, type World } from "./ragdoll";
import { grounded, rise, type Rise } from "./rise";
import { C, capture, copy, frame, mix, read, skeleton, solve, stance, write, type Skel, type Stance } from "./skeleton";

/**
 * People and the scooter. Everybody in the street has a small mind: they notice or they do not, they get out of the way, pull a friend clear,
 * stumble, or are bowled over, and then they get up again, sore and with an opinion about it.
 *
 * Built by main.ts through ../hooks.ts. Needs `enlist(ctx)` (folk.ts) to have been called before the people were made.
 * `hits` is for anything that wants to know: called with the place, the force (0..1) and how many that makes.
 */
type State = "free" | "hurry" | "shove" | "down" | "rise" | "steady" | "sore" | "leave" | "rest" | "aid" | "watch" | "sit" | "fetch";
type Shove = { x: number; z: number; dx: number; dz: number; t: number; long: number; kind: "leap" | "stumble" | "yank" | "back"; arms: number; bend: number; by: Actor | null };
type Actor = {
  i: number; g: Guest; a: Agent; k: Skel; woman: boolean; can: boolean; person: Person | null; luck: number; state: State; t: number; own: boolean;
  keep: { act: Guest["act"]; stand: Clip; stride: Clip; hold: Guest["hold"]; x: number; z: number; yaw: number; soft: boolean | undefined; smile: number; seat: number };
  x: number; z: number; yaw: number; v: number; go: { x: number; z: number; pace: number; sit?: boolean } | null; look: { x: number; z: number } | null;
  plan: number; react: number; mode: "" | "early" | "late" | "none"; feet: Feet; push: Shove | null; clear: number;
  doll: Ragdoll | null; up: Rise | null; hold: Float32Array; pose: Stance; landed: boolean; mark: Sore; side: number; sores: Sore[]; helper: Actor | null; aids: Actor | null; cry: number;
  brace: number; do: Sore | null; doing: number; film: number; wait: number; dir: number; post: number; marks: number; stamp: number; hat: number; shades: number; held: number;
  /** seconds an open mouth has left; how high the fall may go; what they are going to pick up, and since when they have it */
  gape: number; top: number; item: Bits["live"][number] | null; got: number;
};
export type Hit = { x: number; y: number; z: number; force: number; count: number };
export const hits = new Set<(h: Hit) => void>();
/** For src/ride/crash, when it is the rider who falls: everybody looks, whoever is in his way is bumped, and dust and soft shadows are lent to him. */
export const stir = { watch: (_x: number, _z: number, _long = 5) => {}, crowd: (_x: number, _z: number) => 9, bump: (_x: number, _z: number, _vx: number, _vz: number, _over = false) => {}, dust: (_x: number, _z: number, _hard: number) => {}, blob: (_x: number, _y: number, _z: number, _wide: number) => {},
  /** popcorn or lemonade in the road; one more thing to be sorry for */
  spill: (_kind: "popcorn" | "cup", _x: number, _y: number, _z: number, _vx: number, _vy: number, _vz: number, _n: number) => {}, owe: () => {},
  /** room, please: whatever loose thing lies within `r` of here is shouldered aside (src/ride/havoc) */
  part: (_x: number, _z: number, _r: number, _dt: number) => {} };

export const build: BuildExtra = ({ ctx, model, ground, place, boxes = [], pace, shake, knock }) => {
  const crew = ctx.parts.people as unknown as { herd: Herd; guests: Guest[]; vehicles: unknown[]; cast: Cast[]; group: T.Group; react: (i: number, kind: string, then?: string | null) => void }, { herd, guests, cast } = crew, few = !!ctx.thrift, CAP = few ? 4 : 7; stands(ctx, boxes, place.solids);
  const road = ctx.parts.road as unknown as { height: World["height"]; kerbDistance: World["kerb"] }, clips = town!.clips, spots = crew.group.children[1] as T.InstancedMesh, s = model.s;
  const say = caption(ctx.ui), noise = noises(() => ctx.bus?.() ?? null), f = frame(), past = frame(), live = stance(), mixed = stance(), V = new Float32Array(3), R = Math.random;
  const aside = (x: number) => clamp((x - s.x) * 0.22, -0.9, 0.9), away = (x: number, z: number) => Math.hypot(x - s.x, z - s.z);
  const thrown = bits(herd, ground, few, (kind, force, x, z) => {
    noise.clatter(kind, force, aside(x), away(x, z));
    if (kind === "cup" || kind === "cone") { const b = thrown.live.find((q) => q.kind === kind && Math.hypot(q.x[0] - x, q.x[2] - z) < 0.01); if (b && b.hits === 1) { thrown.stain(x, z, kind === "cone", kind === "cone" ? 0.2 : 0.62); if (kind === "cup") thrown.spill("cup", x, ground.height(x, z) + 0.06, z, b.v[0], 1.4, b.v[2], 16); } }
    if (kind === "popcorn") { const b = thrown.live.find((q) => q.kind === "popcorn" && Math.hypot(q.x[0] - x, q.x[2] - z) < 0.01); if (b && b.hits <= 2) thrown.spill("popcorn", x, ground.height(x, z) + 0.05, z, b.v[0] * 0.6, 0.8, b.v[2] * 0.6, b.hits === 1 ? 16 : 7); thrown.feast = ctx.crumbs = { x, z }; }
  });
  const group = new T.Group(); group.name = "fall"; group.add(thrown.group);

  // ---- everybody
  const slot = guests.map((_, i) => herd.items.findIndex((it) => it.person === i));
  const actors: Actor[] = guests.map((g, i) => {
    const c = cast[g.cast], a = g.agent, person = town!.people.find((p) => p.guest === g) ?? null; let n = slot[i] + 1; const hat = g.look.hat ? n++ : -1, shades = g.look.shades ? n++ : -1, h = guests.filter((q) => q.gear).indexOf(g);
    return {
      i, g, a, k: skeleton(c, g.size), woman: c.female, can: !g.kid && !c.child && !c.old && !g.push && !a.rig && (g.act === "walk" || g.act === "stand"), person, luck: (i * 0.618034 + 0.21) % 1, state: "free", t: 0, own: false,
      keep: { act: g.act, stand: g.stand, stride: g.stride, hold: g.hold, x: a.x, z: a.z, yaw: a.yaw, soft: a.soft, smile: g.smile, seat: g.seat }, x: a.x, z: a.z, yaw: a.yaw, v: 0, go: null, look: null, plan: 0, react: 0, mode: "", feet: new Feet(), push: null, clear: 0,
      doll: null, up: null, hold: new Float32Array(24), pose: stance(), landed: false, mark: "hip", side: 1, sores: [], helper: null, aids: null, cry: 0, brace: 0, do: null, doing: 0, film: 0, wait: 0, dir: 1, post: 0, marks: 0, stamp: NaN, hat, shades,
      gape: 0, top: 9, item: null, got: 0, held: g.gear ? herd.items.findIndex((it) => it.person === guests.length + crew.vehicles.length + h) : -1,
    };
  });
  const firsts = new Map(actors.filter((q) => q.person).map((q) => [q, { ...q.person!.habit }]));
  const face = (q: Actor, v: number | null) => { herd.rows[slot[q.i] * TEXELS * 4 + 39] = v ?? q.keep.smile * 1.1 - 0.15; herd.who.needsUpdate = true; q.gape = v !== null && v > 1.2 ? 0.45 + 0.35 * q.luck : 0; };
  const stain = (q: Actor, kind: 0 | 1 | 2, k: number, x: number, y: number, z: number) => { if (!herd.marks || q.marks > 5) return; const d = herd.marks.image.data as Float32Array; d.set([x, y, z, kind + clamp(k, 0.02, 0.98)], (slot[q.i] * MARKS + q.marks++) * 4); herd.marks.needsUpdate = true; };
  const take = (q: Actor, state: State) => { if (!q.own) { q.own = true; q.x = q.a.x; q.z = q.a.z; q.yaw = q.a.yaw; q.v = q.a.speed; q.a.soft = false; } q.state = state; q.t = 0; };
  /** what of theirs lies in the road, near enough to go and get */
  const lost = (q: Actor) => thrown.live.find((b) => (b.index === q.hat || (b.index === q.held && b.kind === "phone")) && b.asleep > 0.1 && Math.hypot(b.x[0] - q.a.x, b.x[2] - q.a.z) < 6 && open(b.x[0], b.x[2])) ?? null;
  /** ground somebody can stand on */
  const open = (x: number, z: number, r = 0.3) => !place.touch(x, z, r) && !SOLID.some((o) => Math.abs(x - o[0]) < o[2] + r && Math.abs(z - o[1]) < o[3] + r);
  const idle = (q: Actor) => clips[q.woman ? (q.luck < 0.5 ? "idleF1" : "idleF2") : q.luck < 0.5 ? "idleM1" : "idleM2"];
  const standing = (q: Actor) => q.state !== "down" && q.state !== "rise" && q.state !== "steady";
  const near = (q: Actor, x: number, z: number) => Math.hypot(q.a.x - x, q.a.z - z);

  const sorry = { t: 9, who: null as Actor | null }, solids: { x: number; z: number; r: number; q: Actor }[] = [];
  let count = 0, heat = 0, slow = 0, rest = 0, sore0 = 0, clock = 0, honk = 0;
  const course = { x: 0, z: -1, v: 0 };

  // ---- minds
  const shove = (q: Actor, kind: Shove["kind"], dx: number, dz: number, long: number, arms: number, bend: number, by: Actor | null = null) => {
    take(q, "shove"); q.push = { x: q.x, z: q.z, dx, dz, t: 0, long, kind, arms, bend, by }; q.feet.on = false; q.go = null; q.g.act = "stand"; q.g.stand = idle(q); q.v = 0; q.g.glance = 3;
  };
  // which way is out: the side they are already on, unless something stands there
  const wayOut = (q: Actor, off: number) => { const rx = -course.z, rz = course.x, ok = (e: number) => open(q.a.x + rx * e * 1.5, q.a.z + rz * e * 1.5) && open(q.a.x + rx * e * 0.8, q.a.z + rz * e * 0.8); let o = off >= 0 ? 1 : -1; if (Math.abs(off) < 0.16) o = q.luck < 0.5 ? 1 : -1; if (!ok(o) && ok(-o)) o = -o; return { x: rx * o, z: rz * o, o }; };
  const watch = (q: Actor, x: number, z: number, t: number) => { take(q, "watch"); q.look = { x, z }; q.wait = t; q.go = null; q.g.act = "stand"; if (!q.g.hold) q.g.stand = idle(q); };
  const leaveRoad = (q: Actor, pace0: number) => { if (zone(q.x, q.z) >= STREET) { const d = Math.hypot(q.x - s.x, q.z - s.z) || 1, x = q.x + ((q.x - s.x) / d) * 2.6, z = q.z + ((q.z - s.z) / d) * 2.6; take(q, "leave"); q.go = open(x, z) ? { x, z, pace: pace0 } : { x: q.x, z: q.z, pace: pace0 }; q.g.act = "walk"; return; } const o = q.x > 0.2 ? 1 : -1; take(q, "leave"); q.go = { x: o > 0 ? 6.1 + q.luck * 0.5 : -5.6 - q.luck * 0.5, z: q.z - 1.2 + q.luck * 2.4, pace: pace0 }; q.g.act = "walk"; };
  // the near edge of the pavement, for those who need a sit down
  const edge = (o: number, z: number) => { let x = o * 4.4; while (Math.abs(x) < 6.4 && road.kerbDistance(x, z) > 0) x += o * 0.04; return x; };
  const seated = (q: Actor) => q.g.act === "kerb" || q.state === "sit";
  const decide = (q: Actor, off: number, ttc: number) => {
    const to = Math.atan2(s.x - q.a.x, s.z - q.a.z), sees = Math.abs(wrap(to - q.a.yaw)) < 1.35, dreamy = q.person?.dreamy ?? 0.4, p = clamp((sees ? 0.7 : 0.28) - dreamy * 0.4 + (ctx.ride.horn > 0.5 ? 0.5 : 0) + Math.min(0.2, heat * 0.06), 0.04, 0.97), r = R();
    if (r < p * 0.55) { q.mode = "early"; q.react = 1.25 + R() * 0.7; } else if (r < p) { q.mode = "late"; q.react = 0.42 + R() * 0.34; } else { q.mode = "none"; q.react = R() < 0.72 ? 0.2 + R() * 0.16 : 0; }
    q.plan = clock; void off; void ttc;
  };
  const dodge = (q: Actor, off: number) => {
    const o = wayOut(q, off), mate = actors.find((m) => m !== q && m.can && m.person && q.person && m.person.party === q.person.party && m.state === "free" && near(m, q.a.x, q.a.z) < 1.15);
    if (q.mode === "none") { q.brace = 0.001; face(q, 2.9); if (R() < 0.5) noise.gasp(aside(q.a.x), away(q.a.x, q.a.z)); return; }
    noise[R() < 0.5 ? "yelp" : "gasp"](...(([q.woman, aside(q.a.x), away(q.a.x, q.a.z), q.luck]) as unknown as [never, never, never, never])); face(q, 2.6);
    if (mate && (mate.mode === "none" || mate.mode === "")) { const m = ((mate.a.x - s.x) * -course.z + (mate.a.z - s.z) * course.x), side = Math.abs(m) < 1.2; if (side) { shove(mate, "yank", o.x * (1.45 + 0.2 * R()) - course.x * 0.1, o.z * 1.4 - course.z * 0.1, 0.62, 0.75, 0.4, q); mate.push!.t = -0.1; mate.mode = "late"; face(mate, 2.8); } }
    if (q.mode === "late" || mate) shove(q, "leap", o.x * (1.3 + 0.35 * R()) + course.x * 0.2, o.z * 1.3 + course.z * 0.2, 0.55, 0.9, 0.22);
    else { take(q, "hurry"); q.go = { x: q.x + o.x * 2.1 + course.x * 0.5, z: q.z + o.z * 2.1 + course.z * 0.5, pace: 2.7 + q.luck * 0.6 }; q.g.act = "walk"; q.g.stride = clips.runF; }
  };
  /** round whatever stands between them and where they are going */
  const skirt = (q: Actor, x: number, z: number) => {
    const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d; let near0 = 2.2, to = [x, z];
    for (const o of SOLID) { const X = o[0] - q.x, Z = o[1] - q.z; if (Math.abs(X) > 2.6 + o[2] || Math.abs(Z) > 2.6 + o[3] || o[4] > 3.5) continue; const half = Math.abs(uz) * o[2] + Math.abs(ux) * o[3], deep = Math.abs(ux) * o[2] + Math.abs(uz) * o[3], along = X * ux + Z * uz, off = X * uz - Z * ux; if (along < -deep || along - deep > Math.min(d, near0) || Math.abs(off) > half + 0.36) continue; near0 = Math.max(0, along - deep); const e = (Math.abs(off) < 0.08 ? (o[0] > 0 ? 1 : -1) * (uz > 0 ? 1 : -1) : Math.sign(off)) * -1, w = off + e * (half + 0.55), a = Math.max(0.5, along); to = [q.x + ux * a + uz * w, q.z + uz * a - ux * w]; }
    return to;
  };
  const steer = (q: Actor, dt: number, x: number, z: number, pace0: number, stop = 0.12, round = true) => {
    const d = Math.hypot(x - q.x, z - q.z); if (round && d > 0.6) [x, z] = skirt(q, x, z);
    const dx = x - q.x, dz = z - q.z, turn = wrap(Math.atan2(dx, dz) - q.yaw), want = d < stop ? 0 : Math.min(pace0, 0.25 + d * 2.2) * smooth(2.2, 0.5, Math.abs(turn)); if (d >= stop) q.yaw += clamp(turn, -dt * (3 + pace0 * 3), dt * (3 + pace0 * 3));
    q.v += clamp(want - q.v, -9 * dt, 6 * dt); q.x += Math.sin(q.yaw) * q.v * dt; q.z += Math.cos(q.yaw) * q.v * dt; return d < stop;
  };
  /** somewhere in that part of town with room for somebody, and whether one can walk there straight */
  const spot = (n: number) => { const [a, b, c, d] = ZONES[n]; for (let i = 0; i < 6; i++) { const x = n < STREET ? (R() < 0.6 ? -3.4 + R() * 6.8 : (R() < 0.5 ? -1 : 1) * 6.05) : a + R() * (b - a), z = c + R() * (d - c); if (open(x, z, 0.4) && place.sight(x, z, (a + b) / 2, (c + d) / 2) > (n < 9 || n > 12 ? 0.98 : 0)) return { x, z }; } return null; };
  const clear = (x: number, z: number, X: number, Z: number) => place.sight(x, z, X, Z) > 0.99 && !place.touch((x + X) / 2, (z + Z) / 2, 0.3);
  // what people do while nothing happens to them: stand, stroll up and down, or wait for the worst moment to cross
  const habits = (q: Actor, dt: number) => {
    const p = q.person!, h = p.habit, { a, g } = q; if (h.kind === "crowd") { q.x = a.x; q.z = a.z; q.yaw = a.yaw; q.v = a.speed; return; }
    if (h.kind === "stand") { q.x = p.home.x; q.z = p.home.z; q.yaw = p.home.yaw; q.v = 0; }
    else if (h.kind === "along") {
      if ((h.far - q.z) * h.dir > 0) { steer(q, dt, p.home.x, q.z + h.dir * 2, p.pace, 0); q.wait = 0; } else { q.v *= Math.exp(-dt * 6); if ((q.wait += dt) > 2 + q.luck * 3) { h.dir = h.dir > 0 ? -1 : 1; h.far = h.dir > 0 ? -5 - q.luck * 9 : -97 + q.luck * 12; } }
    } else if (h.kind === "wander") {
      // no pavement to keep to: over there, a look round, and somewhere else
      if (Math.hypot(h.x - q.x, h.z - q.z) > 0.4 && q.wait < 14) { steer(q, dt, h.x, h.z, p.pace, 0.3); q.wait += dt; } else { q.v *= Math.exp(-dt * 6); if (q.wait < 14) q.wait = 14; if ((q.wait += dt) > 17 + q.luck * 6) { const to = spot(zone(q.x, q.z)); if (to && clear(q.x, q.z, to.x, to.z)) { h.x = to.x; h.z = to.z; q.wait = 0; } else q.wait = 16.9 + q.luck * 6; } }
    } else {
      const along = (q.x - s.x) * course.x + (q.z - s.z) * course.z; if (q.wait < 2 && ((along > 0 && along < h.wait * (0.6 + 0.05 * Math.max(0, course.v)) && course.v > 1) || (q.wait += dt * 0.08) > 1.9)) q.wait = 2;
      if (q.wait >= 2) { if (Math.abs(h.to - q.x) > 0.15 && q.wait < 2.001) steer(q, dt, h.to, p.home.z, p.pace, 0.1); else { q.v *= Math.exp(-dt * 6); if ((q.wait += dt) > 6 + q.luck * 4) { p.home.x = q.x; p.home.z = q.z; h.to = -Math.sign(q.x) * Math.max(3.6, Math.abs(h.to)); q.wait = 0; } } } else q.v = 0;
    }
    a.x = q.x; a.z = q.z; a.yaw = q.yaw; a.speed = q.v; a.vx = Math.sin(q.yaw) * q.v; a.vz = Math.cos(q.yaw) * q.v; g.act = q.v > 0.12 ? "walk" : "stand";
  };
  /** Over it: off on some business of their own again. */
  const release = (q: Actor) => {
    const p = q.person; if (!p) return; const { a, g } = q, r = R(), cross = r < 0.28, side = Math.sign(a.x) || 1; Object.assign(q, { own: false, state: "free", mode: "", t: 0, wait: 0, do: null, look: null, go: null, film: 0, x: a.x, z: a.z, yaw: a.yaw, v: 0 }); a.soft = q.keep.soft; g.act = "stand"; g.stand = q.keep.stand; g.stride = q.keep.stride;
    p.home = { ...p.home, x: a.x, z: a.z, yaw: a.yaw }; if (zone(a.x, a.z) >= STREET) { p.habit = { kind: "wander", x: a.x, z: a.z }; q.wait = 14 + R() * 4; } else if (cross) p.habit = { kind: "cross", to: -side * (R() < 0.5 ? 6 : 3.8), wait: 12 + R() * 5 }; else { const dir = R() < 0.5 ? 1 : -1; p.home.x = r < 0.72 ? -3.3 + R() * 6.6 : side * 6.05; p.habit = { kind: "along", dir, far: dir > 0 ? -5 - q.luck * 9 : -97 + q.luck * 12 }; }
  };
  const turnTo = (q: Actor, dt: number, x: number, z: number, rate = 3.2) => { const d = wrap(Math.atan2(x - q.x, z - q.z) - q.yaw); q.yaw += clamp(d * Math.min(1, dt * 5), -rate * dt, rate * dt); return Math.abs(d); };

  const think = (q: Actor, dt: number) => {
    const { a, g } = q; q.t += dt;
    if (!q.own && q.person) { habits(q, dt); if (q.own) return; }
    const dx = a.x - s.x, dz = a.z - s.z, along = dx * course.x + dz * course.z, off0 = dx * -course.z + dz * course.x, v = course.v, ttc = v > 0.5 ? Math.max(0, along - 0.85) / v : 9, off = off0 + (q.own ? 0 : ((a.vx || 0) * -course.z) * Math.min(1, ttc) * (g.act === "walk" ? 1 : 0));
    const calm = q.state === "free" || q.state === "watch" || q.state === "rest" || q.state === "leave";
    if (q.brace > 0) q.brace = along < -0.6 ? Math.max(0, q.brace - dt * 1.4) : Math.min(1, q.brace + dt * 7);
    if (q.can && calm && !seated(q) && v > 2.2 && along > 0.2 && along < 26) {
      const inWay = Math.abs(off) < 0.66 + q.luck * 0.2;
      if (inWay && ttc < 2.6 && (!q.mode || clock - q.plan > 4)) decide(q, off, ttc);
      if (inWay && q.mode && honk > 0 && q.mode !== "early" && q.react < ttc && R() < dt * 9) { q.mode = ttc > 1 ? "early" : "late"; q.react = ttc; }
      if (q.mode && inWay && ttc <= q.react && !q.brace) dodge(q, off);
      if (along < 13 && (q.luck < 0.7 || heat > 1)) g.glance = Math.max(g.glance, 0.5);
    }
    if (!q.own) return;
    if (q.state === "hurry") { if (steer(q, dt, q.go!.x, q.go!.z, q.go!.pace) || q.t > 1.9) { g.stride = q.keep.stride; watch(q, s.x, s.z, 3 + q.luck * 3); if (q.luck > 0.35) { q.do = q.luck > 0.6 ? "laugh" : "wave"; q.doing = -0.35; } face(q, null); } }
    else if (q.state === "shove") {
      const p = q.push!; p.t += dt; const u = clamp(p.t / p.long, 0, 1), e = p.kind === "back" ? u * u * (3 - 2 * u) : 1 - (1 - u) ** 2.4, x = p.x + p.dx * e, z = p.z + p.dz * e; a.vx = dt > 0 ? (x - q.x) / dt : 0; a.vz = dt > 0 ? (z - q.z) / dt : 0; q.x = x; q.z = z;
      if (p.t > p.long + 0.45) { const kind = p.kind; q.push = null; watch(q, s.x, s.z, 3.5 + q.luck * 2); if (kind !== "back") { q.do = q.luck < 0.3 ? "wave" : q.luck < 0.62 ? "laugh" : "gasp"; q.doing = -0.25; face(q, null); } }
    } else if (q.state === "watch") {
      const at = q.film && q.look ? q.look : q.do === "wave" ? s : q.look ?? s; if (q.t > 0.12) turnTo(q, dt, at.x, at.z); q.v *= Math.exp(-dt * 9);
      if (q.t > q.wait) { if (q.film) { q.film = 0; g.hold = q.keep.hold; g.stand = q.keep.stand; } q.state = "rest"; q.t = 0; }
    } else if (q.state === "leave") {
      g.act = "walk"; if (steer(q, dt, q.go!.x, q.go!.z, q.go!.pace) || q.t > 14) { const tired = q.go!.sit; q.go = null; q.state = tired && q.t < 14 ? "sit" : "rest"; q.t = 0; g.stride = q.keep.stride; }
    } else if (q.state === "sit") {
      // turn to the road, then down onto the kerb
      q.v = 0; if (g.act !== "kerb") { g.act = "stand"; if (turnTo(q, dt, 0, q.z, 4.5) < 0.12 && q.t > 0.5) { read(q.k, herd.joints, q.i, f); capture(q.k, f, live); copy(q.pose, live); Object.assign(g, { act: "kerb", seat: 0.02, hold: null, snap: true, blend: 0 }); q.t = 0; } } else if (q.t > 1.15) { q.state = "rest"; q.t = 0; }
    } else if (q.state === "rest") { q.v *= Math.exp(-dt * 8); if (q.v < 0.05) { if (g.act !== "kerb") g.act = "stand"; } if (q.look) { if (turnTo(q, dt, q.look.x, q.look.z) < 0.25) q.look = null; } if (q.person && !q.aids && g.act !== "kerb" && q.t > 2 + q.luck * 5) { release(q); return; } }
    else if (q.state === "aid") {
      const m = q.aids!; if (m?.state === "sore") q.clear += dt; if (!m || (standing(m) && (m.state !== "sore" || q.clear > 2.3))) { q.aids = null; q.do = null; if (m) m.helper = null; watch(q, m ? m.a.x : s.x, m ? m.a.z : s.z, 4); q.film = 0; }
      else if (q.t > q.wait) {
        const w = m.up ? m.up.yaw : 0, mx = m.a.x, mz = m.a.z, o = m.up ? (q.post ||= m.helper !== q && m.helper?.post ? -m.helper.post : (q.x - mx) * Math.cos(w) - (q.z - mz) * Math.sin(w) >= 0 ? 1 : -1) : 0;
        let tx = mx, tz = mz; if (m.up) { const wide = 0.86, on = 0.06; tx = m.up.x + Math.cos(w) * o * wide + Math.sin(w) * on; tz = m.up.z - Math.sin(w) * o * wide + Math.cos(w) * on; } else { const d = Math.hypot(q.x - mx, q.z - mz) || 1; tx = mx + ((q.x - mx) / d) * 1.25; tz = mz + ((q.z - mz) / d) * 1.25; }
        const far = Math.hypot(tx - q.x, tz - q.z); g.act = "walk"; if (far > 0.2) { steer(q, dt, tx, tz, 2.5, 0.14, far > 2); q.do = null; } else { q.v *= Math.exp(-dt * 10); turnTo(q, dt, mx, mz, 5); if (!q.do && q.v < 0.3) { q.do = "crouch"; q.doing = 0; } }
      }
    } else if (q.state === "fetch") {
      // the hat, or the phone, is lying where it fell: limp over and pick it up
      const b = q.item; a.hurt = 4; if (!b || !thrown.live.includes(b) || q.t > 13) { q.item = null; q.state = "sore"; q.sores = []; q.do = null; }
      else if (q.do === "pick") q.v *= Math.exp(-dt * 12);
      else { const d = Math.hypot(b.x[0] - q.x, b.x[2] - q.z) || 1, tx = b.x[0] - ((b.x[0] - q.x) / d) * 0.36, tz = b.x[2] - ((b.x[2] - q.z) / d) * 0.36; g.act = "walk"; if (d > 0.5) steer(q, dt, tx, tz, 0.8, 0.08, false); else { q.v *= Math.exp(-dt * 10); if (turnTo(q, dt, b.x[0], b.x[2], 4) < 0.2 && q.v < 0.12) { g.act = "stand"; q.do = "pick"; q.doing = 0; q.got = -1; } } }
    } else if (q.state === "sore") { if (q.sores[0] === "wave") turnTo(q, dt, s.x, s.z, 2.4); q.v = 0; }
    // nobody stands in anybody else
    if (q.state === "aid" || q.state === "watch" || q.state === "rest" || q.state === "fetch") for (const m of actors) { if (m === q || m.a.group.parked) continue; const X = q.x - m.a.x, Z = q.z - m.a.z, d = Math.hypot(X, Z), room0 = q.aids === m || (q.aids && m.aids === q.aids) || !standing(m) ? 0.8 : 0.6; if (d < room0 && d > 1e-3 && m.g.act !== "kerb") { const by = Math.min(room0 - d, dt * 1.1); q.x += (X / d) * by; q.z += (Z / d) * by; } }
    a.x = q.x; a.z = q.z; a.yaw = q.yaw; a.speed = q.state === "shove" ? 0 : q.v;
  };
  // ---- always somebody about: whoever is out of sight and far behind turns up, out of sight, where the street has gone quiet
  const sight = new T.Frustum(), whole = new T.Matrix4(), ball = new T.Sphere(new T.Vector3(), 1.8);
  const hidden = (x: number, z: number, far = 8) => { ball.center.set(x, 0.95, z); return away(x, z) > far && !sight.intersectsSphere(ball); };
  let tick = 0; const mover0 = () => {
    if (model.more.crash?.on) tick = clock + 1.8; // the crash has a camera of its own
    if (clock < tick) return; tick = clock + 0.35; const cam = ctx.camera; sight.setFromProjectionMatrix(whole.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const full = ZONES.map(() => 0), gone = ZONES.map(([a, b, c, d]) => Math.hypot(Math.max(a - s.x, 0, s.x - b), Math.max(c - s.z, 0, s.z - d))), score = (b: number) => full[b] + gone[b] * 0.035; for (const q of actors) if (!q.a.group.parked) full[zone(q.a.x, q.a.z)]++;
    let from: Actor | null = null; for (const q of actors) if (q.can && q.person && !q.aids && !q.helper && (q.state === "free" || q.state === "rest" || q.state === "watch" || q.state === "leave") && herd.seen[q.i] < 0 && hidden(q.a.x, q.a.z, 13)) { if (q.state === "rest" && q.g.act === "kerb" && q.t > 8) { q.g.snap = true; q.g.blend = 0; release(q); } if (!from || score(zone(q.a.x, q.a.z)) > score(zone(from.a.x, from.a.z))) from = q; }
    if (!from) return; const order = full.map((_, b) => b).sort((a, b) => score(a) - score(b));
    for (const b of order.slice(0, 4)) { if (score(zone(from.a.x, from.a.z)) - score(b) < 1.7) return; for (let n = 0; n < 4; n++) { const to = spot(b); if (!to) continue; const { x, z } = to; if (!hidden(x, z, 9) || actors.some((q) => near(q, x, z) < 1.2)) continue; move(from, x, z); return; } }
  };
  const move = (q: Actor, x: number, z: number) => {
    for (const b of [...thrown.live]) if (b.from.person === q.i || b.index === q.held) thrown.back(b); q.g.hold = q.keep.hold; Object.assign(q.a, { x, z, yaw: x > 0 ? -1.5 : 1.5, speed: 0, hurt: 0 }); Object.assign(q, { sores: [], item: null, brace: 0 }); release(q); q.g.snap = true; face(q, null); // one of the others will pass that way later
    if (q.marks && herd.marks) { (herd.marks.image.data as Float32Array).fill(0, slot[q.i] * MARKS * 4, (slot[q.i] + 1) * MARKS * 4); herd.marks.needsUpdate = true; q.marks = 0; }
  };
  town!.move = (dt) => { if (dt <= 0) return; clock += dt; honk = ctx.ride.horn > 0.5 ? 1 : Math.max(0, honk - dt); { const back = s.speed < 0 ? -1 : 1; course.v = Math.abs(s.speed); course.x = -Math.sin(model.more.course) * back; course.z = -Math.cos(model.more.course) * back; } heat = Math.max(0, heat - dt * 0.12); 
    for (const q of actors) if (q.own || (q.person && q.person.habit.kind !== "crowd")) { q.a.x = q.x; q.a.z = q.z; q.a.yaw = q.yaw; } // the strolling crowd would take them back to where they used to walk
    mover0(); for (const q of actors) think(q, dt); };

  // ---- a blow
  const own = (q: Actor, index: number, kind: Kind, bone: number, v: number[], w: number[]) => { if (index < 0 || thrown.live.some((b) => b.index === index)) return; thrown.toss(kind, index, bone, v, w); };
  const down = (q: Actor, dt: number, blow: { fx: number; fz: number; speed: number; off: number }, byScooter: boolean) => {
    const { g, a, i } = q; read(q.k, herd.joints, i, f); read(q.k, herd.past.image.data as Float32Array, i, past); let jump = 0; for (let m = 0; m < 69; m++) jump = Math.max(jump, Math.abs(f.p[m] - past.p[m])); const r = new Ragdoll(q.k, !!g.look.pack);
    r.seize(f, dt > 0 && jump < 0.25 ? past : null, dt, 0, 0); q.top = r.middle.y + ceiling(blow.speed); q.item = null; const how = launch(r, { ...blow, luck: R() });
    const hvx = blow.fx * blow.speed, hvz = blow.fz * blow.speed, held = g.hold, hard = blow.speed > 3.2;
    if (held && q.held >= 0) { own(q, q.held, held as Kind, 0, [hvx * 0.5 + (R() - 0.5) * 1.2, 0.5 + R() * 0.6, hvz * 0.5 + (R() - 0.5) * 1.2], [R() * 9 - 4.5, R() * 6 - 3, R() * 9 - 4.5]); const h = (held === "tote" ? B.handL : B.handR) * 3; if (held === "popcorn") thrown.spill("popcorn", f.p[h], f.p[h + 1] + 0.08, f.p[h + 2], hvx * 0.6, 1, hvz * 0.6, few ? 20 : 46); if (held === "cup") thrown.spill("cup", f.p[h], f.p[h + 1] + 0.08, f.p[h + 2], hvx * 0.6, 0.8, hvz * 0.6, few ? 12 : 24); }
    if (q.hat >= 0 && hard && R() < 0.88) own(q, q.hat, "hat", B.head, [hvx * 0.34 - how.side * blow.fz * 0.6, 0.25 + R() * 0.45, hvz * 0.34 + how.side * blow.fx * 0.6], [(R() - 0.5) * 5, (R() - 0.5) * 7, (R() - 0.5) * 5]);
    if (q.shades >= 0 && hard && R() < 0.85) own(q, q.shades, "shades", B.head, [hvx * 0.45 + (R() - 0.5), 0.2 + R() * 0.4, hvz * 0.45 + (R() - 0.5)], [(R() - 0.5) * 9, (R() - 0.5) * 9, (R() - 0.5) * 9]);
    g.hold = null; g.act = "sit"; g.seat = 0; if (q.aids) { q.aids.helper = null; q.aids = null; } q.helper = null; q.do = null; q.push = null; q.brace = 0; q.film = 0; q.mode = "none"; q.item = null;
    take(q, "down"); q.doll = r; q.up = null; q.landed = false; q.hold.fill(0); face(q, 3); noise.yelp(q.woman, aside(a.x), away(a.x, a.z), q.luck);
    const force = clamp(blow.speed / 8, 0, 1), P = r.x; count++; heat += byScooter ? 1 : 0.3;
    if (byScooter) { sorry.t = 0; sorry.who = q; say.owe(); for (const h of hits) h({ x: P[6], y: P[7], z: P[8], force, count }); shake(0.25 + force * 0.75); noise.hit(blow.speed, clamp(blow.off * 0.3, -1, 1)); noise.scrape(clamp(blow.off * 0.3, -1, 1)); knock(-(Math.sign(blow.off) || 1), blow.speed); if (blow.speed > 5 && rest <= 0 && !ctx.calm) { slow = 0.5; rest = 4.5; } }
    alarm(q);
  };
  // ---- what everyone else makes of it
  const alarm = (v: Actor) => {
    const { x, z } = v.a, others = actors.filter((q) => q !== v && q.can && !seated(q) && standing(q) && q.state !== "shove" && q.state !== "hurry" && !q.aids && !q.push && !q.brace && near(q, x, z) < 15).sort((a, b) => near(a, x, z) - near(b, x, z) - (a.person && v.person && a.person.party === v.person.party ? 9 : 0) + (b.person && v.person && b.person.party === v.person.party ? 9 : 0));
    const ahead = (q: Actor) => { const d = (q.a.x - s.x) * course.x + (q.a.z - s.z) * course.z; return d > 0 && Math.abs((q.a.x - s.x) * course.z - (q.a.z - s.z) * course.x) < 1.6; };
    const friend = others.find((q) => !ahead(q) && (q.person && q.person.party === v.person?.party ? near(q, x, z) < 9 : near(q, x, z) < 10 && q.state !== "sore" && q.g.act !== "kerb"));
    if (friend) { take(friend, "aid"); friend.aids = v; friend.post = friend.clear = 0; v.helper = friend; friend.wait = 0.35 + R() * 0.35; friend.do = null; friend.doing = 0; friend.go = null; friend.g.hold = friend.g.hold === "tote" ? "tote" : null; friend.g.act = "stand"; friend.g.stand = idle(friend); face(friend, 2.7); }
    others.forEach((q, n) => {
      if (q === friend || q.state === "sore" || q.state === "leave" || ahead(q)) return; const d = near(q, x, z); q.g.glance = 0.1;
      if (!q.g.kid && n > 5 && R() < 0.4) return;
      if (d < 2.6 && Math.abs(q.a.x) < 5) { const l = d || 1; shove(q, "back", ((q.a.x - x) / l) * 0.6, ((q.a.z - z) / l) * 0.6, 0.75, 0.35, -0.12); q.look = { x, z }; return; }
      const phone = q.g.gear === "phone" && R() < 0.5; watch(q, x, z, 6 + R() * 4); q.wait += 0;
      if (phone) { q.film = 1; q.g.hold = "phone"; q.g.stand = clips[q.woman ? "photoF" : "photoM"]; } else if (!q.g.hold || q.g.hold === "tote") { const r = R(); if (r < 0.4) { q.do = "gasp"; q.doing = -0.15 - R() * 0.5 - d * 0.02; face(q, 2.2); } else if (r < 0.72) { q.do = "laugh"; q.doing = -1.3 - R() * 1.6; } else face(q, 2.2); }
    });
  };

  // ---- laying things over the living
  const overlay = (q: Actor, dt: number) => {
    const { i, a, g } = q; if (herd.seen[i] < 0 && herd.shade[i] < 0) { if (q.state === "steady" && q.t > 0.7) { q.state = "sore"; q.t = 0; } if (q.do === "pick") { if ((q.doing += dt) > PICK.home) { if (q.item) { if (q.item.kind !== "hat") g.hold = q.keep.hold; thrown.back(q.item); q.item = null; } q.do = null; } } else if (q.do && !q.aids && (q.doing += dt) > 1.5) q.do = null; return; }
    const busy = q.push || q.do || q.brace > 0 || (q.state === "sore" && q.sores.length) || q.state === "steady" || (q.state === "sit" && g.act === "kerb"); if (!busy) { q.feet.on = false; return; }
    const o = i * BONES * 12; if (herd.joints[o + 3] + herd.joints[o + 7] * 3 + herd.joints[o + 1] === q.stamp) return;
    read(q.k, herd.joints, i, f); capture(q.k, f, live); const { c } = live, floor = ground.height(a.x, a.z), yaw = a.yaw;
    if (q.state === "steady") {
      const u = q.t / 0.7; if (u >= 1) { q.state = "sore"; q.t = 0; } const w = smooth(0, 1, u); mix(mixed, q.pose, live, w);
      for (let e = 0; e < 2; e++) { const p = smooth(e * 0.42, 0.55 + e * 0.42, u), lift = Math.sin(Math.PI * p) * 0.035; for (const [at, n] of [[C.foot, 3], [C.footUp, 3], [C.footFore, 3]] as const) for (let m = 0; m < n; m++) mixed.c[at + e * 3 + m] = q.pose.c[at + e * 3 + m] + (c[at + e * 3 + m] - q.pose.c[at + e * 3 + m]) * p; mixed.c[C.foot + e * 3 + 1] += lift; }
      copy(live, mixed);
    } else if (q.state === "sit") {
      const u = clamp(q.t / 1.15, 0, 1), w = smooth(0.08, 0.95, u); mix(mixed, q.pose, live, w); bow(q.k, mixed.c, yaw, 0.42 * Math.sin(Math.PI * w), 0, 0, true);
      for (let e = 0; e < 2; e++) { const p = smooth(e * 0.3, 0.45 + e * 0.3, u); for (const at of [C.foot, C.footUp, C.footFore]) for (let m = 0; m < 3; m++) mixed.c[at + e * 3 + m] = q.pose.c[at + e * 3 + m] + (c[at + e * 3 + m] - q.pose.c[at + e * 3 + m]) * p; mixed.c[C.foot + e * 3 + 1] += Math.sin(Math.PI * p) * 0.07; }
      copy(live, mixed);
    } else {
      if (q.push) {
        const p = q.push, u = p.t / p.long, w = smooth(-0.02, 0.14, p.t) * smooth(p.long + 0.45, p.long * 0.75, p.t), l = Math.hypot(p.dx, p.dz) || 1, dx = p.dx / l, dz = p.dz / l, fore = dx * Math.sin(yaw) + dz * Math.cos(yaw), left = dx * Math.cos(yaw) - dz * Math.sin(yaw), over = p.bend * w * (p.kind === "leap" ? Math.cos(clamp(u, 0, 1) * 3.4) : 1);
        bow(q.k, c, yaw, fore * over + 0.1 * w, 0, left * over); c[1] -= 0.07 * w * q.g.size; if (p.kind === "leap") c[1] += Math.sin(Math.PI * clamp(u * 1.3, 0, 1)) * 0.06; fling(q.k, c, yaw, w * p.arms, p.t, q.luck);
        q.feet.tread(q.k, c, dt, a.vx * (u < 1 ? 1 : 0), a.vz * (u < 1 ? 1 : 0), ground.height, floor, p.kind === "back" ? 1 : 1.25);
        // held by the arm and pulled out of the way
        if (p.by && p.by.push) { const m = p.by, d = Math.hypot(m.a.x - a.x, m.a.z - a.z) || 1, e = ((m.a.x - a.x) * Math.cos(yaw) - (m.a.z - a.z) * Math.sin(yaw)) > 0 ? 0 : 1, h = C.hand + e * 3, k = w * smooth(1.6, 1.1, d); c[h] += (a.x + (m.a.x - a.x) * 0.55 - c[h]) * k; c[h + 1] += (floor + 1.12 - c[h + 1]) * k; c[h + 2] += (a.z + (m.a.z - a.z) * 0.55 - c[h + 2]) * k; m.look = { x: a.x, z: a.z }; }
        const pal = actors.find((m) => m.push?.by === q); if (pal) { const e = ((pal.a.x - a.x) * Math.cos(yaw) - (pal.a.z - a.z) * Math.sin(yaw)) > 0 ? 0 : 1, d = Math.hypot(pal.a.x - a.x, pal.a.z - a.z), h = C.hand + e * 3, k = w * smooth(1.6, 1.1, d); c[h] += (a.x + (pal.a.x - a.x) * 0.62 - c[h]) * k; c[h + 1] += (floor + 1.16 - c[h + 1]) * k; c[h + 2] += (a.z + (pal.a.z - a.z) * 0.62 - c[h + 2]) * k; }
      } else if (q.brace > 0) flinch(q.k, c, yaw, smooth(0, 1, q.brace), wrap(Math.atan2(s.x - a.x, s.z - a.z) - yaw));
      if (q.do && !q.push) {
        if (q.do === "laugh" && q.doing < 0 && q.doing + dt >= 0) { noise.laugh(q.woman, aside(a.x), away(a.x, a.z)); face(q, 1.15); } q.doing += dt; const m = q.aids; let long = LONG[q.do], at: number[] | undefined; if (q.do === "pick" && q.item) at = q.item.x; if (m && (q.do === "crouch" || q.do === "help" || q.do === "show")) { read(m.k, herd.joints, m.i, past); const e = Math.hypot(past.p[24] - a.x, past.p[26] - a.z) < Math.hypot(past.p[36] - a.x, past.p[38] - a.z) ? 24 : 36, el = e + 3; at = [0, 1, 2].map((n) => past.p[e + n] * 0.55 + past.p[el + n] * 0.45); const high = past.p[e + 1] - floor; q.do = high < 0.75 ? "crouch" : high < 1.2 ? "help" : "show"; long = 99; }
        const w = smooth(0, 0.35, q.doing) * smooth(long, long - 0.4, q.doing) * (q.do === "show" ? smooth(1.9, 1.2, q.clear) : 1), side = at ? ((at[0] - a.x) * Math.cos(yaw) - (at[2] - a.z) * Math.sin(yaw) > 0 ? 1 : -1) : g.hold && g.hold !== "tote" ? 1 : -1; gesture(q.do, q.k, c, yaw, Math.max(0, q.doing), w, side, at); if (q.doing > long) { q.do = null; if (q.state === "watch") face(q, null); }
      }
      if (q.state === "sore" && q.sores.length) { const kind = q.sores[0], long = LONG[kind], w = smooth(0, 0.38, q.t) * smooth(long, long - 0.42, q.t); gesture(kind, q.k, c, yaw, q.t, w, kind === "wave" ? -1 : q.side); if (kind === "dizzy") { const a0 = q.t * 3.6, X = Math.cos(yaw) * Math.sin(a0) * 0.12 * w, Z = -Math.sin(yaw) * Math.sin(a0) * 0.12 * w; c[C.foot] += X; c[C.foot + 2] += Z; c[C.foot + 3] += X; c[C.foot + 5] += Z; q.feet.tread(q.k, c, dt, 0, 0, ground.height, floor); } else q.feet.on = false; }
    }
    solve(q.k, live, f); write(q.k, f, herd.joints, i);
    if (q.do === "pick" && q.item && q.doing > PICK.grab) { const e = B.handR * 3, u = smooth(PICK.home - 0.45, PICK.home, q.doing), hatted = q.item.kind === "hat"; thrown.carry(q.item, i, f.p[e], f.p[e + 1] - (hatted ? 0.06 : 0.09), f.p[e + 2], hatted ? u : 0); if (q.doing > PICK.home) { const phone = !hatted; thrown.back(q.item); q.item = null; if (phone) { g.hold = q.keep.hold; } } } q.stamp = herd.joints[o + 3] + herd.joints[o + 7] * 3 + herd.joints[o + 1]; herd.pose.needsUpdate = true;
  };

  // ---- the fallen
  const world: World = { height: road.height, kerb: road.kerbDistance, solids: SOLID, mover: null };
  const mover = { x: 0, y: 0, z: 0, heading: 0, vx: 0, vz: 0, spin: 0, boxes: SCOOTER };
  const settle = (q: Actor) => {
    const r = q.doll!; capture(q.k, f, q.pose);
    // where it hurts is where they landed hardest; that is also what gets dirty
    const rank = r.dots.map((d, n) => ({ d, n, v: r.rub[n] * (d.b < 3 ? 1.8 : 1) })).sort((a, b) => b.v - a.v), sum = (b: number[]) => rank.reduce((t, e) => t + (b.includes(e.d.b) ? e.v : 0), 0), head = sum([3]) * 3.2, hip = sum([0, 1]) * 0.8, knee = sum([10, 11, 13, 14]) * 0.62, elbow = sum([4, 5, 7, 8]) * 0.75, most = Math.max(head, hip, knee, elbow, 0.01);
    q.mark = head === most ? "head" : knee === most ? "knee" : elbow === most ? "elbow" : "hip"; const L = sum(q.mark === "knee" ? [10, 11] : [4, 5]), Rr = sum(q.mark === "knee" ? [13, 14] : [7, 8]); q.side = q.mark === "head" || q.mark === "hip" ? (q.luck < 0.5 ? 1 : -1) : L > Rr ? 1 : -1;
    let n = 0; for (const e of rank) { if (n > 2 || e.v < 0.05) break; if (e.d.b === 12 || e.d.b === 15 || e.d.b === 6 || e.d.b === 9 || e.d.b === 3) continue; r.mark(e.n, V); stain(q, 0, 0.62 + Math.min(0.36, e.v * 0.4), V[0], V[1], V[2]); n++; }
    const j = q.k.j; if (knee > 0.12) { const b = sum([13, 14]) > sum([10, 11]) ? 20 : 16; stain(q, 1, 0.9, j[b * 3], j[b * 3 + 1] + 0.01, j[b * 3 + 2] + 0.05); } if (elbow > 0.12) { const b = sum([7, 8]) > sum([4, 5]) ? 13 : 9; stain(q, 1, 0.8, j[b * 3], j[b * 3 + 1], j[b * 3 + 2] - 0.03); }
    q.up = rise(q.k, q.pose, road.height, q.luck * 9 + count, q.mark as "head" | "hip" | "knee" | "elbow", 0.45 + R() * 0.55); q.state = "rise"; q.t = 0; q.hold.fill(0); q.doll = null; face(q, -0.6);
    q.sores = [q.mark, "dust", ...((count % 3 === 0 ? ["laugh"] : count % 3 === 1 ? ["wave"] : []) as Sore[])];
  };
  const m4 = new T.Matrix4(), at = new T.Vector3(), quat = new T.Quaternion(), big = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  const blob = (x: number, y: number, z: number, wide: number) => { const n = spots.count; if (n >= spots.instanceMatrix.count) return; const h = ground.height(x, z), k = 1 - clamp((y - h - 0.08) / 0.75, 0, 1); if (k < 0.03) return; m4.compose(at.set(x, h + 0.011, z), quat.identity(), big.set(wide * (1.35 - 0.35 * k), 1.55 * k * k, wide * (1.35 - 0.35 * k))); spots.setMatrixAt(n, m4); spots.count = n + 1; spots.instanceMatrix.needsUpdate = true; };
  const shade = () => { for (const [b, w] of [[1, 0.62], [5, 0.6], [6, 0.34], [16, 0.3], [20, 0.3], [17, 0.26], [21, 0.26], [9, 0.22], [13, 0.22], [10, 0.18], [14, 0.18]] as const) blob(f.p[b * 3], f.p[b * 3 + 1] - 0.05, f.p[b * 3 + 2], w); };

  // ---- the scooter goes through nobody
  const hittable = (q: Actor) => standing(q) && q.can && !seated(q) && !q.a.group.parked && !(q.state === "shove" && q.push && q.push.t < 0.12 && q.push.kind === "stumble");
  const LEGS = [B.thighL, B.calfL, B.footL, B.toeL, B.thighR, B.calfR, B.footR, B.toeR], away2 = frame();
  const touches = (q: Actor, x: number, z: number, cs: number, sn: number, lead: number) => {
    read(q.k, herd.joints, q.i, away2); const { p } = away2, y0 = ground.height(q.a.x, q.a.z); let hit = false;
    const at = (X: number, Y: number, Z: number, r: number) => { const dx = X - x, dz = Z - z, l = cs * dx - sn * dz, m = sn * dx + cs * dz + lead, y = Y - y0; for (const [bx, by, bz, hx, hy, hz] of SCOOTER) { const a = Math.max(0, Math.abs(l - bx) - hx), b = Math.max(0, Math.abs(y - by) - hy), d = Math.max(0, Math.abs(m - bz) - hz); if (a * a + b * b + d * d < r * r) { hit = true; return; } } };
    for (let e = 0; e < 8 && !hit; e++) { const b = LEGS[e] * 3; at(p[b], p[b + 1], p[b + 2], e % 4 === 0 ? 0.08 : 0.05); if (e % 4 < 2) at((p[b] + p[b + 3]) / 2, (p[b + 1] + p[b + 4]) / 2, (p[b + 2] + p[b + 5]) / 2, e % 4 ? 0.055 : 0.075); }
    if (!hit) at(p[3], p[4], p[5], 0.13); if (!hit) at(p[15], p[16], p[17], 0.13); if (hit) return 2; for (const b of [B.handL, B.handR]) { at(p[b * 3], p[b * 3 + 1], p[b * 3 + 2], 0.045); at(p[b * 3 - 3], p[b * 3 - 2], p[b * 3 - 1], 0.05); } return hit ? 1 : 0; // 2: square on; 1: only an arm was caught
  };
  /** After everybody has moved: the ground each person near the scooter takes up, to be kept clear of until the next frame. */
  const PARTS = [[1, 0.13], [5, 0.15], [6, 0.11], [9, 0.05], [10, 0.05], [13, 0.05], [14, 0.05], [16, 0.07], [17, 0.06], [18, 0.04], [20, 0.07], [21, 0.06], [22, 0.04]] as const;
  const outline = () => {
    solids.length = 0; for (const q of actors) {
      if (q.a.group.parked || q.a.group.fade < 0.5 || away(q.a.x, q.a.z) > 9) continue; if (away(q.a.x, q.a.z) > 2.4) { solids.push({ x: q.a.x, z: q.a.z, r: -1, q }); continue; }
      read(q.k, herd.joints, q.i, away2); const { p } = away2; for (const [b, r] of PARTS) if (p[b * 3 + 1] - s.y < 1.45 + r) solids.push({ x: p[b * 3], z: p[b * 3 + 2], r, q });
    }
  };
  let slip = 0; const before = model.more.solid;
  model.more.solid = (dt) => {
    before?.(dt);
    const { more } = model; if (more.mode !== "ride") { more.gaze = null; more.sorry = 0; more.top = 99; return; }
    // what the rider does about it: brakes, looks round at them, and puts up a hand
    sorry.t += dt; const w = sorry.who, rel = w ? wrap(Math.atan2(s.x - w.a.x, s.z - w.a.z) - s.heading) : 0; more.gaze = w && sorry.t > 0.1 && sorry.t < 2.3 ? clamp(rel, -1.15, 1.15) : null; more.sorry = w && sorry.t > 0.6 && sorry.t < 1.75 && Math.abs(s.steer) < 0.6 ? 0.8 : 0;
    more.top = 99; const cs = Math.cos(s.heading), sn = Math.sin(s.heading), fast = Math.abs(s.speed), on = s.speed < 0 ? -1 : 1; slip *= Math.exp(-dt * 2.4); s.x += cs * slip * dt; s.z -= sn * slip * dt;
    for (const o of solids) {
      const dx = o.x - s.x, dz = o.z - s.z, l = cs * dx - sn * dz, m = sn * dx + cs * dz, { q } = o; // l: to the right of the scooter; m: behind it
      if (q.state !== "free" && (!standing(q) || q.state === "aid" || q.state === "sore" || q.state === "fetch") && m * on < -0.7 && m * on > -0.7 - fast * 0.7 && Math.abs(l) < 0.7) { // nobody rides on at somebody who is down: he slows and goes round
        more.top = Math.min(more.top, 3 + Math.max(0, -m * on - 1.2) * 1.2); if (dt > 0) { const way = Math.abs(l) > 0.15 ? -Math.sign(l) : Math.sign(-s.x * cs) || 1; slip += (way * 1.5 - slip) * Math.min(1, dt * 5); }
      }
      if (o.r < 0 || (hittable(q) && fast >= (s.speed < 0 ? 1.2 : 2.3) && q.state !== "aid")) continue;
      const x = clamp(l, -FOOT[0], FOOT[0]), z = clamp(m, -FOOT[1], FOOT[2]); let nx = x - l, nz = z - m, d = Math.hypot(nx, nz), deep = o.r - d;
      if (d < 1e-6) { const ex = FOOT[0] - Math.abs(l), front = m + FOOT[1], back = FOOT[2] - m; d = 1; if (ex < front && ex < back) { nx = -Math.sign(l) || 1; nz = 0; deep = ex + o.r; } else if (front < back) { nx = 0; nz = 1; deep = front + o.r; } else { nx = 0; nz = -1; deep = back + o.r; } }
      if (deep <= 0) continue; nx /= d; nz /= d; const wx = cs * nx + sn * nz, wz = -sn * nx + cs * nz; s.x += wx * deep; s.z += wz * deep;
      const v = q.doll?.v, into = nz * s.speed + (v && q.state === "down" ? Math.min(0, v[0] * wx + v[2] * wz) : 0); if (into > 0) { if (into > 1.2) { more.jolt = Math.max(more.jolt, 0.5); more.diving -= into * 0.12; } s.speed -= Math.sign(nz) * into * Math.min(1, Math.abs(nz) * 1.05); const way = Math.abs(l) > 0.12 ? -Math.sign(l) : Math.sign(-s.x * cs) || 1; if (Math.abs(nz) > 0.5) slip = way * 1.5; }
    }
  };
  const step = (c: Contact) => {
    const { dt } = c; thrown.update(dt, c);
    rest = Math.max(0, rest - c.real); slow = Math.max(0, slow - c.real); pace.scale += ((slow > 0 ? 0.6 : 1) - pace.scale) * (1 - Math.exp(-c.real * (slow > 0 ? 26 : 6))); if (pace.scale > 0.995) pace.scale = 1;
    if (dt <= 0) return;
    Object.assign(mover, { x: c.x, y: c.y, z: c.z, heading: c.heading, vx: c.vx, vz: c.vz }); let falling = actors.reduce((n, q) => n + (q.state === "down" ? 1 : 0), 0);
    const cs = Math.cos(c.heading), sn = Math.sin(c.heading);
    // who has been met: bumper against shins, basket and bars against hips, never the empty air in front of them
    if (Math.abs(c.speed) > 0.3) for (const q of actors) {
      const dx = q.a.x - c.x, dz = q.a.z - c.z; if (Math.abs(dx) > 1.6 || Math.abs(dz) > 1.6 || !hittable(q)) continue; const how = touches(q, c.x, c.z, cs, sn, c.speed * dt * 0.5); if (!how) continue;
      const v = Math.hypot(c.vx, c.vz) || 1e-3, fx = c.vx / v, fz = c.vz / v, off = (dx * -fz + dz * fx) / 0.5, o = Math.sign(off || 1);
      if (v < (c.speed < 0 ? 1.2 : 2.3) || how === 1 || falling >= CAP) { if (q.state === "shove" && q.push!.t < 0.5) continue; const far = 0.42 + v * 0.14; shove(q, "stumble", fx * far * 0.75 + -fz * o * far, fz * far * 0.75 + fx * o * far, 0.55 + 0.1 * R(), 0.72, 0.42); if (v > 0.8) { noise.hit(Math.min(v, 3), off * 0.2); noise.yelp(q.woman, aside(q.a.x), 1.5, q.luck); s.speed *= how === 1 ? 0.94 : 0.82; model.more.jolt = Math.max(model.more.jolt, 0.35); } face(q, 2.6); continue; }
      down(q, dt, { fx, fz, speed: c.speed < 0 ? Math.max(v, 2.9) : v, off: clamp(off, -1, 1) }, true); falling++;
    }
    for (const q of actors) {
      if (q.state === "down") {
        const r = q.doll!, was = r.landed, vy = r.v[7]; muscles(r, { seed: q.luck * 9, hard: 1, sharp: q.luck, low: true }, road.height(r.x[0], r.x[2])); world.mover = r.age < 6 && away(r.x[0], r.x[2]) < 2.6 ? mover : null; r.tame(q.top); r.run(dt, world); noise.body(r, aside(r.x[0]), away(r.x[0], r.x[2])); r.tame(q.top); r.give(f); write(q.k, f, herd.joints, q.i); herd.pose.needsUpdate = true; q.x = q.a.x = f.p[3]; q.z = q.a.z = f.p[5]; q.a.speed = 0;
        if (!was && r.landed) { const hard = Math.min(6, Math.abs(vy) + 1.2); noise.land(hard, aside(q.x), away(q.x, q.z)); if (!q.landed) { noise.oof(q.woman, aside(q.x), away(q.x, q.z), q.luck); face(q, -0.5); } thrown.dust(r.x[0], road.height(r.x[0], r.x[2]), r.x[2], hard); q.landed = true; }
        // somebody tumbling takes the next one with them
        if (r.age < 1.1) { const vx = r.v[6], vz = r.v[8], v = Math.hypot(vx, vz); if (v > 1.6) for (const m of actors) if (m !== q && m.can && standing(m) && !seated(m) && near(m, r.x[6], r.x[8]) < 0.46 && !(m.state === "shove" && m.push!.t < 0.4)) { const fx = vx / v, fz = vz / v; if (v > 2.7 && falling < CAP) { down(m, dt, { fx, fz, speed: Math.min(3.6, v * 0.8), off: R() * 1.2 - 0.6 }, false); falling++; } else shove(m, "stumble", fx * 0.75, fz * 0.75, 0.6, 0.75, 0.42); for (let b = 0; b < 16; b++) { r.v[b * 3] *= 0.8; r.v[b * 3 + 2] *= 0.8; } break; } }
        shade(); if (r.calm > 0.2 || r.age > 2.6) settle(q);
      } else if (q.state === "rise") {
        const u = q.up!, { c: to, o } = mixed; q.t += 0; u.track.at(q.t, to); const k = Math.max(0, 1 - q.t / 0.6); for (let b = 0; b < BONES * 4; b++) o[b] = u.first.o[b] * k + (b % 4 === 3 ? 1 - k : 0);
        // breathing, so that nobody lies or sits like a statue
        const br = Math.sin(clock * 4.4 + q.i) * 0.006 * smooth(0.3, 0.9, q.t); to[1] += br; grounded(q.k, mixed, f, q.hold, dt, road.height); write(q.k, f, herd.joints, q.i); herd.pose.needsUpdate = true; q.x = q.a.x = f.p[3]; q.z = q.a.z = f.p[5];
        shade(); if (q.t >= u.track.long) { copy(q.pose, mixed); q.x = q.a.x = u.x; q.z = q.a.z = u.z; q.yaw = q.a.yaw = u.yaw; q.g.act = "stand"; q.g.stand = idle(q); q.g.snap = true; q.g.blend = 0; q.state = "steady"; q.t = 0; q.a.hurt = 4; }
      } else {
        overlay(q, dt);
        if (q.state === "sore") { if (!q.sores.length && lost(q)) { take(q, "fetch"); q.item = lost(q); q.got = -1; } else if (!q.sores.length) { q.a.hurt = 4; leaveRoad(q, 0.82); face(q, null); if (q.luck > 0.45 && q.luck < 0.96 && q.person && zone(q.x, q.z) < STREET) { const o = Math.sign(q.go!.x); q.go = { x: edge(o, q.go!.z) + o * 0.2, z: q.go!.z, pace: 0.82, sit: true }; } if (q.helper) { q.helper.aids = null; } } else if (q.t > LONG[q.sores[0]]) { q.sores.shift(); q.t = 0; const next = q.sores[0]; if (next === "laugh") { face(q, 1.15); noise.laugh(q.woman, aside(q.x), away(q.x, q.z)); } else face(q, -0.2); } }
        else if (q.state === "rest" && q.a.hurt && q.t < 0.05) q.do = null;
      }
    }
    for (const q of actors) if (q.gape > 0 && (q.gape -= dt) <= 0) face(q, q.state === "down" || q.state === "rise" ? -0.6 : -0.25);
    outline();
    if (thrown.feast && !thrown.live.some((b) => b.kind === "popcorn")) thrown.feast = ctx.crumbs = null;
  };
  stir.blob = blob; stir.spill = (kind, x, y, z, vx, vy, vz, n) => { thrown.spill(kind, x, y, z, vx, vy, vz, n); if (kind === "popcorn") thrown.feast = ctx.crumbs = { x, z }; }; stir.owe = say.owe; stir.dust = (x, z, hard) => thrown.dust(x, road.height(x, z), z, hard);
  stir.crowd = (x, z) => { let d = 9; for (const q of actors) if (Math.abs(q.a.x - x) < d && herd.seen[q.i] >= 0) d = Math.min(d, near(q, x, z)); return d; };
  stir.watch = (x, z, long = 5) => {
    for (const q of actors) {
      const d = near(q, x, z); if (!q.can || seated(q) || !standing(q) || q.aids || q.push || q.state === "sore" || q.state === "leave" || d > 14 || (d > 6 && R() < 0.3)) continue; q.g.glance = 0.1;
      watch(q, x, z, long + R() * 3); if (q.g.gear === "phone" && R() < 0.6) { q.film = 1; q.g.hold = "phone"; q.g.stand = clips[q.woman ? "photoF" : "photoM"]; } else if (!q.g.hold) { q.do = "gasp"; q.doing = -0.12 - R() * 0.4 - d * 0.03; face(q, 2.7); if (d < 7 && R() < 0.5) noise.gasp(aside(q.a.x), d, R() * 0.3); }
    }
  };
  stir.bump = (x, z, vx, vz, over = false) => { const v = Math.hypot(vx, vz); if (v < 0.8) return; for (const q of actors) if (q.can && standing(q) && !seated(q) && near(q, x, z) < (over ? 0.38 : 0.5) && (over || !(q.state === "shove" && q.push!.t < 0.4))) { if (over && actors.reduce((n, m) => n + (m.state === "down" ? 1 : 0), 0) < CAP) { down(q, 1 / 60, { fx: vx / v, fz: vz / v, speed: clamp(v * 1.15, 2.4, 4.5), off: R() * 1.2 - 0.6 }, false); stir.owe(); continue; } shove(q, "stumble", (vx / v) * 0.6, (vz / v) * 0.6, 0.6, 0.75, 0.42); face(q, 2.8); noise.gasp(aside(q.a.x), 2); } };
  void qrot;
  const reset = () => {
    thrown.reset(); ctx.crumbs = null; say.reset(); sorry.t = 9; sorry.who = null; solids.length = 0; count = heat = slow = rest = 0;
    for (const q of actors) { const { a, g, keep } = q; if (q.person) { q.person.habit = { ...firsts.get(q)! } as Habit; Object.assign(q.person.home, { x: keep.x, z: keep.z, yaw: keep.yaw }); } Object.assign(q, { own: false, state: "free", t: 0, x: keep.x, z: keep.z, yaw: keep.yaw, v: 0, mode: "", brace: 0, do: null, push: null, doll: null, up: null, sores: [], helper: null, aids: null, film: 0, wait: 0, marks: 0, go: null, look: null, landed: false, gape: 0, item: null }); q.feet.on = false; Object.assign(a, { x: keep.x, z: keep.z, yaw: keep.yaw, speed: 0, hurt: 0, soft: keep.soft }); Object.assign(g, { act: keep.act, stand: keep.stand, stride: keep.stride, hold: keep.hold, seat: keep.seat, snap: true }); face(q, null); }
    if (herd.marks) { (herd.marks.image.data as Float32Array).fill(0); herd.marks.needsUpdate = true; }
  };
  if (herd.marks) herd.marks.needsUpdate = true;
  (window as unknown as { fall: unknown }).fall = { actors, thrown, down, hits, stats: () => ({ count, heat, states: actors.map((q) => q.state) }) };
  return { group, contacts: true, step, reset };
};
