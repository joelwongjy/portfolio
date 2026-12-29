import * as T from "three";

import type { Control, Rides, Spot } from "../../core/rides";
import type { Build, Solid } from "../../core/types";
import { Soup } from "../moat/kit";
import { stoneMaterial } from "../moat/mats";
import { wind } from "../grove/look";
import { makeHands } from "../stations/desk";
import { buildMaterial } from "../stations/mats";
import { buildBoat, buildLever, buildWheel, COLOURS, DOOR, EDGE, FLOOR, LEVER, TILT, WALLS, WHEEL } from "./boat";
import { River } from "./motion";
import { buildBeasts } from "./beasts";
import { buildCliff, buildFalls, buildMist, buildRuin } from "./ruin";
import { COVES, dockGap, FALL, ground, inward, near, REGION, TEMPLE, WATER, way, within } from "./plan";
import { buildPlants } from "./plants";
import { buildWater, clock, wakes } from "./water";

const STEP = 0.85;
const land = () => {
  const xs = REGION.map((p) => p[0]), zs = REGION.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.ceil((Math.max(...xs) - x0) / STEP) + 1, h = Math.ceil((Math.max(...zs) - z0) / STEP) + 1;
  const p: number[] = [], c: number[] = [], t: number[] = [], keep: boolean[] = [], idx: number[] = [], mud = new T.Color("#2e2a1a"), soil = new T.Color("#38331e"), green = new T.Color("#34421c"), dye = new T.Color();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + i * STEP, z = z0 + j * STEP, edge = inward(x, z), { q } = near(x, z), y = ground(x, z, q, edge);
    p.push(x, y, z); t.push(x / 1.5, z / 1.5); keep.push(edge > -0.9);
    dye.copy(mud).lerp(soil, T.MathUtils.smoothstep(q, 0, 1)).lerp(green, T.MathUtils.smoothstep(q, 0.5, 2) * (0.5 + 0.5 * Math.sin(x * 0.7) * Math.cos(z * 0.9)));
    const wet = q < 0.35 ? 0.5 : 1;
    c.push(dye.r * wet * 4.5, dye.g * wet * 4.5, dye.b * wet * 4.5);
  }
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, d = a + w, e = d + 1; if (keep[a] && keep[b] && keep[d] && keep[e]) idx.push(a, d, b, b, d, e); }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(t, 2)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};

// Plain earth lying lower than anything built, wherever the west of the park would otherwise be bare sky between a back wall and a hedge. Left out where the launches run, and over the stream, which lies deeper.
const earth = () => {
  const p: number[] = [], n: number[] = [], t: number[] = [], S = 3;
  for (const [x0, x1, z0, z1, y] of [[-157, -57.8, -218, 75, -0.62], [-73, -57.5, -346, -218, -0.62], [-157, -82, -346, -218, -0.62], [-58, -43.5, -131, 58, -0.3]]) for (let x = x0; x < x1; x += S) for (let z = z0; z < z1; z += S) {
    if (within(x, z) && near(x + S / 2, z + S / 2).q < 3.6) continue;
    const [u, v] = [Math.min(x1, x + S), Math.min(z1, z + S)];
    for (const [a, b] of [[x, z], [x, v], [u, z], [u, z], [x, v], [u, v]]) { p.push(a, y, b); n.push(0, 1, 0); t.push(a / 2.6, b / 2.6); }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(t, 2));
  return g;
};

