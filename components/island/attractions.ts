import * as T from "three";

import { autopia, east, mover, south } from "./anaheim";
import { depot } from "./depot";
import { gardens } from "./gardens";
import { ribbon } from "./land";
import { Obstacle, randomSequence } from "./map";
import { darkRide } from "./mountain";
import {
  carPitch,
  discoveries,
  moverColors,
  moverDistance,
  moverScale,
  moverTrains,
  onShopWalk,
  Park,
  rides,
} from "./park";
import { pilot } from "./pilot";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, metal, Palette, wood } from "./shapes";
import { visitor } from "./visitors";
import { markSeven } from "./streamliner";

const orange = "#f05327",
  teal = "#118a88",
  gold = "#ffb62b",
  blue = "#203852",
  half = Math.PI / 2;
const point = (path: T.CatmullRomCurve3, t: number) => path.getPointAt((t + 1) % 1);

function peopleCar(k: Palette, models: Scenery, index: number) {
  const b = new Batch(k);
  const shade = ["#ffc546", "#37b8dc", "#da3027", "#40b893"][index];
  b.round(shade, 0, 0.56, 0, 1.87, 0.89, 2.76, 0.19);
  for (const s of [-1, 1]) for (const n of [-1, 1]) b.box(metal, s * 0.84, 1.47, n * 1.11, 0.062, 1.19, 0.062);
  b.round(ivory, 0, 2.065, 0, 2.04, 0.143, 2.94, 0.06);
  const car = models.site("tomorrowland", moverColors[index], b.finish());
  car.scale.z = moverScale;
  return car;
}

// Sweep each face of the guideway around the closed curve. Adjacent spans
// share the same cross section even on the outside of a tight bend.
function guideway(b: Batch, id: number) {
  const path = rides[id].path;
  const count = Math.ceil(path.getLength() / 0.61);
  const sections = Array.from({ length: count }, (_, i) => {
    const p = path.getPointAt(i / count),
      t = path.getTangentAt(i / count);
    return { p, side: new T.Vector3(t.z, 0, -t.x).normalize() };
  });
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  function sweep(paint: string, offset: number, lift: number, w: number, h: number) {
    const color = new T.Color(paint);
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (let face = 0; face < 4; face++) {
      const start = vertices.length / 3;
      sections.forEach(({ p, side }, i) => {
        for (const corner of [face, (face + 1) % 4]) {
          const [a, v] = corners[corner],
            x = offset + (a * w) / 2;
          vertices.push(p.x + x * side.x, p.y + lift + (v * h) / 2, p.z + x * side.z);
          colors.push(color.r, color.g, color.b);
        }
        const j = start + i * 2,
          next = start + ((i + 1) % count) * 2;
        indices.push(j, j + 1, next, j + 1, next + 1, next);
      });
    }
  }
  sweep("#bfc7bc", 0, -0.464, id === 0 ? 1.958 : 0.746, 0.805);
  if (id === 0) {
    sweep("#429aaf", 0, -0.467, 1.992, 0.179);
    for (const a of [-1, 1]) sweep(ivory, a * 0.714, -0.028, 0.134, 0.131);
  } else {
    sweep("#7f909a", 0, -0.784, 0.764, 0.054);
    sweep("#e2e1d6", 0, -0.129, 0.775, 0.093);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const beam = new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true }));
  beam.castShadow = beam.receiveShadow = true;
  b.group.add(beam);
}
function track(b: Batch, id: number, obstacles: Obstacle[]) {
  guideway(b, id);
  const others = rides.flatMap(({ path }, i) => (i === 1 ? [] : path.getSpacedPoints(Math.ceil(path.getLength()))));
  const path = rides[id].path,
    n = Math.ceil(path.getLength() / 1.45);
  for (let j = 0; j < n; j++) {
    const p = path.getPointAt(j / n),
      q = path.getPointAt((j + 1) / n);
    const angle = Math.atan2(q.x - p.x, q.z - p.z),
      pitch = -Math.asin((q.y - p.y) / q.distanceTo(p));
    const x = (p.x + q.x) / 2,
      z = (p.z + q.z) / 2,
      y = (p.y + q.y) / 2;
    if (id === 0 && j % 2 === 0) {
      b.box("#445058", x, y - 0.046, z, 0.392, 0.045, 0.603, angle, pitch);
      b.add(b.kit.pole, ink, x, y - 0.176, z, 0.444, 0.208, 0.444, angle, pitch, half);
    }
    if (j % 7 === 0) {
      if (Math.hypot(x - east(1648), z - south(489)) < 11.7) continue;
      if (
        Math.hypot(x - 514.72, z + 42.12) < 10 ||
        (x > 510 && x < 519 && z > -34 && z < -21) ||
        Math.hypot(x - 527, z + 51) < 7
      )
        continue;
      if (others.some((p) => p.y < y - 1.5 && Math.hypot(p.x - x, p.z - z) < 2.43)) continue;
      if (Math.hypot(x - 475, z + 7) < 29 || Math.abs(x - 554) < 5 || Math.abs(z - 36) < 6 || Math.abs(z + 42) < 5)
        continue;
      if (id === 2 && x > 490 && j % 14 !== 0) continue;
      if (x > 321 && x < 344 && Math.abs(z - 38) < 9) continue;
      if (id === 0 && x > 495 && z < -50 && j % 14 !== 0) continue;
      if (Math.abs(z - 42) < 6 || Math.abs(x - 208) < 6) continue;
      b.add(b.kit.pole, ivory, x, (y - 0.775) * 0.5, z, 0.617, y - 0.775, 0.617);
      if (id === 0) {
        for (const a of [-1, 1])
          b.beam(
            ivory,
            [x, y - 2.29, z],
            [x + 0.78 * a * Math.cos(angle), y - 0.85, z - 0.78 * a * Math.sin(angle)],
            0.317
          );
      } else b.box(teal, x, y - 1, z, 1.763, 0.427, 1.021, angle);
      b.box(blue, x, 0.362, z, 0.869, 0.724, 0.858);
      obstacles.push({ x, z, w: 0.42, d: 0.42 });
    }
  }
}

