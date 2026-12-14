import * as T from "three";

import { attractions } from "./attractions";
import { boulevard } from "./boulevard";
import { ribbon } from "./land";
import { circuit, curve, deckHeight, height, Obstacle, pierRoad, promenade, Trip } from "./map";
import { mountain } from "./mountain";
import { gates, Park } from "./park";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, metal, Palette, wood } from "./shapes";

const pink = "#fd5363",
  aqua = "#3ce0d0",
  blue = "#294c64",
  red = "#e74028",
  gold = "#ffb337",
  half = Math.PI / 2;
function diner(k: Palette) {
  const b = new Batch(k),
    light = new T.MeshBasicMaterial({ color: "#fff895" }),
    neon = new T.MeshBasicMaterial({ color: "#40fbee" });
  b.round(ivory, 0, 2.98, 0, 20, 6, 10, 1.133);
  b.round(blue, 0, 3.269, 0, 20.176, 3.507, 10.127, 1.249);
  b.round(pink, 0, 5.65, 0, 22.247, 0.768, 12.832, 0.375);
  b.round(neon, 0, 5.678, 0, 22.341, 0.144, 12.924, 0.07);
  b.round(aqua, 0, 6.322, 0, 18.806, 0.901, 9.606, 0.441);
  for (const a of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const x = a * (2.124 + j * 1.611);
      b.box(k.window, x, 3.286, 5.081, 1.552, 3.197, 0.096);
      b.box(metal, x + a * 0.774, 3.265, 5.182, 0.091, 3.241, 0.136);
      b.box(ivory, x, 4.181, 5.162, 1.587, 0.086, 0.104);
      b.box(orangeGlow(j), x, 2.24, 5.219, 1.406, 0.516, 0.161);
    }
    for (let j = 0; j < 12; j++) b.box(j % 2 ? ink : ivory, a * (0.423 + j * 0.802), 1.064, 5.009, 0.803, 0.596, 0.156);
    for (let j = 0; j < 24; j++) b.ball(light, a * (0.194 + j * 0.427), 5.239, 6.192, 0.162);
    b.box(pink, a * 0.618, 2.344, 5.207, 1.207, 4.603, 0.163);
    b.box(k.window, a * 0.613, 2.907, 5.307, 1.066, 2.846, 0.067);
    b.box(metal, a * 0.162, 2.023, 5.426, 0.087, 0.883, 0.138);
    for (let j = 0; j < 3; j++) {
      const x = a * (3.706 + j * 2.74);
      b.cylinder(metal, x, 0.652, 7.519, 0.125, 1.265);
      b.cylinder(pink, x, 1.327, 7.519, 1.697, 0.126);
      b.cylinder(ivory, x, 1.414, 7.519, 1.643, 0.052);
      for (const q of [-1, 1]) {
        b.cylinder(blue, x + q * 0.873, 0.427, 7.995, 0.134, 0.862);
        b.cylinder(aqua, x + q * 0.873, 0.866, 7.995, 0.713, 0.138);
        b.cylinder(q > 0 ? red : gold, x + q * 0.116, 1.615, 7.46, 0.16, 0.345);
      }
    }
  }
  b.box(blue, 0, 7.91, 4.3, 10.9, 2.87, 0.583);
  b.sign("Orbit   Drive-In", 0, 7.934, 4.605, 10.656, 2.64, "#c63847", "#fff8c2");
  b.cylinder(blue, -12, 5.65, 3, 0.58, 11.3);
  b.cylinder(neon, -12, 10.58, 3, 5.211, 0.562, half);
  b.cylinder(pink, -12, 10.58, 3.316, 4.766, 0.184, half);
  b.sign("OPEN", -12, 10.563, 3.446, 4.195, 1.535, "#bc3046", ivory);
  for (let j = 0; j < 12; j++) {
    const a = (j * Math.PI) / 6;
    b.beam(
      gold,
      [-12 + Math.cos(a) * 2.46, 10.58 + Math.sin(a) * 2.46, 3],
      [-12 + Math.cos(a) * (j % 2 ? 3.177 : 4.261), 10.58 + Math.sin(a) * (j % 2 ? 3.177 : 4.261), 3],
      0.113
    );
  }
  // Curved jukebox shell, illuminated song selector and chrome speaker grille.
  b.round(pink, 0, 1.439, 7.32, 1.92, 2.878, 1.161, 0.48);
  b.cylinder(neon, 0, 2.359, 7.32, 1.901, 1.069, half);
  b.cylinder(blue, 0, 2.36, 7.91, 1.472, 0.068, half);
  b.cylinder(light, 0, 2.36, 7.964, 0.425, 0.061, half);
  for (let j = -4; j <= 4; j++) b.box(metal, j * 0.155, 0.922, 7.933, 0.073, 1.17, 0.091);
  for (const a of [-1, 1]) b.box(neon, a * 0.813, 1.41, 7.788, 0.097, 1.969, 0.138);
  b.sign("45 RPM", 0, 1.669, 8.011, 1.436, 0.386, blue, ivory);
  b.group.position.set(228, 0, 24);
  return b.finish();
}
const orangeGlow = (n: number) => (n % 2 ? "#fa9262" : "#ffcd6b");

