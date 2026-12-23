import * as T from "three";

import type { Ctx } from "../../core/types";

type Height = (x: number, z: number) => number;
const G = 9.81;

export const popcorn = (ctx: Ctx, group: T.Group) => {
  const most = ctx.low ? 140 : 420, shape = new T.IcosahedronGeometry(0.0125, 0), p = shape.getAttribute("position");
  for (let i = 0; i < p.count; i++) { const k = 0.72 + 0.55 * Math.abs(Math.sin(p.getX(i) * 913 + p.getY(i) * 517 + p.getZ(i) * 377)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  shape.computeVertexNormals();
  const mesh = new T.InstancedMesh(shape, new T.MeshStandardMaterial({ color: "#efe0b4", roughness: 0.9 }), most);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.userData.moves = true;
  mesh.visible = false;
  group.add(mesh);
  const list = Array.from({ length: most }, () => ({ on: false, rest: false, t: 0, long: 1, s: 1, at: new T.Vector3(), v: new T.Vector3(), q: new T.Quaternion(), w: new T.Vector3() }));
  const m = new T.Matrix4(), size = new T.Vector3(), turn = new T.Quaternion();
  let next = 0, live = 0;
  return {
    throw(x: number, y: number, z: number, dx: number, dz: number, n: number, wide: number) {
      for (let i = 0; i < Math.min(n, most); i++) {
        const b = list[next++ % most], a = Math.random() * 6.283, r = Math.sqrt(Math.random());
        Object.assign(b, { on: true, rest: false, t: 0, long: 36 + Math.random() * 14, s: 0.75 + Math.random() * 0.7 });
        b.at.set(x + Math.cos(a) * r * wide, y + (Math.random() - 0.3) * wide * 0.7, z + Math.sin(a) * r * wide);
        b.v.set(dx * (0.3 + Math.random() * 0.8) + Math.cos(a) * r * 1.5, 1 + Math.random() * 2.6, dz * (0.3 + Math.random() * 0.8) + Math.sin(a) * r * 1.5);
        b.q.setFromAxisAngle(size.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(), Math.random() * 6);
        b.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      }
      live = 1;
    },
    update(dt: number, height: Height) {
      if (!live) return;
      live = 0;
      for (const b of list) {
        if (!b.on) continue;
        if ((b.t += dt) > b.long) { b.on = false; continue; }
        if (!b.rest) {
          b.v.y -= G * dt;
          b.v.multiplyScalar(Math.exp(-dt * 1.1));
          b.at.addScaledVector(b.v, dt);
          b.q.premultiply(turn.setFromAxisAngle(b.w, dt * 11));
          const floor = height(b.at.x, b.at.z) + 0.009;
          if (b.at.y < floor) {
            b.at.y = floor;
            if (b.v.y < -0.9) { b.v.y *= -0.32; b.v.x *= 0.55; b.v.z *= 0.55; } else b.rest = true;
          }
        }
        mesh.setMatrixAt(live++, m.compose(b.at, b.q, size.setScalar(b.s * Math.min(1, (b.long - b.t) * 0.7))));
      }
      mesh.count = live;
      mesh.visible = live > 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
};

export const flight = (air: T.InstancedMesh, strings: T.Object3D, group: T.Group) => {
  const n = air.count, homes = Array.from({ length: n }, (_, i) => { const m = new T.Matrix4(); air.getMatrixAt(i, m); return m; });
  const line = new Float32Array(n * 6), cord = new T.LineSegments(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(line, 3)), new T.LineBasicMaterial({ color: "#8f897c" }));
  cord.frustumCulled = cord.visible = false;
  group.add(cord);
  const at = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(), up = new T.Vector3(0, 1, 0), lean = new T.Vector3(), to = new T.Quaternion(), m = new T.Matrix4();
  const kites = homes.map((h) => { const p = new T.Vector3(), k = new T.Quaternion(), z = new T.Vector3(); h.decompose(p, k, z); return { p, q: k, s: z.x, v: new T.Vector3() }; });
  let age = -1;
  return {
    get up() { return age >= 0; },
    go(dx: number, dz: number) {
      age = 0;
      strings.visible = false;
      cord.visible = true;
      air.frustumCulled = false;
      homes.forEach((h, i) => { h.decompose(at, q, s); const k = kites[i]; k.p.copy(at); k.q.copy(q); k.v.set(dx * 0.18 * Math.random() + (Math.random() - 0.5) * 0.9, 0.3 + Math.random() * 0.8, dz * 0.18 * Math.random() + (Math.random() - 0.5) * 0.9); });
    },
    home() {
      age = -1;
      strings.visible = true;
      cord.visible = false;
      homes.forEach((h, i) => air.setMatrixAt(i, h));
      air.instanceMatrix.needsUpdate = true;
      air.frustumCulled = true;
    },
    update(dt: number, time: number) {
      if (age < 0 || age > 60) return;
      age += dt;
      const gust = 1 + Math.min(1.8, age * 0.2);
      kites.forEach((k, i) => {
        const w = time * 0.7 + i * 0.4;
        k.v.x += ((0.34 + Math.sin(w) * 0.3) * gust - k.v.x) * 0.9 * dt;
        k.v.z += ((-0.2 + Math.cos(w * 0.83) * 0.28) * gust - k.v.z) * 0.9 * dt;
        k.v.y += (1.25 + ((i * 0.618) % 1) * 0.7 - k.v.y) * 1.3 * dt;
        k.p.addScaledVector(k.v, dt);
        k.q.slerp(to.setFromUnitVectors(up, lean.set(k.v.x * 0.16 + Math.sin(w * 2.3) * 0.07, 1, k.v.z * 0.16).normalize()), Math.min(1, dt * 2));
        air.setMatrixAt(i, m.compose(k.p, k.q, s.setScalar(k.s)));
        at.set(0, -1.24 * k.s, 0).applyQuaternion(k.q).add(k.p);
        line.set([at.x, at.y, at.z, at.x - k.v.x * 0.3, at.y - 1.25, at.z - k.v.z * 0.3], i * 6);
      });
      air.instanceMatrix.needsUpdate = true;
      cord.geometry.attributes.position.needsUpdate = true;
      if (age > 60) cord.visible = air.visible = false;
      else air.visible = true;
    },
  };
};
