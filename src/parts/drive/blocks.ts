import * as T from "three";

import type { Ctx } from "../../core/types";
import type { Cell, Plan } from "../light/thin";

const SIZE = 0.25, NEAR = 11, HALF = 4096, BIG = 6;
const key = (x: number, y: number, z: number) => ((x + HALF) * 8192 + (z + HALF)) * 1024 + (y + 256);
type Piece = { mesh: T.Mesh; start: number; count: number; x: number; y: number; z: number; r: number };
type Room = { cells: Set<number>; pieces: Piece[]; done: Set<Piece>; job: Generator<void, void> | null };

export const makeBlocks = (ctx: Ctx, still: boolean) => {
  const open: Room = { cells: new Set(), pieces: [], done: new Set(), job: null }, rooms = new WeakMap<T.Object3D, Room>(), box = new T.Box3(), ball = new T.Sphere();
  const [a, b, c, u, v, n, p, d, side, up] = Array.from({ length: 10 }, () => new T.Vector3()), back = new T.Matrix4(), into = new T.Matrix4();
  let listed = false;
  const collect = (root: T.Object3D, room: Room, inside: boolean) => {
    const plans = (ctx.parts.light?.thin as { plans?: Map<T.BufferGeometry, Plan | null> } | undefined)?.plans, movers = new Set(inside ? [] : [ctx.parts.people?.group, ctx.parts.scooter?.group, ...Object.values(ctx.parts).filter((q) => q.moving).map((q) => q.group)]);
    back.copy(root.matrixWorld).invert();
    const walk = (o: T.Object3D) => {
      if (!inside && (o.userData.moves || movers.has(o))) return;
      const m = o as T.Mesh & { isBatchedMesh?: boolean; isInstancedMesh?: boolean; isSkinnedMesh?: boolean }, g = m.geometry;
      if (m.isMesh && !m.isBatchedMesh && !m.isInstancedMesh && !m.isSkinnedMesh && m.frustumCulled && ![m.material].flat().some((k) => k.transparent || !k.visible || !k.colorWrite || k.alphaTest || k.alphaToCoverage)) {
        const put = (start: number, count: number, x: number, y: number, z: number, r: number) => {
          p.set(x, y, z).applyMatrix4(m.matrixWorld);
          if (inside) p.applyMatrix4(back);
          room.pieces.push({ mesh: m, start, count, x: p.x, y: p.y, z: p.z, r: r * m.matrixWorld.getMaxScaleOnAxis() });
        };
        const plan = plans?.get(g);
        if (plan) plan.cells.forEach((q: Cell) => put(q.start, q.ends[BIG], q.x, q.y, q.z, q.r));
        else {
          if (!g.boundingSphere) g.computeBoundingSphere();
          const { center: k, radius } = g.boundingSphere ?? ball;
          const count = Math.min(g.drawRange.count, g.index?.count ?? g.attributes.position.count);
          if (radius < 60 && count < 90000) put(g.drawRange.start, count, k.x, k.y, k.z, radius);
        }
      }
      o.children.forEach(walk);
    };
    walk(root);
  };
  const seen = (o: T.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  function* fill(room: Room, piece: Piece, root: T.Object3D | null, limit: number): Generator<void, void> {
    const { mesh, start, count } = piece, g = mesh.geometry, at = g.attributes.position, ids = g.index;
    into.copy(mesh.matrixWorld);
    if (root) into.premultiply(back.copy(root.matrixWorld).invert());
    const m = into.clone();
    for (let i = start, k = 0; i + 2 < start + count; i += 3, k++) {
      const [i0, i1, i2] = ids ? [ids.getX(i), ids.getX(i + 1), ids.getX(i + 2)] : [i, i + 1, i + 2];
      a.fromBufferAttribute(at, i0).applyMatrix4(m); b.fromBufferAttribute(at, i1).applyMatrix4(m); c.fromBufferAttribute(at, i2).applyMatrix4(m);
      u.subVectors(b, a); v.subVectors(c, a); n.crossVectors(u, v);
      const area = n.length();
      if (area > 1e-5 && n.y / area < 0.8) {
        const nu = Math.min(limit, Math.ceil(u.length() / (SIZE * 0.8))), nv = Math.min(limit, Math.ceil(v.length() / (SIZE * 0.8)));
        for (let s = 0; s <= nu; s++) for (let t = 0; t <= nv; t++) {
          const f = s / Math.max(1, nu), h = t / Math.max(1, nv);
          if (f + h > 1.0001) break;
          room.cells.add(key(Math.floor((a.x + u.x * f + v.x * h) / SIZE), Math.floor((a.y + u.y * f + v.y * h) / SIZE), Math.floor((a.z + u.z * f + v.z * h) / SIZE)));
        }
      }
      if (k % 200 === 199) yield;
    }
  }
  const build = (room: Room, root: T.Object3D | null, x: number, y: number, z: number, near: number) => {
    const until = performance.now() + (still ? 400 : 1.2);
    while (performance.now() < until) {
      if (!room.job) {
        let best: Piece | null = null, far = near;
        for (const q of room.pieces) {
          if (room.done.has(q)) continue;
          const e = Math.hypot(q.x - x, q.y - y, q.z - z) - q.r;
          if (e < far && seen(q.mesh)) { far = e; best = q; }
        }
        if (!best) return;
        room.done.add(best);
        room.job = fill(room, best, root, 160);
      }
      if (room.job.next().done) room.job = null;
    }
  };
  const march = (room: Room, from: T.Vector3, way: T.Vector3, far: number) => {
    for (let t = 0.42; t < far; t += 0.11) if (room.cells.has(key(Math.floor((from.x + way.x * t) / SIZE), Math.floor((from.y + way.y * t) / SIZE), Math.floor((from.z + way.z * t) / SIZE)))) return t;
    return Infinity;
  };
  return {
    clear(from: T.Vector3, to: T.Vector3, frame: T.Object3D | null) {
      if (!listed && ctx.parts.light?.thin && (ctx.parts.light.thin as { done: number; total: number; settled?: boolean }).settled) { listed = true; collect(ctx.scene, open, false); }
      let room = open, root: T.Object3D | null = null;
      if (frame) {
        const found = rooms.get(frame);
        if (found) room = found; else { rooms.set(frame, (room = { cells: new Set(), pieces: [], done: new Set(), job: null })); collect(frame, room, true); }
        root = frame;
      }
      const test = (r: Room, base: T.Object3D | null) => {
        a.copy(from); b.copy(to);
        if (base) { back.copy(base.matrixWorld).invert(); a.applyMatrix4(back); b.applyMatrix4(back); }
        const origin = a.clone(), goal = b.clone();
        const long = origin.distanceTo(goal), k = long > 7 ? 0.5 : 0;
        build(r, base, origin.x + (goal.x - origin.x) * k, origin.y + (goal.y - origin.y) * k, origin.z + (goal.z - origin.z) * k, Math.max(NEAR, long * 0.6 + 2));
        const way = goal.sub(origin), whole = way.length();
        way.divideScalar(whole);
        side.set(-way.z, 0, way.x).normalize(); up.crossVectors(side, way);
        const hits = [[0, 0], [1, 0.4], [-1, 0.4], [0, 1], [0.6, -0.6]].map(([i, j]) => march(r, p.copy(origin).addScaledVector(side, i * 0.2).addScaledVector(up, j * 0.18), way, whole + 0.3)).sort((x, y) => x - y);
        return hits[1];
      };
      return Math.min(test(open, null), root ? test(room, root) : Infinity);
    },
    has: (x: number, y: number, z: number) => open.cells.has(key(Math.floor(x / SIZE), Math.floor(y / SIZE), Math.floor(z / SIZE))),
    get size() { return { cells: open.cells.size, pieces: open.pieces.length, done: open.done.size }; },
  };
};
