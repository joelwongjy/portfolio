import * as T from "three";

import type { Ctx } from "../../core/types";

const vary = `
varying vec3 vSeat;
varying vec3 vSeatN;`;

export const grained = (ctx: Ctx, m: T.MeshStandardMaterial, metres = 0.034, amount = 0.55, file = "grain") => {
  const map = ctx.tex(`scooter/${file}.webp`);
  m.onBeforeCompile = (s) => {
    s.uniforms.uGrain = { value: map };
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>${vary}`).replace("#include <begin_vertex>", "#include <begin_vertex>\nvSeat = position;\nvSeatN = normal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>${vary}\nuniform sampler2D uGrain;\nuniform mat3 normalMatrix;`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
      {
        vec3 an = abs(normalize(vSeatN));
        float far = smoothstep(1.6, 0.5, length(vViewPosition));
        float k = ${amount.toFixed(2)} * smoothstep(0.32, 0.46, roughnessFactor) * far;
        vec3 p = vSeat / ${metres.toFixed(4)};
        vec3 off;
        if (an.y > an.x && an.y > an.z) { vec2 g = texture2D(uGrain, p.xz).xy * 2.0 - 1.0; off = vec3(g.x, 0.0, g.y); }
        else if (an.x > an.z) { vec2 g = texture2D(uGrain, p.zy).xy * 2.0 - 1.0; off = vec3(0.0, g.y, g.x); }
        else { vec2 g = texture2D(uGrain, p.xy).xy * 2.0 - 1.0; off = vec3(g.x, g.y, 0.0); }
        normal = normalize(normal + normalMatrix * off * k);
      }`);
  };
  m.customProgramCacheKey = () => `${file}${metres}${amount}`;
  return m;
};

export const atlas = (ctx: Ctx, name: string) => {
  const map = ctx.tex(`scooter/${name}_c.webp`, { srgb: true }), orm = ctx.tex(`scooter/${name}_o.webp`);
  for (const t of [map, orm]) t.flipY = false;
  return new T.MeshStandardMaterial({ map, aoMap: orm, roughnessMap: orm, metalnessMap: orm, roughness: 1, metalness: 1, aoMapIntensity: 1 });
};

export const skin = (ctx: Ctx) => {
  const [map, normalMap, roughnessMap] = [ctx.tex("scooter/skin_c.webp", { srgb: true }), ctx.tex("scooter/skin_n.webp"), ctx.tex("scooter/skin_r.webp")];
  for (const t of [map, normalMap, roughnessMap]) t.flipY = false;
  const m = new T.MeshStandardMaterial({ map, normalMap, roughnessMap, roughness: 1, metalness: 0, normalScale: new T.Vector2(0.8, 0.8) });
  m.onBeforeCompile = (s) => {
    const lights = T.ShaderChunk.lights_physical_pars_fragment.replace("reflectedLight.directDiffuse += irradiance * diffuseBRDF * ( 1.0 - F );", `
      float turn = dot(geometryNormal, directLight.direction);
      vec3 soak = saturate((vec3(turn) + vec3(0.22, 0.07, 0.04)) / vec3(1.22, 1.07, 1.04));
      reflectedLight.directDiffuse += mix(vec3(dotNL), soak, 0.8) * directLight.color * diffuseBRDF * (1.0 - F);`);
    s.fragmentShader = s.fragmentShader.replace("#include <lights_physical_pars_fragment>", lights);
  };
  m.customProgramCacheKey = () => "skin";
  return m;
};

export const cloth = (ctx: Ctx) => new T.MeshStandardMaterial({ map: ctx.tex("scooter/weave_color.webp", { srgb: true }), normalMap: ctx.tex("scooter/weave_normal.webp"), normalScale: new T.Vector2(0.9, 0.9), roughness: 0.93, vertexColors: true, color: new T.Color(1.25, 1.2, 1.12), side: T.DoubleSide });

export const legs = (ctx: Ctx) => {
  const map = ctx.tex("scooter/legs_c.webp", { srgb: true }), normalMap = ctx.tex("scooter/legs_n.webp");
  for (const t of [map, normalMap]) t.flipY = false;
  return grained(ctx, new T.MeshStandardMaterial({ map, normalMap, roughness: 0.8 }), 0.07, 0.6, "weave_normal");
};
