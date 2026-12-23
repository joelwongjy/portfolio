import * as T from "three";

import type { Ctx } from "../../core/types";
import { makeBlocks } from "./blocks";

const FAR = 7;
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));
export type Aim = { pivot: T.Vector3; far: number; side: number; want: number; follow: number; low: number; rush: number; fov: number; frame: T.Object3D | null };

export const makeLens = (ctx: Ctx, still: boolean) => {
  const blocks = makeBlocks(ctx, still);
  const s = { w: 1, yaw: 0, pitch: 0, far: 3, clear: FAR, fresh: true, tight: false, pinch: 0, rush: 0, wide: 0, base: 0, zoom: 0 };
  const mid = new T.Vector3();
  const eye = new T.Vector3(), turn = new T.Quaternion(), dir = new T.Vector3(), at = new T.Vector3(), from = new T.Vector3(), e = new T.Euler(0, 0, 0, "YXZ"), q = new T.Quaternion();
  const apply = (dt: number, aim: Aim, height: (x: number, z: number) => number) => {
    const { camera } = ctx;
    if (!aim.want) [s.tight, s.pinch] = [false, 0];
    const want = s.tight ? 0 : aim.want;
    s.w = Math.min(1, Math.max(0, s.w + Math.min(dt / (ctx.calm ? 0.05 : 0.6), Math.abs(want - s.w)) * Math.sign(want - s.w)));
    if (camera.fov !== s.wide) s.base = camera.fov;
    s.rush += (aim.rush - s.rush) * (1 - Math.exp(-dt * 1.7));
    s.zoom += ((aim.fov ? 1 : 0) - s.zoom) * (1 - Math.exp(-dt * 7));
    const wide = s.base + (ctx.calm ? 0 : 5.5 * s.rush * (0.55 + 0.45 * s.w)) + ((aim.fov || 44) - s.base) * (s.zoom < 0.002 ? 0 : s.zoom);
    if (Math.abs(wide - camera.fov) > 0.01) {
      camera.fov = wide;
      camera.updateProjectionMatrix();
    }
    s.wide = camera.fov;
    if (s.w <= 0 && !aim.want) return void (s.fresh = true);
    if (s.fresh || aim.frame || mid.distanceToSquared(aim.pivot) > 6) mid.copy(aim.pivot);
    else {
      const k = 1 - Math.exp(-dt * 11);
      mid.x += (aim.pivot.x - mid.x) * k;
      mid.z += (aim.pivot.z - mid.z) * k;
      mid.y += (aim.pivot.y - mid.y) * (1 - Math.exp(-dt * 7));
    }
    eye.copy(camera.position);
    turn.copy(camera.quaternion);
    dir.set(0, 0, -1).applyQuaternion(turn);
    const yaw = Math.atan2(-dir.x, -dir.z), pitch = Math.asin(Math.min(1, Math.max(-1, dir.y))), k = s.fresh || !aim.follow ? 1 : 1 - Math.exp(-dt * aim.follow);
    s.yaw += wrap(yaw - s.yaw) * k;
    s.pitch += (Math.min(0.75, Math.max(-1.05, pitch + aim.low)) - s.pitch) * (s.fresh ? 1 : 1 - Math.exp(-dt * 20));
    e.set(s.pitch, s.yaw, 0);
    q.setFromEuler(e);
    dir.set(aim.side, 0, aim.far + 0.6 * s.rush).applyQuaternion(q);
    const whole = dir.length();
    at.copy(mid).add(dir);
    s.clear = Math.min(Math.max(FAR, whole + 0.3), blocks.clear(aim.pivot, at, aim.frame));
    s.pinch = s.clear < (s.tight ? 1.75 : 1.15) ? Math.min(1, s.pinch + dt * 4) : Math.max(0, s.pinch - dt * 2);
    s.tight = s.tight ? s.pinch > 0 : s.pinch >= 1;
    let room = Math.min(whole, Math.max(0.35, s.clear - 0.22));
    const floor = height(at.x, at.z) + 0.28;
    if (at.y < floor && dir.y < -1e-3 && aim.pivot.y > floor) room = Math.min(room, Math.max(0.35, (whole * (aim.pivot.y - floor)) / -dir.y));
    s.far = s.fresh || room < s.far ? s.far + (room - s.far) * (s.fresh ? 1 : 1 - Math.exp(-dt * 22)) : s.far + (room - s.far) * (1 - Math.exp(-dt * 3.2));
    s.fresh = false;
    from.copy(mid).addScaledVector(dir.normalize(), s.far);
    if (s.w <= 0) return;
    const w = s.w * s.w * (3 - 2 * s.w);
    camera.position.copy(eye).lerp(from, w);
    camera.quaternion.copy(turn).slerp(q, w);
    camera.updateMatrixWorld();
  };
  return { s, apply, solid: blocks.has, get near() { return s.far < 0.75; }, blocks };
};
