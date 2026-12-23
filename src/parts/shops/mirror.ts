import * as T from "three";

import type { Ctx } from "../../core/types";
import { shared, SPAN } from "./mats";

export const mirror = (ctx: Ctx, group: T.Object3D) => {
  const w = ctx.low ? 1024 : 2048, make = () => new T.WebGLRenderTarget(w, w / 4, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, samples: 0 });
  const sides = [make(), make()], half = (SPAN.south - SPAN.north) / 2, cam = new T.OrthographicCamera(-half, half, SPAN.top, 0, 0.05, 9.5);
  let dirty = true, last = -1e9, count = 0;
  const glass = () => group.children.filter((m) => m.name.endsWith("/glass"));
  const take = () => {
    const { renderer, scene } = ctx, hide = [ctx.parts.people?.group, ctx.parts.scooter?.group, ...glass()].filter((o): o is T.Object3D => Boolean(o?.visible));
    const keep = renderer.getRenderTarget(), back = scene.background, clear = renderer.getClearAlpha(), tone = renderer.toneMapping, colour = renderer.getClearColor(new T.Color());
    for (const o of hide) o.visible = false;
    scene.background = null; renderer.toneMapping = T.NoToneMapping; renderer.setClearColor(0x000000, 0);
    sides.forEach((t, i) => { cam.position.set(0, 0, (SPAN.south + SPAN.north) / 2); cam.up.set(0, 1, 0); cam.lookAt(i ? -1 : 1, 0, cam.position.z); cam.updateMatrixWorld(true); renderer.setRenderTarget(t); renderer.clear(); renderer.render(scene, cam); });
    renderer.setRenderTarget(keep); renderer.setClearColor(colour, clear); renderer.toneMapping = tone; scene.background = back;
    for (const o of hide) o.visible = true;
    shared.uEast.value = sides[0].texture; shared.uWest.value = sides[1].texture; shared.uSeen.value = 1;
  };
  return {
    after: () => { addEventListener("load-progress", () => { dirty = true; }); },
    update: () => { const now = performance.now(); if (!dirty || ctx.time < 0.1 || now - last < 700 || count > 14) return; dirty = false; last = now; count++; take(); },
  };
};
