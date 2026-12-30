import * as T from "three";

import { ridesOf } from "../../core/rides";
import type { Control, Deed, Floor, Gate, Ladder, Lot, Spot, V3 } from "../../core/rides";
import type { Ctx, Solid } from "../../core/types";
import type { Grip, Hero, P3 } from "../people/hero";
import { Person } from "../orbit/person";
import type { World } from "./world";
import { makeLeap } from "./leap";
import type { Relief } from "./relief";

export const BODY = 0.24;
export const LET = 0.4;
const EYE = 1.6, STEP = 0.35, REACH = 0.62, WALK = 1.5, RUN = 3, SPRINT = 4.7;
type P = [number, number];
type Stand = { floor: Floor | null; x: number; y: number; z: number };
export type Act = { kind: "off" | "on" | "take" | "leave" | "wait" | "look" | "gate" | "do" | "climb"; ladder?: Ladder; deed?: Deed; words: string; spot?: Spot; lot?: Lot; id?: string; gate?: Gate };
type Pair = [Grip | null, Grip | null];
type Stance = { hip: P3; feet: [P3, P3]; yaw: number; hands: Pair };
export type Pull = { go: number; turn: number; run: boolean; strafe: boolean; dx: number; dy: number };

const WORDS: Record<string, string> = {
  "monorail.driver": "Drive", "monorail.desk": "Run the platform", "mover.desk": "Run the moving seats", "orbit.desk": "Run the Planet Wheel", "carousel.desk": "Run the carousel", "spins.desk": "Run the herons", "spins.cups": "Run the cups", "sled.desk": "Run the sleds", "mine.desk": "Run the mine train",
  "course.car": "Drive", "wheels.carriage": "Drive", "wheels.omnibus": "Drive", "river.wheel": "Take the wheel", "rails.cab": "Drive", "subs.helm": "Take the helm", "jungle.boat": "Take the boat", "carousel.horse": "Ride", "launch.desk": "Run the launch desk",
};
const OUT = ["course.car", "wheels.carriage", "wheels.omnibus", "carousel.horse"];
const SEAT = [0.672, 0.365, 0.212, -0.17], TILLER = [0.178, 0.997, -0.522];
// time, then where the hand is from the hip: right, up, ahead
const TOSS = [[0, 0.26, 0.12, 0.16], [0.1, 0.34, 0.36, 0.02], [0.26, 0.32, 0.8, -0.3], [0.32, 0.3, 0.92, -0.08], [0.4, 0.14, 0.82, 0.44], [0.54, -0.04, 0.34, 0.5], [0.7, -0.02, 0.08, 0.34], [0.95, 0.24, -0.04, 0.12]];
const HIDE = ["legs", "sleeveL", "sleeveR", "shirt", "watch", "band", "handL", "handR", "ghost"];
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

const inside = (x: number, z: number, edge: P[]) => {
  let is = false;
  for (let i = 0, j = edge.length - 1; i < edge.length; j = i++) {
    const [ax, az] = edge[i], [bx, bz] = edge[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) is = !is;
  }
  return is;
};
const cuts = (x0: number, z0: number, x1: number, z1: number, s: Solid) => {
  if ("r" in s) return false;
  const side = (px: number, pz: number, a: P, b: P) => (b[0] - a[0]) * (pz - a[1]) - (b[1] - a[1]) * (px - a[0]);
  return side(x0, z0, s.a, s.b) * side(x1, z1, s.a, s.b) < 0 && side(s.a[0], s.a[1], [x0, z0], [x1, z1]) * side(s.b[0], s.b[1], [x0, z0], [x1, z1]) < 0;
};
const off = (x: number, z: number, s: Solid): [number, number, number] => {
  let [px, pz, r] = [0, 0, BODY];
  if ("r" in s) [px, pz, r] = [s.x, s.z, BODY + s.r];
  else {
    const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], t = clamp(((x - s.a[0]) * ex + (z - s.a[1]) * ez) / (ex * ex + ez * ez || 1), 0, 1);
    [px, pz] = [s.a[0] + ex * t, s.a[1] + ez * t];
  }
  const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz) || 1e-6;
  return [dx / d, dz / d, r - d];
};
const depth = (x: number, z: number, list: Solid[]) => list.reduce((m, s) => Math.max(m, off(x, z, s)[2]), 0);
const press = (x: number, z: number, list: Solid[]): P => {
  for (let i = 0; i < 5; i++) {
    let any = false;
    for (const s of list) {
      const [nx, nz, d] = off(x, z, s);
      if (d <= 0.0005) continue;
      x += nx * d;
      z += nz * d;
      any = true;
    }
    if (!any) break;
  }
  return [x, z];
};

