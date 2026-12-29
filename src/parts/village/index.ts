import { file } from "../../core/files";
import * as T from "three";

import type { Build } from "../../core/types";
import { Kit } from "../castle/kit";
import { fronts } from "./fronts";
import { village } from "./mats";
import { solids } from "./plan";
import { type Fonts, signs } from "./signs";
import { walls } from "./walls";

export const build: Build = async (ctx) => {
  const fonts = (await (await fetch(file("shops/letters.json"))).json()) as Fonts;
  await ctx.rest();
  const group = new T.Group(), mats = village(ctx);
  await ctx.rest();
  for (const [name, fine] of [["near", true], ["far", false]] as const) {
    const k = new Kit(fine), to = new T.Group();
    await ctx.rest();
    to.name = name;
    walls(k); await ctx.rest(); fronts(k); await ctx.rest(); signs(k, fonts);
    await ctx.rest();
    for (const [m, s] of k.soups) {
      const cast = s.sunless(mats[m].side === T.DoubleSide), g = s.geometry(m), mesh = new T.Mesh(g, mats[m]);
      await ctx.rest();
      mesh.onBeforeShadow = () => g.setDrawRange(0, cast);
      mesh.onAfterShadow = () => g.setDrawRange(0, Infinity);
      mesh.userData.cast = cast / 3;
      mesh.name = `village-${m}`;
      mesh.receiveShadow = true;
      mesh.castShadow = m !== "glass";
      to.add(mesh);
    }
    await ctx.rest();
    group.add(to);
  }
  await ctx.rest();
  return { group, solids };
};
