import * as T from "three";

import { LOOK } from "../../core/look";
import { random } from "../../core/tools";
import { clouds } from "../hub/shade";
import type { Ctx } from "../../core/types";
import { gritHead, gritUniforms, loadGrit } from "./grit";

const pixels = (data: Uint8Array, n: number, sharp: boolean, aniso: number) => {
  const t = new T.DataTexture(data, n, n, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = sharp ? T.NearestFilter : T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return t;
};
const palette = () => {
  const n = 512, out = new Uint8Array(n * n * 4), r = random(77);
  for (let y = 0; y < n; y += 4) for (let x = 0; x < n; x += 4) {
    const q = [r() < 0.27 ? 200 + r() * 55 : r() * 26, r() * 255, r() * 255, r() * 255];
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) out.set(q, ((y + j) * n + x + i) * 4);
  }
  return out;
};

const HEAD = /* glsl */ `
uniform sampler2D uMap, uNor, uNoise, uPal;
varying vec3 vPlan; varying vec2 vMetres, vEdge; varying vec3 vAlong; varying vec4 vTint;
float gRough; float gMetal; vec3 gN;
vec4 cloud(vec2 p){ return texture2D(uNoise, p); }${LOOK ? `\nfloat pools(vec2 p, float a, float b) { float w = 0.; vec4 at[${LOOK.pools.length}] = vec4[](${LOOK.pools.map((q) => `vec4(${q.map((v) => v.toFixed(2)).join(",")})`).join(",")}); for (int i = 0; i < ${LOOK.pools.length}; i++) { vec2 d = (p - at[i].xy) / at[i].zw; w = max(w, 1. - length(d) + (a - .5) * .9 + (b - .5) * .5); } return smoothstep(-.1, .75, w) * .5; }` : ""}
vec3 unpack(vec2 n, float k){ vec2 q = (n * 2. - 1.) * k; return vec3(q, sqrt(max(.05, 1. - dot(q, q)))); }
`;
const VERT = /* glsl */ `attribute vec2 aDir; attribute vec2 aEdge; varying vec3 vPlan; varying vec2 vMetres, vEdge; varying vec3 vAlong; varying vec4 vTint;`;

