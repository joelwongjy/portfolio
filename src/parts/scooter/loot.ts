import * as T from "three";

type Pivots = Record<string, number[]>;

export const makeLoot = (ids: string[], shapes: Record<string, T.BufferGeometry>, pivots: Pivots, material: T.Material) => {
  const sets = ids.map((id) => shapes[id]);
  const mesh = new T.BatchedMesh(ids.length, sets.reduce((n, g) => n + g.attributes.position.count, 0), sets.reduce((n, g) => n + g.index!.count, 0), material);
  mesh.name = "souvenirs";
  mesh.castShadow = mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.sortObjects = false;
  const fall = ids.map(() => ({ t: -1, out: false }));
  const slots = ids.map((id, i) => {
    const o = new T.Object3D(), g = sets[i];
    o.name = `slot-${id}`;
    o.userData.stop = id;
    o.position.fromArray(pivots[id]);
    g.translate(-pivots[id][0], -pivots[id][1], -pivots[id][2]);
    mesh.setVisibleAt(mesh.addInstance(mesh.addGeometry(g)), false);
    return o;
  });
  const m = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), e = new T.Euler(), s = new T.Vector3();
  const set = (i: number, lift: number, tilt: number, squash: number) => {
    p.copy(slots[i].position).y += lift;
    q.setFromEuler(e.set(tilt * 0.4, tilt * 0.5, tilt));
    mesh.setMatrixAt(i, m.compose(p, q, s.set(1 + squash * 0.5, 1 - squash, 1 + squash * 0.5)));
  };
  return {
    mesh, slots,
    drop(id: string, still = false) {
      const i = ids.indexOf(id);
      if (i < 0 || fall[i].out) return;
      fall[i].out = true;
      fall[i].t = still ? 9 : 0;
      mesh.setVisibleAt(i, true);
      set(i, still ? 0 : 0.34, 0, 0);
    },
    step(dt: number) {
      fall.forEach((f, i) => {
        if (f.t < 0) return;
        f.t += dt;
        const first = 0.26, t = f.t;
        let lift = 0, tilt = 0, squash = 0;
        if (t < first) { lift = 0.34 * (1 - (t / first) ** 2); tilt = (1 - t / first) * 0.35 * (i % 2 ? 1 : -1); }
        else {
          const u = t - first, fade = Math.exp(-u * 7);
          lift = 0.045 * Math.abs(Math.sin(u * 15)) * fade;
          tilt = 0.07 * Math.sin(u * 22) * fade * (i % 2 ? 1 : -1);
          squash = 0.07 * Math.max(0, Math.cos(u * 30)) * Math.exp(-u * 13);
        }
        if (t > 1.3) { lift = tilt = squash = 0; f.t = -1; }
        set(i, lift, tilt, squash);
      });
    },
  };
};
