import type { Ctx } from "../../core/types";
import { loadGrit } from "../road/grit";
import { clouds, make, palette, pixels, STONE } from "../hub/shade";

const PAVING = /* glsl */ `
vec4 big = cloud(P / 29. + .3), mid = cloud(P.yx / 7.9 + .2), small = cloud(P / 2.3 + .6);
vec2 u1 = vMetres / 3.7 + .13, u2 = mat2(.8, .6, -.6, .8) * vMetres / 2.9 + .4;
float w = smoothstep(.4, .6, small.r);
vec3 s = mix(texture2D(uMap, u1).rgb, texture2D(uMap, u2).rgb, w) * 2.;
gN = mix(unpack(texture2D(uNor, u1).rg, .7), unpack(texture2D(uNor, u2).rg, .7), w);
float flag = step(.5, vTint.a), fw = max(length(fwidth(vMetres)) * .7, 1e-4);
vec2 size = vEdge, c = vMetres / size;
float row = floor(c.y);
c.x += flag * (mod(row, 2.) * .5 + fract(row * .37) * .22);
vec2 id = floor(c), f = fract(c), d = min(f, 1. - f) * size;
vec4 q = textureLod(uPal, (id + .5) / 128., 0.);
q = mix(vec4(.1, .5, .5, .5), q, clamp(1.4 - fw / (size.y * .5), 0., 1.));
float gap = mix(.0045, .006, flag), wobble = (small.g - .5) * .005;
vec2 j = clamp((gap + wobble + .5 * fw - d) / fw, 0., 1.);
float joint = max(j.x, j.y) * min(1., 2.6 * gap / fw + .12);
vec2 lip = smoothstep(gap + .02, gap, d) * sign(f - .5) * clamp(1.5 - fw / .012, 0., 1.);
gN.xy += (q.ba - .5) * .05 * flag + lip * .35 * (1. - joint);
gN = normalize(gN);
s = mix(vec3(1.), s, 1.05);
col = vTint.rgb * s * s;
col *= mix(1. + (q.g - .5) * .14, .84 + q.g * .32, flag);
col *= 1. + (big.r - .5) * .46 + (mid.g - .5) * .36 + (small.b - .5) * .16;
col = mix(col, col * vec3(1.07, 1., .92), smoothstep(.45, .8, big.b));
float stain = smoothstep(.62, .85, mid.r) * smoothstep(.35, .7, small.g);
col *= 1. - stain * .24;
col = mix(col, vec3(.045, .041, .036) * (.7 + mid.a * .7), joint * .8);
gRough = .88 - smoothstep(.45, .8, mid.a) * .16 + joint * .06 - (s.g - 1.) * .1;
col = gritty(col, vMetres, P, .9, .85, .5, .28 + .1 * smoothstep(.55, .8, mid.b));`;

export const materials = (ctx: Ctx) => {
  loadGrit(ctx);
  const top = Math.min(ctx.low ? 4 : 16, ctx.renderer.capabilities.getMaxAnisotropy());
  const load = (f: string) => { const t = ctx.tex(`road/${f}.webp`); t.anisotropy = top; return t; };
  const noise = pixels(clouds(), 256, false, 4), pal = pixels(palette(), 512, true, top);
  return {
    paving: make("avenue-paving", PAVING, { map: load("road_c"), nor: load("road_n"), noise, pal }),
    stone: make("avenue-stone", STONE, { map: load("stone_c"), nor: load("stone_n"), noise, pal }),
  };
};
