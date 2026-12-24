import * as T from "three";

import type { PoseName, Rig } from "./load";

const V = T.Vector3, Q = T.Quaternion;
const clamp = T.MathUtils.clamp, unitX = new V(1, 0, 0);

// Shortest turn from one direction to another.
const swing = (out: T.Quaternion, a: T.Vector3, b: T.Vector3) => out.setFromUnitVectors(tmpA.copy(a).normalize(), tmpB.copy(b).normalize());
const tmpA = new V(), tmpB = new V(), tmpM = new T.Matrix4(), fx = new V(), fy = new V(), fz = new V(), one = new Q();
const frame = (out: T.Quaternion, along: T.Vector3, side: T.Vector3) => { fy.copy(along).normalize(); fz.crossVectors(side, fy).normalize(); fx.crossVectors(fy, fz); return out.setFromRotationMatrix(tmpM.makeBasis(fx, fy, fz)); };

/** One hand away from the bars: `k` 0..1 how far, where the wrist goes and how it is turned (scooter axes), where the elbow points, and 0..1 how open the fingers are. */
export type Arm = { k: number; at: T.Vector3; quat: T.Quaternion; bend: T.Vector3; open: number };
/** What the hands do besides steering, and how the trunk goes with them: to the right, forward, turned to the left (radians), up off the saddle (metres), the head on top. */
export type Act = { lean: number; fore: number; twist: number; rise: number; look: number; nod: number; arms: [left: Arm, right: Arm] };

