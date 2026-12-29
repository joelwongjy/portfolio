import * as T from "three";

const CELL = 3;
type Skin = T.Material & { side: T.Side };

export const striker = (list: T.Object3D[]) => {
  const cells = new Map<number, number[]>(), points: number[] = [], sides: number[] = [], rest: T.Object3D[] = [], v = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), hit = new T.Vector3(), ray = new T.Ray(), wide = new T.Raycaster();
  const key = (x: number, z: number) => (x + 4096) * 8192 + z + 4096;
  for (const o of list) {
    const m = o as T.Mesh, g = m.geometry, skin = m.material as Skin;
    if ((m as T.InstancedMesh).isInstancedMesh || (m as unknown as T.BatchedMesh).isBatchedMesh || Array.isArray(skin) || g.drawRange.count !== Infinity) { rest.push(o); continue; }
    const p = g.attributes.position, index = g.index, n = index ? index.count : p.count, at = new Float32Array(p.count * 3), flip = m.matrixWorld.determinant() < 0 ? -1 : 1;
    for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray(at, i * 3);
    for (let i = 0; i + 2 < n; i += 3) {
      const q = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k) * 3), xs = q.map((k) => at[k]), zs = q.map((k) => at[k + 2]), id = sides.length;
      for (const k of q) points.push(at[k], at[k + 1], at[k + 2]);
      sides.push(skin.side === T.DoubleSide ? 0 : (skin.side === T.BackSide ? -1 : 1) * flip);
      for (let x = Math.floor(Math.min(...xs) / CELL); x <= Math.floor(Math.max(...xs) / CELL); x++) for (let z = Math.floor(Math.min(...zs) / CELL); z <= Math.floor(Math.max(...zs) / CELL); z++) {
        const k = key(x, z), l = cells.get(k);
        if (l) l.push(id); else cells.set(k, [id]);
      }
    }
  }
  return (from: T.Vector3, way: T.Vector3, far: number): { point: T.Vector3; normal: T.Vector3 } | null => {
    ray.set(from, way);
    let best = far, found = -1;
    const x1 = from.x + way.x * far, z1 = from.z + way.z * far, point = new T.Vector3();
    for (let x = Math.floor(Math.min(from.x, x1) / CELL); x <= Math.floor(Math.max(from.x, x1) / CELL); x++) for (let z = Math.floor(Math.min(from.z, z1) / CELL); z <= Math.floor(Math.max(from.z, z1) / CELL); z++) for (const id of cells.get(key(x, z)) ?? []) {
      const i = id * 9, s = sides[id];
      a.fromArray(points, i); b.fromArray(points, i + 3); c.fromArray(points, i + 6);
      if (!(s < 0 ? ray.intersectTriangle(c, b, a, true, hit) : ray.intersectTriangle(a, b, c, s > 0, hit))) continue;
      const d = hit.distanceTo(from);
      if (d < best) { best = d; found = id; point.copy(hit); }
    }
    let normal = new T.Vector3();
    if (found >= 0) { const i = found * 9; T.Triangle.getNormal(a.fromArray(points, i), b.fromArray(points, i + 3), c.fromArray(points, i + 6), normal); }
    if (rest.length) {
      wide.set(from, way); wide.far = best;
      const h = wide.intersectObjects(rest, false).find((q) => q.face);
      if (h) { found = 0; point.copy(h.point); normal = h.face!.normal.clone().transformDirection(h.object.matrixWorld); }
    }
    return found < 0 ? null : { point, normal };
  };
};
