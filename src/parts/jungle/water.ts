import * as T from "three";

import type { Ctx } from "../../core/types";
import { ripples, shared } from "../moat/mats";
import { COVES, near, WATER, way } from "./plan";

export const clock = { value: 0 }, wakes = { value: Array.from({ length: 3 }, () => new T.Vector4(0, 0, 0, 0)) };

export const buildWater = (ctx: Ctx) => {
  shared.uRip.value ??= ripples(8);
  const p: number[] = [], q: number[] = [], idx: number[] = [], across = [-1, -0.82, -0.62, 0, 0.62, 0.82, 1], n = way.length / 2;
  for (let i = 0; i <= n; i++) {
    const a = way[(i * 2) % way.length], wide = a.w + 1.1;
    for (const u of across) { const x = a.x - a.tz * u * wide, z = a.z + a.tx * u * wide; p.push(x, WATER, z); q.push(-near(x, z).q, a.w, a.x, a.z); }
    if (i) for (let j = 0; j < 6; j++) { const c = (i - 1) * 7 + j, d = c + 7; idx.push(c, c + 1, d, c + 1, d + 1, d); }
  }
  for (const [cx, cz, r] of COVES) {
    const base = p.length / 3, wide = r + 1.2;
    for (let j = 0; j <= 4; j++) for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, x = cx + (Math.cos(a) * wide * j) / 4, z = cz + (Math.sin(a) * wide * j) / 4; p.push(x, WATER - 0.012, z); q.push(-near(x, z).q, r, cx, cz); if (j) { const e = base + (j - 1) * 24, k = (i + 1) % 24; idx.push(e + i, e + k, e + 24 + i, e + k, e + 24 + k, e + 24 + i); } }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("normal", new T.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute("aBank", new T.Float32BufferAttribute(q, 4));
  g.setIndex(idx);
  const m = new T.MeshStandardMaterial({ color: "#ffffff", roughness: 0.24, transparent: true, envMapIntensity: 0, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uClock: clock, uRip: shared.uRip, uWakes: wakes, uLeaf: { value: ctx.tex("green/tex/leafy_grass_color.webp", { srgb: true }) } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aBank; varying vec4 vBank; varying vec3 vWp;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvBank = aBank; vWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", /* glsl */ `#include <common>
      varying vec4 vBank; varying vec3 vWp; uniform sampler2D uRip, uLeaf; uniform float uClock; uniform vec4 uWakes[3];
      vec2 rip(vec2 p) { return texture2D(uRip, p).rg - 0.498; }
      float churn = 0.0;
      vec2 slope(vec2 p) {
        vec2 s = rip(p * 0.19 + vec2(uClock * 0.013, -uClock * 0.009)) * 0.06 + rip(p.yx * 0.57 + vec2(-uClock * 0.019, uClock * 0.023)).yx * 0.035 + rip(p * 0.05 + uClock * 0.004) * 0.04;
        for (int i = 0; i < 3; i++) {
          vec4 w = uWakes[i]; vec2 d = p - w.xy, f = vec2(-sin(w.z), -cos(w.z)); float back = -dot(d, f), side = dot(d, vec2(f.y, -f.x)), pace = min(1.0, abs(w.w) * 0.5);
          float arm = abs(abs(side) - 0.75 - max(0.0, back + 3.6) * 0.3), fade = smoothstep(-4.4, -3.2, back) * exp(-max(0.0, back) * 0.09) * pace;
          s += vec2(f.y, -f.x) * sign(side) * cos(arm * 7.0) * exp(-arm * 1.5) * fade * 0.16;
          churn += smoothstep(3.6, 4.6, back) * exp(-max(0.0, back - 4.0) * 0.22) * smoothstep(1.3, 0.2, abs(side)) * pace;
          churn += exp(-arm * 5.0) * fade * 0.35 * exp(-max(0.0, back) * 0.25);
        }
        return s;
      }`)
      .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
        vec2 tilt = slope(vWp.xz);
        float silt = texture2D(uRip, vWp.xz * 0.031 + uClock * 0.0015).r, foam = clamp(churn, 0.0, 1.0) * smoothstep(0.42, 0.7, texture2D(uRip, vWp.xz * 0.9 + uClock * 0.05).g + churn * 0.12);
        diffuseColor.rgb = mix(vec3(0.026, 0.031, 0.014), vec3(0.047, 0.047, 0.023), smoothstep(0.3, 0.7, silt));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.36, 0.27), foam * 0.7);
        diffuseColor.a = smoothstep(-0.12, 1.0, vBank.x) * 0.97;`)
      .replace("#include <normal_fragment_maps>", "vec3 up = normalize(vec3(tilt.x, 1.0, tilt.y)); normal = normalize((viewMatrix * vec4(up, 0.0)).xyz);")
      .replace("#include <emissivemap_fragment>", /* glsl */ `
        vec3 look = normalize(vWp - cameraPosition), ray = reflect(look, normalize(vec3(tilt.x * 1.9, 1.0, tilt.y * 1.9))); ray.y = abs(ray.y) + 0.01;
        vec2 run = normalize(ray.xz + 1e-4), off = vWp.xz - vBank.zw; float b = dot(off, run), room = vBank.y + 1.6, c = dot(off, off) - room * room, far = max(0.4, -b + sqrt(max(0.0, b * b - c)));
        vec3 hit = vWp + ray * (far / max(0.05, length(ray.xz)));
        float along = hit.x * run.y - hit.z * run.x, tall = hit.y;
        vec2 wall = vec2(along * 0.11, tall * 0.045);     // soft, and drawn out downwards: sharp leaves in it read as a lawn
        vec3 leaf = texture2D(uLeaf, wall, 3.6).rgb * smoothstep(0.02, 0.34, texture2D(uLeaf, wall * 0.37 + 0.3, 3.2).g) * 2.0 * (0.45 + 1.1 * smoothstep(0.35, 0.68, texture2D(uRip, vec2(along * 0.045, tall * 0.016)).g));
        float crown = 3.6 + 9.0 * texture2D(uRip, vec2(along * 0.021, 0.3)).r + 3.0 * texture2D(uRip, vec2(along * 0.11, tall * 0.05)).g;
        vec3 seen = mix(vec3(0.052, 0.088, 0.062) * leaf * 3.1 * (0.35 + 0.65 * smoothstep(0.0, 7.0, tall)), vec3(0.42, 0.52, 0.58), smoothstep(crown - 0.8, crown + 0.8, tall));
        float fres = 0.12 + 0.78 * pow(1.0 - clamp(-look.y, 0.0, 1.0), 2.7);     // more than real water at steep angles: it is seen from a railing right above
        totalEmissiveRadiance += (vec3(streetHour.x) + streetHour.y * vec3(0.12, 0.09, 0.1) + streetHour.z * vec3(0.006, 0.007, 0.01)) * seen * fres * (1.0 - foam) * smoothstep(-0.12, 0.5, vBank.x);`);
    s.fragmentShader = s.fragmentShader.replace("#include <aomap_fragment>", "#include <aomap_fragment>\n reflectedLight.indirectSpecular = vec3(0.0); reflectedLight.directSpecular *= 0.22;");
  };
  m.customProgramCacheKey = () => "jungle-water";
  const mesh = new T.Mesh(g, m);
  mesh.name = "river"; mesh.receiveShadow = true; mesh.renderOrder = 1;
  return mesh;
};
