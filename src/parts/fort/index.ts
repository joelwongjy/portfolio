import { file } from "../../core/files";
import * as T from "three";

import type { Build, Solid } from "../../core/types";
import { Kit, type Fonts, type Mat } from "../shops/kit";
import { adobe } from "./adobe";
import { gate } from "./gate";
import { CAST, looks } from "./looks";
import { street } from "./street";
import { darken } from "./timber";

export const build: Build = async (ctx) => {
  const fonts = (await (await fetch(file("shops/letters.json"))).json()) as Fonts, mats = looks(ctx), group = new T.Group(), solids: Solid[] = [];
  await ctx.rest();
  group.name = "fort";
  for (const name of ["near", "far"]) {
    const k = new Kit(fonts, {}, new ArrayBuffer(0)), to = new T.Group(), fine = name === "near";
    await ctx.rest();
    to.name = name; k.chunk = "all"; k.outside = true;
    gate(k, fine); await ctx.rest(); street(k, fine); await ctx.rest(); adobe(k, fine); await ctx.rest(); await darken(k);
    await ctx.rest();
    for (const [key, soup] of k.soups) {
      if (!soup.k) continue;
      const id = key.split("/")[1] as Mat, mesh = new T.Mesh(k.geometry(soup, id), mats[id]);
      await ctx.rest();
      mesh.name = `fort/${name}/${id}`; mesh.matrixAutoUpdate = false; mesh.castShadow = CAST.has(id); await ctx.rest(); mesh.receiveShadow = id !== "glass" && id !== "globe";
      if (id === "glass") mesh.renderOrder = 5;
      to.add(mesh);
    }
    await ctx.rest();
    if (fine) solids.push(...k.solids); else to.visible = false;
    await ctx.rest();
    group.add(to);
  }
  await ctx.rest();
  return { group, solids };
};
