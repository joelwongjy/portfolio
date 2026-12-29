import * as T from "three";

import { random } from "../../core/tools";
import type { Ctx } from "../../core/types";
import { DRIFT } from "../road/drift";
import { gritHead, gritUniforms, loadGrit } from "../road/grit";

export const pixels = (data: Uint8Array, n: number, sharp: boolean, aniso: number) => {
  const t = new T.DataTexture(data, n, n, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = sharp ? T.NearestFilter : T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
};
let puffed: Uint8Array | undefined;
export const clouds = () => {
  if (puffed) return puffed;
  const n = 256, out = new Uint8Array(n * n * 4);
  for (let c = 0; c < 4; c++) {
    const r = random(31 + c), sum = new Float32Array(n * n);
    let amp = 1;
    for (let cells = 4; cells <= 64; cells *= 2, amp *= 0.58) {
      const g = Float32Array.from({ length: cells * cells }, r), k = cells / n;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const i = Math.floor(x * k), j = Math.floor(y * k), u = x * k - i, v = y * k - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), a = (p: number, q: number) => g[(q % cells) * cells + (p % cells)];
        sum[y * n + x] += amp * ((a(i, j) * (1 - s) + a(i + 1, j) * s) * (1 - t) + (a(i, j + 1) * (1 - s) + a(i + 1, j + 1) * s) * t - 0.5);
      }
    }
    const sd = Math.sqrt(sum.reduce((a, v) => a + v * v, 0) / sum.length);
    for (let i = 0; i < sum.length; i++) out[i * 4 + c] = Math.max(0, Math.min(255, 127.5 + (sum[i] / sd) * 44));
  }
  return (puffed = out);
};
export const palette = () => {
  const n = 512, out = new Uint8Array(n * n * 4), r = random(77);
  for (let y = 0; y < n; y += 4) for (let x = 0; x < n; x += 4) {
    const q = [r() < 0.27 ? 200 + r() * 55 : r() * 26, r() * 255, r() * 255, r() * 255];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) out.set(q, ((y + j) * n + x + i) * 4);
  }
  return out;
};

const HEAD = /* glsl */ `
uniform sampler2D uMap, uNor, uNoise, uPal, uGrit;
varying vec3 vPlan; varying vec2 vMetres, vEdge; varying vec3 vAlong; varying vec4 vTint;
float gRough; float gMetal; vec3 gN;
vec4 cloud(vec2 p){ return texture2D(uNoise, p); }
vec3 unpack(vec2 n, float k){ vec2 q = (n * 2. - 1.) * k; return vec3(q, sqrt(max(.05, 1. - dot(q, q)))); }
// Grain underfoot and nothing else: strong where the ground is coarse, almost gone where feet have polished it. No spots, cracks or water, which repeat and catch the eye.
vec3 fineGrit(vec3 c, vec2 m, vec2 p, float size, float k){
  vec4 g = texture2D(uGrit, m / size); vec2 n = g.rg * 2. - 1.;
  float bare = .35 + .9 * smoothstep(.3, .7, cloud(p / 13.7 + .17).r);
  gN = normalize(vec3(gN.xy + n * k * bare, gN.z));
  gRough -= (g.b - .5) * .3 * k;
  return c * mix(1., g.b * 2., k * .9 * bare);
}
`;
const VERT = /* glsl */ `attribute vec2 aDir; attribute vec2 aEdge; varying vec3 vPlan; varying vec2 vMetres, vEdge; varying vec3 vAlong; varying vec4 vTint;`;

