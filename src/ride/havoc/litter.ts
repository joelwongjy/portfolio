import * as T from "three";

import type { Ground } from "../model";

/** Rubbish: balls of paper and paper cups, thrown about by whatever held them. One pool of each, and the oldest is used again. */
type Bit = { x: number; y: number; z: number; vx: number; vy: number; vz: number; q: T.Quaternion; w: T.Vector3; s: number; on: boolean; age: number };
export const litter = (ground: Ground, few: boolean) => {
  const group = new T.Group(), N = few ? 22 : 48; group.name = "havoc/litter"; group.userData.moves = true;
  const ball = new T.IcosahedronGeometry(0.036, 1); { const p = ball.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.72 + 0.42 * Math.abs(Math.sin(p.getX(i) * 913 + p.getY(i) * 517 + p.getZ(i) * 377)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k); } ball.computeVertexNormals(); }
  const cup = new T.LatheGeometry([[0.001, -0.05], [0.027, -0.05], [0.037, 0.045], [0.039, 0.05], [0.036, 0.05], [0.0255, -0.044], [0.001, -0.044]].map(([x, y]) => new T.Vector2(x, y)), 12);
  const make = (g: T.BufferGeometry, skin: T.Material, name: string) => { const mesh = new T.InstancedMesh(g, skin, N); mesh.name = name; mesh.frustumCulled = false; mesh.castShadow = !few; mesh.receiveShadow = true; mesh.count = 0; mesh.setColorAt(0, new T.Color("#fff")); group.add(mesh); return { mesh, next: 0, live: 0, bits: Array.from({ length: N }, (): Bit => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, q: new T.Quaternion(), w: new T.Vector3(), s: 0, on: false, age: 0 })) }; };
  const rolls = make(ball, new T.MeshStandardMaterial({ roughness: 0.92 }), "havoc/paper"), cups = make(cup, new T.MeshStandardMaterial({ roughness: 0.75, side: T.DoubleSide }), "havoc/cups");
  const m = new T.Matrix4(), at = new T.Vector3(), size = new T.Vector3(), turn = new T.Quaternion(), ax = new T.Vector3(), c = new T.Color(), R = () => Math.random() - 0.5;
  return {
    group,
    /** n of them from a place, on its way at (vx, vz), spread over `wide` metres */
    toss(kind: "paper" | "cup" | "soil", n: number, x: number, y: number, z: number, vx: number, vz: number, wide = 0.15) {
      const p = kind === "cup" ? cups : rolls, tones = kind === "cup" ? ["#c7bfae", "#a23a34", "#c7bfae", "#3d5f78"] : kind === "soil" ? ["#3a2a1e", "#4a3626"] : ["#c9c3b4", "#b79f74", "#a5483f", "#d2cdbf", "#6f8597"];
      for (let i = 0; i < n; i++) { const k = p.next++ % N, b = p.bits[k]; Object.assign(b, { x: x + R() * wide * 2, y: y + R() * wide, z: z + R() * wide * 2, vx: vx * (0.5 + Math.random() * 0.7) + R() * 2.4, vy: 0.8 + Math.random() * 1.9, vz: vz * (0.5 + Math.random() * 0.7) + R() * 2.4, s: 0.8 + Math.random() * 0.6, on: true, age: 0 }); b.w.set(R(), R(), R()).multiplyScalar(26); p.mesh.setColorAt(k, c.set(tones[Math.floor(Math.random() * tones.length)])); p.mesh.instanceColor!.needsUpdate = true; }
      p.live = 1;
    },
    update(dt: number, s: { x: number; z: number; vx: number; vz: number }) {
      const quick = Math.hypot(s.vx, s.vz);
      for (const p of [rolls, cups]) {
        if (!p.next) continue; const busy = p.live; if (quick > 1.5) for (const b of p.bits) if (!b.on && b.s && Math.abs(b.x - s.x) < 0.5 && Math.abs(b.z - s.z) < 0.7) { b.on = true; b.vx = s.vx * 0.7 + R() * 1.6; b.vz = s.vz * 0.7 + R() * 1.6; b.vy = 0.8 + Math.random(); b.w.set(R(), R(), R()).multiplyScalar(22); p.live = 1; }
        if (!busy && !p.live) continue; p.live = 0;
        p.bits.forEach((b, i) => {
          b.age += dt; if (b.on) {
            p.live = 1; const air = Math.exp(-dt * 1.3), r = (p === cups ? 0.036 : 0.026) * b.s; b.vy -= 9.81 * dt; b.vx *= air; b.vz *= air; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const w = b.w.length(); if (w > 0.01) b.q.premultiply(turn.setFromAxisAngle(ax.copy(b.w).divideScalar(w), w * dt));
            const floor = ground.height(b.x, b.z) + r; if (b.y < floor) { b.y = floor; if (b.vy < -0.8) { b.vy *= -0.3; b.vx *= 0.65; b.vz *= 0.65; b.w.multiplyScalar(0.6); } else { b.vy = 0; const f = Math.exp(-dt * 2.6); b.vx *= f; b.vz *= f; b.w.set(b.vz / r, b.w.y * f, -b.vx / r); if (Math.hypot(b.vx, b.vz) < 0.12) b.on = false; } }
          }
          p.mesh.setMatrixAt(i, m.compose(at.set(b.x, b.y, b.z), b.q, size.setScalar(b.s)));
        });
        p.mesh.count = N; p.mesh.instanceMatrix.needsUpdate = true;
      }
    },
    sweep(gone: (x: number, z: number) => boolean) { for (const p of [rolls, cups]) for (const b of p.bits) if (b.s && !b.on && b.age > 25 && gone(b.x, b.z)) { b.s = 0; b.y = -9; p.live = 1; } },
    reset() { for (const p of [rolls, cups]) { for (const b of p.bits) Object.assign(b, { s: 0, y: -9, on: false }); p.mesh.count = 0; p.live = 0; p.next = 0; } },
  };
};
