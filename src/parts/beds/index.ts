import * as T from "three";

import type { Build, Ctx, Part, Solid } from "../../core/types";
import { nursery as flowers } from "../grove/flowers";
import { looks, wind } from "../grove/look";
import { prune } from "../grove/clear";
import { smooth } from "../grove/space";
import { Thicket } from "../grove/weave";
import { plan, type Frame } from "./plan";
import { screen, thin } from "./screen";
import { nursery as trees } from "./trees";

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), solids: Solid[] = [], full = { value: 1 }, want = { value: 0.3 };
  await ctx.rest();
  group.name = "beds"; near.name = "near"; far.name = "far";
  group.add(near, far);
  await ctx.rest();
  const look = looks(ctx, { full, palm: "beds/palm.webp" }), stock = await trees(ctx.low ? 0.6 : 1, ctx.rest), bloom = flowers(ctx.low ? 0.6 : 0.85), goal = ctx.low ? 90000 : 190000, away = ctx.low ? 14000 : 27000;
  await ctx.rest();
  let crowns: Thicket | undefined, floor: Thicket | undefined, echo = 0, last = 0, hidden: number[] = [], cleared: object[] = [];
  const follow = (g: T.Group, on: boolean) => { let seen = on; Object.defineProperty(g, "visible", { get: () => seen, set: (v: boolean) => { seen = v; if (v && crowns && crowns.parent !== g) { g.add(crowns); for (const i of hidden) crowns.setVisibleAt(i, g === near); } } }); };
  follow(near, true); await ctx.rest(); follow(far, false);
  await ctx.rest();
  const plant = async () => {
    const height = (ctx.parts.avenue as (Part & { height?: (x: number, z: number) => number }) | undefined)?.height ?? (() => 0), hub = (ctx.parts.hub as (Part & { height?: (x: number, z: number) => number }) | undefined)?.height ?? (() => 0);
    const down = new T.Vector3(0, -1, 0), from = new T.Vector3(), ray = new T.Raycaster(undefined, undefined, 0, 6), track = ctx.parts.track?.group;
    await ctx.rest();
    track?.updateMatrixWorld(true);
    await ctx.rest();
    const rock = (x: number, z: number) => { ray.set(from.set(x, 5, z), down); return track ? (ray.intersectObject(track, true).find((h) => h.face && h.face.normal.y > 0.3)?.point.y ?? null) : null; };
    const { tall, low, solids: hard, mulch, cards } = plan(stock, bloom, (x, z) => (x > 55 && x < 216 ? Math.max(0, height(x, z)) : x <= 55 ? hub(x, z) : 0), rock, (ctx.parts.halls as (Part & { vines?: Frame[] }) | undefined)?.vines);
    await ctx.rest();
    cleared = [await prune(stock.shapes, tall, hard, new Set([stock.name.ficus])), await prune(Object.values(bloom).map((b) => b.shape), low, hard), thin(cards)];
    await ctx.rest();
    solids.push(...hard);
    await ctx.rest();
    const grand = ["ficus", "ficusB", "scrub", "redwood", "pine", "date", "queen"].map((n) => stock.name[n]);
    await ctx.rest();
    hidden = tall.flatMap((t, i) => (grand.includes(t.shape) && t.x < 130 && t.size > 0.6 ? [] : [i]));
    await ctx.rest();
    const high = look.plant(0.1, [2.7, 3.2]), under = look.plant(0.16, [2.6, 1.7]);
    await ctx.rest();
    crowns = new Thicket(stock.shapes, tall, high.body, high.depth, full, want, ctx.camera, high.shade, 0.02);
    await ctx.rest();
    floor = new Thicket(Object.values(bloom).map((b) => b.shape), low, under.body, under.depth, full, want, ctx.camera, under.shade, 0.06);
    await ctx.rest();
    crowns.name = "crowns"; floor.name = "floor";
    near.add(crowns, floor);
    await ctx.rest();
    const soil = new T.Mesh(mulch.build(), look.ground("green/tex/wood_chips_color.webp", "green/tex/wood_chips_normal.webp", 1.1, [80, 56, 27], "#4a3626", false));
    await ctx.rest();
    soil.name = "soil"; soil.receiveShadow = true;
    near.add(soil, screen(ctx, cards));
  };
  return {
    group, solids: () => solids, after: plant,
    get cleared() { return cleared; },
    get drawn() { return [crowns?.seen, floor?.seen, echo, want.value]; },
    update(dt: number, c: Ctx) {
      if (!c.parts.grove) { wind.force.value = c.calm ? 0 : 1; if (!c.calm) wind.time.value += dt; }
      if (!crowns || !floor) return;
      const { z } = c.camera.position, close = near.visible, top = close ? goal : away * smooth(20, -110, z), seen = crowns.seen + (close ? floor.seen : 0), mirrored = crowns.mirrored + floor.mirrored;
      crowns.visible = close || z < -60;
      echo = Math.max(echo * 0.9, mirrored > goal * 0.4 ? 0 : mirrored);
      crowns.mirrored = floor.mirrored = 0;
      if (seen > 0 && c.time > last) { last = c.time; const next = Math.min(close ? 2.5 : 1, want.value * (top / (seen + echo))); want.value += (Math.max(0.02, next) - want.value) * (next < want.value ? 0.6 : 0.2); }
    },
  };
};
