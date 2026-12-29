import * as T from "three";

import { cave, LAMPS } from "../../core/cave";
import { FLOODS, hour } from "../../core/hour";
import { LOOK } from "../../core/look";
import { motion } from "../../core/motion";
import { SUN } from "../../core/tools";
import { GLOW } from "./lamps";
import { LOW } from "../../core/low";
import { block, DAYLIGHT, LOW_FOG, STREAK, TRACED } from "./low";
import { AMBIENT, f, FLAT, glsl, HAZE, STREET, SUN_GLSL } from "./tune";

// ?cut=sun,fill,worn,wet,bounce,oldsun leaves a piece of the shading out, to see what it costs (tools/cuts.mjs)
const CUT = typeof location === "undefined" ? [] : (new URLSearchParams(location.search).get("cut") ?? "").split(",");

// A page with its own look is one street at one hour, so the caves, halls, lamps and evenings are left out of its shaders: they compile and run much faster.
const lean = (text: string) => {
  if (LOW) return text.replace("uniform sampler2D streetGlow;", "").replace(/vec3 lampLight\(vec3 p, vec3 n\) \{[\s\S]*?\n\}/, "vec3 lampLight(vec3 p, vec3 n) { return vec3(0.0); }");
  if (!LOOK) return text;
  const body = (name: string, by: string) => { const at = text.indexOf(name), open = text.indexOf("{", at); if (at < 0) return; let depth = 1, i = open + 1; for (; depth; i++) { if (text[i] === "{") depth++; else if (text[i] === "}") depth--; } text = `${text.slice(0, open)}{ ${by} }${text.slice(i)}`; };
  body("float caveIn(", "return 0.0;"); body("vec3 caveLight(", "return vec3(0.0);"); body("float streetHall(", "return 1.0;"); body("vec3 lampLight(", "return vec3(0.0);"); body("float streetVault(", "return 1.0;"); body("vec3 streetIrradiance(", "return streetOpen(p, n);"); body("if (streetHour.x < 1.0)", "");
  return text.replace("if (streetHour.x < 1.0) {  }", "").replace(/\n  if \(streetHour\.w > 0\.0\) sum \+=.*\n/, "\n").replace(/\n  float court = .*\n  sum \+= court.*\n/, "\n");
};

