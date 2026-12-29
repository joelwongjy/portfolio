import * as T from "three";

import { later } from "../../core/quarry";
import type { Build, Part } from "../../core/types";
import { picker, type Picker } from "../hub/lod";
import { looks } from "../hub/look";
import { finish } from "../hub/mesh";
import { materials as shared } from "../hub/shade";
import { height, surface, within } from "./ground";
import { materials } from "./shade";

type Ground = Part & { height?: (x: number, z: number) => number; surface?: (x: number, z: number) => string };
export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), pickers: Picker[] = [];
  await ctx.rest();
  group.name = "fair"; near.name = "near"; far.name = "far";
  near.visible = false;
  group.add(near, far);
  await ctx.rest();
  const old = shared(ctx), m = { ...materials(ctx), soil: old.soil, mark: old.mark }, l = looks(ctx);
  await ctx.rest();
  const made = await later(ctx.low).fair, { items, solids } = made;
  await ctx.rest();
  for (const [n, { geometry, marks }] of Object.entries(made.floor)) {
    const mesh = finish(geometry, m[n as keyof typeof m], n);
    mesh.name = `fair-${n}`;
    if (n === "wall") mesh.castShadow = true;
    if (marks) { mesh.renderOrder = -1; pickers.push(picker(mesh.geometry, marks.all, marks.items, [24])); }
    near.add(mesh);
    if (n === "paving" || n === "setts") { const copy = new T.Mesh(mesh.geometry, mesh.material); copy.name = `fair-far-${n}`; copy.receiveShadow = true; copy.matrixAutoUpdate = false; far.add(copy); }
    await ctx.rest();
  }
  pickers.push(picker(made.ware, made.all, items, [8, 18]));
  await ctx.rest();
  const add = (name: string, geometry: T.BufferGeometry, material: T.Material) => { const mesh = new T.Mesh(geometry, material); mesh.name = `fair-${name}`; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; near.add(mesh); };
  add("ware", made.ware, l.ware);
  await ctx.rest();
  if (made.print) add("print", made.print, l.print);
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
