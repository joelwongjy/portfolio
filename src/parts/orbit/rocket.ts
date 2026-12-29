import * as T from "three";

import type { Control, Spot } from "../../core/rides";
import { range } from "../moat/kit";
import { BRUSHED, type Fittings, HIDE, LAMP, PRINT, RUBBER, type Shape, shape, type V } from "./kit";
import { DOWN, LOW, type Motion } from "./motion";
import type { Prints } from "./print";

const MID = 0.62, OPEN = 0.977, BACK = -0.6, FRONT = 0.5, HALF = Math.PI;
const EYE: V = [0, 1.39, -0.14], PIVOT: V = [0, 0.33, 0.4], GRIP: V = [0, 1.0, 0.3];
const FACE = { y: 1.055, z: 0.4, tilt: 0.42 };
const around = (r: number, a: number, z: number): V => [Math.sin(a) * r, MID + Math.cos(a) * r, z];
const SKIN = { c: "#a39c8c", metal: 0.75, rough: 0.44, grime: 0.75 }, GOLD = { c: "#b08a45", metal: 0.65, rough: 0.4, grime: 0.6 }, DARK = { c: "#1a1a1c", rough: 0.55, grime: 0.4 }, STEEL = { c: "#c2c4c4", kind: BRUSHED, metal: 0.95, rough: 0.27, grime: 0.4 }, OXBLOOD = { c: "#6a1f1d", kind: HIDE, rough: 0.5, grime: 0.45, vary: 0.03 };

const cushion = (s: Shape, w: number, h: number, d: number, n = 1) => {
  const f = (x: number) => Math.sign(x) * (1 - (1 - Math.abs(x)) ** 2.2), us = range(18 * n, -1, 1), vs = range(12, -1, 1);
  s.sheet(us, vs, (u, v) => {
    const chan = n > 1 ? Math.abs(Math.sin(((u + 1) / 2) * n * HALF)) ** 0.45 : 1, edge = Math.min(1, ((1 - Math.abs(u)) * 7) ** 0.5) * Math.min(1, ((1 - Math.abs(v)) * 5) ** 0.5);
    return [(f(u) * 0.35 + u * 0.65) * w / 2, h * (0.35 + 0.65 * edge * (0.72 + 0.28 * chan)), (-v * d) / 2];
  }, { ao: (u, v) => (Math.min(1 - Math.abs(u), 1 - Math.abs(v)) < 0.03 ? 0.4 : 1) });
  s.box(0, h * 0.16, 0, w, h * 0.36, d);
  s.tube([[-w / 2, h * 0.37, d / 2], [w / 2, h * 0.37, d / 2]], 0.0055, 6);
  s.tube([[-w / 2, h * 0.37, -d / 2], [w / 2, h * 0.37, -d / 2]], 0.0055, 6);
};

