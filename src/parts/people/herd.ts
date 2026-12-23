import { CARRY, motion } from "../../core/motion";
import * as T from "three";

import { BONES } from "./rig";
import type { Mesh } from "./rig";
import type { Ctx } from "../../core/types";

export const TEXELS = 11;
export type Range = { start: number; count: number };
export type Item = { person: number; row: number; lods: Range[] };

const COMMON = /* glsl */ `
uniform highp sampler2D uPose;
uniform highp sampler2D uWho;
attribute vec4 nt, bone, load, extra;
varying vec3 vRest;
varying vec2 vAt;
varying vec4 vExtra;
flat varying int vId;
flat varying int vTag;
flat varying float vFade;
vec3 gPos, gNor;
uniform highp sampler2D uPast; uniform mat4 uSeen; varying vec4 vNow, vWas;
void posed(int id) {
  vec4 a = texelFetch(uWho, ivec2(0, id), 0);
  vec4 fit = texelFetch(uWho, ivec2(5, id), 0);
  vec4 cut = texelFetch(uWho, ivec2(6, id), 0);
  vec4 crown = texelFetch(uWho, ivec2(8, id), 0);
  vec3 p = position * 2.2;
  vec3 n = nt.xyz;
  int tag = int(nt.w * 127. + .5);
  vRest = p;
  vFade = fract(a.x) * 2.;
  if (tag == 1) {
    vec4 face = texelFetch(uWho, ivec2(9, id), 0);
    vec3 e = p - vec3(0., face.x, face.y);
    float front = smoothstep(-.09, -.01, e.z);
    vec4 r = fract(face.z * vec4(7.13, 13.7, 23.1, 37.9)) - .5;
    float low = smoothstep(-.02, -.1, e.y) * smoothstep(-.19, -.12, e.y);
    p.x *= 1. + front * (r.x * .13 * low + r.y * .06);
    p.y += front * low * r.z * .012 + front * r.w * .05 * e.x;
    p.z += front * smoothstep(.03, .0, abs(e.x)) * smoothstep(.055, .0, abs(e.y + .04)) * r.y * .011 + front * low * r.w * .008;
    float mouth = front * smoothstep(.026, .0, abs(e.y + .069)) * smoothstep(.007, .026, abs(e.x)) * smoothstep(.055, .03, abs(e.x));
    float yell = clamp(face.w - 2., 0., 1.), grin = min(face.w, 1.1) * (1. - yell * .5);
    p.y += mouth * grin * .0075;
    p.z -= mouth * grin * .003;
    p.y -= front * yell * .013 * smoothstep(-.066, -.088, e.y) * smoothstep(-.2, -.13, e.y);
  }
  if (tag == 4) p = p * fit.w + fit.xyz;
  else {
    if (a.z > 0. && tag == 0) p += n * a.z * extra.x * (n.z > 0. && extra.y == 0. ? 1.35 : .8);
    float leg = smoothstep(cut.x - .01, cut.x + .05, extra.y) * step(cut.x, .98);
    float arm = smoothstep(cut.y - .01, cut.y + .05, extra.z) * step(cut.y, .98);
    if (tag == 0) p -= n * extra.w * .08 * max(leg, arm);
    if (crown.w > 0. && tag > 0 && tag < 3) {
      vec3 r = vec3(.088, .092, .112) * crown.w;
      vec3 o = vec3(0., crown.yz);
      vec3 q = (p - o) / r;
      float l = length(q);
      float over = smoothstep(-.35, .15, q.y);
      if (l > .96) p = mix(p, o + q / l * r * .96, over);
    }
  }
  if (tag == 2) { vec4 face = texelFetch(uWho, ivec2(9, id), 0); vec3 o = p - vec3(0., face.x + .01, face.y - .095); n = normalize(n * .35 + normalize(o + vec3(0., .02, 0.)) * .8); }
  if (tag == 4 && extra.x > 0.) p += n * (a.z * extra.x * (n.z > 0. ? 1.35 : .8) + max(0., a.z) * .62 + .008);
  vec4 r0 = vec4(0.), r1 = vec4(0.), r2 = vec4(0.);
  int row = int(a.x);
  for (int i = 0; i < 4; i++) {
    float w = load[i];
    if (w < .003) continue;
    int x = int(bone[i]) * 3;
    r0 += texelFetch(uPose, ivec2(x, row), 0) * w;
    r1 += texelFetch(uPose, ivec2(x + 1, row), 0) * w;
    r2 += texelFetch(uPose, ivec2(x + 2, row), 0) * w;
  }
  vec4 v = vec4(p, 1.);
  gPos = vec3(dot(r0, v), dot(r1, v), dot(r2, v));
  vec4 o0 = vec4(0.), o1 = vec4(0.), o2 = vec4(0.);
  for (int i = 0; i < 4; i++) {
    float w = load[i];
    if (w < .003) continue;
    int x = int(bone[i]) * 3;
    o0 += texelFetch(uPast, ivec2(x, row), 0) * w;
    o1 += texelFetch(uPast, ivec2(x + 1, row), 0) * w;
    o2 += texelFetch(uPast, ivec2(x + 2, row), 0) * w;
  }
  vNow = uSeen * modelMatrix * vec4(gPos, 1.);
  vWas = uSeen * modelMatrix * vec4(dot(o0, v), dot(o1, v), dot(o2, v), 1.);
  gNor = normalize(vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)));
  vAt = uv;
  vExtra = extra;
  vId = id;
  vTag = tag;
}
`;
const BATCH = /* glsl */ `
mat4 batchingMatrix = mat4(1.);
posed(int(getIndirectIndex(gl_DrawID)));
`;
const PAINT = /* glsl */ `
uniform highp sampler2D uWho;
uniform highp sampler2DArray uAtlas, uMask, uFine, uFold; uniform float uSharp, uFlick;
varying vec3 vRest;
varying vec2 vAt;
varying vec4 vExtra;
flat varying int vId;
flat varying int vTag;
flat varying float vFade;
varying vec4 vNow, vWas; uniform vec2 uWide; uniform float uCarry;
${CARRY}
float gRough = .88, gBump = 1.;
vec4 who(int i) { return texelFetch(uWho, ivec2(i, vId), 0); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float blot(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
vec3 cloth(vec3 tint, float kind, float seed) {
  float a = vExtra.z > 0. ? vExtra.z * .55 + 3. : vRest.y;
  float b = vRest.x;
  float w = fwidth(a) * 1.5;
  if (kind == 1.) { float s = abs(fract(a * 14. + seed) - .5); return mix(tint, vec3(.62, .6, .55), smoothstep(.25 - w * 7., .25 + w * 7., s)); }
  if (kind == 2.) { float s = abs(fract(a * 32. + seed) - .5); return mix(tint, tint * .32 + .02, smoothstep(.33 - w * 16., .33 + w * 16., s) * .85); }
  if (kind == 3.) { vec2 g = abs(fract(vec2(a, b + vRest.z * .6) * 17. + seed) - .5); float wx = fwidth(b + vRest.z * .6) * 17.; float s = smoothstep(.28 - w * 9., .28 + w * 9., g.x) + smoothstep(.28 - wx, .28 + wx, g.y); return mix(tint, vec3(.5, .48, .43), s * .38); }
  if (kind == 4.) { vec2 q = vec2(a, b + vRest.z) * 24.; vec2 i = floor(q); float o = hash(i + seed) * 6.283; vec2 f = fract(q) - .5 - .16 * vec2(sin(o * 3.), cos(o * 5.)); f = mat2(cos(o), sin(o), -sin(o), cos(o)) * f; float e = fwidth(q.x) + .03; float s = smoothstep(.3 + e, .3 - e, length(f * vec2(1., 2.7))) * step(.03, abs(f.y) + e * .5); return mix(tint, mix(vec3(.58, .54, .47), tint * .25, step(.55, hash(i + 7.))), s * .75); }
  if (kind >= 5. && vTag == 0 && vExtra.z < .02) {
    vec2 q = vec2(b, vRest.y - who(7).w) * 9.;
    float s = 0.;
    float f = fwidth(q.y) + .02;
    if (kind == 5.) { float r = length(q); s = smoothstep(.62 + f, .62 - f, r) * (.4 + .6 * step(.3, fract(q.y * 3.6 + .2))) * step(-.55, q.y); }
    if (kind == 6.) { s = smoothstep(.75 + f, .75 - f, abs(q.x)) * smoothstep(.1 + f, .1 - f, abs(fract(q.y * 2.4) - .5) - .12) * smoothstep(.5 + f, .5 - f, abs(q.y)); s *= step(.18, hash(floor(vec2(q.x * 7., q.y * 2.4)))); }
    if (kind == 7.) { float m = min(abs(q.x + .25) * .9, abs(q.x - .3) * .8 + .16); s = smoothstep(f, -f, q.y + m - .42) * step(-.35, q.y); s = max(s, smoothstep(.13 + f, .13 - f, length(q - vec2(.5, .5)))); }
    if (kind == 8.) s = smoothstep(.06 + f, .06 - f, abs(length(q) - .55)) + smoothstep(.05 + f, .05 - f, abs(q.y - q.x * .3)) * step(length(q), .55);
    float front = step(.0, vRest.z + .02);
    vec3 ink = dot(tint, vec3(.33)) > .2 ? tint * .22 : mix(vec3(.62, .58, .5), vec3(.55, .32, .2), step(.5, fract(seed * 7.)));
    return mix(tint, ink, clamp(s, 0., 1.) * front * .82 * (.8 + .2 * blot(vRest.xy * 260.)));
  }
  return tint;
}
vec3 thing(int i) {
  if (i == 0) return who(1).rgb;
  if (i == 1) return who(2).rgb;
  if (i == 2) return who(3).rgb;
  if (i == 3) return vec3(.018, .018, .02);
  if (i == 4) return vec3(.3, .31, .32);
  if (i == 5) return vec3(.62, .61, .58);
  if (i == 6) return vec3(.42, .24, .16);
  if (i == 7) return vec3(.008, .009, .012);
  if (i == 8) return vec3(.5, .37, .2);
  if (i == 9) return vec3(.13, .07, .04);
  return vec3(.6, .43, .2);
}
vec3 tame(vec3 c, float s) { float l = dot(c, vec3(.2126, .7152, .0722)); return mix(vec3(l), c, s) * .93 + .008; }
float gSkin = 0., gBare = 0.;
vec3 worn(vec3 c, float seed) {
  vec2 q = vec2(vRest.x + vRest.z * .7, vRest.y);
  float a = blot(q * 9. + seed * 31.) * .6 + blot(q * 23. + seed * 17.) * .4;
  float crease = 1. - abs(blot(vec2(q.x * 7., q.y * 26.) + seed * 9.) * 2. - 1.);
  return c * (.86 + .24 * a) * (1. - .13 * crease * crease) + vec3(.012, .01, .007) * a;
}
vec4 paint() {
  if (vFade < .995 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) >= vFade) discard;
  vec4 a = who(0);
  vec3 at = vec3(vAt, a.y);
  vec4 t = texture(uAtlas, at);
  vec3 m = texture(uMask, at).rgb;
  float far = smoothstep(6., 16., length(vViewPosition));
  if (vTag == 4) {
    int i = int(vExtra.y * 255. + .5);
    vec3 c = thing(i);
    gRough = i == 7 ? .12 : i == 3 || i == 4 || i == 5 ? .45 : .86;
    if (i == 8) { float s = sin(vRest.y * 900.) * .5 + sin(atan(vRest.x, vRest.z) * 190.) * .5; c *= .86 + .22 * s * (1. - far) + .1 * blot(vRest.xz * 60.); }
    else if (i < 3) { float s = blot(vRest.xy * 45. + vRest.z * 31.); c *= .88 + .2 * s + .06 * sin(vRest.x * 1900.) * (1. - smoothstep(1.5, 4., length(vViewPosition))); }
    return vec4(c * (1. - .75 * vExtra.z), 1.);
  }
  if (vTag == 2 || vTag == 3) { float bar = uCarry > 0. ? .2 + .5 * fract(52.9829189 * fract(dot(gl_FragCoord.xy + uFlick, vec2(.06711056, .00583715)))) : .42; if (t.a < bar) discard; }
  if (vTag == 1 && uSharp > 0.) {
    vec2 q = (vec2((vAt.x * 1280. - 768.) / 512., vAt.y * 1.5) - vec2(.18, .05)) / vec2(.64, .512), e = smoothstep(vec2(0.), vec2(.03), q) * smoothstep(vec2(1.), vec2(.97), q);
    t.rgb = mix(t.rgb, texture(uFine, vec3(q, a.y)).rgb, e.x * e.y * uSharp);
  }
  vec3 c = t.rgb;
  float L = dot(c, vec3(.2126, .7152, .0722));
  vec4 cut = who(6), lum = who(7), skin = who(5), hair = who(4);
  if (vTag == 2) { c = tame(mix(c, hair.rgb * clamp(L / max(.012, lum.z), .25, 2.2), hair.a), .68); gRough = .82; return vec4(c, 1.); }
  if (vTag == 3) { gRough = .1; return vec4(c * .92, 1.); }
  if (vTag == 1) {
    if (hair.a < 0.) m.b = 0.;
    { float down = who(9).x - vRest.y, fore = vRest.z - who(9).y; m.b *= 1. - smoothstep(.1, .115, down) * max(smoothstep(-.125, -.1, fore), smoothstep(.15, .17, down)); }
    vec3 s = tame(c * skin.rgb, .86);
    vec3 h = tame(mix(c, hair.rgb * clamp(L / max(.012, lum.z), .25, 2.2), hair.a), .68);
    vec4 face = who(9);
    vec3 e = vRest - vec3(0., face.x, face.y);
    float front = smoothstep(-.06, .0, e.z) * (1. - m.b);
    float near = 1. - smoothstep(3., 9., length(vViewPosition));
    float flush = smoothstep(.034, .0, length(vec2(abs(e.x) - .04, (e.y + .038) * 1.1))) + .7 * smoothstep(.02, .0, length(e.xy + vec2(0., .045)));
    s *= mix(vec3(1.), vec3(1.07, .9, .87), flush * front * .55);
    s *= 1. - front * .3 * smoothstep(.024, .006, length(vec2((abs(e.x) - .032) * .62, e.y - .006)));
    s *= 1. + near * front * .16 * (blot(vRest.xy * 230.) - .5) + front * .1 * (blot(vRest.xy * 34. + face.z * 40.) - .5);
    s = mix(vec3(dot(s, vec3(.3, .6, .1))), s, .94 + .1 * blot(vRest.xy * 60.));
    float yell = clamp(face.w - 2., 0., 1.);
    if (yell > 0.) { vec2 q = vec2(e.x * (1. + 9. * abs(e.x)), e.y + .07 + .005 * yell) / vec2(.022, .003 + .013 * yell); float hole = step(0., e.z + .05) * smoothstep(1.12, .88, length(q)); s = mix(s, vec3(.03, .006, .006), hole); s = mix(s, vec3(.46, .42, .37), hole * smoothstep(.3, .45, q.y) * smoothstep(1., .8, abs(q.x))); s = mix(s, vec3(.24, .07, .06), hole * smoothstep(-.25, -.6, q.y)); }
    gSkin = 1. - m.b;
    float shine = smoothstep(.03, .0, abs(e.x)) * smoothstep(-.05, .06, e.y);
    gBump = mix(.3, .8, m.b);
    gRough = mix(.52 - .12 * shine * front + .1 * (blot(vRest.xy * 180.) - .5), .8, m.b);
    return vec4(mix(s, h, m.b), 1.);
  }
  vec4 top = who(1), low = who(2), shoe = who(3);
  float dt = pow(clamp(L / lum.x, .22, 2.6), lum.x < .06 ? .42 : .64);
  float db = pow(clamp(L / lum.y, .04, 2.6), lum.y < .06 ? .42 : .68);
  vec3 ct = mix(c, cloth(top.rgb, floor(top.a), cut.z) * dt, fract(top.a) * 1.02);
  vec3 cb = mix(c, cloth(low.rgb, floor(low.a), cut.z) * db, fract(low.a) * 1.02);
  vec3 cs = mix(c, shoe.rgb * pow(clamp(L / who(8).x, .05, 3.), .5), shoe.a);
  vec3 neck = who(10).rgb, base = vec3(1., skin.a, cut.w) * a.w, bare = skin.rgb * neck * (.93 + .1 * blot(vRest.xy * 70.));
  float like = smoothstep(.11, .045, distance(c / (c.r + c.g + c.b + .004), base / (base.r + base.g + base.b)));
  float leg = step(cut.x, .98) * smoothstep(cut.x, cut.x + .012, vExtra.y);
  float arm = step(cut.y, .98) * smoothstep(cut.y, cut.y + .015, vExtra.z);
  float hem = step(cut.x, .98) * smoothstep(.09, 0., vExtra.y - cut.x) * leg + step(cut.y, .98) * smoothstep(.1, 0., vExtra.z - cut.y) * arm;
  float ankle = smoothstep(.93, .95, vExtra.y) * step(cut.x, .98);
  vec3 sock = mix(vec3(.55, .54, .52), vec3(.05), step(.6, fract(cut.z * 5.)));
  cb = mix(cb, mix(bare, sock, ankle), leg);
  ct = worn(ct, cut.z);
  cb = worn(cb, cut.z + .4) * (1. + .1 * smoothstep(.12, .0, abs(vExtra.y - .5)));
  ct = mix(tame(ct, .9), tame(bare, .86), arm);
  cb = tame(cb, mix(.9, .86, leg));
  vec3 own = mix(c * skin.rgb, bare * clamp(L / dot(base, vec3(.2126, .7152, .0722)), .55, 1.12), like);
  gSkin = max(max(arm * m.r, leg * m.g * (1. - ankle)), like * (1. - min(1., m.r + m.g + m.b)));
  c = tame(own, .86) * (1. - min(1., m.r + m.g + m.b)) + ct * m.r + cb * m.g + tame(cs, .85) * m.b;
  c *= 1. - .55 * min(1., hem);
  gBare = max(arm * m.r, leg * m.g);
  gRough = mix(.62, .92, min(1., (m.r * (1. - arm) + m.g * (1. - leg)))) - .12 * gSkin;
  gBump *= .7 * (1. - max(leg, arm));
  return vec4(c, 1.);
}
`;
const BUMP = /* glsl */ `
#define FLIP 1.
{
  float reach = length(vViewPosition), nearby = 1. - smoothstep(2.5, 6.5, reach), folds = uSharp * (1. - smoothstep(9., 15., reach));
  if (folds > 0. && vTag < 2) {
    float layer = who(0).y * 2.;
    vec2 d = (vec2(texture(uFold, vec3(vAt, layer)).r, texture(uFold, vec3(vAt, layer + 1.)).r) - .50196) * 2. * folds * mix(1.25, .85, gSkin) * (1. - .92 * gBare);
    vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), a0 = cross(q1, normal), a1 = cross(normal, q0);
    vec2 s0 = dFdx(vAt) * vec2(1280., 768.), s1 = dFdy(vAt) * vec2(1280., 768.);
    vec3 T = a0 * s0.x + a1 * s1.x, U = a0 * s0.y + a1 * s1.y;
    float size = max(dot(T, T), dot(U, U));
    if (size > 0.) normal = normalize((T * d.x + U * d.y * FLIP) * inversesqrt(size) * faceDirection + normal);
  } else if (vTag == 2) normal *= faceDirection;
  else if (nearby > 0. && vTag < 4) {
    vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
    vec3 luma = vec3(.2126, .7152, .0722);
    float layer = who(0).y;
    vec2 dh = (vec2(dot(texture(uAtlas, vec3(vAt + dFdx(vAt), layer)).rgb, luma), dot(texture(uAtlas, vec3(vAt + dFdy(vAt), layer)).rgb, luma)) - dot(texture(uAtlas, vec3(vAt, layer)).rgb, luma)) * .024 * nearby * gBump;
    vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
    float det = dot(sx, r1) * faceDirection;
    vec3 grad = sign(det) * (dh.x * r1 + dh.y * r2);
    normal = normalize(abs(det) * normal - grad);
  }
}
`;

