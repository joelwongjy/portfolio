import * as T from "three";

import type { Ctx } from "../../core/types";
import { flick, way, gaze } from "../../core/way";
import { THICK } from "../beds/screen";
import { makeBlocks } from "./blocks";

const FAR = 7;
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
export type Aim = { pivot: T.Vector3; far: number; side: number; want: number; follow: number; low: number; rush: number; fov: number; frame: T.Object3D | null; lead?: number; turn?: number; drift?: number; rail?: (x: number, z: number, tx: number, tz: number) => number; hand?: { v: number; yaw: number; rough: number; jolt: number } };

// slow noise with no beat to it, -1 to 1
const wob = (t: number, seed: number, f: number) => {
  const x = t * f + seed * 17.13, i = Math.floor(x), u = x - i, k = u * u * u * (u * (u * 6 - 15) + 10), at = (n: number) => { const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
  return at(i) + (at(i + 1) - at(i)) * k;
};
const span = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Somebody follows with the camera in their hand: weights on springs, pushed by what the scooter does.
const makeHand = () => {
  const p = { gap: 0, x: 0, z: 0, nod: 0, yaw: 0, tip: 0 }, v = { gap: 0, x: 0, z: 0, nod: 0, yaw: 0, tip: 0 };
  let was = 0, gone = 0, step = 0, jolt = 0;
  type Key = keyof typeof p;
  const swing = (k: Key, push: number, f: number, z: number, dt: number) => {
    const w = 2 * Math.PI * f;
    v[k] += (push - w * w * p[k] - 2 * z * w * v[k]) * dt;
    p[k] += v[k] * dt;
  };
  return {
    p,
    still() { for (const k of Object.keys(p) as Key[]) p[k] = v[k] = 0; was = 0; },
    move(all: number, h: NonNullable<Aim["hand"]>) {
      const fast = span(1, 8, Math.abs(h.v)), acc = all > 0 ? (h.v - was) / all : 0;
      was = h.v;
      gone += Math.abs(h.v) * all;
      // the paving comes through: a small knock every couple of metres, a harder one now and then
      const i = Math.floor(gone / 2.3);
      if (i !== step) {
        step = i;
        const a = Math.sin(i * 91.7) * 43758.5453, r = a - Math.floor(a), b = Math.sin(i * 47.3) * 24634.633, e = b - Math.floor(b), j = h.rough * fast * (r > 0.86 ? 1 : 0.42 * r);
        v.nod += 0.11 * j; v.z -= 0.1 * j; v.tip += 0.13 * j * (e - 0.5); v.yaw += 0.06 * j * (e - 0.5);
      }
      if (h.jolt > jolt + 0.05) { v.nod -= 0.5 * h.jolt; v.z -= 0.35 * h.jolt; v.tip += 0.45 * h.jolt * Math.sign(Math.sin(gone * 7.3 + 1)); }
      jolt = h.jolt;
      for (let left = Math.min(0.1, all); left > 1e-5; left -= 1 / 120) {
        const dt = Math.min(left, 1 / 120);
        swing("gap", 1.5 * Math.tanh(acc / 3.2), 0.27, 0.62, dt);   // left behind for a moment, then caught up with
        swing("x", -9 * h.yaw * fast, 1.1, 0.42, dt); swing("yaw", 0, 1.7, 0.3, dt); swing("tip", 0, 1.5, 0.32, dt); swing("nod", 0, 4.6, 0.26, dt); swing("z", 0, 3.4, 0.32, dt);
      }
      return fast;
    },
  };
};

// What the grid of walls (blocks.ts) leaves out because it is drawn many times over: trunks and lamp posts as solid cells, crowns as leafy ones. Filled a little each frame, only round about.
const FIRM = 0.25, LEAF = 0.6, AROUND = 13, PLENTY = 700_000;
const cellOf = (x: number, y: number, z: number, size: number) => ((Math.floor(x / size) + 4096) * 8192 + (Math.floor(z / size) + 4096)) * 512 + Math.floor(y / size) + 64;
type Stem = { g: T.BufferGeometry; at: T.Matrix4; start: number; count: number; x: number; y: number; z: number; r: number; leafy: boolean; done: boolean; card?: number; bush?: boolean; root: T.Object3D };
const makeTrees = (ctx: Ctx, still: boolean) => {
  let firm = new Set<number>(), leaf = new Map<number, number>(), firmer = new Set<number>(), leafier = new Map<number, number>();   // the last two: the lot before, kept when it starts afresh
  const list: Stem[] = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), ball = new T.Sphere(), box = new T.Box3(), up = new T.Vector3(), one = new T.Matrix4();
  let listed = false, job: Generator<void, void> | null = null;
  const collect = () => {
    const off = new Set([ctx.parts.people, ctx.parts.scooter, ctx.parts.guest, ctx.parts.havoc, ctx.parts.loose, ...Object.values(ctx.parts).filter((q) => q.moving)].map((q) => q?.group));
    // of what stands in for things far away only the woven trees count: they are the same ones near by
    const walk = (o: T.Object3D, far = false) => {
      if (o.userData.moves || off.has(o)) return;
      far ||= o.name === "far";
      for (const q of o.children) walk(q, far);
      const m = o as T.InstancedMesh & T.BatchedMesh, g = m.geometry, mat = m.material as T.Material;
      if (!m.isMesh || Array.isArray(mat) || !g?.attributes.position || (far && !(m.isBatchedMesh && g.attributes.root))) return;
      const cards = g.attributes.spot as T.BufferAttribute | undefined;
      // a hedge bush (cell 7 of beds/screen.ts) is as broad as its picture and stands on the ground; the rest are a crown on a stem
      const cell = mat && !Array.isArray(mat) && mat.customProgramCacheKey?.() === "beds-screen" ? g.attributes.look : null;
      if (cards?.itemSize === 4) { for (let i = 0; i < cards.count; i++) list.push({ g, at: one, start: 0, count: 0, x: cards.getX(i), y: cards.getY(i), z: cards.getZ(i), r: cards.getW(i) * 0.5, card: cards.getW(i), bush: cell?.getX(i) === THICK, leafy: true, done: false, root: m }); return; }
      if (mat.transparent || !mat.colorWrite) return;
      const add = (at: T.Matrix4, start: number, count: number) => {
        ball.applyMatrix4(at);
        if (count < 180000 && ball.radius > 0.6 && ball.radius < 25) list.push({ g, at, start, count, x: ball.center.x, y: ball.center.y, z: ball.center.z, r: ball.radius, leafy: mat.alphaTest > 0 || mat.alphaToCoverage, done: false, root: m });
      };
      if (m.isBatchedMesh) for (let i = 0; i < m.instanceCount; i++) {
        const at = m.getMatrixAt(i, new T.Matrix4()).premultiply(m.matrixWorld), id = m.getGeometryIdAt(i), part = m.getGeometryRangeAt(id)!;
        // a bed's flowers never stand in the way
        if (!g.attributes.root || m.getBoundingBoxAt(id, box)!.getSize(up).y * at.getMaxScaleOnAxis() < 1.7) continue;
        m.getBoundingSphereAt(id, ball); add(at, part.start, part.count);
      } else if (m.isInstancedMesh && m.count <= 200 && m.instanceMatrix.usage === T.StaticDrawUsage) for (let i = 0; i < m.count; i++) {
        const at = new T.Matrix4(); m.getMatrixAt(i, at); at.premultiply(m.matrixWorld);
        g.computeBoundingSphere(); ball.copy(g.boundingSphere!); add(at, 0, g.index?.count ?? g.attributes.position.count);
      }
    };
    walk(ctx.scene);
  };
  function* fill(q: Stem): Generator<void, void> {
    const grow = (x: number, y: number, z: number) => { const k = cellOf(x, y, z, LEAF); leaf.set(k, (leaf.get(k) ?? 0) + 1); };
    if (q.card) { // a picture of a tree: an egg of leaves on a stem
      const w = q.card * (q.bush ? 0.48 : 0.3), tall = q.card * (q.bush ? 0.71 : 1), [mid, half] = q.bush ? [0.42, 0.6] : [0.5, 0.52]; let n = 0;
      for (let y = q.bush ? 0.1 : 0.12 * q.card; y < tall; y += LEAF) { const r = w * Math.sqrt(Math.max(0, 1 - ((y / tall - mid) / half) ** 2)); for (let i = -r; i <= r; i += LEAF) for (let j = -r; j <= r; j += LEAF) if (i * i + j * j <= r * r) { const k = cellOf(q.x + i, q.y + y, q.z + j, LEAF); leaf.set(k, q.bush ? 99 : 9); if (++n % 300 === 0) yield; } }
      return;
    }
    const p = q.g.attributes.position, uv = q.g.attributes.uv, ids = q.g.index, end = q.start + q.count, wood = Boolean(q.g.attributes.root);
    let n = 0;
    for (let i = q.start; i + 2 < end; ) {
      const i0 = ids ? ids.getX(i) : i, u = wood ? uv.getX(i0) : 0, leaves = wood ? u < 2 : q.leafy, i1 = ids ? ids.getX(i + 1) : i + 1, i2 = ids ? ids.getX(i + 2) : i + 2;
      a.fromBufferAttribute(p, i0).applyMatrix4(q.at); 
      if (leaves) { b.fromBufferAttribute(p, i2).applyMatrix4(q.at); grow((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); i += 6; }
      else {
        b.fromBufferAttribute(p, i1).applyMatrix4(q.at).sub(a); c.fromBufferAttribute(p, i2).applyMatrix4(q.at).sub(a);
        const area = up.crossVectors(b, c).length(), m = Math.min(60, Math.ceil(b.length() / (FIRM * 0.8))), k = Math.min(60, Math.ceil(c.length() / (FIRM * 0.8)));
        // twigs thinner than a couple of fingers are left to the leaves
        if (area > 0.0016) for (let s = 0; s <= m; s++) for (let t = 0; t <= k; t++) { const f = s / Math.max(1, m), h = t / Math.max(1, k); if (f + h > 1.001) break; firm.add(cellOf(a.x + b.x * f + c.x * h, a.y + b.y * f + c.y * h, a.z + b.z * f + c.z * h, FIRM)); }
        i += 3;
      }
      if (++n % 300 === 0) yield;
    }
  }
  const seen = (o: T.Object3D | null) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  return {
    firm: (x: number, y: number, z: number) => { const k = cellOf(x, y, z, FIRM); return firm.has(k) || firmer.has(k); },
    leaf: (x: number, y: number, z: number) => { const k = cellOf(x, y, z, LEAF); return (leaf.get(k) ?? 0) > 2 || (leafier.get(k) ?? 0) > 2; },
    bush: (x: number, y: number, z: number) => { const k = cellOf(x, y, z, LEAF); return (leaf.get(k) ?? 0) >= 99 || (leafier.get(k) ?? 0) >= 99; },
    get size() { return { firm: firm.size, leaf: leaf.size, list: list.length, done: list.filter((q) => q.done).length }; },
    grow(x: number, y: number, z: number, far: number) {
      if (!listed) { if (!(ctx.parts.light?.thin as { settled?: boolean } | undefined)?.settled) return; listed = true; collect(); }
      const until = performance.now() + (still ? 300 : 0.8);
      while (performance.now() < until) {
        if (!job) {
          let best: Stem | null = null, least = Math.max(AROUND, far);
          for (const q of list) { if (q.done) continue; const d = Math.hypot(q.x - x, q.y - y, q.z - z) - q.r; if (d < least && (q.card || seen(q.root))) { least = d; best = q; } }
          if (!best) return;
          if (firm.size + leaf.size > PLENTY) { firmer = firm; leafier = leaf; firm = new Set(); leaf = new Map(); for (const q of list) q.done = false; }
          best.done = true; job = fill(best);
        }
        if (job.next().done) job = null;
      }
    },
  };
};

// Ways round: how far it may swing to either side of straight behind, up over the top, or down under an awning when it is looking steeply down. Straight behind costs nothing; right out to the side is only for a back against a wall or a shop window, where every other way ends in the rider's neck.
const TURNS = [0, 0.22, -0.22, 0.45, -0.45, 0.75, -0.75, 1.1, -1.1, 1.5, -1.5, 1.9, -1.9], LIFTS = [0, 0.24, 0.52, 0.85, -0.35, -0.7];
const WAYS = LIFTS.flatMap((b) => TURNS.map((a) => ({ a, b, cost: 0, fine: 0 })));

export const makeLens = (ctx: Ctx, still: boolean) => {
  const blocks = makeBlocks(ctx, still), trees = makeTrees(ctx, still);
  const s = { w: 1, yaw: 0, pitch: 0, far: 3, clear: FAR, rail: 9, fresh: true, rush: 0, round: 0, over: 0, vr: 0, vo: 0, toR: 0, toO: 0, turn: 0, thin: 0, wide: 0, base: 0, zoom: 0, bank: 0 };
  const mid = new T.Vector3(), hand = makeHand();
  const eye = new T.Vector3(), turn = new T.Quaternion(), dir = new T.Vector3(), at = new T.Vector3(), from = new T.Vector3(), e = new T.Euler(0, 0, 0, "YXZ"), q = new T.Quaternion();
  const off = new T.Vector3(), right = new T.Vector3(), tip = new T.Vector3(), ew = new T.Euler(0, 0, 0, "YXZ"), qw = new T.Quaternion(), last = new T.Vector3(), pace = new T.Vector3(), ahead = new T.Vector3();
  // what is over the rider's head stops it as well, but never the floor under their feet: on a platform or an upper deck that would have it bobbing
  let head = 0;
  const hard = (x: number, y: number, z: number) => blocks.has(x, y, z) || trees.firm(x, y, z) || blocks.pane(x, y, z) || (y > head && blocks.over(x, y, z));
  // Along one way from the rider: how far to the first solid thing for a beam `wide` across, how far to the first leaves, and whether that solid thing is thin and the far end is free.
  const look = (from: T.Vector3, to: T.Vector3, wide: number, out: { firm: number; leaf: number; bush: number; thin: boolean }) => {
    const long = to.length(), x = to.x / long, y = to.y / long, z = to.z / long; right.set(-z, 0, x).normalize(); tip.set(-right.z * y, right.z * x - right.x * z, right.x * y);
    out.firm = out.leaf = out.bush = Infinity; out.thin = false; let lastHit = 0;
    for (let t = 0.45; t < long + 0.3; t += 0.13) {
      const px = from.x + x * t, py = from.y + y * t, pz = from.z + z * t, w = wide * Math.min(1, t * 0.7);
      if (hard(px, py, pz) || hard(px + right.x * w, py, pz + right.z * w) || hard(px - right.x * w, py, pz - right.z * w) || hard(px + tip.x * w * 0.8, py + tip.y * w * 0.8, pz + tip.z * w * 0.8)) { if (out.firm === Infinity) out.firm = t; lastHit = t; }
      if (out.leaf === Infinity && t > 1 && trees.leaf(px, py, pz)) out.leaf = t;
      if (wide > 0.5 && out.bush === Infinity && t > 1 && (trees.bush(px, py, pz) || trees.bush(px + right.x * w * 1.6, py, pz + right.z * w * 1.6) || trees.bush(px - right.x * w * 1.6, py, pz - right.z * w * 1.6))) out.bush = t;
    }
    // a post or a trunk is let past; an awning or a sign, as thin but broad, is not
    const px = from.x + x * out.firm, py = from.y + y * out.firm, pz = from.z + z * out.firm, broad = out.firm < Infinity && [-1, 1].some((e) => hard(px + right.x * e * 0.55, py, pz + right.z * e * 0.55) && hard(px + right.x * e * 0.95, py, pz + right.z * e * 0.95));
    out.thin = out.firm < Infinity && !broad && lastHit - out.firm < 0.7 && lastHit < long - 0.35;
    return out;
  };
  const found = { firm: 0, leaf: 0, bush: 0, thin: false }, wideOf = { firm: 0, leaf: 0, bush: 0, thin: false };
  // Eight of the ways are weighed each frame, so the whole round takes a tenth of a second; it judges from where the rider will be shortly, and moves before it is shut in.
  const choose = (dt: number, aim: Aim, arm: T.Vector3, whole: number) => {
    if (dt > 0) { off.subVectors(aim.pivot, last).divideScalar(dt); if (off.lengthSq() > 400 || s.fresh) off.set(0, 0, 0); pace.lerp(off, 1 - Math.exp(-dt * 6)); }
    last.copy(aim.pivot);
    ahead.copy(aim.pivot).addScaledVector(pace, 0.3); ahead.y = aim.pivot.y;
    if (hard(ahead.x, ahead.y, ahead.z)) ahead.copy(aim.pivot);
    for (let n = 0; n < (s.fresh || still ? WAYS.length : 8); n++) {
      const c = WAYS[(s.turn = (s.turn + 1) % WAYS.length)];
      if (c.b < 0 && s.pitch - c.b > -0.1) { c.cost = 1e8; continue; }
      ew.set(Math.max(-1.3, s.pitch - c.b), s.yaw + c.a, 0); off.copy(arm).applyQuaternion(qw.setFromEuler(ew));
      look(ahead, off, 0.34, found);
      const free = Math.min(whole, found.firm - 0.25), leafy = Math.min(whole, found.leaf - 0.3), short = 1 - Math.max(0, free) / whole, veiled = 1 - Math.max(0, leafy) / whole;
      // whatever stands this near the line dissolves into dots (core/way.ts), so it would rather pass wider of it
      look(ahead, off, 0.8, wideOf);
      const brushed = Math.max(0, Math.min(free, whole - 0.4) - (wideOf.firm - 0.25)) / whole, green = Math.max(0, whole - wideOf.bush) / whole;   // a bush close beside the line fills half the view
      c.cost = 1.1 * Math.min(1, green * 1.6) + 0.9 * Math.min(1, brushed * 1.6) + 3 * short * short + 1.2 * short + 1.6 * veiled + Math.max(0, 1.7 - free) * 1.6 + Math.max(0, 0.9 - free) * 9 + 0.75 * c.a * c.a + 0.55 * c.b * c.b + 0.12 * Math.abs(c.a) + (Math.abs(c.a) > 1.2 ? 2.2 : 0);
    }
    let best = WAYS[0], least = 1e9;
    for (const c of WAYS) { const v = c.cost + 0.4 * ((c.a - s.toR) ** 2 + (c.b - s.toO) ** 2) + (c.a * s.toR < 0 ? 0.25 : 0); if (v < least) { least = v; best = c; } }
    [s.toR, s.toO] = [best.a, best.b];
  };
  // a weight on a spring with no bounce: sets off and arrives softly
  const glide = (x: number, v: number, to: number, w: number, dt: number): [number, number] => { const k = Math.exp(-w * dt), d = x - to, u = (v + w * d) * dt; return [to + (d + u) * k, (v - w * u) * k]; };
  const apply = (dt: number, aim: Aim, height: (x: number, z: number) => number) => {
    const { camera } = ctx;
    const want = aim.want;     // from behind stays from behind: only the rider changes that
    s.w = Math.min(1, Math.max(0, s.w + Math.min(dt / (ctx.calm ? 0.05 : 0.6), Math.abs(want - s.w)) * Math.sign(want - s.w)));
    if (camera.fov !== s.wide) s.base = camera.fov;
    s.bank += (((aim.lead ?? 0) * 0.16) - s.bank) * (1 - Math.exp(-dt * 3));
    const held = aim.hand && !ctx.calm ? hand.move(dt, aim.hand) : (hand.still(), 0), free = aim.hand && !ctx.calm ? hand.p : null;
    s.rush += (aim.rush - s.rush) * (1 - Math.exp(-dt * 1.7));
    s.zoom += ((aim.fov ? 1 : 0) - s.zoom) * (1 - Math.exp(-dt * 7));
    const wide = s.base + (ctx.calm ? 0 : 7 * s.rush * (0.55 + 0.45 * s.w)) + ((aim.fov || 44) - s.base) * (s.zoom < 0.002 ? 0 : s.zoom);
    if (Math.abs(wide - camera.fov) > 0.01) {
      camera.fov = wide;
      camera.updateProjectionMatrix();
    }
    s.wide = camera.fov;
    flick();
    gaze.on = false;
    way.value.set(aim.pivot.x, aim.pivot.y - 0.25, aim.pivot.z, aim.frame ? 0 : s.w);
    if (s.w <= 0 && !aim.want) return void (s.fresh = true);
    head = aim.pivot.y + 0.25;
    if (s.fresh || aim.frame || mid.distanceToSquared(aim.pivot) > 6) mid.copy(aim.pivot);
    else {
      const k = 1 - Math.exp(-dt * (aim.hand ? 20 : 11));   // on the scooter it keeps up: eleven a second trailed it by most of a metre
      mid.x += (aim.pivot.x - mid.x) * k;
      mid.z += (aim.pivot.z - mid.z) * k;
      mid.y += (aim.pivot.y - mid.y) * (1 - Math.exp(-dt * 7));
    }
    eye.copy(camera.position);
    turn.copy(camera.quaternion);
    dir.set(0, 0, -1).applyQuaternion(turn);
    const yaw = Math.atan2(-dir.x, -dir.z), pitch = Math.asin(Math.min(1, Math.max(-1, dir.y))), k = s.fresh || !aim.follow ? 1 : 1 - Math.exp(-dt * aim.follow);
    s.yaw += wrap(yaw + (aim.lead ?? 0) + (aim.turn ?? 0) - s.yaw) * k;
    s.pitch += (Math.min(0.75, Math.max(-1.05, pitch + aim.low)) - s.pitch) * (s.fresh ? 1 : 1 - Math.exp(-dt * 20));
    if (aim.frame) s.round = s.over = s.vr = s.vo = s.toR = s.toO = 0;
    else {
      trees.grow(aim.pivot.x, aim.pivot.y, aim.pivot.z, aim.far + 5);
      choose(dt, aim, at.set(aim.side, 0, Math.max(2.5, aim.far)), Math.hypot(aim.side, Math.max(2.5, aim.far)));
      if (s.fresh) [s.round, s.over, s.vr, s.vo] = [s.toR, s.toO, 0, 0];
      else { const w = ctx.calm ? 3.4 : 5.2; [s.round, s.vr] = glide(s.round, s.vr, s.toR, w, dt); [s.over, s.vo] = glide(s.over, s.vo, s.toO, w, dt); }
    }
    e.set(Math.max(-1.3, s.pitch - s.over), s.yaw + s.round, 0);
    q.setFromEuler(e);
    dir.set(aim.side + (free ? free.x + held * 0.16 * wob(ctx.time, 21, 0.15) : 0), 0, Math.max(2.5, aim.far + (free ? free.gap - 0.45 * held + held * 0.22 * wob(ctx.time, 36, 0.13) : 0.6 * s.rush))).applyQuaternion(q);
    const whole = dir.length();
    at.copy(mid).add(dir);
    let clear = blocks.clear(aim.pivot, at, aim.frame), soft = whole;
    if (!aim.frame) {
      // The broad beam feels a wall coming and draws the camera in gently; the narrow one stops it dead. Something thin going by, a post or a trunk, is let past for a moment while the camera slides clear of it.
      look(aim.pivot, dir, 0.4, wideOf); look(aim.pivot, dir, 0.12, found);
      s.thin = found.thin ? Math.min(1, s.thin + dt) : 0;
      clear = found.thin && s.thin < 0.45 && !s.fresh ? Infinity : Math.min(clear, found.firm);
      soft = Math.min(whole, wideOf.thin ? whole : Math.max(1.1, wideOf.firm - 0.3), Math.max(Math.min(2.4, whole * 0.6), wideOf.leaf - 0.45));
    }
    s.clear = Math.min(Math.max(FAR, whole + 0.3), clear);
    // a railing it can see over still fills the lower half of the view from right behind: it comes round in front of it, unhurried
    const flat = Math.hypot(at.x - mid.x, at.z - mid.z), stop = aim.rail ? aim.rail(mid.x, mid.z, at.x, at.z) * flat : Infinity, short = stop > 1.75 ? Math.min(9, ((stop - 0.3) / Math.max(flat, 0.1)) * whole) : 9;
    s.rail = s.fresh ? short : s.rail + (Math.min(short, whole + 0.4) - Math.min(s.rail, whole + 0.4)) * (1 - Math.exp(-dt * 5)) + Math.min(0, whole + 0.4 - s.rail);
    const stopped = Math.max(0.35, s.clear - 0.22);
    let room = Math.min(whole, s.rail, soft, stopped);
    const floor = height(at.x, at.z) + 0.28;
    if (at.y < floor && dir.y < -1e-3 && aim.pivot.y > floor) room = Math.min(room, Math.max(0.35, (whole * (aim.pivot.y - floor)) / -dir.y));
    s.far = s.fresh || room < s.far ? s.far + (room - s.far) * (s.fresh ? 1 : 1 - Math.exp(-dt * (s.far > stopped ? 15 : 6))) : s.far + (room - s.far) * (1 - Math.exp(-dt * 2.6));
    s.fresh = false;
    from.copy(mid).addScaledVector(dir.normalize(), s.far);
    if (s.w <= 0) return;
    const w = s.w * s.w * (3 - 2 * s.w);
    camera.position.copy(eye).lerp(from, w);
    camera.quaternion.copy(turn).slerp(q, w);
    if (aim.drift && !ctx.calm) {
      // held by hand: it drifts, it corrects, it trembles, more so at speed
      const t = ctx.time, d = aim.drift * w, g = d * (0.4 + 0.6 * held), p = hand.p;
      camera.position.y += p.z * w;
      camera.rotateY(p.yaw * w + g * (0.02 * wob(t, 25, 0.24) + 0.0085 * wob(t, 26, 0.9) + 0.0016 * wob(t, 27, 2.7) + 0.0006 * wob(t, 28, 6.1)));
      camera.rotateX(p.nod * w + g * (0.008 * wob(t, 29, 0.3) + 0.0045 * wob(t, 30, 1.1) + 0.0014 * wob(t, 31, 2.9) + 0.0008 * wob(t, 32, 6.4)));
      camera.rotateZ(p.tip * w + g * (0.012 * wob(t, 33, 0.35) + 0.0045 * wob(t, 34, 1.3) + 0.0012 * wob(t, 35, 4.1)) + s.bank * d);
    }
    camera.updateMatrixWorld();
    gaze.on = true; gaze.at.copy(camera.position);
  };
  return { s, apply, solid: blocks.has, get near() { return s.far < 0.62; }, blocks, trees };
};
