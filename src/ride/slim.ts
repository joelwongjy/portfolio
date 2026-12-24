import * as T from "three";

const spare = (t: T.BufferAttribute | T.InterleavedBufferAttribute): t is T.BufferAttribute => (t as T.BufferAttribute).array instanceof Float32Array && !(t as T.InstancedBufferAttribute).isInstancedBufferAttribute;
const half = (a: T.BufferAttribute) => {
  const n = a.itemSize === 3 ? 4 : a.itemSize, out = new Uint16Array(a.count * n).fill(0x3c00);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) out[i * n + k] = T.DataUtils.toHalfFloat(a.array[i * a.itemSize + k]);
  return new T.Float16BufferAttribute(out, n);
};
const small = (a: T.BufferAttribute) => {
  const out = new Int8Array(a.count * 4);
  for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.round(Math.max(-1, Math.min(1, a.array[i * 3 + k])) * 127);
  return new T.BufferAttribute(out, 4, true);
};

// Drops what the ride can never see or be shaded by, welds loose corners together and stores the rest in smaller numbers.
export const slim = (root: T.Object3D) => {
  const done = new Map<T.BufferGeometry, T.Mesh[]>(), at = new T.Vector3();
  root.updateMatrixWorld(true);
  root.traverse((o) => { const m = o as T.Mesh; if (m.isMesh && m.geometry?.attributes.position) done.set(m.geometry, [...(done.get(m.geometry) ?? []), m]); });
  for (const [g, users] of done) {
    if (g.userData.slim) continue;
    g.userData.slim = true;
    const m = users[0], shared = users.length > 1 || (m as T.InstancedMesh).isInstancedMesh || (m as T.BatchedMesh).isBatchedMesh;
    if ((m as T.BatchedMesh).isBatchedMesh || (g as T.InstancedBufferGeometry).isInstancedBufferGeometry || g.groups.length || g.drawRange.count !== Infinity || Object.values(g.attributes).some((a) => (a as T.InterleavedBufferAttribute).isInterleavedBufferAttribute)) continue;
    const p = g.attributes.position as T.BufferAttribute, old = g.index, corners = old ? old.count : p.count, wide: Record<string, T.BufferAttribute> = {};
    if (corners < 3 || (p as T.BufferAttribute).usage !== T.StaticDrawUsage) continue;
    const out = new Uint8Array(p.count), low = p.count > 0 ? shared : true;
    if (!low) for (let i = 0; i < p.count; i++) { at.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); out[i] = at.z > 9 ? 1 : at.z > -108 && Math.abs(at.x) > 26 ? 2 : 0; }
    for (const [n, a] of Object.entries(g.attributes)) wide[n] = !spare(a) || n === "position" || n === "uv" ? (a as T.BufferAttribute) : n === "normal" ? small(a) : a.itemSize <= 4 ? half(a) : a;
    const keys = Object.values(wide), words = keys.map((a) => { const b = a.array as Uint8Array; return b.BYTES_PER_ELEMENT * a.itemSize % 4 ? null : { v: new Uint32Array(b.buffer, b.byteOffset, b.byteLength >> 2), n: (b.BYTES_PER_ELEMENT * a.itemSize) >> 2 }; });
    if (words.some((w) => !w)) { if (!old) continue; }
    const ids: number[] = [], from: number[] = [];
    if (old) {
      const to = new Int32Array(p.count).fill(-1);
      for (let i = 0; i + 2 < corners; i += 3) { const a = old.getX(i), b = old.getX(i + 1), c = old.getX(i + 2); if (out[a] && out[a] === out[b] && out[a] === out[c]) continue; for (const v of [a, b, c]) { if (to[v] < 0) { to[v] = from.length; from.push(v); } ids.push(to[v]); } }
    } else {
      let bits = 4;
      while (1 << bits < corners * 2) bits++;
      const mask = (1 << bits) - 1, table = new Int32Array(1 << bits).fill(-1);
      const find = (i: number) => {
        let h = 0x811c9dc5;
        for (const w of words) for (let k = 0; k < w!.n; k++) { h = Math.imul(h ^ w!.v[i * w!.n + k], 0x5bd1e995); h ^= h >>> 15; }
        for (h &= mask; ; h = (h + 1) & mask) {
          const j = table[h];
          if (j < 0) { table[h] = from.length; from.push(i); return from.length - 1; }
          const q = from[j];
          if (words.every((w) => { for (let k = 0; k < w!.n; k++) if (w!.v[i * w!.n + k] !== w!.v[q * w!.n + k]) return false; return true; })) return j;
        }
      };
      for (let i = 0; i + 2 < corners; i += 3) { if (out[i] && out[i] === out[i + 1] && out[i] === out[i + 2]) continue; for (let k = 0; k < 3; k++) ids.push(find(i + k)); }
    }
    for (const [n, a] of Object.entries(wide)) {
      const s = a.itemSize, src = a.array as Float32Array, dst = new (src.constructor as Float32ArrayConstructor)(from.length * s);
      for (let i = 0; i < from.length; i++) for (let k = 0; k < s; k++) dst[i * s + k] = src[from[i] * s + k];
      const b = (a as unknown as { isFloat16BufferAttribute?: boolean }).isFloat16BufferAttribute ? new T.Float16BufferAttribute(dst as unknown as Uint16Array, s) : new T.BufferAttribute(dst, s, a.normalized);
      b.gpuType = a.gpuType;
      g.setAttribute(n, b);
    }
    g.setIndex(from.length > 65535 ? new T.Uint32BufferAttribute(ids, 1) : new T.Uint16BufferAttribute(ids, 1));
    if (!ids.length) for (const u of users) u.visible = false;
    else { g.computeBoundingBox(); g.computeBoundingSphere(); }
  }
};
// As soon as a shape is on the graphics card the page's own copy is only weight.
export const shed = (root: T.Object3D) => root.traverse((o) => {
  const m = o as T.Mesh, g = m.geometry;
  if (!m.isMesh || (m as T.BatchedMesh).isBatchedMesh || !g?.boundingSphere) return;
  for (let q: T.Object3D | null = m; q; q = q.parent) if (q.userData.moves) return;
  for (const a of [...Object.values(g.attributes), g.index]) if (a && (a as T.BufferAttribute).array && a.count > 2000 && !(a as T.InstancedBufferAttribute).isInstancedBufferAttribute && (a as T.BufferAttribute).usage === T.StaticDrawUsage) (a as T.BufferAttribute).onUpload(function (this: T.BufferAttribute) { this.array = new (this.array.constructor as Uint8ArrayConstructor)(0); });
});
