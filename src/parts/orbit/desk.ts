import * as T from "three";

import type { Control, Spot } from "../../core/rides";
import { range } from "../moat/kit";
import { BRUSHED, type Fittings, LAMP, PRINT, RUBBER, type Shape, shape, type V } from "./kit";
import { type Motion, RUN } from "./motion";
import type { Prints } from "./print";
import type { Person } from "./person";

export const LIFT = 0.07;
const W = 0.94, TILT = 0.3, TOP: V = [0, 0.985, 0];
const STEEL = { c: "#a7a9a8", kind: BRUSHED, metal: 0.92, rough: 0.34, grime: 0.5 }, SHELL = { c: "#2f4a5c", rough: 0.46, metal: 0.15, grime: 0.6 }, BLACK = { c: "#17171a", rough: 0.5, metal: 0.1, grime: 0.3 };

const cabinet = (s: Shape, prints: Prints) => {
  const print = (name: string, x: number, y: number, z: number, w: number, h: number, yaw = 0, pitch = 0) => s.coat({ c: "#c9c5b8", kind: PRINT, rough: 0.46, grime: 0.55, vary: 0 }).print(prints.at[name], [x, y, z], w, h, yaw, pitch);
  s.coat({ c: "#1d1d1f", rough: 0.8, grime: 1 }).box(0, 0.01, -0.02, W - 0.1, 0.16, 0.36, 0.004);
  s.coat(SHELL).box(0, 0.47, -0.02, W - 0.04, 0.76, 0.42, 0.012);
  s.coat({ ...SHELL, c: "#38566a" });
  for (const e of [-1, 1]) {
    s.box(e * 0.224, 0.46, 0.196, 0.425, 0.68, 0.016, 0.006);
    for (let i = 0; i < 6; i++) s.put(e * 0.224, 0.2 + i * 0.022, 0.206, 0, () => s.box(0, 0, 0, 0.26, 0.014, 0.008, 0.002), 0.5);
    s.put(e * 0.05, 0.5, 0.206, 0, () => { s.coat(STEEL).turn([[0.017, 0], [0.017, 0.006], [0.013, 0.009], [0, 0.009]], [0, 0, 0], 16); s.coat(BLACK).box(0, 0.01, 0, 0.018, 0.003, 0.004); s.coat({ ...SHELL, c: "#38566a" }); }, Math.PI / 2);
    for (const y of [0.22, 0.7]) { s.coat(STEEL).turn([[0.008, -0.04], [0.008, 0.04]], [e * 0.44, y, 0.2], 8); s.coat({ ...SHELL, c: "#38566a" }); }
    for (const y of [0.16, 0.5, 0.78]) for (const z of [-0.17, 0.12]) s.put(e * (W / 2 - 0.02), y, z, 0, () => s.coat(STEEL).screw([0, 0, 0], 0.007), 0, -e * Math.PI / 2);
    s.coat({ ...SHELL, c: "#38566a" });
  }
  for (let i = 0; i < 9; i++) s.put(0, 0.3 + i * 0.03, -0.232, 0, () => s.box(0, 0, 0, 0.5, 0.018, 0.01, 0.002), -0.5);
  print("title", 0, 0.7, -0.2315, 0.42, 0.062, Math.PI);
  s.coat(SHELL);
  s.mesh(...prism([[-0.24, 0.85], [0.22, 0.85], [0.235, 0.9], [0.235, 0.918], [-0.205, 1.048], [-0.235, 1.18], [-0.275, 1.18], [-0.275, 0.9]], W));
  s.put(...TOP, 0, () => {
    s.coat(STEEL).box(0, 0.004, -0.004, W - 0.03, 0.008, 0.452, 0.002);
    for (const x of [-1, 0, 1]) for (const z of [-1, 1]) s.screw([x * (W / 2 - 0.035), 0.008, z * 0.205], 0.0062);
    const flat = (n: string, x: number, z: number, w: number, h: number) => print(n, x, 0.0092, z, w, h, 0, -Math.PI / 2);
    flat("speed", -0.165, -0.058, 0.13, 0.15); flat("limit", 0.02, -0.058, 0.13, 0.15);
    flat("key", -0.345, 0.012, 0.13, 0.05); flat("gate", 0.19, 0.012, 0.112, 0.048);
    flat("stop", 0.352, 0.026, 0.135, 0.05); flat("start", 0, 0.128, 0.25, 0.049);
    s.coat({ c: "#d9ac1e", rough: 0.42, grime: 0.7 }).turn([[0.068, 0.008], [0.068, 0.011], [0.064, 0.012], [0, 0.012]], [0.352, 0, -0.072], 32);
    for (const x of [-0.25, 0.25]) {
      s.coat(BLACK).turn([[0.05, 0.008], [0.05, 0.02], [0.046, 0.024], [0.036, 0.024], [0.036, 0.012]], [x, 0, 0.122], 28);
      s.coat(STEEL).sheet(range(10, 0, Math.PI), [0, 1], (a, v) => [x - Math.cos(a) * (0.058 - v * 0.002), 0.008 + Math.sin(a) * 0.034, 0.122 - 0.052 + v * 0.022 - 0.011], { ao: () => 0.9 });
    }
    s.coat(STEEL);
    for (const [x, z, r] of [[-0.345, -0.062, 0.021], [0.19, -0.062, 0.026], [0.352, -0.072, 0.03]]) s.turn([[r + 0.004, 0.008], [r + 0.004, 0.014], [r, 0.017], [r - 0.004, 0.017], [r - 0.004, 0.01]], [x, 0, z], 24);
    s.coat({ c: "#d8d2bd", rough: 0.9, grime: 0.9 }).box(-0.43, 0.012, 0.13, 0.036, 0.002, 0.09);
  }, TILT);
  s.put(0, 1.112, -0.2225, 0, () => {
    s.coat(STEEL).box(0, 0, 0, W - 0.05, 0.118, 0.006, 0.002);
    for (const x of [-1, 1]) for (const y of [-1, 1]) s.put(x * (W / 2 - 0.04), y * 0.045, 0.003, 0, () => s.screw([0, 0, 0], 0.005), Math.PI / 2);
    s.put(0, 0, 0.004, 0, () => {
      for (let i = 0; i < 6; i++) {
        const x = LAMPS[i];
        s.coat(BLACK).turn([[0.0205, 0], [0.0205, 0.006], [0.017, 0.009], [0.015, 0.009], [0.015, 0.002]], [x, 0, -0.012], 20);
      }
      for (const x of GAUGES) {
        s.coat({ c: "#2b2927", rough: 0.35, metal: 0.6, grime: 0.4 }).turn([[0.05, 0], [0.05, 0.012], [0.047, 0.016], [0.043, 0.016], [0.0425, 0.004]], [x, 0, 0], 36);
        s.coat({ c: "#e9e3d0", kind: PRINT, rough: 0.6, grime: 0.3, vary: 0 });
        s.put(x, 0, 0, 0, () => s.disc(prints.at[x === GAUGES[0] ? "turns" : "clock"], 0.043, 0.005));
      }
    }, Math.PI / 2);
    for (let i = 0; i < 6; i++) print(`lamp${i}`, LAMPS[i], -0.036, 0.0042, 0.078, 0.019);
  }, -0.21);
  s.coat(BLACK).turn([[0.036, 0], [0.036, 0.012], [0.031, 0.018]], [BEACON, 1.18, -0.255], 24);
  print("fast", BEACON, 1.162, -0.2315, 0.075, 0.022, 0, -0.21);
  s.coat({ c: "#3b3d3f", metal: 0.6, rough: 0.5, grime: 0.5 }).box(-0.12, 1.19, -0.255, 0.07, 0.02, 0.03, 0.003);
  s.coat({ c: "#c39a45", metal: 0.95, rough: 0.24, grime: 0.35 }).turn([[0.043, 1.196], [0.0425, 1.204], [0.036, 1.222], [0.022, 1.234], [0.006, 1.238], [0.006, 1.243], [0, 1.244]], [-0.12, 0, -0.255], 28);
  print("card", -0.36, 1.235, -0.26, 0.105, 0.124, 0.06, -0.16);
  s.coat({ c: "#8f9290", metal: 0.9, rough: 0.3 }).box(-0.36, 1.296, -0.268, 0.03, 0.02, 0.012, 0.002);
  print("serial", 0.34, 0.8, 0.2055, 0.085, 0.032);
  s.coat({ c: "#1a1a1b", kind: RUBBER, rough: 0.85, grime: 0.7 });
  for (const e of [-1, 1]) s.tube([[e * W / 2, 0.86, 0.225], [e * W / 2, 0.91, 0.228], [e * W / 2, 1.04, -0.2], [e * W / 2, 1.178, -0.24]], 0.007, 6, 12);
  s.coat({ c: "#b9bcbb", kind: BRUSHED, metal: 0.95, rough: 0.26, grime: 0.4 }).tube([[-W / 2 + 0.03, RAIL[1], RAIL[2]], [W / 2 - 0.03, RAIL[1], RAIL[2]]], 0.0165, 14);
  for (const e of [-1, 1]) {
    s.tube([[e * 0.43, RAIL[1], RAIL[2]], [e * 0.43, RAIL[1] - 0.002, 0.27], [e * 0.43, RAIL[1] - 0.01, 0.225]], 0.012, 10, 6);
    s.ball(e * (W / 2 - 0.03), RAIL[1], RAIL[2], 0.0185);
  }
  s.coat(BLACK).turn([[0.03, 0.97], [0.03, 1.182], [0.026, 1.192], [0.012, 1.198]], [0.4, 0, -0.255], 18);
  s.coat({ c: "#6d7072", metal: 0.9, rough: 0.35, grime: 0.3 });
  const neck: V[] = [[0.4, 1.19, -0.255], [0.402, 1.3, -0.262], [0.39, 1.395, -0.2], [0.365, 1.415, -0.105]];
  const line = new T.CatmullRomCurve3(neck.map((p) => new T.Vector3(...p)));
  s.tube(neck, (f) => 0.0058 + 0.0009 * Math.cos(f * 210), 8, 110);
  const end = line.getPoint(1), way = line.getTangent(1);
  s.put(end.x, end.y, end.z, Math.atan2(way.x, way.z), () => {
    s.coat(BLACK).turn([[0.008, -0.006], [0.012, 0], [0.0125, 0.03], [0.016, 0.034], [0.016, 0.04]], [0, 0, 0], 16);
    s.coat({ c: "#1c1c1e", kind: RUBBER, rough: 0.95 }).turn([[0.016, 0.036], [0.021, 0.046], [0.022, 0.062], [0.017, 0.078], [0.008, 0.085], [0, 0.086]], [0, 0, 0], 18);
  }, Math.PI / 2 - Math.asin(way.y));
};
const LAMPS = [-0.395, -0.311, -0.227, 0.227, 0.311, 0.395], GAUGES = [-0.075, 0.075];
const BEACON = 0.12;
const RAIL: V = [0, 0.93, 0.305];
const prism = (side: [number, number][], wide: number): [V[], [number, number][], number[]] => {
  const pts: V[] = [], tris: number[] = [], n = side.length, x = wide / 2;
  side.forEach(([z, y], i) => { const [z1, y1] = side[(i + 1) % n], o = pts.length; pts.push([-x, y, z], [x, y, z], [x, y1, z1], [-x, y1, z1]); tris.push(o, o + 1, o + 2, o, o + 2, o + 3); });
  for (const e of [-1, 1]) {
    const o = pts.length, flat = side.map(([z, y]) => new T.Vector2(z, y));
    side.forEach(([z, y]) => pts.push([e * x, y, z]));
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(flat, [])) { const q = flat, turn = (q[b].x - q[a].x) * (q[c].y - q[a].y) - (q[b].y - q[a].y) * (q[c].x - q[a].x) > 0; if (turn === e < 0) tris.push(o + a, o + b, o + c); else tris.push(o + a, o + c, o + b); }
  }
  return [pts, [], tris];
};

