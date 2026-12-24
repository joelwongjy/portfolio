import * as T from "three";

import { CARRY, motion } from "../../core/motion";
import type { Ctx } from "../../core/types";
import { ROW, type Drape } from "./load";

export const BONES = 83, POSES = 8;
type Kind = "cloth" | "skin" | "hair" | "hard" | "bars" | "load" | "smear";

// ------------------------------------------------------------------ vertices: poses blended, wind added, then carried by the bones of this frame and of the last
const VERTEX = /* glsl */ `
attribute vec4 spot, aux, joint, weight;
uniform highp sampler2D uBones;
uniform mat4 uSeen;
varying vec4 vNow, vWas;
varying vec2 vMap;
varying vec4 vAux;
varying vec3 vRest;
flat varying int vMat;
vec3 gPos, gNor, gWas;
mat4x3 boneAt(int j, int row) { return mat4x3(texelFetch(uBones, ivec2(j * 4, row), 0).xyz, texelFetch(uBones, ivec2(j * 4 + 1, row), 0).xyz, texelFetch(uBones, ivec2(j * 4 + 2, row), 0).xyz, texelFetch(uBones, ivec2(j * 4 + 3, row), 0).xyz); }
mat4x3 bonesAt(int row) {
  ivec4 j = ivec4(joint + 0.5);
  mat4x3 m = boneAt(j.x, row) * weight.x;
  if (weight.y > 0.0) m += boneAt(j.y, row) * weight.y;
  if (weight.z > 0.0) m += boneAt(j.z, row) * weight.z;
  if (weight.w > 0.0) m += boneAt(j.w, row) * weight.w;
  return m;
}
vec3 unfold(vec2 e) { vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y)); float t = max(-n.z, 0.0); n.xy += vec2(n.x >= 0.0 ? -t : t, n.y >= 0.0 ? -t : t); return normalize(n); }
#ifdef CLOTH
uniform highp isampler2D uPlace;
uniform sampler2D uTurn;
uniform float uPose[${POSES}];
uniform vec4 uWind;
uniform int uRows;
// Ripples run down the cloth from the shoulders; they are a smooth field through space, so seams never open.
float ripple(vec3 p, float t, out vec3 g) {
  vec3 k1 = vec3(9.0, -21.0, 6.0), k2 = vec3(-24.0, -33.0, 13.0), k3 = vec3(37.0, -14.0, -30.0);
  vec3 a = vec3(dot(p, k1), dot(p, k2), dot(p, k3)) - t * vec3(9.0, 15.0, 22.0) + vec3(0.0, 1.7 * sin(p.y * 5.0 + t * 1.3), 0.9 * sin(p.x * 7.0 - t * 2.1)), s = sin(a), c = cos(a);
  g = k1 * c.x * 0.50 + k2 * c.y * 0.32 + k3 * c.z * 0.18;
  return dot(s, vec3(0.50, 0.32, 0.18));
}
#endif
void place() {
  vec3 p = spot.xyz / 16384.0, n;
#ifdef CLOTH
  int id = gl_VertexID, x = id % ${ROW}, y = id / ${ROW}; vec4 t0 = texelFetch(uTurn, ivec2(x, y), 0);
  p = vec3(texelFetch(uPlace, ivec2(x, y), 0).xyz); n = vec3(0.0); float open = 0.0;
  for (int k = 0; k < ${POSES}; k++) { float w = uPose[k]; if (w < 0.004) continue; if (k > 0) p += vec3(texelFetch(uPlace, ivec2(x, y + k * uRows), 0).xyz) * w; vec4 t = texelFetch(uTurn, ivec2(x, y + k * uRows), 0); n += unfold(t.xy * 2.0 - 1.0) * w; open += t.z * w; }
  p /= 16384.0; n = normalize(n); vAux = vec4(open, aux.yzw);
  vec3 g; float loose = aux.y * aux.y, r = ripple(p, uWind.y, g), a = uWind.x * loose * (aux.z > 0.5 ? 0.0075 : 0.0105);
  p += n * (a * (r + 0.55)); n = normalize(n - (g - n * dot(g, n)) * a * 0.55);
#else
  n = unfold(normal.xy); vAux = aux;
#endif
  vRest = p;
  mat4x3 m = bonesAt(0);
  gPos = m * vec4(p, 1.0); gNor = normalize(mat3(m) * n); gWas = bonesAt(1) * vec4(p, 1.0);
}`;
const SET = /* glsl */ `place(); vMap = uv * uSpan; vMat = int(spot.w + 0.5); vNow = projectionMatrix * viewMatrix * vec4(gPos, 1.0); vWas = uSeen * vec4(gWas, 1.0);`;