const blank = () => { const t = new T.DataArrayTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1); t.needsUpdate = true; return t; };

export class Herd extends T.BatchedMesh {
  items: Item[] = [];
  seen: Int8Array;
  shade: Int8Array;
  who: T.DataTexture;
  pose: T.DataTexture;
  rows: Float32Array;
  joints: Float32Array;
  past: T.DataTexture;
  tris = 0;
  private ids: T.DataTexture;

  sharp = { value: 0 };
  flick = { value: 0 };
  fine = { value: blank() as T.Texture };
  fold = { value: blank() as T.Texture };

  constructor(max: number, people: number, atlas: T.Texture, mask: T.Texture) {
    const material = new T.MeshStandardMaterial({ side: T.DoubleSide });
    super(max, 1, 1, material);
    this.frustumCulled = false;
    this.perObjectFrustumCulled = false;
    this.sortObjects = false;
    this.boundingSphere = new T.Sphere(new T.Vector3(70, 0, -135), 260);
    this.boundingBox = new T.Box3(new T.Vector3(-60, -2, -300), new T.Vector3(206, 6, 20));
    this.castShadow = this.receiveShadow = true;
    this.seen = new Int8Array(max);
    this.shade = new Int8Array(max);
    this.rows = new Float32Array(max * TEXELS * 4);
    this.who = new T.DataTexture(this.rows, TEXELS, max, T.RGBAFormat, T.FloatType);
    this.joints = new Float32Array(people * BONES * 12);
    this.pose = new T.DataTexture(this.joints, BONES * 3, people, T.RGBAFormat, T.FloatType);
    this.past = new T.DataTexture(this.joints.slice(), BONES * 3, people, T.RGBAFormat, T.FloatType);
    this.who.needsUpdate = this.pose.needsUpdate = this.past.needsUpdate = true;
    const self = this as unknown as { _indirectTexture: T.DataTexture; _multiDrawBytesPerElement: number };
    self._multiDrawBytesPerElement = 4;
    this.ids = self._indirectTexture;
    const uniforms = { uPose: { value: this.pose }, uWho: { value: this.who }, uAtlas: { value: atlas }, uMask: { value: mask }, uFine: this.fine, uFold: this.fold, uSharp: this.sharp, uFlick: this.flick, uPast: { value: this.past }, uSeen: motion.seen, uWide: motion.size, uCarry: motion.on };
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader
        .replace("#include <batching_pars_vertex>", `#include <batching_pars_vertex>\n${COMMON}`)
        .replace("#include <batching_vertex>", BATCH)
        .replace("#include <beginnormal_vertex>", "vec3 objectNormal = gNor;")
        .replace("#include <begin_vertex>", "vec3 transformed = gPos;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <map_pars_fragment>", PAINT)
        .replace("#include <map_fragment>", "diffuseColor = paint();")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gRough;")
        .replace("#include <normal_fragment_maps>", BUMP)
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
 if (gSkin > 0.) { float turn = dot(normal, directionalLights[0].direction); reflectedLight.directDiffuse *= 1. + vec3(.34, .07, 0.) * gSkin * smoothstep(0., .22, turn) * (1. - smoothstep(.22, .62, turn)); reflectedLight.indirectDiffuse *= mix(vec3(1.), vec3(1.05, .985, .96), gSkin); }
#endif`)
        .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n if (uCarry > 0.) gl_FragColor.a = carry(vNow, vWas, uWide);");
    };
    material.customProgramCacheKey = () => "people";
    const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
    depth.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader
        .replace("#include <batching_pars_vertex>", `#include <batching_pars_vertex>\n${COMMON}`)
        .replace("#include <batching_vertex>", BATCH)
        .replace("#include <begin_vertex>", "vec3 transformed = gPos - gNor * .012;");
    };
    depth.customProgramCacheKey = () => "people-depth";
    this.customDepthMaterial = depth;
  }

  shape(list: Mesh[]): Range[] {
    const verts = list.reduce((n, m) => n + m.verts, 0);
    const total = list.reduce((n, m) => n + m.index.length, 0);
    const position = new Uint32Array(verts * 2);
    const rest = [0, 1, 2, 3, 4].map(() => new Uint32Array(verts));
    const index = new Uint32Array(total);
    const ranges: Range[] = [];
    let [v, i] = [0, 0];
    for (const m of list) {
      for (let k = 0; k < m.verts; k++) {
        position[(v + k) * 2] = m.words[k * 7];
        position[(v + k) * 2 + 1] = m.words[k * 7 + 1];
        for (let c = 0; c < 5; c++) rest[c][v + k] = m.words[k * 7 + 2 + c];
      }
      for (let k = 0; k < m.index.length; k++) index[i + k] = m.index[k] + v;
      ranges.push({ start: i * 4, count: m.index.length });
      v += m.verts;
      i += m.index.length;
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Int16Array(position.buffer), 4, true));
    const nt = new T.BufferAttribute(new Int8Array(rest[0].buffer), 4, true);
    g.setAttribute("nt", nt);
    g.setAttribute("normal", nt);
    g.setAttribute("uv", new T.BufferAttribute(new Uint16Array(rest[1].buffer), 2, true));
    g.setAttribute("bone", new T.BufferAttribute(new Uint8Array(rest[2].buffer), 4));
    g.setAttribute("load", new T.BufferAttribute(new Uint8Array(rest[3].buffer), 4, true));
    g.setAttribute("extra", new T.BufferAttribute(new Uint8Array(rest[4].buffer), 4, true));
    g.setIndex(new T.BufferAttribute(index, 1));
    this.geometry = g;
    return ranges;
  }

  stash() {
    if (!motion.on.value) return;
    (this.past.image.data as Float32Array).set(this.joints);
    this.past.needsUpdate = true;
  }

  private fill(pick: Int8Array) {
    const self = this as unknown as { _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number };
    const ids = this.ids.image.data as unknown as Uint32Array;
    let n = 0;
    let tris = 0;
    for (const [k, it] of this.items.entries()) {
      const lod = pick[it.person];
      if (lod < 0) continue;
      const r = it.lods[lod];
      if (!r) continue;
      self._multiDrawStarts[n] = r.start;
      self._multiDrawCounts[n] = r.count;
      ids[n++] = k;
      tris += r.count / 3;
    }
    self._multiDrawCount = n;
    this.ids.needsUpdate = true;
    return tris;
  }
  onBeforeRender = () => {
    this.flick.value = (this.flick.value + 5.588238) % 357.6;
    this.tris = this.fill(this.seen);
  };
  onBeforeShadow = () => {
    this.fill(this.shade);
  };
}

