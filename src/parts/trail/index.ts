import * as T from "three";

import type { Build, Solid } from "../../core/types";
import { materials as fair } from "../fair/shade";
import { Kit } from "../hub/kit";
import { cells, picker, type Picker } from "../hub/lod";
import { looks } from "../hub/look";
import { finish } from "../hub/mesh";
import { materials as shared } from "../hub/shade";
import { buildFloor } from "./floor";
import { height, surface, within } from "./ground";
import { furnish } from "./place";
import { houses, planters, shuts } from "./plan";
import { grow } from "./plants";
import { materials } from "./shade";

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), pickers: Picker[] = [], same = new T.Matrix4();
  await ctx.rest();
  group.name = "trail"; near.name = "near"; far.name = "far";
  near.visible = false;
  group.add(near, far);
  await ctx.rest();
  const old = shared(ctx), kin = fair(ctx), m = { ...materials(ctx), wall: kin.wall, soil: old.soil, mark: old.mark }, l = looks(ctx);
  await ctx.rest();
  for (const [n, s] of Object.entries(buildFloor())) {
    const mesh = finish(s, m[n as keyof typeof m], n);
    await ctx.rest();
    mesh.name = `trail-${n}`;
    if (n === "wall") mesh.castShadow = true;
    if (n === "mark") { mesh.renderOrder = -1; const { all, items } = cells(mesh.geometry, 8); pickers.push(picker(mesh.geometry, all, items, [24])); }
    await ctx.rest();
    near.add(mesh);
    await ctx.rest();
    if (n === "paving" || n === "earth" || n === "seam" || n === "planks") { const copy = new T.Mesh(mesh.geometry, mesh.material); copy.name = `trail-far-${n}`; copy.receiveShadow = true; copy.matrixAutoUpdate = false; far.add(copy); }
  }
  await ctx.rest();
  const { kits: [full, ...rest], items, solids, walls } = furnish(), print = new Kit().print, starts = [0];
  await ctx.rest();
  print.stamp(full.print, same);
  await ctx.rest();
  for (const k of rest) { starts.push(full.ware.i.length); await ctx.rest(); full.ware.stamp(k.ware, same); }
  await ctx.rest();
  const all = Uint32Array.from(full.ware.i), g = full.ware.build();
  await ctx.rest();
  pickers.push(picker(g, all, items.map((q) => ({ ...q, levels: q.levels.map(([a, b], j): [number, number] => [a + starts[j], b]) })), [8, 18]));
  await ctx.rest();
  const add = (name: string, geometry: T.BufferGeometry, material: T.Material) => { const mesh = new T.Mesh(geometry, material); mesh.name = `trail-${name}`; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; near.add(mesh); };
  add("ware", g, l.ware);
  await ctx.rest();
  if (print.i.length) add("print", print.build(), l.print);
  await ctx.rest();
  const last = new T.Vector2(1e9, 0), detail = (x: number, z: number) => { if (Math.hypot(last.x - x, last.y - z) < 0.75) return; last.set(x, z); for (const p of pickers) p.pick(x, z); };
  await ctx.rest();
  detail(-60, -172);
  await ctx.rest();
  const green = grow(ctx, near, far), barred = () => walls.filter((w) => w.name !== "River Launches" || !ctx.parts.bazaar?.landing).flatMap((w) => w.lines);
  await ctx.rest();
  return {
    group, height, surface, within, solids: (): Solid[] => [...solids, ...barred(), ...green.solids], planters, houses, shuts,
    after: green.plant,
    update(dt) { green.update(dt); if (near.visible) detail(ctx.camera.position.x, ctx.camera.position.z); },
  };
};
