import * as T from "three";

import { LOOK } from "../../core/look";
import { LOW } from "../../core/low";
import { lowSkyShader } from "./low";
import { SUN } from "../../core/tools";
import { HOUR, hour } from "../../core/hour";
import type { Ctx } from "../../core/types";
import { HAZE, glsl, SKY_GAIN, SUN_GLSL, f } from "./tune";

export const buildSky = async (ctx: Ctx) => {
  const raw = new Uint16Array(await ctx.bin("light/sky.bin"));
  const base = new T.DataTexture(raw, 256, 64, T.RGBAFormat, T.HalfFloatType);
  base.minFilter = base.magFilter = T.LinearFilter;
  base.wrapS = T.RepeatWrapping;
  base.needsUpdate = true;
  const detail = ctx.tex(LOW ? "light/clouds.webp" : ctx.low ? "light/sky-small.webp" : "light/sky.webp");
  detail.generateMipmaps = false;
  detail.minFilter = T.LinearFilter;
  detail.wrapT = T.ClampToEdgeWrapping;
  if (!LOW) detail.format = T.RedFormat;     // two grey pictures one above the other: how bright, how much is covered
  const material = new T.ShaderMaterial({
    uniforms: { base: { value: base }, detail: { value: detail }, disc: { value: 1 }, streetHour: { value: hour.state } },
    vertexShader: /* glsl */ `varying vec3 vWay; void main() { vWay = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = p.xyww; }`,
    fragmentShader: LOW ? lowSkyShader("") : /* glsl */ `${HOUR}
      float hash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      uniform sampler2D base, detail; uniform float disc; varying vec3 vWay;
      void main() {
        vec3 d = normalize(vWay);
        vec3 s = ${SUN_GLSL};
        float turn = atan(d.z, d.x) - ${f(Math.atan2(SUN.z, SUN.x))};
        vec2 uv = vec2(fract(turn / 6.2831853 + 0.5) - 0.5, asin(clamp(d.y, 0.0, 1.0)) / 1.5707963);
        vec3 c = vec3(0.0); float most = 0.0;
        for (int i = 0; i < 6; i++) { vec3 q = texture2D(base, vec2((i < 3 ? 1.0 : -1.0) * (abs(uv.x) + 0.055 * float(i < 3 ? i : i - 3) - 0.04), uv.y)).rgb; float g = pow(max(q.b / max(q.r, 1e-4) - 0.8, 0.02), 6.0); c += q * g; most += g; }
        c /= most;
        float half_ = clamp(uv.y, 0.0006, 0.9994) * 0.5; vec2 puff = vec2(textureLod(detail, vec2(uv.x, 0.5 + half_), 0.0).r, textureLod(detail, vec2(uv.x, half_), 0.0).r);
        float away = 0.5 - 0.5 * dot(normalize(d.xz + 1e-5), normalize(s.xz));
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        float park = max(smoothstep(-72.0, -128.0, cameraPosition.z), smoothstep(30.0, 50.0, cameraPosition.x));
        c = max(mix(vec3(l), c, 0.74 + 0.42 * park * smoothstep(0.0, 0.5, away)), 0.0) * ${f(SKY_GAIN)} * mix(1.0, 3.1 - 0.35 * park, smoothstep(0.05, 0.75, away));
        float rise = smoothstep(0.0, 0.52, d.y), near = 1.0 - smoothstep(0.0, 0.62, away);
        vec3 clear = mix(vec3(0.40, 0.62, 0.95), vec3(0.07, 0.22, 0.62), pow(rise, 0.7)) * (0.66 + 0.3 * near);
        ${LOOK ? `c = mix(c, mix(${glsl(LOOK.sky.horizon)}, ${glsl(LOOK.sky.zenith)}, pow(smoothstep(-0.02, 0.62, d.y), 0.7)), ${f(LOOK.sky.clear)});` : "c = mix(c, clear, max(0.86 * near, 0.62));"}
        float court = smoothstep(-255.0, -266.0, cameraPosition.z) * smoothstep(60.0, 40.0, cameraPosition.x) * smoothstep(-0.15, 0.35, d.z);
        c = mix(c, mix(vec3(0.14, 0.35, 0.76), vec3(0.05, 0.16, 0.56), smoothstep(0.05, 0.75, d.y)), 0.92 * court);
        c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 0.84) * 1.16;
        c = mix(c, mix(${LOOK ? `${glsl(LOOK.sky.cloudShade)}, ${glsl(LOOK.sky.cloud)}` : "vec3(0.86, 0.95, 1.10), vec3(2.0, 1.88, 1.68)"}, pow(puff.x, ${LOOK ? "1.7" : "1.25"})), smoothstep(0.04, 1.0, puff.y) * 0.97);
        float low = exp(-max(d.y, 0.0) * 9.0);
        vec3 haze = mix(${glsl(HAZE.cool.toArray())}, ${glsl(HAZE.warm.toArray())}, pow(max(dot(normalize(vec3(d.x, 0.0, d.z) + 1e-5), s), 0.0), 3.0));
        c = mix(c, haze * 1.12, low * ${LOOK ? "0.75" : "0.6"});
        float a = max(dot(d, s), 0.0);
        c += ${LOOK ? `vec3(${f(LOOK.sky.glow)})` : "mix(vec3(0.50, 0.72, 1.0), vec3(1.0, 0.86, 0.62), pow(a, 40.0))"} * (0.3 * pow(a, 7.0) + 0.6 * pow(a, 60.0) + 1.4 * pow(a, 900.0));
        c += disc * vec3(1.0, 0.9, 0.72) * 60.0 * smoothstep(0.99993, 0.99997, a);
        if (streetHour.x < 1.0) {
          float to = 0.5 + 0.5 * dot(normalize(d.xz + 1e-5), normalize(s.xz)), y = max(d.y, 0.0), ember = pow(to, 2.2);
          vec3 dusk = mix(mix(vec3(0.22, 0.17, 0.27), vec3(1.25, 0.46, 0.15), ember), mix(vec3(0.13, 0.15, 0.31), vec3(0.72, 0.35, 0.32), ember), smoothstep(0.0, 0.17, y));
          dusk = mix(dusk, vec3(0.05, 0.085, 0.235), smoothstep(0.08, 0.62, y));
          vec3 lining = mix(vec3(0.17, 0.12, 0.20), vec3(1.15, 0.38, 0.22), pow(to, 1.4)) * mix(1.0, 0.45, smoothstep(0.1, 0.7, y));
          dusk = mix(dusk, mix(dusk * 0.62, lining, 0.35 + 0.65 * puff.x), 0.8 * smoothstep(0.0, 0.92, puff.y));
          vec3 dark = mix(vec3(0.030, 0.027, 0.034), vec3(0.0042, 0.0072, 0.019), smoothstep(0.0, 0.42, y));
          dark = mix(dark, mix(dark * 0.8, vec3(0.026, 0.027, 0.036), pow(puff.x, 1.7)), 0.6 * smoothstep(0.0, 1.0, puff.y) * smoothstep(0.0, 0.85, puff.y));
          vec3 cell = floor(d * 210.0), at = fract(d * 210.0) - 0.5; float pick = hash(cell);
          dark += step(0.9972, pick) * smoothstep(0.32, 0.0, length(at)) * (0.12 + 0.6 * fract(pick * 7919.0)) * smoothstep(0.08, 0.4, y) * (1.0 - smoothstep(0.2, 0.7, puff.y));
          vec3 m = normalize(vec3(-0.44, 0.52, 0.72)); float near = max(dot(d, m), 0.0);
          dark += disc * vec3(1.7, 1.62, 1.45) * smoothstep(0.99994, 0.99996, near) + vec3(0.05, 0.055, 0.065) * pow(near, 220.0) + vec3(0.02, 0.022, 0.028) * pow(near, 14.0);
          c = c * streetHour.x + dusk * streetHour.y + dark * streetHour.z;
        }
        gl_FragColor = vec4(c, 1.0);
      }`,
    side: T.BackSide, depthWrite: false, depthFunc: T.LessEqualDepth, toneMapped: false, fog: false,
  });
  const mesh = new T.Mesh(new T.SphereGeometry(10, 48, 24), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = 900;
  mesh.name = "sky";
  return mesh;
};
