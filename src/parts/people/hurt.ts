import * as T from "three";

import type { Ctx, Solid } from "../../core/types";
import { Loose, SCOOTER as WRECK, type Make } from "../../ride/crash/wreck";
import { bits, type Kind } from "../../ride/fall/bits";
import { bow, dirIn, elbow, hand, headAt, lean } from "../../ride/fall/craft";
import { ceiling, launch, SCOOTER } from "../../ride/fall/launch";
import { clamp, qmul, qrot, smooth, wrap } from "../../ride/fall/maths";
import { gesture, LONG, type Sore } from "../../ride/fall/moves";
import { muscles } from "../../ride/fall/muscle";
import { noises } from "../../ride/fall/noise";
import { Ragdoll, type Mover, type World } from "../../ride/fall/ragdoll";
import { grounded, rise, type Rise } from "../../ride/fall/rise";
import { C, capture, copy, frame, mix, read, skeleton, solve, stance, write, type Frame, type Skel, type Stance } from "../../ride/fall/skeleton";
import { marks } from "./marks";
import type { Guest, Vehicle } from "./guests";
import { TEXELS, type Herd } from "./herd";
import { SIZE } from "./hero";
import { B, BONES, type Cast, type Clip } from "./rig";
import type { Agent } from "./walk";

/**
 * Whoever is hit, for real: from that frame they are a falling body with muscles, then somebody lying hurt, then somebody getting up hurt.
 * Visitors on foot, people in wheelchairs, people on scooters like ours, and the player. Never a child.
 */
/** `up`: thrown through the air at exactly this speed and this fast upwards, for so long (`flight`), so that they come down where they were meant to */
export type Blow = { fx: number; fz: number; speed: number; off: number; up?: number; flight?: number };
type State = "down" | "rise" | "steady" | "stand" | "walk" | "right" | "wait" | "mount";
/** a sore place: where their hand goes while they lie there */
type Wound = { most: number; bone: number; x: number; y: number; z: number };
export type Victim = {
  i: number; g: Guest | null; k: Skel; old: boolean; woman: boolean; luck: number; state: State; t: number; age: number;
  own: Agent | null; me: Agent | null; keep: { off: number; act: Guest["act"]; push: boolean; hold: Guest["hold"]; clip: Guest["holdClip"]; stand: Clip; mood: number } | null;
  doll: Ragdoll | null; up: Rise | null; at: number; hold: Float32Array; pose: Stance; f: Frame; top: number; landed: boolean; low: boolean;
  x: number; y: number; z: number; yaw: number; v: number;
  harm: number; lie: number; dazed: boolean; rest: number; mark: "head" | "hip" | "knee" | "elbow"; side: number; sores: Sore[]; wounds: Wound[]; solids: number[][]; sx: number; sz: number;
  ride: Wreck | null; helper: Guest | null; thrown: { kind: Kind; index: number }[]; hurry: number; moan: number; hitAt: number;
};
export type Wreck = { v: Vehicle; at: Loose; state: "loose" | "right" | "up"; t: number; from: { p: number[]; q: T.Quaternion }; to: { x: number; z: number; yaw: number }; roll: number };
export type Aid = { x: number; z: number; t: number; fx: number; fz: number; pace: number; who: Victim | null; do: Sore | null; doing: number; w: number };

const pair = (x: number, y: number, z: number, r: number, w?: number): Make["dots"] => [[-x, y, z, r, w], [x, y, z, r, w]];
const CHAIR: Make = { dots: [...pair(0.29, 0.3, -0.14, 0.3, 1), ...pair(0.25, 0.075, 0.24, 0.075), ...pair(0.21, 0.93, -0.39, 0.025), ...pair(0.13, 0.12, 0.46, 0.03), ...pair(0.27, 0.7, 0.08, 0.03), ...pair(0.2, 0.5, 0.2, 0.03)], mid: [0, 0.42, -0.04], mass: 15, heft: [1.7, 1.6, 1.25], grip: 0.4, bounce: 0.24, drag: 0.12 };
const TRIKE: Make = { dots: [...pair(0.24, 0.125, -0.42, 0.125, 1), ...pair(0.2, 0.115, 0.56, 0.115, 1), ...pair(0.28, 0.975, 0.165, 0.025), ...pair(0.22, 0.62, -0.38, 0.05), ...pair(0.18, 1, -0.45, 0.04), ...pair(0.18, 0.42, 0.62, 0.04)], mid: [0, 0.36, -0.02], mass: 52, heft: [7.5, 7, 3.9], grip: 0.42, bounce: 0.16, drag: 0.1 };
const REAR = 0.37;       // from the middle of our scooter's wheels back to its rear axle

