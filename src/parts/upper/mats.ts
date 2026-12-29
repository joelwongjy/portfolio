import * as T from "three";

import { random } from "../../core/tools";
import type { Ctx } from "../../core/types";
import type { Mat } from "./kit";
import { SPAN } from "../shops/mats";

export const clock = { value: 0 };
const NOISE = 256;
const noise = () => {
  const px = new Uint8Array(NOISE * NOISE * 4);
  const layer = (cells: number, seed: number) => {
    const r = random(seed), g = Float32Array.from({ length: cells * cells }, r), s = (t: number) => t * t * (3 - 2 * t);
    return (x: number, y: number) => {
      const u = (x / NOISE) * cells, v = (y / NOISE) * cells, i = Math.floor(u), j = Math.floor(v), a = s(u - i), b = s(v - j), at = (p: number, q: number) => g[(q % cells) * cells + (p % cells)];
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    };
  };
  const make = (base: number, seed: number) => { const l = [1, 2, 4, 8].map((k, i) => layer(Math.min(128, base * k), seed + i)); return (x: number, y: number) => (l[0](x, y) * 8 + l[1](x, y) * 4 + l[2](x, y) * 2 + l[3](x, y)) / 15; };
  const ch = [make(4, 1), make(16, 11), make(32, 21), make(8, 31)];
  for (let y = 0; y < NOISE; y++) for (let x = 0; x < NOISE; x++) for (let k = 0; k < 4; k++) px[(y * NOISE + x) * 4 + k] = ch[k](x, y) * 255;
  const t = new T.DataTexture(px, NOISE, NOISE);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
};

