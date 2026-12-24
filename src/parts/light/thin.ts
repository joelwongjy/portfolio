import * as T from "three";

export type Cell = { x: number; y: number; z: number; r: number; start: number; ends: number[] };
export type Plan = { cells: Cell[]; wide: number };

const CELL = 14, STEPS = 14, LEAST = 0.004, GROW = 1.6, FEWEST = 1500;
const step = (size: number) => Math.min(STEPS - 1, Math.max(0, Math.ceil(Math.log(size / LEAST) / Math.log(GROW))));

function* plan(g: T.BufferGeometry): Generator<void, Plan | null> {
  const index = g.index!, ids = index.array as Uint16Array | Uint32Array, p = g.attributes.position, n = p.count, tris = Math.floor(ids.length / 3);
  let bits = 1;
  while (1 << bits < n * 2) bits++;
  const mask = (1 << bits) - 1, table = new Int32Array(1 << bits).fill(-1), root = new Int32Array(n), px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (px[i] = p.getX(i)), y = (py[i] = p.getY(i)), z = (pz[i] = p.getZ(i));
    let h = (Math.imul(Math.round(x * 4096), 73856093) ^ Math.imul(Math.round(y * 4096), 19349663) ^ Math.imul(Math.round(z * 4096), 83492791)) & mask;
    for (;;) {
      const j = table[h];
      if (j < 0) { table[h] = i; root[i] = i; break; }
      if (px[j] === x && py[j] === y && pz[j] === z) { root[i] = j; break; }
      h = (h + 1) & mask;
    }
    if (i % 12000 === 11999) yield;
  }
  const find = (i: number) => { while (root[i] !== i) { root[i] = root[root[i]]; i = root[i]; } return i; };
  for (let t = 0; t < tris; t++) {
    const a = find(ids[t * 3]), b = find(ids[t * 3 + 1]), c = find(ids[t * 3 + 2]), low = Math.min(a, b, c);
    root[a] = root[b] = root[c] = low;
    if (t % 12000 === 11999) yield;
  }
  yield;
  const slot = new Int32Array(n).fill(-1), of = new Int32Array(tris), box: number[] = [];
  let parts = 0;
  for (let t = 0; t < tris; t++) {
    const r = find(ids[t * 3]);
    if (slot[r] < 0) { slot[r] = parts++; box.push(Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity); }
    const k = (of[t] = slot[r]) * 6;
    for (let e = 0; e < 3; e++) {
      const v = ids[t * 3 + e];
      if (px[v] < box[k]) box[k] = px[v];
      if (py[v] < box[k + 1]) box[k + 1] = py[v];
      if (pz[v] < box[k + 2]) box[k + 2] = pz[v];
      if (px[v] > box[k + 3]) box[k + 3] = px[v];
      if (py[v] > box[k + 4]) box[k + 4] = py[v];
      if (pz[v] > box[k + 5]) box[k + 5] = pz[v];
    }
    if (t % 12000 === 11999) yield;
  }
  const names = new Map<string, number>(), cell = new Int32Array(parts), rank = new Uint8Array(parts), bounds: number[][] = [];
  for (let k = 0; k < parts; k++) {
    const [x0, y0, z0, x1, y1, z1] = box.slice(k * 6, k * 6 + 6), [, mid, top] = [x1 - x0, y1 - y0, z1 - z0].sort((a, b) => a - b);
    const name = `${Math.floor((x0 + x1) / 2 / CELL)},${Math.floor((z0 + z1) / 2 / CELL)}`;
    let c = names.get(name);
    if (c === undefined) { names.set(name, (c = bounds.length)); bounds.push([x0, y0, z0, x1, y1, z1]); }
    const b = bounds[(cell[k] = c)];
    b[0] = Math.min(b[0], x0); b[1] = Math.min(b[1], y0); b[2] = Math.min(b[2], z0); b[3] = Math.max(b[3], x1); b[4] = Math.max(b[4], y1); b[5] = Math.max(b[5], z1);
    rank[k] = STEPS - 1 - step(Math.sqrt(mid * top));
  }
  yield;
  const room = new Int32Array(bounds.length * STEPS + 1);
  for (let t = 0; t < tris; t++) room[cell[of[t]] * STEPS + rank[of[t]] + 1] += 3;
  for (let i = 1; i < room.length; i++) room[i] += room[i - 1];
  const from = room.slice(), sorted = ids.slice();
  for (let t = 0; t < tris; t++) {
    const k = cell[of[t]] * STEPS + rank[of[t]], o = from[k];
    sorted[o] = ids[t * 3]; sorted[o + 1] = ids[t * 3 + 1]; sorted[o + 2] = ids[t * 3 + 2];
    from[k] = o + 3;
  }
  ids.set(sorted);
  index.needsUpdate = true;
  return {
    wide: ids.BYTES_PER_ELEMENT,
    cells: bounds.map(([x0, y0, z0, x1, y1, z1], c) => ({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, r: Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2, start: room[c * STEPS], ends: Array.from({ length: STEPS }, (_, k) => room[c * STEPS + k + 1] - room[c * STEPS]) })),
  };
}

