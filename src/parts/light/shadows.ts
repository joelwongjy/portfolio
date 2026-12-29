import * as T from "three";

import { LOW } from "../../core/low";
import { SUN } from "../../core/tools";
import type { Ctx } from "../../core/types";
import type { LightSpace } from "./chunks";
import { SUN_COLOUR, SUN_POWER } from "./tune";

const MOVERS = ["people", "scooter", "drive"];
const back = SUN.clone();
const right = new T.Vector3(0, 0, 1).addScaledVector(back, -back.z).normalize();
const up = back.clone().cross(right);

const fit = (min: [number, number, number], max: [number, number, number], depth: number) => {
  const box = new T.Box3(), p = new T.Vector3();
  for (let i = 0; i < 8; i++) {
    p.set(i & 1 ? max[0] : min[0], i & 2 ? max[1] : min[1], i & 4 ? max[2] : min[2]);
    box.expandByPoint(new T.Vector3(p.dot(right), p.dot(up), p.dot(back)));
  }
  const c = box.getCenter(new T.Vector3()), s = box.getSize(new T.Vector3());
  const centre = new T.Vector3().addScaledVector(right, c.x).addScaledVector(up, c.y).addScaledVector(back, c.z);
  const space: LightSpace = { span: [s.x, s.y], depth, right, up, back };
  return { centre, space };
};
export const fineFit = LOW ? fit([-27, 0, -47.5], [27, 9, 6.5], 260) : fit([-9.5, 0, -50], [9.5, 11, 9], 110);
export const stillFit = { centre: fineFit.centre, space: { ...fineFit.space, span: [fineFit.space.span[0], fineFit.space.span[1] * 2] as [number, number] } };
export const wideFit = fit([-75, 0, -190], [75, 14, 95], 420);
export const parkFit = fit([-85, 0, -360], [132, 30, -60], 420);
export const nextFit = fit([48, 0, -388], [258, 34, 0], 460);
const turn = (v: T.Vector3) => new T.Vector3(v.dot(right), v.dot(up), v.dot(back));
export const parkStep = turn(wideFit.centre.clone().sub(parkFit.centre)), nextStep = turn(wideFit.centre.clone().sub(nextFit.centre));

const twin = (light: T.DirectionalLight) => {
  const s = light.shadow as unknown as { _frameExtents: T.Vector2; _viewports: T.Vector4[]; _viewportCount: number; camera: T.OrthographicCamera; matrix: T.Matrix4; _frustum: T.Frustum; getCamera(i: number): T.Camera; getFrustum(i?: number): T.Frustum; updateMatrices(l: T.Light): void };
  const plain = s.updateMatrices.bind(s), cells = [parkFit, nextFit].map(({ space, centre }) => {
    const eye = new T.OrthographicCamera(-space.span[0] / 2, space.span[0] / 2, space.span[1] / 2, -space.span[1] / 2, 0, space.depth);
    eye.up.copy(up);
    eye.position.copy(centre).addScaledVector(SUN, space.depth / 2);
    eye.lookAt(centre);
    eye.updateMatrixWorld();
    eye.updateProjectionMatrix();
    return { eye, area: new T.Frustum() };
  });
  s._frameExtents.set(3, 1);
  s._viewports = [0, 1, 2].map((i) => new T.Vector4(i, 0, 1, 1));
  s._viewportCount = 3;
  s.getCamera = (i) => (i ? cells[i - 1].eye : s.camera);
  s.getFrustum = (i) => (i ? cells[i - 1].area : s._frustum);
  s.updateMatrices = (l) => { plain(l); for (const { eye, area } of cells) area.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse)); };
};

export const PARK = ["castle", "moat", "hub", "grove"];
export const EAST = ["avenue", "orbit", "halls", "dome", "track", "beds", "stations", "cabin", "tunnel", "course", "chalet", "sleds"];
export const INN = ["inn"];
const TOWN = ["shops", "upper", "green", "road"];
export const halves = (ctx: Ctx, from: string[]) => from.flatMap((n) => ctx.parts[n]?.group.children.filter((c) => c.name === "near" || c.name === "far") ?? []);

