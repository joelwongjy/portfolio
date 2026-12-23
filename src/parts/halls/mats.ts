import * as T from "three";

import type { Ctx } from "../../core/types";
import type { Mat } from "../shops/kit";
import { noise } from "../shops/mats";

export const shared = { uNoise: { value: null as T.Texture | null }, uTime: { value: 0 } };

const HEAD = `
varying vec4 vTone; varying vec4 vLit; varying vec3 vAt; varying vec3 vUp; varying vec2 vMe;
uniform sampler2D uNoise; uniform float uTime;
#ifdef EDGES
varying vec4 vEdge;
#endif
float hallDeep() { float r = vLit.a * 255.0; float t = max(0.0, (r - 3.0) / 15.0); return r < 2.0 ? -1.0 : t * t * 4.0; }
float cell(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;

type Look = { colour?: string; rough?: string; metal?: string; after?: string; edges?: boolean };
export const dress = <M extends T.Material>(m: M, name: string, l: Look) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    const edges = l.edges ? "#define EDGES\n" : "";
    s.vertexShader = edges + s.vertexShader
      .replace("#include <common>", `#include <common>
attribute vec4 tone; attribute vec4 lit; varying vec4 vTone; varying vec4 vLit; varying vec3 vAt; varying vec3 vUp; varying vec2 vMe;
#ifdef EDGES
attribute vec4 edge; varying vec4 vEdge;
#endif`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
vTone = tone; vLit = lit; vAt = position; vUp = normal; vMe = uv;
#ifdef EDGES
vEdge = edge;
#endif`);
    s.fragmentShader = edges + s.fragmentShader
      .replace("#include <common>", `#include <common>\n${HEAD}`)
      .replace("#include <color_fragment>", `
vec3 tint = vTone.rgb * vTone.rgb;
float side = vAt.x * 0.83 + vAt.z * 1.17;
vec2 plane = abs(vUp.y) > 0.8 ? vAt.xz : vec2(side, vAt.y);
vec4 n0 = texture2D(uNoise, plane * 0.047), n1 = texture2D(uNoise, plane * 0.43 + 0.3), n2 = texture2D(uNoise, plane * 2.3);
float convex = 8.0, corner = 8.0, rough = 0.6, dirt = 0.0;
#ifdef EDGES
for (int i = 0; i < 4; i++) { float e = vEdge[i]; if (e >= 0.0) convex = min(convex, e); else corner = min(corner, -e); }
#endif
${l.colour ?? "diffuseColor.rgb *= tint;"}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${l.rough ?? ""}`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>\n${l.metal ?? ""}`)
      .replace("#include <lights_fragment_end>", `
float deep = hallDeep(), open = vTone.a;
#if defined( RE_IndirectDiffuse )
float seen = deep < 0.0 ? open * 0.82 + 0.18 : open * 0.75 * exp(-deep * 1.1);
irradiance *= seen; iblIrradiance *= seen;
if (deep < 0.0) irradiance += vec3(0.62, 0.53, 0.42) * exp(-max(0.0, vAt.y) * 0.24) * (0.55 - 0.45 * normalize(vUp).y) * open;
#endif
#if defined( RE_IndirectSpecular )
radiance *= deep < 0.0 ? smoothstep(0.0, 0.7, open) * 0.92 + 0.08 : (0.1 + 0.5 * open) * exp(-deep * 1.1);
#endif
#include <lights_fragment_end>
if (deep >= 0.0) { float sun = 0.45 * exp(-deep * 0.9); reflectedLight.directDiffuse *= sun; reflectedLight.directSpecular *= sun; }
totalEmissiveRadiance += diffuseColor.rgb * vLit.rgb * vLit.rgb * 3.0 * (1.0 - metalnessFactor * 0.35);
${l.after ?? ""}`);
  };
  m.customProgramCacheKey = () => `halls-${name}`;
  return m;
};

const WEAR = `
{ float wall = smoothstep(0.75, 0.3, abs(vUp.y)), ledge = smoothstep(0.5, 0.95, vUp.y), top = 8.0;
  #ifdef EDGES
  top = vEdge.w >= 0.0 && vEdge.w < 7.9 ? vEdge.w : 8.0;
  #endif
  float wide = texture2D(uNoise, vec2(side * 0.31, vAt.y * 0.021)).b, thin = texture2D(uNoise, vec2(side * 1.27 + 0.4, vAt.y * 0.034 + 0.2)).g, hair = texture2D(uNoise, vec2(side * 3.1, vAt.y * 0.06 + 0.6)).b;
  float fall = 0.24 + 0.76 * exp(-top * 0.55), run = smoothstep(0.5, 0.78, wide * 0.45 + thin * 0.55) * 0.75 + smoothstep(0.6, 0.85, hair) * 0.5 * smoothstep(0.4, 0.7, wide);
  float low = smoothstep(0.75, 0.0, vAt.y + (n1.g - 0.5) * 0.7), shut = smoothstep(0.6, 0.12, vTone.a);
  dirt = clamp(wall * run * fall * 0.62 + low * 0.5 + shut * (0.2 + 0.3 * n1.r) + ledge * (0.4 + 0.45 * n1.g) + wall * exp(-top * 9.0) * 0.35, 0.0, 1.0) * uDirt;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.4, 0.365, 0.315), dirt);
  float kick = smoothstep(0.74, 0.8, texture2D(uNoise, vec2(side * 0.9, vAt.y * 5.0)).b) * smoothstep(0.55, 0.2, vAt.y) * wall;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05), kick * 0.35 * uDirt); }`;
export const wear = (k: number) => WEAR.replace(/uDirt/g, k.toFixed(2));

const STUCCO = `
{ diffuseColor.rgb = tint * mix(0.9, 1.035, n0.r) * mix(0.965, 1.02, n1.b);
  vec2 c = vMe / vec2(2.7, 1.9) + cell(floor(vMe / 37.0)); vec2 id = floor(c + (n1.rg - 0.5) * 0.09), f = fract(c + (n1.rg - 0.5) * 0.09);
  float roll = cell(id + 3.7), kind = cell(id + 11.1), box = step(0.1, f.x) * step(f.x, 0.35 + 0.6 * kind) * step(0.12, f.y) * step(f.y, 0.4 + 0.5 * cell(id + 5.0));
  if (roll < 0.24) diffuseColor.rgb = mix(diffuseColor.rgb, tint * (kind < 0.55 ? vec3(1.045, 1.05, 1.06) : vec3(0.93, 0.915, 0.88)), box * 0.6);
  float band = texture2D(uNoise, vec2(vMe.x * 1.9, vMe.y * 0.07)).a; diffuseColor.rgb *= mix(0.975, 1.02, band);
  float w = max(fwidth(vMe.x), 0.0012), jx = abs(fract(vMe.x / 3.05) - 0.5) * 3.05, line = 1.0 - smoothstep(0.004, 0.006 + w, abs(jx - 1.525 + 0.0)); line = 1.0 - smoothstep(0.005, 0.007 + w, 1.525 - jx);
  float crack = abs(texture2D(uNoise, vMe * 0.21 + (n1.rb - 0.5) * 0.05).g - 0.5), cw = fwidth(crack);
  float split = (1.0 - smoothstep(0.0012, 0.0016 + cw * 1.2, crack)) * smoothstep(0.62, 0.74, n0.b) * smoothstep(0.02, 0.004, cw);
  float flat_ = smoothstep(0.5, 0.2, abs(vUp.y));
  diffuseColor.rgb *= 1.0 - flat_ * (line * min(1.0, 0.012 / w) * 0.5 + split * 0.42);
  ${wear(1)}
  float bald = smoothstep(0.83, 0.86, texture2D(uNoise, vMe * 1.3).b * 0.7 + n0.g * 0.3) * smoothstep(3.0, 0.2, vAt.y);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.34, 0.31), bald * 0.55); }`;

export const PAINT = `
{ diffuseColor.rgb = tint * mix(0.9, 1.05, n0.r) * mix(0.95, 1.03, n1.b);
  float brush = texture2D(uNoise, vMe * vec2(0.33, 4.3)).a; diffuseColor.rgb *= mix(0.96, 1.03, brush);
  float grey = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(grey) * 1.06 + 0.03, 0.16 * n0.g);
  ${wear(0.72)}
  float bite = texture2D(uNoise, vMe * 4.1).b * 0.55 + texture2D(uNoise, vMe * 1.3 + 0.4).a * 0.45, hurt = exp(-convex * 60.0) * 0.08 + smoothstep(0.7, 0.1, vAt.y) * 0.05, chip = smoothstep(0.82, 0.86, bite + hurt);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.5, 0.48, 0.44), diffuseColor.rgb * 1.3 + 0.03, 0.4), chip * 0.55);
  rough = mix(0.34, 0.48, brush) + dirt * 0.4 + chip * 0.3; }`;

const GLAZE = `
{ float g = dot(tint, vec3(0.3, 0.59, 0.11)); vec4 m = texture2D(uNoise, vMe * vec2(1.7, 0.45));
  diffuseColor.rgb = tint * mix(0.82, 1.2, m.r) * mix(0.9, 1.06, n2.g);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.15, 0.1) * (0.6 + g), smoothstep(0.56, 0.84, m.b) * 0.3);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.5, 0.55) * (0.5 + g), smoothstep(0.56, 0.85, texture2D(uNoise, vMe * vec2(0.9, 0.3) + 0.4).a) * 0.26);
  diffuseColor.rgb *= 1.0 - 0.62 * exp(-min(convex, corner) * 26.0) * (0.5 + 0.5 * m.g);
  ${wear(0.6)}
  rough = 0.42 + 0.28 * m.g + dirt * 0.3; }`;

export const glazing = () => {
  const glass = dress(new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor }), "glass", { edges: true });
  const patch = glass.onBeforeCompile;
  glass.onBeforeCompile = (s, r) => {
    patch.call(glass, s, r);
    s.fragmentShader = s.fragmentShader.replace("#include <premultiplied_alpha_fragment>", "").replace("#include <opaque_fragment>", `
{ vec3 v = normalize(vAt - cameraPosition), n = normalize(vUp); if (dot(v, n) > 0.0) n = -n;
  vec2 wave = vec2(texture2D(uNoise, vMe * 0.17 + vTone.r * 7.0).r, texture2D(uNoise, vMe * 0.21 + 0.5).r) - 0.5;
  n = normalize(n + normalize(cross(vec3(0.0, 1.0, 0.0), n)) * wave.x * 0.03 + vec3(0.0, wave.y * 0.02, 0.0));
  vec3 d = reflect(v, n); float F = 0.03 + 0.95 * pow(1.0 - max(dot(-v, n), 0.0), 5.0), az = atan(d.x, d.z);
  float line = 0.1 + 0.2 * texture2D(uNoise, vec2(az * 0.9, 0.3)).b + 0.07 * step(0.5, fract(az * 3.1));
  vec3 sky = mix(vec3(0.66, 0.76, 0.86), vec3(0.24, 0.42, 0.74), smoothstep(0.1, 0.7, d.y)), far = mix(vec3(0.3, 0.32, 0.34), vec3(0.5, 0.49, 0.47), texture2D(uNoise, vec2(az * 1.7, d.y * 2.0)).g);
  vec3 look = mix(far, sky, smoothstep(line - 0.01, line + 0.02, d.y)); look = mix(look, vec3(0.3, 0.28, 0.26), smoothstep(0.0, -0.06, d.y));
  float film = 0.004 + 0.012 * smoothstep(0.5, 0.9, texture2D(uNoise, vMe * vec2(0.5, 0.34)).b) + 0.02 * exp(-min(convex, corner) * 14.0);
  gl_FragColor = vec4((look * F + vec3(0.5, 0.48, 0.44) * film) * (vec3(streetHour.x) + streetHour.y * vec3(0.32, 0.27, 0.34) + streetHour.z * vec3(0.05, 0.052, 0.075) + streetHour.w * vec3(0.10, 0.065, 0.03)), clamp(0.13 + F * 0.8 + film, 0.0, 1.0)); }`);
  };
  glass.customProgramCacheKey = () => "halls-glass";
  return glass;
};

export const materials = (ctx: Ctx) => {
  shared.uNoise.value ??= noise();
  const load = (u: string, srgb = true) => ctx.tex(u, srgb ? { srgb, clamp: true } : { clamp: true });
  const art = load("halls/art.webp"), mural = load("halls/mural.webp"), grain = ctx.tex("upper/tex/painted_plaster_wall_normal.webp", { metres: 1.7 });
  const std = (name: string, look: Look, extra: T.MeshStandardMaterialParameters = {}) => dress(new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0, ...extra }), name, { edges: true, ...look });
  const set = "roughnessFactor = clamp(rough, 0.15, 1.0);", stucco = std("plaster", { colour: STUCCO, rough: "roughnessFactor = clamp(0.78 + dirt * 0.2, 0.3, 1.0);" }, { normalMap: grain, normalScale: new T.Vector2(0.55, 0.55) });
  const dim = "diffuseColor.rgb *= tint * mix(0.82, 1.06, n1.r) * mix(0.92, 1.04, n2.g);";

  const M: Partial<Record<Mat, T.Material>> = {
    plaster: stucco,
    paint: std("paint", { colour: PAINT, rough: set }, { normalMap: grain, normalScale: new T.Vector2(0.12, 0.12) }),
    tile: std("tile", { colour: GLAZE, rough: set }, { normalMap: grain, normalScale: new T.Vector2(0.3, 0.3) }),
    iron: std("iron", { colour: `diffuseColor.rgb *= tint * mix(0.74, 1.06, n1.r) * mix(0.9, 1.0, n2.b); ${wear(0.5)}`, rough: "roughnessFactor = 0.3 + 0.24 * n1.g + dirt * 0.3;" }, { metalness: 0.82 }),
    soft: std("soft", { colour: dim }, { roughness: 0.82 }),
    gloss: std("gloss", { colour: dim, rough: "roughnessFactor = 0.18 + 0.16 * n1.g;" }),
    print: std("print", { colour: `diffuseColor.rgb *= tint * mix(0.92, 1.03, n1.g); ${wear(0.35)}`, rough: "roughnessFactor = 0.5 + 0.25 * n1.g;" }, { map: art }),
    gilt: std("gilt", { colour: "diffuseColor.rgb *= tint;", rough: "roughnessFactor = 0.3;", after: "totalEmissiveRadiance += diffuseColor.rgb * 0.62;" }, { map: art }),
    wall: std("mural", { colour: `
{ float w = max(fwidth(vMe.x) * 35.0, 0.002), j = abs(fract(vMe.x * 20.0) - 0.5) * 1.75, h = 0.875 - j, seam = 1.0 - smoothstep(0.006, 0.009 + w, h); float pane = cell(vec2(floor(vMe.x * 20.0), 4.0));
  diffuseColor.rgb *= tint * mix(0.94, 1.03, pane) * mix(0.93, 1.03, n0.r); float g = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(g) + 0.012, 0.1 + 0.12 * n0.g);
  diffuseColor.rgb *= 1.0 - seam * min(1.0, 0.016 / w) * 0.85; diffuseColor.rgb += (1.0 - smoothstep(0.006, 0.02 + w, abs(h - 0.02))) * 0.012; ${wear(0.45)} }`, rough: "roughnessFactor = 0.42 + 0.2 * n1.g + dirt * 0.3;" }, { map: mural }),
    globe: std("globe", { after: "totalEmissiveRadiance = tint * (0.6 + 0.5 * max(dot(geometryNormal, geometryViewDir), 0.0)) * 1.25;" }, { roughness: 0.25 }),
    glass: glazing(),
  };
  return M;
};
export const CAST = new Set<Mat>(["plaster", "paint", "tile"]);
