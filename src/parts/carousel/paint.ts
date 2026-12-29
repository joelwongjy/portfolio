import * as T from "three";

const head = `
varying vec4 vTone;
varying vec4 vFinish;
varying vec2 vSheet;
varying vec4 vDye;
varying vec3 vBit;`;

export const paint = (map: T.Texture) => {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSheet = { value: map };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec4 tone;\nattribute vec4 finish;\nattribute vec2 sheet;${head}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
      vTone = tone; vFinish = finish; vSheet = sheet; vDye = vec4(1.0); vBit = position;
      #ifdef USE_BATCHING_COLOR
      vDye = getBatchingColor(getIndirectIndex(gl_DrawID));
      #endif`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform sampler2D uSheet;${head}
      float dot3(vec3 p) { return fract(sin(dot(p, vec3(12.99, 78.23, 37.72))) * 43758.55); }
      float soft3(vec3 p) { vec3 i = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); vec2 o = vec2(0.0, 1.0);
        return mix(mix(mix(dot3(i), dot3(i + o.yxx), f.x), mix(dot3(i + o.xyx), dot3(i + o.yyx), f.x), f.y), mix(mix(dot3(i + o.xxy), dot3(i + o.yxy), f.x), mix(dot3(i + o.xyy), dot3(i + o.yyy), f.x), f.y), f.z); }
      // eight painted coats: bay, chestnut, dapple grey, palomino, black, piebald, blue roan, ivory
      vec3 coat(int n, float part) {
        vec3 body = n == 0 ? vec3(0.098, 0.036, 0.017) : n == 1 ? vec3(0.205, 0.068, 0.028) : n == 2 ? vec3(0.300, 0.310, 0.325) : n == 3 ? vec3(0.560, 0.330, 0.125) : n == 4 ? vec3(0.022, 0.020, 0.021) : n == 5 ? vec3(0.660, 0.600, 0.490) : n == 6 ? vec3(0.135, 0.160, 0.185) : vec3(0.690, 0.650, 0.560);
        vec3 mane = n == 1 ? vec3(0.560, 0.390, 0.190) : n == 3 || n == 7 ? vec3(0.700, 0.640, 0.510) : n == 2 ? vec3(0.110, 0.115, 0.125) : n == 5 ? vec3(0.210, 0.075, 0.030) : vec3(0.020, 0.017, 0.016);
        if (part > 10.5) return mix(body * 0.45, vec3(0.16, 0.085, 0.07), 0.45);
        mane *= 0.8 + 0.4 * soft3(vBit * vec3(30.0, 9.0, 30.0));
        // the hair thins out down the side of the neck in place of ending at a hard edge
        float hair = vBit.z > 0.3 || vBit.z < -0.42 ? 1.0 : smoothstep(0.0, 0.09, dot(vBit.zy - vec2(-0.24, 0.34), vec2(0.82, 0.57)) + 0.05 * (soft3(vBit * vec3(60.0, 14.0, 40.0)) - 0.5));
        if (part > 9.5 && hair > 0.995) return mane;
        float sock = max(smoothstep(-0.40, -0.47, vBit.y + 0.05 * soft3(vBit * 20.0)), smoothstep(-0.22, -0.28, vBit.y) * smoothstep(-0.42, -0.5, vBit.z));
        if (n == 2) { float d = soft3(vBit * 17.0) * 0.65 + soft3(vBit * 31.0) * 0.35; body = mix(body * 0.72, vec3(0.62, 0.62, 0.60), smoothstep(0.46, 0.62, d) * smoothstep(-0.35, 0.0, vBit.y)); }
        if (n == 5) body = mix(body, vec3(0.235, 0.080, 0.030), smoothstep(0.50, 0.54, soft3(vBit * 4.3 + 3.1) * 0.8 + soft3(vBit * 11.0) * 0.2));
        if (n == 6) body = mix(body, vec3(0.42, 0.44, 0.46), smoothstep(0.60, 0.80, soft3(vBit * 95.0)) * 0.45);
        body = mix(body * 0.82, body * 1.12, smoothstep(-0.3, 0.2, vBit.y));
        if (part > 9.5) return mix(body, mane, hair);
        return mix(body, n == 0 || n == 2 || n == 6 ? vec3(0.025, 0.021, 0.020) : vec3(0.690, 0.650, 0.560), sock * (n == 7 ? 0.0 : 0.94));
      }
      // reeds standing in water, in gold on the saddle cloth
      float reeds(vec2 p) {
        float cell = floor(p.x / 0.052), u = (fract(p.x / 0.052) - 0.5) * 0.052 - (p.y + 0.1) * 0.12, tall = 0.075 + 0.045 * fract(cell * 0.618), w = max(fwidth(p.x), 1e-4), y = p.y + 0.105;
        float stem = smoothstep(w, -w, abs(u) - 0.0018) * step(0.0, y) * step(y, tall), head1 = smoothstep(w, -w, length(vec2(u, max(abs(y - tall) - 0.013, 0.0))) - 0.0062);
        float wave = smoothstep(w, -w, abs(abs(p.y + 0.121 + 0.004 * sin(p.x * 120.0)) - 0.006) - 0.0016);
        return max(max(stem, head1), wave) * smoothstep(0.03, 0.012, w);
      }`)
      .replace("#include <color_fragment>", `
      float kind = floor(vFinish.w * 12.75 + 0.5), shade = vTone.a;
      vec3 base = vTone.rgb * vTone.rgb, glow = vec3(0.0);
      if (kind == 3.0) base *= texture2D(uSheet, vSheet).rgb;
      if (kind == 4.0) glow = base * 1.5 * vDye.r;
      float leafed = 0.0;
      if (kind == 7.0) base = vec3(0.600, 0.520, 0.370);
      if (kind == 8.0) { base = vDye.rgb; if (abs(vBit.x) > 0.1 && vBit.z > -0.04 && vBit.z < 0.45 && vBit.y < 0.06) { leafed = reeds(vBit.zy); base = mix(base, vec3(0.62, 0.40, 0.12), leafed); } }
      if (kind > 8.5) base = coat(int(vDye.a + 0.5), kind);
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
  m.customProgramCacheKey = () => "carousel-paint-coats";
  return m;
};
