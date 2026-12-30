import * as T from "three";

import { later } from "../../core/quarry";
import type { Control, Rides, Spot, V3 } from "../../core/rides";
import type { Build } from "../../core/types";
import { Person } from "../orbit/person";
import { buildMaterial } from "../stations/mats";
import { buildBell, buildBoat, buildHelm, buildLever, buildPull, buildStand, buildWheel, glassy, HELM, POST } from "./boat";
import { buildLand, buildTrees } from "./land";
import { Motion } from "./motion";
import { makeFloors, wharf } from "./rides";
import { gone, WL } from "./route";
import { HOUSE, WHEEL } from "./shape";
import { mirror } from "./mirror";
import { makeVoice } from "./voice";
import { buildWater } from "./water";

const EYE: V3 = [0, HOUSE + 1.6, -8.72], SWING = 2.6;
export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), boat = new T.Group();
  await ctx.rest();
  group.name = "river"; near.name = "near"; far.name = "far"; boat.name = "river-boat";
  group.add(near, far, boat);
  await ctx.rest();
  const glass = mirror(ctx, () => [water.mesh], ["light", "river", "mine"]), water = buildWater(ctx, glass.uniforms), made = await later(ctx.low).river, land = await buildLand(ctx, made.soil), trees = await buildTrees(ctx, land.isle, made.shapes), motion = new Motion(ctx.calm), voice = makeVoice(), person = new Person();
  await ctx.rest();
  near.add(water.mesh, land.group, trees.mesh, trees.wood);
  await ctx.rest();
  const coat = buildMaterial(ctx, true), part = (g: T.BufferGeometry, parent: T.Object3D, name: string) => { const m = new T.Mesh(g, coat); m.name = name; m.castShadow = m.receiveShadow = true; m.userData.moves = true; parent.add(m); return m; };
  await ctx.rest();
  part(await buildBoat(), boat, "river-boat-body");
  await ctx.rest();
  const wheel = part(buildWheel(), boat, "river-paddle"); await ctx.rest(); wheel.position.set(0, WHEEL.y, WHEEL.z);
  await ctx.rest();
  part(buildStand(), boat, "river-stand");
  await ctx.rest();
  const helm = part(buildHelm(), boat, "river-helm"), lever = part(buildLever(), boat, "river-telegraph"), cord = part(buildPull(), boat, "river-whistle"), rope = part(buildPull(), boat, "river-bell-rope"), bell = part(buildBell(), boat, "river-bell");
  await ctx.rest();
  helm.position.set(0, HELM.y, HELM.z); await ctx.rest(); lever.position.set(POST.x, POST.y, POST.z); await ctx.rest(); cord.position.set(-0.62, HOUSE + 1.92, -9.35); await ctx.rest(); rope.position.set(0.5, HOUSE + 1.92, -9.35); await ctx.rest(); bell.position.set(0, HOUSE + 3.05, -10.95);
  await ctx.rest();
  const pane = new T.Mesh(glassy(), new T.MeshStandardMaterial({ color: "#a9c0c4", roughness: 0.06, transparent: true, opacity: 0.13, side: T.DoubleSide, depthWrite: false }));
  await ctx.rest();
  pane.name = "river-glass"; boat.add(pane);
  await ctx.rest();
  const plate = (w: number, h: number, words: string, at: V3, yaw: number) => {
    const c = document.createElement("canvas"), g = c.getContext("2d")!, k = 1024 / w;
    c.width = 1024; c.height = Math.round(h * k); g.fillStyle = "#efe9da"; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = "#97291f"; g.lineWidth = 9; g.strokeRect(12, 12, c.width - 24, c.height - 24);
    g.font = `700 ${c.height * 0.6}px Georgia, serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineWidth = 7; g.strokeStyle = "#b08842"; g.strokeText(words, 512, c.height * 0.53, 940); g.fillStyle = "#7c2018"; g.fillText(words, 512, c.height * 0.53, 940);
    const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8;
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map, roughness: 0.6, side: T.DoubleSide })); m.position.set(...at); m.rotation.y = yaw; m.receiveShadow = true; boat.add(m);
  };
  plate(4.6, 0.62, "ANNA WRENN", [-4.33, 4.66, 3.2], -Math.PI / 2); await ctx.rest(); plate(4.6, 0.62, "ANNA WRENN", [4.33, 4.66, 3.2], Math.PI / 2); await ctx.rest(); plate(5.2, 0.66, "ANNA WRENN", [0, 4.66, 12.28], 0);
  await ctx.rest();
  const hands = new T.Group(), hold = new T.Object3D(); await ctx.rest(); hands.name = "river.hands"; hands.visible = false; hold.position.set(0, 0.36, 0); await ctx.rest(); lever.add(hold); await ctx.rest(); boat.add(hands);
  await ctx.rest();
  let busy = 0, pull = 0, ring = 0, swing = 0;
  const control = (id: string, kind: Control["kind"], object: T.Object3D, min: number, max: number, act: (v: number) => void, rest?: number, grip?: T.Object3D): Control => {
    const c: Control = { id, kind, object, grip, min, max, value: 0, live: true, set(v) { c.value = T.MathUtils.clamp(v, min, max); act(c.value); } };
    if (rest !== undefined) c.rest = rest;
    return c;
  };
  let notch = 0;
  const order = control("river.telegraph", "lever", lever, -1, 1, (v) => { motion.order = Math.abs(v) < 0.07 ? 0 : v; busy = 0.5; const n = Math.round(v * 3); if (n !== notch) { notch = n; voice.ding(); } }, undefined, hold);
  await ctx.rest();
  const rudder = control("river.rudder", "dial", helm, -1, 1, (v) => { motion.rudder = v; }, 0);
  await ctx.rest();
  const controls = [order, rudder, control("river.whistle", "button", cord, 0, 1, (v) => { pull = v; voice.blow(v > 0.5); }, 0), control("river.bell", "button", rope, 0, 1, (v) => { if (v > 0.5 && ring < 0.5) { voice.bell(); swing = 1; } ring = v; }, 0)];
  await ctx.rest();
  const spot: Spot = {
    id: "river.wheel", chase: { up: 6, far: 34, low: -0.14, clear: () => true }, kind: "stand", frame: boat, eye: EYE, yaw: 0, pitch: -0.12, swing: [2.4, 1.0], from: [0, HOUSE, -8.3], reach: 1.1, axis: "river.telegraph", turn: "river.rudder", words: "to steer the riverboat",
    keys: { h: "river.whistle", " ": "river.whistle", b: "river.bell" }, controls, hands, free: () => true,
    enter: () => { voice.wake(); motion.piloted = true; const v = motion.speed / 4.2; order.value = v; motion.order = v; },
    leave: () => { voice.blow(false); motion.release(); order.value = 0; rudder.value = 0; },
  };
  const docked = () => motion.docked;
  wharf(land.solids);
  await ctx.rest();
  const rides: Rides = { spots: [spot], floors: makeFloors(boat, docked), lots: [{ id: "river", at: [-137.4, 0, -200], heading: 1.57, reach: 3, foot: [-138.9, 0, -200.6] }] };
  await ctx.rest();
  const rests = [new T.Matrix4(), new T.Matrix4()], seen = new T.Vector3(), goal = new T.Vector3(), eye = ctx.camera.position;
  await ctx.rest();
  let turned = 0;
  const people = (dt: number) => {
    const on = hands.visible || eye.distanceToSquared(boat.localToWorld(seen.set(...EYE))) < 0.02;
    person.group.visible = on;
    if (!on) return;
    person.sit(boat, EYE, false, false);
    const grab = 0.63, slide = turned - Math.round(turned / grab) * grab;
    rests.forEach((m, i) => { const a = (i ? 1 : -1) * 0.66 - slide * 0.8; m.makeRotationZ(-a * 0.5).setPosition(Math.sin(a) * HELM.r, HELM.y + Math.cos(a) * HELM.r + 0.02, HELM.z + 0.02); });
    if (busy > 0) { busy -= dt; person.reach(1, hold.getWorldPosition(goal).clone(), false); }
    if (pull > 0.5) person.reach(0, cord.getWorldPosition(goal).clone(), false);
    if (ring > 0.5) person.reach(1, rope.getWorldPosition(goal).clone(), false);
    person.turn(ctx.camera);
    person.update(dt, rests, ctx.calm ? 0 : Math.sin(ctx.time * 1.55) * 0.002);
  };
  const pose = (dt: number) => {
    const sway = ctx.calm ? 0 : 1, v = Math.abs(motion.speed) / 4;
    boat.position.set(motion.x, WL + Math.sin(ctx.time * 0.7) * 0.006 * sway * (0.4 + v), motion.z);
    boat.rotation.set(0, motion.h, Math.sin(ctx.time * 0.53) * 0.0012 * sway - motion.spin * 0.05, "YXZ");
    wheel.rotation.x = -motion.paddle;
    turned += (motion.rudder * SWING - turned) * (1 - Math.exp(-dt * 9));
    helm.rotation.z = turned;
    lever.rotation.x = -order.value * 1.05;
    cord.position.y += (HOUSE + 1.92 - pull * 0.11 - cord.position.y) * Math.min(1, dt * 14); rope.position.y += (HOUSE + 1.92 - ring * 0.09 - rope.position.y) * Math.min(1, dt * 14);
    swing *= Math.exp(-dt * 0.9); bell.rotation.x = Math.sin(ctx.time * 6) * 0.5 * swing;
    boat.updateMatrixWorld(true);
    water.uniforms.uBoat.value.set(motion.x, motion.z, motion.h, Math.min(1, Math.abs(motion.speed) / 3.4));
  };
  pose(0);
  await ctx.rest();
  return {
    group, solids: land.solids, rides, motion, boat, landing: true,
    after() { person.dress(ctx); },
    update(dt) {
      const steps = Math.max(1, Math.ceil(dt / 0.05));
      for (let i = 0; i < steps; i++) motion.step(dt / steps);
      if (!ctx.calm || motion.begun) water.uniforms.uClock.value += dt;
      boat.visible = eye.x < 40;
      pose(dt); trees.update(); people(dt);
      voice.hear(motion.speed, Math.max(0, 1 - Math.hypot(eye.x - motion.x, eye.z - motion.z) / 90), motion.paddle);
      void gone;
    },
    late() { if (near.visible && group.visible) glass.update(); },
  };
};
