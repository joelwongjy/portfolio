import * as T from "three";

import { dim } from "../../core/hour";
import { SUN } from "../../core/tools";
import type { Ctx } from "../../core/types";
import type { Tree } from "./horizon";
import { f, glsl, SUN_COLOUR, SUN_POWER } from "./tune";

export const buildTrees = (ctx: Ctx, list: Tree[]) => {
  const plane = new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), g = new T.InstancedBufferGeometry();
  g.index = plane.index;
  g.setAttribute("position", plane.attributes.position);
  g.setAttribute("uv", plane.attributes.uv);
  const spot = new Float32Array(list.length * 4), look = new Float32Array(list.length * 4), flat = new T.Vector2(SUN.x, SUN.z).normalize();
  list.forEach((t, i) => {
    const v = new T.Vector2(t.x, t.z + (t.z < -96 ? 185 : 24)).normalize(), front = -v.dot(flat), side = -v.y * flat.x + v.x * flat.y;
    const lit = T.MathUtils.smoothstep(front, -0.25, 0.25), flip = lit > 0.5 ? (side > 0 ? -1 : 1) : side < 0 ? -1 : 1;
    spot.set([t.x, t.y, t.z, t.size], i * 4);
    look.set([t.cell, flip, lit, ((i * 0.618) % 1) * 0.5 + 0.75], i * 4);
  });
  g.setAttribute("spot", new T.InstancedBufferAttribute(spot, 4));
  g.setAttribute("look", new T.InstancedBufferAttribute(look, 4));
  g.instanceCount = list.length;
  const map = ctx.tex("light/trees.webp", { srgb: true, clamp: true }), lit = ctx.tex("light/trees_lit.webp", { srgb: true, clamp: true });
  const sun = SUN_COLOUR.clone().multiplyScalar(SUN_POWER / Math.PI);
  const m = dim(new T.ShaderMaterial({
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, {}]),
    vertexShader: /* glsl */ `
      #include <common>
      #include <fog_pars_vertex>
      attribute vec4 spot, look; varying vec2 vUv; varying vec4 vLook; varying float vHigh;
      void main() {
        vec2 way = normalize(spot.xz - cameraPosition.xz);
        vec3 p = vec3(spot.x - way.y * position.x * spot.w, spot.y + position.y * spot.w, spot.z + way.x * position.x * spot.w);
        float cell = look.x; vec2 q = vec2(mix(uv.x, 1.0 - uv.x, step(look.y, 0.0)), uv.y);
        q = clamp(q, 0.006, 0.994);
        vUv = vec2((mod(cell, 4.0) + q.x) / 4.0, 1.0 - (floor(cell / 4.0) + 1.0 - q.y) / 2.0);
        vLook = look; vHigh = position.y;
        vec4 mvPosition = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: /* glsl */ `
      #include <common>
      #include <fog_pars_fragment>
      uniform sampler2D map, lit; varying vec2 vUv; varying vec4 vLook; varying float vHigh;
      void main() {
        vec4 c = texture2D(map, vUv); vec3 l = texture2D(lit, vUv).rgb;
        float a = clamp((c.a - 0.42) / max(fwidth(c.a), 1e-3) + 0.5, 0.0, 1.0);
        if (a < 0.02) discard;
        float near = mix(l.b, l.g, vLook.z), through = mix(l.g, l.b, vLook.z);
        vec3 leaf = c.rgb * vec3(1.14, 1.32, 0.86) * mix(vec3(1.0), vec3(1.14, 1.0, 0.82), fract(vLook.w * 7.0)) * vLook.w;
        vec3 o = leaf * (${glsl([sun.r, sun.g, sun.b])} * (near * 1.25 + through * 0.3) + vec3(0.32, 0.4, 0.48) * l.r * mix(0.55, 1.0, vHigh) + vec3(0.05, 0.055, 0.035));
        gl_FragColor = vec4(o, a);
        #include <fog_fragment>
      }`,
    side: T.DoubleSide, fog: true, alphaToCoverage: true,
  }));
  m.uniforms.map = { value: map };
  m.uniforms.lit = { value: lit };
  const mesh = new T.Mesh(g, m);
  mesh.frustumCulled = false;
  mesh.name = `trees ${f(list.length)}`;
  return mesh;
};