function racer(k: Palette) {
  const b = new Batch(k);
  b.round(ink, 0, 0.292, 0, 1.787, 0.217, 3.871, 0.099);
  b.round(red, 0, 0.504, -0.47, 0.641, 0.486, 3.819, 0.201);
  b.round(red, 0, 0.729, 0.817, 1.586, 0.648, 1.874, 0.262);
  b.round(red, 0, 1.029, 1.103, 0.581, 0.686, 1.608, 0.214);
  b.ball(ink, 0, 0.827, -0.118, 0.813, 0.533, 1.387);
  b.ball(gold, 0, 1.116, -0.158, 0.56, 0.558, 0.573);
  b.box(ink, 0, 0.358, -2.285, 2.079, 0.122, 0.508);
  b.box(red, 0, 1.172, 2.019, 1.86, 0.156, 0.504);
  for (const a of [-1, 1]) {
    b.box(ink, a * 0.437, 0.722, 2.003, 0.05, 1.011, 0.167);
    b.box(ink, a * 0.929, 1.139, 2.043, 0.119, 0.573, 0.588);
    for (const z of [-1.365, 1.416]) {
      b.cylinder("#20232e", a * 0.918, 0.433, z, 0.865, 0.449, 0, half);
      b.cylinder(red, a * 1.152, 0.433, z, 0.637, 0.026, 0, half);
      b.cylinder(ink, a * 1.166, 0.433, z, 0.514, 0.03, 0, half);
      b.beam(ink, [0, 0.583, z - 0.25], [a * 0.933, 0.43, z], 0.091);
    }
  }
  return b.finish();
}