export const makeFoot = (ctx: Ctx, world: () => World, hands: { door: (x: number, z: number, reach: number) => string | null; relief: Relief; solid: (x: number, y: number, z: number) => boolean; heard: (what: "jump" | "land" | "grab" | "splash", hard: number) => void; lying?: () => "" | "up" | "over"; lift?: () => number; bars?: () => [P3, P3] }) => {
  const pushed = new Map<Control, number>();
  const rig = new T.Object3D(), view = new T.Object3D(), v = new T.Vector3(), back = new T.Matrix4(), dir = new T.Vector3();
  rig.name = "feet";
  rig.add(view);
  const s: { mode: "ride" | "foot" | "spot"; at: Stand; yaw: number; pitch: number; feet: number; tall: number; spot: Spot | null; pace: number; gone: number; run: boolean; stride: number; face: number; real: number; wish: number; spin: number; calm: number; still: number; low: number; crouch: boolean; burst: number; pivot: boolean } = {
    mode: "ride", at: { floor: null, x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, feet: 0, tall: EYE, spot: null, pace: 0, gone: 0, run: false, stride: 0, face: 0, real: 0, wish: 0, spin: 0, calm: 9, still: 0, low: 0, crouch: false, burst: 0, pivot: false,
  };
  const leap = makeLeap(hands.relief, world, hands.solid), { s: up } = leap;
  let poised = 0;
  let goal: { a: Act; at: V3; t: number; best: number; stuck: number; done: (a: Act) => void } | null = null;
  let fallen: { t: number; long: number; from: P3 } | null = null;
  let shiftOver: { t: number; long: number; from: Stance; high: number } | null = null, press0: { t: number; at: V3; push: () => void; a: Act; done: (a: Act) => void } | null = null;
  /** the throw: the arm goes back over the shoulder, comes through, and lets go at `LET` */
  let tossing: number | null = null;
  let righting: { t: number; long: number; a: Act; done: (a: Act) => void } | null = null;
  let grips: { c: Control; o: T.Object3D; at: T.Vector3; own: boolean }[] = [], lens = 0, worn: boolean | null = null, touching: { c: Control; t: number } | null = null;
  const tipQ = new T.Quaternion(), tipY = new T.Quaternion(), tipM = new T.Matrix4(), UPWARD = new T.Vector3(0, 1, 0), UPWARD2 = new T.Vector3();
  const slip = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
  let crowd: Solid[] = [], home: T.Object3D | null = null, shown: T.Object3D[] = [];
  const within = (a: T.Object3D | null, b: T.Object3D | null) => { for (let o = a; o; o = o.parent) if (o === b) return true; return false; };
  const kin = (a: T.Object3D | null, b: T.Object3D | null) => a === b || (a !== null && b !== null && (within(a, b) || within(b, a)));
  const rides = () => ridesOf(ctx.parts);
  const frameOf = (f: { frame: T.Object3D | null } | null) => f?.frame ?? null;
  const fresh = (f: T.Object3D) => (f.updateWorldMatrix(true, false), f.matrixWorld);
  const out = (frame: T.Object3D | null, x: number, y: number, z: number): V3 => {
    v.set(x, y, z);
    if (frame) v.applyMatrix4(fresh(frame));
    return [v.x, v.y, v.z];
  };
  const into = (frame: T.Object3D | null, x: number, y: number, z: number): V3 => {
    v.set(x, y, z);
    if (frame) v.applyMatrix4(back.copy(fresh(frame)).invert());
    return [v.x, v.y, v.z];
  };
  const turnOf = (frame: T.Object3D | null) => {
    if (!frame) return 0;
    const e = fresh(frame).elements;
    return Math.atan2(e[8], e[10]);
  };
  const top = (f: Floor, x: number, z: number) => (typeof f.y === "function" ? f.y(x, z) : f.y);
  const parked = (): Solid[] => {
    const { x, z, heading: h } = ctx.ride;
    return s.mode === "ride" ? [] : [-0.38, 0, 0.38].map((k) => ({ x: x - Math.sin(h) * k, z: z - Math.cos(h) * k, r: 0.26 }));
  };
  const ground = (x: number, z: number): Solid[] => {
    const w = world(), far = Math.abs(x - ctx.ride.x) + Math.abs(z - ctx.ride.z) > 4;
    return [...w.near(x, z).filter((o) => !w.soft.has(o)), ...(far ? [] : parked()), ...w.carts.flatMap((f) => f())];
  };
  const wallsAt = (f: Floor | null, x: number, z: number) => (f ? f.walls : ground(x, z));
  const support = (x: number, y: number, z: number, from: Floor | null, any = false): Stand | null => {
    let best: Stand | null = null, high = -Infinity;
    const shut = !any && from?.open?.() === false;
    for (const f of rides().floors) {
      if (!any && f !== from && !kin(frameOf(f), frameOf(from)) && (shut || f.open?.() === false)) continue;
      if (!any && f !== from && !f.frame && f.open?.() === false) continue;
      const [lx, ly, lz] = into(f.frame, x, y, z);
      if (!inside(lx, lz, f.edge)) continue;
      const h = top(f, lx, lz), rise = h - ly;
      if (Math.abs(rise) > STEP || rise + (f === from ? 0.02 : 0) <= high) continue;
      high = rise + (f === from ? 0.02 : 0);
      best = { floor: f, x: lx, y: h, z: lz };
    }
    if (best || shut) return best;
    const h = world().height(x, z);
    return h > -0.3 && Math.abs(h - y) <= STEP && !/water|pool|lagoon/i.test(String(world().surface(x, z))) ? { floor: null, x, y: h, z } : null;
  };
  const settle = (to: Stand): Stand | null => {
    const list = wallsAt(to.floor, to.x, to.z), [x, z] = press(to.x, to.z, list);
    if (depth(x, z, wallsAt(to.floor, x, z)) > 0.03 || Math.hypot(x - to.x, z - to.z) > 0.4) return null;
    if (!to.floor) {
      const h = world().height(x, z);
      return Math.abs(h - to.y) <= STEP ? { floor: null, x, y: h, z } : null;
    }
    return inside(x, z, to.floor.edge) ? { floor: to.floor, x, y: top(to.floor, x, z), z } : null;
  };
  const cross = (from: Stand, to: Stand, list: Solid[], frame: T.Object3D | null) => {
    const a = into(frame, ...out(frameOf(from.floor), from.x, from.y, from.z)), b = into(frame, ...out(frameOf(to.floor), to.x, to.y, to.z));
    return list.some((o) => cuts(a[0], a[2], b[0], b[2], o));
  };
  const reach = (at: Stand, dx: number, dz: number): Stand | null => {
    const frame = frameOf(at.floor), l = Math.hypot(dx, dz);
    if (l < 1e-7) return null;
    const list = wallsAt(at.floor, at.x, at.z), [nx, nz] = press(at.x + dx, at.z + dz, list), here = out(frame, nx, at.y, nz);
    const to = support(...here, at.floor);
    const same = to && to.floor === at.floor ? settle(to) : null, held = !at.floor && (nx - at.x) * dx + (nz - at.z) * dz < l * l * 0.5;
    if (same && !held) return same;
    if (to && to.floor !== at.floor) {
      const on = settle(to);
      if (on && !(on.floor && cross(at, on, on.floor.walls, on.floor.frame))) return on;
    }
    for (const k of [0.3, 0.45, REACH]) {
      const [x, z] = [at.x + (dx / l) * k, at.z + (dz / l) * k], on = support(...out(frame, x, at.y, z), at.floor);
      if (!on || on.floor === at.floor || (same && !on.floor?.frame)) continue;
      if (at.floor && cross(at, on, at.floor.walls, frame)) return null;
      if (on.floor && cross(at, on, on.floor.walls, on.floor.frame)) continue;
      const set = settle(on);
      if (set) return set;
    }
    return same;
  };
  const move = (dx: number, dz: number) => {
    const before = out(frameOf(s.at.floor), s.at.x, s.at.y, s.at.z);
    for (const a of [0, 0.45, -0.45, 0.9, -0.9, 1.25, -1.25]) {
      const c = Math.cos(a), k = Math.sin(a), to = reach(s.at, (dx * c - dz * k) * c, (dx * k + dz * c) * c);
      if (!to) continue;
      const after = out(frameOf(to.floor), to.x, to.y, to.z), far = Math.hypot(after[0] - before[0], after[2] - before[2]);
      if (a === 0 && far < Math.hypot(dx, dz) * 0.05) continue;
      shift(to, far > 0.16 ? before : null);
      return far;
    }
    return 0;
  };
  const shift = (to: Stand, glide: V3 | null) => {
    const [was, now] = [frameOf(s.at.floor), frameOf(to.floor)];
    if (glide) {
      const g = into(now, ...glide);
      [slip.x, slip.z] = [slip.x + g[0] - to.x, slip.z + g[2] - to.z];
    }
    if (was !== now) {
      s.yaw = wrap(s.yaw + turnOf(was) - turnOf(now));
      s.face = wrap(s.face + turnOf(was) - turnOf(now));
      s.feet = into(now, ...out(was, s.at.x, s.feet, s.at.z))[1];
      (now ?? ctx.scene).add(rig);
    }
    s.at = to;
  };
  const flat = (x: number, y: number, z: number) => support(x, y, z, null)?.y ?? null;
  const climb = (dt: number, pull: Pull) => {
    const c = up.climb!, { l } = c, go = pull.go * (pull.run ? 1.7 : 1.05), yaw = Math.atan2(l.n[0], l.n[1]);
    c.pace += (go - c.pace) * (1 - Math.exp(-dt * 10));
    c.y = Math.max(l.at[1], c.y + c.pace * dt);
    s.face = wrap(s.face + clamp(wrap(yaw - s.face), -7 * dt, 7 * dt));
    s.at = { floor: null, x: s.at.x + (l.at[0] - s.at.x) * Math.min(1, dt * 9), y: c.y, z: s.at.z + (l.at[2] - s.at.z) * Math.min(1, dt * 9) };
    s.feet = c.y;
    s.pace = s.real = s.wish = 0;
    s.stride += Math.abs(c.pace) * dt * 1.6;
    if (pull.go > 0 && c.y > l.at[1] + l.top - 0.75) {
      const high = l.top, ty = Math.max(hands.relief.top(l.land[0], l.land[2], 0.16, high + 0.4), high - 3);
      up.climb = null;
      up.feat = { kind: "mantle", t: 0.12, long: 1.15, from: [s.at.x, s.at.y, s.at.z], edge: [l.at[0] - l.n[0] * l.rail, high, l.at[2] - l.n[1] * l.rail], to: [l.land[0], ty, l.land[2]], yaw, high };
      hands.heard("grab", 0.3);
    } else if (pull.go < 0 && c.y <= l.at[1] + 0.02) { up.climb = null; }
  };
  const jump = () => {
    if (poised) return false;
    if (up.climb) {
      const { l } = up.climb;
      up.climb = null;
      Object.assign(up.loft!, { vy: 0.6, vx: l.n[0] * 1.3, vz: l.n[1] * 1.3, down: false, peak: s.at.y, t: 0 });
      return true;
    }
    if (s.mode !== "foot" || goal || shiftOver || press0 || fallen || up.feat || frameOf(s.at.floor) || (up.loft && !up.loft.down)) return false;
    s.crouch = false;
    hands.relief.track(s.at.x, s.at.y, s.at.z, true);
    if (hands.relief.listed && !hands.relief.fresh(s.at.x, s.at.y, s.at.z)) { poised = 0.25; return true; }
    spring();
    return true;
  };
  const spring = () => {
    poised = 0;
    const { x, y, z } = s.at, feat = leap.scan(x, y, z, s.face, flat);
    if (!up.loft) up.safe = [x, y, z];
    const l = (up.loft ??= { vy: 0, vx: 0, vz: 0, down: true, peak: y, t: 0, dip: 0, wet: 0 });
    s.at = { floor: null, x, y, z };
    s.feet = y;
    if (feat) { up.feat = feat; s.spin = 0; hands.heard(feat.kind === "hop" ? "jump" : "grab", 0.5); }
    else { Object.assign(l, { vy: 3.35, vx: -Math.sin(s.face) * s.real, vz: -Math.cos(s.face) * s.real, down: false, peak: y, t: 0 }); hands.heard("jump", 0.4); }
  };
  const tread = (dx: number, dz: number) => {
    const { x, y, z } = s.at;
    for (const a of [0, 0.45, -0.45, 0.9, -0.9, 1.25, -1.25]) {
      const c = Math.cos(a), k = Math.sin(a), nx = x + (dx * c - dz * k) * c, nz = z + (dx * k + dz * c) * c;
      if (leap.barred(x, y, z, nx, nz)) continue;
      s.at = { floor: null, x: nx, y, z: nz };
      return Math.hypot(nx - x, nz - z);
    }
    return 0;
  };
  const soar = (dt: number) => {
    const l = up.loft!, f = up.feat;
    l.dip = Math.max(0, l.dip - dt * 3.4);
    if (f) {
      f.t = Math.min(f.long, f.t + dt);
      const [x, y, z] = leap.travel(f);
      s.at = { floor: null, x, y, z };
      s.feet = y;
      s.face = wrap(s.face + clamp(wrap(f.yaw - s.face), -8 * dt, 8 * dt));
      if (f.t < f.long) return;
      up.feat = null;
      Object.assign(l, { down: false, vy: -0.4, vx: 0, vz: 0, peak: y, t: 0.05 });
    }
    const { x, y, z } = s.at, floor = leap.floorAt(x, y, z, flat(x, y, z));
    if (l.down) {
      if (y - floor <= 0.5) { s.at.y = floor; s.feet += (floor - s.feet) * (1 - Math.exp(-dt * 16)); }
      else Object.assign(l, { down: false, vy: 0, vx: -Math.sin(s.face) * s.real, vz: -Math.cos(s.face) * s.real, peak: y, t: 0.1 });
      const flush = support(x, s.at.y, z, null), on = flush && Math.abs(flush.y - s.at.y) < 0.06 ? settle(flush) : null;
      if (l.down && on && Math.hypot(on.x - x, on.z - z) < 0.02 && !on.floor?.frame) { up.loft = null; s.at = on; return; }
      return;
    }
    l.t += dt;
    l.vy -= leap.G * dt;
    const far = Math.hypot(l.vx, l.vz) * dt;
    if (far > 1e-4 && !tread(l.vx * dt, l.vz * dt)) l.vx = l.vz = 0;
    const ny = y + l.vy * dt, below = leap.floorAt(s.at.x, Math.max(ny, y - 0.05), s.at.z, flat(s.at.x, ny, s.at.z));
    l.peak = Math.max(l.peak, ny);
    const drowns = ny < -0.45 && flat(s.at.x, ny, s.at.z) === null && world().height(s.at.x, s.at.z) < -0.3;
    if (l.vy <= 0 && ny <= below && !drowns) {
      const drop = l.peak - below;
      s.at.y = s.feet = below;
      Object.assign(l, { down: true, vy: 0, vx: 0, vz: 0, dip: clamp(drop / 1.6, 0.25, 1) });
      hands.heard("land", clamp(drop / 3, 0.15, 1));
      if (drop > 3.1) { fallen = { t: 0.46, long: drop > 6 ? 5 : 2.9, from: [s.at.x, below + 0.6, s.at.z] }; s.pace = s.wish = s.real = s.spin = 0; }
      return;
    }
    s.at.y = s.feet = ny;
    if (drowns || ny < Math.min(up.safe[1], world().height(s.at.x, s.at.z)) - 3.2 || (/water|pool|lagoon/i.test(String(world().surface(s.at.x, s.at.z))) && ny < -0.35)) {
      hands.heard("splash", 1);
      const [sx, sy, sz] = up.safe, on = land(sx, sy, sz, null, true);
      up.loft = null;
      up.lost = 1;
      if (on) { shift(on, null); s.feet = on.y; }
    }
  };
  const pose = () => {
    ctx.camera.getWorldPosition(v);
    ctx.camera.getWorldDirection(dir);
    return { x: v.x, y: v.y, z: v.z, yaw: Math.atan2(-dir.x, -dir.z), pitch: Math.asin(clamp(dir.y, -1, 1)) };
  };
  const glide = (from: ReturnType<typeof pose>, frame: T.Object3D | null, x: number, y: number, z: number, yaw: number, pitch: number) => {
    const p = into(frame, from.x, from.y, from.z), k = ctx.calm || lens > 0.5 || Math.hypot(p[0] - x, p[1] - y, p[2] - z) > 6 ? 0 : 1;
    Object.assign(slip, { x: (p[0] - x) * k, y: (p[1] - y) * k, z: (p[2] - z) * k, yaw: wrap(from.yaw - turnOf(frame) - yaw) * k, pitch: (from.pitch - pitch) * k });
  };
  const wear = (on: boolean) => {
    if (!on && !shown.length) ctx.parts.scooter?.group.traverse((o) => { if (HIDE.includes(o.name) && o.visible) shown.push(o); });
    for (const o of shown) o.visible = on;
    if (on) shown = [];
  };
  const land = (x: number, y: number, z: number, from: Floor | null, any = false): Stand | null => {
    for (const r of [0, 0.25, 0.5, 0.8, 1.1]) for (let i = 0; i < (r ? 12 : 1); i++) {
      const a = (i / 12) * Math.PI * 2, to = support(x + Math.sin(a) * r, y, z + Math.cos(a) * r, from, any), on = to && settle(to);
      if (on) return on;
    }
    return null;
  };

  const quit = () => {
    const { spot } = s;
    if (!spot) return;
    for (const c of spot.controls) if (c.rest !== undefined && c.value !== c.rest) c.set(c.rest);
    spot.leave?.();
    if (spot.hands) spot.hands.visible = false;
    s.spot = null;
  };
  const goHome = () => {
    up.loft = up.feat = up.climb = null;
    quit();
    getOff();
    Object.assign(slip, { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 });
    s.yaw = ctx.ride.heading;
  };
  const ahead = (yaw: number): [number, number] => [-Math.sin(yaw), -Math.cos(yaw)];
  const standing = (x: number, y: number, z: number, yaw: number): Stance => {
    const [fx, fz] = ahead(yaw), foot = (e: number): P3 => [x + fz * e * 0.1, y + 0.087, z - fx * e * 0.1];
    return { hip: [x, y + 0.9, z], feet: [foot(1), foot(-1)], yaw, hands: [null, null] };
  };
  const palmed = (o: T.Object3D, i: number): Grip => {
    const e = fresh(o).elements, l = Math.hypot(e[0], e[1], e[2]) || 1, k = Math.hypot(e[8], e[9], e[10]) || 1, d = i ? -1 / l : 1 / l;
    return { at: [e[12], e[13], e[14]], bar: [e[0] * d, e[1] * d, e[2] * d], fwd: [-e[8] / k, -e[9] / k, -e[10] / k], aim: o.userData.open ? 1 : 0.35, cock: o.userData.open ? 0 : 0.3, fist: o.userData.open ? "open" : "grip" };
  };
  const holds = (p: Spot, yaw: number, chest: P3, hip: P3 | null): Pair => {
    const [fx, fz] = ahead(yaw), inward = (i: number): P3 => (i ? [fz, 0, -fx] : [-fz, 0, fx]), side = (x: number, z: number) => (x - chest[0]) * fz - (z - chest[2]) * fx, out: Pair = [null, null], poke: P3 = [fx * 0.72, -0.69, fz * 0.72];
    const spotOf = (g: { o: T.Object3D; at: T.Vector3 }): P3 => (v.copy(g.at).applyMatrix4(fresh(g.o)), [v.x, v.y, v.z]);
    const { held } = Person, names = ["palmL", "palmR"];
    if (held) held.forEach((h, i) => { out[i] = { at: [h.at.x, h.at.y + (h.press ? 0.012 : 0), h.at.z], bar: h.press ? inward(i) : [h.bar.x, h.bar.y, h.bar.z], fwd: h.press === 2 ? poke : [h.fwd.x, h.fwd.y, h.fwd.z], aim: h.press === 2 ? 0.85 : 0.35, cock: h.press === 2 ? 0 : 0.3, fist: h.press === 2 ? "point" : "grip" }; });
    else for (const i of [0, 1]) { const o = p.palms ? p.palms[i] : p.hands?.getObjectByName(names[i]); if (o) out[i] = palmed(o, i); }
    if (!held && !p.palms) for (const g of grips) {
      if (!g.own) continue;
      const at = spotOf(g), i = side(at[0], at[2]) > 0.05 ? 0 : 1;
      if (Math.hypot(at[0] - chest[0], at[1] - chest[1], at[2] - chest[2]) < 0.95) out[i] = { at, bar: inward(i), fist: "grip" };
    }
    if (hip) for (const i of [0, 1]) out[i] ??= { at: [hip[0] + fx * 0.31 + fz * (i ? -0.13 : 0.13), hip[1] + 0.125, hip[2] + fz * 0.31 - fx * (i ? -0.13 : 0.13)], bar: inward(i), fwd: [fx, -0.1, fz], aim: 0.6, cock: 0.05, fist: "open", lap: true };
    const hot = pushed.size ? [...pushed.keys()][0] : touching?.c, g = hot && !held?.some((h) => h.press) ? grips.find((o) => o.c === hot) : null;
    if (g && !(g.own && out.some((o) => o && o.fist === "grip" && Math.hypot(...spotOf(g).map((q, k) => q - o.at[k])) < 0.12))) {
      const at = spotOf(g), i = side(at[0], at[2]) > 0.08 ? 0 : 1;
      out[i] = g.c.kind === "button" ? { at: [at[0], at[1] + 0.012, at[2]], bar: inward(i), fwd: poke, aim: 0.85, cock: 0, fist: "point" } : { at: [at[0], at[1] + 0.01, at[2]], bar: inward(i), fist: g.c.kind === "dial" ? "half" : "grip" };
    }
    return out;
  };
  const at3 = (o: T.Object3D, x: number, y: number, z: number): P3 => (v.set(x, y, z).applyMatrix4(fresh(o)), [v.x, v.y, v.z]);
  const stance = (): Stance => {
    if (s.mode === "foot") return standing(...out(frameOf(s.at.floor), s.at.x + slip.x, s.feet, s.at.z + slip.z), s.face + turnOf(frameOf(s.at.floor)));
    if (s.mode === "ride") {
      const g = ctx.parts.scooter?.group, tiller = (ctx.parts.scooter?.horn as T.Object3D | undefined)?.parent, yaw = ctx.ride.heading;
      if (!g || !tiller) return standing(ctx.ride.x, 0, ctx.ride.z, yaw);
      return { hip: at3(g, 0, SEAT[0], SEAT[1]), feet: [at3(g, -0.125, SEAT[2], SEAT[3]), at3(g, 0.125, SEAT[2], SEAT[3])], yaw, hands: [-1, 1].map((e): Grip => { const a = at3(tiller, e * TILLER[0], TILLER[1], TILLER[2]), b = at3(tiller, 0, TILLER[1], TILLER[2]), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); return { at: a, bar: [(b[0] - a[0]) / l, (b[1] - a[1]) / l, (b[2] - a[2]) / l], fist: "grip" }; }) as Pair };
    }
    const p = s.spot!, [x, y, z] = out(p.frame, ...p.eye), yaw = turnOf(p.frame) + p.yaw, [fx, fz] = ahead(yaw);
    if (p.kind === "stand") return { ...standing(x - fx * 0.05, y - 1.6, z - fz * 0.05, yaw), hands: holds(p, yaw, [x, y - 0.35, z], null) };
    const [lx, lz] = ahead(p.yaw), low = p.sit?.drop ?? 0.34, fore = p.sit?.reach ?? 0.44, [ex, ey, ez] = p.eye, hx = ex - lx * 0.05, hz = ez - lz * 0.05, hip = out(p.frame, hx, ey - 0.7, hz), foot = (e: number): P3 => out(p.frame, hx + lx * fore + lz * e * 0.11, ey - 0.7 - low, hz + lz * fore - lx * e * 0.11);
    return { hip, feet: [foot(1), foot(-1)], yaw, hands: holds(p, yaw, [x, y - 0.35, z], hip) };
  };
  const settleInto = (from: Stance, long: number, high = 0.07) => { shiftOver = { t: 0, long: ctx.calm ? 0.35 : long, from, high }; };
  const mixed = (): Stance & { moving: boolean; k: number } => {
    const to = stance(), m = shiftOver;
    if (!m) return { ...to, moving: false, k: 1 };
    const k = clamp(m.t / m.long, 0, 1), soft = (q: number) => { const t = clamp(q, 0, 1); return t * t * (3 - 2 * t); }, e = soft(k);
    const mix = (a: P3, b: P3, q: number, up: number): P3 => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + up * Math.sin(Math.PI * q), a[2] + (b[2] - a[2]) * q];
    const far = (i: 0 | 1) => Math.hypot(to.hip[0] - m.from.feet[i][0], to.hip[2] - m.from.feet[i][2]), lead = far(0) < far(1) ? 0 : 1;
    const step = (i: 0 | 1) => { const q = soft(i === lead ? k * 1.75 : (k - 0.4) * 1.67), wide = Math.hypot(to.feet[i][0] - m.from.feet[i][0], to.feet[i][2] - m.from.feet[i][2]); return mix(m.from.feet[i], to.feet[i], q, Math.min(0.22, 0.05 + wide * 0.2)); };
    return { hip: mix(m.from.hip, to.hip, e, m.high), feet: [step(0), step(1)], yaw: m.from.yaw + wrap(to.yaw - m.from.yaw) * soft(k * 1.3), hands: k > 0.62 ? to.hands : [null, null], moving: true, k };
  };
  const getOff = (lot?: Lot, prefer: P[] = []) => {
    const { ride } = ctx, y = world().height(ride.x, ride.z), [fx, fz] = [-Math.sin(ride.heading), -Math.cos(ride.heading)];
    const spots: P[] = [];
    if (lot) spots.push([lot.foot[0], lot.foot[2]]);
    for (const [side, along] of [...prefer, [1, 0], [-1, 0], [1, -0.5], [-1, -0.5], [0, -1.05], [0, 1.1], [1.3, 0], [-1.3, 0]]) spots.push([ride.x - fz * side * 0.78 + fx * along, ride.z + fx * side * 0.78 + fz * along]);
    const from = pose(), was = stance();
    s.mode = "foot";
    for (const [x, z] of spots) {
      const to = support(x, y, z, null), on = to && settle(to);
      if (!on || (!on.floor && ground(x, z).some((o) => cuts(ride.x, ride.z, on.x, on.z, o)))) continue;
      s.at = on;
      (frameOf(on.floor) ?? ctx.scene).add(rig);
      Object.assign(s, { yaw: from.yaw - turnOf(frameOf(on.floor)), pitch: 0, feet: on.y, tall: on.floor?.eye ?? EYE, pace: 0, face: ride.heading - turnOf(frameOf(on.floor)) });
      glide(from, frameOf(on.floor), on.x, on.y + s.tall, on.z, s.yaw, 0);
      settleInto(was, 0.85);
      Object.assign(ride, { on: false, speed: 0, throttle: 0, horn: 0 });
      if (ctx.parts.scooter?.eye !== view) home = ctx.parts.scooter?.eye ?? null;
      if (ctx.parts.scooter) ctx.parts.scooter.eye = view;
      return true;
    }
    s.mode = "ride";
    return false;
  };
  type Hurt = { mine: { x: number; z: number; yaw: number; f: { p: Float32Array }; hurry: number; state: string } | null; limp: () => number; tumble: (blow: { fx: number; fz: number; speed: number; off: number }, dt: number) => unknown };
  const hurt = () => (ctx.parts.people as unknown as { hurt?: Hurt | null } | undefined)?.hurt ?? null;
  /** Thrown off at speed. The body falls by itself; whoever plays gets it back once it stands. */
  const crash = (speed: number, off: number, dt: number) => {
    const h = hurt(), { ride } = ctx, way = Math.sign(ride.speed) || 1;
    if (s.mode !== "ride" || !h || h.mine) return false;
    const from = stance().hip, was = pose(), y = world().height(ride.x, ride.z), [fx, fz] = ahead(ride.heading);
    if (!h.tumble({ fx: fx * way, fz: fz * way, speed, off }, dt)) return false;
    s.mode = "foot"; s.at = { floor: null, x: ride.x, y, z: ride.z }; ctx.scene.add(rig);
    Object.assign(s, { yaw: was.yaw, pitch: 0, feet: y, tall: EYE, pace: 0, wish: 0, real: 0, spin: 0, face: ride.heading });
    glide(was, null, s.at.x, y + s.tall, s.at.z, s.yaw, 0);
    shiftOver = null; fallen = { t: 0, long: 1e9, from };
    Object.assign(ride, { on: false, speed: 0, throttle: 0, horn: 0 });
    if (ctx.parts.scooter?.eye !== view) home = ctx.parts.scooter?.eye ?? null;
    if (ctx.parts.scooter) ctx.parts.scooter.eye = view;
    return true;
  };
  const tumbling = (pull: Pull) => {
    const v = hurt()?.mine;
    if (v) { const y = world().height(v.x, v.z); s.at = { floor: null, x: v.x, y, z: v.z }; s.feet = y; if (v.state === "steady") s.face = wrap(v.yaw - Math.PI); if (Math.abs(pull.go) + Math.abs(pull.turn) > 0.3 || pull.run) v.hurry = 2; return; }
    fallen = null; const on = land(s.at.x, s.at.y, s.at.z, null, true);
    if (on) shift(on, [s.at.x, s.at.y, s.at.z]);
  };
  const spill = () => {
    if (s.mode !== "ride") return false;
    const from = stance().hip;
    if (!getOff(undefined, [[0.75, -1.15], [-0.75, -1.15], [0, -1.6], [1.1, -0.5], [-1.1, -0.5]])) return false;
    shiftOver = null;
    fallen = { t: 0, long: 3.7, from };
    s.pace = s.wish = s.real = s.spin = 0;
    return true;
  };
  const getOn = () => {
    up.loft = up.feat = up.climb = null;
    const was = stance();
    s.mode = "ride";
    settleInto(was, 0.85);
    ctx.ride.on = true;
    if (ctx.parts.scooter && home) ctx.parts.scooter.eye = home;
    rig.removeFromParent();
  };
  const take = (spot: Spot) => {
    up.loft = up.feat = up.climb = null;
    const from = pose(), was = stance();
    s.mode = "spot";
    s.spot = spot;
    s.pace = s.wish = s.spin = 0;
    (spot.frame ?? ctx.scene).add(rig);
    Object.assign(s, { yaw: spot.gaze ?? 0, pitch: 0 });
    glide(from, spot.frame, ...spot.eye, spot.yaw, spot.pitch);
    spot.enter?.();
    if (spot.hands) spot.hands.visible = true;
    touching = null;
    const box = new T.Box3();
    grips = spot.controls.map((c) => {
      const o = c.grip ?? c.object, at = new T.Vector3();
      fresh(o);
      if (!c.grip && !box.setFromObject(o).isEmpty()) { box.getCenter(at); if (c.kind !== "lever") at.y = box.max.y; o.worldToLocal(at); }
      return { c, o, at, own: c.kind === "lever" && (c.id === spot.axis || c.id === spot.turn) };
    });
    settleInto(was, spot.kind === "seat" ? 1.15 : 0.45, spot.kind === "seat" ? 0.1 : 0);
  };
  const leave = () => {
    const { spot } = s;
    if (!spot || !spot.free()) return false;
    const from = pose(), was = stance(), [x, y, z] = out(spot.frame, ...spot.from); let on = land(x, y, z, null, true), drops = false;
    if (!on && spot.kind === "seat") on = land(...out(spot.frame, -spot.from[0], spot.from[1], spot.from[2]), null, true);
    if (!on && spot.kind === "seat" && world().height(x, z) > -0.3 && y > world().height(x, z)) { on = { floor: null, x, y, z }; drops = true; }     // no footing beside it: over the edge and down
    if (!on) return false;
    quit();
    s.mode = "foot";
    s.at = on;
    s.wish = s.spin = 0;
    const frame = frameOf(on.floor);
    (frame ?? ctx.scene).add(rig);
    const [bx, , bz] = out(frame, on.x, on.y, on.z), away = Math.atan2(was.hip[0] - bx, was.hip[2] - bz);
    Object.assign(s, { yaw: wrap(from.yaw - turnOf(frame)), pitch: 0, feet: on.y, tall: on.floor?.eye ?? EYE, face: (spot.kind === "seat" ? away : was.yaw) - turnOf(frame) });
    settleInto(was, spot.kind === "seat" ? 1.05 : 0.4, spot.kind === "seat" ? 0.1 : 0);
    glide(from, frame, on.x, on.y + s.tall, on.z, s.yaw, 0);
    if (drops) { up.safe = [x, world().height(x, z), z]; up.loft = { vy: 0, vx: 0, vz: 0, down: false, peak: on.y, t: 0.1, dip: 0, wet: 0 }; }
    return true;
  };

  const here = (): V3 => (s.mode === "ride" ? [ctx.ride.x, world().height(ctx.ride.x, ctx.ride.z), ctx.ride.z] : s.spot ? out(s.spot.frame, ...s.spot.from) : out(frameOf(s.at.floor), s.at.x, s.at.y, s.at.z));
  const spotNear = (slack = 0) => {
    const at = here();
    let best = Infinity, found: Spot | null = null;
    for (const p of rides().spots) {
      const [x, y, z] = out(p.frame, ...p.from), far = Math.hypot(x - at[0], z - at[2]);
      if (far > p.reach + slack + (p.kind === "stand" ? 0.35 : 0) || Math.abs(y - at[1]) > 0.8 || far >= best) continue;
      if (!kin(p.frame, frameOf(s.at.floor)) && !p.free()) continue;
      [best, found] = [far, p];
    }
    return found;
  };
  const gateNear = () => {
    const [x, y, z] = here();
    return rides().gates.find((g) => !g.open() && Math.hypot(g.at[0] - x, g.at[2] - z) < g.reach && Math.abs(g.at[1] - 1 - y) < 0.9) ?? null;
  };
  const deedNear = () => {
    const [x, y, z] = here();
    let best = Infinity, found: Deed | null = null;
    for (const d of rides().deeds) {
      const far = Math.hypot(d.at[0] - x, d.at[2] - z);
      if (far > d.reach || far >= best || Math.abs(d.at[1] - 1 - y) > 1.2 || !d.words()) continue;
      [best, found] = [far, d];
    }
    return found;
  };
  const choose = (): Act | null => {
    const { ride } = ctx;
    if (goal || shiftOver || press0 || fallen || righting || up.feat || up.climb || (up.loft && !up.loft.down)) return null;
    if (s.mode === "spot") return s.spot!.free() ? { kind: "leave", words: s.spot!.kind === "seat" ? "Get up" : "Step away" } : { kind: "wait", words: "Still moving" };
    const at = here();
    if (s.mode === "ride") {
      if (Math.abs(ride.speed) > 0.05) return null;
      const lot = rides().lots.find((l) => Math.hypot(l.at[0] - ride.x, l.at[2] - ride.z) < l.reach);
      return { kind: "off", words: "Get off", lot };
    }
    const spot = spotNear();
    if (spot) return { kind: "take", spot, words: spot.label ?? WORDS[spot.id] ?? (spot.kind === "seat" ? "Get in" : "Take the controls") };
    for (const ladder of rides().ladders) {
      if (Math.hypot(ladder.at[0] - at[0], ladder.at[2] - at[2]) < 0.95 && Math.abs(ladder.at[1] - at[1]) < 0.7) return { kind: "climb", words: "Climb", ladder };
      if (Math.hypot(ladder.land[0] - at[0], ladder.land[2] - at[2]) < 1.1 && Math.abs(ladder.top - at[1]) < 1) return { kind: "climb", words: "Climb down", ladder };
    }
    const gate = gateNear();
    if (gate) return { kind: "gate", words: "Open", gate };
    const deed = deedNear();
    if (deed) return { kind: "do", words: deed.words()!, deed };
    // after a fall it may lie a few steps off: it is still offered, and one walks over to it
    if (Math.hypot(ride.x - at[0], ride.z - at[2]) < (hands.lying?.() ? 5 : 2) && Math.abs(world().height(ride.x, ride.z) - at[1]) < 0.8) return { kind: "on", words: hands.lying?.() === "over" ? "Pick up the scooter" : "Ride" };
    const id = s.at.floor ? null : hands.door(at[0], at[2], 0.62);
    return id ? { kind: "look", words: "Look in", id } : null;
  };
  const beside = (): V3 => {
    const { ride } = ctx, [fx, fz] = ahead(ride.heading), [x, y, z] = here(), side = (x - ride.x) * -fz + (z - ride.z) * fx > 0 ? 1 : -1;
    return [ride.x - fz * side * 0.6 + fx * 0.02, y, ride.z + fx * side * 0.6 + fz * 0.02];
  };
  const at0 = (l: Ladder) => Math.abs(here()[1] - l.at[1]) > 1.5;
  const act = (a: Act | null, done: (a: Act) => void) => {
    s.crouch = false;
    if (!a || goal || shiftOver || press0 || righting || fallen) return;
    if (a.kind === "off") return void (getOff(a.lot) && done(a));
    if (a.kind === "leave") return void (leave() && done(a));
    if (a.kind === "look") return done(a);
    const at = a.kind === "take" ? out(a.spot!.frame, ...a.spot!.from) : a.kind === "gate" || a.kind === "do" ? here() : a.kind === "on" ? beside() : a.kind === "climb" ? (at0(a.ladder!) ? a.ladder!.land : a.ladder!.at) : null;
    if (at) goal = { a, at, t: 0, best: Infinity, stuck: 0, done };
  };
  const commit = () => {
    const { a, done } = goal!;
    goal = null;
    if (a.kind === "climb") {
      const l = a.ladder!, high = at0(l);
      up.loft ??= { vy: 0, vx: 0, vz: 0, down: true, peak: 0, t: 0, dip: 0, wet: 0 };
      if (!high) up.safe = [s.at.x, s.at.y, s.at.z];
      up.climb = { l, y: high ? l.top - 0.85 : Math.max(l.at[1], s.at.y), pace: 0 };
      hands.heard("grab", 0.3);
      return void done(a);
    }
    if (a.kind === "gate") return void (press0 = { t: 0, at: a.gate!.at, push: a.gate!.push, a, done });
    if (a.kind === "do") return void (press0 = { t: 0, at: a.deed!.at, push: a.deed!.run, a, done });
    if (a.kind === "take") {
      if (!a.spot!.free()) return;
      take(a.spot!);
    } else if (hands.lying?.()) return void (righting = { t: 0, long: hands.lift!(), a, done });
    else getOn();
    done(a);
  };

  const walk = (dt: number, pull: Pull) => {
    if (up.climb) return climb(dt, pull);
    const drift = s.at.floor?.carry?.(s.at.x, s.at.z);
    if (drift && (drift[0] || drift[1])) move(drift[0] * dt, drift[1] * dt);
    if (up.loft) soar(dt);
    if (!s.at.floor && !up.loft) {
      for (const o of crowd) {
        const [nx, nz, d] = off(s.at.x, s.at.z, "r" in o ? { ...o, r: Math.min(o.r, 0.34) } : o);
        if (d > 0) move(nx * Math.min(d, dt * 1.2), nz * Math.min(d, dt * 1.2));
      }
    }
    const out3 = lens > 0.5, free = pull.strafe || out3;
    if (!free) s.yaw = wrap(s.yaw + pull.turn * dt * 1.9);
    const side = free ? -pull.turn : 0, size = Math.max(1, Math.hypot(pull.go, side)), want = s.crouch && !goal ? 1.05 : pull.run && !goal ? RUN + (SPRINT - RUN) * s.burst * s.burst * (3 - 2 * s.burst) : WALK, sore = 1 - 0.4 * (hurt()?.limp() ?? 0), aloft = Boolean(up.loft && !up.loft.down) || Boolean(up.feat);
    let go = (pull.go * (pull.go < 0 && !out3 ? 0.7 : 1)) / size, by = (side * (out3 ? 1 : 0.85)) / size, aim: P | null = null;
    if (goal) {
      const [tx, , tz] = into(frameOf(s.at.floor), ...goal.at), [ex, ez] = [tx - s.at.x, tz - s.at.z], far = Math.hypot(ex, ez);
      goal.t += dt;
      goal.stuck = far < goal.best - 0.01 ? 0 : goal.stuck + dt;
      goal.best = Math.min(goal.best, far);
      if (far < 0.09 || goal.t > (goal.a.kind === "on" && hands.lying?.() ? 5 : 2.4) || goal.stuck > 0.4) {
        commit();
        s.pace = s.real = s.wish = s.spin = 0;
        return;
      }
      aim = [ex / far, ez / far];
      go = Math.min(1, 0.35 + far * 1.4);
      by = 0;
    } else if ((shiftOver && shiftOver.t < shiftOver.long * 0.58) || press0 || righting || fallen || up.feat) go = by = 0;
    const push = Math.hypot(go, by), arc = out3 && !goal, still = s.pace < 0.35;
    const [sn, cs] = [Math.sin(s.yaw), Math.cos(s.yaw)], way: P | null = push ? aim ?? [(-sn * go + cs * by) / push, (-cs * go - sn * by) / push] : null;
    const off0 = way ? wrap(Math.atan2(-way[0], -way[1]) - s.face) : 0, gap = Math.abs(off0);
    s.pivot = arc && !still && (s.pivot ? gap > 0.45 : gap > 1.9);
    s.burst = clamp(s.burst + (pull.run && push > 0.7 && gap < 0.7 && s.pace > RUN * 0.85 && !aloft && !s.crouch ? dt / 1.1 : -dt * 2.4), 0, 1);
    const most = s.pivot ? 10.5 : still ? 8 : s.pace > 2 ? 4.6 : 6;
    s.spin += ((way ? clamp(off0 * (s.pivot ? 9 : still ? 8 : 6.5), -most, most) : 0) - s.spin) * (1 - Math.exp(-dt * (s.pivot ? 20 : way ? 15 : 11)));
    if (goal || shiftOver) s.spin = clamp(off0 * 9, -9, 9);
    const turnBy = s.spin * dt;
    s.face = wrap(s.face + (way && Math.abs(turnBy) > Math.abs(off0) && turnBy * off0 > 0 ? off0 : turnBy));
    const lined = arc && way ? clamp(1.35 - Math.abs(off0) / 1.25, still ? 0 : s.pivot ? 0.1 : 0.25, 1) : 1, rise = goal ? 30 : s.pivot ? 18 : push ? 13 : 14 - 7 * s.burst;
    s.wish += (want * sore * push * lined - s.wish) * (1 - Math.exp(-dt * rise));
    s.pace += (s.wish - s.pace) * (1 - Math.exp(-dt * (goal ? 9 : s.pivot ? 16 : push ? 11 : 13 - 6 * s.burst)));
    s.run = pull.run && push > 0.5;
    if (s.pace > 0.02 && (way || arc)) {
      const [dx, dz] = arc || !way ? [-Math.sin(s.face), -Math.cos(s.face)] : way;
      let left = s.pace * dt, done = 0;
      while (left > 1e-5) {
        const k = Math.min(0.08, left);
        done += aloft ? k : up.loft ? tread(dx * k, dz * k) : move(dx * k, dz * k);
        left -= k;
      }
      if (dt > 0) s.real += (Math.min(done / dt, s.pace) - s.real) * (1 - Math.exp(-dt * 12));
      s.gone += Math.min(done, s.pace * dt * 1.5);
      if (!aloft) s.stride += Math.min(done, s.pace * dt * 1.5);
      if (dt > 0 && done / dt < s.pace * 0.35) s.wish *= Math.exp(-dt * 6);
    } else s.real *= Math.exp(-dt * 14);
    s.calm = pull.dx || pull.dy ? 0 : s.calm + dt;
    s.still = s.pace > 0.1 || pull.dx || pull.dy ? 0 : s.still + dt;
    if (arc && !pull.strafe && s.pace > 0.3 && s.calm > 1.1) {
      const behind = wrap(s.face - s.yaw);
      if (Math.abs(behind) < 2.5) s.yaw = wrap(s.yaw + clamp(behind * 0.95, -1.15, 1.15) * Math.min(1, s.pace / 1.3) * Math.min(1, (s.calm - 1.1) * 1.6) * dt);
    }
    if (aloft && up.loft) { const { loft: l } = up, k = 1 - Math.exp(-dt * 1.6); l.vx += (-Math.sin(s.face) * s.pace - l.vx) * k; l.vz += (-Math.cos(s.face) * s.pace - l.vz) * k; }
    s.low += ((s.crouch && !up.loft?.vy ? 1 : 0) - s.low) * (1 - Math.exp(-dt * 9));
    if (!up.loft) s.feet += (s.at.y - s.feet) * (1 - Math.exp(-dt * 14));
    s.tall += ((s.at.floor?.eye ?? EYE) - s.tall) * (1 - Math.exp(-dt * 6));
  };
  const update = (dt: number, pull: Pull, moving: Solid[]) => {
    if (tossing !== null && (tossing += dt) > 0.95) tossing = null;
    if (touching && (touching.t -= dt) <= 0) touching = null;
    if (shiftOver && (shiftOver.t += dt) >= shiftOver.long) shiftOver = null;
    if (fallen && (fallen.t += dt) >= fallen.long) fallen = null;
    if (fallen && fallen.long > 1e8) tumbling(pull);
    if (righting && (righting.t += dt) >= righting.long + 0.25) { const { a, done } = righting; righting = null; getOn(); done(a); }
    if (press0) {
      const was = press0.t;
      press0.t += dt;
      if (was < 0.34 && press0.t >= 0.34) press0.push();
      if (press0.t > 0.85) {
        const { a, done } = press0;
        press0 = null;
        done(a);
      }
    }
    if (s.mode === "ride") return;
    crowd = moving.filter((o) => "r" in o && Math.abs(o.x - s.at.x) + Math.abs(o.z - s.at.z) < 3);
    const fade = Math.exp(-dt * 6.5);
    for (const k of ["x", "y", "z", "yaw", "pitch"] as const) slip[k] = Math.abs(slip[k]) < 1e-4 ? 0 : slip[k] * fade;
    if (s.mode === "spot") {
      const { spot } = s, p = spot!;
      const wide = lens > 0.5 ? Math.PI : p.swing[0];
      s.yaw = clamp(s.yaw + pull.dx, -wide, wide);
      s.pitch = clamp(s.pitch + pull.dy, -p.swing[1], p.swing[1]);
      rig.position.set(p.eye[0] + slip.x, p.eye[1] + slip.y, p.eye[2] + slip.z);
      view.rotation.set(p.pitch + s.pitch + slip.pitch, p.yaw + s.yaw + slip.yaw, 0, "YXZ");
      return;
    }
    s.yaw = wrap(s.yaw + pull.dx);
    s.pitch = clamp(s.pitch + pull.dy, -1.2, 1.1);
    if (s.mode === "foot" && !frameOf(s.at.floor)) hands.relief.track(s.at.x, s.at.y, s.at.z, Boolean(up.loft || up.climb || poised));
    if (poised) {
      poised = Math.max(0, poised - dt);
      if (s.mode !== "foot" || goal || shiftOver || press0 || fallen || frameOf(s.at.floor)) poised = 0;
      else if (!poised || hands.relief.fresh(s.at.x, s.at.y, s.at.z)) spring();
    }
    walk(dt, pull);
    const bob = ctx.calm ? 0 : Math.min(1, s.pace / WALK) * 0.014 * Math.cos((s.stride / 0.72) * Math.PI * 2);
    rig.position.set(s.at.x + slip.x, s.feet + s.tall * (1 - 0.28 * s.low) + slip.y + bob, s.at.z + slip.z);
    view.rotation.set(s.pitch + slip.pitch, s.yaw + slip.yaw, 0, "YXZ");
  };

  const work = (c: Control, down: boolean) => {
    if (down && !c.live) return false;
    if (down) touching = { c, t: 0.55 };
    if (c.rest !== undefined) c.set(down ? (c.rest === c.max ? c.min : c.max) : c.rest);
    else if (down) {
      if (c.kind === "dial") c.set(c.value >= c.max - 1e-3 ? c.min : Math.min(c.max, c.value + (c.max - c.min) / 4));
      else c.set(c.value > (c.min + c.max) / 2 ? c.min : c.max);
    }
    return true;
  };
  const steer = (dt: number, go: number, turn: number) => {
    lead(dt, go, s.spot?.axis);
    lead(dt, turn, s.spot?.turn);
  };
  const lead = (dt: number, go: number, id?: string) => {
    const c = id ? s.spot?.controls.find((o) => o.id === id) : null;
    if (!c || !c.live || pushed.has(c)) return;
    const span = c.max - c.min;
    if (c.rest === undefined) {
      if (go) { c.set(clamp(c.value + go * span * dt * 0.7, c.min, c.max)); touching = { c, t: 0.8 }; }
      return;
    }
    const want = c.rest + (go > 0 ? go * (c.max - c.rest) : go * (c.rest - c.min)), by = span * dt * 2.4;
    if (Math.abs(want - c.value) > 1e-4) c.set(c.value + clamp(want - c.value, -by, by));
  };
  const named = (key: string) => {
    const id = s.spot?.keys?.[key];
    return id ? s.spot!.controls.find((c) => c.id === id) ?? null : null;
  };
  const box = new T.Box3(), mid = new T.Vector3(), eyeAt = new T.Vector3();
  const pick = (ray: T.Raycaster, x: number, y: number, slack: number): Control | null => {
    if (!s.spot) return null;
    let best = slack, found: Control | null = null;
    for (const c of s.spot.controls) {
      if (ray.intersectObject(c.object, true).length) return c;
      (c.grip ? mid.setFromMatrixPosition(fresh(c.grip)) : box.setFromObject(c.object).getCenter(mid)).project(ctx.camera);
      const far = Math.hypot(((mid.x + 1) / 2) * innerWidth - x, ((1 - mid.y) / 2) * innerHeight - y);
      if (mid.z < 1 && far < best) [best, found] = [far, c];
    }
    return found;
  };
  const aimed = (ray: T.Raycaster): Act | null => {
    const a = choose();
    if (!a || s.mode !== "foot") return null;
    const at = a.kind === "gate" ? a.gate!.at : a.kind === "do" ? a.deed!.at : a.kind === "on" ? [ctx.ride.x, 0.6, ctx.ride.z] : a.kind === "take" ? out(a.spot!.frame, ...a.spot!.eye) : null;
    if (!at) return null;
    eyeAt.set(at[0], at[1] - (a.kind === "take" ? 0.4 : 0), at[2]);
    return ray.ray.distanceToPoint(eyeAt) < 0.75 ? a : null;
  };
  const place = () => {
    fresh(view);
    v.setFromMatrixPosition(view.matrixWorld);
    dir.set(0, 0, -1).transformDirection(view.matrixWorld);
    return { x: v.x, y: v.y, z: v.z, yaw: Math.atan2(-dir.x, -dir.z) };
  };
  const pivot = new T.Vector3(), near = new T.Vector3(), follow = new T.Vector3();
  const embody = (weight: number, seen: boolean) => {
    lens = weight;
    const hero = ctx.parts.people?.hero as Hero | undefined, m = mixed(), bare = weight <= 0.35 && s.mode !== "foot", show = Boolean(hero) && (seen || bare);
    Person.held = null;
    if (worn !== !hero) wear((worn = !hero));
    pivot.set(m.hip[0], m.hip[1] + (s.mode === "foot" || s.spot?.kind === "stand" ? 0.62 - 0.3 * s.low : 0.72), m.hip[2]);
    if (!hero) return { pivot, k: m.k, moving: m.moving };
    hero.on = show;
    hero.bare = bare ? (s.spot?.kind === "stand" ? 2 : 1) : 0;
    const act0 = s.mode === "foot" && !m.moving && !fallen ? leap.body(m.hip[0], s.feet, m.hip[2], s.face, s.pace) : null, walks = !m.moving && !act0 && (s.mode === "foot" || s.spot?.kind === "stand"), yaw = m.yaw + Math.PI, [fx, fz] = ahead(m.yaw);
    Object.assign(hero, { x: m.hip[0], y: m.feet[0][1] - 0.087, z: m.hip[2], yaw, pace: walks && s.mode === "foot" ? Math.max(s.real, Math.min(0.5, Math.abs(s.spin) * 0.16)) : 0, spin: walks && s.mode === "foot" ? s.spin : 0, rush: walks ? s.wish - s.pace : 0, still: s.mode === "foot" ? s.still : 0, seat: walks ? null : { hip: m.hip, back: s.spot?.sit?.back ?? (s.mode === "foot" ? 0.02 : s.mode === "ride" ? -0.17 : -0.05), feet: m.feet }, hands: [...m.hands], ground: null });
    if (act0) Object.assign(hero, { seat: { hip: act0.hip, back: act0.back, feet: act0.feet }, hands: act0.hands });
    hero.low = walks && s.mode === "foot" ? Math.min(1, s.low + (up.loft?.dip ?? 0) * 0.8 + (poised ? (0.25 - poised) * 2.4 : 0)) : 0;
    hero.spill = fallen;
    hero.firm = walks && s.mode === "foot" && !s.at.floor?.frame && !s.at.floor?.carry;
    hero.ride = s.mode === "ride" && !m.moving && !ctx.calm ? { v: ctx.ride.speed, bump: ctx.ride.bump } : null;
    hero.nod = hero.seat && hero.hands[0]?.fist === "open" && !hero.hands[0].lap ? -0.24 : 0;
    hero.tip = null;
    if (hero.seat && s.mode === "spot" && s.spot?.frame && !m.moving) {
      const f = fresh(s.spot.frame), a = m.hip;
      tipQ.setFromRotationMatrix(tipM.extractRotation(f)).multiply(tipY.setFromAxisAngle(UPWARD, -turnOf(s.spot.frame)));
      if (Math.abs(tipQ.w) < 0.99995) {
        tipY.copy(tipQ).invert();
        const level = (p: P3): P3 => { v.set(p[0] - a[0], p[1] - a[1], p[2] - a[2]).applyQuaternion(tipY); return [a[0] + v.x, a[1] + v.y, a[2] + v.z]; }, twist = (p?: P3): P3 | undefined => (p ? (v.set(...p).applyQuaternion(tipY), [v.x, v.y, v.z]) : undefined);
        hero.seat = { ...hero.seat, feet: [level(hero.seat.feet[0]), level(hero.seat.feet[1])] };
        hero.y = hero.seat.feet[0][1] - 0.087;
        hero.hands = hero.hands.map((g) => (g && !g.lap ? { ...g, at: level(g.at), bar: twist(g.bar), fwd: twist(g.fwd) } : g)) as Pair;
        hero.tip = tipM.makeRotationFromQuaternion(tipQ).setPosition(v.set(-a[0], -a[1], -a[2]).applyQuaternion(tipQ).add(UPWARD2.set(...a)));
      }
    }
    const v0 = fallen && fallen.long > 1e8 ? hurt()?.mine : null;
    if (v0) { // the camera stays with the body, not with where the scooter was
      const p = v0.f.p; hero.spill = null; hero.x = v0.x; hero.z = v0.z; hero.yaw = v0.yaw; if (v0.state === "steady") hero.pace = 0;
      follow.set(p[0], Math.max(p[1] + 0.35, s.feet + 0.62), p[2]); near.lerp(follow, near.distanceTo(follow) > 4 ? 1 : 0.16); pivot.copy(near); hero.look = 0; hero.hands = [null, null];
      return { pivot, k: 1, moving: false };
    }
    near.copy(pivot);
    if (fallen) {
      const soft = (q: number) => { const t = clamp(q, 0, 1); return t * t * (3 - 2 * t); }, k = soft(fallen.t / 0.46), low = soft(fallen.t / 0.6) * (1 - soft((fallen.t - fallen.long + 1.25) / 1.15));
      hero.x = fallen.from[0] + (hero.x - fallen.from[0]) * k;
      hero.z = fallen.from[2] + (hero.z - fallen.from[2]) * k;
      pivot.x = hero.x; pivot.z = hero.z; pivot.y -= 0.55 * low;
    }
    hero.tread = null;
    if (walks && s.mode === "foot") {
      const { floor, y } = s.at, w = world();
      if (floor?.tread && !floor.frame && !up.loft) hero.tread = (x, z) => (inside(x, z, floor.edge) ? floor.tread!(x, z) : hero.ground!(x, z));
      hero.ground = up.loft ? (x, z) => { const h = hands.relief.top(x, z, 0.06, y + 0.4); return h > y - 0.4 ? h : hero.y; } : floor ? (x, z) => { const [lx, , lz] = into(floor.frame, x, y, z); return inside(lx, lz, floor.edge) ? out(floor.frame, lx, top(floor, lx, lz), lz)[1] : hero.y; } : (x, z) => { const h = w.height(x, z); return Math.abs(h - y) < STEP ? h : hero.y; };
    }
    if (righting) { // bends down, takes the bars and the seat, and heaves it back onto its wheels
      const w = Math.sin(Math.PI * clamp(righting.t / righting.long, 0, 1)), at = hands.bars!();
      s.face = wrap(s.face + wrap(Math.atan2(m.hip[0] - ctx.ride.x, m.hip[2] - ctx.ride.z) - s.face) * 0.16);
      hero.low = Math.max(hero.low, 0.75 * Math.min(1, w * 1.4) * (1 - 0.6 * clamp(righting.t / righting.long, 0, 1)));
      hero.hands = at.map((p) => ({ at: p, fist: "grip" })) as Pair;
    }
    if (tossing !== null && !fallen && !m.moving && !righting && !press0) {
      ctx.camera.getWorldDirection(dir);
      const t = tossing, to = Math.atan2(-dir.x, -dir.z), turned = s.mode === "foot" ? turnOf(frameOf(s.at.floor)) : 0;
      if (s.mode === "foot" && t < LET + 0.15) s.face = wrap(s.face + wrap(to - turned - s.face) * 0.22);
      const d = clamp(wrap(to - m.yaw), -1.2, 1.2), [ax, az] = ahead(m.yaw + d), key = TOSS.findIndex((k) => k[0] > t), a = TOSS[Math.max(0, key - 1)], b = TOSS[key < 0 ? TOSS.length - 1 : key], q = clamp((t - a[0]) / (b[0] - a[0] || 1), 0, 1), e = q * q * (3 - 2 * q), [, r, h, f] = a.map((n, i) => n + (b[i] - n) * e);
      const high = m.hip[1] + (hero.seat ? 0 : -0.3 * s.low), end: P3 = [m.hip[0] - az * r + ax * f, high + h, m.hip[2] + ax * r + az * f];
      hero.hands[1] = { at: end, bar: [az, 0, -ax], fwd: t < 0.24 ? [ax * -0.5, 0.86, az * -0.5] : t < LET ? [ax * 0.5, 0.86, az * 0.5] : [ax * 0.86, -0.5, az * 0.86], aim: 0.7, cock: 0, fist: t < LET ? "grip" : "open" };
      hero.rush += t < 0.26 ? -1.6 : t < 0.6 ? 2.6 : 0;
    }
    if (press0 && press0.t < 0.7) {
      const g = press0.at;
      const d = Math.hypot(g[0] - m.hip[0], g[2] - m.hip[2]) || 1, r = Math.min(0.62, d);
      s.face = wrap(s.face + wrap(Math.atan2(m.hip[0] - g[0], m.hip[2] - g[2]) - turnOf(frameOf(s.at.floor)) - s.face) * 0.2);
      const [ux, uz] = [(g[0] - m.hip[0]) / d, (g[2] - m.hip[2]) / d];
      hero.hands[1] = { at: [m.hip[0] + ux * r, g[1], m.hip[2] + uz * r], bar: [uz, 0, -ux], fwd: [ux, -0.1, uz], aim: 0.8, cock: press0.a.kind === "gate" ? 0.6 : 0, fist: press0.a.kind === "gate" ? "open" : "point" };
    }
    ctx.camera.getWorldDirection(dir);
    const to = wrap(Math.atan2(-dir.x, -dir.z) - m.yaw);
    hero.look = s.mode === "spot" ? clamp(s.yaw, -1, 1) : Math.abs(to) > 2 ? 0 : clamp(to * 0.6, -0.8, 0.8);
    return { pivot, k: m.k, moving: m.moving };
  };
  const point = (a: Act): V3 | null => (a.kind === "gate" ? a.gate!.at : a.kind === "do" ? a.deed!.at : a.kind === "climb" ? [a.ladder!.at[0], here()[1] + 1.1, a.ladder!.at[2]] : a.kind === "on" ? [ctx.ride.x, here()[1] + 0.95, ctx.ride.z] : a.kind === "take" ? ((p) => [p[0], p[1] - 0.45, p[2]] as V3)(out(a.spot!.frame, ...a.spot!.eye)) : null);
  const under = (x: number, z: number) => (s.mode === "ride" || !s.at.floor ? world().height(x, z) : -9);
  return { s, embody, under, point, outside: (p: Spot) => Boolean(p.chase && !p.chase.seat) || p.view === "out" || OUT.includes(p.id) || /\.(desk|cups)$/.test(p.id), spill, crash, jump, toss: () => { if (fallen || shiftOver || press0 || righting || up.feat || up.climb) return false; tossing = 0; return true; }, scan: (x: number, y: number, z: number, yaw: number) => leap.scan(x, y, z, yaw, flat), crouch: () => { if (s.mode === "foot" && !up.feat && !up.climb) s.crouch = !s.crouch; }, leap: up, get rise() { return up.loft || s.at.floor ? s.at.y - world().height(...(out(frameOf(s.at.floor), s.at.x, 0, s.at.z).filter((_, i) => i !== 1) as [number, number])) : 0; }, busy: () => Boolean(goal || shiftOver || press0 || righting || fallen || up.feat || up.climb), world: place, view, support, reach, out, land: (to: Stand) => { up.loft = up.feat = up.climb = null; shift(to, null); }, update, choose, act, here, home: goHome, steer, named, work, pick, pushed, aimed, spotNear, get height() { return s.at.y; } };
};
export type Foot = ReturnType<typeof makeFoot>;