function station(b: Batch, models: Scenery, obstacles: Obstacle[]) {
  const { x, z } = discoveries[0];
  const fallback = new Batch(b.kit);
  fallback.cylinder(blue, 0, 2, 0, 2.6, 4);
  fallback.cylinder(ivory, 0, 4.53, 0, 12, 0.78);
  fallback.cylinder(ivory, 0, 7.99, 0, 12, 0.51);
  fallback.sign("PEOPLEMOVER", 0, 3.25, 4.7, 7.91, 1.01, blue);
  const tower = models.site("tomorrowland", "JetTower", fallback.finish());
  const jets = models.site("tomorrowland", "OrbitJets");
  tower.add(jets);
  jets.position.y = 14.7;
  tower.position.set(x, 0, z);
  b.group.add(tower);
  obstacles.push(
    { x: x - 4.37, z: z + 4.73, w: 0.12, d: 0.12 },
    { x, z, w: 1.52, d: 1.52 },
    { x: x + 3.6, z: z + 6, w: 1.08, d: 3.9 }
  );
  b.cylinder("#e2ba8c", x, 0.038, z, 26, 0.061);
  b.cylinder("#e6d5b6", x, 0.075, z, 21, 0.037);
  b.cylinder("#88abb2", x, 0.104, z, 14, 0.035);
  b.box("#e4c296", 521, 0.024, -52.3, 19, 0.082, 13);
  b.box("#e4c296", 527, 0.097, -57.3, 7, 0.138, 4.85);
  b.box("#e4c296", 514, 0.009, -18.5, 13, 0.063, 35);
  b.box("#e4c296", 514, 0.008, 14.5, 13, 0.054, 27);
  b.box("#edbc85", 536, 0.023, -43, 28, 0.083, 9.7);
  for (const s of [-1, 1]) {
    b.box("#edbb85", x + s * 8.8, 0.05, z + 8, 1.92, 0.14, 5.44);
    for (let i = 0; i < 8; i++)
      b.ball(i % 2 ? "#3b8448" : "#699a48", x + s * 8.8, 0.36, z + 6 + i * 0.62, 1.42, 0.92, 1.4);
    const palm = models.site("pier", "Palm");
    palm.position.set(x + s * 8.8, 0, z + 7.4);
    palm.scale.setScalar(1.34);
    b.group.add(palm);
    obstacles.push({ x: x + s * 8.8, z: z + 7.4, w: 0.52, d: 0.52 });
  }
  visitor(b, x + 0.28, 4.91, z + 2.34, -2.9, 1, false, true);
  visitor(b, x + 1.46, 4.91, z + 2.56, -2.81, 3);
  visitor(b, x + 1.61, 4.91, z + 3.47, -2.49, 4);
  visitor(b, x + 5.13, 0.12, z + 4.11, -1.94, 0);
  visitor(b, x + 5.34, 0.12, z + 5.02, -2.89, 4);
  return jets;
}

