import * as T from "three";

import { SUN } from "../../core/tools";
import type { Ctx } from "../../core/types";
import { ripples, shared } from "../moat/mats";
import { at, beside, FIELD, field, HALF, N, LENGTH, outer, WL } from "./route";

export const buildWater = (ctx: Ctx) => {
  const p: number[] = [], idx: number[] = [], rows = 5;
  for (let i = 0; i <= N / 2; i++) { const s = (i / (N / 2)) * LENGTH; for (let j = 0; j <= rows; j++) { const [x, z] = beside(s, -HALF - 1.5 + (j / rows) * (HALF + 3 + outer(s))); p.push(x, 0, z); } }
  for (let i = 0; i < N / 2; i++) for (let j = 0; j < rows; j++) { const a = i * (rows + 1) + j, b = a + rows + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  void at;
  const g = new T.BufferGeometry(), normal = new Float32Array(p.length);
  for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.BufferAttribute(normal, 3)); g.setIndex(idx);
  shared.uRip.value ??= ripples(8);
  const clock = { value: 0 }, uniforms = { uField: { value: field() }, uRip: shared.uRip, uClock: clock, uBoat: { value: new T.Vector4(0, 0, 0, 0) }, uTurn: { value: 0 }, uSun: { value: SUN }, uStone: { value: ctx.tex("green/tex/leafy_grass_color.webp", { srgb: true }) } };
  const m = new T.MeshStandardMaterial({ roughness: 0.1, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        varying vec3 vWp; uniform sampler2D uField, uRip, uStone; uniform float uClock, uTurn; uniform vec4 uBoat; uniform vec3 uSun;
        vec2 rip(vec2 p) { return texture2D(uRip, p).rg - 0.498; }
        float shore(vec2 p) { return texture2D(uField, (p - vec2(${FIELD.x.toFixed(1)}, ${FIELD.z.toFixed(1)})) / vec2(${FIELD.w.toFixed(1)}, ${FIELD.h.toFixed(1)})).r * 18.2 - 2.0; }
        vec2 deckward(vec2 d) { float c = cos(uBoat.z), n = sin(uBoat.z); return vec2(d.x * c - d.y * n, d.x * n + d.y * c); }
        vec4 banks(vec3 p, vec3 r) {
          vec2 d = normalize(r.xz); float slant = r.y / max(length(r.xz), 1e-3), run = 0.0, e = 0.0;
          for (int i = 0; i < 9; i++) { e = shore(p.xz + d * run); if (e < 0.25) break; run += max(e, 1.0); }
          vec2 hit = p.xz + d * run; float y = run * slant;
          float crown = texture2D(uRip, hit * 0.021).g * 12.0 + texture2D(uRip, hit * 0.077 + y * 0.013).r * 7.0 + 1.5;
          float leaf = texture2D(uStone, vec2(hit.x + hit.y, y) * 0.09).g;
          vec3 tree = mix(vec3(0.012, 0.022, 0.008), vec3(0.075, 0.10, 0.032), smoothstep(0.12, 0.75, leaf + y * 0.018));
          tree = mix(vec3(0.07, 0.055, 0.035), tree, smoothstep(0.3, 1.3, y + leaf));
          return vec4(tree, 1.0 - smoothstep(crown - 2.0, crown + 1.0, y));
        }
        vec4 hullward(vec3 p, vec3 r) {
          vec2 o = deckward(p.xz - uBoat.xy), g = deckward(r.xz);
          vec3 from = vec3(o.x, 0.0, o.y + 0.5), go = vec3(g.x, r.y, g.y), inv = 1.0 / (go + vec3(1e-5)), size = vec3(4.2, 8.0, 14.2);
          vec3 a = (vec3(-size.x, 0.0, -size.z) - from) * inv, b = (vec3(size.x, size.y, size.z) - from) * inv, lo = min(a, b), hi = max(a, b);
          float t = max(lo.x, lo.z); if (t <= 0.0 || t > min(hi.x, min(hi.y, hi.z))) return vec4(0.0);
          vec3 h = from + go * t; float y = h.y, deck = fract((y - 1.0) / 2.95);
          vec3 dye = vec3(0.62, 0.6, 0.54);
          if (y > 1.0) dye = mix(dye, vec3(0.10, 0.095, 0.085), smoothstep(0.3, 0.36, deck) * smoothstep(0.93, 0.88, deck) * 0.8);
          if (y > 6.9) dye = mix(dye, vec3(0.2, 0.28, 0.4), 0.5);
          bool flank = lo.x > lo.z; vec3 n = flank ? vec3(-sign(go.x), 0.0, 0.0) : vec3(0.0, 0.0, -sign(go.z));
          float c = cos(uBoat.z), q = sin(uBoat.z); vec2 w = vec2(n.x * c + n.z * q, -n.x * q + n.z * c);
          return vec4(dye * (0.5 + 1.1 * max(dot(w, uSun.xz), 0.0)), 1.0);
        }`)
      .replace("#include <color_fragment>", /* glsl */ `
        float edge = shore(vWp.xz), t0 = uClock;
        vec2 aft = deckward(vWp.xz - uBoat.xy);
        float wash = abs(uBoat.w), behind = aft.y - 15.0, trail = smoothstep(-0.8, 1.5, behind) * exp(-max(behind, 0.0) / (7.0 + 24.0 * wash)) * wash;
        float strip = smoothstep(4.4 + max(behind, 0.0) * 0.13, 1.4 + max(behind, 0.0) * 0.02, abs(aft.x));
        float bow = smoothstep(1.4, 0.0, abs(abs(aft.x) - 4.5 - max(0.0, aft.y + 9.0) * 0.18)) * smoothstep(-15.5, -9.0, aft.y) * exp(-max(aft.y + 9.0, 0.0) / 13.0) * wash;
        vec2 tilt = rip(vWp.xz * 0.19 + vec2(t0 * 0.013, -t0 * 0.011)) * 0.05 + rip(vWp.zx * 0.53 + vec2(-t0 * 0.02, t0 * 0.024)).yx * 0.03 + rip(vWp.xz * 0.043 + t0 * 0.004) * 0.03;
        tilt *= mix(0.55, 1.25, smoothstep(0.35, 0.65, texture2D(uRip, vWp.xz * 0.011 + t0 * 0.001).r)) * (1.0 + 4.0 * trail * strip + 3.0 * bow);
        vec3 way = normalize(cameraPosition - vWp);
        float web = min(texture2D(uRip, vWp.xz * 0.27 + t0 * 0.012, 2.0).b, texture2D(uRip, vWp.zx * 0.22 - t0 * 0.01, 2.0).b);
        vec3 deep = mix(vec3(0.026, 0.038, 0.018), vec3(0.046, 0.058, 0.026), smoothstep(0.35, 0.65, texture2D(uRip, vWp.xz * 0.017).g));
        vec3 body = mix(vec3(0.085, 0.074, 0.040) * (0.7 + web), deep, smoothstep(-0.2, 3.2, edge));
        float churn = texture2D(uRip, vWp.xz * 0.23 + vec2(t0 * 0.05, -t0 * 0.03)).r + texture2D(uRip, vWp.zx * 0.61 - t0 * 0.07).g;
        float foam = trail * strip * smoothstep(0.72, 1.18, churn + trail * 0.35) * 0.9 + bow * smoothstep(0.85, 1.15, churn) * 0.7 + 0.22 * smoothstep(0.35, 0.0, edge + (churn - 1.0) * 0.5);
        foam = clamp(foam, 0.0, 1.0);
        diffuseColor.rgb = mix(body, vec3(0.55, 0.57, 0.5), foam);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.1, 0.8, foam);")
      .replace("#include <normal_fragment_maps>", "normal = normalize((viewMatrix * vec4(-tilt.x, 1.0, -tilt.y, 0.0)).xyz);")
      .replace("#include <opaque_fragment>", /* glsl */ `
        vec3 flat3 = normalize(vec3(-tilt.x, 1.0, -tilt.y));
        float fresnel = 0.022 + 0.978 * pow(1.0 - clamp(dot(way, flat3), 0.0, 1.0), 5.0);
        vec3 bounce = reflect(-way, flat3); bounce.y = abs(bounce.y) + 0.01; bounce = normalize(bounce);
        vec3 seen = mix(vec3(0.62, 0.74, 0.86), vec3(0.20, 0.38, 0.68), smoothstep(0.0, 0.6, bounce.y));
        vec4 trees = banks(vWp, bounce), ship = hullward(vWp, bounce);
        seen = mix(mix(seen, trees.rgb, trees.a), ship.rgb, ship.a);
        if (streetHour.x < 1.0) seen *= vec3(streetHour.x) + streetHour.y * mix(vec3(0.3, 0.27, 0.36), vec3(1.1, 0.45, 0.26), smoothstep(0.2, 1.0, dot(bounce.xz, vec2(-0.4913, 0.871)))) + streetHour.z * vec3(0.045, 0.05, 0.08);
        outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * (1.0 - fresnel) + min(reflectedLight.directSpecular, vec3(2.5)) * 0.6 * (1.0 - foam) + seen * fresnel * (1.0 - foam);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "river-water";
  const mesh = new T.Mesh(g, m);
  mesh.position.y = WL; mesh.receiveShadow = true; mesh.name = "river-water";
  return { mesh, uniforms };
};