const plainWorld = lean(/* glsl */ `
#ifndef STREET_LIGHT
#define STREET_LIGHT
#ifndef STREET_HOUR
#define STREET_HOUR
uniform vec4 streetHour;
#endif
uniform sampler2D streetGlow;
uniform vec4 floodAt[${FLOODS}], floodHue[${FLOODS}], streetDuct, streetMouth, streetTurn, caveState, caveAt[${LAMPS}], caveHue[${LAMPS}];
float caveIn(vec3 p) {
  if (caveState.x < 0.5) return 0.0;
  if (caveState.x > 1.5) return 1.0;
  vec2 d = p.xz - vec2(163.28, -115.81); float x = d.x * 0.9242 + d.y * 0.3819, z = d.y * 0.9242 - d.x * 0.3819;
  float hall = smoothstep(-0.9, 1.6, z) * step(z, 13.0) * step(-2.75, x) * step(x, 17.8) * step(p.y, 4.9 + 1.3 * step(4.0, x) * step(9.5, z));
  float climb = step(14.7, x) * step(x, 17.7) * step(12.9, z) * smoothstep(18.6, 13.6, z) * step(p.y, 6.22);
  float port = smoothstep(36.4, 39.4, z) * step(z, 42.5) * step(-1.7, x) * step(x, 9.75) * step(6.2 - 6.0 * step(x, 4.5), p.y) * step(p.y, 9.3) * step(6.9 - 99.0 * step(39.9, z), x);
  float way = smoothstep(-0.1, 0.5, (x + 14.235) * 0.545 + (z - 8.05) * 0.839) * step(z, 21.0) * step(-17.8, x) * step(x, -11.6) * step(p.y, 3.8);
  return max(max(hall, climb), max(way, port));
}
vec3 caveLight(vec3 p, vec3 n) {
  vec3 s = caveState.yzw * (0.75 + 0.25 * n.y);
  for (int i = 0; i < ${LAMPS}; i++) { vec3 l = caveAt[i].xyz - p; float R = caveAt[i].w, d2 = dot(l, l), f = max(0.0, 1.0 - d2 / (R * R * 36.0)); s += caveHue[i].rgb * f * f / (1.0 + d2 / (R * R)) * max(0.0, dot(n, l) * inversesqrt(max(d2, 1e-4)) * 0.8 + 0.2); }
  return s;
}
float streetHall(vec3 p) {
  if (caveState.x > 0.5) { float c = caveIn(p); if (c > 0.0) return 1.0 - c; }
  if (streetDuct.w < 0.5) return 1.0;
  vec3 d = p - streetDuct.xyz;
  float along = dot(d.xz, streetMouth.xy), side = abs(d.x * streetMouth.y - d.z * streetMouth.x);
  float deep = min(along + streetMouth.z, streetMouth.w - along) * step(side, 2.1 + along * along * 0.006) * step(-0.8, d.y) * step(d.y, 3.0);
  return mix(1.0, 0.16, smoothstep(0.0, 5.0, deep));
}
vec3 streetWorld(vec3 viewPosition) { return cameraPosition + (vec4(viewPosition, 0.0) * viewMatrix).xyz; }
vec3 lampLight(vec3 p, vec3 n) {
  vec4 g = textureLod(streetGlow, (p.xz - vec2(${f(GLOW.x)}, ${f(GLOW.z)})) / ${f(GLOW.w)}, 0.0);
  vec3 l = normalize(vec3(g.y, 3.05 - p.y, g.z) + vec3(0.0, 0.02, 0.0));
  vec3 s = mix(vec3(1.0, 0.63, 0.31), vec3(0.72, 0.84, 1.0), g.a) * g.r * (0.26 + 0.74 * max(dot(n, l), 0.0)) * exp(-0.3 * max(p.y - 3.4, 0.0));
  for (int i = 0; i < ${FLOODS}; i++) {
    vec2 d = p.xz - floodAt[i].xy; float r = length(d);
    if (r < floodAt[i].z + 5.0) s += floodHue[i].rgb * smoothstep(floodAt[i].z + 5.0, floodAt[i].z, r) * (0.05 + 0.75 * max(dot(n, normalize(vec3(d / max(r, 0.01), -0.5).xzy)), 0.0)) * exp(-max(p.y, 0.0) / floodAt[i].w) * smoothstep(-0.5, 2.0, p.y);
  }
  return s * streetHour.w * (1.5 + 1.3 * streetHour.z);
}
float wearHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float wearNoise(vec3 p) {
  vec3 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
  vec4 a = vec4(wearHash(i), wearHash(i + vec3(1.0, 0.0, 0.0)), wearHash(i + vec3(0.0, 1.0, 0.0)), wearHash(i + vec3(1.0, 1.0, 0.0))), b = vec4(wearHash(i + vec3(0.0, 0.0, 1.0)), wearHash(i + vec3(1.0, 0.0, 1.0)), wearHash(i + vec3(0.0, 1.0, 1.0)), wearHash(i + 1.0));
  vec4 c = mix(a, b, f.z); vec2 d = mix(c.xz, c.yw, f.x); return mix(d.x, d.y, f.y);
}
vec3 wornBy(vec3 p, vec3 n) {
  float wall = 1.0 - smoothstep(0.35, 0.75, abs(n.y)), a = wearNoise(p * 0.6), b = wearNoise(vec3(p.x * 3.7, p.y * 0.42, p.z * 3.7) + 7.0), c = wearNoise(p * 7.3 + 3.0), d = wearNoise(p * 2.1 + 11.0);
  float foot = exp(-max(p.y, 0.0) * 1.9) * (0.3 + 0.9 * d), runs = smoothstep(0.52, 0.82, b) * (0.45 + 0.55 * a) * wall, blot = smoothstep(0.5, 0.85, a * 0.6 + d * 0.4);
  float dirt = clamp(foot * 0.8 * wall + runs * 0.48 + blot * 0.4 + (c - 0.5) * 0.16 + 0.16 * smoothstep(0.4, 0.95, n.y) * d, 0.0, 0.8);
  return mix(vec3(1.0), vec3(0.46, 0.39, 0.31), dirt) * (0.95 + 0.12 * (a - 0.5) + 0.1 * (c - 0.5));
}
float streetTop(vec3 p) { return ${f(STREET.top)} * smoothstep(${f(STREET.south + 9)}, ${f(STREET.south - 9)}, p.z) * smoothstep(${f(STREET.north - 30)}, ${f(STREET.north)}, p.z) * smoothstep(55.0, 45.0, p.x); }
float streetVault(vec3 p) {
  float reach = min(-240.35 - p.z, p.z + 249.4), hall = step(0.0, reach) * step(abs(p.x + 0.1), 2.15) * step(p.y, 4.95);
  vec2 way = vec2(-240.35 - p.z, p.z + 252.7) / 1.7;
  vec2 open = 0.5 / (1.0 + way * way);
  float porch = step(p.z, -249.4) * step(-252.3, p.z) * step(abs(p.x + 0.2), 5.9) * step(p.y, 6.35);
  return streetHall(p) * (hall > 0.5 ? 0.02 + 0.98 * min(open.x * 2.0 + open.y, 1.0) : mix(1.0, 0.18 + 0.4 * smoothstep(-249.4, -252.62, p.z), porch));
}
#endif
`);