// The legacy speed tunnel is a projection along the back straight. Each
// panel follows the guideway so the outside shell clears the beam above it.
function showTunnel(b: Batch) {
  const clock = { value: 0 };
  const walls = new T.ShaderMaterial({
    uniforms: { clock },
    side: T.DoubleSide,
    vertexShader: `varying vec2 st;
      void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;
      uniform float clock;
      void main(){
        float y=st.y*22.;
        float lane=floor(y);
        float offset=fract(sin(lane*123.2)*712.33);
        float dash=fract(st.x*2.+clock*(.46+offset)+offset);
        float shine=smoothstep(.31,.98,dash)*(1.-smoothstep(.93,1.,dash));
        vec3 tint=mix(vec3(.04,.48,1.),vec3(1.,.214,.033),step(.7,offset));
        float edge=1.-smoothstep(.01,.26,abs(fract(y)-.5));
        vec3 light=vec3(.002,.004,.027)+tint*edge*shine;
        gl_FragColor=vec4(light,1.);
        #include <colorspace_fragment>
      }`,
  });
  const sides: T.Group[] = [];
  const panel = new T.PlaneGeometry(1, 1, 52, 1);
  for (const s of [-1, 1]) {
    const side = new Batch(b.kit);
    sides.push(side.group);
    b.group.add(side.group);
    const surface = panel.clone();
    const pos = surface.getAttribute("position");
    for (let i = 0; i <= 52; i++) {
      const t = (239 + i * 0.5) / mover.getLength(),
        p = mover.getPointAt(t),
        v = mover.getTangentAt(t);
      const a = Math.atan2(v.x, v.z);
      const x = p.x + s * 1.57 * Math.cos(a),
        z = p.z - s * 1.57 * Math.sin(a);
      for (let r = 0; r < 2; r++) pos.setXYZ(i + 53 * r, x, p.y + (r ? -0.13 : 2.45), z);
      side.box(blue, x + s * 0.103 * Math.cos(a), p.y + 1.16, z - s * 0.103 * Math.sin(a), 0.149, 2.61, 0.667, a);
      if (i % 8 === 0 || i === 52)
        side.box(ivory, x + s * 0.177 * Math.cos(a), p.y + 1.16, z - s * 0.177 * Math.sin(a), 0.131, 2.62, 0.086, a);
      if (s === 1) b.box("#254869", p.x, p.y + 2.491, p.z, 3.59, 0.139, 0.691, a);
    }
    side.finish().add(new T.Mesh(surface, walls));
  }
  panel.dispose();
  return (state: Park, orbit: number) => {
    clock.value = state.elapsed;
    // Cut away the near wall for the exterior camera, preserving the view
    // the rider chose even in the projection tunnel.
    const outside = state.id === 0 && !state.guest && state.travel > 232 && state.travel < 274;
    const right = Math.sin(orbit + 1.231) > 0;
    sides[0].visible = !outside || !right;
    sides[1].visible = !outside || right;
  };
}

