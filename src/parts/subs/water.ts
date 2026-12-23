import * as T from "three";

import type { Ctx } from "../../core/types";
import { shared } from "../moat/mats";
import { WL } from "./plan";

export const look = { uCave: { value: 0 }, uLamp: { value: 0 }, uDay: { value: 1 } };
export const ORDER = { veil: 890, sea: 900, hull: 904, cabin: 905, glass: 907, mist: 902 };

const FOG = /* glsl */ `
  uniform float uClock, uCave;
  vec3 deep(vec3 way) {
    float up = way.y;
    vec3 c = mix(vec3(0.008, 0.085, 0.115), vec3(0.018, 0.21, 0.25), smoothstep(-0.55, 0.15, up));
    c = mix(c, vec3(0.13, 0.56, 0.58), smoothstep(0.1, 0.95, up));
    return mix(c, vec3(0.0016, 0.007, 0.015) * (1.0 + max(up, 0.0)), uCave);
  }
  vec3 murk(vec3 c, vec3 p) {
    vec3 d = p - cameraPosition; float l = length(d);
    vec3 pass = exp(-l * mix(vec3(0.105, 0.052, 0.046), vec3(0.075, 0.065, 0.06), uCave));
    return c * pass + deep(d / max(l, 1e-3)) * (1.0 - pass);
  }`;

