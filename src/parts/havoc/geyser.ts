import * as T from "three";

import type { Ctx } from "../../core/types";
import { spray } from "../moat/jets";

export const geyser = (ctx: Ctx, group: T.Group, x: number, y: number, z: number) => {
  const lift = { value: 0.001 }, k = ctx.low ? 0.4 : 1, long = 46, up = (go: number, n: number, fat: number, wild: number) => ({ at: [x, y + 0.03, z] as [number, number, number], go: [0.12, go, -0.08] as [number, number, number], drops: Math.round(n * k), fat, wild });
  const water = spray([up(9.4, 1300, 0.011, 0.1), up(8.6, 900, 0.017, 0.17), up(7, 900, 0.012, 0.36), up(4.6, 700, 0.009, 0.8)], y, lift);
  water.name = "geyser";
  water.userData.moves = true;
  water.visible = false;
  water.geometry.boundingSphere = new T.Sphere(new T.Vector3(x, y + 2, z), 8);
  const wet = { value: 0 }, pool = new T.Mesh(new T.PlaneGeometry(9, 9, 1, 1).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, uniforms: { uWet: wet },
    vertexShader: "varying vec2 v; void main() { v = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform float uWet; varying vec2 v; void main() { float a = atan(v.y, v.x), r = length(v) / (1. + .13 * sin(a * 3. + 1.) + .08 * sin(a * 7.) + .05 * sin(a * 13. + 2.)); float k = smoothstep(3.7 * uWet, 3.7 * uWet - .5, r); if (k <= 0.) discard; gl_FragColor = vec4(.025, .024, .026, .46 * k * min(1., uWet * 3.)); }",
  }));
  pool.position.set(x, y + 0.012, z);
  pool.renderOrder = 1;
  pool.visible = false;
  group.add(water, pool);
  let t = -1;
  return {
    x, z,
    get on() { return t >= 0 && t < long; },
    burst() { if (t < 0 || t > long + 20) t = 0; },
    update(dt: number) {
      if (t < 0) return;
      t += dt;
      const rise = Math.min(1, t / 0.45), fall = Math.min(1, Math.max(0, (long - t) / 4));
      lift.value = Math.max(0.001, rise * Math.sqrt(fall) * (1 + 0.035 * Math.sin(ctx.time * 9) + 0.03 * Math.sin(ctx.time * 23)));
      water.visible = t < long;
      wet.value = Math.min(1, t / 14) * Math.min(1, Math.max(0, (long + 60 - t) / 40));
      pool.visible = wet.value > 0.01;
      if (t > long + 62) t = -1;
    },
  };
};