const knob = (s: Shape) => {
  s.coat(BLACK).sheet(range(36, 0, 1), [0, 0.3, 0.8, 1, 1.2], (u, v) => {
    const a = u * Math.PI * 2, r = v > 1 ? 0 : (v === 1 ? 0.0245 : 0.029) - (v < 1 && Math.round(u * 36) % 2 ? 0.0018 : 0);
    return [Math.sin(a) * r, Math.min(v, 1) * 0.026, Math.cos(a) * r];
  }, { ring: true });
  s.coat({ c: "#e8e2d2", rough: 0.5 }).box(0, 0.0264, -0.014, 0.0035, 0.0012, 0.02);
  s.box(0, 0.014, -0.0285, 0.0035, 0.022, 0.002);
};
const cap = (c: string, r: number, h: number, low: number) => (s: Shape) => s.coat({ c, rough: 0.34, grime: 0.55 }).turn([[r * 0.7, -0.01], [r * 0.7, low], [r * 0.92, low], [r, low + 0.004], [r, h - 0.006], [r * 0.93, h - 0.001], [r * 0.6, h + 0.0015], [0, h + 0.002]], [0, 0, 0], 32);
const needle = (l: number) => shape((s) => { s.coat({ c: "#a31d14", rough: 0.4 }).box(0, 0.0085, -l * 0.42, 0.0026, 0.0012, l * 1.1); s.coat(BLACK).turn([[0.0045, 0.006], [0.0045, 0.011], [0, 0.012]], [0, 0, 0], 12); });

