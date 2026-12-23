import * as T from "three";
import type { Build, Solid } from "../../core/types";
import { dome } from "./cone";
import { front, pylon, solids } from "./front";
import { hollow } from "./hollow";
import { arches, falls, foot, peak, pools } from "./peak";
import { noise, paint, stone, textures, water } from "./shade";
import { signs } from "./signs";
import { Soup } from "./soup";

export const doors = [{ id: "wadio", x: 173, z: -123 }, { id: "youtube", x: 164.9, z: -121.2 }];

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), time = { value: 0 };
  await ctx.rest();
  near.name = "near"; far.name = "far";
  const cloud = noise(), white = paint(cloud), rock = stone(cloud, textures(ctx)), wet = water(cloud, time, ctx.calm), map = signs();
  await ctx.rest();
  const glass = new T.MeshStandardMaterial({ map, emissiveMap: map, emissive: "#ffffff", emissiveIntensity: 0.75, roughness: 0.3 });
  await ctx.rest();
  const mesh = (g: T.BufferGeometry, m: T.Material, to: T.Group, name: string, shade = true) => { const o = new T.Mesh(g, m); o.name = name; o.castShadow = shade; o.receiveShadow = true; to.add(o); };
  const [body, trim, lit, wash, thin, drip] = Array.from({ length: 6 }, () => new Soup());
  await ctx.rest();
  dome(body, true); await ctx.rest(); arches(body); await ctx.rest(); front(trim, lit);
  await ctx.rest();
  dome(thin, false); await ctx.rest(); arches(thin); await ctx.rest(); pylon(thin);
  await ctx.rest();
  falls(wash, true); await ctx.rest(); pools(wash); await ctx.rest(); falls(drip, true);
  await ctx.rest();
  mesh(body.geometry(), white, near, "white"); await ctx.rest(); mesh(trim.geometry(), white, near, "front"); await ctx.rest(); mesh(lit.geometry(), glass, near, "signs", false);
  await ctx.rest();
  mesh(await hollow(ctx.rest, await peak(ctx.rest, ctx.low ? 240 : 460, ctx.low ? 96 : 172, true)), rock, near, "peak"); await ctx.rest(); mesh(await hollow(ctx.rest, wash.geometry(), 0.3), wet, near, "water", false);
  await ctx.rest();
  mesh(thin.geometry(), white, far, "white"); await ctx.rest(); mesh(await hollow(ctx.rest, await peak(ctx.rest, 104, 56)), rock, far, "peak"); await ctx.rest(); mesh(await hollow(ctx.rest, drip.geometry(), 0.3), wet, far, "water", false);
  await ctx.rest();
  group.add(near, far);
  await ctx.rest();
  return { group, doors, solids: [...solids(), ...foot()] as Solid[], update: (dt) => { if (!ctx.calm) time.value = (time.value + dt) % 600; } };
};
