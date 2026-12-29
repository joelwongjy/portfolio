import * as T from "three";

import { HUB_FOUNTAINS, HUB_LAMPS, TOWERS } from "../../core/castle-plan";
import type { Build, Solid } from "../../core/types";
import { buildBanks, dressGrotto, buildRocks, buildWalls } from "./banks";
import { buildBirds, FLOCK } from "./birds";
import { buildBridge } from "./bridge";
import { buildJets } from "./jets";
import { Soup } from "./kit";
import { bankMaterial, leafMaterial, ripples, shared, stoneMaterial, woodMaterial } from "./mats";
import { edges } from "./plan";
import { materials } from "../castle/mats";
import { buildFar } from "./far";
import { lace } from "./fence";
import { buildLitter, buildSmall } from "./small";
import { buildWater } from "./water";

export const build: Build = (ctx) => {
  shared.uRip.value = ripples(ctx.low ? 2 : 8);
  const group = new T.Group(), near = new T.Group(), far = new T.Group();
  group.name = "moat"; near.name = "near"; far.name = "far";
  group.add(near, far);
  const stone = new Soup(), wood = new Soup(), soil = new Soup(), litter = new Soup(), distant = new Soup(), leaf = new Soup(), wall = new Soup(), net = new Soup();
  const bridge = buildBridge(stone, wood, wall, net);
  buildBanks(soil, stone, leaf);
  buildRocks(stone);
  const walls = buildWalls(stone, wall), rails = buildSmall(wood), jets = buildJets(ctx, wood);
  buildLitter(litter, ctx.low);
  buildFar(distant);
  dressGrotto(leaf);
  const stoneM = stoneMaterial(ctx), woodM = woodMaterial(ctx);
  const add = (to: T.Group, name: string, s: Soup, m: T.Material, cast = true) => { const mesh = new T.Mesh(s.geometry(), m); mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true; to.add(mesh); return mesh; };
  add(near, "stone", stone, stoneM);
  add(near, "wood", wood, woodM);
  const block = new T.Mesh(wall.geometry(true), materials(ctx).stone);
  block.name = "wall"; block.castShadow = block.receiveShadow = true;
  near.add(block);
  add(near, "net", net, lace(ctx.low ? 2 : 8));
  add(near, "bank", soil, bankMaterial(ctx), false);
  for (let i = 0; i < leaf.n.length; i += 3) { leaf.n[i] *= 0.45; leaf.n[i + 1] = 0.85; leaf.n[i + 2] *= 0.45; }
  add(near, "creepers", leaf, leafMaterial(ctx), false);
  const floating = add(near, "litter", litter, woodM, false);
  add(far, "far", distant, stoneM, false);
  far.visible = false;

  const blank = { x: 0, z: 0, power: 0, tight: 14 };
  const water = buildWater(ctx, [...jets.stirs, ...Array.from({ length: FLOCK }, () => ({ ...blank }))]);
  if (ctx.calm) for (let i = 0; i < jets.stirs.length; i++) water.uniforms.uStir.value[i].z *= 0.15;
  const birds = buildBirds(ctx, woodM, water.uniforms.uKoi.value, water.uniforms.uStir.value.slice(jets.stirs.length));
  near.add(water.mesh, jets.group, birds.group);
  water.skip.push(floating, jets.group, ...["stone", "wood", "net", "creepers", "bank"].flatMap((n) => near.getObjectByName(n) ?? []));

  if (new URLSearchParams(location.search).has("blocks")) {
    const m = new T.MeshStandardMaterial({ color: "#b9a9a0", roughness: 0.9 }), top = new T.MeshStandardMaterial({ color: "#4a6f86", roughness: 0.7 });
    for (const t of TOWERS) if (t.h && t.c[1] < -240 && Math.abs(t.c[0]) < 22) {
      const body = new T.Mesh(new T.CylinderGeometry(t.r, t.r, t.h + 1.4, 20), m), cap = new T.Mesh(new T.ConeGeometry(t.r * 1.15, t.r * 2.6, 20), top);
      body.position.set(t.c[0], t.h / 2 - 0.7, t.c[1]); cap.position.set(t.c[0], t.h + t.r * 1.3, t.c[1]);
      body.castShadow = cap.castShadow = body.receiveShadow = true;
      near.add(body, cap);
    }
    for (const [x, w] of [[-7.2, 8.6], [6.6, 6.6]]) { const b = new T.Mesh(new T.BoxGeometry(w, 8.4, 6), m); b.position.set(x, 2.8, -245.6); b.castShadow = b.receiveShadow = true; near.add(b); }
  }

  const solids: Solid[] = [...edges(), ...bridge.parapets, ...bridge.solids, ...walls, ...rails];
  return {
    group, solids, parapets: bridge.parapets, lamps: HUB_LAMPS.filter(([x, z]) => Math.abs(x) < 3 && z < -219 && z > -237), fountains: HUB_FOUNTAINS, mirror: water.take,
    update(dt) {
      const z = ctx.camera.position.z, at = ctx.ride.z;
      near.visible = Math.min(z, at) < -88;
      far.visible = z > -94 && z < 60;
      if (!near.visible) return;
      shared.uClock.value += dt * (ctx.calm ? 0.12 : 1);
      birds.update(ctx.time);
    },
    late() { if (near.visible) water.update(); },
  };
};