export const make = (name: string, body: string, maps: { map: T.Texture; nor: T.Texture; noise: T.Texture; pal: T.Texture }, o: T.MeshStandardMaterialParameters = {}) => {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, ...o });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uMap: { value: maps.map }, uNor: { value: maps.nor }, uNoise: { value: maps.noise }, uPal: { value: maps.pal } }, gritUniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${VERT}\nattribute vec4 color;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvPlan = position; vMetres = uv; vEdge = aEdge; vTint = color; vAlong = mat3(viewMatrix) * vec3(aDir.x, 0., aDir.y);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${HEAD}\n${body.includes("gritty(") ? gritHead().replace(/uniform sampler2D uGrit, uWear;/, "uniform sampler2D uWear;") : ""}`)
      .replace("#include <map_fragment>", `{ vec2 P = vPlan.xz; vec3 col = vec3(.2); gRough = .9; gMetal = 0.; gN = vec3(0., 0., 1.);\n${body}\ndiffuseColor.rgb = max(col, vec3(.004)); }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(gRough, .08, 1.);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = gMetal;")
      .replace("#include <normal_fragment_maps>", `{ vec3 t = normalize(vAlong - normal * dot(vAlong, normal)); vec3 b = cross(normal, t); normal = normalize(t * gN.x + b * gN.y + normal * gN.z); }`);
  };
  m.customProgramCacheKey = () => `hub-${name}`;
  return m;
};

const ROAD = /* glsl */ `
vec4 big = cloud(P / 33.), mid = cloud(P.yx / 9.7 + .31), small = cloud(P / 2.6 + .7);
float lane = cloud(vec2(P.x / 3.7, P.y / 61.)).g;
vec2 u1 = vMetres / 4.04, u2 = mat2(.8, .6, -.6, .8) * vMetres / 3.05 + .37;
float w = smoothstep(.4, .6, small.r);
vec3 s = mix(texture2D(uMap, u1).rgb, texture2D(uMap, u2).rgb, w) * 2.;
gN = mix(unpack(texture2D(uNor, u1).rg, .5), unpack(texture2D(uNor, u2).rg, .5), w);
float open = smoothstep(.45, .75, mid.b);
s = mix(vec3(1.), s, .72 + open * .3);
col = vTint.rgb * max(s, 0.) * max(s, 0.);
col *= 1. + (big.r - .5) * .56 + (mid.g - .5) * .24 + (small.b - .5) * .07;
col = mix(col, col * vec3(1.06, 1., .92), smoothstep(.5, .8, big.b));
float worn = smoothstep(.48, .78, lane) * (1. - open * .5);
col *= 1. + worn * .16;
float grime = smoothstep(.55 + small.g * .9, .0, vEdge.x);
col *= mix(vec3(1.), vec3(.6, .57, .53), grime * .85);
gRough = .93 - worn * .2 - smoothstep(.55, .85, mid.r) * .13 + open * .04;
gRough -= (s.g - 1.) * .12;
float flag = step(9.5, vEdge.y), span = length(P - vec2(.35, -171.8)); vec2 size = vec2(1.95, span * .1045), c = vec2(span / 1.95, vEdge.y), pw = fwidth(c) * size * .8 + 2e-4, f = fract(c), d = min(f, 1. - f) * size;
vec4 q = textureLod(uPal, (floor(c) + 7.5) / 128., 0.);
vec2 j = clamp((.0055 + (small.g - .5) * .004 + .5 * pw - d) / pw, 0., 1.) * min(vec2(1.), .011 / pw + .1);
float joint = max(j.x, j.y) * flag;
col *= mix(vec3(1.), (.78 + q.g * .44) * mix(vec3(1.06, 1., .92), vec3(.95, 1., 1.06), q.b), flag);
col = mix(col, vec3(.03, .028, .025), joint * .8); gRough += flag * (q.a - .5) * .2 + joint * .1;
col = fineGrit(col * vec3(.8, .83, .88), vMetres, P, 1.12, .55 - worn * .2);`;

const brick = (body: string, long: string) => /* glsl */ `
vec4 big = cloud(P / 27. + .2), mid = cloud(P.yx / 6.3), small = cloud(P / 1.7 + .4);
vec2 cell = vMetres / vec2(${long}, .112);
vec2 dx = dFdx(cell) / 128., dy = dFdy(cell) / 128.;
float row = floor(cell.y), shift = mod(row, 2.) * .5;
vec4 q = textureGrad(uPal, (vec2(floor(cell.x + shift), row) + .5) / 128., dx, dy);
vec4 tx = texture2D(uMap, vMetres / vec2(${long} * 10., 2.24));
float mask = tx.b, lum = tx.g * 2.;
vec3 nn = unpack(texture2D(uNor, vMetres / vec2(${long} * 10., 2.24)).rg, 1.);
nn.xy += (q.ba - .5) * .085 * (1. - mask);
gN = normalize(nn);
vec3 face, joint;
${body}
col = mix(face * lum * lum, joint * lum * lum, mask) * vTint.rgb;
col = fineGrit(col, vMetres, P, .42, .28 * (1. - mask * .3));`;

