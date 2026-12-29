import * as T from "three";

import { SUN } from "../../core/tools";
import type { Ctx } from "../../core/types";
import { ripples, shared } from "../moat/mats";
import { at, beside, FIELD, field, HALF, N, LENGTH, outer, WL } from "./route";

export const buildWater = (ctx: Ctx, seen: Record<string, T.IUniform>) => {
  const p: number[] = [], idx: number[] = [], rows = 5;
  for (let i = 0; i <= N / 2; i++) { const s = (i / (N / 2)) * LENGTH; for (let j = 0; j <= rows; j++) { const [x, z] = beside(s, -HALF - 1.5 + (j / rows) * (HALF + 3 + outer(s))); p.push(x, 0, z); } }
  for (let i = 0; i < N / 2; i++) for (let j = 0; j < rows; j++) { const a = i * (rows + 1) + j, b = a + rows + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  void at;
  const g = new T.BufferGeometry(), normal = new Float32Array(p.length);
  for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.BufferAttribute(normal, 3)); g.setIndex(idx);
  shared.uRip.value ??= ripples(8);
  const clock = { value: 0 }, uniforms = { ...seen, uField: { value: field() }, uRip: shared.uRip, uClock: clock, uBoat: { value: new T.Vector4(0, 0, 0, 0) }, uTurn: { value: 0 }, uSun: { value: SUN } };
  const m = new T.MeshStandardMaterial({ roughness: 0.1, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        varying vec3 vWp; uniform sampler2D uField, uRip, uSeen; uniform mat4 uLook; uniform float uClock, uTurn, uReady; uniform vec4 uBoat; uniform vec3 uSun;
        vec2 rip(vec2 p) { return texture2D(uRip, p).rg - 0.498; }
        float shore(vec2 p) { return texture2D(uField, (p - vec2(${FIELD.x.toFixed(1)}, ${FIELD.z.toFixed(1)})) / vec2(${FIELD.w.toFixed(1)}, ${FIELD.h.toFixed(1)})).r * 18.2 - 2.0; }
        vec2 deckward(vec2 d) { float c = cos(uBoat.z), n = sin(uBoat.z); return vec2(d.x * c - d.y * n, d.x * n + d.y * c); }`)
      .replace("#include <color_fragment>", /* glsl */ `
        float edge = shore(vWp.xz), t0 = uClock;
        vec2 aft = deckward(vWp.xz - uBoat.xy);
        float wash = abs(uBoat.w), behind = aft.y - 15.0, trail = smoothstep(-0.8, 1.5, behind) * exp(-max(behind, 0.0) / (7.0 + 24.0 * wash)) * wash;
        float strip = smoothstep(4.4 + max(behind, 0.0) * 0.13, 1.4 + max(behind, 0.0) * 0.02, abs(aft.x));
        float bow = smoothstep(1.4, 0.0, abs(abs(aft.x) - 4.5 - max(0.0, aft.y + 9.0) * 0.18)) * smoothstep(-15.5, -9.0, aft.y) * exp(-max(aft.y + 9.0, 0.0) / 13.0) * wash;
        vec2 tilt = rip(vWp.xz * 0.19 + vec2(t0 * 0.013, -t0 * 0.011)) * 0.032 + rip(vWp.zx * 0.53 + vec2(-t0 * 0.02, t0 * 0.024)).yx * 0.024 + rip(vWp.xz * 1.37 + vec2(t0 * 0.05, t0 * 0.037)) * 0.014 / (1.0 + distance(cameraPosition, vWp) * 0.05) + rip(vWp.xz * 0.043 + t0 * 0.004) * 0.018;
        tilt *= mix(0.55, 1.25, smoothstep(0.35, 0.65, texture2D(uRip, vWp.xz * 0.011 + t0 * 0.001).r)) * (1.0 + 4.0 * trail * strip + 3.0 * bow);
        vec3 way = normalize(cameraPosition - vWp);
        float web = min(texture2D(uRip, vWp.xz * 0.27 + t0 * 0.012, 2.0).b, texture2D(uRip, vWp.zx * 0.22 - t0 * 0.01, 2.0).b);
        vec3 deep = mix(vec3(0.020, 0.024, 0.012), vec3(0.034, 0.037, 0.017), smoothstep(0.35, 0.65, texture2D(uRip, vWp.xz * 0.017).g));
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
        // the mirror picture, pulled about by the ripples: far more up and down than sideways, and softer the further off, as on real water
        vec2 ahead = normalize(way.xz + 1e-5), across = vec2(-ahead.y, ahead.x);
        vec4 q = uLook * vec4(vWp, 1.0);
        vec2 at = q.xy / q.w; float off = distance(cameraPosition, vWp), pull = 1.0 / (1.0 + off * 0.022);
        vec2 sway = vec2(dot(tilt, across) * way.y * 1.5, dot(tilt, ahead) * 1.1) * pull;
        float soft = (0.004 + 0.010 * length(tilt) * 12.0) * pull;
        vec3 seen = vec3(0.0);
        for (int i = 0; i < 5; i++) { float k = (float(i) - 2.0) * 0.5; seen += min(texture2D(uSeen, clamp(at + sway + vec2(sway.y * 0.12 * k, soft * k), 0.002, 0.998)).rgb, vec3(3.0)); }
        seen = mix(reflectedLight.indirectSpecular / max(fresnel, 0.02), seen * 0.2, uReady);
        outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * (1.0 - fresnel) + min(reflectedLight.directSpecular, vec3(2.5)) * 0.6 * (1.0 - foam) + seen * vec3(0.94, 0.97, 0.92) * fresnel * (1.0 - foam);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "river-water-2";
  const mesh = new T.Mesh(g, m);
  mesh.position.y = WL; mesh.receiveShadow = true; mesh.name = "river-water";
  return { mesh, uniforms };
};
