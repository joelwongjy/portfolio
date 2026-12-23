import * as T from "three";

import type { Ctx } from "../../core/types";

export const WOOD = 0, IRON = 1, PLAIN = 2, LIT = 3;
export const timber = (ctx: Ctx) => {
  const m = new T.MeshStandardMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uWood: { value: ctx.tex("shops/tex/wood_floor_color.webp", { srgb: true }) }, uWear: { value: ctx.tex("dome/cliff.webp") } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aKind; varying vec4 vKind; varying vec2 vMap;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKind = aKind; vMap = uv;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform sampler2D uWood, uWear; varying vec4 vKind; varying vec2 vMap; float gLit = 0., gMetal = 0.;")
      .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
  float kind = floor(vKind.z * 5.1 + .5);
  vec2 q = vMap + vKind.x * vec2(7.3, 3.1);
  float wear = texture2D(uWear, q * .37).r;
  if (kind < .5) { vec3 g = texture2D(uWood, q * vec2(.9, .55)).rgb; float l = dot(g, vec3(.33)); diffuseColor.rgb *= mix(.45, 1.5, smoothstep(.02, .32, l)) * mix(.75, 1.15, wear); }
  else if (kind < 1.5) { diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.17, .062, .026), smoothstep(.42, .7, wear) * .75); gMetal = .55 * (1. - smoothstep(.42, .7, wear)); }
  else if (kind < 2.5) diffuseColor.rgb *= mix(.72, 1.1, wear);
  else gLit = 1.;
  diffuseColor.rgb *= vKind.y;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(vKind.w, .12, 1.);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = gMetal;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * gLit * 1.6;");
  };
  m.customProgramCacheKey = () => "mine-timber";
  return m;
};