const cockpit = (s: Shape, prints: Prints) => {
  const inner = range(22, OPEN, 2 * HALF - OPEN);
  s.coat(SKIN).sheet(inner, range(6, BACK, FRONT), (a, z) => around(0.386, a, z), { ao: (a) => 0.35 + 0.65 * Math.min(1, Math.abs(Math.abs(a - HALF) / (HALF - OPEN)) ** 1.5 + 0.1) });
  for (const z of [-0.36, -0.08, 0.2]) {
    s.coat({ ...SKIN, c: "#8f8877" });
    s.sheet(inner, [-0.022, -0.017, 0.017, 0.022], (a, d) => around(Math.abs(d) > 0.02 ? 0.386 : 0.374, a, z + d));
    s.coat({ ...SKIN, c: "#c4bda9", rough: 0.36 });
    for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const a = e * (OPEN + 0.1 + i * 0.1); for (const d of [-0.034, 0.034]) s.bead(...around(0.385, a, z + d), 0.0055, [-Math.sin(a), -Math.cos(a), 0]); }
  }
  for (const e of [-1, 1]) for (let z = BACK + 0.05; z < FRONT; z += 0.042) s.bead(...around(0.385, e * (OPEN + 0.055), z), 0.0045, [-Math.sin(e * OPEN), -Math.cos(OPEN), 0]);

  s.coat({ c: "#2c2a28", rough: 0.7, grime: 0.7 });
  s.sheet(range(28, 0, 2 * HALF), [FRONT, 0.62, 0.74, 0.84], (a, z) => around(0.386 - Math.max(0, z - FRONT) * 0.3, a, z), { ring: true, ao: (_, z) => 0.62 - (z - FRONT) * 0.7 });
  s.sheet(range(20, 0, 2 * HALF), [0, 0.3], (a, r) => [Math.sin(a) * -r, MID + Math.cos(a) * r, 0.83], { ao: () => 0.25 });
  s.coat(SKIN).sheet(range(24, 0, 2 * HALF), [0, 0.388], (a, r) => [Math.sin(a) * r, MID + Math.cos(a) * r, BACK + 0.01], { ao: () => 0.5 });

  s.coat({ c: "#3a3835", kind: RUBBER, rough: 0.9, grime: 1 }).box(0, 0.262, 0.15, 0.37, 0.016, 1.16);
  for (let i = 0; i < 13; i++) s.box(-0.156 + i * 0.026, 0.272, 0.15, 0.009, 0.007, 1.14);
  s.coat(STEEL);
  for (const e of [-1, 1]) { s.box(e * 0.19, 0.272, 0.15, 0.022, 0.012, 1.16, 0.002); for (let i = 0; i < 7; i++) s.screw([e * 0.19, 0.278, -0.36 + i * 0.16], 0.005); }
  s.put(0, 0.35, 0.74, 0, () => { s.coat(STEEL).box(0, 0, 0, 0.42, 0.012, 0.16, 0.002); s.coat({ c: "#1b1a19", kind: RUBBER, rough: 0.95 }); for (let i = 0; i < 6; i++) s.box(0, 0.008, -0.062 + i * 0.025, 0.38, 0.006, 0.01); }, -0.9);

  s.coat({ c: "#34302b", metal: 0.4, rough: 0.6, grime: 0.7 }).box(0, 0.42, -0.27, 0.5, 0.3, 0.6, 0.01);
  s.coat(STEEL).box(0, 0.56, 0.04, 0.5, 0.03, 0.02, 0.003);
  s.coat(OXBLOOD);
  s.put(0, 0.565, -0.12, 0, () => cushion(s, 0.6, 0.105, 0.36), -0.05);
  s.put(0, 0.565, -0.42, 0, () => cushion(s, 0.6, 0.105, 0.22), 0);
  s.put(0, 0.66, -0.5, 0, () => cushion(s, 0.6, 0.11, 0.46, 5), 1.36);
  s.coat({ c: "#8c3a34", rough: 0.7, vary: 0 });
  for (const e of [-1, 1]) for (let i = 0; i < 24; i++) s.box(e * 0.268, 0.6645, -0.28 + i * 0.0135, 0.0022, 0.0022, 0.0085);

  const edge: V[] = [], lip = 0.402, bend = 0.09;
  const side = (e: number, zs: number[]) => zs.forEach((z) => edge.push(around(lip, e * OPEN, z)));
  const hoop = (z: number, e: number, d: number) => range(12, -1, 1).forEach((u) => edge.push(around(lip, e * u * (OPEN - bend / lip), z + d)));
  side(-1, range(14, BACK + bend, FRONT - bend)); edge.push(around(lip, -OPEN + 0.066, FRONT - 0.026)); hoop(FRONT, 1, 0);
  edge.push(around(lip, OPEN - 0.066, FRONT - 0.026)); side(1, range(14, FRONT - bend, BACK + bend)); edge.push(around(lip, OPEN - 0.066, BACK + 0.026)); hoop(BACK, -1, 0); edge.push(around(lip, -OPEN + 0.066, BACK + 0.026));
  const out = (i: number): V => { const a = Math.atan2(edge[i][0], edge[i][1] - MID); return [Math.sin(a), Math.cos(a), 0]; };
  s.coat({ ...OXBLOOD, c: "#2a1a17", rough: 0.55 }).loop(edge, (_, a) => [Math.cos(a) * 0.024, 0.008 + Math.sin(a) * 0.019], 12, out);
  s.coat(GOLD).loop(edge.map(([x, y, z]): V => { const a = Math.atan2(x, y - MID), f = Math.min(1, Math.abs(a) / OPEN), k = (z - (BACK + FRONT) / 2) / 0.55; return [x + Math.cos(a) * 0.024 * Math.sign(x) * f ** 6, y - Math.sin(Math.abs(a)) * 0.024 * f ** 6, z + 0.024 * Math.sign(k) * Math.min(1, Math.abs(k)) ** 9]; }), (_, a) => [Math.cos(a) * 0.005, 0.004 + Math.sin(a) * 0.005], 6, out);
  s.coat({ c: "#a08a62", rough: 0.8, vary: 0 });
  const a0 = new T.Vector3(), b0 = new T.Vector3();
  edge.forEach((p, i) => {
    a0.set(...p); b0.set(...edge[(i + 1) % edge.length]);
    const n = Math.max(1, Math.round(a0.distanceTo(b0) / 0.017)), u = out(i), d = b0.clone().sub(a0).normalize(), in_ = new T.Vector3(...u).cross(d);
    for (let k = 0; k < n; k++) { const c = a0.clone().lerp(b0, (k + 0.5) / n).addScaledVector(new T.Vector3(...u), 0.0253).addScaledVector(in_, -0.009); s.bar([c.x - d.x * 0.005, c.y - d.y * 0.005, c.z - d.z * 0.005], [c.x + d.x * 0.005, c.y + d.y * 0.005, c.z + d.z * 0.005], 0.0022, 0.0022); }
  });

  const hood = (u: number, z: number) => { const x = u * 0.25, base = MID + Math.sqrt(0.43 ** 2 - x * x), k = Math.max(0, 1 - u ** 4), t = (z - FACE.z) / 0.42; return base + k * (z < 0.43 ? 0.105 : 0.105 * (1 - T.MathUtils.smoothstep(t, 0.02, 1))); };
  s.coat({ c: "#17545a", metal: 0.35, rough: 0.28, grime: 0.55 }).sheet(range(22, 1, -1), [0.385, 0.43, 0.49, 0.56, 0.64, 0.73, 0.82], (u, z) => [u * 0.25, hood(u, z) + (z > 0.8 ? -0.012 : 0), z]);
  s.coat(GOLD).tube(range(22, -1, 1).map((u): V => [u * 0.25, hood(u, 0.39) + 0.002, 0.385]), 0.0075, 8, 44);
  s.put(0, FACE.y, FACE.z, Math.PI, () => {
    const under = 0.13;
    s.coat({ c: "#28292b", rough: 0.52, metal: 0.3, grime: 0.6 }).sheet(range(22, -1, 1), [0, 0.5, 1], (u, v) => { const x = u * 0.245, top = (hood(u, 0.385) - FACE.y) / Math.cos(FACE.tilt) - 0.002, low = -under + 0.03 * u * u; return [x, low + (top - low) * v, 0]; });
    s.coat(GOLD);
    for (const [x, r] of [[0, 0.056], [0.138, 0.036]]) s.put(x, 0.012, 0, 0, () => s.turn([[r, 0], [r, 0.012], [r * 0.95, 0.016], [r * 0.87, 0.016], [r * 0.86, 0.003]], [0, 0, 0], 40), Math.PI / 2);
    s.coat({ c: "#e9e3d0", kind: PRINT, rough: 0.6, grime: 0.35, vary: 0 });
    s.put(0, 0.012, 0.003, 0, () => s.disc(prints.at.height, 0.0485, 0.001, 36), Math.PI / 2);
    s.put(0.138, 0.012, 0.003, 0, () => s.disc(prints.at.turns, 0.031, 0.001, 32), Math.PI / 2);
    s.print(prints.at.lever, [0, -0.079, 0.0022], 0.125, 0.035);
    s.print(prints.at.up, [-0.145, 0.052, 0.0022], 0.044, 0.0176); s.print(prints.at.down, [-0.145, -0.036, 0.0022], 0.044, 0.0176);
    s.coat(DARK);
    for (const y of [0.028, -0.012]) s.put(-0.145, y, 0, 0, () => s.turn([[0.0145, 0], [0.0145, 0.005], [0.0115, 0.007], [0.0105, 0.002]], [0, 0, 0], 18), Math.PI / 2);
    s.coat(STEEL);
    for (const [x, y] of [[-0.2, 0.035], [0.2, 0.035], [-0.195, -0.075], [0.195, -0.075], [-0.08, 0.085], [0.08, 0.085]]) s.put(x, y, 0, 0, () => s.screw([0, 0, 0], 0.0055), Math.PI / 2);
  }, FACE.tilt);

  s.coat({ c: "#2b2927", metal: 0.4, rough: 0.55, grime: 0.6 }).box(0, 0.3, PIVOT[2], 0.13, 0.075, 0.2, 0.008);
  s.coat(STEEL).box(0, 0.339, PIVOT[2], 0.12, 0.005, 0.19, 0.001);
  for (const x of [-0.05, 0.05]) for (const z of [-0.085, 0.085]) s.screw([x, 0.3415, PIVOT[2] + z], 0.005);
  s.coat(STEEL);
  for (const e of [-1, 1]) {
    s.tube([around(0.375, e * 1.25, -0.28), around(0.335, e * 1.25, -0.25), around(0.335, e * 1.25, 0), around(0.335, e * 1.25, 0.25), around(0.375, e * 1.25, 0.28)], 0.0095, 10, 24);
    for (const z of [-0.28, 0.28]) s.put(...around(0.384, e * 1.25, z), 0, () => s.turn([[0.022, 0], [0.022, 0.004], [0.012, 0.007], [0.0095, 0.007]], [0, 0, 0], 16), 0, e * (HALF - 1.25));
  }
  s.coat(GOLD);
  for (const z of [0.565, 0.7]) for (let i = -9; i < 10; i++) if (Math.abs(i) > 5 || z > 0.6) { const a = i * 0.16; s.bead(...around(0.4225, a, z), 0.007, [Math.sin(a), Math.cos(a), 0]); }
  for (const z of [-0.51, -0.59]) for (let i = -9; i < 10; i++) { const a = i * 0.16; s.bead(...around(0.4255, a, z), 0.007, [Math.sin(a), Math.cos(a), 0]); }
  for (const e of [-1, 1]) {
    s.coat(STEEL).box(e * 0.475, 0.36, -0.02, 0.13, 0.014, 0.34, 0.003);
    s.coat({ c: "#1b1a19", kind: RUBBER, rough: 0.95, grime: 0.8 });
    for (let i = 0; i < 5; i++) s.box(e * (0.43 + i * 0.022), 0.369, -0.02, 0.01, 0.006, 0.31);
    s.coat(DARK); for (const z of [-0.14, 0.1]) s.bar([e * 0.36, 0.33, z], [e * 0.52, 0.352, z], 0.02, 0.02);
  }
  const rim = range(14, -1, 1).map((u): V => [u * 0.215, 1.235 - 0.1 * u * u * u * u - 0.03 * u * u, 0.47 + 0.02 * (1 - u * u)]);
  s.coat(GOLD).tube([[-0.226, hood(-0.9, 0.52), 0.53], ...rim, [0.226, hood(0.9, 0.52), 0.53]], 0.0065, 8, 48);
};

