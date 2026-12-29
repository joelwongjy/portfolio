import * as T from "three";

import type { Ctx } from "../../core/types";
import { dress, glazing, PAINT, shared, wear } from "../halls/mats";
import { rgb, type Mat } from "../shops/kit";
import { noise } from "../shops/mats";

const THATCH = `
{ float a = texture2D(uNoise, vec2(vMe.x * 1.7, vMe.y * 0.13)).b, b = texture2D(uNoise, vec2(vMe.x * 5.9 + 0.3, vMe.y * 0.31)).a, c = texture2D(uNoise, vec2(vMe.x * 0.21, vMe.y * 0.4 + 0.2)).g, fade = smoothstep(0.05, 0.008, fwidth(vMe.x));
  diffuseColor.rgb = tint * mix(1.0, mix(0.5, 1.32, a), 0.5 + 0.5 * fade) * mix(1.0, mix(0.55, 1.4, b), fade) * mix(0.8, 1.14, c) * mix(0.84, 1.1, n0.r);
  float grey = dot(diffuseColor.rgb, vec3(0.33, 0.56, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(grey) * vec3(1.02, 1.0, 0.95), 0.2 + 0.45 * smoothstep(0.35, 0.75, n0.g));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.105, 0.04), 0.4 * smoothstep(0.66, 0.86, n1.b * 0.6 + n0.b * 0.4));
  diffuseColor.rgb *= 1.0 - 0.62 * exp(-min(convex, 8.0) * 13.0); }`;
const BAMBOO = `
{ float kind = fract(dot(tint, vec3(91.0, 57.0, 33.0))), u = vMe.x / (0.3 + 0.08 * kind) + kind * 3.0, f = abs(fract(u) - 0.5) * 0.34, w = fwidth(vMe.x), ring = exp(-f * 120.0) * smoothstep(0.05, 0.01, w), bloom = exp(-abs(f - 0.022) * 90.0) * smoothstep(0.05, 0.01, w);
  float grain = texture2D(uNoise, vec2(vMe.x * 0.35 + kind, vMe.y * 5.0)).a, spot = texture2D(uNoise, vMe * vec2(1.6, 4.0) + kind).b;
  diffuseColor.rgb = tint * mix(0.78, 1.14, grain) * mix(0.86, 1.08, n0.r); diffuseColor.rgb = mix(diffuseColor.rgb, tint * vec3(0.42, 0.34, 0.24), smoothstep(0.62, 0.86, spot) * 0.55);
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.3 + 0.03, bloom * 0.4); diffuseColor.rgb *= 1.0 - 0.68 * ring; ${wear(0.4)} rough = 0.42 + 0.25 * spot; }`;
const TIN = `
{ float w = fwidth(vMe.x), wave = sin(vMe.x * 82.67), fade = smoothstep(0.05, 0.012, w), sheet = abs(fract(vMe.x / 0.84) - 0.5) * 0.84, row = fract(vMe.y / 2.1) * 2.1;
  float rust = smoothstep(0.56, 0.78, texture2D(uNoise, vec2(vMe.x * 0.45, vMe.y * 0.11)).b * 0.6 + n1.g * 0.4 + 0.16 * exp(-row * 5.0)), streak = texture2D(uNoise, vec2(vMe.x * 1.4, vMe.y * 0.06)).a;
  float each = cell(vec2(floor(vMe.x / 0.84), floor(vMe.y / 2.1)));
  diffuseColor.rgb = tint * mix(0.8, 1.12, each) * mix(0.82, 1.1, streak) * mix(1.0, 0.8 + 0.26 * wave, fade);
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.21, 0.085, 0.034), vec3(0.34, 0.16, 0.07), n2.g) * mix(1.0, 0.82 + 0.2 * wave, fade), rust * 0.72);
  diffuseColor.rgb *= 1.0 - 0.4 * exp(-row * 60.0) - 0.22 * exp(-(0.42 - sheet) * 130.0) * fade; rough = 0.46 + 0.4 * rust; }`;

// Under the roof of the river launches' dock: what the water and the sunlit paving throw back up at posts, beams and boards. Turn it down here; 0 is none.
const DOCK_GLOW = 0.2;
const DOCK = `
{ vec2 d = vAt.xz - vec2(-114.01, -87.74); float u = dot(d, vec2(0.957, -0.29)), v = dot(d, vec2(0.29, 0.957));     // along the dock, and out over the water
  float under = smoothstep(-6.22, -6.12, v) * smoothstep(max(0.5, 3.4 * step(abs(u - 15.0), 4.0)), 0.1, v) * step(0.02, u) * step(u, 29.98) * step(vAt.y, 3.46);
  if (under > 0.0) totalEmissiveRadiance += diffuseColor.rgb * mix(vec3(0.95, 0.88, 0.74), vec3(0.78, 0.92, 0.8), smoothstep(-4.5, 0.0, v)) * (${DOCK_GLOW.toFixed(3)} * under * (0.75 - 0.35 * normalize(vUp).y) * (0.7 + 0.5 * smoothstep(-6.0, 0.0, v))); }`;