export function pier(scene: T.Scene, k: Palette, obstacles: Obstacle[], scenery: Scenery) {
  const b = new Batch(k);
  const lamp = new T.MeshBasicMaterial({ color: "#fff3af" });
  b.box("#bda38a", 234.5, -1.236, 0, 155, 2.46, 170);
  b.box("#92bb61", 443, -1.25, -18.5, 262, 2.48, 207);
  b.box("#f5c88b", 396, 0.006, 36, 169, 0.06, 13);
  b.box("#eda971", 475, 0.004, 29, 25, 0.046, 20);
  b.box("#edbc85", 512, 0.004, 30, 88, 0.052, 12);
  b.box("#edbc85", 554, 0.004, -7, 12, 0.054, 82);
  b.box("#dfb979", 447, 0.004, -42, 216, 0.043, 10);
  b.box("#e6b775", 346, 0.004, 0.5, 14, 0.045, 75);
  ribbon(scene, pierRoad, 5.344, 0.09, "#df9f63");
  ribbon(scene, promenade, 5.013, 0.066, "#e2bc85");
  ribbon(scene, circuit, 5.832, 0.128, "#525464");
  for (const a of [-1, 1]) {
    ribbon(scene, circuit, 0.142, 0.146, ivory, a * 5.39);
    for (let j = 0; j <= 13; j++) {
      const x = 118 + j * 3,
        z = 42 + a * 5.314,
        y = height(x, z);
      b.box(teal, x, y - 0.612, z, 0.344, 3.263, 0.318);
      if (j % 4 === 0) b.ball(lamp, x, y + 1.146, z, 0.379);
      if (j < 13) for (const r of [0.425, 0.892]) b.beam(ivory, [x, y + r, z], [x + 3, height(x + 3, z) + r, z], 0.112);
    }
  }
  interchange(b, obstacles);
  b.box("#da9256", 295, 0.012, 39, 55, 0.053, 10);
  b.box(teal, 117, height(117, 36) + 2.221, 36, 0.261, 4.466, 0.242);
  b.sign("PIER  →", 117, height(117, 36) + 3.976, 36, 4.134, 1.067, teal, ivory, -half);
  for (let i = 0; i < 360; i++) {
    const p = circuit.getPointAt(i / 360),
      v = circuit.getTangentAt(i / 360);
    if (i % 3 === 0) continue;
    for (const s of [-1, 1])
      b.box(
        i % 2 ? ivory : red,
        p.x + v.z * s * 5.719,
        0.154,
        p.z - v.x * s * 5.719,
        0.598,
        0.055,
        1.436,
        Math.atan2(v.x, v.z)
      );
  }
  gates.forEach((p, j) => {
    const v = circuit.getTangentAt(j / gates.length),
      yaw = Math.atan2(v.x, v.z);
    for (const a of [-1, 1]) {
      const x = p.x + v.z * a * 6.41,
        z = p.z - v.x * a * 6.41;
      b.box(ink, x, 2.871, z, 0.328, 5.723, 0.333);
      b.box(red, x, 3.201, z, 0.581, 2.856, 0.585);
      obstacles.push({ x, z, w: 0.28, d: 0.28 });
    }
    b.box(blue, p.x, 5.714, p.z, 13.268, 1.137, 0.367, yaw);
    for (let n = -10; n <= 10; n++)
      b.box(
        j === 0 ? (n % 2 ? ink : ivory) : n % 2 ? red : ivory,
        p.x + v.z * n * 0.592,
        5.787,
        p.z - v.x * n * 0.592,
        0.59,
        0.526,
        0.38,
        yaw
      );
    if (j === 0)
      for (let q = -9; q <= 9; q++)
        for (let a = 0; a < 2; a++)
          b.box((q + a) % 2 ? ink : ivory, p.x + q * 0.592, 0.152, p.z + a * 0.548, 0.595, 0.021, 0.551);
  });
  const original = diner(k);
  const dinerSite = scenery.site("pier", "OrbitDiner", original);
  dinerSite.position.copy(original.position);
  original.position.setScalar(0);
  scene.add(dinerSite);
  obstacles.push(
    { x: 228, z: 24, w: 10, d: 5.32 },
    { x: 228, z: 31.32, w: 0.966, d: 0.8 },
    { x: 216.1, z: 26.7, w: 0.3, d: 0.3 }
  );
  for (const side of [-1, 1])
    for (let j = 0; j < 3; j++) obstacles.push({ x: 228 + side * (3.62 + j * 2.74), z: 31.61, w: 1.134, d: 1.068 });
  const space = mountain(scene, k, obstacles);
  boulevard(b, obstacles, scenery);
  const palms = [
    [165, 52],
    [165, 32],
    [216, 34],
    [240, 35],
    [242, 16],
    [216, 15],
    [246, 34],
    [263, 34],
    [321, 46],
    [307, 23],
  ];
  for (let i = 0; i < 11; i++) for (const a of [-1, 1]) palms.push([345 + i * 10, 36 + a * 8]);
  const trunks = new Batch(k);
  palms.forEach(([x, z], i) => {
    const h = 6.389 + Math.sin(i) * 1.163;
    trunks.beam(wood, [x, 0, z], [x + 0.841, h, z], 0.382);
    for (let j = 0; j < 9; j++) {
      const a = j * 2.399;
      trunks.add(
        k.rock,
        j % 2 ? "#53a34b" : "#328453",
        x + 0.84 + Math.sin(a) * 1.48,
        h + Math.cos(j * 3) * 0.389,
        z + Math.cos(a) * 1.48,
        1.149,
        0.571,
        4.038,
        a,
        0.198
      );
    }
    const tree = scenery.site("pier", "Palm", trunks.group, b.group);
    tree.position.set(x, 0, z);
    tree.rotation.y = i * 2.4;
    tree.scale.y = h / 6.27;
    b.shadow(x, 0.066, z, 5);
    obstacles.push({ x, z, w: 0.218, d: 0.218 });
  });
  trunks.finish();
  scene.add(b.finish());
  const cars = racer(k);
  scene.add(cars);
  const run = attractions(scene, k, obstacles, scenery);
  return {
    pick: run.pick,
    dispose: run.dispose,
    rearview: run.rearview,
    update: (park: Park, trip: Trip, camera: T.PerspectiveCamera, orbit: number, tilt: number) => {
      const p = trip.racing ? trip.car : { x: 185, z: 16, yaw: 0 };
      cars.position.set(p.x, height(p.x, p.z) + 0.144, p.z);
      cars.rotation.y = -p.yaw;
      space(park.id === 1, performance.now() / 1000);
      run.update(park, camera, orbit, tilt);
    },
  };
}
const teal = "#107979";