const make = (name: string, body: string, maps: { map: T.Texture; nor: T.Texture; noise: T.Texture; pal: T.Texture }, o: T.MeshStandardMaterialParameters = {}) => {
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, ...o });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uMap: { value: maps.map }, uNor: { value: maps.nor }, uNoise: { value: maps.noise }, uPal: { value: maps.pal } }, gritUniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${VERT}\nattribute vec4 color;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\nvPlan = position; vMetres = uv; vEdge = aEdge; vTint = color; vAlong = mat3(viewMatrix) * vec3(aDir.x, 0., aDir.y);`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${HEAD}\n${gritHead()}`)
      .replace("#include <map_fragment>", `{ vec2 P = vPlan.xz; vec3 col = vec3(.2); gRough = .9; gMetal = 0.; gN = vec3(0., 0., 1.);\n${body}\ndiffuseColor.rgb = max(${LOOK ? "col * .8" : "col"}, vec3(.004)); }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(gRough, .08, 1.);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = gMetal;")
      .replace("#include <normal_fragment_maps>", `{ gN = normalize(vec3(gN.xy * .5, gN.z)); vec3 t = normalize(vAlong - normal * dot(vAlong, normal)); vec3 b = cross(normal, t); normal = normalize(t * gN.x + b * gN.y + normal * gN.z); }`);
  };
  m.customProgramCacheKey = () => `road-${name}`;
  return m;
};

const ROAD = /* glsl */ `
vec4 big = cloud(P / 33.), mid = cloud(P.yx / 9.7 + .31), small = cloud(P / 2.6 + .7);
float lane = cloud(vec2(P.x / 3.7, P.y / 61.)).g;
vec2 u1 = vMetres / 4.04, u2 = mat2(.8, .6, -.6, .8) * vMetres / 3.05 + .37;
float w = smoothstep(.4, .6, small.r);
vec3 s = mix(texture2D(uMap, u1).rgb, texture2D(uMap, u2).rgb, w) * 2.;
gN = mix(unpack(texture2D(uNor, u1).rg, .9), unpack(texture2D(uNor, u2).rg, .9), w);
float open = smoothstep(.45, .75, mid.b);
s = mix(vec3(1.), s, 1.15 + open * .5);
col = vTint.rgb * max(s, 0.) * max(s, 0.);
col *= 1. + (big.r - .5) * .66 + (mid.g - .5) * .46 + (small.b - .5) * .16;
col = mix(col, col * vec3(1.06, 1., .92), smoothstep(.5, .8, big.b));
float worn = smoothstep(.48, .78, lane) * (1. - open * .5);
col *= 1. + worn * .16;
float grime = smoothstep(.55 + small.g * .9, .0, vEdge.x);
col *= mix(vec3(1.), vec3(.6, .57, .53), grime * .85);
gRough = .93 - worn * .2 - smoothstep(.55, .85, mid.r) * .13 + open * .04;
gRough -= (s.g - 1.) * .12;
float flag = step(9.5, vEdge.y); vec2 pw = fwidth(P) * .8 + 2e-4, c = vec2((abs(P.x) - 1.5) / 1.86, vEdge.y), f = fract(c), d = min(f, 1. - f) * vec2(1.86, 2.65);
vec4 q = textureLod(uPal, (vec2(floor(c.x) + step(0., P.x) * 20., floor(c.y)) + 7.5) / 128., 0.);
vec2 j = clamp((.0055 + (small.g - .5) * .004 + .5 * pw - d) / pw, 0., 1.) * min(vec2(1.), .011 / pw + .1);
float joint = max(j.x, j.y) * flag;
gN.xy += smoothstep(.03, .006, d) * sign(f - .5) * .3 * flag * (1. - joint) * clamp(1.5 - pw / .012, 0., 1.);
col *= mix(vec3(1.), (.78 + q.g * .44) * mix(vec3(1.06, 1., .92), vec3(.95, 1., 1.06), q.b), flag);
col = mix(col, vec3(.03, .028, .025), joint * .8); gRough += flag * (q.a - .5) * .2 + joint * .1;
col = gritty(col * ${LOOK ? "vec3(.49, .52, .57)" : "vec3(.86, .84, .81)"}, vMetres, P, 1.12, 1.3 - worn * .4, .9, ${LOOK ? ".37 + .26" : ".12 + .42"} * smoothstep(1.1, .0, vEdge.x) * smoothstep(.44, .66, big.a)${LOOK ? " + pools(P, small.r, mid.g)" : ""});`;

// Mortar sits below the faces: a few steps along the view find where the eye really lands, and one towards the sun shades the joint.
const relief = (size: string) => /* glsl */ `
{ float near = 1. - smoothstep(3.5, 7.5, length(vViewPosition));
  if (near > 0.) {
    vec3 N = normalize(vNormal), A = normalize(vAlong - N * dot(vAlong, N)), B = cross(N, A), V = normalize(vViewPosition), L = directionalLights[0].direction;
    vec2 gx = dFdx(vMetres) / ${size}, gy = dFdy(vMetres) / ${size}, slide = vec2(dot(V, A), dot(V, B)) / max(dot(V, N), .22) * .011 * near;
    for (int i = 0; i < 4; i++) deep += .25 * step(deep + .1, textureGrad(uMap, (M - slide * deep) / ${size}, gx, gy).b);
    M -= slide * deep;
    float over = textureGrad(uMap, (M + vec2(dot(L, A), dot(L, B)) / max(dot(L, N), .2) * .008 * deep) / ${size}, gx, gy).b;
    deep *= near; dusk = 1. - .5 * near * clamp((deep - over) * 1.6, 0., 1.) - .3 * deep;
  } }`;
const plain = (body: string, long: string) => /* glsl */ `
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
col = gritty(col, vMetres, P, .42, .5 * (1. - mask * .3), .0, .3);`;
const deep = (body: string, long: string) => /* glsl */ `
vec2 M = vMetres; float deep = 0., dusk = 1.;${relief(`vec2(${long} * 10., 2.24)`)}
vec4 big = cloud(P / 27. + .2), mid = cloud(P.yx / 6.3), small = cloud(P / 1.7 + .4);
vec2 cell = M / vec2(${long}, .112);
vec2 dx = dFdx(vMetres) / vec2(${long}, .112), dy = dFdy(vMetres) / vec2(${long}, .112), wx = dx * vec2(.1, .05), wy = dy * vec2(.1, .05);
dx /= 128.; dy /= 128.;
float row = floor(cell.y), shift = mod(row, 2.) * .5;
vec4 q = textureGrad(uPal, (vec2(floor(cell.x + shift), row) + .5) / 128., dx, dy);
vec4 tx = textureGrad(uMap, M / vec2(${long} * 10., 2.24), wx, wy);
float mask = tx.b, lum = tx.g * 2.;
vec3 nn = unpack(textureGrad(uNor, M / vec2(${long} * 10., 2.24), wx, wy).rg, 1.);
nn.xy += (q.ba - .5) * .085 * (1. - mask);
gN = normalize(nn);
vec3 face, joint;
${body}
col = mix(face * lum * lum, joint * lum * lum, mask) * vTint.rgb * dusk;
col = gritty(col, vMetres, P, .42, .5 * (1. - mask * .3), .0, .3);`;
const brick = (body: string, long: string) => (low: boolean) => (low ? plain : deep)(body, long);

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

const STONE = /* glsl */ `
vec4 big = cloud(P / 21. + .5), mid = cloud(P / 4.1), small = cloud(vec2(P.x + P.y, P.x - P.y + vPlan.y * 3.) / 1.1);
vec3 s = texture2D(uMap, vMetres / 1.15).rgb * 2.;
gN = unpack(texture2D(uNor, vMetres / 1.15).rg, 1.1);
col = vTint.rgb * s * s;
col *= 1. + (big.r - .5) * .4 + (mid.g - .5) * .5 + (small.b - .5) * .35;
col = mix(col, col * vec3(1.05, .99, .9), smoothstep(.5, .8, mid.b) * .5);
gRough = .92 - vTint.a * .3 * smoothstep(.35, .7, small.r);
float up = (vec4(normalize(vNormal), 0.) * viewMatrix).y, nose = smoothstep(.15, .5, up) * smoothstep(.995, .9, up) * (.45 + .55 * smoothstep(.3, .6, small.g));
col = mix(col, col * 1.32 + .012, nose); gRough -= nose * .2;
col = gritty(col, vMetres, P + vPlan.y, .62, .7, .25, step(.8, vTint.a) * (.2 + .3 * smoothstep(.44, .66, cloud(P / 33.).a)));`;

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

export const materials = (ctx: Ctx) => {
  loadGrit(ctx);
  const top = Math.min(ctx.low ? 4 : 16, ctx.renderer.capabilities.getMaxAnisotropy());
  const load = (f: string, srgb = false, clamp = false) => { const t = ctx.tex(`road/${f}.webp`, { srgb, clamp }); t.anisotropy = top; return t; };
  const noise = pixels(clouds(), 256, false, 4), pal = pixels(palette(), 512, true, top);
  const of = (n: string) => ({ map: load(`${n}_c`), nor: load(`${n}_n`), noise, pal });
  const marks = { map: load("marks_c", true, true), nor: load("marks_n", false, true), noise, pal };
  const flat = { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6, transparent: true, depthWrite: false } as const;
  return {
    road: make("road", ROAD, of("road")), bed: make("bed", BED(ctx.low), of("bed")), pave: make("pave", PAVE(ctx.low), of("pave")), stone: make("stone", STONE, of("stone")), rail: make("rail", RAIL, marks),
    mark: make("mark", MARK, marks, flat), litter: make("litter", MARK, marks, { alphaTest: 0.45, side: T.DoubleSide }),
  };
};
