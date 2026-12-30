import * as T from "three";

import type { Control, Rides, Spot, V3 } from "../../core/rides";
import type { Build, Ctx, Part, Solid } from "../../core/types";
import { looks } from "../green/look";
import type { Party } from "../havoc/riders";
import { Person } from "../orbit/person";
import { STYLES } from "./atlas";
import { bigTable, cup, cupsStill, CUP, EYE as SEAT, OFF, smallTable, TABLE, vines, WHEEL, wheel } from "./cups";
import { buildDesk } from "./desk";
import { arm, DECK, flyerStill, gateLeaf, GRIP, POOL, RAIL, rib, rotor, stick } from "./flyer";
import { COATS, EYE, flight as spread, heron, SHOULDER, STICK } from "./heron";
import { coat, Crowd, node, TAU, touch } from "./kit";
import { ARMS, CUPS, DOWN, Flight, HUB, LONG, LOW, PIVOT, Tea } from "./motion";
import { floor, FLY, HUT, LANE, lot, solids, spot, TEA, world, type Yard } from "./yard";

const water = (ctx: Ctx) => {
  const bump = ctx.tex("green/tex/PaintedMetal010_normal.webp", { metres: 1 }), g = new T.RingGeometry(4.4, 6.36, 64, 1);
  bump.wrapS = bump.wrapT = T.RepeatWrapping;
  bump.repeat.set(3, 3);
  g.rotateX(-Math.PI / 2);
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ color: "#1d3a3c", roughness: 0.08, metalness: 0.1, normalMap: bump, normalScale: new T.Vector2(0.7, 0.7) }));
  m.name = "spins-water";
  m.receiveShadow = true;
  return m;
};

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group();
  await ctx.rest();
  near.name = "near"; far.name = "far"; group.name = "spins";
  group.add(near, far);
  await ctx.rest();
  const paint = coat(ctx), flight = new Flight(ctx.calm), tea = new Tea(ctx.calm), person = new Person(), eye = ctx.camera.position;
  await ctx.rest();
  const fly = new T.Group(), cups = new T.Group();
  await ctx.rest();
  fly.position.set(FLY.x, 0, FLY.z); await ctx.rest(); cups.position.set(TEA.x, 0, TEA.z);
  await ctx.rest();
  group.add(fly, cups);

  await ctx.rest();
  const hub = node(fly), ribs = Array.from({ length: ARMS }, (_, i) => node(hub, 0, 0, 0, (i * TAU) / ARMS));
  await ctx.rest();
  const arms = ribs.map((r) => node(r, 0, PIVOT, HUB)), cars = ribs.map((r) => node(r, 0, 0, 0, -Math.PI / 2)), mine = cars[0];
  const wings = cars.flatMap((c) => [-1, 1].map((e) => node(c, e * SHOULDER[0], SHOULDER[1], SHOULDER[2])));
  await ctx.rest();
  const lever = node(mine, ...STICK);
  await ctx.rest();
  const big = node(cups), tables = [0, 1, 2].map((i) => node(big, Math.sin((i * TAU) / 3) * OFF, TABLE, Math.cos((i * TAU) / 3) * OFF, (i * TAU) / 3));
  await ctx.rest();
  const all = Array.from({ length: CUPS }, (_, i) => { const a = ((i % 6) * TAU) / 6; return node(tables[Math.floor(i / 6)], Math.sin(a) * CUP, 0.006, Math.cos(a) * CUP, a); });
  await ctx.rest();
  const rounds = all.map((c) => node(c, 0, WHEEL, 0));
  await ctx.rest();
  const leaf = (y: Yard, parent: T.Object3D, r: number) => { const [x, z] = spot(y.gate - y.half * 0.96, r); return node(parent, x, 0, z, y.gate); };
  const doors = [leaf(FLY, fly, FLY.ring), leaf(TEA, cups, 9.0)], wide = [FLY.half * 1.92 * FLY.ring, TEA.half * 1.92 * 9.0];
  await ctx.rest();
  const stand = (parent: T.Object3D, a: number, r: number) => { const [x, z] = spot(a, r); return node(parent, x, 0, z, a); };
  const deskA = buildDesk("spins.desk", stand(fly, LANE.desk, LANE.at), flight, person, true), deskB = buildDesk("spins.cups", stand(cups, HUT.desk, HUT.at), tea, person, false);

  await ctx.rest();
  const pair = async (make: (q?: number) => T.BufferGeometry, at: T.Object3D[], q = 0.45) => { await ctx.rest(); const shape = make(); await ctx.rest(); return { shape, rough: make(q), at }; };
  const flock = [];
  for (const [k, c] of COATS.entries()) { flock.push(await pair((q) => heron(c, q), cars.filter((_, i) => i % COATS.length === k), 0.45)); await ctx.rest(); for (const e of [0, 1]) { flock.push(await pair((q) => spread(c, e * 2 - 1, q), wings.filter((_, i) => i % 2 === e && (i >> 1) % COATS.length === k), 0.5)); await ctx.rest(); } }
  const bowls = []; for (const k of STYLES.keys()) bowls.push(await pair((q) => cup(k, q), all.filter((_, i) => (i * 5 + Math.floor(i / 6) * 2) % STYLES.length === k), 0.42));
  const crowd = new Crowd([
    await pair(rotor, [hub]), await pair(rib, ribs), await pair(arm, arms), { shape: stick(), at: [lever] }, await pair(bigTable, [big]), await pair(smallTable, tables), await pair(wheel, rounds, 0.3),
    ...flock,
    ...bowls,
    { shape: gateLeaf(wide[0], RAIL.rail, RAIL.bar), at: [doors[0]] }, { shape: gateLeaf(wide[1], "#7fbfa6", "#8fcab2"), at: [doors[1]] },
    ...deskA.items, ...deskB.items,
  ], paint, eye, ctx.low ? 4 : 8);
  await ctx.rest();
  const still = [new T.Mesh(flyerStill(), paint)]; await ctx.rest(); still.push(new T.Mesh(cupsStill(), paint)); await ctx.rest(); const pool = water(ctx), drops = [fly, cups];
  await ctx.rest();
  still.forEach((m, i) => { m.name = `spins-still-${i}`; m.castShadow = m.receiveShadow = true; m.position.copy(drops[i].position); });
  await ctx.rest();
  pool.position.set(FLY.x, POOL, FLY.z);
  await ctx.rest();
  const look = looks(ctx), vine = new T.Mesh(vines(ctx.low ? 30 : 84), look.leaf);
  await ctx.rest();
  vine.name = "spins-vines"; vine.customDepthMaterial = look.leafDepth; vine.castShadow = vine.receiveShadow = true; vine.position.copy(cups.position);
  await ctx.rest();
  near.add(crowd.mesh, ...still, pool, vine);

  await ctx.rest();
  const hands = (parent: T.Object3D) => { const h = new T.Group(); h.visible = false; parent.add(h); return h; };
  const grip = node(lever, 0, GRIP, 0);
  await ctx.rest();
  const lift: Control = {
    id: "spins.lift", kind: "lever", object: touch(lever, [0.36, 0.2, 0.1], [0, GRIP, 0]), grip, min: -1, max: 1, rest: 0, value: 0, live: true,
    set(v) { lift.value = flight.lever = T.MathUtils.clamp(v, -1, 1); if (v > 0.5 && flight.phase === "load" && flight.seated) flight.asked = true; },
  };
  await ctx.rest();
  const turn: Control = {
    id: "spins.wheel", kind: "lever", object: touch(rounds[0], [0.6, 0.08, 0.6]), min: -1, max: 1, rest: 0, value: 0, live: true,
    set(v) { turn.value = tea.hold = T.MathUtils.clamp(v, -1, 1); if (Math.abs(v) > 0.5 && tea.phase === "load" && tea.seated) tea.asked = true; },
  };
  await ctx.rest();
  const boatSpot: Spot = {
    id: "spins.boat", chase: { up: 0.7, far: 6.2, low: -0.08, clear: () => true }, kind: "seat", frame: mine, eye: EYE, yaw: 0, pitch: -0.12, swing: [2.2, 0.9], from: [1.15, 0, 0.2], reach: 1.2, axis: lift.id, controls: [lift], hands: hands(mine),
    free: () => flight.still, enter: () => flight.board(true), leave: () => { lift.value = 0; flight.board(false); },
  };
  await ctx.rest();
  const cupSpot: Spot = {
    id: "spins.cup", chase: { up: 0.6, far: 5.2, low: -0.12, clear: () => true }, kind: "seat", frame: all[0], eye: SEAT, yaw: Math.PI, pitch: -0.3, swing: [2.4, 0.9], from: [0, 0, 1.42], reach: 1.1, turn: turn.id, controls: [turn], hands: hands(all[0]),
    free: () => tea.still, enter: () => tea.board(true), leave: () => { turn.value = 0; tea.board(false); },
  };

  await ctx.rest();
  const spots = [boatSpot, deskA.spot, cupSpot, deskB.spot], seen = new T.Vector3(), rests = [new T.Matrix4(), new T.Matrix4()], half = new T.Matrix4().makeRotationY(Math.PI).multiply(new T.Matrix4().makeRotationX(-0.45));
  await ctx.rest();
  const taken = () => spots.find((s) => s.hands!.visible || eye.distanceToSquared(seen.set(...s.eye).applyMatrix4(s.frame!.matrixWorld)) < 0.02);
  let twist = 0;
  const people = (dt: number) => {
    const s = taken();
    person.group.visible = Boolean(s);
    if (!s) return;
    const round = s === cupSpot;
    person.sit(s.frame!, s.eye as V3, round, s === boatSpot);
    if (s === boatSpot) { lever.updateMatrix(); rests.forEach((m, i) => m.makeTranslation(i ? 0.11 : -0.11, GRIP, 0).premultiply(lever.matrix)); }
    else if (round) rests.forEach((m, i) => { const a = Math.PI + (i ? -1 : 1) * 1.2 + turn.value * 0.35; m.makeTranslation(Math.sin(a) * 0.275, WHEEL + 0.03, Math.cos(a) * 0.275).multiply(half); });
    else rests.forEach((m, i) => m.makeTranslation(i ? 0.2 : -0.2, 0.945, 0.27));
    person.turn(ctx.camera);
    person.update(dt, rests, ctx.calm ? 0 : Math.sin(ctx.time * 1.55) * 0.002);
  };
  const pose = (dt: number) => {
    hub.rotation.y = FLY.gate + flight.turned;
    flight.lift.forEach((l, i) => {
      arms[i].rotation.x = -l;
      cars[i].position.set(0, PIVOT + LONG * Math.sin(l) - 0.35, HUB + LONG * Math.cos(l));
      cars[i].rotation.set(flight.rise[i] * 0.35, -Math.PI / 2, 0, "YXZ");
      // wings held up on the ground, spread and slowly beating in the air
      const air = T.MathUtils.smoothstep(l, DOWN, LOW), beat = 0.34 * (1 - air) + (ctx.calm ? 0 : air * 0.1 * Math.sin(ctx.time * 2.1 + i * 1.9));
      wings[i * 2].rotation.z = -beat; wings[i * 2 + 1].rotation.z = beat;
    });
    big.rotation.y = TEA.gate + tea.turned;
    tables.forEach((t, i) => { t.rotation.y = (i * TAU) / 3 - tea.turned * 3; });
    all.forEach((c, i) => { c.rotation.y = ((i % 6) * TAU) / 6 + tea.spin[i]; });
    twist += (turn.value * 0.5 - twist) * Math.min(1, dt * 8);
    rounds.forEach((r, i) => { r.rotation.y = i ? -tea.spin[i] : -tea.spin[0] * 0.6 + twist; });
    lever.rotation.x += (-lift.value * 0.32 - lever.rotation.x) * Math.min(1, dt * 11);
    doors[0].rotation.y = FLY.gate - 1.75 * T.MathUtils.smoothstep(flight.gate, 0, 1);
    doors[1].rotation.y = TEA.gate - 1.75 * T.MathUtils.smoothstep(tea.gate, 0, 1);
  };
  const height = (x: number, z: number) => (ctx.parts.fair as (Part & { height?: (x: number, z: number) => number }) | undefined)?.height?.(x, z) ?? 0;
  const rideSet = (): Rides => {
    const [a, b] = [height(FLY.x, FLY.z), height(TEA.x, TEA.z)], cupAt = all.slice(0).map((c) => c.getWorldPosition(new T.Vector3()));
    return {
      spots,
      floors: [
        floor("spins.deck", FLY, a + DECK, [{ x: FLY.x, z: FLY.z, r: 7.62 }], () => flight.open),
        floor("spins.table", TEA, b + TABLE, cupAt.map((p) => ({ x: p.x, z: p.z, r: 1.0 })), () => tea.open),
      ],
      lots: [lot("spins.fly", FLY, height), lot("spins.tea", TEA, height)],
      gates: ([["spins.leafA", FLY, a, flight], ["spins.leafB", TEA, b, tea]] as const).map(([id, y, h, ride]) => {
        const [x, z] = world(y, y.gate + y.half * 0.4, y.ring);
        return { id, at: [x, h + 1, z] as V3, reach: 1.5, open: () => ride.open, push: () => ride.push() };
      }),
    };
  };
  const inside = (y: Yard) => Math.hypot(eye.x - y.x, eye.z - y.z) < y.ring + 0.3 && eye.y < 3;
  pose(1);
  await ctx.rest();
  group.updateMatrixWorld(true);
  await ctx.rest();
  const rides = rideSet();
  await ctx.rest();
  if (!ctx.calm) { flight.jump(52); tea.jump(44); }
  await ctx.rest();
  const tick = (dt: number) => {
    pose(dt);
    if (!near.visible) return;
    fly.updateMatrixWorld(true); cups.updateMatrixWorld(true);
    deskA.update(dt, ctx.time, crowd); deskB.update(dt, ctx.time, crowd);
    crowd.follow();
    people(dt);
  };
  tick(1);
  await ctx.rest();
  const place = (list: T.Object3D[], i: number, m: T.Matrix4) => { m.copy(list[i].matrixWorld); }, swing = new T.Matrix4();
  const party: Party[] = [
    { id: "elephants", out: FLY.ring, x: FLY.x, z: FLY.z, n: 10, high: () => flight.speed, limit: 1.15, still: () => flight.still, free: () => true, seat: (i, m) => place(cars, 1 + Math.floor(i * 1.5), m),
      rider: { hip: [0, 0.56, 0.5], feet: [[0.12, 0.14, 0.05], [-0.12, 0.14, 0.05]], hands: null, yaw: Math.PI, back: 0.1 } },
    { id: "teacups", out: TEA.ring, x: TEA.x, z: TEA.z, n: 10, high: () => tea.speed, limit: 0.82, still: () => tea.still, free: () => true, seat: (i, m) => { place(all, 1 + ((i >> 1) * 3 + 1) % (CUPS - 1), m); m.multiply(swing.makeRotationY((i % 2) * 2.4 + 0.5)); },
      rider: { hip: [0, 0.58, -0.62], feet: [[0.1, 0.16, -0.24], [-0.1, 0.16, -0.24]], hands: [[0.14, 0.86, -0.22], [-0.14, 0.86, -0.22]], yaw: 0, back: 0.05 } },
  ];
  return {
    group, solids: solids() as Solid[], rides, flight, tea, party,
    after() {
      person.dress(ctx);
      fly.position.y = height(FLY.x, FLY.z); cups.position.y = height(TEA.x, TEA.z);
      still.forEach((m, i) => (m.position.y = drops[i].position.y));
      pool.position.y = POOL + fly.position.y; vine.position.y = cups.position.y;
      const was = [flight.turned, tea.turned, tea.spin.slice()] as const;
      flight.turned = tea.turned = 0; tea.spin.fill(0);
      pose(0); group.updateMatrixWorld(true);
      Object.assign(rides, rideSet());
      flight.turned = was[0]; tea.turned = was[1]; tea.spin = was[2];
      tick(0);
    },
    update(dt: number) {
      const steps = Math.max(1, Math.ceil(dt / 0.05));
      for (let i = 0; i < steps && dt > 0; i++) {
        flight.step(dt / steps, !flight.seated && !flight.manual && inside(FLY));
        tea.step(dt / steps, !tea.seated && !tea.manual && inside(TEA));
      }
      if (!ctx.calm) { const n = pool.material.normalMap!; n.offset.set(ctx.time * 0.013, ctx.time * 0.009); }
      tick(dt);
    },
  };
};
