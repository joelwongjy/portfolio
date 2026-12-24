import * as T from "three";

import type { Guest } from "../../parts/people/guests";
import { TEXELS, type Herd } from "../../parts/people/herd";
import { B, BONES, type Cast, type Clip } from "../../parts/people/rig";
import type { Agent } from "../../parts/people/walk";
import type { BuildExtra, Contact } from "../hooks";
import { GROVES } from "../street";
import { bits, type Kind } from "./bits";
import { caption } from "./caption";
import { town, type Person } from "./folk";
import { launch, SCOOTER } from "./launch";
import { clamp, qrot, smooth, wrap } from "./maths";
import { Feet, fling, flinch, gesture, LONG, type Sore } from "./moves";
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
type State = "free" | "hurry" | "shove" | "down" | "rise" | "steady" | "sore" | "leave" | "rest" | "aid" | "watch" | "sit";
type Shove = { x: number; z: number; dx: number; dz: number; t: number; long: number; kind: "leap" | "stumble" | "yank" | "back"; arms: number; bend: number; by: Actor | null };
type Actor = {
  i: number; g: Guest; a: Agent; k: Skel; woman: boolean; can: boolean; person: Person | null; luck: number; state: State; t: number; own: boolean;
  keep: { act: Guest["act"]; stand: Clip; stride: Clip; hold: Guest["hold"]; x: number; z: number; yaw: number; soft: boolean | undefined; smile: number; seat: number };
  x: number; z: number; yaw: number; v: number; go: { x: number; z: number; pace: number; sit?: boolean } | null; look: { x: number; z: number } | null;
  plan: number; react: number; mode: "" | "early" | "late" | "none"; feet: Feet; push: Shove | null; clear: number;
  doll: Ragdoll | null; up: Rise | null; hold: Float32Array; pose: Stance; landed: boolean; mark: Sore; side: number; sores: Sore[]; helper: Actor | null; aids: Actor | null; cry: number;
  brace: number; do: Sore | null; doing: number; film: number; wait: number; dir: number; post: number; marks: number; stamp: number; hat: number; shades: number; held: number;
};
export type Hit = { x: number; y: number; z: number; force: number; count: number };
export const hits = new Set<(h: Hit) => void>();
/** For src/ride/crash, when it is the rider who falls: everybody looks, whoever is in his way is bumped, and dust and soft shadows are lent to him. */
export const stir = { watch: (_x: number, _z: number, _long = 5) => {}, crowd: (_x: number, _z: number) => 9, bump: (_x: number, _z: number, _vx: number, _vz: number) => {}, dust: (_x: number, _z: number, _hard: number) => {}, blob: (_x: number, _y: number, _z: number, _wide: number) => {} };