export const seaMaterial = (ctx: Ctx) => new T.ShaderMaterial({
  transparent: true, side: T.DoubleSide,
  uniforms: { ...shared, ...look, uCol: { value: ctx.tex("moat/rock_boulder_dry_color.webp", { srgb: true }) } },
  vertexShader: /* glsl */ `attribute vec4 aKind; attribute vec3 color; varying vec4 vKind; varying vec3 vP, vN, vC; varying vec2 vU; uniform float uClock;
    void main() {
      vKind = aKind; vC = color; vU = uv; vec3 p = position; float kind = aKind.z * 5.1;
      if (kind > 2.5 && kind < 3.5) { float h = max(uv.y, 0.0), t = uClock * 0.8 + aKind.x * 20.0 + position.x * 0.2; p.x += (sin(t + h * 1.1) * 0.14 + 0.05) * h * 0.55; p.z += cos(t * 0.8 + h * 0.9) * 0.09 * h * 0.55; }
      vP = p; vN = normal; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: /* glsl */ `varying vec4 vKind; varying vec3 vP, vN, vC; varying vec2 vU; uniform sampler2D uRip, uCol; uniform float uLamp;
    ${FOG}
    vec3 tri(vec3 p, vec3 w) { return texture2D(uCol, p.zy).rgb * w.x + texture2D(uCol, p.xz).rgb * w.y + texture2D(uCol, p.xy).rgb * w.z; }
    void main() {
      float kind = vKind.z * 5.1, dark = vKind.w; vec3 n = normalize(vN), view = normalize(cameraPosition - vP);
      if (dot(n, view) < 0.0 && (kind < 0.5 || kind > 1.5)) n = -n;
      bool sand = kind > 0.5 && kind < 1.5, leaf = kind > 2.5 && kind < 3.5, glow = kind > 3.5 && kind < 4.5, gold = kind > 4.5;
      vec3 w = pow(abs(n), vec3(4.0)); w /= w.x + w.y + w.z;
      vec3 a = tri(vP * 0.42 + vKind.x * 7.0, w) / vec3(0.392, 0.332, 0.262), b = tri(vP * 1.9 + 3.0, w) / vec3(0.392, 0.332, 0.262);
      float grain = dot(a, vec3(0.33)), fine = dot(b, vec3(0.33));
      vec3 c = vC;
      if (sand) {
        float wave = sin(vP.x * 5.0 + vP.z * 3.1 + (texture2D(uRip, vP.xz * 0.045).r - 0.5) * 16.0);
        n = normalize(n + vec3(0.36, 0.0, 0.22) * cos(asin(clamp(wave, -1.0, 1.0))) * sign(wave) * 0.45);
        c *= mix(0.72, 1.16, wave * 0.5 + 0.5) * mix(0.75, 1.2, fine * 0.5) * mix(0.8, 1.12, texture2D(uRip, vP.xz * 0.021).g);
      } else if (kind < 0.5) {
        c *= mix(vec3(1.0), a, 0.8) * mix(0.55, 1.2, fine * 0.55);
        float moss = smoothstep(0.35, 0.9, n.y + (grain - 1.0) * 0.6) * (1.0 - step(0.5, dark) * 0.7);
        c = mix(c, c * vec3(0.55, 0.95, 0.5) + vec3(0.0, 0.02, 0.01), moss * 0.7);
        vec3 crust = texture2D(uRip, vP.xz * 0.31 + vP.y * 0.2).rgb; c = mix(c, vec3(0.34, 0.12, 0.17), smoothstep(0.56, 0.66, crust.r) * 0.45 * (1.0 - dark));
      } else if (leaf) { c *= mix(0.55, 1.25, smoothstep(0.0, 4.0, vU.y)) * (0.8 + 0.4 * abs(sin(vU.x * 3.14159))); }
      else if (!glow && !gold) { c *= mix(0.55, 1.3, fine * 0.5); }
      if (!leaf && !glow) { float h = grain * 0.05 + fine * 0.022; vec3 sx = dFdx(vP), sy = dFdy(vP), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1); n = normalize(abs(det) * n - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2) * exp(-distance(vP, cameraPosition) * 0.12)); }
      vec3 day = vec3(0.30, 0.86, 0.92) * exp(min(vP.y - (${WL.toFixed(2)}), 0.0) * 0.11);
      float net = min(texture2D(uRip, vP.xz * 0.16 + vec2(uClock * 0.012, vP.y * 0.05)).b, texture2D(uRip, vP.zx * 0.13 + vec2(-uClock * 0.01, vP.y * 0.05)).b);
      net += texture2D(uRip, vP.xz * 0.075 - uClock * 0.006).b * 0.35;
      vec3 sun = day * (0.36 + 0.62 * max(n.y, 0.0) + 0.16 * n.x) + vec3(0.75, 1.0, 0.92) * net * 2.6 * max(n.y * 0.8 + 0.2, 0.0) * exp((vP.y - (${WL.toFixed(2)})) * 0.12);
      if (leaf) sun += day * 0.5;
      vec3 to = cameraPosition - vP; float l = length(to);
      vec3 lamp = vec3(1.0, 0.86, 0.62) * (max(dot(n, to / l), 0.0) * 0.8 + 0.2) * uLamp / (1.0 + l * l * 0.07);
      vec3 lit = c * (sun * 1.35 * mix(1.0, 0.03, dark) + lamp * mix(0.45, 0.6, uCave));
      if (gold) { vec3 h = normalize(view + normalize(vec3(0.2, 1.0, 0.3))); lit = lit * 1.3 + vC * pow(max(dot(n, h), 0.0), 18.0) * 3.0 + vC * 0.12; }
      if (glow) { float beat = 0.72 + 0.28 * sin(uClock * 1.1 + vKind.x * 30.0); lit += vC * beat * (0.28 + 1.2 * pow(1.0 - abs(dot(n, view)), 1.5)) * 1.25; }
      gl_FragColor = vec4(murk(lit, vP), 1.0);
    }`,
});

export const veilMaterial = () => new T.ShaderMaterial({
  transparent: true, depthFunc: T.AlwaysDepth, side: T.DoubleSide, uniforms: { ...shared, ...look },
  vertexShader: "varying vec3 vWay; void main() { vec4 v = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0); vWay = transpose(mat3(viewMatrix)) * (v.xyz / v.w); gl_Position = vec4(position.xy, 0.5, 1.0); }",
  fragmentShader: /* glsl */ `varying vec3 vWay; uniform sampler2D uRip; ${FOG}
    void main() {
      vec3 w = normalize(vWay), c = deep(w); float lift = (${WL.toFixed(2)}) - cameraPosition.y;
      if (w.y > 0.02 && lift > 0.0 && uCave < 0.98) {
        float l = lift / w.y; vec2 p = cameraPosition.xz + w.xz * l;
        vec2 s = texture2D(uRip, p * 0.11 + uClock * 0.016).rg - 0.5 + (texture2D(uRip, p.yx * 0.27 - uClock * 0.021).rg - 0.5) * 0.7;
        float window = smoothstep(0.42, 0.8, w.y + (s.x + s.y) * 0.5), glint = pow(max(texture2D(uRip, p * 0.09 + s * 0.12 + uClock * 0.01).b, 0.0), 1.4);
        vec3 top = mix(vec3(0.03, 0.3, 0.33), vec3(0.62, 0.95, 0.98), window) * (0.8 + s.x) + vec3(0.8, 1.0, 0.9) * glint * 0.8;
        c = mix(c, top, exp(-l * 0.085) * (1.0 - uCave));
      }
      gl_FragDepth = 1.0; gl_FragColor = vec4(c, 1.0);
    }`,
});

export const fishMaterial = () => new T.ShaderMaterial({
  transparent: true, side: T.DoubleSide, uniforms: { ...shared, ...look },
  vertexShader: /* glsl */ `attribute vec4 aHome, aWay, aSwim; attribute vec3 aSkin, aBand; varying vec3 vP, vN, vL, vSkin, vBand; varying float vType; uniform float uClock;
    vec3 at(float t) { float a = t * aSwim.x / max(aWay.x, 0.5) + aSwim.y; return aHome.xyz + vec3(cos(a) * aWay.x, sin(a * 1.7 + aSwim.y * 3.0) * aWay.y, sin(a) * aWay.z); }
    void main() {
      vec3 here = at(uClock), next = at(uClock + 0.12), f = normalize(next - here + 1e-5), side = normalize(cross(vec3(0.0, 1.0, 0.0), f)), up = cross(f, side);
      vec3 p = position; float beat = uClock * (5.0 + 3.0 * aSwim.x) + aSwim.y * 9.0;
      p.x += sin(beat - p.z * 5.5) * 0.09 * (0.25 + (0.5 - p.z)) ;
      p.y *= aSwim.z; vL = position; vType = aSwim.w; vSkin = aSkin; vBand = aBand;
      vP = here + (side * p.x + up * p.y + f * p.z) * aHome.w;
      vN = normalize(side * normal.x * aSwim.z + up * normal.y + f * normal.z);
      gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
    }`,
  fragmentShader: /* glsl */ `varying vec3 vP, vN, vL, vSkin, vBand; varying float vType; ${FOG}
    void main() {
      vec3 n = normalize(vN), view = normalize(cameraPosition - vP); if (dot(n, view) < 0.0) n = -n;
      float z = vL.z, y = vL.y; vec3 c = vSkin;
      if (vType < 0.5) c = mix(c, vBand, smoothstep(0.02, 0.0, abs(abs(z - 0.02) - 0.13) - 0.03));
      else if (vType < 1.5) c = mix(c, vBand, smoothstep(0.03, 0.0, abs(y - 0.02) - 0.025));
      else if (vType < 2.5) c = mix(c, vBand, smoothstep(-0.18, -0.26, z));
      else c = mix(c, vBand, smoothstep(0.3, 0.7, sin(z * 60.0 + y * 20.0)) * 0.5);
      c *= mix(0.8, 1.15, smoothstep(0.35, 0.6, fract(z * 26.0 + (mod(floor(y * 34.0), 2.0)) * 0.5)));
      c = mix(c, c * 0.55 + 0.25, smoothstep(0.0, -0.18, y) * 0.5);
      if (abs(vL.x) > 0.02 && length(vec2(z - 0.36, y - 0.035)) < 0.026) c = vec3(0.004); else if (abs(vL.x) > 0.02 && length(vec2(z - 0.36, y - 0.035)) < 0.04) c = vec3(0.7, 0.62, 0.4);
      vec3 lit = c * (vec3(0.45, 0.9, 0.95) * (0.62 + 0.6 * n.y) + 0.12) * 1.35 * (1.0 - uCave * 0.9) + vec3(0.6, 0.9, 0.9) * pow(max(dot(n, normalize(view + vec3(0.0, 1.0, 0.0))), 0.0), 24.0) * 0.5 * (1.0 - uCave);
      gl_FragColor = vec4(murk(lit, vP), 1.0);
    }`,
});

export const jellyMaterial = () => new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { ...shared, ...look },
  vertexShader: /* glsl */ `attribute vec4 aHome; attribute vec3 aSkin; varying vec3 vP, vN, vSkin; varying float vH; uniform float uClock;
    void main() { float t = uClock * 0.9 + aHome.x * 3.0, pulse = sin(t * 1.6); vec3 p = position; vH = p.y;
      if (p.y > -0.02) p.xz *= 1.0 + 0.14 * pulse * (1.0 - p.y); else { p.x += sin(t * 1.3 + p.y * 5.0 + p.z * 9.0) * 0.09 * -p.y; p.z += cos(t + p.y * 4.0) * 0.08 * -p.y; }
      vP = aHome.xyz + p * aHome.w + vec3(sin(t * 0.21) * 0.5, sin(t * 0.33) * 0.35 + pulse * 0.05, cos(t * 0.17) * 0.5); vN = normal; vSkin = aSkin; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0); }`,
  fragmentShader: /* glsl */ `varying vec3 vP, vN, vSkin; varying float vH; ${FOG}
    void main() { vec3 view = normalize(cameraPosition - vP); float rim = pow(1.0 - abs(dot(normalize(vN), view)), 1.6), l = distance(vP, cameraPosition); float a = vH > -0.02 ? 0.10 + rim * 0.85 + 0.35 * smoothstep(0.02, 0.0, abs(fract(atan(vN.z, vN.x) * 2.546) - 0.5) - 0.06) * 0.5 : 0.32 * exp(vH * 0.8); gl_FragColor = vec4(vSkin * a * exp(-l * 0.07) * 1.5, 1.0); }`,
});

export const bubbleMaterial = () => new T.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { ...shared, ...look, uPlace: { value: new T.Vector3() }, uRush: { value: 0 } },
  vertexShader: /* glsl */ `attribute vec4 aHome; varying vec2 vQ; varying float vA; uniform float uClock, uRush; uniform vec3 uPlace;
    void main() { bool own = aHome.w > 5.0; float size = own ? aHome.w - 10.0 : aHome.w, rise = fract(aHome.y + uClock * (0.09 + size * 1.2));
      vec3 c = own ? uPlace + vec3(aHome.x, -3.0 + rise * 5.5, aHome.z) : vec3(aHome.x, ${(WL - 6).toFixed(2)} + rise * 5.8, aHome.z);
      c.x += sin(uClock * 2.0 + aHome.y * 40.0 + rise * 14.0) * 0.07; c.z += cos(uClock * 1.7 + aHome.y * 30.0 + rise * 11.0) * 0.07;
      vA = own ? uRush : 1.0; vQ = position.xy; vec4 v = viewMatrix * vec4(c, 1.0); float near = smoothstep(0.25, 0.6, -v.z); v.xy += position.xy * size * (0.7 + rise * 0.6) * near * step(0.01, vA); vA *= exp(v.z * 0.09); gl_Position = projectionMatrix * v; }`,
  fragmentShader: /* glsl */ `varying vec2 vQ; varying float vA; void main() { float r = length(vQ); if (r > 1.0) discard; float rim = smoothstep(0.55, 0.95, r) * smoothstep(1.0, 0.94, r), spot = smoothstep(0.24, 0.1, length(vQ - vec2(-0.35, 0.45))), low = smoothstep(0.4, 0.1, length(vQ - vec2(0.3, -0.5))); gl_FragColor = vec4(vec3(0.6, 0.95, 0.95) * (rim + spot * 1.6 + low * 0.35), (rim * 0.65 + spot * 0.9 + low * 0.25 + 0.05) * vA); }`,
});

export const rayMaterial = () => new T.ShaderMaterial({
  transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { ...shared, ...look },
  vertexShader: "varying vec2 vU; varying vec3 vP; void main() { vU = uv; vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
  fragmentShader: "varying vec2 vU; varying vec3 vP; uniform sampler2D uRip; uniform float uClock, uCave; void main() { float l = distance(vP, cameraPosition), a = texture2D(uRip, vec2(vU.x * 0.23, uClock * 0.006)).r * texture2D(uRip, vec2(vU.x * 0.11 + 0.4, uClock * 0.009)).g; a = smoothstep(0.24, 0.42, a) * smoothstep(0.0, 0.16, vU.y) * pow(vU.y, 0.7) * smoothstep(1.5, 5.0, l) * exp(-l * 0.075) * smoothstep(0.0, 0.12, fract(vU.x / 6.0)) * smoothstep(1.0, 0.88, fract(vU.x / 6.0)); gl_FragColor = vec4(vec3(0.3, 0.75, 0.68) * a * 0.42 * (1.0 - uCave), 1.0); }",
});

export const cabinMaterial = (ctx: Ctx) => new T.ShaderMaterial({
  transparent: true, side: T.DoubleSide, uniforms: { ...shared, ...look, uShift: { value: new T.Vector3() }, uDay: { value: 1 }, uGrit: { value: ctx.tex("upper/tex/painted_plaster_wall_color.webp") } },
  vertexShader: "attribute vec4 aKind; attribute vec3 color; varying vec4 vKind; varying vec3 vP, vL, vN, vC, vW, vEye; void main() { vKind = aKind; vC = color; vP = position; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; vL = (modelMatrix * vec4(position, 1.0)).xyz; vN = normal; vW = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(vL, 1.0); }",
  fragmentShader: /* glsl */ `varying vec4 vKind; varying vec3 vP, vL, vN, vC, vW, vEye; uniform sampler2D uGrit; uniform float uDay, uCave, uClock; uniform vec3 uShift;
    float web(vec2 p) { return texture2D(uGrit, p).g; }
    vec3 bulb(vec3 p, vec3 n, vec3 view, vec3 at, vec3 c, float shine) { vec3 d = at - p; float l = length(d); d /= l; return c * ((max(dot(n, d), 0.0) * 0.85 + 0.12) + shine * pow(max(dot(n, normalize(d + view)), 0.0), 40.0) * 5.0) / (0.35 + l * l * 1.5); }
    void main() {
      float kind = vKind.z * 5.1; vec3 n = normalize(vN), w = normalize(vW), eye = normalize(cameraPosition - vL); if (dot(w, eye) < 0.0) { w = -w; n = -n; }
      vec3 view = normalize(vEye - vP), pw = vP + uShift, a = pow(abs(n), vec3(4.0)); a /= a.x + a.y + a.z;
      float grit = web(pw.zy * 0.9) * a.x + web(pw.xz * 0.9) * a.y + web(pw.xy * 0.9) * a.z, wide = web(pw.zy * 0.17 + 0.3) * a.x + web(pw.xz * 0.17) * a.y + web(pw.xy * 0.17) * a.z;
      bool metal = kind > 0.5 && kind < 1.5, gloss = kind > 1.5 && kind < 2.5, lit = kind > 3.5;
      float shine = metal ? 1.0 : gloss ? 0.5 : 0.1;
      vec3 c = vC * mix(0.72, 1.2, grit) * mix(0.75, 1.15, wide);
      if (vP.y < -1.0) c *= mix(0.55, 1.0, smoothstep(-1.2, -1.0, vP.y));
      float below = smoothstep(0.75, 0.5, vP.y);
      vec3 warm = vec3(1.0, 0.72, 0.42) * 0.5, sum = vec3(0.0);
      sum += bulb(vP, n, view, vec3(0.0, 0.5, -2.7), warm, shine) + bulb(vP, n, view, vec3(0.0, 0.5, -1.95), warm, shine) + bulb(vP, n, view, vec3(0.0, 0.5, 0.75), warm, shine);
      vec3 sea = mix(vec3(0.12, 0.46, 0.60), vec3(0.01, 0.05, 0.10), uCave); float s = vP.x < 0.0 ? -1.0 : 1.0, z = clamp(floor(vP.z + 0.2) + 0.3, -2.7, 0.3);
      for (int i = 0; i < 2; i++) { float e = i == 0 ? s : -s; sum += bulb(vP, n, view, vec3(e * 1.5, -0.4, z), sea * 1.15, shine * 0.3); }
      sum *= below; sum += vec3(0.035, 0.032, 0.028) * below;
      vec3 sky = mix(vec3(0.05, 0.30, 0.33) * (1.0 - uCave * 0.93), vec3(0.62, 0.72, 0.85), uDay), sun = vec3(1.9, 1.6, 1.25) * uDay;
      float open = smoothstep(0.6, 1.3, vP.y);
      vec3 tower = sky * (0.42 + 0.4 * w.y) * mix(0.35, 1.0, open) + sun * max(dot(w, normalize(vec3(-0.62, 0.62, 0.55))), 0.0) * smoothstep(1.28, 1.36, vP.y) * 0.8 + bulb(vP, n, view, vec3(0.0, 1.88, -0.35), warm * (0.7 - 0.3 * uDay), shine);
      tower += shine * sky * pow(1.0 - max(dot(w, eye), 0.0), 3.0);
      float stair = smoothstep(1.0, 1.4, vP.z); sum += stair * below * uDay * vec3(0.5, 0.55, 0.6) * (0.4 + 0.6 * max(n.y, 0.0)) * smoothstep(-1.4, 0.7, vP.y);
      sum += tower * (1.0 - below);
      vec3 o = c * sum * 1.15; if (lit) o = vC * 2.6;
      gl_FragColor = vec4(o, 1.0);
    }`,
});

export const glassMaterial = () => new T.ShaderMaterial({
  transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...look },
  vertexShader: "varying vec3 vL, vW; void main() { vL = (modelMatrix * vec4(position, 1.0)).xyz; vW = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * vec4(vL, 1.0); }",
  fragmentShader: `#define WATER ${WL.toFixed(3)}
    varying vec3 vL, vW; uniform float uDay, uCave; void main() { if (vL.y < WATER && cameraPosition.y > WATER) { float k = WATER - vL.y; gl_FragColor = vec4(mix(vec3(0.16, 0.36, 0.36), vec3(0.015, 0.12, 0.14), smoothstep(0.0, 0.3, k)) + smoothstep(0.018, 0.004, k) * 0.35, 0.95); return; } float f = pow(1.0 - abs(dot(normalize(vW), normalize(cameraPosition - vL))), 3.0); gl_FragColor = vec4(mix(vec3(0.06, 0.2, 0.22), vec3(0.6, 0.72, 0.85), uDay) * (1.0 - uCave * 0.8), 0.035 + 0.45 * f); }`,
});
