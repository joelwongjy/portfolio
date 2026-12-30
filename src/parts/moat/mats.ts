import * as T from "three";

import { WATER_LEVEL } from "../../core/castle-plan";
import { random } from "../../core/tools";
import type { Ctx } from "../../core/types";

export const shared = { uClock: { value: 0 }, uRip: { value: null as T.Texture | null } };
const WL = WATER_LEVEL.toFixed(3);

export const ripples = (aniso: number) => {
  const n = 256, r = random(91), waves: [number, number, number, number][] = [];
  while (waves.length < 46) {
    const a = r() * Math.PI * 2, k = 2 + r() ** 1.4 * 15, x = Math.round(Math.cos(a) * k), y = Math.round(Math.sin(a) * k), l = Math.hypot(x, y);
    if (l > 1.5) waves.push([x, y, r() * 6.283, l ** -1.35]);
  }
  const cells = 7, pts = Array.from({ length: cells * cells }, () => [r(), r()]), hx = new Float32Array(n * n), hy = new Float32Array(n * n), web = new Float32Array(n * n);
  const wave = new Float32Array(n * waves.length * 4);
  waves.forEach(([x, y, f], w) => { for (let i = 0; i < n; i++) { const a = (x * i * 6.283185) / n + f, b = (y * i * 6.283185) / n, o = (w * n + i) * 4; wave[o] = Math.cos(a); wave[o + 1] = Math.sin(a); wave[o + 2] = Math.cos(b); wave[o + 3] = Math.sin(b); } });
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let [sx, sy] = [0, 0];
    for (let w = 0; w < waves.length; w++) { const a = (w * n + x) * 4, b = (w * n + y) * 4, c = (wave[a] * wave[b + 2] - wave[a + 1] * wave[b + 3]) * waves[w][3]; sx += waves[w][0] * c; sy += waves[w][1] * c; }
    hx[y * n + x] = sx; hy[y * n + x] = sy;
    const [u, v] = [(x / n) * cells + sx * 0.012, (y / n) * cells + sy * 0.012], [i, j] = [Math.floor(u), Math.floor(v)];
    let [d1, d2] = [9, 9];
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const c = pts[((j + q + cells) % cells) * cells + ((i + p + cells) % cells)], d = Math.hypot(i + p + c[0] - u, j + q + c[1] - v); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; }
    web[y * n + x] = Math.max(0, 1 - (d2 - d1) * 2.6) ** 3;
  }
  const sd = Math.sqrt(hx.reduce((s, v) => s + v * v, 0) / hx.length), out = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i++) out.set([127.5 + (hx[i] / sd) * 40, 127.5 + (hy[i] / sd) * 40, web[i] * 255, 255], i * 4);
  const t = new T.DataTexture(out, n, n, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
};

const vertex = (s: T.WebGLProgramParametersWithUniforms) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aKind; varying vec4 vKind; varying vec3 vWp, vWn;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvKind = aKind; vWp = (modelMatrix * vec4(transformed, 1.0)).xyz; vWn = normalize(mat3(modelMatrix) * objectNormal);");
};
const HEAD = /* glsl */ `#include <common>
uniform sampler2D uCol, uNor, uRip; uniform float uClock; varying vec4 vKind; varying vec3 vWp, vWn;
vec3 lattice() { vec3 b = pow(abs(normalize(vWn)), vec3(5.0)); return b / (b.x + b.y + b.z); }
float damp(float y, float ragged) { return smoothstep(${WL} + 0.2 + ragged, ${WL} + 0.03 + ragged * 0.4, y); }
float web(vec3 p) { return min(texture2D(uRip, p.xz * 0.42 + vec2(p.y * 0.3, uClock * 0.011)).b, texture2D(uRip, p.zx * 0.37 + vec2(-uClock * 0.009, p.y * 0.34)).b); }
`;
const LIGHTPLAY = /* glsl */ `#include <emissivemap_fragment>
{ float up = vWp.y - (${WL}); if (up > -0.1 && up < 2.2) totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.95, 0.78) * web(vWp * 1.25) * 0.5 * exp(-max(up, 0.0) * 1.7) * (1.0 - max(normalize(vWn).y, 0.0)); }`;

