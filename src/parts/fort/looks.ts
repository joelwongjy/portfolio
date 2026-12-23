import * as T from "three";

import type { Ctx } from "../../core/types";
import { dress, glazing, PAINT, shared, wear } from "../halls/mats";
import type { Mat } from "../shops/kit";
import { noise } from "../shops/mats";

const LOG = `
if (vMe.y < -50.0) {
  vec2 p = vMe + vec2(0.0, 100.0); float r = length(p), a = atan(p.y, p.x), wob = texture2D(uNoise, p * 1.4 + vTone.rg).r;
  float ring = 0.5 + 0.5 * sin(r * 330.0 + wob * 9.0), split = smoothstep(0.035, 0.0, abs(sin(a * 1.5 + wob * 2.0)) * r * 3.0) * smoothstep(0.02, 0.07, r);
  diffuseColor.rgb = tint * mix(0.72, 1.06, ring) * mix(0.8, 1.05, n2.g) * (1.0 - split * 0.7); rough = 0.9;
} else {
  float grain = texture2D(uNoise, vMe * vec2(0.33, 5.3)).b, streak = texture2D(uNoise, vMe * vec2(0.11, 1.9) + 0.2).a, fine = texture2D(uNoise, vMe * vec2(1.3, 17.0)).g;
  float check = smoothstep(0.66, 0.72, texture2D(uNoise, vMe * vec2(0.16, 6.1) + 0.37).g), knot = smoothstep(0.8, 0.86, texture2D(uNoise, vMe * vec2(1.6, 2.6) + 0.7).r);
  diffuseColor.rgb = tint * mix(0.68, 1.16, grain) * mix(0.8, 1.12, streak) * mix(0.86, 1.08, fine);
  float grey = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(grey) * vec3(1.12, 1.06, 0.98), 0.3 + 0.45 * smoothstep(0.35, 0.7, n0.g));
  diffuseColor.rgb *= 1.0 - check * 0.42 - knot * 0.35;
  ${wear(0.55)} rough = 0.72 + 0.2 * grain; }`;

const SIDING = `
{ float e = 0.17, b = vMe.y / e, row = floor(b), f = fract(b), w = max(fwidth(b), 0.001), fade = smoothstep(0.9, 0.25, w);
  float run = (vMe.x + cell(vec2(row, 3.0)) * 3.0) / 4.9, joint = 1.0 - smoothstep(0.002, 0.004 + fwidth(vMe.x), abs(fract(run) - 0.5) * 4.9), each = cell(vec2(row, floor(run + 0.5)));
  float grain = texture2D(uNoise, vec2(vMe.x * 0.5 + each * 3.0, vMe.y * 9.0)).b, bare = smoothstep(0.62, 0.74, texture2D(uNoise, vec2(vMe.x * 0.7 + each, vMe.y * 3.7)).a * 0.6 + n1.g * 0.25 + grain * 0.2);
  vec3 worn = mix(tint, vec3(dot(tint, vec3(0.3, 0.59, 0.11))) * 1.08, 0.24 + 0.2 * n0.g); diffuseColor.rgb = worn * mix(0.88, 1.05, n0.r) * mix(1.0, mix(0.86, 1.08, each), fade) * mix(0.9, 1.05, grain);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.27, 0.235, 0.195) * mix(0.7, 1.15, grain), bare * 0.6);
  float under = smoothstep(0.82, 1.0, f) * 0.6 + smoothstep(0.1 + w, 0.0, f) * 0.12; diffuseColor.rgb *= 1.0 - under * fade - joint * 0.28 * fade;
  ${wear(0.6)} rough = 0.62 + 0.25 * bare; }`;

const PLANK = `
{ float e = 0.2, b = vMe.x / e, row = floor(b), f = fract(b), w = max(fwidth(b), 0.001), fade = smoothstep(0.9, 0.25, w), each = cell(vec2(row, 5.0));
  float grain = texture2D(uNoise, vec2(vMe.x * 8.0, vMe.y * 0.45 + each * 4.0)).b, gap = smoothstep(0.05 + w, 0.02, min(f, 1.0 - f)), nail = 0.0;
  diffuseColor.rgb = tint * mix(1.0, mix(0.72, 1.12, each), fade) * mix(0.75, 1.12, grain) * mix(0.85, 1.05, n0.r) * (1.0 - gap * 0.75 * fade); ${wear(0.4)} rough = 0.85; }`;

