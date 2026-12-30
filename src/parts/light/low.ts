import * as T from "three";

import { BLOCK, LOW, LOW_E, LOW_SKY, LOW_SUN } from "../../core/low";
import { buildLamps, GLOW } from "./lamps";
import type { Ctx } from "../../core/types";

const f = (n: number) => n.toFixed(5);
const v3 = (a: number[]) => `vec3(${a.map(f).join(",")})`;
const blank = (n: number) => { const t = new T.Data3DTexture(new Uint8Array(4).fill(n), 1, 1, 1); t.needsUpdate = true; return t; };
// every material shares the one block, whatever it is copied into
const shared = (t: T.Data3DTexture) => Object.create(t, { isTexture: { value: false } }) as T.Data3DTexture;
export const block = { uBlock: { value: blank(100) as T.Data3DTexture } };
const DEEP = BLOCK.layers * 2 + 1;     // the last layer holds the street lamps, so that no shader needs a picture more for them

export const loadBlock = async (ctx: Ctx) => {
  const { w, h } = BLOCK, raw = new Uint8Array(w * h * DEEP * 4), base = w * h * (DEEP - 1) * 4;
  raw.set(new Uint8Array(await ctx.bin(LOW ? "low/light.bin" : "low/day.bin")));
  if (!LOW) {
    const { data, N } = buildLamps(true), at = T.DataUtils.fromHalfFloat, byte = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const o = (Math.floor(((j + 0.5) / h) * N) * N + Math.floor(((i + 0.5) / w) * N)) * 4, k = base + (j * w + i) * 4;
      raw[k] = byte(Math.sqrt(at(data[o]) / 4)); raw[k + 1] = byte(at(data[o + 1]) / 40 + 0.5); raw[k + 2] = byte(at(data[o + 2]) / 40 + 0.5); raw[k + 3] = byte(at(data[o + 3]));
    }
  }
  const t = new T.Data3DTexture(raw, w, h, DEEP);
  t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 4; t.needsUpdate = true;
  block.uBlock.value = shared(t);
};

// Light from all round at a place, as it was traced: rgb, and how much of the wide sun reaches there in w. Same scale as the other looks (light divided by pi).
export const TRACED = /* glsl */ `
uniform highp sampler3D uBlock;
${LOW_SKY}
vec4 traced(vec3 p, vec3 n) {
  vec3 q = p + n * 0.62;
  float up = log(1.0 + max(q.y - ${f(BLOCK.first)}, 0.0) * ${f((BLOCK.grow - 1) / BLOCK.gap)}) * ${f(1 / Math.log(BLOCK.grow))};
  vec3 u = vec3((q.xz - vec2(${f(BLOCK.x)}, ${f(BLOCK.z)})) / vec2(${f(BLOCK.w)}, ${f(BLOCK.h)}), clamp(up + 0.5, 0.5, ${f(BLOCK.layers - 0.5)}) / ${f(DEEP)});
  vec4 a = textureLod(uBlock, u, 0.0), b = textureLod(uBlock, u + vec3(0.0, 0.0, ${f(BLOCK.layers / DEEP)}), 0.0);
  vec3 c = a.rgb * a.rgb * 24.0, lean = b.xyz * 2.0 - 1.0;
  float k = max(0.25 + 0.5 * dot(lean, n), 0.03);
  c *= mix(vec3(1.10, 1.0, 0.84), vec3(0.94, 1.0, 1.09), n.y * 0.5 + 0.5);
  // an eye gets used to wide shade: it is seen brighter, and warmer near the ground
  float big = smoothstep(0.55, 0.05, a.a);
  c *= mix(vec3(1.0), vec3(1.55, 1.32, 1.08), big);
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, 0.72);
  return vec4(c * k / 3.14159265, a.a);
}`;

