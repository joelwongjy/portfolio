import * as T from "three";

import type { Ctx } from "../../core/types";
import { stir } from "../fall";
import { smooth, wrap } from "../fall/maths";
import type { Frame } from "../fall/skeleton";
import type { Contact } from "../hooks";

/** The camera while he is off the scooter: low, close, a little late, and never cut. It leaves the riding camera at the speed it had and goes back to it at the end. */
export type Scene = { x: number; y: number; z: number; wx: number; wy: number; wz: number; part: number; left: number };
export const shot = (ctx: Ctx, solids: number[][]) => {
  const { camera } = ctx, at = new T.Vector3(), eye = new T.Vector3(), aim = new T.Vector3(), look = new T.Vector3(), q0 = new T.Quaternion(), q1 = new T.Quaternion(), away = new T.Vector3(), go = new T.Vector3(), rush = new T.Vector3(), m4 = new T.Matrix4(), up = new T.Vector3(0, 1, 0), was = new T.Vector3();
  let on = false, w = 0, t = 0, turn = 0, goal = 0, think = 0, far = 3, high = 1, fov = 46, behind = 0, over = 0, base = 0;
  const blocked = (x: number, z: number, px: number, pz: number) => { let bad = 0; for (let i = 1; i <= 6; i++) { const u = i / 6, X = px + (x - px) * u, Z = pz + (z - pz) * u; for (const [bx, bz, w, l, tall] of solids) if (tall > 0.8 && Math.abs(X - bx) < w + 0.3 && Math.abs(Z - bz) < l + 0.3) bad += 1; if (i > 1 && stir.crowd(X, Z) < 0.55) bad += 0.7; } return bad + Math.max(0, Math.abs(x) - 6.9) * 3; };
  // somebody standing on the way round is a reason to stay on this side
  const passing = (from: number, to: number, d: number) => { let bad = 0; const turn1 = wrap(to - from), n = Math.ceil(Math.abs(turn1) / 0.15); for (let i = 1; i <= n; i++) { const a = from + (turn1 * i) / n; if (stir.crowd(at.x + Math.sin(a) * d, at.z + Math.cos(a) * d) < 0.7) bad = 1.5; } return bad; };
  return {
    begin(f: Frame, vx: number, vz: number) { on = true; w = 1; t = 0; think = 0; at.set(f.p[3], f.p[4], f.p[5]); was.set(vx, 0, vz); go.set(vx * 0.75, 0, vz * 0.75); eye.copy(camera.position); q0.copy(camera.quaternion); turn = goal = base = Math.atan2(eye.x - at.x, eye.z - at.z); far = Math.hypot(eye.x - at.x, eye.z - at.z); high = eye.y - at.y; fov = camera.fov; over = 0; away.set(0, 0, 0); rush.set(0, 0, 0); },
    step(c: Contact, s: Scene | null) {
      if (!on) return; const { dt } = c, tall = camera.aspect < 1; t += dt; const by = (r: number) => 1 - Math.exp(-dt * r);
      if (s) {
        // where to look: at him, and more and more at the two of them
        const both = s.part === 0 ? 0.12 : s.part === 1 ? 0.22 : s.part === 2 ? 0.42 : 0.1, gone = Math.hypot(s.wx - s.x, s.wz - s.z), k = Math.min(both, (1.5 / Math.max(1.5, gone)) * both); look.set(s.x + (s.wx - s.x) * k, s.y * 0.55 + 0.3, s.z + (s.wz - s.z) * k); if (s.part === 3) look.y = s.y * 0.75 + 0.35;
        // a weight on a spring, so that it starts at the speed of the ride
        const r = tall ? 8.5 : 5.2; aim.subVectors(look, at); go.addScaledVector(aim, r * r * dt).multiplyScalar(1 / (1 + 2 * r * dt + r * r * dt * dt)); at.addScaledVector(go, dt);
        behind = Math.atan2(camera.position.x - at.x, camera.position.z - at.z); if (s.part === 3) goal = behind; else if ((think -= dt) <= 0) { think = 0.25; let best = 1e9; for (let e = -1.5; e <= 1.51; e += 0.15) { const a = base + e, d = tall ? 3.6 : 3, X = at.x + Math.sin(a) * d, Z = at.z + Math.cos(a) * d, side = Math.abs(wrap(a - Math.atan2(s.x - s.wx, s.z - s.wz))), line = gone > 0.7 && s.part < 3 ? Math.abs(Math.cos(side)) * 0.5 : 0, bad = blocked(X, Z, at.x, at.z) * 1.6 + Math.abs(wrap(a - goal)) * 0.5 + Math.abs(Math.abs(e) - 0.6) * 0.35 + line + passing(turn, a, d) + (s.part === 2 ? Math.abs(wrap(a - behind)) * 0.6 : 0); if (bad < best) { best = bad; goal = a; } } }
        turn += wrap(goal - turn) * by(s.part === 3 ? 2.4 : 1.5); far += ((tall ? 3.9 : 3.05) + Math.min(0.9, gone * 0.16) - far) * by(2.2); high += ((s.part === 0 ? 0.5 : s.part === 3 ? 0.72 : 0.62) - high) * by(2);
        eye.set(at.x + Math.sin(turn) * far, Math.max(0.5, at.y + high), at.z + Math.cos(turn) * far); { const lift = 1.55 * smooth(0.9, 0.55, stir.crowd(eye.x, eye.z)); over += (lift - over) * by(lift > over ? 9 : 2.5); eye.y += over; } fov += ((tall ? 54 : 42) - fov) * by(1.6);
        if (s.left < 0.55) w = Math.max(0, w - c.dt / 1.15);
      } else w = Math.max(0, w - c.dt / 1.15);
      if (w <= 0) { on = false; return; }
      m4.lookAt(eye, look.lerpVectors(at, at, 1), up); q1.setFromRotationMatrix(m4); const a = smooth(0, tall ? 0.34 : 0.55, t); if (a < 1) q1.slerpQuaternions(q0, q1, a);
      const u = smooth(0, 1, w); if (u < 1) { // round him, never through him
        const x = camera.position.x - at.x, z = camera.position.z - at.z, x1 = eye.x - at.x, z1 = eye.z - at.z, a0 = Math.atan2(x, z), a1 = a0 + wrap(Math.atan2(x1, z1) - a0) * u, r0 = Math.hypot(x, z), r1 = r0 + (Math.hypot(x1, z1) - r0) * u; camera.position.set(at.x + Math.sin(a1) * r1, camera.position.y + (eye.y - camera.position.y) * u, at.z + Math.cos(a1) * r1);
      } else camera.position.copy(eye); camera.quaternion.slerp(q1, u); const wide = camera.fov + (fov - camera.fov) * u; if (Math.abs(wide - camera.fov) > 0.004) { camera.fov = wide; camera.updateProjectionMatrix(); } camera.updateMatrixWorld();
    },
    reset() { on = false; w = 0; },
  };
};