export const looks = (ctx: Ctx) => {
  shared.uNoise.value ??= noise();
  const std = (name: string, look: Parameters<typeof dress>[2], extra: T.MeshStandardMaterialParameters = {}) => dress(new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0, ...extra }), `bazaar-${name}`, { edges: true, ...look });
  const scan = (url: string, metres: number, srgb = false) => ctx.tex(url, { srgb, metres });
  const set = "roughnessFactor = clamp(rough, 0.15, 1.0);", dim = "diffuseColor.rgb *= tint * mix(0.8, 1.08, n1.r) * mix(0.9, 1.05, n2.g);", two = { side: T.DoubleSide };
  const M: Partial<Record<Mat, T.Material>> = {
    paint: std("paint", { colour: PAINT, rough: set, after: DOCK }),
    plaster: std("plaster", { colour: `{ float g = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = tint * mix(0.72, 1.2, smoothstep(0.15, 0.85, g)) * mix(0.82, 1.06, n0.r) * mix(0.93, 1.04, n1.b); ${wear(0.95)} }`, rough: "roughnessFactor = 0.88;" }, { map: scan("upper/tex/painted_plaster_wall_color.webp", 1.7, true), normalMap: scan("upper/tex/painted_plaster_wall_normal.webp", 1.7), normalScale: new T.Vector2(0.9, 0.9) }),
    stone: std("thatch", { colour: THATCH, rough: "roughnessFactor = 0.95;" }, two),
    tile: std("tin", { colour: TIN, rough: set, after: DOCK }, two),
    gloss: std("bamboo", { colour: BAMBOO, rough: set }),
    brick: std("boards", { colour: `{ float g = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = tint * mix(0.45, 1.45, smoothstep(0.05, 0.95, g)) * mix(0.84, 1.08, n0.r); ${wear(0.8)} }`, rough: "roughnessFactor = 0.8;", after: DOCK }, { map: scan("upper/tex/WoodSiding009_color.webp", 1.6, true), normalMap: scan("upper/tex/WoodSiding009_normal.webp", 1.6), normalScale: new T.Vector2(1, 1) }),
    wood: std("timber", { colour: `{ float g = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = tint * mix(0.5, 1.5, smoothstep(0.02, 0.45, g)) * mix(0.8, 1.08, n1.r); ${wear(0.6)} }`, rough: "roughnessFactor = 0.78;", after: DOCK }, { map: scan("green/tex/wood_table_001_color.webp", 1.4, true) }),
    soft: std("soft", { colour: dim }, { roughness: 0.85 }),
    iron: std("iron", { colour: "diffuseColor.rgb *= tint * mix(0.75, 1.1, n1.r);", rough: "roughnessFactor = 0.45 + 0.24 * n1.g;" }, { metalness: 0.4 }),
    globe: std("globe", { after: "totalEmissiveRadiance = tint * (0.45 + 0.4 * max(dot(geometryNormal, geometryViewDir), 0.0));" }, { roughness: 0.4 }),
    cloth: std("cloth", { colour: "diffuseColor.rgb = tint * mix(0.78, 1.05, n0.r) * mix(0.9, 1.04, n1.g) * mix(0.95, 1.03, n2.b);", after: `
#if NUM_DIR_LIGHTS > 0
{ float thin = max(0.0, dot(-geometryNormal, directionalLights[0].direction)); totalEmissiveRadiance += diffuseColor.rgb * directionalLights[0].color * thin * 0.1; }
#endif` }, { ...two, roughness: 0.92 }),
    glass: glazing(),
  };
  return M;
};
export const CAST = new Set<Mat>(["plaster", "stone", "tile", "brick", "wood", "cloth"]);
export const C = {
  straw: rgb("#a98d60"), old: rgb("#8d744c"), cane: rgb("#a88a58"), green: rgb("#8c8a45"), teak: rgb("#6d4a2e"), dark: rgb("#3a2a1e"), grey: rgb("#8b7c69"), cream: rgb("#e2d3b2"), ochre: rgb("#cf9a55"), rose: rgb("#c98a6a"), sand: rgb("#d9c199"), lime: rgb("#e6dfcd"),
  leaf: rgb("#3f6b52"), jade: rgb("#2f7a72"), red: rgb("#a23a1e"), brick: rgb("#a5441f"), saffron: rgb("#d38a24"), indigo: rgb("#2f4468"), white: rgb("#e9e2d2"), tin: rgb("#8f938c"), rust: rgb("#7c4a34"), black: rgb("#1d1a17"), rope: rgb("#c2a676"), lamp: [1, 0.74, 0.4] as [number, number, number],
};
