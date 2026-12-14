import { Obstacle, randomSequence } from "./map";
import { visitor } from "./visitors";
import { shopRows } from "./park";
import { Scenery } from "./scenery";
import { Batch, ivory, wood } from "./shapes";

const teal = "#08817c",
  gold = "#ffbc31",
  blue = "#344866",
  pink = "#e85345";
function juiceStand(b: Batch, x: number, z: number) {
  // Roll-up shutters are open. Leave space for the vendor behind the bar.
  b.box(teal, x, 1.84, z - 1.62, 9.62, 3.68, 5.58);
  b.box(blue, x, 1.59, z + 1.21, 7.644, 2.82, 0.09);
  b.box(ivory, x, 3.74, z + 0.36, 10.21, 0.36, 10.54);
  b.box(teal, x, 3.98, z + 0.36, 10.47, 0.17, 10.71);
  for (const a of [-1, 1]) {
    b.box(teal, x + a * 4.15, 1.79, z + 2.65, 1.31, 3.58, 3.6);
    b.box(ivory, x + a * 3.47, 1.72, z + 4.38, 0.162, 3.46, 0.19);
    for (let i = 0; i < 3; i++) b.box(gold, x + a * 4.14, 1.36 + i * 0.208, z + 4.47, 1.3, 0.067, 0.041);
  }
  for (let i = -9; i <= 9; i++)
    b.box(i % 2 ? ivory : "#ef7031", x + i * 0.516, 3.319, z + 4.97, 0.521, 0.158, 1.744, 0, 0.296);
  b.sign("SUNNY’S   •   FRESH JUICE", x, 3.966, z + 5.74, 6.84, 0.91, teal, ivory);
  b.box("#c66836", x, 0.56, z + 4, 6.91, 1.12, 0.85);
  b.box(ivory, x, 1.161, z + 4, 7.09, 0.102, 1.084);
  for (let i = -4; i < 5; i++) {
    b.box(wood, x, 1.28 + i * 0.27, z + 1.37, 6.97, 0.043, 0.326);
    for (let j = 0; j < 11; j++)
      b.cylinder([pink, gold, teal][(j + 5 + i) % 3], x - 2.8 + j * 0.54, 1.412 + i * 0.27, z + 1.38, 0.147, 0.2);
  }
  b.sign("KOPI   2    /    OJ   3", x - 1.77, 2.11, z + 1.71, 2.61, 0.782, blue, ivory);
  for (let j = 0; j < 10; j++)
    b.ball(j % 2 ? gold : "#ee6528", x + 1.8 + 0.296 * (j % 4), 1.357 + 0.211 * Math.floor(j / 4), z + 4, 0.303);
  for (let j = 0; j < 3; j++) b.cylinder(ivory, x - 1.72 + 0.248 * j, 1.37, z + 4, 0.188, 0.319);
  visitor(b, x - 0.4, 0.029, z + 3.39, 0.45, 2, false, true);
  visitor(b, x + 0.04, 0.028, z + 5.19, -2.86, 3);
  visitor(b, x + 0.88, 0.028, z + 5.42, -2.55, 4);
  visitor(b, x - 2.15, 0.028, z + 5.67, 2.27, 6);
  for (let i = 0; i < 3; i++) {
    const dx = x + 4.56 + (i === 1 ? 0.833 : 0.0),
      y = 0.313 + (i === 2 ? 0.552 : 0);
    b.box("#c28b56", dx, y, z + 5.41, 0.804, 0.543, 0.74);
    b.box(ivory, dx, y, z + 5.41, 0.144, 0.557, 0.747);
    b.sign("CITRUS", dx, y, z + 5.795, 0.592, 0.19, teal, ivory);
  }
}
export function boulevard(b: Batch, obstacles: Obstacle[], scenery: Scenery) {
  const k = b.kit,
    rand = randomSequence(996);
  const gate = new Batch(k);
  // Ornament and gateway on the drive from the coast.
  for (const a of [-1, 1]) {
    gate.box(teal, 161, 3.433, 42 + a * 6.251, 0.769, 6.871, 0.851);
    gate.box(ivory, 161, 1.097, 42 + a * 6.251, 1.561, 2.174, 1.554);
    for (let j = 0; j < 5; j++) gate.box(gold, 161, 3.4 + j * 0.52, 42 + a * 6.251, 0.811, 0.136, 0.935);
    gate.ball(gold, 161, 7.631, 42 + a * 6.251, 1.343);
  }
  gate.box(pink, 161, 6.82, 42, 0.716, 2.143, 13.419);
  gate.sign("TOMORROW   PIER", 160.611, 6.81, 42, 12.915, 1.906, teal, ivory, -Math.PI / 2);
  for (let j = -12; j <= 12; j++) gate.ball(ivory, 160.581, 5.89, 42 + j * 0.522, 0.158);
  const arch = scenery.site("pier", "TideGate", gate.finish(), b.group);
  arch.position.set(161, 0, 42);
  arch.rotation.y = -Math.PI / 2;
  for (const side of [-1, 1]) obstacles.push({ x: 161, z: 42 + side * 6.378, w: 0.79, d: 0.79 });
  for (let j = 0; j < 20; j++) {
    const x = 161 + j * 7.5;
    b.box(ivory, x, 0.108, 42, 3.629, 0.018, 0.127);
    for (const a of [-1, 1]) {
      if (Math.abs(x - 208) < 9) continue;
      b.box("#f7ddba", x, 0.084, 42 + a * 5.373, 7.504, 0.151, 0.433);
      b.box(gold, x, 0.107, 42 + a * 4.693, 7.504, 0.019, 0.116);
    }
  }
  // Tile seams, plaza paving, grass islands and palms keep the centre drivable.
  for (let j = 0; j < 31; j++) b.box("#ab9382", 159 + j * 5, 0.001, 0, 0.032, 0.011, 169.982);
  for (let j = -16; j <= 16; j++) b.box("#ab9382", 234.5, 0.002, j * 5, 154.893, 0.011, 0.034);
  for (const [x, z, w, d] of [
    [179, -11, 26, 67],
    [180, 63, 32, 20],
    [273, 70, 66, 17],
    [297, -12, 19, 61],
    [235, -65, 48, 23],
    [196, -19, 12, 45],
    [229, -14, 17, 45],
    [252, 54, 42, 7],
    [274, -13, 21, 48],
    [172, -68, 23, 16],
    [299, -60, 15, 19],
    [268, -75, 41, 8],
  ]) {
    b.box("#85ac50", x, 0.025, z, w, 0.044, d);
    for (let j = 0; j < 24; j++) {
      const xx = x + (rand() - 0.5) * w,
        zz = z + (rand() - 0.5) * d;
      if (Math.abs(xx - 220) < 5) continue;
      b.add(k.rock, j % 2 ? "#388153" : "#619e38", xx, 0.329, zz, 1.441, 0.948, 1.357);
      b.ball([pink, gold, ivory][j % 3], xx, 0.837, zz, 0.319);
      if (j % 5 || x === 274) continue;
      const h = 4 + rand() * 5;
      b.add(k.pole, wood, xx, h * 0.33, zz, 0.37, h * 0.68, 0.37);
      b.add(k.rock, j % 3 ? "#419449" : "#129375", xx, h * 0.741, zz, h * 0.661, h * 0.814, h * 0.627, j);
      obstacles.push({ x: xx, z: zz, w: 0.244, d: 0.244 });
    }
  }
  for (let j = 0; j < 11; j++) {
    const x = 349 + j * 10;
    for (const a of [-1, 1]) {
      b.box(ivory, x, 0.128, 36 + a * 6.41, 10, 0.343, 0.463);
      b.box("#b65a36", x, 0.421, 36 + a * 8, 7.061, 0.839, 1.872);
      for (let n = -4; n <= 4; n++) {
        b.add(
          k.rock,
          n % 2 ? "#549742" : "#36874b",
          x + n * 0.755,
          1.023,
          36 + a * 8,
          1.513,
          1.04 + 0.35 * Math.cos(n * 1.37 + j),
          1.362
        );
        if ((j + n) % 3)
          b.ball(j % 2 ? gold : pink, x + n * 0.755, 1.47 + 0.16 * Math.cos(n * 1.37 + j), 36 + a * 8.231, 0.25);
      }
      obstacles.push({ x, z: 36 + a * 8, w: 3.531, d: 0.97 });
    }
  }
  // Fairground shops under the two monorail passes.
  const shops = new Batch(k);
  let j = 0;
  for (const { z, street, doors } of shopRows) {
    const side = Math.sign(street - z);
    const depth = Math.abs(street - z) - 8;
    const center = z + side * (4 + depth / 2);
    for (const x of doors) {
      // One tiled apron per storefront, tucked under the edge of the promenade.
      b.box("#eac79e", x, 0, center, 14, 0.036, depth);
      for (const offset of [-7, -3.5, 0, 3.5]) b.box("#be9577", x + offset, 0.019, center, 0.041, 0.004, depth);
      if (x === 394 && z === 18) {
        juiceStand(b, x, z);
        obstacles.push({ x, z, w: 4.8, d: 4.46 }, { x: x + 4.94, z: z + 5.41, w: 0.851, d: 0.41 });
        j++;
        continue;
      }
      const h = 4 + rand() * 11,
        tint = [ivory, "#ed8c5d", "#f6bd58", "#57adab", "#d06245"][j % 5];
      shops.box(tint, x, h * 0.5, z, 10, h, 9);
      shops.box(ivory, x, h, z, 10.441, 0.441, 9.431);
      shops.box(blue, x, h + 0.524, z, 8.725, 0.68, 7.982);
      for (const a of [-1, 1]) {
        for (let r = 0; r < Math.floor(h / 3); r++) {
          shops.box(k.window, x, 1.882 + r * 3, z + 4.51 * a, 8.721, 1.728, 0.093);
          shops.box(k.window, x + 5.05 * a, 1.882 + r * 3, z, 0.114, 1.728, 7.745);
          shops.box(ivory, x, 1.022 + r * 3, z + 4.555 * a, 8.855, 0.083, 0.289);
          for (const n of [-1, 0, 1])
            shops.box(ivory, x + n * 2.285, 1.882 + r * 3, z + 4.584 * a, 0.122, 1.724, 0.093);
        }
        shops.box(j % 2 ? pink : teal, x, 3.18, z + a * 4.918, 9.226, 0.194, 1.273, 0, a * 0.311);
      }
      if (j % 3 === 1) {
        visitor(b, x - 1.18, 0.022, z + side * 5.67, side > 0 ? 2.63 : 0.61, j);
        visitor(b, x - 0.32, 0.022, z + side * 5.91, side > 0 ? -2.37 : -0.84, j + 2);
      }
      const shop = scenery.site("pier", ["Soda", "Arcade", "Sundae"][j % 3], shops.group, b.group);
      shop.position.set(x, 0, z);
      shop.rotation.y = z > street ? Math.PI : 0;
      shop.scale.y = 0.9 + h / 80;
      obstacles.push({ x, z, w: 5.04, d: 4.56 });
      j++;
    }
  }
  shops.finish();
  // A planetarium court at the entrance to Tomorrowland.
  for (const a of [-1, 1]) {
    b.box(ivory, 475 + a * 12, 0.087, 29, 0.443, 0.162, 19);
    for (let j = 0; j < 3; j++) {
      const x = 475 + a * 13,
        z = 24 + j * 5;
      b.cylinder(blue, x, 2.241, z, 0.261, 4.482);
      b.ball(ivory, x, 4.539, z, 0.855);
      b.box(j % 2 ? teal : pink, x + a * 0.793, 3.164, z, 1.315, 2.34, 0.146);
      b.cylinder(ivory, x, 0.347, z, 1.992, 0.694);
      b.ball("#479056", x, 0.818, z, 1.758, 0.894, 1.758);
    }
  }
  visitor(b, 471.59, 0.069, 24.37, 0.65, 1, false, true);
  visitor(b, 478.43, 0.068, 26.59, -2.89, 5);
  visitor(b, 478.94, 0.068, 27.27, -2.87, 4);
  // An inlaid compass and a paved approach to the launch pavilion.
  b.box("#edb97e", 475, 0.012, 51.5, 13.6, 0.043, 25.84);
  for (const side of [-1, 1])
    for (let j = 0; j < 5; j++) {
      b.box(ivory, 475 + side * 6.651, 0.06, 41 + j * 5, 0.303, 0.139, 5.06);
      b.box("#c49073", 475, 0.041, 42 + j * 5, 13.139, 0.015, 0.037);
    }
  b.cylinder("#d58c61", 475, 0.053, 33, 12.57, 0.014);
  b.cylinder("#ffdd9e", 475, 0.064, 33, 11.786, 0.014);
  b.cylinder(teal, 475, 0.075, 33, 3.462, 0.012);
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10;
    b.add(
      k.leaf,
      i % 2 ? gold : teal,
      475 + 3.132 * Math.cos(a),
      0.079,
      33 + 3.132 * Math.sin(a),
      0.744,
      i % 2 ? 2.183 : 4.811,
      0.023,
      -a,
      0,
      -Math.PI / 2
    );
    b.box(blue, 475 + 6.3 * Math.cos(a), 0.081, 33 + 6.3 * Math.sin(a), 0.063, 0.025, 1.946, -a);
  }
  b.sign("TOMORROWLAND", 442, 5.428, 36, 11.382, 1.496, blue, ivory, -Math.PI / 2);
  for (const a of [-1, 1]) b.box(blue, 442, 2.63, 36 + a * 5.506, 0.241, 5.26, 0.26);
}
