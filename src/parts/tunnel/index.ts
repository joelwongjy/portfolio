import * as T from "three";

import type { Build } from "../../core/types";
import { LOOP, S, spotAt } from "../track/loop";
import { DIM, TUBE } from "../track/way";
import { range, Zone } from "./bake";
import { tube } from "./fast";
import { north, world, WORLD } from "./north";
import { HOLE, passage, portal, type Tone } from "./passage";
import { inside, speed } from "./shade";
import { south, LENS, STORE } from "./south";
import { space } from "./space";

const NORTH = { from: 10.6, to: 79.3 }, START = S.south + 0.4, DOME = 505, MOUTHS = [NORTH.from, NORTH.to, START];
const PLAIN: Tone = { wall: "#4a5262", roof: "#2b2f39", lamp: [1.5, 1.05, 0.6], glow: "#ffbe73" }, COLD: Tone = { wall: "#333a4d", roof: "#1f2330", lamp: [0.4, 0.7, 1.4], glow: "#7fb0ff" };

export const build: Build = async (ctx) => {
  const group = new T.Group(), time = { value: 0 }, run = { value: 0 }, low = ctx.low, solid = inside(time, world());
  await ctx.rest();
  group.name = "tunnel";
  const zone = (a: number, b: number, c: number) => new Zone([a, b, c]), glass = zone(1, 1, 1);
  await ctx.rest();
  glass.use({ c: "#dbeaf2" });
  await ctx.rest();
  const shut = (k: Zone, s: number, c: string) => portal(k, s, [HOLE[0][0], -HOLE[0][0], HOLE[0][1], 2.95], HOLE, c, 0.16);
  const veil = new T.ShaderMaterial({ side: T.DoubleSide, colorWrite: false, depthFunc: T.AlwaysDepth, vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "void main() { gl_FragDepth = 1.0; gl_FragColor = vec4(0.0); }" });
  await ctx.rest();
  const add = async (name: string, k: Zone, m: T.Material, from: number, to: number, order = 900) => { const mesh = new T.Mesh(await k.baked(), m); mesh.name = name; mesh.visible = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = order; group.add(mesh); const back = new T.Mesh(mesh.geometry, veil); back.name = `${name}/veil`; back.visible = false; back.matrixAutoUpdate = false; back.renderOrder = 890; if (order === 900) group.add(back); return { mesh, back, from, to }; };
  const a = zone(0.1, 0.105, 0.12), b = zone(0.1, 0.105, 0.12), c = zone(0.012, 0.016, 0.034), d = zone(0, 0, 0), lips = zone(0.05, 0.055, 0.07);
  await ctx.rest();
  passage(a, NORTH.from, NORTH.to, PLAIN, { left: [WORLD] }); await ctx.rest(); await north(a, glass, low);
  await ctx.rest();
  passage(b, START, 436, PLAIN, { right: [LENS, STORE] }); await ctx.rest(); passage(b, 436, DOME, COLD); await ctx.rest(); await south(b, glass, low); await ctx.rest(); shut(b, 436, "#1f2330");
  await ctx.rest();
  await space(c, DOME, TUBE.from, low);
  await ctx.rest();
  tube(d, TUBE.from, TUBE.to, low);
  await ctx.rest();
  for (const [s, way] of [[NORTH.from, 1], [NORTH.to, -1], [START, 1]]) { const e = s + way * 13; passage(lips, Math.min(s, e), Math.max(s, e), PLAIN); await ctx.rest(); lips.use({ c: "#000000", rough: 1 }); await ctx.rest(); lips.quad(spotAt(e, -1.75, -0.05), spotAt(e, 1.75, -0.05), spotAt(e, 1.75, 2.95), spotAt(e, -1.75, 2.95)); }
  await ctx.rest();
  const pane = new T.MeshBasicMaterial({ color: "#bcd3e0", transparent: true, opacity: 0.05, depthWrite: false, side: T.DoubleSide });
  await ctx.rest();
  const parts = [await add("north", a, solid, NORTH.from, NORTH.to), await add("south", b, solid, START, DOME), await add("space", c, solid, DOME, TUBE.from), await add("fast", d, speed(time, run, TUBE.from, TUBE.to, low), TUBE.from, TUBE.to), await add("glass", glass, pane, NORTH.from, STORE.to, 920)];
  await ctx.rest();
  const lip = (await add("lips", lips, solid, 0, 0, 0)).mesh;
  await ctx.rest();
  const wide = new T.Mesh(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)), new T.ShaderMaterial({ side: T.DoubleSide, colorWrite: false, depthFunc: T.AlwaysDepth, vertexShader: "void main() { gl_Position = vec4(position.xy, 0.5, 1.0); }", fragmentShader: "void main() { gl_FragDepth = 1.0; gl_FragColor = vec4(0.0); }" }));
  await ctx.rest();
  wide.name = "wide"; wide.frustumCulled = false; wide.renderOrder = 890; wide.visible = false; group.add(wide);

  await ctx.rest();
  const marks = [...range(NORTH.from, NORTH.to, 1), ...range(START, DIM.to, 1)].map((s) => ({ s, p: spotAt(s) })), gates = MOUTHS.map((s) => spotAt(s)), here = new T.Vector3();
  await ctx.rest();
  const find = () => { let [best, at] = [2.2, -1]; for (const { s, p } of marks) { const d = Math.hypot(p[0] - here.x, p[2] - here.z); if (d < best && here.y > p[1] - 0.3 && here.y < p[1] + 3) [best, at] = [d, s]; } return at; };
  return {
    group, find: () => find(), spans: [NORTH, { from: START, to: DIM.to }], loop: LOOP,
    update(dt) {
      time.value = (time.value + dt * (ctx.calm ? 0.15 : 1)) % 3600; run.value = (run.value + dt * (ctx.calm ? 0.3 : 13)) % 24000;
      ctx.camera.getWorldPosition(here);
      const s = find(), up = s < 0 ? null : s < 100;
      wide.visible = s > 372 && s < TUBE.to - 90;
      for (const { mesh, back, from, to } of parts) { mesh.visible = s >= 0 && up === (from < 100) && s > from - (mesh.name === "fast" ? 112 : 45) && s < to + (mesh.name === "south" ? TUBE.from - DOME : 45); back.visible = mesh.visible && !wide.visible; }
      parts[4].mesh.visible = s >= 0 && s < DOME; parts[4].back.visible = false;
      lip.visible = s < 0 && gates.some((g) => Math.hypot(g[0] - here.x, g[2] - here.z) < 60);
      const cars = ctx.parts.track?.group.getObjectByName("mover")?.children ?? [];
      for (const o of cars) if (/^cars[012]$/.test(o.name)) o.renderOrder = up ? 910 : 0;
    },
  };
};
