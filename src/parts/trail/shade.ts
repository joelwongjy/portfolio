import type { Ctx } from "../../core/types";
import { linear } from "../hub/floor";
import { clouds, make, palette, pixels } from "../hub/shade";

export const DIRT = "#8a6c50", WET = "#55524c";
const EARTH = /* glsl */ `
vec4 big = cloud(P / 27. + .3), mid = cloud(P.yx / 6.7 + .2), small = cloud(P / 1.9 + .6), fine = cloud(P / .61 + .1);
vec2 u1 = vMetres / 2.9 + .13, u2 = mat2(.8, .6, -.6, .8) * vMetres / 2.2 + .4;
float w = smoothstep(.4, .6, small.r);
vec3 s = mix(texture2D(uMap, u1).rgb, texture2D(uMap, u2).rgb, w) * 2.;
gN = mix(unpack(texture2D(uNor, u1).rg, .5), unpack(texture2D(uNor, u2).rg, .5), w);
float fw = max(length(fwidth(vMetres)) * .7, 1e-4), on = clamp(1.6 - fw / .06, 0., 1.);
float sway = sin(P.x / 17. + 1.) * .8 + sin(P.x / 6.1) * .07 + (small.g - .5) * .03, rut = 0., side = 0.;
for (int i = 0; i < 3; i++) {
  float k = float(i), c = -179.2 + (k - 1.) * 2.9 + sway * (1. + k * .35), keep = smoothstep(.26, .46, cloud(vec2(P.x / 17., k * .31)).b);
  for (int e = -1; e < 2; e += 2) {
    float d = P.y - c - float(e) * .74, a = keep * smoothstep(.1, .02, abs(d));
    rut = max(rut, a); side += keep * smoothstep(.11, .05, abs(d)) * clamp(d / .05, -1., 1.);
  }
}
float road = smoothstep(-189., -187., P.y) * smoothstep(-172.5, -174., P.y);
rut *= road; side *= road;
gN.y += side * .5 * on;
float slot = min(fract(vMetres.x / 5.2), 1. - fract(vMetres.x / 5.2)) * 5.2, slot2 = min(fract(vMetres.y / 5.2), 1. - fract(vMetres.y / 5.2)) * 5.2;
float joint = clamp((.004 + .5 * fw - min(slot, slot2)) / fw, 0., 1.) * min(1., .02 / fw + .1);
float grit = smoothstep(.66, .8, fine.r) * on;
gN.xy += (fine.ba - .5) * .1 * on;
gN = normalize(gN);
s = mix(vec3(1.), s, .7);
col = vTint.rgb * s * s;
col *= 1. + (cloud(P / 61.).r - .5) * .4 + (big.r - .5) * .34 + (mid.g - .5) * .2 + (small.b - .5) * .08;
col = mix(col, col * vec3(1.12, .95, .8), smoothstep(.42, .8, big.b));
float pale = smoothstep(.5, .8, mid.a);
col = mix(col, vec3(dot(col, vec3(.33))) * vec3(1.32, 1.2, 1.04), pale * .4);
col *= 1. - rut * .34 * (.7 + small.a * .6);
col = mix(col, vec3(.3, .25, .19), grit * .22);
col = mix(col, vec3(.07, .05, .036), joint * .6);
gRough = .95 - pale * .06 - rut * .08;
col = fineGrit(col, vMetres, P, 1.05, .4);`;

const FLAGS = /* glsl */ `
vec4 big = cloud(P / 23. + .3), mid = cloud(P.yx / 5.9 + .2), small = cloud(P / 1.7 + .6);
vec2 c = (vMetres + (small.rg - .5) * .1) / vec2(1.05, .8);
vec2 cell = floor(c), f = fract(c), best = vec2(9.), id = vec2(0.), to = vec2(0.);
for (int j = -1; j < 2; j++) for (int i = -1; i < 2; i++) {
  vec2 g = vec2(float(i), float(j)), o = textureLod(uPal, (cell + g + .5) / 128., 0.).gb;
  vec2 r = g + .5 + (o - .5) * .74 - f; float d = dot(r, r);
  if (d < best.x) { best.y = best.x; best.x = d; id = cell + g; to = r; } else if (d < best.y) best.y = d;
}
float edge = (sqrt(best.y) - sqrt(best.x)) * .5, fw = max(length(fwidth(vMetres)) * .7, 1e-4), sharp = clamp(1.5 - fw / .06, 0., 1.);
vec4 q = mix(vec4(.1, .5, .5, .5), textureLod(uPal, (id + vec2(31.5, 7.5)) / 128., 0.), sharp);
float gap = .014 + small.b * .012, joint = clamp((gap + .5 * fw - edge) / fw, 0., 1.) * min(1., 2.4 * gap / fw + .1);
vec3 s = texture2D(uMap, vMetres / 1.6 + q.gb).rgb * 2.;
gN = unpack(texture2D(uNor, vMetres / 1.6 + q.gb).rg, .5);
gN.xy += (q.ba - .5) * .1 * sharp + vec2(dFdx(edge), -dFdy(edge)) / fw * smoothstep(gap + .035, gap, edge) * .4 * sharp;
gN = normalize(gN);
s = mix(vec3(1.), s, .75);
col = vTint.rgb * s * s * (.84 + q.g * .32);
col = mix(col, col * mix(vec3(1.12, .99, .86), vec3(.93, 1., 1.), q.b), .6);
col *= 1. + (big.r - .5) * .46 + (mid.g - .5) * .2;
float moss = smoothstep(.55, .8, mid.r) * smoothstep(.09, .0, edge);
col = mix(col, vec3(.055, .064, .03), moss * .55);
col = mix(col, vec3(.05, .044, .034) * (.7 + mid.a * .7), joint * .85);
float damp = smoothstep(.62, .85, mid.b);
col *= 1. - damp * .22;
gRough = .86 - damp * .26 + joint * .08;
col = fineGrit(col, vMetres, P, .5, .28);`;