// The same for the ordinary afternoon. Beyond the block stands the open sky.
export const DAYLIGHT = /* glsl */ `
#define DAYLIT
uniform highp sampler3D uBlock;
float dayDim = 0.0, daySun = 1.0;     // how much of the sun's disc is seen from about there
vec3 dayLean = vec3(0.0);     // which way the light of a place comes from, and how much more from there than from elsewhere
vec4 blockLamp(vec2 at) { vec4 k = textureLod(uBlock, vec3((at - vec2(${f(GLOW.x)}, ${f(GLOW.z)})) / ${f(GLOW.w)}, ${f((DEEP - 0.5) / DEEP)}), 0.0); return vec4(k.r * k.r * 4.0, k.gb * 40.0 - 20.0, k.a); }
vec3 daylight(vec3 p, vec3 n) {
  vec3 q = p + n * 0.62;
  float up = log(1.0 + max(q.y - ${f(BLOCK.first)}, 0.0) * ${f((BLOCK.grow - 1) / BLOCK.gap)}) * ${f(1 / Math.log(BLOCK.grow))};
  vec3 u = vec3((q.xz - vec2(${f(BLOCK.x)}, ${f(BLOCK.z)})) / vec2(${f(BLOCK.w)}, ${f(BLOCK.h)}), clamp(up + 0.5, 0.5, ${f(BLOCK.layers - 0.5)}) / ${f(DEEP)});
  vec4 a = textureLod(uBlock, u, 0.0); vec3 lean = textureLod(uBlock, u + vec3(0.0, 0.0, ${f(BLOCK.layers / DEEP)}), 0.0).xyz * 2.0 - 1.0; dayLean = lean; daySun = a.a;
  vec3 all = a.rgb * a.rgb * 7.6394; float open = dot(all, vec3(0.2126, 0.7152, 0.0722)) * 0.5, dim = smoothstep(0.46, 0.13, open);
  dayDim = dim;
  vec3 c = all * max(0.25 + 0.5 * dot(lean, n), 0.03);
  // An eye gets used to wide shade and sees it brighter and warmer than a meter would. The lift fades slowly enough that a place with more light always stays the brighter one: that fall-off is what makes shade look like shade. What looks down is lit by warm paving, what looks up by the sky.
  // Under a roof with open sides, where a little day still comes in, the eye has opened further yet; a closed tunnel gets none of this.
  // Light thrown back from sunlit stone is warm and near enough to bright already.
  float cool = smoothstep(1.35, 0.8, all.r / max(all.b, 1e-3));
  c *= (1.0 + mix(vec3(1.5), vec3(4.1, 3.4, 2.6), cool) * exp(-open * 2.6) + 5.0 * smoothstep(0.008, 0.04, open) * exp(-open * 14.0)) * mix(vec3(1.10, 1.0, 0.87), vec3(0.97, 1.0, 1.05), n.y * 0.5 + 0.5);
  c += vec3(0.05, 0.05, 0.052) * exp(-dot(c, vec3(0.3333)) * 14.0);     // an eye gets used to the dark: no corner is ever black
  vec2 far = max(max(-u.xy, u.xy - 1.0), 0.0) * vec2(${f(BLOCK.w)}, ${f(BLOCK.h)});
  return mix(c, mix(vec3(0.30, 0.31, 0.33), vec3(0.42, 0.50, 0.66), 0.5 + 0.5 * n.y), smoothstep(0.0, 12.0, far.x + far.y));
}`;

// The low sun shines off flat ground in one narrow streak toward it, broken up by the grain, instead of a wide white patch.
export const STREAK = /* glsl */ `
  { vec3 up = normalize((vec4(nonPerturbedNormal, 0.0) * viewMatrix).xyz);
    float flat1 = smoothstep(0.85, 0.97, up.y);
    if (flat1 > 0.0) { vec3 e = normalize((vec4(-geometryViewDir, 0.0) * viewMatrix).xyz);
      float az = acos(clamp(dot(normalize(e.xz + 1e-6), normalize(vec2(${f(LOW_SUN[0])}, ${f(LOW_SUN[2])}))), -1.0, 1.0));
      float strip = (0.05 + 0.95 * exp(-az * az * 36.0)) * (0.10 + 1.1 * exp(e.y * 9.0));
      reflectedLight.directSpecular *= mix(1.0, strip * 0.5, flat1); } }
`;

