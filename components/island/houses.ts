import * as T from "three";

import { height, Obstacle } from "./map";
import { atLot, gardenEdges, Home, homeModel, homes } from "./neighborhoods";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, Palette, wood } from "./shapes";

const districts = {
  pine: { roofs: ["#394f5d", "#40756e", "#964330"], walls: ["#e9b778", "#ffebc1", "#ca8155"] },
  hill: { roofs: ["#bb5036", "#7c3932", "#cf6935"], walls: ["#ffe8b9", "#f9d4ad", "#fff4da"] },
  bay: { roofs: ["#227372", "#385875", "#2d746a"], walls: ["#fff4dd", "#9ad7cc", "#ffdf88"] },
  station: { roofs: ["#304959", "#43596b", "#304959"], walls: ["#f2c375", "#f4e9d2", "#cf7851"] },
  garden: { roofs: ["#45605c", "#c96232", "#48826f"], walls: ["#d8e1a6", "#fff1bc", "#f4c38e"] },
};

function cottage(k: Palette, lot: Home) {
  const b = new Batch(k);
  const { district, index } = lot;
  const palette = districts[district];
  const roof = palette.roofs[index % 3],
    wall = palette.walls[index % 3];
  const upper = district === "station" || (district !== "bay" && index % 3 === 1);
  const eaves = upper ? 5.52 : 3.12;
  const trim = district === "bay" ? ivory : "#654334";
  const accent = ["#1e7972", "#b94b32", "#31556a"][index % 3];
  // A stone plinth meets the slope. The entrance is level with the top step.
  b.box("#877563", 0, -0.66, 0, 7, 1.49, 5.86);
  b.box(wall, 0, eaves / 2, 0, 6.88, eaves, 5.72);
  b.box(trim, 0, 0.24, 0, 6.96, 0.32, 5.8);
  b.box(roof, 0, eaves + 1.55, 0, 7.88, 0.22, 0.29);
  for (const s of [-1, 1]) {
    b.box(roof, 0, eaves + 0.73, s * 1.69, 7.78, 0.21, 3.83, 0, s * 0.432);
    b.box(trim, 0, eaves - 0.08, s * 3.43, 7.85, 0.17, 0.14);
    b.box(ivory, 0, eaves + 0.014, s * 3.44, 7.86, 0.067, 0.15);
    for (let j = -10; j <= 10; j++) b.box(roof, j * 0.37, eaves + 0.85, s * 1.71, 0.055, 0.067, 3.77, 0, s * 0.432);
    for (let j = 0; j < 9; j++) b.box(wall, s * 3.4, eaves + 0.077 + j * 0.15, 0, 0.11, 0.16, 5.71 - j * 0.628);
    for (const end of [-1, 1]) b.box(trim, 3.4 * s, eaves / 2, end * 2.84, 0.16, eaves, 0.16);
    for (let floor = 0; floor <= Number(upper); floor++) {
      const y = 1.65 + floor * 2.34;
      for (const end of [-1, 1]) {
        b.box(trim, s * 2, y, end * 2.89, 1.91, 1.54, 0.14);
        b.box(k.window, s * 2, y, end * 2.97, 1.69, 1.32, 0.06);
        b.box(ivory, s * 2, y, end * 3.016, 0.065, 1.34, 0.04);
        b.box(ivory, s * 2, y + 0.32, end * 3.016, 1.7, 0.052, 0.04);
        b.box(trim, s * 2, y - 0.78, end * 3.05, 2.03, 0.11, 0.43);
      }
      b.box(trim, s * 3.46, y, 0, 0.11, 1.4, 2.42);
      b.box(k.window, s * 3.53, y, 0, 0.06, 1.23, 2.2);
      for (const z of [-0.57, 0, 0.57]) b.box(ivory, s * 3.58, y, z, 0.04, 1.24, 0.05);
      b.box(roof, s * 3.63, y + 0.82, 0, 0.51, 0.1, 2.66, 0, 0, -s * 0.21);
    }
    // Flower boxes and timber shutters facing the street.
    b.box("#b95b36", s * 2, 0.89, 3.21, 1.84, 0.32, 0.4);
    for (let j = -2; j <= 2; j++) {
      const x = s * 2 + j * 0.34;
      b.add(k.rock, "#4c803b", x, 1.1, 3.2, 0.47, 0.37, 0.44, j);
      b.ball(j % 2 ? "#ffdb5a" : "#ff8163", x, 1.27, 3.27, 0.19);
    }
    if (upper) {
      b.box(trim, 2 * s, 3.18, 3.17, 2.3, 0.14, 0.69);
      for (let j = -4; j <= 4; j++) b.box(trim, 2 * s + j * 0.265, 3.52, 3.48, 0.06, 0.64, 0.06);
      b.box(trim, 2 * s, 3.85, 3.48, 2.29, 0.095, 0.09);
    }
  }
  b.box(trim, 0, 1.29, 2.96, 1.63, 2.54, 0.21);
  b.box(accent, 0, 1.24, 3.08, 1.33, 2.35, 0.08);
  b.box(k.window, 0, 1.85, 3.14, 0.93, 0.84, 0.064);
  b.ball("#ffc758", 0.47, 1.08, 3.19, 0.141);
  b.box(roof, 0, 2.74, 3.24, 2.04, 0.15, 1.04, 0, 0.22);
  if (district === "pine") {
    b.box("#a8583c", 2.2, eaves + 1.22, -1.31, 0.62, 1.98, 0.67);
    b.box(ink, 2.2, eaves + 2.23, -1.31, 0.78, 0.17, 0.81);
  }
  if (district === "bay" || district === "station") {
    for (let j = -9; j <= 9; j++) {
      const tint = j % 2 ? ivory : accent;
      b.box(tint, j * 0.35, 2.83, 3.31, 0.354, 0.109, 1.08, 0, 0.28);
      b.box(tint, j * 0.35, 2.58, 3.81, 0.354, 0.24, 0.09);
    }
  }
  return b;
}

