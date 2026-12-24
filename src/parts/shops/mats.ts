import * as T from "three";

import { random } from "../../core/tools";
import type { Ctx } from "../../core/types";
import { AGE } from "../../core/wear";
import type { Mat } from "./kit";

export const SPAN = { south: 4, north: -52, top: 14 };
export const shared = {
  uTime: { value: 0 }, uCalm: { value: 0 }, uNoise: { value: null as T.Texture | null }, uWear: { value: null as T.Texture | null }, uGlow: { value: new Array(9).fill(1.55) as number[] },
  uEast: { value: null as T.Texture | null }, uWest: { value: null as T.Texture | null }, uSeen: { value: 0 },
};

export const noise = () => {
  const N = 256, px = new Uint8Array(N * N * 4), s = (t: number) => t * t * (3 - 2 * t);
  for (let k = 0; k < 4; k++) {
    const rnd = random(90 + k), sum = new Float32Array(N * N), first = [4, 8, 16, 32][k];
    for (let o = 0, w = 0.5; o < 4; o++, w *= 0.55) {
      const c = Math.min(128, first << o), g = Float32Array.from({ length: c * c }, rnd);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = (x / N) * c, v = (y / N) * c, i = Math.floor(u), j = Math.floor(v), a = s(u - i), b = s(v - j), i1 = (i + 1) % c, j1 = (j + 1) % c;
        sum[y * N + x] += w * ((g[j * c + i] * (1 - a) + g[j * c + i1] * a) * (1 - b) + (g[j1 * c + i] * (1 - a) + g[j1 * c + i1] * a) * b);
      }
    }
    let lo = 9, hi = -9;
    for (const v of sum) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < N * N; i++) px[i * 4 + k] = ((sum[i] - lo) / (hi - lo)) * 255;
  }
  const t = new T.DataTexture(px, N, N);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
};

const HEAD = `
varying vec4 vTone; varying vec4 vLit; varying vec3 vAt; varying vec3 vUp; varying vec2 vMe;
uniform sampler2D uNoise, uWear; uniform float uGlow[9]; uniform float uTime; uniform float uCalm;
#ifdef EDGES
varying vec4 vEdge;
#endif
float shopDeep() { float r = fract(vLit.a * 255.0 / 20.0) * 20.0; float t = max(0.0, (r - 3.0) / 15.0); return r < 2.0 ? -1.0 : t * t * 4.0; }
float shopGlow() { return uGlow[int(clamp(vLit.a * 255.0 / 20.0, 0.0, 8.5))]; }
float shopEast() { return step(4.0, vLit.a * 255.0 / 20.0); }
${AGE}`;

let plainly = false;
type Look = { skin?: boolean; colour?: string; rough?: string; metal?: string; after?: string; edges?: boolean };
const dress = <M extends T.Material>(m: M, name: string, l: Look) => {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared);
    const edges = (l.edges ? "#define EDGES\n" : "") + (l.skin ? "#define SKIN\n" : "") + (plainly ? "#define NEAR 0.0\n#define FINE(p) n2.b\n" : "#define NEAR smoothstep(0.05, 0.11, gl_FragCoord.w)\n#define FINE(p) texture2D(uNoise, p).b\n");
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
float side = abs(vUp.x) > abs(vUp.z) ? vAt.z : vAt.x;
vec2 plane = abs(vUp.y) > 0.8 ? vAt.xz : vec2(side, vAt.y);
vec4 n0 = texture2D(uNoise, plane * 0.11), n1 = texture2D(uNoise, plane * 0.61 + 0.3), n2 = texture2D(uNoise, plane * 2.7);
float convex = 8.0, corner = 8.0;
#ifdef EDGES
vec4 edgeX = dFdx(vEdge), edgeY = dFdy(vEdge); vec2 lean = vec2(0.0);
for (int i = 0; i < 4; i++) { float e = vEdge[i]; if (e < 0.0) corner = min(corner, -e); else if (e < convex) { convex = e; lean = vec2(edgeX[i], edgeY[i]); } }
#endif
float rough = 0.6, dirt = 0.0, near = NEAR; Age age = Age(0.0, 0.0, 0.0, 0.0, 0.0);
#ifdef SKIN
vec4 skin = texture2D(normalMap, vNormalMapUv);
#endif
${l.colour ?? "diffuseColor.rgb *= tint;"}`)
      .replace("#include <normal_fragment_maps>", `
