import * as T from "three";

import type { Ctx } from "../../core/types";
import type { Rider } from "../people";
import type { Guest } from "../people/guests";

type V = [number, number, number];
/** A ride with passengers: where they sit, how fast it is going round, and how fast is too fast. */
export type Party = {
  /** how far out its fence stands: whoever is thrown off comes down past it, never on the ride */
  out?: number; id: string; x: number; z: number; n: number; limit: number; high: () => number; still: () => boolean; free: (i: number) => boolean; seat: (i: number, m: T.Matrix4) => void;
  rider: { hip: V; feet: [V, V]; hands: [V, V] | null; yaw: number; back: number }; real?: (on: boolean) => void;
};
type Crowd = {
  riders?: Guest[]; seatRiders: (l: { g: Guest; s: Rider | null }[], dt: number) => void; cheer: (g: Guest, v: number | null) => void; scare: (x: number, z: number, r: number) => void;
  throwOff: (g: Guest, at: { x: number; z: number; yaw: number }, blow: { fx: number; fz: number; speed: number; off: number; up?: number; flight?: number }) => boolean; hurt?: { cry: (woman: boolean, x: number, z: number) => void };
};
type Seat = { g: Guest | null; m: T.Matrix4; s: Rider; at: T.Vector3; was: T.Vector3; v: T.Vector3; known: boolean; /** how long over the limit until the grip goes */ grip: number };
const RUN: [RegExp, string][] = [[/^carousel/, "carousel"], [/^orbit/, "rockets"], [/^spins\.cup/, "teacups"], [/^spins\.(desk|boat)/, "elephants"]];
const HOLD = ["carousel", "spins", "orbit"], NEAR = 46, FENCE = 10.5, SLIP = 2.4, G = 9.81;

