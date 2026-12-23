import * as T from "three";

import type { Ctx } from "../../core/types";

export type Palm = { at: T.Vector3; bar: T.Vector3; fwd: T.Vector3; press: number };
type Way = { at: T.Vector3; press: boolean; time: number };

export class Person {
  static held: [Palm, Palm] | null = null;
  group = new T.Group();
  private palms = [0, 1].map((): Palm => ({ at: new T.Vector3(), bar: new T.Vector3(), fwd: new T.Vector3(), press: 0 })) as [Palm, Palm];
  private way: (Way | null)[] = [null, null];
  private m = new T.Matrix4();
  constructor() { this.group.name = "orbit-person"; this.group.visible = false; }
  dress(_: Ctx) {}
  sit(parent: T.Object3D, _eye: [number, number, number], _turned: boolean, _legs: boolean) {
    if (this.group.parent !== parent) { parent.add(this.group); this.way = [null, null]; }
  }
  turn(_: T.Camera) {}
  reach(side: 0 | 1, at: T.Vector3, press: boolean) { this.way[side] = { at, press, time: 0.55 }; }
  update(dt: number, rest: T.Matrix4[], _breath: number) {
    const { parent } = this.group;
    if (!this.group.visible || !parent) return;
    this.palms.forEach((p, i) => {
      const way = this.way[i];
      this.m.multiplyMatrices(parent.matrixWorld, rest[i]).extractBasis(p.bar, p.at, p.fwd);
      p.bar.normalize().multiplyScalar(i ? -1 : 1);
      p.fwd.normalize().negate();
      p.at.setFromMatrixPosition(this.m);
      p.press = way ? (way.press ? 2 : 1) : 0;
      if (!way) return;
      p.at.copy(way.at).applyMatrix4(parent.matrixWorld);
      way.time -= dt;
      if (way.time <= 0) this.way[i] = null;
    });
    Person.held = this.palms;
  }
}
