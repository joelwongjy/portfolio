import * as T from "three";

import { random, SUN } from "../../core/tools";
import type { Ctx } from "../../core/types";
import type { Mat } from "./kit";

export const clock = { value: 0 };
const noise = () => {
  const N = 256, px = new Uint8Array(N * N * 4);
  const layer = (cells: number, seed: number) => {
    const r = random(seed), g = Float32Array.from({ length: cells * cells }, r), s = (t: number) => t * t * (3 - 2 * t);
    return (x: number, y: number) => {
      const u = (x / N) * cells, v = (y / N) * cells, i = Math.floor(u), j = Math.floor(v), a = s(u - i), b = s(v - j), at = (p: number, q: number) => g[(q % cells) * cells + (p % cells)];
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    };
  };
  const make = (base: number, seed: number) => { const l = [1, 2, 4, 8].map((k, i) => layer(Math.min(128, base * k), seed + i)); return (x: number, y: number) => (l[0](x, y) * 8 + l[1](x, y) * 4 + l[2](x, y) * 2 + l[3](x, y)) / 15; };
  const ch = [make(4, 1), make(16, 11), make(32, 21), make(8, 31)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let k = 0; k < 4; k++) px[(y * N + x) * 4 + k] = ch[k](x, y) * 255;
  const t = new T.DataTexture(px, N, N);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
};

const RECESS = /* glsl */ `
float insideAt(vec2 p, vec2 size, float kind, float rise) {
  vec2 q = vec2(abs(p.x), p.y) / (size.y / 1.2); q.y += .5; float v = q.y;
  float span = step(1e-6, v) * step(v, 1. - 1e-6), bar = abs(v - .6);
  float tall = max(max(max(span * step(q.x, .03 + .024 * smoothstep(.3, .0, v)), step(q.x, .14) * step(bar, .026)), max(step(q.x + abs(v), .08), step(q.x + abs(v - 1.), .055))), step(q.x + bar, .07));
  float thin = max(span * step(q.x, .036), step(q.x, .19) * step(bar, .034));
  float x = abs(2. * p.x / size.x), up = rise * size.y;
  float arch = step(x, 1.) * step(-.5 * size.y, p.y) * step(p.y, .5 * size.y - up * pow(max(x, 1e-6), up > size.x * .55 ? 1.5 : 2.4));
  return mix(arch, mix(tall, thin, step(4.5, kind)), step(3.5, kind));
}
bool inside(vec2 p, vec2 size, float kind, float rise) { return insideAt(p, size, kind, rise) > .5; }
vec2 slant() {
  vec3 px = dFdx(vPlace), py = dFdy(vPlace); vec2 ux = dFdx(vFace), uy = dFdy(vFace); float det = ux.x * uy.y - uy.x * ux.y; det = abs(det) < 1e-12 ? 1e-12 : det;
  vec3 N = normalize(cross(px, py)), T = (px * uy.y - py * ux.y) / det, B = (py * ux.x - px * uy.x) / det, V = normalize(vPlace - cameraPosition);
  float deep = max(abs(dot(V, N)), .22); return vec2(dot(V, T), dot(V, B)) / deep;
}`;
const HEAD_V = "varying vec3 vPlace; varying vec2 vFace;\n";
const HEAD_F = /* glsl */ `varying vec3 vPlace; varying vec2 vFace; uniform sampler2D uNoise;
float hash1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
#define outward() inverseTransformDirection(normalize(vNormal), viewMatrix)
`;
const SHADY = `{ vec3 sun = (viewMatrix * vec4(${SUN.toArray().map((v) => v.toFixed(5)).join(",")}, 0.)).xyz; if (dot(nonPerturbedNormal, sun) < 0.) normal = normalize(normal - sun * max(dot(normal, sun) + .002, 0.)); }`;
const s = (r: number, g: number, b: number) => { const c = new T.Color().setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace); return `vec3(${c.r.toFixed(4)},${c.g.toFixed(4)},${c.b.toFixed(4)})`; };

