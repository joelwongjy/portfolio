import * as T from "three";

import type { Control, Deed, Floor, Rides, Spot, V3 } from "../../core/rides";
import type { Build, Ctx, Solid } from "../../core/types";
import { readWorld, sort } from "../drive/world";
import { Fittings, shape, type Shape } from "../orbit/kit";
import { close } from "../orbit/paint";
import { Person } from "../orbit/person";
import { CAR, carriage } from "./carriage";
import { chug, honk } from "./honk";
import { type At, bulb, gloss, helm, lever, TYRE, wheel } from "./kit";
import { Motion } from "./motion";
import type { Body, Near } from "./motion";
import { BUS, busFloors, omnibus, panes } from "./omnibus";
import { prints } from "./print";
import type { Berth } from "../people/index";
import type { Foot } from "../drive/foot";
import { Tour } from "./tour";

const HELM = [0, -0.44, -0.5], HELM_R = 0.17, TILT = 0.52, LEVER = [0.235, -0.87, -0.48], TALL = 0.52;
const REGION = [-45, 70, -225, 52];
const DECK = 2.5, ROWS = [-0.9, 0.3, 1.5];
const upper = (x: number, z: number): Berth => ({ at: [x, DECK + 0.455, z + 0.05], floor: DECK, fore: 0.42, face: 0, back: -0.1, turn: 0 });
const inner = (side: number, z: number): Berth => ({ at: [side * 0.7, 1.065, z], floor: 0.62, fore: 0.38, face: (side * Math.PI) / 2, back: -0.02, turn: 0 });
const BERTHS: Berth[] = [upper(-0.63, ROWS[1]), upper(0.63, ROWS[2]), upper(-0.63, ROWS[2]), inner(1, 0.68), inner(-1, 1.26), inner(-1, 0.05)];
type Mood = { id: string; words: string; make: typeof CAR; at: [number, number, number]; wheel: [string, number]; body: (s: Shape, at: At) => void; low: boolean };
type Agent = { x: number; z: number; r: number; fixed: boolean; alert: number; hx: number; hz: number; aside?: { x: number; z: number; t: number; e: number; w: number }; group: { parked: boolean; fade: number } };

const KINDS: Mood[] = [
  { id: "carriage", words: "to drive the horseless carriage", make: CAR, at: [-4.4, -8.6, 0], wheel: ["#d9a634", 12], body: carriage, low: false },
  { id: "omnibus", words: "to drive the omnibus", make: BUS, at: [3.72, -57.5, 0], wheel: ["#8d1712", 14], body: omnibus, low: true },
];

