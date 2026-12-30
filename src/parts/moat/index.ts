import * as T from "three";

import { HUB_FOUNTAINS, HUB_LAMPS, TOWERS } from "../../core/castle-plan";
import { quarry } from "../../core/quarry";
import type { Build, Solid } from "../../core/types";
import { buildBirds, FLOCK } from "./birds";
import { buildJets } from "./jets";
import { Soup } from "./kit";
import { bankMaterial, leafMaterial, ripples, shared, stoneMaterial, woodMaterial } from "./mats";
import { edges } from "./plan";
import { materials } from "../castle/mats";
import { lace } from "./fence";
import { buildWater } from "./water";

export const build: Build = async (ctx) => {
  shared.uRip.value = ripples(ctx.low ? 2 : 8);
  const group = new T.Group(), near = new T.Group(), far = new T.Group();
  group.name = "moat"; near.name = "near"; far.name = "far";
  group.add(near, far);
  const made = await quarry(ctx.low).moat, jets = buildJets(ctx, new Soup());
  const stoneM = stoneMaterial(ctx), woodM = woodMaterial(ctx);
  const add = (to: T.Group, name: string, g: T.BufferGeometry, m: T.Material, cast = true) => { const mesh = new T.Mesh(g, m); mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true; to.add(mesh); return mesh; };
  add(near, "stone", made.stone, stoneM);
  add(near, "wood", made.wood, woodM);
  const block = new T.Mesh(made.wall, materials(ctx).stone);
  block.name = "wall"; block.castShadow = block.receiveShadow = true;
  near.add(block);
  add(near, "net", made.net, lace(ctx.low ? 2 : 8));
  add(near, "bank", made.bank, bankMaterial(ctx), false);
  add(near, "creepers", made.leaf, leafMaterial(ctx), false);
  const floating = add(near, "litter", made.litter, woodM, false);
  add(far, "far", made.far, stoneM, false);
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

  const solids: Solid[] = [...edges(), ...made.parapets, ...made.solids, ...made.walls, ...made.rails];
  return {
    group, solids, parapets: made.parapets, lamps: HUB_LAMPS.filter(([x, z]) => Math.abs(x) < 3 && z < -219 && z > -237), fountains: HUB_FOUNTAINS, mirror: water.take,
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