const waiting: (() => void)[] = [];
export const dress = () => { for (const put of waiting.splice(0)) put(); };

export async function layers(renderer: T.WebGLRenderer, files: Promise<ArrayBuffer>[], w: number, h: number, srgb: boolean) {
  const array = new T.DataArrayTexture(null, w, h, files.length) as T.DataArrayTexture & { mipmapsAutoUpdate: boolean };
  array.format = T.RGBAFormat;
  array.type = T.UnsignedByteType;
  array.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace;
  array.minFilter = T.LinearMipmapLinearFilter;
  array.magFilter = T.LinearFilter;
  array.generateMipmaps = true;
  array.mipmapsAutoUpdate = false;
  array.anisotropy = srgb ? 4 : 1;
  array.source.dataReady = false;
  array.needsUpdate = true;
  const maps = await Promise.all(files.map(async (file) => createImageBitmap(new Blob([await file], { type: "image/webp" }), { resizeWidth: w, resizeHeight: h, resizeQuality: "high", premultiplyAlpha: "none", colorSpaceConversion: "none" })));
  waiting.push(() => maps.forEach((map, i) => {
    array.mipmapsAutoUpdate = i === maps.length - 1;
    renderer.copyTextureToTexture(new T.Texture(map as unknown as HTMLImageElement), array, null, new T.Vector3(0, 0, i));
    map.close();
  }));
  return array;
}

