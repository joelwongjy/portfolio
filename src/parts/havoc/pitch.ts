import * as T from "three";

import type { Ctx } from "../../core/types";

type Mark = { x: number; y: number; z: number; vx: number; vz: number };
const G = 9.81, FAST = 12.5, MOST = 8, LIE = 14;
const stripes = () => {
  const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; g.fillStyle = "#f3ece0"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#b5242b"; for (let i = 0; i < 4; i++) g.fillRect(i * 32, 0, 16, 128);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
};
/** Whatever is at hand, thrown: big boxes of popcorn and big cups of soda, large enough to follow with the eye. It leaves the hand, flies an arc to whoever is looked at, bursts there, drops and lies about for a while. */
export const pitcher = (ctx: Ctx, group: T.Group, o: { marks: () => Mark[]; ground: (x: number, z: number) => number; hit: (p: T.Vector3, v: T.Vector3) => boolean; burst: (kind: "corn" | "soda", p: T.Vector3, v: T.Vector3) => void }) => {
  const paper = new T.MeshStandardMaterial({ map: stripes(), roughness: 0.75, side: T.DoubleSide }), corn = new T.MeshStandardMaterial({ color: "#f1dc9a", roughness: 0.9 }), white = new T.MeshStandardMaterial({ color: "#f4f1ea", roughness: 0.5 }), red = new T.MeshStandardMaterial({ color: "#c33a35", roughness: 0.6 });
  const box = () => {
    const g = new T.Group(), body = new T.Mesh(new T.CylinderGeometry(0.135, 0.1, 0.27, 4, 1, true).rotateY(Math.PI / 4), paper), base = new T.Mesh(new T.PlaneGeometry(0.14, 0.14).rotateX(Math.PI / 2).translate(0, -0.134, 0), white), pop = new T.InstancedMesh(new T.IcosahedronGeometry(0.03, 0), corn, 22), m = new T.Matrix4();
    for (let i = 0; i < 22; i++) pop.setMatrixAt(i, m.makeRotationFromEuler(new T.Euler(i, i * 2.3, 0)).setPosition(((i % 5) - 2) * 0.037, 0.128 + (i % 3) * 0.013, ((Math.floor(i / 5) % 5) - 2) * 0.037)); g.add(body, base, pop); g.userData.pop = pop; return g;
  };
  const cup = () => { const g = new T.Group(), body = new T.Mesh(new T.CylinderGeometry(0.075, 0.055, 0.22, 18), paper), lid = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 0.018, 18).translate(0, 0.118, 0), white), straw = new T.Mesh(new T.CylinderGeometry(0.007, 0.007, 0.13, 6).rotateZ(0.15).translate(0.015, 0.18, 0), red); g.add(body, lid, straw); return g; };
  const list = Array.from({ length: MOST }, (_, i) => { const m = i % 2 ? cup() : box(); m.visible = false; m.traverse((q) => { q.castShadow = true; q.userData.moves = true; }); group.add(m); return { m, kind: (i % 2 ? "soda" : "corn") as "soda" | "corn", v: new T.Vector3(), w: new T.Vector3(), t: -1, spent: 0 }; });
  const from = new T.Vector3(), way = new T.Vector3(), to = new T.Vector3(), turn = new T.Quaternion(), lie = new T.Quaternion(), tip = new T.Euler();
  let next = 0, last = -9, own0: (typeof list)[number] | null = null;
  return {
    get busy() { return own0 !== null || ctx.time - last < 0.35; },
    /** the next one is picked up */
    take() { const b = (own0 = list[next++ % MOST]); b.t = -1; b.spent = 0; b.m.visible = false; const pop = b.m.userData.pop as T.InstancedMesh | undefined; if (pop) pop.visible = true; },
    carry(at: T.Vector3, tilt: number) { if (!own0) return; const { m } = own0; m.position.copy(at); m.position.y += 0.03; m.quaternion.setFromEuler(tip.set(tilt * 0.6, Math.atan2(ctx.camera.position.x - at.x, ctx.camera.position.z - at.z), 0, "YXZ")); m.visible = true; },
    held(out: T.Vector3) { if (own0) out.copy(own0.m.position); },
    throw(hand: T.Vector3, own: T.Vector3) {
      const b = own0; if (!b) return false; own0 = null; last = ctx.time;
      const { camera } = ctx; camera.getWorldDirection(way); from.copy(hand);
      let best = 0.955, aim: Mark | null = null;     // within seventeen degrees of where one looks
      for (const q of o.marks()) { to.set(q.x, q.y, q.z).sub(camera.position); const d = to.length(); if (d > 45 || to.set(q.x, q.y, q.z).distanceTo(from) < 1.2) continue; to.sub(camera.position).normalize(); const c = to.dot(way) - d * 0.0006; if (c > best) { best = c; aim = q; } }
      if (aim) {
        let t = 0.4; for (let i = 0; i < 4; i++) t = Math.max(0.22, Math.hypot(aim.x + aim.vx * t - from.x, aim.z + aim.vz * t - from.z) / FAST);
        b.v.set((aim.x + aim.vx * t - from.x) / t, (aim.y - from.y) / t + 0.5 * G * t, (aim.z + aim.vz * t - from.z) / t);
      } else b.v.copy(way).multiplyScalar(FAST).add(own).setY(way.y * FAST + 3.2);
      b.m.position.copy(from); to.set(b.v.z, 0, -b.v.x).normalize().multiplyScalar(11 + Math.random() * 5); b.w.set(to.x, (Math.random() - 0.5) * 6, to.z); b.m.visible = true; b.t = 0; b.spent = 0; return true;
    },
    get flying() { return list.filter((b) => b.t >= 0 && !b.spent).length; },
    update(dt: number) {
      for (const b of list) {
        if (b.t < 0) continue;
        b.t += dt; const { position: p } = b.m;
        if (b.spent > 1) { if (b.t > LIE) { b.t = -1; b.m.visible = false; } continue; }     // it lies there
        const n = Math.max(1, Math.ceil((b.v.length() * dt) / 0.2)), h = dt / n;
        for (let i = 0; i < n; i++) {
          b.v.y -= G * h; p.addScaledVector(b.v, h); const floor = o.ground(p.x, p.z) + 0.085;
          if (!b.spent && o.hit(p, b.v)) { b.spent = 1; o.burst(b.kind, p, b.v); b.v.set(-b.v.x * 0.16, 1.5, -b.v.z * 0.16); b.w.multiplyScalar(0.7); const pop = b.m.userData.pop as T.InstancedMesh | undefined; if (pop) pop.visible = false; }
          if (p.y < floor && b.v.y < 0) {
            if (!b.spent) { o.burst(b.kind, p, b.v); const pop = b.m.userData.pop as T.InstancedMesh | undefined; if (pop) pop.visible = false; } b.spent = 1; p.y = floor; b.v.y *= -0.32; b.v.x *= 0.55; b.v.z *= 0.55; b.w.multiplyScalar(0.5);
            if (b.v.length() < 0.7) { b.spent = 2; b.v.set(0, 0, 0); break; }
          }
        }
        const s = b.w.length(); if (s > 0.01) b.m.quaternion.premultiply(turn.setFromAxisAngle(to.copy(b.w).multiplyScalar(1 / s), s * dt));
        if (b.spent) { // near the ground it comes to lie on its side
          to.set(0, 1, 0).applyQuaternion(b.m.quaternion); way.set(to.x, 0, to.z); if (way.lengthSq() < 0.01) way.set(1, 0, 0); way.normalize(); lie.setFromUnitVectors(to, way).multiply(b.m.quaternion);
          if (b.spent > 1) b.m.quaternion.copy(lie); else if (p.y < o.ground(p.x, p.z) + 0.3) b.m.quaternion.slerp(lie, 1 - Math.exp(-dt * 9));
        }
        if (b.t > LIE) { b.t = -1; b.m.visible = false; }
      }
    },
  };
};