export const lowSkyShader = (name: string) => /* glsl */ `
  ${name}
  uniform sampler2D detail; uniform float disc; varying vec3 vWay; ${LOW_SKY}
  void main() {
    vec3 d = normalize(vWay), s = ${v3(LOW_SUN)};
    float turn = atan(d.z, d.x) - ${f(Math.atan2(LOW_SUN[2], LOW_SUN[0]))};
    vec2 uv = vec2(fract(turn / 6.2831853 + 0.5) - 0.5, asin(clamp(d.y, 0.0, 1.0)) / 1.5707963);
    vec2 puff = textureLod(detail, uv, 0.0).rg;
    float a = acos(clamp(dot(d, s), -1.0, 1.0)), near = exp(-a * 1.7), y = max(d.y, 0.0);
    vec3 c = lowSky(d) * mix(0.80, 0.46, smoothstep(0.02, 0.45, y)) * mix(vec3(1.0), vec3(0.36, 0.215, 0.10), near);
    float wool = smoothstep(0.42, 1.0, puff.y) * smoothstep(0.015, 0.09, d.y);
    vec3 dark = mix(vec3(0.135, 0.155, 0.215), vec3(0.20, 0.125, 0.08), near), lit = mix(vec3(0.42, 0.28, 0.24), vec3(0.52, 0.28, 0.12), near);
    c = mix(c, mix(dark, lit, pow(puff.x, 2.0)) * mix(1.0, 0.75, smoothstep(0.1, 0.7, y)), wool * 0.62 * (1.0 - 0.8 * smoothstep(0.15, 0.6, near)));
    c += disc * ${v3(LOW_E)} * 40.0 * smoothstep(0.99993, 0.99997, dot(d, s));
    gl_FragColor = vec4(c, 1.0);
  }`;

export const LOW_FOG = /* glsl */ `
  float lowFar = length( vFogWay ); vec3 lowWay = vFogWay / max( lowFar, 1e-3 );
  float lowTo = dot( lowWay, ${v3(LOW_SUN)} );
  float fogFactor = 1.0 - exp( - ( 0.00022 * lowFar + 0.0009 * max( lowFar - 60.0, 0.0 ) ) * exp( - 0.02 * max( vFogWay.y + cameraPosition.y, 0.0 ) ) );
  vec3 fogTint = mix( vec3( 0.25, 0.32, 0.42 ), vec3( 0.34, 0.215, 0.115 ), pow( 0.5 + 0.5 * lowTo, 6.0 ) );
  gl_FragColor.rgb = mix( gl_FragColor.rgb, fogTint, fogFactor * 0.92 );
`;

// Sunlight caught by the air: along the line of sight, which stretches lie in the sun. A quarter of the size.
export const HAZE = (space: string) => /* glsl */ `
uniform sampler2D depthMap, shade; uniform vec4 lens; uniform mat4 spin, sunAt; uniform vec3 eyeAt; uniform float turnBy, across;
${space}
void main() {
  float d0 = textureLod(depthMap, vUv, 0.0).r, z = lens.x * lens.y / (lens.y - d0 * (lens.y - lens.x));
  vec3 v = vec3((vUv * 2.0 - 1.0) * lens.zw, -1.0); float len = length(v), far = min(z * len, 130.0); vec3 d = (spin * vec4(v / len, 0.0)).xyz;
  float c = dot(d, ${v3(LOW_SUN)}), g = 0.74, ph = (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5) * 0.0796 + 0.03;
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy + turnBy, vec2(0.06711056, 0.00583715)))), s = 0.0;
  for (int i = 0; i < 14; i++) { float t = (float(i) + j) / 14.0, k = far * t * t; vec3 p = eyeAt + d * k; s += lowSunAt(p) * 2.0 * t * exp(-k * 0.004 - max(p.y - 6.0, 0.0) * 0.03); }
  o = vec4(mix(${v3(LOW_E)}, vec3(6.0, 5.7, 5.1), 0.25) * ph * s * far / 14.0 * 0.00026, z);
}`;

