import * as T from "three";

import { streetClock } from "./boulevard";
import { openPlots } from "./plots";
import { residences } from "./houses";
import { height, Obstacle, places, randomSequence } from "./map";
import { bayLamps, bayRail, baySeating, camps, shops } from "./neighborhoods";
import { parkPrint } from "./prints";
import { Scenery } from "./scenery";
import { Batch, freezeStatic, ink, ivory, Palette, wood } from "./shapes";
import { marquee, shopfront } from "./shopfronts";

const red = "#dd4226",
  teal = "#1b7774",
  gold = "#ffb423",
  slate = "#365065";
const half = Math.PI / 2;
function cabin(k: Palette, label: string, paint: string, roof: string) {
  const b = new Batch(k);
  b.box("#9d7555", 0, -0.345, 0, 10.48, 1.91, 6.51);
  if (label === "ROOM") {
    b.box("#315664", 0, 2, -2.93, 9.71, 4, 0.2);
    for (const side of [-1, 1]) b.box("#315664", side * 4.76, 2, 0, 0.19, 4, 5.98);
    b.box(wood, 0, 4, 0, 9.71, 0.27, 6.1);
    b.box("#bd7950", -1, 1.129, 1.598, 6.95, 0.179, 1.427);
    b.box(ivory, 3.5, 0.78, -0.59, 1.9, 0.75, 3.7);
    b.box(teal, 3.5, 1.127, 0.045, 1.95, 0.23, 2.61);
    return b.finish();
  }
  b.box(paint, 0, 2.548, 0, 10, 4.017, 6);
  for (let j = 0; j < 12; j++) b.box("#b26b3e", 0, 0.638 + j * 0.328, 3, 10.029, 0.026, 0.024);
  for (const s of [-1, 1]) {
    b.box(roof, 0, 5.146, s * 1.913, 11.267, 0.303, 4.485, 0, s * 0.434);
    for (let i = -10; i <= 10; i++) b.box(roof, i * 0.536, 5.264, s * 2.037, 0.068, 0.121, 4.526, 0, s * 0.434);
    b.box(ivory, 0, 4.174, s * 3.981, 11.362, 0.169, 0.158);
    b.box(wood, s * 4.927, 2.382, 3, 0.269, 4.036, 0.273);
    b.box(wood, s * 4.927, 2.382, -3, 0.269, 4.036, 0.273);
    for (let i = 0; i < 11; i++) b.box(paint, s * 4.97, 4.53 + i * 0.138, 0, 0.125, 0.181, 6 - i * 0.568);
    for (const end of [-1, 1]) {
      const z = 3.051 * end;
      b.box(wood, s * 2.965, 2.48, z, 2.924, 2.247, 0.145);
      b.box(k.window, s * 2.965, 2.48, z * 1.028, 2.67, 1.997, 0.085);
      b.box(ivory, s * 2.965, 2.48, z * 1.04, 0.098, 2.015, 0.085);
      b.box(ivory, s * 2.965, 2.821, z * 1.04, 2.686, 0.092, 0.082);
      b.box(wood, s * 2.965, 1.342, z * 1.04, 3.213, 0.145, 0.437);
    }
    b.box(wood, s * 4.695, 2.363, 4.58, 0.208, 3.997, 0.218);
    b.box(ivory, s * 4.695, 0.857, 4.58, 0.347, 1.11, 0.367);
  }
  b.box(wood, 0, 2.046, 3.113, 1.924, 2.928, 0.185);
  b.box(teal, 0, 2.027, 3.219, 1.68, 2.84, 0.147);
  b.box(k.window, 0, 2.548, 3.301, 1.337, 1.436, 0.058);
  b.ball(gold, 0.626, 1.904, 3.359, 0.143);
  for (let j = 0; j < 3; j++) b.box("#cc975d", 0, 0.454 - j * 0.181, 4.067 + j * 0.536, 9.94 - j * 1.364, 0.237, 2.33);
  for (let j = -9; j <= 9; j++) {
    const color = j % 2 ? ivory : roof;
    b.box(color, j * 0.574, 3.956, 4.018, 0.576, 0.113, 2.376, 0, 0.198);
    b.box(color, j * 0.574, 3.613, 5.176, 0.576, 0.313, 0.106);
  }
  shopfront(b, label);
  b.box(wood, 0, 4.882, 3.983, 6.65, 1.376, 0.225);
  b.sign(label, 0, 4.89, 4.113, 6.51, 1.263, teal);
  b.box("#a85337", 3.617, 5.87, -1.24, 0.964, 2.536, 0.902);
  b.box(wood, 3.617, 7.121, -1.24, 1.166, 0.246, 1.117);
  return b.finish();
}

