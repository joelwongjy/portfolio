import * as T from "three";
import type { Ctx } from "../../core/types";
import { random } from "../../core/tools";

export const noise = () => {
  const n = 256, out = new Uint8Array(n * n * 4);
  for (let c = 0; c < 4; c++) {
    const r = random(91 + c), sum = new Float32Array(n * n);
    let amp = 1;
    for (let cells = 4; cells <= 64; cells *= 2, amp *= 0.6) {
      const g = Float32Array.from({ length: cells * cells }, r), k = cells / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const i = Math.floor(x * k), j = Math.floor(y * k), u = x * k - i, v = y * k - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), a = (p: number, q: number) => g[(q % cells) * cells + (p % cells)];
        sum[y * n + x] += amp * ((a(i, j) * (1 - s) + a(i + 1, j) * s) * (1 - t) + (a(i, j + 1) * (1 - s) + a(i + 1, j + 1) * s) * t - 0.5);
      }
    }
    const sd = Math.sqrt(sum.reduce((a, v) => a + v * v, 0) / sum.length);
    for (let i = 0; i < sum.length; i++) out[i * 4 + c] = Math.max(0, Math.min(255, 127.5 + (sum[i] / sd) * 44));
  }
  const t = new T.DataTexture(out, n, n, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
};

const VERT = "varying vec3 vSpot, vFace; varying vec2 vMap; varying vec3 vMat;\nattribute vec3 aMat;";
const dress = (m: T.MeshStandardMaterial, key: string, uniforms: Record<string, T.IUniform>, head: string, body: string) => {
  m.customProgramCacheKey = () => key;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${VERT}`).replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position; vFace = normal; vMap = uv; vMat = aMat;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vSpot, vFace; varying vec2 vMap; varying vec3 vMat; uniform sampler2D uNoise; float gRough = .6; vec3 gBump = vec3(0.); vec3 gGlow = vec3(0.);\n${head}`)
      .replace("#include <color_fragment>", `#include <color_fragment>\n{ vec3 col = diffuseColor.rgb; ${body}\n diffuseColor.rgb = col; }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(gRough, .06, 1.);")
      .replace("#include <normal_fragment_maps>", "normal = normalize(normal + (viewMatrix * vec4(gBump, 0.)).xyz);")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += gGlow;");
  };
  return m;
};

export const paint = (n: T.Texture) => dress(new T.MeshStandardMaterial({ vertexColors: true, metalness: 0 }), "dome-paint", { uNoise: { value: n } }, "", /* glsl */ `
  gRough = vMat.x;
  float mode = floor(vMat.y + .5);
  vec4 wide = texture2D(uNoise, vec2(vSpot.x + vSpot.y * .6, vSpot.z - vSpot.y * .4) * .021);
  col *= 1. + (wide.r - .5) * .07;
  if (mode == 1.) {
    float a = atan(vSpot.x - 135., vSpot.z + 47.) * 5.411;
    float run = texture2D(uNoise, vec2(a * .31, vMap.y * .16)).g, thin = texture2D(uNoise, vec2(a * .83, vMap.y * .3 + .4)).b;
    float edge = smoothstep(.34, .5, abs(vMap.x - .5));
    float dirt = smoothstep(.5, .85, run) * .55 + smoothstep(.56, .8, thin) * .35;
    dirt *= mix(.45, 1., smoothstep(0., .8, vMap.y));
    dirt += edge * (.32 + .5 * thin) + smoothstep(.93, 1., vMap.y) * .3 + smoothstep(.06, .0, vMap.y) * .35;
    col = mix(col, vec3(.36, .335, .27), clamp(dirt, 0., 1.) * .2);
    gRough += dirt * .2;
  } else if (mode == 2.) {
    float run = texture2D(uNoise, vec2(vMap.x * .31, vMap.y * .035)).g, spot = texture2D(uNoise, vMap * .4).b;
    col = mix(col, col * vec3(.7, .67, .6), clamp(smoothstep(.55, .85, run) * .4 + smoothstep(.62, .85, spot) * .18, 0., 1.));
  } else if (mode == 3.) {
    float w = fract(vMap.x * 2.6), d = fwidth(vMap.x * 2.6), k = smoothstep(0., .05 + d, w) * smoothstep(1., .95 - d, w);
    col *= mix(1., mix(.62, 1., k), smoothstep(.9, .3, d));
    col *= .94 + .12 * texture2D(uNoise, vec2(floor(vMap.x * 2.6) * .13, vMap.y * .05)).r;
  } else if (mode == 6.) {
    vec2 q = vec2(vMap.x / .62, vMap.y / .3); q.x += mod(floor(q.y), 2.) * .5;
    vec2 e = abs(fract(q) - .5), d = fwidth(q);
    float line = max(smoothstep(.45 - d.x, .5, e.x), smoothstep(.42 - d.y, .5, e.y)) * smoothstep(.8, .2, max(d.x, d.y));
    col *= (.78 + .5 * texture2D(uNoise, floor(q) * .137).r) * (1. - line * .45);
  } else if (mode == 4. || mode == 5.) {
    float run = texture2D(uNoise, vec2(vMap.x * .27, vMap.y * .3)).g;
    col = mix(col, vec3(.42, .39, .32), smoothstep(.55, .85, run) * (mode == 4. ? .13 : .09));
  }
  if (mode == 2. || mode == 3.) {
    float foot = 1. - smoothstep(.0, .95, vSpot.y + (texture2D(uNoise, vec2(vMap.x * .35, vMap.y * .2)).b - .5) * .9);
    col = mix(col, vec3(.17, .155, .135), foot * .5); gRough += foot * .15;
  }
  gGlow = col * vMat.z;
`);

export type Rock = { map: T.Texture; nor: T.Texture };
export const stone = (n: T.Texture, r: Rock) => dress(new T.MeshStandardMaterial({ vertexColors: true, metalness: 0 }), "dome-stone", { uNoise: { value: n }, uRock: { value: r.map }, uNor: { value: r.nor } }, /* glsl */ `
uniform sampler2D uRock, uNor;
vec3 gT, gB; vec2 gDx, gDy;
vec4 crag(vec2 q, float s, bool stand){
  vec2 u = q * s, dx = gDx * s, dy = gDy * s;
  if (stand) { u = vec2(u.y, -u.x) + .37; dx = vec2(dx.y, -dx.x); dy = vec2(dy.y, -dy.x); }
  vec2 m = textureGrad(uNor, u, dx, dy).xy * 2. - 1.;
  return vec4(stand ? gB * m.x - gT * m.y : gT * m.x + gB * m.y, textureGrad(uRock, u, dx, dy).r);
}
`, /* glsl */ `
  vec3 f = normalize(vFace), p = vSpot, px = dFdx(p), py = dFdy(p), g = abs(f);
  vec2 q;
  if (g.y > .78) { q = p.xz; gDx = px.xz; gDy = py.xz; gT = vec3(1., 0., 0.); gB = vec3(0., 0., 1.); }
  else if (g.x > g.z) { q = p.zy; gDx = px.zy; gDy = py.zy; gT = vec3(0., 0., 1.); gB = vec3(0., 1., 0.); }
  else { q = p.xy; gDx = px.xy; gDy = py.xy; gT = vec3(1., 0., 0.); gB = vec3(0., 1., 0.); }
  vec4 wide = texture2D(uNoise, vec2(p.x + p.z * .7, p.y * .8 - p.z * .3) * .017), mid = texture2D(uNoise, vec2(p.x - p.z, p.y * 1.2) * .06);
  float high = smoothstep(20., 27., p.y + (wide.r - .5) * 12.);
  vec4 big = crag(q, .105, wide.b + mid.g * .5 > .72 && high < .5), small = crag(q + 1.7, .34, mid.r > .5 && high < .5);
  float lum = big.w * .6 + small.w * .4;
  vec3 bump = big.xyz * 1.05 + small.xyz * .42;
  col *= mix(.34, 1.38, smoothstep(.06, .82, lum));
  float az = atan(p.x - 104., p.z + 275.);
  float drip = texture2D(uNoise, vec2(az * 3.9 + wide.b * .3, p.y * .022)).g * .6 + texture2D(uNoise, vec2(az * 11.3, p.y * .05)).b * .4;
  col = mix(col, col * vec3(.55, .5, .46), smoothstep(.54, .7, drip) * .6 * (1. - high));
  col = mix(col, col * vec3(1.08, .97, .86), smoothstep(.55, .75, mid.b) * .4);
  float open = clamp(dot(diffuseColor.rgb, vec3(.33)) / .47, .28, 1.05);
  float lie = f.y * .75 + bump.y * .42 + (mid.r - .5) * 1.5 + (wide.g - .5) * .9 + (lum - .45) * .5;
  float snow = high * smoothstep(-.42, -.24, lie) + (1. - high) * smoothstep(.72, .82, lie) * vMat.z;
  col = mix(col, vec3(.76, .765, .76) * (.7 + .34 * smoothstep(.1, .7, lum)) * open, clamp(snow, 0., 1.));
  bump *= mix(1., .55, snow);
  float hollow = smoothstep(.5, .72, vMap.x + (lum - .45) * .9);
  col *= mix(1., vMap.y, hollow);
  float wet = clamp(vMat.y + (mid.g - .5) * .5 * step(.01, vMat.y), 0., 1.);
  float film = texture2D(uNoise, vec2(az * 9.7, p.y * .035)).r;
  col = mix(col, col * mix(vec3(.07, .08, .09), vec3(.24, .25, .25), smoothstep(.4, .7, film)), wet * .92);
  gBump = bump * mix(1., 1.25, wet);
  gRough = mix(mix(.95, .82, snow), mix(.42, .7, film), wet);
`);

export const water = (n: T.Texture, time: T.IUniform<number>, calm: boolean) => dress(new T.MeshStandardMaterial({ vertexColors: true, transparent: true, metalness: 0, depthWrite: false }), `dome-water-${calm}`, { uNoise: { value: n }, uTime: time }, "uniform float uTime;", /* glsl */ `
  if (vMat.y > .5) {
    float t = uTime * 1.15;
    float a = texture2D(uNoise, vec2(vMap.x * .9, vMap.y * .16 + t * .1)).r; float b = texture2D(uNoise, vec2(vMap.x * 2.7 + a * .4, vMap.y * .9 + a * .5 + t * .45)).g, c = texture2D(uNoise, vec2(vMap.x * 4.7 - a * .7, vMap.y * 1.9 + a * .9 + t * .9)).b;
    float across = abs(vMap.x) / vMat.x, body = smoothstep(.42, .66, a * .2 + b * .4 + c * .4);
    float gapes = smoothstep(.34, .5, texture2D(uNoise, vec2(vMap.x * .3 + .7, vMap.y * .11)).a + (1. - across) * .16);
    col = mix(vec3(.2, .24, .25), vec3(.8, .84, .85), body);
    diffuseColor.a = (1. - smoothstep(.35, 1., across + (a - .5) * .9)) * mix(.22, .85, body) * gapes; gRough = .35;
  } else {
    vec2 q = vSpot.xz * .34; float t = uTime * .03;
    vec4 a = texture2D(uNoise, q + t), b = texture2D(uNoise, q * 2.1 - t * 1.4);
    gBump = vec3(a.r + b.g - 1., 0., a.b + b.r - 1.) * .08;
    float foam = smoothstep(.4, .7, b.b) * smoothstep(5.2, 1., min(distance(vSpot.xz, vec2(120., -260.6)), distance(vSpot.xz, vec2(83.4, -256.))));
    col = mix(vec3(.018, .062, .055), vec3(.7, .77, .77), foam);
    diffuseColor.a = .95; gRough = .1;
  }
`);
export const textures = (ctx: Ctx): Rock => ({ map: ctx.tex("dome/cliff.webp"), nor: ctx.tex("dome/cliff_n.webp") });
