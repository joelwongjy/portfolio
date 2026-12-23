import * as T from "three";

import type { Ctx } from "../../core/types";
import { HEAD, VERTEX } from "../track/mats";

export const WET = 0, METAL = 1, STEEL = 2, FLOOR = 3, GLOW = 4, RUBBER = 5;

export const buildMaterial = (ctx: Ctx, own = false) => {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uGrit = { value: ctx.tex("upper/tex/painted_plaster_wall_color.webp") };
    for (const [a, b] of VERTEX) s.vertexShader = s.vertexShader.replace(a, own ? b.replace("(modelMatrix * vec4(transformed, 1.0)).xyz", "transformed").replace("mat3(modelMatrix) * objectNormal", "objectNormal") : b);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", HEAD)
      .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
        float kind = vKind.z * 5.1, raw = step(kind, 0.5), metal = step(0.5, kind) * step(kind, 1.5), steel = step(1.5, kind) * step(kind, 2.5), slab = step(2.5, kind) * step(kind, 3.5), glow = step(3.5, kind) * step(kind, 4.5), gum = step(4.5, kind);
        vec3 wn = normalize(vWn);
        float fine = 1.0 + (grit(vWp * 1.3) / 0.64 - 1.0) * 3.0, mid = cloud(vWp * 1.1 + 40.0), wide = cloud(vWp * 0.21 + 90.0), chip = cloud(vWp * 9.0 + 12.0);
        float side = 1.0 - abs(wn.y), drip = cloud(vec3((vWp.x + vWp.z) * 4.7, vWp.y * 0.35, 7.0));
        vec3 dirt = vec3(1.0);
        dirt *= mix(vec3(1.0), vec3(0.74, 0.7, 0.63), smoothstep(0.55, 0.3, mid * 0.6 + wide * 0.4) * raw);
        dirt *= mix(vec3(1.0), vec3(0.6, 0.57, 0.52), smoothstep(0.48, 0.24, drip) * side * (raw * 0.8 + metal * 0.45));
        dirt *= mix(1.0, mix(0.82, 1.12, clamp(fine - 0.5, 0.0, 1.0)), raw + slab * 0.9);
        dirt *= mix(vec3(1.0), mix(vec3(0.8, 0.78, 0.74), vec3(1.05), smoothstep(0.28, 0.6, mid)), metal);
        float bare = smoothstep(0.8, 0.835, chip * 0.72 + mid * 0.34) * metal;
        float path = smoothstep(0.36, 0.62, wide), spot = smoothstep(0.7, 0.76, cloud(vWp * 6.3 + 3.0));
        dirt *= mix(vec3(1.0), mix(vec3(0.72, 0.72, 0.7), vec3(1.12, 1.11, 1.07), path) * (1.0 - spot * 0.32), slab);
        dirt *= mix(vec3(1.0), mix(vec3(0.8), vec3(1.25), smoothstep(0.35, 0.65, mid)), gum);
        dirt *= mix(vec3(1.0), mix(vec3(0.82, 0.8, 0.77), vec3(1.06), smoothstep(0.3, 0.6, mid)), steel);
        diffuseColor.rgb = mix(diffuseColor.rgb * dirt, vec3(0.2, 0.13, 0.09), bare * 0.75) * vKind.y;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(vKind.w * mix(1.12, 0.88, clamp(fine - 0.5, 0.0, 1.0)) - slab * path * 0.16 + bare * 0.3, 0.12, 1.0);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = steel * 0.55;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * glow * 0.9;")
      .replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
        { float h = grit(vWp * 2.1) * (0.014 * raw + 0.006 * slab); vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); normal = normalize(abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }`);
  };
  m.customProgramCacheKey = () => `stations-build-${own}`;
  return m;
};

export const meshMaterial = () => {
  const m = new T.MeshStandardMaterial({ color: "#a9adab", roughness: 0.5, metalness: 0.3, side: T.DoubleSide, transparent: true, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vRun;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvRun = uv;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vRun;").replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
      vec2 q = vRun / 0.042, w = max(fwidth(q), vec2(0.0001)), d = abs(fract(q - 0.5) - 0.5), line = clamp((0.075 + w * 0.5 - d) / w, 0.0, 1.0);
      float wire = max(line.x, line.y), far = clamp(max(w.x, w.y) * 1.4, 0.0, 1.0);
      diffuseColor.a = mix(wire, 0.27, far);`);
  };
  m.customProgramCacheKey = () => "stations-mesh";
  return m;
};

export const beltMaterial = () => {
  const m = new T.MeshStandardMaterial({ color: "#26262a", roughness: 0.82, side: T.DoubleSide });
  const run = { value: 0 };
  m.onBeforeCompile = (s) => {
    s.uniforms.uRun = run;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vRun; attribute float way;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvRun = vec3(uv, way);");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vRun; uniform float uRun;").replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
      float along = vRun.x - uRun * vRun.z, w = fwidth(vRun.y / 0.019), rib = mix(smoothstep(0.2, 0.34, abs(fract(vRun.y / 0.019) - 0.5)), 0.5, clamp(w * 1.2, 0.0, 1.0));
      float lap = fract(along / 7.3), seam = smoothstep(0.004, 0.0015, abs(lap - 0.5)), mark = step(abs(fract(along / 1.22) - 0.5), 0.02);
      float worn = 0.5 + 0.5 * sin(along * 2.1 + sin(along * 0.71) * 3.0);
      diffuseColor.rgb = mix(vec3(0.014), vec3(0.052, 0.051, 0.05), rib) * (0.8 + 0.4 * worn) + seam * 0.05 + mark * vec3(0.11, 0.1, 0.075) * (0.5 + 0.5 * worn);`);
  };
  m.customProgramCacheKey = () => "stations-belt";
  return { material: m, run };
};
