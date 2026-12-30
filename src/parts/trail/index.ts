import * as T from "three";

import { later } from "../../core/quarry";
import type { Build, Solid } from "../../core/types";
import { materials as fair } from "../fair/shade";
import { picker, type Picker } from "../hub/lod";
import { looks } from "../hub/look";
import { finish } from "../hub/mesh";
import { materials as shared } from "../hub/shade";
import { height, surface, within } from "./ground";
import { houses, planters, shuts } from "./plan";
import { grow } from "./plants";
import { materials } from "./shade";

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), pickers: Picker[] = [];
  await ctx.rest();
  group.name = "trail"; near.name = "near"; far.name = "far";
  near.visible = false;
  group.add(near, far);
  await ctx.rest();
  const old = shared(ctx), kin = fair(ctx), m = { ...materials(ctx), wall: kin.wall, soil: old.soil, mark: old.mark }, l = looks(ctx);
  await ctx.rest();
  const made = await later(ctx.low).trail, { items, solids, walls } = made;
  await ctx.rest();
  for (const [n, { geometry, marks }] of Object.entries(made.floor)) {
    const mesh = finish(geometry, m[n as keyof typeof m], n);
    mesh.name = `trail-${n}`;
    if (n === "wall") mesh.castShadow = true;
    if (marks) { mesh.renderOrder = -1; pickers.push(picker(mesh.geometry, marks.all, marks.items, [24])); }
    near.add(mesh);
    await ctx.rest();
    if (n === "paving" || n === "earth" || n === "seam" || n === "planks") { const copy = new T.Mesh(mesh.geometry, mesh.material); copy.name = `trail-far-${n}`; copy.receiveShadow = true; copy.matrixAutoUpdate = false; far.add(copy); }
  }
  pickers.push(picker(made.ware, made.all, items, [8, 18]));
  await ctx.rest();
  const add = (name: string, geometry: T.BufferGeometry, material: T.Material) => { const mesh = new T.Mesh(geometry, material); mesh.name = `trail-${name}`; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; near.add(mesh); };
  add("ware", made.ware, l.ware);
  await ctx.rest();
  if (made.print) add("print", made.print, l.print);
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
