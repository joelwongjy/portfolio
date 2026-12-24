import * as T from "three";

import { load, type PoseName } from "./rider/load";
import { BONES, looks, rings, strip } from "./rider/look";
import { skeleton } from "./rider/pose";
import { scooter } from "./scooter";
import type { BuildRider, Rider } from "./rider-types";

const { clamp, smoothstep } = T.MathUtils, ease = (k: number, dt: number) => 1 - Math.exp(-k * dt);
const phone = () => { const q = new URLSearchParams(location.search); return q.has("phone") || (matchMedia("(pointer: coarse)").matches && !q.has("desk")); };

export const build: BuildRider = async (ctx) => {
  const low = ctx.low || phone(), end = low ? "-phone" : "";
  const [{ shapes, drape, rig, poses }, layers] = await Promise.all([load(ctx, `ride/rider/rider${end}.bin`), !ctx.sheets ? strip(`ride/rider/detail${end}.webp`) : ctx.sheets(Array.from({ length: 7 }, (_, i) => `ride/rider/detail${end}-${i}.webp`), {}).then((t) => Object.assign(t, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: 4 }))]);
  const uvs = { cloth: 1.6, hard: 8, skin: 1, hair: 1, bars: 1, load: 1, smear: 1 }, look = looks(ctx, low, drape, uvs, layers), group = new T.Group(), chest = new T.Vector3(), bones = skeleton(rig, poses), ride = scooter(rig);
  group.name = "rider";
  for (const n of ["cloth", "skin", "hard", "bars", "load", "hair", "smear"] as const) {
    const { material, depth } = look.make(n), o = new T.Mesh(n === "smear" ? rings(rig.axles, ["FL", "FR", "RL", "RR"].map((k) => rig.extra[k])) : shapes[n], material);
    o.name = n; o.customDepthMaterial = depth; o.castShadow = n !== "hair" && n !== "smear"; o.receiveShadow = true; o.frustumCulled = false;
    // bones carry everything straight into the world
    o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false;
    group.add(o);
  }
  const blur = group.getObjectByName("smear")!;
  const at = Object.fromEntries(poses.map((k, i) => [k, i])) as Record<PoseName, number>, w: number[] = poses.map((_, i) => (i ? 0 : 1)), want = w.slice(), drift = { sink: 0, nod: 0, tilt: 0, look: 0, breathe: 0, slump: 0, sway: 0, thumb: 0, flap: 0 };
  const m = new T.Matrix4(), rows = look.bones, half = BONES * 16, now = { rush: 0, brake: 0, wave: 0, look: 0, tilt: 0, nod: 0, bob: 0, dip: 0, wind: 0, blow: 0 }; let time = 0, first = true;
  const put = (i: number, x: T.Matrix4) => x.toArray(rows, i * 16);
  const write = () => { for (let i = 0; i < bones.skin.length; i++) put(i, m.multiplyMatrices(ride.body, bones.skin[i])); };
  const self: Rider = {
    group, chest, ready: true, hold: null, again(act) { bones.solve(w, ride.bars, drift, now.wave, act); write(); look.frames.needsUpdate = true; }, parts: { rig, poses, bones, ride, look, shapes, rows },
    update(dt, s) {
      time += dt;
      rows.copyWithin(half, 0, half);
      const pull = ride.update(dt, s), k = (r: number) => (first ? 1 : ease(r, dt)), quick = smoothstep(s.speed, 1.5, 9);
      now.rush += (clamp(quick * 0.62 + Math.max(0, s.rush) * 0.45, 0, 1) * (1 - Math.max(0, -s.rush)) - now.rush) * k(3.2);
      now.brake += (clamp(-s.rush, 0, 1) * smoothstep(s.speed, 0.2, 2.5) - now.brake) * k(6);
      now.wave += (s.wave - now.wave) * k(7);
      // weights: the lean takes what it needs, speed and braking share the rest
      const turn = clamp(s.lean * 0.85 + s.steer * 0.15, -1, 1), l = Math.abs(turn), left = 1 - l * 0.85, wave = now.wave;
      want.fill(0); want[at.leanL] = Math.max(0, turn); want[at.leanR] = Math.max(0, -turn); want[at.rush] = now.rush * left * (1 - now.brake); want[at.brake] = now.brake * left; let sum = 0; want.forEach((x) => (sum += x)); if (sum > 1) { want.forEach((x, i) => (want[i] = x / sum)); sum = 1; }
      want[at.sit] = 1 - sum; want.forEach((x, i) => (w[i] = x * (1 - wave * 0.985))); w[at.wave] = wave * 0.985;
      // the body follows the scooter a moment late: it sinks on a bump, the head stays level and looks where it is going
      const drop = -ride.heave.x; now.bob += (drop * 1.7 - now.bob) * k(9); now.dip += (clamp(-pull * 0.012, -0.10, 0.10) - now.dip) * k(5);
      now.look += (s.look + s.steer * 0.16 + Math.sin(time * 0.37) * 0.05 * (1 - quick * 0.6) + Math.sin(time * 0.83 + 2) * 0.02 - now.look) * k(6);
      drift.sink = clamp(now.bob, -0.02, 0.03); drift.slump = now.bob * 3.2 + now.dip * 0.5; drift.nod = -now.bob * 3 - now.dip * 0.25 - now.brake * 0.07 + Math.sin(time * 0.61) * 0.018 + Math.sin(time * 23) * 0.0025 * quick; drift.tilt = -s.roll * 0.5 + Math.sin(time * 0.47 + 1) * 0.015; drift.look = now.look;
      drift.breathe = Math.sin(time * 1.75) * 0.011 * (1 - quick * 0.4); drift.sway = Math.sin(time * 0.71) * 0.010; drift.thumb = clamp(s.horn, 0, 1);
      drift.flap = wave * Math.sin(time * 8.5) * 0.26;
      bones.solve(w, ride.bars, drift, wave);
      write();
      for (const [n, i] of Object.entries(rig.extra)) put(i, ride.bones[n]);
      if (first) rows.copyWithin(half, 0, half);
      look.frames.needsUpdate = true;
      const u = look.shared; u.uPose.value = w; blur.visible = (u.uBlur.value = smoothstep(Math.abs(s.speed) / 60 / 0.127, 0.10, 0.50)) > 0.01; now.wind += (0.10 + smoothstep(s.speed, 0.5, 10) * 0.5 - now.wind) * k(4); now.blow += dt * (0.45 + 1.0 * now.wind); u.uWind.value.set(now.wind * (0.86 + 0.2 * Math.sin(time * 2.3) + 0.12 * Math.sin(time * 5.1)), now.blow, 0, 0);
      group.position.set(s.x, s.y, s.z); group.rotation.set(s.pitch, s.heading, s.roll, "YXZ");
      chest.copy(bones.at[bones.id.spine01]).applyMatrix4(ride.body);
      first = false;
      // off the scooter the body is no longer the riding pose's business
      self.hold?.(dt);
    },
  };
  return self;
};
