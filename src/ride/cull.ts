import * as T from "three";

// What the route never shows is thrown away, and small things wait until the camera is near enough to see them.
// make/seen.mjs looks at the street from everywhere the ride can go and writes one number for every triangle: 0 never seen, else how far away it still counts.
export const REACH = [0, 9, 16, 28, 48, 85, 1e9];
const DEEP = 5, SIDE = 9, STEPS = REACH.length - 1;
export type Still = { key: string; mesh: T.Mesh; tris: number };

/** Every mesh that stands still and is drawn from one index, in an order that never changes. */
export const stills = (roots: [string, T.Object3D][]): Still[] => {
  const out: Still[] = [], users = new Map<T.BufferGeometry, number>();
  for (const [, root] of roots) root.traverse((o) => { const g = (o as T.Mesh).geometry; if (g) users.set(g, (users.get(g) ?? 0) + 1); });
  for (const [name, root] of roots) {
    root.updateMatrixWorld(true);
    let n = 0;
    root.traverse((o) => {
      const m = o as T.Mesh, g = m.geometry;
      if (!m.isMesh) return;
      const key = `${name}${n++}`;
      if (!g.index || !m.visible || (m as T.InstancedMesh).isInstancedMesh || (m as T.BatchedMesh).isBatchedMesh || Array.isArray(m.material) || g.groups.length || g.drawRange.count !== Infinity || users.get(g) !== 1) return;
      if (Object.hasOwn(m, "onBeforeRender") || g.index.usage !== T.StaticDrawUsage || (g.attributes.position as T.BufferAttribute).usage !== T.StaticDrawUsage || g.index.count < 120) return;
      if (Object.values(g.attributes).some((a) => (a as T.InterleavedBufferAttribute).isInterleavedBufferAttribute)) return;
      for (let q: T.Object3D | null = m; q; q = q.parent) if (q.userData.moves) return;
      out.push({ key: `${key}:${g.index.count / 3}`, mesh: m, tris: g.index.count / 3 });
    });
  }
  return out;
};

type Cell = { x: number; y: number; z: number; r: number; start: number; ends: Int32Array };
const at = new T.Vector3();

