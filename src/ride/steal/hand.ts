import * as T from "three";

import type { Rider } from "../rider-types";
import type { Act, Arm } from "../rider/pose";

const V = T.Vector3, Q = T.Quaternion, { clamp } = T.MathUtils;

/**
 * His two hands, once they do something else than steer. Everything is in the scooter's own axes (it rides towards -z, x is to his right, from the ground under the rear axle).
 * What a hand holds is measured from the wrist: `axis` runs through the fist from little finger to thumb, `out` points from the wrist to the knuckles and `palm` away from the palm.
 */
export const hands = (rider: Rider) => {
  const { rig, bones } = rider.parts, n = rig.names.length, pose = rig.poses.sit, turn = Array.from({ length: n }, () => new Q()), at = Array.from({ length: n }, () => new V());
  for (let i = 0; i < n; i++) { const u = rig.up[i], l = new Q(...(pose.quats[i] as [number, number, number, number])); if (i === 0) { turn[0].copy(l); at[0].set(...(pose.root as [number, number, number])); } else { turn[i].multiplyQuaternions(turn[u], l); at[i].set(...(rig.step[i] as [number, number, number])).applyQuaternion(turn[u]).add(at[u]); } }
  const id = bones.id, base = new T.Matrix4();
  const grip = (["L", "R"] as const).map((s) => {
    const w = id[`wrist.${s}`], p = (b: string) => at[id[`${b}.${s}`]], back = turn[w].clone().invert(), mean = (...b: string[]) => b.reduce((v, k) => v.add(p(k)), new V()).divideScalar(b.length);
    const core = mean("finger2-2", "finger3-2", "finger4-2", "finger1-3"), axis = p("finger2-2").clone().sub(p("finger5-2")).applyQuaternion(back).normalize(), hub = core.clone().sub(at[w]).applyQuaternion(back);
    const knuckles = mean("finger2-1", "finger3-1", "finger4-1", "finger5-1").sub(at[w]).applyQuaternion(back), out = knuckles.clone().addScaledVector(axis, -knuckles.dot(axis)).normalize(), palm = new V().crossVectors(axis, out).normalize();
    if (palm.dot(hub.clone().sub(knuckles)) < 0) palm.negate();
    return { hub, axis, out, palm, rest: new Q().setFromRotationMatrix(base.makeBasis(axis, out, new V().crossVectors(axis, out))).invert(), limb: s === "L" ? bones.limbs.armL : bones.limbs.armR, wrist: w };
  });
  const arm = (): Arm => ({ k: 0, at: new V(), quat: new Q(), bend: new V(0, -1, 0.4), open: 0 });
  const act: Act = { lean: 0, fore: 0, twist: 0, rise: 0, look: 0, nod: 0, arms: [arm(), arm()] }, x = new V(), y = new V(), z = new V(), q = new Q();
  /** The turn of a hand holding something upright along `up`, reaching along `way`. */
  const turned = (h: number, up: T.Vector3, way: T.Vector3, to: T.Quaternion) => { x.copy(up).normalize(); y.copy(way).addScaledVector(x, -way.dot(x)).normalize(); z.crossVectors(x, y); return to.setFromRotationMatrix(base.makeBasis(x, y, z)).multiply(grip[h].rest); };
  /** From the wrist to the middle of what it holds, `thick` metres of it lying between palm and middle. */
  const held = (h: number, thick: number, quat: T.Quaternion, to: T.Vector3) => to.copy(grip[h].hub).addScaledVector(grip[h].palm, thick).applyQuaternion(quat);
  const hip = new V(0, 0.76, 0.03), shoulder = new V(), bias = new V(), LONG = grip[1].limb.a + grip[1].limb.b;
  /** How far he has to lean (sideways, forward) for hand h to get to `goal` with the arm not quite straight. */
  const stretch = (h: number, goal: T.Vector3, to: { lean: number; fore: number; twist: number; rise: number }) => {
    const s = h ? 1 : -1, put = (l: number, f: number, t: number, up: number) => ( shoulder.set(s * 0.223, 0.404, -0.03).applyAxisAngle(y.set(0, 1, 0), t * s).applyAxisAngle(x.set(1, 0, 0), -f).applyAxisAngle(z.set(0, 0, 1), -l * s).add(hip), (shoulder.y += up), shoulder);
    // the spine is not one hinge: how far the real shoulder is from where a hinge would put it now is added to every guess
    bias.copy(bones.at[grip[h].limb.u1]).sub(put(act.lean * s, act.fore, act.twist * s, act.rise)); let best = 1e9;
    for (let l = 0; l <= 0.6; l += 0.06) for (const f of [0, 0.1, 0.2, 0.3, 0.4]) for (const t of [-0.3, 0, 0.3]) for (const up of [0, 0.04, 0.08]) {
      const d = put(l, f, t, up).add(bias).distanceTo(goal), cost = Math.max(0, d - LONG * 0.955) * 60 + l * 0.8 + f * 1.1 + Math.abs(t) * 0.35 + up * 3; if (cost < best) { best = cost; to.lean = l * s; to.fore = f; to.twist = t * s; to.rise = up; }
    }
    return to;
  };
  const p = new V();
  return {
    act, grip, turned, held, stretch, LONG,
    /** where the wrist has to be so that the thing held sits at `goal` */
    wrist(h: number, goal: T.Vector3, thick: number, quat: T.Quaternion, to: T.Vector3) { return to.copy(goal).sub(held(h, thick, quat, p)); },
    /** where the thing held by hand h is now, after the pose has been worked out */
    now(h: number, thick: number, to: T.Vector3, quat?: T.Quaternion) { const w = grip[h].wrist; held(h, thick, bones.turn[w], to).add(bones.at[w]); quat?.copy(bones.turn[w]); return to; },
    /** the mouth, a finger's width in front of the lips, and which way it faces */
    mouth(to: T.Vector3, way?: T.Vector3) { const i = id.head; to.set(0, -0.05, 0.145).applyQuaternion(bones.turn[i]).add(bones.at[i]); way?.set(0, 0, 1).applyQuaternion(bones.turn[i]); return to; },
    q,
  };
};
export type Hands = ReturnType<typeof hands>;
export const smooth = (t: number) => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
