import * as T from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

import type { Rides, V3 } from "../../core/rides";
import type { Build, Ctx, Part, Solid } from "../../core/types";
import type { Party } from "../havoc/riders";
import { arm, bare, COATS, craft } from "./craft";
import { buildDesk, LIFT } from "./desk";
import { Fittings, shape } from "./kit";
import { ARMS, HUB, LONG, MINE, Motion, PIVOT } from "./motion";
import { CUPS, cups, mast, SOCK, sock, VANE, vane } from "./mast";
import { close, paint } from "./paint";
import { crest, inner, outer, standards, works } from "./orrery";
import data from "./parts.json";
import { Person } from "./person";
import { prints } from "./print";
import { DECK, DESK, floor, floors, gateAt, gateposts, gone, HINGE, kept, leaf, lot, skirt, tall, TURN, within } from "./ring";
import { buildRocket, glazing } from "./rocket";
import { solids } from "./solids";
import { carve } from "../stations/carve";

const RIDE = new T.Vector3(61.3, 0, -172.6), STAGE = new T.Vector3(164.6, 0, -172);
const RAIL = 1.5, TAU = Math.PI * 2;
const MADE: Record<string, (fine: boolean) => T.BufferGeometry> = { frame: mast, vane, cups, sock, props: standards, base: works, lower: inner, mid: outer, top: crest, arm, hull: (fine) => bare(MINE % COATS, fine), ...Object.fromEntries([0, 1, 2].map((c) => [`craft${c}`, (fine: boolean) => craft(c, fine)])) };
const FLEET = [0, 1, 2].map((c): [string, number] => [`craft${c}`, ARMS / COATS - (c === MINE % COATS ? 1 : 0)]);
const place = (x: number, y: number, z: number) => new T.Matrix4().makeTranslation(x, y, z);
const turnX = (a: number) => new T.Matrix4().makeRotationX(a), turnY = (a: number) => new T.Matrix4().makeRotationY(a), turnZ = (a: number) => new T.Matrix4().makeRotationZ(a);
const chain = (...m: T.Matrix4[]) => m.reduce((a, b) => a.multiply(b), new T.Matrix4());

const unpack = async (ctx: Ctx) => {
  await MeshoptDecoder.ready;
  const raw = new Uint8Array(await ctx.bin("orbit/parts.bin")), made = new Map<string, T.BufferGeometry>();
  for (const { name, v, i, at, lo, sp } of data.meshes) {
    await ctx.rest();
    const bytes = new Uint8Array(v * 12), index = new Uint8Array(i * 4), view = new DataView(bytes.buffer);
    MeshoptDecoder.decodeVertexBuffer(bytes, v, 12, raw.subarray(at[0], at[0] + at[1]));
    MeshoptDecoder.decodeIndexBuffer(index, i, 4, raw.subarray(at[2], at[2] + at[3]));
    const position = new Float32Array(v * 3), normal = new Int8Array(v * 4), tone = new Uint8Array(v * 4), finish = new Uint8Array(v * 4);
    for (let k = 0; k < v; k++) {
      const o = k * 12, c = data.palette[bytes[o + 9]];
      for (let a = 0; a < 3; a++) {
        position[k * 3 + a] = lo[a] + view.getUint16(o + a * 2, true) * sp;
        normal[k * 4 + a] = view.getInt8(o + 6 + a) * 4;
        tone[k * 4 + a] = Math.sqrt(c[a]) * 255;
      }
      tone[k * 4 + 3] = bytes[o + 10] * 15;
      finish[k * 4] = c[3] * 255;
      finish[k * 4 + 1] = c[4] * 255;
      finish[k * 4 + 2] = bytes[o + 11] * 17;
    }
    const g = new T.BufferGeometry(), all = new Uint32Array(index.buffer), of = (k: number) => bytes[k * 12 + 9];
    const pick = (fn: (c: number, x: number, y: number, z: number) => boolean) => {
      const out: number[] = [];
      for (let k = 0; k < all.length; k += 3) {
        const [a, b, c] = [all[k], all[k + 1], all[k + 2]], mean = (o: number) => (position[a * 3 + o] + position[b * 3 + o] + position[c * 3 + o]) / 3;
        if (fn(of(a), mean(0), mean(1), mean(2))) out.push(a, b, c);
      }
      return new Uint32Array(out);
    };
    if (name.startsWith("ground")) for (let k = 0; k < v; k++) { if (of(k) === 25) tone[k * 4 + 3] = 215; if (of(k) === 23) tone[k * 4 + 3] = Math.max(150, tone[k * 4 + 3]); }
    if (name.startsWith("stage")) for (let k = 0; k < v; k++) {
      const [x, y, z] = position.subarray(k * 3);
      if (![28, 37, 38].includes(of(k)) || x > -9.3 || y < 4.9 || z < -1.5 || z > 1) continue;
      position[k * 3] = x > -10.55 ? -9.3 + (x + 9.3) * 1.136 : -10.72 + (x + 10.55) * 0.815;
      position[k * 3 + 2] = (z + 0.26) * 0.9 - 0.14;
    }
    g.setAttribute("position", new T.BufferAttribute(position, 3));
    g.setAttribute("normal", new T.BufferAttribute(normal, 4, true));
    g.setAttribute("tone", new T.BufferAttribute(tone, 4, true));
    g.setAttribute("finish", new T.BufferAttribute(finish, 4, true));
    g.setIndex(new T.BufferAttribute(name.startsWith("ground") ? pick((c, x, y, z) => kept(name, c, x, y, z)) : all, 1));
    made.set(name, g);
  }
  for (const n of ["stage0", "stage1"]) made.set(n, carve(made.get(n)!));
  return made;
};

