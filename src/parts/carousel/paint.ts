import * as T from "three";

const head = `
varying vec4 vTone;
varying vec4 vFinish;
varying vec2 vSheet;
varying vec3 vDye;`;

export const paint = (map: T.Texture) => {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSheet = { value: map };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec4 tone;\nattribute vec4 finish;\nattribute vec2 sheet;${head}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
      vTone = tone; vFinish = finish; vSheet = sheet; vDye = vec3(1.0);
      #ifdef USE_BATCHING_COLOR
      vDye = getBatchingColor(getIndirectIndex(gl_DrawID)).rgb;
      #endif`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform sampler2D uSheet;${head}`)
      .replace("#include <color_fragment>", `
      float kind = floor(vFinish.w * 12.75 + 0.5), shade = vTone.a;
      vec3 base = vTone.rgb * vTone.rgb, glow = vec3(0.0);
      if (kind == 3.0) base *= texture2D(uSheet, vSheet).rgb;
      if (kind == 4.0) glow = base * 1.5 * vDye.r;
      if (kind == 7.0) base = vDye;
      if (kind == 8.0) base = mix(vDye.brg, vDye.gbr, 0.25) * 0.8 + 0.02;
      base *= mix(vec3(0.86, 0.8, 0.76), vec3(1.0), smoothstep(0.1, 0.8, shade));
      diffuseColor.rgb = base;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(vFinish.x, 0.05, 1.0);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vFinish.y;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = glow;")
      .replace("#include <aomap_fragment>", `
      reflectedLight.indirectDiffuse *= shade;
      reflectedLight.indirectSpecular *= mix(shade * shade, 1.0, 0.2);
      reflectedLight.directDiffuse *= mix(0.5, 1.0, smoothstep(0.0, 0.5, shade));`);
  };
  m.customProgramCacheKey = () => "carousel-paint";
  return m;
};