const BED = brick(/* glsl */ `
face = mix(vec3(.132, .05, .043), vec3(.132, .076, .08), q.g * .85);
face = mix(face, vec3(.038, .047, .06), q.r);
face *= .72 + q.b * .56;
float dust = smoothstep(.38, .75, mid.r * .6 + small.g * .4);
face = mix(face, vec3(.125, .115, .112), dust * .24 + .03);
face *= 1. + (big.g - .5) * .5;
joint = mix(vec3(.13, .115, .1), vec3(.33, .315, .285), smoothstep(.35, .7, mid.b * .7 + small.r * .3));
joint *= 1. + (big.g - .5) * .4;
gRough = mix(.72 - (1. - dust) * .18 - q.b * .08 - (q.a - .5) * .24, .95, mask) - (lum - 1.) * .12;`, ".19");

const PAVE = brick(/* glsl */ `
vec3 red = mix(vec3(.19, .085, .062), vec3(.265, .135, .1), q.g);
red = mix(red, vec3(.12, .065, .055), q.r * .7);
vec3 buff = mix(vec3(.36, .25, .2), vec3(.44, .35, .285), q.g);
buff = mix(buff, vec3(.27, .2, .175), q.r * .7);
face = mix(red, buff, vTint.a) * (.73 + q.b * .54);
float path = smoothstep(.35, 1.1, vEdge.x) * smoothstep(.25, .9, vEdge.y);
face = mix(face, vec3(dot(face, vec3(.35, .5, .15))) * vec3(1.12, 1., .9), .2 + .22 * path + .2 * smoothstep(.45, .75, mid.g));
face *= 1. + (big.r - .5) * .4 + (mid.b - .5) * .28;
float grime = max(smoothstep(.42 + small.g * .5, .0, vEdge.y), .7 * smoothstep(.2 + small.r * .3, 0., vEdge.x));
face *= mix(vec3(1.), vec3(.52, .49, .45), grime);
joint = mix(vec3(.048, .038, .03), vec3(.15, .122, .096), smoothstep(.45, .8, mid.r)) * mix(1., .6, grime);
gRough = mix(.84 - path * .12 - smoothstep(.5, .8, mid.a) * .1 - (q.a - .5) * .26, .96, mask) - (lum - 1.) * .1;`, ".212");

