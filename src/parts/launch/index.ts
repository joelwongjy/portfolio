import * as T from "three";

import { cave, LAMPS } from "../../core/cave";
import { shots } from "../../core/shots";
import type { Control, Deed, Rides, Spot, V3 } from "../../core/rides";
import type { Build } from "../../core/types";
import { Soup } from "../moat/kit";
import type { Rider } from "../people";
import { buildDesk, button, lever, onPanel } from "../stations/desk";
import { buildMaterial } from "../track/mats";
import { bay, POSTS } from "./bay";
import { catwalk, heavens, lifts, sparks, track, wonder } from "./course";
import { Kit, M, material, type Lamp, type Time } from "./kit";
import { COUNT, Motion } from "./motion";
import { makeParties } from "./party";
import { frame, HEART, LENGTH, point, RAIL, S, type V } from "./path";
import { DESK, FOOT, doorway, EDGE, floors, G, L, lots, LOW, ROWS, SHIFT, TURN, W3, WAY } from "./plan";
import { BOX, print } from "./print";
import { corridors, exit, FRAMES, lanes, lobby, porch, WALL } from "./queue";
import { makeSnap, pane } from "./snap";
import { BAR, CAR, car, HINGE, lap } from "./train";
import { makeVoice } from "./voice";

type Zone = "hall" | "bay" | "exit" | "ride";
type Foot = { here: () => V3; s: { mode: string; spot: { id: string } | null; at: { floor: { id: string } | null } } };
const AMBIENT: Record<Zone, V> = { hall: [0.12, 0.115, 0.13], bay: [0.065, 0.055, 0.15], exit: [0.11, 0.105, 0.12], ride: [0.02, 0.026, 0.055] };

const FILL: Record<Zone, number> = { hall: 2, bay: 3, exit: 2, ride: 1.5 };