const grimeMap = () => {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 768;
  const g = c.getContext("2d")!, r = random(5), H = 256;
  g.globalCompositeOperation = "source-over";
  const fade = (y: number, k: number) => { const l = g.createLinearGradient(0, y, 0, y + H); l.addColorStop(0, `rgba(38,32,25,${k})`); l.addColorStop(0.12, `rgba(40,34,27,${k * 0.6})`); l.addColorStop(0.45, `rgba(48,41,32,${k * 0.2})`); l.addColorStop(0.9, "rgba(48,41,32,0)"); return l; };
  g.fillStyle = fade(512, 0.62); g.fillRect(0, 512, 1024, H);
  const drip = (y: number, n: number, long: number, k: number) => { for (let i = 0; i < n; i++) { const x = r() * 1024, w = 1.5 + r() * r() * 13, h = (0.2 + r() * 0.8) * long * H, a = (0.05 + r() * 0.24) * k; for (const o of [0, 1024, -1024]) { const l = g.createLinearGradient(0, y, 0, y + h); l.addColorStop(0, `rgba(36,30,23,${a})`); l.addColorStop(0.5, `rgba(44,37,28,${a * 0.6})`); l.addColorStop(1, "rgba(48,41,32,0)"); g.fillStyle = l; g.beginPath(); g.moveTo(x + o - w / 2, y); g.lineTo(x + o + w / 2, y); g.lineTo(x + o + w * 0.22, y + h); g.lineTo(x + o - w * 0.22, y + h); g.fill(); } } };
  drip(512, 210, 0.95, 0.9);
  drip(256, 330, 0.98, 1.35);
  g.fillStyle = fade(256, 0.26); g.fillRect(0, 256, 1024, H);
  for (let i = 0; i < 500; i++) { const x = r() * 1024, y = H - r() * r() * H * 0.9, s = 6 + r() * 34, l = g.createRadialGradient(x, y, 0, x, y, s); l.addColorStop(0, "rgba(46,42,30,0.11)"); l.addColorStop(1, "rgba(46,42,30,0)"); g.fillStyle = l; g.fillRect(x - s, Math.max(0, y - s), s * 2, Math.min(H - Math.max(0, y - s), s * 2)); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.RepeatWrapping; t.anisotropy = 4;
  return t;
};

// The upper street's own pair of reflections: the lower one belongs to the shops.
export const NEAR = { south: -48, north: -104, top: SPAN.top };
export const seen = { uEast: { value: null as T.Texture | null }, uWest: { value: null as T.Texture | null }, uSeen: { value: 0 } };
const WORLD = "varying vec3 vPlace;\n";
export const materials = (ctx: Ctx, printed: T.Texture) => {
  const blank = new T.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true; seen.uEast.value ??= blank; seen.uWest.value ??= blank;
  const map = noise();
  const tex = (id: string, metres: number, k: string, srgb = false) => ctx.tex(`upper/tex/${id}_${k}.webp`, { srgb, metres });
  const old = (m: T.MeshStandardMaterial, wear: number, grey: number, extra = "") => {
    m.onBeforeCompile = (s) => {
      s.uniforms.uNoise = { value: map };
      s.vertexShader = WORLD + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlace = transformed;");
      s.fragmentShader = `${WORLD}uniform sampler2D uNoise;\n` + s.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
        ${grey ? `{ float l = dot(diffuseColor.rgb, vec3(.3333)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l), ${grey.toFixed(2)}); }` : ""}`).replace("#include <color_fragment>", `#include <color_fragment>
        { float h = vPlace.x * .83 + vPlace.z * 1.31;
          vec4 big = texture2D(uNoise, vec2(h, vPlace.y) * .043);
          vec4 run = texture2D(uNoise, vec2(h * .31, vPlace.y * .021 + .3));
          vec4 small = texture2D(uNoise, vec2(h, vPlace.y * 1.3) * .37);
          vec3 up = inverseTransformDirection(normalize(vNormal), viewMatrix);
          float l = dot(diffuseColor.rgb, vec3(.3, .59, .11));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l) * 1.04 + .015, smoothstep(.42, .72, big.r) * ${(0.42 * wear).toFixed(3)});
          diffuseColor.rgb *= 1. - ${(0.34 * wear).toFixed(3)} * smoothstep(.5, .78, run.g) * (1. - abs(up.y));
          diffuseColor.rgb *= 1. + ${(0.3 * wear).toFixed(3)} * (small.b - .5) + ${(0.22 * wear).toFixed(3)} * (big.a - .5);
          float ledge = smoothstep(.35, .95, up.y);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l) * vec3(.62, .58, .5), ledge * ${(0.7 * Math.min(1, wear)).toFixed(3)} * (.5 + small.g));
          ${extra} }`);
    };
    m.customProgramCacheKey = () => `upper-${wear}-${grey}-${extra.length}`;
    return m;
  };
  const scan = (id: string, metres: number, mean: [number, number, number], o: T.MeshStandardMaterialParameters & { bump?: number }) => {
    const { bump = 1, ...rest } = o, arm = tex(id, metres, "arm"), c = new T.Color().setRGB(mean[0] / 255, mean[1] / 255, mean[2] / 255, T.SRGBColorSpace);
    return new T.MeshStandardMaterial({ map: tex(id, metres, "color", true), normalMap: tex(id, metres, "normal"), normalScale: new T.Vector2(bump, bump), roughnessMap: arm, aoMap: arm, color: new T.Color(1 / c.r, 1 / c.g, 1 / c.b), vertexColors: true, ...rest });
  };
  const glass = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, ior: 1.62, envMapIntensity: 1.25 });
  const [front, back] = ["front", "back"].map((f) => ctx.tex(`upper/${f}${ctx.low ? "-s" : ""}.webp`, { srgb: true, clamp: true }));
  glass.onBeforeCompile = (s) => {
    s.uniforms.uNoise = { value: map }; s.uniforms.uFront = { value: front }; s.uniforms.uBack = { value: back }; Object.assign(s.uniforms, { uEast: seen.uEast, uWest: seen.uWest, uSeen: seen.uSeen });
    s.vertexShader = `${WORLD}attribute vec4 extra; varying vec4 vPane; varying vec2 vAt; varying float vOdd;\n` + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvPlace = transformed; vPane = extra; vAt = uv; vOdd = fract(dot(normal, vec3(91.7, 57.3, 73.1)));");
    s.fragmentShader = `${WORLD}varying vec4 vPane; varying vec2 vAt; varying float vOdd; uniform sampler2D uNoise; uniform sampler2D uFront, uBack, uEast, uWest; uniform float uSeen; vec3 glow = vec3(0.);\n` + s.fragmentShader
      .replace("#include <map_fragment>", `
        { vec3 n = normalize(vNormal), v = normalize(vViewPosition), upv = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz);
          vec3 t = normalize(cross(upv, n)), b = cross(n, t);
          vec3 d = vec3(dot(-v, t), dot(-v, b), -max(.12, dot(v, n)));
          vec2 size = vPane.zw, p = vAt * size, slope = d.xy / -d.z;
          float seed = vPane.x, kind = floor(vPane.y + .5), r1 = fract(seed * 17.31), r2 = fract(seed * 71.7), r3 = fract(seed * 191.3);
          float depth = 2.4;
          vec2 room = p + slope * depth;
          float ceil_ = size.y + .35, hitTop = room.y > ceil_ ? (ceil_ - p.y) / max(.001, slope.y) / depth : 1.;
          vec3 wall = mix(vec3(.02, .016, .012), vec3(.016, .02, .018), r1) * (.6 + .5 * texture2D(uNoise, room * .13 + seed).g);
          vec3 col = room.y > ceil_ ? vec3(.05, .044, .036) * (1.15 - hitTop) + .006 : wall;
          vec2 q = p + slope * .07; vec2 c = q / size;
          float fold = sin(q.x * (52. + 18. * r2) + 3.5 * texture2D(uNoise, vec2(q.x * .8 + seed, q.y * .12)).r * 6.);
          vec3 cream = mix(vec3(.4, .375, .32), vec3(.5, .49, .455), r3);
          float cover = 0.; vec3 cloth = vec3(0.);
          float e = abs(c.x - .5) * 2.;
          if (kind == 1. || kind == 6.) { cover = .8 + .14 * fold; cloth = cream * (.5 + .17 * fold) * (.75 + .5 * texture2D(uNoise, q * 5.5).b); float hem = smoothstep(.0, .02, c.y - .02); cover *= hem; }
          if (kind == 2.) { float tie = .30, y = c.y, g = y > tie ? mix(.72, .06, pow((y - tie) / (1. - tie), .62)) : mix(.6, .72, y / tie); cover = smoothstep(g - .015, g + .015, e) * .97; cloth = cream * (.42 + .2 * fold) * (.7 + .35 * smoothstep(g, 1., e)); cloth *= 1. - .35 * exp(-pow((y - tie) * 30., 2.)); float net = step(.35, r1) * (1. - cover) * .4; cloth = mix(cream * .55, cloth, cover / max(.001, cover + net)); cover += net; }
          if (kind == 3.) { float drop = 1. - (.28 + .42 * r1); cover = step(drop, c.y); vec3 buff = r2 < .5 ? vec3(.34, .29, .2) : r2 < .8 ? vec3(.4, .38, .32) : vec3(.09, .14, .1); cloth = buff * (.72 + .3 * smoothstep(drop, 1., c.y) + .05 * fold) * (1. - .45 * step(c.y, drop + .03)); if (r3 > .4) { float g2 = .68, cv = smoothstep(g2, g2 + .03, e) * (1. - cover); cloth = mix(cloth, cream * (.42 + .2 * fold), cv); cover = max(cover, cv); } }
          if (kind == 4.) { float g = mix(.62, .5, c.y); cover = smoothstep(g, g + .03, e) * .95; cloth = cream * vec3(.6, .5, .36) * (.75 + .3 * fold); vec2 l = (p + slope * .55) - vec2(size.x * (.42 + .16 * r1), size.y * .42); float shade = smoothstep(.17, .13, abs(l.x) + max(0., l.y) * .55) * step(-.02, l.y) * step(l.y, .2); col += vec3(.2, .115, .045) * exp(-dot(room - size * .5, room - size * .5) * .35) ; glow = (vec3(1.1, .62, .26) * shade + vec3(.14, .075, .03) * exp(-dot(l, l) * 5.) + col * .7) * (1. - cover) + cloth * cover * vec3(.24, .14, .05); }
          if (kind >= 10.) {
            // the dressed window, then the pendant lamps, then the shelves on the far wall: three depths, so they slide past one another as you ride by
            float cell = kind - 10., aside = (r2 * 2. - 1.) * max(0., 2.5 - size.x) * .5, flip = r3 > .5 ? -1. : 1., up = size.y < 1.5 ? .34 : .07;
            vec2 tile = vec2(mod(cell, 4.), floor(cell / 4.));
            vec2 at = vec2(((p.x - size.x * .5 + slope.x * .34 + aside) * flip) / 2.75 + .5, (p.y + slope.y * .34 + up) / 1.89), dx = dFdx(at) * vec2(.25, .125), dy = dFdy(at) * vec2(.25, .125);
            vec2 far = vec2(((p.x - size.x * .5 + slope.x * 1.45 + aside) * flip) / 2.75 + .5, (p.y + slope.y * 1.45 + up) / 1.89), fx = dFdx(far) * vec2(.25, .125), fy = dFdy(far) * vec2(.25, .125);
            float trim = smoothstep(1.0, .985, at.y) * smoothstep(-.12, 0., at.x) * smoothstep(1.12, 1., at.x);
            at = clamp(vec2(1. - abs(1. - abs(at.x)), at.y), vec2(.004, .006), vec2(.996, .994));
            vec2 in_ = clamp(vec2(1. - abs(mod(far.x + 0., 2.) - 1.), far.y), vec2(.005, .008), vec2(.995, .99));
            vec4 front = textureGrad(uFront, vec2((tile.x + at.x) * .25, 1. - (tile.y + 1. - at.y) * .125), dx, dy) * trim;
            vec3 shown = textureGrad(uBack, vec2((tile.x + in_.x) * .25, 1. - (tile.y + 1. - in_.y) * .125), fx, fy).rgb * vec3(1., .93, .84) * (.6 - .3 * smoothstep(.35, -.05, far.y));
            shown = mix(shown, vec3(.2, .17, .13), smoothstep(.985, 1.02, far.y));
            vec2 lamp = vec2(mod(p.x - size.x * .5 + slope.x * .85 + r1, 1.3) - .65, p.y + slope.y * .85 + up - 1.6), one = vec2(fwidth(p.x + slope.x * .85), fwidth(lamp.y)) + 1e-4;
            float ball = smoothstep(.066 + one.y, .066 - one.y, length(lamp)), cord = step(0., lamp.y) * clamp((.004 + one.x - abs(lamp.x)) / one.x, 0., 1.) * min(1., .006 / one.x);
            shown = mix(shown, vec3(.03, .026, .02), cord) + vec3(.5, .33, .17) * exp(-dot(lamp, lamp) * 26.) * .55;
            shown = mix(shown, vec3(2.1, 1.65, 1.05) * (.8 + .25 * lamp.y / .066), ball);
            shown = shown * (1. - front.a) + front.rgb;
            col = shown * .16; glow = shown * vec3(.72, .71, .69) * mix(.78, 1., r1) * (1. - .62 * streetHour.w); }
          if (kind == 6. || kind == 7.) {
            vec2 s = (vAt - vec2(.5, .0)) * size; float a = atan(s.y, s.x) / 3.14159 * (kind == 7. ? 11. : 9.), rr = length(s) / max(size.x * .5, .01), k = floor(a) + floor(rr * 3.) * 7., h = fract(sin(k * 12.9 + seed * 5.) * 4375.5);
            vec3 st = h < .3 ? vec3(.44, .31, .14) : h < .55 ? vec3(.15, .24, .18) : h < .8 ? vec3(.46, .42, .32) : vec3(.33, .12, .09);
            float lead = smoothstep(.03, .06, min(fract(a), 1. - fract(a)) * rr) * smoothstep(.02, .05, min(fract(rr * 3.), 1. - fract(rr * 3.)));
            if (kind == 6. && size.x > size.y * 1.6) { vec2 pr = fract(vAt * size / .115); lead = smoothstep(.0, .1, min(min(pr.x, 1. - pr.x), min(pr.y, 1. - pr.y))); float rib = .8 + .3 * fract(pr.y * 3.); st = mix(vec3(.38, .4, .36), vec3(.3, .3, .24), r2) * rib * (.85 + .3 * fract(sin(dot(floor(vAt * size / .115), vec2(7.1, 3.3))) * 437.5)); }
            st *= .75 + .5 * texture2D(uNoise, vAt * size * 1.7 + seed).b;
            cover = 1.; cloth = st * (.25 + .75 * lead); glow = st * lead * vec3(.16, .13, .09); }
          col = mix(col, cloth, clamp(cover, 0., 1.));
          if (streetHour.w > 0. && kind < 5. && kind != 4. && r2 > .28) glow += streetHour.w * vec3(1., .62, .29) * mix(vec3(.028) + .05 * smoothstep(size.y, -.2, abs(room.y - size.y)) , cloth * (.17 + .2 * r3) * (.65 + .5 * smoothstep(1.1, .1, length(c - vec2(.5, .62)))), clamp(cover, 0., 1.));
          float dust = texture2D(uNoise, p * .9 + seed).b;
          col = mix(col, vec3(.3, .28, .25), .008 + .025 * smoothstep(.5, .8, dust) + .06 * smoothstep(.1, .0, vAt.y));
          diffuseColor.rgb = col; }`)
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += glow;")
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
        { vec3 rw = inverseTransformDirection(reflect(-geometryViewDir, geometryNormal), viewMatrix);
          float rise = rw.y / max(.02, length(rw.xz)), a = atan(rw.z, rw.x);
          float roofs = (8.6 + 2.6 * texture2D(uNoise, vec2(a * .9 + vPlace.z * .03, .37)).g - vPlace.y) / 15.5;
          float sky = smoothstep(roofs - .02, roofs + .02, rise);
          vec3 front = vec3(.5, .42, .33) * (.35 + .55 * texture2D(uNoise, vec2(a * 1.7 + vPlace.z * .06, rise * .7)).b);
          radiance *= mix(front, vec3(1.), sky) * mix(.4, 1.45, vOdd);
          // the street itself, from the two long pictures of it that mirror.ts takes
          rw += (vec3(texture2D(uNoise, vPlace.zy * .21 + vOdd).r, texture2D(uNoise, vPlace.zy * .27 + .4).r, texture2D(uNoise, vPlace.zy * .19 + .7).r) - .5) * .035;
          float side = rw.x > 0. ? 7.9 : -7.7, far = (side - vPlace.x) / (abs(rw.x) < 1e-3 ? 1e-3 : rw.x); vec3 hit = vPlace + rw * far;
          if (uSeen > 0. && abs(vPlace.x) < 9.5 && far > 1. && far < 60. && hit.y > 0. && hit.y < ${SPAN.top.toFixed(1)}) {
            float z = (hit.z - ${NEAR.north.toFixed(1)}) / ${(NEAR.south - NEAR.north).toFixed(1)}; vec2 uv = vec2(rw.x > 0. ? z : 1. - z, hit.y / ${SPAN.top.toFixed(1)});
            vec4 c = rw.x > 0. ? texture2D(uEast, uv) : texture2D(uWest, uv);
            radiance = mix(radiance, min(c.rgb, vec3(2.2)) * 3., c.a * smoothstep(0., .03, z) * smoothstep(1., .97, z)); } }
        #endif`);
  };
  const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide });
  cloth.onBeforeCompile = (s) => {
    s.uniforms.uTime = clock; s.uniforms.uNoise = { value: map };
    s.vertexShader = `${WORLD}attribute vec4 extra; uniform float uTime;\n` + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      transformed += objectNormal * extra.y * .022 * (sin(uTime * 1.15 + extra.x) + .5 * sin(uTime * 2.3 + extra.x * 1.7));
      transformed += vec3(.35, -.25, 1.) * extra.z * .1 * sin(extra.x - uTime * 3.1);
      vPlace = transformed;`);
    s.fragmentShader = `${WORLD}uniform sampler2D uNoise;\n` + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      { vec4 a = texture2D(uNoise, vec2(vPlace.x + vPlace.z, vPlace.y) * .8), b = texture2D(uNoise, vec2(vPlace.x + vPlace.z, vPlace.y) * 6.); diffuseColor.rgb *= .84 + .2 * a.g + .12 * (b.b - .5); float l = dot(diffuseColor.rgb, vec3(.333)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(l * 1.1 + .015), .1 + .14 * a.r); }`);
  };
  const M: Record<Mat, T.Material> = {
    clap: old(scan("WoodSiding009", 1, [202, 193, 157], { bump: 0.55, roughness: 0.95 }), 0.4, 0.85),
    brick: old(scan("red_brick_03", 0.92, [106, 83, 75], { bump: 0.9 }), 0.7, 0.22),
    paint: old(scan("painted_plaster_wall", 2.3, [171, 163, 160], { bump: 0.3, roughness: 0.85 }), 0.32, 0.7),
    slate: old(scan("roof_slates_03", 1, [113, 110, 104], { bump: 0.35, roughness: 1.2, envMapIntensity: 0.7 }), 0.8, 0.5),
    roof: old(scan("roof_slates_03", 2.7, [113, 110, 104], { bump: 0.7, roughness: 1.6, envMapIntensity: 0.6 }), 0.9, 0.3),
    stone: old(scan("white_sandstone_bricks_03", 1.9, [177, 159, 132], { bump: 0.55 }), 0.45, 0.4),
    iron: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.3 }),
    gold: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.34, metalness: 0.9 }),
    glass,
    grime: new T.MeshStandardMaterial({ map: grimeMap(), vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    print: new T.MeshStandardMaterial({ map: printed, emissive: "#ffffff", emissiveMap: printed, emissiveIntensity: 0.26, vertexColors: true, transparent: true, depthWrite: false, roughness: 0.45, metalness: 0.1, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    cloth,
  };
  return M;
};