#ifdef SKIN
{ vec3 s = vec3((skin.xy * 2.0 - 1.0) * normalScale, 0.0); s.z = sqrt(max(0.05, 1.0 - dot(s.xy, s.xy))); normal = normalize(tbn * s); }
#else
#include <normal_fragment_maps>
#endif
${BEVEL}`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${l.rough ?? ""}`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>\n${l.metal ?? ""}`)
      .replace("#include <lights_fragment_end>", `
#if defined( RE_IndirectDiffuse )
float deep = shopDeep(), seen = deep < 0.0 ? vTone.a * 0.84 + 0.16 : vTone.a * 0.8 * exp(-deep * 1.7);
irradiance *= seen; iblIrradiance *= seen;
#endif
#if defined( RE_IndirectSpecular )
radiance *= shopDeep() < 0.0 ? smoothstep(0.0, 0.7, vTone.a) * 0.92 + 0.08 : (0.1 + 0.5 * vTone.a) * exp(-shopDeep() * 1.2);
#endif
#include <lights_fragment_end>
float inside = shopDeep();
if (inside >= 0.0) { float sun = 0.4 * exp(-inside * 1.1); reflectedLight.directDiffuse *= sun; reflectedLight.directSpecular *= sun; }
vec3 warm = vLit.rgb * vLit.rgb * 3.0 * shopGlow() * (inside < 0.0 ? 1.0 : 0.62 + 0.38 * exp(-max(0.0, inside - 0.35) * 2.2));
totalEmissiveRadiance += diffuseColor.rgb * warm * (1.0 - metalnessFactor * 0.35);
${l.after ?? ""}`);
  };
  m.customProgramCacheKey = () => `shops-${name}`;
  return m;
};

const BEVEL = `
#ifdef EDGES
{ vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), r1 = cross(py, nonPerturbedNormal), r2 = cross(nonPerturbedNormal, px); float det = dot(px, r1);
  vec3 way = (r1 * lean.x + r2 * lean.y) * sign(det); float l = length(way), fine = sqrt(abs(det));
  if (convex < 0.018 && l > 1e-7) normal = normalize(normal - way / l * (1.0 - smoothstep(0.003, 0.016, convex)) * 0.7 * smoothstep(0.012, 0.004, fine)); }
#endif`;

const GRIME = `
{ float low = smoothstep(0.62, 0.12, vAt.y + (n1.g - 0.5) * 0.55);
  float crease = exp(-corner * 38.0) * (0.35 + 0.65 * n1.r) + exp(-corner * 160.0) * 0.5;
  float drip = smoothstep(0.52, 0.85, texture2D(uNoise, vec2(side * 1.3, vAt.y * 0.09)).b) * smoothstep(0.9, 0.2, abs(vUp.y));
  float shut = smoothstep(0.55, 0.1, vTone.a) * 0.25, hand = exp(-convex * 26.0) * smoothstep(0.42, 0.0, abs(vAt.y - 1.2)) * smoothstep(0.35, 0.7, n1.g) * 0.3;
  dirt = clamp(low * 0.55 + crease * 0.27 + drip * uDrip + shut * n1.g + hand, 0.0, 1.0) * uDirt;
  age.dirt = dirt; age.dust = smoothstep(0.55, 0.95, vUp.y) * step(vAt.y, 3.69) * (0.2 + 0.35 * n1.g) * uDirt; }`;