export const buildShadows = (ctx: Ctx, group: T.Object3D) => {
  const make = ({ centre, space }: typeof fineFit, w: number, h: number, auto: boolean, normalBias: number) => {
    const light = new T.DirectionalLight(SUN_COLOUR, SUN_POWER);
    light.position.copy(centre).addScaledVector(SUN, space.depth / 2);
    light.target.position.copy(centre);
    light.castShadow = true;
    light.shadow.mapSize.set(w, h);
    light.shadow.autoUpdate = auto;
    light.shadow.normalBias = normalBias;
    const c = light.shadow.camera;
    c.up.copy(up);
    Object.assign(c, { left: -space.span[0] / 2, right: space.span[0] / 2, top: space.span[1] / 2, bottom: -space.span[1] / 2, near: 0, far: space.depth });
    c.updateProjectionMatrix();
    group.add(light, light.target);
    return light;
  };
  const k = ctx.low ? 0.5 : 1;
  const still = make(stillFit, 4096 * k, 4096 * k, false, 0.016);
  const moving = make(fineFit, 4096 * k, 2048 * k, true, 0.012);
  const wide = make(wideFit, 4096 * k, 4096 * k, false, 0.12);
  twin(wide);
  const spot = new T.Vector2(), goal = new T.Vector2(), texel = [fineFit.space.span[0] / (4096 * k), fineFit.space.span[1] / (2048 * k)];
  const view = new T.Vector3();
  let away = false, lean = 0;
  const aim = (light: T.DirectionalLight, x: number, z: number) => {
    const l = turn(new T.Vector3(x, 0, z));
    light.target.position.copy(fineFit.centre).addScaledVector(right, Math.round(l.x / texel[0]) * texel[0]).addScaledVector(up, Math.round(l.y / texel[1]) * texel[1]).addScaledVector(back, l.z);
    light.position.copy(light.target.position).addScaledVector(SUN, fineFit.space.depth / 2);
    light.updateMatrixWorld();
    light.target.updateMatrixWorld();
  };
  const speck = new T.WebGLRenderTarget(1, 1);
  const eye = new T.PerspectiveCamera(1, 1, 0.01, 0.02);
  eye.position.set(0, -500, 0);
  eye.updateMatrixWorld();
  const casters = new Set<T.Object3D>();
  let fixed: T.Object3D[] = [], roaming: T.Object3D[] = [];
  return {
    lights: [still, moving, wide],
    movers: () => MOVERS.map((n) => ctx.parts[n]?.group).filter(Boolean) as T.Object3D[],
    follow(p: T.Vector3) {
      const east = p.x > 30, ahead = 8 * T.MathUtils.smoothstep(p.x, 30, 45) * ctx.camera.getWorldDirection(view).x;
      away = east || p.z < (away ? -41 : -44) || p.z > (away ? 1 : 3) || Math.abs(p.x) > (away ? 11 : 13);
      if (LOW) { away = true; ctx.camera.getWorldDirection(view); goal.set(p.x + view.x * 13, p.z + view.z * 13 + 20.5); } else if (away) goal.set(east || p.z < -100 || p.z > 0 || Math.abs(p.x) > 10 ? p.x : 0, p.z + 20.5); else goal.set(0, 0);
      const turned = away ? goal.distanceTo(spot) >= 9 : spot.lengthSq() !== 0;
      if (turned) { spot.copy(goal); aim(still, spot.x, spot.y); }
      if (turned || Math.abs(ahead - lean) > 0.25) { lean = LOW ? 0 : ahead; aim(moving, spot.x + lean, spot.y); }
      return turned;
    },
    refresh(all = true) {
      if (all || !fixed.length) {
        const roam = new Set<T.Object3D>();
        for (const m of this.movers()) m.traverse((o) => roam.add(o));
        ctx.scene.traverse((o) => { if (o.userData.moves) o.traverse((c) => roam.add(c)); });
        ctx.scene.traverse((o) => { if (o.castShadow && !(o as T.Light).isLight && !roam.has(o)) casters.add(o); });
        roaming = [...roam].filter((o) => !(o as T.Light).isLight);
        fixed = [...casters].filter((o) => !roam.has(o));
      }
      const shown = roaming.filter((o) => o.castShadow);
      for (const o of fixed) o.castShadow = true;
      for (const o of shown) o.castShadow = false;
      const both = halves(ctx, Object.keys(ctx.parts)), town = all ? TOWN.flatMap((n) => ctx.parts[n]?.group ?? []) : [], kept = both.map((o) => o.visible), open = town.map((o) => o.visible);
      for (const o of both) o.visible = o.name === "near" || !o.parent!.children.some((c) => c.name === "near");
      for (const o of town) o.visible = true;
      still.shadow.needsUpdate = true;
      wide.shadow.needsUpdate = all;
      moving.shadow.autoUpdate = false;
      const { renderer } = ctx, was = renderer.getRenderTarget();
      renderer.setRenderTarget(speck);
      renderer.render(ctx.scene, eye);
      renderer.setRenderTarget(was);
      moving.shadow.autoUpdate = true;
      both.forEach((o, i) => { o.visible = kept[i]; });
      town.forEach((o, i) => { o.visible = open[i]; });
      for (const o of fixed) o.castShadow = false;
      for (const o of shown) o.castShadow = true;
    },
    shrink() { moving.shadow.mapSize.set(2048, 1024); },
  };
};
