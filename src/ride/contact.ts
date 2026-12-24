import * as T from "three";

import type { RiderState } from "./rider-types";
import type { Ground } from "./model";

const WHEELS = [[-0.245, -0.43], [0.245, -0.43], [-0.25, 0.4], [0.25, 0.4]];

// The dark that gathers under the scooter: tight at each tyre, soft beneath the floor. It lies on the road, so a lifted wheel leaves it behind.
export const contact = (ground: Ground) => {
  const flat = new T.PlaneGeometry(1.5, 2.1, 6, 8).rotateX(-Math.PI / 2), at = flat.attributes.position as T.BufferAttribute, plan = Float32Array.from(at.array);
  flat.setAttribute("plan", new T.BufferAttribute(plan, 3)); at.setUsage(T.DynamicDrawUsage);
  const skin = new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, uniforms: { lift: { value: 0 } },
    vertexShader: "attribute vec3 plan; varying vec2 v; void main() { v = plan.xz; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
    fragmentShader: `uniform float lift; varying vec2 v;
      float tyre(vec2 p, vec2 at, float k) { vec2 d = (p - at) / vec2(.075, .13); return k * exp(-dot(d, d)); }
      void main() {
        vec2 q = max(abs(v - vec2(0., .02)) - vec2(.12, .42), 0.); float under = .62 * exp(-dot(q, q) * 26.);
        float t = ${WHEELS.map(([x, z]) => `tyre(v, vec2(${x.toFixed(3)}, ${z.toFixed(3)}), 1. - .8 * clamp(lift * ${x > 0 ? "1." : "-1."}, 0., 1.))`).join(" + ")};
        gl_FragColor = vec4(.012, .013, .018, 1. - (1. - under) * (1. - min(t, 1.) * .8));
      }`,
  });
  const mesh = new T.Mesh(flat, skin);
  mesh.name = "ride/contact"; mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.userData.moves = true;
  return {
    mesh,
    update(s: RiderState, lift: number) {
      const c = Math.cos(s.heading), n = Math.sin(s.heading);
      for (let i = 0; i < at.count; i++) { const a = plan[i * 3], b = plan[i * 3 + 2], x = s.x + c * a + n * b, z = s.z - n * a + c * b; at.setXYZ(i, x, ground.height(x, z) + 0.006, z); }
      at.needsUpdate = true;
      skin.uniforms.lift.value = lift * 12;
    },
  };
};
