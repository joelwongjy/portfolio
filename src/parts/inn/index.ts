import { file } from "../../core/files";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { Build, Solid } from "../../core/types";
import { solid } from "../halls/parts";
import { Kit, type Fonts, type Mat, type V2 } from "../shops/kit";
import { PLAN } from "./bits";
import { FRONT, house } from "./house";
import { CAST, looks } from "./look";
import { canopy, CHAIRS, gate, TABLES, yard } from "./yard";

export const build: Build = async (ctx) => {
  const fonts = (await (await fetch(file("shops/letters.json"))).json()) as Fonts, mats = looks(ctx), group = new T.Group(), solids: Solid[] = TABLES.map(([x, z]) => ({ x, z, r: 0.95 }));
  await ctx.rest();
  group.name = "inn";
  for (const name of ["near", "far"]) {
    const k = new Kit(fonts, {}, new ArrayBuffer(0)), to = new T.Group(), fine = name === "near";
    await ctx.rest();
    to.name = name; k.outside = true;
    house(k, fine); await ctx.rest(); k.outside = true; canopy(k, fine); await ctx.rest(); k.outside = true; gate(k, fine); await ctx.rest(); k.bake(); await ctx.rest(); yard(k, fine);
    await ctx.rest();
    const heaps = new Map<string, T.BufferGeometry[]>();
    await ctx.rest();
    for (const [key, soup] of k.soups) {
      if (!soup.k) continue;
      const id = key.split("/")[1] as Mat, at = id === "paint" && fine ? key : `all/${id}`;
      await ctx.rest();
      heaps.set(at, [...(heaps.get(at) ?? []), k.geometry(soup, id)]);
    }
    await ctx.rest();
    for (const [key, list] of heaps) {
      const id = key.split("/")[1] as Mat, mesh = new T.Mesh(list.length > 1 ? mergeGeometries(list) : list[0], mats[id]);
      await ctx.rest();
      mesh.geometry.computeBoundingSphere();
      await ctx.rest();
      mesh.name = `inn/${name}/${key}`; mesh.matrixAutoUpdate = false; mesh.castShadow = CAST.has(id) && !key.startsWith("trim"); await ctx.rest(); mesh.receiveShadow = id !== "glass" && id !== "globe";
      if (id === "glass") mesh.renderOrder = 5;
      to.add(mesh);
    }
    await ctx.rest();
    if (fine) {
      solid(k, [...PLAN, PLAN[0]]);
      const [a, b] = FRONT, L = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (x: number, z: number): V2 => [a[0] + ((b[0] - a[0]) * x - (b[1] - a[1]) * z) / L, a[1] + ((b[1] - a[1]) * x + (b[0] - a[0]) * z) / L];
      solid(k, [at(1.7, 0), at(1.7, 1.2), at(4.1, 3.05), at(8.0, 3.05), at(10.4, 1.2), at(10.4, 0)]); solids.push(...k.solids);
    }
    await ctx.rest();
    group.add(to);
  }
  await ctx.rest();
  return { group, solids, chairs: CHAIRS };
};
