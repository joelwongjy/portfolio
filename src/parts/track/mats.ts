import * as T from "three";

import type { Ctx } from "../../core/types";
import { stoneMaterial } from "../moat/mats";

const NOISE = /* glsl */ `float seed3(vec3 p) { p = fract(p * vec3(0.1031, 0.103, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float cloud1(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(seed3(i), seed3(i + vec3(1, 0, 0)), f.x), mix(seed3(i + vec3(0, 1, 0)), seed3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(seed3(i + vec3(0, 0, 1)), seed3(i + vec3(1, 0, 1)), f.x), mix(seed3(i + vec3(0, 1, 1)), seed3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
float cloud(vec3 p) { return cloud1(p) * 0.55 + cloud1(p * 2.3 + 5.1) * 0.3 + cloud1(p * 5.7 + 9.7) * 0.15; }
`;
export const HEAD = /* glsl */ `#include <common>
uniform sampler2D uGrit; varying vec4 vKind; varying vec3 vWp, vWn; varying vec2 vRun;
float chance(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 lattice() { vec3 b = pow(abs(normalize(vWn)), vec3(6.0)); return b / (b.x + b.y + b.z); }
${NOISE}float grit(vec3 p) { vec3 l = lattice(); return texture2D(uGrit, p.zy).g * l.x + texture2D(uGrit, p.xz).g * l.y + texture2D(uGrit, p.xy).g * l.z; }
`;
export const VERTEX: [string, string][] = [
  ["#include <common>", "#include <common>\nattribute vec4 aKind; varying vec4 vKind; varying vec3 vWp, vWn; varying vec2 vRun;"],
  ["#include <fog_vertex>", "#include <fog_vertex>\nvKind = aKind; vRun = uv; vWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vWn = normalize(mat3(modelMatrix) * objectNormal);"],
];

export const buildMaterial = (ctx: Ctx) => {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uGrit = { value: ctx.tex("upper/tex/painted_plaster_wall_color.webp") };
    for (const [a, b] of VERTEX) s.vertexShader = s.vertexShader.replace(a, b);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", HEAD)
      .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
        float kind = vKind.z * 5.1, raw = step(kind, 0.5), metal = step(0.5, kind) * step(kind, 1.5), shiny = step(1.5, kind) * step(kind, 2.5);
        vec3 wn = normalize(vWn);
        float fine = 1.0 + (grit(vWp * 0.9) / 0.64 - 1.0) * 3.0, mid = cloud(vWp * 0.8 + 40.0), wide = cloud(vWp * 0.17 + 90.0);
        float wall = 1.0 - abs(wn.y), under = max(-wn.y, 0.0);
        float drip = cloud(vec3((vWp.x + vWp.z) * 3.1, vWp.y * 0.16, 7.0));
        float seam = vRun.x < -500.0 ? 1.0 : abs(fract(vRun.x / 4.8) - 0.5) * 4.8;
        float nearSeam = vRun.x < -500.0 ? 0.0 : smoothstep(1.9, 2.4, seam);
        vec2 slab = vec2(floor(vRun.x / 1.6), floor(vRun.y / 0.9));
        vec2 inSlab = abs(vec2(fract(vRun.x / 1.6), fract(vRun.y / 0.9)) - 0.5);
        float patch1 = vRun.x < -500.0 ? 0.0 : step(0.93, chance(slab)) * step(max(inSlab.x, inSlab.y), 0.36 + 0.1 * chance(slab + 3.0));
        float stain = smoothstep(0.56, 0.3, mid * 0.6 + wide * 0.4 - nearSeam * 0.09);
        float weep = smoothstep(0.5, 0.26, drip) * wall * smoothstep(0.34, 0.62, wide);
        vec3 dirt = vec3(1.0);
        dirt *= mix(vec3(1.0), vec3(0.72, 0.66, 0.56), stain * raw);
        dirt *= mix(vec3(1.0), vec3(0.58, 0.55, 0.49), weep * raw * 0.8);
        dirt *= mix(1.0, 0.84, smoothstep(0.55, 1.0, nearSeam) * under * raw);
        dirt *= mix(vec3(1.0), vec3(1.14, 1.13, 1.1), patch1 * raw * under);
        if (vRun.x > -500.0) dirt *= mix(1.0, 0.42, smoothstep(2.385, 2.397, seam) * raw);
        dirt *= mix(1.0, mix(0.86, 1.1, clamp(fine - 0.5, 0.0, 1.0)), raw);
        dirt *= mix(vec3(1.0), mix(vec3(0.76, 0.72, 0.66), vec3(1.06), smoothstep(0.25, 0.6, mid)), metal);
        dirt *= mix(1.0, 0.8, weep * metal * 0.6);
        diffuseColor.rgb *= dirt * vKind.y;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(vKind.w * mix(1.08, 0.92, clamp(fine - 0.5, 0.0, 1.0)), 0.3, shiny);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = 0.0;")
      .replace("#include <normal_fragment_maps>", /* glsl */ `#include <normal_fragment_maps>
        { float h = grit(vWp * 1.7) * 0.012 * raw; vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx); float det = dot(sx, r1); normal = normalize(abs(det) * normal - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2)); }`);
  };
  m.customProgramCacheKey = () => "track-build";
  return m;
};

export const paneMaterial = () => {
  const m = new T.MeshStandardMaterial({ color: "#a9c6cc", roughness: 0.06, transparent: true, opacity: 0.2, side: T.DoubleSide, depthWrite: false });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float edge = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);\ndiffuseColor.a = mix(0.17, 0.62, edge);\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => "track-pane";
  return m;
};

export const rockMaterial = (ctx: Ctx) => {
  const m = stoneMaterial(ctx), base = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    s.fragmentShader = s.fragmentShader.replace("void main() {", `${NOISE}\nvoid main() {`).replace("float roughnessFactor = mix(vKind.w", /* glsl */ `
      { vec3 q = vWp * vec3(0.62, 0.5, 0.62) + 60.0; q += (cloud1(q * 1.7) - 0.5) * 0.5;
        float turn = vKind.x * 6.283, wander = (cloud1(q * 1.3) - 0.5) * 0.34, line1 = dot(vWp, vec3(cos(turn), 0.55, sin(turn))) * 0.62 + vKind.x * 9.0 + wander;
        float a = abs(fract(line1) - 0.5) + smoothstep(0.42, 0.6, cloud1(q * 0.9 + 5.0)) * 0.08, b = abs(cloud1(q * 2.3 + 11.0) - 0.5), soft = cloud1(q * 0.4 + 31.0);
        float crack = smoothstep(0.026, 0.004, a), fissure = smoothstep(0.03, 0.003, b) * smoothstep(0.4, 0.6, soft);
        diffuseColor.rgb *= mix(vec3(1.0), vec3(0.2, 0.17, 0.15), max(crack * 0.7 * smoothstep(0.3, 0.6, soft + 0.1), fissure * 0.12)) * mix(0.86, 1.1, cloud1(q * 0.8 + 3.0)) * mix(vec3(0.86, 0.84, 0.84), vec3(1.12, 1.08, 1.0), soft); }
      float roughnessFactor = mix(vKind.w`);
  };
  m.customProgramCacheKey = () => "track-rock";
  return m;
};
