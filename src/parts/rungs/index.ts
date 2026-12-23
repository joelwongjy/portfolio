import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import type { Ladder, Rides } from "../../core/rides";
import type { Build, Ctx } from "../../core/types";

const SPOTS = [
  { id: "rungs.west", x: -16.9, z: -54.4, nx: 0.237, nz: 0.972, top: 7.03 },
  { id: "rungs.east", x: 27, z: -45.3, nx: -0.221, nz: -0.975, top: 9.05 },
];
const OUT = 0.3, LOW = 0.42;

export const build: Build = (ctx: Ctx) => {
  const group = new T.Group(), bits: T.BufferGeometry[] = [], m = new T.Matrix4(), turn = new T.Matrix4(), v = new T.Vector3(), up = new T.Vector3(0, 1, 0), q = new T.Quaternion();
  const bar = (a: [number, number, number], b: [number, number, number], r: number, place: T.Matrix4) => {
    v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const l = v.length(), g = new T.CylinderGeometry(r, r, l, ctx.low ? 6 : 10, 1);
    g.applyQuaternion(q.setFromUnitVectors(up, v.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2).applyMatrix4(place);
    bits.push(g);
  };
  const ladders: Ladder[] = SPOTS.map((s) => {
    const yaw = Math.atan2(s.nx, s.nz), g0 = 0.13;
    turn.makeRotationY(yaw);
    m.copy(turn).setPosition(s.x, 0, s.z);
    const high = s.top + 0.95;
    for (const e of [-1, 1]) {
      bar([e * 0.21, g0 + 0.2, OUT], [e * 0.21, high, OUT], 0.022, m);
      bar([e * 0.21, high, OUT], [e * 0.21, high - 0.02, -0.34], 0.022, m);
      bar([e * 0.21, high, -0.34], [e * 0.21, s.top - 0.05, -0.34], 0.022, m);
      for (let y = 0.9; y < s.top; y += 1.9) bar([e * 0.21, y, OUT], [e * 0.21, y, 0], 0.014, m);
    }
    for (let y = LOW; y < s.top + 0.1; y += 0.3) bar([-0.21, y, OUT], [0.21, y, OUT], 0.014, m);
    return { id: s.id, at: [s.x + s.nx * (OUT + 0.34), g0, s.z + s.nz * (OUT + 0.34)], n: [s.nx, s.nz], low: LOW, top: s.top, rail: OUT, land: [s.x - s.nx * 0.62, s.top, s.z - s.nz * 0.62] };
  });
  const mesh = new T.Mesh(mergeGeometries(bits)!, new T.MeshStandardMaterial({ color: "#2d3b33", roughness: 0.58, metalness: 0.35 }));
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  const rides: Rides = { ladders };
  return { group, rides };
};
