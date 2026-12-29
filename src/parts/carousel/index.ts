import * as T from "three";

import type { Rides, Spot } from "../../core/rides";
import type { Build, Part, Solid } from "../../core/types";
import { Fittings, shape } from "../orbit/kit";
import { Person } from "../orbit/person";
import { buildDesk } from "./desk";
import type { Party } from "../havoc/riders";
import { herd, horses, RISE, SADDLE } from "./herd";
import { Motion } from "./motion";
import { paint } from "./paint";
import { prints } from "./prints";
import { APRON, apron, apronEdge, chariot, circle, DECK, deck, deckWalls, DESK, drum, EDGE, GATES, gateBars, OUT, ringWalls, shade, tent, upper } from "./ring";

const X = 0, Z = -315;
type Ground = Part & { height?: (x: number, z: number) => number };

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), turn = new T.Group(), fixed = new T.Group(), stand = new T.Group();
  await ctx.rest();
  group.name = "carousel"; near.name = "near"; far.name = "far";
  group.add(near, far);
  await ctx.rest();
  near.add(fixed, turn);
  await ctx.rest();
  const { map, at } = prints(), coat = paint(map), ride = new Motion(ctx.calm), walk = await herd(ctx, coat);
  await ctx.rest();
  const solid = (name: string, g: T.BufferGeometry, to: T.Object3D) => { const m = new T.Mesh(g, coat); m.name = name; m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const round = solid("carousel-round", shape((s) => { tent(s, true); upper(s, at); deck(s, at); drum(s, at); chariot(s); }), turn);
  await ctx.rest();
  round.userData.moves = true;
  round.castShadow = false;
  const cast = new T.Mesh(shape(shade), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide }));
  await ctx.rest();
  cast.name = "carousel-shade"; cast.castShadow = cast.userData.moves = true;
  turn.add(cast);
  await ctx.rest();
  turn.add(walk.mesh);
  await ctx.rest();
  solid("carousel-ring", shape((s) => apron(s, at)), fixed);
  await ctx.rest();
  const away = solid("carousel-far", shape((s) => tent(s, false)), far);
  await ctx.rest();
  stand.rotation.y = DESK;
  near.add(stand);
  await ctx.rest();
  const fit = new Fittings(), desk = buildDesk(fit, stand, ride), person = new Person();
  await ctx.rest();
  const mount = new T.Group(), hands = new T.Group();
  await ctx.rest();
  mount.name = "carousel.mount"; hands.name = "carousel.horse.hands"; hands.visible = false;
  mount.add(hands);
  await ctx.rest();
  turn.add(mount);
  await ctx.rest();
  const legs = solid("carousel-legs", shape((s) => {
    for (const k of [-1, 1]) {
      s.coat({ c: "#34435e", rough: 0.92, ao: 0.9 }).tube([[k * 0.08, 0.13, 0.4], [k * 0.17, 0.15, 0.2], [k * 0.27, 0.03, -0.03], [k * 0.265, -0.1, 0], [k * 0.25, -0.29, 0.12]], (f) => 0.088 - f * 0.034, 12, 20);
      s.coat({ c: "#e9e6df", rough: 0.6 }).put(k * 0.25, -0.35, 0.1, 0, () => { s.box(0, 0, 0, 0.09, 0.07, 0.26, 0.025); s.coat({ c: "#8a3b2c", rough: 0.8 }).box(0, -0.04, 0, 0.095, 0.022, 0.27, 0.008); });
    }
  }), mount);
  await ctx.rest();
  legs.visible = false;
  const horse: Spot & { words: string } = {
    id: "carousel.horse", words: "to ride this horse", kind: "seat", frame: mount, eye: [0, 0.82, 0.36], yaw: 0, pitch: -0.1, swing: [2.4, 0.9], from: [0.75, -SADDLE, 0.1], reach: 1.2, controls: [], hands,
    free: () => ride.still, enter: () => { ride.seated = true; }, leave: () => { ride.seated = false; },
  };
  const eye = new T.Vector3(), seen = new T.Vector3(), back = new T.Matrix4();
  await ctx.rest();
  let mine = 0;
  const on = (s: Spot) => s.hands!.visible || ctx.camera.position.distanceToSquared(seen.set(...s.eye).applyMatrix4(s.frame!.matrixWorld)) < 0.02;
  const saddle = () => {
    if (!on(horse)) {
      turn.worldToLocal(eye.copy(ctx.camera.position));
      let best = 1e9;
      horses.forEach((h, i) => { const d = (h.x - eye.x) ** 2 + (h.z - eye.z) ** 2 + (i === mine ? -0.1 : 0); if (d < best) { best = d; mine = i; } });
    }
    const h = horses[mine], y = SADDLE + RISE * ride.lift(h.offset);
    mount.position.set(h.x, y, h.z);
    mount.rotation.y = h.yaw;
    horse.eye[1] = 0.76 + 0.06 * h.size;
    horse.from = [0.62, DECK - y, 0.15];
  };
  const spots = [horse, desk.spot], rests = [new T.Matrix4(), new T.Matrix4()], roll = new T.Matrix4();
  await ctx.rest();
  const people = (dt: number) => {
    const spot = spots.find(on);
    person.group.visible = Boolean(spot);
    legs.visible = false;
    if (!spot) return;
    person.sit(spot.frame!, spot.eye, false, false);
    rests.forEach((m, i) => {
      if (spot === horse) m.makeTranslation(i ? 0.012 : -0.012, i ? 0.52 : 0.4, 0.012).multiply(roll.makeRotationZ(i ? 1.45 : -1.45));
      else m.makeTranslation(i ? 0.24 : -0.24, 1.0, 0.24);
    });
    person.update(dt, rests, ctx.calm ? 0 : Math.sin(ctx.time * 1.5) * 0.002);
  };
  const tick = (dt: number) => {
    turn.rotation.y = ride.angle;
    if (!near.visible) return;
    turn.updateWorldMatrix(true, false);
    saddle();
    mount.updateWorldMatrix(true, false);
    walk.pose((o) => ride.lift(o), ctx.camera.position, turn);
    desk.update(dt, ctx.time, ctx.calm);
    people(dt);
    fit.follow();
  };
  const rides: Rides = { spots }, solids: Solid[] = [...ringWalls(X, Z), ...gateBars(X, Z)];
  await ctx.rest();
  const settle = () => {
    const [g, w] = [GATES[0][0], EDGE], p = (r: number, k = 0): [number, number] => [X + Math.sin(g) * r + Math.cos(g) * k, Z + Math.cos(g) * r - Math.sin(g) * k];
    const height = (x: number, z: number) => (ctx.parts.fair as Ground | undefined)?.height?.(x, z) ?? 0, low = height(...p(w + 1)), [lx, lz] = p(w + 1.7, 0.9), [fx, fz] = p(w + 0.8);
    for (const o of [turn, fixed, away]) o.position.set(X, low, Z);
    stand.position.set(X + Math.sin(DESK) * 9.62, low + APRON, Z + Math.cos(DESK) * 9.62);
    group.updateMatrixWorld(true);
    const box = (x: number, z: number): [number, number] => [X + Math.sin(DESK) * z + Math.cos(DESK) * x, Z + Math.cos(DESK) * z - Math.sin(DESK) * x], c = [box(-0.28, 9.44), box(0.28, 9.44), box(0.28, 9.8), box(-0.28, 9.8)];
    rides.floors = [
      { id: "carousel.apron", frame: null, edge: apronEdge(X, Z), y: (x, z) => (Math.hypot(x - X, z - Z) > EDGE + 0.08 ? height(x, z) : low + APRON), walls: [...ringWalls(X, Z), ...c.map((a, i): Solid => ({ a, b: c[(i + 1) % 4] })), { x: X, z: Z, r: OUT - 0.32 }] },
      { id: "carousel.deck", frame: turn, edge: circle(OUT, 54), y: DECK, walls: deckWalls(), open: () => ride.still },
    ];
    rides.lots = [{ id: "carousel.gate", at: [lx, height(lx, lz), lz], heading: g + Math.PI / 2, reach: 2.6, foot: [fx, height(fx, fz), fz] }];
  };
  settle();
  await ctx.rest();
  near.add(fit.bake("carousel-desk", coat));
  await ctx.rest();
  fit.mesh.userData.moves = true;
  tick(0);
  await ctx.rest();
  const taken = Array.from({ length: 12 }, (_, i) => Math.floor(((i + 0.4) * horses.length) / 12)), on1 = new T.Matrix4(), tip = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), whole = new T.Vector3(1, 1, 1);
  const party: Party = {
    id: "carousel", out: EDGE, x: X, z: Z, n: taken.length, high: () => ride.speed, limit: 0.85, still: () => ride.still && !ride.running, free: (i) => !(ride.seated && taken[i] === mine),
    seat(i, m) { const h = horses[taken[i]]; m.multiplyMatrices(turn.matrixWorld, on1.compose(eye.set(h.x, SADDLE + RISE * ride.lift(h.offset), h.z), tip.setFromAxisAngle(UP, h.yaw), whole)); },
    rider: { hip: [0, 0.03, 0.36], feet: [[0.25, -0.42, 0.1], [-0.25, -0.42, 0.1]], hands: [[0.02, 0.52, 0.03], [-0.02, 0.42, 0.03]], yaw: Math.PI, back: 0.02 },
  };
  return {
    group, rides, solids, ride, party: [party],
    after() { person.dress(ctx); settle(); },
    update(dt: number) {
      const steps = Math.max(1, Math.ceil(dt / 0.05));
      for (let i = 0; i < steps && dt > 0; i++) ride.step(dt / steps);
      tick(dt);
    },
  };
};
