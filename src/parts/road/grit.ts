import type { Texture } from "three";

import type { Ctx } from "../../core/types";

const held = { uGrit: { value: null as Texture | null }, uWear: { value: null as Texture | null } };
let lean = false;

export const loadGrit = (ctx: Ctx) => {
  lean = ctx.low;
  const top = Math.min(ctx.low ? 4 : 16, ctx.renderer.capabilities.getMaxAnisotropy());
  for (const [k, f] of [["uGrit", "grit"], ["uWear", "wear"]] as const) { const t = ctx.tex(`road/${f}.webp`); t.anisotropy = top; held[k].value = t; }
};
export const gritUniforms = held;
export const gritHead = () => /* glsl */ `
#define WET
uniform sampler2D uGrit, uWear;
vec3 gritty(vec3 c, vec2 m, vec2 p, float size, float k, float crack, float wet) {
  const mat2 R = mat2(.53, .848, -.848, .53);
  vec4 g = texture2D(uGrit, m / size); vec2 n = g.rg * 2. - 1.;
  vec4 wide = cloud(p / 13.7 + .17);
  ${lean ? "" : `vec4 h = texture2D(uGrit, R * m / (size * 1.31) + .21);
  float w = smoothstep(.4, .6, cloud(p / 1.9 + .13).g);
  n = mix(n, (h.rg * 2. - 1.) * R, w); g.ba = mix(g.ba, h.ba, w);`}
  vec3 a = texture2D(uWear, p / 7.3 + .11).rgb, b = texture2D(uWear, R * p / 11.9 + .43).rgb;
  float bare = smoothstep(.3, .7, wide.r) * .5 + .6;
  gN.xy += n * k * bare;
  c *= mix(1., g.b * 2., min(k * .95, 1.15) * bare) * (1. + (g.a - .5) * min(k, 1.) * vec3(.9, .1, -.8));
  gRough -= (g.b - .5) * .35 * min(k, 1.);
  float line = max(a.r, b.r * .8) * crack * smoothstep(.36, .56, wide.g);
  c *= 1. - line * .55; gRough += line * .1;
  float spot = max(a.b, b.b * .7);
  c *= 1. - spot * .09; gRough -= spot * .04;
  float level = wet - (wide.b * .55 + a.g * .25 + b.g * .2) - (g.b - .5) * .07;
  float damp = smoothstep(-.15, -.035, level), pool = smoothstep(.045, .075, level);
  c *= mix(vec3(1.), vec3(.63, .62, .63), damp) * (1. - .4 * pool);
  gRough = mix(mix(gRough, gRough * .42 + (.5 - g.b) * .3, damp), .04, pool);
  gN = normalize(mix(gN, vec3(0., 0., 1.), pool * .985 + damp * .3 * (1. - pool)));
  return c;
}
`;