const plainAmbient = lean(/* glsl */ `
vec4 streetTan(vec4 y, vec4 x) {
  vec4 a = abs(y), b = abs(x), r = min(a, b) / max(max(a, b), vec4(1e-6)), q = r * r;
  vec4 t = r * (0.9998660 + q * (-0.3302995 + q * (0.1801410 + q * (-0.0851330 + q * 0.0208351))));
  t = mix(t, PI * 0.5 - t, step(b, a));
  t = mix(t, PI - t, step(x, vec4(-1e-20)));
  return mix(-t, t, step(vec4(0.0), y));
}
vec4 streetEdge(vec4 side, vec4 front) { return 0.5 + 0.5 * mix(sign(side), side, step(0.0, front)); }
vec4 streetSpan(vec4 d) { return d + step(d, vec4(-1e-3)); }
vec3 streetOpen(vec3 p, vec3 n) {
  float top = streetTop(p);
  float x = clamp(p.x, ${f(-STREET.half + 0.12)}, ${f(STREET.half - 0.12)});
  float y = max(p.y, 0.0) + 0.02;
  float east = ${f(STREET.half)} - x, west = x + ${f(STREET.half)};
  float edge = mix(-60.0, ${f(-STREET.half)} + top * ${LOOK ? f(-SUN.x / SUN.y) : "1.0"}, smoothstep(0.0, 4.0, top));
  float flat2 = dot(n.xy, n.xy), back = flat2 < 1e-4 ? 0.0 : flat2;
  vec4 dx = vec4(-west, edge - x, east, east), dy = vec4(-y, -y, -y, top - y), far = inversesqrt(dx * dx + dy * dy);
  vec2 over = normalize(vec2(-west, top - y)), N = n.xy * inversesqrt(max(flat2, 1e-8));
  dx *= far; dy *= far;
  vec4 s = vec4(0.0), a = streetEdge(N.x * dy - N.y * dx, N.x * dx + N.y * dy);
  vec4 b = streetEdge(vec4(N.x, N.x * over.y - N.y * over.x, 0.0, 0.0), vec4(N.y, dot(N, over), 1.0, 1.0));
  vec4 s1 = streetSpan(vec4(a.y - a.x, a.z - a.y, a.w - a.z, b.x - a.w));
  vec2 t = vec2(0.0), t1 = streetSpan(vec4(b.y - b.x, a.x - b.y, 0.0, 0.0)).xy;
  if (back < 0.995) {
    vec4 k1 = streetTan(vec4(y, -y, y, top - y), vec4(west, edge - x, east, east)); float k2 = streetTan(vec4(top - y), vec4(west)).x;
    s = vec4(k1.y + PI - k1.x, -k1.z - k1.y, k1.w + k1.z, PI * 0.5 - k1.w) / PI2; t = vec2(PI * 0.5 - k2, k1.x + k2) / PI2;
  }
  s = mix(s, s1, back); t = mix(t, t1, back);
  vec3 sum;
  sum = s.x * ${glsl(AMBIENT.groundShade)} + s.y * ${glsl(AMBIENT.groundSun)} + s.z * ${glsl(AMBIENT.wallEast)} + s.w * ${glsl(AMBIENT.skyEast)} + t.x * ${glsl(AMBIENT.skyWest)} + t.y * ${glsl(AMBIENT.wallWest)};
  if (streetHour.x < 1.0) {
    float open = s.w + t.x, west = 0.5 + 0.5 * dot(n, ${FLAT});
    vec3 dusk = open * mix(vec3(0.085, 0.10, 0.19), vec3(0.42, 0.235, 0.19), smoothstep(0.25, 1.0, west) * (1.0 - 0.45 * max(n.y, 0.0))) + (1.0 - open) * vec3(0.05, 0.042, 0.05);
    vec3 dark = open * vec3(0.026, 0.033, 0.060) + (1.0 - open) * vec3(0.020, 0.017, 0.018);
    dark *= mix(2.2, 1.0, smoothstep(0.0, 4.0, top));     // out of the street the whole night sky looks down
    sum = sum * streetHour.x + dusk * streetHour.y + dark * streetHour.z;
  }
  float inside = max(abs(p.x) - ${f(STREET.half + 0.15)}, 0.0) * step(p.y, 3.6) * step(p.x, 45.0) * smoothstep(-2.0, -4.0, p.z) * smoothstep(-47.0, -45.0, p.z);
  float vault = streetVault(p);
  float court = step(0.999, vault) * smoothstep(62.0, 46.0, abs(p.x)) * smoothstep(-246.0, -252.0, p.z) * (max(-n.z, 0.0) + 0.3 * smoothstep(-254.0, -262.0, p.z) * (1.0 - abs(n.z)));
  sum += court * ${glsl(AMBIENT.court)} * streetHour.x;
  sum *= mix(0.22, 1.0, exp(-inside * 0.8)) * vault;
  if (streetHour.w > 0.0) sum += lampLight(p, n) * mix(0.35, 1.0, vault) + streetHour.w * (1.0 - exp(-inside * 2.5)) * vec3(0.42, 0.29, 0.155) * (0.7 + 0.3 * n.y);
  return sum;
}
${LOW ? TRACED : ""}
vec3 streetIrradiance(vec3 p, vec3 n) {
  float c = caveIn(p);
  if (c > 0.99) return caveLight(p, n);
  vec3 open = ${LOW ? "traced(p, n).rgb * streetHall(p)" : "streetOpen(p, n)"};
  return c > 0.0 ? mix(open, caveLight(p, n), c) : open;
}
`);

const shadow = /* glsl */ `
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
float streetTap(sampler2D map, vec2 uv, float z, vec2 size, int cell) {
  vec2 t = uv * size - 0.5; vec2 w = fract(t); ivec2 i = ivec2(floor(t)) + ivec2(cell * int(size.x), 0);
  vec4 d = vec4(texelFetch(map, i, 0).r, texelFetch(map, i + ivec2(1, 0), 0).r, texelFetch(map, i + ivec2(0, 1), 0).r, texelFetch(map, i + ivec2(1, 1), 0).r);
  vec4 s = step(vec4(z), d);
  return mix(mix(s.x, s.y, w.x), mix(s.z, s.w, w.x), w.y);
}
vec2 streetDisk5(int i) { return i == 0 ? vec2(0.316228, 0.000000) : i == 1 ? vec2(-0.403872, 0.369983) : i == 2 ? vec2(0.061815, -0.704400) : i == 3 ? vec2(0.509063, 0.663969) : vec2(-0.934183, -0.165231); }
vec2 streetDisk4(int i) { return i == 0 ? vec2(0.353553, 0.000000) : i == 1 ? vec2(-0.451543, 0.413653) : i == 2 ? vec2(0.069111, -0.787543) : vec2(0.569150, 0.742340); }
vec2 streetDisk3(int i) { return i == 0 ? vec2(0.408248, 0.000000) : i == 1 ? vec2(-0.521397, 0.477645) : vec2(0.079803, -0.909376); }
vec2 streetDisk(int i, float n) { float r = sqrt((float(i) + 0.5) / n); float a = float(i) * 2.39996; return r * vec2(cos(a), sin(a)); }
mat2 streetSpin() { float a = 6.2831853 * fract(52.9829189 * fract(dot(gl_FragCoord.xy + streetTurn.x, vec2(0.06711056, 0.00583715)))), c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float streetInside(vec3 c) { vec2 e = smoothstep(vec2(0.0), vec2(0.02), c.xy) * smoothstep(vec2(1.0), vec2(0.98), c.xy); return e.x * e.y * step(c.z, 1.0); }
`;

