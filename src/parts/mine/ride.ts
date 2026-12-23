import * as T from "three";

import type { Control, Spot, V3 } from "../../core/rides";
import type { Ctx } from "../../core/types";
import { Soup } from "../moat/kit";
import { Person } from "../orbit/person";
import { buildMotion } from "./motion";
import { frame, MARK } from "./plan";
import { IRON, PLAIN, WOOD } from "./timber";
import { BAR, cart, engine, EYE, lapbar, lever, LEVER } from "./train";
import { DECK, DESK, spot, YAW } from "./yard";
import { makeVoice } from "./voice";

const CARS = 5, FIRST = 6.1, PITCH = 2.95;
export const buildRide = (ctx: Ctx, wood: T.Material) => {
  const group = new T.Group(), motion = buildMotion(ctx.calm), person = new Person(), voice = makeVoice(ctx), { now } = motion;
  group.name = "mine-train";
  const mesh = (g: T.BufferGeometry, name: string, to: T.Object3D) => { const o = new T.Mesh(g, wood); o.name = `mine-${name}`; o.castShadow = o.receiveShadow = true; o.userData.moves = true; to.add(o); return o; };
  const loco = new T.Group(), front = new T.Group(); group.add(loco, front);
  mesh(engine(), "engine", loco);
  const box = cart(), cars = new T.InstancedMesh(box, wood, CARS), bars = new T.InstancedMesh(lapbar(), wood, CARS * 2);
  for (const o of [cars, bars]) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; o.userData.moves = true; o.name = "mine-cars"; group.add(o); }
  const grip = new T.Object3D(), handle = new T.Group(); handle.position.set(...LEVER); front.add(handle); mesh(lever(), "lever", handle); grip.position.set(0, 0.57, 0); handle.add(grip);

  const desk = new T.Group(); { const [x, z] = spot(...DESK); desk.position.set(x, DECK, z); desk.rotation.y = YAW; } group.add(desk);
  const s = new Soup();
  for (let i = 0; i < 5; i++) { s.paint({ c: ["#7a5b40", "#6c4f37", "#856549"][i % 3], kind: WOOD, rough: 0.8, vary: 0.2 }); s.box(-0.36 + i * 0.18, 0.43, 0, 0.174, 0.86, 0.36); }
  s.paint({ c: "#5e4430", kind: WOOD, rough: 0.7 }); s.put(0, 0.93, 0, 0, () => s.box(0, 0, 0, 1.02, 0.06, 0.52, 0.01), 0.2); s.box(0, 0.04, 0, 1, 0.09, 0.44);
  s.paint({ c: "#a98545", kind: IRON, rough: 0.3 }); s.put(0, 0.965, 0, 0, () => { s.box(0, 0, 0, 0.8, 0.008, 0.32); for (const x of [-0.37, 0.37]) for (const z of [-0.13, 0.13]) s.turn([[0.012, 0], [0.008, 0.008], [0, 0.009]], [x, 0.004, z], 8); }, 0.2);
  mesh(s.geometry(), "desk", desk);
  const top = new T.Group(); top.position.set(0, 0.97, 0); top.rotation.x = 0.2; desk.add(top);
  const part = (x: number, make: (k: Soup) => void) => { const k = new Soup(); make(k); const o = mesh(k.geometry(), "control", top); o.position.set(x, 0, 0); return o; };
  const knob = (c: string, tall: number) => (k: Soup) => { k.paint({ c: "#8a847c", kind: IRON, rough: 0.3 }); k.tube([[0, 0, 0], [0, tall, 0]], 0.011, 8); k.paint({ c, kind: PLAIN, rough: 0.3 }); k.turn([[0, 0], [0.018, 0.004], [0.027, 0.025], [0.018, 0.048], [0, 0.054]], [0, tall - 0.01, 0], 16); };
  const go = part(-0.25, knob("#2c6b35", 0.17)), halt = part(0, (k) => { k.paint({ c: "#a98545", kind: IRON, rough: 0.3 }); k.turn([[0.045, 0], [0.045, 0.02], [0.02, 0.03], [0.02, 0.05]], [0, 0, 0], 18); k.paint({ c: "#a01712", kind: PLAIN, rough: 0.3 }); k.turn([[0.02, 0], [0.043, 0.006], [0.046, 0.02], [0.03, 0.034], [0, 0.038]], [0, 0.045, 0], 20); });
  const bell = part(0.26, (k) => { k.paint({ c: "#b8903e", kind: IRON, rough: 0.2 }); k.turn([[0.075, 0], [0.07, 0.012], [0.052, 0.05], [0.028, 0.068], [0, 0.072]], [0, 0.03, 0], 22); k.paint({ c: "#6d655c", kind: IRON, rough: 0.4 }); k.turn([[0.014, 0], [0.014, 0.035]], [0, 0, 0], 10); k.turn([[0.014, 0], [0.014, 0.02], [0, 0.024]], [0, 0.1, 0], 10); });

  let brake = 0, aboard = false, push = [0, 0], at: "seat" | "desk" | null = null;
  const point = new T.Vector3(), touch = (o: T.Object3D, side: 0 | 1, up = 0.1, press = true) => person.reach(side, desk.worldToLocal(o.localToWorld(point.set(0, up, 0))).clone(), press);
  const slow: Control = { id: "mine.brake", kind: "lever", object: handle, grip, min: -1, max: 0, rest: 0, value: 0, live: true, set(v) { this.value = Math.min(0, Math.max(-1, v)); brake = -this.value; } };
  const start: Control = { id: "mine.dispatch", kind: "lever", object: go, min: 0, max: 1, rest: 0, value: 0, live: true, set(v) { if (v > 0.5 && this.value <= 0.5) { push[0] = 1; touch(go, 0, 0.19, false); motion.dispatch(); voice.whistle(); } this.value = v; } };
  const stop: Control = { id: "mine.stop", kind: "switch", object: halt, min: 0, max: 1, value: 0, live: true, set(v) { this.value = v > 0.5 ? 1 : 0; now.held = this.value === 1; touch(halt, 1, 0.08); } };
  const ring: Control = { id: "mine.bell", kind: "button", object: bell, min: 0, max: 1, rest: 0, value: 0, live: true, set(v) { if (v > 0.5 && this.value <= 0.5) { push[1] = 1; touch(bell, 1, 0.12); voice.bell(); } this.value = v; } };
  const parked = () => now.stopped && Math.abs(now.s - MARK) < 0.05, hands = new T.Group(), hands2 = new T.Group();
  hands.visible = hands2.visible = false; front.add(hands); desk.add(hands2);
  const seat: Spot = {
    id: "mine.seat", chase: { up: 1, far: 7, low: -0.1, clear: () => true, seat: true }, kind: "seat", words: "to board the mine train", frame: front, eye: EYE as V3, yaw: 0, pitch: -0.08, swing: [2.3, 0.9], from: [-1.55, DECK - 0.2, 0], reach: 1.6, axis: "mine.brake", controls: [slow], hands,
    free: parked, enter() { at = "seat"; aboard = true; now.held = false; stop.value = 0; now.hold = 5; }, leave() { at = null; aboard = false; brake = 0; slow.value = 0; now.hold = 25; },
  };
  const DESK_EYE: V3 = [0, 1.6, 0.62];
  const stand: Spot = {
    id: "mine.desk", kind: "stand", words: "to run the station", frame: desk, eye: DESK_EYE, yaw: 0, pitch: -0.42, swing: [2.2, 0.8], from: [0, 0, 0.75], reach: 0.9, controls: [start, stop, ring], hands: hands2,
    free: () => true, enter() { at = "desk"; }, leave() { at = null; },
  };
  const flip = new T.Matrix4().makeRotationY(Math.PI), m = new T.Matrix4(), b = new T.Matrix4(), rests = [new T.Matrix4(), new T.Matrix4()], seen = new T.Vector3();
  let shut = 0, tilt = 0, went = 0, here = false;
  const pose = (dt: number) => {
    frame(now.s - 2.1, 0.95, m).multiply(flip); m.decompose(loco.position, loco.quaternion, loco.scale);
    const open = parked() && !(aboard && now.hold < 3.4); shut += ((open ? 0 : 1) - shut) * Math.min(1, dt * 3.5);
    for (let i = 0; i < CARS; i++) {
      frame(now.s - FIRST - i * PITCH, 0.75, m).multiply(flip); cars.setMatrixAt(i, m);
      if (i === 0) m.decompose(front.position, front.quaternion, front.scale);
      [0, 0.9].forEach((z, k) => bars.setMatrixAt(i * 2 + k, b.makeRotationX(0.85 * (1 - shut)).setPosition(BAR[0], BAR[1] + (1 - shut) * 0.1, BAR[2] + z + 0.0 - (1 - shut) * 0.16).premultiply(m)));
    }
    cars.instanceMatrix.needsUpdate = bars.instanceMatrix.needsUpdate = true;
    tilt += (brake - tilt) * Math.min(1, dt * 10); handle.rotation.x = 0.12 + tilt * 0.5;
    push = push.map((v) => Math.max(0, v - dt * 2));
    go.rotation.x = -0.5 + Math.sin(Math.min(1, push[0]) * Math.PI) * 0.95; halt.position.y = now.held ? -0.012 : 0; bell.position.y = push[1] > 0.6 ? -0.006 : 0;
    group.updateMatrixWorld(true);
  };
  const people = (dt: number) => {
    const eye = ctx.camera.getWorldPosition(new T.Vector3()), nearSeat = front.localToWorld(seen.set(...EYE)).distanceTo(eye) < 0.15, nearDesk = desk.localToWorld(seen.set(...DESK_EYE)).distanceTo(eye) < 0.15, on = nearSeat ? "seat" : nearDesk ? "desk" : at;
    person.group.visible = Boolean(on);
    if (!on) return;
    if (on === "seat") {
      person.sit(front, EYE as [number, number, number], false, true);
      const y = BAR[1] + (1 - shut) * 0.1, z = BAR[2] - (1 - shut) * 0.16;
      rests[0].makeTranslation(EYE[0] - 0.17, y, z); rests[1].makeTranslation(EYE[0] + 0.17, y, z);
      if (tilt > 0.03 || brake > 0) rests[1].copy(handle.matrix).multiply(b.makeTranslation(0, 0.565, 0));
    } else { person.sit(desk, DESK_EYE, false, false); rests.forEach((r, i) => r.makeTranslation(i ? 0.3 : -0.3, 0.945, 0.27)); }
    person.turn(ctx.camera);
    person.update(dt, rests, ctx.calm ? 0 : Math.sin(ctx.time * 1.55) * 0.002);
  };
  pose(1);
  return {
    group, spots: [seat, stand], now, person,
    seek(v: number, speed = 0) { now.s = v; now.speed = speed; now.stopped = speed === 0; pose(1); },
    update(dt: number) {
      now.brake = brake;
      stop.value = now.held ? 1 : 0;
      const [hx, hz] = spot(12, 3), gone = Math.hypot(ctx.camera.position.x - hx, ctx.camera.position.z - hz);
      if (gone > 60) here = false;
      if (!here && !aboard && gone < 44) { if (now.stopped) { here = true; now.hold = Math.max(now.hold, 40); } else if (now.s > 66 && now.s < 112) { here = true; now.s = 630; now.speed = 2.6; } else if (now.s > 600) here = true; }
      const n = Math.max(1, Math.ceil(dt / 0.02));
      for (let i = 0; i < n && dt > 0; i++) motion.step(dt / n, ctx.calm && !aboard);
      if (now.laps !== went) { went = now.laps; now.hold = 25; }
      pose(dt); people(dt);
      voice.hear(front.getWorldPosition(seen), now.speed, now.chain, now.stopped, dt);
    },
  };
};