const grime = (k: number, drip = 0.15) => GRIME.replace(/uDirt/g, k.toFixed(2)).replace(/uDrip/g, drip.toFixed(2));
const worn = (k: number, drip?: number) => `${grime(k, drip)} aged(diffuseColor.rgb, rough, age, vec3(0.2, 0.135, 0.085));`;

const PAINT = `
{ diffuseColor.rgb = tint * mix(0.9, 1.06, n0.r) * mix(0.96, 1.03, n1.b);
  float brush = skin.b; diffuseColor.rgb *= 1.0 + (brush - 0.5) * 0.75;
  ${grime(0.8, 0.17)}
  age.fade = (0.1 + 0.22 * shopEast() * smoothstep(0.6, 3.4, vAt.y)) * n0.g;
  vec2 gx = dFdx(plane) * 1.7, gy = dFdy(plane) * 1.7;
  float loose = skin.a * (0.6 + 0.5 * n1.r) + smoothstep(0.55, 0.14, vAt.y) * 0.1;
  age.chip = smoothstep(0.98, 1.03, loose) * 0.5; age.bare = smoothstep(1.04, 1.08, loose) * 0.5;
  if (convex < 0.045 && near > 0.0) {
    float lift = textureGrad(uWear, plane * 1.7, gx, gy).r, ready = exp(-convex * 85.0) * (0.012 + 0.42 * smoothstep(0.56, 0.86, n1.r + smoothstep(0.7, 0.2, vAt.y) * 0.25)) * near;
    age.chip = max(age.chip, flaked(lift, ready)); age.bare = max(age.bare, flaked(lift, ready * 0.4) * 0.6); }
  rough = 0.36 + (0.5 - brush) * 0.5 + n1.g * 0.07;
  aged(diffuseColor.rgb, rough, age, vec3(0.2, 0.135, 0.085));
  diffuseColor.rgb *= 1.0 + 0.14 * exp(-convex * 110.0);
  float wide = length(fwidth(vAt)); diffuseColor.rgb *= 1.0 - 0.62 * smoothstep(0.02 + wide * 1.2, 0.006, corner) * min(1.0, 0.018 / wide); }`;

const GOLD = `
{ vec2 leaf = plane / 0.082 + n0.rg * 0.6, lap = fract(leaf); float laid = fract(sin(dot(floor(leaf), vec2(12.99, 78.23))) * 437.5);
  diffuseColor.rgb = tint * mix(0.9, 1.06, laid) * mix(0.8, 1.06, n1.r); rough = 0.24 + 0.2 * n1.g + 0.14 * laid;
  diffuseColor.rgb *= 1.0 - 0.12 * near * smoothstep(0.05, 0.0, min(lap.x, lap.y));
  vec2 gx = dFdx(plane) * 2.3, gy = dFdy(plane) * 2.3;
  float back = convex < 1.0 ? smoothstep(0.004, 0.034, convex) * smoothstep(0.7, 0.3, abs(vUp.z) * step(abs(vUp.x), abs(vUp.z)) + abs(vUp.x) * step(abs(vUp.z), abs(vUp.x))) : 0.0;
  float drip = smoothstep(0.45, 0.8, FINE(vec2(side * 4.1, vAt.y * 0.35)));
  age.dirt = clamp(back * 0.75 + drip * 0.3 + smoothstep(0.2, 0.9, -vUp.y) * 0.45 + exp(-corner * 90.0) * 0.6, 0.0, 0.9);
  age.dust = smoothstep(0.45, 0.95, vUp.y) * 0.4;
  if (near > 0.0) { float lift = textureGrad(uWear, plane * 2.3, gx, gy).r; age.bare = flaked(lift, (0.006 + 0.085 * exp(-convex * 170.0)) * (0.3 + n1.b) * near) * 0.7; }
  aged(diffuseColor.rgb, rough, age, vec3(0.19, 0.06, 0.03)); dirt = max(age.dirt, max(age.bare, age.dust)); }`;