function beacon(k: Palette) {
  const b = new Batch(k);
  for (let i = 0; i < 5; i++)
    b.add(
      new T.CylinderGeometry(2.62 - i * 0.24, 2.86 - i * 0.24, 3.21, 20),
      i % 2 ? red : ivory,
      0,
      1.58 + i * 3.2,
      0
    );
  b.cylinder(slate, 0, 16, 0, 5.67, 0.461);
  b.cylinder(ink, 0, 16.331, 0, 3.621, 0.487);
  b.cylinder(new T.MeshBasicMaterial({ color: "#ffeda2" }), 0, 17.772, 0, 3.442, 2.624);
  b.cylinder(slate, 0, 19.092, 0, 4.644, 0.286);
  b.add(k.cone, red, 0, 20.041, 0, 4.673, 1.969, 4.673);
  b.beam(ink, [0, 20, 0], [0, 22.273, 0], 0.119);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8,
      x = Math.cos(a),
      z = Math.sin(a);
    b.add(k.pole, ink, x * 2.624, 16.751, z * 2.624, 0.064, 1.146, 0.064);
    b.beam(
      ink,
      [x * 2.624, 17.293, z * 2.624],
      [Math.cos(a + Math.PI / 8) * 2.624, 17.293, Math.sin(a + Math.PI / 8) * 2.624],
      0.081
    );
    if (i % 2 === 0) b.add(k.pole, ink, x * 1.669, 17.72, z * 1.669, 0.132, 2.761, 0.132);
  }
  for (let i = 0; i < 4; i++) b.box(slate, 0, 2.381 + i * 3.177, 2.657 - i * 0.24, 0.768, 1.31, 0.295);
  b.box(teal, 0, 1.647, 2.741, 1.692, 3.422, 0.384);
  b.box(wood, 0, 3.347, 2.868, 2.162, 0.177, 0.891);
  for (const s of [-1, 1]) {
    b.box(ivory, s * 0.879, 1.714, 2.814, 0.18, 3.352, 0.279);
    for (let j = 0; j < 4; j++) b.box(ivory, s * 1.381, 0.138 + j * 0.185, 4.9 - j * 0.391, 0.157, 0.273, 0.445);
    b.beam(teal, [s * 1.363, 0.897, 5.023], [s * 1.363, 1.573, 3.074], 0.076);
    for (const z of [3.122, 4.93]) b.box(teal, s * 1.363, 0.724, z, 0.105, z > 4 ? 0.429 : 1.64, 0.104);
  }
  for (let j = 0; j < 4; j++) b.box("#a18a70", 0, 0.139 + j * 0.184, 4.899 - j * 0.477, 2.677, 0.292, 0.506);
  b.cylinder(ink, 0, 2.413, 2.968, 0.991, 0.114, half);
  b.cylinder(k.window, 0, 2.413, 3.041, 0.834, 0.065, half);
  b.box(ivory, 0, 2.413, 3.086, 0.053, 0.842, 0.051);
  b.box(ivory, 0, 2.413, 3.086, 0.842, 0.053, 0.047);
  b.ball(gold, 0.619, 1.416, 2.986, 0.158);
  for (let j = 1; j < 4; j++) {
    const y = 2.381 + j * 3.177,
      z = 2.657 - j * 0.24;
    b.box(k.window, 0, y, z + 0.15, 0.563, 1.107, 0.074);
    b.box(ivory, 0, y, z + 0.191, 0.563, 0.064, 0.03);
    b.box(ivory, 0, y - 0.67, z + 0.133, 0.997, 0.136, 0.39);
  }
  const ring = new T.TorusGeometry(0.489, 0.113, 8, 32);
  b.add(ring, "#f95122", -1.659, 2.007, 2.363, 1, 1, 1, -0.553);
  for (let j = 0; j < 4; j++) {
    const t = j * half;
    b.ball(ivory, -1.659 + 0.413 * Math.cos(t), 2.007 + 0.485 * Math.sin(t), 2.363 + 0.258 * Math.cos(t), 0.24);
  }
  return b.finish();
}

