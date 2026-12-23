import * as T from "three";

import { dim } from "../../core/hour";
import { SUN } from "../../core/tools";
import type { Ctx } from "../../core/types";

const MOST = 90;
export const soap = (ctx: Ctx, group: T.Group) => {
  const list = Array.from({ length: MOST }, () => ({ on: false, at: new T.Vector3(), v: new T.Vector3(), r: 0.02, t: 0, long: 1 }));
  const mesh = new T.InstancedMesh(new T.IcosahedronGeometry(1, 3), dim(new T.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: "varying vec3 vN, vE; varying float vK; void main() { vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.); vN = normalize(mat3(instanceMatrix) * normal); vE = normalize(cameraPosition - w.xyz); vK = instanceMatrix[3].x * 7. + instanceMatrix[3].y * 3.; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `varying vec3 vN, vE; varying float vK; void main() { vec3 n = normalize(vN); float f = pow(1. - abs(dot(n, normalize(vE))), 2.2); vec3 film = .5 + .5 * cos(6.283 * (vec3(0., .33, .67) + f * 1.6 + n.y * .5 + vK * .1)); vec3 r = reflect(-normalize(vE), n); float sky = smoothstep(.1, .9, r.y), spot = pow(max(dot(r, vec3(${SUN.toArray().map((v) => v.toFixed(4)).join(",")})), 0.), 260.); gl_FragColor = vec4(mix(vec3(.75, .88, 1.) * (.5 + sky), film * 1.5, .55) + spot * 9., clamp(f * .85 + .05 + sky * f * .2 + spot, 0., 1.)); }`,
  })), MOST);
  mesh.frustumCulled = false;
  mesh.userData.moves = true;
  mesh.renderOrder = 3;
  group.add(mesh);
  const m = new T.Matrix4(), q = new T.Quaternion(), s = new T.Vector3();
  let live = 0;
  return {
    puff(x: number, y: number, z: number, dx: number, dz: number, n: number) {
      for (const b of list) {
        if (b.on || n-- <= 0) continue;
        Object.assign(b, { on: true, t: 0, r: 0.012 + Math.random() ** 2 * 0.032, long: 2.4 + Math.random() * 4.5 });
        b.at.set(x + (Math.random() - 0.5) * 0.06, y + (Math.random() - 0.5) * 0.06, z + (Math.random() - 0.5) * 0.06);
        b.v.set(dx * (0.7 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.35, 0.15 + Math.random() * 0.35, dz * (0.7 + Math.random() * 0.8) + (Math.random() - 0.5) * 0.35);
      }
    },
    update(dt: number) {
      live = 0;
      for (const b of list) {
        if (!b.on) continue;
        if ((b.t += dt) > b.long) { b.on = false; continue; }
        const t = ctx.time + b.long * 9, k = Math.exp(-dt * 1.3);
        b.v.x = b.v.x * k + (0.16 + Math.sin(t * 0.9) * 0.16) * (1 - k);
        b.v.z = b.v.z * k + (-0.08 + Math.cos(t * 0.8) * 0.16) * (1 - k);
        b.v.y = b.v.y * k + (0.16 + Math.sin(t * 1.4) * 0.12) * (1 - k);
        b.at.addScaledVector(b.v, dt);
        const grow = Math.min(1, b.t * 9), wob = Math.sin(t * 11) * 0.04 * Math.exp(-b.t);
        mesh.setMatrixAt(live++, m.compose(b.at, q, s.set(b.r * grow * (1 + wob), b.r * grow * (1 - wob), b.r * grow)));
      }
      mesh.count = live;
      mesh.visible = live > 0;
      mesh.instanceMatrix.needsUpdate = true;
    },
    get live() { return live; },
  };
};