// Wet-looking glare off flat ground: held to a band toward the sun and never white, so that driving into the light does not dazzle.
const CALM = `
  { float flat1 = smoothstep(0.85, 0.97, dot(nonPerturbedNormal, viewMatrix[1].xyz)); vec3 d = reflectedLight.directSpecular; float l = dot(d, vec3(0.2126, 0.7152, 0.0722));
    reflectedLight.directSpecular *= mix(1.0, 0.62 / (1.0 + 0.55 * l), flat1); }`;

export type LightSpace = { span: [number, number]; depth: number; right: T.Vector3; up: T.Vector3; back: T.Vector3 };

export type Spaces = { still: LightSpace; moving: LightSpace; wide: LightSpace; park: LightSpace; step: T.Vector3; next: LightSpace; nextStep: T.Vector3 };

const cell = (from: LightSpace, to: LightSpace, by: T.Vector3) => `vec3((c.xy - 0.5) * vec2(${f(from.span[0] / to.span[0])}, ${f(from.span[1] / to.span[1])}) + vec2(${f(by.x / to.span[0])}, ${f(by.y / to.span[1])}) + 0.5, 0.5 - ((0.5 - c.z) * ${f(from.depth)} + ${f(by.z)}) / ${f(to.depth)})`;

// The same sunlight for the ordinary park, with about a third of the lookups: each frame takes a few turned samples and the picture is gathered over several frames.
const quickSun = (fine: LightSpace, moving: LightSpace, wide: LightSpace, park: LightSpace, step: T.Vector3, next: LightSpace, nextStep: T.Vector3) => /* glsl */ `
vec4 streetFour(sampler2D map, vec2 at, mat2 turn, float r, vec2 metres) {
  vec2 a = turn * vec2(0.3536, 0.0) * r * metres, b = turn * vec2(-0.4515, 0.4137) * r * metres, c = turn * vec2(0.0691, -0.7875) * r * metres, d = turn * vec2(0.5692, 0.7423) * r * metres;
  return vec4(textureLod(map, at + a, 0.0).r, textureLod(map, at + b, 0.0).r, textureLod(map, at + c, 0.0).r, textureLod(map, at + d, 0.0).r);
}
vec4 streetTilt(mat2 turn, float r, vec2 slope) { vec2 s = slope * turn * r; return vec4(0.3536 * s.x, dot(vec2(-0.4515, 0.4137), s), dot(vec2(0.0691, -0.7875), s), dot(vec2(0.5692, 0.7423), s)); }
float streetSun(vec3 normalView) {
  vec3 n = (vec4(normalView, 0.0) * viewMatrix).xyz, spot = streetWorld(-vViewPosition);
  vec3 l = vec3(dot(n, ${glsl(fine.right.toArray())}), dot(n, ${glsl(fine.up.toArray())}), dot(n, ${glsl(fine.back.toArray())}));
  vec2 slope = clamp(l.xy / max(l.z, 0.12), vec2(-4.0), vec2(4.0));
  vec3 a = (directionalShadowMatrix[0] * vec4(spot + n * 0.016, 1.0)).xyz;
  float in0 = streetInside(a), sun = 1.0;
  mat2 spin = streetSpin();
  if (in0 > 0.0) {
    const vec2 metres = 1.0 / vec2(${f(fine.span[0])}, ${f(fine.span[1])});
    const float deep = 1.0 / ${f(fine.depth)};
    bool afar = gl_FragCoord.w < 0.062;
    float z = a.z - 0.006 * deep, wide_ = afar ? 0.022 : 0.13;
    mat2 set_ = afar ? mat2(1.0) : spin;     // far off a steady pattern, close by a turning one
    vec4 d = streetFour(directionalShadowMap[0], a.xy, set_, wide_, metres), hit = step(d, z + (streetTilt(set_, wide_, slope) - 0.012) * deep);
    float blocked = dot(hit, vec4(1.0));
    if (afar) sun = 1.0 - blocked * 0.25;
    else if (blocked > 3.5) sun = 0.0;
    else {
      float r = blocked < 0.5 ? 0.009 : clamp((a.z - dot(d, hit) / blocked) * ${f(fine.depth * 0.0072)}, 0.009, 0.15);
      if (blocked < 0.5) sun = step(z, textureLod(directionalShadowMap[0], a.xy + spin * vec2(0.006, 0.0) * metres, 0.0).r);
      else {     // only the thin edge of a shadow gets here: blended lookups, no speckle on clothes
        sun = 0.0; vec2 size = directionalLightShadows[0].shadowMapSize;
        for (int i = 0; i < 4; i++) { vec2 o = spin * streetDisk4(i) * r; sun += 0.25 * streetTap(directionalShadowMap[0], a.xy + o * metres, z + dot(o, slope) * deep, size, 0); }
      }
    }
    if (sun > 0.0) {
      vec3 c = (directionalShadowMatrix[1] * vec4(spot + n * 0.012, 1.0)).xyz;
      if (streetInside(c) > 0.5) {
        const vec2 metres1 = 1.0 / vec2(${f(moving.span[0])}, ${f(moving.span[1])});
        float z1 = c.z - 0.006 * deep, near;
        if (afar) near = step(textureLod(directionalShadowMap[1], c.xy, 0.0).r, z1);
        else near = dot(step(streetFour(directionalShadowMap[1], c.xy, spin, 0.026, metres1), vec4(z1) + streetTilt(spin, 0.026, slope) * deep), vec4(0.25));
        sun *= 1.0 - near;
      }
    }
  }
  if (in0 < 1.0) {
    vec3 c = (directionalShadowMatrix[2] * vec4(spot + n * 0.12, 1.0)).xyz;
    vec3 p = ${cell(wide, park, step)}, q = ${cell(wide, next, nextStep)};
    float cellAt = -1.0; vec3 at = c; vec2 span = vec2(${f(wide.span[0])}, ${f(wide.span[1])}); float deep = ${f(1 / wide.depth)}, lit = streetInside(c);
    float pick = fract(52.9829189 * fract(dot(gl_FragCoord.yx + streetTurn.x, vec2(0.06711056, 0.00583715))));
    if (lit > pick) cellAt = 0.0;
    else if (streetInside(p) > pick) { cellAt = 1.0; at = p; span = vec2(${f(park.span[0])}, ${f(park.span[1])}); deep = ${f(1 / park.depth)}; }
    else if (streetInside(q) > pick) { cellAt = 2.0; at = q; span = vec2(${f(next.span[0])}, ${f(next.span[1])}); deep = ${f(1 / next.depth)}; }
    float away = 1.0;
    if (cellAt >= 0.0) { vec2 o = gl_FragCoord.w < 0.036 ? vec2(0.0) : spin * vec2(0.055, 0.0); away = streetTap(directionalShadowMap[2], at.xy + o / span, at.z - 0.06 * deep + dot(o, slope) * deep, directionalLightShadows[2].shadowMapSize, int(cellAt)); }
    sun = mix(away, sun, in0);
  }
  return sun;
}
`;

