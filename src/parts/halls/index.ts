import { file } from "../../core/files";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { Build } from "../../core/types";
import { Kit, type Fonts, type Mat } from "../shops/kit";
import { CAST, materials } from "./mats";
import { frames, north } from "./north";
import { GATE, south } from "./south";
import { STOP, terrace } from "./terrace";

const SHARED = new Set<Mat>(["gilt", "glass", "print", "globe"]);

export const build: Build = async (ctx) => {
  const fonts = (await (await fetch(file("halls/letters.json"))).json()) as Fonts;
  await ctx.rest();
  const mats = materials(ctx), group = new T.Group(), solids: Kit["solids"] = [];
  await ctx.rest();
  group.name = "halls";
  for (const name of ["near", "far"]) {
    const k = new Kit(fonts, {}, new ArrayBuffer(0)), to = new T.Group(), fine = name === "near";
    await ctx.rest();
    to.name = name; k.outside = true;
    for (const make of [north, south, terrace]) { await make(k, fine, ctx.rest); await ctx.rest(); }
    await ctx.rest();
    const heaps = new Map<string, T.BufferGeometry[]>();
    await ctx.rest();
    for (const [key, soup] of k.soups) {
      if (!soup.k) continue;
      const id = key.split("/")[1] as Mat, at = SHARED.has(id) ? `all/${id}` : key;
      await ctx.rest();
      heaps.set(at, [...(heaps.get(at) ?? []), k.geometry(soup, id)]);
    }
    await ctx.rest();
    for (const [key, list] of heaps) {
      const id = key.split("/")[1] as Mat, mesh = new T.Mesh(list.length > 1 ? mergeGeometries(list) : list[0], mats[id]);
      await ctx.rest();
      mesh.geometry.computeBoundingSphere();
      await ctx.rest();
      mesh.name = `halls/${name}/${key}`; mesh.matrixAutoUpdate = false; mesh.castShadow = CAST.has(id); await ctx.rest(); mesh.receiveShadow = id !== "glass" && id !== "globe";
      if (id === "glass") mesh.renderOrder = 5;
      to.add(mesh);
    }
    await ctx.rest();
    if (fine) solids.push(...k.solids);
    await ctx.rest();
    group.add(to);
  }
  await ctx.rest();
  return { group, solids, vines: frames, doors: [{ id: "peerprep", x: GATE[0], z: GATE[1] }, { id: "openjio", x: STOP[0], z: STOP[1] }] };
};
