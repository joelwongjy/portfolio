import * as T from "three";

import type { Loose as Prop } from "../../core/loose";
import { stir } from "../fall";
import { FOOT } from "../fall/launch";
import { noises } from "../fall/noise";
import type { World } from "../fall/ragdoll";
import type { BuildExtra, Contact } from "../hooks";
import { SOLID } from "../stands";
import { balloons, MOST } from "./balloons";
import { hands, smooth } from "./hand";
import { TUB, tubs } from "./tubs";

const V = T.Vector3, { clamp, smoothstep } = T.MathUtils, R = Math.random;
/** How far ahead of his shoulder a passing thing can be met, and how far behind it the hand can still go with it (scooter axes, metres). */
const AHEAD = -0.42, BEHIND = 0.1;
/** what src/ride/havoc knows of a cart: its shape as a scatter of points in its own axes */
type Thing = { o: T.Object3D; loose: boolean; kind: string; skin: number[][] };
export type Kind = "balloons" | "popcorn";
/** Something within reach: where a hand would hold it (world), which way it stands, how much of it lies between palm and middle, and what happens when the fist is closed. */
type Prey = { kind: Kind; at: (to: T.Vector3) => T.Vector3; up: T.Vector3; thick: number; shut: number; there: () => boolean; take: (h: number) => void; stow: (h: number) => void; from?: () => boolean; on?: () => Thing | null };
type Key = { long: number; at: (to: T.Vector3) => T.Vector3; up: T.Vector3; way: T.Vector3; thick: number; open: number; lean?: number; rise?: number; fore?: number; twist?: number; look?: number; nod?: number; arc?: T.Vector3; then?: () => void };

