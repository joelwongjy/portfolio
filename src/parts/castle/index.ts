import * as T from "three";

import type { Build } from "../../core/types";
import { lifts } from "./banners";
import { raise } from "./build";
import { Kit } from "./kit";
import { clock, materials } from "./mats";
import { gate, solids } from "./solids";

const SWAP = -95, OVER = 3;

export const build: Build = (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), kits: [Kit, T.Group][] = [], mats = materials(ctx);
  near.name = "near"; far.name = "far";
  for (const [to, fine] of [[near, true], [far, false]] as const) {
    const k = new Kit(fine);
    raise(k);
    kits.push([k, to]);
    for (const [m, s] of k.soups) {
      const cast = s.sunless(mats[m].side === T.DoubleSide), g = s.geometry(m), mesh = new T.Mesh(g, mats[m]);
      mesh.onBeforeShadow = () => g.setDrawRange(0, cast);
      mesh.onAfterShadow = () => g.setDrawRange(0, Infinity);
      mesh.userData.cast = cast / 3;
      mesh.name = `castle-${m}`;
      mesh.receiveShadow = true;
      mesh.castShadow = m !== "glass";
      to.add(mesh);
    }
  }
  far.visible = false;
  group.add(near, far);
  const update = (dt: number) => {
    if (!ctx.calm) clock.value += dt;
    const z = ctx.camera.position.z;
    if (near.visible ? z > SWAP + OVER : z < SWAP - OVER) { near.visible = !near.visible; far.visible = !near.visible; }
  };
  const after = () => {
    const lift = lifts(ctx.parts.moat?.group);
    for (const [k, to] of kits) for (const { pole, from, to: end } of k.hung) for (const [m, n] of end) {
      const g = (to.getObjectByName(`castle-${m}`) as T.Mesh).geometry, p = g.attributes.position, uv = g.attributes.uv;
      for (let i = from.get(m) ?? 0; i < n; i++) { p.setY(i, p.getY(i) + lift[pole]); uv.setY(i, uv.getY(i) + lift[pole]); }
      p.needsUpdate = uv.needsUpdate = true;
      g.computeBoundingSphere();
    }
    kits.length = 0;
  };
  return { group, update, after, solids, gate };
};
