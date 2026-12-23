import * as T from "three";

import type { Ctx } from "../../core/types";

const LONG = 1.35, KNOTS = 9;
type Kite = { on: boolean; free: boolean; age: number; at: T.Vector3; v: T.Vector3; ball: T.Mesh; cord: T.Line; size: number; tie: T.Vector3 };
export type Kind = { shape: T.BufferGeometry; skin: T.Material; colours: string[] };

export const floats = (ctx: Ctx, group: T.Group, kind: Kind) => {
  const thread = new T.LineBasicMaterial({ color: "#8f897c" }), up = new T.Vector3(0, 1, 0), dir = new T.Vector3(), neck = new T.Vector3(), way = new T.Vector3();
  const list: Kite[] = [0, 1, 2].map(() => {
    const skin = kind.skin.clone();
    skin.onBeforeCompile = kind.skin.onBeforeCompile;
    skin.customProgramCacheKey = kind.skin.customProgramCacheKey;
    const ball = new T.Mesh(kind.shape, skin), cord = new T.Line(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array(KNOTS * 3), 3)), thread);
    ball.castShadow = true;
    ball.visible = cord.visible = cord.frustumCulled = false;
    group.add(ball, cord);
    return { on: false, free: false, age: 0, at: new T.Vector3(), v: new T.Vector3(), ball, cord, size: 0.16, tie: new T.Vector3() };
  });
  const start = (k: Kite, x: number, y: number, z: number, colour: string, free: boolean) => {
    Object.assign(k, { on: true, free, age: 0 });
    k.at.set(x, y, z);
    k.v.set(0, 0.2, 0);
    k.tie.set(x, y - 1.2, z);
    (k.ball.material as T.MeshPhysicalMaterial).color.set(colour);
    k.ball.visible = k.cord.visible = true;
  };
  const step = (k: Kite, dt: number, hand: T.Vector3 | null) => {
    const t = ctx.time, gust = 1 + Math.min(1, k.age / 9) * (k.free ? 1.6 : 0), n = Math.max(1, Math.ceil(dt / 0.012));
    k.age += dt;
    if (hand) k.tie.copy(hand);
    for (let i = 0; i < n; i++) {
      const h = dt / n;
      way.set((0.22 + Math.sin(t * 0.7) * 0.2 + Math.sin(t * 1.9) * 0.08) * gust, 0, (-0.12 + Math.cos(t * 0.6) * 0.16) * gust);
      k.v.x += (way.x - k.v.x) * 1.5 * h;
      k.v.z += (way.z - k.v.z) * 1.5 * h;
      k.v.y += (3.1 - k.v.y * 2.1) * h;
      k.at.addScaledVector(k.v, h);
      if (k.free) continue;
      dir.copy(k.at).sub(k.tie);
      const far = dir.length(), most = LONG + k.size * 1.2;
      if (far > most) {
        dir.divideScalar(far);
        k.at.copy(k.tie).addScaledVector(dir, most);
        const along = k.v.dot(dir);
        if (along > 0) k.v.addScaledVector(dir, -along);
      }
    }
    dir.copy(k.at).sub(k.tie);
    if (k.free) dir.set(k.v.x * 0.25, 1, k.v.z * 0.25);
    k.ball.position.copy(k.at);
    k.ball.quaternion.setFromUnitVectors(up, dir.normalize().lerp(up, 0.45).normalize());
    k.ball.scale.setScalar(k.size);
    neck.set(0, -1.24 * k.size, 0).applyQuaternion(k.ball.quaternion).add(k.at);
    if (k.free) k.tie.lerp(way.copy(neck).addScaledVector(up, -LONG).addScaledVector(k.v, -0.18), 1 - Math.exp(-dt * 5));
    const p = k.cord.geometry.attributes.position as T.BufferAttribute, slack = Math.max(0, LONG - neck.distanceTo(k.tie));
    for (let i = 0; i < KNOTS; i++) { const f = i / (KNOTS - 1), s = Math.sin(f * Math.PI); p.setXYZ(i, k.tie.x + (neck.x - k.tie.x) * f + s * slack * 0.3, k.tie.y + (neck.y - k.tie.y) * f - s * (0.03 + slack * 0.4), k.tie.z + (neck.z - k.tie.z) * f + s * slack * 0.2); }
    p.needsUpdate = true;
    if (k.free && k.at.y > 75) k.on = k.ball.visible = k.cord.visible = false;
  };
  const mine = list[0];
  return {
    get mine() { return mine.on && !mine.free; },
    take(x: number, y: number, z: number, colour: string) { start(mine, x, y, z, colour, false); },
    drop() { if (mine.on) { mine.free = true; mine.age = 0; } },
    stray(x: number, y: number, z: number, colour: string) { const k = list.slice(1).find((q) => !q.on); if (k) start(k, x, y, z, colour, true); },
    update(dt: number, hand: T.Vector3 | null) { for (const k of list) if (k.on) step(k, dt, k === mine && !k.free ? hand : null); },
    show(on: boolean) { if (mine.on) mine.ball.visible = mine.cord.visible = on || mine.free; },
  };
};
