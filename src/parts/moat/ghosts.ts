import * as T from "three";

import { random } from "../../core/tools";
import { rough } from "./kit";

const REACH = 62;

export const ghosts = (trees: T.BatchedMesh) => {
  const g = new T.IcosahedronGeometry(1, 3), a = g.attributes.position, tint: number[] = [];
  for (let i = 0; i < a.count; i++) {
    const [x, y, z] = [a.getX(i), a.getY(i), a.getZ(i)], n = rough(x * 2.3 + 5, y * 2.3, z * 2.3), r = 0.95 + n * 0.75, s = 0.5 + (y + 1) * 0.24 + n * 0.5;
    a.setXYZ(i, x * r, y * r, z * r);
    tint.push(s, s, s);
  }
  g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
  g.computeVertexNormals();
  const r = random(77), box = new T.Box3(), size = new T.Vector3(), at = new T.Vector3(), m = new T.Matrix4(), spots: T.Matrix4[] = [];
  for (let i = 0; i < trees.instanceCount; i++) {
    trees.getMatrixAt(i, m);
    trees.getBoundingBoxAt(trees.getGeometryIdAt(i), box);
    box.applyMatrix4(m).getSize(size);
    box.getCenter(at);
    if (Math.hypot(at.x, at.z + 232) > REACH || size.y < 1.2) continue;
    const tall = size.y > size.x * 1.7;
    spots.push(new T.Matrix4().compose(at.setY(box.min.y + size.y * (tall ? 0.52 : 0.62)), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), r() * 6.3), new T.Vector3(size.x * (tall ? 0.3 : 0.41), size.y * (tall ? 0.47 : 0.37), size.z * (tall ? 0.3 : 0.41))));
  }
  const mesh = new T.InstancedMesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), spots.length), c = new T.Color();
  spots.forEach((s, i) => { mesh.setMatrixAt(i, s); mesh.setColorAt(i, c.setRGB(0.05 + r() * 0.035, 0.085 + r() * 0.04, 0.022 + r() * 0.014)); });
  mesh.name = "ghosts";
  mesh.visible = false;
  mesh.frustumCulled = false;
  return mesh;
};