const WEATHER = (streak: number, dirt: number, run = 1.1) => /* glsl */ `
  { float h = vPlace.x * .83 + vPlace.z * 1.31; vec3 up = outward();
    vec4 big = texture2D(uNoise, vec2(h, vPlace.y) * .043), run = texture2D(uNoise, vec2(h * .0871 + .21, vPlace.y * .026 + .3)), fine = texture2D(uNoise, vec2(h, vPlace.y * 1.3) * .37);
    float l = dot(diffuseColor.rgb, vec3(.3, .59, .11)), wall = 1. - abs(up.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l) * 1.05 + .012, smoothstep(.45, .75, big.r) * .22);
    float sunny = smoothstep(.1, .8, dot(up, vec3(${SUN.x.toFixed(3)}, .1, ${SUN.z.toFixed(3)})));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l) * vec3(1.1, 1.06, 1.02) + .02, sunny * .2 * smoothstep(.35, .65, fine.a));
    diffuseColor.rgb *= 1. - ${streak.toFixed(2)} * smoothstep(.5, .74, run.g) * wall * smoothstep(.42, .66, big.a);
    diffuseColor.rgb *= 1. + .26 * (fine.b - .5) + .2 * (big.a - .5);
    float ledge = smoothstep(.5, .95, up.y);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l) * vec3(.56, .53, .46), ledge * ${dirt.toFixed(2)} * smoothstep(.3, .65, fine.g));
    float warp = texture2D(uNoise, vec2(h * .061, vPlace.y * .19)).r * .06, a = texture2D(uNoise, vec2(h * .193 + warp, vPlace.y * .031 + .6)).g, b = texture2D(uNoise, vec2(h * .1271 - warp, vPlace.y * .023 + .13)).b, patchy = smoothstep(.4, .62, texture2D(uNoise, vec2(h * .0437 + .37, vPlace.y * .021)).a);
    float soot = (1. - vColor.a) * (.3 + .35 * fine.g + ${run.toFixed(2)} * patchy * smoothstep(.46, .66, a * .55 + b * .45));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.2, .19, .19), clamp(soot, 0., .95)); }`;

