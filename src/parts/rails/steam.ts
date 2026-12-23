import * as T from "three";

import { dim } from "../../core/hour";
import { random } from "../../core/tools";

const MANY = 56;
export const buildSteam = () => {
  const g = new T.BufferGeometry(), at = new Float32Array(MANY * 3), look = new Float32Array(MANY * 3), r = random(88);
  g.setAttribute("position", new T.BufferAttribute(at, 3)); g.setAttribute("look", new T.BufferAttribute(look, 3));
  const m = dim(new T.ShaderMaterial({
    uniforms: { high: { value: 400 } }, transparent: true, depthWrite: false,
    vertexShader: "attribute vec3 look; varying vec2 vLook; uniform float high; void main() { vec4 p = modelViewMatrix * vec4( position, 1.0 ); vLook = look.yz; gl_Position = projectionMatrix * p; gl_PointSize = min( 900.0, look.x * projectionMatrix[1][1] * high / max( 0.2, -p.z ) ); }",
    fragmentShader: "varying vec2 vLook; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float a = vLook.y * 6.283, d = length( q ), lump = 0.13 * sin( atan( q.y, q.x ) * 3.0 + a ) + 0.09 * sin( q.x * 7.0 + a * 2.0 ) * sin( q.y * 6.0 - a ); float o = smoothstep( 1.0, 0.15, d + lump ) * vLook.x; if ( o < 0.004 ) discard; vec3 c = mix( vec3( 0.62, 0.66, 0.72 ), vec3( 1.25, 1.22, 1.16 ), smoothstep( -0.7, 0.8, -q.y - q.x * 0.5 + lump ) ); gl_FragColor = vec4( c, o ); }",
  }));
  const mesh = new T.Points(g, m), puffs = Array.from({ length: MANY }, () => ({ p: new T.Vector3(), v: new T.Vector3(), age: 9, life: 1, size: 0.2, thick: 0.4 }));
  mesh.name = "rails-steam"; mesh.frustumCulled = false; mesh.userData.moves = true;
  let next = 0;
  return {
    mesh,
    puff(p: T.Vector3, v: T.Vector3, size: number, life: number, thick: number) { const q = puffs[next]; next = (next + 1) % MANY; q.p.copy(p); q.v.copy(v).add(new T.Vector3((r() - 0.5) * 0.5, r() * 0.3, (r() - 0.5) * 0.5)); Object.assign(q, { age: 0, life, size, thick }); },
    step(dt: number, tall: number) {
      let any = false;
      puffs.forEach((q, i) => {
        q.age += dt;
        const t = q.age / q.life;
        if (t < 1) { any = true; q.v.multiplyScalar(Math.exp(-dt * 1.1)); q.v.y += dt * 0.35; q.p.addScaledVector(q.v, dt); }
        at.set([q.p.x, q.p.y, q.p.z], i * 3);
        look.set(t < 1 ? [q.size * (1 + t * 4.5), q.thick * (1 - t) ** 1.4 * Math.min(1, q.age * 12), i * 0.137] : [0, 0, 0], i * 3);
      });
      mesh.visible = any;
      m.uniforms.high.value = tall / 2;
      g.attributes.position.needsUpdate = g.attributes.look.needsUpdate = true;
    },
  };
};
