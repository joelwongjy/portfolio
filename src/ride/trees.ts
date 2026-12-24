import * as T from "three";

// The street trees: full leaf near the rider, a third as many larger leaves further off, and nothing at all once they are behind.
export const trees = (root: T.Object3D, near: number) => {
  const groves: { full: T.InstancedMesh; thin: T.InstancedMesh | null; at: T.Matrix4[]; hue: T.Color[]; was: string }[] = [], spot = new T.Vector3();
  const meshes: T.InstancedMesh[] = [];
  root.traverse((o) => { if (o.userData.grove) meshes.push(o as T.InstancedMesh); });
  for (const full of meshes) {
    const at = Array.from({ length: full.count }, (_, i) => { const m = new T.Matrix4(); full.getMatrixAt(i, m); return m; }), hue = Array.from({ length: full.count }, (_, i) => { const c = new T.Color("#fff"); if (full.instanceColor) full.getColorAt(i, c); return c; });
    let thin: T.InstancedMesh | null = null;
    if (full.userData.grove === "leaves") {
      const g = full.geometry, ids = g.index!, out = new T.BufferGeometry(), cards = Math.floor(ids.count / 6), take = Math.ceil(cards / 3), list = new Uint32Array(take * 6), pick: number[] = [], to = new Map<number, number>();
      for (let k = 0; k < take; k++) for (let i = 0; i < 6; i++) { const v = ids.getX(k * 18 + i); let n = to.get(v); if (n === undefined) { to.set(v, (n = pick.length)); pick.push(v); } list[k * 6 + i] = n; }
      for (const [name, a] of Object.entries(g.attributes) as [string, T.BufferAttribute][]) {
        const s = a.itemSize, raw = new (a.array.constructor as Float32ArrayConstructor)(pick.length * s);
        pick.forEach((v, i) => { for (let c = 0; c < s; c++) raw[i * s + c] = a.array[v * s + c]; });
        out.setAttribute(name, (a as unknown as { isFloat16BufferAttribute?: boolean }).isFloat16BufferAttribute ? new T.Float16BufferAttribute(raw as unknown as Uint16Array, s) : new T.BufferAttribute(raw, s, a.normalized));
      }
      const q = out.attributes.position as T.BufferAttribute, mid = new T.Vector3(), one = new T.Vector3();
      for (let k = 0; k < take; k++) { const own = [...new Set(list.subarray(k * 6, k * 6 + 6))]; mid.set(0, 0, 0); for (const i of own) mid.add(one.fromBufferAttribute(q, i)); mid.divideScalar(own.length); for (const i of own) { one.fromBufferAttribute(q, i).sub(mid).multiplyScalar(1.62).add(mid); q.setXYZ(i, one.x, one.y, one.z); } }
      out.setIndex(new T.BufferAttribute(list, 1));
      out.boundingSphere = g.boundingSphere?.clone() ?? null;
      thin = new T.InstancedMesh(out, full.material, full.count);
      thin.instanceColor = full.instanceColor ? new T.InstancedBufferAttribute(new Float32Array(full.count * 3), 3) : null;
      thin.receiveShadow = true; thin.castShadow = false; thin.frustumCulled = false; thin.count = 0;
      full.parent!.add(thin);
    }
    full.frustumCulled = false;
    groves.push({ full, thin, at, hue, was: "" });
  }
  return (camera: T.Camera) => {
    const { x, z } = camera.position, back = new T.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    for (const g of groves) {
      const plan = g.at.map((m) => { spot.setFromMatrixPosition(m); const dx = spot.x - x, dz = spot.z - z, d = Math.hypot(dx, dz); return dx * back.x + dz * back.z < -3.4 ? 0 : g.thin && d > near ? 2 : 1; }), sign = plan.join("");
      if (sign === g.was) continue;
      g.was = sign;
      for (const [mesh, want] of [[g.full, 1], [g.thin, 2]] as const) {
        if (!mesh) continue;
        let n = 0;
        plan.forEach((k, i) => { if (k === want) { mesh.setMatrixAt(n, g.at[i]); if (mesh.instanceColor) mesh.setColorAt(n, g.hue[i]); n++; } });
        mesh.count = n; mesh.visible = n > 0;
        mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }
  };
};
