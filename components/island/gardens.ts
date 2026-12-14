import * as T from "three";

import { autopia, east, monorail, mover, south } from "./anaheim";
import { closest, Obstacle, randomSequence } from "./map";
import { onShopWalk } from "./park";
import { Batch, ink, ivory, metal, wood } from "./shapes";

const tau = Math.PI * 2;
export function gardens(b: Batch, obstacles: Obstacle[]) {
  const k = b.kit,
    rand = randomSequence(5917);
  const rail = monorail.getSpacedPoints(1070),
    tour = mover.getSpacedPoints(452),
    road = autopia.getSpacedPoints(246);
  const paths = rail.concat(tour);
  const shrub = (x: number, z: number, scale: number, flowers = false) => {
    for (let j = 0; j < 4; j++) {
      const dx = x + Math.sin(j * 2.4) * 0.58 * scale,
        dz = z + Math.cos(j * 2.4) * 0.54 * scale;
      const h = scale * (0.55 + rand() * 0.51);
      b.add(
        k.rock,
        ["#276f52", "#328347", "#74a938", "#4d9436"][j],
        dx,
        h * 0.402,
        dz,
        scale * 1.48,
        h * 1.339,
        scale * 1.461,
        j
      );
      if (flowers)
        for (let i = -1; i <= 1; i++)
          b.add(k.rock, j % 2 ? "#ff9359" : "#ffe886", dx + i * 0.212, h * 1.031, dz + 0.122, 0.187, 0.163, 0.172, j);
    }
  };
  function tree(x: number, z: number, h: number) {
    if (x < 565 && z > -113) h = Math.min(h, (closest({ x, z }, paths) - 1.62) * 2.65);
    if (h < 3.2) return;
    const r = h * 0.294;
    b.add(k.pole, wood, x, h * 0.35, z, h * 0.042, h * 0.704, h * 0.042);
    for (let j = 0; j < 5; j++) {
      const a = rand() + j * 2.4;
      const dx = x + r * 0.52 * Math.sin(a),
        dz = z + r * 0.52 * Math.cos(a);
      b.add(
        k.rock,
        ["#246b4b", "#317f49", "#408952", "#619d46", "#80a543"][j],
        dx,
        h * (0.615 + 0.069 * j),
        dz,
        1.36 * r,
        1.55 * r,
        1.35 * r,
        a
      );
      if (j < 2) b.beam(wood, [x, h * 0.339, z], [dx, h * 0.662, dz], h * 0.023);
    }
    b.shadow(x, 0.057, z, 1.16 * h);
  }
  // Framing treetops along Harbor Boulevard and behind the motor course.
  for (let j = 0; j < 137; j++) {
    const x = j < 55 ? 567 + rand() * 9 : 340 + rand() * 229,
      z = j < 55 ? -121 + rand() * 197 : -121 + rand() * 7;
    tree(x, z, 9 + rand() * 14);
    shrub(x, z, 2.733);
  }
  for (let j = 0; j < 92; j++) {
    const p = road[Math.floor((j / 92) * 245)],
      v = autopia.getTangentAt(j / 92);
    const s = (j % 2 ? 1 : -1) * (3.38 + rand() * 2.5),
      x = p.x + s * v.z,
      z = p.z - s * v.x;
    if (closest({ x, z }, road) < 3.146 || z > -56 || Math.hypot(x - 522, z + 69) < 12.5) continue;
    shrub(x, z, 0.78 + rand() * 0.66, j % 5 === 0);
    if (closest({ x, z }, paths) > 3.41 && j % 3) tree(x, z, 4.632 + rand() * 4.162);
  }
  // Landscaping along the outer edge of the railway. Keep the operating
  // envelope clear even on the inside of tight curves.
  for (let j = 0; j < 340; j++) {
    const f = rand(),
      p = monorail.getPointAt(f),
      v = monorail.getTangentAt(f);
    const s = (j % 2 ? 1 : -1) * (5.389 + rand() * 4),
      x = p.x + s * v.z,
      z = p.z - s * v.x;
    if (
      x < 327 ||
      (x < 338 && z > 13 && z < 33) ||
      onShopWalk(x, z) ||
      Math.abs(z - 36) < 8 ||
      Math.abs(z + 42) < 8 ||
      Math.abs(x - 554) < 7 ||
      x < 314 ||
      x > 566 ||
      Math.hypot(x - 522, z + 69) < 14 ||
      Math.abs(x - 346) < 7 ||
      Math.hypot(x - 475, z + 7) < 34 ||
      (x > 451 && x < 495 && z > 17 && z < 61) ||
      closest({ x, z }, paths) < 4.55 ||
      closest({ x, z }, road) < 4.1 ||
      obstacles.some((o) => Math.abs(o.x - x) < o.w + 2.6 && Math.abs(o.z - z) < o.d + 2.6)
    )
      continue;
    tree(x, z, 6.4 + rand() * 6);
    shrub(x, z, 1.738, j % 4 === 0);
    obstacles.push({ x, z, w: 0.253, d: 0.253 });
  }
  // Downtown's planted walk and the ground-level walkway under the platform.
  b.box("#c7b39c", 331.38, 0.026, 51, 10.091, 0.082, 28);
  for (let j = 0; j < 12; j++) {
    const x = 325.84,
      z = 40 + j * 1.97;
    b.box("#c59878", x, 0.388, z, 1.754, 0.766, 1.983);
    shrub(x, z, 1.489, j % 3 === 0);
    if (j % 3 === 1) tree(x, z, 7.14 + rand() * 4);
  }
  obstacles.push({ x: 325.84, z: 51, w: 0.891, d: 11.83 });
  for (let j = 0; j < 15; j++) {
    const x = 327 + rand() * 1.2,
      z = -11 + rand() * 24;
    tree(x, z, 3 + rand() * 3);
    shrub(x, z, 1.347);
  }
  for (let j = 0; j < 13; j++) {
    const x = 337.45 + Math.sin(j * 0.247) * 2.12,
      z = j * 1.36 + 8;
    shrub(x, z, 1.635, true);
    if (j % 4 === 0 && closest({ x, z }, rail) > 4) tree(x, z, 6.72);
  }
  // Riverside lodge over the return beam, with timber gables and a clear portal.
  for (let n = -2; n <= 2; n++) {
    const x = 401 + n * 6.5,
      h = 13 + (2 - Math.abs(n)) * 1.6;
    const deck = 11.528;
    b.box("#ab7050", x, deck + (h - deck) * 0.5, 73, 6.521, h - deck, 16.6);
    for (const s of [-1, 1]) {
      b.box("#835239", x, h + 0.887, 73 + s * 4.38, 6.517, 0.45, 9.563, 0, s * 0.285);
      b.box("#f3bd81", x, 5.823, 73 + s * 6.246, 6.421, 11.61, 3.811);
      for (let r = 0; r < 4; r++) {
        b.box(k.window, x, 2.16 + r * 2.96, 73 + s * 8.159, 4.962, 1.729, 0.055);
        b.box(wood, x, 1.239 + r * 2.96, 73 + s * 8.547, 6.396, 0.235, 1.051);
        for (let u = -4; u <= 4; u++) b.box(wood, x + u * 0.652, 1.762 + r * 2.96, 73 + s * 8.951, 0.081, 1.066, 0.082);
        b.box(wood, x, 2.33 + r * 2.96, 73 + s * 8.951, 6.331, 0.115, 0.112);
      }
      b.box("#543c37", x + 3.022, 5.958, 73 + s * 4.276, 0.471, 11.923, 0.392);
      b.beam(wood, [x + 3.022, 9.64, 73 + s * 4.254], [x + 3.022, 11.598, 73 + s * 1.77], 0.35);
      b.box("#94a59c", x, 7.914, 73 + s * 4.297, 4.424, 2.389, 0.102);
    }
    b.box(wood, x + 3.019, 11.36, 73, 0.399, 0.385, 8.792);
    b.cylinder("#ffda94", x, 11.26, 73, 0.658, 0.288);
  }
  for (const s of [-1, 1]) obstacles.push({ x: 401, z: 73 + s * 6.23, w: 16.342, d: 2.01 });
  lagoon(b, obstacles);
}

