import * as T from "three";

import { closest, coast, height, land, Obstacle, places, randomSequence, roadPoints, trackPoints } from "./map";
import { Batch, Palette, wood } from "./shapes";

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

export function forest(scene: T.Scene, k: Palette, obstacles: Obstacle[]) {
  const rand = randomSequence(923);
  const trees = new Batch(k),
    small = new Batch(k, false);
  const fir = foliage(true),
    grass = foliage(false);
  const greens = ["#8aae23", "#b8c232", "#a1ad25", "#c6b637", "#e8c843"];
  const blossoms = ["#fff7d2", "#ffe235", "#ff7034", "#e684b2", "#bc8bef"];
  const leaves = ["#28734a", "#28744b", "#539329", "#5b9836", "#8eab27", "#eb9928"];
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
    trees.add(fir, pick(["#246948", "#398446", "#377a3a", "#2d6945"]), x, y, z, h, h, h, rand() * 6);
    trees.shadow(x, y + 0.051, z, h * 0.35);
    obstacles.push({ x, z, w: h * 0.024, d: h * 0.024 });
  }
  function oak(x: number, z: number, h: number) {
    const y = height(x, z);
    const tint = pick(leaves.slice(2));
    trees.add(k.pole, wood, x, y + h * 0.265, z, h * 0.106, h * 0.56, h * 0.106);
    for (let i = 0; i < 8; i++) {
      const a = i * 2.41,
        r = h * (i < 5 ? 0.273 : 0.128);
      const xx = x + r * Math.sin(a),
        zz = z + r * Math.cos(a),
        yy = y + h * (0.612 + i * 0.04);
      trees.beam(wood, [x, y + h * 0.31, z], [xx, yy, zz], h * 0.051);
      trees.ball(i % 3 ? tint : pick(leaves.slice(2, 5)), xx, yy, zz, h * 0.598, h * 0.566, h * 0.56);
    }
    trees.shadow(x, y + 0.072, z, h * 0.791);
    obstacles.push({ x, z, w: h * 0.054, d: h * 0.054 });
  }
  for (const [x, z, h] of [
    [-9.6, 40, 8],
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
    pine(x, z, h);
  // Leave room for the chase camera behind each landmark arrival.
  const viewpoints = places.map(({ arrive: [x, z, yaw] }) => ({
    x: x - 10.5 * Math.sin(yaw),
    z: z + 10.5 * Math.cos(yaw),
  }));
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
      closest(p, places.slice()) < 16
    )
      continue;
    const tree = rand() < 0.22 ? oak : pine;
    const size = 4 + rand() * (tree === oak ? 5 : 11);
    if (
      closest(p, viewpoints) < 5 ||
      (x > 89 && Math.abs(z - 42) < 8) ||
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
      trees.add(
        k.rock,
        pick(["#b48f69", "#8a7765", "#89827c", "#cd9863"]),
        x,
        height(x, z) - 1.11,
        z,
        s * 1.9,
        s,
        s * 1.61,
        rand() * 7,
        0.14,
        0.21
      );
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
      closest(p, roadPoints) < 4.58 ||
      closest(p, trackPoints) < 2.06 ||
      closest(p, places.slice()) < 4.5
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
      for (let j = 0; j < 3; j++)
        small.add(
          k.rock,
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
  const groups = Array.from(patches.values(), (p) => {
    const g = p.finish();
    const center = new T.Box3().setFromObject(g).getCenter(new T.Vector3());
    scene.add(g);
    return { g, center };
  });
  scene.add(trees.finish(), small.finish());
  return (camera: T.Camera) => {
    for (const { g, center } of groups) g.visible = center.distanceToSquared(camera.position) < 2304;
  };
}