// Developed like film: shade lifted by what lies round it, cooler far than near, a soft shoulder, and the sun in the lens.
export const FILM = /* glsl */ `
uniform sampler2D haze; uniform vec4 sunSeen; uniform float strength;
float hs(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 aces(vec3 c) { const mat3 a = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777), b = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602); c = a * c; c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081); return clamp(b * c, 0.0, 1.0); }
vec3 airlight(float z) { vec2 sz = vec2(textureSize(haze, 0)); vec3 s = vec3(0.0); float w = 1e-5; for (int i = 0; i < 5; i++) { vec2 q = i == 0 ? vec2(0.0) : vec2(i < 3 ? -0.7 : 0.7, (i & 1) == 0 ? -0.7 : 0.7); vec4 t = textureLod(haze, vUv + q / sz, 0.0); float e = 1.0 / (0.04 + abs(t.a - z) / z); s += t.rgb * e; w += e; } return s / w; }
vec3 lensSun(vec3 c, float wide) {
  if (sunSeen.z <= 0.0) return c;
  float seen = 0.0; for (int i = 0; i < 12; i++) { float a = float(i) * 2.4, r = sqrt((float(i) + 0.5) / 12.0) * 0.006; vec2 k = sunSeen.xy + vec2(cos(a) / wide, sin(a)) * r; if (k.x > 0.0 && k.x < 1.0 && k.y > 0.0 && k.y < 1.0) seen += step(1200.0, eye(k)) / 12.0; }
  if (seen <= 0.0) return c;
  vec2 q = (vUv - sunSeen.xy) * vec2(wide, 1.0); float l = length(q), an = atan(q.y, q.x) + 0.21, st = 0.0;
  for (int i = 0; i < 2; i++) { float n = i == 0 ? 0.95493 : 1.59155, p = (an + float(i) * 0.36) * n, id = floor(p + 0.5), s = sin((p - id) / n), ln = (i == 0 ? 0.24 : 0.12) * (0.55 + 0.6 * hs(vec2(id + float(i) * 9.0, 3.0))); st += exp(-pow(s * l / (0.0014 + 0.0034 * exp(-l * 28.0)), 2.0)) * pow(max(1.0 - l / ln, 0.0), 1.7); }
  vec3 w = mix(${v3(LOW_E)}, vec3(6.3, 5.7, 4.7), 0.5);
  return c + w * sunSeen.z * pow(seen, 0.8) * (st * (0.05 + 0.9 * seen * (1.0 - seen)) + 0.0012 / (1.0 + l * l * 120.0) + 0.10 * exp(-l * l * 3000.0));
}
vec3 develop(vec3 c, float around, float mean, float z, vec2 edge) {
  float ex = strength * clamp(exp2((-1.75 - mean) * 0.7), 0.5, 2.1) * (1.0 - 0.12 * sunSeen.z);
  float la = exp2(around) * ex; c *= clamp(pow(max(la, 0.01) / 0.26, -0.42), 0.70, 1.95);
  c *= ex * (1.0 - 0.34 * pow(dot(edge, edge) / 0.95, 1.2));
  float far = smoothstep(60.0, 700.0, z), hue = (c.b - c.r) / max(max(c.b, c.r), 1e-4);
  c *= mix(mix(vec3(0.95, 1.0, 1.10), vec3(1.04, 1.0, 0.95), smoothstep(-0.45, 0.05, hue)), mix(vec3(0.93, 1.0, 1.10), vec3(1.0), smoothstep(0.25, -0.05, hue)), far);
  float y = lum(c); vec3 m = mix(c, vec3(y), 0.6); c *= pow(min(m / 0.34, vec3(1.0)), vec3(0.22));
  c = 0.18 * pow(max(c, 0.0) / 0.18, vec3(1.08)); vec3 f = aces(c * 1.08); y = lum(f);
  return max(vec3(y) + (f - y) * mix(0.90, 1.12, smoothstep(0.0, 0.14, y)) * mix(1.0, 0.86, smoothstep(0.7, 0.99, y)), 0.0);
}`;