function sailingBoat(k: Palette, index: number) {
  const b = new Batch(k, false),
    tint = [red, teal, gold][index % 3];
  b.round(wood, 0, 0.093, 0, 2.659, 0.973, 6.51, 0.44);
  b.round(ivory, 0, 0.336, 0, 2.763, 0.773, 6.723, 0.369);
  b.round(tint, 0, 0.317, 0, 2.783, 0.192, 6.744, 0.086);
  b.round(ivory, 0, 0.98, 1, 1.927, 0.806, 2.95);
  b.box(ink, 0, 1.127, 1, 1.965, 0.326, 2.414);
  b.beam(wood, [0, 0.431, 0], [0, 9.523, 0], 0.138);
  for (const s of [-1, 1]) {
    const f = new T.BufferGeometry();
    f.setAttribute(
      "position",
      new T.Float32BufferAttribute([0, 1.654, s * 0.193, 0, 1.689, s * 3.56, 0, s > 0 ? 9.232 : 7.129, s * 0.192], 3)
    );
    f.computeVertexNormals();
    b.add(f, new T.MeshLambertMaterial({ color: s > 0 ? ivory : tint, side: T.DoubleSide }), 0, 0, 0);
  }
  b.beam(ink, [0, 4.21, 0], [0, 1.7, -3.51], 0.03);
  b.box(tint, 0, 9.22, -0.74, 0.056, 0.48, 1.48);
  // A broken waterline moves with the vessel.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      b.ball("#bceadc", side * (1.33 + 0.09 * Math.sin(j)), 0.035, j - 2.5, 0.25, 0.068, 0.92);
    }
  }
  return b.finish();
}