function exhibits(b: Batch, obstacles: Obstacle[], glow: T.Material) {
  // Open-sided show buildings straddle the elevated PeopleMover.
  for (const [u, v, r, color] of [
    [1534, 702, 5.15, "#417ec0"],
    [1698, 646, 7.1, "#118d91"],
  ] as const) {
    const x = east(u),
      z = south(v);
    const raise = u === 1698 ? 3.986 : 0;
    b.cylinder(blue, x, 2.001, z, r * 2, 3.99);
    b.cylinder(color, x, 8.138 + raise, z, r * 2.13, 0.731);
    b.cylinder(ivory, x, 8.729 + raise, z, r * 1.978, 0.463);
    b.cylinder(blue, x, 9.319 + raise, z, r * 1.495, 0.715);
    b.cylinder(glow, x, 9.727 + raise, z, r * 1.511, 0.131);
    // Support the open-sided roofs inside the exhibit footprint. Trains
    // cross the edge of the plinth at two different elevations.
    const spoke = u === 1698 ? 3.54 : 2.49;
    for (let i = 0; i < 4; i++) {
      const a = i * half + 0.7854;
      const dx = Math.sin(a) * spoke,
        dz = Math.cos(a) * spoke;
      b.cylinder(metal, x + dx, 5.86 + raise / 2, z + dz, 0.16, 3.95 + raise);
      b.beam(ivory, [x + dx, 6.69 + raise, z + dz], [x + dx * 1.51, 7.81 + raise, z + dz * 1.51], 0.14);
    }
    obstacles.push({ x, z, w: r * 0.8, d: r * 0.8 });
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12,
        xx = x + Math.sin(a) * r,
        zz = z + Math.cos(a) * r;
      b.box(ivory, xx, 2.135, zz, 0.218, 4.147, 0.187, a);
      b.box(glow, xx, 7.803 + raise, zz, 0.168, 0.262, 0.257, a);
    }
  }
  // A miniature Singapore waterfront. The lower loop faces the bay
  // first, then the three towers, the observation wheel and the gardens.
  const colors = ["#ffd493", "#ff9264", "#74e3ff"];
  const windows = colors.map((color) => new T.MeshBasicMaterial({ color }));
  const town = new Batch(b.kit, false);
  town.group.position.set(east(1698), 4.018, south(646));
  town.group.rotation.y = -0.48;
  town.cylinder("#145b76", 0, 0, 0, 8.41, 0.079);
  town.cylinder("#203850", 0, 0.058, -0.75, 6.4, 0.083);
  for (let j = 0; j < 13; j++) {
    const angle = -1.36 + j * 0.226;
    const x = Math.sin(angle) * 3.07,
      z = -Math.cos(angle) * 3.07 - 0.5;
    const h = 0.51 + ((j * 17) % 11) * 0.135;
    town.box(j % 2 ? "#304566" : "#497494", x, h * 0.5 + 0.09, z, 0.435, h, 0.493, 0);
    for (let r = 0; r < 6; r++)
      for (let n = 0; n < 3; n++) {
        if ((j + r * 7 + n) % 4)
          town.box(windows[(j + n) % 3], x + (n - 1) * 0.126, 0.21 + h * 0.148 * r, z + 0.249, 0.083, 0.052, 0.011);
      }
  }
  for (const s of [-1, 0, 1]) {
    const x = s * 0.958 - 0.49;
    town.box("#c2cfe1", x, 1.44, -0.34, 0.643, 2.76, 0.471);
    town.box("#226a91", x, 1.44, -0.091, 0.559, 2.67, 0.044);
    for (let r = 0; r < 14; r++) town.box(windows[2], x, 0.197 + r * 0.19, -0.058, 0.54, 0.036, 0.027);
    town.beam(ivory, [x, 0.122, 0.46], [x, 2.66, -0.21], 0.153);
  }
  town.round("#fff0c6", -0.49, 2.857, -0.36, 3.95, 0.253, 0.778, 0.116);
  town.round("#3a956e", -0.49, 2.993, -0.36, 3.65, 0.064, 0.562, 0.028);
  for (let j = 0; j < 9; j++) town.ball("#73be67", -1.94 + j * 0.35, 3.09, -0.486, 0.164, 0.24, 0.171);
  for (const s of [-1, 1]) town.beam(ivory, [1.98 + 0.43 * s, 0.1, 0.07], [1.98, 1.36, 0.07], 0.064);
  const wheel = new Batch(b.kit, false);
  wheel.group.position.set(1.98, 1.36, 0.103);
  wheel.add(new T.TorusGeometry(0.849, 0.036, 6, 42), windows[0], 0, 0, 0);
  for (let j = 0; j < 16; j++) {
    const x = 0.849 * Math.cos((j * Math.PI) / 8),
      y = 0.849 * Math.sin((j * Math.PI) / 8);
    wheel.beam(metal, [0, 0, 0], [x, y, 0], 0.021);
    wheel.box(windows[1], x, y, 0, 0.133, 0.084, 0.119);
  }
  town.group.add(wheel.finish());
  for (let j = 0; j < 5; j++) {
    const x = -2.17 + j * 0.86,
      z = 1.8 + 0.296 * Math.sin(j * 2.36),
      h = 0.62 + 0.29 * (j % 3);
    town.cylinder("#824e69", x, h * 0.5, z, 0.135, h);
    for (let n = 0; n < 7; n++)
      town.beam(
        "#dc719b",
        [x, 0.43 * h, z],
        [x + 0.28 * Math.sin(n * 0.897), h, z + 0.28 * Math.cos(n * 0.897)],
        0.039
      );
    town.cylinder(windows[j % 2], x, h, z, 0.604, 0.048);
    town.cylinder("#479969", x, h + 0.074, z, 0.521, 0.111);
  }
  b.group.add(town.finish());
  for (let n = 0; n < 9; n++) {
    const a = (n * Math.PI * 2) / 9;
    b.add(
      b.kit.rock,
      n % 2 ? ivory : gold,
      east(1534) + 2.202 * Math.sin(a),
      6 + 0.47 * Math.cos(a * 3),
      south(702) + 2.204 * Math.cos(a),
      0.518,
      0.518,
      0.518
    );
  }
  b.ball(glow, east(1534), 6, south(702), 1.35);
  b.add(new T.TorusGeometry(2.752, 0.068, 6, 42), glow, east(1534), 6, south(702), 1, 1, 1, 0.21, 1.248);
  return (state: Park) => {
    wheel.group.rotation.z = state.elapsed * 0.32;
    windows.forEach((material, i) => {
      const d = state.travel - i * 2;
      const fade =
        state.id === 0 ? T.MathUtils.smoothstep(d, 100, 109) * (1 - T.MathUtils.smoothstep(d, 119, 128)) : 0.4;
      material.color.set(colors[i]).multiplyScalar(0.14 + 1.8 * fade);
    });
  };
}