export const build: Build = async (ctx) => {
  const rest = () => ctx.rest(), low = ctx.low, group = new T.Group(), map = print();
  group.name = "launch"; group.position.set(G[0], 0, G[1]); group.rotation.y = TURN; const yard = new T.Group(); yard.position.set(0, LOW, SHIFT); group.add(yard); group.updateMatrixWorld(true);
  const t: Time = { time: { value: 0 }, run: { value: 0 }, flash: { value: 0 }, work: { value: 0 }, live: { value: 0 }, gate: { value: new T.Vector3(1, 1, 1) } };
  const solid = material(t, map, { low }), moving = material(t, map, { low, moving: true }), lamps: Record<Zone, Lamp[]> = { hall: [], bay: [], exit: [], ride: [] };
  await rest();
  const add = async (name: string, zone: Zone, draw: ((k: Kit) => void | Promise<void>)[], o: { cell?: number; order?: number } = {}) => {
    const k = new Kit(AMBIENT[zone]); if (low) k.cell = 1.3; if (o.cell) k.cell = o.cell;
    for (const d of draw) { await d(k); await rest(); }
    lamps[zone].push(...k.lamps);
    const m = new T.Mesh(await k.geometry(rest), solid); m.name = `launch-${name}`; m.renderOrder = o.order ?? 0; group.add(m); await rest();
    return m;
  };
  const front = await add("front", "hall", [lobby, corridors, porch]), inner = await add("lanes", "hall", [lanes]), room = await add("bay", "bay", bay), back = await add("exit", "exit", [exit]);
  const rails = await add("track", "ride", low ? [(k) => track(k, low)] : [(k) => track(k, low), catwalk], { order: 905, cell: 9 }), tunnels = await add("lifts", "ride", [lifts], { order: 905 }), sky = await add("sky", "ride", [(k) => heavens(k, low)], { order: 904, cell: 99 });
  const dust = sparks(low ? 1400 : 3200), points = new T.Points(new T.BufferGeometry().setAttribute("position", new T.BufferAttribute(dust.at, 3)).setAttribute("tone", new T.BufferAttribute(dust.hue, 3)).setAttribute("size", new T.BufferAttribute(dust.size, 1)), new T.ShaderMaterial({
    uniforms: { uTime: t.time, uWork: t.work, uTall: { value: 1 } },
    vertexShader: "attribute vec3 tone; attribute float size; uniform float uTime, uTall, uWork; varying vec3 v; void main() { vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; float px = size * projectionMatrix[1][1] * uTall / max(0.4, -p.z), s = clamp(px, 1.6, 9.0); gl_PointSize = s; v = tone * min(1.0, px * px / (s * s) + 0.12) * (0.75 + 0.25 * sin(uTime * (0.7 + size * 40.0) + position.x * 9.0)) * 2.6 * (1.0 - uWork); }",
    fragmentShader: "varying vec3 v; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; gl_FragColor = vec4(v * (1.0 - d * d), 1.0); }",
  }));
  points.name = "launch-stars"; points.renderOrder = 906; points.frustumCulled = false; group.add(points);
  await rest();

  const movers = async (name: string, draw: (k: Kit) => void, count: number, order = 905) => { const k = new Kit(); k.cell = 9; draw(k); await rest(); const m = new T.InstancedMesh(await k.geometry(rest, false), moving, count); m.name = `launch-${name}`; m.frustumCulled = false; m.renderOrder = order; m.userData.moves = true; m.instanceMatrix.setUsage(T.DynamicDrawUsage); group.add(m); await rest(); return m; };
  const leads = await movers("lead", car(true), COUNT + 1), tails = await movers("tail", car(false), COUNT + 1), laps = await movers("laps", lap, COUNT * 6 + 6);
  { const f = frame(S.stop, new T.Matrix4()), a = f.clone().setPosition(-7.6, LOW + RAIL, 28.1 + SHIFT), b = f.clone().setPosition(-7.6 - CAR.step, LOW + RAIL, 28.1 + SHIFT); leads.setMatrixAt(COUNT, a); tails.setMatrixAt(COUNT, b); [a, b].forEach((m, c) => CAR.rows.forEach((z, r) => laps.setMatrixAt(COUNT * 6 + c * 3 + r, new T.Matrix4().makeTranslation(HINGE[0], HINGE[1], z + HINGE[2]).premultiply(m)))); }
  const leaf = await movers("gates", (k) => { k.use({ c: "#8f929e", rough: 0.25, mode: M.brushed }); k.pod(0.25, 0.52, 0, 0.48, 0.62, 0.05, 0.02); k.use({ c: "#5f86ff", glow: 2 }); k.box(0.05, 0.45, 0.8, 0.82, -0.027, 0.027); k.use({ c: "#c6c9d2", rough: 0.2, mode: M.rail }); k.pipe([[0.02, 0.12, 0], [0.02, 0.9, 0], [0.46, 0.9, 0], [0.46, 0.12, 0]], 0.016, 8); }, 12, 0);
  yard.add(leaf);
  const slide = await movers("doors", (k) => { k.use({ c: "#aeb2ba", rough: 0.28, mode: M.brushed }); k.box(0.01, 1.2, 0, 2.31, -0.03, 0.03); k.use({ c: "#10131a", rough: 0.12 }); k.box(0.24, 0.98, 1.15, 2.05, -0.034, 0.034); k.use({ c: "#e3e5ea", rough: 0.2 }); k.box(0.1, 0.16, 0.85, 1.5, -0.07, 0.07); }, 2, 0);
  const dir = (s: number) => point(s + 1).sub(point(s - 1)).normalize(), v3 = (p: T.Vector3) => p.toArray() as V, ahead = dir(S.top - 3), off = dir(S.top + 9).setY(0);
  const swirl = point(S.top + 9); { const way = off.clone().multiplyScalar(15).add(new T.Vector3(off.z * -8, 0.4, off.x * 8)); let k = 1; while (k > 0.3 && Math.hypot(swirl.x + way.x * k, swirl.z + way.z * k - HEART) > 21) k -= 0.02; swirl.addScaledVector(way, k); }
  const wonders = (await Promise.all(([
    [S.two - 5, S.three - 14, v3(point(S.twoTop).addScaledVector(dir(S.twoTop - 8).setY(0.12), 7)), v3(point(S.two)), 2.3, M.galaxy, "#ff3d8a", 1.6, 0.35],
    [S.three - 16, S.top + 5, v3(point(S.top).addScaledVector(ahead.setY(0.17), 12.5)), v3(point(S.three)), 13, M.nebula, "#5fa0ff", 1.1, 0],
    [S.top - 1, S.top + 46, v3(swirl), v3(point(S.top + 5)), 5, M.galaxy, "#9a7cff", 1.0, 0.5],
  ] as [number, number, V, V, number, number, string, number, number][]).map(async ([a, b, at, from, ...look]) => { const k = new Kit(); k.cell = 9; wonder(k, at, from, ...look); const m = new T.Mesh(await k.geometry(rest, false), solid); m.name = "launch-wonder"; m.renderOrder = 907; m.visible = false; group.add(m); return { m, a, b }; })));
  await rest();

  const steel = buildMaterial(ctx), stand = new T.Group(), body = new Soup(), waste = new Soup();
  stand.name = "launch.desk"; stand.position.set(DESK.x, 0, DESK.z - 0.35); stand.rotation.y = Math.PI; yard.add(stand);
  buildDesk(body, waste, "board", 0.5);
  stand.add(Object.assign(new T.Mesh(body.geometry(), steel), { name: "launch-desk" }));
  { const k = new Kit(), a = onPanel(0, 0.2325, 0.005), up = onPanel(0, 1), o = onPanel(0, 0); k.cell = 9; k.use({ c: "#fff", mode: M.print, glow: 0.35 }); k.card(a, [1, 0, 0], [0, up[1] - o[1], up[2] - o[2]], 1.02, 0.462, BOX.desk); stand.add(Object.assign(new T.Mesh(await k.geometry(rest, false), moving), { name: "launch-plate" })); }
  await rest();

  const motion = new Motion(), voice = makeVoice(), mats = Array.from({ length: COUNT * 2 }, () => new T.Matrix4()), world = mats.map(() => new T.Matrix4()), m4 = new T.Matrix4(), q4 = new T.Matrix4();
  motion.running = !ctx.calm;
  const seats = [0, 1].map((i) => { const g = new T.Group(); g.name = `launch.car${i}`; g.matrixAutoUpdate = false; group.add(g); return g; });
  const palms = seats.map((g, c) => CAR.rows.map((z, r) => [-1, 1].map((e) => { const o = new T.Object3D(); o.name = `palm${c}${r}${e}`; o.position.set(-CAR.seat + e * 0.15, BAR[1] + 0.012, z + BAR[2]); g.add(o); return o; }) as [T.Object3D, T.Object3D]));
  const raised = seats.map((g, c) => CAR.rows.map((z, r) => [-1, 1].map((e) => { const o = new T.Object3D(); o.name = `high${c}${r}${e}`; o.position.set(-CAR.seat + e * 0.2, 1.57, z - 0.2); o.rotation.set(Math.PI / 2 - 0.18, 0, 0); o.userData.open = true; g.add(o); return o; }) as [T.Object3D, T.Object3D]));
  const snap = makeSnap(ctx), wall = FRAMES.map(([dz, y, w, h], i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), pane(map, BOX.board, t.time)); m.name = `launch-photo${i}`; m.position.set(WAY.x0 + 0.145, y, WALL + dz); m.rotation.y = Math.PI / 2; m.visible = false; group.add(m); return m; });
  let high = false, taken = 0;
  const shown = () => (motion.held >= 0 ? motion.held : motion.ready >= 0 ? motion.ready : 0);
  const place = () => {
    motion.trains.forEach((tr, i) => {
      frame(tr.s, mats[i * 2]); frame(tr.s - CAR.step, mats[i * 2 + 1]);
      leads.setMatrixAt(i, mats[i * 2]); tails.setMatrixAt(i, mats[i * 2 + 1]);
      for (let c = 0; c < 2; c++) for (let r = 0; r < 3; r++) laps.setMatrixAt(i * 6 + c * 3 + r, m4.makeRotationX(-(1 - tr.bar) * 0.95).setPosition(HINGE[0], HINGE[1], CAR.rows[r] + HINGE[2]).premultiply(mats[i * 2 + c]));
    });
    for (const o of [leads, tails, laps]) o.instanceMatrix.needsUpdate = true;
    const at = shown();
    seats.forEach((g, c) => { g.matrix.copy(mats[at * 2 + c]); g.matrix.decompose(g.position, g.quaternion, g.scale); g.matrixWorldNeedsUpdate = true; g.updateMatrixWorld(true); });
    mats.forEach((m, i) => world[i].multiplyMatrices(group.matrixWorld, m));
  };
  const parties = makeParties(yard, world, low);

  let door = 0, swing = 0, after = false, dash = false, haste = 1;
  const gated = () => swing > 0.7;
  const seat = (r: number): Spot => {
    const c = Math.floor(r / 3), z = CAR.rows[r % 3], bar = palms[c][r % 3], none: [null, null] = [null, null];
    return {
      id: `launch.seat${r}`, label: "Board", kind: "seat", frame: seats[c], eye: [-CAR.seat, CAR.eye, z + 0.02], yaw: 0, pitch: -0.17, swing: [1.9, 1.1], reach: 1.7, far: 3.1, hover: { up: 0.6, low: -0.46 }, sit: { drop: 0.27, reach: 0.5, back: 0.14 }, controls: [],
      get from(): V3 { return after ? [1.62, 0.42, z] : [-1.5, 0.42, z]; },
      get palms() { return motion.held >= 0 && motion.trains[motion.held].bar > 0.55 ? (high ? raised[c][r % 3] : bar) : none; },
      lift: { words: "Hands up", hold: (on) => { high = on; } },
      free: () => { const tr = motion.trains[motion.held >= 0 ? motion.held : motion.ready]; return Boolean(tr) && tr.still && tr.go < 0 && tr.wait > 0.9; },
      rush: { words: "Faster", press: () => { dash = !dash; }, pace: () => (motion.held >= 0 ? (motion.trains[motion.held].s > S.top && motion.trains[motion.held].s < S.home ? motion.trains[motion.held].v * (haste > 1.2 ? 1 : 0.62) : 0) : 0) },
      enter() { motion.held = motion.ready; after = false; dash = high = false; snap.warm(); if (motion.held >= 0) { const tr = motion.trains[motion.held]; tr.wait = 0.95; tr.go = -1; } voice.wake(); },
      leave() { motion.held = -1; dash = high = false; after = false; },
    };
  };
  const dispatch: Control = button(stand, "dispatch", 0, "#2f8a46", false, false, steel, { value: 0, live: () => motion.ready >= 0, set: (v) => { if (!v) return; hold.set(0); motion.asked = true; } });
  const hold: Control = button(stand, "hold", 1, "#a92a1f", true, true, steel, { value: 0, live: () => true, set: (v) => { motion.hold = v > 0; } });
  const lights = lever(stand, "lights", 2, "#d9a53a", steel, { value: 0, live: () => true, set: (v) => { t.live.value = v; } });
  const fists = [-0.2, 0.2].map((x) => { const o = new T.Object3D(); o.position.set(x, 0.985, -0.3); stand.add(o); return o; }) as [T.Object3D, T.Object3D];
  const desk: Spot = { id: "launch.desk", kind: "stand", frame: stand, eye: [0, 1.6, 0.18], yaw: 0, pitch: -0.4, swing: [1.9, 1], from: [0, 0, 0], reach: 0.9, controls: [dispatch, hold, lights], palms: fists, free: () => true, enter: () => voice.wake() };
  const copy: Deed = { id: "launch.photo", at: W3(WAY.x0 + 0.5, FRAMES[0][1], WALL), reach: 1.7, words: () => (snap.own && taken !== snap.number ? "Take your photo" : null), run: () => { taken = snap.number; void snap.print().then((blob) => { if (!blob) return; (ctx.parts.guest?.film as { add: (b: Blob, whole: boolean) => void } | undefined)?.add(blob, true); (ctx.parts.drive as unknown as { sound?: { play: (n: "paper", loud?: number) => void } } | undefined)?.sound?.play("paper", 0.5); }); } };
  const rides: Rides = { deeds: [copy], lots, spots: [...ROWS.map((_, r) => seat(r)), desk], floors: floors({ gates: gated, door: () => door > 0.6, closed: parties.solids }) };

  const eye = new T.Vector3(), all = Object.fromEntries(Object.entries(lamps).map(([z, list]) => [z, list.map((l) => ({ ...l, w: W3(...l.p) }))])) as Record<Zone, (Lamp & { w: V })[]>;
  const foot = () => (ctx.parts.drive as unknown as { foot?: Foot } | undefined)?.foot;
  const light = (zone: Zone, k0 = 1) => {
    const score = all[zone].map((l) => { const d2 = (l.w[0] - eye.x) ** 2 + (l.w[1] - eye.y) ** 2 + (l.w[2] - eye.z) ** 2; return { l, s: Math.max(...l.c) / (1 + d2 / (l.r * l.r)) }; }).sort((a, b) => b.s - a.s), floor = score[LAMPS]?.s ?? 0;
    for (let i = 0; i < LAMPS; i++) { const q = score[i], k = q ? Math.min(1, (q.s - floor) / (q.s * 0.35 + 1e-6)) * 1.5 * k0 : 0; if (q) cave.at[i].set(...q.l.w, q.l.r); cave.hue[i].set(q ? q.l.c[0] * k : 0, q ? q.l.c[1] * k : 0, q ? q.l.c[2] * k : 0, 0); }
    const w = t.work.value * 0.7; [cave.state.y, cave.state.z, cave.state.w] = AMBIENT[zone].map((v, i) => v * FILL[zone] + (zone === "bay" ? 0.035 : 0) + w * [0.95, 0.9, 0.78][i]);
  };
  const Y = new T.Matrix4(), film = new Float32Array(COUNT);
  const snapshot = (train: number, c: number, own: boolean) => shots.push(() => snap.expose({
    car: world[train * 2 + c], lead: c === 0, mine: own,
    dress() {
      const all = [rails, leads, tails, laps, tunnels, sky, points, room, back, slide, front, inner] as T.Object3D[], was = all.map((o) => o.visible), gate = t.gate.value.z, flash = t.flash.value;
      all.forEach((o, i) => { o.visible = i < 7; }); wall.forEach((o) => { o.visible = false; }); t.gate.value.z = 1; t.flash.value = 0.12;
      return () => { all.forEach((o, i) => { o.visible = was[i]; }); t.gate.value.z = gate; t.flash.value = flash; };
    },
  }));
  let zone: Zone = "hall", left = 0, shotAt = -9, was = 0;
  const update = (dt: number) => {
    ctx.camera.getWorldPosition(eye);
    const [x, z] = L(eye.x, eye.z), f = foot(), here = f?.here() ?? [eye.x, eye.y, eye.z], [hx, hz] = L(here[0], here[2]), afoot = Boolean(f) && f!.s.mode !== "ride", floor = afoot ? f!.s.at.floor?.id ?? "" : "", sat = afoot ? f!.s.spot?.id ?? "" : "", riding = sat.startsWith("launch.seat");
    const close = Math.hypot(hx - doorway(0, 0)[0], hz - doorway(0, 0)[1]) < 2.4 && here[1] < 1.5 && here[1] > -0.9;
    door += Math.max(-dt * 1.4, Math.min(dt * 1.4, (close ? 1 : 0) - door));
    const low1 = floor.replace("launch.", ""), ours = floor.startsWith("launch."), inPort = z > 39.8 && z < 48.2 && x < (cave.deep ? 7.4 : 6.8) && x > -12.2 && eye.y > FOOT && eye.y < 9.3, inRoom = z > 47.8 && z < 65 && x > -17.6 && x < 17.7 && eye.y < 4.5, inWay = z > 13.3 && z <= 47.9 && x > -17.6 && x < -15 && eye.y < 2;
    const down = ["balcony", "ramp", "load", "exit", "down", "under", "up", "lane", "turn"].includes(low1);
    const deep = riding || sat === "launch.desk" || down || (low1 === "port" && inPort) || (low1 === "way" ? door < 0.02 && z > 6 : !ours && (inPort || inRoom || inWay));
    cave.deep = deep;
    zone = inWay || x < -13.6 ? "exit" : inRoom && z > 48 ? (z < 50.4 && x > 13.9 ? "hall" : "bay") : "hall";
    if (riding && motion.held >= 0) { const s = motion.trains[motion.held].s; zone = s > S.door - 12 && s < S.back - 1.5 ? "ride" : "bay"; }
    const show = (ctx.parts.tunnel?.find as (() => number) | undefined)?.() ?? -1, passing = !deep && show > 500;
    cave.state.x = deep ? 2 : Math.hypot(x, z - 2) < 60 && !passing ? 1 : 0;
    cave.hush = deep ? 1 : 0;
    front.visible = (!deep || zone === "hall") && Math.hypot(x, z) < 160; inner.visible = deep && zone !== "ride";
    back.visible = slide.visible = Math.hypot(x + 14, z - 8) < 110 && zone !== "ride" && (!deep || zone !== "hall");
    const at = riding && motion.held >= 0 ? motion.trains[motion.held].s : 0;
    room.visible = leaf.visible = stand.visible = deep && (zone !== "ride" || at > S.slow - 5 || at < S.door + 6);
    rails.visible = leads.visible = tails.visible = laps.visible = deep || passing; tunnels.visible = deep || passing; sky.visible = points.visible = deep && zone === "ride";
    if (dt <= 0) { place(); }
    if (!deep && !passing) return;
    haste += ((dash && motion.held >= 0 ? 1.55 : 1) - haste) * Math.min(1, dt * 1.5); motion.pace = haste;
    const bz = hz - SHIFT, lane = bz > 28.95 && bz < 30.2 && Math.abs(hx) < 4 && floor === "launch.load"; motion.guard = lane;
    motion.crowd = motion.held < 0 && bz > 25 && bz < 30 && Math.abs(hx) < 7;
    const open = motion.open;
    left = Math.min(0.25, left + dt);
    motion.done = after;
    while (left > 1 / 120) { const h = Math.min(left, 1 / 60); motion.step(h); motion.guard ||= lane; left -= h; }
    if (hold.value > 0.5 !== motion.hold) hold.set(motion.hold ? 1 : 0);
    if (open && !motion.open) voice.clunk();
    swing += Math.max(-dt * 1.6, Math.min(dt * 1.3, (motion.open ? 1 : 0) - swing));
    place();
    for (let i = 0; i < 6; i++) for (const e of [0, 1]) { const a = POSTS[i] - 0.09, b = POSTS[i + 1] + 0.09, w = (a - b) / 2 / 0.5, ang = swing * swing * (3 - 2 * swing) * 1.45; leaf.setMatrixAt(i * 2 + e, m4.makeTranslation(e ? b : a, 0, EDGE.load - 0.52).multiply(Y.makeRotationY(e ? -ang : Math.PI + ang)).multiply(q4.makeScale(w * 0.98, 1, 1))); }
    leaf.instanceMatrix.needsUpdate = true;
    const mine = motion.held >= 0 ? motion.trains[motion.held] : null;
    t.time.value = (t.time.value + dt) % 3600; t.run.value = (t.run.value + dt * 0.9) % 1000;
    t.work.value += ((t.live.value > 0.5 ? 1 : 0) - t.work.value) * Math.min(1, dt * 3);
    (points.material as T.ShaderMaterial).uniforms.uTall.value = ctx.renderer.domElement.height * 0.5;
    if (mine) {
      if (was < S.home + 6 && mine.s >= S.home + 6 && mine.s - was < 5) { shotAt = ctx.time; const c = Math.floor(Number(sat.replace("launch.seat", "")) / 3) || 0; snapshot(motion.held, c, true); }
      if (mine.s > S.top) after = true; else if (mine.s > S.door && mine.s < S.one) after = false;
      was = mine.s;
    }
    t.flash.value = Math.max(0, 1 - (ctx.time - shotAt) * 2.6) ** 2 * (ctx.calm ? 0.5 : 2.4);
    const spot = riding && mine ? mine.s : -1, ease = (axis: "x" | "y" | "z", on: boolean) => { const g = t.gate.value; g[axis] += ((on ? 1 : 0) - g[axis]) * Math.min(1, dt * 6); };
    ease("x", spot < S.oneTop + 9); ease("y", spot < 0 || (spot > S.oneTop && spot < S.three)); ease("z", spot < 0 || spot > S.home - 26);
    for (const w of wonders) w.m.visible = deep && zone === "ride" && Boolean(mine) && mine!.s > w.a && mine!.s < w.b;
    light(zone);
    voice.hear({ on: riding && Boolean(mine) && !(mine!.still && mine!.go < 0), near: zone === "bay" ? 1 : 0.25, v: mine?.v ?? 0, s: mine?.s ?? 0, back: 0 }, dt);
    motion.trains.forEach((tr, i) => { const d = tr.s - (S.home + 6); if (i !== motion.held && film[i] < 0 && d >= 0 && d < 3) { const p = parties.all.find((o) => o.state === "ride" && o.train === i); if (p) snapshot(i, p.size === 6 && p.t % 2 > 1 ? 1 : 0, false); } film[i] = d; });
    wall.forEach((m, i) => { m.visible = back.visible; if (!m.visible) return; const look = snap.look(i), u = m.material.uniforms; u.map.value = look ?? map; u.live.value = look ? 1 : 0; });
    const list = parties.step(dt, motion, deep);
    if (deep) (ctx.parts.people?.troupe as ((l: Rider[], dt: number) => void) | undefined)?.(list, dt);
  };
  const doors = () => { const k = door * door * (3 - 2 * door); for (const e of [0, 1]) { const [px, pz] = doorway((e ? -1 : 1) * k * 1.16, 0.0); slide.setMatrixAt(e, m4.makeTranslation(px, 0.012, pz).multiply(Y.makeRotationY(e ? Math.PI + 0.576 : 0.576))); } slide.instanceMatrix.needsUpdate = true; };
  place(); doors(); light("hall");
  const launch = {
    snap, wall, raise: (on: boolean) => { high = on; }, t, motion, parties, S, LENGTH, point: (s: number) => W3(...(point(s).toArray() as V)),
    seek(s: number, v = 0) { const i = motion.held >= 0 ? motion.held : 0, tr = motion.trains[i], d = s - tr.s; motion.trains.forEach((o, j) => { if (j !== i) o.s = (o.s + d + LENGTH * 2) % LENGTH; }); Object.assign(tr, { s, v, still: false, bar: 1, go: -1 }); was = s; place(); },
    work: (on: boolean) => (lights as unknown as { set: (v: number) => void }).set(on ? 1 : 0),
  };
  return { group, rides, launch, update(dt: number) { update(dt); doors(); } };
};
