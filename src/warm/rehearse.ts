import * as T from "three";

import { cave } from "../core/cave";
import type { Ctx } from "../core/types";

type Drawn = T.Mesh & { isInstancedMesh?: boolean; isBatchedMesh?: boolean; isSkinnedMesh?: boolean; instanceColor?: unknown; _colorsTexture?: unknown };
type Light = { aim(): void; lights: T.DirectionalLight[]; render(dt: number): void; waiting: boolean };

const each = (m: Drawn) => [m.material].flat() as (T.MeshStandardMaterial & { clippingPlanes: unknown })[];
const build = (m: Drawn) => [m.type, m.isInstancedMesh, m.isBatchedMesh, m.isSkinnedMesh, Boolean(m.instanceColor), Boolean(m._colorsTexture), Object.keys(m.geometry.attributes).sort(), Object.keys(m.geometry.morphAttributes)].join();
const own = (m: Drawn) => `${each(m).map((k) => k.uuid)} ${build(m)}`;
// three draws nearly every shadow with one material, so what tells the programs apart is the shape and the few settings it copies over
const dark = (m: Drawn) => `dark ${m.customDepthMaterial?.uuid ?? each(m).map((k) => [k.side, k.shadowSide, k.alphaTest, Boolean(k.map), Boolean(k.alphaMap), Boolean(k.displacementMap), Boolean(k.clippingPlanes)])} ${build(m)}`;

/** Everything that would otherwise link its shader the first time it is seen is drawn once while the park loads, eight pixels wide, with the real lights, shadow and target. */
export const rehearsal = (ctx: Ctx) => {
  const { renderer, scene, camera } = ctx, met = new Set<string>(), light = () => ctx.parts.light as unknown as Light;
  const list = (root: T.Object3D) => { const out: Drawn[] = []; root.traverse((o) => { const m = o as Drawn; if (m.geometry && m.material) out.push(m); }); return out; };
  const holder = new T.Group();
  holder.matrixAutoUpdate = holder.matrixWorldAutoUpdate = false;
  const show = (m: Drawn, shade: boolean) => {
    const { lights } = light(), was = renderer.getRenderTarget(), kids = m.children, { visible, frustumCulled } = m, mask = m.layers.mask, auto = renderer.shadowMap.autoUpdate, all = scene.children;
    const kept = lights.map(({ shadow: s }) => [s.autoUpdate, s.needsUpdate]);
    // the second light draws its shadow afresh for every picture, so it can be drawn over here
    lights.forEach(({ shadow: s }, i) => { s.autoUpdate = false; s.needsUpdate = i === 1 && shade; });
    renderer.shadowMap.autoUpdate = shade;
    scene.children = [...all.filter((o) => o === ctx.parts.light!.group), holder];
    const other = ctx.parts.light!.group.children.filter((o) => o.visible && !(o as T.Light).isLight && !lights.some((l) => l.target === o));
    for (const o of other) o.visible = false;
    holder.children = [m]; m.children = []; m.visible = true; m.frustumCulled = false; m.layers.mask = camera.layers.mask;
    light().aim();
    const hdr = renderer.getRenderTarget()!;
    hdr.viewport.set(0, 0, 8, 8);
    renderer.setRenderTarget(hdr);
    try { renderer.render(scene, camera); } finally {
      hdr.viewport.set(0, 0, hdr.width, hdr.height);
      m.children = kids; m.visible = visible; m.frustumCulled = frustumCulled; m.layers.mask = mask; holder.children = [];
      for (const o of other) o.visible = true;
      scene.children = all;
      renderer.shadowMap.autoUpdate = auto;
      lights.forEach(({ shadow: s }, i) => { [s.autoUpdate, s.needsUpdate] = kept[i]; });
      renderer.setRenderTarget(was);
    }
  };
  return {
    /** what has been drawn already */
    know(root: T.Object3D) { for (const m of list(root)) met.add(own(m)); },
    async run(root: T.Object3D) {
      for (const m of list(root)) {
        const a = own(m), b = m.castShadow ? dark(m) : "", fresh = !met.has(a), shade = Boolean(b) && !met.has(b);
        if (!fresh && !shade) continue;
        met.add(a);
        if (b) met.add(b);
        show(m, shade);
        await ctx.rest();
      }
    },
    /** the mirror in the moat, the ground under the feet, and the blend of two skies on the way to the hub */
    async odd() {
      const at = camera.position.clone(), turn = camera.quaternion.clone(), { deep } = cave, all = scene.children;
      const go = (x: number, y: number, z: number) => { camera.position.set(x, y, z); camera.quaternion.identity(); camera.updateMatrixWorld(); };
      const back = () => { camera.position.copy(at); camera.quaternion.copy(turn); camera.updateMatrixWorld(); };
      try { go(0.2, 1.6, -229); (ctx.parts.moat?.mirror as (() => void) | undefined)?.(); } finally { back(); }
      await ctx.rest();
      (ctx.parts.drive?.relief as { warm?: () => void } | undefined)?.warm?.();
      await ctx.rest();
      at.copy(camera.position); turn.copy(camera.quaternion);
      // an empty picture taken on the way, with the real one drawn over it before the screen is shown
      try { go(0, 1.3, -100); cave.deep = true; scene.children = all.filter((o) => o === ctx.parts.light!.group); light().render(0); }
      finally { scene.children = all; cave.deep = deep; back(); light().render(0); }
      await ctx.rest();
    },
  };
};
