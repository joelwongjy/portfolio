import * as T from "three";

import { height, Obstacle } from "./map";
import { atLot, gardenEdges, Home, homes } from "./neighborhoods";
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

export function residences(scene: T.Scene, k: Palette, obstacles: Obstacle[], fallback: T.Group) {
  for (const lot of homes) {
    const { x, z, yaw, w, d } = lot;
    const home = cottage(k, lot);
    const level = (a: number, f: number) => {
      const p = atLot(lot, a, f);
      return height(p.x, p.z);
    };
    const floor = level(0, 3.23) + 0.21;
    const bay = lot.district === "bay";
    const path = bay ? new Batch(k) : home;
    // Close-set pavers follow the terrain from each door to the road shoulder.
    for (let j = 0; j < 7; j++) {
      const f = 3.39 + j * 0.45;
      const y = j === 0 ? 0 : level(0, f) - floor + 0.061;
      path.box(j === 0 ? wood : j % 2 ? "#dcc097" : "#edd1a4", 0, y - 0.18, f, j ? 1.45 : 1.94, 0.36, 0.434);
    }
    for (const s of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const a = s * (1.45 + j * 0.55),
          f = 4.62;
        const y = level(a, f) - floor;
        home.box("#a5805f", a, y + 0.085, f, 0.56, 0.35, 0.56);
        home.add(k.rock, j % 2 ? "#698d39" : "#538144", a, y + 0.46, f, 0.94, 0.72 + 0.1 * Math.sin(j), 0.85, j);
      }
    }
    const y = level(-1.25, 4.96) - floor;
    home.box(wood, -1.25, y + 0.51, 4.96, 0.11, 1.06, 0.11);
    home.box("#be4630", -1.25, y + 1.03, 4.96, 0.53, 0.44, 0.32);
    home.box(ink, -1.25, y + 1.08, 5.13, 0.34, 0.061, 0.028);
    if (lot.index % 2 === 0) {
      const lampY = level(3.58, 4.55) - floor;
      home.cylinder(ink, 3.58, lampY + 1.53, 4.55, 0.088, 3.12);
      home.cylinder(ink, 3.58, lampY + 0.34, 4.55, 0.19, 0.74);
      home.box(ink, 3.58, lampY + 3.11, 4.84, 0.096, 0.12, 0.72);
      home.add(k.cone, ink, 3.58, lampY + 2.99, 5.1, 0.58, 0.26, 0.58);
      home.ball("#ffe69b", 3.58, lampY + 2.79, 5.1, 0.32);
    }
    const group = home.finish();
    group.position.set(x, floor, z);
    group.rotation.y = yaw;
    if (bay) {
      fallback.add(group);
      const paving = path.finish();
      paving.position.copy(group.position);
      paving.rotation.copy(group.rotation);
      scene.add(paving);
    } else scene.add(group);
    obstacles.push({ x, z, yaw, w, d }, ...gardenEdges(lot));
  }
}
