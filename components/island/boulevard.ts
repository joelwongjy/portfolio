import { Obstacle, randomSequence } from "./map";
import { shopRows } from "./park";
import { Scenery } from "./scenery";
import { Batch, ivory, wood } from "./shapes";

const teal = "#08817c",
  gold = "#ffbc31",
  blue = "#344866",
  pink = "#e85345";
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
        b.add(k.rock, n % 2 ? "#549742" : "#36874b", x + n * 0.755, 1.023, 36 + a * 8, 1.513, 0.998, 1.362);
        b.ball(n % 2 ? gold : pink, x + n * 0.755, 1.462, 36 + a * 8, 0.373);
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