// Poured and cut paving. Quiet by design: fine concrete grain that barely bends the light, then tone that moves over tens of metres, a stain here, a renewed bay there, and a sealed expansion joint every fourth line.
export const slabs = (size: string) => /* glsl */ `
vec4 broad = cloud(P / 67. + .4), big = cloud(P / 24. + .3), mid = cloud(P.yx / 7.9 + .2), small = cloud(P / 2.3 + .6);
vec2 u1 = vMetres / 1.9, u2 = mat2(.8, .6, -.6, .8) * vMetres / 1.57 + .4;
vec3 s = mix(texture2D(uMap, u1).rgb, texture2D(uMap, u2).rgb, smoothstep(.42, .58, small.r));
float old = texture2D(uMap, P / 9.7 + .17).a - .5;
float flag = step(.5, vTint.a), fw = max(length(fwidth(vMetres)) * .7, 1e-4);
vec2 size = ${size}, c = vMetres / size;
float row = floor(c.y);
c.x += flag * (mod(row, 2.) * .5 + fract(row * .37) * .22);
vec2 id = floor(c), f = fract(c), d = min(f, 1. - f) * size;
float close = clamp(1.4 - fw / (min(size.x, size.y) * .5), 0., 1.);
vec4 q = mix(vec4(.1, .5, .5, .5), textureLod(uPal, (id + .5) / 128., 0.), close);
float gap = mix(.0035, .0055, flag), wobble = (small.g - .5) * .004;
vec2 j = clamp((gap + wobble + .5 * fw - d) / fw, 0., 1.);
float joint = max(j.x, j.y) * min(1., 2.2 * gap / fw + .1);
vec2 e = abs(fract(c * .25 + .5) - .5) * 4. * size;
float seal = clamp((.0085 + .5 * fw - min(e.x, e.y)) / fw, 0., 1.) * min(1., .017 / fw + .1) * (1. - flag);
vec2 lip = smoothstep(gap + .012, gap, d) * sign(f - .5) * clamp(1.5 - fw / .012, 0., 1.);
gN = unpack(s.rg, .42);
gN.xy += (q.ba - .5) * mix(.012, .03, flag) + lip * .22 * (1. - joint);
gN = normalize(gN);
float grain = mix(1., s.b * 2., .62), renewed = step(.955, q.r) * (1. - flag) * close;
col = vTint.rgb * grain;
col *= mix(1. + (q.g - .5) * .09, .9 + q.g * .2, flag);
col *= mix(vec3(1.), mix(vec3(1.05, .995, .95), vec3(.97, 1., 1.03), q.b), .35 + .3 * flag);
col *= 1. + (broad.r - .5) * .42 + (big.g - .5) * .2 + (mid.g - .5) * .1;
col = mix(col, col * vec3(1.05, 1., .93), smoothstep(.4, .8, broad.b));
col *= 1. + old * (.2 + .34 * smoothstep(.4, .75, big.a)) * (1. - renewed);
float walked = smoothstep(.5, .72, cloud(vec2(P.x / 83., P.y / 27.) + .1).g);
col *= 1. + walked * .06;
col = mix(col, col * 1.13 + .008, renewed);
float grime = smoothstep(.55 + small.g * .7, .0, min(vEdge.x, vEdge.y)) * EDGED;
col *= mix(vec3(1.), vec3(.7, .67, .62), grime * .7);
col *= 1. - .1 * smoothstep(.07, .0, min(d.x, d.y)) * close;
col = mix(col, vec3(.06, .055, .048) * (.7 + mid.a * .6), joint * .66);
col = mix(col, vec3(.07, .066, .06), seal * .85);
gRough = .87 - walked * .07 - old * .16 + joint * .06 - seal * .2;`;
const SLAB = "#define EDGED 1.\n" + slabs("mix(vec2(1.83), vec2(.84, .44), flag)");

export const STONE = /* glsl */ `
vec4 big = cloud(P / 21. + .5), mid = cloud(P / 4.1), small = cloud(vec2(P.x + P.y, P.x - P.y + vPlan.y * 3.) / 1.1);
vec3 s = texture2D(uMap, vMetres / 1.15).rgb * 2.;
gN = unpack(texture2D(uNor, vMetres / 1.15).rg, .6);
s = mix(vec3(1.), s, .7);
col = vTint.rgb * s * s;
col *= 1. + (big.r - .5) * .4 + (mid.g - .5) * .3 + (small.b - .5) * .16;
col = mix(col, col * vec3(1.05, .99, .9), smoothstep(.5, .8, mid.b) * .5);
gRough = .92 - vTint.a * .3 * smoothstep(.35, .7, small.r);
float up = (vec4(normalize(vNormal), 0.) * viewMatrix).y, nose = smoothstep(.15, .5, up) * smoothstep(.995, .9, up) * (.45 + .55 * smoothstep(.3, .6, small.g));
col = mix(col, col * 1.32 + .012, nose); gRough -= nose * .2;
col = fineGrit(col, vMetres, P + vPlan.y, .62, .35);`;