const CLOTH = `
{ diffuseColor.rgb = tint * mix(0.84, 1.05, n0.r) * mix(0.9, 1.05, n1.g);
  float up = abs(vUp.y), run = FINE(vec2(side * 2.1, vMe.y * 0.17 + vAt.y * 0.03)), hem = smoothstep(0.11, 0.0, vMe.y + (n2.g - 0.5) * 0.06), out_ = step(vLit.a * 255.0 - floor(vLit.a * 255.0 / 20.0) * 20.0, 2.0);
  float seam = smoothstep(0.011, 0.008, vMe.x), stitch = smoothstep(0.0125, 0.011, vMe.x) * smoothstep(0.0085, 0.0095, vMe.x) * (0.5 + 0.5 * step(0.4, fract(vMe.y / 0.009)));
  diffuseColor.rgb *= 1.0 - out_ * near * (0.1 * seam + 0.3 * stitch);
  age.fade = 0.12 + 0.1 * shopEast() + out_ * 0.28 * smoothstep(0.35, 0.8, up) * n0.g;
  age.dirt = out_ * (hem * 0.3 + smoothstep(0.5, 0.85, run) * 0.26 + smoothstep(0.62, 0.9, n1.r) * 0.12);
  aged(diffuseColor.rgb, rough, age, vec3(0.0)); }`;