const stick = (s: Shape) => {
  const [dy, dz] = [GRIP[1] - PIVOT[1], GRIP[2] - PIVOT[2]];
  s.coat({ c: "#1b1a19", kind: RUBBER, rough: 0.9, grime: 0.5 });
  s.turn(range(18, 0, 1).map((t): [number, number] => [0.046 * (1 - t * 0.62) + (Math.round(t * 18) % 2 ? 0.006 : 0), t * 0.11]), [0, 0, 0], 18);
  s.coat(STEEL).tube([[0, 0.02, 0], [0, dy * 0.45, 0.012], [0, dy * 0.8, dz * 0.62], [0, dy, dz]], 0.0125, 14, 20);
  s.coat(GOLD).put(0, dy, dz, 0, () => s.turn([[0.021, -0.022], [0.024, -0.018], [0.024, 0.018], [0.021, 0.022]], [0, 0, 0], 18), 0, Math.PI / 2);
  s.ball(0, dy, dz, 0.0235);
  s.coat(STEEL).tube([[-0.17, dy, dz], [0.17, dy, dz]], 0.011, 12);
  s.coat({ c: "#171618", kind: RUBBER, rough: 0.85, grime: 0.5 });
  for (const e of [-1, 1]) s.put(e * 0.112, dy, dz, 0, () => s.turn([[0.012, -0.062], [0.021, -0.062], [0.0215, -0.056], [0.0175, -0.052], ...range(20, -0.048, 0.046).map((y, i): [number, number] => [0.0172 + (i % 2 ? 0.0009 : 0), y]), [0.0205, 0.05], [0.0205, 0.058], [0.012, 0.06]], [0, 0, 0], 20), 0, e * -Math.PI / 2);
};