export const build: Build = async (ctx) => {
  const group = new T.Group(), close = new T.Group(), far = new T.Group();
  await ctx.rest();
  group.name = "jungle"; close.name = "near"; far.name = "far";
  group.add(close, far);
  await ctx.rest();
  const soil = new T.Mesh(land(), new T.MeshStandardMaterial({ map: ctx.tex("green/tex/wood_chips_color.webp", { srgb: true }), normalMap: ctx.tex("green/tex/wood_chips_normal.webp"), vertexColors: true, roughness: 0.95 }));
  await ctx.rest();
  soil.name = "bank"; soil.receiveShadow = true;
  const plants = buildPlants(ctx, (x, z, wide) => {
    if (COVES.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r + 0.3)) return false;
    for (const [o, w, front, back] of [[FALL, 6, 4, 3], [TEMPLE, 5.6, 5, 1.6]] as [typeof FALL, number, number, number][]) { const [dx, dz, c, s] = [x - o.x, z - o.z, Math.cos(o.yaw), Math.sin(o.yaw)], u = dx * c - dz * s, v = dx * s + dz * c; if (Math.abs(u) < w + wide * 0.5 && v < front && v > -back - wide * 0.5) return false; }
    return true;
  });
  await ctx.rest();
  close.add(soil, buildWater(ctx), plants.mesh);
  const under = new T.Mesh(earth(), new T.MeshStandardMaterial({ map: ctx.tex("grove/Grass001_color.webp", { srgb: true }), color: "#a9b377", roughness: 1 }));
  under.name = "earth"; under.receiveShadow = true;
  group.add(under);

  await ctx.rest();
  const river = new River(ctx.calm), solid = buildMaterial(ctx, true), wheels = buildWheel(), levers = buildLever();
  await ctx.rest();
  const hulls: T.BufferGeometry[] = [];
  for (const c of COLOURS) { hulls.push(buildBoat(c)); await ctx.rest(); }
  const fleet = COLOURS.map((_, i) => {
    const boat = new T.Group(), hull = new T.Mesh(hulls[i], solid), wheel = new T.Group(), lever = new T.Mesh(levers, solid), rim = new T.Mesh(wheels, solid), mount = new T.Group();
    boat.name = `launch${i}`; boat.rotation.order = "YXZ";
    hull.castShadow = hull.receiveShadow = rim.receiveShadow = lever.receiveShadow = true;
    mount.position.set(...WHEEL); mount.rotation.x = -TILT; mount.add(wheel); wheel.add(rim);
    lever.position.set(...LEVER);
    boat.add(hull, mount, lever); close.add(boat);
    return { boat, wheel, lever };
  });
  await ctx.rest();
  const rocks = new Soup(); await ctx.rest(); buildCliff(rocks); await ctx.rest(); buildRuin(rocks);
  await ctx.rest();
  const stone = new T.Mesh(rocks.geometry(), stoneMaterial(ctx)); await ctx.rest(); stone.name = "stone"; stone.castShadow = stone.receiveShadow = true;
  const beasts = await buildBeasts(solid, () => ctx.calm && !river.started, ctx.rest);
  await ctx.rest();
  close.add(stone, beasts.group, buildFalls(ctx, clock), buildMist(clock, [...Array.from({ length: 16 }, (_, i): [number, number, number, number] => { const p = way[Math.floor(((i + 0.5) / 16) * way.length)]; return [p.x, p.z, i * 1.7, 7 + (i % 3) * 2]; }), [FALL.x, FALL.z + 2, 3, 7], [FALL.x + 2, FALL.z + 3, 9, 6]]));
  await ctx.rest();
  const mine = fleet[0], hands = new T.Group(), pair = await makeHands(ctx);
  await ctx.rest();
  hands.visible = false; mine.boat.add(hands);
  await ctx.rest();
  const grips = [mine.wheel, mine.lever].map((o) => { const g = new T.Group(); g.visible = false; o.add(g); return g; });
  await ctx.rest();
  pair.children.slice().forEach((o, i) => { o.position.set(0, 0, 0); grips[i].add(o); });
  grips[0].position.set(-0.29, 0.13, 0.03); grips[1].position.set(0.0, 0.25, 0.03);
  await ctx.rest();
  const lean = (v: number) => { mine.lever.rotation.x = -v * 0.55; };
  const throttle: Control = { id: "jungle.throttle", kind: "lever", object: mine.lever, min: -0.5, max: 1, value: 0, live: true, set(v) { const n = Math.min(1, Math.max(-0.5, v)); throttle.value = n; river.throttle = Math.abs(n) < 0.08 ? 0 : n; lean(n); } };
  const helm: Control = { id: "jungle.wheel", kind: "dial", object: mine.wheel, min: -1, max: 1, rest: 0, value: 0, live: true, set(v) { helm.value = Math.min(1, Math.max(-1, v)); river.wheel = helm.value; mine.wheel.rotation.z = helm.value * 1.05; } };
  const spot: Spot = {
    id: "jungle.boat", chase: { up: 0.9, far: 9.5, low: -0.1, clear: () => true }, kind: "stand", frame: mine.boat, eye: [-0.02, FLOOR + 1.6, -1.98], yaw: 0, pitch: -0.12, swing: [2.6, 1.0], from: [0, FLOOR, -1.75], reach: 1.2, axis: throttle.id, turn: helm.id, words: "to steer the launch",
    controls: [throttle, helm], hands, palms: [grips[0], grips[1]], free: () => Math.abs(river.boats[0].v) < 0.3, leave: () => throttle.set(0),
  };
  const rides: Rides = { spots: [spot], floors: [{ id: "jungle.deck", frame: mine.boat, edge: EDGE, y: FLOOR, walls: WALLS, open: () => river.docked }] };
  const fence: Solid[] = REGION.map((a, i) => ({ a, b: REGION[(i + 1) % REGION.length] })).filter(({ a, b }) => dockGap((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) > 4);
  await ctx.rest();
  const place = () => river.boats.forEach((b, i) => { const { boat } = fleet[i]; boat.position.set(b.x, river.height(b), b.z); boat.rotation.set(0, b.yaw, b.roll); if (i) fleet[i].wheel.rotation.z = -b.psi; wakes.value[i].set(b.x, b.z, b.yaw, b.v); });
  place();
  await ctx.rest();
  mine.boat.updateMatrixWorld(true);
  await ctx.rest();
  const at = (x: number, z: number): [number, number] => { const v = new T.Vector3(x, 0, z).applyMatrix4(mine.boat.matrixWorld); return [v.x, v.z]; };
  const [a, b, c, d] = [at(1.5, -3.6), at(1.5, DOOR[0]), at(1.5, DOOR[1]), at(1.5, 3.6)], sides: Solid[] = [{ a, b }, { a: c, b: d }], gate: Solid = { a: b, b: c };
  await ctx.rest();
  return {
    group, rides, height: ground, water: WATER, region: REGION, river, moving: true,
    solids: () => (river.docked ? [...fence, ...sides] : [...fence, ...sides, gate]),
    update(dt) {
      if (!ctx.parts.grove) { wind.force.value = ctx.calm ? 0 : 1; if (!ctx.calm) wind.time.value += dt; }
      if (!ctx.calm || river.started) clock.value += dt;
      for (const g of grips) g.visible = hands.visible;
      river.step(dt); place();
      if (close.visible) beasts.update(dt);
      if (close.visible) plants.update();
    },
  };
};