// ------------------------------------------------------------------ pixels
const COMMON = /* glsl */ `
varying vec4 vNow, vWas;
varying vec2 vMap;
varying vec4 vAux;
varying vec3 vRest;
flat varying int vMat;
uniform float uCarry, uBlur;
uniform vec2 uWide;
uniform mediump sampler2DArray uDetail;
${CARRY}
float gRough, gMetal, gCoat, gSkin, gThin, gOpen, gRim; vec3 gBump, gDx, gDy;
mat3 along(vec3 p, vec3 n, vec2 uv) {
  vec3 q0 = dFdx(p), q1 = dFdy(p); vec2 s0 = dFdx(uv), s1 = dFdy(uv); vec3 a = cross(q1, n), b = cross(n, q0), t = a * s0.x + b * s1.x, u = a * s0.y + b * s1.y;
  float d = max(dot(t, t), dot(u, u)), k = d == 0.0 ? 0.0 : inversesqrt(d); return mat3(t * k, u * k, n);
}
vec3 leaf(vec2 uv, float layer) { return texture(uDetail, vec3(uv, layer)).xyz; }
`;
const PAINT: Record<Kind, string> = {
  cloth: /* glsl */ `
uniform sampler2D uPrint, uSeams;
vec4 paint() {
  vec2 uv = vMap; bool shirt = vMat == 0 || (vMat == 3 && uv.y > -1.0 && !(uv.y > 0.783 && uv.y < 1.319)), inside = !gl_FrontFacing || vMat == 3;
  vec3 seam = texture(uSeams, uv / 1.58).xyz, blot = leaf(uv * 1.7, 6.0), c; float st = seam.z * 2.0 - 1.0;
  if (vMat == 2) { gBump = vec3(0.0); gRough = 0.28; gRim = 0.2; return vec4(0.74, 0.69, 0.58, 1.0); }
  if (shirt) {
    vec3 w = leaf(uv / 0.0155, 0.0); c = texture(uPrint, uv / 0.40).rgb; c = mix(c, vec3(0.030, 0.165, 0.170), 0.22); c = mix(c, vec3(dot(c, vec3(0.33))), 0.12) * 0.62;
    c *= 0.93 + 0.28 * (w.z - 0.5) + 0.14 * blot.z; if (inside) c = mix(c, vec3(0.30, 0.44, 0.43), 0.55) * 0.82;
    gBump = vec3((seam.xy - 0.5) * 2.0 * 1.15 + (w.xy - 0.5) * 0.75, 0.0); c = mix(c, vec3(0.16, 0.36, 0.36), clamp(st, 0.0, 1.0) * 0.75); gRough = 0.86;
  } else {
    vec3 w = leaf(uv / 0.0185, 1.0); c = vec3(0.262, 0.196, 0.122) * (0.84 + 0.75 * (w.z - 0.5) + 0.30 * blot.z); if (inside) c *= 0.8;
    c = mix(c, c * 1.22 + 0.012, smoothstep(0.54, 0.62, seam.y) * 0.5); gBump = vec3((seam.xy - 0.5) * 2.0 * 1.2 + (w.xy - 0.5) * 0.95, 0.0); c = mix(c, vec3(0.46, 0.36, 0.23), clamp(st, 0.0, 1.0) * 0.85); gRough = 0.92; gOpen = 0.32 + 0.68 * gOpen;
  }
  c *= (1.0 + min(st, 0.0) * 0.45) * mix(0.66, 1.06, smoothstep(0.35, 0.95, gOpen)); gRim = 1.0; gOpen *= inside ? 0.62 : 1.0; return vec4(c, 1.0);
}`,
  skin: /* glsl */ `
uniform sampler2D uSkin, uSkinN;
vec4 paint() {
  vec3 c = texture(uSkin, vMap).rgb, n = texture(uSkinN, vMap).xyz, pore = leaf(vMap * 21.0, 5.0), blot = leaf(vMap * 5.0, 6.0);
  c = mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.80) * vec3(0.735, 0.735, 0.745) * (1.0 + 0.30 * (pore.z - 0.5)) * (0.96 + 0.08 * blot.z);
  vec3 q = vRest - vec3(0.0, 1.672, 0.056); float az = abs(atan(q.x, q.z)), line = az > 2.25 ? -0.47 - 0.025 * cos((az - 3.14159) * 3.0) : -0.485 + (2.25 - az) * 1.12;
  float s = max(vAux.y, step(1.9, az) * smoothstep(line - 0.26, line + 0.16, atan(q.y, length(q.xz)))), k = smoothstep(0.05, 0.92, s + (pore.z - 0.5) * 0.9 * s * (1.0 - s)); c = mix(c, vec3(0.0110, 0.0080, 0.0064), k * 0.992); c = mix(c, c * vec3(0.80, 0.80, 0.82), vAux.z * 0.35);
  gBump = vec3((n.xy - 0.5) * 2.0 * mix(0.40, 0.70, smoothstep(0.5, 0.8, vRest.y)) + (pore.xy - 0.5) * 0.36, 0.0); gRough = clamp(n.z * 0.86 + 0.02 + k * 0.5, 0.34, 0.95); gSkin = 1.0 - k; gThin = gSkin * smoothstep(0.070, 0.092, abs(vRest.x)) * step(1.6, vRest.y) * step(abs(vRest.x), 0.12); return vec4(c, 1.0);
}`,
  hair: /* glsl */ `
uniform sampler2D uStrand;
vec4 paint() {
  vec2 s = texture(uStrand, vMap).rg, d = fwidth(vMap * vec2(512.0, 256.0)); float a = s.g * (1.0 + 0.35 * max(0.0, 0.5 * log2(max(dot(d, d), 1e-6)))); vec3 q = vRest - vec3(0.0, 1.672, 0.056); float az = abs(atan(q.x, q.z)), el = atan(q.y, length(q.xz)), line = az > 2.25 ? -0.47 - 0.025 * cos((az - 3.14159) * 3.0) : az > 1.78 ? -0.485 + (2.25 - az) * 1.12 : -1.6;
  // clippered at the neck: strands thin out over the last two centimetres in place of ending on an edge
  float fade = smoothstep(line + 0.05, line + 0.42, el), grit = fract(sin(dot(floor(vRest * vec3(1400.0, 330.0, 1400.0)), vec3(12.99, 78.23, 37.72))) * 43758.5); if (a < 0.42 || fade < grit) discard;
  gRough = 0.78; gRim = 0.0; return vec4(vec3(0.0058, 0.0044, 0.0037) * (0.60 + 0.55 * s.r) * (0.75 + 0.45 * (1.0 - vMap.y)), 1.0);
}`,
  hard: /* glsl */ `
uniform sampler2D uPlate;
uniform vec4 uTint[27], uStuff[27];
vec4 paint() {
  vec4 tint = uTint[vMat], stuff = uStuff[vMat]; vec3 c = tint.rgb; gRough = tint.a; gMetal = stuff.x; gCoat = stuff.y; float layer = stuff.z, amp = stuff.w, edge = vAux.y * 2.0 - 1.0; bool worn = vMat >= 15;
  vec3 a = abs(normalize(cross(gDx, gDy))), q = vRest; bool flatMap = !worn || dot(vMap, vMap) < 1e-6; vec2 uv = flatMap ? (a.y > a.x && a.y > a.z ? q.xz : a.x > a.z ? q.zy : q.xy) : vMap;
  float size = layer < 1.5 ? 0.020 : layer < 2.5 ? 0.075 : layer < 3.5 ? 0.045 : 0.040; vec3 d = leaf(uv / size, layer); gBump = vec3((d.xy - 0.5) * 2.0 * amp, flatMap ? 1.0 : 0.0); vMapUsed = uv; c *= 1.0 + (d.z - 0.5) * (worn ? 0.6 : 0.35);
  vec3 blot = leaf(uv * (worn ? 6.0 : 1.9), 6.0);
  if (!worn) {
    // rubbed edges, fine scratches, road dust that thins with height
    float scratch = blot.y * smoothstep(0.42, 0.75, leaf(uv * 0.63, 6.0).x), low = smoothstep(0.42, 0.04, vRest.y), up = smoothstep(0.35, 0.95, gUp), rub = smoothstep(0.16, 0.42, edge) * smoothstep(0.38, 0.7, blot.x);
    if (vMat == 0) { c = mix(c, vec3(0.36, 0.045, 0.04), rub * 0.16); gRough += scratch * 0.18; c *= 0.93 + 0.14 * blot.z; }
    else if (vMat == 1 || vMat == 14) c = mix(c, vec3(0.085), rub * 0.55 + scratch * 0.25);
    else if (vMat == 2) { c = mix(c, vec3(0.060, 0.055, 0.050), rub * 0.5); gRough += (blot.z - 0.5) * 0.12; }
    else if (vMat == 4 || vMat == 5 || vMat == 11) gRough += scratch * 0.2 + (blot.x - 0.5) * 0.25;
    if (vMat == 6) { // tread: two rows of slanted blocks either side of a groove, carried over the shoulder; the ground keeps the tops pale and the cuts dark. At speed it smears to an even grey.
      float r = length(vRest.yz), side = abs(vRest.x), on = smoothstep(0.101, 0.106, r) * step(r, 0.135) * step(side, 0.05), ph = fract(atan(vRest.z, vRest.y) * 3.1831 + side * 17.0 + step(0.0, vRest.x) * 0.5), px = max(fwidth(side), 1e-5);
      float cut = smoothstep(0.0, 0.07, ph) * smoothstep(0.36, 0.29, ph) * smoothstep(0.006, 0.009, side); cut = max(cut, smoothstep(0.0040 + px, 0.0026, side)); cut = mix(cut, 0.30, uBlur * 0.9);
      c = mix(c, mix(vec3(0.052, 0.049, 0.045) * (0.85 + 0.3 * blot.x), vec3(0.0035), cut), on); gOpen *= 1.0 - 0.8 * cut * on; }
    if (vMat == 13) { vec2 p = vec2((vRest.x + 0.06) / 0.12, 0.5 - (vRest.y - 0.196) / 0.041); c = texture(uPlate, p).rgb; }
    float dust = clamp((0.10 + 0.62 * low * (0.35 + 0.65 * up) + 0.16 * up) * smoothstep(0.15, 1.0, blot.x + 0.18 * low), 0.0, 1.0) * (vMat == 0 ? 0.45 : vMat == 6 ? 0.75 : vMat == 7 ? 1.0 : vMat >= 8 && vMat <= 10 ? 0.35 : 0.72);
    c = mix(c, vec3(0.150, 0.128, 0.100), clamp(dust * 0.42, 0.0, 0.72)); gRough = mix(gRough, 0.92, clamp(dust * 0.75, 0.0, 1.0)); gCoat *= 1.0 - clamp(dust * 0.85, 0.0, 0.9);
  } else {
    if (vMat == 15) { c = mix(c, c * 1.25 + 0.002, smoothstep(1.70, 1.80, vRest.y) * (0.35 + 0.65 * blot.x)); c = mix(c, c * 1.4 + 0.003, smoothstep(0.12, 0.40, edge) * 0.6); }
    if (vMat == 17 || vMat == 18) c = mix(c, vec3(0.36, 0.30, 0.23), smoothstep(0.085, 0.012, vRest.y) * 0.30 * smoothstep(0.1, 1.0, blot.x) + 0.04 * blot.z);
    if (vMat == 26 && vRest.y < 1.3) c = vec3(0.045, 0.105, 0.105);     // under the hem a glimpse of lining, not of white
    gRim = vMat <= 16 || vMat >= 25 || vMat == 19 ? 0.8 : 0.25;
  }
  return vec4(c, 1.0);
}`,
  bars: "", load: "",
  // what the turning spokes leave behind: metal where they spend time, dark where they do not, in fine rings
  smear: /* glsl */ `
vec4 paint() {
  float r = length(vRest.yz), cover = clamp(5.0 * (0.021 + 0.010 * smoothstep(0.028, 0.073, r)) / (6.2832 * r), 0.0, 1.0), ring = leaf(vec2(r * 9.0, 0.31), 6.0).x + leaf(vec2(r * 31.0, 0.77), 6.0).z;
  float turn = atan(vRest.z, vRest.y) * 0.7958 , arc = leaf(vec2(turn * 0.25, 0.13), 6.0).x;
  gMetal = 1.0; gRough = 0.42; gOpen = 0.8; return vec4(vec3(0.40, 0.41, 0.43) * cover * (0.78 + 0.22 * ring + 0.12 * (arc - 0.5)), uBlur * 0.94 * smoothstep(0.0262, 0.0300, r) * smoothstep(0.0745, 0.0715, r));
}`,
};
PAINT.bars = PAINT.load = /* glsl */ `
uniform sampler2D uBase, uOrm;
vec4 paint() {
  vec3 c = texture(uBase, vMap).rgb, o = texture(uOrm, vMap).rgb, a = abs(normalize(cross(gDx, gDy))); vec2 uv = a.y > a.x && a.y > a.z ? vRest.xz : a.x > a.z ? vRest.zy : vRest.xy; vMapUsed = uv;
  vec3 d = leaf(uv / 0.045, 3.0), blot = leaf(uv * 2.3, 6.0); gOpen *= o.r; gRough = o.g; gMetal = o.b; float dull = smoothstep(0.30, 0.45, o.g) * (1.0 - o.b); gBump = vec3((d.xy - 0.5) * 2.0 * 0.5 * dull, 1.0); c *= 1.0 + (d.z - 0.5) * 0.3 * dull;
  c = mix(c, vec3(0.205, 0.170, 0.128), 0.10 * smoothstep(0.45, 0.8, blot.x) * smoothstep(0.2, 0.9, gUp)); return vec4(c, 1.0);
}`;