const RAIL = /* glsl */ `
vec4 mid = cloud(vec2(vMetres.y / 7., .3 + vTint.g)), fine = cloud(vec2(vMetres.y / 1.3, vMetres.x * .35)), hair = cloud(vec2(vMetres.y / 3.1, vMetres.x * 1.4 + .2));
float shine = smoothstep(.02, .2, vMetres.x) * smoothstep(1., .82, vMetres.x) * vTint.r;
shine *= .72 + .28 * smoothstep(.3, .6, mid.r);
vec3 steel = vec3(.42, .41, .4) * (.7 + hair.g * .55), rust = mix(vec3(.055, .036, .026), vec3(.13, .07, .04), fine.r);
col = mix(rust, steel, shine) * vTint.b;
gMetal = shine * .82;
gRough = mix(.85, .3 + (hair.b - .5) * .3 + (fine.g - .5) * .2, shine);
float far = smoothstep(9., 38., length(vViewPosition));
col = mix(col, vec3(.085, .078, .072), far); gRough = mix(gRough, .5, far); gMetal *= 1. - far * .6;
gN = normalize(vec3((hair.r - .5) * .05, (vMetres.x - .5) * .34 * vTint.r, 1.));`;

const MARK = /* glsl */ `
vec4 d = texture2D(uMap, vMetres), n = texture2D(uNor, vMetres);
col = d.rgb; diffuseColor.a *= d.a * vTint.a;
col *= vTint.rgb;
gN = unpack(n.rg, 1.); gRough = n.b;
if (vEdge.x < 1.) { col = pow(col, vec3(.8)) * 1.25; gMetal = .25 * smoothstep(.62, .42, n.b); }`;

const SOIL = /* glsl */ `
vec4 broad = cloud(P * .13), fine = cloud(P * 1.7 + .3);
vec3 chips = mix(texture2D(uMap, P * .9).rgb, texture2D(uMap, P.yx * .53 + .37).rgb, smoothstep(.4, .6, broad.g));
col = chips * vec3(.62, .66, .8) * (.55 + .9 * broad.r) + vec3(.012, .008, .004);
col = mix(col, col * vec3(.7, .95, .5) + vec3(.006, .016, .002), smoothstep(.5, .68, broad.b) * .7);
gN = unpack(texture2D(uNor, P * .9).rg, 1.1); gRough = .96 - .1 * fine.r;`;

const FLAT = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6, transparent: true, depthWrite: false } as const;
export const leaves = (ctx: Ctx) => {
  const t = ctx.tex("road/leaves.webp", { srgb: true }); t.anisotropy = Math.min(ctx.low ? 4 : 16, ctx.renderer.capabilities.getMaxAnisotropy());
  return make("drift", DRIFT, { map: t, nor: t, noise: t, pal: t }, FLAT);
};
export const materials = (ctx: Ctx) => {
  loadGrit(ctx);
  const top = Math.min(ctx.low ? 4 : 16, ctx.renderer.capabilities.getMaxAnisotropy());
  const load = (f: string, srgb = false, clamp = false) => { const t = ctx.tex(`road/${f}.webp`, { srgb, clamp }); t.anisotropy = top; return t; };
  const noise = pixels(clouds(), 256, false, 4), pal = pixels(palette(), 512, true, top);
  const of = (n: string) => ({ map: load(`${n}_c`), nor: load(`${n}_n`), noise, pal });
  const marks = { map: load("marks_c", true, true), nor: load("marks_n", false, true), noise, pal };
  return {
    road: make("road", ROAD, of("road")), bed: make("bed", BED, of("bed")), pave: make("pave", PAVE, of("pave")), slab: make("slab", SLAB, { map: load("slab"), nor: load("slab"), noise, pal }), stone: make("stone", STONE, of("stone")), rail: make("rail", RAIL, marks),
    soil: make("soil", SOIL, { map: ctx.tex("green/tex/wood_chips_color.webp", { srgb: true }), nor: ctx.tex("green/tex/wood_chips_normal.webp"), noise, pal }),
    drift: leaves(ctx), mark: make("mark", MARK, marks, FLAT), litter: make("litter", MARK, marks, { alphaTest: 0.45, side: T.DoubleSide }),
  };
};