const sunlight = ({ still: fine, moving, wide, park, step, next, nextStep }: Spaces, low: boolean) => /* glsl */ `
float streetFar(vec3 c, vec2 slope, vec2 span, float depth, int cell) {
  vec2 metres = 1.0 / span;
  float deep = 1.0 / depth, s = 0.0, z = c.z - 0.06 * deep;
  if (gl_FragCoord.w < 0.036) return streetTap(directionalShadowMap[2], c.xy, z, directionalLightShadows[2].shadowMapSize, cell);
  ${low ? "" : `vec2 way = streetSpin() * vec2(0.0, 0.062);
  for (int i = 0; i < 2; i++) { vec2 o = i == 0 ? way : -way; s += streetTap(directionalShadowMap[2], c.xy + o * metres, z + dot(o, slope) * deep, directionalLightShadows[2].shadowMapSize, cell); }
  return s * 0.5;`}
  for (int i = 0; i < 4; i++) { vec2 o = streetDisk4(i) * 0.08; s += streetTap(directionalShadowMap[2], c.xy + o * metres, z + dot(o, slope) * deep, directionalLightShadows[2].shadowMapSize, cell); }
  return s * 0.25;
}
${low || LOW || LOOK || CUT.includes("oldsun") ? "" : quickSun(fine, moving, wide, park, step, next, nextStep)}
${low || LOW || LOOK || CUT.includes("oldsun") ? `float streetSun(vec3 normalView) {
  vec3 n = (vec4(normalView, 0.0) * viewMatrix).xyz;
  vec3 l = vec3(dot(n, ${glsl(fine.right.toArray())}), dot(n, ${glsl(fine.up.toArray())}), dot(n, ${glsl(fine.back.toArray())}));
  vec2 slope = clamp(l.xy / max(l.z, 0.12), vec2(${LOW ? "-8.0" : "-4.0"}), vec2(${LOW ? "8.0" : "4.0"}));
  vec3 spot = streetWorld(-vViewPosition);
  vec3 a = (directionalShadowMatrix[0] * vec4(spot + n * 0.016, 1.0)).xyz;
  float in0 = streetInside(a);
  float sun = 1.0;
  bool afar = gl_FragCoord.w < 0.062;
  ${low ? "" : "mat2 spin = streetSpin();"}
  if (in0 > 0.0) {
    vec2 size = directionalLightShadows[0].shadowMapSize;
    vec2 metres = 1.0 / vec2(${f(fine.span[0])}, ${f(fine.span[1])});
    float deep = 1.0 / ${f(fine.depth)};
    float z = a.z - 0.006 * deep;
    float blocked = 0.0, depth = 0.0;
    if (afar) {
      for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -0.5 : 0.5, (i & 1) == 0 ? -0.5 : 0.5) * 0.022; blocked += step(texture2D(directionalShadowMap[0], a.xy + o * metres).r, z + (dot(o, slope) - 0.012) * deep); }
      sun = 1.0 - blocked * 0.25;
    } else {
        for (int i = 0; i < 5; i++) {
      vec2 o = ${low ? "" : "spin * "}streetDisk5(i) * ${LOW ? "0.28" : "0.085"};
      float d = texture2D(directionalShadowMap[0], a.xy + o * metres).r;
      float hit = step(d, z + (dot(o, slope) - 0.012) * deep);
      blocked += hit; depth += d * hit;
    }
    if (blocked > 4.5) sun = 0.0;
    else ${low ? "" : "if (blocked > 0.5) "}{
      float gap = blocked > 0.0 ? (a.z - depth / blocked) * ${f(fine.depth)} : 0.0;
      float r = clamp(gap * ${LOW ? "0.0088" : LOOK ? f(0.0065 * LOOK.penumbra) : "0.0065"}, 0.009, ${LOW ? "0.34" : LOOK ? f(0.075 * LOOK.penumbra) : "0.075"});
      if (blocked < 0.5) r = 0.009;
      float s = 0.0; int count = blocked < 0.5 ? 1 : r < 0.02 ? 4 : ${low ? 6 : LOW || LOOK ? 9 : 4};
      for (int i = 0; i < count; i++) { vec2 o = count == 1 ? vec2(0.0) : ${low ? "" : "spin * "}${low || LOW || LOOK ? "streetDisk(i, float(count))" : "streetDisk4(i)"} * r; s += streetTap(directionalShadowMap[0], a.xy + o * metres, z + dot(o, slope) * deep, size, 0); }
      sun = s / float(count);
    }
    }
    vec3 c = sun > 0.0 ? (directionalShadowMatrix[1] * vec4(spot + n * 0.012, 1.0)).xyz : vec3(-1.0);
    if (sun > 0.0 && streetInside(c) > 0.5) {
      metres = 1.0 / vec2(${f(moving.span[0])}, ${f(moving.span[1])});
      vec2 size1 = directionalLightShadows[1].shadowMapSize;
      float z1 = c.z - 0.006 * deep, s = 0.0;
      float near = step(texture2D(directionalShadowMap[1], c.xy).r, z1);
      if (afar) sun *= 1.0 - near;
      ${low ? "" : `else {
        float hit = 0.0;
        for (int i = 0; i < 3; i++) { vec2 o = spin * streetDisk3(i) * 0.019; hit += step(texture2D(directionalShadowMap[1], c.xy + o * metres).r, z1 + dot(o, slope) * deep); }
        sun *= 1.0 - (near + hit) * 0.25;
      }
      if (false) {}`}
      else {
      for (int i = 0; i < 4; i++) { vec2 o = vec2(i < 2 ? -0.02 : 0.02, (i & 1) == 0 ? -0.02 : 0.02); near += step(texture2D(directionalShadowMap[1], c.xy + o * metres).r, z1 + dot(o, slope) * deep); }
      if (near > 0.5) {
        for (int i = 0; i < 5; i++) { vec2 o = streetDisk5(i) * 0.014; s += streetTap(directionalShadowMap[1], c.xy + o * metres, z1 + dot(o, slope) * deep, size1, 0); }
        sun *= s / 5.0;
      }
      }
    }
  }
  if (in0 < 1.0) {
    vec3 c = (directionalShadowMatrix[2] * vec4(spot + n * 0.12, 1.0)).xyz;
    vec3 p = ${cell(wide, park, step)}, q = ${cell(wide, next, nextStep)};
    float inA = streetInside(c), inB = streetInside(p), inC = streetInside(q), away = 1.0;
    if (inC > 0.0 && inA < 1.0 && inB < 1.0) away = mix(1.0, streetFar(q, slope, vec2(${f(next.span[0])}, ${f(next.span[1])}), ${f(next.depth)}, 2), inC);
    if (inB > 0.0 && inA < 1.0) away = mix(away, streetFar(p, slope, vec2(${f(park.span[0])}, ${f(park.span[1])}), ${f(park.depth)}, 1), inB);
    if (inA > 0.0) away = mix(away, streetFar(c, slope, vec2(${f(wide.span[0])}, ${f(wide.span[1])}), ${f(wide.depth)}, 0), inA);
    sun = mix(away, sun, in0);
  }
  return sun;
}` : ""}
#endif
`;