type Slot = { id: number; fine: number; coarse: number };

class Batch {
  mesh: T.BatchedMesh;
  slots = new Map<string, Slot[]>();
  coarse = false;
  constructor(stock: Map<string, T.BufferGeometry>, list: [string, number][], levels: number[], material: T.Material, name: string) {
    const used = list.flatMap(([n]) => levels.map((l) => stock.get(n + l)!));
    const sum = (f: (g: T.BufferGeometry) => number) => used.reduce((a, g) => a + f(g), 0);
    this.mesh = new T.BatchedMesh(list.reduce((a, [, n]) => a + n, 0), sum((g) => g.attributes.position.count), sum((g) => g.index!.count), material);
    this.mesh.name = name;
    this.mesh.frustumCulled = false;
    this.mesh.sortObjects = false;
    for (const [n, count] of list) {
      const ids = levels.map((l) => this.mesh.addGeometry(stock.get(n + l)!));
      this.slots.set(n, Array.from({ length: count }, () => ({ id: this.mesh.addInstance(ids[0]), fine: ids[0], coarse: ids[ids.length - 1] })));
    }
  }
  set(name: string, i: number, m: T.Matrix4) { this.mesh.setMatrixAt(this.slots.get(name)![i].id, m); }
  detail(coarse: boolean, names = [...this.slots.keys()]) {
    for (const n of names) for (const s of this.slots.get(n)!) {
      const want = coarse ? s.coarse : s.fine;
      if (this.mesh.getGeometryIdAt(s.id) !== want) this.mesh.setGeometryIdAt(s.id, want);
    }
  }
}

const RIDERS: [number, string][] = [[0, "ridersA"], [1, "ridersB"], [3, "ridersA"], [4, "ridersB"], [6, "ridersB"], [7, "ridersA"], [9, "ridersA"], [10, "ridersB"]];
const nose = new T.Object3D(), cars = Array.from({ length: ARMS }, () => new T.Matrix4()), away1 = new T.Matrix4().makeScale(0, 0, 0);
let real = false;     // whether the visitors in the rockets are real ones just now

