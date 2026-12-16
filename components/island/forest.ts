import * as T from "three";

import {
  closest,
  coast,
  height,
  insideObstacle,
  land,
  Obstacle,
  places,
  randomSequence,
  roadPoints,
  trackPoints,
} from "./map";
import { allotment, atLot, bayRail, headland, inYard, sidewalks } from "./neighborhoods";
import { Scenery } from "./scenery";
import { careerSites } from "./trail";
import { Batch, freezeStatic, Palette, wood } from "./shapes";

function foliage(pine: boolean) {
  const rand = randomSequence(pine ? 630 : 71);
  const positions: number[] = [],
    colors: number[] = [];
  function triangle(a: number[], b: number[], c: number[], tint: number) {
    positions.push(...a, ...b, ...c);
    for (const f of [0.63, 0.76, 1.22]) colors.push(tint * f, tint * f, tint * f);
  }
  if (pine) {
    for (let j = 0; j < 8; j++) {
      const y = 0.21 + j * 0.09,
        r = 0.214 - j * 0.022;
      for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI) / 7 + j;
        const s = r * (0.7 + rand() * 0.42);
        const v = (angle: number, len: number, h: number) => [Math.sin(angle) * len, h, Math.cos(angle) * len];
        const p = v(a, s, y + rand() * 0.036),
          q = v(a + 0.58, s * 0.84, y + rand() * 0.04);
        const tip = v(a + 0.25, 0, Math.min(1.04, y + 0.26));
        const m = v(a + 0.29, s * 1.1, y - 0.03);
        triangle(p, m, tip, 0.8 + j * 0.06);
        triangle(m, q, tip, 0.98 + j * 0.053);
        triangle(q, p, [0, y + 0.043, 0], 0.62);
      }
    }
  } else {
    for (let i = 0; i < 14; i++) {
      const x = rand() - 0.5,
        z = rand() - 0.5,
        dx = rand() * 0.163 - 0.081,
        dz = rand() * 0.163 - 0.081;
      triangle(
        [x - dx, 0, z - dz],
        [x + dx, 0, z + dz],
        [x + rand() * 0.48 - 0.24, 0.37 + rand() * 0.81, z + rand() * 0.38 - 0.19],
        0.8 + rand() * 0.44
      );
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  if (!pine) {
    const normals = g.getAttribute("normal");
    for (let i = 0; i < normals.count; i++) normals.setXYZ(i, 0, 1, 0);
  }
  return g;
}

export function forest(scene: T.Scene, k: Palette, obstacles: Obstacle[], scenery: Scenery) {
  const rand = randomSequence(923);
  const paving = sidewalks.flatMap((path) => path.getSpacedPoints(Math.ceil(path.getLength())));
  // Keep cosmetic variation independent of the seed that places collision volumes.
  const detail = randomSequence(274);
  const crown = new T.IcosahedronGeometry(0.5, 1);
  const vertices = crown.getAttribute("position");
  const colors = [];
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    const radius = 1 + 0.12 * Math.sin(14 * x + 6 * y) * Math.cos(17 * z);
    vertices.setXYZ(i, x * radius, y * radius, z * radius);
    // Sky-facing leaves catch warm light, while overlapping lower branches stay cool.
    const light = 0.86 + y * 1.06;
    colors.push(light * (1 + y * 0.45), light, light + 0.11);
  }
  crown.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  crown.computeVertexNormals();
  const placements = new Map<string, T.Matrix4[]>();
  const transform = new T.Object3D();
  function place(name: string, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number) {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.rotation.y = yaw;
    transform.updateMatrix();
    if (!placements.has(name)) placements.set(name, []);
    placements.get(name)!.push(transform.matrix.clone());
  }
  const shadows = new Batch(k, false);
  const trees = new Batch(k),
    small = new Batch(k, false);
  const fir = foliage(true),
    grass = foliage(false);
  const greens = ["#76a547", "#acc74b", "#9eb445", "#d7bd56", "#e8ce6a"];
  const blossoms = ["#fff7d2", "#ffe235", "#ff7034", "#e684b2", "#bc8bef"];
  const leaves = ["#1c6553", "#3d8150", "#53914c", "#779e3e", "#a4b840", "#ef9e33"];
  const pick = (array: string[]) => array[Math.floor(rand() * array.length)];
  function pine(x: number, z: number, h: number) {
    const y = height(x, z);
    trees.add(k.pole, "#66412d", x, y + h * 0.32, z, h * 0.049, h * 0.699, h * 0.049);
    for (let j = 0; j < 4; j++) {
      const a = j * 2.4;
      trees.beam(
        wood,
        [x, y + h * 0.16, z],
        [x + Math.cos(a) * h * 0.126, y + h * 0.278, z + Math.sin(a) * h * 0.126],
        h * 0.019
      );
    }
    const width = h * (0.84 + detail() * 0.66);
    const tint = pick(["#1c6452", "#36805a", "#427735", "#255b4a"]);
    const yaw = rand() * 6;
    place(tint === "#427735" || tint === "#36805a" ? "Spruce" : "Cedar", x, y, z, width / 10, h / 10, width / 10, yaw);
    trees.add(fir, tint, x, y, z, width, h, width, yaw, (detail() - 0.5) * 0.15);
    shadows.shadow(x, y + 0.051, z, h * 0.35);
    obstacles.push({ x, z, w: h * 0.024, d: h * 0.024, overhang: width * 0.118 });
  }
  function oak(x: number, z: number, h: number) {
    const y = height(x, z);
    const tint = pick(leaves.slice(2));
    place(tint === "#ef9e33" ? "Maple" : "CloudPine", x, y, z, h / 10, h / 10, h / 10, x + z);
    trees.add(k.pole, wood, x, y + h * 0.265, z, h * 0.106, h * 0.56, h * 0.106);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.41 + detail() * 0.55,
        r = h * (i < 5 ? 0.273 : 0.128);
      const xx = x + r * Math.sin(a),
        zz = z + r * Math.cos(a),
        yy = y + h * (0.54 + i * 0.048 + detail() * 0.09);
      trees.beam(wood, [x, y + h * 0.31, z], [xx, yy, zz], h * 0.051);
      const shade = i % 3 ? tint : pick(leaves.slice(2, 5));
      const size = h * (0.36 + detail() * 0.24);
      trees.add(crown, shade, xx, yy, zz, size, size * 0.82, size, a);
      trees.add(crown, shade, xx + size * 0.35, yy + size * 0.14, zz, size * 0.63, size * 0.6, size * 0.72, a);
    }
    shadows.shadow(x, y + 0.072, z, h * 0.791);
    obstacles.push({ x, z, w: h * 0.054, d: h * 0.054, overhang: h * 0.19 });
  }
  for (const [x, z, h] of [
    [-10.23, 46.1, 3.2],
    [-8.9, 9, 5],
    [19, 37, 13],
    [23, 31, 10],
    [26, 43, 14],
    [14, 0, 11],
    [17, -4, 8],
    [-24, -29, 8],
    [2, -10, 9],
    [6, -14, 13],
  ])
    if (!inYard(x, z, h * 0.2)) pine(x, z, h);
  // Leave room for the chase camera behind each landmark arrival.
  const viewpoints = places.map(({ arrive: [x, z, yaw] }) => ({
    x: x - 10.5 * Math.sin(yaw),
    z: z + 10.5 * Math.cos(yaw),
  }));
  // Allow a full chase camera orbit on the road opposite the open plots.
  for (const plot of [allotment, headland]) viewpoints.push(atLot(plot, 0, plot.setback + 10.5));
  const placePoints = places.slice();
  // Leave a sightline from the headland rail to the cutter off the point.
  const opening = { ...atLot(headland, 0, -8), w: 4.5, d: 4.6, yaw: headland.yaw };
  for (let i = 0; i < 1070; i++) {
    const x = rand() * 176 - 42,
      z = rand() * 201 - 94,
      p = { x, z };
    if (
      !land(x, z) ||
      (x < 22 && z > 1 && z < 60) ||
      (x < 0 && z > -31) ||
      closest(p, roadPoints) < 6.94 ||
      closest(p, trackPoints) < 6.2 ||
      closest(p, placePoints) < 16
    )
      continue;
    const tree = rand() < 0.22 ? oak : pine;
    const size = 4 + rand() * (tree === oak ? 5 : 11);
    if (
      closest(p, paving) < size * 0.24 + 0.8 ||
      inYard(x, z, size * (tree === oak ? 0.54 : 0.24)) ||
      closest(p, viewpoints) < 5 ||
      insideObstacle(x, z, opening, 1) ||
      (z > bayRail.z && Math.abs(x - bayRail.x) < 6 + size * 0.28) ||
      (x > 89 && Math.abs(z - 42) < 8) ||
      // Keep branches clear of both faces of the pier sign.
      (Math.abs(x - 117) < 4 && Math.abs(z - 36) < 2.1 + size * (tree === oak ? 0.54 : 0.24)) ||
      (Math.abs(x - 54) < 7 && Math.abs(z - 74) < 6)
    ) {
      // Advance the same palette and rotation choices to preserve the rest of the island.
      const choices = tree === oak ? 4 : 2;
      for (let j = 0; j < choices; j++) rand();
    } else tree(x, z, size);
  }
  for (let i = 0; i < coast.length; i++) {
    const p = coast[i];
    for (let j = 0; j < 2; j++) {
      const x = p.x + rand() * 4 - 2,
        z = p.z + rand() * 4 - 2,
        s = rand() * 2.4 + 0.87;
      if (inYard(x, z, s) || (x > 93 && Math.abs(z - 42) < 6.3 + s)) continue;
      const tint = pick(["#b48f69", "#8a7765", "#89827c", "#cd9863"]);
      const yaw = rand() * 7;
      place(["Shale", "Ochre", "Basalt"][(i + j) % 3], x, height(x, z) - 1.11, z, s * 1.9, s, s * 1.61, yaw);
      trees.add(k.rock, tint, x, height(x, z) - 1.11, z, s * 1.9, s, s * 1.61, yaw, 0.14, 0.21);
    }
  }
  // Grass patches are split spatially to keep the high-detail verge local.
  const patches = new Map<string, Batch>();
  for (let i = 0; i < 27600; i++) {
    const x = rand() * 180 - 44,
      z = rand() * 206 - 95,
      p = { x, z };
    if (
      !land(x, z) ||
      (x > 93 && Math.abs(z - 42) < 7.2) ||
      (z > 6 && z < 62 && Math.abs(x) < 11 && careerSites.some((o) => insideObstacle(x, z, o, 0.52))) ||
      closest(p, roadPoints) < 4.58 ||
      closest(p, trackPoints) < 2.06 ||
      inYard(x, z, 1.2) ||
      closest(p, paving) < 1.82 ||
      closest(p, placePoints) < 4.5
    )
      continue;
    const key = Math.floor(x / 26) + "/" + Math.floor(z / 26);
    if (!patches.has(key)) patches.set(key, new Batch(k, false));
    const patch = patches.get(key)!;
    const h = rand() * 0.269 + 0.219;
    const y = height(x, z);
    for (let j = 0; j < 3; j++) {
      const xx = x + rand() - 0.5,
        zz = z + rand() - 0.5;
      patch.add(grass, pick(greens), xx, height(xx, zz) - 0.079, zz, 0.898, h, 0.807, rand() * 6);
    }
    if (rand() < 0.057) {
      const s = rand() * 1.53 + 0.672;
      // Reserve the full crown and the spread of the three shrubs.
      if (closest(p, trackPoints) < 2.1 + s * 0.6 + 0.85 || closest(p, roadPoints) < 4.75 + s * 0.6 + 0.85) continue;
      for (let j = 0; j < 3; j++)
        small.add(
          crown,
          pick(leaves.slice(0, 5)),
          x + j * 0.381,
          y + 0.243,
          z + rand() * 0.321,
          s,
          s * (0.501 + rand() * 0.45),
          s,
          rand() * 6
        );
    } else if (rand() < 0.107) {
      const tint = pick(blossoms);
      for (let j = 0; j < 5; j++) {
        const xx = x + rand() - 0.5,
          zz = z + rand() - 0.5,
          yy = y + h * (0.84 + rand() * 0.63);
        patch.add(k.pole, "#88932b", xx, (yy + y) * 0.5, zz, 0.023, yy - y, 0.023);
        patch.add(k.rock, tint, xx, yy, zz, 0.191, 0.132, 0.174);
        patch.add(k.rock, "#ffb007", xx, yy + 0.049, zz, 0.085, 0.077, 0.085);
      }
    }
  }
  // Flower drifts along the timber fence and rail verge.
  for (let i = 0; i < 42; i++) {
    const z = 13 + detail() * 32;
    const x = i % 3 ? -5.55 + Math.sin(z * 0.093) * 0.64 : 5.4;
    if (careerSites.some((o) => insideObstacle(x, z, o, 0.24))) continue;
    const color = ["#fff6d4", "#ff8749", "#ffce44", "#fff7df", "#d2adff"][i % 5];
    for (let j = 0; j < 11; j++) {
      const xx = x + detail() * 1.06 - 0.53,
        zz = z + detail() * 2.6 - 1.3;
      const y = height(xx, zz),
        h = 0.23 + detail() * 0.46;
      small.add(grass, greens[j % greens.length], xx, y, zz, 0.67, h * 0.92, 0.61, detail() * 6);
      small.add(k.pole, "#608636", xx, y + h / 2, zz, 0.016, h, 0.016);
      small.add(k.rock, color, xx, y + h, zz, 0.16, 0.094, 0.15, i, detail() * 0.85);
      small.add(k.rock, "#ffb228", xx, y + h + 0.039, zz, 0.065, 0.055, 0.065);
    }
  }
  const groups = Array.from(patches.values(), (p) => {
    const g = freezeStatic(p.finish());
    const center = new T.Box3().setFromObject(g).getCenter(new T.Vector3());
    scene.add(g);
    return { g, center };
  });
  const grove = new T.Group();
  scenery.grove(grove, trees.finish(), placements);
  scene.add(grove, freezeStatic(shadows.finish(48)), freezeStatic(small.finish(48)));
  // Bend tips in world space, keeping the stems rooted even on rotated instances.
  const wind = { value: 0 };
  k.foliage.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind;
    shader.vertexShader =
      "uniform float wind;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `vec3 root = instanceMatrix[3].xyz;
       float phase = dot(root.xz, vec2(.72,.34));
       float sway = .038 * sin(phase + wind * 1.9) + .019 * sin(phase * .31 + wind * 3.1);
       vec4 mvPosition = instanceMatrix * vec4(transformed, 1.);
       mvPosition.x += sway * max(position.y, 0.);
       mvPosition = modelViewMatrix * mvPosition;
       gl_Position = projectionMatrix * mvPosition;`
      );
  };
  return (camera: T.Camera, time: number) => {
    wind.value = time;
    for (const { g, center } of groups) g.visible = center.distanceToSquared(camera.position) < 2304;
  };
}