export const build: BuildExtra = ({ ctx, model, ground, boxes = [], pace, shake, knock }) => {
  const crew = ctx.parts.people as unknown as { herd: Herd; guests: Guest[]; vehicles: unknown[]; cast: Cast[]; group: T.Group; react: (i: number, kind: string, then?: string | null) => void }, { herd, guests, cast } = crew, few = !!ctx.thrift, CAP = few ? 3 : 6;
  const road = ctx.parts.road as unknown as { height: World["height"]; kerbDistance: World["kerb"] }, clips = town!.clips, spots = crew.group.children[1] as T.InstancedMesh, s = model.s;
  const say = caption(ctx.ui), noise = noises(() => ctx.bus?.() ?? null), f = frame(), past = frame(), live = stance(), mixed = stance(), V = new Float32Array(3), R = Math.random;
  const aside = (x: number) => clamp((x - s.x) * 0.22, -0.9, 0.9), away = (x: number, z: number) => Math.hypot(x - s.x, z - s.z);
  const thrown = bits(herd, ground, few, (kind, force, x, z) => {
    noise.clatter(kind, force, aside(x), away(x, z));
    if (kind === "cup" || kind === "cone") { const b = thrown.live.find((q) => q.kind === kind && Math.hypot(q.x[0] - x, q.x[2] - z) < 0.01); if (b && b.hits === 1) { thrown.stain(x, z, kind === "cone", kind === "cone" ? 0.2 : 0.62); if (kind === "cup") thrown.spill("cup", x, ground.height(x, z) + 0.06, z, b.v[0], 1.4, b.v[2], 16); } }
    if (kind === "popcorn") { const b = thrown.live.find((q) => q.kind === "popcorn" && Math.hypot(q.x[0] - x, q.x[2] - z) < 0.01); if (b && b.hits <= 2) thrown.spill("popcorn", x, ground.height(x, z) + 0.05, z, b.v[0] * 0.6, 0.8, b.v[2] * 0.6, b.hits === 1 ? 16 : 7); thrown.feast = ctx.crumbs = { x, z }; }
  });
  const group = new T.Group(); group.name = "fall"; group.add(thrown.group);

  // ---- the first-aid bags
  const kit = new T.Group(), green = new T.MeshStandardMaterial({ color: "#1f5a41", roughness: 0.8 }), white = new T.MeshStandardMaterial({ color: "#e9e7e0", roughness: 0.7 }), dark = new T.MeshStandardMaterial({ color: "#1b1d1c", roughness: 0.6 });
  { const box = new T.BoxGeometry(0.3, 0.2, 0.13, 6, 4, 4), p = box.attributes.position as T.BufferAttribute; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 0.15, y = p.getY(i) / 0.1, z = p.getZ(i) / 0.065, k = 1 - 0.09 * (x * x * y * y + y * y * z * z + x * x * z * z); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } box.computeVertexNormals(); const add = (g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number, rx = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.rotation.x = rx; o.castShadow = o.receiveShadow = true; kit.add(o); return o; };
    add(box, green, 0, -0.17, 0); for (const e of [1, -1]) { add(new T.BoxGeometry(0.076, 0.024, 0.004), white, 0, -0.17, e * 0.0655); add(new T.BoxGeometry(0.024, 0.076, 0.004), white, 0, -0.17, e * 0.0655); } add(new T.BoxGeometry(0.29, 0.007, 0.134), dark, 0, -0.098, 0); const loop = add(new T.TorusGeometry(0.062, 0.008, 6, 14, Math.PI), dark, 0, -0.078, 0); loop.castShadow = false; }

  // ---- everybody
  const slot = guests.map((_, i) => herd.items.findIndex((it) => it.person === i));
  const actors: Actor[] = guests.map((g, i) => {
    const c = cast[g.cast], a = g.agent, person = town!.people.find((p) => p.guest === g) ?? null; let n = slot[i] + 1; const hat = g.look.hat ? n++ : -1, shades = g.look.shades ? n++ : -1, h = guests.filter((q) => q.gear).indexOf(g);
    return {
      i, g, a, k: skeleton(c, g.size), woman: c.female, can: !g.kid && !c.child && !c.old && !g.push && !a.rig && (g.act === "walk" || g.act === "stand"), person, luck: (i * 0.618034 + 0.21) % 1, state: "free", t: 0, own: false,
      keep: { act: g.act, stand: g.stand, stride: g.stride, hold: g.hold, x: a.x, z: a.z, yaw: a.yaw, soft: a.soft, smile: g.smile, seat: g.seat }, x: a.x, z: a.z, yaw: a.yaw, v: 0, go: null, look: null, plan: 0, react: 0, mode: "", feet: new Feet(), push: null, clear: 0,
      doll: null, up: null, hold: new Float32Array(24), pose: stance(), landed: false, mark: "hip", side: 1, sores: [], helper: null, aids: null, cry: 0, brace: 0, do: null, doing: 0, film: 0, wait: 0, dir: 1, post: 0, marks: 0, stamp: NaN, hat, shades,
      held: g.gear ? herd.items.findIndex((it) => it.person === guests.length + crew.vehicles.length + h) : -1,
    };
  });
  const bags = actors.filter((q) => q.person?.staff).map((who) => { const o = kit.clone(); o.name = "fall/aid"; group.add(o); return { who, o }; });
  const face = (q: Actor, v: number | null) => { herd.rows[slot[q.i] * TEXELS * 4 + 39] = v ?? q.keep.smile * 1.1 - 0.15; herd.who.needsUpdate = true; };
  const stain = (q: Actor, kind: 0 | 1 | 2, k: number, x: number, y: number, z: number) => { if (!herd.marks || q.marks > 5) return; const d = herd.marks.image.data as Float32Array; d.set([x, y, z, kind + clamp(k, 0.02, 0.98)], (slot[q.i] * 6 + q.marks++) * 4); herd.marks.needsUpdate = true; };
  const take = (q: Actor, state: State) => { if (!q.own) { q.own = true; q.x = q.a.x; q.z = q.a.z; q.yaw = q.a.yaw; q.v = q.a.speed; q.a.soft = false; } q.state = state; q.t = 0; };
  const idle = (q: Actor) => clips[q.woman ? (q.luck < 0.5 ? "idleF1" : "idleF2") : q.luck < 0.5 ? "idleM1" : "idleM2"];
  const standing = (q: Actor) => q.state !== "down" && q.state !== "rise" && q.state !== "steady";
  const near = (q: Actor, x: number, z: number) => Math.hypot(q.a.x - x, q.a.z - z);

  let count = 0, heat = 0, slow = 0, rest = 0, sore0 = 0, clock = 0, honk = 0;
  const course = { x: 0, z: -1, v: 0 };

  // ---- minds
  const shove = (q: Actor, kind: Shove["kind"], dx: number, dz: number, long: number, arms: number, bend: number, by: Actor | null = null) => {
    take(q, "shove"); q.push = { x: q.x, z: q.z, dx, dz, t: 0, long, kind, arms, bend, by }; q.feet.on = false; q.go = null; q.g.act = "stand"; q.g.stand = idle(q); q.v = 0; q.g.glance = 3;
  };
  const room = (x: number) => clamp(x, -4.5, 5.0);
  // which way is out: the side they are already on, unless a wall of parked things is there
  const wayOut = (q: Actor, off: number) => { const rx = -course.z, rz = course.x; let o = off >= 0 ? 1 : -1; if (Math.abs(off) < 0.16) o = q.luck < 0.5 ? 1 : -1; const X = q.a.x + rx * o * 1.6; if (Math.abs(room(X) - X) > 0.5) o = -o; return { x: rx * o, z: rz * o, o }; };
  const watch = (q: Actor, x: number, z: number, t: number) => { take(q, "watch"); q.look = { x, z }; q.wait = t; q.go = null; q.g.act = "stand"; if (!q.g.hold) q.g.stand = idle(q); };
  const leaveRoad = (q: Actor, pace0: number) => { const o = q.x > 0.2 ? 1 : -1; take(q, "leave"); q.go = { x: o > 0 ? 6.1 + q.luck * 0.5 : -5.6 - q.luck * 0.5, z: q.z - 1.2 + q.luck * 2.4, pace: pace0 }; q.g.act = "walk"; };
  // the near edge of the pavement, for those who need a sit down
  const edge = (o: number, z: number) => { let x = o * 4.4; while (Math.abs(x) < 6.4 && road.kerbDistance(x, z) > 0) x += o * 0.04; return x; };
  const seated = (q: Actor) => q.g.act === "kerb" || q.state === "sit";
  const decide = (q: Actor, off: number, ttc: number) => {
    const to = Math.atan2(s.x - q.a.x, s.z - q.a.z), sees = Math.abs(wrap(to - q.a.yaw)) < 1.35, dreamy = q.person?.dreamy ?? 0.4, p = clamp((sees ? 0.8 : 0.36) - dreamy * 0.4 + (ctx.ride.horn > 0.5 ? 0.5 : 0) + Math.min(0.5, heat * 0.16), 0.04, 0.97), r = R();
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
  const habits = (q: Actor, dt: number) => {
    const p = q.person!, h = p.habit, { a } = q; if (h.kind === "stand") { a.x = p.home.x; a.z = p.home.z; a.yaw = p.home.yaw; a.speed = 0; return; }
    if (h.kind === "along") { const on = (h.far - a.z) * h.dir > 0; a.speed += ((on ? p.pace : 0) - a.speed) * Math.min(1, dt * 4); a.z += a.speed * h.dir * dt; a.yaw = h.dir > 0 ? 0 : Math.PI; a.vz = a.speed * h.dir; q.g.act = on ? "walk" : "stand"; return; }
    // someone about to cross waits for their moment, which is always the wrong one
    if (!q.dir) { a.speed = 0; return; }
    if (q.wait === 0) { q.wait = 1; } const o = h.to > p.home.x ? 1 : -1, begun = q.wait > 1 || a.z - s.z > -h.wait * (0.6 + 0.05 * Math.max(0, s.speed)); if (begun) q.wait = 2; const on = begun && (h.to - a.x) * o > 0;
    a.speed += ((on ? p.pace : 0) - a.speed) * Math.min(1, dt * 5); a.x += o * a.speed * dt; a.vx = o * a.speed; a.yaw = (o * Math.PI) / 2; q.g.act = on ? "walk" : "stand";
  };
  const steer = (q: Actor, dt: number, x: number, z: number, pace0: number, stop = 0.12) => {
    const dx = x - q.x, dz = z - q.z, d = Math.hypot(dx, dz), turn = wrap(Math.atan2(dx, dz) - q.yaw), want = d < stop ? 0 : Math.min(pace0, 0.25 + d * 2.2) * smooth(2.2, 0.5, Math.abs(turn)); if (d >= stop) q.yaw += clamp(turn, -dt * (3 + pace0 * 3), dt * (3 + pace0 * 3));
    q.v += clamp(want - q.v, -9 * dt, 6 * dt); q.x += Math.sin(q.yaw) * q.v * dt; q.z += Math.cos(q.yaw) * q.v * dt; return d < stop;
  };
  const turnTo = (q: Actor, dt: number, x: number, z: number, rate = 3.2) => { const d = wrap(Math.atan2(x - q.x, z - q.z) - q.yaw); q.yaw += clamp(d * Math.min(1, dt * 5), -rate * dt, rate * dt); return Math.abs(d); };

  const think = (q: Actor, dt: number) => {
    const { a, g } = q; q.t += dt;
    if (!q.own && q.person) habits(q, dt);
    const dx = a.x - s.x, dz = a.z - s.z, along = dx * course.x + dz * course.z, off0 = dx * -course.z + dz * course.x, v = course.v, ttc = v > 0.5 ? Math.max(0, along - 0.85) / v : 9, off = off0 + (q.own ? 0 : ((a.vx || 0) * -course.z) * Math.min(1, ttc) * (g.act === "walk" ? 1 : 0));
    const calm = q.state === "free" || q.state === "watch" || q.state === "rest" || q.state === "leave";
    if (q.brace > 0) q.brace = along < -0.6 ? Math.max(0, q.brace - dt * 1.4) : Math.min(1, q.brace + dt * 7);
    if (q.can && calm && !seated(q) && v > 2.2 && along > 0.2 && along < 26) {
      const inWay = Math.abs(off) < 0.66 + q.luck * 0.2;
      if (inWay && ttc < 2.6 && (!q.mode || clock - q.plan > 4)) decide(q, off, ttc);
      if (inWay && q.mode && honk > 0 && q.mode !== "early" && q.react < ttc && R() < dt * 9) { q.mode = ttc > 1 ? "early" : "late"; q.react = ttc; }
      if (q.mode && inWay && ttc <= q.react && !q.brace) dodge(q, off);
      else if (heat >= 3 && ttc < 3 && Math.abs(a.x) < 5 && q.state !== "leave" && !q.brace) { leaveRoad(q, 2.4); g.stride = clips.runF; if (clock - sore0 > 1.1) { sore0 = clock; noise.hey(q.woman, aside(a.x), away(a.x, a.z), q.luck); } }
      if (along < 13 && (q.luck < 0.7 || heat > 1)) g.glance = Math.max(g.glance, 0.5);
    }
    if (!q.own) return;
    if (q.state === "hurry") { if (steer(q, dt, q.go!.x, q.go!.z, q.go!.pace) || q.t > 1.9) { g.stride = q.keep.stride; watch(q, s.x, s.z, 3 + q.luck * 3); if (q.luck > 0.35) { q.do = q.luck > 0.6 ? "fist" : "wave"; q.doing = -0.35; } face(q, null); } }
    else if (q.state === "shove") {
      const p = q.push!; p.t += dt; const u = clamp(p.t / p.long, 0, 1), e = p.kind === "back" ? u * u * (3 - 2 * u) : 1 - (1 - u) ** 2.4, x = p.x + p.dx * e, z = p.z + p.dz * e; a.vx = dt > 0 ? (x - q.x) / dt : 0; a.vz = dt > 0 ? (z - q.z) / dt : 0; q.x = x; q.z = z;
      if (p.t > p.long + 0.45) { const kind = p.kind; q.push = null; watch(q, s.x, s.z, 3.5 + q.luck * 2); if (kind !== "back") { q.do = q.luck < 0.3 ? "wave" : q.luck < 0.62 ? "fist" : "gasp"; q.doing = -0.25; face(q, q.do === "fist" ? 2.4 : null); } }
    } else if (q.state === "watch") {
      const at = q.film && q.look ? q.look : q.do === "fist" || q.do === "wave" ? s : q.look ?? s; if (q.t > 0.12) turnTo(q, dt, at.x, at.z); q.v *= Math.exp(-dt * 9);
      if (q.t > q.wait) { if (q.film) { q.film = 0; g.hold = q.keep.hold; g.stand = q.keep.stand; } if (Math.abs(q.x) < 5 && q.person) leaveRoad(q, 1.05); else { q.state = "rest"; } }
    } else if (q.state === "leave") {
      g.act = "walk"; if (steer(q, dt, q.go!.x, q.go!.z, q.go!.pace) || q.t > 14) { const tired = q.go!.sit; q.go = null; q.state = tired && q.t < 14 ? "sit" : "rest"; q.t = 0; g.stride = q.keep.stride; }
    } else if (q.state === "sit") {
      // turn to the road, then down onto the kerb
      q.v = 0; if (g.act !== "kerb") { g.act = "stand"; if (turnTo(q, dt, 0, q.z, 4.5) < 0.12 && q.t > 0.5) { read(q.k, herd.joints, q.i, f); capture(q.k, f, live); copy(q.pose, live); Object.assign(g, { act: "kerb", seat: 0.02, hold: null, snap: true, blend: 0 }); q.t = 0; } } else if (q.t > 1.15) { q.state = "rest"; q.t = 0; }
    } else if (q.state === "rest") { q.v *= Math.exp(-dt * 8); if (q.v < 0.05) { if (g.act !== "kerb") g.act = "stand"; } if (q.look) { if (turnTo(q, dt, q.look.x, q.look.z) < 0.25) q.look = null; } }
    else if (q.state === "aid") {
      const m = q.aids!; if (m?.state === "sore") q.clear += dt; if (!m || (standing(m) && (m.state !== "sore" || q.clear > (q.person?.staff ? 3.4 : 2.3)))) { q.aids = null; q.do = null; if (m) m.helper = null; if (q.person?.staff) { take(q, "leave"); q.go = { x: q.person.home.x, z: q.person.home.z, pace: 1.2 }; } else { watch(q, m ? m.a.x : s.x, m ? m.a.z : s.z, 4); q.film = 0; } }
      else if (q.t > q.wait) {
        const w = m.up ? m.up.yaw : 0, mx = m.a.x, mz = m.a.z, o = m.up ? (q.post ||= m.helper !== q && m.helper?.post ? -m.helper.post : (q.x - mx) * Math.cos(w) - (q.z - mz) * Math.sin(w) >= 0 ? 1 : -1) : 0;
        let tx = mx, tz = mz; if (m.up) { tx = m.up.x + Math.cos(w) * o * 0.57 + Math.sin(w) * 0.1; tz = m.up.z - Math.sin(w) * o * 0.57 + Math.cos(w) * 0.1; } else { const d = Math.hypot(q.x - mx, q.z - mz) || 1; tx = mx + ((q.x - mx) / d) * 1.05; tz = mz + ((q.z - mz) / d) * 1.05; }
        const far = Math.hypot(tx - q.x, tz - q.z); g.act = "walk"; if (far > 0.2) { steer(q, dt, tx, tz, q.person?.staff ? 1.9 : 2.5, 0.14); q.do = q.do === "gasp" ? "gasp" : null; } else { q.v *= Math.exp(-dt * 10); turnTo(q, dt, mx, mz, 5); if (!q.do && q.v < 0.3) { q.do = "crouch"; q.doing = 0; } }
      }
    } else if (q.state === "sore") { if (q.sores[0] === "fist" || q.sores[0] === "wave") turnTo(q, dt, s.x, s.z, 2.4); q.v = 0; }
    a.x = q.x; a.z = q.z; a.yaw = q.yaw; a.speed = q.state === "shove" ? 0 : q.v;
  };
  town!.move = (dt) => { if (dt <= 0) return; clock += dt; honk = ctx.ride.horn > 0.5 ? 1 : Math.max(0, honk - dt); course.v = s.speed; course.x = -Math.sin(model.more.course); course.z = -Math.cos(model.more.course); for (const q of actors) think(q, dt); };

  // ---- a blow
  const own = (q: Actor, index: number, kind: Kind, bone: number, v: number[], w: number[]) => { if (index < 0 || thrown.live.some((b) => b.index === index)) return; thrown.toss(kind, index, bone, v, w); };
  const down = (q: Actor, dt: number, blow: { fx: number; fz: number; speed: number; off: number }, byScooter: boolean) => {
    const { g, a, i } = q; read(q.k, herd.joints, i, f); read(q.k, herd.past.image.data as Float32Array, i, past); let jump = 0; for (let m = 0; m < 69; m++) jump = Math.max(jump, Math.abs(f.p[m] - past.p[m])); const r = new Ragdoll(q.k, !!g.look.pack);
    r.seize(f, dt > 0 && jump < 0.25 ? past : null, dt, 0, 0); const how = launch(r, { ...blow, luck: R() });
    const hvx = blow.fx * blow.speed, hvz = blow.fz * blow.speed, held = g.hold, hard = blow.speed > 3.2;
    if (held && q.held >= 0) { own(q, q.held, held as Kind, 0, [hvx * 0.62 + (R() - 0.5) * 2, 2.1 + R() * 1.4 + blow.speed * 0.12, hvz * 0.62 + (R() - 0.5) * 1.4], [R() * 14 - 7, R() * 10 - 5, R() * 14 - 7]); const h = (held === "tote" ? B.handL : B.handR) * 3; if (held === "popcorn") thrown.spill("popcorn", f.p[h], f.p[h + 1] + 0.08, f.p[h + 2], hvx * 0.75, 2.6, hvz * 0.75, few ? 20 : 46); if (held === "cup") thrown.spill("cup", f.p[h], f.p[h + 1] + 0.08, f.p[h + 2], hvx * 0.7, 2.4, hvz * 0.7, few ? 12 : 24); }
    if (q.hat >= 0 && hard && R() < 0.88) own(q, q.hat, "hat", B.head, [hvx * 0.36 - how.side * blow.fz * 0.7, 1.9 + R() * 1.1, hvz * 0.36 + how.side * blow.fx * 0.7], [(R() - 0.5) * 9, (R() - 0.5) * 12, (R() - 0.5) * 9]);
    if (q.shades >= 0 && hard && R() < 0.85) own(q, q.shades, "shades", B.head, [hvx * 0.5 + (R() - 0.5), 1.5 + R(), hvz * 0.5 + (R() - 0.5)], [(R() - 0.5) * 16, (R() - 0.5) * 16, (R() - 0.5) * 16]);
    g.hold = null; g.act = "sit"; g.seat = 0; if (q.aids) { q.aids.helper = null; q.aids = null; } q.helper = null; q.do = null; q.push = null; q.brace = 0; q.film = 0; q.mode = "none";
    take(q, "down"); q.doll = r; q.up = null; q.landed = false; q.hold.fill(0); face(q, 3); noise.yelp(q.woman, aside(a.x), away(a.x, a.z), q.luck);
    const force = clamp(blow.speed / 8, 0, 1), P = r.x; count++; heat += byScooter ? 1 : 0.3;
    if (byScooter) { say.owe(); for (const h of hits) h({ x: P[6], y: P[7], z: P[8], force, count }); shake(0.25 + force * 0.75); noise.hit(blow.speed, clamp(blow.off * 0.3, -1, 1)); noise.scrape(clamp(blow.off * 0.3, -1, 1)); knock(-(Math.sign(blow.off) || 1), blow.speed); if (blow.speed > 5 && rest <= 0 && !ctx.calm) { slow = 0.5; rest = 4.5; } }
    alarm(q);
  };
  // ---- what everyone else makes of it
  const alarm = (v: Actor) => {
    const { x, z } = v.a, others = actors.filter((q) => q !== v && q.can && !seated(q) && standing(q) && q.state !== "shove" && q.state !== "hurry" && !q.aids && !q.push && !q.brace && near(q, x, z) < 15 && Math.abs(q.a.x) < 7.6).sort((a, b) => near(a, x, z) - near(b, x, z) - (a.person && v.person && a.person.party === v.person.party ? 9 : 0) + (b.person && v.person && b.person.party === v.person.party ? 9 : 0));
    const ahead = (q: Actor) => { const d = (q.a.x - s.x) * course.x + (q.a.z - s.z) * course.z; return d > 0 && Math.abs((q.a.x - s.x) * course.z - (q.a.z - s.z) * course.x) < 1.6; };
    const friend = others.find((q) => !q.person?.staff && !ahead(q) && (q.person && q.person.party === v.person?.party ? near(q, x, z) < 9 : near(q, x, z) < 10 && q.state !== "sore" && q.g.act !== "kerb"));
    if (friend) { take(friend, "aid"); friend.aids = v; friend.post = friend.clear = 0; v.helper = friend; friend.wait = 0.55 + R() * 0.4; friend.do = "gasp"; friend.doing = 0; friend.go = null; friend.g.hold = friend.g.hold === "tote" ? "tote" : null; friend.g.act = "stand"; friend.g.stand = idle(friend); face(friend, 2.7); }
    const staff = actors.filter((q) => q.person?.staff && !q.aids && standing(q)).sort((a, b) => near(a, x, z) - near(b, x, z))[0]; if (staff && near(staff, x, z) < 24) { take(staff, "aid"); staff.aids = v; staff.post = staff.clear = 0; staff.wait = 0.9; }
    others.forEach((q, n) => {
      if (q === friend || q.person?.staff || q.state === "sore" || q.state === "leave" || ahead(q)) return; const d = near(q, x, z); q.g.glance = 0.1;
      if (!q.g.kid && n > 5 && R() < 0.4) return;
      if (d < 2.6 && Math.abs(q.a.x) < 5) { const l = d || 1; shove(q, "back", ((q.a.x - x) / l) * 0.6, ((q.a.z - z) / l) * 0.6, 0.75, 0.35, -0.12); q.look = { x, z }; return; }
      const phone = q.g.gear === "phone" && R() < 0.75; watch(q, x, z, 6 + R() * 4); q.wait += 0;
      if (phone) { q.film = 1; q.g.hold = "phone"; q.g.stand = clips[q.woman ? "photoF" : "photoM"]; } else if (!q.g.hold) { q.do = "gasp"; q.doing = -0.15 - R() * 0.5 - d * 0.02; face(q, 2.6); }
    });
  };

  // ---- laying things over the living
  const overlay = (q: Actor, dt: number) => {
    const { i, a, g } = q; if (herd.seen[i] < 0 && herd.shade[i] < 0) { if (q.do && !q.aids && (q.doing += dt) > 1.5) q.do = null; return; }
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
        q.doing += dt; const m = q.aids; let long = LONG[q.do], at: number[] | undefined; if (m && (q.do === "crouch" || q.do === "help" || q.do === "show")) { read(m.k, herd.joints, m.i, past); const e = Math.hypot(past.p[24] - a.x, past.p[26] - a.z) < Math.hypot(past.p[36] - a.x, past.p[38] - a.z) ? 24 : 36, el = e + 3; at = [0, 1, 2].map((n) => past.p[e + n] * 0.55 + past.p[el + n] * 0.45); const high = past.p[e + 1] - floor; q.do = high < 0.75 ? "crouch" : high < 1.2 ? "help" : "show"; long = 99; }
        const w = smooth(0, 0.35, q.doing) * smooth(long, long - 0.4, q.doing) * (q.do === "show" ? smooth(1.9, 1.2, q.clear) : 1), side = at ? ((at[0] - a.x) * Math.cos(yaw) - (at[2] - a.z) * Math.sin(yaw) > 0 ? 1 : -1) : g.hold && g.hold !== "tote" ? 1 : -1; gesture(q.do, q.k, c, yaw, Math.max(0, q.doing), w, side, at); if (q.doing > long) { q.do = null; if (q.state === "watch") face(q, null); }
      }
      if (q.state === "sore" && q.sores.length) { const kind = q.sores[0], long = LONG[kind], w = smooth(0, 0.38, q.t) * smooth(long, long - 0.42, q.t); gesture(kind, q.k, c, yaw, q.t, w, kind === "wave" || kind === "fist" ? -1 : q.side); if (kind === "dizzy") { const a0 = q.t * 3.6, X = Math.cos(yaw) * Math.sin(a0) * 0.12 * w, Z = -Math.sin(yaw) * Math.sin(a0) * 0.12 * w; c[C.foot] += X; c[C.foot + 2] += Z; c[C.foot + 3] += X; c[C.foot + 5] += Z; q.feet.tread(q.k, c, dt, 0, 0, ground.height, floor); } else q.feet.on = false; }
    }
    solve(q.k, live, f); write(q.k, f, herd.joints, i); q.stamp = herd.joints[o + 3] + herd.joints[o + 7] * 3 + herd.joints[o + 1]; herd.pose.needsUpdate = true;
  };

  // ---- the fallen
  const world: World = { height: road.height, kerb: road.kerbDistance, solids: [...boxes.map((b) => [b.x, b.z, b.w, b.l, 1.2]), ...GROVES.map((g) => [g[0], g[1], 0.17, 0.17, 3])], mover: null };
  const mover = { x: 0, y: 0, z: 0, heading: 0, vx: 0, vz: 0, spin: 0, boxes: SCOOTER };
  const settle = (q: Actor) => {
    const r = q.doll!; capture(q.k, f, q.pose);
    // where it hurts is where they landed hardest; that is also what gets dirty
    const rank = r.dots.map((d, n) => ({ d, n, v: r.rub[n] * (d.b < 3 ? 1.8 : 1) })).sort((a, b) => b.v - a.v), sum = (b: number[]) => rank.reduce((t, e) => t + (b.includes(e.d.b) ? e.v : 0), 0), head = sum([3]) * 3.2, hip = sum([0, 1]) * 0.8, knee = sum([10, 11, 13, 14]) * 0.62, elbow = sum([4, 5, 7, 8]) * 0.75, most = Math.max(head, hip, knee, elbow, 0.01);
    q.mark = head === most ? "head" : knee === most ? "knee" : elbow === most ? "elbow" : "hip"; const L = sum(q.mark === "knee" ? [10, 11] : [4, 5]), Rr = sum(q.mark === "knee" ? [13, 14] : [7, 8]); q.side = q.mark === "head" || q.mark === "hip" ? (q.luck < 0.5 ? 1 : -1) : L > Rr ? 1 : -1;
    let n = 0; for (const e of rank) { if (n > 2 || e.v < 0.05) break; if (e.d.b === 12 || e.d.b === 15 || e.d.b === 6 || e.d.b === 9 || e.d.b === 3) continue; r.mark(e.n, V); stain(q, 0, 0.62 + Math.min(0.36, e.v * 0.4), V[0], V[1], V[2]); n++; }
    const j = q.k.j; if (knee > 0.12) { const b = sum([13, 14]) > sum([10, 11]) ? 20 : 16; stain(q, 1, 0.9, j[b * 3], j[b * 3 + 1] + 0.01, j[b * 3 + 2] + 0.05); } if (elbow > 0.12) { const b = sum([7, 8]) > sum([4, 5]) ? 13 : 9; stain(q, 1, 0.8, j[b * 3], j[b * 3 + 1], j[b * 3 + 2] - 0.03); }
    q.up = rise(q.k, q.pose, road.height, q.luck * 9 + count, q.mark as "head" | "hip" | "knee" | "elbow", R() * 0.6); q.state = "rise"; q.t = 0; q.hold.fill(0); q.doll = null; face(q, -0.6);
    const end: Sore = (["fist", "wave", "laugh", "dust", "fist"] as const)[count % 5]; q.sores = [q.mark, ...(q.mark === "head" ? (["dizzy"] as Sore[]) : []), ...(end === "dust" ? (["dust", "wave"] as Sore[]) : [end, "dust"] as Sore[])];
  };
  const m4 = new T.Matrix4(), at = new T.Vector3(), quat = new T.Quaternion(), big = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  const blob = (x: number, y: number, z: number, wide: number) => { const n = spots.count; if (n >= spots.instanceMatrix.count) return; const h = ground.height(x, z), k = 1 - clamp((y - h - 0.08) / 0.75, 0, 1); if (k < 0.03) return; m4.compose(at.set(x, h + 0.011, z), quat.identity(), big.set(wide * (1.35 - 0.35 * k), 1.55 * k * k, wide * (1.35 - 0.35 * k))); spots.setMatrixAt(n, m4); spots.count = n + 1; spots.instanceMatrix.needsUpdate = true; };
  const shade = () => { for (const [b, w] of [[1, 0.62], [5, 0.6], [6, 0.34], [16, 0.3], [20, 0.3], [17, 0.26], [21, 0.26], [9, 0.22], [13, 0.22], [10, 0.18], [14, 0.18]] as const) blob(f.p[b * 3], f.p[b * 3 + 1] - 0.05, f.p[b * 3 + 2], w); };

  const step = (c: Contact) => {
    const { dt } = c; thrown.update(dt, c);
    rest = Math.max(0, rest - c.real); slow = Math.max(0, slow - c.real); pace.scale += ((slow > 0 ? 0.6 : 1) - pace.scale) * (1 - Math.exp(-c.real * (slow > 0 ? 26 : 6))); if (pace.scale > 0.995) pace.scale = 1;
    if (dt <= 0) return;
    Object.assign(mover, { x: c.x, y: c.y, z: c.z, heading: c.heading, vx: c.vx, vz: c.vz }); let falling = actors.reduce((n, q) => n + (q.state === "down" ? 1 : 0), 0);
    const cs = Math.cos(c.heading), sn = Math.sin(c.heading);
    // who has been met
    if (Math.abs(c.speed) > 0.3) for (const q of actors) {
      const dx = q.a.x - c.x, dz = q.a.z - c.z; if (Math.abs(dx) > 1.6 || Math.abs(dz) > 1.6) continue; const side = cs * dx - sn * dz, fore = -sn * dx - cs * dz;
      if (Math.abs(side) > c.half[0] + 0.19 || fore > c.half[1] + 0.2 || fore < -c.half[1] - 0.1) continue;
      if (!standing(q) || !q.can || seated(q) || (q.state === "shove" && q.push && q.push.t < 0.12 && q.push.kind === "stumble")) { if (q.state !== "down") s.x -= Math.sign(side || 1) * cs * Math.min(0.05, dt * 2.4); if (q.state === "rise" || q.state === "steady" || !q.can) s.speed *= Math.exp(-dt * 1.6); continue; }
      const v = Math.hypot(c.vx, c.vz) || 1e-3, fx = c.vx / v, fz = c.vz / v, off = (dx * -fz + dz * fx) / 0.5, o = Math.sign(off || 1);
      if (v < 2.3 || falling >= CAP) { if (q.state === "shove" && q.push!.t < 0.5) continue; const far = 0.42 + v * 0.14; shove(q, "stumble", fx * far * 0.75 + -fz * o * far, fz * far * 0.75 + fx * o * far, 0.55 + 0.1 * R(), 0.72, 0.42); if (v > 0.8) { noise.hit(v, off * 0.2); noise.hey(q.woman, aside(q.a.x), 1.5, q.luck); s.speed *= 0.82; model.more.jolt = Math.max(model.more.jolt, 0.35); } face(q, 2.6); continue; }
      down(q, dt, { fx, fz, speed: v, off: clamp(off, -1, 1) }, true); falling++;
    }
    for (const q of actors) {
      if (q.state === "down") {
        const r = q.doll!, was = r.landed, vy = r.v[7]; muscles(r, { seed: q.luck * 9, hard: 1, sharp: q.luck }, road.height(r.x[0], r.x[2])); world.mover = r.age < 6 && away(r.x[0], r.x[2]) < 2.6 ? mover : null; r.run(dt, world); r.give(f); write(q.k, f, herd.joints, q.i); herd.pose.needsUpdate = true; q.x = q.a.x = f.p[3]; q.z = q.a.z = f.p[5]; q.a.speed = 0;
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
        if (q.state === "sore") { if (!q.sores.length) { q.a.hurt = 4; leaveRoad(q, 0.82); face(q, null); if (q.luck > 0.45 && q.luck < 0.96 && q.person) { const o = Math.sign(q.go!.x); q.go = { x: edge(o, q.go!.z) + o * 0.2, z: q.go!.z, pace: 0.82, sit: true }; } if (q.helper) { q.helper.aids = null; } } else if (q.t > LONG[q.sores[0]]) { const was = q.sores.shift()!; q.t = 0; const next = q.sores[0]; if (next === "fist") { face(q, 2.5); noise.hey(q.woman, aside(q.x), away(q.x, q.z), q.luck); } else if (next === "laugh") { face(q, 3); noise.laugh(q.woman, aside(q.x), away(q.x, q.z)); } else face(q, -0.2); if (was === q.mark && actors.some((m) => m.aids === q && m.person?.staff && near(m, q.x, q.z) < 1.4)) { const j = q.k.j; if (q.mark === "head") stain(q, 2, 0.95, 0.03, q.k.cast.eye[1] + 0.038, q.k.cast.eye[2] + 0.012); else if (q.mark === "knee") { const b = q.side > 0 ? 16 : 20; stain(q, 2, 0.95, j[b * 3], j[b * 3 + 1], j[b * 3 + 2] + 0.055); } else if (q.mark === "elbow") { const b = q.side > 0 ? 9 : 13; stain(q, 2, 0.95, j[b * 3], j[b * 3 + 1] + 0.05, j[b * 3 + 2] + 0.02); } } } }
        else if (q.state === "rest" && q.a.hurt && q.t < 0.05) q.do = null;
      }
    }
    for (const { who, o } of bags) { const e = (who.i * BONES + B.handR) * 12, j = who.k.j, J = herd.joints, h = B.handR * 3, p = [0, 1, 2].map((m) => J[e + m * 4] * j[h] + J[e + m * 4 + 1] * j[h + 1] + J[e + m * 4 + 2] * j[h + 2] + J[e + m * 4 + 3]); const low = who.do === "crouch" && who.doing > 0.3; o.visible = herd.seen[who.i] >= 0; const y = low ? ground.height(p[0], p[2]) + 0.272 : p[1] - 0.075; o.position.set(low ? o.position.x : p[0], o.position.y + (y - o.position.y) * (low ? Math.min(1, dt * 9) : 1), low ? o.position.z : p[2]); o.quaternion.setFromAxisAngle(up, who.a.yaw + Math.PI / 2); }
    if (thrown.feast && !thrown.live.some((b) => b.kind === "popcorn")) thrown.feast = ctx.crumbs = null;
  };
  stir.blob = blob; stir.dust = (x, z, hard) => thrown.dust(x, road.height(x, z), z, hard);
  stir.crowd = (x, z) => { let d = 9; for (const q of actors) if (Math.abs(q.a.x - x) < d && herd.seen[q.i] >= 0) d = Math.min(d, near(q, x, z)); return d; };
  stir.watch = (x, z, long = 5) => {
    for (const q of actors) {
      const d = near(q, x, z); if (!q.can || seated(q) || !standing(q) || q.aids || q.push || q.state === "sore" || q.state === "leave" || d > 14 || Math.abs(q.a.x) > 7.6 || (d > 6 && R() < 0.3)) continue; q.g.glance = 0.1;
      watch(q, x, z, long + R() * 3); if (q.g.gear === "phone" && R() < 0.6) { q.film = 1; q.g.hold = "phone"; q.g.stand = clips[q.woman ? "photoF" : "photoM"]; } else if (!q.g.hold) { q.do = "gasp"; q.doing = -0.12 - R() * 0.4 - d * 0.03; face(q, 2.7); if (d < 7 && R() < 0.5) noise.gasp(aside(q.a.x), d, R() * 0.3); }
    }
  };
  stir.bump = (x, z, vx, vz) => { const v = Math.hypot(vx, vz); if (v < 0.8) return; for (const q of actors) if (q.can && standing(q) && !seated(q) && near(q, x, z) < 0.5 && !(q.state === "shove" && q.push!.t < 0.4)) { shove(q, "stumble", (vx / v) * 0.6, (vz / v) * 0.6, 0.6, 0.75, 0.42); face(q, 2.8); noise.gasp(aside(q.a.x), 2); } };
  void qrot;
  const reset = () => {
    thrown.reset(); ctx.crumbs = null; say.reset(); count = heat = slow = rest = 0;
    for (const q of actors) { const { a, g, keep } = q; Object.assign(q, { own: false, state: "free", t: 0, mode: "", brace: 0, do: null, push: null, doll: null, up: null, sores: [], helper: null, aids: null, film: 0, wait: 0, marks: 0, go: null, look: null, landed: false }); q.feet.on = false; Object.assign(a, { x: keep.x, z: keep.z, yaw: keep.yaw, speed: 0, hurt: 0, soft: keep.soft }); Object.assign(g, { act: keep.act, stand: keep.stand, stride: keep.stride, hold: keep.hold, seat: keep.seat, snap: true }); face(q, null); }
    if (herd.marks) { (herd.marks.image.data as Float32Array).fill(0); herd.marks.needsUpdate = true; }
  };
  if (herd.marks) herd.marks.needsUpdate = true;
  (window as unknown as { fall: unknown }).fall = { actors, thrown, down, hits, stats: () => ({ count, heat, states: actors.map((q) => q.state) }) };
  return { group, contacts: true, step, reset };
};
