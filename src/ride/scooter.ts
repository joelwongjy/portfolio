import * as T from "three";

import type { Rig } from "./rider/load";
import type { RiderState } from "./rider-types";

const V = T.Vector3, Y = new V(0, 1, 0), X = new V(1, 0, 0);
const vec = (a: number[]) => new V(a[0], a[1], a[2]);
/** The rear axle sits this far behind the scooter's centre. */
export const BACK = 0.37;
const RADIUS = 0.127;

// A weight on a spring: pulled to a goal, overshooting a little.
const spring = (stiff: number, damp: number) => { let x = 0, v = 0; return { get x() { return x; }, step(goal: number, dt: number, kick = 0) { v += kick; const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) { v += ((goal - x) * stiff - v * damp) * h; x += v * h; } return x; } }; };

// Everything on the scooter that moves: body on its springs, wheels, bars, levers, needle, horn buttons and the shopping in the basket.
export const scooter = (rig: Rig) => {
  const id = rig.extra, bones = Object.fromEntries(Object.keys(id).map((k) => [k, new T.Matrix4()])) as Record<string, T.Matrix4>, ground = new T.Matrix4(), body = new T.Matrix4(), bars = new T.Matrix4();
  const foot = vec(rig.stem[0]), stem = vec(rig.stem[1]).normalize(), rake = new T.Quaternion().setFromAxisAngle(X, rig.rake), q = new T.Quaternion(), e = new T.Euler(), p = new V(), one = new V(1, 1, 1), m = new T.Matrix4(), near = new T.Matrix4();
  const heave = spring(420, 15), pitch = spring(210, 13), roll = spring(190, 12), hop = spring(300, 9), slide = spring(120, 8), slip = spring(120, 8), needle = spring(60, 13), press = spring(900, 50), fob = spring(90, 3);
  let spin = 0, last = 0, wasSteer = 0;
  const about = (out: T.Matrix4, pivot: number[], axis: T.Vector3, angle: number, lift = 0) => { q.setFromAxisAngle(axis, angle); p.set(-pivot[0], -pivot[1], -pivot[2]).applyQuaternion(q); p.x += pivot[0] + axis.x * lift; p.y += pivot[1] + axis.y * lift; p.z += pivot[2] + axis.z * lift; return out.multiplyMatrices(bones.TILLER, m.compose(p, q, one)); };
  const face = vec(rig.tiller.dial[1]).normalize(), top = vec(rig.tiller.normal as unknown as number[]).normalize();
  return {
    bones, bars, body, heave,
    update(dt: number, s: RiderState) {
      const pull = dt > 0 ? T.MathUtils.clamp((s.speed - last) / dt, -14, 14) : 0; last = s.speed;
      ground.compose(p.set(s.x, s.y, s.z), q.setFromEuler(e.set(s.pitch, s.heading, s.roll, "YXZ")), one);
      ground.multiply(m.makeTranslation(0, 0, BACK));
      const jolt = s.bump;
      heave.step(0, dt, -jolt * dt * 9); pitch.step(s.rush * 0.022 + pull * 0.0012, dt, jolt * dt * 0.8); roll.step(-s.lean * 0.046 - s.steer * Math.min(1, s.speed / 5) * 0.012, dt, jolt * dt * Math.sin(s.z * 7) * 1.6);
      // the body rocks about a point low between the axles
      m.compose(p.set(0, heave.x - 0.002, 0), q.setFromEuler(e.set(pitch.x, 0, roll.x)), one); near.makeTranslation(0, 0.2, -BACK); body.copy(ground).multiply(near).multiply(m).multiply(near.makeTranslation(0, -0.2, BACK));
      bones.BODY.copy(body); bones.SEAT.copy(body);
      const turn = s.steer * rig.steer;
      q.setFromAxisAngle(stem, turn).multiply(rake); p.copy(foot).negate().applyQuaternion(q).add(foot); bars.compose(p, q, one);
      bones.TILLER.multiplyMatrices(body, bars);
      spin = (spin - (s.speed * dt) / RADIUS) % (Math.PI * 200);
      ["FL", "FR", "RL", "RR"].forEach((n, i) => { const [x, y, z] = rig.axles[i]; e.set(spin + i * 1.7, i < 2 ? turn * 1.3 : 0, 0, "YXZ"); bones[n].multiplyMatrices(ground, m.compose(p.set(x, y, z), q.setFromEuler(e), one)); });
      const go = Math.max(0, s.rush) * 0.6 + Math.min(0.4, s.speed * 0.06), stop = Math.max(0, -s.rush), horn = press.step(s.horn, dt);
      about(bones.LEVR, rig.tiller.leverR[0], top, 0.02 + go * 0.2); about(bones.LEVL, rig.tiller.leverL[0], top, -(0.02 + stop * 0.24));
      about(bones.NEEDLE, rig.tiller.needle[0], face, (70 - 140 * Math.min(1, needle.step(s.speed / 10.5, dt, jolt * dt * 2))) * (Math.PI / 180));
      bones.HORNL.multiplyMatrices(bones.TILLER, m.makeTranslation(-top.x * horn * 0.0028, -top.y * horn * 0.0028, -top.z * horn * 0.0028)); bones.HORNR.copy(bones.TILLER);
      about(bones.KEY, rig.tiller.key[0], face, fob.step(0, dt, jolt * dt * 9 + (s.steer - wasSteer) * 1.5) * 0.5); wasSteer = s.steer;
      // shopping: hops on a bump, leans out of the turn, slides when braking
      const h = Math.max(0, hop.step(0, dt, jolt * dt * 14)), a = slide.step(T.MathUtils.clamp(s.steer * s.speed * 0.012, -0.07, 0.07), dt), b = slip.step(T.MathUtils.clamp(-pull * 0.006, -0.05, 0.05), dt, jolt * dt * 0.7);
      e.set(b + h * 1.2, 0, a + h * Math.sin(s.z * 3) * 1.5, "XYZ"); q.setFromEuler(e); p.set(0, -0.893, 0.905).applyQuaternion(q); p.y += 0.893 + h; p.z -= 0.905; p.x += a * 0.12;
      bones.LOAD.multiplyMatrices(bones.TILLER, m.compose(p, q, one));
      return pull;
    },
    ground, Y,
  };
};
export type Scooter = ReturnType<typeof scooter>;
