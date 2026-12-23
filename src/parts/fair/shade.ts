import type { Ctx } from "../../core/types";
import { materials as avenue } from "../avenue/shade";
import { clouds, make, palette, pixels, STONE } from "../hub/shade";

const SETTS = /* glsl */ `
vec4 big = cloud(P / 24. + .1), mid = cloud(P.yx / 6.1 + .4), small = cloud(P / 1.9 + .7);
float wide = 1.45, col0 = floor(vMetres.x / wide), u = vMetres.x - (col0 + .5) * wide, R = 1.02;
float arc = sqrt(R * R - u * u), ang = asin(u / R);
float course = .118;
vec2 cell = vec2(ang * R / course + 40., (vMetres.y - arc) / course + mod(col0, 2.) * .5);
float row = floor(cell.y); cell.x += mod(row, 2.) * .5;
vec2 id = floor(cell), f = fract(cell), d = min(f, 1. - f) * course;
float fw = max(length(fwidth(vMetres)) * .7, 1e-4), sharp = clamp(1.5 - fw / .05, 0., 1.);
vec4 q = textureLod(uPal, (id + vec2(col0 * 17., 0.) + .5) / 128., 0.);
q = mix(vec4(.1, .5, .5, .5), q, sharp);
float gap = .006 + small.r * .004;
vec2 j = clamp((gap + .5 * fw - d) / fw, 0., 1.);
float joint = max(j.x, j.y) * min(1., 2.4 * gap / fw + .1);
vec3 s = texture2D(uMap, vMetres / 1.3).rgb * 2.;
gN = unpack(texture2D(uNor, vMetres / 1.3).rg, .7);
gN.xy += smoothstep(gap + .035, gap, d) * sign(f - .5) * .55 * sharp * (1. - joint) + (q.ba - .5) * .1 * sharp;
gN = normalize(gN);
vec3 face = mix(vec3(.112, .07, .06), vec3(.165, .118, .104), q.g);
face = mix(face, vec3(.075, .062, .064), step(.45, q.r) * .7);
face *= (.8 + q.b * .4) * vTint.rgb;
float path = smoothstep(.45, .75, mid.g);
face = mix(face, vec3(dot(face, vec3(.35, .5, .15))) * vec3(1.2, 1.12, 1.06), .3 * path);
col = face * s * s * (1. + (big.r - .5) * .4 + (mid.b - .5) * .26);
col = mix(col, vec3(.05, .043, .038) * (.7 + mid.a * .7), joint * .85);
gRough = .86 - path * .14 + joint * .08;
col = gritty(col, vMetres, P, .36, .45, .0, .2);`;

const BLOCK = /* glsl */ `
${STONE}
vec2 size = vec2(.52, .2), c = vMetres / size; float row = floor(c.y), top = step(.5, vEdge.x);
c.x += mod(row, 2.) * .5; vec2 id = floor(c), f = fract(c), d = min(f, 1. - f) * size;
float fw = max(length(fwidth(vMetres)) * .7, 1e-4);
vec4 q = textureLod(uPal, (id + .5) / 128., 0.);
vec2 j = clamp((vec2(.006) + .5 * fw - d) / fw, 0., 1.);
float joint = max(j.x * (1. - top * .0), j.y * (1. - top)) * min(1., 2.4 * .006 / fw + .1);
float on = step(.5, vEdge.y);
col *= mix(1., (.74 + q.g * .52), on);
col = mix(col, col * mix(vec3(1.12, .97, .9), vec3(.93, 1., 1.06), step(.5, q.b)), on * .7);
col = mix(col, vec3(.07, .06, .052), joint * .75 * on);
gN.xy += smoothstep(vec2(.03), vec2(.006), d) * sign(f - .5) * .4 * on * (1. - joint) * clamp(1.5 - fw / .02, 0., 1.);
gN = normalize(gN);`;

export const materials = (ctx: Ctx) => {
  const top = Math.min(ctx.low ? 4 : 16, ctx.renderer.capabilities.getMaxAnisotropy()), load = (f: string) => { const t = ctx.tex(`road/${f}.webp`); t.anisotropy = top; return t; };
  const maps = { map: load("stone_c"), nor: load("stone_n"), noise: pixels(clouds(), 256, false, 4), pal: pixels(palette(), 512, true, top) };
  return { paving: avenue(ctx).paving, setts: make("fair-setts", SETTS, maps), wall: make("fair-wall", BLOCK, maps) };
};