// material by number, in the order of tools/ride-rider/scooter.py and person.py: colour and roughness, then metal, clear coat, small pattern, its depth
const LOOK: [string, number, number, number, number, number][] = [
  ["#8f0c12", 0.34, 0, 1, 3, 0.10], ["#1b1c1e", 0.58, 0, 0, 3, 0.62], ["#191a1c", 0.47, 0, 0, 2, 0.62], ["#141416", 0.34, 0, 0.35, 3, 0.10], ["#d2d4d8", 0.16, 1, 0, 3, 0.05], ["#a9abaf", 0.34, 1, 0, 3, 0.10], ["#17171a", 0.86, 0, 0, 3, 0.55], ["#1d1d1f", 0.80, 0, 0, 3, 0.65],
  ["#7d060a", 0.12, 0, 1, 3, 0.0], ["#d86a10", 0.12, 0, 1, 3, 0.0], ["#e6ebee", 0.10, 0, 1, 3, 0.0], ["#a7a9ad", 0.36, 0.85, 0, 3, 0.12], ["#8f8a82", 0.8, 0, 0, 0, 0.4], ["#e8e3d2", 0.45, 0, 0.3, 3, 0.05], ["#050506", 0.9, 0, 0, 3, 0.2],
  ["#121b30", 0.90, 0, 0, 1, 1.0], ["#131d30", 0.92, 0, 0, 1, 0.8], ["#d3cec1", 0.62, 0, 0, 2, 0.30], ["#cbc5b5", 0.70, 0, 0, 3, 0.45], ["#d6d3ca", 0.92, 0, 0, 4, 0.75], ["#efece3", 0.88, 0, 0, 0, 0.9], ["#2f7a7c", 0.74, 0, 0, 2, 0.4], ["#0b0c0f", 0.07, 0, 1, 3, 0.0], ["#17120f", 0.22, 0, 0.6, 3, 0.0], ["#c79a4e", 0.28, 1, 0, 3, 0.05], ["#56637a", 0.85, 0, 0, 0, 0.3], ["#ece9e1", 0.92, 0, 0, 4, 0.55],
];

