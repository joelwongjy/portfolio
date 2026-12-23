import * as T from "three";

import type { Ctx } from "../../core/types";
import { materials } from "../castle/mats";

type Hook = T.MeshStandardMaterial["onBeforeCompile"];
const patch = (m: T.MeshStandardMaterial, key: string, swap: [string | RegExp, string][]) => {
  const old: Hook = m.onBeforeCompile;
  m.onBeforeCompile = (x, r) => { old.call(m, x, r); for (const [a, b] of swap) x.fragmentShader = x.fragmentShader.replace(a, b); };
  m.customProgramCacheKey = () => `village-${key}`;
  return m;
};
export const village = (ctx: Ctx): Record<string, T.MeshStandardMaterial> => {
  const { stone, cast, paint, slate, gold, wood, glass, cloth } = materials(ctx);
  patch(stone, "stone", [["* vec3(.335, .4, .505);", "; tone = mix(vec3(dot(tone, vec3(.333))), tone, .42) * mix(vec3(1.06, .84, .66), vec3(.7, .71, .73), step(.6, id2));"], ["float moss = ", "float moss = .4 * "]]);
  patch(slate, "slate", [
    [/vec3 tone = id < \.34[^;]*;/, "vec3 tone = vColor.rgb * (.62 + .62 * id) * mix(vec3(1.), id2 < .5 ? vec3(1.12, .96, .88) : vec3(.9, 1., 1.1), .7);"],
    [/tone = mix\(tone, vec3\([^)]*\) \* \.84, gFar \* \.65\);/, "tone = mix(tone, vColor.rgb * .7, gFar * .65);"],
    [/tone = mix\(tone, tone \* \.5 \+ [^;]*;/, "if (vExtra.w > 3.5) { float s = texture2D(uNoise, vec2(vExtra.x * 9., vExtra.y * .02)).b; tone = vColor.rgb * (.5 + .9 * s) * (1. - .35 * smoothstep(.8, 1., f)); }"],
    ["float side = min(c, 1. - c)", "float side = vExtra.w > 3.5 ? .5 : min(c, 1. - c)"],
    ["#include <color_fragment>", ""],
  ]);
  slate.roughness = 0.82; slate.envMapIntensity = 0.5;
  const brick = (k: string, srgb = false) => ctx.tex(`upper/tex/red_brick_03_${k}.webp`, { srgb, metres: 1.05 });
  const bricks = new T.MeshStandardMaterial({ vertexColors: true, map: brick("color", true), normalMap: brick("normal"), roughnessMap: brick("arm"), aoMap: brick("arm"), color: new T.Color(2.1, 1.35, 0.95) });
  return { stone, cast, paint, slate, gold, wood, glass, cloth, brick: bricks, plaster: paint };
};