export function attractions(scene: T.Scene, k: Palette, obstacles: Obstacle[], models: Scenery) {
  const glow = new T.MeshBasicMaterial({ color: "#ffca4f" });
  const b = new Batch(k);
  for (const i of [0, 2]) track(b, i, obstacles);
  const jets = station(b, models, obstacles);
  const tunnel = showTunnel(b);
  const stops = [depot(k, false, obstacles, models), depot(k, true, obstacles, models)];
  for (const stop of stops) scene.add(stop.group);
  motorway(scene, b);
  const city = exhibits(b, obstacles, glow);
  const lagoon = gardens(b, obstacles, models);
  const rand = randomSequence(12);
  const samples = rides.flatMap(({ path }, id) =>
    id === 1 ? [] : path.getSpacedPoints(Math.ceil(path.getLength() / 2))
  );
  for (let j = 0; j < 485; j++) {
    const x = 325 + rand() * 244,
      z = -114 + rand() * 192;
    if (
      x < 329 ||
      (x > 489 && x < 550 && z > -65 && z < -22) ||
      (x < 338 && z > 13 && z < 33) ||
      onShopWalk(x, z) ||
      obstacles.some((o) => Math.abs(o.x - x) < o.w + 3.6 && Math.abs(o.z - z) < o.d + 3.6) ||
      Math.hypot(x - 475, z + 7) < 33 ||
      Math.abs(x - 554) < 8 ||
      Math.abs(x - 471) < 11 ||
      (x > 451 && x < 494 && z > 17 && z < 61) ||
      Math.abs(z - 36) < 9 ||
      Math.abs(z + 42) < 8 ||
      (x < 491 && z < 25 && z > -36) ||
      samples.some((p) => Math.hypot(x - p.x, z - p.z) < 3.7)
    )
      continue;
    const h = 3 + rand() * 6;
    b.add(k.pole, wood, x, h * 0.38, z, 0.355, h * 0.76, 0.355);
    b.add(
      k.rock,
      ["#3c9460", "#7eb749", "#38824a", "#4a9943"][j % 4],
      x,
      h * 0.788,
      z,
      h * 0.776,
      h * 0.776,
      h * 0.699,
      j
    );
    b.shadow(x, 0.059, z, 4.64);
    obstacles.push({ x, z, w: 0.213, d: 0.213 });
  }
  const scenery = b.finish();
  scene.add(scenery);
  const express = markSeven(k, models);
  const interior = new T.Scene();
  let animateRide: ReturnType<typeof darkRide> | undefined;
  const fleets = rides.map((_, id) =>
    id === 1
      ? []
      : id === 2
      ? express.cars.map((g) => {
          scene.add(g);
          return g;
        })
      : Array.from({ length: id === 3 ? 1 : 4 * moverTrains }, (_, i) => {
          const g = id === 3 ? roadster(k) : peopleCar(k, models, Math.floor(i / 4) % moverColors.length);
          if (id === 0 && i % 4 !== 0 && i % 3 !== 0) {
            const riders = new Batch(k, false);
            visitor(riders, 0.342, 0.981, 0.79, Math.PI + 0.16, i, true);
            if (i % 2) visitor(riders, -0.366, 0.981, 0.79, Math.PI - 0.26, i + 1, true);
            g.add(riders.finish());
          }
          scene.add(g);
          return g;
        })
  );
  const drawbars = new T.InstancedMesh(k.cube, new T.MeshLambertMaterial({ color: ink }), 3 * moverTrains);
  drawbars.frustumCulled = false;
  scene.add(drawbars);
  const bar = new T.Object3D();
  const panel = pilot(k);
  fleets[2][0].add(panel.group);
  const view = new T.Object3D();
  let previous = -2;
  return {
    interior,
    pick: panel.pick,
    dispose: panel.dispose,
    rearview: panel.rearview,
    update: (state: Park, camera: T.PerspectiveCamera, orbit: number, tilt: number) => {
      if (state.id === 1) {
        animateRide ??= darkRide(interior, k, models);
        animateRide(state, camera, orbit, tilt);
        return;
      }
      lagoon(state.elapsed);
      tunnel(state, orbit);
      city(state);
      jets.rotation.y = state.elapsed * 0.39;
      panel.group.visible = state.id === 2 && state.guest && !state.passenger;
      if (panel.group.visible) panel.update(state);
      express.doors(state.dock ? 1 : -1, state.id === 2 || (state.platform && !state.inService) ? state.doorOpen : 0);
      stops.forEach((stop, i) => stop.signal(state.id === 2 && state.locked && Boolean(i) === Boolean(state.dock)));
      rides.forEach(({ path }, id) => {
        const length = path.getLength();
        const riding = state.id === id;
        if (!riding && id !== 0 && id !== 2 && previous !== id && previous !== -2) return;
        if (id === 0 && previous !== -2 && !riding && camera.position.x < 175) return;
        const d = riding ? state.dock * length + state.travel : id === 2 ? state.expressDistance : 0;
        fleets[id].forEach((g, i) => {
          const t = (id === 0 ? moverDistance(state.belt, i) : d - i * (id === 2 ? carPitch : 4.04)) / length;
          const p = point(path, t),
            q = point(path, t + 1.39 / length);
          g.position.copy(p);
          view.position.copy(p);
          if (id === 0) {
            if (i % 4) {
              const front = fleets[0][i - 1].position;
              bar.position.lerpVectors(front, p, 0.5);
              bar.lookAt(front);
              bar.position.y += 0.22;
              bar.scale.set(0.173, 0.143, front.distanceTo(p));
              bar.updateMatrix();
              drawbars.setMatrixAt(i - 1 - Math.floor(i / 4), bar.matrix);
            }
            view.lookAt(
              point(path, t + 1.04 / length)
                .sub(point(path, t - 1.04 / length))
                .add(p)
            );
          } else if (id === 2) {
            const back = point(path, t - 2.9 / length),
              front = point(path, t + 2.9 / length);
            view.lookAt(front.sub(back).add(p));
          } else view.lookAt(q);
          view.rotateY(Math.PI);
          if (id === 3 && riding) {
            const dir = path.getTangentAt((t + 1) % 1);
            g.position.x -= state.offset * dir.z;
            g.position.z += state.offset * dir.x;
            view.rotateY(-state.steering * 0.106);
            g.getObjectByName("wheel")!.rotation.z = -state.steering * 0.881;
          }
          g.quaternion.copy(view.quaternion);
          if (id === 2) {
            const cabin = g.getObjectByName("seats");
            if (cabin) cabin.visible = !!state.platform || (riding && (state.passenger || state.doorOpen > 0));
            if (!riding || i !== (state.passenger ? state.coach : 0)) return;
          } else if (!riding || i !== (id === 0 ? state.boarded * 4 : 0)) return;

          if (state.guest) {
            camera.position
              .set(
                id === 2 ? (state.passenger ? 0.235 : 0.057) : 0,
                id === 2 ? (state.passenger ? 1.329 : 1.519) : id === 3 ? 1.163 : 1.632,
                id === 2 ? (state.passenger ? 1.173 : -1.216) : id === 0 ? -0.631 : 0.292
              )
              .applyQuaternion(g.quaternion)
              .add(g.position);
            camera.quaternion.copy(g.quaternion);
            // Give the model city a sightline from the lower loop. A drag
            // yields the lens to the guest instead of fighting their view.
            const reveal =
              id === 0
                ? T.MathUtils.smoothstep(d, 98, 108) *
                  (1 - T.MathUtils.smoothstep(d, 116, 126)) *
                  (1 - T.MathUtils.smoothstep(Math.abs(orbit), 0, 0.45))
                : 0;
            camera.rotateY(orbit + 1.41 * reveal);
            camera.rotateX(tilt - 0.176 * reveal);
            if (id === 0 && d < 0) {
              const approach = 1 - T.MathUtils.smoothstep(d, -3.8, 0);
              const wait = new T.PerspectiveCamera();
              wait.position.set(511.85, 6.389, -38.77);
              wait.lookAt(517.6, 5.836, -43.5);
              camera.position.lerp(wait.position, approach);
              camera.quaternion.slerp(wait.quaternion, approach);
            }
          } else {
            if (id === 2) {
              const angle = orbit + (state.dock ? -0.848 : 0.846);
              camera.position
                .set(Math.sin(angle) * 11.3, 2.033 + tilt * 5, -Math.cos(angle) * 11.3)
                .applyQuaternion(g.quaternion)
                .add(p);
              camera.lookAt(point(path, t - 4 / length).add(new T.Vector3(0, 0.83, 0)));
              return;
            }
            const angle = orbit + 1.231;
            if (id === 0) {
              // Keep the lens below the loading canopy and above the deck.
              // Aim between the first two cars so the consist stays in shot.
              const gap = Math.min(Math.abs(d), length - d);
              const reach = 4.22 + T.MathUtils.smoothstep(gap, 6, 15) * 1.04;
              const target = point(path, t - 1.545 / length);
              camera.position
                .set(Math.sin(angle) * reach, T.MathUtils.clamp(1.53 + tilt * 1.6, 0.67, 2.19), Math.cos(angle) * reach)
                .applyQuaternion(g.quaternion)
                .add(target);
              camera.lookAt(target.x, target.y + 0.996, target.z);
              return;
            } else camera.position.set(p.x + Math.sin(angle) * 7, p.y + 1.76 + tilt * 3, p.z + Math.cos(angle) * 7);
            camera.lookAt(p.x, p.y + 0.791, p.z);
          }
        });
        if (id === 0) drawbars.instanceMatrix.needsUpdate = true;
      });
      previous = state.id;
    },
  };
}