export const looks = (ctx: Ctx, low: boolean, drape: Drape, uvs: Record<string, number>, layers: T.Texture) => {
  const end = low ? "-phone" : "", wait: Promise<void>[] = [];
  const pic = (url: string, srgb = false, clamp = false) => { const t = ctx.tex(`ride/${url}.webp`, { srgb, clamp }); t.flipY = false; t.anisotropy = Math.max(t.anisotropy, low ? 4 : 8); return t; };
  const bones = new Float32Array(BONES * 4 * 4 * 2), frames = new T.DataTexture(bones, BONES * 4, 2, T.RGBAFormat, T.FloatType);
  frames.needsUpdate = true;
  const shared = { uBones: { value: frames }, uSeen: motion.seen, uCarry: motion.on, uWide: motion.size, uDetail: { value: layers }, uBlur: { value: 0 }, uPlace: { value: drape.place }, uTurn: { value: drape.turn }, uRows: { value: drape.rows }, uPose: { value: [1, 0, 0, 0, 0, 0, 0, 0] }, uWind: { value: new T.Vector4() } };
  const lin = (hex: string) => new T.Color(hex);
  const own: Record<Kind, Record<string, T.IUniform>> = {
    cloth: { uPrint: { value: pic(`rider/print${end}`, true) }, uSeams: { value: pic(`rider/seams${end}`, false, true) } },
    skin: { uSkin: { value: pic(`rider/skin${end}`, true, true) }, uSkinN: { value: pic(`rider/skin_n${end}`, false, true) } },
    hair: { uStrand: { value: pic("rider/strand", false, true) } },
    hard: { uPlate: { value: pic(`scooter/plate${end}`, true, true) }, uTint: { value: LOOK.map(([c, r]) => { const k = lin(c); return new T.Vector4(k.r, k.g, k.b, r); }) }, uStuff: { value: LOOK.map(([, , m, c, l, d]) => new T.Vector4(m, c, l, d)) } },
    bars: { uBase: { value: pic(`scooter/tiller_c${end}`, true, true) }, uOrm: { value: pic(`scooter/tiller_o${end}`, false, true) } },
    smear: {},
    load: { uBase: { value: pic(`scooter/loot_c${end}`, true, true) }, uOrm: { value: pic(`scooter/loot_o${end}`, false, true) } },
  };
  const make = (kind: Kind) => {
    const coat = kind === "hard", m = coat ? new T.MeshPhysicalMaterial({ clearcoat: 1, clearcoatRoughness: 0.06 }) : new T.MeshStandardMaterial(), pre = `${kind === "cloth" ? "#define CLOTH\n" : ""}uniform float uSpan;\n`;
    if (kind === "cloth" || kind === "hair" || kind === "load") m.side = T.DoubleSide;
    // the see-through disc must leave the motion kept in alpha alone
    if (kind === "smear") Object.assign(m, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    const uniforms = { ...shared, ...own[kind], uSpan: { value: uvs[kind] } };
    const dress = (s: T.WebGLProgramParametersWithUniforms, depth: boolean) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${pre}${VERTEX}`).replace("void main() {", `void main() {\n${SET}`).replace("#include <beginnormal_vertex>", "vec3 objectNormal = gNor;").replace("#include <begin_vertex>", `vec3 transformed = gPos${depth ? " - gNor * 0.006" : ""};`);
    };
    m.onBeforeCompile = (s) => {
      dress(s, false);
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", `#include <common>\n${COMMON}\nfloat gUp; vec2 vMapUsed;\n${PAINT[kind]}`)
        .replace("#include <map_fragment>", `gSkin = gThin = gMetal = gCoat = gRim = 0.0; gRough = 0.8; gBump = vec3(0.0); gOpen = vAux.x; vMapUsed = vMap; gDx = dFdx(vRest); gDy = dFdy(vRest);
 vec3 face = normalize(vNormal); gUp = dot((vec4(face, 0.0) * viewMatrix).xyz, vec3(0.0, 1.0, 0.0)); diffuseColor = paint();`)
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(gRough, 0.05, 1.0);")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = clamp(gMetal, 0.0, 1.0);")
        .replace("#include <normal_fragment_maps>", `{ vec2 used = gBump.z > 0.5 ? vMapUsed : vMap; mat3 fr = along(-vViewPosition, normal, used); vec2 b = gBump.xy; ${kind === "cloth" ? "if (!gl_FrontFacing) b = -b;" : ""} if (dot(b, b) > 1e-7 && dot(fr[0], fr[0]) > 0.0) normal = normalize(fr[0] * b.x + fr[1] * b.y + normal * sqrt(max(0.05, 1.0 - dot(b, b)))); }`)
        .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>${coat ? "\nmaterial.clearcoat = clamp(gCoat, 0.0, 1.0);" : ""}${kind === "skin" ? "\nmaterial.specularColor = vec3(mix(0.012, 0.028, gSkin));" : kind === "hair" ? "\nmaterial.specularColor = vec3(0.007); material.specularF90 = 0.05;" : kind === "cloth" ? "\nmaterial.specularColor = vec3(vMat == 2 ? 0.04 : 0.016); material.specularF90 = vMat == 2 ? 1.0 : 0.35;" : kind === "hard" ? "\nif (vMat >= 15 && gCoat == 0.0 && gMetal == 0.0) { material.specularColor = vec3(0.018); material.specularF90 = 0.35; }" : ""}`)
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
 {
  float open = ${kind === "cloth" ? "0.14 + 0.86 * " : ""}clamp(gOpen, 0.0, 1.0), nv = saturate(dot(normal, geometryViewDir)), rim = pow(1.0 - nv, 3.0);
#if NUM_DIR_LIGHTS > 0
  vec3 sunward = directionalLights[0].direction; float turn = dot(normal, sunward);
  if (gSkin > 0.0) {
    reflectedLight.directDiffuse *= 1.0 + vec3(0.36, 0.07, 0.0) * gSkin * smoothstep(0.0, 0.2, turn) * (1.0 - smoothstep(0.2, 0.6, turn));
    reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(1.0, 0.22, 0.10) * gThin * 1.5 * saturate(-turn + 0.25) * open;
  }
  reflectedLight.directDiffuse *= 1.0 + rim * gRim * 1.25; ${kind === "cloth" ? "reflectedLight.indirectDiffuse += diffuseColor.rgb * directionalLights[0].color * 0.030 * saturate(-turn) * open;" : ""}
#endif
  reflectedLight.indirectDiffuse *= 1.0 + 0.6 * rim * gRim;
  vec3 sky = pow(vec3(open), ${kind === "skin" ? "vec3(0.86, 1.05, 1.14)" : "vec3(1.0)"}); reflectedLight.indirectDiffuse *= sky; float dim = saturate(pow(nv + open, exp2(-16.0 * roughnessFactor - 1.0)) - 1.0 + open); reflectedLight.indirectSpecular *= dim; ${coat ? "clearcoatSpecularIndirect *= dim;" : ""}
  reflectedLight.directDiffuse *= 0.62 + 0.38 * smoothstep(0.05, 0.55, open); reflectedLight.directSpecular *= smoothstep(0.05, 0.6, open);
#if NUM_DIR_LIGHTS > 0
  ${kind === "cloth" ? "if (vMat != 0) reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * (gl_FrontFacing ? 0.085 * (1.0 - smoothstep(0.0, 0.35, vAux.x)) : 0.19 * smoothstep(0.90, 0.98, vMap.y));" : kind === "hard" ? "if (vMat == 26 && vRest.y < 1.3) reflectedLight.directDiffuse += diffuseColor.rgb * directionalLights[0].color * 0.075;" : ""}     // light that finds its way in at the waist${coat ? `
  if (vMat == 22) { // dark glass still mirrors the day: pale at the skyline, blue above, a few clouds, and the street below
    vec3 r = (vec4(reflect(-geometryViewDir, normal), 0.0) * viewMatrix).xyz; float up = r.y, cloud = smoothstep(0.52, 0.74, texture(uDetail, vec3(r.xz / (abs(up) + 0.35) * 0.16, 6.0)).x) * smoothstep(0.02, 0.25, up);
    vec3 day = mix(mix(vec3(0.62, 0.74, 0.86), vec3(0.13, 0.30, 0.62), smoothstep(0.0, 0.75, up)), vec3(0.95), cloud * 0.7); day = mix(vec3(0.16, 0.145, 0.13), day, smoothstep(-0.10, 0.03, up));
    reflectedLight.indirectSpecular = vec3(0.0); clearcoatSpecularIndirect = day * directionalLights[0].color * 0.15 * (0.20 + 0.80 * pow(1.0 - nv, 3.0)); }` : ""}
#endif
 }`)
        .replace("#include <dithering_fragment>", `#include <dithering_fragment>${kind === "smear" ? "" : "\n if (uCarry > 0.0) gl_FragColor.a = carry(vNow, vWas, uWide);"}`);
    };
    m.customProgramCacheKey = () => `ride-${kind}`;
    const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
    depth.onBeforeCompile = (s) => dress(s, true);
    depth.customProgramCacheKey = () => `ride-${kind}-depth`;
    return { material: m, depth };
  };
  return { make, frames, bones, shared, wait };
};