export async function refine(ctx: Ctx, herd: Herd, names: string[]) {
  const { renderer } = ctx, wide = [640, 512], fold = [960, 576], n = names.length;
  const make = (w: number, h: number, d: number, bare: boolean) => {
    const t = new T.DataArrayTexture(null, w, h, d) as T.DataArrayTexture & { mipmapsAutoUpdate: boolean };
    Object.assign(t, { format: bare ? T.RedFormat : T.RGBAFormat, type: T.UnsignedByteType, colorSpace: bare ? T.NoColorSpace : T.SRGBColorSpace, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true, mipmapsAutoUpdate: false, anisotropy: 4 });
    t.source.dataReady = false;
    t.needsUpdate = true;
    return t;
  };
  const fine = make(wide[0], wide[1], n, false), folds = make(fold[0], fold[1], n * 2, true), at = new T.Vector3(), plain = { premultiplyAlpha: "none", colorSpaceConversion: "none" } as const;
  const lay = (map: ImageBitmap, to: T.DataArrayTexture & { mipmapsAutoUpdate: boolean }, k: number, last: boolean) => {
    const from = new T.Texture(map as unknown as HTMLImageElement);
    Object.assign(from, { format: to.format, colorSpace: to.colorSpace, flipY: false });
    to.mipmapsAutoUpdate = last;
    renderer.copyTextureToTexture(from, to, null, at.set(0, 0, k));
    map.close();
  };
  const turn = () => new Promise<void>((done) => requestAnimationFrame(() => setTimeout(done)));
  for (const [i, name] of names.entries()) {
    const [a, b] = await Promise.all(["f", "n"].map(async (k) => { const r = await fetch(`people/fine/${name}.${k}.webp`); if (!r.ok) throw new Error(`${r.status} ${name}`); return r.blob(); }));
    const [face, x, y] = await Promise.all([createImageBitmap(a, plain), createImageBitmap(b, 0, 0, fold[0], fold[1], plain), createImageBitmap(b, 0, fold[1], fold[0], fold[1], plain)]);
    await turn();
    lay(face, fine, i, i === n - 1);
    await turn();
    lay(x, folds, i * 2, false);
    lay(y, folds, i * 2 + 1, i === n - 1);
  }
  herd.fine.value = fine;
  herd.fold.value = folds;
  herd.sharp.value = 1;
}
