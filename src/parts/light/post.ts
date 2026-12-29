import * as T from "three";

import { hour } from "../../core/hour";
import { LOW, LOW_SUN } from "../../core/low";
import { FILM, HAZE } from "./low";
import { sunAt } from "./chunks";
import { nextFit, nextStep, fineFit, parkFit, parkStep, stillFit, wideFit } from "./shadows";
import { LOOK } from "../../core/look";
import { FOLLOW, motion } from "../../core/motion";
import type { Ctx } from "../../core/types";

const vertex = /* glsl */ `out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const pass = (fragmentShader: string, uniforms: Record<string, T.IUniform>, defines: Record<string, string | number> = {}) =>
  new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: `precision highp float; in vec3 position;\n${vertex}`, fragmentShader: `precision highp float; precision highp int; precision highp sampler2D; precision highp samplerCube; in vec2 vUv; out vec4 o;\n${fragmentShader}`, uniforms, defines, depthTest: false, depthWrite: false, blending: T.NoBlending });

const tint = (v: number[]) => `vec3(${v.map((n) => n.toFixed(4)).join(", ")})`;
const SAFE = /* glsl */ `
bool bad(vec3 c) { uvec3 b = floatBitsToUint(c) & 0x7f800000u; return b.x == 0x7f800000u || b.y == 0x7f800000u || b.z == 0x7f800000u; }
`;
const AO = /* glsl */ `
uniform sampler2D depthMap; uniform vec4 lens; uniform vec2 size, whole; uniform float wide, turn;
float eye(ivec2 at) { float d = texelFetch(depthMap, at, 0).r; return lens.x * lens.y / (lens.y - d * (lens.y - lens.x)); }
vec3 place(vec2 uv) { ivec2 at = clamp(ivec2(floor(uv * whole - 0.25)), ivec2(0), ivec2(whole) - 1); float z = eye(at); uv = (vec2(at) + 0.5) / whole; return vec3((uv * 2.0 - 1.0) * lens.zw * z, -z); }
float noise(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
void main() {
  vec3 p = place(vUv);
  if (-p.z > 160.0) { o = vec4(1.0, -p.z, 0.0, 1.0); return; }
  vec2 t = 1.0 / size;
  vec3 r = place(vUv + vec2(t.x, 0.0)) - p, l = p - place(vUv - vec2(t.x, 0.0)), u = place(vUv + vec2(0.0, t.y)) - p, d = p - place(vUv - vec2(0.0, t.y));
  vec3 n = normalize(cross(vUv.x < t.x || (abs(r.z) < abs(l.z) && vUv.x < 1.0 - t.x) ? r : l, vUv.y < t.y || (abs(u.z) < abs(d.z) && vUv.y < 1.0 - t.y) ? u : d));
  vec3 v = normalize(-p);
  float spin = noise(gl_FragCoord.xy + turn), jump = noise(gl_FragCoord.yx + 17.0 + turn), sum = 0.0;
  float reach = clamp(0.95 + 0.05 * -p.z, 1.0, 6.0) * wide, span = clamp(reach / (-p.z * lens.w * 2.0) , 4.0 * t.y, 0.22);     // wide enough for the soft dark under a person or a cart; corners far off are bigger corners
  for (int k = 0; k < SLICES; k++) {
    float a = (float(k) + spin) * 3.14159265 / float(SLICES);
    vec2 dir = vec2(cos(a), sin(a));
    vec2 along = dir * span * vec2(size.y / size.x, 1.0);
    vec3 side = normalize(cross(vec3(dir, 0.0), v));
    vec3 flat3 = n - side * dot(n, side);
    float len = length(flat3) + 1e-4;
    vec3 tangent = cross(v, side);
    float bend = atan(dot(flat3, tangent), dot(flat3, v));
    vec2 rise = vec2(cos(min(bend + 1.5707963, 3.14159265)), cos(max(bend - 1.5707963, -3.14159265)));
    for (int s = 0; s < 2; s++) {
      float top = s == 0 ? rise.x : rise.y;
      float low = top;
      for (int i = 0; i < STEPS; i++) {
        float f = (float(i) + jump) / float(STEPS); f = f * f + 0.02;
        vec2 uv = vUv + (s == 0 ? along : -along) * f;
        if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) break;
        vec3 q = place(uv) - p;
        float far = length(q);
        float c = dot(q, v) / max(far, 1e-4);
        top = max(top, mix(low, c, clamp(1.4 - far / reach * 1.4, 0.0, 1.0)));
      }
      if (s == 0) rise.x = top; else rise.y = top;
    }
    float h1 = acos(clamp(rise.x, -1.0, 1.0)), h0 = -acos(clamp(rise.y, -1.0, 1.0));
    h1 = bend + min(h1 - bend, 1.5707963); h0 = bend + max(h0 - bend, -1.5707963);
    sum += len * 0.25 * ((-cos(2.0 * h1 - bend) + cos(bend) + 2.0 * h1 * sin(bend)) + (-cos(2.0 * h0 - bend) + cos(bend) + 2.0 * h0 * sin(bend)));
  }
  o = vec4(clamp(sum / float(SLICES), 0.0, 1.0), -p.z, 0.0, 1.0);
}`;
const BLUR = /* glsl */ `
uniform sampler2D map; uniform vec2 step1;
void main() {
  vec2 c = textureLod(map, vUv, 0.0).rg; float s = c.r, w = 1.0;
  for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = textureLod(map, vUv + step1 * float(i), 0.0).rg; float k = exp(-abs(q.g - c.g) / (0.03 * c.g + 0.02) * 1.5) * (1.0 - abs(float(i)) * 0.18); s += q.r * k; w += k; }
  o = vec4(s / w, c.g, 0.0, 1.0);
}`;
const DOWN = /* glsl */ `${SAFE}
uniform sampler2D map; uniform vec2 texel; uniform float first;
vec4 get(vec2 k) { vec4 c = textureLod(map, vUv + k * texel, 0.0); if (first > 0.5) { c.rgb = bad(c.rgb) ? vec3(0.1) : clamp(c.rgb, 0.0, 40.0); float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)); c.a = log2(max(l, 0.004)); float m = max(c.r, max(c.g, c.b)); float knee = clamp(m - 1.5, 0.0, 1.0); c.rgb *= max(knee * knee * 0.5, m - 2.0) / max(m, 1e-4); c.rgb /= 1.0 + 0.06 * m; } return c; }
void main() {
  vec4 a = get(vec2(0.0)) * 0.25;
  a += (get(vec2(-1.0, -1.0)) + get(vec2(1.0, -1.0)) + get(vec2(-1.0, 1.0)) + get(vec2(1.0, 1.0))) * 0.1875;
  o = a;
}`;
const UP = /* glsl */ `
uniform sampler2D map, big; uniform vec2 texel; uniform float mixIn;
void main() {
  vec4 s = vec4(0.0);
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += textureLod(map, vUv + vec2(x, y) * texel, 0.0) * float((2 - abs(x)) * (2 - abs(y)));
  vec4 b = textureLod(big, vUv, 0.0);
  o = vec4(mix(b.rgb, s.rgb / 16.0, mixIn), mix(b.a, s.a / 16.0, 0.65));
}`;
const ADAPT = /* glsl */ `
uniform sampler2D map, before; uniform float blend;
void main() {
  float s = 0.0, w = 0.0;
  for (int y = 0; y < 5; y++) for (int x = 0; x < 7; x++) { vec2 u = (vec2(x, y) + 0.5) / vec2(7.0, 5.0); float k = 1.0 - 0.6 * length(u - vec2(0.5, 0.45)); s += textureLod(map, u, 0.0).a * k; w += k; }
  o = vec4(mix(texelFetch(before, ivec2(0), 0).r, s / w, blend), 0.0, 0.0, 1.0);
}`;
const MIRROR = /* glsl */ `${SAFE}
uniform sampler2D map, depthMap; uniform vec4 lens;
void main() { ivec2 at = ivec2(gl_FragCoord.xy) * 2; vec3 c = textureLod(map, vUv, 0.0).rgb; float d = texelFetch(depthMap, at, 0).r; o = vec4(bad(c) ? vec3(0.0) : clamp(c, 0.0, 30.0), lens.x * lens.y / (lens.y - d * (lens.y - lens.x))); }`;
const FINISH = /* glsl */ `${SAFE}
uniform sampler2D map, glow, broad, ao, meter, depthMap; uniform vec2 size, aoSize; uniform vec3 look; uniform vec4 lens; uniform float seed, useAo, calm, park, grain, dark;
float eye(vec2 uv) { float d = textureLod(depthMap, uv, 0.0).r; return lens.x * lens.y / (lens.y - d * (lens.y - lens.x)); }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
${LOW ? FILM : ""}
#if TONE == 1
vec3 tone(vec3 c) {
  const mat3 a = mat3(0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859);
  const mat3 b = mat3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405);
  c = a * c; c = clamp((log2(max(c, 1e-10)) + 12.47393) / 16.5, 0.0, 1.0);
  vec3 x2 = c * c, x4 = x2 * x2; c = 15.5 * x4 * x2 - 40.14 * x4 * c + 31.96 * x4 - 6.868 * x2 * c + 0.4298 * x2 + 0.1191 * c - 0.00232;
  c = b * c; return pow(max(c, 0.0), vec3(2.2));
}
#elif TONE == 2
vec3 tone(vec3 c) {
  const mat3 a = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), b = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
  c = a * c / 0.6; c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(b * c, 0.0, 1.0);
}
#elif TONE == 3
vec3 tone(vec3 c) { float x = min(c.r, min(c.g, c.b)), k = x < 0.08 ? x - 6.25 * x * x : 0.04; c -= k; float p = max(c.r, max(c.g, c.b)); if (p < 0.76) return c; float d = 0.24, n = 1.0 - d * d / (p + d - 0.76); c *= n / p; float g = 1.0 - 1.0 / (0.15 * (p - n) + 1.0); return mix(c, vec3(n), g); }
#else
vec3 curve(vec3 x) {
  const float P = 1.0, a = 1.16, m = 0.19, l = 0.2, c = 1.5;
  const float l0 = (P - m) * l / a, S1 = m + a * l0, C2 = a * P / (P - S1);
  vec3 w0 = 1.0 - smoothstep(0.0, m, x), w2 = step(m + l0, x), w1 = 1.0 - w0 - w2;
  return m * pow(x / m, vec3(c)) * w0 + (m + a * (x - m)) * w1 + (P - (P - S1) * exp(-C2 * (x - (m + l0)) / P)) * w2;
}
vec3 tone(vec3 c) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = max(mix(vec3(l), c, 0.98 - 0.1 * smoothstep(0.0, 0.25, min(c.g, c.b) - c.r) - 0.16 * smoothstep(0.0, 0.2, c.g - max(c.r, c.b))), 0.0);
  vec3 each = curve(c);
  float m = curve(vec3(l)).x;
  vec3 whole = c / max(l, 1e-4) * m;
  float over = max(whole.r, max(whole.g, whole.b));
  if (over > 1.0) whole = mix(whole / over, vec3(1.0), clamp((over - 1.0) * 0.35, 0.0, 1.0));
  return mix(whole, each, 0.72);
}
#endif
void main() {
  vec3 c = textureLod(map, vUv, 0.0).rgb;
  if (bad(c)) {
    vec4 s = vec4(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 q = textureLod(map, vUv + vec2(x, y) / size, 0.0).rgb; if (!bad(q)) s += vec4(q, 1.0); }
    c = s.rgb / max(s.a, 1.0);
  }
  c = max(c, 0.0);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  if (useAo > 0.0) {
    float z = eye(vUv), s = 0.0, w = 1e-9;
    vec2 g = vUv * aoSize - 0.5, k = fract(g), at = (floor(g) + 0.5) / aoSize;
    for (int i = 0; i < 4; i++) { vec2 e = vec2(i & 1, i >> 1); vec2 q = textureLod(ao, at + e / aoSize, 0.0).rg; float b = (e.x > 0.5 ? k.x : 1.0 - k.x) * (e.y > 0.5 ? k.y : 1.0 - k.y) * exp(-abs(q.g - z) / (0.04 * z + 0.01)) + 1e-10; s += q.r * b; w += b; }
    float shut = clamp(s / w, 0.0, 1.0);
    // in the shade nothing else ties a shoe or a wheel to the ground, so it counts for more there than in the sun
    shut = mix(1.0, mix(shut * shut * sqrt(shut), shut * sqrt(shut), max(smoothstep(0.1, 0.5, l), min(dark * 3.0, 1.0))), smoothstep(155.0, 95.0, z) * look.y * useAo * (1.0 - 0.6 * smoothstep(0.05, 0.3, (c.g - max(c.r, c.b)) / max(c.g, 1e-3))));
    c *= mix(pow(vec3(shut), vec3(0.97, 1.0, 1.03)), vec3(1.0), smoothstep(0.25, 1.1, l) * 0.6);
  }
  vec4 g = textureLod(glow, vUv, 0.0);
  c += g.rgb * look.z${LOW ? " * 0.45" : ""};
${LOW ? "  float zz = eye(vUv); c += airlight(zz); c = lensSun(c, size.x / size.y);" : ""}
  float mean = calm > 0.5 ? -2.2 : texelFetch(meter, ivec2(0), 0).r;
  float shady = (1.0 - min(dark * 3.0, 1.0)) * smoothstep(-4.6, -3.6, mean);     // a street in the shade by day stays cheerful; caves and evenings stay as they are
  float ev = look.x + 0.24 * dark - 0.12 * park + clamp((-1.9 - mean) * mix(1.0, 0.55, park) + mix(0.5 * max(-2.35 - mean, 0.0), 0.7 * max(-2.05 - mean, 0.0), shady), -0.35, mix(0.95, 1.35, dark) + 0.3 * shady);
  // the eye settles on each part of the view by itself; judged over a wide patch, so that nothing gets a halo
  float patch1 = mix(textureLod(broad, vUv, 0.0).a, g.a, 0.25);
  ev += clamp((mean - patch1) * (patch1 > mean ? 0.46 : 0.4), -0.55, 0.8);
  vec2 edge = (vUv - 0.5) * vec2(size.x / size.y, 1.0);
${LOW ? "  c = develop(c, g.a, mean, zz, edge);" : LOOK ? `  c *= exp2(ev) * (1.0 - ${LOOK.grade.vignette.toFixed(3)} * dot(edge, edge));
  c *= mix(${tint(LOOK.grade.cool)}, ${tint(LOOK.grade.warm)}, smoothstep(0.03, 0.55, dot(c, vec3(0.2126, 0.7152, 0.0722))));
  c *= mix(${tint(LOOK.grade.low)}, ${tint(LOOK.grade.dark)}, smoothstep(2.35, 3.1, -mean));` : `  c *= exp2(ev) * (1.0 - 0.17 * dot(edge, edge));
  c *= mix(vec3(0.98, 0.995, 1.025), vec3(1.03, 1.0, 0.95), smoothstep(0.03, 0.55, dot(c, vec3(0.2126, 0.7152, 0.0722))));
  c *= mix(vec3(1.006, 1.0, 0.99), vec3(1.05, 0.985, 0.95), smoothstep(2.35, 3.1, -mean));`}
${LOW ? "  c = clamp(c, 0.0, 1.0);" : "  c = clamp(tone(c), 0.0, 1.0);"}
  c = mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
  float t = dot(c, vec3(0.299, 0.587, 0.114));
  vec2 cell = gl_FragCoord.xy + floor(seed * vec2(311.0, 173.0));
  float n = hash(cell) + hash(cell + 71.7) - 1.0, m = hash(cell * 0.5 + 9.1) - 0.5;
  c += (n * 0.018 + m * 0.012) * (1.0 - 0.6 * t) * smoothstep(0.0, 0.12, t) * grain;
  o = vec4(c, t);
}`;
const SHARP = /* glsl */ `
uniform sampler2D map; uniform vec2 texel; uniform float crisp;
void main() {
  vec4 m = textureLod(map, vUv, 0.0);
  vec4 a = textureLod(map, vUv + vec2(-1.0, -1.0) * texel, 0.0), b = textureLod(map, vUv + vec2(1.0, -1.0) * texel, 0.0), c = textureLod(map, vUv + vec2(-1.0, 1.0) * texel, 0.0), d = textureLod(map, vUv + vec2(1.0, 1.0) * texel, 0.0);
  float lo = min(m.a, min(min(a.a, b.a), min(c.a, d.a))), hi = max(m.a, max(max(a.a, b.a), max(c.a, d.a)));
  vec3 k = m.rgb;
  if (hi - lo > max(0.08, hi * 0.2)) {
    vec2 dir = vec2(-((a.a + b.a) - (c.a + d.a)), (a.a + c.a) - (b.a + d.a));
    float s = 1.0 / (min(abs(dir.x), abs(dir.y)) + max((a.a + b.a + c.a + d.a) * 0.03125, 0.0078125));
    dir = clamp(dir * s, vec2(-6.0), vec2(6.0)) * texel;
    vec4 x = 0.5 * (textureLod(map, vUv - dir * 0.1666, 0.0) + textureLod(map, vUv + dir * 0.1666, 0.0));
    vec4 y = x * 0.5 + 0.25 * (textureLod(map, vUv - dir * 0.5, 0.0) + textureLod(map, vUv + dir * 0.5, 0.0));
    k = mix(k, (y.a < lo || y.a > hi ? x : y).rgb, 0.75);
  } else {
    vec3 mean = (a.rgb + b.rgb + c.rgb + d.rgb) * 0.25;
    k = clamp(k + (k - mean) * crisp, 0.0, 1.0);
  }
  o = vec4(k, 1.0);
}`;

const WAKE0 = /* glsl */ `${FOLLOW}
uniform sampler2D raw, depthMap; uniform vec2 inner, shift; uniform vec4 lens; uniform mat4 back, into, ride; uniform vec3 least, most; uniform float aboard;
void main() {
  ivec2 at = ivec2(gl_FragCoord.xy), last = ivec2(inner) - 1, lead = at; float near = 1e9;
  for (int i = 0; i < 5; i++) { ivec2 e = clamp(at + (i == 0 ? ivec2(0) : i == 1 ? ivec2(-1, -1) : i == 2 ? ivec2(1, -1) : i == 3 ? ivec2(-1, 1) : ivec2(1, 1)), ivec2(0), last); float z = texelFetch(depthMap, e, 0).r; if (z < near) { near = z; lead = e; } }
  near = lens.x * lens.y / (lens.y - near * (lens.y - lens.x));
  vec2 here = (vec2(lead) + 0.5 + shift) / inner;
  vec4 seen = vec4((here * 2.0 - 1.0) * lens.zw * near, -near, 1.0), h = back * seen;
  vec2 own = follow(texelFetch(raw, lead, 0).a);
  if (aboard > 0.5) { vec4 w = into * seen; if (clamp(w.xyz, least, most) == w.xyz) { h = ride * w; own = vec2(0.0); } }
  vec2 move = h.w <= 0.0 ? vec2(9.0) : h.xy / h.w * 0.5 + 0.5 - here;
  o = vec4(move + own / inner, aboard < 0.5 && own == vec2(0.0) && near < 9.0 ? 1.0 : 0.0, length(own));
}`;
const GATHER0 = /* glsl */ `
uniform sampler2D map, past, wake, was; uniform vec2 inner, outer, shift; uniform float fresh, beat;
vec4 before(vec2 uv) {
  vec2 p = uv * outer, c = floor(p - 0.5) + 0.5, f = p - c, f2 = f * f, f3 = f2 * f;
  vec2 a = -0.5 * f3 + f2 - 0.5 * f, b = 1.5 * f3 - 2.5 * f2 + 1.0, d = 0.5 * f3 - 0.5 * f2, m = 1.0 - a - d;
  vec2 mid = (c + (m - b) / m) / outer, lo = (c - 1.0) / outer, hi = (c + 2.0) / outer;
  vec4 e = textureLod(past, mid, 0.0), s = vec4(e.rgb, 1.0) * m.x * m.y;
  s += vec4(textureLod(past, vec2(mid.x, lo.y), 0.0).rgb, 1.0) * m.x * a.y + vec4(textureLod(past, vec2(mid.x, hi.y), 0.0).rgb, 1.0) * m.x * d.y;
  s += vec4(textureLod(past, vec2(lo.x, mid.y), 0.0).rgb, 1.0) * a.x * m.y + vec4(textureLod(past, vec2(hi.x, mid.y), 0.0).rgb, 1.0) * d.x * m.y;
  return vec4(max(s.rgb / s.a, 0.0), e.a);
}
void main() {
  vec2 q = vUv * inner - shift, rate = outer / inner; ivec2 at = ivec2(floor(q)), last = ivec2(inner) - 1;
  vec3 ox = floor(q.x) + vec3(-0.5, 0.5, 1.5) - q.x, oy = floor(q.y) + vec3(-0.5, 0.5, 1.5) - q.y;
  vec3 gx = exp(-0.8 * ox * ox), gy = exp(-0.8 * oy * oy), tx = exp(-1.1 * rate.x * rate.x * ox * ox), ty = exp(-1.1 * rate.y * rate.y * oy * oy);
  vec3 sum = vec3(0.0), one = vec3(0.0), two = vec3(0.0), lo = vec3(9.0), hi = vec3(-9.0), soft = vec3(0.0); float all = 0.0, wide = 0.0;
  for (int y = 0; y < 3; y++) for (int x = 0; x < 3; x++) {
    vec3 c = texelFetch(map, clamp(at + ivec2(x, y) - 1, ivec2(0), last), 0).rgb; float w = tx[x] * ty[y], g = gx[x] * gy[y];
    sum += c * w; all += w; soft += c * g; wide += g; one += c; two += c * c; lo = min(lo, c); hi = max(hi, c);
  }
  soft /= wide;
  float noise = fract(52.9829189 * fract(dot(gl_FragCoord.xy + beat * 5.588238, vec2(0.06711056, 0.00583715))));
  vec4 way = texelFetch(wake, clamp(at, ivec2(0), last), 0);
  vec2 uv = vUv + way.xy; float run = length(way.xy * outer);
  if (fresh > 0.5 || uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) { o = vec4(soft, 0.0); return; }
  vec4 old = run < 0.02 ? texelFetch(past, ivec2(gl_FragCoord.xy), 0) : before(uv);
  vec3 mean = one / 9.0, box = sqrt(max(two / 9.0 - mean * mean, 0.0)) + 0.0032;
  if (way.z > 0.5 && run > 0.75) {
    vec4 stay = texelFetch(past, ivec2(gl_FragCoord.xy), 0); vec3 da = abs(old.rgb - mean) / box, db = abs(stay.rgb - mean) / box;
    if (dot(db, db) + 0.55 < dot(da, da)) { old = stay; run = 0.0; }
  }
  float still = old.a * (1.0 - smoothstep(0.2, 2.5, run)) * (1.0 - smoothstep(0.02, 0.4, way.w));
  vec3 v = old.rgb - mean, r = abs(v) / (box * (1.25 + 0.5 * still)), give = vec3(0.03 * still); float k = max(r.x, max(r.y, r.z));
  vec3 kept = clamp(k > 1.0 ? mean + v / k : old.rgb, min(lo, soft) - give, max(hi, soft) + give);
  float bare = way.w < 0.05 ? smoothstep(0.25, 0.6, texelFetch(was, clamp(ivec2(uv * inner), ivec2(0), last), 0).w) : 0.0, lost = max(bare, smoothstep(0.025, 0.16, length(kept - old.rgb))), firm = smoothstep(0.1, 0.75, old.a) * (1.0 - lost);
  k = mix(0.22, all / (all + mix(6.5, 11.0, still)), firm);
  k = max(k, 0.16 * smoothstep(0.3, 6.0, way.w * rate.x) * smoothstep(0.0, 0.3, all));
  k = mix(k, 0.6 + 0.3 * bare, lost);
  vec3 cur = mix(soft, sum / max(all, 1e-5), firm * smoothstep(0.002, 0.05, all));
  float age = clamp(old.a * (1.0 - lost) + 0.055, 0.0, 1.0);
  o = vec4(mix(kept, cur, k) + (noise - 0.5) / 1023.0, floor(age * 3.0 + noise) / 3.0);
}`;
// The fallback for pixels without a usable past is a kernel that fades to nothing at the rim
// of its window, so it does not jump from one drawn pixel to the next and print a grid of dots.
const swap = (s: string, ...pairs: [string, string][]) => pairs.reduce((t, [a, b]) => { if (!t.includes(a)) throw new Error(`light: gather changed: ${a}`); return t.replace(a, b); }, s);
// The rider is marked in the motion map, so that whatever the camera does he stays sharp against the streaming street.
const WAKE = swap(WAKE0, ["h = ride * w; own = vec2(0.0); }", "h = ride * w; own = vec2(0.0); held = 1.0; }"], ["vec2 own = follow", "float held = 0.0; vec2 own = follow"], ["near < 9.0 ? 1.0 : 0.0", "near < 9.0 ? 1.0 : -held"]);
const GATHER = swap(GATHER0,
  ["gx = exp(-0.8 * ox * ox), gy = exp(-0.8 * oy * oy)", "gx = max(1.0 - ox * ox / 2.25, 0.0), gy = max(1.0 - oy * oy / 2.25, 0.0)"],
  ["one += c; two += c * c;", "one += c * g; two += c * c * g;"],
  // each drawn dot counts where it truly lies on the finer grid, through a lens a little sharper than round (its rim is below nothing), so weave and grit survive
  ["void main() {\n  vec2 q = vUv", "vec3 lobe(vec3 x) { vec3 a = abs(x); return mix(((-0.5 * a + 2.5) * a - 4.0) * a + 2.0, (1.5 * a - 2.5) * a * a + 1.0, step(a, vec3(1.0))) * step(a, vec3(2.0)); }\nvoid main() {\n  vec2 q = vUv"],
  ["tx = exp(-1.1 * rate.x * rate.x * ox * ox), ty = exp(-1.1 * rate.y * rate.y * oy * oy)", "tx = lobe(rate.x * ox), ty = lobe(rate.y * oy); float best = 0.0"],
  ["sum += c * w; all += w;", "sum += c * w; all += w; best = max(best, w);"],
  ["  soft /= wide;", "  soft /= wide; sum = clamp(sum / max(all, 0.05), lo, hi); all = 1.6 * best / (best + 0.25);"],
  ["sum / max(all, 1e-5)", "sum"],
  ["vec3 mean = one / 9.0, box = sqrt(max(two / 9.0 - mean * mean, 0.0)) + 0.0032;", "vec3 mean = one / wide, box = sqrt(max(two / wide - mean * mean, 0.0)) * 1.12 + 0.0032;"],
);
const TAPS = LOOK ? 12 : 8;
const SHOW0 = /* glsl */ `
uniform sampler2D map, wake; uniform float crisp, seed, ahead; uniform vec3 rush;
vec2 wayAt(vec2 uv) { vec2 v = texelFetch(wake, clamp(ivec2(uv * vec2(textureSize(wake, 0))), ivec2(0), textureSize(wake, 0) - 1), 0).xy; return abs(v.x) > 1.0 || abs(v.y) > 1.0 ? vec2(0.0) : v; }
vec3 onward(vec2 uv, vec2 size) {
  vec2 p = uv * size, c = floor(p - 0.5) + 0.5, f = p - c, f2 = f * f, f3 = f2 * f;
  vec2 a = -0.5 * f3 + f2 - 0.5 * f, b = 1.5 * f3 - 2.5 * f2 + 1.0, d = 0.5 * f3 - 0.5 * f2, m = 1.0 - a - d;
  vec2 mid = (c + (m - b) / m) / size, lo = (c - 1.0) / size, hi = (c + 2.0) / size;
  vec4 s = vec4(textureLod(map, mid, 0.0).rgb, 1.0) * m.x * m.y;
  s += vec4(textureLod(map, vec2(mid.x, lo.y), 0.0).rgb, 1.0) * m.x * a.y + vec4(textureLod(map, vec2(mid.x, hi.y), 0.0).rgb, 1.0) * m.x * d.y;
  s += vec4(textureLod(map, vec2(lo.x, mid.y), 0.0).rgb, 1.0) * a.x * m.y + vec4(textureLod(map, vec2(hi.x, mid.y), 0.0).rgb, 1.0) * d.x * m.y;
  return max(s.rgb / s.a, 0.0);
}
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), z = textureSize(map, 0) - 1; vec2 full = vec2(z + 1), from = gl_FragCoord.xy / full, one = 1.0 / full;
  bool moved = false, seam = false; vec2 other = from;
  if (ahead > 0.0) {
    // where this pixel's picture was: follow the motion back, twice; along the seam where two things pass each other, mix the two
    vec2 v = wayAt(from), s = from + v * ahead, w = wayAt(s);
    if (length((w - v) * full) > 2.0) { s = from + w * ahead; if (length((wayAt(s) - w) * full) > 2.0) { seam = true; other = clamp(from + v * ahead, one, 1.0 - one); } }
    s = clamp(s, one, 1.0 - one); moved = length((s - from) * full) > 0.04; from = s;
  }
  vec4 e; vec3 b, d, f, h;
  if (seam) { e = vec4(0.5 * (textureLod(map, from, 0.0).rgb + textureLod(map, other, 0.0).rgb), 1.0); b = d = f = h = e.rgb; }
  else if (moved) { e = vec4(onward(from, full), 1.0); b = textureLod(map, from - vec2(0.0, one.y), 0.0).rgb; d = textureLod(map, from - vec2(one.x, 0.0), 0.0).rgb; f = textureLod(map, from + vec2(one.x, 0.0), 0.0).rgb; h = textureLod(map, from + vec2(0.0, one.y), 0.0).rgb; }
  else { e = texelFetch(map, p, 0); b = texelFetch(map, max(p - ivec2(0, 1), ivec2(0)), 0).rgb; d = texelFetch(map, max(p - ivec2(1, 0), ivec2(0)), 0).rgb; f = texelFetch(map, min(p + ivec2(1, 0), z), 0).rgb; h = texelFetch(map, min(p + ivec2(0, 1), z), 0).rgb; }
  vec3 lo = min(min(b, d), min(f, h)), hi = max(max(b, d), max(f, h));
  vec3 a = min(lo / (4.0 * hi + 1e-4), (1.0 - hi) / (4.0 * lo - 4.0 - 1e-4) * -1.0);
  float w = -clamp(min(a.r, min(a.g, a.b)), 0.0, 0.1875) * crisp;
  vec3 most = max(hi, e.rgb), least = min(lo, e.rgb), room = (most - least) * 0.03;
  w *= 1.0 - 0.85 * smoothstep(0.42, 0.9, abs(dot(0.25 * (b + d + f + h) - e.rgb, vec3(0.2126, 0.7152, 0.0722))) / max(dot(most - least, vec3(0.2126, 0.7152, 0.0722)), 1e-4));     // a dot unlike all its neighbours is noise
  vec3 c = clamp((e.rgb + (b + d + f + h) * w) / (1.0 + 4.0 * w), max(least - room, 0.0), min(most + room, 1.0));
  if (rush.y > 0.0) {
    vec2 size = full, uv = from, grid = vec2(textureSize(wake, 0)), v = texelFetch(wake, ivec2(uv * grid), 0).xy;
    float low = smoothstep(0.56, 0.24, vUv.y), rim = smoothstep(0.18, 0.5, length((vUv - vec2(0.5, 0.52)) * vec2(1.0, 0.75)));     // the ground and the rim of the view stream by, what the eye is on stays sharp
    float len = v.x > 2.0 ? 0.0 : length(v * size) * rush.x * rush.y * (0.35 + 0.85 * max(low, rim * 0.7));
    if (len > 1.5) {
      v *= rush.x * rush.y * min(1.0, rush.z / len); len = min(len, rush.z);
      float jig = hash(gl_FragCoord.xy + seed * 91.0) - 0.5, all = 1.0; vec3 s = c;
      for (int i = 0; i < ${TAPS}; i++) { vec2 at = uv + v * ((float(i) + 0.5 + jig) / ${TAPS}.0 - 0.5), n; if (at != clamp(at, vec2(0.0), vec2(0.9999))) continue; vec3 g3 = texelFetch(wake, ivec2(at * grid), 0).xyz; n = g3.xy; float w = n.x > 2.0 || g3.z < -0.5 ? 0.0 : smoothstep(0.1, 0.5, length(n * size) * rush.x * rush.y / len); s += textureLod(map, at, 0.0).rgb * w; all += w; }
      c = mix(c, s / all, smoothstep(1.5, 5.0, len));
    }
  }
  float t = dot(c, vec3(0.299, 0.587, 0.114)); vec2 cell = gl_FragCoord.xy + floor(seed * vec2(311.0, 173.0));
  o = vec4(c + (hash(cell) + hash(cell + 71.7) - 1.0) * 0.007 * (1.0 - 0.6 * t), 1.0);
}`;
const SHOW = swap(SHOW0, ["if (len > 1.5) {", "if (texelFetch(wake, ivec2(uv * grid), 0).z < -0.5) len *= 0.2;\n    if (len > 1.5) {"], ["min(1.0, rush.z / len)", "min(1.0, min(len, rush.z) / max(length(v * size) * rush.x * rush.y, 1e-3))"]);

export const TONES: Record<string, number> = { photo: 0, agx: 1, aces: 2, neutral: 3 };

const FACE = /* glsl */ `
uniform float lod; uniform int face;
vec3 way(vec2 uv) {
  vec2 q = uv * 2.0 - 1.0;
  return face == 0 ? vec3(1.0, -q.y, -q.x) : face == 1 ? vec3(-1.0, -q.y, q.x) : face == 2 ? vec3(q.x, 1.0, q.y) : face == 3 ? vec3(q.x, -1.0, -q.y) : face == 4 ? vec3(q.x, -q.y, 1.0) : vec3(-q.x, -q.y, -1.0);
}`;
const MIX = /* glsl */ `${FACE}
uniform samplerCube a, b; uniform float k;
void main() { vec3 d = way(vUv); o = mix(textureLod(a, d, lod), textureLod(b, d, lod), k); }`;
const CLEAN = /* glsl */ `${FACE}${SAFE}
uniform samplerCube a; uniform float texel;
void main() {
  vec3 c = textureLod(a, way(vUv), 0.0).rgb;
  if (bad(c)) {
    vec4 s = vec4(0.0);
    for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec3 q = textureLod(a, way(vUv + vec2(x, y) * texel), 0.0).rgb; if (!bad(q)) s += vec4(clamp(q, 0.0, 60.0), 1.0); }
    c = s.rgb / max(s.a, 1.0);
  }
  o = vec4(clamp(c, 0.0, 60.0), 1.0);
}`;
const PROBE = /* glsl */ `
uniform samplerCube a; uniform float lod;
void main() {
  vec3 s = vec3(0.0);
  for (int i = 0; i < 26; i++) { int j = i < 13 ? i : i + 1; s += textureLod(a, vec3(j % 3, (j / 3) % 3, j / 9) - 1.0, lod).rgb; }
  o = vec4(s / 26.0, 1.0);
}`;
export const buildCubes = (renderer: T.WebGLRenderer) => {
  const stage = new T.Scene(), flat = new T.Camera(), quad = new T.Mesh(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
  quad.frustumCulled = false;
  stage.add(quad);
  const face = () => ({ a: { value: null as T.Texture | null }, lod: { value: 0 }, face: { value: 0 } });
  const mix = pass(MIX, { ...face(), b: { value: null }, k: { value: 0 } }), clean = pass(CLEAN, { ...face(), texel: { value: 0 } }), probe = pass(PROBE, { a: { value: null }, lod: { value: 0 } });
  const one = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false }), read = new Uint16Array(4), pair = [one.clone(), one.clone()];
  const run = (m: T.RawShaderMaterial, to: T.WebGLCubeRenderTarget, levels: number) => {
    const was = renderer.getRenderTarget();
    quad.material = m;
    for (let lod = 0; lod < levels; lod++) {
      to.viewport.set(0, 0, to.width >> lod, to.width >> lod);
      m.uniforms.lod.value = lod;
      for (let i = 0; i < 6; i++) { m.uniforms.face.value = i; m.uniformsNeedUpdate = true; renderer.setRenderTarget(to, i, lod); renderer.render(stage, flat); }
    }
    to.viewport.set(0, 0, to.width, to.width);
    renderer.setRenderTarget(was);
  };
  return {
    mix(a: T.Texture, b: T.Texture, to: T.WebGLCubeRenderTarget, k: number) { mix.uniforms.a.value = a; mix.uniforms.b.value = b; mix.uniforms.k.value = k; run(mix, to, to.texture.mipmaps!.length); },
    clean(from: T.WebGLCubeRenderTarget, to: T.WebGLCubeRenderTarget) { clean.uniforms.a.value = from.texture; clean.uniforms.texel.value = 1 / from.width; run(clean, to, 1); },
    async heard(env: T.WebGLCubeRenderTarget) {
      const was = renderer.getRenderTarget(), ends = [0, env.texture.mipmaps!.length - 1];
      quad.material = probe;
      probe.uniforms.a.value = env.texture;
      const reads = ends.map((lod, i) => {
        probe.uniforms.lod.value = lod;
        probe.uniformsNeedUpdate = true;
        renderer.setRenderTarget(pair[i]);
        renderer.render(stage, flat);
        return renderer.readRenderTargetPixelsAsync(pair[i], 0, 0, 1, 1, new Uint16Array(4));
      });
      renderer.setRenderTarget(was);
      return (await Promise.all(reads)).every((v) => { const q = v as Uint16Array, sum = T.DataUtils.fromHalfFloat(q[0]) + T.DataUtils.fromHalfFloat(q[1]) + T.DataUtils.fromHalfFloat(q[2]); return Number.isFinite(sum) && sum > 0.0005 && sum < 120; });
    },
    sound(env: T.WebGLCubeRenderTarget) {
      const was = renderer.getRenderTarget();
      quad.material = probe;
      probe.uniforms.a.value = env.texture;
      return [0, env.texture.mipmaps!.length - 1].every((lod) => {
        probe.uniforms.lod.value = lod;
        probe.uniformsNeedUpdate = true;
        renderer.setRenderTarget(one);
        renderer.render(stage, flat);
        renderer.readRenderTargetPixels(one, 0, 0, 1, 1, read);
        renderer.setRenderTarget(was);
        const sum = T.DataUtils.fromHalfFloat(read[0]) + T.DataUtils.fromHalfFloat(read[1]) + T.DataUtils.fromHalfFloat(read[2]);
        return Number.isFinite(sum) && sum > 0.0005 && sum < 120;
      });
    },
  };
};

export const buildPost = (ctx: Ctx, lights: T.DirectionalLight[] = []) => {
  const { renderer, scene, camera, low, calm } = ctx;
  const query = new URLSearchParams(location.search);
  const quad = new T.Mesh(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
  quad.frustumCulled = false;
  const stage = new T.Scene().add(quad), flat2 = new T.Camera();
  const options = { type: T.HalfFloatType, depthBuffer: false, generateMipmaps: false } as const;
  const hdr = new T.WebGLRenderTarget(4, 4, { ...options, depthBuffer: true, samples: low || ctx.thrift ? 2 : 4 });
  hdr.depthTexture = new T.DepthTexture(4, 4, T.UnsignedIntType);
  const aoA = new T.WebGLRenderTarget(4, 4, { ...options, format: T.RGFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), aoB = aoA.clone();
  const LEVELS = low ? 5 : 6;
  const down = Array.from({ length: LEVELS }, () => new T.WebGLRenderTarget(4, 4, options)), up = Array.from({ length: LEVELS - 1 }, () => new T.WebGLRenderTarget(4, 4, options));
  const plain = new T.WebGLRenderTarget(4, 4, { depthBuffer: false });
  const meters = [0, 1].map(() => new T.WebGLRenderTarget(1, 1, { ...options, minFilter: T.NearestFilter, magFilter: T.NearestFilter }));
  const lens = { value: new T.Vector4() };
  const u = (value: unknown) => ({ value });
  const ao = pass(AO, { depthMap: u(hdr.depthTexture), lens, size: u(new T.Vector2()), whole: u(new T.Vector2()), wide: u(1.0), turn: u(0) }, { SLICES: 2, STEPS: low ? 3 : 5 });
  const blur = pass(BLUR, { map: u(null), step1: u(new T.Vector2()) });
  const shrink = pass(DOWN, { map: u(null), texel: u(new T.Vector2()), first: u(0) });
  const grow = pass(UP, { map: u(null), big: u(null), texel: u(new T.Vector2()), mixIn: u(0.62) });
  const adapt = pass(ADAPT, { map: u(null), before: u(null), blend: u(1) });
  const look = new T.Vector3(Number(query.get("ev") ?? LOOK?.grade.ev ?? -0.02), LOOK?.grade.ao ?? 0.9, LOOK?.grade.bloom ?? 0.1);
  const finish = pass(FINISH, { map: u(hdr.texture), glow: u(up[0].texture), broad: u(up[Math.min(3, LEVELS - 2)].texture), ao: u(aoA.texture), meter: u(null), depthMap: u(hdr.depthTexture), size: u(new T.Vector2()), aoSize: u(new T.Vector2()), look: u(look), lens, haze: u(null), sunSeen: u(new T.Vector4()), strength: u(Number(query.get("ex") ?? 2.6)), seed: u(0), useAo: u(1), park: u(0), dark: { get value() { return hour.state.z + 0.35 * hour.state.y; } }, calm: u(calm ? 1 : 0), grain: u(1) }, { TONE: TONES[query.get("tone") ?? "photo"] ?? 0 });
  const mirror = low ? null : new T.WebGLRenderTarget(4, 4, { ...options, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), glint = pass(MIRROR, { map: u(hdr.texture), depthMap: u(hdr.depthTexture), lens }), eyed = new T.Matrix4();
  const air = LOW ? new T.WebGLRenderTarget(4, 4, options) : null, puffs = LOW ? pass(HAZE(sunAt({ still: stillFit.space, moving: fineFit.space, wide: wideFit.space, park: parkFit.space, step: parkStep, next: nextFit.space, nextStep })), { depthMap: u(hdr.depthTexture), shade: u(null), lens, spin: u(new T.Matrix4()), sunAt: u(null), eyeAt: u(new T.Vector3()), turnBy: u(0) }) : null, toward = new T.Vector4();
  const sharp = pass(SHARP, { map: u(plain.texture), texel: u(new T.Vector2()), crisp: u(0.22) });
  const blend = !low && !query.has("still") && !query.has("plain");
  const store = { depthBuffer: false, generateMipmaps: false, format: T.RGBAFormat, type: "UNSIGNED_INT_2_10_10_10_REV" as unknown as T.TextureDataType, internalFormat: "RGB10_A2" } as const;
  const past = blend ? [0, 1].map(() => new T.WebGLRenderTarget(4, 4, store)) : [];
  const wakes = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, { ...options, minFilter: T.NearestFilter, magFilter: T.NearestFilter })), inner = u(new T.Vector2()), shift2 = u(new T.Vector2());
  const drift = pass(WAKE, { raw: u(hdr.texture), depthMap: u(hdr.depthTexture), inner, shift: shift2, lens, back: u(new T.Matrix4()), into: u(new T.Matrix4()), ride: u(new T.Matrix4()), least: u(new T.Vector3()), most: u(new T.Vector3()), aboard: u(0) });
  const gather = pass(GATHER, { map: u(plain.texture), past: u(null), wake: u(null), was: u(null), inner, outer: u(new T.Vector2()), shift: shift2, fresh: u(1), beat: u(0) });
  let hold: T.Object3D | null = null;
  const held = new T.Matrix4();
  const show = pass(SHOW, { map: u(null), crisp: u(Number(query.get("crisp") ?? 0.5)), seed: u(0), ahead: u(0), rush: u(new T.Vector3(0.5, 0, 48)), wake: u(null) });
  const step = new T.Vector4();
  let rush = 0, glide = 1;     // how much of the half step between two pictures may be guessed; none after the camera has swung far
  const facing = new T.Quaternion();
  const halton = (i: number, b: number) => { let f = 1, r = 0; for (; i > 0; i = Math.floor(i / b)) { f /= b; r += f * (i % b); } return r; };
  const seen = motion.seen.value, straight = new T.Matrix4(), straightBack = new T.Matrix4();
  let beat = 0, side = 0, stale = true;
  if (blend) { finish.uniforms.grain.value = 0; motion.on.value = 1; }
  const tilted = new T.Matrix4(), jitter = () => {
    const shift = gather.uniforms.shift.value as T.Vector2;
    if (blend) {
      const turns = Math.min(64, Math.ceil(8 / (scale * scale)));
      beat = (beat + 1) % turns;
      shift.set(halton(beat + 1, 2) - 0.5, halton(beat + 1, 3) - 0.5);
      straight.copy(camera.projectionMatrix); straightBack.copy(camera.projectionMatrixInverse);
      camera.projectionMatrix.elements[8] += (2 * shift.x) / hdr.width; camera.projectionMatrix.elements[9] += (2 * shift.y) / hdr.height;
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    }
    tilted.copy(camera.projectionMatrix);
  };
  const draw = (m: T.RawShaderMaterial, to: T.WebGLRenderTarget | null) => { quad.material = m; renderer.setRenderTarget(to); renderer.render(stage, flat2); };
  const at = new T.Vector3(1e6, 0, 0);
  let [w, h, ratio, scale, turn, useAo, aoMix] = [4, 4, 1, 1, 0, true, 1];
  // One picture over two screen refreshes: buildings and ground in the first half, everything else and the finishing in the second.
  // While the first half is drawn the screen shows the last picture moved on by half a step, so it stays at 60 a second.
  let half: { dt: number; drawn: { calls: number; triangles: number } } | null = null, part = 0;
  {
    const own = renderer.renderBufferDirect.bind(renderer), kind = new WeakMap<T.Object3D, boolean>(), LATE = new Set((query.get("late") ?? "people,green,grove,scooter,drive,guest,loose,wheels,havoc,light").split(","));
    const early = (o: T.Object3D) => {
      let v = kind.get(o);
      if (v === undefined) { let top: T.Object3D | null = o; while (top?.parent && top.parent !== scene) top = top.parent; v = !Object.entries(ctx.parts).some(([n, q]) => LATE.has(n) && q.group === top); kind.set(o, v); }
      return v;
    };
    renderer.renderBufferDirect = (cam, sc, geo, mat, o, gr) => { if (part && cam === camera && (part === 1) !== (!mat.transparent && early(o))) return; own(cam, sc, geo, mat, o, gr); };
  }
  const size = () => {
    half = null;
    const x = Math.max(2, Math.round(w * ratio * scale)), y = Math.max(2, Math.round(h * ratio * scale));
    hdr.setSize(x, y);
    plain.setSize(x, y);
    const ax = Math.ceil(x / 2), ay = Math.ceil(y / 2);
    if (mirror && (mirror.width !== x >> 1 || mirror.height !== y >> 1)) {
      mirror.setSize(x >> 1, y >> 1);
      motion.mirror.on.x = 0;
      delete (renderer.properties.get(motion.mirror.map) as Record<string, unknown>).__webglTexture;
    }
    aoA.setSize(ax, ay); aoB.setSize(ax, ay); air?.setSize(Math.ceil(x / 4), Math.ceil(y / 4));
    down.forEach((d, i) => d.setSize(Math.max(2, x >> (i + 1)), Math.max(2, y >> (i + 1))));
    up.forEach((d, i) => d.setSize(Math.max(2, x >> (i + 1)), Math.max(2, y >> (i + 1))));
    ao.uniforms.size.value.set(ax, ay);
    ao.uniforms.whole.value.set(x, y);
    finish.uniforms.aoSize.value.set(ax, ay);
    finish.uniforms.size.value.set(x, y);
    sharp.uniforms.texel.value.set(1 / x, 1 / y);
    if (blend) {
      const ox = Math.max(2, Math.floor(w * ratio)), oy = Math.max(2, Math.floor(h * ratio));
      if (past[0].width !== ox || past[0].height !== oy) { past.forEach((t) => t.setSize(ox, oy)); stale = true; }
      wakes.forEach((t) => t.setSize(x, y)); gather.uniforms.inner.value.set(x, y); motion.size.value.set(x, y); gather.uniforms.outer.value.set(ox, oy);
    }
  };
  return {
    look, hdr, blend,
    gauge(n: string) { if (n === "gather") draw(gather, past[side]); else if (n === "show") draw(show, null); else if (n === "ao") draw(ao, aoA); else if (n === "wake") draw(drift, wakes[side]); else draw(finish, plain); },
    resize(nw: number, nh: number, nr: number) { [w, h, ratio] = [nw, nh, nr]; size(); },
    set(nextScale: number, nextAo: boolean, samples: number) { useAo = nextAo; if (blend) samples = 0; if (hdr.samples !== samples) { hdr.samples = samples; hdr.dispose(); } if (nextScale !== scale) { scale = nextScale; size(); } },
    get waiting() { return half !== null; },
    drop() { half = null; },
    /** the first half of a picture; finish() must follow at the next refresh with nothing moved in between */
    begin(dt: number) {
      jitter();
      renderer.setRenderTarget(hdr);
      part = 1;
      try { renderer.render(scene, camera); } finally { part = 0; }
      half = { dt, drawn: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles } };
      camera.projectionMatrix.copy(straight); camera.projectionMatrixInverse.copy(straightBack);
      if (show.uniforms.map.value && !stale) { show.uniforms.ahead.value = 0.5 * glide; draw(show, null); show.uniforms.ahead.value = 0; }
      return half.drawn;
    },
    finish() { const h = half; if (!h) return; this.render(h.dt); },
    render(dt: number, scenery = true) {
      const second = half; half = null;
      if (second) { camera.projectionMatrix.copy(tilted); camera.projectionMatrixInverse.copy(tilted).invert(); } else jitter();
      renderer.setRenderTarget(hdr);
      if (scenery) {
        const clear = renderer.autoClear, maps = renderer.shadowMap.autoUpdate;
        if (second) { part = 2; renderer.autoClear = false; renderer.shadowMap.autoUpdate = false; }
        try { renderer.render(scene, camera); } finally { part = 0; renderer.autoClear = clear; renderer.shadowMap.autoUpdate = maps; }
      }
      if (blend) { camera.projectionMatrix.copy(straight); camera.projectionMatrixInverse.copy(straightBack); }
      const drawn = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles };
      const tan = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom;
      finish.uniforms.park.value = Math.max(T.MathUtils.smoothstep(-camera.position.z, 72, 120), T.MathUtils.smoothstep(camera.position.x, 30, 50));
      lens.value.set(camera.near, camera.far, tan * camera.aspect, tan);
      if (mirror) {
        draw(glint, mirror);
        const kept = renderer.properties.get(motion.mirror.map) as Record<string, unknown>, own = renderer.properties.get(mirror.texture) as Record<string, unknown>;
        kept.__webglTexture = own.__webglTexture; kept.__webglInit = true;
        motion.mirror.seen.set(eyed.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix).elements);
        motion.mirror.on.x = 1;
      }
      if (air && puffs) {
        const s = lights[2].shadow, k = puffs.uniforms;
        k.shade.value = s.map?.depthTexture ?? s.map?.texture ?? null; k.sunAt.value = s.matrix; k.spin.value.copy(camera.matrixWorld); k.eyeAt.value.setFromMatrixPosition(camera.matrixWorld); k.turnBy.value = blend ? beat * 5.588238 : 0;
        if (k.shade.value) draw(puffs, air);
        finish.uniforms.haze.value = air.texture;
        toward.set(...LOW_SUN, 0).applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix);
        const x = toward.x / toward.w, y = toward.y / toward.w;
        finish.uniforms.sunSeen.value.set(x * 0.5 + 0.5, y * 0.5 + 0.5, toward.w > 0 && Math.abs(x) < 1.25 && Math.abs(y) < 1.25 ? 1 : 0, 0);
      }
      aoMix = Math.min(1, Math.max(0, aoMix + (useAo ? dt : -dt) / 1.5));
      if (aoMix > 0) {
        ao.uniforms.turn.value = blend ? beat * 5.588238 : 0;     // another pattern each picture: gathered over several, the grain goes
        draw(ao, aoA);
        blur.uniforms.map.value = aoA.texture; blur.uniforms.step1.value.set(1 / aoA.width, 0); draw(blur, aoB);
        blur.uniforms.map.value = aoB.texture; blur.uniforms.step1.value.set(0, 1 / aoA.height); draw(blur, aoA);
      }
      let from: T.WebGLRenderTarget = hdr;
      down.forEach((d, i) => { shrink.uniforms.map.value = from.texture; shrink.uniforms.texel.value.set(1 / from.width, 1 / from.height); shrink.uniforms.first.value = i ? 0 : 1; draw(shrink, d); from = d; });
      const jumped = at.distanceToSquared(camera.position) > 9;
      // Going forward the picture grows and always covers the view. Pulled back, aside or round, there is nothing past its rim to show, and the rim would be drawn out into streaks.
      step.set(camera.position.x - at.x, camera.position.y - at.y, camera.position.z - at.z, 0).applyMatrix4(camera.matrixWorldInverse);
      glide = jumped ? 0 : (1 - T.MathUtils.smoothstep(Math.max(step.z, 0), 0.1, 0.3)) * (1 - T.MathUtils.smoothstep(Math.hypot(step.x, step.y), 0.2, 0.5)) * (1 - T.MathUtils.smoothstep(facing.angleTo(camera.quaternion), 0.07, 0.16));
      facing.copy(camera.quaternion);
      const pace = jumped || dt <= 0 ? 0 : Math.max(0, -step.set(camera.position.x - at.x, camera.position.y - at.y, camera.position.z - at.z, 0).applyMatrix4(camera.matrixWorldInverse).z / dt);
      rush += ((calm ? 0 : T.MathUtils.smoothstep(pace, 1.5, LOOK ? 7 : 7.5)) - rush) * Math.min(1, dt * 5);
      (show.uniforms.rush.value as T.Vector3).set((LOOK?.grade.shutter ?? 0.55) * Math.min(1.5, 1 / 60 / Math.max(dt, 1 / 240)), rush < 0.01 || jumped ? 0 : rush * (motion.body && motion.body.hull[1][1] > 1.86 ? 0.55 : 1), show.uniforms.map.value ? past[side].width / (LOOK ? 38 : 68) : 42);
      at.copy(camera.position);
      adapt.uniforms.map.value = down[LEVELS - 1].texture; adapt.uniforms.before.value = meters[turn].texture;
      adapt.uniforms.blend.value = jumped ? 1 : 1 - Math.exp(-dt / 1.6);
      turn = 1 - turn;
      draw(adapt, meters[turn]);
      for (let i = LEVELS - 2; i >= 0; i--) { grow.uniforms.map.value = from.texture; grow.uniforms.texel.value.set(1 / from.width, 1 / from.height); grow.uniforms.big.value = down[i].texture; draw(grow, up[i]); from = up[i]; }
      finish.uniforms.meter.value = meters[turn].texture;
      finish.uniforms.useAo.value = aoMix;
      finish.uniforms.seed.value = calm ? 0.37 : (ctx.time * 7.13) % 1;
      draw(finish, plain);
      if (blend) {
        drift.uniforms.back.value.copy(seen).multiply(camera.matrixWorld);
        const { body } = motion, g = drift.uniforms;
        g.aboard.value = body ? 1 : 0;
        if (body) {
          const to = body.frame.matrixWorld;
          if (hold !== body.frame) held.copy(to);
          g.into.value.copy(to).invert().multiply(camera.matrixWorld); g.ride.value.multiplyMatrices(seen, held);
          g.least.value.fromArray(body.hull[0]); g.most.value.fromArray(body.hull[1]);
          held.copy(to);
        }
        hold = body?.frame ?? null;
        gather.uniforms.past.value = past[side].texture;
        gather.uniforms.fresh.value = stale || jumped ? 1 : 0;
        gather.uniforms.beat.value = beat;
        stale = false; side = 1 - side;
        draw(drift, wakes[side]);
        gather.uniforms.wake.value = show.uniforms.wake.value = wakes[side].texture; gather.uniforms.was.value = wakes[1 - side].texture;
        draw(gather, past[side]);
        seen.copy(camera.matrixWorld).invert().premultiply(camera.projectionMatrix);
        show.uniforms.map.value = past[side].texture; show.uniforms.seed.value = finish.uniforms.seed.value;
        draw(show, null);
      } else draw(sharp, null);
      return drawn;
    },
  };
};