// The small tiling surfaces arrive as one tall picture and become the layers of one texture.
export const strip = async (url: string) => {
  const b = await createImageBitmap(await (await fetch(url)).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), n = b.width, count = Math.round(b.height / n), g = new OffscreenCanvas(n, b.height).getContext("2d", { willReadFrequently: true })!;
  g.drawImage(b, 0, 0);
  const t = new T.DataArrayTexture(new Uint8Array(g.getImageData(0, 0, n, b.height).data.buffer), n, n, count);
  Object.assign(t, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
  return t;
};

/** Four thin rings, one over the spokes of each wheel; the shader fades them in as the spokes become too quick to see. */
export const rings = (axles: number[][], ids: number[]) => {
  const n = 40, spot: number[] = [], normal: number[] = [], joint: number[] = [], index: number[] = [];
  axles.forEach(([x], w) => {
    const o = Math.sign(x), at = spot.length / 4;
    for (let i = 0; i < n; i++) for (const [r, d] of [[0.026, 0.0325], [0.0752, 0.0282]]) { const a = (i / n) * Math.PI * 2; spot.push(Math.round(o * d * 16384), Math.round(Math.cos(a) * r * 16384), Math.round(Math.sin(a) * r * 16384), 0); normal.push(o * 32767, 0); joint.push(ids[w], 0, 0, 0); }
    for (let i = 0; i < n; i++) { const a = at + i * 2, b = at + ((i + 1) % n) * 2; index.push(...(o > 0 ? [a, a + 1, b + 1, a, b + 1, b] : [a, b + 1, a + 1, a, b, b + 1])); }
  });
  const g = new T.BufferGeometry(), v = spot.length / 4, add = (k: string, a: T.TypedArray, s: number, unit = false) => g.setAttribute(k, new T.BufferAttribute(a, s, unit));
  add("position", new Int16Array(spot), 4); g.setAttribute("spot", g.getAttribute("position")); add("normal", new Int16Array(normal), 2, true); add("joint", new Uint8Array(joint), 4);
  add("uv", new Uint16Array(v * 2), 2, true); add("aux", new Uint8Array(v * 4).fill(255), 4, true); add("weight", Uint8Array.from({ length: v * 4 }, (_, i) => (i % 4 ? 0 : 255)), 4, true);
  g.setIndex(index); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); return g;
};
