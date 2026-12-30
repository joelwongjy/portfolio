import * as T from "three";

import type { Ctx } from "../../core/types";
import { at, LENGTH, WL } from "./route";

/** The river seen from below: what the water shows is the real sky, trees, bank and boat, drawn once more upside down into a small picture. */
export const mirror = (ctx: Ctx, skip: () => (T.Object3D | undefined)[], keep: string[]) => {
  const wide = ctx.low ? 320 : 640, target = new T.WebGLRenderTarget(wide, Math.round(wide * 0.5625), { type: T.HalfFloatType, samples: 0 });
  target.texture.generateMipmaps = false;
  const uniforms = { uSeen: { value: target.texture }, uLook: { value: new T.Matrix4() }, uReady: { value: 0 } };
  const eye = new T.PerspectiveCamera(), from = new T.Vector3(), aim = new T.Vector3(), turn = new T.Matrix4(), plane = new T.Plane(), clip = new T.Vector4(), q = new T.Vector4(), up = new T.Vector3(0, 1, 0), floor = new T.Vector3(0, WL - 0.03, 0);
  const take = () => {
    const { renderer, scene, camera } = ctx;
    camera.updateMatrixWorld();
    from.setFromMatrixPosition(camera.matrixWorld);
    if (from.y < WL + 0.05) return;
    turn.extractRotation(camera.matrixWorld);
    aim.set(0, 0, -1).applyMatrix4(turn).add(from);
    eye.position.set(from.x, 2 * WL - from.y, from.z);
    eye.up.set(0, 1, 0).applyMatrix4(turn); eye.up.y *= -1;
    eye.lookAt(aim.x, 2 * WL - aim.y, aim.z);
    eye.near = camera.near; eye.far = camera.far; eye.updateMatrixWorld();
    eye.projectionMatrix.copy(camera.projectionMatrix);
    eye.projectionMatrix.elements[0] *= 0.92; eye.projectionMatrix.elements[5] *= 0.92;
    uniforms.uLook.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(up, floor).applyMatrix4(eye.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = eye.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    const hide = [...Object.entries(ctx.parts).filter(([n]) => !keep.includes(n)).map(([, p]) => p.group), ...skip()].filter((o): o is T.Object3D => Boolean(o?.visible));
    const was = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate, tone = renderer.toneMapping;
    for (const o of hide) o.visible = false;
    renderer.shadowMap.autoUpdate = false; renderer.toneMapping = T.NoToneMapping;
    renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, eye); renderer.setRenderTarget(was);
    renderer.shadowMap.autoUpdate = shadows; renderer.toneMapping = tone;
    for (const o of hide) o.visible = true;
    uniforms.uReady.value = 1;
  };
  const cells: T.Box3[] = [], view = new T.Frustum(), both = new T.Matrix4(), last = new T.Vector3(1e6, 0, 0);
  for (let s = 0; s < LENGTH; s += 12) { const m = at(s); cells.push(new T.Box3(new T.Vector3(m.x - 15, WL - 0.05, m.z - 15), new T.Vector3(m.x + 15, WL + 0.05, m.z + 15))); }
  let count = 0;
  return {
    uniforms,
    update() {
      const { camera } = ctx, jump = last.distanceToSquared(camera.position) > 1;
      if (!jump && count++ % (ctx.low || ctx.calm ? 6 : 3)) return;
      camera.updateMatrixWorld();
      view.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      if (!cells.some((c) => c.distanceToPoint(camera.position) < 70 && view.intersectsBox(c))) return;
      last.copy(camera.position); take();
    },
  };
};