const patch = (m: T.MeshStandardMaterial, key: string, uniforms: Record<string, T.IUniform>, make: (s: T.WebGLProgramParametersWithUniforms) => void) => {
  m.onBeforeCompile = (s) => { Object.assign(s.uniforms, uniforms, shared); vertex(s); s.fragmentShader = s.fragmentShader.replace("#include <common>", HEAD).replace("#include <emissivemap_fragment>", LIGHTPLAY); make(s); };
  m.customProgramCacheKey = () => `moat-${key}`;
  return m;
};

export const stoneMaterial = (ctx: Ctx) => patch(new T.MeshStandardMaterial({ vertexColors: true }), "stone", { uCol: { value: ctx.tex("moat/rock_boulder_dry_color.webp", { srgb: true }) }, uNor: { value: ctx.tex("moat/rock_boulder_dry_normal.webp") } }, (s) => {
  s.fragmentShader = s.fragmentShader
    .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
      vec3 lat = lattice(), at = vWp * 0.62 + vKind.x * vec3(17.0, 9.0, 13.0);
      lat = max(lat - 0.12, 0.0); lat /= lat.x + lat.y + lat.z;
      vec3 gx = dFdx(at), gy = dFdy(at), scan = vec3(0.0), w3 = normalize(vWn), bumped = vec3(0.0);
      float kind = vKind.z * 5.1, plain = step(0.5, kind) * step(kind, 1.5), bite = mix(0.85, 0.22, plain);
      if (lat.x > 0.0) { scan += textureGrad(uCol, at.zy, gx.zy, gy.zy).rgb * lat.x; vec3 n = textureGrad(uNor, at.zy, gx.zy, gy.zy).xyz * 2.0 - 1.0; bumped += vec3(n.xy * bite + w3.zy, abs(n.z) * w3.x).zyx * lat.x; }
      if (lat.y > 0.0) { scan += textureGrad(uCol, at.xz, gx.xz, gy.xz).rgb * lat.y; vec3 n = textureGrad(uNor, at.xz, gx.xz, gy.xz).xyz * 2.0 - 1.0; bumped += vec3(n.xy * bite + w3.xz, abs(n.z) * w3.y).xzy * lat.y; }
      if (lat.z > 0.0) { scan += textureGrad(uCol, at.xy, gx.xy, gy.xy).rgb * lat.z; vec3 n = textureGrad(uNor, at.xy, gx.xy, gy.xy).xyz * 2.0 - 1.0; bumped += vec3(n.xy * bite + w3.xy, abs(n.z) * w3.z) * lat.z; }
      vec3 broad = texture2D(uCol, vWp.xz * 0.071 + vWp.y * 0.09).rgb;
      scan = mix(vec3(1.0), scan / vec3(0.392, 0.332, 0.262), mix(0.62, 0.34, plain));
      diffuseColor.rgb *= mix(scan, vec3(dot(scan, vec3(0.33))), 0.45) * mix(0.86, 1.14, broad.g * 1.4) * vKind.y;
      float ragged = (broad.r - 0.35) * 0.7 + (scan.g - 1.0) * 0.1;
      float streak = texture2D(uCol, vec2((vWp.x + vWp.z) * 0.55, vWp.y * 0.05)).g;
      diffuseColor.rgb *= mix(1.0, 0.82, smoothstep(0.36, 0.2, streak) * (1.0 - lat.y) * 0.8);
      float wet = damp(vWp.y, ragged);
      float moss = smoothstep(${WL} + 0.5 + ragged, ${WL} + 0.05, vWp.y) * smoothstep(0.75, 1.1, scan.g + ragged) * 0.55;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.42, 0.5, 0.26), moss);
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.24, 0.25, 0.2), wet);`)
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(vKind.w * mix(0.9, 1.1, scan.g * 0.5), 0.3, wet);")
    .replace("#include <normal_fragment_maps>", "normal = normalize((viewMatrix * vec4(bumped, 0.0)).xyz);");
});

export const woodMaterial = (ctx: Ctx) => patch(new T.MeshStandardMaterial({ vertexColors: true }), "wood", { uCol: { value: ctx.tex("shops/tex/walnut_veneer_color.webp", { srgb: true }) }, uNor: { value: ctx.tex("shops/tex/walnut_veneer_normal.webp") } }, (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vGrain;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvGrain = uv;");
  s.fragmentShader = s.fragmentShader
    .replace("void main() {", "varying vec2 vGrain;\nvoid main() {")
    .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
      float kind = vKind.z * 5.1, wood = step(0.5, kind) * step(kind, 1.5), lit = step(1.5, kind);
      vec3 scan = texture2D(uCol, vGrain).rgb / vec3(0.254, 0.144, 0.082);
      float grain = dot(scan, vec3(0.33)), crack = texture2D(uCol, vGrain * vec2(3.1, 0.55) + 0.37).g / 0.144;
      diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(grain), scan, 0.12) * mix(0.62, 1.18, smoothstep(0.45, 1.25, crack)), wood) * vKind.y;
      float wet = damp(vWp.y, 0.0);
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.3, 0.3, 0.24), wet);`)
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(vKind.w * mix(1.0, mix(1.15, 0.85, grain * 0.5), wood), 0.3, wet);");
  s.fragmentShader = s.fragmentShader.replace(LIGHTPLAY, `${LIGHTPLAY}\ntotalEmissiveRadiance += diffuseColor.rgb * lit * 1.4;`);
});

