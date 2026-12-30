import * as T from "three";

import { quarry } from "../../core/quarry";
import type { Build } from "../../core/types";
import * as G from "./ground";
import { finish } from "./mesh";
import { materials } from "./shade";

export const build: Build = async (ctx) => {
  const m = materials(ctx), group = new T.Group(), g = await quarry(ctx.low).road;
  group.name = "road";
  const skirt = new T.Mesh(new T.PlaneGeometry(187.8, 246).rotateX(-Math.PI / 2).translate(36.1, -0.35, -8), new T.MeshStandardMaterial({ color: "#6d665f", roughness: 1 }));
  skirt.name = "road-skirt";
  group.add(finish(g.road, m.road, "asphalt"), finish(g.bed, m.bed, "bed"), finish(g.pave, m.pave, "pave"), finish(g.stone, m.stone, "stone"), finish(g.rail, m.rail, "rail"), finish(g.litter, m.litter, "litter"), skirt);
  const marks = finish(g.mark, m.mark, "marks");
  marks.renderOrder = -1;
  group.add(marks);
  return { group, height: G.height, surface: G.surface, ramps: G.ramps, treePits: g.pits, kerbDistance: G.kerbDistance, solids: [] };
};
