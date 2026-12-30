import * as T from "three";

import type { Control, Spot } from "../../core/rides";
import type { Person } from "../orbit/person";
import { labelRect } from "./atlas";
import { DARK, node, Shape, shape, touch, type Crowd, type Item, type V } from "./kit";
import type { Cycle } from "./motion";

const TOP: V = [0, 1.02, -0.02], TILT = 0.32;
type Name = "power" | "speed" | "height" | "gate" | "start" | "stop";
const SPOTS: Record<Name, [number, number]> = { power: [-0.25, -0.08], speed: [-0.1, -0.08], height: [0.07, -0.08], gate: [0.235, -0.08], start: [-0.13, 0.085], stop: [0.15, 0.085] };

export const cabinet = (s: Shape, body: string, trim: string, height: boolean) => {
  s.lacquer(body, 0.34).box([0.72, 0.86, 0.36], [0, 0.49, -0.03], 0.02);
  s.matt(DARK).box([0.68, 0.08, 0.32], [0, 0.04, -0.03], 0.005);
  s.metal(trim).box([0.76, 0.035, 0.42], [0, 0.915, -0.02], 0.008);
  for (const x of [-0.24, 0, 0.24]) s.lacquer(trim, 0.4).box([0.18, 0.56, 0.012], [x, 0.5, 0.152], 0.004);
  s.at(...TOP, 0, () => {
    s.lacquer("#2b3036", 0.42).box([0.72, 0.09, 0.4], [0, -0.05, 0], 0.012);
    s.metal("#9aa0a4", 0.42).box([0.66, 0.004, 0.35], [0, -0.004, 0], 0.001);
    for (const n of Object.keys(SPOTS) as Name[]) {
      if (n === "height" && !height) continue;
      const [x, z] = SPOTS[n];
      s.printed(0.5).card([x, 0.0005, z + (n === "stop" || n === "start" ? 0.062 : 0.05)], 0.088, 0.022, labelRect(n), [-Math.PI / 2, 0, 0]);
      s.metal("#6f7478").turn([[0.036, -0.002], [0.036, 0.003], [0.028, 0.004]], [x, 0, z], 20);
    }
    // the end of the speed scale is red: past what the ride was built for
    { const [x, z] = SPOTS.speed; for (let i = 0; i < 7; i++) { const a = -1.65 + i * 0.55; s.lacquer(i > 4 ? "#e0301f" : "#d9d5c8").at(x + Math.sin(a) * 0.045, 0.002, z - Math.cos(a) * 0.045, -a, () => s.box([i > 4 ? 0.013 : 0.004, 0.002, 0.011], [0, 0, 0], 0)); } }
  }, 1, [TILT, 0, 0]);
  s.metal("#b9bcbb", 0.25).tube([[-0.36, 0.86, 0.2], [-0.36, 0.93, 0.27], [0.36, 0.93, 0.27], [0.36, 0.86, 0.2]], 0.014, 8);
};

const knob = (s: Shape) => {
  s.lacquer("#17181a", 0.45).turn([[0.027, 0], [0.026, 0.024], [0.02, 0.028], [0.0001, 0.028]], [0, 0, 0], 20, { flute: 0.12, count: 10, from: 0, to: 0.025 });
  s.lacquer("#eee6d2").box([0.004, 0.002, 0.022], [0, 0.0288, -0.012], 0);
};
const cap = (c: string, r: number) => (s: Shape) => s.lacquer(c, 0.3).turn([[r * 0.85, 0], [r * 0.85, 0.012], [r, 0.014], [r, 0.028], [r * 0.85, 0.034], [0.0001, 0.036]], [0, 0, 0], 24);
const key = (s: Shape) => { s.metal("#b7a36a").box([0.004, 0.036, 0.026], [0, 0.03, 0], 0.001); s.metal("#8b8f90").turn([[0.015, 0], [0.015, 0.012], [0.0001, 0.013]], [0, 0, 0], 16); };
const bulb = (c: string) => (s: Shape) => s.glow(c, 1.6, 0.3).turn([[0.012, 0], [0.011, 0.008], [0.006, 0.013], [0.0001, 0.014]], [0, 0, 0], 14);

