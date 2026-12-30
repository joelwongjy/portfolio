import * as T from "three";

import type { Control, Rides, Spot, V3 } from "../../core/rides";
import type { Build } from "../../core/types";
import { screen } from "../beds/screen";
import { Fittings, shape } from "../orbit/kit";
import { close } from "../orbit/paint";
import { Person } from "../orbit/person";
import { body, dash, EYE, frontWheel, glass, hand, helm, HELM, HELM_R, HELM_TILT, PEDAL, pedal, rider, WHEELS } from "./car";
import { prints } from "./print";
import { honk } from "../wheels/honk";
import { bay, BERTH, floors, island, LINE, lot, path, planting, railing, road, slope, solids, spot as spotAt } from "./road";
import { COUNT, MINE, TOP, Traffic } from "./traffic";

const PAINTS: [string, string][] = [["#a81a16", "#e0d2b2"], ["#1d5f9c", "#e6e0d0"], ["#d8a21c", "#2a2724"], ["#1f6b4a", "#c9a37a"], ["#e6e1d3", "#8f2a22"], ["#c4581c", "#ece3cf"], ["#5aa3ae", "#f0ead8"]];

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), print = await prints(), kit = close(ctx, print.map);
  await ctx.rest();
  group.name = "course"; near.name = "near"; far.name = "far";
  group.add(near, far);
  await ctx.rest();
  const add = (to: T.Group, name: string, g: T.BufferGeometry, cast = true) => { const m = new T.Mesh(g, kit); m.name = `course-${name}`; m.castShadow = cast; m.receiveShadow = true; to.add(m); return m; };
  const way = shape((s) => { road(s); path(s); });
  await ctx.rest();
  add(near, "road", way);
  await ctx.rest();
  add(near, "island", shape((s) => { railing(s); island(s, print.at.sign, print.at.board); }));
  await ctx.rest();
  add(far, "road-far", way, false);
  await ctx.rest();
  const cards = planting(ctx.low), wood = screen(ctx, cards), back = new T.Mesh(wood.geometry, wood.material);
  await ctx.rest();
  wood.name = "course-trees"; back.name = "course-trees-far";
  back.frustumCulled = false;
  near.add(wood); await ctx.rest(); far.add(back);

  await ctx.rest();
  const traffic = new Traffic(), cars = new Fittings(), frames = Array.from({ length: COUNT }, () => new T.Group()), mine = frames[MINE], eye = ctx.camera.position;
  await ctx.rest();
  const close2 = () => eye.distanceToSquared(mine.position) < 45 ** 2;
  for (const [i, f] of frames.entries()) {
    await ctx.rest();
    f.rotation.order = "YXZ";
    group.add(f);
    const [paint, trim] = PAINTS[i % PAINTS.length], plate = print.at[`plate${i}`];
    if (i === MINE) cars.add("mine", f, shape((s) => { body(s, paint, trim, plate, true); dash(s, print.at); }));
    else cars.add(`car${i}`, f, shape((s) => { body(s, paint, trim, plate, false); if (i % 5) rider(s, -0.21, i % 3 ? 1 : 0.84, i * 5 + 1); if (i % 3) rider(s, 0.22, i % 2 ? 0.8 : 0.96, i * 3 + 2); }));
  }
  await ctx.rest();
  const wheels = [-1, 1].map((e) => { const w = cars.add(`front${e}`, mine, shape((s) => frontWheel(s, e))); w.position.set(e * WHEELS.x, 0, WHEELS.front); return w; });
  await ctx.rest();
  const tilt = new T.Group(), rim = cars.add("helm", tilt, shape((s) => helm(s, [0, 0, 0], true)).rotateX(-(Math.PI / 2 - HELM_TILT)));
  await ctx.rest();
  tilt.position.set(...HELM);
  await ctx.rest();
  tilt.rotation.x = Math.PI / 2 - HELM_TILT;
  const foot = cars.add("pedal", mine, shape(pedal), close2);
  await ctx.rest();
  foot.position.set(...PEDAL);
  await ctx.rest();
  mine.add(tilt);
  await ctx.rest();
  const needle = new T.Group(), arrow = cars.add("needle", needle, shape((s) => hand(s, 0.04)), close2);
  await ctx.rest();
  needle.position.set(0.035, 0.527, -0.258);
  await ctx.rest();
  needle.rotation.x = Math.PI / 2 - 0.5;
  mine.add(needle);
  await ctx.rest();
  near.add(cars.bake("course-cars", kit));
  await ctx.rest();
  cars.mesh.userData.moves = true;
  const pane = shape(glass), panes = new T.InstancedMesh(pane, new T.MeshStandardMaterial({ color: "#a9bcc0", transparent: true, opacity: 0.16, roughness: 0.06, side: T.DoubleSide, depthWrite: false }), COUNT);
  await ctx.rest();
  panes.name = "course-glass"; panes.frustumCulled = false; panes.userData.moves = true;
  near.add(panes);

  await ctx.rest();
  const person = new Person(), hands = new T.Group();
  await ctx.rest();
  hands.name = "course.car.hands"; hands.visible = false;
  mine.add(hands);
  await ctx.rest();
  const wheel: Control = { id: "course.wheel", kind: "dial", object: rim, grip: rim, min: -1, max: 1, rest: 0, value: 0, live: true, set(v) { this.value = Math.min(1, Math.max(-1, v)); traffic.wheel = this.value; } };
  const gas: Control = { id: "course.pedal", kind: "lever", object: foot, grip: foot, min: -1, max: 1, rest: 0, value: 0, live: true, set(v) { this.value = Math.min(1, Math.max(-1, v)); traffic.pedal = this.value; } };
  const press = (id: string, object: T.Object3D, act: (on: boolean) => void): Control => ({ id: `course.${id}`, kind: "button", object, grip: object, min: 0, max: 1, rest: 0, value: 0, live: true, set(v) { const was = this.value; this.value = v; if (v > 0.5 !== was > 0.5) act(v > 0.5); } });
  const brake = press("brake", foot, (on) => { traffic.brake = on; }), horn = press("horn", rim, (on) => { if (on) honk(false, 0.7); });
  const seat: Spot & { words: string } = {
    id: "course.car", words: "to drive", kind: "seat", frame: mine, eye: EYE as V3, yaw: 0, pitch: -0.14, swing: [2.4, 0.9], from: [1.7, 0.13, 0.3], reach: 1.2, axis: "course.pedal", turn: "course.wheel", keys: { " ": "course.brake", h: "course.horn" }, controls: [wheel, gas, brake, horn], hands,
    free: () => traffic.docked || Math.abs(traffic.mine.v) < 0.06, enter() { traffic.aboard = true; traffic.home = false; }, leave() { traffic.aboard = traffic.brake = false; left = 0; wheel.set(0); gas.set(0); },
  };
  const rides: Rides = { spots: [seat], floors: floors(), lots: [lot] };
  await ctx.rest();
  const at = new T.Vector3(), rests = [new T.Matrix4(), new T.Matrix4()], turned = new T.Matrix4(), face = new T.Matrix4();
  await ctx.rest();
  let shown = 0, spun = 0, pressed = 0, left = 0;
  const pose = (dt: number) => {
    traffic.cars.forEach((c, i) => {
      const f = frames[i], off = c.off + (i === MINE ? bay(c.s) : 0), [x, y, z] = spotAt(c.s, off), slip = i === MINE ? Math.atan2(bay(c.s + 0.8) - bay(c.s - 0.8), 1.6) : 0;
      f.position.set(x, y + (i === MINE ? traffic.bump * 0.012 * Math.sin(ctx.time * 60) * (ctx.calm ? 0 : 1) : 0), z);
      f.rotation.set(slope(c.s) - c.pitch * -1, LINE.yaw(c.s) + Math.PI + c.yaw - slip, c.tilt);
      f.updateMatrixWorld(true);
      panes.setMatrixAt(i, f.matrixWorld);
    });
    panes.instanceMatrix.needsUpdate = true;
    const k = Math.min(1, dt * 12);
    spun += (wheel.value * 1.25 - spun) * k;
    pressed += (gas.value - pressed) * k;
    shown += (Math.abs(traffic.mine.v) * 3.6 - shown) * Math.min(1, dt * 6);
    rim.rotation.y = spun;
    wheels.forEach((w) => { w.rotation.y = spun * 0.28; });
    foot.rotation.x = -0.5 - Math.max(0, pressed) * 0.3 + Math.max(0, -pressed) * 0.12;
    arrow.rotation.y = 2.094 - 4.189 * Math.min(1, shown / 20);
  };
  const people = (dt: number) => {
    const on = hands.visible || eye.distanceToSquared(at.set(...EYE).applyMatrix4(mine.matrixWorld)) < 0.02;
    person.group.visible = on;
    if (!on) return;
    person.sit(mine, EYE as [number, number, number], false, true);
    rests.forEach((m, i) => {
      const a = (i ? 1 : -1) * 1.25 - spun * 0.8;
      m.makeTranslation(...HELM).multiply(turned.makeRotationX(Math.PI / 2 - HELM_TILT)).multiply(turned.makeRotationY(-a)).multiply(turned.makeTranslation(0, 0, -HELM_R)).multiply(turned.makeRotationY((i ? 1 : -1) * 0.6)).multiply(face.makeRotationX(-(Math.PI / 2 - HELM_TILT) * 0.75));
    });
    person.turn(ctx.camera);
    person.update(dt, rests, ctx.calm ? 0 : Math.sin(ctx.time * 1.55) * 0.002);
  };
  pose(1);
  await ctx.rest();
  cars.follow();
  await ctx.rest();
  return {
    group, rides, solids, course: traffic, top: TOP,
    after() { person.dress(ctx); },
    update(dt: number) {
      if (!traffic.aboard && !traffic.docked) { // left on the road: once its driver has walked off it goes home, so it never holds up the rest
        const me = (ctx.parts.drive as unknown as { foot?: { here: () => V3 } } | undefined)?.foot?.here(); left = me && Math.hypot(me[0] - mine.position.x, me[2] - mine.position.z) > 7 ? left + dt : 0; if (left > 5) traffic.home = true; if (left === 0) traffic.home = false;
        if (!near.visible) { Object.assign(traffic.mine, { s: BERTH, v: 0, off: 0 }); traffic.home = false; }
      } else traffic.home = false;
      if (!near.visible && !traffic.aboard) return;
      const n = Math.max(1, Math.ceil(dt / 0.04));
      for (let i = 0; i < n && dt > 0; i++) traffic.step(dt / n, ctx.calm);
      pose(dt);
      people(dt);
      cars.follow();
    },
  };
};
