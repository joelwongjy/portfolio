import * as T from "three";

import rig from "./rig.json";

const v = (a: number[]) => new T.Vector3(a[0], a[1], a[2]);
const FORE = v(rig.hand.wrist).distanceTo(v(rig.hand.elbow));
const UPPER = v(rig.hand.elbow).distanceTo(v(rig.hand.shoulder));
const REACH = v(rig.hand.wrist).distanceTo(v(rig.hand.shoulder));

export type Arm = { side: number; hand: T.Bone; fore: T.Bone; upper: T.Bone; skeleton: T.Skeleton; pose: (tiller: T.Matrix4, slide: number, breath: number) => void };

export const makeArm = (side: number, parent: T.Object3D): Arm => {
  const flip = (a: number[]) => { const p = v(a); p.x *= side; return p; };
  const wrist = flip(rig.hand.wrist), elbow = flip(rig.hand.elbow), shoulder = flip(rig.hand.shoulder), along = flip([0.75, -1, 0.1]).normalize();
  const bones = ["hand", "fore", "upper"].map((n) => { const b = new T.Bone(); b.name = n; b.matrixAutoUpdate = false; parent.add(b); return b; });
  const [hand, fore, upper] = bones;
  const skeleton = new T.Skeleton(bones, bones.map(() => new T.Matrix4()));
  const [w, e, s, d, pole, q, m, off] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Quaternion(), new T.Matrix4(), new T.Matrix4()];
  const [a, b] = [new T.Vector3(), new T.Vector3()];
  const swing = (bone: T.Bone, from: T.Vector3, to: T.Vector3, at: T.Vector3, atRest: T.Vector3) => {
    q.setFromUnitVectors(a.copy(from).normalize(), b.copy(to).normalize());
    bone.matrix.makeRotationFromQuaternion(q).setPosition(at).multiply(m.makeTranslation(-atRest.x, -atRest.y, -atRest.z));
  };
  return {
    side, hand, fore, upper, skeleton,
    pose(tiller, slide, breath) {
      hand.matrix.copy(tiller).multiply(off.makeTranslation(-side * slide, 0, 0));
      w.copy(wrist).applyMatrix4(hand.matrix);
      s.copy(shoulder);
      s.y += breath;
      const l = Math.min(T.MathUtils.clamp(w.distanceTo(s), REACH - 0.025, REACH + 0.03), (FORE + UPPER) * 0.985);
      d.copy(s).sub(w).setLength(l);
      s.copy(w).add(d);
      d.normalize();
      const x = (FORE * FORE - UPPER * UPPER + l * l) / (2 * l), h = Math.sqrt(Math.max(0, FORE * FORE - x * x));
      pole.copy(along).addScaledVector(d, -along.dot(d)).normalize();
      e.copy(w).addScaledVector(d, x).addScaledVector(pole, h);
      const f0 = new T.Vector3().subVectors(elbow, wrist), f1 = new T.Vector3().subVectors(e, w);
      swing(fore, f0, f1, w, wrist);
      swing(upper, f0.subVectors(shoulder, elbow), f1.subVectors(s, e), e, elbow);
    },
  };
};