export const skeleton = (rig: Rig, names: PoseName[]) => {
  const n = rig.names.length, id = Object.fromEntries(rig.names.map((b, i) => [b, i])) as Record<string, number>, up = rig.up, head = rig.head.map((h) => new V(...(h as [number, number, number])));
  const step = rig.step.map((h) => new V(...(h as [number, number, number]))), turn = head.map(() => new Q()), local = head.map(() => new Q()), at = head.map(() => new V());
  const sit = rig.poses.sit.quats, keys = names.map((k) => rig.poses[k].quats.map((q, i) => { const s = q[0] * sit[i][0] + q[1] * sit[i][1] + q[2] * sit[i][2] + q[3] * sit[i][3] < 0 ? -1 : 1; return q.map((x) => x * s); })), roots = names.map((k) => rig.poses[k].root);
  const hung = (i: number) => at[i].copy(step[i]).applyQuaternion(turn[up[i]]).add(at[up[i]]);
  const chain = (s: string, parts: string[], rest: T.Vector3) => {
    const [u1, u2, l1, l2, end] = parts.map((p) => id[`${p}.${s}`]), up1 = head[l1].clone().sub(head[u1]), lo1 = head[end].clone().sub(head[l1]);
    return { u1, u2, l1, l2, end, up: up1, lo: lo1, a: up1.length(), b: lo1.length(), upRest: frame(new Q(), up1, rest).invert(), loRest: frame(new Q(), lo1, rest).invert() };
  };
  const arm = ["upperarm01", "upperarm02", "lowerarm01", "lowerarm02", "wrist"], leg = ["upperleg01", "upperleg02", "lowerleg01", "lowerleg02", "foot"];
  const limbs = { armL: chain("L", arm, new V(0, -1, 0)), armR: chain("R", arm, new V(0, 1, 0)), legL: chain("L", leg, unitX), legR: chain("R", leg, unitX) };
  type Limb = (typeof limbs)["armL"];
  const d = new V(), mid = new V(), far = new V(), side = new V(), u = new V(), pole = new V(), S = new Q(), U = new Q(), L = new Q(), W = new Q(), t = new Q();
  // Two bones to a target, the twist shared out along both so skin and sleeves never wring.
  const reach = (k: Limb, to: T.Vector3, bend: T.Vector3, hand: T.Quaternion) => {
    const a = hung(k.u1); d.subVectors(to, a);
    const far_ = d.length(), m = clamp(far_, Math.abs(k.a - k.b) + 1e-4, (k.a + k.b) * 0.9985); u.copy(d).divideScalar(far_);
    const c = (k.a * k.a + m * m - k.b * k.b) / (2 * k.a * m), s = Math.sqrt(Math.max(0, 1 - c * c));
    pole.copy(bend).addScaledVector(u, -bend.dot(u)).normalize();
    mid.copy(a).addScaledVector(u, c * k.a).addScaledVector(pole, s * k.a); far.copy(a).addScaledVector(u, m);
    fx.subVectors(mid, a); const upper = mid.clone().sub(a), lower = far.clone().sub(mid); side.crossVectors(upper, lower);
    if (side.lengthSq() < 1e-10) side.crossVectors(upper, bend);
    side.normalize();
    frame(U, upper, side).multiply(k.upRest); frame(L, lower, side).multiply(k.loRest);
    const par = turn[up[k.u1]]; d.copy(k.up).applyQuaternion(par); swing(S, d, upper).multiply(par);
    t.copy(U).multiply(W.copy(S).invert()); if (t.w < 0) t.set(-t.x, -t.y, -t.z, -t.w);
    turn[k.u1].copy(one).slerp(t, 0.5).multiply(S); turn[k.u2].copy(U); turn[k.l1].copy(L);
    lower.normalize(); t.copy(hand).multiply(W.copy(L).invert()); if (t.w < 0) t.set(-t.x, -t.y, -t.z, -t.w);
    const angle = 2 * Math.acos(clamp(t.w, -1, 1)), sn = Math.sqrt(Math.max(1e-12, 1 - t.w * t.w)), twist = ((t.x * lower.x + t.y * lower.y + t.z * lower.z) / sn) * angle;
    turn[k.l2].setFromAxisAngle(lower, twist * 0.55).multiply(L); turn[k.end].copy(hand);
    for (const i of [k.u2, k.l1, k.l2, k.end]) hung(i);
  };
  const poles = names.map((k) => rig.elbows[k].map((e) => new V(...(e as [number, number, number])))), knees = [new V(-0.16, 1, -0.9), new V(0.16, 1, -0.9)], hand = new Q(), goal = new V(), bend = new V();
  const feet = [rig.feet.L, rig.feet.R].map((f) => ({ at: new V(...(f.at as [number, number, number])), quat: new Q(...(f.quat as [number, number, number, number])) })), grips = [rig.hands.L, rig.hands.R].map((f) => ({ at: new V(...(f.at as [number, number, number])), quat: new Q(...(f.quat as [number, number, number, number])) }));
  const skin = head.map(() => new T.Matrix4()), scale = new V(1, 1, 1), off = new V(), nod = new Q(), euler = new T.Euler();
  const add = (b: string, x: number, y: number, z: number) => local[id[b]].multiply(nod.setFromEuler(euler.set(x, y, z)));
  // the open hand of the wave, and its mirror image
  const wide = rig.names.map((b) => { if (!b.startsWith("finger")) return null; const w = rig.poses.wave.quats[id[b.replace(".R", ".L")]]; return b.endsWith(".L") ? new Q(w[0], w[1], w[2], w[3]) : new Q(w[0], -w[1], -w[2], w[3]); });
  return {
    id, at, turn, skin, head, limbs,
    /** weights per key pose (adding to one), the frame of the bars, small movements on top, and how far the left hand has let go */
    solve(w: number[], bars: T.Matrix4, drift: { sink: number; nod: number; tilt: number; look: number; breathe: number; slump: number; sway: number; thumb: number; flap: number }, free: number, act: Act | null = null) {
      at[0].set(0, 0, 0);
      names.forEach((_, k) => { if (w[k]) { at[0].x += roots[k][0] * w[k]; at[0].y += roots[k][1] * w[k]; at[0].z += roots[k][2] * w[k]; } });
      at[0].y -= drift.sink - (act?.rise ?? 0);
      for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0, a = 0; for (let k = 0; k < w.length; k++) if (w[k]) { const q = keys[k][i]; x += q[0] * w[k]; y += q[1] * w[k]; z += q[2] * w[k]; a += q[3] * w[k]; } local[i].set(x, y, z, a).normalize(); }
      add("spine04", drift.slump * 0.35, 0, 0); add("spine02", drift.slump * 0.4 - drift.breathe * 0.5, 0, drift.sway * 0.5); add("spine01", -drift.breathe, 0, drift.sway * 0.5);
      add("neck01", drift.breathe * 1.2 - drift.slump * 0.4, drift.look * 0.2, 0); add("neck03", drift.nod * 0.5, drift.look * 0.35, drift.tilt * 0.5); add("head", drift.nod * 0.5, drift.look * 0.45, drift.tilt * 0.5);
      if (drift.thumb) { add("finger1-1.L", 0.10 * drift.thumb, -0.12 * drift.thumb, 0); add("finger1-2.L", 0.25 * drift.thumb, 0, 0); }
      if (drift.flap) add("lowerarm01.L", 0, 0, drift.flap);
      if (act) {
        for (const b of ["spine05", "spine04", "spine03", "spine02"]) add(b, act.fore * 0.25, act.twist * 0.2, act.lean * 0.25);
        add("spine01", 0, act.twist * 0.2, 0); add("neck01", -act.fore * 0.2, act.look * 0.2, -act.lean * 0.22); add("neck03", act.nod * 0.5 - act.fore * 0.2, act.look * 0.35, -act.lean * 0.22); add("head", act.nod * 0.5, act.look * 0.45, -act.lean * 0.2);
        wide.forEach((q, i) => { if (!q) return; const a = act.arms[rig.names[i].endsWith(".L") ? 0 : 1], o = a.open * a.k; if (o > 0) { if (q.dot(local[i]) < 0) q.set(-q.x, -q.y, -q.z, -q.w); local[i].slerp(q, o); } });
      }
      turn[0].copy(local[0]);
      for (let i = 1; i < n; i++) {
        const b = rig.names[i];
        if (i === limbs.armL.u1 || i === limbs.armR.u1) {
          const left = i === limbs.armL.u1, k = left ? limbs.armL : limbs.armR, g = grips[left ? 0 : 1], loose = left ? free : 0;
          goal.copy(g.at).applyMatrix4(bars); hand.setFromRotationMatrix(bars).multiply(g.quat); bend.set(0, 0, 0); poles.forEach((p, j) => { if (w[j]) bend.addScaledVector(p[left ? 0 : 1], w[j]); });
          if (loose > 0) { for (const j of [k.u1, k.u2, k.l1, k.l2, k.end]) { turn[j].multiplyQuaternions(turn[up[j]], local[j]); hung(j); } goal.lerp(at[k.end], loose); hand.slerp(turn[k.end], loose); u.subVectors(at[k.l1], at[k.u1]).normalize(); bend.normalize().lerp(u, loose); }
          const a = act?.arms[left ? 0 : 1]; if (a && a.k > 0) { goal.lerp(a.at, a.k); hand.slerp(a.quat, a.k); bend.normalize().lerp(u.copy(a.bend).normalize(), a.k); }
          reach(k, goal, bend, hand);
        } else if (i === limbs.legL.u1 || i === limbs.legR.u1) { const left = i === limbs.legL.u1, f = feet[left ? 0 : 1]; reach(left ? limbs.legL : limbs.legR, f.at, knees[left ? 0 : 1], f.quat); }
        else if (/^(upperarm|lowerarm|wrist|upperleg|lowerleg|foot)/.test(b)) continue;
        else { turn[i].multiplyQuaternions(turn[up[i]], local[i]); hung(i); }
      }
      for (let i = 0; i < n; i++) { off.copy(head[i]).negate().applyQuaternion(turn[i]).add(at[i]); skin[i].compose(off, turn[i], scale); }
    },
  };
};
export type Skeleton = ReturnType<typeof skeleton>;
