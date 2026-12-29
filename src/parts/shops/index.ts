import { file } from "../../core/files";
import * as T from "three";

import type { Build } from "../../core/types";
import { Kit, type Fonts, type Mat, type PropIndex } from "./kit";
import { buildLots, doors, lotIndex } from "./lots";
import { CAST, materials, shared } from "./mats";
import { mirror } from "./mirror";
import { shades, useTags } from "./parts";
import { giltSheet, printSheet, shadeSheet, texture } from "./print";

export const build: Build = async (ctx) => {
  const json = async <A>(u: string) => (await fetch(file(u))).json() as Promise<A>;
  const [fonts, index, bin] = await Promise.all([json<Fonts>("shops/letters.json"), json<PropIndex>("shops/goods/goods.json"), ctx.bin("shops/goods/goods.bin")]);
  const print = await printSheet(fonts), gilt = giltSheet(fonts), under = shadeSheet(fonts, ctx.low ? 8 : 2048), kit = new Kit(fonts, index, bin);
  useTags({ print: print.tags, gilt: gilt.tags });
  shades.under = ctx.low ? undefined : under.under;
  buildLots(kit);
  const mats = materials(ctx, texture(print), texture(gilt), texture(under));
  const group = new T.Group();
  group.name = "shops";
  for (const [key, soup] of kit.soups) {
    if (!soup.k) continue;
    const mat = key.split("/")[1] as Mat, mesh = new T.Mesh(kit.geometry(soup, mat), mats[mat]);
    mesh.name = `shops/${key}`; mesh.matrixAutoUpdate = false; mesh.castShadow = CAST.has(mat); mesh.receiveShadow = mat !== "glass" && mat !== "globe" && mat !== "shade";
    if (mat === "shade") mesh.renderOrder = 3;
    if (mat === "gilt") mesh.renderOrder = 4;
    if (mat === "glass") mesh.renderOrder = 5;
    group.add(mesh);
  }
  const solids = kit.solids;
  kit.soups.clear();
  const reflect = mirror(ctx, group), want = new Array(9).fill(1.55) as number[];
  return {
    group, solids, doors,
    glow: (id: string, on: boolean) => { const i = lotIndex(id); if (i >= 0) want[i] = on ? 2.6 : 1.55; },
    after: reflect.after,
    update: (dt) => {
      shared.uTime.value += dt;
      const near = ctx.ride.near ? lotIndex(ctx.ride.near) : -1, g = shared.uGlow.value;
      for (let i = 0; i < 9; i++) g[i] += (Math.max(want[i], i === near ? 2 : 1.55) - g[i]) * Math.min(1, dt * 2.4);
      reflect.update();
    },
  };
};