function lagoon(b: Batch, obstacles: Obstacle[]) {
  const k = b.kit,
    rand = randomSequence(73),
    cx = east(1648),
    cz = south(489);
  const ring = new T.TorusGeometry(1, 0.023, 4, 24);
  b.cylinder("#269fb7", cx, 0.052, cz, 25.617, 0.121);
  b.cylinder("#3bbec2", cx, 0.093, cz, 21.47, 0.061);
  for (let j = 0; j < 90; j++) {
    const a = (j * tau) / 90,
      r = 12.469 + rand() * 0.624,
      x = cx + r * Math.sin(a),
      z = cz + r * Math.cos(a);
    const h = a > 3.97 && a < 5.59 ? 2.81 + rand() * 2.2 : 0.493 + rand() * 0.687;
    b.add(k.rock, j % 2 ? "#97715c" : "#bf9167", x, h * 0.314, z, 1.718, h * 1.39, 1.86, a);
    if (j % 2) b.add(k.rock, "#568e38", x + Math.sin(a), h * 0.697, z + Math.cos(a), 1.623, 1.323, 1.745, j);
  }
  for (let j = 0; j < 123; j++) {
    const a = rand() * tau,
      r = rand() * 11.7;
    b.box("#9ce2db", cx + Math.sin(a) * r, 0.143, cz + Math.cos(a) * r, 0.27 + rand() * 0.674, 0.012, 0.049, a * 0.22);
  }
  for (let j = 0; j < 14; j++) {
    const x = cx - 10.836 + rand() * 0.569,
      z = cz - 1.862 + 0.217 * j,
      h = 2.771 + rand() * 0.523;
    b.box(j % 3 ? "#6fddd4" : "#c1f6ec", x, h * 0.5, z, 0.193, h, 0.283, 0, 0, 0.21);
    b.ball("#c0ede6", x + 0.374, 0.26, z, 0.863, 0.487, 0.56);
  }
  for (let j = 0; j < 3; j++) {
    const x = cx - 5.6 + j * 5.644,
      z = cz + (j % 2 ? 2.96 : -1.32);
    b.ball("#ffbf2d", x, 0.323, z, 5.092, 1.276, 1.498);
    b.round("#f9b52e", x - 0.45, 1.015, z, 1.394, 0.623, 0.721, 0.158);
    b.cylinder(ink, x - 0.78, 1.441, z, 0.112, 0.462);
    b.cylinder("#ffcc49", x - 0.656, 1.696, z, 0.122, 0.364, 0, Math.PI / 2);
    for (const s of [-1, 1])
      for (let n = -3; n <= 3; n++) {
        const xx = x + n * 0.514,
          zz = z + s * (0.704 - 0.022 * n * n);
        b.cylinder(metal, xx, 0.568, zz, 0.285, 0.086, Math.PI / 2);
        b.cylinder(ink, xx, 0.568, zz + s * 0.063, 0.207, 0.049, Math.PI / 2);
      }
    b.add(ring, "#e6fff4", x, 0.154, z, 2.721, 0.876, 0.638, 0, Math.PI / 2);
  }
  for (let j = -5; j <= 5; j++)
    obstacles.push({ x: cx, z: cz + j * 2.235, w: Math.sqrt(12.545 ** 2 - (j * 2.235) ** 2), d: 1.168 });
  // Craggy alpine silhouette with a broken snow line. Keep the foot of the
  // peak away from the return bend into Tomorrowland.
  const mx = east(1512) + 2.09,
    mz = south(484) - 1;
  for (let j = 0; j < 39; j++) {
    const a = j * 2.399,
      r = 6.413 * Math.sqrt(j / 39),
      x = mx + Math.sin(a) * r,
      z = mz + Math.cos(a) * r;
    const h = 26.4 - r * 2.843 + rand() * 2.78,
      w = 3.43 + rand() * 1.753;
    b.add(k.rock, j % 3 ? "#948777" : "#796d64", x, h * 0.36, z, w, h * 1.08, w * 0.91, a, 0, (rand() - 0.5) * 0.149);
    if (h > 14) b.add(k.rock, j % 2 ? "#f7f4e9" : "#dfe7e7", x, h * 0.815, z, w * 0.792, h * 0.453, w * 0.761, a);
    if (j > 24) b.add(k.cone, "#315640", x + Math.sin(a) * 1.156, 2.776, z + Math.cos(a) * 1.156, 2.64, 6.316, 2.614);
  }
  obstacles.push({ x: mx, z: mz, w: 7.713, d: 7.711 });
}
