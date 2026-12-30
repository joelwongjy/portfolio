import { pull } from "../../core/files";
import { CARRY, motion } from "../../core/motion";
import * as T from "three";

import { BONES } from "./rig";
import type { Mesh } from "./rig";
import type { Ctx } from "../../core/types";

export const TEXELS = 11;
/** patches of dust a person can carry at once */
export const MARKS = TEXELS;
export type Range = { start: number; count: number };
export type Item = { person: number; row: number; lods: Range[] };

const COMMON = /* glsl */ `
uniform highp sampler2D uPose;
uniform highp sampler2D uWho;
attribute vec4 nt, bone, load, extra, nap;
attribute vec2 seat;
varying vec3 vRest;
varying vec2 vAt;
varying vec4 vExtra;
flat varying int vId;
flat varying int vTag;
flat varying float vFade;
vec3 gPos, gNor;
uniform highp sampler2DArray uMask;
#ifdef DRESSED
varying vec4 vBend;
varying float vAside;
#endif
#ifdef CLOTH
flat varying int vLay;
flat varying float vSwap; varying float vGone;
vec3 swept(highp sampler2D from, int row, vec3 q, int lay) {
  ivec2 at = ivec2(row % 11 * 6, textureSize(from, 0).y - 1 - row / 11);
  vec4 s = mix(texelFetch(from, ivec2(at.x + 1, at.y), 0), texelFetch(from, at, 0), smoothstep(-.17, .17, q.x));
  int side = q.x > 0. ? 0 : 1;
  if (lay == 1) s = mix(s, texelFetch(from, ivec2(at.x + 4 + side, at.y), 0), smoothstep(.04, .2, extra.z));
  else s = mix(s, texelFetch(from, ivec2(at.x + 2 + side, at.y), 0), smoothstep(.02, .25, extra.y) * step(0., nap.w));
  return s.xyz * (1. + .4 * sin(s.w + q.y * 21. + q.x * 13. + q.z * 9.));
}
#endif
float turned(vec4 a0, vec4 a1, vec4 a2, int b, int row) {
  vec3 c0 = texelFetch(uPose, ivec2(b * 3, row), 0).xyz, c1 = texelFetch(uPose, ivec2(b * 3 + 1, row), 0).xyz, c2 = texelFetch(uPose, ivec2(b * 3 + 2, row), 0).xyz;
  return acos(clamp((dot(a0.xyz, c0) + dot(a1.xyz, c1) + dot(a2.xyz, c2)) / dot(a0.xyz, a0.xyz) * .5 - .5, -1., 1.));
}
uniform highp sampler2D uPast; uniform mat4 uSeen;
#ifndef SHADE
varying vec4 vNow, vWas;
#endif
void posed(int raw) {
#ifdef CLOTH
  int id = raw & 0xfff;
  vSwap = float((raw >> 12) & 255) / 255. * ((raw >> 20) > 0 ? -1. : 1.);
#else
  int id = raw;
#endif
  vec4 a = texelFetch(uWho, ivec2(0, id), 0);
  vec4 fit = texelFetch(uWho, ivec2(5, id), 0);
  vec4 cut = texelFetch(uWho, ivec2(6, id), 0);
  vec4 crown = texelFetch(uWho, ivec2(8, id), 0);
  vec3 p = position * 2.2;
  vec3 n = nt.xyz;
  int tag = int(nt.w * 127. + .5), lay = 0;
#ifdef CLOTH
  if (tag > 4) { lay = tag - 4; tag = 0; }
  vLay = lay;
  vGone = 0.;
#endif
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
  float collar = 1. - smoothstep(.79, .86, p.y / max(crown.y, .1)) * smoothstep(.115, .08, abs(p.x));     // a full figure stops at the collar: pushed out, its folded edges come apart
  if (tag == 4) p = p * fit.w + fit.xyz;
  else if (lay > 0) {
    float cutx = step(cut.x, .98), cuty = step(cut.y, .98);
#ifdef CLOTH
    vGone = lay == 1 ? cuty * (extra.z - cut.y) : lay == 2 ? cutx * (extra.y - cut.x) : 0.;
#endif
    if (a.z > 0.) p += nap.xyz * a.z * collar * extra.x * mix(.8, 1.35, smoothstep(-.35, .5, nap.z) * smoothstep(.06, .0, extra.y));
    if (a.z > 0. && lay == 1) p.y -= a.z * extra.x * abs(nap.w) * step(extra.z, .02) * .6;
    if (lay == 1) p += nap.xyz * cuty * .009 * smoothstep(.0, cut.y, extra.z);
    if (lay == 2) p += nap.xyz * cutx * .012 * smoothstep(cut.x * .4, cut.x, extra.y);
  } else {
    if (a.z > 0. && tag == 0) p += n * a.z * collar * extra.x * (n.z > 0. && extra.y == 0. ? 1.35 : .8);
    float leg = smoothstep(cut.x - .01, cut.x + .05, extra.y) * step(cut.x, .98);
    float arm = smoothstep(cut.y - .01, cut.y + .05, extra.z) * step(cut.y, .98);
    if (tag == 0) {
      vec3 skin = mix(n, nap.xyz, .9 * step(.01, dot(nap.xyz, nap.xyz)));
      float palm = dot(load, step(abs(bone - vec4(10.)), vec4(.5)) + step(abs(bone - vec4(14.)), vec4(.5)));     // a hand was never inside the sleeve: thinning it makes claws
      p -= skin * (extra.w * .08 * max(leg, arm) + .013 * arm * smoothstep(.72, .92, extra.z)) * (1. - smoothstep(.15, .85, palm));
      float own = extra.y + extra.z > .05 ? step(max(textureLod(uMask, vec3(seat, a.y), 0.).r, textureLod(uMask, vec3(seat, a.y), 0.).g), .25) : 0.;
      n = normalize(mix(n, skin, max(max(leg, arm), own * .85)));
    }
    if (tag == 0 && leg > 0.) { float w = texelFetch(uWho, ivec2(10, id), 0).w; vec2 shin = vec2(floor(w) * .005 * (p.x > 0. ? 1. : -1.), fract(w) - .25); p.xz = mix(p.xz, shin + (p.xz - shin) * .64, smoothstep(.86, .955, extra.y)); }
    if (crown.w > 0. && tag > 0 && tag < 3) {
      vec3 r = vec3(.088, .092, .112) * crown.w;
      vec3 o = vec3(0., crown.yz);
      vec3 q = (p - o) / r;
      float l = length(q);
      float over = smoothstep(-.35, .15, q.y);
      if (l > .96) p = mix(p, o + q / l * r * .96, over);
    }
  }
  if (tag == 2) { vec4 face = texelFetch(uWho, ivec2(9, id), 0); vec3 o = p - vec3(0., face.x + .01, face.y - .095); n = normalize(n * (texelFetch(uWho, ivec2(7, id), 0).z < 0. ? .06 : .35) + normalize(o + vec3(0., .02, 0.)) * .8); }
  if (tag == 4 && extra.x > 0.) p += nap.xyz * (a.z * extra.x * mix(.8, 1.35, smoothstep(-.35, .5, nap.z)) + .002);     // a strap moves out as a whole: its corners once went each their own way, which tore its edges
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
#ifndef SHADE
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
#endif
  gNor = normalize(vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)));
#ifdef DRESSED
  vBend = vec4(0., 0., p.x > 0. ? n.x : -n.x, 0.);
  vAside = n.z;
#endif
#ifdef DRESSED
  float close_ = smoothstep(32., 24., distance(cameraPosition, gPos));
#else
  float close_ = 1.;
#endif
#ifdef CLOTH
  if ((lay == 1 || lay == 2) && nap.w != 0.) {
    vec3 out_ = normalize(vec3(dot(r0.xyz, nap.xyz), dot(r1.xyz, nap.xyz), dot(r2.xyz, nap.xyz)));
    vec3 now = swept(uPose, row, p, lay) * abs(nap.w);
    now -= out_ * min(0., dot(now, out_)) * .88;
    gPos += now;
#ifndef SHADE
    vec3 was = swept(uPast, row, p, lay) * abs(nap.w);
    was -= out_ * min(0., dot(was, out_)) * .88;
    vNow = uSeen * modelMatrix * vec4(gPos, 1.);
    vWas = uSeen * modelMatrix * vec4(vec3(dot(o0, v), dot(o1, v), dot(o2, v)) + was, 1.);
#endif
  }
#endif
  if (tag == 0 && close_ > 0.) {
    if (lay == 0) {
    vec3 wear = smoothstep(vec3(.25), vec3(.65), textureLod(uMask, vec3(seat, a.y), 0.).rgb);
    float side = p.x > 0. ? 0. : 4., shorts = step(cut.x, .98), rolled = step(cut.y, .98);
    float off = wear.r * (.005 + .015 * smoothstep(.74, .56, p.y / crown.y) * step(extra.z, .02) + mix(.007, .017 * smoothstep(.0, cut.y, extra.z), rolled) * step(.02, extra.z)) * (1. - rolled * smoothstep(cut.y - .02, cut.y + .02, extra.z));
    off += wear.g * (.003 + mix(.010 * smoothstep(.55, .92, extra.y) + .008 * smoothstep(.9, .98, extra.y), .015 * smoothstep(cut.x * .4, cut.x, extra.y), shorts)) * (1. - shorts * smoothstep(cut.x - .02, cut.x + .02, extra.y));
    off += (wear.r + wear.g) * .0045 * sin(p.y * 47. + p.x * 19. + cut.z * 40.) * sin(p.x * 31. - p.z * 43. + p.y * 9.) * step(.0045, off);
    off *= mix(1., smoothstep(.79, .68, p.y / crown.y), step(extra.z, .02) * step(extra.y, .02));
    vec3 push = vec3(dot(r0.xyz, nap.xyz), dot(r1.xyz, nap.xyz), dot(r2.xyz, nap.xyz)) / length(r0.xyz);
    off *= (1. - .55 * max(0., push.y)) * (1. + .9 * max(0., -push.y)) * length(r0.xyz) * close_;
    vec3 move = push * off;
    gPos += move;
#ifndef SHADE
    vNow = uSeen * modelMatrix * vec4(gPos, 1.);
    vWas = uSeen * modelMatrix * vec4(vec3(dot(o0, v), dot(o1, v), dot(o2, v)) + move, 1.);
#endif
    }
#ifdef DRESSED
    if (distance(cameraPosition, gPos) < 14.) {
    int limb = p.x > 0. ? 0 : 4;
    bool arm1 = extra.z > .02, leg1 = extra.y > .02;
    int up = arm1 ? 8 + limb : leg1 ? 15 + limb : 1, down = arm1 ? 9 + limb : leg1 ? 16 + limb : 4;
    vec4 u0 = texelFetch(uPose, ivec2(up * 3, row), 0), u1 = texelFetch(uPose, ivec2(up * 3 + 1, row), 0), u2 = texelFetch(uPose, ivec2(up * 3 + 2, row), 0);
    vBend.x = turned(u0, u1, u2, down, row);
    vBend.y = arm1 || !leg1 ? 0. : turned(u0, u1, u2, 1, row);
    }
#endif
  }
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
uniform highp sampler2DArray uNear, uBump; uniform vec2 uSlot[32];
varying vec4 vBend; varying float vAside; vec2 gSlot = vec2(0.); float gShut = 1.;
varying vec3 vRest;
varying vec2 vAt;
varying vec4 vExtra;
flat varying int vId;
flat varying int vTag;
flat varying float vFade;
#ifdef CLOTH
flat varying int vLay;
flat varying float vSwap;
#else
const int vLay = 0;
#endif
varying vec4 vNow, vWas; uniform vec2 uWide; uniform float uCarry;
${CARRY}
float gRough = .88, gBump = 1.;
vec4 who(int i) { return texelFetch(uWho, ivec2(i, vId), 0); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
float blot(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
// a tuft of curls on a strip of its own (tools/people-curls.mts): six coiled strands, dark where they turn away and at the root. Cover, tone
vec2 tuft(vec2 u) {
  float id = floor(u.x * 16.), x = (fract(u.x * 16.) - .5) / .47, v = u.y, cover = 0., tone = 0., high = -9.;
  for (int k = 0; k < 6; k++) {
    float h = hash(vec2(id, k)), g = hash(vec2(k * 3 + 7, id + 2.)), q = hash(vec2(id * 1.7 + 4., k + 11)), size = .12 + .12 * g, a = 6.283 * ((1.9 + 1.5 * q) * v + h), slope = size * 11.9 * cos(a) * .32;
    float mid = (float(k) - 2.5) * .29 + (g - .5) * .22 + (q - .5) * v * v * .7, wide = .1 * (1. - .6 * v * v), d = abs(x - mid - size * sin(a)) / (wide * sqrt(1. + slope * slope)), turn = cos(a);
    float c = smoothstep(1., .62, d) * smoothstep(0., .08, .72 + .28 * h - v);
    if (c > .3 && turn > high) { high = turn; tone = (.42 + .58 * smoothstep(-.9, .8, turn)) * (1. - .45 * d * d) * (.75 + .5 * h); }
    cover = max(cover, c);
  }
  // where a strand is no wider than a dot of the picture a tuft is one piece with a ragged end
  float whole = smoothstep(5., 8.5, length(vViewPosition)), end = smoothstep(0., .12, .8 + .1 * sin(x * 8. + id * 5.) + .06 * sin(x * 19. + id) - v);
  return vec2(mix(cover, end, whole), mix(tone, .36 + .2 * sin(x * 9. + id * 3.) * sin(v * 7. + id), whole) * (.3 + .85 * smoothstep(0., .75, v)));
}
vec3 cloth(vec3 tint, float kind, float seed) {
  bool sleeve = vExtra.z > .1;     // the pattern may only break at the shoulder seam
  float a = sleeve ? vExtra.z * .55 + 3. : vRest.y;
  float b = vRest.x;
  float w0 = fwidth(vExtra.z) * .55, w1 = fwidth(vRest.y), w = (sleeve ? w0 : w1) * 1.5;
  if (kind == 1.) { float s = abs(fract(a * 14. + seed) - .5); return mix(tint, vec3(.62, .6, .55), smoothstep(.25 - w * 7., .25 + w * 7., s)); }
  if (kind == 2.) { float s = abs(fract(a * 32. + seed) - .5); return mix(tint, tint * .32 + .02, smoothstep(.33 - w * 16., .33 + w * 16., s) * .85); }
  if (kind == 3.) { vec2 g = abs(fract(vec2(a, b + vRest.z * .6) * 17. + seed) - .5); float wx = fwidth(b + vRest.z * .6) * 17.; float s = smoothstep(.28 - w * 9., .28 + w * 9., g.x) + smoothstep(.28 - wx, .28 + wx, g.y); return mix(tint, vec3(.5, .48, .43), s * .38); }
  if (kind == 4.) {
    vec2 u = vAt * vec2(2.88, 1.73);
    vec3 ink = tint;
    for (int k = 0; k < 2; k++) {
      vec2 q = (k == 0 ? u : u.yx * vec2(1., -1.)) * (k == 0 ? 11. : 17.) + float(k) * 3.7, i = floor(q);
      float o = hash(i + seed + float(k) * 9.) * 6.283, e = .55 * (fwidth(q.x) + fwidth(q.y)) + .008;
      vec2 f = fract(q) - .5 - .14 * vec2(sin(o * 3.), cos(o * 5.));
      f = mat2(cos(o), sin(o), -sin(o), cos(o)) * f;
      f.y += f.x * f.x * .7;
      float half_ = .15 * (1. - smoothstep(.05, .36, abs(f.x + .03))) + .02;
      float leaf = smoothstep(e, -e, abs(f.y) - half_) * smoothstep(.36 + e, .36 - e, abs(f.x)), rib = smoothstep(e, .0, abs(f.y) - .008) + .55 * smoothstep(e, .0, abs(fract((f.x - abs(f.y) * .8) * 11.) - .5) * .09 - .006) * step(e, .07);
      float pick_ = hash(i + 7. + float(k) * 3.);
      if (pick_ < (k == 0 ? .12 : .45)) continue;
      vec3 tone = k == 0 ? (pick_ < .58 ? vec3(.60, .56, .47) : tint * .3) : (pick_ < .75 ? tint * 1.9 + .02 : vec3(.52, .27, .15));
      ink = mix(ink, tone * (1. - .35 * min(1., rib)), leaf * .88);
    }
    return ink;
  }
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
  if (i == 8) { float k = who(1).a; vec3 straw = vec3(.5, .37, .2); return k > 0. ? mix(straw, vec3(.62, .56, .45), k) : mix(straw, vec3(.17, .095, .05), -k); }
  if (i == 9) return vec3(.13, .07, .04);
  if (i == 11) return vec3(.5, .29, .11);
  return vec3(.6, .43, .2);
}
// dark glasses: a tinted lens, and behind it, moved as the view moves, the shade of the lids and the whites
vec4 lens() {
  vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), view = normalize(vViewPosition), n = normalize(cross(px, py)), rx = dFdx(vRest), ry = dFdy(vRest);
  float c = max(.35, abs(dot(view, n))); vec3 slide = -(view - n * dot(view, n)) / c * .02;     // the eye lies two centimetres back
  float xx = dot(px, px), xy = dot(px, py), yy = dot(py, py), det = max(1e-12, xx * yy - xy * xy), u = dot(slide, px), v = dot(slide, py);
  vec2 at = vRest.xy + ((yy * u - xy * v) * rx.xy + (xx * v - xy * u) * ry.xy) / det;
  vec2 q = vec2(abs(at.x) - .032, at.y); float inner = smoothstep(.004, -.004, abs(q.y) - .0052 * (1. - q.x * q.x * 4200.)), iris = smoothstep(.0072, .0042, length(q)), brow = smoothstep(.0045, .0015, abs(q.y - .0195 + q.x * q.x * 9.)) * smoothstep(.021, .015, abs(q.x));
  vec3 skin = who(2).rgb * (.62 + .38 * smoothstep(-.02, -.008, q.y) * smoothstep(.03, .012, q.y)), seen = mix(skin * (1. - .5 * smoothstep(.009, .002, abs(q.y - .0065))), skin * .5 + vec3(.2, .19, .18), inner * smoothstep(.0165, .012, abs(q.x)));
  seen = mix(seen, vec3(.03, .02, .014), max(iris * inner * .85, brow * .6));
  vec3 tint = who(3).rgb; float grey = dot(seen, vec3(.33)); seen = mix(vec3(grey), seen, .55);
  gRough = .09;
  return vec4(tint * .05 + seen * tint * mix(.72, .3, smoothstep(-.014, .012, vRest.y)), 1.);
}
vec3 tame(vec3 c, float s) { float l = dot(c, vec3(.2126, .7152, .0722)); return mix(vec3(l), c, s) * .93 + .008; }
float gSkin = 0., gBare = 0., gDull = 1.;
// skin in open shade: how much more of the light thrown about a dark skin gives back, and the sheen of the sky on brow, nose and cheek
const vec2 SKIN_SHADE = vec2(1.6, .14);
vec3 worn(vec3 c, float seed) {
  vec2 q = vec2(vRest.x + vRest.z * .7, vRest.y);
  float a = blot(q * 9. + seed * 31.) * .6 + blot(q * 23. + seed * 17.) * .4;
  float crease = 1. - abs(blot(vec2(q.x * 7., q.y * 26.) + seed * 9.) * 2. - 1.);
  float near = 1. - smoothstep(2.5, 6., length(vViewPosition));
  if (near > 0.) { vec2 k = vec2(vRest.x + vRest.z, vRest.y - vRest.z * .4) * 1500., f = 1. - smoothstep(vec2(.6), vec2(1.7), fwidth(k)); c *= 1. + near * .11 * sin(k.x + k.y * .5) * sin(k.y) * f.x * f.y; }
  return c * (.94 + .1 * a) * (1. - .1 * crease * crease) + vec3(.006, .005, .004) * a;
}
float ruck(vec3 p, vec2 e, vec2 seed, out float amp) {
  float s, lat, long_, even = .45;
  vec4 cut = who(6);
  if (e.y > .02) {
    s = e.y * .55; lat = p.y + p.z;
    amp = .0042 * min(vBend.x, 1.5) * exp(-pow((s - .275) / .085, 2.)) * (.3 + .5 + .5 * vAside) + .0022 * smoothstep(.7, .9, e.y) * step(.98, cut.y);
    long_ = .036;
  } else if (e.x > .02) {
    s = e.x * .86; lat = p.x + p.z;
    amp = .0058 * min(vBend.x, 1.4) * exp(-pow((s - .43) / .11, 2.)) * (.3 + .5 - .5 * vAside) + .0045 * min(vBend.y, 1.4) * exp(-pow(s / .12, 2.)) * (.8 + .5 * vAside) + .0032 * smoothstep(.78, .95, e.x) * step(.98, cut.x);
    long_ = .046;
  } else {
    s = p.y; lat = p.x + p.z * .8;
    amp = .0062 * min(vBend.x, .7) * smoothstep(.84, .66, s / who(8).y);
    long_ = .042; even = 0.;
  }
  amp = (amp - .0002) * (e.y > .02 ? smoothstep(.02, .06, e.y) : e.x > .02 ? smoothstep(.02, .09, e.x) : smoothstep(.02, .0, max(e.x, e.y)));
  if (amp <= 0.) return 0.;
  float a = blot(vec2(lat * 9., s * 11.) + seed), b = blot(vec2(lat * 13., s * 4.) + seed.yx + 7.);
  amp *= smoothstep(.15, .7, b) * 1.3;
  float wave = .5 + .5 * sin(6.2832 * (s / long_ + a * 1.7 + lat * 2.)), rough = smoothstep(.15, .9, blot(vec2(lat * 7. + s * 6., s / long_ * 1.25 + a * 1.4) + seed * 1.7));
  float w = mix(rough, wave, even);
  return amp * (1. - pow(1. - w, 1.7));
}
vec4 paint() {
  if (vFade < .995 && fract(52.9829189 * fract(dot(gl_FragCoord.xy + uFlick, vec2(.06711056, .00583715)))) >= vFade) discard;
  vec4 a = who(0), cut = who(6);
#ifdef CLOTH
  if (vSwap != 0. && vSwap < .999) { float s = fract(52.9829189 * fract(dot(gl_FragCoord.xy + uFlick, vec2(.06711056, .00583715)))); if (vSwap > 0. ? s >= vSwap : s < -vSwap) discard; }
  if ((vLay == 1 && cut.y < .98 && vExtra.z > cut.y + .004) || (vLay == 2 && cut.x < .98 && vExtra.y > cut.x + .004)) discard;
#endif
  vec3 at = vec3(vAt, a.y);
  vec4 t = texture(uAtlas, at);
  vec3 m = texture(uMask, at).rgb;
  if (vLay > 0) m = vLay == 1 ? vec3(1., 0., 0.) : vLay == 2 ? vec3(0., 1., 0.) : vLay == 3 ? vec3(0., 0., m.b) : vExtra.z > .02 ? vec3(1., 0., 0.) : vec3(0., 1., 0.);
  float far = smoothstep(6., 16., length(vViewPosition));
  if (vTag == 4) {
    int i = int(vExtra.y * 255. + .5);
    vec3 c = thing(i);
    if (i == 7 && who(3).a > .5) return lens();
    gRough = i == 7 ? .12 : i == 3 || i == 4 || i == 5 ? .45 : .86;
    if (i == 8) { float s = sin(vRest.y * 900.) * .5 + sin(atan(vRest.x, vRest.z) * 190.) * .5; c *= .86 + .22 * s * (1. - far) + .1 * blot(vRest.xz * 60.); }
    else if (i == 11) { float r = max(length(vRest.xz), .004), turn = atan(vRest.x, vRest.z) * 2.4; vec2 g = abs(fract(vec2(turn + vRest.y * 95., turn - vRest.y * 95.)) - .5); float e = min(.45, fwidth(vRest.y) * 95. + .02); c *= .74 + .4 * smoothstep(.5, .34 - e, max(g.x, g.y)); c *= .85 + .3 * blot(vRest.xy * 140.); }
    else if (i < 3) { float s = blot(vRest.xy * 45. + vRest.z * 31.); vec2 k = vec2(vRest.x + vRest.z, vRest.y - vRest.z * .6) * 1700., f = 1. - smoothstep(vec2(.5), vec2(1.5), fwidth(k)); c *= .9 + .16 * s + .16 * sin(k.x) * sin(k.y) * f.x * f.y;
      if (vExtra.w > .3 && vExtra.w < .5) {     // webbing: a ribbed weave, a row of stitches down either edge
        float across = abs(vAt.x - .5) * 2., along = vAt.y * 4., far1 = fwidth(along), rib = sin(along * 2100.) * (1. - smoothstep(.0009, .0022, far1)), e = fwidth(across) + .02;
        c *= .95 + .1 * rib; c *= 1. - .28 * smoothstep(.9 - e, 1., across);
        float seam = smoothstep(.055 + e, .02, abs(across - .74)); c = mix(c, c * mix(.62, 1.5, step(.4, fract(along * 210.)) * (1. - smoothstep(.001, .003, far1))), seam * .55); gRough = .8;
      }
      if (vExtra.w > .5) {
        float w = length(vRest.xz), a0 = atan(vRest.x, vRest.z) / 1.0472, d = abs(a0 - floor(a0 + .5)) * 1.0472 * w, e = fwidth(vRest.y) + fwidth(vRest.x) + .0004;
        c *= 1. - .5 * smoothstep(e + .0009, .0, d) - .22 * smoothstep(e + .0006, .0, abs(d - .0055)) * step(.35, fract(vRest.y * 260.));
        c *= 1. - .75 * smoothstep(.0034 + e, .0034 - e, length(vec2(abs(d - .5236 * w), vRest.y - .062)));
        c *= .8 + .2 * smoothstep(-.004, .02, vRest.y);
      } }
    return vec4(c * (1. - .75 * vExtra.z), 1.);
  }
  if (vTag == 2 || vTag == 3) { float bar = uCarry > 0. ? .2 + .5 * fract(52.9829189 * fract(dot(gl_FragCoord.xy + uFlick, vec2(.06711056, .00583715)))) : .42; vec2 lock = vTag == 2 && vExtra.w > .4 ? tuft(vAt) : vec2(t.a, 0.); if (lock.x < bar) discard; if (vExtra.w > .4 && vTag == 2) { gRough = .9; gDull = .45; return vec4(who(4).rgb * lock.y * (.25 + vExtra.w) * 1.15, 1.); } }
  if (vTag == 1 && uSharp > 0.) {
    vec2 q = (vec2((vAt.x * 1280. - 768.) / 512., vAt.y * 1.5) - vec2(.18, .05)) / vec2(.64, .512), e = smoothstep(vec2(0.), vec2(.03), q) * smoothstep(vec2(1.), vec2(.97), q);
    t.rgb = mix(t.rgb, texture(uFine, vec3(q, a.y)).rgb, e.x * e.y * uSharp);
  }
  if (vTag == 0) {
    gSlot = uSlot[int(a.y + .5)];
    if (gSlot.y > 0.) t.rgb *= exp2((texture(uNear, vec3(vAt.x * 1.6666667, vAt.y, gSlot.x), -.4).r - .50196) * (3. + 2.6 * smoothstep(1.8, 5., length(vViewPosition))) * gSlot.y);
  }
  vec3 c = t.rgb;
  float L = dot(c, vec3(.2126, .7152, .0722));
  vec4 lum = who(7), skin = who(5), hair = who(4); bool curly = lum.z < 0.; lum.z = abs(lum.z);
  if (vTag == 2) { c = tame(mix(c, hair.rgb * clamp(L / max(.012, lum.z), .25, 2.2), hair.a), .68); gRough = .82; return vec4(c, 1.); }
  if (vTag == 3) { gRough = .1; return vec4(c * .92, 1.); }
  if (vTag == 1) {
    float scalp = hair.a < 0. ? m.b : 0.;
    if (hair.a < 0.) m.b = 0.;
    { float down = who(9).x - vRest.y, fore = vRest.z - who(9).y; m.b *= 1. - smoothstep(.1, .115, down) * max(smoothstep(-.125, -.1, fore), smoothstep(.15, .17, down)); }
    vec3 s = tame(c * skin.rgb, .86);
    vec3 h = tame(mix(c, hair.rgb * clamp(L / max(.012, lum.z), .25, 2.2), hair.a), .68);
    if (curly) { vec3 q = vRest - vec3(0., who(9).x, who(9).y); m.b = max(m.b, max(smoothstep(-.075, -.095, q.z) * smoothstep(-.115, -.085, q.y), smoothstep(.075, .095, q.y))); }
    if (curly) h = hair.rgb * mix(.1, .3, smoothstep(5., 8.5, length(vViewPosition))) * (.8 + .4 * blot(vRest.xy * 90. + vRest.z * 70.));     // under the tufts only a dark, matt ground
    vec4 face = who(9);
    vec3 e = vRest - vec3(0., face.x, face.y);
    float front = smoothstep(-.06, .0, e.z) * (1. - m.b);
    float near = 1. - smoothstep(3., 9., length(vViewPosition));
    float flush = smoothstep(.034, .0, length(vec2(abs(e.x) - .04, (e.y + .038) * 1.1))) + .7 * smoothstep(.02, .0, length(e.xy + vec2(0., .045)));
    s *= mix(vec3(1.), vec3(1.06, .9, .88), flush * front * .6);
    s *= 1. - front * .3 * smoothstep(.024, .006, length(vec2((abs(e.x) - .032) * .62, e.y - .006)));
    s *= 1. + near * front * .16 * (blot(vRest.xy * 230.) - .5) + front * .1 * (blot(vRest.xy * 34. + face.z * 40.) - .5);
    s = mix(vec3(dot(s, vec3(.3, .6, .1))), s, .94 + .1 * blot(vRest.xy * 60.));
    float yell = clamp(face.w - 2., 0., 1.);
    if (yell > 0.) { vec2 q = vec2(e.x * (1. + 9. * abs(e.x)), e.y + .07 + .005 * yell) / vec2(.022, .003 + .013 * yell); float hole = step(0., e.z + .05) * smoothstep(1.12, .88, length(q)); s = mix(s, vec3(.03, .006, .006), hole); s = mix(s, vec3(.46, .42, .37), hole * smoothstep(.3, .45, q.y) * smoothstep(1., .8, abs(q.x))); s = mix(s, vec3(.24, .07, .06), hole * smoothstep(-.25, -.6, q.y)); }
    gSkin = 1. - m.b;
    float shine = smoothstep(.03, .0, abs(e.x)) * smoothstep(-.05, .06, e.y);
    gBump = mix(.3, .8, m.b);
    gRough = mix(.6 - .1 * shine * front + .14 * (blot(vRest.xy * 180.) - .5), .8, m.b);
    gRough = mix(gRough, curly ? .98 : .84, curly ? m.b : scalp);
    if (!curly) gRough = mix(gRough, .56 + .3 * blot(vec2(atan(e.x, -e.z) * 60., e.y * 7.)), m.b * near);     // hair shines in strands, not as one shell
    gShut = 1. - .45 * smoothstep(-.1, -.15, e.y) * smoothstep(-.02, -.09, e.z - .02) * (1. - smoothstep(.17, .24, -e.y));
    gDull = curly ? mix(1., .1, m.b) : 1.; gDull *= mix(.15, 1., max(smoothstep(.06, .22, L / max(.05, a.w)), m.b));
    return vec4(mix(s, h, m.b), 1.);
  }
  vec4 top = who(1), low = who(2), shoe = who(3); bool sockless = shoe.a > 1.5; if (sockless) shoe.a -= 2.;
  float dt = pow(clamp(L / lum.x, .14, 2.4), lum.x < .035 ? .46 : lum.x < .06 ? .58 : 1.08);
  float db = pow(clamp(L / lum.y, .06, 2.4), lum.y < .06 ? .62 : 1.);
  if (dt > 1.) dt = 1. + (dt - 1.) / (1. + .55 * (dt - 1.) + .8 * dot(top.rgb, vec3(.33)));
  if (db > 1.) db = 1. + (db - 1.) / (1. + .55 * (db - 1.) + 1.6 * dot(low.rgb, vec3(.33)));
  vec3 ct = mix(c, cloth(top.rgb, floor(top.a), cut.z) * dt, fract(top.a) * 1.02);
  vec3 cb = mix(c, cloth(low.rgb, floor(low.a), cut.z) * db, fract(low.a) * 1.02);
  vec3 cs = mix(c, shoe.rgb * pow(clamp(L / who(8).x, .05, 3.), .72), shoe.a);
  float gBare0 = vLay == 4 ? 1. : vLay > 0 ? 0. : max(step(cut.x, vExtra.y), step(cut.y, vExtra.z));
  vec3 neck = who(10).rgb, base = vec3(1., skin.a, cut.w) * a.w, bare = skin.rgb * neck * vec3(.95, 1.02, 1.08) * (.95 + .07 * blot(vRest.xy * 70.));
  if (gBare0 > 0.) {
    float knee = exp(-pow((vExtra.y - .5) / .045, 2.)) * step(.02, vExtra.y), front = smoothstep(-.3, .5, vAside);
    bare *= mix(vec3(1.), vec3(.93, .78, .74), knee * front * .8) * (1. + .1 * front * smoothstep(.56, .7, vExtra.y)) * (.9 + .2 * blot(vec2(vRest.x + vRest.z, vRest.y) * 26.)) * mix(vec3(1.), vec3(1.05, .93, .9), blot(vRest.xy * 11. + cut.z * 9.));
  }
  float like = smoothstep(.11, .045, distance(c / (c.r + c.g + c.b + .004), base / (base.r + base.g + base.b)));
  float leg = step(cut.x, .98) * smoothstep(cut.x, cut.x + .012, vExtra.y);
  float arm = step(cut.y, .98) * smoothstep(cut.y, cut.y + .015, vExtra.z);
  float hem = step(cut.x, .98) * smoothstep(.09, 0., vExtra.y - cut.x) * leg + step(cut.y, .98) * smoothstep(.1, 0., vExtra.z - cut.y) * arm;
  if (vLay > 0) { leg = vLay == 4 ? m.g : 0.; arm = vLay == 4 ? m.r : 0.; hem = vLay == 4 ? .7 * max(leg * step(cut.x, .98) * smoothstep(.07, .0, vExtra.y - cut.x), arm * step(cut.y, .98) * smoothstep(.07, .0, vExtra.z - cut.y)) : 0.; }
  float ankle = sockless ? 0. : smoothstep(.93, .95, vExtra.y) * step(cut.x, .98);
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
  if (vLay == 1 || vLay == 2) {
    float edge = vLay == 1 ? cut.y - vExtra.z : cut.x - vExtra.y, on = step(vLay == 1 ? cut.y : cut.x, .98), e = fwidth(edge);
    c *= 1. - on * (.3 * smoothstep(.0035 + e, .0, abs(edge - .045)) + .3 * smoothstep(.012, .0, edge));
    c *= 1. - .34 * vExtra.w;
  }
  {
    float tall = vRest.y / who(8).y, inward = max(0., -vBend.z), outward = max(0., vBend.z);
    if (vExtra.z > .02) gShut = 1. - .42 * inward * smoothstep(1., .3, vExtra.z);
    else if (vExtra.y > .02) gShut = 1. - .5 * inward * smoothstep(.9, .0, vExtra.y) - .4 * m.g * smoothstep(.485, .56, tall);
    else gShut = 1. - .4 * outward * smoothstep(.52, .6, tall) * smoothstep(.86, .76, tall) - .4 * m.g * smoothstep(.485, .56, tall);
  }
  if (vLay > 0 && vLay < 3) gShut *= 1. - .6 * vExtra.w;
  gRough = mix(.62, .92, min(1., (m.r * (1. - arm) + m.g * (1. - leg)))) - .06 * gSkin;
  gBump *= .7 * (1. - max(leg, arm));
  return vec4(c, 1.);
}
`;
const BUMP = /* glsl */ `
#define FLIP 1.
{
  float reach = length(vViewPosition), nearby = 1. - smoothstep(2.5, 6.5, reach), folds = uSharp * (1. - smoothstep(14., 24., reach));
  if (folds > 0. && vTag < 2) {
    float layer = who(0).y * 2.;
    vec2 d = gSlot.y < 1. ? vec2(texture(uFold, vec3(vAt, layer)).r, texture(uFold, vec3(vAt, layer + 1.)).r) : vec2(.5);
    if (gSlot.y > 0.) d = mix(d, texture(uBump, vec3(vAt.x * 1.6666667, vAt.y, gSlot.x), -.3).rg, gSlot.y);
    d = (d - .50196) * 2. * folds * (1. - .92 * gBare);
    if (vTag == 0) {
      float cloth = (1. - gSkin) * (1. - gBare), dent = length(d);
      diffuseColor.rgb *= 1. - (1. - gSlot.y) * cloth * (.5 * smoothstep(.1, .75, dent) - .1 * smoothstep(.12, .0, dent));
      d *= mix(2.2 - gSlot.y * .85 * smoothstep(4.5, 1.5, reach), .95, gSkin);
    } else d *= who(7).z < 0. ? .0 : .85;     // curls are drawn, not pressed in: the partings of the picture lay across them
    vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition), a0 = cross(q1, normal), a1 = cross(normal, q0);
    vec2 s0 = dFdx(vAt) * vec2(1280., 768.), s1 = dFdy(vAt) * vec2(1280., 768.);
    vec3 T = a0 * s0.x + a1 * s1.x, U = a0 * s0.y + a1 * s1.y;
    float size = max(dot(T, T), dot(U, U));
    if (size > 0.) normal = normalize((T * d.x + U * d.y * FLIP) * inversesqrt(size) * faceDirection + normal);
    float near = (1. - smoothstep(7., 13., reach)) * (1. - gSkin) * (1. - gBare), amp;
    if (vTag == 0 && near > 0.) {
      vec2 seed = vec2(who(6).z * 37., who(6).z * 91.);
      vec3 px = dFdx(vRest), py = dFdy(vRest);
      vec2 ex = dFdx(vExtra.yz), ey = dFdy(vExtra.yz);
      float h = ruck(vRest, vExtra.yz, seed, amp);
      if (amp * near > .0001) {
        float spare;
        vec2 dh = vec2(ruck(vRest + px, vExtra.yz + ex, seed, spare), ruck(vRest + py, vExtra.yz + ey, seed, spare)) - h;
        vec3 r1 = cross(q1, normal), r2 = cross(normal, q0);
        float det = dot(q0, r1) * faceDirection;
        normal = normalize(abs(det) * normal - sign(det) * near * (dh.x * r1 + dh.y * r2));
        diffuseColor.rgb *= 1. - near * 95. * max(0., amp * .55 - h) + near * 18. * h;
      }
    }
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

// What the street leaves on somebody who has met it: dust. w: 0 nothing, up to 1 thick.
const SCUFF = /* glsl */ `
void scuff(inout vec3 c) {
  if (vTag > 1) return;
  for (int i = 0; i < ${MARKS}; i++) {
    vec4 m = texelFetch(uWho, ivec2(i, vId + textureSize(uWho, 0).y / 2), 0);
    if (m.w <= 0.) return;
    float k = fract(m.w) / .99; vec3 d = vRest - m.xyz; float r = length(d);
    if (r > .24) continue;
    float n = blot(vec2(vRest.x + vRest.z, vRest.y) * 31.) * .5 + blot(vec2(vRest.x - vRest.z, vRest.y * 1.6) * 88.) * .5, a = k * smoothstep(.24, .05, r + (n - .5) * .2) * (.35 + .65 * smoothstep(.28, .62, n));
    c = mix(c, vec3(.43, .385, .32) * (.75 + .5 * n), a * .8); gRough = mix(gRough, .97, a);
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
  near = { value: blank() as T.Texture };
  bump = { value: blank() as T.Texture };
  slots = Array.from({ length: 32 }, () => new T.Vector2());
  worn = new Map<number, number>();

  /** scuffs: ten places a person, [x, y, z] as they stand at rest and kind + strength; only made when asked for */
  marks: { image: { data: Float32Array }; needsUpdate: boolean } | null = null;

  constructor(max: number, people: number, atlas: T.Texture, mask: T.Texture, cloth = false, scuffed = false) {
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
    this.rows = new Float32Array(max * TEXELS * 4 * (scuffed ? 2 : 1));
    this.who = new T.DataTexture(this.rows, TEXELS, max * (scuffed ? 2 : 1), T.RGBAFormat, T.FloatType);
    const tall = people + (cloth ? Math.ceil(people / 11) : 0);
    this.joints = new Float32Array(tall * BONES * 12);
    this.pose = new T.DataTexture(this.joints, BONES * 3, tall, T.RGBAFormat, T.FloatType);
    this.past = new T.DataTexture(this.joints.slice(), BONES * 3, tall, T.RGBAFormat, T.FloatType);
    this.who.needsUpdate = this.pose.needsUpdate = this.past.needsUpdate = true;
    // the scuffs lie in the lower half of the same texture: the people already use every texture unit there is
    if (scuffed) { const { who } = this; this.marks = { image: { data: this.rows.subarray(max * TEXELS * 4) }, get needsUpdate() { return false; }, set needsUpdate(on: boolean) { who.needsUpdate = on; } }; }
    const self = this as unknown as { _indirectTexture: T.DataTexture; _multiDrawBytesPerElement: number };
    self._multiDrawBytesPerElement = 4;
    this.ids = self._indirectTexture;
    const uniforms = { uPose: { value: this.pose }, uWho: { value: this.who }, uAtlas: { value: atlas }, uMask: { value: mask }, uFine: this.fine, uFold: this.fold, uNear: this.near, uBump: this.bump, uSlot: { value: this.slots }, uSharp: this.sharp, uFlick: this.flick, uPast: { value: this.past }, uSeen: motion.seen, uWide: motion.size, uCarry: motion.on }, pre = cloth ? "#define CLOTH\n" : "";
    material.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader
        .replace("#include <batching_pars_vertex>", `#include <batching_pars_vertex>\n${pre}#define DRESSED\n${COMMON}`)
        .replace("#include <batching_vertex>", BATCH)
        .replace("#include <beginnormal_vertex>", "vec3 objectNormal = gNor;")
        .replace("#include <begin_vertex>", "vec3 transformed = gPos;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <map_pars_fragment>", pre + PAINT + (scuffed ? SCUFF : ""))
        .replace("#include <map_fragment>", scuffed ? "diffuseColor = paint(); scuff(diffuseColor.rgb);" : "diffuseColor = paint();")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gRough;")
        .replace("#include <normal_fragment_maps>", BUMP)
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
 reflectedLight.directSpecular *= gDull; reflectedLight.indirectSpecular *= gDull;     // nostrils and the ground of thick hair are holes: no sky shines in them
#if NUM_DIR_LIGHTS > 0
 { vec3 sun = directionalLights[0].direction; float turn = dot(normal, sun), back = pow(saturate(.5 - .5 * dot(geometryViewDir, sun)), 2.), rim = pow(1. - saturate(dot(normal, geometryViewDir)), 3.);
   // red light goes furthest round the edge of a shade on skin
   reflectedLight.directDiffuse *= 1. + vec3(.34, .07, 0.) * gSkin * smoothstep(0., .22, turn) * (1. - smoothstep(.22, .62, turn));
   // skin and cloth take part of the light in: neither gets as bright in full sun as paint of its colour
   reflectedLight.directDiffuse *= 1. - mix(.24, .38, gSkin) * saturate(turn);
   // fuzz and down catch the sun from behind: wide, faint and broken, never a line
   { float lit = 1.;
#ifdef DAYLIT
     lit = smoothstep(.15, .7, daySun);
#endif
     float worn_ = smoothstep(.25, .8, blot(vRest.xy * 38. + vRest.z * 23.)) * .7 + .3;
     reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * mix(vec3(.16), vec3(.2, .11, .07), gSkin) * rim * worn_ * back * smoothstep(-.5, .1, turn) * lit * (vTag == 4 ? .3 : 1.); }
   // matt stuff does not turn to varnish when it is seen along its surface, against the light
   reflectedLight.directSpecular *= 1. - .8 * saturate(-dot(geometryViewDir, sun) * 1.3) * (vTag == 4 ? 0. : 1.);
   // in shade skin keeps its warmth
   reflectedLight.indirectDiffuse *= mix(vec3(1.), vec3(1.2, 1.05, .9), gSkin) * (1. + .5 * rim * back);
#ifdef DAYLIT
   // what faces the bright side of a place stands out from what turns away: that gives a body its round shape where no sun gets to
   float push = length(dayLean); if (push > 0.) { float to = dot(normalize((vec4(normal, 0.) * viewMatrix).xyz), dayLean / push); reflectedLight.indirectDiffuse *= mix(1., mix(.58, 1.38, saturate(to * .62 + .38)), smoothstep(.04, .3, push)); }
#endif
 }
 { vec3 al = diffuseColor.rgb; reflectedLight.indirectDiffuse *= max(vec3(gShut), ((gShut * (2.0404 * al - .3324) - (4.7951 * al - .6417)) * gShut + (2.7552 * al + .6903)) * gShut); }     // light goes to and fro in a fold and takes on its colour
 reflectedLight.indirectSpecular *= gShut; reflectedLight.directDiffuse *= .5 + .5 * gShut;
 if (gSkin > 0.) {     // open shade: what the sun does not reach. Dark skin shows its shape by the sky lying on it more than by its own colour
   vec3 W = vec3(.2126, .7152, .0722), up = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); float own = max(.004, dot(diffuseColor.rgb, W)), round = dot(reflectedLight.indirectDiffuse, W) / own, sun = dot(reflectedLight.directDiffuse, W) / own, shade = gSkin * round / (round + sun + .0001);
   float brow = pow(saturate(dot(normal, normalize(geometryViewDir + normalize(up + geometryViewDir * .55)))), 9.), edge = pow(1. - saturate(dot(normal, geometryViewDir)), 4.) * saturate(.5 + .5 * dot(normal, up));
   reflectedLight.indirectDiffuse *= 1. + SKIN_SHADE.x * shade * smoothstep(.3, .03, own);
   reflectedLight.indirectSpecular += vec3(.93, .98, 1.06) * round * SKIN_SHADE.y * shade * gDull * (brow + .5 * edge);
 }
#endif`)
        .replace("#include <dithering_fragment>", "#include <dithering_fragment>\n if (uCarry > 0.) gl_FragColor.a = carry(vNow, vWas, uWide);");
    };
    material.customProgramCacheKey = () => "people";
    const depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
    depth.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uniforms);
      s.vertexShader = s.vertexShader
        .replace("#include <batching_pars_vertex>", `#include <batching_pars_vertex>\n${pre}#define SHADE\n${COMMON}`)
        .replace("#include <batching_vertex>", BATCH)
        .replace("#include <begin_vertex>", "vec3 transformed = gPos - gNor * .012;");
      if (cloth) s.fragmentShader = s.fragmentShader.replace("void main() {", "varying float vGone;\nvoid main() {\n if (vGone > .004) discard;");
    };
    depth.customProgramCacheKey = () => "people-depth";
    this.customDepthMaterial = depth;
  }

  weld(list: Mesh[], position: Uint32Array, seat: Uint32Array, nap: Uint32Array) {
    const bytes = new Int8Array(nap.buffer).slice(), out = new Int8Array(nap.buffer), sum = new Float32Array(nap.length * 3), first = new Int32Array(nap.length), size = 1 << Math.ceil(Math.log2(Math.max(2, ...list.map((m) => m.verts)) * 2)), slots = new Int32Array(size);
    let v = 0;
    for (const m of list) {
      slots.fill(-1);
      for (let i = v; i < v + m.verts; i++) {
        const a = position[i * 2], b = position[i * 2 + 1] & 0xffff, tag = bytes[i * 4 + 3];
        let h = (Math.imul(a, 0x9e3779b1) ^ Math.imul(b + tag * 65537, 0x85ebca6b)) >>> 0;
        h = (h ^ (h >>> 15)) & (size - 1);
        while (slots[h] >= 0 && (position[slots[h] * 2] !== a || (position[slots[h] * 2 + 1] & 0xffff) !== b || bytes[slots[h] * 4 + 3] !== tag || bytes[slots[h] * 4] * bytes[i * 4] + bytes[slots[h] * 4 + 1] * bytes[i * 4 + 1] + bytes[slots[h] * 4 + 2] * bytes[i * 4 + 2] < 3200)) h = (h + 1) & (size - 1);
        const at = slots[h] < 0 ? (slots[h] = i) : slots[h];
        first[i] = at;
        for (let c = 0; c < 3; c++) sum[at * 3 + c] += bytes[i * 4 + c];
      }
      v += m.verts;
    }
    for (let i = 0; i < first.length; i++) {
      const at = first[i] * 3, l = 127 / Math.max(40, Math.hypot(sum[at], sum[at + 1], sum[at + 2]));
      seat[i] = seat[first[i]];
      for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.round(sum[at + c] * l);
      out[i * 4 + 3] = 0;
    }
    v = 0;
    for (const m of list) { if (m.nap) nap.set(m.nap, v); v += m.verts; }
  }

  // Many arms and legs were scanned inside a sleeve or a trouser leg and carry its creases. Where they go bare the creases must go: smooth the push direction and the depth to the limb along the surface.
  private limbs(list: Mesh[], position: Uint32Array, nap: Uint32Array, extra: Uint32Array, index: Uint32Array) {
    const way = new Int8Array(nap.buffer), ex = new Uint8Array(extra.buffer), tags = this.tagged(list);
    let [v, i] = [0, 0];
    for (const m of list) {
      const n = m.verts, of = new Int32Array(n), seen = new Map<number, number>(), own: number[] = [];
      const limb = (k: number) => tags[k] === 0 && ((ex[k * 4 + 2] > 12 && ex[k * 4 + 2] < 228) || (ex[k * 4 + 1] > 12 && ex[k * 4 + 1] < 238));
      if (!m.nap) for (let k = 0; k < n; k++) {
        of[k] = -1;
        if (!limb(v + k)) continue;
        const a = position[(v + k) * 2], key = a * 65536 + (position[(v + k) * 2 + 1] & 0xffff), at = seen.get(key);
        if (at === undefined) { seen.set(key, own.length); of[k] = own.length; own.push(v + k); } else of[k] = at;
      }
      if (own.length) {
        let a = new Float32Array(own.length * 5);
        own.forEach((k, q) => { for (let c = 0; c < 3; c++) a[q * 5 + c] = way[k * 4 + c] / 127; a[q * 5 + 3] = ex[k * 4 + 3]; a[q * 5 + 4] = 1; });
        for (let turn = 0; turn < 5; turn++) {
          const b = a.slice();
          for (let t = i; t < i + m.index.length; t += 3) for (let e = 0; e < 3; e++) {
            const p = of[index[t + e] - v], q = of[index[t + ((e + 1) % 3)] - v];
            if (p < 0 || q < 0 || p === q) continue;
            for (let c = 0; c < 5; c++) { b[p * 5 + c] += a[q * 5 + c] * 0.5; b[q * 5 + c] += a[p * 5 + c] * 0.5; }
          }
          for (let q = 0; q < own.length; q++) { const w = b[q * 5 + 4], l = Math.hypot(b[q * 5], b[q * 5 + 1], b[q * 5 + 2]) || 1; for (let c = 0; c < 3; c++) b[q * 5 + c] /= l; b[q * 5 + 3] /= w; b[q * 5 + 4] = 1; }
          a = b;
        }
        for (let k = 0; k < n; k++) if (of[k] >= 0) { const q = of[k] * 5; for (let c = 0; c < 3; c++) way[(v + k) * 4 + c] = Math.round(a[q + c] * 127); ex[(v + k) * 4 + 3] = Math.round(a[q + 3]); }
      }
      v += n;
      i += m.index.length;
    }
  }
  private tagged(list: Mesh[]) {
    const out = new Uint8Array(list.reduce((n, m) => n + m.verts, 0));
    let v = 0;
    for (const m of list) { const b = new Int8Array(m.words.buffer, m.words.byteOffset); for (let k = 0; k < m.verts; k++) out[v + k] = b[k * 28 + 11]; v += m.verts; }
    return out;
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
    const seat = rest[1].slice(), nap = rest[0].slice();
    this.weld(list, position, seat, nap);
    this.limbs(list, position, nap, rest[4], index);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Int16Array(position.buffer), 4, true));
    g.setAttribute("seat", new T.BufferAttribute(new Uint16Array(seat.buffer), 2, true));
    g.setAttribute("nap", new T.BufferAttribute(new Int8Array(nap.buffer), 4, true));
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

  private fill(pick: Int8Array, swap = false) {
    const self = this as unknown as { _multiDrawStarts: Int32Array; _multiDrawCounts: Int32Array; _multiDrawCount: number };
    const ids = this.ids.image.data as unknown as Uint32Array;
    let n = 0;
    let tris = 0;
    for (const [k, it] of this.items.entries()) {
      const lod = pick[it.person];
      if (lod < 0) continue;
      const r = it.lods[lod], worn = swap ? this.worn.get(k) ?? 0 : 0;
      if (!r || worn >= 1) continue;
      self._multiDrawStarts[n] = r.start;
      self._multiDrawCounts[n] = r.count;
      ids[n++] = worn > 0 ? k | (Math.max(1, Math.round(worn * 255)) << 12) | (1 << 20) : k;
      tris += r.count / 3;
    }
    self._multiDrawCount = n;
    this.ids.needsUpdate = true;
    return tris;
  }
  onBeforeRender = () => {
    this.flick.value = (this.flick.value + 5.588238) % 357.6;
    this.tris = this.fill(this.seen, true);
  };
  onBeforeShadow = () => {
    this.fill(this.shade);
  };
}

const waiting: ((now: boolean) => Promise<void>)[] = [];
const yieldTurn = () => new Promise<void>((done) => setTimeout(done, 0));
export const dress = async (now = false) => {
  for (const put of waiting.splice(0)) await put(now);
};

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
  waiting.push(async (now) => {
    let since = performance.now();
    for (let i = 0; i < maps.length; i++) {
      const map = maps[i];
      array.mipmapsAutoUpdate = i === maps.length - 1;
      renderer.copyTextureToTexture(new T.Texture(map as unknown as HTMLImageElement), array, null, new T.Vector3(0, 0, i));
      setTimeout(() => map.close(), 6000);
      if (!now && i < maps.length - 1 && performance.now() - since > 12) { await yieldTurn(); since = performance.now(); }
    }
  });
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
    setTimeout(() => map.close(), 6000);
  };
  const turn = () => new Promise<void>((done) => requestAnimationFrame(() => setTimeout(done)));
  for (const [i, name] of names.entries()) {
    const [a, b] = await Promise.all(["f", "n"].map(async (k) => { const r = await pull(`people/fine/${name}.${k}.webp`); if (!r.ok) throw new Error(`${r.status} ${name}`); return r.blob(); }));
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