export const materials = (ctx: Ctx) => {
  const map = noise();
  const patch = (m: T.MeshStandardMaterial, key: string, o: { attr?: boolean; head?: string; colour?: string; map?: string; normal?: string; rough?: string; glow?: string; vertex?: string }) => {
    m.onBeforeCompile = (x) => {
      x.uniforms.uNoise = { value: map }; x.uniforms.uTime = clock;
      const extra = o.attr ? "varying vec4 vExtra;\n" : "";
      x.vertexShader = HEAD_V + extra + (o.attr ? "attribute vec4 extra;\nuniform float uTime;\n" : "") + x.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n${o.attr ? "vExtra = extra;" : ""} vFace = uv; ${o.vertex ?? ""} vPlace = transformed;`);
      x.fragmentShader = HEAD_F + extra + (o.head ?? "") + x.fragmentShader;
      if (o.map) x.fragmentShader = x.fragmentShader.replace("#include <map_fragment>", o.map);
      if (o.colour) x.fragmentShader = x.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>\n${o.colour}`);
      if (o.normal) x.fragmentShader = x.fragmentShader.replace("#include <normal_fragment_maps>", o.normal);
      if (o.rough) x.fragmentShader = x.fragmentShader.replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>\n${o.rough}`);
      if (o.glow) x.fragmentShader = x.fragmentShader.replace("#include <emissivemap_fragment>", o.glow);
    };
    m.customProgramCacheKey = () => `castle-${key}`;
    return m;
  };

  const rock = ctx.tex("moat/rock_boulder_dry_normal.webp"), rockCol = ctx.tex("moat/rock_boulder_dry_color.webp", { srgb: true });
  const stone = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.93, normalMap: rock, map: rockCol }), "stone", {
    head: /* glsl */ `vec2 gTilt; vec2 gUv; vec2 gUw; float gFade; float gMask;
      const vec2 A = vec2(.9, .9); const vec2 B = vec2(.31, .31);\n`,
    map: /* glsl */ `{
      vec2 q = vFace + (texture2D(uNoise, vFace * .31).rg - .5) * .045 + (texture2D(uNoise, vFace * 1.9).ba - .5) * .012;
      float U = -log(max(.232 - .0085 * q.y, .04)) / .0085, V = U + .1 * sin(U * 2.4) + .03 * sin(U * 5.3 + 1.), row = floor(V), f = V - row, h = max(.232 - .0085 * q.y, .04) / (1. + .24 * cos(U * 2.4) + .16 * cos(U * 5.3 + 1.)), w = .37 * (.232 - .0085 * floor(q.y * 2.) * .5) / .232;
      float x = q.x / w + hash1(vec2(row, 3.)) * 50., i = floor(x);
      float e0 = i + (hash1(vec2(i, row)) - .5) * .8, e1 = i + 1. + (hash1(vec2(i + 1., row)) - .5) * .8;
      if (x < e0) { e1 = e0; i -= 1.; e0 = i + (hash1(vec2(i, row)) - .5) * .8; } else if (x > e1) { e0 = e1; i += 1.; e1 = i + 1. + (hash1(vec2(i + 1., row)) - .5) * .8; }
      float id = hash1(vec2(i + 7.3, row * 1.7)), id2 = hash1(vec2(i * 1.3, row + 91.)), id3 = hash1(vec2(i + 3.1, row * 2.3 + 17.));
      float dl = (x - e0) * w, dr = (e1 - x) * w, db = f * h, dt = (1. - f) * h;
      if (hash1(vec2(i + 9., row + 4.)) < .06) { float hi = step(.5, f), g = f - .5 * hi; db = g * h; dt = (.5 - g) * h; id = fract(id + hi * .41); id2 = fract(id2 + hi * .37); }
      float ex = min(dl, dr), ey = min(db, dt), r = h * .2, e = min(min(ex, ey), r - length(max(vec2(r) - vec2(ex, ey), 0.)));
      vec2 gx = dFdx(vFace), gy = dFdy(vFace); float px = max(length(gx), length(gy)), joint = .0055 + .003 * id3;
      vec4 grit = texture2D(uNoise, vFace * 2.3), pit = texture2D(uNoise, vFace * 7.7);
      gFade = smoothstep(.14, .6, px / h);
      gMask = mix(smoothstep(joint - px * .5, joint + .004 + px * .7, e + (grit.b - .5) * .006 + (pit.g - .5) * .005), .86, gFade);
      vec2 turn = id3 < .5 ? vec2(1., 1.) : vec2(-1., -1.);
      gUv = vFace * A + vec2(id * 7.31, id2 * 5.17); gUw = vFace * B * turn + vec2(id2 * 3.7, id * 9.1);
      float chip = dot(textureGrad(map, gUv, gx * A, gy * A).rgb, vec3(.3, .59, .11)), slab = dot(textureGrad(map, gUw, gx * B, gy * B).rgb, vec3(.3, .59, .11));
      vec2 lean = 1. - smoothstep(vec2(joint), vec2(joint + h * .24), vec2(ex, ey) + (grit.g - .5) * .018);
      gTilt = (vec2(dl < dr ? -lean.x : lean.x, db < dt ? -lean.y : lean.y) * .62 + (vec2(id, id2) - .5) * .34) * (1. - gFade);
      vec3 tone = id < .28 ? ${s(133, 132, 142)} : id < .46 ? ${s(112, 120, 142)} : id < .62 ? ${s(146, 126, 143)} : id < .76 ? ${s(164, 137, 143)} : id < .9 ? ${s(97, 103, 122)} : ${s(160, 155, 160)};
      tone = mix(vec3(dot(tone, vec3(.3, .59, .11))) * vec3(1.03, 1., .98), tone, .62) * (.86 + .26 * id2);
      tone = mix(tone, ${s(114, 125, 146)} * .95, gFade * .5);
      tone *= clamp(.42 + 1.15 * chip + 1.05 * slab, .5, 1.45) * vec3(.335, .4, .505);
      // Larkmere's own quarry: honey, straw and the odd rosy block
      float honey = step(abs(vColor.g - vColor.r * .78), .012 * vColor.r + .002) * step(abs(vColor.b - vColor.r * .5), .012 * vColor.r + .002);
      vec3 warm = id < .3 ? vec3(1., .96, .86) : id < .55 ? vec3(.88, .82, .7) : id < .75 ? vec3(1.06, 1.04, .98) : id < .9 ? vec3(1., .84, .74) : vec3(.74, .72, .7);
      // under the vault the lamps are orange, so the stone there is cut paler and cooler to come out grey-gold; at both mouths daylight takes over again
      float vault = smoothstep(-241.4, -243.6, vPlace.z) * smoothstep(-251.6, -249.2, vPlace.z) * step(abs(vPlace.x + .1), 2.4) * step(vPlace.y, 5.2) * (1. - .55 * smoothstep(.55, .7, vColor.r) * (1. - abs(outward().y)));
      warm *= mix(vec3(1.), vec3(1.18, 1.62, 2.5), max(vault, smoothstep(.62, .52, vColor.r))) * mix(vec3(1.), vec3(1.05, 1.5, 2.), vault);
      tone = mix(tone, warm * (.84 + .3 * id2) * clamp(.5 + .85 * chip + .75 * slab, .6, 1.35) * .52, honey);
      tone *= 1. - .3 * smoothstep(.56, .74, pit.b) * (1. - gFade);
      tone *= mix(1., (.76 + .24 * smoothstep(joint, joint + .04, e)) * (db < dt ? 1. - .24 * lean.y : 1. + .1 * lean.y), 1. - gFade);
      diffuseColor.rgb = mix(${s(128, 127, 132)} * vec3(.41, .43, .47) * (.72 + .5 * grit.g), tone, gMask); }`,
    colour: /* glsl */ `diffuseColor.rgb *= 1. + .16 * smoothstep(-.3, .2, outward().z);
${WEATHER(0.28, 0.6)}
      { float d = texture2D(uNoise, vec2(vPlace.x + vPlace.z, vPlace.y) * .21).g, near = vPlace.y + .9 - (d - .5) * 1.3;
        float moss = smoothstep(1.3, .1, near) * smoothstep(.42, .62, texture2D(uNoise, vec2(vPlace.x - vPlace.z, vPlace.y) * .9).b + (1. - gMask) * .25);
        diffuseColor.rgb = mix(diffuseColor.rgb, ${s(84, 92, 58)} * (.6 + d), moss * .62);
        diffuseColor.rgb *= mix(.42, 1., smoothstep(-.82, -.45, vPlace.y - (d - .5) * .25)); }`,
    normal: /* glsl */ `{ vec2 gx = dFdx(vFace), gy = dFdy(vFace); vec3 m = textureGrad(normalMap, gUv, gx * A, gy * A).xyz * 2. - 1., n = textureGrad(normalMap, gUw, gx * B, gy * B).xyz * 2. - 1.;
      m.xy = (m.xy * 1.25 + n.xy * 1.15) * gMask * (1. - .45 * gFade) + gTilt; m.z = 1.; normal = normalize(tbn * m); }
${SHADY}`,
  });

  const plaster = (k: string, srgb = false) => ctx.tex(`upper/tex/painted_plaster_wall_${k}.webp`, { srgb, metres: 2.3 });
  const mean = new T.Color().setRGB(171 / 255, 163 / 255, 160 / 255, T.SRGBColorSpace);
  const paint = patch(new T.MeshStandardMaterial({ vertexColors: true, map: plaster("color", true), normalMap: plaster("normal"), normalScale: new T.Vector2(0.55, 0.55), roughnessMap: plaster("arm"), aoMap: plaster("arm"), roughness: 0.92, color: new T.Color(1 / mean.r, 1 / mean.g, 1 / mean.b) }), "paint", {
    map: "#include <map_fragment>\n{ float l = dot(diffuseColor.rgb, vec3(.3333)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l), .7); }",
    colour: `{ float pink = smoothstep(1.25, 1.7, diffuseColor.r / max(diffuseColor.g, .001)), high = smoothstep(8., 15., vPlace.y); diffuseColor.rgb = mix(diffuseColor.rgb, ${s(222, 190, 194)}, pink * high * .45);
      diffuseColor.rgb *= mix(vec3(1.), mix(vec3(.82, .83, .84), vec3(.92, .72, .74), smoothstep(.1, -.6, outward().z)), pink); }\n${WEATHER(0.12, 0.6, 0.12)}`,
  });

  const cast = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, map: rockCol, normalMap: rock }), "cast", {
    head: "vec2 gUv;\n",
    map: `{ gUv = vFace * .74 + vec2(floor(vPlace.y * 1.7) * .31, 0.); float chip = dot(texture2D(map, gUv).rgb, vec3(.3, .59, .11)), slab = dot(texture2D(map, vFace * .27).rgb, vec3(.3, .59, .11));
      diffuseColor.rgb *= clamp(.5 + .95 * chip + .9 * slab, .55, 1.4) * .92; diffuseColor.rgb *= 1. - .22 * smoothstep(.55, .72, texture2D(uNoise, vFace * 5.3).b); }`,
    colour: `diffuseColor.rgb *= mix(vec3(1.), vec3(1., .97, .9), smoothstep(.1, -.6, outward().z));\n${WEATHER(0.26, 0.7)}`,
    normal: `{ vec3 m = texture2D(normalMap, gUv).xyz * 2. - 1., n = texture2D(normalMap, vFace * .27).xyz * 2. - 1.; normal = normalize(tbn * vec3(m.xy * .75 + n.xy * .5, 1.)); }\n${SHADY}`,
  });

  const slate = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, side: T.DoubleSide, normalMap: rock, normalScale: new T.Vector2(1, 1), envMapIntensity: 0.9 }), "slate", {
    attr: true, head: "vec2 gLean; float gFar; float gGloss; vec2 gAt;\n",
    map: /* glsl */ `{
      float z = min(vExtra.z, 63.9999), row = floor(vExtra.y + .5) + floor(z * .9999), f = z - floor(z * .9999), x = vExtra.x + .5 * mod(row, 2.), px = fwidth(vExtra.x);
      float i = floor(x), c = x - i, id = hash1(vec2(i, row)), id2 = hash1(vec2(i + 31., row * 1.3)); gFar = smoothstep(.25, .8, px);
      vec3 tone = id < .34 ? ${s(13, 37, 138)} : id < .56 ? ${s(9, 28, 118)} : id < .8 ? ${s(21, 50, 152)} : id < .93 ? ${s(38, 74, 172)} : ${s(12, 27, 98)};
      if (vExtra.w > .5 && vExtra.w < 2.5) tone = mix(tone, ${s(13, 36, 136)}, .6); tone *= .7 + .26 * id2; tone = mix(tone, ${s(18, 44, 142)} * .84, gFar * .65);
      if (vExtra.w > .5 && vExtra.w < 2.5) {
        float k = 2. * i - mod(row, 2.), a = mod(k + row, 12.), b = mod(k - row, 12.); bool on = a < 1.5, off = b < 1.5;
        if (on && off) tone = ${s(206, 178, 122)}; else if (on || off) tone = ${s(36, 76, 172)} * (.85 + .2 * id); else tone *= .66;
      }
      if (vExtra.w > 2.5 && vExtra.w < 3.5 && mod(row, 4.) < .5 && mod(i + (mod(row, 8.) < 3.5 ? 0. : 2.), 4.) < .5) { vec2 d = abs(vec2(c - .5, f - .45)); float star = max(step(d.x, .07) * step(d.y, .42), step(d.y, .1) * step(d.x, .36)); tone = mix(tone, ${s(222, 190, 126)}, star); }
      tone = mix(tone, tone * .5 + ${s(112, 140, 206)} * .5, smoothstep(13., 21., vPlace.y) * .85);
      if (vExtra.w > 5.5) {
        float age = texture2D(uNoise, vec2(vPlace.x + vPlace.z, vPlace.y) * .13).a;
        vec3 clay = id < .3 ? ${s(158, 66, 42)} : id < .55 ? ${s(140, 54, 36)} : id < .8 ? ${s(172, 78, 48)} : id < .93 ? ${s(186, 98, 62)} : ${s(112, 44, 34)};
        clay = mix(clay * (.82 + .3 * id2), ${s(156, 64, 42)}, gFar * .65);
        if (vExtra.w > 6.5 && vExtra.w < 7.5) {
          float k = 2. * i - mod(row, 2.), a = mod(k + row, 20.), b = mod(k - row, 20.); bool rim = a < 1.5 || b < 1.5, heart = abs(a - 10.) < 2.5 && abs(b - 10.) < 2.5;
          if (heart) clay = ${s(34, 104, 98)} * (.8 + .4 * id2); else if (rim) clay = ${s(226, 196, 138)} * (.82 + .3 * id2);
        }
        if (vExtra.w > 7.5) clay = mix(${s(74, 138, 120)}, ${s(112, 176, 152)}, age) * (.86 + .2 * id2);
        tone = clay;
      }
      float side = min(c, 1. - c), gap = smoothstep(.0, .045 + px, side), lap = smoothstep(1., .72, f);
      tone *= mix(mix(.3, 1., gap) * mix(.62, 1., lap) * (1. + .1 * smoothstep(.12, .0, f)), .84, gFar);
      gLean = (vec2(id, id2) - .5) * vec2(.16, .2) * (1. - gFar); gAt = vec2(id * 9.7, id2 * 4.3); gGloss = id2;
      diffuseColor.rgb = tone; }`,
    colour: /* glsl */ `{ float h = vPlace.x * .83 + vPlace.z * 1.31; vec4 big = texture2D(uNoise, vec2(h, vPlace.y) * .07), fine = texture2D(uNoise, vec2(h, vPlace.y) * .6), run = texture2D(uNoise, vec2(h * .7, vPlace.y * .05));
      float l = dot(diffuseColor.rgb, vec3(.3, .59, .11));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l) * vec3(1.05, 1.1, 1.12) + .012, .03 + .13 * smoothstep(.42, .7, big.a));
      diffuseColor.rgb = mix(diffuseColor.rgb, ${s(118, 116, 104)}, .14 * smoothstep(.6, .82, fine.g) * smoothstep(.45, .65, big.r));
      diffuseColor.rgb *= 1. - .3 * smoothstep(.52, .75, run.g); diffuseColor.rgb *= .85 + .3 * fine.b; }`,
    normal: "{ vec3 m = texture2D(normalMap, vFace * 1.1 + gAt).xyz * 2. - 1.; m.xy = m.xy * .3 * (1. - gFar) + gLean; normal = normalize(tbn * m); }",
    rough: "roughnessFactor = clamp(roughnessFactor + (gGloss - .6) * .34 + texture2D(uNoise, vFace * .8).g * .2 - .06, .16, .9); if (vExtra.w > 5.5) roughnessFactor = max(roughnessFactor, .74);",
  });

  const gold = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.26, metalness: 1, envMapIntensity: 1.5 }), "gold", {
    colour: "{ vec4 a = texture2D(uNoise, vec2(vPlace.x + vPlace.z, vPlace.y) * .7), b = texture2D(uNoise, vec2(vPlace.x + vPlace.z, vPlace.y) * 3.1); diffuseColor.rgb *= .84 + .32 * a.g; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .08, .045), .1 * smoothstep(.5, .8, b.b)); }",
    rough: "roughnessFactor += .3 * (texture2D(uNoise, vec2(vPlace.x + vPlace.z, vPlace.y) * 2.3).b - .4);",
  });

  const oak = new T.Color().setRGB(120 / 255, 92 / 255, 66 / 255, T.SRGBColorSpace);
  const wood = patch(new T.MeshStandardMaterial({ vertexColors: true, map: ctx.tex("green/tex/wood_table_001_color.webp", { srgb: true, metres: 1.1 }), roughness: 0.8, color: new T.Color(1 / oak.r, 1 / oak.g, 1 / oak.b) }), "wood", {
    colour: "{ vec4 a = texture2D(uNoise, vec2(vPlace.x + vPlace.z, vPlace.y * .3) * .9); diffuseColor.rgb *= .66 + .6 * a.b; float l = dot(diffuseColor.rgb, vec3(.333)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l) * vec3(1.12, 1.02, .9), .6 + .2 * a.r); diffuseColor.rgb *= mix(.4, 1., vColor.a); }",
  });

  const glass = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0, envMapIntensity: 1.5 }), "glass", {
    attr: true, head: `vec3 gGlow; float gLead; vec2 gPane; float gVoid;\n${RECESS}\n`,
    map: /* glsl */ `{ vec2 size = vExtra.zw, p = vFace; float kind = floor(vExtra.x + .02), rise = (vExtra.x - kind) / .9, seed = vExtra.y; gGlow = vec3(0.); gLead = 1.; gVoid = 0.; gPane = vec2(0.);
      if (kind == 2.) { float t = texture2D(uNoise, p * 3. + seed).g; diffuseColor.rgb = vec3(.5, .3, .12); gGlow = vec3(.72, .34, .11) * (.5 + .6 * t); }
      else {
        float edge = 0.;
        if (kind > 3.5 && !inside(p, size, kind, rise)) {
          float b = size.y * .016;
          if (inside(p + vec2(b, 0.), size, kind, rise)) edge = .62; else if (inside(p - vec2(b, 0.), size, kind, rise)) edge = 1.25; else if (inside(p - vec2(0., b), size, kind, rise)) edge = .5; else if (inside(p + vec2(0., b), size, kind, rise)) edge = 1.4; else discard;
        }
        float deep = kind > 3.5 ? min(.3, size.y * .3) : min(.2, size.x * .42), hit = -1.; vec2 way = slant() * deep;
        float near = 2.; for (int i = 1; i <= 10; i++) { float t = float(i) / 10.; near = min(near, mix(t, 2., insideAt(p + way * t, size, kind, rise))); } if (near < 1.5) hit = near;
        if (edge > 0.) { gLead = 0.; gVoid = 1.; diffuseColor.rgb = (kind > 4.5 ? ${s(150, 128, 128)} : ${s(128, 122, 128)}) * edge * .42; }
        else if (hit > 0.) { gLead = 0.; gVoid = 1.; float lip = 1. - hit; diffuseColor.rgb = (kind > 4.5 ? ${s(168, 134, 134)} : kind > 3.5 ? ${s(118, 114, 120)} : ${s(158, 142, 122)}) * (kind > 3.5 ? .03 + .24 * lip * lip : .08 + .4 * lip * lip) * (way.y < 0. && abs(way.y) > abs(way.x) ? 1.25 : .85); }
        else if (kind > 2.5) { diffuseColor.rgb = vec3(.004); gLead = 0.; gVoid = 1.; }
        else {
          p += way; float cell = min(kind == 1. ? .085 : .1, size.x * .3); vec2 d = vec2(p.x + p.y * .72, p.x - p.y * .72) / cell, g = kind == 1. ? vec2(p.x / .15, p.y / .13) : d, c = abs(fract(g) - .5), px = fwidth(vFace.x) / vec2(cell);
          gLead = smoothstep(.5, .43 - max(px.x, px.y) * .5, max(c.x, c.y)); gPane = floor(g) + seed * 13.; float id = hash1(gPane), id2 = hash1(floor(g) * 1.7 + seed);
          vec3 pane = mix(vec3(.006, .013, .02), vec3(.018, .034, .048), id);
          if (kind == 1.) { pane = id < .7 ? mix(vec3(.02, .09, .13), vec3(.05, .17, .22), id2) : id < .82 ? vec3(.17, .11, .03) : id < .9 ? vec3(.13, .03, .025) : vec3(.03, .035, .12); pane = mix(vec3(dot(pane, vec3(.33))) * vec3(.8, 1., 1.15), pane, .6) * .24; gGlow = pane * .1; }
          diffuseColor.rgb = mix(vec3(.012), pane, gLead); gGlow *= gLead; } } }`,
    normal: "{ vec3 j = vec3(hash1(gPane + 3.) - .5, hash1(gPane + 17.) - .5, hash1(gPane + 31.) - .5); normal = normalize(normal + (viewMatrix * vec4(j * .2 * gLead, 0.)).xyz); }",
    rough: "roughnessFactor = gVoid > .5 ? 1. : mix(.6, roughnessFactor, gLead);",
    glow: "totalEmissiveRadiance += gGlow;",
  });

  const cloth = patch(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.44, side: T.DoubleSide }), "cloth", {
    attr: true,
    vertex: "{ float t = extra.x, k = extra.y; if (extra.z > .5) transformed += vec3(.3, 0., 1.) * t * (sin(uTime * .9 + k) * .035 + sin(uTime * 2.1 + k * 2. + t * 3.) * .014); else transformed += vec3(.35, 0., 1.) * sin(t * 7. - uTime * 4.2 + k) * .1 * t; if (extra.z < .5) transformed.y += sin(t * 5. - uTime * 3.1 + k * 1.7) * .05 * t - t * t * .1; }",
    colour: "{ vec4 a = texture2D(uNoise, vFace * 1.3); diffuseColor.rgb *= .8 + .35 * a.g; }",
  });
  return { stone, cast, paint, slate, gold, wood, glass, cloth } as Record<Mat, T.MeshStandardMaterial>;
};