const SHAKE = `
{ vec2 c = vMe / vec2(0.17, 0.24); float row = floor(c.y + 0.001); c.x += cell(vec2(row, 7.0)) * 5.0; float col = floor(c.x), fx = fract(c.x), fy = fract(c.y + 0.001), w = max(fwidth(c.x), fwidth(c.y)), fade = smoothstep(1.1, 0.3, w);
  float roll = cell(vec2(col, row)), warm = cell(vec2(col + 9.0, row + 4.0)), grain = texture2D(uNoise, vec2(vMe.x * 6.0, vMe.y * 0.6 + roll)).b, gap = smoothstep(0.07, 0.025, min(fx, 1.0 - fx)), butt = smoothstep(0.12, 0.0, fy), above = smoothstep(0.8, 1.0, fy);
  vec3 pick = mix(vec3(0.17, 0.15, 0.13), vec3(0.34, 0.3, 0.255), roll); pick = mix(pick, vec3(0.29, 0.2, 0.13), warm * 0.45);
  vec3 near_ = pick * mix(0.62, 1.2, grain) * (1.0 - 0.72 * gap) * (1.0 - 0.45 * above) * (1.0 + 0.15 * butt);
  diffuseColor.rgb = tint * mix(vec3(0.22, 0.19, 0.16), near_, fade) * mix(0.8, 1.15, n0.g); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.15, 0.09), 0.3 * smoothstep(0.6, 0.85, n1.b)); }`;

const ADOBE = `
{ diffuseColor.rgb = tint * mix(0.86, 1.06, n0.r) * mix(0.93, 1.04, n1.b) * mix(0.96, 1.03, n2.g);
  float patch_ = smoothstep(0.62, 0.7, texture2D(uNoise, vMe * 0.13 + 0.4).b); diffuseColor.rgb = mix(diffuseColor.rgb, tint * vec3(1.05, 0.96, 0.86), patch_ * 0.5);
  float crack = abs(texture2D(uNoise, vMe * 0.23 + (n1.rb - 0.5) * 0.06).g - 0.5), cw = fwidth(crack); diffuseColor.rgb *= 1.0 - 0.4 * (1.0 - smoothstep(0.0012, 0.0016 + cw * 1.2, crack)) * smoothstep(0.5, 0.7, n0.b) * smoothstep(0.02, 0.004, cw);
  ${wear(0.7)}
  float bald = smoothstep(0.7, 0.74, texture2D(uNoise, vMe * 0.9).b * 0.6 + n0.g * 0.4) * smoothstep(2.6, 0.1, vAt.y); float brick_ = step(0.08, fract(vMe.y / 0.12)) * step(0.04, fract(vMe.x / 0.34 + 0.5 * mod(floor(vMe.y / 0.12), 2.0)));
  diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(0.3, 0.2, 0.13), vec3(0.4, 0.24, 0.14), brick_) * mix(0.8, 1.1, n2.r), bald * 0.85); }`;

const CLAY = `
{ float g = texture2D(uNoise, vMe * vec2(1.3, 0.7)).b; diffuseColor.rgb = tint * mix(0.72, 1.12, g) * mix(0.88, 1.06, n2.g); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.32, 0.3, 0.25), 0.4 * smoothstep(0.55, 0.8, n1.r)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.07, 0.06, 0.05), 0.35 * smoothstep(0.6, 0.85, n0.b)); }`;

export const looks = (ctx: Ctx) => {
  shared.uNoise.value ??= noise();
  const std = (name: string, look: Parameters<typeof dress>[2], extra: T.MeshStandardMaterialParameters = {}) => dress(new T.MeshStandardMaterial({ roughness: 0.7, metalness: 0, ...extra }), `fort-${name}`, { edges: true, ...look });
  const set = "roughnessFactor = clamp(rough, 0.2, 1.0);", stucco = ctx.tex("upper/tex/painted_plaster_wall_normal.webp", { metres: 1.7 });
  const M: Partial<Record<Mat, T.Material>> = {
    wood: std("log", { colour: LOG, rough: set }), wall: std("siding", { colour: SIDING, rough: set }), floor: std("plank", { colour: PLANK, rough: set }),
    stone: std("shake", { colour: SHAKE, rough: "roughnessFactor = 0.9;" }), plaster: std("adobe", { colour: ADOBE, rough: "roughnessFactor = 0.92;" }, { normalMap: stucco, normalScale: new T.Vector2(0.8, 0.8) }),
    tile: std("clay", { colour: CLAY, rough: "roughnessFactor = 0.82;" }), paint: std("paint", { colour: PAINT, rough: set }),
    soft: std("soft", { colour: "diffuseColor.rgb *= tint * mix(0.82, 1.06, n1.r) * mix(0.92, 1.04, n2.g);" }, { roughness: 0.88 }),
    iron: std("iron", { colour: "diffuseColor.rgb *= tint * mix(0.75, 1.1, n1.r);", rough: "roughnessFactor = 0.45 + 0.24 * n1.g;", metal: "metalnessFactor = 0.6;" }),
    globe: std("globe", { after: "totalEmissiveRadiance = tint * (0.55 + 0.45 * max(dot(geometryNormal, geometryViewDir), 0.0));" }, { roughness: 0.22 }),
    glass: glazing(),
  };
  return M;
};
export const CAST = new Set<Mat>(["wood", "wall", "plaster", "stone", "tile", "paint"]);