export const thinner = (renderer: T.WebGLRenderer) => {
  const gl = renderer.getContext() as WebGL2RenderingContext, multi = gl.getExtension("WEBGL_multi_draw"), draw = gl.drawElements.bind(gl), plans = new Map<T.BufferGeometry, Plan | null>(), dressed = new WeakSet<T.Mesh>();
  const counts = new Int32Array(4096), starts = new Int32Array(4096), sphere = new T.Sphere(), frustum = new T.Frustum(), whole = new T.Matrix4(), eye = new T.Vector3();
  const state = { on: true, least: 0.9, done: 0, total: 0, settled: false, plans };
  let live = -1;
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
  const dress = (mesh: T.Mesh, p: Plan) => {
    dressed.add(mesh);
    mesh.onBeforeRender = (_, __, camera) => {
      live = -1;
      if (!state.on) return;
      const target = renderer.getRenderTarget(), scale = mesh.matrixWorld.getMaxScaleOnAxis(), f = (camera.projectionMatrix.elements[5] * (target?.height ?? gl.drawingBufferHeight)) / 2;
      frustum.setFromProjectionMatrix(whole.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      eye.setFromMatrixPosition(camera.matrixWorld);
      let n = 0;
      for (const c of p.cells) {
        sphere.center.set(c.x, c.y, c.z).applyMatrix4(mesh.matrixWorld);
        sphere.radius = c.r * scale;
        if (!frustum.intersectsSphere(sphere)) continue;
        const near = Math.max(0.01, sphere.center.distanceTo(eye) - sphere.radius), size = (state.least * near) / f / scale, k = size <= LEAST ? STEPS - 1 : STEPS - 1 - Math.floor(Math.log(size / LEAST) / Math.log(GROW)), count = c.ends[Math.max(0, k)];
        if (!count || n === 4096) continue;
        counts[n] = count;
        starts[n++] = c.start * p.wide;
      }
      live = n;
    };
    mesh.onAfterRender = () => { live = -1; };
  };
  function* sort(scene: T.Scene): Generator<void, void> {
    const list: T.Mesh[] = [], users = new Map<T.BufferGeometry, number>();
    scene.traverse((o) => {
      const m = o as T.Mesh, g = m.geometry;
      if (!m.isMesh || !g?.index || dressed.has(m)) return;
      users.set(g, (users.get(g) ?? 0) + 1);
      const mat = m.material as T.Material;
      if ((m as T.InstancedMesh).isInstancedMesh || (m as T.SkinnedMesh).isSkinnedMesh || Array.isArray(mat) || mat.transparent || !m.frustumCulled || g.groups.length || g.index.count < FEWEST * 3 || g.drawRange.start || g.drawRange.count !== Infinity) return;
      if (["onBeforeRender", "onAfterRender", "onBeforeShadow"].some((k) => Object.hasOwn(m, k)) || (g.index as T.BufferAttribute).usage !== T.StaticDrawUsage || (g.attributes.position as T.InterleavedBufferAttribute).isInterleavedBufferAttribute) return;
      for (let q: T.Object3D | null = m; q; q = q.parent) if (q.userData.moves) return;
      list.push(m);
    });
    list.sort((a, b) => b.geometry.index!.count - a.geometry.index!.count);
    state.done = 0;
    state.total = list.length;
    state.settled = false;
    for (const m of list) {
      let p = plans.get(m.geometry);
      if (p === undefined) plans.set(m.geometry, (p = yield* plan(m.geometry)));
      if (p) dress(m, p);
      state.done++;
      yield;
    }
    state.settled = true;
  }
  return { state, sort };
};