export function village(scene: T.Scene, k: Palette, obstacles: Obstacle[], scenery: Scenery) {
  const rand = randomSequence(400);
  const b = new Batch(k);
  function building(g: T.Group, x: number, z: number, yaw: number, w: number, d: number, y = height(x, z)) {
    g.position.set(x, y, z);
    g.rotation.y = yaw;
    g.updateMatrix();
    g.matrixAutoUpdate = false;
    scene.add(g);
    obstacles.push({ x, z, w, d, yaw, overhang: w > 1 ? 1.12 : undefined });
  }
  for (const { label, x, z, yaw, wall, roof, model } of shops) {
    const y = model === "Seaside" ? 0.49 : model === "PineWorks" ? height(x, z + 4) + 0.21 : height(x - 3, z) + 0.28;
    const old = cabin(k, label, wall, roof);
    old.position.y = model === "PineWorks" ? 0 : height(x, z) - y;
    building(scenery.site("coast", model, old), x, z, yaw, 5, 3, y);
    if (label === "ROOM") {
      const dir = Math.cos(yaw);
      for (let i = 0; i < 5; i++) {
        const f = z + dir * (5.44 + i * 0.49);
        b.box(i % 2 ? "#c69e79" : "#dfb993", x, height(x, f) - 0.076, f, 2.86, 0.26, 0.48);
      }
    }
  }
  const tower = beacon(k);
  tower.scale.setScalar(0.81);
  building(scenery.site("coast", "Beacon", tower), places[1].x, places[1].z, 1.122, 2.6, 2.6);
  // Light the lantern itself from every approach. Shield the inland
  // half of the sweep so the beam never shines down the approach road.
  const beaconLight = new T.Group();
  beaconLight.position.set(places[1].x, height(places[1].x, places[1].z) + 13.56, places[1].z);
  const glow = new T.Mesh(
    new T.CylinderGeometry(1.413, 1.413, 1.33, 24),
    new T.MeshBasicMaterial({
      color: "#ffe192",
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    })
  );
  const cone = new T.CylinderGeometry(3.67, 0.51, 41, 24, 1, true);
  cone.rotateX(Math.PI / 2);
  cone.translate(0, 0, 21.79);
  const mist = new T.Mesh(
    cone,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { strength: { value: 0 } },
      vertexShader: `varying float fade;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        float edge=abs(dot(normalMatrix*normal,normalize(p.xyz)));
        fade=(1.-uv.y)*(1.-uv.y)*smoothstep(.0,.85,edge);
        gl_Position=projectionMatrix*p;
      }`,
      fragmentShader: `varying float fade; uniform float strength;
      void main(){gl_FragColor=vec4(1.,.85,.52,fade*strength);}`,
    })
  );
  beaconLight.add(glow, mist);
  scene.add(beaconLight);
  const room = places[2];
  obstacles.push({ x: room.x, z: room.z + 3.73, w: 4.84, d: 0.86 });
  const bay = places[4];
  const benches = new Batch(k);
  for (const side of [-1, 1]) {
    const x = side * 3.17;
    benches.box(wood, x, 0.55, 0, 2.67, 0.09, 0.74);
    benches.box(wood, x, 0.92, -0.33, 2.67, 0.53, 0.084);
    for (const dx of [-1, 1]) benches.box(ink, x + dx, 0.26, 0, 0.116, 0.62, 0.52);
  }
  for (let j = -3; j <= 3; j++) benches.cylinder(wood, j * 2.1, 0.14, 4.33, 0.23, 0.97);
  benches.box(ivory, 0, 0.34, 4.33, 12.6, 0.04, 0.04);
  const seating = scenery.site("bay", "SeaBenches", benches.finish());
  seating.position.set(bay.x, height(bay.x, bay.z), bay.z);
  seating.updateMatrix();
  seating.matrixAutoUpdate = false;
  scene.add(seating);
  obstacles.push(...baySeating);
  const cinema = places[3],
    cy = height(cinema.x, cinema.z);
  b.box(wood, 115, cy + 5.113, 9, 0.548, 8.521, 16.7);
  b.box(slate, 114.673, cy + 5.113, 9, 0.15, 8.002, 16.32);
  const crown = scenery.site("coast", "CinemaCrown");
  crown.position.set(cinema.x, cy, cinema.z);
  crown.rotation.y = -half;
  crown.updateMatrix();
  crown.matrixAutoUpdate = false;
  scene.add(crown);
  marquee(b, cy);
  for (const s of [-1, 1]) b.box(wood, 115, cy + 2.091, 9 + 6.6 * s, 0.47, 6, 0.49);
  obstacles.push({ x: 115, z: 9, w: 0.45, d: 8.36, overhang: 0.54 });
  // Station platform and benches.
  b.box("#be9972", 12.84, 0.089, 22.25, 4.235, 0.792, 21.72);
  b.box(gold, 11, 0.502, 22.25, 0.196, 0.03, 21.709);
  for (const z of [13.5, 29]) {
    obstacles.push({ x: 12.66, z, w: 0.42, d: 1.882 });
    b.box(wood, 12.6, 1.005, z, 0.717, 0.12, 3.764);
    b.box(wood, 12.967, 1.374, z, 0.134, 0.654, 3.764);
    for (const s of [-1, 1]) b.box(ink, 12.6, 0.73, z + 1.45 * s, 0.565, 0.527, 0.147);
  }
  const clock = new Batch(k);
  const updateClock = streetClock(clock, 0, 0);
  building(clock.finish(), 13.79, 32, half, 0.51, 0.51, 0.42);
  const board = new Batch(k);
  const boardX = 5.28,
    boardZ = 36.64;
  board.round("#163444", 0, 2.288, 0, 3.96, 2.56, 0.164, 0.079);
  board.add(k.plane, parkPrint(), 0, 2.288, 0.086, 3.9, 2.478);
  for (const side of [-1, 1]) {
    board.cylinder(teal, side * 1.485, 0.474, 0, 0.14, 1.28);
    board.cylinder(gold, side * 1.485, 0.834, 0, 0.17, 0.1);
  }
  board.group.rotation.y = -0.245;
  board.group.position.set(boardX, height(boardX, boardZ), boardZ);
  scene.add(freezeStatic(board.finish()));
  obstacles.push({ x: boardX, z: boardZ, w: 1.98, d: 0.11, yaw: -0.245 });
  // Painted timber fencing, with gaps at the paths down to the water.
  for (let i = 0; i < 19; i++) {
    const z = 84 - i * 3.125,
      x = -6.38 + Math.sin(z * 0.093) * 0.64;
    if (z < 65) break;
    b.box("#a76232", x, 0.589, z, 0.234, 1.233, 0.218);
    b.box(ivory, x, 1.163, z, 0.235, 0.135, 0.221);
    if (i !== 0)
      for (const y of [0.41, 0.872]) {
        const prev = -6.38 + Math.sin((z + 3.125) * 0.093) * 0.64;
        b.box("#bf743b", (x + prev) / 2, y, z + 1.56, 0.116, 0.163, 3.192, Math.atan2(prev - x, 3.125));
      }
    obstacles.push({ x, z, w: 0.116, d: 1.46 });
  }
  for (const [x, z, yaw, label] of [
    [5.34, 14, -0.26, "STATION →"],
    [-9.68, -4.4, 0.51, "← LIGHTHOUSE"],
    [48, -66, Math.PI, "MARKET →"],
    [96, 9, 1.032, "← PIER"],
    [47, 76, 0, "← MARKET"],
  ] as const) {
    const sign = new Batch(k);
    sign.box(wood, 0, 1.343, -0.115, 0.153, 2.74, 0.194);
    sign.box(wood, 0, 2.155, 0, 2.974, 0.806, 0.17);
    sign.sign(label, 0, 2.155, 0.092, 2.849, 0.698, teal);
    const g = sign.finish();
    g.position.set(x, height(x, z), z);
    g.rotation.y = yaw;
    scene.add(freezeStatic(g));
    obstacles.push({ x, z, w: 0.081, d: 0.081 });
  }
  const sway = residences(scene, k, obstacles, scenery);
  openPlots(scene, k, obstacles);
  // Enamel lamp posts mark the gaps between storefronts and the waterfront turn.
  const lantern = new T.MeshLambertMaterial({ color: "#ffdf8b", emissive: "#ffd37b", emissiveIntensity: 0 });
  for (const { x, z } of bayLamps) {
    const y = height(x, z);
    b.cylinder(teal, x, y + 1.77, z, 0.119, 3.6);
    b.cylinder(teal, x, y + 0.35, z, 0.32, 0.78);
    b.cylinder(gold, x, y + 0.75, z, 0.325, 0.068);
    b.beam(teal, [x, y + 3.51, z], [x, y + 3.87, z - 0.31], 0.119);
    b.beam(teal, [x, y + 3.87, z - 0.31], [x, y + 3.87, z - 0.73], 0.119);
    b.add(k.cone, teal, x, y + 3.69, z - 0.73, 0.73, 0.43, 0.73);
    b.ball(lantern, x, y + 3.37, z - 0.73, 0.44, 0.49, 0.44);
  }
  const { x: bx, z: bz } = bayRail;
  for (let j = 0; j < 16; j++) b.box(j % 3 ? "#b4754d" : "#c88b62", bx, -0.061, bz - j * 0.237, 5.18, 0.476, 0.228);
  for (let j = -2; j <= 2; j++) {
    const x = bx + j * 1.2;
    b.cylinder(wood, x, 0.64, bz, 0.23, 1.38);
    b.cylinder(ivory, x, 1.31, bz, 0.24, 0.13);
    if (j < 2)
      for (const y of [0.69, 1.14]) {
        b.beam(ivory, [x, y, bz], [x + 0.6, y - 0.126, bz], 0.053);
        b.beam(ivory, [x + 0.6, y - 0.126, bz], [x + 1.2, y, bz], 0.053);
      }
  }
  obstacles.push(...bayLamps, bayRail);
  // A sheltered campground between the garden street and the local line.
  for (const [i, { x, z }] of Array.from(camps.entries())) {
    const y = height(x, z);
    const canvas = new Batch(k);
    canvas.add(k.cone, "#ea7626", 0, 1.652, 0, 5.231, 3.827, 5.231);
    canvas.add(k.cone, ivory, 0, 3.34, 0, 1.556, 1.251, 1.556);
    canvas.add(k.rock, "#463335", 0, 0.464, 1.804, 1.396, 2.302, 0.571);
    const tent = scenery.site("coast", i === 0 || i === 3 ? "RidgeTent" : "BellTent", canvas.finish());
    tent.position.set(x, y, z);
    tent.updateMatrix();
    tent.matrixAutoUpdate = false;
    scene.add(tent);
    b.box(wood, x, y + 0.359, z + 4, 3.574, 0.248, 1.75);
    for (const a of [-1, 1]) {
      b.box(wood, x, y + 0.093, z + 4 + a * 1.34, 3.621, 0.153, 0.477);
      for (const t of [-1, 1]) b.box(wood, x + t * 1.282, y - 0.179, z + 4 + a * 1.34, 0.213, 0.471, 0.357);
      b.add(k.pole, ivory, x + a * 0.772, y + 0.629, z + 4, 0.227, 0.311, 0.227);
    }
    b.box(red, x, y + 0.561, z + 4.091, 0.913, 0.144, 0.523);
    b.box(ivory, x, y + 0.602, z + 4.091, 0.917, 0.042, 0.527);
    b.shadow(x, y + 0.016, z, 5.44, 5.44);
    for (const s of [-1, 1]) b.box(wood, x + s * 1.382, y + 0.024, z + 4, 0.351, 0.681, 1.553);
    obstacles.push({ x, z, w: 1.934, d: 1.934, overhang: 0.51 }, { x, z: z + 4, w: 1.8, d: 1.42 });
  }
  scene.add(b.finish(56));
  const boatSpecs = [
    [-26.3, 5],
    [-46, -2],
    [-60, 32],
    [-71, -32],
    [56, 127],
    [86, 118],
    [150, 29],
    [194, -6],
    [223, -11],
    [250, 9],
    [281, 10],
    [0, -95],
    [183, 60],
    [161, 73],
    [264, 63],
    [283, 72],
    [297, 59],
  ].map(([x, z], i) => ({
    x,
    z,
    yaw: i === 0 ? 1.23 : 0.7 + rand() * 1.63,
    scale: i === 0 || i === 15 || i === 12 ? 0.8 : 1,
  }));
  const fallbackBoats = boatSpecs.map(({ x, z, yaw, scale }, i) => {
    const g = sailingBoat(k, i);
    g.position.set(x, -1.066, z);
    g.rotation.y = yaw;
    g.scale.setScalar(scale);
    scene.add(g);
    return g;
  });
  const cutterMeshes: { mesh: T.InstancedMesh; local: T.Matrix4 }[] = [];
  scenery.template("coast", "Cutter", (model) => {
    model.traverse((o) => {
      if (!(o instanceof T.Mesh)) return;
      const inst = new T.InstancedMesh(o.geometry, o.material, boatSpecs.length);
      inst.castShadow = inst.receiveShadow = true;
      inst.boundingSphere = new T.Sphere(new T.Vector3(113, 0, 48), 215);
      inst.name = "Cutter";
      scene.add(inst);
      cutterMeshes.push({ mesh: inst, local: o.matrixWorld.clone() });
    });
    boatsPosed = false;
    for (const fb of fallbackBoats) {
      scene.remove(fb);
      fb.traverse((o) => {
        if (o instanceof T.InstancedMesh) o.dispose();
        if (o instanceof T.Mesh) {
          if (!k.isShared(o.geometry)) o.geometry.dispose();
          if (!k.isShared(o.material)) (o.material as T.Material).dispose();
        }
      });
    }
    fallbackBoats.length = 0;
  });
  const boatObj = new T.Object3D();
  const boatMat = new T.Matrix4();
  let boatsPosed = false;
  return (t: number, night: number, cam?: T.Vector3) => {
    sway(t, cam);
    const angle = (t * Math.PI) / 6;
    const on = T.MathUtils.smoothstep(night, 0.22, 0.82);
    lantern.emissiveIntensity = on * 1.5;
    beaconLight.visible = on > 0;
    glow.material.opacity = on * (0.58 + 0.31 * Math.cos(angle));
    mist.rotation.y = angle;
    mist.material.uniforms.strength.value = 0.32 * on * T.MathUtils.smoothstep(-Math.sin(angle), 0.07, 0.52);
    mist.visible = mist.material.uniforms.strength.value > 0;
    updateClock();
    if (!boatsPosed || !cam || cam.x < 370) {
      boatsPosed = true;
      if (cutterMeshes.length) {
        for (let i = 0; i < boatSpecs.length; i++) {
          const { x, z, yaw, scale } = boatSpecs[i];
          boatObj.position.set(x, -1.084 + 0.083 * Math.sin(t * 1.268 + i), z);
          boatObj.rotation.set(Math.sin(t * 1.46 + i) * 0.048, yaw, 0);
          boatObj.scale.setScalar(scale);
          boatObj.updateMatrix();
          for (let j = 0; j < cutterMeshes.length; j++) {
            boatMat.multiplyMatrices(boatObj.matrix, cutterMeshes[j].local);
            cutterMeshes[j].mesh.setMatrixAt(i, boatMat);
          }
        }
        for (let j = 0; j < cutterMeshes.length; j++) cutterMeshes[j].mesh.instanceMatrix.needsUpdate = true;
      } else {
        for (let i = 0; i < fallbackBoats.length; i++) {
          const g = fallbackBoats[i];
          g.rotation.x = Math.sin(t * 1.46 + i) * 0.048;
          g.position.y = -1.084 + 0.083 * Math.sin(t * 1.268 + i);
        }
      }
    }
  };
}
