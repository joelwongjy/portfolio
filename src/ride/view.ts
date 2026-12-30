import * as T from "three";

import type { Model } from "./model";
import type { Place } from "./place";

const ease = (k: number, dt: number) => 1 - Math.exp(-k * dt), wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// Over the shoulder and a beat late, whichever way he goes: it drifts to the outside of every turn, comes in close where there is a wall behind, and never leaves the street.
export const follow = (camera: T.PerspectiveCamera, model: Model, chest: T.Vector3, calm: boolean, place: Place, people: () => { x: number; z: number; fall?: unknown }[]) => {
  const at = new T.Vector3(), aim = new T.Vector3(), eye = { x: 0, z: 0, side: 0, roll: 0, back: 3, high: 1.5, fov: 48, turn: 0, chest: 0.95, idle: 0, shake: 0, kick: 0, halt: 0, round: 0, near: 1, px: 0, pz: 0 };
  // Standing still, people gather round: the camera walks to wherever nobody is between it and the rider. Angles are counted from straight behind him.
  let goal = 0, look0 = 0, rested = 0;
  const spot = (x: number, z: number, back: number, base: number) => {
    let best = 1e9, to = goal;
    const folk = people().filter((p) => Math.hypot(p.x - x, p.z - z) < (p.fall ? 9 : back + 1.6));
    for (let r = -1.8; r <= 1.81; r += 0.15) {
      const a = base + r, n = Math.sin(a), c = Math.cos(a);
      let bad = Math.abs(r - goal) * 0.35 + Math.abs(Math.abs(r) - 0.4) * 0.3 + (1 - place.sight(x, z, x + n * back, z + c * back)) * 5;
      for (const p of folk) {
        const along = (p.x - x) * n + (p.z - z) * c, off = Math.abs((p.x - x) * c - (p.z - z) * n);
        // and whoever was knocked over stays in the picture
        if (p.fall) { const X = p.x - x - n * back, Z = p.z - z - c * back, off2 = Math.acos(Math.max(-1, Math.min(1, -(X * n + Z * c) / Math.max(0.1, Math.hypot(X, Z))))); bad += Math.min(1.6, Math.max(0, off2 - (tall ? 0.2 : 0.42)) * 3); }
        if (along > 0.2 && along < back + (p.fall ? 0.9 : -2.1)) bad += 2.4 * Math.max(0, 1 - off / (0.55 + along * 0.24));
      }
      if (bad < best - 1e-6) { best = bad; to = r; }
    }
    return to;
  };
  let tall = false, wide = 1.7, started = false;
  const update = (dt: number, time: number) => {
    const { s, more } = model, v = Math.abs(s.speed), fast = T.MathUtils.smoothstep(v, 2, 9.4), wait = more.mode === "wait" ? 1 : 0, by = (r: number) => (started ? ease(r, dt) : 1);
    rested = more.parked && more.mode === "ride" ? rested + dt : 0;
    const halt = rested > 1.3 ? 1 : 0;
    eye.halt += (halt - eye.halt) * by(halt ? 1.8 : 3.2);
    eye.idle += (wait - eye.idle) * by(1.5);
    if (!started || Math.hypot(s.x - eye.x, s.z - eye.z) > 4) { eye.x = s.x; eye.z = s.z; eye.turn = more.course; }
    eye.x += (s.x - eye.x) * by(9); eye.z += (s.z - eye.z) * by(9);
    eye.turn += wrap(more.course - eye.turn) * by(2.6 + v * 0.16);
    const lag = wrap(more.course - eye.turn);
    // outside of the turn: steering left swings the camera right
    eye.side += ((tall ? 0.14 : 0.42) + (s.steer * (tall ? 0.12 : 0.3) + lag * 0.25) * Math.min(1, v / 3) - eye.side) * by(2.1);
    eye.roll += ((calm ? 0 : s.lean * 0.028) - eye.roll) * by(4);
    eye.back += ((tall ? 3.8 : 3.65) - v * 0.07 + s.rush * 0.16 - eye.back) * by(2.6);
    eye.high += ((tall ? 1.66 : 1.52) - eye.high) * by(2.4);
    eye.chest += (chest.y - s.y - eye.chest) * by(3.5);
    eye.fov += ((tall ? 56 : wide > 2 ? 44 : 46) + (calm ? 2 : fast * (tall ? 7 : 11)) - eye.fov) * by(2.8);
    eye.kick *= Math.exp(-dt * 6);
    eye.shake += ((calm ? 0 : fast * 0.0022 + more.jolt * 0.012 + eye.kick * 0.05) - eye.shake) * by(10);
    // a little to one side, so the bars and the basket show past his shoulder
    const three = (tall ? 0.15 : 0.21) * (1 - eye.idle), usual = three + eye.idle * (tall ? 0.34 : 0.5), full = eye.back + eye.halt * 0.25, shift = eye.side * (1 - eye.idle * 0.7) * (1 - eye.halt);
    if (halt) { if (eye.halt < 0.12 && !look0) { goal = eye.round = usual; } if ((look0 -= dt) <= 0) { goal = spot(s.x, s.z, full, eye.turn); look0 = 0.2; } } else look0 = 0;
    eye.round += (goal - eye.round) * by(1.8);
    const a = eye.turn + usual + (eye.round - usual) * eye.halt, [c, n] = [Math.cos(a), Math.sin(a)];
    // never through a wall: it comes in close, and up a little, as soon as there is one behind
    const bx = n * full + c * shift, bz = c * full - n * shift, far = Math.hypot(bx, bz), see = Math.max(0.36, place.sight(s.x, s.z, s.x + bx * (1 + 0.4 / far), s.z + bz * (1 + 0.4 / far)) * (1 + 0.4 / far) - 0.4 / far);
    eye.near += (Math.min(1, see) - eye.near) * by(see < eye.near ? 16 : 2.5);
    at.set(eye.x + bx * eye.near, s.y + eye.high - eye.idle * 0.18 + eye.halt * 0.35 + (1 - eye.near) * 1.15, eye.z + bz * eye.near);
    // round a trunk or a lamp rather than into it
    { const m = place.touch(at.x, at.z, 0.35), px = m ? m.nx * m.deep : 0, pz = m ? m.nz * m.deep : 0; eye.px += (px - eye.px) * by(m ? 14 : 5); eye.pz += (pz - eye.pz) * by(m ? 14 : 5); at.x += eye.px; at.z += eye.pz; }
    if (!calm) { const k = (Math.sin(time * 61) * 0.6 + Math.sin(time * 37.3) * 0.4) * eye.shake; at.x += k * c; at.z -= k * n; at.y += (Math.sin(time * 73.7) + Math.sin(time * 47.1) * 0.6) * eye.shake; }
    camera.position.copy(at);
    // however the turn goes, the rider never leaves the middle of the picture
    const room = Math.atan(Math.tan((eye.fov * Math.PI) / 360) * camera.aspect) * (tall ? 0.4 : 0.32), from = Math.atan2(at.x - s.x, at.z - s.z), look = from + T.MathUtils.clamp(wrap(a - three * 0.8 * (1 - eye.halt) + lag * 0.3 - from), -room, room), ahead = 7.5;
    aim.set(at.x - Math.sin(look) * (ahead + full), s.y + eye.chest * 0.74 + (tall ? 0.16 : 0.02) - (1 - eye.near) * 2.2, at.z - Math.cos(look) * (ahead + full));
    camera.up.set(0, 1, 0);
    camera.lookAt(aim);
    camera.rotateZ(eye.roll);
    if (Math.abs(camera.fov - eye.fov) > 0.004) { camera.fov = eye.fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
    started = true;
  };
  return { update, eye, shape(w: number, h: number) { tall = w < h; wide = w / h; }, cut() { started = false; } };
};
