import * as T from "three";

import type { Ctx } from "../../core/types";
import { AGE } from "../../core/wear";

const head = `
varying vec4 vTone;
varying vec3 vFinish;
varying vec3 vSpot;
varying vec3 vFace;`;

export const paint = (ctx: Ctx) => {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1 }), wear = ctx.tex("orbit/wear.webp");
  m.onBeforeCompile = (s) => {
    s.uniforms.uWear = { value: wear };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec4 tone;\nattribute vec4 finish;${head}`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvTone = tone;\nvFinish = finish.xyz;\nvSpot = position;\nvFace = normal;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform sampler2D uWear;${head}
      vec3 wearAt(vec3 p, vec3 n) {
        vec3 w = pow(abs(n), vec3(4.0));
        w /= w.x + w.y + w.z;
        return texture2D(uWear, p.zy).rgb * w.x + texture2D(uWear, p.xz).rgb * w.y + texture2D(uWear, p.xy).rgb * w.z;
      }`)
      .replace("#include <color_fragment>", `
      vec3 broad = wearAt(vSpot * 0.21, vFace), close = wearAt(vSpot * 0.9, vFace);
      float shade = vTone.a, shine = vFinish.y;
      vec3 run = wearAt(vSpot * vec3(0.3, 0.13, 0.3) + 0.37, vFace);
      float bare = smoothstep(0.78, 0.55, vFinish.x), grime = vFinish.z;
      float dirt = clamp((broad.g - 0.45) * 1.1 + (close.r - 0.5) * 0.8 + (1.0 - shade) * 0.8, 0.0, 1.0) * mix(0.3, 1.0, bare);
      float soot = smoothstep(0.58, 1.04, mix(0.2, run.g * 0.5, bare) + broad.r * 0.3 + grime * 0.62) * smoothstep(0.02, 0.3, grime);
      float nick = smoothstep(0.62, 0.95, close.b) * mix(0.4, 1.0, bare);
      vec3 base = vTone.rgb * vTone.rgb;
      base *= 1.0 + (broad.r - 0.5) * mix(0.18, 0.42, bare);
      base *= mix(vec3(1.0), mix(vec3(1.05, 0.97, 0.86), vec3(0.92, 1.0, 1.0), smoothstep(0.35, 0.65, close.r * 0.5 + broad.r * 0.5)), bare);
      base = mix(base, base * vec3(0.5, 0.43, 0.36), dirt * 0.55);
      base = mix(base, base * vec3(0.2, 0.15, 0.11) + vec3(0.006, 0.004, 0.002), soot * 0.82);
      base = mix(base, base * 1.3 + 0.02, nick * 0.35 * (1.0 - soot));
      dirt = max(dirt, soot);
      diffuseColor.rgb = base;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(vFinish.x + (broad.r - 0.5) * 0.34 + (close.r - 0.5) * 0.2 + dirt * 0.3 + nick * 0.1, 0.1, 1.0);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = shine * (1.0 - dirt * 0.4);")
      .replace("#include <normal_fragment_maps>", `
      vec3 dent = (wearAt(vSpot * 0.35, vFace) - wearAt(vSpot * 0.35 + 0.045, vFace)).rrr * vec3(1.0, -0.8, 0.6);
      normal = normalize(normal + dent * 0.42 * shine);`)
      .replace("#include <aomap_fragment>", `
      reflectedLight.indirectDiffuse *= shade;
      reflectedLight.indirectSpecular *= mix(shade * shade, 1.0, 0.12);
      reflectedLight.directDiffuse *= mix(0.45, 1.0, smoothstep(0.0, 0.6, shade));
      reflectedLight.directSpecular *= smoothstep(0.05, 0.6, shade);`);
  };
  m.customProgramCacheKey = () => "orbit-paint";
  return m;
};

export const netting = (ctx: Ctx) => {
  const m = new T.MeshStandardMaterial({ color: "#8a7060", roughness: 0.6, metalness: 0.3, transparent: true, opacity: 0.52, side: T.DoubleSide, depthWrite: false });
  m.name = ctx.low ? "netting-low" : "netting";
  return m;
};

export const close = (ctx: Ctx, print: T.Texture, road = false) => {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1 }), wear = ctx.tex("orbit/wear.webp"), grain = ctx.tex("scooter/grain.webp");
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uWear: { value: wear }, uGrain: { value: grain }, uPrint: { value: print } });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nattribute vec4 tone;\nattribute vec4 finish;\nattribute vec2 sheet;\nvarying float vGlow;\nvarying vec4 vKit;\nvarying vec2 vSheet;${road ? "\nvarying vec4 vRoad;" : ""}${head}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvTone = tone;\nvKit = finish;\nvSheet = sheet;\nvSpot = position;\nvFace = normal;\nvGlow = 1.0;${road ? `
      vRoad = vec4(normal, 0.0);
      #ifdef USE_BATCHING
      vRoad.xyz = mat3(batchingMatrix) * normal;
      #endif
      vRoad.xyz = mat3(modelMatrix) * vRoad.xyz;` : ""}
      #ifdef USE_BATCHING_COLOR
      vGlow = vColor.r;
      #endif`);
    if (road) s.vertexShader = s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
      { vec4 at = vec4(transformed, 1.0);
      #ifdef USE_BATCHING
      at = batchingMatrix * at;
      #endif
      vRoad.w = (modelMatrix * at).y; }`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform sampler2D uWear, uGrain, uPrint;\nuniform mat3 normalMatrix;\nvarying float vGlow;\nvarying vec4 vKit;\nvarying vec2 vSheet;${road ? `\nvarying vec4 vRoad;\n${AGE}` : ""}${head}
      vec3 side(vec3 n) { vec3 w = pow(abs(n), vec3(4.0)); return w / (w.x + w.y + w.z); }
      vec3 wearAt(vec3 p, vec3 w) { return texture2D(uWear, p.zy).rgb * w.x + texture2D(uWear, p.xz).rgb * w.y + texture2D(uWear, p.xy).rgb * w.z; }`)
      .replace("#include <color_fragment>", `
      float kind = floor(vKit.w * 12.75 + 0.5), shade = vTone.a, grime = vKit.z;
      vec3 lay = side(vFace), base = vTone.rgb * vTone.rgb;
      bool brushed = kind == 1.0, hide = kind == 2.0, printed = kind == 3.0, lamp = kind == 4.0, slab = kind == 5.0, rubber = kind == 6.0;
      vec3 broad = wearAt(vSpot * (slab ? 0.23 : 0.9), lay), close = wearAt(vSpot * (slab ? 1.7 : 4.3), lay), fine = wearAt(vSpot * (slab ? 7.0 : 17.0), lay);
      float streak = brushed ? wearAt(vSpot * vec3(1.3, 60.0, 60.0), lay).r - 0.5 : 0.0;
      if (printed) { vec4 ink = texture2D(uPrint, vSheet); base = mix(base, ink.rgb, ink.a * (1.0 - smoothstep(0.7, 0.86, fine.b * 0.6 + close.b * 0.5) * grime)); }
      float dirt = clamp((broad.g - 0.42) * 1.2 + (close.r - 0.5) * 0.9 + (1.0 - shade) * 0.6, 0.0, 1.0) * grime;
      float nick = smoothstep(0.72, 0.98, close.b * 0.75 + fine.b * 0.35) * grime * (lamp || hide || rubber ? 0.0 : 1.0);
      base *= 1.0 + (broad.r - 0.5) * (slab ? 0.5 : 0.16) + (fine.r - 0.5) * (slab ? 0.3 : 0.08) + streak * 0.24;
      base = mix(base, base * vec3(0.42, 0.36, 0.3) + 0.002, dirt * 0.8);
      base = mix(base, mix(base * 1.6 + 0.03, vec3(0.2, 0.18, 0.16), 0.4), nick * 0.6);
      ${road ? `if (!lamp && !printed) {
        float bend = length(fwidth(vFace)) / max(length(fwidth(vSpot)), 1e-5), edge = smoothstep(28.0, 110.0, bend) * (1.0 - smoothstep(4.0, 10.0, length(vViewPosition)));
        float low = exp(-max(vRoad.w - 0.12, 0.0) * 3.2), up = normalize(vRoad.xyz).y, r = 0.0, coat = hide || rubber || vKit.y > 0.5 ? 0.0 : 1.0;
        Age age = Age(0.0, 0.0, 0.0, 0.0, 0.0);
        float loose = close.b * 0.6 + fine.b * 0.5 + edge * 0.2;
        age.chip = smoothstep(0.86, 0.92, loose) * edge * coat; age.bare = smoothstep(0.95, 1.0, loose) * edge * coat;
        age.dirt = clamp(low * (0.35 + broad.g * 0.5) + smoothstep(0.0, -0.8, up) * 0.35, 0.0, 0.8);
        age.dust = (smoothstep(0.4, 1.0, up) * (0.1 + 0.5 * smoothstep(0.35, 0.7, broad.g)) * 0.42 + low * smoothstep(0.35, 0.75, close.r) * 0.35) * (vKit.y > 0.5 ? 0.35 : 1.0);
        if (rubber) age.dust = max(age.dust, 0.16 + 0.5 * smoothstep(0.35, 0.75, close.r * 0.6 + broad.g * 0.5));
        aged(base, r, age, vec3(0.16, 0.13, 0.11)); dirt = max(dirt, max(age.dust * 1.6, age.dirt * 0.7)); }` : ""}
      if (lamp) base *= mix(0.2, 1.0, vGlow);
      diffuseColor.rgb = base;`)
      .replace("#include <roughnessmap_fragment>", `float roughnessFactor = clamp(vKit.x + (broad.r - 0.5) * 0.18 + (close.r - 0.5) * 0.16 + streak * 0.25 + dirt * 0.3${road ? " + (printed ? 0.2 : 0.0)" : ""}, 0.08, 1.0);`)
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vKit.y * (1.0 - dirt * 0.45);")
      .replace("#include <normal_fragment_maps>", `
      {
        float far = smoothstep(2.6, 0.7, length(vViewPosition));
        float size = hide ? 0.05 : rubber ? 0.03 : 0.022, much = hide ? 0.5 : rubber ? 0.4 : slab ? 0.0 : 0.035;
        vec3 p = vSpot / size, off;
        if (lay.y > lay.x && lay.y > lay.z) { vec2 g = texture2D(uGrain, p.xz).xy * 2.0 - 1.0; off = vec3(g.x, 0.0, g.y); }
        else if (lay.x > lay.z) { vec2 g = texture2D(uGrain, p.zy).xy * 2.0 - 1.0; off = vec3(0.0, g.y, g.x); }
        else { vec2 g = texture2D(uGrain, p.xy).xy * 2.0 - 1.0; off = vec3(g.x, g.y, 0.0); }
        vec3 dent = (wearAt(vSpot * 1.1, lay) - wearAt(vSpot * 1.1 + 0.03, lay)).rrr * vec3(1.0, -0.8, 0.6);
        normal = normalize(normal + normalMatrix * off * much * far + dent * (hide ? 0.25 : vKit.y * 0.16));
      }`)
      .replace("#include <emissivemap_fragment>", "if (lamp) totalEmissiveRadiance += base * vGlow * 3.4;")
      .replace("#include <aomap_fragment>", `
      reflectedLight.indirectDiffuse *= shade;
      reflectedLight.indirectSpecular *= mix(shade * shade, 1.0, 0.12);`);
  };
  m.customProgramCacheKey = () => (road ? "road-close" : "orbit-close");
  return m;
};
