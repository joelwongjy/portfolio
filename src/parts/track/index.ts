import * as T from "three";

import type { Build, Ctx, Solid } from "../../core/types";
import { Soup } from "../moat/kit";
import { ripples, shared } from "../moat/mats";
import { buildBeam, buildPylons, pylons } from "./beam";
import { buildDeck, buildFarDeck, buildNorth, buildPosts, northPosts } from "./deck";
import { buildDock, buildFalls, buildWater } from "./lagoon";
import { buildMaterial, paneMaterial, rockMaterial } from "./mats";
import { MARK } from "./motion";
import { buildMover } from "./mover";
import { BEAM, forks, STATION } from "./plan";
import { buildFlags, buildSign, printMaterial, SIGNS } from "./sign";
import { buildRocks } from "./rocks";
import { buildTrain } from "./train";
import { buildWay } from "./way";

const EAST = ["avenue", "orbit", "halls", "dome", "track", "beds"];

const watchLagoon = (ctx: Ctx, hide: T.Object3D[], done: () => void) => {
  const target = new T.WebGLCubeRenderTarget(ctx.low ? 128 : 256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  const probe = new T.CubeCamera(0.1, 900, target);
  probe.position.set(170, 0.4, -262);
  let touched = performance.now(), taken = -1;
  addEventListener("load-progress", () => { touched = performance.now(); });
  return {
    texture: target.texture,
    update() {
      const t = performance.now();
      if (taken > touched || !ctx.scene.environment || t - touched < 700) return;
      taken = t;
      const { renderer, scene } = ctx, halves = EAST.flatMap((n) => ctx.parts[n]?.group.children ?? []).filter((c) => c.name === "near" || c.name === "far"), away = ["people", "scooter", "drive", "upper", "shops", "road", "green", "castle", "moat"].flatMap((n) => ctx.parts[n]?.group ?? []);
      const all = [...halves, ...away, ...hide], was = all.map((o) => o.visible), shadows = renderer.shadowMap.autoUpdate;
      for (const o of halves) o.visible = o.name === "near";
      for (const o of [...away, ...hide]) o.visible = false;
      renderer.shadowMap.autoUpdate = false;
      probe.updateMatrixWorld(true);
      probe.update(renderer, scene);
      renderer.shadowMap.autoUpdate = shadows;
      all.forEach((o, i) => { o.visible = was[i]; });
      done();
    },
  };
};

export const build: Build = async (ctx) => {
  shared.uRip.value ??= ripples(ctx.low ? 2 : 8);
  await ctx.rest();
  const group = new T.Group(), near = new T.Group(), far = new T.Group();
  await ctx.rest();
  group.name = "track"; near.name = "near"; far.name = "far";
  group.add(near, far);
  await ctx.rest();
  const deck = new Soup(), line = new Soup(), shore = new Soup(), pane = new Soup(), print = new Soup(), stone = new Soup(), distant = new Soup(), poster = new Soup();
  await ctx.rest();
  await buildDeck(deck, pane, ctx.low, ctx.rest);
  await ctx.rest();
  for (const at of SIGNS) buildSign(deck, print, at, true);
  await ctx.rest();
  buildFlags(deck, print);
  await ctx.rest();
  buildNorth(line, pane, 1.5, true);
  await ctx.rest();
  buildPosts(line);
  await ctx.rest();
  buildWay(line, true);
  await ctx.rest();
  buildBeam(line, 1.5, true);
  await ctx.rest();
  buildPylons(line, true);
  await ctx.rest();
  buildDock(shore);
  await ctx.rest();
  await buildRocks(stone, ctx.low);
  await ctx.rest();
  buildFarDeck(distant);
  await ctx.rest();
  for (const at of SIGNS) buildSign(distant, poster, at, false);
  await ctx.rest();
  buildNorth(distant, pane, 9, false);
  await ctx.rest();
  buildWay(distant, false);
  await ctx.rest();
  buildBeam(distant, 5, false);
  await ctx.rest();
  buildPylons(distant, false);

  await ctx.rest();
  const solid = buildMaterial(ctx), paper = printMaterial(ctx);
  await ctx.rest();
  const add = (to: T.Group, name: string, s: Soup, m: T.Material, cast = true) => { const mesh = new T.Mesh(s.geometry(), m); mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true; to.add(mesh); return mesh; };
  add(near, "deck", deck, solid);
  await ctx.rest();
  add(near, "line", line, solid);
  await ctx.rest();
  add(near, "shore", shore, solid);
  await ctx.rest();
  add(near, "stone", stone, rockMaterial(ctx));
  await ctx.rest();
  add(near, "print", print, paper);
  await ctx.rest();
  const glass = add(near, "pane", pane, paneMaterial(), false);
  await ctx.rest();
  glass.renderOrder = 4;
  add(far, "distant", distant, solid, false);
  await ctx.rest();
  add(far, "poster", poster, paper, false);

  await ctx.rest();
  const falls = buildFalls(), train = buildTrain(ctx);
  await ctx.rest();
  const hidden: T.Object3D[] = [falls, glass, train.near], probe = watchLagoon(ctx, hidden, () => { water.uniforms.uReady.value = 1; });
  await ctx.rest();
  const water = buildWater(ctx, probe.texture);
  await ctx.rest();
  hidden.push(water.mesh);
  await ctx.rest();
  near.add(water.mesh, falls, train.near);
  await ctx.rest();
  far.add(train.far);
  await ctx.rest();
  const mover = buildMover(ctx);
  await ctx.rest();
  group.add(train.rig, mover.group);

  await ctx.rest();
  const solids: Solid[] = [
    ...forks.map((f) => { const [x, , z] = f.line.at(f.s); return { x, z, r: 0.75 }; }),
    ...pylons.filter((p) => !p.wet && p.z > -300).map(({ x, z }) => ({ x, z, r: 0.9 })),
    ...northPosts().filter(({ p }) => p[2] > -300).map(({ p }) => ({ x: p[0], z: p[2], r: 0.45 })),
  ];
  await ctx.rest();
  const { motion } = train, monorail = Object.assign(motion.now, { cars: train.bones as T.Object3D[], leaves: train.leaves, mark: MARK, show: train.show, setMode: motion.setMode, setLever: motion.setLever, setDoors: motion.setDoors, setHorn: motion.setHorn, setLight: motion.setLight, emergency: motion.emergency });
  await ctx.rest();
  return {
    group, solids, train: train.now, seek: train.seek, beam: BEAM, station: STATION, monorail, mover: mover.now, rides: { spots: [mover.spot], floors: [mover.floor] },
    update(dt) {
      if (!ctx.parts.moat) shared.uClock.value += dt * (ctx.calm ? 0.12 : 1);
      train.update(dt);
      mover.update(dt);
      let pass = 0;
      train.rig.children.forEach((b, i) => { const { x, y, z } = b.position, q = b.quaternion; water.uniforms.uCars.value[i].set(x, y, z, Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y))); if (x > 140 && z < -225 && z > -305) pass = 1; });
      water.uniforms.uPass.value = pass;
      probe.update();
    },
  };
};