// Where the dirt meets the flagstones: the paving breaks up stone by stone and the dirt drifts over what is left. +: paved.
const SEAM = (dirt: string, wet: string) => /* glsl */ `
#define PAVED(q) max(max((q).y + 139.78, min((q).x + 120.83, (q).y + 146.5)), min((q).x + 79.5, (q).y + 153.))
vec3 dirtC, dirtN; float dirtR; vec4 was = vTint;
{ vec4 vTint = vec4(${dirt}, 0.);
${EARTH}
dirtC = col; dirtN = gN; dirtR = gRough; gRough = .9; }
{ vec4 vTint = vec4(${wet}, 1.);
${FLAGS}
float here = PAVED(P), there = PAVED(P + to * vec2(1.05, .8)) + (q.a - .5) * 2.6;
float set = step(-.35, there), sand = clamp(smoothstep(1.7, -1.2, here + (small.b - .5) * 2.6 + (mid.a - .5) * 1.6), 0., 1.);
float bare = max(1. - set, max(joint * smoothstep(1.9, .4, here), sand * (.45 + .5 * smoothstep(.12, .0, edge))));
bare = max(bare, set * smoothstep(.03, .0, edge) * smoothstep(1.2, -.2, here));
col = mix(col, dirtC, bare); gN = normalize(mix(gN, dirtN, bare)); gRough = mix(gRough, dirtR, bare); }`;

const PLANKS = /* glsl */ `
vec4 big = cloud(P / 19. + .5), mid = cloud(P.yx / 4.3 + .2);
float row = floor(vMetres.y / .19), shift = fract(row * .381) * 3.2, n = floor((vMetres.x + shift) / 3.2);
vec2 f = vec2(fract((vMetres.x + shift) / 3.2) * 3.2, fract(vMetres.y / .19) * .19), d = min(f, vec2(3.2, .19) - f);
float fw = max(length(fwidth(vMetres)) * .7, 1e-4), sharp = clamp(1.5 - fw / .06, 0., 1.);
vec4 q = mix(vec4(.1, .5, .5, .5), textureLod(uPal, (vec2(n * 7., row) + .5) / 128., 0.), sharp);
vec4 grain = cloud(vec2(vMetres.x * .55 + q.g * 9., vMetres.y * 9.)), line = cloud(vec2(vMetres.x * .23 + q.b * 5., vMetres.y * 23.));
vec2 j = clamp((vec2(.003, .0045) + .5 * fw - d) / fw, 0., 1.);
float joint = max(j.x, j.y) * min(1., .014 / fw + .14);
vec2 nail = vec2(min(abs(f.x - .05), abs(f.x - 3.15)), abs(abs(f.y - .095) - .055));
float head = smoothstep(.007, .004, length(nail)) * sharp;
gN = normalize(vec3((q.b - .5) * .04, (line.r - .5) * .5 * sharp + smoothstep(.016, .004, d.y) * sign(f.y - .095) * .5 * sharp, 1.));
col = vTint.rgb * (.66 + q.g * .62) * (.78 + grain.r * .3 + line.g * .24);
col = mix(col, vec3(dot(col, vec3(.33))) * vec3(1.08, 1.03, .96), .35 + .35 * q.r);
float path = smoothstep(.4, .75, mid.g);
col *= 1. + (big.r - .5) * .4 + path * .14;
col = mix(col, vec3(.016, .013, .01), joint * .92);
col = mix(col, vec3(.045, .035, .03), head);
gRough = .88 - path * .12;`;

export const materials = (ctx: Ctx) => {
  const top = Math.min(ctx.low ? 4 : 16, ctx.renderer.capabilities.getMaxAnisotropy()), load = (f: string) => { const t = ctx.tex(`road/${f}.webp`); t.anisotropy = top; return t; };
  const noise = pixels(clouds(), 256, false, 4), pal = pixels(palette(), 512, true, top), stone = { map: load("stone_c"), nor: load("stone_n"), noise, pal }, road = { map: load("road_c"), nor: load("road_n"), noise, pal };
  const flat = (c: string) => linear(c).map((v) => v.toFixed(4)).join(", ");
  return { seam: make("trail-seam", SEAM(flat(DIRT), flat(WET)), road), earth: make("trail-earth", EARTH, road), paving: make("trail-flags", FLAGS, road), planks: make("trail-planks", PLANKS, stone) };
};
