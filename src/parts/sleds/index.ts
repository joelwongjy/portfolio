import * as T from "three";

import type { Control, Rides, Spot } from "../../core/rides";
import type { Build, Solid } from "../../core/types";
import { noise, stone, textures } from "../dome/shade";
import { Soup } from "../moat/kit";
import { buildMaterial } from "../track/mats";
import { buildBrake, buildSled, CAR } from "./car";
import { COUNT, Motion } from "./motion";
import { frame, LENGTH, point, S, side, type V } from "./path";
import { buildRails } from "./rail";
import { daylight, FROM, LAMPS, lining, ROAR, TO } from "./rock";
import { makeVoice } from "./voice";

const PIVOT: V = [0.4, 0.4, -0.26];

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group();
  await ctx.rest();
  group.name = "sleds"; near.name = "near"; far.name = "far";
  group.add(near, far);
  await ctx.rest();
  const steel = buildMaterial(ctx), rock = stone(noise(), textures(ctx));
  await ctx.rest();
  rock.side = T.DoubleSide;
  const add = (to: T.Group, name: string, g: T.BufferGeometry, m: T.Material, cast = true) => { const o = new T.Mesh(g, m); o.name = `sleds-${name}`; o.castShadow = cast; o.receiveShadow = true; to.add(o); return o; };
  const rails = new Soup(), thin = new Soup();
  await ctx.rest();
  buildRails(rails, true); await ctx.rest(); buildRails(thin, false);
  await ctx.rest();
  add(near, "rock", await lining(ctx.low ? 0.8 : 0.5, ctx.low ? 2 : 3), rock); await ctx.rest(); add(far, "rock-far", await lining(1.6, 1), rock);
  await ctx.rest();
  add(near, "rails", rails.geometry(), steel); await ctx.rest(); add(far, "rails-far", thin.geometry(), steel, false);
  await ctx.rest();
  const bulbs = new Soup();
  await ctx.rest();
  for (const [[x, y, z], kind] of LAMPS) bulbs.paint({ c: kind ? "#ff5a28" : "#ffc27a", vary: 0 }).turn([[0, -0.09], [0.07, -0.06], [0.09, 0], [0.07, 0.06], [0, 0.09]], [x, y, z], 10);
  await ctx.rest();
  add(near, "lamps", bulbs.geometry(), new T.MeshBasicMaterial({ vertexColors: true }), false);

  await ctx.rest();
  const cars = COUNT * 3, models = [true, false].map((fine) => { const k = new Soup(); buildSled(k, fine); const m = new T.InstancedMesh(k.geometry(), steel, cars); m.name = fine ? "sleds-cars" : "sleds-cars-far"; m.frustumCulled = false; m.castShadow = fine; m.receiveShadow = true; m.userData.moves = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); m.setColorAt(0, new T.Color("#fff")); (fine ? near : far).add(m); return m; });

  await ctx.rest();
  const motion = new Motion(), seat = new T.Group(), arm = new T.Group(), stick = new Soup(), mats = Array.from({ length: cars }, () => new T.Matrix4()), tint = new T.Color(), eye = new T.Vector3();
  await ctx.rest();
  motion.running = !ctx.calm; motion.pace = ctx.calm ? 0.5 : 1;
  seat.name = "sled.seat"; seat.matrixAutoUpdate = false;
  buildBrake(stick);
  await ctx.rest();
  const handle = new T.Mesh(stick.geometry(), steel), grip = new T.Object3D();
  await ctx.rest();
  handle.name = "sleds-brake"; handle.userData.moves = true; handle.receiveShadow = true;
  arm.position.set(...PIVOT); await ctx.rest(); grip.position.set(0, 0.42, 0.02); await ctx.rest(); arm.add(handle, grip); await ctx.rest(); seat.add(arm); await ctx.rest(); group.add(seat);

  await ctx.rest();
  const spray = new Soup();
  await ctx.rest();
  for (const e of [-1, 1]) for (let i = 0; i < 46; i++) {
    const a = spray.r(), b = spray.r(), z = -1 + a * 5.6, out = 0.65 + b * 1.7 * (0.4 + a), up = (0.15 + spray.r() * 1.25) * (1 - b * 0.4), w = 0.05 + spray.r() * 0.16;
    spray.paint({ c: "#f4f8f8", vary: 0.1 }).mesh([[e * out, 0, z], [e * (out + w), 0, z + w], [e * (out + w * 1.4), up, z + w * 1.6], [e * out * 0.95, up * 0.8, z + 0.05]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 2, 0, 2, 3]);
  }
  await ctx.rest();
  const jets = new T.Mesh(spray.geometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, side: T.DoubleSide }));
  await ctx.rest();
  jets.name = "sleds-spray"; jets.visible = false; jets.matrixAutoUpdate = false; jets.userData.moves = true; near.add(jets);

  await ctx.rest();
  const seated = () => (motion.held >= 0 ? motion.held : motion.ready), voice = makeVoice();
  await ctx.rest();
  const place = () => {
    motion.trains.forEach((t, i) => { for (let c = 0; c < 3; c++) {
      const s = t.s + (1 - c) * CAR.step, m = frame(s, mats[i * 3 + c]), wrapped = ((s % LENGTH) + LENGTH) % LENGTH, dim = wrapped > FROM && wrapped < TO ? 0.3 + 0.7 * daylight(wrapped) : 1;
      for (const o of models) { o.setMatrixAt(i * 3 + c, m); o.setColorAt(i * 3 + c, tint.setScalar(dim)); }
    } });
    for (const o of models) { o.instanceMatrix.needsUpdate = true; o.instanceColor!.needsUpdate = true; }
    const at = seated();
    seat.visible = at >= 0;
    if (at >= 0) { seat.matrix.copy(mats[at * 3]); seat.matrixWorldNeedsUpdate = true; seat.matrix.decompose(seat.position, seat.quaternion, seat.scale); seat.updateMatrixWorld(true); }
    const wet = motion.trains.findIndex((t) => t.s + 2 > S.splash && t.s < S.wet && t.v > 3);
    jets.visible = wet >= 0;
    if (wet >= 0) { jets.matrix.copy(mats[wet * 3]).multiply(new T.Matrix4().makeScale(1, Math.min(1.3, motion.trains[wet].v / 8) * (0.85 + 0.15 * Math.sin(ctx.time * 31)), 1)); jets.matrixWorldNeedsUpdate = true; }
  };

  const lever: Control = { id: "sled.brake", kind: "lever", object: handle, grip, min: -1, max: 0, rest: 0, value: 0, live: true, set(v) { lever.value = Math.min(0, Math.max(-1, v)); motion.pull = -lever.value; } };
  const spot: Spot & { words: string } = {
    id: "sled.seat", chase: { up: 1, far: 6.2, low: -0.1, clear: () => true, seat: true }, words: "to ride the bobsled", kind: "seat", frame: seat, eye: [0, 1.12, 0.1], yaw: 0, pitch: -0.08, swing: [2.3, 1.1], from: [1.05, 0.05, 0], reach: 1.45, axis: "sled.brake", controls: [lever],
    free: () => (motion.held < 0 ? motion.ready >= 0 : motion.trains[motion.held].still),
    enter() { motion.held = motion.ready; if (motion.held >= 0) motion.trains[motion.held].wait = 0; voice.wake(); },
    leave() { motion.held = -1; lever.set(0); motion.trains.forEach((t) => { if (t.still) t.wait = 0; }); },
  };
  const rides: Rides = { spots: [spot] };

  const sled = {
    length: LENGTH, spots: { ...S, roar: ROAR }, trains: motion.trains,
    get s() { return motion.trains[Math.max(0, seated())].s; }, get speed() { return motion.trains[Math.max(0, seated())].v; },
    get running() { return motion.running; }, set running(on: boolean) { motion.running = on; },
    get brake() { return motion.brake; }, get atStation() { return motion.ready >= 0; }, get riding() { return motion.held >= 0; },
    dispatch() { if (motion.ready < 0) return false; motion.asked = true; motion.brake = false; return true; },
    setBrake(on: boolean) { motion.brake = on; }, setRunning(on: boolean) { motion.running = on; },
    at: (s: number) => point(s).toArray() as V,
    seek(s: number, train = 0, v = 0) { const t = motion.trains[train]; t.s = s; t.v = v; t.still = false; place(); },
    take(train: number) { motion.held = train; place(); },
    advance(sec: number) { for (let i = 0; i < sec * 60; i++) motion.step(1 / 60); place(); },
  };
  const solids: Solid[] = [];
  const fence = (from: number, to: number, off: number) => { for (let s = from; s < to; s += 2.5) { const a = side(s, off, 0), b = side(Math.min(to, s + 2.5), off, 0); solids.push({ a: [a[0], a[2]], b: [b[0], b[2]] }); } };
  fence(S.out + 4, LENGTH + FROM, -0.85); await ctx.rest(); fence(S.out + 4, LENGTH, 0.95); await ctx.rest(); fence(33, FROM, 0.95);
  await ctx.rest();
  place();
  await ctx.rest();
  let left = 0;
  return {
    group, rides, solids, sled,
    update(dt: number) {
      ctx.camera.getWorldPosition(eye);
      const at = point(S.stop);
      motion.crowd = motion.held < 0 && Math.hypot(eye.x - at.x, eye.z - at.z) < 5 && eye.y < 4;
      left = Math.min(0.25, left + dt);
      while (left > 1 / 120) { const h = Math.min(left, 1 / 60); motion.step(h); left -= h; }
      place();
      arm.rotation.x += (motion.pull * 0.55 - 0.18 - arm.rotation.x) * Math.min(1, dt * 11);
      const t = motion.held >= 0 ? motion.trains[motion.held] : null;
      voice.hear(t ? t.v : 0, t ? t.s : -1, t ? 1 - daylight(t.s) : 0, dt);
    },
  };
};