export const materials = (ctx: Ctx, print: T.Texture, gilt: T.Texture, shade: T.Texture) => {
  plainly = ctx.low; shared.uNoise.value = noise(); shared.uWear.value = ctx.tex("green/wear.webp");
  shared.uCalm.value = ctx.calm ? 1 : 0;
  const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true;
  shared.uEast.value ??= blank; shared.uWest.value ??= blank;
  const tex = (id: string, k: string, metres: number, srgb = false) => ctx.tex(`shops/tex/${id}_${k}.webp`, { srgb, metres });
  const even = (r: number, g: number, b: number, k = 1) => { const c = new T.Color().setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace); return new T.Color(k / c.r, k / c.g, k / c.b); };
  const scan = (name: string, id: string, metres: number, mean: [number, number, number], bump: number, look: Look, extra: T.MeshStandardMaterialParameters = {}) => dress(new T.MeshStandardMaterial({ map: tex(id, "color", metres, true), normalMap: tex(id, "normal", metres), normalScale: new T.Vector2(bump, bump), roughnessMap: tex(id, "arm", metres), color: even(...mean), roughness: 1, metalness: 0, ...extra }), name, { edges: true, ...look });
  const plain = (name: string, look: Look, extra: T.MeshStandardMaterialParameters = {}) => dress(new T.MeshStandardMaterial({ roughness: 0.6, metalness: 0, ...extra }), name, { edges: true, ...look });
  const TINT = "diffuseColor.rgb *= tint * mix(0.86, 1.1, n0.r) * mix(0.93, 1.05, n1.g);";
  const loaded = (u: string) => ctx.tex(u, { clamp: true });
  const colour = ctx.tex("shops/goods/color.webp", { srgb: true, clamp: true }), bumps = loaded("shops/goods/normal.webp"), arm = loaded("shops/goods/arm.webp");
  for (const t of [colour, bumps, arm]) t.flipY = false;

  const glass = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor });
  dress(glass, "glass", { edges: true });
  const patch = glass.onBeforeCompile;
  glass.onBeforeCompile = (s, r) => {
    patch.call(glass, s, r);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform sampler2D uEast; uniform sampler2D uWest; uniform float uSeen;`)
      .replace("#include <opaque_fragment>", `
{ vec3 v = normalize(vAt - cameraPosition), n = normalize(vUp);
  if (dot(v, n) > 0.0) n = -n;
  vec2 wave = vec2(texture2D(uNoise, vMe * 0.19 + vTone.r * 7.0).r, texture2D(uNoise, vMe * 0.23 + 0.5 + vTone.r * 3.0).r) - 0.5;
  vec3 across = normalize(cross(vec3(0.0, 1.0, 0.0), n));
  n = normalize(n + across * (wave.x * 0.05 + (vTone.g - 0.5) * 0.012) + vec3(0.0, 1.0, 0.0) * (wave.y * 0.035 + (vTone.b - 0.5) * 0.012));
  vec3 d = reflect(v, n);
  float face = max(dot(-v, n), 0.0), F = 0.078 + 0.9 * pow(1.0 - face, 5.0);
  vec3 sky = mix(vec3(0.66, 0.74, 0.82), vec3(0.24, 0.42, 0.74), smoothstep(0.0, 0.7, d.y)) * 0.95;
  vec3 look = mix(mix(vec3(0.2, 0.24, 0.15), vec3(0.34, 0.38, 0.3), smoothstep(0.0, 0.1, d.y)), sky, smoothstep(0.05, 0.16, d.y + (texture2D(uNoise, vec2(atan(d.x, d.z) * 1.7, 0.3)).b - 0.5) * 0.12));
  if (d.y < -0.002) { float t = vAt.y / -d.y; vec3 g = vAt + d * t; vec3 street = mix(vec3(0.17, 0.155, 0.14), vec3(0.3, 0.28, 0.25), smoothstep(-3.0, 2.0, g.x)) * mix(0.85, 1.1, texture2D(uNoise, g.xz * 0.2).g); look = mix(look, street, smoothstep(0.0, 0.05, -d.y)); }
  float wall = d.x > 0.0 ? 7.9 : -7.7, t = (wall - vAt.x) / (abs(d.x) < 1e-3 ? 1e-3 : d.x);
  vec3 h = vAt + d * t;
  if (t > 0.0 && t < 70.0 && h.y > 0.0 && h.y < ${SPAN.top.toFixed(1)}) {
    float z = (h.z - ${SPAN.north.toFixed(1)}) / ${(SPAN.south - SPAN.north).toFixed(1)};
    vec2 uv = vec2(d.x > 0.0 ? z : 1.0 - z, h.y / ${SPAN.top.toFixed(1)});
    vec4 c = d.x > 0.0 ? texture2D(uEast, uv) : texture2D(uWest, uv);
    float ends = smoothstep(0.0, 0.03, z) * smoothstep(1.0, 0.97, z) * uSeen;
    look = mix(look, c.rgb, c.a * ends);
  }
  float rim = 1.0;
  #ifdef EDGES
  rim = 1.0 - exp(-min(convex, corner) * 14.0);
  #endif
  float wipe = texture2D(uNoise, vMe * vec2(0.5, 0.34) + vTone.g).b, dab = smoothstep(0.62, 0.9, texture2D(uNoise, vMe * 1.7 + vTone.b * 5.0).g) * smoothstep(1.9, 1.2, vAt.y) * smoothstep(0.7, 1.0, vAt.y);
  float film = 0.002 + 0.006 * wipe * wipe + 0.026 * dab + (1.0 - rim) * 0.05;
  vec3 dust = vec3(0.5, 0.46, 0.4) * (0.3 + 0.2 * shopEast());
  gl_FragColor = vec4((min(look, vec3(1.6)) * F + dust * film) * (vec3(streetHour.x) + streetHour.y * vec3(0.32, 0.27, 0.34) + streetHour.z * vec3(0.05, 0.052, 0.075) + streetHour.w * vec3(0.10, 0.065, 0.03)), clamp(0.16 + F * 0.8 + film, 0.0, 1.0)); }`)
      .replace("#include <premultiplied_alpha_fragment>", "");
  };
  glass.customProgramCacheKey = () => "shops-glass";

  const M: Record<Mat, T.Material> = {
    paint: dress(new T.MeshStandardMaterial({ normalMap: ctx.tex("shops/tex/paint.webp", { metres: 1.15 }), normalScale: new T.Vector2(0.8, 0.8), roughness: 1 }), "paint", { edges: true, skin: true, colour: PAINT, rough: "roughnessFactor = clamp(rough, 0.2, 1.0);" }),
    wood: scan("wood", "walnut_veneer", 1.2, [138, 105, 81], 0.5, { colour: `${TINT} { ${worn(0.6)} } diffuseColor.rgb *= 1.0 + 0.15 * exp(-convex * 220.0);`, rough: "roughnessFactor = clamp(roughnessFactor * 0.62 + dirt * 0.3, 0.2, 1.0);" }),
    floor: scan("floor", "wood_floor", 2.2, [128, 96, 66], 0.7, { colour: TINT, rough: "roughnessFactor = roughnessFactor * 0.7 + 0.1;" }),
    brick: scan("brick", "red_brick_03", 1.05, [106, 83, 75], 1.1, { colour: `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.333))), 0.55); ${TINT} ${worn(1)}`, rough: "roughnessFactor = clamp(roughnessFactor + 0.05, 0.4, 1.0);" }),
    plaster: dress(new T.MeshStandardMaterial({ normalMap: ctx.tex("shops/tex/plaster.webp", { metres: 1.9 }), normalScale: new T.Vector2(0.8, 0.8), roughness: 1 }), "plaster", { edges: true, skin: true, colour: `diffuseColor.rgb *= skin.b * skin.b * 4.0; ${TINT} ${worn(0.9, 0.12)}`, rough: "roughnessFactor = clamp(0.8 - (skin.b - 0.5) * 0.6, 0.45, 1.0);" }),
    stone: scan("stone", "marble_01", 1.6, [177, 157, 122], 0.5, { colour: `diffuseColor.rgb = mix(vec3(dot(diffuseColor.rgb, vec3(0.333))), diffuseColor.rgb, 0.25); ${TINT} ${worn(1, 0.05)}`, rough: "roughnessFactor = clamp(0.55 + n1.g * 0.25 + dirt * 0.2, 0.3, 1.0);" }),
    tile: scan("tile", "Tiles069", 0.62, [124, 158, 169], 0.8, { colour: `{ float g = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)); float w = smoothstep(0.35, 0.7, g); diffuseColor.rgb = mix(tint, vec3(0.62, 0.59, 0.52) * (0.7 + 0.3 * g), w) * mix(0.7, 1.05, n0.r) * mix(0.8, 1.05, n1.g); }`, rough: "roughnessFactor = roughnessFactor * 0.55 + 0.16 + n1.g * 0.15;" }),
    wall: plain("wall", { colour: `{ vec2 c = vMe / vec2(0.17, 0.23); c.x += 0.5 * mod(floor(c.y), 2.0); vec2 f = fract(c) - 0.5; float a = atan(f.y, f.x), r = length(f * vec2(1.0, 1.25)); float leaf = smoothstep(0.03, -0.01, r - 0.3 * abs(cos(a * 2.5)) - 0.03) + smoothstep(0.02, 0.0, abs(r - 0.42) - 0.012) * 0.6; float bar = smoothstep(0.42, 0.44, abs(fract(vMe.x / 0.34) - 0.5)); float w = max(fwidth(c.x), fwidth(c.y)); diffuseColor.rgb = tint * mix(1.0, 0.86, (leaf + bar * 0.4) * smoothstep(0.7, 0.15, w)) * mix(0.8, 1.08, n0.r); }` }, { roughness: 0.85 }),
    brass: plain("brass", { colour: "diffuseColor.rgb *= tint * mix(0.6, 1.08, smoothstep(0.15, 0.75, n1.r)) * mix(0.85, 1.0, n2.g);", rough: "roughnessFactor = 0.2 + 0.3 * n1.g + 0.12 * n2.b;" }, { metalness: 1 }),
    gold: plain("gold", { colour: GOLD, rough: "roughnessFactor = clamp(rough, 0.18, 0.95);", metal: "metalnessFactor *= 1.0 - dirt * 0.75;" }, { metalness: 0.94 }),
    iron: plain("iron", { colour: `diffuseColor.rgb *= tint * mix(0.8, 1.15, n1.r); ${worn(0.6)}`, rough: "roughnessFactor = 0.42 + 0.3 * n1.g;" }, { metalness: 0.35 }),
    cloth: dress(new T.MeshStandardMaterial({ side: T.DoubleSide, normalMap: tex("Fabric066", "normal", 0.35), normalScale: new T.Vector2(0.95, 0.95), roughness: 0.92 }), "cloth", { colour: CLOTH, after: `
