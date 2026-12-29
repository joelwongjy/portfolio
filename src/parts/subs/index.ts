import * as T from "three";

import { later } from "../../core/quarry";
import type { Control, Floor, Lot, Spot } from "../../core/rides";
import type { Build, Solid } from "../../core/types";
import { Soup } from "../moat/kit";
import { makeHands } from "../stations/desk";
import { buildMaterial } from "../stations/mats";
import { buildConsole, buildHull, buildInside, buildLever, buildNeedle, buildWheel, CONSOLE, DECK, FLOOR, HATCH, PORT_Y, PORTS } from "./boat";
import { caved, DIVE, HOME, LANE, LONG, may, must, QUAY_YAW, quay, SILL, WAY, WL } from "./plan";
import { buildSea } from "./sea";
import { cabinMaterial, glassMaterial, look, ORDER } from "./water";

const TOP = 2.25, clamp = T.MathUtils.clamp, damp = T.MathUtils.damp;
type Hull = { uHull: { value: T.Vector4 }; uHullSize: { value: T.Vector2 } };

export const build: Build = async (ctx) => {
  const group = new T.Group(), boat = new T.Group(), shore = new T.Group();
  await ctx.rest();
  group.name = "subs"; boat.name = "subs-boat"; shore.name = "subs-shore";
  boat.rotation.order = "YXZ";
  const sea = buildSea(ctx, await later(ctx.low).subs);
  await ctx.rest();
  group.add(boat, shore, sea.group);
  await ctx.rest();
  const solid = buildMaterial(ctx), paint = buildMaterial(ctx, true), cabin = cabinMaterial(ctx), clear = glassMaterial();
  await ctx.rest();
  paint.transparent = true;
  const add = (to: T.Object3D, name: string, k: Soup, m: T.Material, order: number, shadow = false) => { const mesh = new T.Mesh(k.geometry(), m); mesh.name = name; mesh.renderOrder = order; mesh.receiveShadow = shadow; to.add(mesh); return mesh; };
  const soup = (draw: (k: Soup) => void) => { const k = new Soup(); draw(k); return k; };
  const outer = new Soup(), pane = new Soup(), inner = new Soup(), port = new Soup();
  await ctx.rest();
  buildHull(outer, pane); await ctx.rest(); buildInside(inner, port); await ctx.rest(); buildConsole(inner);
  await ctx.rest();
  const hull = add(boat, "hull", outer, paint, ORDER.hull, true), rooms = new T.Group();
  await ctx.rest();
  boat.add(rooms);
  await ctx.rest();
  add(rooms, "cabin", inner, cabin, ORDER.cabin); await ctx.rest(); add(rooms, "ports", port, clear, ORDER.glass); await ctx.rest(); add(boat, "panes", pane, clear, ORDER.glass + 1);
  await ctx.rest();
  const lid = new T.Mesh(new T.PlaneGeometry(0.9, HATCH[1] - HATCH[0]).rotateX(Math.PI / 2).translate(0, DECK + 0.13, (HATCH[0] + HATCH[1]) / 2), new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, fog: false }));
  await ctx.rest();
  lid.renderOrder = ORDER.cabin; rooms.add(lid);

  await ctx.rest();
  const wheel = new T.Group(), arms = [-0.31, 0.31].map((x, i) => { const pivot = new T.Group(); pivot.position.set(x, CONSOLE[1] + 0.02, CONSOLE[2] - 0.02); pivot.rotation.x = 0.24; const arm = add(pivot, i ? "throttle" : "dive", soup((k) => buildLever(k, i ? "#a92a1f" : "#23262a")), cabin, ORDER.cabin); rooms.add(pivot); return arm; });
  await ctx.rest();
  wheel.position.set(0, 1.3, -1.32); await ctx.rest(); wheel.rotation.x = -0.42; rooms.add(wheel);
  await ctx.rest();
  const rim = add(wheel, "wheel", soup(buildWheel), cabin, ORDER.cabin);
  await ctx.rest();
  const needles = [-0.13, 0.13].map((x) => { const n = new T.Group(); n.position.set(x, 1.12, -1.56); n.rotation.x = 0.24; const m = add(n, "needle", soup(buildNeedle), cabin, ORDER.cabin); m.position.set(0, 0.031, -0.075); rooms.add(n); return m; });

  await ctx.rest();
  const hands = await makeHands(ctx), hold = new T.Group();
  await ctx.rest();
  await ctx.rest();
  await ctx.rest();
  hands.position.set(0, -0.973, 0.535); await ctx.rest(); hold.add(hands); await ctx.rest(); hold.visible = false; rim.add(hold);

  await ctx.rest();
  const now = { s: 0, speed: 0, side: 0, veer: 0, depth: 0, dive: 0, auto: false, seated: "" as "" | "helm" | "seat", wait: 0, docked: true, under: false };
  const control = (id: string, kind: Control["kind"], object: T.Object3D, min: number, max: number, rest: number | undefined, show: (v: number) => void): Control => { const c: Control = { id, kind, object, min, max, rest, value: rest ?? min, live: true, set(v) { c.value = clamp(v, min, max); show(c.value); } }; show(c.value); return c; };
  const throttle = control("throttle", "lever", arms[1], 0, 1, undefined, (v) => { arms[1].rotation.x = 0.42 - v * 0.95; });
  await ctx.rest();
  const helm = control("wheel", "dial", rim, -1, 1, 0, (v) => { rim.rotation.z = v * 1.15; });
  await ctx.rest();
  const dive = control("dive", "lever", arms[0], 0, 1, undefined, (v) => { arms[0].rotation.x = -0.42 + v * 0.9; });
  await ctx.rest();
  const grip = (c: Control, y: number) => { const o = new T.Object3D(); o.position.y = y; c.object.add(o); c.grip = o; };
  grip(throttle, 0.16); await ctx.rest(); grip(dive, 0.16);

  await ctx.rest();
  const settle = () => {
    const [x, y, z] = WAY.at(now.s, now.side), yaw = WAY.yaw(now.s) + Math.PI;
    const roll = ctx.calm ? 0 : Math.sin(ctx.time * 0.7) * 0.006, bob = ctx.calm ? 0 : Math.sin(ctx.time * 0.9) * 0.012 * (now.docked ? 0.4 : 1);
    boat.position.set(x, y - now.depth + bob, z);
    boat.rotation.set(-now.dive * 0.1, yaw - now.veer, roll);
    boat.updateMatrixWorld(true);
  };
  settle();

  await ctx.rest();
  const docked = () => now.docked, helmEye: [number, number, number] = [0, 1.66, -0.72];
  const spots: Spot[] = [
    { id: "subs.helm", chase: { up: 1, far: 10, low: -0.16, clear: () => now.depth < 0.3 }, kind: "stand", frame: boat, eye: helmEye, yaw: 0, pitch: -0.21, swing: [2.6, 0.9], from: [0.52, FLOOR, 0.35], reach: 1.0, axis: "throttle", turn: "wheel", words: "to climb to the helm", keys: { " ": "dive", c: "dive" }, controls: [throttle, helm, dive], hands: hold, free: () => true, enter: () => { now.seated = "helm"; now.auto = false; if (now.docked) throttle.set(0); }, leave: () => { now.seated = ""; now.auto = !now.docked; } },
    ...PORTS.slice(0, 3).map((z, i): Spot => ({ id: i === 1 ? "subs.seat" : `subs.seat${i}`, kind: "seat", frame: boat, eye: [0.6, PORT_Y + 0.05, z], yaw: -Math.PI / 2, pitch: -0.07, swing: [1.5, 0.8], from: [0.55, FLOOR, z], reach: 0.55, words: "to sit at the porthole", controls: [], free: () => true, enter: () => { now.seated = "seat"; now.auto = true; now.wait = 3; }, leave: () => { now.seated = ""; } })),
  ];
  await ctx.rest();
  const [z0, z1] = HATCH, plank = (s: number, w: number) => quay(HOME + s, w), line = (a: [number, number], b: [number, number]): Solid => ({ a, b }), S0 = SILL - 0.95, S1 = SILL + 0.45;
  const plankY = (w: number) => (w < 0 ? 0.03 : w < 0.32 ? 0.07 : 0.07 - (0.07 - (WL + DECK)) * clamp((w - 0.32) / 1.3, 0, 1));
  const across = (x: number, z: number) => { const [a, b] = quay(0, 0); return (x - a) * -0.4253 + (z - b) * -0.9051; };
  const floors: Floor[] = [
    { id: "subs.gang", frame: null, y: (x, z) => plankY(across(x, z)), edge: [plank(S0, -1.1), plank(S1, -1.1), plank(S1, LANE - 0.75), plank(S0, LANE - 0.75)], walls: [line(plank(S0, -0.7), plank(S0, LANE - 0.6)), line(plank(S1, -0.7), plank(S1, LANE - 0.6))] },
    { id: "subs.deck", frame: boat, y: DECK, edge: [[-1.0, 3.1], [0.45, 3.1], [0.45, 4.12], [-1.0, 4.12]], walls: [line([0.5, 1.2], [0.5, 4.12]), line([0.5, 4.12], [-1, 4.12]), line([-0.45, 3.0], [-0.45, 1.2])], open: docked },
    { id: "subs.steps", frame: boat, eye: 1.42, y: (_, z) => FLOOR + (DECK - FLOOR) * clamp((z - z0) / (z1 - z0), 0, 1), edge: [[-0.4, z0 - 0.05], [0.4, z0 - 0.05], [0.4, z1], [-0.4, z1]], get walls() { const sides = [line([-0.44, z0], [-0.44, z1]), line([0.44, z0], [0.44, z1])]; return now.docked ? sides : [...sides, line([-0.44, z0 + 0.7], [0.44, z0 + 0.7])]; } },
    { id: "subs.cabin", frame: boat, indoor: true, eye: 1.42, y: FLOOR, edge: [[-0.74, -3.15], [0.74, -3.15], [0.74, 1.12], [-0.74, 1.12]], walls: [line([0, -3.3], [0, 0.42]), line([-0.46, 1.32], [-0.9, 1.32]), line([0.46, 1.32], [0.9, 1.32])] },
  ];
  await ctx.rest();
  const lots: Lot[] = [{ id: "subs", at: [189.3, 0, -245.2], heading: -1.1, reach: 2.6, foot: [190.8, 0, -245.0] }];

  const g = new Soup(), RAIL = "#d8d3c2";
  await ctx.rest();
  g.put(...((): [number, number, number] => { const [x, z] = quay(HOME, 0); return [x, 0, z]; })(), QUAY_YAW, () => {
    const mid = (S0 + S1) / 2, wide = S1 - S0;
    g.paint({ c: "#8f8a7c", kind: 3, rough: 0.8 }).box(-(-0.55) - 0.95, 0.018, mid, 0.9, 0.03, wide, 0.008);
    g.paint({ c: "#6e7376", kind: 1, rough: 0.5 }).bar([0.3, 0.035, mid], [LANE - 0.98, WL + DECK - 0.03, mid], wide - 0.08, 0.07, 0.01);
    g.paint({ c: "#2b2f31", kind: 5 }); for (let i = 0; i < 6; i++) { const t = (i + 0.5) / 6; g.box(0.3 + t * (LANE - 1.3), 0.075 - t * 0.235, mid, 0.05, 0.012, wide - 0.14); }
    g.paint({ c: "#d9a514", kind: 1, rough: 0.5, vary: 0 }); g.box(0.33, 0.082, mid, 0.06, 0.012, wide - 0.1); g.box(LANE - 1.02, -0.118, mid, 0.06, 0.012, wide - 0.1);
    for (const z of [S0, S1]) { const y1 = WL + DECK; g.paint({ c: RAIL, kind: 1, rough: 0.4, vary: 0.03 }); for (const [y, r] of [[1.02, 0.024], [0.56, 0.015], [0.14, 0.015]]) { g.tube([[-0.75, y, z], [0.3, y + 0.05, z]], r, 8); g.tube([[0.3, y + 0.05, z], [LANE - 1.02, y + y1, z]], r, 8); } for (const x of [-0.75, 0.25, 0.95, LANE - 1.02]) { const y = x < 0.3 ? 0.03 : 0.07 - ((x - 0.3) / 1.33) * 0.23; g.tube([[x, y - 0.04, z], [x, y + 1.02, z]], 0.024, 8); g.turn([[0.026, 0], [0.026, 0.012], [0, 0.024]], [x, y + 1.015, z], 8); if (x < 0.3) g.turn([[0.06, 0], [0.06, 0.01], [0.03, 0.016]], [x, y - 0.03, z], 10); } }
  });
  await ctx.rest();
  const bridge = add(shore, "gangway", g, solid, 0, true); await ctx.rest(); bridge.castShadow = true;
  const solids: Solid[] = [line(plank(S0 - 0.25, -0.25), plank(S1 + 0.25, -0.25))];

  await ctx.rest();
  const eye = new T.Vector3(), local = new T.Vector3();
  await ctx.rest();
  let waves: Hull | null = null;
  const drive = (dt: number) => {
    const { s } = now, left = LONG - s, seat = now.auto;
    if (seat && now.docked) { now.wait -= dt; if (now.wait > 0 || !now.seated) return; }
    const want = seat ? 0.86 : throttle.value;
    if (now.docked && want < 0.04) return;
    now.docked = false;
    const goal = Math.min(want * 1.95, Math.sqrt(2 * 0.34 * Math.max(0, left - 0.01)) + 0.05, 0.5 + s * 0.22);
    now.speed += clamp(goal - now.speed, -dt * 0.7, dt * 0.42);
    now.s += now.speed * dt;
    const slack = Math.min(1, s / 14, left / 26), steer = seat ? 0 : helm.value;
    now.veer = damp(now.veer, -steer * 0.13 * slack * Math.min(1, now.speed), 1.6, dt);
    now.side = clamp(now.side + now.veer * now.speed * dt * 2.2, -0.85, 0.85);
    now.side = damp(now.side, 0, slack < 1 ? 1.2 : steer ? 0 : 0.12, dt);
    const deep = Math.max((seat ? 0.62 : dive.value) * may(s), must(s)) * DIVE, sink = clamp(deep - now.depth, -0.42, 0.42);
    now.dive = damp(now.dive, clamp(deep - now.depth, -1, 1) * 0.42, 1.2, dt);
    now.depth += sink * dt * (Math.abs(deep - now.depth) < 0.4 ? 1.6 : 1.25);
    if (now.s >= LONG - 0.03) { Object.assign(now, { s: 0, speed: 0, side: 0, veer: 0, depth: 0, dive: 0, docked: true, auto: false }); throttle.set(0); dive.set(0); }
  };
  return {
    group, solids, rides: { spots, floors, lots }, sub: now, seek: (s: number) => { Object.assign(now, { s, docked: s === 0, depth: Math.max(must(s), 0.62 * may(s)) * DIVE }); settle(); },
    update(dt) {
      if (dt > 0) drive(dt);
      settle();
      ctx.camera.getWorldPosition(eye);
      const far = eye.distanceTo(boat.position), seen = eye.x > 90 && eye.z < -190;
      boat.visible = shore.visible = seen;
      local.copy(eye); boat.worldToLocal(local);
      const within = Math.abs(local.x) < 1.1 && local.y > -1.3 && local.y < 0.63 && local.z > -4 && local.z < 2.4, tower = Math.abs(local.x) < 0.62 && Math.abs(local.z + 0.75) < 1.3 && local.y >= 0.63 && local.y < TOP;
      const under = within || (tower && eye.y < WL);
      now.under = sea.group.visible = under;
      hull.visible = !within; rooms.visible = seen && far < 16; lid.visible = under || now.depth > 0.05;
      (lid.material as T.MeshBasicMaterial).color.setRGB(...((now.docked ? [1.1, 1.35, 1.7] : [0.03, 0.04, 0.04]) as [number, number, number]));
      waves ??= (ctx.parts.track?.group.getObjectByName("water")?.userData.uniforms as Hull | undefined) ?? null;
      if (waves) { const yaw = boat.rotation.y; waves.uHull.value.set(boat.position.x, boat.position.z, Math.sin(yaw), Math.cos(yaw)); if (now.depth > 0.5) { waves.uHull.value.x += Math.sin(yaw) * -0.75; waves.uHull.value.y += Math.cos(yaw) * -0.75; } waves.uHullSize.value.set(...((seen ? (now.depth > 0.5 ? [0.57, 1.16] : [0.84, 4.5]) : [0, 0]) as [number, number])); }
      const cave = caved(now.s + 1);
      look.uCave.value = cave; look.uLamp.value = 0.55 + cave * 0.75; look.uDay.value = eye.y < WL ? 0 : 1;
      cabin.uniforms.uDay.value = within ? (now.docked ? 1 : 0) : eye.y < WL ? 0 : 1;
      paint.color.setRGB(...((under ? [0.22 - cave * 0.2, 0.5 - cave * 0.46, 0.55 - cave * 0.5] : [1, 1, 1]) as [number, number, number]));
      sea.bubbles.uniforms.uPlace.value.copy(boat.position); sea.bubbles.uniforms.uRush.value = damp(sea.bubbles.uniforms.uRush.value, now.speed > 0.1 && (Math.abs(now.dive) > 0.05 || now.s < 24) ? 1 : 0, 1.5, dt);
      needles[0].rotation.y = 2.2 - (now.depth / DIVE) * 3.6; needles[1].rotation.y = 2.2 - (now.speed / 1.95) * 3.6;
    },
  };
};