// the same lookup for other passes: is a place in the sun, by the wide maps only
export const sunAt = ({ wide, park, step, next, nextStep }: Spaces) => /* glsl */ `
float lowCell(vec3 c, int cell) { if (c.x < 0.004 || c.y < 0.004 || c.x > 0.996 || c.y > 0.996 || c.z > 1.0) return -1.0; ivec2 z = ivec2(textureSize(shade, 0)); z.x /= 3; return step(c.z - 0.0012, texelFetch(shade, ivec2(c.xy * vec2(z)) + ivec2(cell * z.x, 0), 0).r); }
float lowSunAt(vec3 p3) { vec3 c = (sunAt * vec4(p3, 1.0)).xyz; float s = lowCell(c, 0); if (s < 0.0) s = lowCell(${cell(wide, park, step)}, 1); if (s < 0.0) s = lowCell(${cell(wide, next, nextStep)}, 2); return s < 0.0 ? 1.0 : s; }`;
export const duct = { x: 0, y: 0, z: 0, w: 0 }, mouth = { x: 1, y: 0, z: 0, w: 0 }, turning = { x: 0, y: 0, z: 0, w: 0 };

// With the light traced ahead of time the formula for the street is only asked in the evening.
const traced = (text: string) => {
  const swap = (a: string, b: string) => { if (!text.includes(a)) throw new Error(`light: ${a} changed`); text = text.replace(a, () => b); };
  if (text.includes("uniform sampler2D streetGlow;")) {
    swap("uniform sampler2D streetGlow;", DAYLIGHT);
    const at = text.indexOf("vec4 g = textureLod(streetGlow"); text = text.slice(0, at) + "vec4 g = blockLamp(p.xz);" + text.slice(text.indexOf("\n", at));
  }
  if (text.includes("vec3 streetOpen(vec3 p, vec3 n) {")) {
    swap("vec3 streetOpen(vec3 p, vec3 n) {", "vec3 streetOpen(vec3 p, vec3 n) {\n  vec3 day = streetHour.x > 0.0 ? daylight(p, n) : vec3(0.0);\n  if (streetHour.x >= 1.0) return day;");
    const at = text.indexOf("  sum = s.x * "); text = text.slice(0, at) + "  sum = vec3(0.0);" + text.slice(text.indexOf("\n", at));
    const court = text.indexOf("  float court = "); text = text.slice(0, court) + text.slice(text.indexOf("streetHour.x;\n", court) + 14);
    const end = text.indexOf("  return sum;", at); text = text.slice(0, end) + "  return sum + day * streetHour.x;" + text.slice(end + 13);
  }
  return text;
};

