import * as T from "three";

const vertex = /* glsl */ `
  attribute vec3 color, aMat, aLit; varying vec3 vTone, vMat, vLit, vHere, vFace; varying vec2 vRun; uniform float uTime;
  void main() {
    vTone = color; vMat = aMat; vLit = aLit; vRun = uv; vFace = normal; vec3 p = position;
    if (aMat.y > 4.5 && aMat.y < 5.5) { float a = uTime * 0.011, c = cos(a), s = sin(a); mat2 m = mat2(c, s, -s, c); p.xz = m * (p.xz - vec2(135.0, -47.0)) + vec2(135.0, -47.0); vFace.xz = m * vFace.xz; }
    if (aMat.y > 9.5 && aMat.y < 10.5) p.x += mod(uv.x + uTime * aMat.z, uv.y);
    vHere = p; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;
const kit = /* glsl */ `
  varying vec3 vTone, vMat, vLit, vHere, vFace; varying vec2 vRun; uniform float uTime;
  float hash(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13 + p.y * 3.7); }
  float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
  float fbm(vec2 p) { return noise(p) * 0.5 + noise(p * 2.03 + 7.1) * 0.27 + noise(p * 4.1 + 3.3) * 0.15 + noise(p * 8.3) * 0.08; }
  float past(float d, float w) { return clamp(d / max(w, 1e-5) + 0.5, 0.0, 1.0); }
  float stars(vec2 p, float share) { vec2 i = floor(p), f = fract(p) - 0.5; float w = max(length(vec2(dFdx(p.x), dFdy(p.y))) * 1.2, 0.035), d = length(f - (vec2(hash(i), hash(i + 19.7)) - 0.5) * 0.6), k = hash(i + 5.3);
    return step(1.0 - share, k) * smoothstep(w, w * 0.2, d) * min(1.0, 0.006 / (w * w)) * (0.4 + 0.6 * hash(i + 2.2)) * (0.8 + 0.2 * sin(uTime * (0.6 + k) + k * 90.0)); }
  vec3 bed(float s, float o) {
    float w = max(fwidth(s), 1e-4), h = max(fwidth(o), 1e-4), a = abs(o);
    vec3 c = vec3(0.17, 0.165, 0.155) * (0.8 + 0.4 * noise(vec2(s * 1.3, o * 3.0)));
    c *= 1.0 - 0.45 * past(0.095 - abs(a - 0.455), h) - 0.5 * past(0.02 - abs(mod(s, 6.0) - 3.0), w);
    c = mix(c, vec3(0.42, 0.42, 0.43), past(0.045 - abs(a - 0.62), h));
    c = mix(c, vec3(0.3, 0.29, 0.26), past(0.2 - a, h) * 0.6);
    float t = abs(mod(s, 2.74) - 1.37);
    c = mix(c, vec3(0.045), past(0.17 - a, h) * past(0.4 - t, w)); return mix(c, vec3(0.1), past(0.09 - a, h) * past(0.13 - t, w));
  }`;
const end = "gl_FragColor = vec4(col, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}";

export const inside = (time: { value: number }, map: T.Texture) => new T.ShaderMaterial({
  side: T.DoubleSide, uniforms: { uTime: time, uMap: { value: map } }, vertexShader: vertex,
  fragmentShader: /* glsl */ `${kit}
  uniform sampler2D uMap; float blockLit(vec2 g) { return hash(floor(g)); }
  void main() {
    float mode = floor(vMat.y + 0.5), rough = vMat.x, glow = vMat.z; vec2 r = vRun; vec3 base = vTone, lit = vLit, more = vec3(0.0), N = normalize(vFace), V = normalize(cameraPosition - vHere);
    if (dot(N, V) < 0.0 && mode != 5.0) N = -N;
    float far = length(cameraPosition - vHere);
    if (mode == 1.0) {
      float w = max(fwidth(r.x), 1e-4), h = max(fwidth(r.y), 1e-4), k = floor(r.x / 1.2);
      base *= 0.86 + 0.2 * hash(vec2(k, 3.0)); base *= 1.0 - 0.6 * past(0.012 - abs(mod(r.x, 1.2) - 0.6), w) - 0.45 * past(0.012 - abs(mod(r.y, 1.05) - 0.98), h);
      vec2 q = vec2(abs(mod(r.x + 0.6, 1.2) - 0.6) - 0.07, abs(mod(r.y, 0.35) - 0.17)); base *= 1.0 + 0.6 * past(0.016 - length(q), w + h);
      base *= 0.8 + 0.4 * fbm(r * vec2(1.7, 0.7)); base *= 0.72 + 0.28 * smoothstep(0.0, 0.7, r.y);
    } else if (mode == 2.0) base = bed(r.x, r.y);
    else if (mode == 3.0) {
      vec2 g = r * vec2(11.0, 13.0), f = fract(g); float w = max(fwidth(g.x), fwidth(g.y)), on = blockLit(g + floor(vTone.g * 91.0) * 17.0), pane = step(0.22, f.x) * step(f.x, 0.8) * step(0.25, f.y) * step(f.y, 0.78);
      vec3 hue = mix(vec3(1.0, 0.66, 0.32), vec3(0.62, 0.85, 1.0), step(0.72, hash(floor(g) + 4.0))); float keep = clamp(1.6 - w * 1.6, 0.0, 1.0);
      more = hue * step(0.52, on) * (0.45 + on) * mix(0.33, pane, keep) * 0.85 * step(abs(vFace.y), 0.5); base *= 0.6 + 0.4 * (1.0 - pane * keep);
    } else if (mode == 4.0) {
      more = vec3(0.8, 0.88, 1.0) * (stars(r * 1.6, 0.16) * 0.8 + stars(r * 0.7 + 9.0, 0.12) * 1.7);
      float band = exp(-pow((r.y - 12.0 - 4.0 * sin(r.x * 0.07)) / 4.5, 2.0)), cloud = fbm(r * vec2(0.22, 0.3)); more += band * cloud * cloud * vec3(0.1, 0.075, 0.17); more += band * vec3(0.9, 0.85, 1.0) * stars(r * 3.1, 0.22) * 0.5;
    } else if (mode == 5.0) {
      float t = uTime * 0.006, y = r.y, sun = max(0.0, dot(N, normalize(vec3(-0.55, 0.35, 0.6)))), q = fbm(vec2(r.x * 9.0 + t + fbm(vec2(r.x * 14.0, y * 7.0)) * 0.5, y * 5.0));
      vec3 c = mix(base, base.zyx, 0.55 * smoothstep(0.35, 0.65, noise(vec2(y * 9.0, 2.0) + q * 0.7))); c *= 0.65 + 0.7 * q;
      more = c * (sun * 1.5 + 0.02) + base * pow(1.0 - abs(dot(N, V)), 3.0) * (0.12 + sun) * 0.6; base = vec3(0.0);
    } else if (mode == 6.0) {
      vec2 w = max(fwidth(r), vec2(1e-4)), m = abs(mod(r, 4.0) - 2.0); base *= 0.78 + 0.34 * fbm(r * 0.8) - 0.22 * smoothstep(0.62, 0.8, fbm(r * 0.5 + 11.0)); base *= 1.0 - 0.45 * max(past(0.015 - m.x, w.x), past(0.015 - m.y, w.y));
      vec3 R = reflect(-V, N); lit *= 1.0 + 0.7 * pow(1.0 - max(dot(N, V), 0.0), 3.0);
    } else if (mode == 7.0) {
      vec2 g = r / 2.2, f = fract(g) - 0.5, i = floor(g); vec2 a = abs(f); float w = max(fwidth(g.x), fwidth(g.y)), road = max(past(a.x - 0.42, w), past(a.y - 0.42, w)); base = mix(vec3(0.035, 0.05, 0.05), vec3(0.03, 0.03, 0.036), road);
      for (int k = 0; k < 2; k++) { vec2 p = k == 0 ? r : r.yx, h = p / 2.2 + 0.5; float lane = floor(h.y), o = (fract(h.y) - 0.5) * 2.2, dir = o > 0.0 ? 1.0 : -1.0, x = p.x * 1.6 - dir * uTime * (0.55 + 0.4 * hash(vec2(lane, 2.0))) + lane * 3.7, cell = floor(x), d = length(vec2((fract(x) - 0.5) / 1.6, abs(o) - 0.07));
        float z = max(fwidth(p.x) * 0.8, 0.02); more += step(0.45, hash(vec2(cell, lane * 2.0 + dir))) * smoothstep(z * 1.6, 0.0, d) * min(1.0, 0.0011 / (z * z)) * (dir > 0.0 ? vec3(1.5, 1.25, 0.9) : vec3(1.4, 0.16, 0.08)) * 1.3; }
      vec2 e = abs(fract(g * 5.0) - 0.5) / 5.0; float z = max(w * 0.9, 0.011), dot2 = min(length(vec2(a.x - 0.405, e.y)), length(vec2(a.y - 0.405, e.x))); more += vec3(1.0, 0.62, 0.28) * (smoothstep(z, z * 0.3, dot2) * min(1.6, 0.0003 / (z * z)) + road * 0.03 * (0.6 + 0.8 * noise(r * 3.0)));
    } else if (mode == 8.0) {
      more = mix(vec3(0.42, 0.15, 0.09), vec3(0.012, 0.018, 0.06), smoothstep(0.0, 6.0, r.y)) * 0.55 + vec3(0.8, 0.88, 1.0) * stars(r * 1.4, 0.14) * smoothstep(2.0, 6.0, r.y) * 0.8;
      float ridge = 0.9 + 1.5 * fbm(vec2(r.x * 0.16, 1.0)); more = mix(more, vec3(0.012, 0.012, 0.022), past(ridge - r.y, fwidth(r.y) * 2.0));
    } else if (mode == 9.0) {
      float span = vMat.z, x = mod(r.x - uTime * rough, span), car = fract(x / 0.55); if (x > 2.75 || car > 0.88) discard; more = vTone * (r.y > 0.5 ? 1.7 : 0.35); base = vec3(0.0); glow = 0.0; rough = 1.0;
    } else if (mode == 10.0) glow = 0.0;
    else if (mode == 11.0) base = texture2D(uMap, r).rgb;
    else base *= 0.9 + 0.2 * noise(r * 9.0);
    vec3 R = reflect(-V, N); float gloss = 1.0 - rough;
    vec3 col = base * lit + lit * gloss * (0.35 * smoothstep(0.45, 0.95, R.y) + 0.25 * smoothstep(0.12, 0.0, abs(R.y - 0.12)) + 0.5 * pow(1.0 - abs(dot(N, V)), 5.0)) * (0.4 + 0.6 * base) + more + vTone * glow * (mode == 9.0 ? 0.0 : 1.0);
    ${end}`,
});

export const speed = (time: { value: number }, run: { value: number }, from: number, to: number, low: boolean) => new T.ShaderMaterial({
  side: T.DoubleSide, uniforms: { uTime: time, uRun: run }, vertexShader: vertex,
  fragmentShader: /* glsl */ `uniform float uRun; ${kit}
  const int LAYERS = ${low ? 3 : 5};
  float hills(float x, float k) { return fbm(vec2(x, k * 13.7)); }
  vec3 lattice(float x, float e, float g) {
    float swell = 0.10 * sin(x * 0.11 + uRun * 0.1 + g) + 0.05 * sin(x * 0.31 - uTime * 0.5), y = (e + swell) * 7.0; vec2 q = vec2((x + uRun * 0.55) * 0.42, y), d = vec2(q.x + q.y * 0.5, q.x - q.y * 0.5), f = abs(fract(d) - 0.5); float w = max(fwidth(d.x), fwidth(d.y));
    float line = max(past(0.02 - (0.5 - f.x), w), past(0.02 - (0.5 - f.y), w)), halo = max(smoothstep(0.38, 0.5, f.x), smoothstep(0.38, 0.5, f.y)), knot = smoothstep(0.16, 0.02, length(0.5 - f)), wave = 0.5 + 0.5 * sin(x * 0.16 + uRun * 0.2 + e * 5.0), lit = step(0.8, hash(floor(d + 0.5)));
    vec3 hue = mix(vec3(1.0, 0.42, 0.1), vec3(0.85, 0.14, 0.42), wave); return vec3(0.02, 0.008, 0.03) + hue * (line * 0.8 + halo * halo * 0.16) * (0.35 + 0.9 * wave) + vec3(1.0, 0.85, 0.5) * knot * (0.3 + 1.6 * lit);
  }
  vec3 roadside(vec3 c, float x, float e, float g) {
    float u = x + uRun, w = fwidth(u), v = fwidth(e); c = mix(c, vec3(0.05, 0.047, 0.045), past(0.075 - e, v)); c = mix(c, vec3(1.0, 0.92, 0.75), past(0.008 - abs(e - 0.06), v));
    float post = past(0.09 - abs(mod(u, 4.0) - 2.0), w) * past(0.17 - e, v) * step(0.07, e); c = mix(c, mix(vec3(0.75, 0.72, 0.66), vec3(1.6, 0.4, 0.1), step(0.145, e)), post);
    float k = mod(u * 0.7, 24.0) - 12.0, pole = past(0.12 - abs(k), w) * past(0.62 - e, v) + past(1.0 - abs(k), w) * past(0.01 - abs(e - 0.57), v); c = mix(c, vec3(0.015, 0.014, 0.02), clamp(pole, 0.0, 1.0) * step(0.07, e)); float wire = 0.57 - 0.05 * (1.0 - k * k / 144.0); return mix(c, vec3(0.015, 0.014, 0.02), past(0.003 - abs(e - wire), v) * 0.8);
  }
  vec3 dawn(float x, float e, float g) {
    vec3 c = mix(vec3(1.15, 0.72, 0.42), vec3(0.12, 0.28, 0.55), smoothstep(0.05, 0.9, e)); vec2 p = vec2((x + uRun * 0.35) * 0.09, e * 4.0); float a = fbm(p), b = fbm(p * 1.7 + a + 5.0); c = mix(c, vec3(1.25, 0.8, 0.62), smoothstep(0.42, 0.7, b) * 0.75); return mix(c, vec3(0.32, 0.3, 0.42), smoothstep(0.5, 0.75, fbm(p * 1.2 + vec2(3.0, 0.25))) * 0.5);
  }
  vec3 day(float x, float e, float g) {
    vec3 c = dawn(x, e, g);
    for (int i = 0; i < LAYERS; i++) { float k = float(i) / float(LAYERS), u = (x + uRun * (0.12 + k * k * 0.95)) * (0.035 + 0.015 * k) + g * 17.0 + k * 40.0, top = 0.36 - 0.2 * k + 0.17 * (hills(u, k + 2.0) - 0.45), t = u * 26.0, bush = k > 0.45 ? 0.03 * hash(vec2(floor(t), k)) * sqrt(max(0.0, 1.0 - pow(abs(fract(t) - 0.5) * 2.2, 2.0))) : 0.0;
      vec3 far = vec3(0.46, 0.42, 0.44), low = vec3(0.13, 0.15, 0.05); vec3 h = mix(far, low, sqrt(k)) * (0.62 + 0.75 * noise(vec2((x + uRun * (0.12 + k * k * 0.95)) * (1.0 - 0.5 * k), e * 60.0))); h = mix(h, vec3(0.42, 0.27, 0.09) * (0.6 + 0.7 * noise(vec2((x + uRun) * 0.3, e * 90.0))), step(0.75, k) * smoothstep(0.02, 0.1, top - e));
      c = mix(c, h, past(top + bush - e, fwidth(e) * 1.6)); }
    return c;
  }
  vec3 land(float x, float e, float g) {
    vec3 c = mix(vec3(1.25, 0.46, 0.15), vec3(0.07, 0.07, 0.24), smoothstep(0.18, 0.62, e)); c = mix(c, vec3(0.014, 0.02, 0.075), smoothstep(0.5, 1.0, e)); c += vec3(0.9, 0.95, 1.0) * stars(vec2(x * 0.7, e * 9.0), 0.2) * smoothstep(0.5, 0.8, e);
    float cl = fbm(vec2((x + uRun * 0.12) * 0.07, e * 9.0)); c += vec3(0.9, 0.3, 0.16) * smoothstep(0.5, 0.75, cl) * smoothstep(0.62, 0.3, e) * 0.5;
    for (int i = 0; i < LAYERS; i++) { float k = float(i) / float(LAYERS), z = (x + uRun * (0.12 + k * k * 0.95)) * (0.045 + 0.02 * k) + g * 31.0 + k * 50.0, top = 0.37 - 0.27 * k + 0.2 * (hills(z, k + 1.0) - 0.45);
      float t = z * 22.0, tree = k > 0.5 ? (0.02 + 0.045 * hash(vec2(floor(t), k))) * max(0.0, 1.0 - 2.4 * abs(fract(t) - 0.5)) : 0.0;
      c = mix(c, mix(vec3(0.5, 0.17, 0.16), vec3(0.008, 0.016, 0.022), sqrt(k + 0.08)) * (0.75 + 0.5 * smoothstep(top - 0.12, top, e)), past(top + tree - e, fwidth(e) * 1.6)); }
    return c;
  }
  vec3 scene(float s, float e, float g) {
    float t = (s - ${from.toFixed(1)}) / ${(to - from).toFixed(1)}; vec3 c = vec3(0.0);
    float a = smoothstep(0.015, 0.05, t) * smoothstep(0.31, 0.25, t), b = smoothstep(0.25, 0.31, t) * smoothstep(0.58, 0.54, t), d = smoothstep(0.56, 0.6, t) * smoothstep(0.9, 0.86, t), f = smoothstep(0.87, 0.93, t) * smoothstep(0.995, 0.96, t);
    if (a > 0.0) c += roadside(day(s, e, g), s, e, g) * a; if (b > 0.0) c += roadside(land(s, e, g), s, e, g) * b; if (d > 0.0) c += lattice(s, e, g) * d; if (f > 0.0) c += land(s, e, g) * 0.5 * f; return c;
  }
  void main() {
    float s = vRun.x, a = vRun.y; vec3 col;
    if (a > 1.5) { float o = a - 10.0; float u = mod(s + uRun, 6.0); col = bed(s, o) * (scene(s, 0.3, sign(o)) * 0.55 + vec3(0.05)) * (0.5 + 0.5 * abs(o)); }
    else if (dot(vFace, cameraPosition - vHere) < 0.0) col = vec3(0.004, 0.005, 0.008);
    else { float e = 1.0 - abs(a), w = fwidth(s); col = scene(s, e, sign(a)) * (1.0 - 0.35 * past(0.012 - abs(mod(s, 4.8) - 2.4), w)); col += vec3(0.02, 0.022, 0.03); col *= smoothstep(0.0, 0.05, e); }
    ${end}`,
});
