import * as T from "three";

import { FLOOR } from "../../core/castle-plan";
import { later } from "../../core/quarry";
import type { Build, Ctx, Part, Solid } from "../../core/types";
import { screen, thin } from "../beds/screen";
import { prune } from "../grove/clear";
import { nursery as flowers, type Bed } from "../grove/flowers";
import { looks, wind } from "../grove/look";
import { nursery } from "../grove/trees";
import { Thicket, type Shape } from "../grove/weave";
import { plan } from "./plan";

type Stock = { shapes: Shape[]; name: Record<string, number>; near: number[] };
export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), solids: Solid[] = [], full = { value: 1 }, want = { value: 0.3 }, goal = ctx.low ? 80000 : 140000;
  await ctx.rest();
  group.name = "wood"; near.name = "near"; far.name = "far";
  near.visible = false;
  group.add(near, far);
  await ctx.rest();
  let crowns: Thicket | undefined, floor: Thicket | undefined, last = 0, cleared: object[] = [];
  const plant = async () => {
    const from = ctx.parts.grove as (Part & { stock?: Stock; bloom?: Record<string, Bed> }) | undefined, own = Object.entries(await later(ctx.low).wood), base: Stock = from?.stock ?? (nursery(ctx.low ? 0.6 : 1) as Stock), bloom = from?.bloom ?? flowers(ctx.low ? 0.7 : 1);
    await ctx.rest();
    const stock: Stock = { shapes: [...base.shapes, ...own.map(([, s]) => s.shape)], near: [...base.near, ...own.map(([, s]) => s.near)], name: { ...base.name, ...Object.fromEntries(own.map(([n], i) => [n, base.shapes.length + i])) } };
    await ctx.rest();
    const given = (ctx.parts.fair as (Part & { height?: (x: number, z: number) => number }) | undefined)?.height;
    const { tall, low, cards, solids: hard, mulch, lawn } = await plan(stock, bloom, (x, z) => { const y = given?.(x, z); return y === undefined || !Number.isFinite(y) ? FLOOR : y; });
    await ctx.rest();
    cleared = [await prune(stock.shapes, tall, hard), await prune(Object.values(bloom).map((b) => b.shape), low, hard), thin(cards)];
    await ctx.rest();
    solids.push(...hard);
    await ctx.rest();
    const pack = <V>(list: V[], plants: { shape: number }[]) => { const used = [...new Set(plants.map((p) => p.shape))].sort((a, b) => a - b); for (const p of plants) p.shape = used.indexOf(p.shape); return used.map((i) => list[i]); };
    const look = looks(ctx, { full }), high = look.plant(0.1, [3.2, 3.2]), under = look.plant(0.16, [2.6, 1.7]);
    await ctx.rest();
    crowns = new Thicket(pack(stock.shapes, tall), tall, high.body, high.depth, full, want, ctx.camera, high.shade, 0.03);
    await ctx.rest();
    floor = new Thicket(pack(Object.values(bloom).map((b) => b.shape), low), low, under.body, under.depth, full, want, ctx.camera, under.shade, 0.065);
    await ctx.rest();
    crowns.name = "crowns"; floor.name = "floor";
    const soil = new T.Mesh(mulch.build(), look.ground("green/tex/wood_chips_color.webp", "green/tex/wood_chips_normal.webp", 1.1, [80, 56, 27], "#4a3626", false)), grass = new T.Mesh(lawn.build(), look.ground("grove/Grass001_color.webp", "grove/Grass001_normal.webp", 1.3, [68, 92, 40], "#475a2c", true)), wall = screen(ctx, cards), glimpse = wall.clone();
    await ctx.rest();
    soil.name = "soil"; grass.name = "grass"; glimpse.name = "glimpse"; soil.receiveShadow = grass.receiveShadow = true;
    near.add(crowns, floor, soil, grass, wall); await ctx.rest(); far.add(glimpse);
  };
  return {
    group, solids: () => solids, after: plant,
    get cleared() { return cleared; },
    get drawn() { return [crowns?.seen, floor?.seen, want.value]; },
    update(dt: number, c: Ctx) {
      if (!c.parts.grove) { wind.force.value = c.calm ? 0 : 1; if (!c.calm) wind.time.value += dt; }
      if (!crowns || !floor || !near.visible) return;
      const mirrored = crowns.mirrored + floor.mirrored, seen = crowns.seen + floor.seen;
      crowns.mirrored = floor.mirrored = 0;
      if (seen > 0 && c.time > last) { last = c.time; const next = Math.min(2.5, want.value * (goal / (seen + (mirrored > goal * 0.4 ? 0 : mirrored)))); want.value += (Math.max(0.02, next) - want.value) * (next < want.value ? 0.6 : 0.2); }
    },
  };
};