export const bankMaterial = (ctx: Ctx) => patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), "bank", { uCol: { value: ctx.tex("green/tex/wood_chips_color.webp", { srgb: true }) }, uNor: { value: ctx.tex("green/tex/wood_chips_normal.webp") }, uLeaf: { value: ctx.tex("green/tex/leafy_grass_color.webp", { srgb: true }) } }, (s) => {
  s.fragmentShader = s.fragmentShader
    .replace("#include <common>", "#include <common>\nuniform sampler2D uLeaf;")
    .replace("#include <color_fragment>", /* glsl */ `#include <color_fragment>
      vec2 at = vec2(vGrow.x, vGrow.y) * 0.8;
      vec3 soil = texture2D(uCol, at).rgb / vec3(0.08, 0.04, 0.011), leaf = mix(texture2D(uLeaf, at * 0.9 + 0.31).rgb, texture2D(uLeaf, mat2(0.8, 0.6, -0.6, 0.8) * at * 0.37 + 0.17).rgb, 0.55) / vec3(0.31, 0.23, 0.1);
      leaf *= 0.62 + 0.8 * texture2D(uLeaf, mat2(0.36, 0.93, -0.93, 0.36) * at * 0.043).g / 0.23 * 0.5;
      float patchy = texture2D(uLeaf, at * 0.11).g * 2.2 + texture2D(uCol, at * 0.31).g * 2.0;
      float grown = smoothstep(0.42, 0.72, patchy) * vKind.y;
      diffuseColor.rgb *= mix(vec3(0.05, 0.036, 0.023) * mix(vec3(dot(soil, vec3(0.33))), soil, 0.4), vec3(0.045, 0.07, 0.02) * mix(vec3(leaf.g), leaf, 0.5) * leaf.g, grown);
      float wet = damp(vWp.y, (patchy - 0.6) * 0.12);
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.35), wet);`)
    .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.95, 0.4, wet);")
    .replace("void main() {", "varying vec2 vGrow;\nvoid main() {");
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vGrow;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvGrow = uv;");
});

export const leafMaterial = (ctx: Ctx) => {
  const m = new T.MeshStandardMaterial({ vertexColors: true, map: ctx.tex("green/leaves.webp", { srgb: true, clamp: true }), alphaTest: 0.42, alphaToCoverage: true, side: T.DoubleSide, roughness: 0.62 });
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "vec3 normal = normalize(vNormal), nonPerturbedNormal = normal; float faceDirection = 1.0;"); };
  m.customProgramCacheKey = () => "moat-leaf";
  return m;
};