function motorway(scene: T.Scene, b: Batch) {
  ribbon(scene, autopia, 1.694, 0.102, "#54586a");
  for (const a of [-1, 1]) {
    ribbon(scene, autopia, 0.066, 0.131, ivory, a * 1.502);
    ribbon(scene, autopia, 0.151, 0.179, "#ee9261", a * 1.719);
  }
  ribbon(scene, autopia, 0.113, 0.169, ink);
  for (const a of [-1, 1]) {
    ribbon(scene, autopia, 0.111, 0.112, "#484c59", a * 0.647);
    ribbon(scene, autopia, 0.021, 0.186, metal, a * 0.088);
  }
  const { x, z } = discoveries[3];
  for (let i = 0; i < 136; i++) {
    const p = autopia.getPointAt(i / 136),
      v = autopia.getTangentAt(i / 136);
    for (const a of [-1, 1]) {
      if (Math.hypot(p.x - x, p.z - z) < 7) continue;
      b.box(
        i % 4 ? ivory : orange,
        p.x + v.z * a * 1.856,
        0.364,
        p.z - v.x * a * 1.856,
        0.154,
        0.43,
        1.213,
        Math.atan2(v.x, v.z)
      );
    }
  }
  b.box(teal, x, 3.772, z, 9.347, 0.371, 6.84);
  b.box(ivory, x, 3.473, z, 9.268, 0.267, 6.72);
  for (const a of [-1, 1]) for (const q of [-1, 1]) b.cylinder(metal, x + a * 4.2, 1.777, z + q * 2.91, 0.184, 3.611);
  b.sign("AUTOPIA", x, 3.536, z + 3.47, 6.415, 1.275, orange);
}
function roadster(k: Palette) {
  const b = new Batch(k);
  b.round(orange, 0, 0.371, 0, 1.253, 0.446, 2.331, 0.191);
  b.round(ivory, 0, 0.251, 0, 1.267, 0.128, 2.343, 0.061);
  b.round(blue, 0, 0.623, 0.36, 1.073, 0.243, 1.164, 0.11);
  b.round("#1d343e", 0, 0.798, -0.428, 1.137, 0.232, 0.349, 0.081);
  b.round(ivory, 0, 0.744, -0.29, 1.059, 0.041, 0.096, 0.019);
  b.round("#418994", 0, 0.843, 0.787, 1.057, 0.426, 0.211, 0.089);
  for (let j = -3; j <= 3; j++) b.round("#57b2b0", j * 0.132, 0.864, 0.677, 0.121, 0.289, 0.029, 0.014);
  for (const a of [-1, 1]) {
    b.cylinder(k.chrome, a * 0.344, 0.827, -0.254, 0.162, 0.037, half);
    b.cylinder(ink, a * 0.344, 0.827, -0.232, 0.141, 0.011, half);
    for (let j = 0; j < 11; j++) {
      const ang = (j - 5) * 0.392;
      b.box(
        ivory,
        a * 0.344 + 0.056 * Math.sin(ang),
        0.827 + 0.056 * Math.cos(ang),
        -0.224,
        0.005,
        0.012,
        0.004,
        0,
        0,
        -ang
      );
    }
    b.beam(orange, [a * 0.344, 0.827, -0.22], [a * 0.373, 0.858, -0.22], 0.008);
    b.round(orange, a * 0.52, 0.658, -0.782, 0.288, 0.257, 0.84, 0.128);
    b.box(k.chrome, a * 0.52, 0.779, -0.788, 0.042, 0.021, 0.578);
  }
  for (const a of [-1, 1]) {
    b.round(orange, a * 0.571, 0.543, 0, 0.221, 0.389, 2.268, 0.099);
    b.cylinder(ivory, a * 0.399, 0.527, -1.137, 0.218, 0.107, half);
    for (const n of [-1, 1]) {
      b.cylinder(ink, a * 0.627, 0.189, n * 0.736, 0.421, 0.179, 0, half);
      b.cylinder(metal, a * 0.716, 0.189, n * 0.736, 0.246, 0.012, 0, half);
    }
  }
  const wheel = new Batch(k);
  wheel.add(new T.TorusGeometry(0.201, 0.021, 6, 24), ink, 0, 0, 0);
  for (let j = 0; j < 3; j++)
    wheel.beam(metal, [0, 0, 0], [Math.cos(j * 2.094) * 0.203, Math.sin(j * 2.094) * 0.203, 0], 0.021);
  wheel.cylinder(orange, 0, 0, 0.015, 0.113, 0.038, half);
  wheel.finish();
  wheel.group.name = "wheel";
  wheel.group.position.set(0, 0.881, -0.209);
  wheel.group.rotation.x = -0.313;
  b.group.add(wheel.group);
  return b.finish();
}