const poseRide = (b: Batch, ride: Motion) => {
  const at = place(RIDE.x, 0, RIDE.z), t = ride.planets;
  b.set("base", 0, chain(at, turnY(ride.spin)));
  b.set("lower", 0, chain(at, turnY(HOME[0] - t * 0.035)));
  b.set("mid", 0, chain(at, turnY(HOME[1] + t * 0.05)));
  b.set("top", 0, chain(at, turnY(HOME[2] - t * 0.028)));
  const seats: Record<string, number> = { ridersA: 0, ridersB: 0 };
  for (let i = 0; i < ARMS; i++) {
    const lift = ride.lift[i], turn = chain(at, turnY(ride.spin + ((i + 0.5) * TAU) / ARMS));
    b.set("arm", i, chain(turn, place(0, PIVOT, HUB), turnY(-Math.PI / 2), turnZ(lift), new T.Matrix4().makeScale(LONG / 4.9, 1, 1)));
    const car = chain(turn, place(0, PIVOT + LONG * Math.sin(lift), HUB + LONG * Math.cos(lift)), turnX(ride.fling * (-0.42 + 0.05 * Math.sin(ride.clock * 9 + i * 1.7))), turnY(-Math.PI / 2), turnX(-ride.rise[i] * 0.4));
    cars[i].copy(car);
    if (i === MINE) { b.set("hull", 0, car); nose.matrix.copy(car); } else b.set(`craft${i % COATS}`, Math.floor(i / COATS) - (i > MINE && i % COATS === MINE % COATS ? 1 : 0), car);
    const who = b.slots.has("ridersA") ? RIDERS.find(([n]) => n === i) : undefined;
    if (who) b.set(who[1], seats[who[1]]++, real ? away1 : car);
  }
};
const HOME = [0, 0, 0];