export const passengers = (ctx: Ctx, stir: (n: number) => void) => {
  const crowd = () => ctx.parts.people as unknown as Crowd | undefined, eye = ctx.camera.position;
  let on: Party | null = null, seats: Seat[] = [], next = 0, wail = 0, over = 0, crew = 0, running: string | undefined;
  const inv = new T.Matrix4(), warp = new T.Matrix4(), turn = new T.Matrix4(), axis = new T.Vector3(), p0 = new T.Vector3();
  // they do not all let go together: the first after six seconds, the last after fourteen
  const grips = () => { const n = Math.max(1, seats.length - 1), order = seats.map((_, i) => i).sort(() => Math.random() - 0.5); seats.forEach((s, i) => (s.grip = 5.8 + (order[i] / n) * 8 + Math.random() * 0.5)); over = 0; };
  const parties = () => HOLD.flatMap((n) => (ctx.parts[n] as unknown as { party?: Party[] } | undefined)?.party ?? []);
  const spare = () => (crowd()?.riders ?? []).filter((g) => { const { group: q } = g.agent; return !seats.some((s) => s.g === g) && !g.agent.fall && (q.ride || q.parked); });
  const leave = () => { for (const s of seats) if (s.g) crowd()?.cheer(s.g, null); on?.real?.(false); on = null; seats = []; over = 0; };
  const board = (p: Party) => {
    leave(); on = p; p.real?.(true);
    const who = spare(), { rider: r } = p;
    seats = Array.from({ length: p.n }, (_, i) => {
      const g = who[i] ?? null; if (g) { g.agent.group.ride = g.agent.group.parked = true; g.agent.group.leaving = false; g.agent.group.fade = 1; }
      const m = new T.Matrix4();
      return { g, m, at: new T.Vector3(), was: new T.Vector3(), v: new T.Vector3(), known: false, grip: 9, s: { frame: m, hip: r.hip, feet: r.feet, hands: r.hands ?? undefined, yaw: r.yaw, back: r.back, look: 0, fade: 1 } as unknown as Rider };
    });
    grips(); crew = seats.filter((s) => s.g).length;
  };
  /** off they come, the way they were going */
  const off = (s: Seat, push?: { x: number; z: number; v: number }) => {
    const c = crowd(), { g } = s; if (!c || !g || !on) return false;
    let [vx, vz] = [s.v.x, s.v.z]; const ox = s.at.x - on.x, oz = s.at.z - on.z, o = Math.hypot(ox, oz) || 1;
    { const ux = ox / o, uz = oz / o, side = vx * -uz + vz * ux, out = Math.max(vx * ux + vz * uz + 1.6, Math.abs(side) * 0.9, 1.6); vx = ux * out - uz * side; vz = uz * out + ux * side; }     // never back across the middle if (push) { vx += push.x * push.v; vz += push.z * push.v; }
    const v = Math.hypot(vx, vz) || 1, fx = vx / v, fz = vz / v, speed = Math.min(9.5, Math.max(5.6, v * 1.1));
    // over the fence and down on the paving beyond it: how far that is this way, how long it takes, and so how high it has to go
    const land = (on.out ?? FENCE) + 1.4 + Math.random() * 1.2, along = ox * fx + oz * fz, far = -along + Math.sqrt(Math.max(1, along * along + land * land - o * o)), flight = Math.max(0.55, far / speed), up = (G * flight) / 2;
    c.cheer(g, null);
    if (!c.throwOff(g, { x: s.at.x, z: s.at.z, yaw: Math.atan2(vx, vz) }, { fx, fz, speed, off: Math.random() - 0.5, up, flight: flight + 0.12 })) return false;
    s.g = null; stir(0.35); c.scare(s.at.x, s.at.z, 7); return true;
  };
  return {
    get on() { return on?.id ?? null; },
    /** for whoever stands at the controls: the speed as a share of what is safe, and how the passengers are getting on */
    get gauge() { if (!on || on.id !== running) return null; const pace = on.high() / on.limit, left = seats.filter((s) => s.g).length; return { pace, word: !left ? (crew ? "All thrown off" : "") : over > 6.6 ? "Flying off" : over > 3.4 ? "Slipping" : pace > 1 ? "Clinging on" : pace > 0.8 ? "Fast" : "" }; }, get pace() { return on?.high() ?? 0; }, get count() { return seats.filter((s) => s.g).length; },
    /** something thrown reaches a passenger */
    struck(p: T.Vector3, v: T.Vector3) {
      for (const s of seats) if (s.g && Math.abs(p.y - s.at.y - 0.35) < 0.75 && Math.hypot(p.x - s.at.x, p.z - s.at.z) < 0.5) { const l = Math.hypot(v.x, v.z) || 1; return off(s, { x: v.x / l, z: v.z / l, v: 2.6 }); }
      return false;
    },
    marks: () => seats.filter((s) => s.g).map((s) => s.at),
    update(dt: number) {
      const c = crowd(); if (!c?.seatRiders || !c.riders?.length) return;
      const id = (ctx.parts.drive as unknown as { foot?: { s: { mode: string; spot: { id: string } | null } } } | undefined)?.foot?.s, mine = id?.mode === "spot" && id.spot ? RUN.find(([r]) => r.test(id.spot!.id))?.[1] : undefined; running = mine;
      const near = parties().map((p) => ({ p, d: p.id === mine ? -99 : Math.hypot(p.x - eye.x, p.z - eye.z) - (p === on ? 6 : 0) })).sort((a, b) => a.d - b.d)[0];
      if (!near || near.d > NEAR) { if (on) leave(); return; }
      if (near.p !== on) board(near.p);
      const ride = on!, fast = ride.high() / ride.limit;
      // once it stands still again, others get on
      if (ride.still()) { if (seats.some((s) => !s.g) || over > 0) grips(); for (const s of seats) if (!s.g) { const g = spare()[0]; if (!g) break; g.agent.group.ride = g.agent.group.parked = true; g.agent.group.fade = 1; s.g = g; s.known = false; } }
      over = fast > 1 ? over + dt * Math.min(1.1, 0.7 + 0.3 * fast) : Math.max(0, over - dt * 0.7);
      seats.forEach((s, i) => {
        ride.seat(i, s.m); s.was.copy(s.at); s.at.set(...ride.rider.hip).applyMatrix4(s.m);
        if (s.known && dt > 1e-4) s.v.lerp(s.was.sub(s.at).multiplyScalar(-1 / dt), 0.4); s.known = true;
        const shake = Math.min(1, Math.max(0, (fast - 0.75) * 2)); s.s.look = Math.sin(ctx.time * 0.5 + i * 2) * 0.5 * (1 - shake); (s.s as { nod?: number }).nod = shake * 0.25 * Math.sin(ctx.time * 7 + i);
        s.s.fade = ride.free(i) ? 1 : 0;
        // clinging: they lean out with it. Slipping: the hands still hold while the rest goes over the side, in jerks
        const cling = Math.min(1, Math.max(0, fast - 0.8) * 1.6), gone = Math.min(1, Math.max(0, (over - s.grip + SLIP) / SLIP)); s.s.hands = ride.rider.hands ?? undefined;
        if (cling + gone > 0.01) {
          const ox = s.at.x - ride.x, oz = s.at.z - ride.z, o = Math.hypot(ox, oz) || 1, jerk = gone ? Math.sin(ctx.time * 11 + i) * 0.07 * (0.4 + gone) : Math.sin(ctx.time * 5 + i * 2) * 0.025 * cling, e = gone * gone * (3 - 2 * gone), lean = 0.16 * cling + 0.62 * e + jerk, shift = 0.34 * e;
          axis.set(oz / o, 0, -ox / o); warp.makeTranslation(s.at.x + (ox / o) * shift, s.at.y + 0.1 * e, s.at.z + (oz / o) * shift).multiply(turn.makeRotationAxis(axis, lean)).multiply(turn.makeTranslation(-s.at.x, -s.at.y, -s.at.z));
          s.m.premultiply(warp); const h = ride.rider.hands;
          if (h) { inv.copy(s.m).invert(); s.s.hands = h.map((q, k) => { ride.seat(i, turn); p0.set(...q).applyMatrix4(turn); if (k === (i & 1) && gone > 0.45) { p0.y += 0.5; p0.x += (ox / o) * 0.35; p0.z += (oz / o) * 0.35 + Math.sin(ctx.time * 13 + i) * 0.12; } return p0.applyMatrix4(inv).toArray() as V; }) as [V, V]; }
        }
      });
      if (fast > 0.8 && ctx.time > wail) { wail = ctx.time + 0.7 + Math.random() * 0.9; const s = seats.filter((q) => q.g)[Math.floor(Math.random() * seats.length)]; if (s?.g) { c.cheer(s.g, 2.9); c.hurt?.cry(s.g.agent.group.seed > 4.5, s.at.x, s.at.z); } }
      if (fast > 1 && ctx.time > next) { const s = seats.find((q, i) => q.g && ride.free(i) && over > q.grip); if (s) { off(s); next = ctx.time + 0.25; } }
      c.seatRiders(seats.filter((s) => s.g).map((s) => ({ g: s.g!, s: s.s })), dt);
    },
  };
};
