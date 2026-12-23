import * as T from "three";

import type { Ctx } from "../../core/types";
import { dress, glazing, shared, wear } from "../halls/mats";
import type { Mat } from "../shops/kit";
import { noise } from "../shops/mats";

const BOARDS = `
{ float e = 0.165, b = vMe.y / e, row = floor(b), f = fract(b), w = max(fwidth(b), 0.001), fade = smoothstep(0.9, 0.25, w);
  float shift = cell(vec2(row, 3.0)) * 3.0, run = (vMe.x + shift) / 3.4, joint = 1.0 - smoothstep(0.002, 0.003 + fwidth(vMe.x), abs(fract(run) - 0.5) * 3.4);
  float each = cell(vec2(row, floor(run + 0.5)));
  diffuseColor.rgb = tint * mix(0.92, 1.04, n0.r) * mix(1.0, mix(0.95, 1.04, each), fade) * mix(0.97, 1.02, texture2D(uNoise, vec2(vMe.x * 0.3, vMe.y * 6.0)).a);
  float under = smoothstep(0.8, 1.0, f) * 0.5 + smoothstep(0.1 + w, 0.0, f) * 0.1;
  diffuseColor.rgb *= 1.0 - under * fade - joint * 0.3 * fade; diffuseColor.rgb *= 1.0 + fade * 0.05 * smoothstep(0.0, 0.12, f) * smoothstep(0.35, 0.1, f);
  ${wear(0.5)} }`;

const FRESH = `
{ diffuseColor.rgb = tint * mix(0.93, 1.04, n0.r) * mix(0.97, 1.02, n1.b); float brush = texture2D(uNoise, vMe * vec2(0.33, 4.3)).a; diffuseColor.rgb *= mix(0.97, 1.02, brush); ${wear(0.34)} rough = mix(0.38, 0.5, brush) + dirt * 0.4; }`;

const SHINGLE = `
{ vec2 c = vMe / vec2(0.22, 0.115); float row = floor(c.y); c.x += cell(vec2(row, 7.0)) * 5.0; float col = floor(c.x), fx = fract(c.x), fy = fract(c.y);
  float drop = 0.2 * step(0.5, cell(vec2(col, row + 31.0))), w = max(fwidth(c.x), fwidth(c.y)), fade = smoothstep(1.1, 0.3, w);
  float roll = cell(vec2(col, row)), roll2 = cell(vec2(col + 9.0, row + 4.0));
  vec3 a = vec3(0.040, 0.034, 0.037), b = vec3(0.130, 0.096, 0.090), d = vec3(0.235, 0.172, 0.146), g = vec3(0.074, 0.059, 0.061);
  vec3 pick = roll < 0.42 ? a : roll < 0.72 ? g : roll < 0.91 ? b : d; pick *= mix(0.82, 1.2, roll2);
  float grain = texture2D(uNoise, vec2(vMe.x * 5.0, vMe.y * 0.7)).b, gap = smoothstep(0.05, 0.02, min(fx, 1.0 - fx)), butt = smoothstep(0.1 + drop, 0.0 + drop, 1.0 - fy);
  vec3 near_ = pick * mix(0.78, 1.18, grain) * (1.0 - 0.65 * gap) * (1.0 - 0.6 * butt) * (1.0 + 0.25 * smoothstep(0.16, 0.0, fy)), far_ = vec3(0.082, 0.064, 0.063) * mix(0.85, 1.15, n1.r);
  diffuseColor.rgb = tint * mix(far_, near_, fade) * mix(0.82, 1.12, n0.g);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.19, 0.17), 0.16 * smoothstep(0.45, 0.8, n0.b)); }`;

export const looks = (ctx: Ctx) => {
  shared.uNoise.value ??= noise();
  const std = (name: string, look: Parameters<typeof dress>[2], extra: T.MeshStandardMaterialParameters = {}) => dress(new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0, ...extra }), `inn-${name}`, { edges: true, ...look });
  const scan = (kind: string, srgb = false) => ctx.tex(`upper/tex/red_brick_03_${kind}.webp`, { srgb, metres: 1.05 });
  const set = "roughnessFactor = clamp(rough, 0.15, 1.0);", dim = "diffuseColor.rgb *= tint * mix(0.84, 1.06, n1.r) * mix(0.93, 1.04, n2.g);";
  const M: Partial<Record<Mat, T.Material>> = {
    paint: std("paint", { colour: FRESH, rough: set }),
    tile: std("boards", { colour: BOARDS, rough: "roughnessFactor = 0.5 + dirt * 0.3;" }),
    stone: std("shingle", { colour: SHINGLE, rough: "roughnessFactor = 0.88;" }),
    brick: std("brick", { colour: `diffuseColor.rgb *= tint * 2.3 * mix(0.85, 1.08, n0.r); ${wear(0.7)}`, rough: "roughnessFactor = 0.85;" }, { map: scan("color", true), normalMap: scan("normal"), normalScale: new T.Vector2(0.9, 0.9) }),
    soft: std("soft", { colour: dim }, { roughness: 0.85 }),
    gloss: std("gloss", { colour: dim, rough: "roughnessFactor = 0.2 + 0.18 * n1.g;" }),
    iron: std("iron", { colour: "diffuseColor.rgb *= tint * mix(0.75, 1.1, n1.r);", rough: "roughnessFactor = 0.34 + 0.24 * n1.g;", metal: "metalnessFactor = step(0.2, tint.r) * 0.9;" }),
    globe: std("globe", { after: "totalEmissiveRadiance = tint * (0.55 + 0.45 * max(dot(geometryNormal, geometryViewDir), 0.0));" }, { roughness: 0.22 }),
    cloth: std("cloth", { colour: "diffuseColor.rgb = tint * mix(0.86, 1.05, n0.r) * mix(0.94, 1.03, n1.g) * mix(0.97, 1.02, n2.b); { float low = smoothstep(0.5, 0.85, n0.b); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.84, 0.8, 0.76), low * 0.35); }", after: `
#if NUM_DIR_LIGHTS > 0
{ float thin = max(0.0, dot(-geometryNormal, directionalLights[0].direction)); totalEmissiveRadiance += diffuseColor.rgb * sqrt(diffuseColor.rgb) * directionalLights[0].color * thin * 0.16; }
#endif` }, { side: T.DoubleSide, roughness: 0.92 }),
    glass: glazing(),
  };
  return M;
};
export const CAST = new Set<Mat>(["paint", "tile", "stone", "brick", "cloth"]);