export const patchChunks = (spaces: Spaces, low: boolean, glow: T.Texture, baked = false) => {
  const world = baked ? traced(plainWorld) : plainWorld, ambient = baked ? traced(plainAmbient) : plainAmbient;
  const C = T.ShaderChunk as Record<string, string>;
  const swap = (name: string, from: string, to: string) => {
    if (!C[name].includes(from)) throw new Error(`light: ${name} changed`);
    C[name] = C[name].replace(from, () => to);
  };
  const cut = (name: string, from: string, to: string, by: string) => {
    const a = C[name].indexOf(from), b = C[name].indexOf(to, a);
    if (a < 0 || b < 0) throw new Error(`light: ${name} changed`);
    C[name] = C[name].slice(0, a) + by + C[name].slice(b);
  };
  for (const name of ["standard", "physical", "lambert", "phong", "toon"] as const) Object.assign(T.ShaderLib[name].uniforms, { ...(LOW || baked ? block : {}), streetDuct: { value: duct }, streetMouth: { value: mouth }, streetTurn: { value: turning }, streetHour: { value: hour.state }, ...(baked ? {} : { streetGlow: { value: glow } }), floodAt: { value: hour.floodAt }, floodHue: { value: hour.floodHue }, ...(low ? {} : { streetMirror: { value: motion.mirror.map }, streetMirrorOn: { value: motion.mirror.on }, streetMirrorSeen: { value: motion.mirror.seen } }), caveState: { value: cave.state }, caveAt: { value: cave.flat.at }, caveHue: { value: cave.flat.hue } });
  for (const name of ["basic", "matcap", "points", "dashed", "sprite"] as const) Object.assign(T.ShaderLib[name].uniforms, { streetHour: { value: hour.state } });
  Object.assign(T.UniformsLib.fog, { streetHour: { value: hour.state } });
  C.lights_pars_begin = world + ambient + C.lights_pars_begin;
  swap("shadowmap_pars_fragment", "varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];", "");
  swap("shadowmap_pars_vertex", "varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];", "");
  swap("shadowmap_vertex", "vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;", "");
  C.shadowmap_pars_fragment += shadow + sunlight(spaces, low);
  cut("lights_fragment_begin", "#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )", "#if ( NUM_RECT_AREA_LIGHTS > 0 )", /* glsl */ `
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  getDirectionalLightInfo( directionalLights[ 0 ], directLight );
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS == 3
    if ( receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) directLight.color *= streetSun( nonPerturbedNormal );
  #endif
  directLight.color *= streetHall( streetWorld( geometryPosition ) );
  RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );${LOW ? STREAK : CALM}
#endif
`);
  swap("lights_fragment_begin", "vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );", /* glsl */ `
  #if defined( WORN ) && defined( STANDARD )
    if ( gl_FragCoord.w > 0.012 ) { vec3 worn = wornBy( streetWorld( geometryPosition ), normalize( ( vec4( nonPerturbedNormal, 0.0 ) * viewMatrix ).xyz ) ); material.diffuseColor *= worn; material.diffuseContribution *= worn; }
  #endif
  ${LOOK ? "if (false)" : "if (streetHour.w > 0.0 && caveState.x < 0.5)"} totalEmissiveRadiance *= 1.0 + streetHour.w * 9.0 / (1.0 + 4.0 * dot(totalEmissiveRadiance, vec3(0.2126, 0.7152, 0.0722)));
  vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
  vec3 streetFill = PI * streetIrradiance( streetWorld( geometryPosition ), normalize( ( vec4( geometryNormal, 0.0 ) * viewMatrix ).xyz ) );
  #if !( defined( STANDARD ) && defined( USE_ENVMAP ) )
    irradiance += streetFill;
  #endif
`);
  swap("lights_fragment_maps", "iblIrradiance += getIBLIrradiance( geometryNormal );", "\n#if defined( STANDARD )\niblIrradiance += streetFill * min( envMapIntensity, 1.5 );\n#endif\n");
  C.envmap_physical_pars_fragment = world + (low ? "" : /* glsl */ `
#ifdef WET
uniform sampler2D streetMirror; uniform vec4 streetMirrorOn; uniform mat4 streetMirrorSeen;
vec3 streetPool(vec2 uv) {
  vec2 q = uv * vec2(textureSize(streetMirror, 0)) - 0.5, w = fract(q); ivec2 at = ivec2(floor(q)), last = textureSize(streetMirror, 0) - 1, no = ivec2(0);
  vec3 a = texelFetch(streetMirror, clamp(at, no, last), 0).rgb, b = texelFetch(streetMirror, clamp(at + ivec2(1, 0), no, last), 0).rgb, c = texelFetch(streetMirror, clamp(at + ivec2(0, 1), no, last), 0).rgb, d = texelFetch(streetMirror, clamp(at + 1, no, last), 0).rgb;
  return min(mix(mix(a, b, w.x), mix(c, d, w.x), w.y), vec3(30.0));
}
vec3 streetSeen(vec3 c, vec3 d, float rough) {
  vec3 p = streetWorld(-vViewPosition);
  float dither = fract(52.9829189 * fract(dot(gl_FragCoord.xy + streetTurn.x, vec2(0.06711056, 0.00583715)))), t = 0.05, was = 0.0;
  for (int i = 0; i < 20; i++) {
    was = t; t += 0.07 + t * (0.2 + 0.06 * dither);
    if (t > 60.0) break;
    vec4 q = streetMirrorSeen * vec4(p + d * t, 1.0);
    if (q.w < 0.05) break;
    vec2 uv = q.xy / q.w * 0.5 + 0.5;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) break;
    float z = textureLod(streetMirror, uv, 0.0).a;
    if (q.w > z && q.w - z < 0.22 + 0.32 * t) {
      float lo = was, hi = t;
      for (int j = 0; j < 4; j++) { float m = 0.5 * (lo + hi); vec4 e = streetMirrorSeen * vec4(p + d * m, 1.0); if (e.w > textureLod(streetMirror, e.xy / e.w * 0.5 + 0.5, 0.0).a) hi = m; else lo = m; }
      q = streetMirrorSeen * vec4(p + d * hi, 1.0); uv = q.xy / q.w * 0.5 + 0.5;
      vec2 e = smoothstep(vec2(0.0), vec2(0.07), uv) * smoothstep(vec2(1.0), vec2(0.93), uv);
      return mix(c, streetPool(uv), e.x * e.y * smoothstep(0.2, 0.08, rough));
    }
  }
  return c;
}
#endif
`) + /* glsl */ `
vec3 streetBounce(vec3 d) {
  vec3 p = streetWorld(-vViewPosition);
  float top = streetTop(p);
  if (top < 0.5 || abs(p.x) > ${f(STREET.half + 0.6)}) return d;
  p.x = clamp(p.x, ${f(-STREET.half + 0.02)}, ${f(STREET.half - 0.02)});
  float tx = (d.x > 0.0 ? ${f(STREET.half)} - p.x : p.x + ${f(STREET.half)}) / max(abs(d.x), 1e-4);
  float ty = d.y < 0.0 ? p.y / max(-d.y, 1e-4) : 1e4;
  float t = min(min(tx, ty), 80.0);
  vec3 hit = p + d * t;
  vec3 fixedDir = normalize(hit - vec3(0.3, 2.6, -20.0));
  return normalize(mix(fixedDir, d, smoothstep(top - 1.0, top + 3.0, hit.y)));
}
` + C.envmap_physical_pars_fragment.replace("vec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );", "vec3 streetStraight = reflectVec;\nreflectVec = streetBounce( reflectVec );\nvec4 envMapColor = textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) );\nenvMapColor.rgb *= streetVault( streetWorld( -vViewPosition ) );" + (low ? "" : "\n#ifdef WET\nif ( streetMirrorOn.x > 0.5 && roughness < 0.2 && streetStraight.y > 0.0 && ( vec4( normal, 0.0 ) * viewMatrix ).y > 0.9 ) envMapColor.rgb = streetSeen( envMapColor.rgb, streetStraight, roughness );\n#endif"));
  C.fog_pars_vertex = "#ifdef USE_FOG\n varying float vFogDepth;\n varying vec3 vFogWay;\n#endif\n";
  C.fog_vertex = "#ifdef USE_FOG\n vFogDepth = - mvPosition.z;\n vFogWay = ( vec4( mvPosition.xyz, 0.0 ) * viewMatrix ).xyz;\n#endif\n";
  C.fog_pars_fragment = C.fog_pars_fragment.replace("varying float vFogDepth;", "varying float vFogDepth;\n varying vec3 vFogWay;\n#ifndef STREET_HOUR\n#define STREET_HOUR\nuniform vec4 streetHour;\n#endif");
  C.fog_fragment = /* glsl */ `
#ifdef USE_FOG
${LOW ? LOW_FOG + "#endif\n#if 0" : ""}
  float fogReach = length( vFogWay );
  float fogLong = 0.001 * max( fogReach - 260.0, 0.0 );
  float fogStreet = min( fogReach * ${f(HAZE.density)}, 0.1087 + 0.00015 * ( fogReach - 87.0 ) ) + fogLong;
  float fogPark = max( 0.0004 * ( fogReach - 90.0 + sqrt( ( fogReach - 90.0 ) * ( fogReach - 90.0 ) + 400.0 ) ) + fogLong, 0.00045 * max( fogReach - 18.0, 0.0 ) );
  float fogFactor = 1.0 - exp( - ${LOOK ? `( ${f(HAZE.density)} * max( fogReach - 12.0, 0.0 ) * exp( - 0.012 * max( vFogWay.y + cameraPosition.y, 0.0 ) ) )` : "mix( fogStreet, fogPark, max( smoothstep( -72.0, -120.0, cameraPosition.z ), smoothstep( 30.0, 50.0, cameraPosition.x ) ) )"} );
  vec3 fogTint = mix( ${glsl(HAZE.cool.toArray())}, ${glsl(HAZE.warm.toArray())}, pow( max( dot( vFogWay / max( fogReach, 1e-3 ), ${SUN_GLSL} ), 0.0 ), 5.0 ) );
  if ( streetHour.x < 1.0 ) fogTint = fogTint * streetHour.x + streetHour.y * mix( vec3( 0.12, 0.125, 0.21 ), vec3( 0.62, 0.30, 0.18 ), pow( 0.5 + 0.5 * dot( vFogWay / max( fogReach, 1e-3 ), ${FLAT} ), 2.5 ) ) + streetHour.z * vec3( 0.011, 0.0135, 0.024 );
${LOOK ? `  gl_FragColor.rgb = mix( vec3( dot( gl_FragColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) ), gl_FragColor.rgb, 1.0 - ${f(LOOK.quiet)} * smoothstep( 5.0, 24.0, fogReach ) );\n` : ""}  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogTint, fogFactor );
#endif
`;
  const body = (name: string, by: string) => { if (CUT.length) for (const k of Object.keys(C)) for (let at = C[k].indexOf(name); at >= 0; at = C[k].indexOf(name, at + name.length)) { const open = C[k].indexOf("{", at); if (open < 0 || C[k].slice(at, open).includes(";")) continue; C[k] = `${C[k].slice(0, open + 1)} ${by}${C[k].slice(open + 1)}`; } };
  if (CUT.includes("sun")) body("float streetSun(", "return 1.0;");
  if (CUT.includes("fill")) body("vec3 streetIrradiance(", "return vec3(0.3);");
  if (CUT.includes("worn")) body("vec3 wornBy(", "return vec3(1.0);");
  if (CUT.includes("wet")) body("vec3 streetSeen(", "return c;");
  if (CUT.includes("bounce")) body("vec3 streetBounce(", "return d;");
  if (CUT.includes("env")) body("vec3 getIBLRadiance(", "return vec3(0.2);");
  if (CUT.includes("bumps")) C.normal_fragment_maps = "";
  if (CUT.includes("night")) { body("float caveIn(", "return 0.0;"); body("vec3 lampLight(", "return vec3(0.0);"); body("vec3 caveLight(", "return vec3(0.0);"); for (const k of Object.keys(C)) C[k] = C[k].replaceAll("streetHour.x < 1.0", "false").replaceAll("streetHour.w > 0.0", "false"); }
};
