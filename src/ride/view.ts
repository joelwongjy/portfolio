import * as T from "three";

import type { Model } from "./model";

const ease = (k: number, dt: number) => 1 - Math.exp(-k * dt);

// Over the shoulder and a beat late: it drifts to the outside of every turn, so the rider, bars and basket stay in the open.
export const follow = (camera: T.PerspectiveCamera, model: Model, chest: T.Vector3, calm: boolean, clear: (x: number, z: number) => number, people: () => { x: number; z: number; fall?: unknown }[]) => {
  const at = new T.Vector3(), aim = new T.Vector3(), eye = { x: 0, side: 0, roll: 0, back: 3, high: 1.5, fov: 48, turn: 0, chest: 0.95, end: 0, idle: 0, shake: 0, push: 0, kick: 0, halt: 0, round: 0 };
  // Standing still, people gather round: the camera walks to wherever nobody is between it and the rider.
  let goal = 0, look0 = 0;
  const spot = (x: number, z: number, back: number) => {
    let best = 1e9, to = goal;
    const folk = people().filter((p) => Math.hypot(p.x - x, p.z - z) < (p.fall ? 9 : back + 1.6));
    for (let a = -1.8; a <= 1.81; a += 0.15) {
      const n = Math.sin(a), c = Math.cos(a);
      let bad = Math.abs(a - goal) * 0.35 + Math.abs(Math.abs(a) - 0.6) * 0.3 + Math.min(1, Math.abs(clear(x + n * back, z + c * back))) * 4;
      for (const p of folk) {
        const along = (p.x - x) * n + (p.z - z) * c, off = Math.abs((p.x - x) * c - (p.z - z) * n);
        // and whoever was knocked over stays in the picture
        if (p.fall) { const X = p.x - x - n * back, Z = p.z - z - c * back, off2 = Math.acos(Math.max(-1, Math.min(1, -(X * n + Z * c) / Math.max(0.1, Math.hypot(X, Z))))); bad += Math.min(1.6, Math.max(0, off2 - (tall ? 0.2 : 0.42)) * 3); }
        if (along > 0.2 && along < back + (p.fall ? 0.9 : -2.1)) bad += 2.4 * Math.max(0, 1 - off / (0.55 + along * 0.24));
      }
      if (bad < best - 1e-6) { best = bad; to = a; }
    }
    return to;
  };
  let tall = false, wide = 1.7, started = false;
  const update = (dt: number, time: number) => {
    const { s, more } = model, fast = T.MathUtils.smoothstep(s.speed, 2, 9.4), ending = more.mode === "finish" || more.mode === "done", wait = more.mode === "wait" ? 1 : 0, by = (r: number) => (started ? ease(r, dt) : 1);
    eye.end += ((ending ? 1 : 0) - eye.end) * by(1.3);
    const halt = more.parked && more.mode === "ride" ? 1 : 0;
    eye.halt += (halt - eye.halt) * by(halt ? 2.6 : 1.8);
    eye.idle += (wait - eye.idle) * by(1.5);
    eye.x += (s.x - eye.x) * by(5.5);
    eye.turn += (more.course - eye.turn) * by(3);
    // outside of the turn: steering left swings the camera right
    eye.side += ((tall ? 0.16 : 0.5) + more.course * (tall ? 0.45 : 0.85) + s.steer * (tall ? 0.12 : 0.3) - eye.side) * by(2.1);
    eye.roll += ((calm ? 0 : s.lean * 0.028) - eye.roll) * by(4);
    eye.back += ((tall ? 3.7 : 3.6 + (1 - fast) * 0.2) + fast * 0.2 + s.rush * 0.16 - eye.back) * by(2.6);
    eye.high += (tall ? 1.62 : 1.5) * by(2.4) - eye.high * by(2.4);
    eye.chest += (chest.y - s.y - eye.chest) * by(3.5);
    eye.fov += ((tall ? 56 : wide > 2 ? 44 : 46) + (calm ? 2 : fast * (tall ? 7 : 11)) - eye.fov) * by(2.8);
    eye.kick *= Math.exp(-dt * 6);
    eye.shake += ((calm ? 0 : fast * 0.0022 + more.jolt * 0.016 + eye.kick * 0.05) - eye.shake) * by(10);
    const three = (tall ? 0.31 : 0.47) * (1 - eye.idle) * (1 - eye.end), usual = eye.turn * 0.55 + three + eye.idle * (tall ? 0.34 : 0.5) - eye.end * (tall ? 0.04 : 0.1), back = eye.back + eye.end * (tall ? 0.45 : 0.35) + eye.halt * 0.25, shift = eye.side * (1 - eye.idle * 0.7) * (1 - eye.halt) + eye.end * (tall ? -0.1 : 0.25);
    if (halt) { if (eye.halt < 0.12 && !look0) { goal = eye.round = usual; } if ((look0 -= dt) <= 0) { goal = spot(s.x, s.z, back); look0 = 0.2; } } else look0 = 0;
    eye.round += (goal - eye.round) * by(2.4);
    const a = usual + (eye.round - usual) * eye.halt, [c, n] = [Math.cos(a), Math.sin(a)];
    at.set(eye.x + n * back + c * shift, s.y + eye.high - eye.end * 0.22 - eye.idle * 0.18 + eye.halt * 0.35, s.z + c * back - n * shift);
    // never through a parked cart, a lamp or a tree: the camera keeps to the road
    eye.push += (clear(at.x, at.z) - eye.push) * by(7);
    at.x += eye.push * (1 - eye.idle);
    if (!calm) { at.x += (Math.sin(time * 61) * 0.6 + Math.sin(time * 37.3) * 0.4) * eye.shake; at.y += (Math.sin(time * 73.7) + Math.sin(time * 47.1) * 0.6) * eye.shake; }
    camera.position.copy(at);
    // looking past the shoulder down the street rather than at the back of the seat
    // however the turn goes, the rider never leaves the middle of the picture
    const settle = tall ? 0 : eye.end * 0.1, room = Math.atan(Math.tan((eye.fov * Math.PI) / 360) * camera.aspect) * (tall ? 0.46 : 0.34), from = Math.atan2(at.x - s.x, at.z - s.z), look = from + T.MathUtils.clamp(a - three * 0.72 - from, -room, room) + settle, [lc, ln] = [Math.cos(look), Math.sin(look)], ahead = 7.5;
    aim.set(at.x - ln * (ahead + back), s.y + eye.chest * 0.74 + (tall ? 0.16 : 0.02) + eye.end * 0.14, at.z - lc * (ahead + back));
    camera.up.set(0, 1, 0);
    camera.lookAt(aim);
    camera.rotateZ(eye.roll);
    if (Math.abs(camera.fov - eye.fov) > 0.004) { camera.fov = eye.fov; camera.updateProjectionMatrix(); }
    camera.updateMatrixWorld();
    started = true;
  };
  return { update, eye, shape(w: number, h: number) { tall = w < h; wide = w / h; }, cut() { started = false; } };
};