export const build: Build = async (ctx: Ctx) => {
  const group = new T.Group(), print = await prints(), fit = new Fittings(), kit = close(ctx, print.map, !ctx.low), eye = ctx.camera.position;
  group.name = "wheels";
  const near = (r: number, root: T.Object3D) => () => eye.distanceToSquared(root.position) < r * r;
  const person = new Person(), up = new T.Vector3();

  const tour = new Tour();
  const cars = KINDS.map((kind) => {
    const { make } = kind, root = new T.Group(), body = new T.Group(), motion = new Motion(make, ...kind.at), [ex, ey, ez] = make.eye, close2 = near(30, root);
    root.rotation.order = "YXZ";
    group.add(root);
    root.add(body);
    fit.add(kind.id, body, shape((s) => kind.body(s, print.at)));
    const tyre = shape((s) => wheel(s, make.r, kind.low ? 0.05 : 0.036, kind.wheel[1], kind.wheel[0], kind.low ? TYRE : { ...TYRE, c: "#d8cfb8" }));
    const rims = [[-1, make.front], [1, make.front], [-1, make.rear], [1, make.rear]].map(([e, z], i) => {
      const o = fit.add(`${kind.id}.wheel${i}`, root, tyre);
      o.position.set(e * make.x, make.r, z);
      o.rotation.order = "YXZ";
      return o;
    });
    const tilt = new T.Group(), rim = fit.add(`${kind.id}.helm`, tilt, shape((s) => helm(s, HELM_R)), close2);
    tilt.position.set(ex + HELM[0], ey + HELM[1], ez + HELM[2]);
    tilt.rotation.x = Math.PI / 2 - TILT;
    const stick = fit.add(`${kind.id}.lever`, body, shape((s) => lever(s, TALL)), close2), top = new T.Object3D();
    stick.position.set(ex + LEVER[0], ey + LEVER[1], ez + LEVER[2]);
    top.position.y = TALL;
    stick.add(top);
    const squeeze = fit.add(`${kind.id}.bulb`, body, shape(bulb), close2);
    if (kind.low) squeeze.position.set(-0.82, 1.42, -1.385); else squeeze.position.set(-0.6, 1.24, -0.465);
    squeeze.rotation.x = -Math.PI / 2;
    const needle = fit.add(`${kind.id}.needle`, new T.Group(), shape((s) => { s.coat({ ...gloss("#a3201a"), grime: 0 }).box(0, 0.017, -0.018, 0.004, 0.002, 0.05); s.turn([[0.006, 0.015], [0.006, 0.02], [0, 0.021]], [0, 0, 0], 10); }), close2);
    const face = needle.parent!;
    if (kind.low) face.position.set(0.08, 1.28, -1.558); else face.position.set(0.14, 1.14, -0.708);
    face.rotation.x = Math.PI / 2;
    body.add(tilt, face);

    const hands = new T.Group();
    hands.name = `wheels.${kind.id}.hands`; hands.visible = false;
    body.add(hands);
    let pressed = 0;
    const set = (put: (v: number) => void) => function (this: Control, v: number) { this.value = Math.min(this.max, Math.max(this.min, v)); put(this.value); };
    const steer: Control = { id: `wheels.${kind.id}.wheel`, kind: "dial", object: rim, grip: tilt, min: -1, max: 1, rest: 0, value: 0, live: true, set: set((v) => { motion.wheel = v; }) };
    const gas: Control = { id: `wheels.${kind.id}.lever`, kind: "lever", object: stick, grip: top, min: -1, max: 1, rest: 0, value: 0, live: true, set: set((v) => { motion.pedal = v; }) };
    const horn: Control = { id: `wheels.${kind.id}.horn`, kind: "button", object: squeeze, grip: squeeze, min: 0, max: 1, rest: 0, value: 0, live: true, set: set((v) => { if (v > 0.5 && pressed < 0.5) { honk(kind.low); shove = 2.4; } pressed = v; }) };
    const stop: Control = { id: `wheels.${kind.id}.brake`, kind: "button", object: stick, grip: top, min: 0, max: 1, rest: 0, value: 0, live: true, set: set((v) => { motion.brake = v > 0.5; }) };
    let shove = 0;
    const spot: Spot & { from: V3 } = {
      id: `wheels.${kind.id}`, words: kind.words, kind: "seat", frame: body, eye: make.eye, yaw: 0, pitch: kind.low ? -0.3 : -0.16, far: kind.low ? 9.5 : undefined, swing: [2.6, 1], from: [make.from, 0, make.fromZ], reach: 1.1,
      axis: gas.id, turn: steer.id, keys: { " ": stop.id, h: horn.id }, controls: [steer, gas, stop, horn], hands,
      free: () => Math.abs(motion.v) < 0.06,
      brake(dt) { motion.pedal = 0; motion.v -= Math.sign(motion.v) * Math.min(Math.abs(motion.v), dt * 2.6); },
      leave() { motion.pedal = motion.wheel = 0; motion.v = 0; if (kind.low) tour.resume(motion); },
    };
    const solids = Array.from({ length: Math.ceil((motion.reach * 2) / 0.6) + 1 }, () => ({ x: 0, z: 0, r: make.wide }));
    const lay = () => {
      const [cx, cz] = motion.centre(), n = solids.length - 1;
      solids.forEach((s, i) => { const k = -motion.reach + (2 * motion.reach * i) / n; s.x = cx - Math.sin(motion.heading) * k; s.z = cz - Math.cos(motion.heading) * k; });
    };
    lay();
    return { kind, make, root, body, motion, rims, rim, tilt, stick, top, squeeze, needle, spot, solids, lay, hands, sway: { spun: 0, pushed: 0, pinch: 0, pitch: 0, roll: 0, y: 0, was: 0, tip: 0 }, get pressed() { return pressed; }, get shove() { return shove; }, set shove(v) { shove = v; } };
  });
  type Car = (typeof cars)[number];
  const bus = cars[1];
  const mesh = fit.bake("wheels", kit);
  mesh.userData.moves = true;
  group.add(mesh);
  const glass = new T.Mesh(shape(panes), new T.MeshStandardMaterial({ color: "#59686b", transparent: true, opacity: 0.09, roughness: 0.05, side: T.DoubleSide, depthWrite: false }));
  glass.userData.moves = true;
  bus.body.add(glass);

  const floors: Floor[] = busFloors(bus.body, () => Math.abs(bus.motion.v) < 0.05);
  const tops = [[0.63, ROWS[0]], [-0.63, ROWS[0]], [0.63, ROWS[1]]].map(([x, z], i): Spot => ({
    id: `wheels.top${i || ""}`, label: "Sit", kind: "seat", frame: bus.body, eye: [x, DECK + 1.255, z], yaw: 0, pitch: -0.08, swing: [2.8, 1], from: [0, DECK, z], reach: 0.75, view: "out", far: 3.6, sit: { drop: 0.468, reach: 0.42, back: -0.1 }, controls: [], free: () => true,
  }));
  const foot = () => (ctx.parts.drive as unknown as { foot?: Foot } | undefined)?.foot;
  const riding = () => { const f = foot(); return Boolean(f && f.s.mode !== "ride" && (f.s.at.floor?.frame === bus.body || f.s.spot?.frame === bus.body)); };
  const cord = new T.Vector3(), bell: Deed = { id: "omnibus.bell", get at(): V3 { return cord.set(-0.62, DECK + 1, 2.2).applyMatrix4(bus.body.matrixWorld).toArray(); }, reach: 1.1, words: () => (riding() && !tour.stopped && tour.called < 0 && !bus.hands.visible ? "Ring the bell" : null), run: () => { tour.call(); (ctx.parts.drive?.sound as { bit?: (n: "shopbell", loud: number) => void } | undefined)?.bit?.("shopbell", 0.3); } };
  const boarding = () => { const f = foot(); if (!f || f.s.mode !== "foot" || f.s.at.floor?.frame === bus.body) return false; const [x, , z] = f.here(), p = up.set(0, 0, 3).applyMatrix4(bus.root.matrixWorld); return Math.hypot(p.x - x, p.z - z) < 2.6; };
  const crew = (dt: number) => {
    const mine = bus.hands.visible, spun = bus.sway.spun * 0.5, grip = (e: number): V3 => [-0.42 + Math.cos(spun) * e * 0.15, 1.45 - Math.sin(spun) * e * 0.12, -1.38];
    const driver: Berth = { at: [mine ? 0.44 : -0.42, 1.15, -0.8], floor: 0.75, fore: 0.44, face: 0, back: -0.05, turn: bus.motion.wheel, hands: mine ? undefined : [grip(-1), grip(1)] };
    (ctx.parts.people?.board as ((m: T.Matrix4, h: number, s: Berth[], dt: number) => void) | undefined)?.(bus.body.matrixWorld, bus.motion.heading, [driver, ...BERTHS], dt);
  };
  let patience = 0;

  let ground: { near: Near; height: (x: number, z: number) => number } | null = null;
  const survey = () => {
    if (ground) return ground;
    const own = new Set<Solid>(cars.flatMap((c) => c.solids)), w = readWorld(ctx), [x0, x1, z0, z1] = REGION;
    const list = w.fixed.filter((s) => {
      if (own.has(s)) return false;
      const [ax, az, bx, bz, r] = "r" in s ? [s.x, s.z, s.x, s.z, s.r] : [...s.a, ...s.b, 0];
      return Math.max(ax, bx) + r > x0 - 2 && Math.min(ax, bx) - r < x1 + 2 && Math.max(az, bz) + r > z0 - 2 && Math.min(az, bz) - r < z1 + 2;
    });
    const c: [number, number][] = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    c.forEach((a, i) => list.push({ a, b: c[(i + 1) % 4] }));
    return (ground = { near: sort(list, 1.75), height: w.height });
  };
  const agents = () => ((ctx.parts.people?.groups ?? []) as { agents: Agent[]; parked: boolean; fade: number }[]).flatMap((g) => (g.parked || g.fade < 0.2 ? [] : g.agents));
  // with the player at the wheel it brakes by itself for nobody but a child
  const young = (a: Agent) => Boolean((ctx.parts.people?.young as ((a: Agent) => boolean) | undefined)?.(a));
  const parked = (): Solid[] => { const { x, z, heading: h } = ctx.ride; return [-0.38, 0, 0.38].map((k) => ({ x: x - Math.sin(h) * k, z: z - Math.cos(h) * k, r: 0.3 })); };
  const seated = (c: Car) => c.hands.visible || eye.distanceToSquared(up.set(...c.make.eye).applyMatrix4(c.body.matrixWorld)) < 0.02;

  const blocked = (x: number, z: number, r: number) => survey().near(x, z).some((s) => {
    if ("r" in s) return Math.hypot(s.x - x, s.z - z) < s.r + r;
    const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], t = Math.min(1, Math.max(0, ((x - s.a[0]) * ex + (z - s.a[1]) * ez) / (ex * ex + ez * ez || 1)));
    return Math.hypot(x - s.a[0] - ex * t, z - s.a[1] - ez * t) < r;
  });
  const part = (c: Car, crowd: Agent[], dt: number) => {
    const { motion } = c;
    for (const a of crowd) {
      if (a.fixed || Math.abs(a.x - motion.x) + Math.abs(a.z - motion.z) > 14) continue;
      const need = a.r + 0.1, gap = motion.gap(a.x, a.z), [cx, cz] = motion.centre(), fx = -Math.sin(motion.heading), fz = -Math.cos(motion.heading), along = (a.x - cx) * fx + (a.z - cz) * fz, side = Math.sign((a.x - cx) * -fz + (a.z - cz) * fx) || 1;
      let [px, pz] = [0, 0];
      if (gap < need) {
        const k = Math.max(-motion.reach, Math.min(motion.reach, along)), dx = a.x - cx - fx * k, dz = a.z - cz - fz * k, d = Math.hypot(dx, dz) || 1, by = Math.min(need - gap, 1.6 * dt);
        [px, pz] = [(dx / d) * by, (dz / d) * by];
      } else if (c.shove > 0 && along > 0 && along < c.make.half + 5 && Math.abs((a.x - cx) * -fz + (a.z - cz) * fx) < c.make.wide + 0.7) [px, pz] = [-fz * side * 1.1 * dt, fx * side * 1.1 * dt];
      if (!px && !pz) continue;
      const [x, z] = [a.x + px, a.z + pz];
      if (blocked(x, z, 0.15)) continue;
      [a.x, a.z] = [x, z];
      a.alert = Math.max(a.alert, 1);
    }
  };

  const yieldTo = (c: Car, crowd: Agent[], dt: number) => {
    const { motion: m, make } = c, [cx, cz] = m.centre(), way = m.v < -0.05 || (m.v < 0.05 && m.pedal < 0) ? -1 : 1, fx = -Math.sin(m.heading) * way, fz = -Math.cos(m.heading) * way, far = 5 + Math.abs(m.v) * 2.2;
    for (const a of crowd) {
      if (a.fixed || Math.abs(a.x - cx) + Math.abs(a.z - cz) > 20) continue;
      const along = (a.x - cx) * fx + (a.z - cz) * fz, lat = (a.x - cx) * -fz + (a.z - cz) * fx, need = make.wide + a.r + 0.45;
      if (along < -make.half - 0.4 || along > make.half + far) continue;
      const off = Math.abs(lat), was = a.aside, w = off < need ? (was?.w ?? 0) + dt : 0;
      let e = (off < need && was?.e) || Math.sign(lat) || 1;
      if (off < need) {
        const flip = w > 2.6, v = Math.min(1.1, 0.35 + Math.max(0, need - lat * e) * 1.3), on = flip || w > 1.6 ? 0.5 : 0;
        if (flip) e = -e;
        a.aside = { x: -fz * e * v + fx * on, z: fx * e * v + fz * on, t: 0.9, e, w: flip ? 0 : w };
      }
      else if (off < need + 0.35 || Math.abs((a.hx - cx) * -fz + (a.hz - cz) * fx) < need) a.aside = { x: 0, z: 0, t: 0.9, e: 0, w: 0 };
    }
  };

  const pose = (c: Car, dt: number, first = false) => {
    const { motion: m, make, sway: s } = c, [fx, fz] = [-Math.sin(m.heading), -Math.cos(m.heading)];
    if (ground) {
      const at = (z: number) => [-0.5, 0.5].map((k) => ground!.height(m.x - fx * z - fz * k * make.x, m.z - fz * z + fx * k * make.x)).reduce((a, b) => Math.max(a, b > -0.3 ? b : 0), 0);
      const [a, b] = [at(make.front), at(make.rear)], k = first ? 1 : 1 - Math.exp(-dt * 10), slope = Math.atan2(a - b, make.rear - make.front);
      s.tip += (slope - s.tip) * k;
      s.y += (b + ((a - b) * make.rear) / (make.rear - make.front) - s.y) * k;
    }
    const rate = dt > 0 ? (m.v - s.was) / dt : 0, soft = ctx.calm ? 0 : 1, ease = 1 - Math.exp(-dt * 5);
    s.was = m.v;
    s.pitch += (Math.max(-3, Math.min(3, rate)) * 0.007 * soft - s.pitch) * ease;
    s.roll += (Math.max(-2, Math.min(2, m.v * m.yaw)) * -0.012 * soft - s.roll) * ease;
    c.root.position.set(m.x, s.y, m.z);
    c.root.rotation.set(s.tip, m.heading, 0);
    const hum = c.hands.visible && !ctx.calm ? Math.sin(ctx.time * 47) * 0.0006 : 0;
    c.body.position.y = hum + (Math.abs(m.v) > 0.2 && soft ? Math.sin(m.gone * 3.1) * Math.sin(m.gone * 1.7) * 0.004 : 0);
    c.body.rotation.set(s.pitch, 0, s.roll);
    s.spun += (m.wheel * 1.2 - s.spun) * Math.min(1, dt * 7);
    s.pushed += ((m.brake ? -1 : m.pedal) - s.pushed) * Math.min(1, dt * 12);
    s.pinch += (c.pressed - s.pinch) * Math.min(1, dt * 24);
    c.rim.rotation.y = s.spun;
    c.stick.rotation.x = -0.25 * s.pushed;
    c.squeeze.scale.set(1 - 0.3 * s.pinch, 1 - 0.1 * s.pinch, 1 - 0.3 * s.pinch);
    c.needle.rotation.y = ((130 - (Math.abs(m.v) / 0.447) * 13) * Math.PI) / 180;
    c.rims.forEach((o, i) => { o.rotation.set(-m.gone / make.r, i < 2 ? m.angle : 0, 0); });
    c.root.updateMatrixWorld(true);
  };

  const rests = [new T.Matrix4(), new T.Matrix4()], turn = new T.Matrix4();
  const reach = (c: Car, dt: number) => {
    const { eye: e } = c.make;
    person.sit(c.body, e as [number, number, number], false, true);
    const a = -1.2 - c.sway.spun * 0.8, lean = Math.PI / 2 - TILT;
    c.tilt.updateMatrix(); c.stick.updateMatrix();
    rests[0].copy(c.tilt.matrix).multiply(turn.makeRotationY(-a)).multiply(turn.makeTranslation(0, 0, -HELM_R)).multiply(turn.makeRotationY(-0.6)).multiply(turn.makeRotationX(-lean * 0.75));
    rests[1].copy(c.stick.matrix).multiply(turn.makeTranslation(0, TALL, 0));
    if (c.pressed > 0.5) person.reach(0, up.copy(c.squeeze.position), true);
    person.turn(ctx.camera);
    person.update(dt, rests, ctx.calm ? 0 : Math.sin(ctx.time * 1.55) * 0.002);
  };
  for (const c of cars) pose(c, 0, true);
  fit.follow();

  const rides: Rides = { spots: [...cars.map((c) => c.spot), ...tops], floors, deeds: [bell] };
  let settled = false;
  return {
    group, rides, tour, moving: true, cars: cars.map((c) => c.motion),
    solids: () => cars.flatMap((c) => c.solids),
    after() { person.dress(ctx); },
    update(dt: number) {
      survey();
      if (!settled) { settled = true; for (const c of cars) pose(c, 0, true); }
      const driver = cars.find(seated) ?? null, crowd = agents();
      group.visible = cars.some((c) => eye.distanceToSquared(c.root.position) < 150 ** 2);
      for (const c of cars) {
        const { motion: m } = c;
        c.shove = Math.max(0, c.shove - dt);
        const auto = c === bus && !c.hands.visible;
        if (dt > 0 && auto) {
          const wait = boarding() && patience < 25;
          patience = tour.stopped ? patience + dt : 0;
          tour.steer(m, dt, wait);
          if (tour.honk) { const d = eye.distanceTo(c.root.position); if (d < 40) honk(true, 0.35 / (1 + d / 8)); c.shove = 2.4; }
        }
        if (dt > 0 && (c.hands.visible || m.v || (auto && !tour.stopped))) {
          const others = cars.filter((o) => o !== c).flatMap((o) => o.solids), people: Body[] = crowd.filter((a) => (!c.hands.visible || young(a)) && Math.abs(a.x - m.x) + Math.abs(a.z - m.z) < 18), f = foot(), n = Math.max(1, Math.ceil(dt / 0.02));
          if (auto && f && !riding()) { const [x, , z] = f.here(); people.push({ x, z, r: f.s.mode === "ride" ? 0.75 : 0.35 }); }
          if (!c.hands.visible && !auto) m.pedal = 0;
          for (let i = 0; i < n; i++) m.step(dt / n, ground!.near, [...others, ...parked()], people);
          c.lay();
        }
        if (!c.hands.visible && !m.v) {
          const local = up.copy(eye).applyMatrix4(turn.copy(c.body.matrixWorld).invert());
          c.spot.from[0] = (local.x < 0 ? -1 : 1) * c.make.from;
        } else if (c.hands.visible && !m.v) {
          const free = [-1, 1].find((e) => {
            const [x, , z] = up.set(e * c.make.from, 0, c.make.fromZ).applyMatrix4(c.root.matrixWorld).toArray();
            return ground!.height(x, z) > -0.3 && !blocked(x, z, 0.3);
          });
          if (free) c.spot.from[0] = free * c.make.from;
        }
        if (auto && !tour.stopped) yieldTo(c, crowd, dt); else if (c.hands.visible && (m.v || m.pedal)) yieldTo(c, crowd.filter(young), dt);     // it brakes for children, so they get out of its way
        if (dt > 0) part(c, c.hands.visible ? crowd.filter(young) : crowd, dt);
        pose(c, dt);
      }
      person.group.visible = Boolean(driver);
      if (driver) reach(driver, dt);
      const on = cars.find((c) => c.hands.visible);
      const gap = eye.distanceTo(bus.root.position), heard = on ?? (gap < 45 ? bus : null);
      chug(Boolean(heard), heard?.motion.v ?? 0, heard?.motion.pedal ?? 0, heard?.kind.low ?? false, on ? 1 : 0.55 / (1 + (gap / 6) ** 2));
      if (dt > 0 || !settled) crew(dt);
      if (group.visible) fit.follow();
    },
  };
};
