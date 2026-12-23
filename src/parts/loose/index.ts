import * as T from "three";

import type { Loose } from "../../core/loose";
import type { Build, Ctx, Solid } from "../../core/types";
import { HALF, RADIUS } from "../drive/ride";

type Body = Loose & { half: T.Vector3; p: T.Vector3; q: T.Quaternion; v: T.Vector3; w: T.Vector3; awake: boolean; calm: number; hit: number; home: T.Vector3; turn: T.Quaternion; moved: boolean };
type Actor = { x: number; z: number; fx: number; fz: number; half: number; r: number; vx: number; vz: number; high: number; fast?: number; mine?: boolean; ease: (k: number, nx: number, nz: number, back: number) => void };
type Car = { x: number; z: number; heading: number; v: number; reach: number; make: { wide: number }; centre: () => [number, number] };
const FAST = 0.75, G = 9.81, STEP = 1 / 120;

export const build: Build = (ctx: Ctx) => {
  const group = new T.Group(), bodies: Body[] = [], [n, at, arm, rel, spin, side, ax] = Array.from({ length: 7 }, () => new T.Vector3()), back = new T.Quaternion(), turn = new T.Quaternion();
  const drive = () => ctx.parts.drive as unknown as { foot: { s: { mode: string; real: number; spot: { id: string } | null; at: { floor: unknown } }; here: () => [number, number, number] }; noise: (name: string, loud: number, x: number, z: number) => void; probe: () => { near: (x: number, z: number) => Solid[]; height: (x: number, z: number) => number; soft?: Solid[] } } | undefined;
  let world: { near: (x: number, z: number) => Solid[]; height: (x: number, z: number) => number } | null = null, was = { x: 0, z: 0 }, knocks = 0;

  const kick = (b: Body, r: T.Vector3, j: T.Vector3) => {
    b.v.add(j);
    spin.crossVectors(r, j).applyQuaternion(back.copy(b.q).invert());
    const { x, y, z } = b.half;
    spin.set(spin.x * 3 / (y * y + z * z), spin.y * 3 / (x * x + z * z), spin.z * 3 / (x * x + y * y)).applyQuaternion(b.q);
    b.w.add(spin);
  };
  const give = (b: Body, r: T.Vector3, d: T.Vector3) => {
    spin.crossVectors(r, d).applyQuaternion(back.copy(b.q).invert());
    const { x, y, z } = b.half;
    return 1 + (spin.x ** 2 * 3) / (y * y + z * z) + (spin.y ** 2 * 3) / (x * x + z * z) + (spin.z ** 2 * 3) / (x * x + y * y);
  };
  const reach = (b: Body, d: T.Vector3) => Math.abs(ax.set(1, 0, 0).applyQuaternion(b.q).dot(d)) * b.half.x + Math.abs(ax.set(0, 1, 0).applyQuaternion(b.q).dot(d)) * b.half.y + Math.abs(ax.set(0, 0, 1).applyQuaternion(b.q).dot(d)) * b.half.z;

  const crash = (b: Body, power: number) => {
    if (ctx.time - b.hit < 0.3) return;
    b.hit = ctx.time;
    drive()?.noise(b.ring, Math.min(1, 0.25 + power * 0.22), b.p.x, b.p.z);
  };
  const step = (b: Body, dt: number) => {
    b.v.y -= G * dt;
    b.p.addScaledVector(b.v, dt);
    const s = b.w.length();
    if (s > 1e-5) b.q.premultiply(turn.setFromAxisAngle(ax.copy(b.w).divideScalar(s), s * dt)).normalize();
    const floor = world!.height(b.p.x, b.p.z);
    let deep = 0;
    for (let i = 0; i < 8; i++) {
      arm.set(i & 1 ? b.half.x : -b.half.x, i & 2 ? b.half.y : -b.half.y, i & 4 ? b.half.z : -b.half.z).applyQuaternion(b.q);
      const down = floor - (b.p.y + arm.y);
      if (down <= 0) continue;
      deep = Math.max(deep, down);
      rel.crossVectors(b.w, arm).add(b.v);
      if (rel.y >= 0) continue;
      const hard = -rel.y, bounce = hard > 0.6 ? 0.22 : 0;
      const push = ((1 + bounce) * hard) / give(b, arm, n.set(0, 1, 0));
      if (hard > 1.1) crash(b, hard);
      side.set(rel.x, 0, rel.z);
      const slip = side.length();
      kick(b, arm, at.set(0, push, 0));
      if (slip > 1e-4) { side.divideScalar(slip); kick(b, arm, at.copy(side).multiplyScalar(-Math.min(0.5 * push, slip / give(b, arm, side)))); }
    }
    b.p.y += deep * 0.5;
    b.w.multiplyScalar(1 - 0.9 * dt);
  };
  const walls = (b: Body) => {
    for (const s of world!.near(b.p.x, b.p.z)) {
      if (kerbs.has(s)) continue;
      let [cx, cz, r] = [0, 0, 0];
      if ("r" in s) [cx, cz, r] = [s.x, s.z, s.r];
      else {
        const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], t = Math.min(1, Math.max(0, ((b.p.x - s.a[0]) * ex + (b.p.z - s.a[1]) * ez) / (ex * ex + ez * ez || 1)));
        [cx, cz] = [s.a[0] + ex * t, s.a[1] + ez * t];
      }
      n.set(b.p.x - cx, 0, b.p.z - cz);
      const d = n.length() || 1e-4;
      n.divideScalar(d);
      const pen = r + Math.min(0.34, reach(b, n)) - d;
      if (pen <= 0) continue;
      b.p.addScaledVector(n, pen);
      const into = b.v.dot(n);
      if (into < 0) { b.v.addScaledVector(n, -1.3 * into); if (into < -1) crash(b, -into); }
    }
  };
  let kerbs = new Set<Solid>();

  const actors = (dt: number): Actor[] => {
    const list: Actor[] = [], d = drive(), { ride } = ctx, [fx, fz] = [-Math.sin(ride.heading), -Math.cos(ride.heading)], riding = d?.foot.s.mode === "ride";
    list.push({ x: ride.x, z: ride.z, fx, fz, half: HALF, r: RADIUS, mine: riding, vx: riding ? fx * ride.speed : 0, vz: riding ? fz * ride.speed : 0, high: 0.62, ease(k, nx, nz, slack) {
      if (!riding) return;
      ride.speed *= k;
      if (k < 0.93) ride.bump = Math.max(ride.bump, ctx.calm ? 0 : 0.55);
      if (slack > 0.02) { ride.x -= nx * slack; ride.z -= nz * slack; }
    } });
    if (d && d.foot.s.mode === "foot" && !d.foot.s.at.floor) {
      const [x, , z] = d.foot.here(), k = Math.max(dt, 1e-3), far = Math.hypot(x - was.x, z - was.z), ok = far < 0.6;
      list.push({ x, z, fx: 0, fz: 0, half: 0, r: 0.27, mine: true, vx: ok ? (x - was.x) / k : 0, vz: ok ? (z - was.z) / k : 0, high: 0.74, fast: 2.1, ease() {} });
      was = { x, z };
    }
    for (const c of (ctx.parts.wheels?.cars ?? []) as Car[]) {
      const [x, z] = c.centre(), [gx, gz] = [-Math.sin(c.heading), -Math.cos(c.heading)];
      list.push({ x, z, fx: gx, fz: gz, half: c.reach, r: c.make.wide, vx: gx * c.v, vz: gz * c.v, high: 0.7, ease(k) { c.v *= 1 - (1 - k) * 0.35; } });
    }
    return list;
  };
  const meet = (b: Body, a: Actor) => {
    const [dx, dz] = [b.p.x - a.x, b.p.z - a.z];
    if (Math.abs(dx) > a.half + a.r + 1.2 || Math.abs(dz) > a.half + a.r + 1.2) return;
    const along = Math.max(-a.half, Math.min(a.half, dx * a.fx + dz * a.fz));
    n.set(dx - a.fx * along, 0, dz - a.fz * along);
    const d = n.length() || 1e-4;
    n.divideScalar(d);
    const pen = a.r + reach(b, n) * 0.94 - d;
    if (pen <= 0) return;
    const v = (a.vx - b.v.x) * n.x + (a.vz - b.v.z) * n.z;
    if (b.bolt && !b.moved && (a.fast || Math.hypot(a.vx, a.vz) < b.bolt * 0.92 || v < 1)) return;
    if (v <= 0 && !b.awake && pen < 0.01) return;
    b.awake = b.moved = true;
    b.calm = 0;
    b.p.addScaledVector(n, pen);
    if (v <= 0) return;
    const hard = v > (a.fast ?? FAST), floor = world!.height(b.p.x, b.p.z);
    arm.copy(n).multiplyScalar(-reach(b, n)).setY(Math.min(b.half.y * 0.9, hard ? floor + a.high - b.p.y : floor + 0.1 - b.p.y));
    const j = (v * (hard ? 1.35 : 1.02)) / (hard ? Math.min(1.6, give(b, arm, n)) : 1) / Math.max(1, b.mass * 0.75);
    if (hard) { at.copy(n).multiplyScalar(j).setY(Math.min(1.5, v * 0.3) / Math.max(1, b.mass)); kick(b, arm, at); b.w.y += ((Math.random() - 0.5) * v * 1.6) / Math.max(1, b.mass); } else b.v.addScaledVector(n, j);
    a.ease(hard ? Math.max(0.25, 1 - 0.32 * b.mass) : 1 - 0.1 * b.mass, n.x, n.z, 0);
    if (hard && ctx.time - b.hit > 0.4) {
      knocks++;
      b.hit = -9;
      crash(b, v + 1);
      if (a.mine) part.heard?.(b, v);
      (ctx.parts.people?.scare as ((x: number, z: number, r: number) => void) | undefined)?.(b.p.x, b.p.z, 3.5 + v);
    }
  };
  const show = (b: Body) => { b.group.quaternion.copy(b.q); b.group.position.copy(b.p).add(at.set(0, -b.half.y, 0).applyQuaternion(b.q)); };

  const barrier = (b: Body): Solid[] => {
    const r = b.half.z + 0.06, far = Math.max(0, b.half.x - b.half.z), n = far > 0.1 ? 3 : 1;
    ax.set(1, 0, 0).applyQuaternion(b.turn);
    return Array.from({ length: n }, (_, i) => { const k = n > 1 ? (i - 1) * far : 0; return { x: b.home.x + ax.x * k, z: b.home.z + ax.z * k, r }; });
  };
  const adopt = (list: Loose[]) => {
    for (const l of list) {
        l.group.userData.moves = true;
        const half = new T.Vector3(...l.size).multiplyScalar(0.5), q = l.group.quaternion.clone(), p0 = l.group.position.clone().setY(l.group.position.y + half.y);
        bodies.push({ ...l, half, p: p0, q, v: new T.Vector3(), w: new T.Vector3(), awake: false, calm: 0, hit: -9, home: p0.clone(), turn: q.clone(), moved: false });
    }
  };
  const part = {
    group,
    bodies, count: () => knocks, adopt, moving: true, heard: null as ((b: Loose & { p: T.Vector3 }, v: number) => void) | null,
    solids: (): Solid[] => bodies.flatMap((b) => (b.bolt && !b.moved && Math.abs(ctx.ride.speed) < b.bolt ? barrier(b) : [])),
    after() {
      for (const p of Object.values(ctx.parts)) if (!p.yard) adopt((p.loose ?? []) as Loose[]);
    },
    update(dt: number) {
      if (dt <= 0 || !bodies.length) return;
      const d = drive();
      if (!world) {
        const q = d?.probe();
        if (!q?.near) return;
        world = { near: q.near, height: q.height };
        kerbs = new Set(q.soft ?? []);
      }
      const list = actors(dt), { position: eye } = ctx.camera;
      for (const b of bodies) {
        for (const a of list) meet(b, a);
        if (b.awake) {
          for (let t = Math.min(dt, 0.1); t > 1e-5; t -= STEP) step(b, Math.min(t, STEP));
          walls(b);
          b.calm = b.v.lengthSq() < 0.012 && b.w.lengthSq() < 0.05 ? b.calm + dt : 0;
          if (b.calm > 0.5) { b.awake = false; b.v.set(0, 0, 0); b.w.set(0, 0, 0); }
          show(b);
        } else if (b.moved && ctx.time - b.hit > 45 && Math.hypot(eye.x - b.p.x, eye.z - b.p.z) > 45 && Math.hypot(eye.x - b.home.x, eye.z - b.home.z) > 45) {
          b.p.copy(b.home); b.q.copy(b.turn); b.moved = false; show(b);
        }
      }
    },
  };
  return part;
};