/** Stealing from the saddle. `grab()` is the one action (key E, a button on a phone), `canGrab` tells whether there is anything in reach, `offers` what. */
export const build: BuildExtra = ({ ctx, model, rider, ground, shake }) => {
  const { s, more } = model, { ride, rig } = rider.parts, low = !!ctx.thrift, group = new T.Group(), hand = hands(rider), { act } = hand, noise = noises(() => ctx.bus?.() ?? null);
  group.name = "steal"; group.userData.moves = true;
  const road = ctx.parts.road as unknown as { height: World["height"]; kerbDistance: World["kerb"] }, world: World = { height: road.height, kerb: road.kerbDistance, solids: SOLID, mover: null };
  const aside = (x: number) => clamp((x - s.x) * 0.22, -0.9, 0.9), away = (x: number, z: number) => Math.hypot(x - s.x, z - s.z);
  const green = ctx.parts.green as unknown as Parameters<typeof balloons>[0] & { loose: Prop[] }, props = [...green.loose, ...((ctx.parts.stalls as unknown as { loose: Prop[] } | undefined)?.loose ?? [])];
  const havoc = (window as unknown as { havoc?: { things: Thing[]; air: { up: boolean } } }).havoc, thing = (o: T.Object3D) => havoc?.things.find((t) => t.o === o) ?? null;

  const air = balloons(green, (what, x, z) => { const d = away(x, z); if (d > 30) return; if (what === "pop") noise.bang(aside(x), d); else noise.squeak(aside(x), d); });
  const cart = props.find((p) => p.id === "balloons"), carter = cart ? thing(cart.group) : null;
  const shops = props.filter((p) => p.id === "wagon").map((p) => ({ o: p.group, t: thing(p.group), was: false })), stand: T.Matrix4[] = [], owner: number[] = [];
  // three tubs wait on the ledge in front of the glass, filled and ready to be paid for
  shops.forEach((w, i) => { w.o.updateMatrixWorld(true); for (const [x, yaw] of [[0.2, 0.3], [0.4, 1.9], [0.61, 3.4]]) { stand.push(new T.Matrix4().makeRotationY(yaw).setPosition(x, 1.083, 0.368).premultiply(w.o.matrixWorld)); owner.push(i); } });
  const corn = tubs(ctx, stand, low, (f, x, z) => { if (f > 0.8) { noise.clatter("popcorn", f, aside(x), away(x, z)); } });
  group.add(air.group, corn.mesh);

  // ---- what he has
  const back = new T.Matrix4(), m = new T.Matrix4(), q = new T.Quaternion(), v = new V(), w = new V(), one = new V(1, 1, 1), ends = [new V(), new V()], UP = new V(0, 1, 0), trail: { x: number; z: number; t: number }[] = [];
  // the tub stands among the shopping, wedged in the corner of the basket nearest to him
  const berth = new T.Matrix4().compose(new V(0.16, 1.0, -0.8), new T.Quaternion().setFromEuler(new T.Euler(0.02, 0.4, -0.12)), one), rail = new V(0, 0.835, 0.262);
  let tub: "no" | "hand" | "basket" = "no", hold = 1, hungry = 6, chew = 0, clock = 0, owed = 0, light = 0;
  const nest = (to: T.Matrix4) => to.multiplyMatrices(ride.bones.LOAD, berth), home = (to: T.Vector3) => to.set(0, TUB.mid, 0).applyMatrix4(nest(m)).applyMatrix4(back);

  // ---- one thing after another for a hand to do, each worked out afresh every frame because basket, wheel and scooter move meanwhile
  let keys: Key[] = [], h = 1, t = 0, from = { at: new V(), quat: new T.Quaternion(), open: 0, k: 0, lean: 0, rise: 0, fore: 0, twist: 0, look: 0, nod: 0 }; const goal = new V(), quat = new T.Quaternion();
  const other = () => act.arms[1 - h], mine = () => act.arms[h], pin = () => { const a = mine(); from.at.copy(a.at); from.quat.copy(a.quat); from.open = a.open; from.k = a.k; from.lean = act.lean; from.rise = act.rise; from.fore = act.fore; from.twist = act.twist; from.look = act.look; from.nod = act.nod; t = 0; };
  const start = (list: Key[], side = h) => { h = side; other().k = 0; keys = list; pin(); };
  const grips = (side: number, to: T.Vector3) => hand.wrist(side, to, 0, quat, to);
  const play = (dt: number) => {
    let left = dt; while (keys.length) {
      const key = keys[0], a = mine(), last = !key.up.lengthSq(); t += left; const u = smooth(t / key.long), mix = (x: number, y = 0) => x + (y - x) * u;
      if (last) { a.k = from.k * (1 - u); a.at.copy(from.at); if (key.arc) a.at.addScaledVector(key.arc, Math.sin(u * Math.PI)); a.open = from.open * (1 - u); }
      else { a.k = mix(from.k, 1); hand.turned(h, key.up, key.way, quat); hand.wrist(h, key.at(goal), key.thick, quat, goal); if (from.k < 0.01) { a.at.copy(goal); a.quat.copy(quat); } else { a.at.lerpVectors(from.at, goal, u); a.quat.slerpQuaternions(from.quat, quat, u); } if (key.arc) a.at.addScaledVector(key.arc, Math.sin(u * Math.PI)); a.open = mix(from.open, key.open); }
      act.lean = mix(from.lean, key.lean); act.rise = mix(from.rise, key.rise); act.fore = mix(from.fore, key.fore); act.twist = mix(from.twist, key.twist); act.look = mix(from.look, key.look); act.nod = mix(from.nod, key.nod);
      if (t < key.long) return; left = t - key.long; keys.shift(); pin(); key.then?.();
    }
  };
  void grips; const HOME = (side: number, long = 0.36, out = 0.1): Key => ({ long, at: (to) => to, up: new V(), way: new V(), thick: 0, open: 0, arc: new V(side ? out : -out, 0.05, 0) });

  // ---- what there is to take
  const prey: Prey[] = [];
  if (cart) {
    const pick: number[] = [], line = new V(0, 1, 0), v2 = new V();
    const choose = () => { pick.length = 0; const n = Math.min(MOST - air.count, s.speed > 5 ? 2 : s.speed > 1.5 ? 3 : 4), hx = s.x - air.TIE.x, hz = s.z - air.TIE.z, near = air.stock.filter((b) => !b.gone).sort((a, b) => (b.knot.x - a.knot.x) * hx + (b.knot.z - a.knot.z) * hz); pick.push(...near.slice(0, n).map((b) => b.i)); };
    prey.push({ kind: "balloons", on: () => carter, up: line, thick: 0, shut: 0, there: () => !carter?.loose && !havoc?.air.up && air.full > 0 && air.count < MOST - 1,
      at(to) { if (target?.kind !== "balloons" || !pick.length) choose(); to.set(0, 0, 0); line.set(0, 0, 0); for (const i of pick) { to.add(air.along(i, 0.04, v2)); line.add(v2.copy(air.stock[i].knot).sub(air.TIE)); } line.normalize(); return to.divideScalar(pick.length || 1); },
      take(side) { hand.now(side, 0, v).applyMatrix4(ride.body); ends[0].copy(v); for (const i of pick) air.take(i, 0, v); pick.length = 0; noise.squeak(aside(v.x), 0.5); },
      stow(side) {
        const o = side ? 1 : -1; keys.push(
          { long: 0.3, at: (to) => to.set(o * 0.36, 1.32, -0.12), up: new V(0, 1, -0.1), way: new V(o * 0.45, 0.35, -0.5), thick: 0, open: 0, lean: 0, twist: -o * 0.1, look: -o * 0.35 },
          { long: 0.34, at: (to) => to.set(o * 0.42, 1.0, 0.18), up: new V(0, 1, -0.1), way: new V(o * 0.6, -0.4, 0.4), thick: 0, open: 0, lean: o * 0.05, twist: -o * 0.25, look: -o * 0.3, arc: new V(o * 0.05, 0.05, 0) },
          { long: 0.3, at: (to) => to.copy(rail).setX(o * 0.13), up: new V(-o * 0.6, 0.75, 0.1), way: new V(-o * 0.55, -0.35, 0.55), thick: 0, open: 0, twist: -o * 0.42, fore: 0.04, look: -o * 0.75, nod: 0.12, arc: new V(o * 0.07, 0, 0.03), then: () => { air.tieTo(1); noise.squeak(0, 0.6); } },
          { long: 0.12, at: (to) => to.copy(rail).setX(o * 0.16), up: new V(-o * 0.6, 0.75, 0.1), way: new V(-o * 0.55, -0.35, 0.55), thick: 0, open: 0.7, twist: -o * 0.42, look: -o * 0.5 }, HOME(side, 0.42, 0.24));
      } });
  }
  stand.forEach((b, i) => prey.push({ kind: "popcorn", on: () => shops[owner[i]].t, from: () => { const e = shops[owner[i]].o.matrixWorld.elements; return (s.x - e[12]) * e[8] + (s.z - e[14]) * e[10] > 0.35; }, up: UP, thick: TUB.r - 0.012, shut: 0.36, there: () => !corn.gone[i] && !shops[owner[i]].t?.loose && tub === "no", at: (to) => to.set(0, TUB.mid, 0).applyMatrix4(b),
    take(side) { corn.take(i); corn.fill(1); tub = "hand"; hold = side; noise.clatter("popcorn", 2.6, side ? 0.3 : -0.3, 0.6); crumbs(5, 0.5); },
    stow(side) { const o = side ? 1 : -1; keys.push({ long: 0.62, at: home, up: new V(o * 0.05, 1, 0.1), way: new V(-o * 0.12, -0.1, -1), thick: TUB.r - 0.012, open: 0.36, fore: 0.16, look: 0, nod: 0.24, arc: new V(o * 0.1, 0.2, 0.06), then: () => { tub = "basket"; hungry = 2.2; noise.clatter("popcorn", 1.4, 0, 0.7); } }, { long: 0.1, at: (to) => home(to).setY(to.y + 0.03), up: new V(o * 0.05, 1, 0.1), way: new V(-o * 0.12, -0.1, -1), thick: TUB.r - 0.012, open: 0.8, fore: 0.14, nod: 0.15 }, HOME(side, 0.3, 0.05)); } }));

  /** the nearest thing his hand could get to, now or in the next second at this speed */
  let target: Prey | null = null, wait = 0, touch = 0, missed = 0, offer: Prey | null = null;
  const inReach = (p: Prey, late: boolean) => { if (!p.there() || p.from?.() === false) return 9; p.at(v).applyMatrix4(back); const l = Math.abs(v.x), f = -v.z, soon = late ? 1.5 : 1.15; if (l < 0.3 || l > (s.speed < 1 ? 0.88 : 1.04) || v.y < 0.55 || v.y > 1.85 || f < -BEHIND || f > 0.62 + Math.max(0, s.speed) * soon) return 9; return Math.max(0, f - 0.3) / Math.max(1, s.speed) + l * 0.1; };
  /** Riding on like this, would he be into the cart before his hand is at the thing? Then it is not his to have. */
  const blocked = (g: Prey, room = 0.03) => {
    const t = g.on?.(); if (!t || s.speed < 0.4) return false; const z = g.at(v).applyMatrix4(back).z; hull.multiplyMatrices(back, t.o.matrixWorld);
    for (const k of t.skin) { v.set(k[0], k[1], k[2]).applyMatrix4(hull); if (Math.abs(v.x) < FOOT[0] + room && v.y < 1.15 && v.z < 0.2 && v.z > z - FOOT[1] - 0.37 - AHEAD - 0.12 - s.speed * 0.06) return true; } return false;
  };
  const free = () => more.mode === "ride" && !more.crash?.on && !target && missed <= 0 && s.speed > -0.4 && !keys.some((k) => k.then) && s.wave < 0.3;
  const grab = () => { if (!free() || !offer) return false; target = offer; wait = touch = 0; keys = []; kept.set(0, 0, 0); p.set(0, 0, 0); target.at(v).applyMatrix4(back); const side = v.x > 0 ? 1 : 0; if (mine().k > 0.02 && side !== h) { const a = mine(), b = act.arms[side]; void b; a.k = 0; } h = side; other().k = 0; reached = mine().k; by = 0; return true; };
  const hull = new T.Matrix4(), p = new V(), plan = { lean: 0, fore: 0, twist: 0, rise: 0 }; let reached = 0, by = 0, look = 0, nod = 0, planned = 0;
  const crumbs = (n: number, spread = 1) => { if (tub === "no" || corn.full < 0.03) return; (tub === "hand" ? hand.now(hold, TUB.r, v).applyMatrix4(ride.body) : v.set(0, TUB.high, 0).applyMatrix4(nest(m))); const c = Math.cos(s.heading), o = (R() - 0.5) * spread + s.steer * 0.7; stir.spill("popcorn", v.x, v.y + 0.07, v.z, -Math.sin(more.course) * s.speed * 0.8 + c * o, 0.6, -Math.cos(more.course) * s.speed * 0.8, n); corn.fill(corn.full - n * 0.0018); trail.push({ x: v.x, z: v.z, t: clock }); if (trail.length > 24) trail.shift(); };

  const reach = (dt: number) => {
    const g = target!, a = mine(), o = h ? 1 : -1, was = p.z; g.at(p).applyMatrix4(back); const eta = (AHEAD - p.z) / Math.max(0.6, s.speed); wait += dt; void was;
    // the hand waits where the thing will come past and from there goes with it, so at any speed it is there for as long as the arm is long
    const near = p.z >= AHEAD; if (near) by += dt; const pace = near ? 0.22 : clamp(eta, 0.1, 0.34); if (eta < 0.62 || reached > 0) reached = Math.min(1, reached + dt / pace); const u = smooth(reached);
    goal.copy(p); if (!near) goal.z = AHEAD; goal.x = clamp(goal.x, -1.04, 1.04); w.set(o * 0.22, 1.12, -0.02); const way = q2.copy(goal).sub(w).normalize(); way.y *= 0.6; way.z = Math.max(way.z, -0.45);
    upward.copy(g.up).transformDirection(back); hand.turned(h, upward, way, quat); hand.wrist(h, goal, g.thick, quat, v).add(kept); if ((planned -= dt) <= 0) { planned = 0.05; hand.stretch(h, near ? v : w.copy(v).setZ(v.z + 0.1), plan); }
    const f = 1 - Math.exp(-dt * 16), e = u > 0.98 ? 1 - Math.exp(-dt * 30) : f; if (reached > 0) { act.lean += (plan.lean * u - act.lean) * e; act.fore += (plan.fore * u - act.fore) * e; act.twist += (plan.twist * u - act.twist) * e; act.rise += (plan.rise * u - act.rise) * e; }
    if (reached <= 0.001) a.quat.copy(quat); a.at.copy(v); a.quat.slerp(quat, near ? 1 : u); a.k = u; a.bend.set(o * 0.35, -1, 0.35);
    const shut = near ? clamp((p.z - AHEAD) / 0.16 + touch * 9, 0, 1) : 0; a.open = 1 + (g.shut - 1) * shut;
    look = clamp(Math.atan2(-p.x, -p.z + 0.05), -1.25, 1.25); nod = clamp((1.18 - p.y) * 0.5, -0.2, 0.3);
    act.look += (look - s.look * 0.6 - act.look) * (1 - Math.exp(-dt * 9)); act.nod += (nod - act.nod) * f; if (s.speed > 1) { sidle = clamp((Math.abs(p.x) - 0.73) * o * 2.2, -0.5, 0.5); if (sidle * o > 0 && blocked(g, 0.13)) sidle = blocked(g, 0.08) ? -o * 0.35 : 0; }
    // the arm is worked out until what it holds and the thing itself are the same place
    let off = 9; for (let n = 0; n < (near ? 4 : 1) && off > 0.002; n++) { if (n) a.at.add(fix); rider.again(act); hand.now(h, g.thick, v); off = v.distanceTo(p); fix.subVectors(near ? p : goal, v); if (!near) { fix.multiplyScalar(u).add(kept).clampLength(0, 0.03); kept.copy(fix); } }
    if (near && u > 0.995 && off < 0.012) { touch += dt; error = off; if (touch > (s.speed < 2 ? 0.13 : 0.045) || p.z + s.speed * dt > -0.06) { got = { off, speed: s.speed }; g.take(h); const list = keys; void list; keys = []; pin(); target = null; sidle = 0;
      // the thing gets up to his speed in his hand, so the arm is swept back before it comes round
      const drag = Math.min(0.2, s.speed * 0.022), swept = v.clone(); swept.z += drag; keys.push({ long: 0.07 + drag * 0.35, at: (to) => to.copy(swept), up: upward.clone(), way: way.clone(), thick: g.thick, open: g.shut, lean: act.lean * 0.9, rise: act.rise, fore: act.fore * 0.8, twist: act.twist - o * 0.12, look: act.look, nod: act.nod }); g.stow(h); if (s.speed > 3) more.swing += -o * 0.25; stir.watch(s.x, s.z, 4); shake(0.05); } }
    else if (p.z > BEHIND + 0.05 || wait > 7 || !g.there() || (by > 1.9 && s.speed < 0.5)) { target = null; sidle = 0; missed = 0.5; keys = []; start([HOME(h, 0.4)], h); }
  };
  const fix = new V(), kept = new V(), q2 = new V(), upward = new V(); let sidle = 0, error = 0, got: { off: number; speed: number } | null = null;

  // ---- a handful now and then, and when the tub is empty it goes over his shoulder
  const eat = () => {
    const mouth = (to: T.Vector3) => hand.mouth(to), o = 1; hold = 1; const over: Pick<Key, "up" | "way" | "thick"> = { up: new V(-o, 0.15, 0.25), way: new V(-0.1, -0.85, -0.5), thick: 0 };
    const top = (up: number) => (to: T.Vector3) => { home(to); to.y += up - (1 - corn.full) * 0.09; return to; };
    if (corn.full < 0.07) { const side = new V(o * 0.6, 1.3, -0.1), g = { up: new V(o * 0.05, 1, 0.1), way: new V(-o * 0.12, -0.1, -1), thick: TUB.r - 0.012 }; start([{ long: 0.5, at: home, ...g, open: 0.45, fore: 0.14, nod: 0.24, then: () => { tub = "hand"; } }, { long: 0.36, at: (to) => to.copy(side), up: new V(0.2, 1, 0.2), way: new V(0.8, 0.2, -0.4), thick: g.thick, open: 0.36, look: -0.25, then: () => throwTub(o * 1.4, 1.9, -0.5) }, { long: 0.12, at: (to) => to.copy(side).setZ(0.05), up: new V(0.2, 1, 0.2), way: new V(0.8, 0.2, 0.2), thick: 0, open: 0.8 }, HOME(1)], 1); return; }
    start([{ long: 0.46, at: top(0.115), ...over, open: 0.6, fore: 0.12, nod: 0.13, arc: new V(0, 0.09, 0) }, { long: 0.16, at: top(0.068), ...over, open: 0.42, fore: 0.14, nod: 0.13 }, { long: 0.14, at: top(0.085), ...over, open: 0.12, fore: 0.14, nod: 0.1, then: () => { corn.fill(corn.full - 0.075); noise.clatter("popcorn", 0.7, 0, 0.8); } },
      { long: 0.5, at: mouth, up: new V(-0.25, 0.85, 0.35), way: new V(-0.75, 0.45, 0.35), thick: 0, open: 0.12, nod: 0.06, arc: new V(0.05, 0.02, -0.06), then: () => { chew = 2.2; hand.mouth(v).applyMatrix4(ride.body); stir.spill("popcorn", v.x, v.y - 0.02, v.z, -Math.sin(more.course) * s.speed, 0.1, -Math.cos(more.course) * s.speed, 2); trail.push({ x: v.x, z: v.z, t: clock }); } },
      { long: 0.2, at: mouth, up: new V(-0.25, 0.85, 0.35), way: new V(-0.75, 0.45, 0.35), thick: 0, open: 0.4, nod: 0.02 }, HOME(1, 0.42)], 1);
  };
  const throwTub = (out: number, up: number, fore: number) => {
    if (tub === "no") return; if (tub === "hand") held(m); else nest(m); const c = Math.cos(s.heading), n = Math.sin(s.heading), vx = -Math.sin(more.course) * s.speed, vz = -Math.cos(more.course) * s.speed; v.setFromMatrixPosition(m);
    corn.toss(m, corn.full, [vx + c * out - n * fore, up, vz - n * out - c * fore], [R() * 8 - 4, R() * 4, R() * 8 - 4]); if (corn.full > 0.1) { stir.spill("popcorn", v.x, v.y + 0.15, v.z, vx * 0.7 + c * out, up, vz * 0.7 - n * out, Math.round((low ? 34 : 80) * corn.full)); trail.push({ x: v.x + vx * 0.4, z: v.z + vz * 0.4, t: clock }); } tub = "no"; corn.his(null);
  };
  /** the tub while a hand carries it */
  const held = (to: T.Matrix4) => { hand.now(hold, TUB.r - 0.012, v, q); w.copy(hand.grip[hold].axis).applyQuaternion(q).normalize(); q.setFromUnitVectors(UP, w); v.addScaledVector(w, -TUB.mid); return to.compose(v, q, one).premultiply(ride.body); };

  // ---- ten balloons lift a good part of him: the front goes light and every kerb becomes a jump
  const hop = { y: 0, v: 0, on: false, was: 0 }, step0 = model.step; model.step = (dt, want) => {
    step0(dt, want); if (more.mode !== "ride" || more.crash?.on) { hop.on = false; hop.y = s.y; hop.v = 0; return; }
    if (sidle) { s.x += Math.cos(s.heading) * sidle * dt; s.z -= Math.sin(s.heading) * sidle * dt; }
    if (light < 0.02) { hop.y = s.y; hop.v = 0; hop.on = false; return; }
    const g = 9.81 * (1 - 0.84 * light), fast = smoothstep(Math.abs(s.speed), 1.5, 7), rise = (s.y - hop.was) / Math.max(dt, 1e-4); hop.was = s.y; if (rise < -0.55 && !hop.on && hop.v < 0.1) hop.v = 0.85 * light * fast; hop.v -= g * dt; hop.y += hop.v * dt;
    if (hop.y <= s.y) { if (hop.on && hop.v < -0.7) more.jolt = Math.max(more.jolt, Math.min(0.6, -hop.v * 0.3)); hop.on = hop.y < s.y - 1e-4 && false; hop.y = s.y; hop.v = Math.max(hop.v < 0 ? 0 : hop.v, clamp(rise, 0, 2.6) * light * 0.75); } else if (hop.y - s.y > 0.02) hop.on = true;
    if (hop.y - s.y > 0.75) { hop.y = s.y + 0.75; hop.v = Math.min(0, hop.v); }
    const over = hop.y - s.y; s.y = hop.y; s.pitch += light * (0.022 * fast + 0.05 * Math.max(0, s.rush) + 0.012 * Math.sin(more.time * 2.1)) + clamp(over * 0.35, 0, 0.12); s.roll += light * 0.012 * Math.sin(more.time * 1.6 + 1);
  };

  let crashed = false, sweep = 0, stood = false;
  const lose = () => { target = null; keys = []; sidle = 0; act.arms[0].k = act.arms[1].k = 0; act.lean = act.rise = act.fore = act.twist = act.look = act.nod = 0; if (tub !== "no") throwTub((R() - 0.5) * 1.5, 2.4, 0.5); air.pop(Math.min(2, Math.floor(air.count / 4))); air.release(); };
  const step = (c: Contact) => {
    const { dt } = c; clock += dt; missed -= dt; back.copy(ride.body).invert(); const off = !!more.crash?.on; if (off && !crashed) lose(); crashed = off;
    if (dt > 0 && !off) {
      let best = 5; offer = null; if (free()) for (const g of prey) { const d = inReach(g, false); if (d < best && !blocked(g)) { best = d; offer = g; } }
      const name = target ? "" : (offer?.kind ?? ""); if (name !== shown) { shown = name; if (name) document.documentElement.dataset.grab = name; else delete document.documentElement.dataset.grab; }
      if (target) reach(dt); else if (keys.length) {
        play(dt); mine().bend.set(h ? 0.5 : -0.5, -1, 0.3); rider.again(act);
      } else if (tub === "basket" && !target && more.mode === "ride" && s.wave < 0.1 && (hungry -= dt) < 0 && Math.abs(s.steer) < 0.3 && more.jolt < 0.2 && more.shock <= 0 && !offer) { hungry = 7 + R() * 7; eat(); }
      if (chew > 0) { chew -= dt; if (!keys.length && !target) { act.nod = Math.sin(clock * 14) * 0.02 * Math.min(1, chew); act.look = 0; rider.again(act); if (chew <= 0) act.nod = 0; } }
    }
    else if (!off && (target || keys.length)) rider.again(act);
    // ---- what he holds
    if (tub === "hand") corn.his(held(m)); else if (tub === "basket") {
      corn.his(nest(m)); const wild = Math.max(0, Math.abs(s.lean) * smoothstep(Math.abs(s.speed), 2, 7) - 0.5) * 16 + Math.max(0, more.jolt - 0.25) * 22; owed += wild * dt; if (owed > 1) { const n = Math.floor(owed); owed -= n; crumbs(n); }
    }
    hand.now(h, 0, v).applyMatrix4(ride.body); if (keys.length) ends[0].copy(v); ends[1].copy(rail).applyMatrix4(ride.body);
    if (!off) { w.copy(rider.parts.bones.at[rider.parts.bones.id.head]).setY(0.1 + rider.parts.bones.at[rider.parts.bones.id.head].y).applyMatrix4(ride.body); air.update(dt, ends, w, rider.chest, ground.height); } else air.update(dt, ends, hide, hide, ground.height);
    corn.update(dt, world, away, tub !== "no"); light += ((off ? 0 : smoothstep(air.count, 4.5, 10)) - light) * (1 - Math.exp(-dt * 2.5));
    if (havoc?.air.up) air.strip(); const lies = !!carter?.loose; if (stood && !lies) air.refill(false); stood = lies;
    shops.forEach((x, i) => { const down = !!x.t?.loose; if (down && !x.was) { let n = 0; owner.forEach((k, j) => { if (k !== i || corn.gone[j]) return; if (n++ < 2) corn.toss(stand[j], 1, [(R() - 0.5) * 3 + c.vx * 0.4, 2, (R() - 0.5) * 3 + c.vz * 0.4], [5, 2, -4]); corn.take(j); }); } else if (!down && x.was) owner.forEach((k, j) => k === i && corn.back(j)); x.was = down; });
    if (clock > sweep) { sweep = clock + 3; if (cart && !lies && away(cart.group.position.x, cart.group.position.z) > 45) air.refill(); shops.forEach((x, i) => { if (!x.was && away(x.o.position.x, x.o.position.z) > 40) owner.forEach((k, j) => k === i && corn.back(j)); }); }
    // ---- pigeons come for what lies some way behind him
    if (trail.length) { while (trail.length && clock - trail[0].t > 40) trail.shift(); for (let i = trail.length - 1; i >= 0; i--) if (away(trail[i].x, trail[i].z) > (Math.abs(s.speed) > 1 ? 3 : 2)) { ctx.crumbs = trail[i]; break; } }
  };
  let shown = ""; const hide = new V(0, -50, 0);
  const reset = () => { lose(); got = null; tub = "no"; air.reset(); corn.reset(); trail.length = 0; missed = 0; light = 0; chew = 0; crashed = false; };
  void rig;
  const self = { group, step, reset, grab, get canGrab() { return !!offer && free(); }, get offers(): Kind | null { return offer?.kind ?? null; },
    /** which arm is out, for a camera that wants to see it: -1 the left, 1 the right, in between on the way */
    get side() { return act.arms[1].k - act.arms[0].k; } };
  (window as unknown as { steal: unknown }).steal = Object.defineProperties(Object.create(self), Object.getOwnPropertyDescriptors({ ground, air, corn, hand, prey, act, ends, eat, stand, hop, get target() { return target; }, get keys() { return keys; }, get got() { return got; }, get error() { return error; }, get tub() { return tub; }, get light() { return light; }, lose }));
  return self;
};
