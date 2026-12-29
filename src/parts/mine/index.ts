import * as T from "three";

import type { Rides } from "../../core/rides";
import type { Build } from "../../core/types";
import { Soup } from "../moat/kit";
import { buildTrees } from "../light/trees";
import { belt, scrub } from "./green";
import { boulders, makeField, land, lining, ponds, rockMaterial, spires } from "./rock";
import { buildTrack } from "./rail";
import { buildRide } from "./ride";
import { buildYard, floor, signs, solids } from "./yard";
import { timber } from "./timber";

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group();
  await ctx.rest();
  group.name = "mine"; near.name = "near"; far.name = "far";
  group.add(near, far);
  await ctx.rest();
  const field = await makeField(ctx.low), rock = rockMaterial(ctx), wood = timber(ctx);
  await ctx.rest();
  const add = (to: T.Group, name: string, g: T.BufferGeometry, m: T.Material, cast = true) => { const o = new T.Mesh(g, m); o.name = `mine-${name}`; o.castShadow = cast; o.receiveShadow = true; to.add(o); return o; };
  add(near, "land", await land(field), rock);
  await ctx.rest();
  add(near, "spires", spires(field, false), rock);
  await ctx.rest();
  add(near, "boulders", boulders(field), rock);
  await ctx.rest();
  group.add(buildTrees(ctx, belt(field)));
  await ctx.rest();
  add(near, "lining", lining(field), rockMaterial(ctx, T.DoubleSide), false);
  await ctx.rest();
  add(near, "track", await buildTrack(field), wood);
  await ctx.rest();
  add(far, "land", await land(field, 3), rock, false);
  await ctx.rest();
  add(far, "spires", spires(field, true), rock, false);
  await ctx.rest();
  const wet = new T.MeshStandardMaterial({ color: "#3f4a35", roughness: 0.07, transparent: true, opacity: 0.9 });
  await ctx.rest();
  for (const [x, z, rx, rz] of ponds) { const g = new T.CircleGeometry(1.2, 40).rotateX(-Math.PI / 2).scale(rx, 1, rz).translate(x, -0.12, z); await ctx.rest(); add(near, "pond", g, wet, false); }
  await ctx.rest();
  const yard = new Soup(); await ctx.rest(); buildYard(yard, field); await ctx.rest(); scrub(yard, field); await ctx.rest(); add(near, "yard", yard.geometry(), wood); await ctx.rest(); near.add(signs());
  await ctx.rest();
  const ride = buildRide(ctx, wood); await ctx.rest(); group.add(ride.group);
  await ctx.rest();
  const rides: Rides = { spots: ride.spots, floors: [floor], lots: [{ id: "mine", at: [-135.4, 0, -211], heading: 0, reach: 4, foot: [-134.2, 0, -211.4] }] };
  return { group, solids, rides, train: ride.now, seek: ride.seek, after() { ride.person.dress(ctx); }, update(dt: number) { ride.update(dt); } };
};