export const hurt = (o: {
  ctx: Ctx; herd: Herd; cast: Cast[]; clips: Record<string, Clip>; ground: { clear: (x: number, z: number) => number; depth: (x: number, z: number, r: number) => number; height: (x: number, z: number) => number };
  guests: Guest[]; vehicles: Vehicle[]; child: (g: Guest) => boolean; extras: Agent[]; spots: T.InstancedMesh; mine: number; own: number; props: Map<Guest, number>; face: (i: number, v: number | null) => void; scare: (x: number, z: number, r: number) => void;
}) => {
  const { ctx, herd, cast, clips, ground, guests, vehicles } = o, { height } = ground, R = Math.random, few = ctx.low, CAP = few ? 3 : 7, group = new T.Group();
  const spilt: { x: number; z: number; r: number; till: number }[] = [];     // what lies about and makes the next one slip
  const dirt = marks(herd), noise = noises(() => ctx.bus?.() ?? null);
  const road = ctx.parts.road as unknown as { kerbDistance?: World["kerb"] } | undefined, kerb = (x: number, z: number) => (road?.kerbDistance && z > -100 && Math.abs(x) < 12 ? road.kerbDistance(x, z) : 9);
  const aside = (x: number, z: number) => { const c = ctx.camera, e = c.matrixWorld.elements; return clamp(((x - c.position.x) * e[0] + (z - c.position.z) * e[2]) * 0.18, -0.9, 0.9); }, far = (x: number, z: number) => Math.hypot(x - ctx.camera.position.x, z - ctx.camera.position.z);
  const loose = bits(herd, { height, kerb }, few, (kind, force, x, z) => { noise.clatter(kind, force, aside(x, z), far(x, z)); if (kind === "popcorn" || kind === "cup") { if (!spilt.some((s) => Math.hypot(s.x - x, s.z - z) < 0.6)) spilt.push({ x, z, r: kind === "cup" ? 0.42 : 0.34, till: ctx.time + 45 }); if (spilt.length > 12) spilt.shift(); const b = loose.live.find((q) => q.kind === kind && Math.hypot(q.x[0] - x, q.x[2] - z) < 0.01); if (b && b.hits < 2) loose.spill(kind, x, height(x, z) + 0.05, z, b.v[0] * 0.6, 1, b.v[2] * 0.6, 14); } });
  group.name = "hurt"; group.add(loose.group);
  const list: Victim[] = [], wrecks: Wreck[] = [], aids = new Map<Guest, Aid>(), film = new Map<Guest, { t: number; hold: Guest["hold"]; stand: Clip }>();
  const past = frame(), live = stance(), mixed = stance(), P = new Float32Array(3), Q = new Float64Array(8), m4 = new T.Matrix4(), q4 = new T.Quaternion(), r4 = new T.Quaternion(), p4 = new T.Vector3(), one = new T.Vector3(1, 1, 1), UP = new T.Vector3(0, 1, 0);
  const slot = (row: number) => herd.items.findIndex((it) => it.person === row), slots = new Map<number, number>(), item = (row: number) => slots.get(row) ?? (slots.set(row, slot(row)), slots.get(row)!);
  const gear = (row: number, n: number) => item(row) + n;
  let near: ((x: number, z: number) => Solid[]) | null = null, soft = new Set<Solid>(), soles = 0;
  const world: World = { height, kerb, solids: [], mover: null };
  const mover: Mover = { x: 0, y: 0, z: 0, heading: 0, vx: 0, vz: 0, spin: 0, boxes: SCOOTER };

  /** what stands about, as boxes a body can meet. A wall is solid half a metre deep on its far side from (hx, hz), so nobody whose hand has gone through is drawn after it. */
  const about = (x: number, z: number, hx = x, hz = z) => {
    const p = near ? null : (ctx.parts.drive as unknown as { probe?: () => { near: typeof near; soft?: Solid[] } } | undefined)?.probe?.(); if (p) { near = p.near; soft = new Set(p.soft ?? []); }
    const out: number[][] = [];
    for (const dx of [-1.6, 0, 1.6]) for (const dz of [-1.6, 0, 1.6]) for (const s of near?.(x + dx, z + dz) ?? []) {
      if (soft.has(s) || s.loose || seen.has(s)) continue; seen.add(s);
      if ("r" in s) { out.push([s.x, s.z, s.r * 0.88, s.r * 0.88, s.r < 0.25 ? 3 : 1]); continue; }
      const [ax, az] = s.a, ex = s.b[0] - ax, ez = s.b[1] - az, l2 = ex * ex + ez * ez || 1, l = Math.sqrt(l2), t0 = clamp(((x - ax) * ex + (z - az) * ez) / l2, 0, 1), span = 3 / l;
      if (Math.hypot(ax + ex * t0 - x, az + ez * t0 - z) > 3) continue;
      { const nx = -ez / l, nz = ex / l, off = (hx - ax) * nx + (hz - az) * nz, along = ((hx - ax) * ex + (hz - az) * ez) / l; if (Math.abs(off) > 0.12 && (Math.abs(off) > 0.4 || (along > 0 && along < l))) { const e = off > 0 ? -1 : 1; out.push([ax + ex / 2 + nx * e * 0.21, az + ez / 2 + nz * e * 0.21, 0.25, l / 2 + 0.02, Math.max(0, height(hx, hz)) + 2.8, nx, -nz]); continue; } }
      if (Math.abs(ex) < 0.02 || Math.abs(ez) < 0.02) { out.push([ax + ex / 2, az + ez / 2, Math.abs(ex) / 2 + 0.04, Math.abs(ez) / 2 + 0.04, 2.5]); continue; }
      const n = Math.max(1, Math.ceil(Math.min(l, 6) / 0.22)); for (let i = 0; i <= n; i++) { const t = t0 + ((i / n) * 2 - 1) * span; if (t >= 0 && t <= 1) out.push([ax + ex * t, az + ez * t, 0.12, 0.12, 2.5]); }
    }
    seen.clear(); return out;
  };
  const seen = new Set<Solid>();
  /** the same for a scooter or chair, which starts out jammed against what it met: whatever it is already inside of lets go of it */
  const around = (l: Loose) => { const all = about(l.x[0], l.x[2]); if (l.age > 0.7) return all; return all.filter((b) => b.length > 5 || !l.m.dots.some((d) => { qrot(Q, 0, l.q, 0, d[0] - l.m.mid[0], d[1] - l.m.mid[1], d[2] - l.m.mid[2]); return Math.min(b[2] + d[3] - Math.abs(l.x[0] + Q[0] - b[0]), b[3] + d[3] - Math.abs(l.x[2] + Q[2] - b[1])) > 0.035; })); };
  const air = new WeakMap<Victim, number>();     // thrown clear of a ride: over whatever stands round it until then
  const outside = new WeakMap<Victim, number[]>();     // the last place they were clear of every wall: which side of one they belong on
  const surround = (v: Victim, x: number, z: number, hx = x, hz = z) => { if ((air.get(v) ?? 0) > ctx.time) { v.solids.length = 0; return; } if (v.solids.length && Math.hypot(x - v.sx, z - v.sz) < 1.2) return; const was = outside.get(v), free = hx !== x || hz !== z || !was || ground.clear(x, z) > 0.95, from = free ? [hx, hz] : was!; outside.set(v, from); v.solids = about(x, z, from[0], from[1]); v.sx = x; v.sz = z; };

  const of = (i: number) => list.find((v) => v.i === i) ?? null;
  const mood = (v: Victim, to: number | null) => { if (v.g) o.face(v.i, to); };

  // ---- the blow
  const begin = (i: number, g: Guest | null, own: Agent | null): Victim => {
    const c = g ? cast[g.cast] : cast[o.own], a = g?.agent;
    return { i, g, k: skeleton(c, g?.size ?? SIZE), old: Boolean(c.old), woman: c.female, luck: R(), state: "down", t: 0, age: 0, own, me: null, keep: g && { off: g.off, act: g.act, push: g.push, hold: g.hold, clip: g.holdClip, stand: g.stand, mood: g.mood }, doll: null, up: null, at: 0, hold: new Float32Array(24), pose: stance(), f: frame(), top: 9, landed: false, low: true, x: a?.x ?? 0, y: 0, z: a?.z ?? 0, yaw: a?.yaw ?? 0, v: 0, harm: 0, lie: 0, dazed: false, rest: 1, mark: "hip", side: 1, sores: [], wounds: [], solids: [], sx: 0, sz: 0, ride: null, helper: null, thrown: [], hurry: 1, moan: 0, hitAt: ctx.time };
  };
  const toss = (v: Victim, kind: Kind, index: number, bone: number, vel: number[], spin: number) => { if (index < 0 || loose.live.some((b) => b.index === index)) return; if (loose.toss(kind, index, bone, vel, [(R() - 0.5) * spin, (R() - 0.5) * spin, (R() - 0.5) * spin])) v.thrown.push({ kind, index }); };
  const wound = (v: Victim, bone: number, x: number, y: number, z: number, most: number) => { if (v.wounds.length <= 6) v.wounds.push({ most, bone, x, y, z }); };
  const place = (v: Victim, w: Wound) => { const { f, k } = v, s = k.size, b = w.bone * 3; qrot(Q, 0, f.q, w.bone * 4, (w.x - k.j[b]) * s, (w.y - k.j[b + 1]) * s, (w.z - k.j[b + 2]) * s); return [f.p[b] + Q[0], f.p[b + 1] + Q[1], f.p[b + 2] + Q[2]] as const; };
  const loosen = (v: Victim, blow: Blow) => {
    // whatever they held or wore goes its own way
    const { g, f } = v, hx = blow.fx * blow.speed, hz = blow.fz * blow.speed; if (!g) return;
    if (g.hold && o.props.has(g)) { const row = o.props.get(g)!, h = (g.hold === "tote" ? B.handL : B.handR) * 3, r = () => (R() - 0.5) * 1.6; toss(v, g.hold as Kind, item(row), 0, [hx * 0.55 + r(), 0.8 + R(), hz * 0.55 + r()], 14); if (g.hold === "popcorn" || g.hold === "cup") loose.spill(g.hold, f.p[h], f.p[h + 1] + 0.08, f.p[h + 2], hx * 0.6, 1.2, hz * 0.6, g.hold === "cup" ? 24 : 50); }
    let n = 1; const hat = g.look.hat ? n++ : 0, shades = g.look.shades ? n++ : 0;
    if (hat && blow.speed > 3) toss(v, "hat", gear(v.i, hat), B.head, [hx * 0.35 + (R() - 0.5), 0.5 + R() * 0.8, hz * 0.35 + (R() - 0.5)], 9);
    if (shades && blow.speed > 3) toss(v, "shades", gear(v.i, shades), B.head, [hx * 0.5 + (R() - 0.5), 0.4 + R() * 0.5, hz * 0.5 + (R() - 0.5)], 16);
  };
  const fall = (v: Victim, blow: Blow, dt: number, how: "swept" | "thrown" | "over") => {
    const { f, k, i } = v; read(k, herd.joints, i, f); read(k, herd.past.image.data as Float32Array, i, past); let jump = 0; for (let m = 0; m < 69; m++) jump = Math.max(jump, Math.abs(f.p[m] - past.p[m]));
    const r = new Ragdoll(k, Boolean(v.g?.look.pack)), sp = blow.speed; r.seize(f, blow.up === undefined && dt > 0 && jump < 0.25 ? past : null, dt, 0, 0);
    v.low = how === "swept"; v.harm = clamp(Math.max(v.harm, smooth(2.6, 9.2, sp)) * (v.old ? 1.2 : 1) + (v.age > 0.5 ? 0.15 : 0), 0.05, 1); v.top = r.middle.y + (how === "swept" ? ceiling(sp) + Math.max(0, sp - 6) * 0.05 : 0.2 + sp * 0.05);
    if (how === "swept") launch(r, { ...blow, luck: R() });
    else if (blow.up !== undefined) { r.fling(blow.fx * sp, blow.up, blow.fz * sp, blow.fz * 3.2, (R() - 0.5) * 3, -blow.fx * 3.2); v.top = r.middle.y + (blow.up * blow.up) / 19.62 + 0.5; }
    else {
      // out of a seat: carried on over the front, turning as they go
      const on = how === "over" ? sp * 0.86 : sp * 0.72, side = (blow.off || R() - 0.5) * 1.6, turn = (how === "over" ? 2.2 : 1.6) + sp * 0.24, up = 1 + sp * 0.17;
      r.fling(blow.fx * on - blow.fz * side, up, blow.fz * on + blow.fx * side, blow.fz * turn + blow.fx * side * 0.9, (R() - 0.5) * 3, -blow.fx * turn + blow.fz * side * 0.9);
    }
    Object.assign(v, { state: "down", t: 0, doll: r, up: null, landed: false, at: 0, hitAt: ctx.time, x: f.p[3], z: f.p[5] }); v.hold.fill(0); v.solids.length = 0; if (v.g) surround(v, f.p[3], f.p[5]); else surround(v, f.p[3], f.p[5], ctx.ride.x, ctx.ride.z);
    const [x, y, z] = [r.x[6], r.x[7], r.x[8]], loud = far(x, z); noise.hit(sp, aside(x, z)); noise.yelp(v.woman, aside(x, z), loud, v.luck); mood(v, 3);
  };
  /** Somebody of the crowd is hit. False when they cannot be (a child, or too many are down already). */
  const strike = (g: Guest, blow: Blow, dt: number, sure = false, flight = 0) => {
    const i = guests.indexOf(g), old = of(i); if (o.child(g) || !Number.isFinite(blow.fx + blow.fz + blow.speed)) return false;
    if (old) { if (ctx.time - old.hitAt < 0.9) return false; if (old.g && aidOf(old)) freeAid(old); fall(old, { ...blow, speed: blow.speed * 0.8 }, dt, "swept"); return true; }
    if (!sure && list.reduce((n, v) => n + (v.state === "down" ? 1 : 0), 0) >= CAP) return false;
    const a = g.agent, v = begin(i, g, a); if (flight) air.set(v, ctx.time + flight); const veh = vehicles.find((q) => q.agent === a), sits = veh && !g.push; if (g.gear) v.keep!.hold = g.hold;
    release(g); list.push(v); loosen(v, blow);
    if (veh) {
      let w = wrecks.find((q) => q.v === veh);
      if (!w) {
        const trike = veh.kind === "scooter", make = trike ? TRIKE : CHAIR; q4.setFromAxisAngle(UP, a.yaw); w = { v: veh, at: new Loose(make, (force, x, z) => { if (ctx.time - soles < 0.06) return; soles = ctx.time; noise.crash("tin", clamp(force / 4, 0.15, 1), aside(x, z), far(x, z)); }), state: "loose", t: 0, from: { p: [0, 0, 0], q: new T.Quaternion() }, to: { x: 0, z: 0, yaw: 0 }, roll: veh.roll };
        const on = blow.speed * (trike ? 0.5 : 0.78), side = (blow.off >= 0 ? 1 : -1) * (0.7 + R() * 0.7), sx = -blow.fz * side, sz = blow.fx * side, s0 = trike ? 1.4 : 2.6;
        const cx = a.x + Math.sin(a.yaw) * veh.off, cz = a.z + Math.cos(a.yaw) * veh.off; w.at.begin([cx, height(cx, cz), cz], q4.toArray(), [blow.fx * on + sx, 0.7 + blow.speed * (trike ? 0.07 : 0.17), blow.fz * on + sz], [blow.fz * s0 + sx * 1.2, (R() < 0.5 ? -1 : 1) * (1.5 + blow.speed * 0.5), -blow.fx * s0 + sz * 1.2]); wrecks.push(w);
      }
      v.ride = w;
    }
    // from here on they are their own person: the party they belong to waits where it is
    const me: Agent = { ...a, group: a.group, fixed: false, rig: false, soft: false, r: 0.3, vx: 0, vz: 0, speed: 0, flee: undefined, aside: undefined, fall: { kind: "down", spin: 0, t: 0, long: 1e9, vx: 0, vz: 0, fromX: ctx.ride.x, fromZ: ctx.ride.z } };
    if (veh || a.fixed || g.act === "kerb" || g.act === "sit") { v.me = me; g.agent = me; o.extras.push(me); a.fall ??= { kind: "down", spin: 0, t: 0, long: 1e9, vx: 0, vz: 0, fromX: a.x, fromZ: a.z }; } else { v.me = a; a.fall = me.fall; a.flee = a.aside = undefined; }
    fall(v, blow, dt, sits || flight ? "thrown" : "swept");
    Object.assign(g, { off: 0, act: "stand", push: false, hold: null, holdClip: null, stand: clips[v.woman ? "idleF1" : "idleM1"], wave: 0, glance: 0 });
    rouse(v); return true;
  };
  /** The player comes off. */
  let mine: Victim | null = null, ache = 0, crash: Loose | null = null;
  /** and the scooter goes over by itself */
  const wreck0 = (blow: Blow) => {
    const { ride } = ctx, h = ride.heading, y = height(ride.x, ride.z), boxes = about(ride.x, ride.z), room = (k: number) => boxes.reduce((n, b) => { const dx = b[0] - ride.x, dz = b[1] - ride.z, along = dx * blow.fx + dz * blow.fz, off = (dz * blow.fx - dx * blow.fz) * k; return n + (off > 0.15 && off < 1.5 && along < 0.75 && along > -1.2 ? 1 : 0); }, 0), free = room(1) - room(-1), side = free < 0 ? 1 : free > 0 ? -1 : blow.off >= 0 ? 1 : -1, sx = -blow.fz * side, sz = blow.fx * side, back = 0.22 + R() * 0.12, v = blow.speed;
    crash = new Loose(WRECK, (force, x, z) => { if (ctx.time - soles < 0.06) return; soles = ctx.time; noise.crash("tin", clamp(force / 4, 0.15, 1), aside(x, z), far(x, z)); });
    // it stops against what it met, its tail comes up and round, and it falls on its side
    crash.begin([ride.x + Math.sin(h) * REAR, y + 0.02, ride.z + Math.cos(h) * REAR], q4.setFromAxisAngle(UP, h).toArray(), [-blow.fx * v * back + sx * 1.5, 1.2 + v * 0.13, -blow.fz * v * back + sz * 1.5], [blow.fz * v * 0.32 + blow.fx * side * 4.6, side * (1 + v * 0.16), -blow.fx * v * 0.32 + blow.fz * side * 4.6]);
    noise.crash("tin", clamp(v / 9, 0.4, 1), 0, 0); return crash;
  };
  const tumble = (blow: Blow, dt: number) => { if (mine) return null; const v = begin(o.mine, null, null); mine = v; list.push(v); fall(v, blow, dt, "over"); wreck0(blow); o.scare(v.x, v.z, 2.5); rouse(v); return v; };

  // ---- the others
  const aidOf = (v: Victim) => (v.helper ? aids.get(v.helper) : undefined);
  const freeAid = (v: Victim) => { if (v.helper) { const a = aids.get(v.helper); if (a) a.who = null; v.helper = null; } };
  const release = (g: Guest) => { const a = aids.get(g); if (a) { if (a.who) a.who.helper = null; aids.delete(g); } const f = film.get(g); if (f) { film.delete(g); g.hold = f.hold; g.stand = f.stand; } };
  const willing = (g: Guest, i: number) => !o.child(g) && !g.push && !cast[g.cast].old && (g.act === "walk" || g.act === "stand") && !g.agent.rig && !g.agent.fixed && !g.agent.fall && !g.agent.group.parked && g.agent.group.fade >= 1 && !aids.has(g) && !film.has(g) && !of(i);
  const rouse = (v: Victim) => {
    const { x, z } = v, r = ctx.ride, [fx, fz] = [-Math.sin(r.heading), -Math.cos(r.heading)], inWay = (a: Agent) => { const dx = a.x - r.x, dz = a.z - r.z, d = dx * fx + dz * fz; return Math.abs(r.speed) > 1 && d > 0 && d < 9 && Math.abs(dx * fz - dz * fx) < 1.4; };
    const near = guests.map((g, i) => ({ g, i, d: Math.hypot(g.agent.x - x, g.agent.z - z) - (v.own && g.agent.group === v.own.group ? 6 : 0) })).filter(({ g, i, d }) => d < 13 && willing(g, i)).sort((a, b) => a.d - b.d);
    if (!v.helper && !v.g?.push) { const h = near.find(({ g, d }) => d < 9 && !inWay(g.agent)); if (h) { near.splice(near.indexOf(h), 1); v.helper = h.g; aids.set(h.g, { x, z, t: -0.5 - R() * 0.6, fx: x, fz: z, pace: 2.2, who: v, do: null, doing: 0, w: 0 }); h.g.agent.flee = undefined; o.face(h.i, 2.6); } }
    let shots = 0; for (const { g, i, d } of near) { if (g.gear === "phone" && shots < 2 && d > 1.5 && R() < 0.75) { shots++; film.set(g, { t: 9 + R() * 8, hold: g.hold, stand: g.stand }); g.hold = "phone"; g.stand = clips[cast[g.cast].female ? "photoF" : "photoM"]; g.agent.flee = { x: 0, z: 0, t: 2.4, fromX: x, fromZ: z }; } else if (d < 9 && R() < 0.6) { g.agent.flee = { x: 0, z: 0, t: 2.4, fromX: x, fromZ: z }; g.glance = 0; o.face(i, 2.4); setTimeout(() => o.face(i, null), 5000); if (R() < 0.4) noise.gasp(aside(g.agent.x, g.agent.z), d, 0.1 + R() * 0.4); } }
  };

  // ---- on the ground
  const settle = (v: Victim) => {
    const r = v.doll!, { k, f } = v, it = item(v.i); capture(k, f, v.pose);
    const rank = r.dots.map((d, n) => ({ d, n, v: r.rub[n] * (d.b < 3 ? 1.8 : 1) })).sort((a, b) => b.v - a.v), sum = (b: number[]) => rank.reduce((t, e) => t + (b.includes(e.d.b) ? e.v : 0), 0), head = sum([3]) * 3.2, hip = sum([0, 1]) * 0.7, knee = sum([10, 11, 13, 14]) * 0.72, elbowed = sum([4, 5, 7, 8]) * 0.8, most = Math.max(head, hip, knee, elbowed, 0.01);
    v.mark = head === most ? "head" : knee === most ? "knee" : elbowed === most ? "elbow" : "hip"; const L = sum(v.mark === "knee" ? [10, 11] : [4, 5]), Rr = sum(v.mark === "knee" ? [13, 14] : [7, 8]); v.side = v.mark === "head" || v.mark === "hip" ? (v.luck < 0.5 ? 1 : -1) : L > Rr ? 1 : -1;
    const j = k.j, h = v.harm, knock = R(); let n = 0;
    if (v.wounds.length < 3) {
      for (const e of rank) { if (n > 2 || e.v < 0.05) break; if ([12, 15, 6, 9, 3].includes(e.d.b)) continue; r.mark(e.n, P); dirt.mark(it, 0.6 + Math.min(0.38, e.v * 0.4), P[0], P[1], P[2]); if (h > 0.3 && n < 2) wound(v, bone(e.d.b), P[0], P[1], P[2], 0.12 + h * 0.4 * (0.6 + R() * 0.6)); n++; }
      if (knee > 0.08) { const b = sum([13, 14]) > sum([10, 11]) ? 20 : 16; dirt.mark(it, 0.95, j[b * 3], j[b * 3 + 1] + 0.01, j[b * 3 + 2] + 0.05); wound(v, b, j[b * 3], j[b * 3 + 1] - 0.01, j[b * 3 + 2] + 0.055, 0.1 + h * 0.3); }
      if (elbowed > 0.08) { const b = sum([7, 8]) > sum([4, 5]) ? 13 : 9; dirt.mark(it, 0.9, j[b * 3], j[b * 3 + 1], j[b * 3 + 2] - 0.03); wound(v, b, j[b * 3], j[b * 3 + 1], j[b * 3 + 2] - 0.035, 0.08 + h * 0.22); }
      // a knock on the nose or the brow
      const eye = k.cast.eye; if (h > 0.22 || head > 0.1) { if (knock < 0.6) wound(v, B.head, 0.004, eye[1] - 0.062, eye[2] + 0.02, 0.03 + h * 0.05); if (knock > 0.35) wound(v, B.head, v.side * 0.036, eye[1] + 0.045, eye[2] + 0.004, 0.04 + h * 0.09); }
    }
    // nobody is badly hurt: some lie a moment, some sit up at once and stay there dazed, rubbing their head, and all are up within a dozen seconds
    const pushes = Boolean(v.g && v.ride && v.keep!.push); v.dazed = Boolean(v.g) && !pushes && h > 0.45 && R() < 0.5; if (v.dazed) { v.mark = "head"; v.side = v.luck < 0.5 ? 1 : -1; }
    v.up = rise(k, v.pose, height, v.luck * 9, v.mark, v.g ? 0.15 + h * 0.4 + (v.old ? 0.3 : 0) : 0.4 + h * 0.8); v.state = "rise"; v.t = 0; v.at = 0; v.hold.fill(0); v.doll = null; mood(v, -0.6);
    v.rest = !v.g ? 0.35 + h * 0.8 : v.dazed ? 1.8 + R() * 1.6 : 0.5 + h * 0.9; v.hurry = 1; v.lie = 0.4 + h * 1.2;
    if (v.g) { // the whole of it is planned from the blow on, whoever pushes a chair is first on their feet
      const [p0, p1] = v.up.pause, room = Math.max(0.05, p1 - p0), long = (v.up.track.long - room) / (v.old ? 0.8 : 1) + Math.max(room, v.rest), left = (pushes ? 5.2 : 5.4 + h * (0.3 + R() * 4) + (v.old ? 0.8 : 0)) - v.age; v.lie = Math.max(0.35 + R() * 0.5, left - long); v.hurry = clamp((long + v.lie) / Math.max(1, left), 1, 1.3);
    }
    v.moan = 0.6;
    v.sores = pushes ? [] : [v.mark, ...((v.dazed ? ["dizzy"] : ["dust"]) as Sore[]), ...((v.g && R() < 0.55 ? ["fist"] : []) as Sore[])];
  };
  const bone = (b: number) => [1, 3, 5, 6, 8, 9, 10, 12, 13, 14, 15, 16, 17, 19, 20, 21][b];
  /** the hurt while they lie there: they breathe, roll their head, pull up a knee, and a hand finds the place */
  const agony = (v: Victim, c: Float32Array, f: Frame) => {
    const { k, t } = v, s = k.size, floor = height(v.x, v.z), breath = Math.sin(v.age * 4.2) * 0.007; c[1] += breath;
    const w = smooth(0.25, 1.3, t) * smooth(v.lie, v.lie - 0.7, t), roll = Math.sin(v.age * 1.9 + v.luck * 5) * 0.32 + Math.sin(v.age * 0.83) * 0.2, yaw = Math.atan2(c[C.chestUp], c[C.chestUp + 2]);
    // turn the head about its own upright
    { const u = C.headUp, h = C.headFore, a = roll * w, cs = Math.cos(a), sn = Math.sin(a), [ux, uy, uz] = [c[u], c[u + 1], c[u + 2]], [x, y, z] = [c[h], c[h + 1], c[h + 2]]; c[h] = x * cs + (uy * z - uz * y) * sn; c[h + 1] = y * cs + (uz * x - ux * z) * sn; c[h + 2] = z * cs + (ux * y - uy * x) * sn; }
    const worst = v.wounds.reduce<Wound | null>((a, b) => (!a || b.most > a.most ? b : a), null); if (!worst) return;
    let p = place(v, worst) as unknown as number[]; const leg = worst.bone >= B.thighL, right = worst.bone >= B.thighR ? 1 : worst.bone >= B.thighL ? 0 : -1;
    if (leg) { // the knee comes up to the hands
      const e = right, i = C.foot + e * 3, hx = c[0], hz = c[2], X = c[i], Z = c[i + 2], pull = 0.5 * w * (0.85 + 0.15 * Math.sin(v.age * 2.3)); c[i] = X + (hx - X) * pull; c[i + 2] = Z + (hz - Z) * pull; c[i + 1] = Math.max(c[i + 1], floor + 0.09 * s); const n = C.knee + i - C.foot; c[n] *= 1 - w; c[n + 1] += (1 - c[n + 1]) * w; c[n + 2] *= 1 - w; p = [f.p[(e ? 20 : 16) * 3], f.p[(e ? 20 : 16) * 3 + 1] + 0.04, f.p[(e ? 20 : 16) * 3 + 2]];
    }
    const near0 = Math.hypot(p[0] - f.p[B.armL * 3], p[2] - f.p[B.armL * 3 + 2]), near1 = Math.hypot(p[0] - f.p[B.armR * 3], p[2] - f.p[B.armR * 3 + 2]), arm = worst.bone >= B.armL && worst.bone <= B.handL ? 1 : worst.bone >= B.armR && worst.bone <= B.handR ? 0 : near0 < near1 ? 0 : 1, rub = Math.sin(v.age * 6) * 0.012;
    hand(c, arm, p[0] + rub, Math.max(floor + 0.07, p[1] + 0.05), p[2] + rub, w); elbow(c, arm, ...dirIn(yaw, arm ? -0.7 : 0.7, 0.5, 0.1), w * 0.8);
  };

  const limits = (v: Victim) => { // bodies stay out of houses even where nothing solid was handed over
    const r = v.doll!; if ((air.get(v) ?? 0) > ctx.time) return; for (const b of [0, 2, 3, 5, 8, 11, 14]) { const x = r.x[b * 3], z = r.x[b * 3 + 2]; if (!Number.isFinite(x) || ground.clear(x, z) > (b === 0 || b === 2 ? -0.12 : -0.25)) continue; const e = 0.3, gx = ground.clear(x + e, z) - ground.clear(x - e, z), gz = ground.clear(x, z + e) - ground.clear(x, z - e), l = Math.hypot(gx, gz); if (l < 0.05) continue; const into = (r.v[b * 3] * gx + r.v[b * 3 + 2] * gz) / l; if (into < 0) r.shove((-into * 1.05 * gx) / l, 0, (-into * 1.05 * gz) / l); }
  };
  const tick = (v: Victim, dt: number) => {
    v.t += dt; v.age += dt; const { k, f, i } = v, { ride } = ctx;
    if (v.state === "down") {
      const r = v.doll!, was = r.landed, vy = r.v[7], driving = (ctx.parts.drive as unknown as { foot?: { s: { mode: string } } } | undefined)?.foot?.s.mode === "ride";
      muscles(r, { seed: v.luck * 9, hard: 1, sharp: v.luck, low: v.low }, height(r.x[0], r.x[2])); surround(v, r.x[0], r.x[2]); world.solids = v.solids; world.mover = v.g && driving && r.age < 6 && Math.hypot(ride.x - r.x[0], ride.z - r.x[2]) < 2.6 ? mover : null;
      r.tame(v.top); r.run(dt, world); noise.body(r, aside(r.x[0], r.x[2]), far(r.x[0], r.x[2])); r.tame(v.top); limits(v); r.give(f); v.x = f.p[3]; v.z = f.p[5]; v.y = height(v.x, v.z);
      const speed = Math.hypot(r.v[0], r.v[2]);
      if (!was && r.landed) { const hard = Math.min(6, Math.abs(vy) + 1.2), h = v.harm; noise.land(hard, aside(v.x, v.z), far(v.x, v.z)); loose.dust(v.x, v.y, v.z, hard); if (!v.landed) { noise.oof(v.woman, aside(v.x, v.z), far(v.x, v.z), v.luck); mood(v, -0.5); } v.landed = true; }
      // somebody tumbling takes the next one with them
      if (r.age < 1.1 && r.age > 0.08) { const vx = r.v[6], vz = r.v[8], sp = Math.hypot(vx, vz); if (sp > 2.8) for (const g of guests) { const a = g.agent; if (g === v.g || a.group.parked || a.fall || a.rig || a.fixed || o.child(g) || Math.hypot(a.x - r.x[6], a.z - r.x[8]) > 0.48) continue; if (strike(g, { fx: vx / sp, fz: vz / sp, speed: Math.min(3.8, sp * 0.8), off: R() - 0.5 }, dt)) { r.shove(-vx * 0.25, 0, -vz * 0.25); break; } } }
      if (r.calm > 0.2 || r.age > 3.2) settle(v);
    } else if (v.state === "rise") {
      const u = v.up!, lying = v.t < v.lie, { c: to, o: ex } = mixed; const fast = v.g ? v.hurry : v.hurry * 1.25;
      if (!lying) { const [p0, p1] = u.pause, inside = v.at >= p0 && v.at < p1, room = Math.max(0.05, p1 - p0); if (v.at < p1 || !stuck(v)) v.at += dt * fast * (inside ? room / Math.max(room, v.rest) : v.old ? 0.8 : 1); if (stuck(v) && v.at >= p1 - 0.02) v.at = p1 - 0.02; } else if (!v.g) v.lie -= dt * 1.5;
      u.track.at(v.at, to); const q = Math.max(0, 1 - v.at / 0.6); for (let b = 0; b < BONES * 4; b++) ex[b] = u.first.o[b] * q + (b % 4 === 3 ? 1 - q : 0);
      if (lying) agony(v, to, f); else { to[1] += Math.sin(v.age * 4.4) * 0.006 * smooth(0.3, 0.9, v.at); if (v.at > u.pause[0] - 0.1 && v.at < u.pause[1] + 0.2) lean(to, C.headUp, C.headFore, u.yaw, 0.12 + 0.05 * Math.sin(v.age * 2.1), 0.3 * Math.sin(v.age * 1.1), 0.1 * Math.sin(v.age * 1.7)); }
      grounded(k, mixed, f, v.hold, dt, height); v.x = f.p[3]; v.z = f.p[5]; v.y = height(v.x, v.z);
      if ((v.moan -= dt) < 0) { v.moan = 2.2 + R() * 4; if (v.g) noise.oof(v.woman, aside(v.x, v.z), far(v.x, v.z) * 1.4, v.luck); }
      if (v.at >= u.track.long) { copy(v.pose, mixed); v.x = u.x; v.z = u.z; v.yaw = u.yaw; v.state = "steady"; v.t = 0; v.v = 0; }
    } else {
      if (!v.g) { if (v.t > 0.75) { ache = 0.35 + v.harm * 0.65; done(v); } return; }
      const g = v.g, me = v.me!;
      if (v.state === "steady" && v.t > 0.75) { v.state = "stand"; v.t = 0; }
      else if (v.state === "stand") { const sore = v.sores[0]; if (!sore) after(v); else if (v.t > LONG[sore]) { v.sores.shift(); v.t = 0; if (v.sores[0] === "fist") { mood(v, 2.45); noise.hey(v.woman, aside(v.x, v.z), far(v.x, v.z), v.luck); } } }
      else if (v.state === "walk") {
        const [tx, tz] = goal(v), dx = tx - v.x, dz = tz - v.z, d = Math.hypot(dx, dz), turn = wrap(Math.atan2(dx, dz) - v.yaw), pace = d < 0.12 ? 0 : Math.min(0.72, 0.2 + d) * smooth(2, 0.4, Math.abs(turn)); v.yaw = wrap(v.yaw + clamp(turn, -2.6 * dt, 2.6 * dt)); v.v += clamp(pace - v.v, -4 * dt, 3 * dt); v.x += Math.sin(v.yaw) * v.v * dt; v.z += Math.cos(v.yaw) * v.v * dt; g.act = "walk";
        if ((d < 0.14 || v.t > 25) && v.ride?.state !== "right") { v.v = 0; g.act = "stand"; v.t = 0; if (v.ride && v.ride.state === "loose") { v.state = "right"; lift(v.ride, spotFor(v)); } else mount(v); }
      } else if (v.state === "right") { const w = v.ride!; v.yaw = wrap(v.yaw + clamp(wrap(Math.atan2(w.v.x - v.x, w.v.z - v.z) - v.yaw), -3 * dt, 3 * dt)); if (w.state === "up") { v.t = 0; if (v.keep!.push) { mount(v); const r = list.find((q) => q !== v && q.ride === w && q.state !== "mount"); if (r) mount(r); } else mount(v); } }
      else if (v.state === "mount" && v.t > 1.7) { done(v); return; }
      if (v.state !== "mount") Object.assign(me, { x: v.x, z: v.z, yaw: v.yaw, speed: v.v, vx: 0, vz: 0 });
      return;
    }
    write(k, f, herd.joints, i); herd.pose.needsUpdate = true; if (v.me) Object.assign(v.me, { x: v.x, z: v.z, speed: 0 });
  };
  /** somebody who cannot stand without their chair stays sitting on the ground until it is brought */
  const stuck = (v: Victim) => Boolean(v.g && v.ride && v.ride.v.kind === "chair" && !v.keep!.push);
  const after = (v: Victim) => { v.t = 0; if (v.own !== v.me) { v.state = "walk"; if (v.g) v.g.stand = clips[v.woman ? "idleF1" : "idleM1"]; } else done(v); };
  const spotFor = (v: Victim) => { // where a chair is set down: beside whoever needs it; a scooter where it lies
    const w = v.ride!, need = list.find((q) => q !== v && q.ride === w); if (w.v.kind === "scooter" || !need) { p4.set(0, 0, 1).applyQuaternion(q4.set(w.at.q[0], w.at.q[1], w.at.q[2], w.at.q[3])); return { x: w.v.x, z: w.v.z, yaw: Math.atan2(p4.x, p4.z) }; }
    return { x: need.x + Math.cos(need.yaw) * 0.75, z: need.z - Math.sin(need.yaw) * 0.75, yaw: need.yaw };
  };
  const goal = (v: Victim): [number, number] => { const w = v.ride; if (w && w.state === "loose") { const d = Math.hypot(v.x - w.at.x[0], v.z - w.at.x[2]) || 1; return [w.at.x[0] + ((v.x - w.at.x[0]) / d) * 0.72, w.at.x[2] + ((v.z - w.at.x[2]) / d) * 0.72]; } const a = v.own!, off = v.keep!.off; return [a.x + Math.sin(a.yaw) * (off + (v.keep!.act === "kerb" ? 0.55 : 0)), a.z + Math.cos(a.yaw) * (off + (v.keep!.act === "kerb" ? 0.55 : 0))]; };
  const lift = (w: Wreck, to: Wreck["to"]) => { w.state = "right"; w.t = 0; w.at.origin(w.from.p); w.from.q.set(w.at.q[0], w.at.q[1], w.at.q[2], w.at.q[3]); w.to = to; noise.crash("tin", 0.2, aside(w.v.x, w.v.z), far(w.v.x, w.v.z)); };
  /** back to where they sat, pushed or rode: from the pose they are in to that one */
  const mount = (v: Victim) => {
    const g = v.g!, a = v.own!, w = v.ride; if (v.state === "mount") return; read(v.k, herd.joints, v.i, v.f); capture(v.k, v.f, v.pose);
    if (w && w.state === "up") { a.yaw = w.to.yaw; a.x = w.to.x - Math.sin(a.yaw) * w.v.off; a.z = w.to.z - Math.cos(a.yaw) * w.v.off; }
    restore(v); v.state = "mount"; v.t = 0; void g;
  };
  const restore = (v: Victim) => { const g = v.g, q = v.keep; if (!g || !q) return; if (v.me && v.me !== v.own) { const n = o.extras.indexOf(v.me); if (n >= 0) o.extras.splice(n, 1); g.agent = v.own!; } Object.assign(g, { off: q.off, act: q.act, push: q.push, stand: q.stand, blend: 0 }); if (q.act === "sit" || q.act === "kerb") g.holdClip = null; };
  const done = (v: Victim) => {
    const n = list.indexOf(v); if (n < 0) return; list.splice(n, 1); freeAid(v); if (v === mine) { mine = null; return; }
    const g = v.g!, a = v.own!, w = v.ride; if (v.me === a) { restore(v); Object.assign(a, { x: v.x, z: v.z, yaw: v.yaw, hurt: 60 + v.harm * 60, flee: { x: 0, z: 0, t: 0.01, fromX: a.x, fromZ: a.z } }); a.fall = undefined; if (g.act !== "walk" && g.act !== "stand") g.act = "stand"; }
    sore.set(g, { x: v.x, z: v.z, harm: v.harm, v: 0, t: 0 }); mood(v, -0.25);
    if (!list.some((q) => q.own === a)) { a.fall = undefined; if (w) wrecks.splice(wrecks.indexOf(w), 1); }
  };
  const sore = new Map<Guest, { x: number; z: number; harm: number; v: number; t: number }>();
  /** Everything about them back as it was: they are out of the picture. */
  const drop = (v: Victim) => { restore(v); const n = list.indexOf(v); if (n >= 0) list.splice(n, 1); freeAid(v); if (v.own) v.own.fall = undefined; if (v.ride && wrecks.includes(v.ride)) wrecks.splice(wrecks.indexOf(v.ride), 1); if (v.g) heal(v.g); if (v === mine) mine = null; };
  const heal = (g: Guest) => { sore.delete(g); const i = guests.indexOf(g), prop = o.props.get(g); dirt.clean(item(i)); for (const b of [...loose.live]) if (b.from.person === i || b.from.person === prop) loose.back(b); g.agent.hurt = 0; o.face(i, null); };

  const chase = (w: Wreck, dt: number) => {
    const { v } = w; w.t += dt;
    if (w.state === "loose") {
      if (!w.at.asleep) { world.mover = null; world.solids = around(w.at); w.at.run(dt, world); w.roll += Math.hypot(w.at.v[0], w.at.v[2]) * dt * (w.at.asleep ? 0 : 1); if (w.at.slide > 1.2 && R() < dt * 9) noise.scrape(aside(v.x, v.z)); }
      w.at.origin(P as unknown as number[]); v.x = P[0]; v.y = P[1]; v.z = P[2]; m4.compose(p4.set(P[0], P[1], P[2]), q4.set(w.at.q[0], w.at.q[1], w.at.q[2], w.at.q[3]), one);
      // whoever came to help sets it up, or whoever pushes it; if neither is there in time they pull it over themselves
      const sits = list.find((q) => q.ride === w && stuck(q)); if (sits && sits.up && sits.state === "rise" && sits.at >= sits.up.pause[1] - 0.05 && w.at.asleep) { const a = aidOf(sits), near = Boolean(a && a.do); if (near || sits.age > 8.8) { if (a && near) a.t = 0; lift(w, { x: sits.x + Math.cos(sits.yaw) * 0.75, z: sits.z - Math.sin(sits.yaw) * 0.75, yaw: sits.yaw }); } else if (!a && w.t > 3) { w.t = 1; rouse(sits); } }
    } else {
      const u = smooth(0, v.kind === "chair" ? 1.7 : 1.5, w.t), y = height(w.to.x, w.to.z); q4.copy(w.from.q).slerp(r4.setFromAxisAngle(UP, w.to.yaw), u); p4.set(w.from.p[0] + (w.to.x - w.from.p[0]) * u, w.from.p[1] + (y - w.from.p[1]) * u + Math.sin(Math.PI * u) * 0.12, w.from.p[2] + (w.to.z - w.from.p[2]) * u); v.x = p4.x; v.y = p4.y; v.z = p4.z; m4.compose(p4, q4, one);
      if (u >= 1 && w.state === "right") { w.state = "up"; noise.crash("tin", 0.25, aside(v.x, v.z), far(v.x, v.z)); const alone = list.find((q) => q.ride === w && stuck(q)); if (alone && !list.some((q) => q !== alone && q.ride === w && q.state === "right")) mount(alone); }
    }
    return m4;
  };

  const update = (dt: number) => {
    if (dt <= 0) return; const { ride } = ctx, [fx, fz] = [-Math.sin(ride.heading), -Math.cos(ride.heading)]; Object.assign(mover, { x: ride.x, y: height(ride.x, ride.z), z: ride.z, heading: ride.heading, vx: fx * ride.speed, vz: fz * ride.speed });
    for (const v of [...list]) { const p = v.own?.group; if (p && (p.parked || p.fade <= 0)) { for (const q of list.filter((q) => q.own === v.own)) drop(q); continue; } tick(v, dt); }
    // nobody stands on somebody who is lying there; children keep further off
    for (const v of list) if (lying(v)) { const p = v.f.p; for (const g of guests) { const a = g.agent; if (a === v.me || a.fall || a.fixed || a.group.parked || Math.abs(a.x - p[3]) > 2.2 || Math.abs(a.z - p[5]) > 2.2) continue; let near = 9, nx = 0, nz = 0; for (const b of [1, 5, 6, 16, 17, 20, 21]) { const dx = a.x - p[b * 3], dz = a.z - p[b * 3 + 2], d = Math.hypot(dx, dz) || 1e-3; if (d < near) { near = d; nx = dx / d; nz = dz / d; } } const need = o.child(g) ? 1.3 : aids.has(g) ? 0.36 : 0.62; if (near > need) continue; const by = Math.min(need - near, 1.5 * dt), x = a.x + nx * by, z = a.z + nz * by; if (ground.depth(x, z, 0.2) > 0) continue; a.x = x; a.z = z; a.alert = Math.max(a.alert, 0.5); } }
    for (const [g, s] of sore) { const a = g.agent; s.t += dt; if (a.group.parked) { heal(g); continue; } }
    for (const [g, a] of aids) {
      const v = a.who, m = g.agent; a.t += dt; a.w += ((m.speed < 0.3 && a.do ? 1 : 0) - a.w) * Math.min(1, dt * 6); if (!v || m.group.parked || m.fall) { aids.delete(g); m.errand = undefined; o.face(guests.indexOf(g), null); if (!m.fall) m.flee = { x: 0, z: 0, t: 2, fromX: a.fx, fromZ: a.fz }; continue; }
      if (a.t < 0) { m.flee = undefined; m.errand = { x: m.x, z: m.z, fx: v.x, fz: v.z, pace: 0 }; continue; }
      const f = v.f, h = v.state === "down" || v.state === "rise" ? [f.p[15], f.p[17]] : [v.x, v.z], d = Math.hypot(m.x - h[0], m.z - h[1]) || 1, r = 0.72; m.flee = undefined; m.errand = { x: h[0] + ((m.x - h[0]) / d) * r, z: h[1] + ((m.z - h[1]) / d) * r, fx: h[0], fz: h[1], pace: v.state === "down" ? 0.4 : a.pace }; a.fx = h[0]; a.fz = h[1];
      if (Math.abs(d - r) < 0.35 && v.state !== "down") { a.do ??= "crouch"; a.doing += dt; } else if (d > 1.6) { a.do = null; a.doing = 0; }
      if (v.state === "walk" || v.state === "mount" || (v.state === "stand" && v.t > 1.4)) freeAid(v);
    }
    for (const [g, s] of film) { s.t -= dt; const a = g.agent; if (s.t > 0 && !a.fall && !a.group.parked && a.alert < 2.6) { const v = list[0]; if (a.flee) a.flee.t = Math.max(a.flee.t, 1); else a.flee = { x: 0, z: 0, t: 1, fromX: v?.x ?? a.x, fromZ: v?.z ?? a.z }; if (v) { a.flee.fromX = v.x; a.flee.fromZ = v.z; } } else { film.delete(g); g.hold = s.hold; g.stand = s.stand; } }
    if (crash && !crash.asleep) { world.mover = null; world.solids = around(crash); crash.run(dt, world); if (crash.slide > 1.2 && R() < dt * 9) noise.scrape(aside(crash.x[0], crash.x[2])); }
    // a chair or scooter lying in the way is shoved along
    if (Math.abs(ride.speed) > 0.6) for (const w of wrecks) { if (w.state !== "loose") continue; const dx = w.at.x[0] - ride.x, dz = w.at.x[2] - ride.z, s = Math.sign(ride.speed), along = (dx * fx + dz * fz) * s, off = dx * fz - dz * fx; if (along < 0.1 || along > 1.15 || Math.abs(off) > 0.6) continue; const on = Math.abs(ride.speed) * 1.1, now = (w.at.v[0] * fx + w.at.v[2] * fz) * s; if (now >= on) continue; w.at.wake(); w.at.v[0] += fx * s * (on - now); w.at.v[2] += fz * s * (on - now); w.at.v[1] += 0.5; w.at.w[1] += off * 3; ride.speed *= 0.86; noise.crash("tin", 0.5, aside(w.v.x, w.v.z), 2); }
    if (ache > 0) ache = Math.max(0, ache - dt / 45);
    dirt.update(dt); loose.update(dt, { x: ride.x, z: ride.z, heading: ride.heading, speed: ride.speed, vx: mover.vx, vz: mover.vz });
  };

  /** After the ordinary pose of person `i` has been worked out: what being hurt, or helping, does to it. */
  const overlay = (g: Guest | null, i: number, x: number, y: number, z: number, yaw: number) => {
    const v = of(i), a = g ? aids.get(g) : undefined; if (v ? v.state === "down" || v.state === "rise" : !a?.do) return;
    const k = v?.k ?? skels.get(i) ?? (skels.set(i, skeleton(cast[g!.cast], g!.size)), skels.get(i)!); read(k, herd.joints, i, past); capture(k, past, live); const { c } = live, f = v?.f ?? past;
    if (v && (v.state === "steady" || v.state === "mount")) {
      const long = v.state === "steady" ? 0.75 : 1.7, u = clamp(v.t / long, 0, 1), w = smooth(0, 1, u), high = v.state === "steady" ? 0 : 0.1; mix(mixed, v.pose, live, w); mixed.c[1] += Math.sin(Math.PI * w) * high;
      for (let e = 0; e < 2; e++) { const p = smooth(e * 0.4, 0.55 + e * 0.4, u), up = Math.sin(Math.PI * p) * (high ? 0.09 : 0.035); for (const at of [C.foot, C.footUp, C.footFore]) for (let m = 0; m < 3; m++) mixed.c[at + e * 3 + m] = v.pose.c[at + e * 3 + m] + (c[at + e * 3 + m] - v.pose.c[at + e * 3 + m]) * p; mixed.c[C.foot + e * 3 + 1] += up; }
      copy(live, mixed);
    } else if (v?.state === "stand" && v.sores.length) { const kind = v.sores[0], long = LONG[kind]; gesture(kind, k, c, yaw, v.t, smooth(0, 0.4, v.t) * smooth(long, long - 0.45, v.t), v.side); }
    else if (v?.state === "right") bow(k, c, yaw, 0.75 * smooth(0, 0.5, v.t) * smooth(1.7, 1.2, v.ride!.t), 0, 0);
    else if (v?.state === "walk") { const q = v.mark === "knee" || v.mark === "hip" ? "hip" : v.mark; gesture(q as Sore, k, c, yaw, v.age, 0.75, v.side); }
    else if (a?.do && a.who) { const p = a.who.f.p, near = Math.hypot(p[24] - x, p[26] - z) < Math.hypot(p[36] - x, p[38] - z) ? 24 : 36, at = [p[near], p[near + 1], p[near + 2]], up = at[1] - y, w = a.w * smooth(0, 0.5, a.doing), side = (at[0] - x) * Math.cos(yaw) - (at[2] - z) * Math.sin(yaw) > 0 ? 1 : -1; if (a.who.state === "rise" || a.who.state === "steady" || a.who.state === "stand") gesture(up < 0.75 ? "crouch" : up < 1.2 ? "help" : "show", k, c, yaw, a.doing, w, side, at); }
    solve(k, live, f); write(k, f, herd.joints, i);
  };
  const skels = new Map<number, Skel>();
  /** soft shade under a body on the ground */
  const shade = (v: Victim, n: number, most: number) => { const { f } = v; for (const [b, w] of [[1, 0.62], [5, 0.6], [6, 0.34], [16, 0.32], [20, 0.32], [17, 0.26], [21, 0.26], [9, 0.22], [13, 0.22]] as const) { if (n >= most) break; const x = f.p[b * 3], z = f.p[b * 3 + 2], h = height(x, z), q = 1 - clamp((f.p[b * 3 + 1] - h - 0.13) / 0.75, 0, 1); if (q < 0.03) continue; m4.makeScale(w * (1.35 - 0.35 * q), 1.5 * q * q, w * (1.35 - 0.35 * q)).setPosition(x, h + 0.011, z); o.spots.setMatrixAt(n++, m4); } return n; };
  const lying = (v: Victim) => v.state === "down" || v.state === "rise";
  void headAt; void qmul; void TEXELS;
  return { cry: (woman: boolean, x: number, z: number) => noise.yelp(woman, aside(x, z), far(x, z), R()), group, list, wrecks, spilt, of, strike, tumble, update, overlay, shade, lying, chase, wreck: (v: Vehicle) => wrecks.find((w) => w.v === v) ?? null, loose, aids, get mine() { return mine; }, limp: () => ache, get crash() { return crash; }, righted: () => { crash = null; }, clear: () => { for (const v of [...list]) if (v !== mine) drop(v); for (const g of [...sore.keys()]) heal(g); for (const g of [...aids.keys()]) release(g); }, copyMarks: (from: number, to: number[]) => { for (const t of to) dirt.copyTo(from, t); } };
};
export type Hurt = ReturnType<typeof hurt>;