// The elevated concourse links both end gates without blocking cars below.
function interchange(b: Batch, obstacles: Obstacle[]) {
  const y = deckHeight;
  b.box("#e8d6ae", 324.16, y - 0.21, 28, 18.87, 0.42, 6);
  b.box("#e8d6ae", 317, y - 0.21, 39, 4.55, 0.42, 16);
  b.box("#e8d6ae", 317, y - 0.21, 62, 4.55, 0.42, Math.hypot(30, y), 0, Math.atan(y / 30));
  b.box("#e99f37", 324.3, y + 0.013, 28, 14.6, 0.022, 0.31);
  for (const x of [317, 331.6]) b.box("#e99f37", x, y + 0.014, x === 317 ? 26.5 : 29.5, 0.31, 0.024, 3.31);
  function fence(x: number, z: number, u: number, v: number, drop = 0) {
    const n = Math.ceil(Math.hypot(x - u, z - v) / 2);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      b.box(teal, x + (u - x) * t, y + 0.5 - drop * t, z + (v - z) * t, 0.079, 1.13, 0.079);
    }
    for (const h of [0.22, 0.63, 1.06]) b.beam(h > 1 ? ivory : teal, [x, y + h, z], [u, y + h - drop, v], 0.074);
  }
  fence(318.92, 25, 333.55, 25);
  fence(319.2, 31, 329.59, 31);
  fence(333.55, 25, 333.55, 31);
  for (const s of [-1, 1]) {
    const x = 317 + s * 2.23;
    fence(x, s < 0 ? 25 : 31, x, 47);
    fence(x, 47, x, 77, y);
    obstacles.push({ x, z: 62, w: 0.06, d: 15 });
    b.box(teal, x, 2.55, 46, 0.36, 5.24, 0.39);
    b.box(teal, x, 1.75, 77, 0.134, 3.56, 0.132);
    b.box(teal, x, 2.53, 27, 0.32, 5.04, 0.39);
    obstacles.push({ x, z: 46, w: 0.18, d: 0.21 }, { x, z: 27, w: 0.18, d: 0.2 });
  }
  b.sign("MONORAIL    ↑", 317, 3.35, 77, 4.55, 0.89, teal);
  b.sign("ŌFUNA  ↑     PARK  →", 317, y + 2.44, 30, 5.41, 0.819, teal);
  b.sign("←  ŌFUNA     PARK  ↓", 331.5, y + 2.44, 25.3, 4.91, 0.79, blue);
  b.sign("←  PARK LINE     EXIT  ↑", 317, y + 2.44, 29.96, 5.41, 0.819, blue, ivory, Math.PI);
  for (const x of [317, 331.5]) {
    const z = x === 317 ? 30 : 25.3;
    b.box(blue, x, y + 2.44, z - 0.02, x === 317 ? 5.48 : 4.95, 0.849, 0.03);
    for (const a of [-1, 1]) b.box(teal, x + a * 2.19, y + 1.277, z, 0.076, 2.6, 0.076);
  }
  b.sign("ŌFUNA   •   PARK LINE", 317, y - 0.31, 47.05, 4.54, 0.61, blue);
}
