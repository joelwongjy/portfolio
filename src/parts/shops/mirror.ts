import * as T from "three";

import type { Ctx } from "../../core/types";
import { shared, SPAN } from "./mats";

type Seen = Pick<typeof shared, "uEast" | "uWest" | "uSeen">;
export const mirror = (ctx: Ctx, group: T.Object3D, span = SPAN, out: Seen = shared, w = ctx.low ? 1024 : 2048, type: T.TextureDataType = T.HalfFloatType) => {
  const make = () => new T.WebGLRenderTarget(w, w / 4, { type, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, samples: 0 });
  const sides = [make(), make()], half = (span.south - span.north) / 2, cam = new T.OrthographicCamera(-half, half, span.top, 0, 0.05, 9.5);
  let dirty = true, last = -1e9, count = 0;
  const glass = () => group.children.filter((m) => m.name.endsWith("/glass"));
  const take = () => {
    const { renderer, scene } = ctx, hide = [ctx.parts.people?.group, ctx.parts.scooter?.group, ...glass()].filter((o): o is T.Object3D => Boolean(o?.visible));
    const keep = renderer.getRenderTarget(), back = scene.background, clear = renderer.getClearAlpha(), tone = renderer.toneMapping, colour = renderer.getClearColor(new T.Color());
    for (const o of hide) o.visible = false;
    scene.background = null; renderer.toneMapping = T.NoToneMapping; renderer.setClearColor(0x000000, 0);
    sides.forEach((t, i) => { cam.position.set(0, 0, (span.south + span.north) / 2); cam.up.set(0, 1, 0); cam.lookAt(i ? -1 : 1, 0, cam.position.z); cam.updateMatrixWorld(true); renderer.setRenderTarget(t); renderer.clear(); renderer.render(scene, cam); });
    renderer.setRenderTarget(keep); renderer.setClearColor(colour, clear); renderer.toneMapping = tone; scene.background = back;
    for (const o of hide) o.visible = true;
    out.uEast.value = sides[0].texture; out.uWest.value = sides[1].texture; out.uSeen.value = 1;
  };
  return {
    after: () => { addEventListener("load-progress", () => { dirty = true; }); },
    // two pictures of a whole street cost a dropped frame or two, so they are taken behind the title, never in the middle of a ride
    update: () => { const now = performance.now(); if (!dirty || ctx.time < 0.1 || now - last < 700 || count > 14 || (count && ctx.ride.mode !== "title" && ctx.time > 8)) return; dirty = false; last = now; count++; take(); },
  };
};
