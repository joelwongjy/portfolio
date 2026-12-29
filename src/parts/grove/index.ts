import * as T from "three";

import { FLOOR, WATER_LEVEL } from "../../core/castle-plan";
import type { Build, Ctx, Part, Solid } from "../../core/types";
import { plan } from "./beds";
import { prune } from "./clear";
import { nursery as flowers } from "./flowers";
import { full, looks, pile, want, wind } from "./look";
import { smooth } from "./space";
import { nursery as trees } from "./trees";
import { Thicket } from "./weave";

const flat = (x: number, z: number) => (z < -250 ? FLOOR : 0);
export const build: Build = (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), solids: Solid[] = [], thickets: Thicket[] = [];
  group.name = "grove"; near.name = "near"; far.name = "far";
  group.add(near, far);
  const look = looks(ctx), stock = trees(ctx.low ? 0.6 : 1), bloom = flowers(ctx.low ? 0.7 : 1), goal = ctx.low ? 115000 : 252000;
  const ground = { lawn: look.ground("grove/Grass001_color.webp", "grove/Grass001_normal.webp", 1.3, [68, 92, 40], "#475a2c", true), mulch: look.ground("green/tex/wood_chips_color.webp", "green/tex/wood_chips_normal.webp", 1.1, [80, 56, 27], "#4a3626", false) };
  let cleared: object[] = [];
  const plant = async () => {
    const hub = ctx.parts.hub as (Part & { height?: (x: number, z: number) => number }) | undefined, given = hub?.height;
    const height = given ? (x: number, z: number) => Math.max(WATER_LEVEL, given(x, z)) : flat;
    const stone: T.Object3D[] = [], ray = new T.Raycaster(), way = new T.Vector3();
    for (const n of ["castle", "moat"]) ctx.parts[n]?.group.traverse((o) => { if ((o as T.Mesh).isMesh && o.castShadow && !(o as T.SkinnedMesh).isSkinnedMesh) stone.push(o); });
    for (const o of stone) o.updateWorldMatrix(true, false);
    ray.far = 5;
    const face = (x: number, y: number, z: number, dx: number, dz: number) => {
      ray.set(way.set(x, y, z).clone(), new T.Vector3(dx, 0, dz).normalize());
      const hit = ray.intersectObjects(stone, false).find((h) => h.face);
      if (!hit) return null;
      const n = hit.face!.normal.clone().transformDirection(hit.object.matrixWorld);
      if (n.x * dx + n.z * dz > 0) n.negate();
      return Math.abs(n.y) > 0.6 ? null : { x: hit.point.x + n.x * 0.01, y: hit.point.y, z: hit.point.z + n.z * 0.01, nx: n.x, nz: n.z };
    };
    const { tall, low, solids: hard, lawn, mulch } = plan(stock, bloom, { height, face });
    cleared = [await prune(stock.shapes, tall, hard), await prune(Object.values(bloom).map((b) => b.shape), low, hard)];
    solids.push(...hard);
    const high = look.plant(0.1, [4, 3.2]), under = look.plant(0.16, [2.6, 1.7]), list = Object.values(bloom).map((b) => b.shape);
    const crowns = new Thicket(stock.shapes, tall, high.body, high.depth, full, want, ctx.camera, high.shade, 0.034), beds = new Thicket(list, low, under.body, under.depth, full, want, ctx.camera, under.shade, 0.065);
    crowns.name = "crowns"; beds.name = "beds";
    far.add(crowns); near.add(beds); thickets.push(crowns, beds);
    for (const [name, turf] of Object.entries({ lawn, mulch })) { const m = new T.Mesh(turf.build(), ground[name as "lawn"]); m.name = name; m.receiveShadow = true; near.add(m);
      if (name === "lawn" && !ctx.low) near.add(pile(m.geometry, look.ground("grove/Grass001_color.webp", "grove/Grass001_normal.webp", 1.3, [68, 92, 40], "#4c6230", true, true))); }
  };
  let last = 0, echo = 0;
  return {
    group, solids: () => solids, after: plant, stock, bloom,
    get cleared() { return cleared; },
    get drawn() { return [...thickets.map((t) => t.seen), echo]; },
    update(dt: number, c: Ctx) {
      near.visible = Math.min(c.camera.position.z, c.ride.z) < -76;
      far.visible = c.camera.position.z < 45;
      wind.force.value = c.calm ? 0 : 1;
      if (!c.calm) wind.time.value += dt;
      const seen = thickets.reduce((n, t) => n + (t.visible && t.parent!.visible ? t.seen : 0), 0);
      const mirrored = thickets.reduce((n, t) => n + t.mirrored, 0);
      echo = Math.max(echo * 0.9, mirrored > goal * 0.4 ? 0 : mirrored);
      for (const t of thickets) t.mirrored = 0;
      if (seen > 0 && c.time > last) { last = c.time; const z = c.camera.position.z, close = 1 - smooth(-128, -62, z), next = Math.min(1, want.value * ((36000 + (goal - 36000) * close) / (seen + echo))); want.value += (Math.max(0.03, next) - want.value) * 0.25; }
    },
  };
};
