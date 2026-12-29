import * as T from "three";

import type { Build, Part } from "../../core/types";
import { Kit } from "../hub/kit";
import { cells, picker, type Picker } from "../hub/lod";
import { looks } from "../hub/look";
import { finish, shape } from "../hub/mesh";
import { materials as shared } from "../hub/shade";
import { buildFloor } from "./floor";
import { height, surface, within } from "./ground";
import { furnish } from "./place";
import { materials } from "./shade";

type Ground = Part & { height?: (x: number, z: number) => number; surface?: (x: number, z: number) => string };
export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), pickers: Picker[] = [], same = new T.Matrix4();
  await ctx.rest();
  group.name = "fair"; near.name = "near"; far.name = "far";
  near.visible = false;
  group.add(near, far);
  await ctx.rest();
  const old = shared(ctx), m = { ...materials(ctx), soil: old.soil, mark: old.mark }, l = looks(ctx);
  await ctx.rest();
  for (const [n, s] of Object.entries(buildFloor())) {
    const mesh = finish(shape(s), m[n as keyof typeof m], n);
    await ctx.rest();
    mesh.name = `fair-${n}`;
    if (n === "wall") mesh.castShadow = true;
    if (n === "mark") { mesh.renderOrder = -1; const { all, items } = cells(mesh.geometry, 8); pickers.push(picker(mesh.geometry, all, items, [24])); }
    await ctx.rest();
    near.add(mesh);
    await ctx.rest();
    if (n === "paving" || n === "setts") { const copy = new T.Mesh(mesh.geometry, mesh.material); copy.name = `fair-far-${n}`; copy.receiveShadow = true; copy.matrixAutoUpdate = false; far.add(copy); }
  }
  await ctx.rest();
  const { kits: [full, ...rest], items, solids } = furnish(), print = new Kit().print, starts = [0];
  await ctx.rest();
  print.stamp(full.print, same);
  await ctx.rest();
  for (const k of rest) { starts.push(full.ware.i.length); await ctx.rest(); full.ware.stamp(k.ware, same); }
  await ctx.rest();
  const all = Uint32Array.from(full.ware.i), g = full.ware.build();
  await ctx.rest();
  pickers.push(picker(g, all, items.map((q) => ({ ...q, levels: q.levels.map(([a, b], j): [number, number] => [a + starts[j], b]) })), [8, 18]));
  await ctx.rest();
  const add = (name: string, geometry: T.BufferGeometry, material: T.Material) => { const mesh = new T.Mesh(geometry, material); mesh.name = `fair-${name}`; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; near.add(mesh); };
  add("ware", g, l.ware); await ctx.rest(); add("print", print.build(), l.print);
  await ctx.rest();
  const last = new T.Vector2(1e9, 0), detail = (x: number, z: number) => { if (Math.hypot(last.x - x, last.y - z) < 0.75) return; last.set(x, z); for (const p of pickers) p.pick(x, z); };
  await ctx.rest();
  detail(0, -290);
  await ctx.rest();
  return {
    group, height, surface, solids,
    after() {
      const road = ctx.parts.road as Ground | undefined, base = road?.height, under = road?.surface;
      if (!road || !base || !under) return;
      road.height = (x, z) => (within(x, z) ? height(x, z) : base(x, z));
      road.surface = (x, z) => (within(x, z) ? surface(x, z) : under(x, z));
    },
    update() { if (near.visible) detail(ctx.camera.position.x, ctx.camera.position.z); },
  };
};