// the wind goes round slowly and never quite settles; the cups keep turning, faster in a gust
const poseStage = (b: Batch, t: number) => {
  const at = place(STAGE.x, 0, STAGE.z), wind = 0.7 + 0.55 * Math.sin(t * 0.07) + 0.17 * Math.sin(t * 0.43) + 0.05 * Math.sin(t * 1.37), late = 0.7 + 0.55 * Math.sin(t * 0.07 - 0.05) + 0.15 * Math.sin(t * 0.43 - 0.35);
  b.set("vane", 0, chain(at, place(...VANE), turnY(wind)));
  b.set("sock", 0, chain(at, place(...SOCK), turnY(late), turnX(0.05 * Math.sin(t * 2.1) + 0.03 * Math.sin(t * 3.7))));
  CUPS.forEach(([p, k], i) => b.set("cups", i, chain(at, place(...p), turnY(-(t * 2.3 + 1.4 * Math.sin(t * 0.43)) * (i ? 1.45 : 1)), new T.Matrix4().makeScale(k, k, k))));
};

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group();
  await ctx.rest();
  group.name = "orbit"; near.name = "near"; far.name = "far";
  group.add(near, far);
  await ctx.rest();
  const stock = await unpack(ctx);
  await ctx.rest();
  const coat = paint(ctx);
  await ctx.rest();
  for (const fine of [true, false]) for (const [name, make] of Object.entries(MADE)) { stock.set(name + (fine ? 0 : 1), make(fine)); await ctx.rest(); }
  const [a, b] = [RIDERS.filter(([, n]) => n === "ridersA").length, RIDERS.filter(([, n]) => n === "ridersB").length];
  await ctx.rest();
  const runs = { panel: data.panels.filter(([x, z]) => !gone(x, z)), post: data.posts }, fence = Object.entries(runs).map(([n, l]): [string, number] => [n, l.length]);
  await ctx.rest();
  const still = new Batch(stock, [["ground", 1], ["props", 1], ...fence, ["stage", 1], ["frame", 1]], [0, 1], coat, "orbit-still");
  await ctx.rest();
  const ride = new Batch(stock, [["base", 1], ["lower", 1], ["mid", 1], ["top", 1], ["arm", ARMS], ...FLEET, ["hull", 1], ["ridersA", a], ["ridersB", b], ["vane", 1], ["sock", 1], ["cups", CUPS.length]], [0, 1], coat, "orbit-moving");
  await ctx.rest();
  const away = new Batch(stock, [["ground", 1], ["props", 1], ...fence, ["base", 1], ["lower", 1], ["mid", 1], ["top", 1], ["arm", ARMS], ...FLEET, ["hull", 1]], [1], coat, "orbit-far");
  await ctx.rest();
  for (const m of [still, ride]) m.mesh.castShadow = m.mesh.receiveShadow = true;
  away.mesh.receiveShadow = true;
  ride.mesh.userData.moves = true;
  const ridePlace = place(RIDE.x, 0, RIDE.z), stagePlace = place(STAGE.x, 0, STAGE.z);
  await ctx.rest();
  for (const m of [still, away]) for (const n of ["ground", "props"]) m.set(n, 0, ridePlace);
  await ctx.rest();
  for (const [name, list] of Object.entries(runs)) list.forEach(([x, z, turn, long, high], i) => {
    const rise = high && tall(x, z) ? 0.52 : 1, m = chain(ridePlace, place(x, RAIL * (1 - rise), z), turnY(turn), new T.Matrix4().makeScale(long, rise, 1));
    for (const b of [still, away]) if (b.slots.has(name)) b.set(name, i, m);
  });
  await ctx.rest();
  for (const n of ["stage", "frame"]) still.set(n, 0, stagePlace);
  await ctx.rest();
  near.add(still.mesh, ride.mesh);
  await ctx.rest();
  far.add(away.mesh);
  await ctx.rest();
  for (const m of [still, ride]) {
    const shadow = m.mesh.onBeforeShadow.bind(m.mesh), draw = m.mesh.onBeforeRender.bind(m.mesh);
    await ctx.rest();
    m.mesh.onBeforeShadow = (...q) => { m.detail(true); shadow(...q); };
    m.mesh.onBeforeRender = (...q) => { sort(m); draw(...q); };
  }
  await ctx.rest();
  const RIDING = ["ground", "props", "panel", "post", "base", "lower", "mid", "top", "arm", ...FLEET.map(([n]) => n), "hull", "ridersA", "ridersB"];
  const sort = (m: Batch) => {
    const p = ctx.camera.position, names = [...m.slots.keys()], reach = ctx.low ? 24 : 46;
    m.detail(p.distanceTo(RIDE) > reach, names.filter((n) => RIDING.includes(n)));
    m.detail(p.distanceTo(STAGE) > reach + 6, names.filter((n) => !RIDING.includes(n)));
  };
  const ground = (x: number, z: number) => (ctx.parts.avenue as (Part & { height?: (x: number, z: number) => number }) | undefined)?.height?.(x, z) ?? 0;
  const motion = new Motion(ctx.calm), print = await prints(), kit = close(ctx, print.map), low = 0;
  await ctx.rest();
  const fixed = new Fittings(), live = new Fittings(), root = new T.Group(), stand = new T.Group(), person = new Person(), eye = ctx.camera.position;
  await ctx.rest();
  nose.matrixAutoUpdate = false;
  root.position.copy(RIDE);
  await ctx.rest();
  stand.position.set(Math.sin(DESK) * 7.42, DECK + LIFT, Math.cos(DESK) * 7.42);
  await ctx.rest();
  stand.rotation.y = DESK;
  root.add(stand);
  await ctx.rest();
  group.add(root, nose);
  await ctx.rest();
  const base = shape((s) => { floor(s, print, low); skirt(s); });
  await ctx.rest();
  fixed.add("ring", root, base);
  await ctx.rest();
  fixed.add("gateposts", root, shape((s) => gateposts(s, print, low)));
  await ctx.rest();
  const inShip = () => eye.distanceToSquared(RIDE) < 26 ** 2, atDesk = () => eye.distanceToSquared(RIDE) < 22 ** 2;
  const gate = live.add("gate", root, shape((s) => leaf(s, print)));
  await ctx.rest();
  gate.position.set(HINGE[0], 0, HINGE[1]);
  await ctx.rest();
  const desk = buildDesk(fixed, live, print, stand, motion, person, atDesk), rocket = buildRocket(live, print, nose, motion, inShip);
  await ctx.rest();
  const glass = new T.Mesh(glazing(), new T.MeshStandardMaterial({ color: "#8fa9b0", transparent: true, opacity: 0.2, roughness: 0.07, metalness: 0, side: T.DoubleSide, depthWrite: false }));
  await ctx.rest();
  glass.name = "orbit-glass";
  nose.add(glass);
  await ctx.rest();
  near.add(fixed.bake("orbit-fittings", kit), live.bake("orbit-working", kit));
  await ctx.rest();
  live.mesh.userData.moves = true;
  const wide = new T.Mesh(base, kit);
  await ctx.rest();
  wide.name = "orbit-ring-far";
  wide.position.copy(RIDE);
  await ctx.rest();
  far.add(wide);
  await ctx.rest();
  const START = 6;
  let clock = START;
  if (!ctx.calm) motion.jump(46);
  await ctx.rest();
  const pose = () => {
    gate.rotation.y = TURN + 2 * T.MathUtils.smoothstep(motion.gate, 0, 1);
    if (near.visible) { poseRide(ride, motion); nose.updateMatrixWorld(true); }
    if (far.visible) poseRide(away, motion);
  };
  const spots = [rocket.spot, desk.spot], seen = new T.Vector3(), turned = new T.Matrix4(), rests = [new T.Matrix4(), new T.Matrix4()];
  await ctx.rest();
  const taken = () => spots.find((s) => s.hands!.visible || eye.distanceToSquared(seen.set(...s.eye).applyMatrix4(s.frame!.matrixWorld)) < 0.02);
  const people = (dt: number) => {
    const spot = taken(), seat = spot === rocket.spot;
    person.group.visible = Boolean(spot);
    if (!spot) return;
    person.sit(spot.frame!, spot.eye as V3, seat, seat);
    if (seat) {
      rocket.lever.updateMatrix();
      rests.forEach((m, i) => m.copy(rocket.lever.matrix).multiply(turned.makeTranslation(i ? -0.112 : 0.112, ...rocket.grip)).multiply(turnY(Math.PI)));
    } else rests.forEach((m, i) => m.makeTranslation(i ? 0.2 : -0.2, desk.rail[1], desk.rail[2]));
    person.turn(ctx.camera);
    person.update(dt, rests, ctx.calm ? 0 : Math.sin(ctx.time * 1.55) * 0.002);
  };
  const tick = (dt: number) => {
    pose();
    rocket.update(dt, PIVOT + LONG * Math.sin(motion.lift[MINE]));
    desk.update(dt, ctx.time);
    people(dt);
    glass.visible = near.visible && inShip();
    if (near.visible) live.follow();
  };
  tick(0); await ctx.rest(); poseStage(ride, clock);
  await ctx.rest();
  for (const b of [away]) poseRide(b, motion);
  await ctx.rest();
  const gate0 = () => [gateAt(ground, () => motion.open, () => motion.push())];
  const rides: Rides = { spots, floors: floors(ground, () => motion.open), lots: [lot(ground)], gates: gate0() };
  await ctx.rest();
  const flown = Array.from({ length: ARMS }, (_, i) => i).filter((i) => i !== MINE).slice(0, 10);
  const party: Party = { id: "rockets", x: RIDE.x, z: RIDE.z, n: flown.length, limit: 1.12, high: () => motion.speed, still: () => motion.still, free: () => true, seat: (i, m) => { m.copy(cars[flown[i]]); }, real: (on) => { real = on; },
    rider: { hip: [0, 0.62, -0.18], feet: [[0.1, 0.18, 0.28], [-0.1, 0.18, 0.28]], hands: [[0.11, 0.98, 0.26], [-0.11, 0.98, 0.26]], yaw: 0, back: 0.08 } };
  return {
    group, party: [party],
    solids: solids as Solid[],
    home: HOME,
    ride: motion,
    rides,
    after() { person.dress(ctx); Object.assign(rides, { floors: floors(ground, () => motion.open), lots: [lot(ground)], gates: gate0() }); },
    pose(t: number) { clock = t; motion.jump(t); pose(); poseStage(ride, t); },
    update(dt: number) {
      const steps = Math.max(1, Math.ceil(dt / 0.05));
      for (let i = 0; i < steps && dt > 0; i++) motion.step(dt / steps, !motion.seated && !motion.manual && within(eye.x, eye.y, eye.z));
      if (!ctx.calm && dt > 0) { clock += dt; if (near.visible) poseStage(ride, clock); }
      if (near.visible || far.visible) tick(dt);
    },
  };
};