export const buildDesk = (still: Fittings, live: Fittings, prints: Prints, root: T.Object3D, ride: Motion, person: Person, near: () => boolean) => {
  still.add("desk", root, shape((s) => cabinet(s, prints)));
  const top = new T.Group(), back = new T.Group();
  top.position.set(...TOP); top.rotation.x = TILT;
  back.position.set(0, 1.112, -0.2225); back.rotation.x = -0.21;
  const face = new T.Group();
  face.rotation.x = Math.PI / 2; face.position.z = 0.004;
  back.add(face);
  root.add(top, back);
  const part = (name: string, at: V, g: T.BufferGeometry, parent: T.Object3D = top) => { const o = live.add(name, parent, g, near); o.position.set(...at); return o; };
  const key = part("desk-key", [-0.345, 0, -0.062], shape((s) => {
    s.coat(STEEL).turn([[0.0155, 0.004], [0.0155, 0.0155], [0.013, 0.017], [0, 0.017]], [0, 0, 0], 20);
    s.coat({ c: "#b7a36a", metal: 0.95, rough: 0.3, grime: 0.4 }).box(0, 0.03, 0, 0.0024, 0.03, 0.009, 0.0004);
    s.box(0, 0.055, 0, 0.0026, 0.024, 0.027, 0.001);
    s.coat({ c: "#7d1f19", rough: 0.6 }).tube([[0.001, 0.063, 0.008], [0.012, 0.05, 0.02], [0.02, 0.022, 0.034], [0.022, 0.012, 0.05]], 0.0014, 5, 10);
    s.box(0.022, 0.0125, 0.066, 0.024, 0.003, 0.034, 0.001);
  }));
  const speed = part("desk-speed", [-0.165, 0.009, -0.07], shape(knob)), limit = part("desk-limit", [0.02, 0.009, -0.07], shape(knob));
  const gate = part("desk-gate", [0.19, 0, -0.062], shape((s) => { s.coat({ c: "#e6e2d4", kind: LAMP, rough: 0.3, grime: 0 }).turn([[0.017, 0], [0.0205, 0.012], [0.0205, 0.021], [0.018, 0.024], [0, 0.025]], [0, 0, 0], 24); }));
  const stop = part("desk-stop", [0.352, 0, -0.072], shape((s) => {
    s.coat(STEEL).turn([[0.016, 0], [0.016, 0.03]], [0, 0, 0], 16);
    cap("#b3130f", 0.034, 0.05, 0.026)(s);
    s.coat({ c: "#e8dfd2", rough: 0.6, grime: 0.6 });
    for (let i = 0; i < 3; i++) s.put(0, 0.0518, 0, (i * Math.PI * 2) / 3, () => { s.sheet(range(6, -0.5, 0.5), [0.0225, 0.0195], (a, r) => [Math.sin(a) * r, 0, Math.cos(a) * r]); s.mesh([[0.0135, 0, 0.0165], [0.0085, 0, 0.0195], [0.0135, 0, 0.0235]], [], [0, 1, 2]); });
  }));
  const start = new T.Group();
  start.name = "desk-start"; top.add(start);
  const palms = [-0.25, 0.25].map((x) => part("desk-palm", [x, 0, 0.122], shape(cap("#1f7a3c", 0.0335, 0.032, 0.012)), start));
  const lamps = LAMPS.map((x, i) => part("desk-lamp", [x, -0.004, -0.012], shape((s) => s.coat({ c: ["#f2ead2", "#3f8fd6", "#3f8fd6", "#35b457", "#35b457", "#d8301c"][i], kind: LAMP, rough: 0.25, grime: 0 }).turn([[0.0148, 0], [0.0148, 0.009], [0.011, 0.0145], [0.005, 0.0168], [0, 0.017]], [0, 0, 0], 20)), face));
  const turns = part("desk-turns", [GAUGES[0], 0, 0], needle(0.036), face), clock = part("desk-clock", [GAUGES[1], 0, 0], needle(0.036), face);

  const beacon = part("desk-beacon", [BEACON, 1.196, -0.255], shape((s) => s.coat({ c: "#e8741a", kind: LAMP, rough: 0.2, grime: 0 }).turn([[0.029, 0], [0.029, 0.022], [0.024, 0.036], [0.012, 0.044], [0, 0.046]], [0, 0, 0], 24)), root);
  const striker = part("desk-striker", [-0.17, 1.2, -0.255], shape((s) => { s.coat(STEEL).tube([[0, 0, 0], [0, 0.026, 0]], 0.0022, 6); s.ball(0, 0.028, 0, 0.0062, 10); }), root);

  const spare = new T.Vector3();
  const reach = (o: T.Object3D, side: 0 | 1, press = true) => person.reach(side, root.worldToLocal(o.getWorldPosition(spare)).clone(), press);
  const control = (id: string, kind: Control["kind"], object: T.Object3D, value: number, act: (c: Control, v: number) => void, rest?: number): Control => {
    const c: Control = { id: `orbit.${id}`, kind, object, min: 0, max: 1, value, live: true, set(v) { v = T.MathUtils.clamp(v, 0, 1); if (c.live) act(c, v); } };
    if (rest !== undefined) c.rest = rest;
    return c;
  };
  const push = { start: 0, gate: 0 };
  const list = {
    key: control("key", "switch", key, 1, (c, v) => { c.value = v > 0.5 ? 1 : 0; ride.power = c.value === 1; reach(key, 0); }),
    speed: control("speed", "dial", speed, 0.5, (c, v) => { c.value = ride.dial = v; reach(speed, 0, false); }),
    limit: control("limit", "dial", limit, 1, (c, v) => { c.value = ride.limit = v; reach(limit, 0, false); }),
    gate: control("gate", "button", gate, 0, (c, v) => { if (v > 0.5 && c.value < 0.5) { ride.gateGoal = ride.gateGoal > 0.5 ? 0 : 1; push.gate = 1; reach(gate, 1); } c.value = v; }, 0),
    stop: control("stop", "button", stop, 0, (c, v) => { c.value = v > 0.5 ? 1 : 0; ride.stop(c.value === 1); reach(stop, 1); }),
    start: control("start", "button", start, 0, (c, v) => { if (v > 0.5 && c.value < 0.5) { push.start = 1; reach(palms[0], 0); reach(palms[1], 1); if (!ride.manual) ride.asked = true; else ride.begin(); } c.value = v; }, 0),
  };
  const ease = (o: T.Object3D, to: number, dt: number, k: "x" | "y" | "z" = "y", pos = true) => { const q = pos ? o.position : o.rotation; q[k] += (to - q[k]) * Math.min(1, dt * 18); };
  let gauge = 0;
  const update = (dt: number, time: number) => {
    if (!near()) return;
    list.speed.value = ride.dial; list.limit.value = ride.limit; list.key.value = ride.power ? 1 : 0; list.stop.value = ride.stopped ? 1 : 0;
    list.gate.live = ride.power && ride.still;
    list.start.live = ride.manual ? ride.ready : ride.power && ride.still && !ride.stopped;
    list.limit.live = list.speed.live = ride.power;
    push.start = Math.max(0, push.start - dt * 2.4); push.gate = Math.max(0, push.gate - dt * 3);
    for (const p of palms) ease(p, push.start > 0.25 ? -0.009 : 0, dt);
    ease(gate, push.gate > 0.25 ? -0.006 : 0, dt);
    ease(stop, ride.stopped ? -0.013 : 0, dt); ease(stop, ride.stopped ? -0.5 : 0, dt, "y", false);
    ease(key, ride.power ? -0.9 : 0.9, dt, "y", false);
    ease(speed, 2.356 - 4.712 * ride.dial, dt, "y", false); ease(limit, 2.356 - 4.712 * ride.limit, dt, "y", false);
    gauge += (ride.speed * 9.549 - gauge) * Math.min(1, dt * 5);
    turns.rotation.y = 2.094 - 4.189 * Math.min(1, gauge / 18);
    clock.rotation.y = -Math.PI * 2 * Math.min(1, ride.phase === "run" ? ride.clock / (RUN * 1.6) : 0);
    const on = ride.power ? 1 : 0, blink = time % 0.9 < 0.45 ? 1 : 0;
    [1, ride.gate < 0.02 ? 1 : 0, ride.armsDown ? 1 : 0, ride.ready ? (ride.calm ? 1 : blink) : 0, ride.phase === "run" ? 1 : ride.phase === "settle" ? (ride.calm ? 1 : blink) : 0, ride.stopped ? 1 : 0].forEach((v, i) => live.glow(lamps[i], 0.05 + v * on));
    live.glow(beacon, ride.bell ? (ride.calm ? 1 : Math.max(0.05, Math.sin(time * 11)) * 1.6) : 0.04);
    striker.rotation.z = ride.bell && !ride.calm ? -0.2 - 0.32 * Math.abs(Math.sin(time * 26)) : 0;
    live.glow(gate, 0.12 + (ride.gate > 0.98 ? 0.6 : ride.gate > 0.02 ? 0.35 : 0.05) * on);
  };
  const hands = new T.Group();
  hands.name = "orbit.desk.hands"; hands.visible = false;
  root.add(hands);
  const spot: Spot = {
    id: "orbit.desk", kind: "stand", frame: root, eye: [0, 1.6 - LIFT, 0.8], yaw: 0, pitch: -0.42, swing: [1.5, 0.75], from: [0, -LIFT, 0.8], reach: 1.1, axis: "orbit.speed",
    keys: { " ": "orbit.start", x: "orbit.stop", g: "orbit.gate", k: "orbit.key" }, controls: Object.values(list), hands, free: () => true,
    enter: () => ride.hand(true), leave: () => ride.hand(false),
  };
  return { spot, update, rail: RAIL };
};
