import * as T from "three";

import type { Control, Rides } from "../../core/rides";
import type { Build } from "../../core/types";
import { recall } from "../drive/keep";
import { Soup } from "../moat/kit";
import { button, lamp, lever, makeHands, panelSpot } from "../stations/desk";
import { buildMaterial } from "../stations/mats";
import { buildDesk } from "./desk";
import { buildFar, buildHouse, gateLeaf } from "./house";
import { DESK, FRAME, GATE, GATES, LEVEL, RAIL } from "./plan";
import { art } from "./print";
import { floors, lots, solids } from "./rides";

type Sled = { dispatch: () => boolean; setBrake: (on: boolean) => void; brake: boolean; atStation: boolean; riding: boolean };

const ring = () => {
  const keep = recall<{ volume: number; muted: boolean } | null>("main-street-sound", null), loud = keep ? (keep.muted ? 0 : keep.volume) : 0.7;
  if (!loud) return;
  try {
    const ac = new AudioContext(), t = ac.currentTime;
    for (const beat of [0, 0.34]) for (const [f, v, d] of [[1180, 0.16, 1.5], [2790, 0.07, 0.8], [4610, 0.035, 0.4]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + beat); g.gain.exponentialRampToValueAtTime(v * loud, t + beat + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + beat + d); o.connect(g).connect(ac.destination); o.start(t + beat); o.stop(t + beat + d); }
    setTimeout(() => void ac.close(), 2400);
  } catch { return; }
};

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), work = new T.Group();
  await ctx.rest();
  group.name = "chalet"; near.name = "near"; far.name = "far";
  group.add(near, far); await ctx.rest(); far.visible = false;
  for (const g of [near, far]) { g.applyMatrix4(FRAME); await ctx.rest(); g.updateMatrixWorld(true); }
  await ctx.rest();
  const sled = () => (ctx.parts.sleds as { sled?: Sled } | undefined)?.sled;
  const solid = buildMaterial(ctx), local = buildMaterial(ctx, true), paper = new T.MeshStandardMaterial({ map: await art(), roughness: 0.55, side: T.DoubleSide });
  await ctx.rest();
  const add = (to: T.Object3D, name: string, k: Soup, m: T.Material, cast = true) => { const o = new T.Mesh(k.geometry(), m); o.name = `chalet-${name}`; o.castShadow = cast; o.receiveShadow = true; to.add(o); return o; };
  const house = new Soup(), print = new Soup(), thin = new Soup(), leaf = new Soup();
  await ctx.rest();
  await buildHouse(house, print); await ctx.rest(); buildFar(thin); await ctx.rest(); gateLeaf(leaf);
  await ctx.rest();
  const stand = new T.Group(); await ctx.rest(); stand.position.set(DESK[0], LEVEL, DESK[1]); await ctx.rest(); stand.rotation.y = Math.PI; near.add(stand); await ctx.rest(); stand.add(work); await ctx.rest(); near.updateMatrixWorld(true);
  await ctx.rest();
  stand.updateMatrix(); await ctx.rest(); house.m = stand.matrix.clone(); await ctx.rest(); print.m = stand.matrix.clone();
  await ctx.rest();
  buildDesk(house, print);
  await ctx.rest();
  add(near, "house", house, solid); await ctx.rest(); add(near, "print", print, paper, false); await ctx.rest(); add(far, "far", thin, solid, false);
  await ctx.rest();
  const leaves = GATES.map((g, i) => { const o = add(near, `gate${i}`, leaf, local); o.position.set(g - GATE + 0.025, LEVEL, RAIL); o.userData.moves = true; return o; });

  await ctx.rest();
  const state = { open: 0, bell: 0 }, glow = lamp(work, panelSpot(2), "#46c060", 0.02);
  await ctx.rest();
  const act = (set: (v: number) => void, live: () => boolean, value = 0) => ({ value, live, set });
  const dispatch = button(work, "sled.dispatch", 0, "#2f8a46", true, false, local, act((v) => { if (v) { sled()?.dispatch(); brake.show(0); } }, () => Boolean(sled()?.atStation)));
  await ctx.rest();
  const brake = lever(work, "sled.hold", 1, "#a92a1f", local, act((v) => sled()?.setBrake(v > 0), () => Boolean(sled()))) as Control & { show: (v: number) => void };
  await ctx.rest();
  const bell = button(work, "sled.bell", 3, "#b98f3e", false, false, local, act((v) => { if (v) { state.bell++; ring(); } }, () => true));
  await ctx.rest();
  const hands = await makeHands(ctx); await ctx.rest(); hands.position.set(0, 0.012, 0.235); await ctx.rest(); hands.visible = false; stand.add(hands);
  await ctx.rest();
  const rides: Rides = {
    spots: [{ id: "sled.desk", kind: "stand", frame: stand, eye: [0, 1.6, 0.18], yaw: 0, pitch: -0.5, swing: [1.9, 1], from: [0, 0, 0], reach: 1.1, controls: [dispatch, brake, bell], hands, free: () => true }],
    floors: floors(() => state.open > 0.6), lots,
  };
  await ctx.rest();
  const eye = stand.localToWorld(new T.Vector3(0, 1.6, 0.18));
  await ctx.rest();
  return {
    group, rides, solids, state,
    update(dt: number) {
      const s = sled(), gap = ctx.camera.position.distanceTo(eye), on = s ? s.atStation : true;
      work.visible = gap < 14; hands.visible = gap < 0.35;
      state.open += Math.sign(Number(on) - state.open) * Math.min(Math.abs(Number(on) - state.open), Math.max(0, dt) * 0.9);
      const e = state.open * state.open * (3 - 2 * state.open);
      for (const l of leaves) l.rotation.y = e * 1.5;
      glow(on ? 1 : 0);
      if (s && brake.value !== Number(s.brake)) brake.show(Number(s.brake));
    },
  };
};
