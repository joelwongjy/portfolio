import * as T from "three";

import { random } from "../core/tools";
import type { Ctx } from "../core/types";
import { flock } from "../parts/guest/birds";
import type { Ground } from "./model";

const HOMES: [number, number, number][] = [[1.7, -17.5, 7], [-1.6, -46, 8], [2.1, -71, 7]];

// Things that answer back: pigeons, soap bubbles and the splash from a puddle.
export const fun = (ctx: Ctx, ground: Ground, heard: (what: "wings" | "pop", x: number, z: number) => void) => {
  const group = new T.Group(), r = random(909), range = (a: number, b: number) => a + (b - a) * r();
  group.name = "fun"; group.userData.moves = true;
  let birds = flock(ctx, group, ground.height, HOMES, (x, z) => ground.kerb(x, z) > 0.35, (x, z) => heard("wings", x, z));
  const born = birds.birds.map((b) => ({ x: b.x, z: b.z, yaw: b.yaw }));

  // ---- bubbles, from two spots on the pavement
  const N = 54, ball = new T.SphereGeometry(1, 20, 14);
  const soap = new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { t: { value: 0 } },
    vertexShader: "varying vec3 n, e; varying float k; void main() { mat4 m = modelViewMatrix * instanceMatrix; vec4 p = m * vec4(position, 1.); n = normalize(mat3(m) * normal); e = normalize(-p.xyz); k = float(gl_InstanceID); gl_Position = projectionMatrix * p; }",
    fragmentShader: "uniform float t; varying vec3 n, e; varying float k; void main() { vec3 q = normalize(n); float f = pow(1. - max(0., dot(q, normalize(e))), 2.2), w = q.y * 3. + q.x * 2. + k + t * .6; vec3 film = .62 + .38 * cos(w * 1.6 + vec3(0., 2.1, 4.2)); float sun = pow(max(0., dot(q, normalize(vec3(-.5, .72, .48)))), 90.) + .55 * pow(max(0., dot(q, normalize(vec3(.4, -.6, .7)))), 60.); gl_FragColor = vec4(film * (.55 + f) + sun * 3., clamp(f * .72 + .05 + sun, 0., 1.)); }",
  });
  const drops = new T.InstancedMesh(ball, soap, N); drops.frustumCulled = false; drops.renderOrder = 6; group.add(drops);
  const FROM: [number, number, number][] = [[5.4, -33, -1], [-5.2, -59.5, 1]];
  const bubbles = Array.from({ length: N }, (_, i) => ({ i, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, size: 0, age: 0, life: 1, gone: 0 }));
  const blow = (b: (typeof bubbles)[number], age: number) => { const [x, z, d] = FROM[b.i % 2]; Object.assign(b, { x: x + range(-0.2, 0.2), y: 1.35 + range(-0.1, 0.25), z: z + range(-0.4, 0.4), vx: d * range(0.35, 1), vy: range(0.02, 0.24), vz: range(-0.55, 0.55), size: range(0.03, 0.085), life: range(6, 11), age, gone: 0 }); b.x += b.vx * age; b.y += b.vy * age; b.z += b.vz * age; };

  // ---- drops thrown up by the wheels
  const M = 120, wet = new T.MeshStandardMaterial({ color: "#b9cbd8", roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.75 }), spray = new T.InstancedMesh(new T.SphereGeometry(1, 7, 5), wet, M);
  spray.frustumCulled = false; spray.castShadow = false; group.add(spray);
  const beads = Array.from({ length: M }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, size: 0, on: false }));
  let turn = 0, live = 0;
  const m = new T.Matrix4(), q = new T.Quaternion(), at = new T.Vector3(), big = new T.Vector3(), way = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  const lay = () => { birds.birds.forEach((b, i) => Object.assign(b, { ...born[i], state: "peck", t: i * 0.4, v: 0 })); bubbles.forEach((b) => blow(b, range(0, 8))); beads.forEach((b) => (b.on = false)); live = 1; };
  lay();
  return {
    group, lay,
    splash(x: number, z: number, heading: number, speed: number) {
      const y = ground.height(x, z), [c, n] = [Math.cos(heading), Math.sin(heading)];
      for (let i = 0; i < 26; i++) {
        const b = beads[(turn = (turn + 1) % M)], side = i % 2 ? 1 : -1, out = range(0.5, 2.3) * (speed / 8), fore = range(0, 0.7) * speed;
        Object.assign(b, { x: x + c * side * 0.25, y: y + 0.03, z: z - n * side * 0.25, vx: c * side * out - n * fore, vz: -n * side * out - c * fore, vy: range(0.9, 2.7) * (speed / 8), size: range(0.004, 0.013), on: true });
      }
      live = 1;
    },
    update(dt: number, s: { x: number; z: number; heading: number; speed: number; horn: number }) {
      if (s.horn > 0.5) birds.update(0.0001, [{ x: s.x, z: s.z, fast: 8.5 }], [], null);
      birds.update(dt, [{ x: s.x - Math.sin(s.heading) * 0.8, z: s.z - Math.cos(s.heading) * 0.8, fast: Math.abs(s.speed) * 0.34 }], [], ctx.crumbs ?? null);
      soap.uniforms.t.value += dt;
      for (const b of bubbles) {
        b.age += dt;
        b.x += (b.vx * Math.exp(-b.age * 0.12) + Math.sin(b.age * 1.3 + b.i) * 0.08) * dt; b.y += (b.vy + Math.sin(b.age * 1.9 + b.i * 2) * 0.09) * dt; b.z += (b.vz + Math.cos(b.age * 1.1 + b.i) * 0.1) * dt;
        const near = Math.hypot(b.x - s.x, b.z - s.z) < 0.42 && b.y < 1.6;
        if (!b.gone && (near || b.age > b.life)) { b.gone = 0.001; if (near) heard("pop", b.x, b.z); }
        if (b.gone) { b.gone += dt; if (b.gone > 0.09) blow(b, 0); }
        const swell = Math.min(1, b.age * 3) * (b.gone ? 1 + b.gone * 9 : 1) * (b.gone > 0.06 ? 0 : 1), wob = Math.sin(b.age * 5 + b.i) * 0.04;
        drops.setMatrixAt(b.i, m.compose(at.set(b.x, b.y, b.z), q.identity(), big.set(b.size * swell * (1 + wob), b.size * swell * (1 - wob), b.size * swell)));
      }
      drops.instanceMatrix.needsUpdate = true;
      if (!live) return;
      live = 0;
      beads.forEach((b, i) => {
        if (b.on) { live = 1; b.vy -= 9.8 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; if (b.y < ground.height(b.x, b.z) && b.vy < 0) b.on = false; }
        const v = Math.hypot(b.vx, b.vy, b.vz);
        spray.setMatrixAt(i, b.on ? m.compose(at.set(b.x, b.y, b.z), q.setFromUnitVectors(up, way.set(b.vx, b.vy, b.vz).divideScalar(v || 1)), big.set(b.size, b.size * (1 + v * 0.55), b.size)) : m.makeScale(0, 0, 0));
      });
      spray.instanceMatrix.needsUpdate = true;
    },
  };
};
