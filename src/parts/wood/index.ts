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
    const { tall, low, cards, solids: hard, mulch, lawn, verge } = await plan(stock, bloom, (x, z) => { const y = given?.(x, z); return y === undefined || !Number.isFinite(y) ? FLOOR : y; });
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
    const soil = new T.Mesh(mulch.build(), look.ground("green/tex/wood_chips_color.webp", "green/tex/wood_chips_normal.webp", 1.1, [80, 56, 27], "#4a3626", false)), turf = look.ground("grove/Grass001_color.webp", "grove/Grass001_normal.webp", 1.3, [68, 92, 40], "#475a2c", true), grass = new T.Mesh(lawn.build(), turf), patch = new T.Mesh(verge.build(), turf), wall = screen(ctx, cards), glimpse = wall.clone();
    await ctx.rest();
    // three floors that stop short of the walls round them: both side streets by the end house, and a corner of the castle court
    const slab = (y: number, ...p: [number, number][]) => { const q = T.ShapeUtils.triangulateShape(p.map(([x, z]) => new T.Vector2(x, z)), []).flatMap((f) => { const [a, b, c] = f.map((i) => p[i]), up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) > 0; return up ? [a, b, c] : [a, c, b]; }); return { at: q.flatMap(([x, z]) => [x, y, z]), uv: q.flat() }; };
    const slabs = [slab(0.118, [-29.4, -52], [-26.9, -52], [-26.9, -41.4], [-29.4, -41.4]), slab(0.118, [27.3, -52.8], [36.4, -52], [36.1, -43.2], [25.9, -45], [25.9, -46.4], [27.3, -47.3])], apron = new T.Mesh(new T.BufferGeometry(), new T.MeshStandardMaterial({ map: ctx.tex("upper/tex/red_brick_03_color.webp", { srgb: true, metres: 1.6 }), color: "#b7aaa2", roughness: 0.93 }));
    apron.geometry.setAttribute("position", new T.Float32BufferAttribute(slabs.flatMap((q) => q.at), 3)); apron.geometry.setAttribute("uv", new T.Float32BufferAttribute(slabs.flatMap((q) => q.uv), 2)); apron.geometry.computeVertexNormals();
    apron.name = "apron"; apron.receiveShadow = true; group.add(apron);
    const nook = new T.Mesh(new T.PlaneGeometry(2.6, 3).rotateX(-Math.PI / 2).translate(9.3, 0.5, -253.7), new T.MeshStandardMaterial({ color: "#77716f", roughness: 0.95 })); nook.name = "nook"; nook.receiveShadow = true; group.add(nook);
    patch.name = "verge"; patch.receiveShadow = true; group.add(patch);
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
