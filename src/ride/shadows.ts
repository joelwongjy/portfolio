import * as T from "three";

import { SUN } from "../core/tools";
import type { LightSpace } from "../parts/light/chunks";
import { SUN_COLOUR, SUN_POWER } from "../parts/light/tune";
import type { Tier } from "./tier";

const back = SUN.clone(), right = new T.Vector3(0, 0, 1).addScaledVector(back, -back.z).normalize(), up = back.clone().cross(right);
const turn = (v: T.Vector3) => new T.Vector3(v.dot(right), v.dot(up), v.dot(back));
type Fit = { centre: T.Vector3; space: LightSpace };
const fit = (min: number[], max: number[], depth: number): Fit => {
  const box = new T.Box3();
  for (let i = 0; i < 8; i++) box.expandByPoint(turn(new T.Vector3(i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2])));
  const c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3());
  return { centre: new T.Vector3().addScaledVector(right, c.x).addScaledVector(up, c.y).addScaledVector(back, c.z), space: { span: [s.x, s.y], depth, right, up, back } };
};
// One sharp map for the whole run, so nothing is redrawn on the way; one small map that follows the rider; one coarse map for the rest.
export const street = fit([-9.3, 0, -116], [9.3, 9.5, 10], 130);
export const close = fit([-9, 0, -13], [9, 2.5, 7], 60);
export const wide = fit([-70, 0, -190], [70, 14, 60], 420);
export const castle = fit([-60, 0, -330], [60, 45, -120], 420);
const nowhere: Fit = { centre: new T.Vector3(0, 0, 9000), space: { ...castle.space, span: [1, 1] } };
const step = (to: Fit) => turn(wide.centre.clone().sub(to.centre));
export const spaces = { still: street.space, moving: close.space, wide: wide.space, park: castle.space, step: step(castle), next: nowhere.space, nextStep: step(nowhere) };

export const buildShadows = (scene: T.Scene, renderer: T.WebGLRenderer, group: T.Object3D, tier: Tier) => {
  const make = ({ centre, space }: Fit, w: number, h: number, normalBias: number) => {
    const light = new T.DirectionalLight(SUN_COLOUR, SUN_POWER), c = light.shadow.camera;
    light.position.copy(centre).addScaledVector(SUN, space.depth / 2);
    light.target.position.copy(centre);
    light.castShadow = true;
    light.shadow.mapSize.set(w, h);
    light.shadow.autoUpdate = false;
    light.shadow.normalBias = normalBias;
    c.up.copy(up);
    Object.assign(c, { left: -space.span[0] / 2, right: space.span[0] / 2, top: space.span[1] / 2, bottom: -space.span[1] / 2, near: 0, far: space.depth });
    c.updateProjectionMatrix();
    { // depth in sixteen bits and next to no colour: a third of the usual memory for the same edge
      const atlas = space === wide.space ? 2 : 1, map = new T.WebGLRenderTarget(w * atlas, h, { format: T.RedFormat, generateMipmaps: false }), depth = new T.DepthTexture(w * atlas, h, T.UnsignedShortType);
      depth.minFilter = depth.magFilter = T.NearestFilter; map.depthTexture = depth; light.shadow.map = map;
    }
    group.add(light, light.target);
    return light;
  };
  const most = renderer.capabilities.maxTextureSize, long = Math.min(tier.shadow, most);
  { const blank = new T.Scene(), l = new T.DirectionalLight(), to = new T.WebGLRenderTarget(1, 1), was = renderer.getRenderTarget(); l.castShadow = true; l.shadow.mapSize.set(1, 1); blank.add(l); renderer.setRenderTarget(to); renderer.render(blank, new T.Camera()); renderer.setRenderTarget(was); to.dispose(); l.dispose(); }   // tells three which kind of shadow map this is, so ours are not thrown away
  const still = make(street, long, long / 4, 0.016), moving = make(close, tier.near, tier.near, 0.012), far = make(wide, tier.far, tier.far, 0.12);
  {
    const s = far.shadow as unknown as { _frameExtents: T.Vector2; _viewports: T.Vector4[]; _viewportCount: number; camera: T.OrthographicCamera; _frustum: T.Frustum; getCamera(i: number): T.Camera; getFrustum(i?: number): T.Frustum; updateMatrices(l: T.Light): void };
    const { centre, space } = castle, plain = s.updateMatrices.bind(s), eye = new T.OrthographicCamera(-space.span[0] / 2, space.span[0] / 2, space.span[1] / 2, -space.span[1] / 2, 0, space.depth), area = new T.Frustum();
    eye.up.copy(up); eye.position.copy(centre).addScaledVector(SUN, space.depth / 2); eye.lookAt(centre); eye.updateMatrixWorld(); eye.updateProjectionMatrix();
    s._frameExtents.set(2, 1);
    s._viewports = [0, 1].map((i) => new T.Vector4(i, 0, 1, 1));
    s._viewportCount = 2;
    s.getCamera = (i) => (i ? eye : s.camera);
    s.getFrustum = (i) => (i ? area : s._frustum);
    s.updateMatrices = (l) => { plain(l); area.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)); };
  }
  const texel = [close.space.span[0] / tier.near, close.space.span[1] / tier.near], speck = new T.WebGLRenderTarget(1, 1), eye = new T.PerspectiveCamera(1, 1, 0.01, 0.02), p = new T.Vector3();
  eye.position.set(0, -500, 0); eye.updateMatrixWorld();
  const roams = (o: T.Object3D | null): boolean => (o ? o.userData.moves || roams(o.parent) : false);
  return {
    lights: [still, moving, far],
    // Everything that stands still is drawn once into the long map; from then on only things marked `moves` cast.
    settle() {
      const list: [T.Object3D, boolean][] = [];
      scene.traverse((o) => { if (o.castShadow && !(o as T.Light).isLight) list.push([o, roams(o)]); });
      for (const [o, live] of list) o.castShadow = !live;
      still.shadow.needsUpdate = far.shadow.needsUpdate = true;
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(speck); renderer.render(scene, eye); renderer.setRenderTarget(was);
      for (const [o, live] of list) o.castShadow = live;
    },
    follow(x: number, z: number, heading = 0) {
      const l = turn(p.set(x - Math.sin(heading) * 2.4, close.centre.y, z - Math.cos(heading) * 2.4));
      moving.target.position.set(0, 0, 0).addScaledVector(right, Math.round(l.x / texel[0]) * texel[0]).addScaledVector(up, Math.round(l.y / texel[1]) * texel[1]).addScaledVector(back, l.z);
      moving.position.copy(moving.target.position).addScaledVector(SUN, close.space.depth / 2);
      moving.updateMatrixWorld(); moving.target.updateMatrixWorld();
      moving.shadow.needsUpdate = true;
    },
  };
};
