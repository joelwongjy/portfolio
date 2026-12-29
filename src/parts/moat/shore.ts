import type { Ctx } from "../../core/types";
import { buildBanks, buildRocks, buildWalls, dressGrotto } from "./banks";
import { buildBridge } from "./bridge";
import { buildFar } from "./far";
import { buildJets } from "./jets";
import { Soup } from "./kit";
import { buildLitter, buildSmall } from "./small";

export const shore = (low: boolean) => {
  const stone = new Soup(), wood = new Soup(), soil = new Soup(), litter = new Soup(), distant = new Soup(), leaf = new Soup(), wall = new Soup(), net = new Soup();
  const { parapets, solids } = buildBridge(stone, wood, wall, net);
  buildBanks(soil, stone, leaf);
  buildRocks(stone);
  const walls = buildWalls(stone, wall), rails = buildSmall(wood);
  buildJets({ low, calm: false } as Ctx, wood);
  buildLitter(litter, low);
  buildFar(distant);
  dressGrotto(leaf);
  for (let i = 0; i < leaf.n.length; i += 3) { leaf.n[i] *= 0.45; leaf.n[i + 1] = 0.85; leaf.n[i + 2] *= 0.45; }
  return { parapets, solids, walls, rails, stone: stone.geometry(), wood: wood.geometry(), wall: wall.geometry(true), net: net.geometry(), bank: soil.geometry(), leaf: leaf.geometry(), litter: litter.geometry(), far: distant.geometry() };
};