// Towels hang from a fixed line. Only the loose hems catch the sea breeze.
function washing(k: Palette, group: T.Group, phase: number) {
  const line = new Batch(k);
  for (const side of [-1, 1]) line.beam(ink, [side * 2.05, 5.19, 2.87], [side * 2.05, 5.19, 3.72], 0.045);
  const drop = (u: number) => 5.04 + 0.036 * u * u;
  for (let i = -4; i < 4; i++)
    line.beam(wood, [i * 0.51, drop(i * 0.51), 3.72], [(i + 1) * 0.51, drop((i + 1) * 0.51), 3.72], 0.016);
  const fabric = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  const sheets = [-1.18, -0.29, 0.83].map((x, i) => {
    const width = [0.64, 0.87, 1.08][i],
      length = [0.92, 0.65, 1.16][i];
    for (const side of [-1, 1])
      line.box("#d9a661", x + side * width * 0.4, drop(x + side * width * 0.4), 3.74, 0.04, 0.15, 0.058);
    const geo = new T.PlaneGeometry(1, 1, 6, 6),
      pos = geo.getAttribute("position");
    const colors: number[] = [];
    for (let j = 0; j < pos.count; j++) {
      const stripe = (Math.floor(j / 7) === 5 || Math.floor(j / 7) === 1) && i !== 1;
      new T.Color(stripe ? ivory : ["#398796", "#efb555", "#d4603e"][(i + phase) % 3]).toArray(colors, colors.length);
    }
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    const mesh = new T.Mesh(geo, fabric);
    mesh.position.set(x, drop(x), 3.72);
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return (t: number) => {
      for (let j = 0; j < pos.count; j++) {
        const u = (j % 7) / 6 - 0.5,
          v = Math.floor(j / 7) / 6;
        const sway = 0.19 * Math.sin(t * 1.76 + phase + x + u * 2 - v) + 0.063 * Math.cos(13 * u + t * 3.1 + v * 2);
        pos.setXYZ(
          j,
          u * width,
          drop(x + u * width) - drop(x) - v * length * (1 - sway * sway * 0.5),
          v * sway + 0.028 * Math.sin(u * 13)
        );
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    };
  });
  group.add(line.finish());
  return (t: number) => sheets.forEach((move) => move(t));
}

export function residences(scene: T.Scene, k: Palette, obstacles: Obstacle[], scenery: Scenery) {
  const breeze: ((t: number, cam?: T.Vector3) => void)[] = [];
  for (const lot of homes) {
    const { x, z, yaw, w, d } = lot;
    const home = cottage(k, lot);
    const level = (a: number, f: number) => {
      const p = atLot(lot, a, f);
      return height(p.x, p.z);
    };
    const floor = level(0, 3.23) + 0.21;
    const bay = lot.district === "bay";
    const path = new Batch(k);
    // Close-set pavers follow the terrain from each door to the road shoulder.
    for (let j = 0; j < 7; j++) {
      const f = 3.39 + j * 0.45;
      const y = j === 0 ? 0 : level(0, f) - floor + 0.061;
      path.box(j === 0 ? wood : j % 2 ? "#dcc097" : "#edd1a4", 0, y - 0.18, f, j ? 1.45 : 1.94, 0.36, 0.434);
    }
    const name = homeModel(lot);
    // The lightweight fallback shares the same footprint as the loaded scene.
    const edges = gardenEdges(lot);
    for (const edge of edges) {
      const a = (edge.x - x) * Math.cos(yaw) - (edge.z - z) * Math.sin(yaw);
      const f = (edge.x - x) * Math.sin(yaw) + (edge.z - z) * Math.cos(yaw);
      home.box(wood, a, level(a, f) - floor + 0.12, f, edge.w * 2, 0.37, edge.d * 2);
      home.add(k.rock, "#538144", a, level(a, f) - floor + 0.48, f, edge.w * 2, 0.69, edge.d * 2);
    }
    // Footings extend down to the sloping ground below the porch rail.
    if (name !== "Station22" && (lot.district !== "bay" || name === "BayHouse")) {
      for (const side of [-1, 1]) {
        const shop = ["Hill238", "Garden118", "Pine137"].includes(name);
        path.box(
          "#84523c",
          side * (shop ? 2.59 : 2.4),
          shop ? -0.37 : -0.241,
          shop ? 4.54 : 4.437,
          shop ? 2.51 : 2.335,
          shop ? 0.885 : 0.964,
          0.46
        );
      }
    }
    const group = scenery.site(bay ? "bay" : "streets", name, home.finish());
    if (["Pine173", "Hill226", "Garden134"].includes(name)) {
      const swayHouse = washing(k, group, breeze.length);
      let posed = false;
      breeze.push((t, cam) => {
        if (!posed || !cam || (cam.x - x) ** 2 + (cam.z - z) ** 2 < 90 * 90) {
          posed = true;
          swayHouse(t);
        }
      });
    }
    group.add(path.finish());
    group.position.set(x, floor, z);
    group.rotation.y = yaw;
    group.updateMatrix();
    group.matrixAutoUpdate = false;
    scene.add(group);
    obstacles.push({ x, z, yaw, w, d, overhang: 1.18 }, ...edges);
  }
  return (t: number, cam?: T.Vector3) => breeze.forEach((sway) => sway(t, cam));
}