export const glazing = () => {
  const g = new T.PlaneGeometry(2, 1, 16, 3), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i) + 0.5, x = u * 0.215, top = 1.235 - 0.1 * u ** 4 - 0.03 * u * u, low = MID + Math.sqrt(0.43 ** 2 - x * x) + 0.095 * (1 - u ** 4);
    p.setXYZ(i, x, low + (top - low) * v, 0.53 - (0.06 - 0.02 * (1 - u * u)) * v);
  }
  g.computeVertexNormals();
  return g;
};

const needle = (l: number) => shape((s) => { s.coat({ c: "#a31d14", rough: 0.4 }).box(0, 0.006, -l * 0.42, 0.0026, 0.0012, l * 1.1); s.coat(DARK).turn([[0.0042, 0.003], [0.0042, 0.008], [0, 0.009]], [0, 0, 0], 12); });

export const buildRocket = (live: Fittings, prints: Prints, car: T.Object3D, ride: Motion, near: () => boolean) => {
  live.add("rocket-cockpit", car, shape((s) => cockpit(s, prints)), near);
  const pivot = live.add("rocket-lever", car, shape(stick), near);
  pivot.position.set(...PIVOT);
  const face = new T.Group(), flat = new T.Group();
  face.position.set(0, FACE.y, FACE.z); face.rotation.set(FACE.tilt, Math.PI, 0, "YXZ");
  flat.rotation.x = Math.PI / 2;
  face.add(flat); car.add(face);
  const put = (name: string, x: number, y: number, g: T.BufferGeometry) => { const o = live.add(name, flat, g, near); o.position.set(x, 0, -y); return o; };
  const high = put("rocket-height", 0, 0.012, needle(0.041)), quick = put("rocket-turns", 0.138, 0.012, needle(0.026));
  const lamps = ["#3f8fd6", "#e0a020"].map((c, i) => put("rocket-lamp", -0.145, [0.028, -0.012][i], shape((s) => s.coat({ c, kind: LAMP, rough: 0.25, grime: 0 }).turn([[0.0104, 0], [0.0104, 0.006], [0.006, 0.0105], [0, 0.0115]], [0, 0, 0], 18))));
  const rest = PIVOT[2] - GRIP[2];
  const lever: Control = {
    id: "orbit.lever", kind: "lever", object: pivot, grip: new T.Object3D(), min: -1, max: 1, rest: 0, value: 0, live: true,
    set(v) {
      lever.value = ride.lever = T.MathUtils.clamp(v, -1, 1);
      if (v > 0.5 && ride.phase === "load" && ride.seated) ride.asked = true;
    },
  };
  lever.grip!.position.set(0, GRIP[1] - PIVOT[1], -rest);
  pivot.add(lever.grip!);
  const hands = new T.Group();
  hands.name = "orbit.rocket.hands"; hands.visible = false;
  car.add(hands);
  const spot: Spot = {
    id: "orbit.rocket", chase: { up: 0.5, far: 6.4, low: -0.06, clear: () => true }, kind: "seat", frame: car, eye: EYE, yaw: Math.PI, pitch: -0.25, swing: [2.2, 0.9], from: [1.0, 0.0, 0], reach: 1.3, axis: "orbit.lever", controls: [lever], hands,
    free: () => ride.still && ride.lift[2] === DOWN, enter: () => ride.board(true), leave: () => { lever.value = 0; ride.board(false); },
  };
  let gauge = 0, tall = 0;
  const update = (dt: number, level: number) => {
    pivot.rotation.x += (-lever.value * 0.2 - pivot.rotation.x) * Math.min(1, dt * 11);
    gauge += (ride.speed * 9.549 - gauge) * Math.min(1, dt * 5);
    tall += (level - tall) * Math.min(1, dt * 5);
    high.rotation.y = 2.269 - 4.538 * T.MathUtils.clamp(tall / 7, 0, 1);
    quick.rotation.y = 2.094 - 4.189 * Math.min(1, gauge / 18);
    const up = ride.lift[2] > LOW - 0.25;
    live.glow(lamps[0], up ? 1 : 0.05); live.glow(lamps[1], up ? 0.05 : 1);
  };
  return { spot, update, lever: pivot, grip: [GRIP[1] - PIVOT[1], -rest] as [number, number] };
};