export const culler = (renderer: T.WebGLRenderer) => {
  const gl = renderer.getContext() as WebGL2RenderingContext, multi = gl.getExtension("WEBGL_multi_draw"), draw = gl.drawElements.bind(gl), counts = new Int32Array(1024), starts = new Int32Array(1024);
  const sphere = new T.Sphere(), frustum = new T.Frustum(), whole = new T.Matrix4(), eye = new T.Vector3(), state = { on: true, kept: 0, of: 0, drawn: 0, list: [] as T.Mesh[] };
  let live = -1, seen: T.Camera | null = null;
  gl.drawElements = (mode, count, type, offset) => {
    if (live < 0) return draw(mode, count, type, offset);
    const n = live;
    live = -1;
    let kept = 0;
    for (let i = 0; i < n; i++) kept += counts[i];
    renderer.info.render.triangles -= (count - kept) / 3;
    if (!n) return;
    if (multi) multi.multiDrawElementsWEBGL(mode, counts, 0, type, starts, 0, n);
    else for (let i = 0; i < n; i++) draw(mode, counts[i], type, starts[i]);
  };
  const look = (camera: T.Camera) => { seen = camera; frustum.setFromProjectionMatrix(whole.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); eye.setFromMatrixPosition(camera.matrixWorld); };
  /** Rebuilds one mesh from what is worth drawing, in blocks along the street, the farthest-seen first in each. */
  const cut = (m: T.Mesh, code: Uint8Array) => {
    const g = m.geometry, ids = g.index!.array, tris = code.length, p = g.attributes.position as T.BufferAttribute, names = new Map<number, number>(), cell = new Int16Array(tris), box: number[][] = [], w = [0, 1, 2].map(() => new T.Vector3());
    let left = 0;
    for (let t = 0; t < tris; t++) {
      if (!code[t]) continue;
      left++;
      let x = 0, z = 0;
      for (let e = 0; e < 3; e++) { w[e].fromBufferAttribute(p, ids[t * 3 + e]).applyMatrix4(m.matrixWorld); x += w[e].x / 3; z += w[e].z / 3; }
      const name = Math.round(Math.max(-60, Math.min(12, z / DEEP))) * 64 + Math.round(Math.max(-12, Math.min(12, x / SIDE)));
      let c = names.get(name);
      if (c === undefined) { names.set(name, (c = box.length)); box.push([1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); }
      cell[t] = c;
      const b = box[c];
      for (const v of w) { b[0] = Math.min(b[0], v.x); b[1] = Math.min(b[1], v.y); b[2] = Math.min(b[2], v.z); b[3] = Math.max(b[3], v.x); b[4] = Math.max(b[4], v.y); b[5] = Math.max(b[5], v.z); }
    }
    state.of += tris; state.kept += left;
    if (!left) { m.visible = false; return; }
    const room = new Int32Array(box.length * STEPS + 1);
    for (let t = 0; t < tris; t++) if (code[t]) room[cell[t] * STEPS + STEPS - code[t] + 1] += 3;
    for (let i = 1; i < room.length; i++) room[i] += room[i - 1];
    const from = room.slice(), order = new Uint32Array(left * 3), to = new Int32Array(p.count).fill(-1), back: number[] = [];
    for (let t = 0; t < tris; t++) { if (!code[t]) continue; const k = cell[t] * STEPS + STEPS - code[t], o = from[k]; from[k] = o + 3; for (let e = 0; e < 3; e++) order[o + e] = ids[t * 3 + e]; }
    // corners are renumbered in drawing order, which the card's own cache likes best
    for (let i = 0; i < order.length; i++) { const v = order[i]; if (to[v] < 0) { to[v] = back.length; back.push(v); } order[i] = to[v]; }
    for (const [n, a] of Object.entries(g.attributes) as [string, T.BufferAttribute][]) {
      const s = a.itemSize, src = a.array as Float32Array, dst = new (src.constructor as Float32ArrayConstructor)(back.length * s);
      for (let i = 0; i < back.length; i++) for (let k = 0; k < s; k++) dst[i * s + k] = src[back[i] * s + k];
      const b = (a as unknown as { isFloat16BufferAttribute?: boolean }).isFloat16BufferAttribute ? new T.Float16BufferAttribute(dst as unknown as Uint16Array, s) : new T.BufferAttribute(dst, s, a.normalized);
      b.gpuType = a.gpuType;
      g.setAttribute(n, b);
    }
    const small = back.length < 65536, wide = small ? 2 : 4;
    g.setIndex(new T.BufferAttribute(small ? Uint16Array.from(order) : order, 1));
    g.computeBoundingBox(); g.computeBoundingSphere();
    const cells: Cell[] = box.map(([x0, y0, z0, x1, y1, z1], c) => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2, start: room[c * STEPS] * wide, ends: Int32Array.from({ length: STEPS }, (_, k) => room[c * STEPS + k + 1] - room[c * STEPS]) }));
    state.list.push(m);
    m.onBeforeRender = (_, __, camera) => {
      live = -1;
      if (!state.on) return;
      if (seen !== camera) look(camera);
      let n = 0;
      for (const c of cells) {
        sphere.center.set(c.x, c.y, c.z); sphere.radius = c.r;
        if (!frustum.intersectsSphere(sphere)) continue;
        const near = at.set(c.x, c.y, c.z).distanceTo(eye) - c.r;
        let k = 0;
        while (k < STEPS - 1 && near < REACH[STEPS - k - 1]) k++;
        const count = c.ends[k];
        if (!count) continue;
        // blocks that follow one another go out as one
        if (n && starts[n - 1] + counts[n - 1] * wide === c.start) counts[n - 1] += count;
        else if (n < 1024) { counts[n] = count; starts[n++] = c.start; }
      }
      live = n;
    };
    m.onAfterRender = () => { live = -1; };
  };
  return {
    state,
    fresh() { seen = null; },
    /** `codes` is what make/seen.mjs wrote. A mesh it does not know, or knows with another number of triangles, is left whole. */
    run(list: Still[], codes: Map<string, Uint8Array>) { const lost: string[] = []; for (const s of list) { const c = codes.get(s.key); // a missing scrap of ground is a hole, however far away: what is seen of the road is always drawn
      if (c) { if (/^(road|street)/.test(s.key)) for (let i = 0; i < c.length; i++) if (c[i]) c[i] = STEPS; cut(s.mesh, c); } else lost.push(s.key); } return lost; },
  };
};

export const readSeen = (raw: ArrayBuffer) => {
  const bytes = new Uint8Array(raw), size = new DataView(raw).getUint32(0, true), out = new Map<string, Uint8Array>();
  let from = 4 + size;
  // two triangles to a byte
  for (const [key, n] of JSON.parse(new TextDecoder().decode(bytes.subarray(4, from))) as [string, number][]) { const c = new Uint8Array(n); for (let i = 0; i < n; i++) c[i] = (bytes[from + (i >> 1)] >> ((i & 1) * 4)) & 15; out.set(key, c); from += (n + 1) >> 1; }
  return out;
};