export const buildDesk = (id: string, root: T.Object3D, ride: Cycle, person: Person, height: boolean) => {
  const top = node(root, ...TOP);
  top.rotation.x = TILT;
  const at = (n: Name) => node(top, SPOTS[n][0], 0, SPOTS[n][1]);
  const o = { power: at("power"), speed: at("speed"), height: at("height"), gate: at("gate"), start: at("start"), stop: at("stop") };
  const lamps = [-0.06, 0, 0.06].map((x) => node(top, 0.25 + x * 0.5, 0, 0.13 - Math.abs(x) * 0.01));
  const items: Item[] = [{ shape: shape(key), at: [o.power] }, { shape: shape(knob), at: height ? [o.speed, o.height] : [o.speed] }, { shape: shape(cap("#d7c79a", 0.024)), at: [o.gate] }, { shape: shape(cap("#1f7a3c", 0.034)), at: [o.start] }, { shape: shape(cap("#b3130f", 0.036)), at: [o.stop] }, ...["#e8e0c0", "#35b457", "#d8301c"].map((c, i) => ({ shape: shape(bulb(c)), at: [lamps[i]] }))];
  const spare = new T.Vector3(), push = { start: 0, gate: 0 };
  const reach = (n: Name, side: 0 | 1, press = true) => person.reach(side, root.worldToLocal(o[n].getWorldPosition(spare)).clone(), press);
  const control = (n: Name, kind: Control["kind"], value: number, act: (c: Control, v: number) => void, rest?: number): Control => {
    const c: Control = { id: `${id}.${n}`, kind, object: touch(o[n], [0.07, 0.05, 0.07], [0, 0.02, 0]), min: 0, max: 1, value, live: true, set(v) { if (c.live) act(c, T.MathUtils.clamp(v, 0, 1)); else if (v === c.rest) c.value = v; } };
    if (rest !== undefined) c.rest = rest;
    return c;
  };
  const list: Record<Name, Control> = {
    power: control("power", "switch", 1, (c, v) => { c.value = v > 0.5 ? 1 : 0; ride.power = c.value === 1; reach("power", 0); }),
    speed: control("speed", "dial", 0.5, (c, v) => { c.value = ride.dial = v; reach("speed", 0, false); }),
    height: control("height", "dial", 1, (c, v) => { c.value = ride.limit = v; reach("height", 1, false); }),
    gate: control("gate", "button", 0, (c, v) => { if (v > 0.5 && c.value < 0.5) { ride.gateGoal = ride.gateGoal > 0.5 ? 0 : 1; push.gate = 1; reach("gate", 1); } c.value = v; }, 0),
    start: control("start", "button", 0, (c, v) => { if (v > 0.5 && c.value < 0.5) { push.start = 1; reach("start", 0); if (ride.phase === "run") ride.finish(); else { ride.gateGoal = 0; ride.asked = true; } } c.value = v; }, 0),
    stop: control("stop", "button", 0, (c, v) => { c.value = v > 0.5 ? 1 : 0; ride.asked = false; ride.stop(c.value === 1); reach("stop", 1); }),
  };
  const ease = (q: T.Object3D, to: number, dt: number, turn = false) => { const v = turn ? q.rotation : q.position; v.y += (to - v.y) * Math.min(1, dt * 18); };
  const update = (dt: number, time: number, crowd: Crowd) => {
    if (ride.manual && ride.asked && ride.ready) ride.begin();
    list.speed.value = ride.dial; list.height.value = ride.limit; list.power.value = ride.power ? 1 : 0; list.stop.value = ride.stopped ? 1 : 0;
    list.gate.live = ride.power && ride.still; list.start.live = ride.power && !ride.stopped && (ride.still || ride.phase === "run"); list.speed.live = list.height.live = ride.power;
    push.start = Math.max(0, push.start - dt * 2.4); push.gate = Math.max(0, push.gate - dt * 3);
    ease(o.start, push.start > 0.25 ? -0.01 : 0, dt); ease(o.gate, push.gate > 0.25 ? -0.008 : 0, dt); ease(o.stop, ride.stopped ? -0.013 : 0, dt);
    ease(o.power, ride.power ? -0.9 : 0.9, dt, true); ease(o.speed, 2.3 - 4.6 * ride.dial, dt, true); ease(o.height, 2.3 - 4.6 * ride.limit, dt, true);
    const on = ride.power ? 1 : 0, blink = ride.calm || time % 0.9 < 0.45 ? 1 : 0;
    [ride.still ? (ride.asked ? blink : 1) : 0, ride.phase === "run" ? 1 : ride.phase === "settle" ? blink : 0, ride.stopped ? 1 : 0].forEach((v, i) => crowd.shine(lamps[i], 0.12 + 0.88 * v * on));
  };
  const hands = new T.Group();
  hands.name = `${id}.hands`; hands.visible = false;
  root.add(hands);
  const spot: Spot = {
    id, kind: "stand", frame: root, eye: [0, 1.6, 0.62], yaw: 0, pitch: -0.36, swing: [1.8, 0.8], from: [0, 0, 0.72], reach: 1.1, axis: `${id}.speed`,
    keys: { " ": `${id}.start`, x: `${id}.stop`, g: `${id}.gate`, k: `${id}.power` }, controls: (Object.keys(list) as Name[]).filter((n) => height || n !== "height").map((n) => list[n]), hands, free: () => true,
    enter: () => ride.hand(true), leave: () => ride.hand(false),
  };
  return { spot, update, items };
};