#if NUM_DIR_LIGHTS > 0
{ float thin = max(0.0, dot(-geometryNormal, directionalLights[0].direction)); totalEmissiveRadiance += diffuseColor.rgb * sqrt(diffuseColor.rgb) * directionalLights[0].color * thin * 0.1 * step(0.25, vTone.a) * shopEast(); }
#endif` }),
    goods: dress(new T.MeshStandardMaterial({ map: colour, normalMap: bumps, roughnessMap: arm, metalnessMap: arm, roughness: 1, metalness: 1 }), "goods", { colour: "diffuseColor.rgb *= tint * 1.12;" }),
    print: dress(new T.MeshStandardMaterial({ map: print, side: T.DoubleSide, roughness: 0.6 }), "print", { edges: true, colour: "diffuseColor.rgb *= tint * mix(0.9, 1.03, n1.g);", rough: "roughnessFactor = 0.45 + 0.3 * n1.g;" }),
    gilt: dress(new T.MeshStandardMaterial({ map: gilt, transparent: true, depthWrite: false, side: T.DoubleSide, metalness: 0.7, roughness: 0.34 }), "gilt", { colour: "diffuseColor.rgb *= tint; if (near > 0.0) diffuseColor.a *= 1.0 - flaked(textureGrad(uWear, plane * 2.6, dFdx(plane) * 2.6, dFdy(plane) * 2.6).r, 0.045 * near); diffuseColor.rgb *= mix(0.86, 1.06, n1.g);", metal: "metalnessFactor *= smoothstep(0.12, 0.4, diffuseColor.r);", after: "totalEmissiveRadiance += diffuseColor.rgb * 0.5;" }),
    globe: dress(new T.MeshStandardMaterial({ roughness: 0.2 }), "globe", { colour: "diffuseColor.rgb *= vec3(0.9, 0.85, 0.75);", after: `
{ float run = vMe.x > 0.0 ? 0.55 + 0.75 * smoothstep(0.35, 1.0, sin(uTime * 3.2 * (1.0 - uCalm) - vMe.x)) : 1.0; float rimLight = 0.55 + 0.6 * max(dot(geometryNormal, geometryViewDir), 0.0); totalEmissiveRadiance = tint * run * rimLight * 1.35 * mix(1.0, shopGlow(), 0.6); }` }),
    lead: dress(new T.MeshStandardMaterial({ roughness: 0.13, side: T.DoubleSide }), "lead", { colour: "diffuseColor.rgb *= tint * 0.35 * mix(0.6, 1.1, n1.r);", after: "totalEmissiveRadiance += tint * (0.2 + 0.22 * n1.g) * shopGlow();" }),
    glass,
    shade: new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    soft: plain("soft", { colour: "diffuseColor.rgb *= tint * mix(0.82, 1.08, n1.r) * mix(0.9, 1.05, n2.g);" }, { roughness: 0.86 }),
    gloss: plain("gloss", { colour: `diffuseColor.rgb *= tint * mix(0.88, 1.06, n1.r); ${worn(0.5)}`, rough: "roughnessFactor = 0.14 + 0.16 * n1.g + dirt * 0.4;" }),
  };
  return M;
};
export const CAST = new Set<Mat>(["paint", "wood", "brick", "plaster", "stone", "cloth", "iron", "gold"]);
