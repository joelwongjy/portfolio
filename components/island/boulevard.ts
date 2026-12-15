import * as T from "three";
import { inlets, quayEdge, Obstacle, randomSequence } from "./map";
import { townGate } from "./clearance";
import { print } from "./prints";
import { visitor } from "./visitors";
import { shopRows, storefronts } from "./park";
import { Scenery } from "./scenery";
import { Batch, ivory, wood } from "./shapes";

const teal = "#08817c",
  gold = "#ffbc31",
  blue = "#344866",
  pink = "#e85345";
const iron = "#193c36",
  brass = "#c68b38",
  paving = "#ead3b3";

export function streetClock(b: Batch, x: number, z: number) {
  const hands: { hand: T.Group; side: number; period: number }[] = [];
  for (const [y, d, h, color] of [
    [0.28, 1.01, 0.43, iron],
    [0.51, 0.89, 0.09, brass],
    [0.93, 0.67, 0.77, iron],
    [1.38, 0.77, 0.13, iron],
    [1.49, 0.56, 0.08, brass],
    [2.36, 0.37, 1.74, iron],
    [3.11, 0.68, 0.19, brass],
  ] as const)
    b.cylinder(color, x, y, z, d, h);
  b.cylinder(iron, x, 4.02, z, 1.823, 0.47, 0, Math.PI / 2);
  for (const side of [-1, 1]) {
    b.cylinder(brass, x + side * 0.24, 4.02, z, 1.62, 0.063, 0, Math.PI / 2);
    b.cylinder(ivory, x + side * 0.28, 4.02, z, 1.51, 0.042, 0, Math.PI / 2);
    const dx = x + side * 0.31;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      b.box(iron, dx, 4.02 + 0.63 * Math.cos(a), z + 0.63 * Math.sin(a), 0.026, 0.136, 0.043, 0, a);
    }
    for (const [period, r] of [
      [720, 0.371],
      [60, 0.553],
    ]) {
      const hand = new Batch(b.kit, false);
      hand.box(iron, 0, r / 2, 0, 0.025, r, 0.063);
      hand.group.position.set(dx, 4.02, z);
      b.group.add(hand.finish());
      hands.push({ hand: hand.group, side, period });
    }
    b.ball(brass, dx, 4.02, z, 0.15);
  }
  b.ball(brass, x, 5, z, 0.269);
  return () => {
    // Singapore and the station clocks in Japan are an hour apart.
    const minutes = Date.now() / 60000 + 480;
    for (const { hand, side, period } of hands) hand.rotation.x = (-side * (minutes % period) * 2 * Math.PI) / period;
  };
}
function streetLamp(b: Batch, x: number, z: number, flowers: string) {
  b.cylinder(iron, x, 1.685, z, 0.118, 3.236);
  b.cylinder(iron, x, 0.529, z, 0.304, 0.958);
  for (const y of [0.18, 1.03, 3.171]) b.cylinder(brass, x, y, z, y < 0.5 ? 0.441 : 0.263, 0.101);
  b.box(iron, x, 2.837, z, 1.46, 0.081, 0.082);
  for (const side of [-1, 1]) {
    const end = x + side * 0.64;
    b.beam(iron, [x, 2.477, z], [end, 2.842, z], 0.062);
    b.cylinder(iron, end, 3.017, z, 0.216, 0.332);
    b.ball(b.kit.bulb, end, 3.31, z, 0.48);
    b.cylinder(iron, end, 2.175, z, 0.457, 0.241);
    b.cylinder(iron, end, 2.553, z, 0.027, 0.595);
    b.add(b.kit.rock, "#477441", end, 2.357, z, 0.694, 0.407, 0.683);
    for (let i = 0; i < 5; i++)
      b.ball(
        flowers,
        end + 0.278 * Math.sin(i * 1.257),
        2.277 + (i % 2) * 0.087,
        z + 0.278 * Math.cos(i * 1.257),
        0.161
      );
  }
  b.ball(b.kit.bulb, x, 3.631, z, 0.697);
}

export const lamps = [36, -42].flatMap((street) =>
  [-1, 1].flatMap((side) =>
    Array.from({ length: street === 36 ? 7 : 6 }, (_, i) => ({
      street,
      side,
      z: street + side * 7.224,
      x: 352.8 + i * 14,
      clock: i === 3 && street === 36 && side === -1,
    }))
  )
);
// Thin foreground posts need a different treatment from solid walls.
// Fade only the pieces between the lens and the car. The light halos use
// the same mask and the lamp still casts its normal shadow.
export function sightline(material: T.Material, depth: T.Uniform<number>) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.chaseDepth = depth;
    shader.vertexShader =
      "uniform float chaseDepth; varying float lampVisibility;\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `#include <project_vertex>
      float edge = smoothstep(1.95, 3.1, abs(mvPosition.x));
      lampVisibility = max(edge, 1.0 - smoothstep(0.0, 1.7, chaseDepth + mvPosition.z));
    `
      );
    shader.fragmentShader =
      "varying float lampVisibility;\n" +
      shader.fragmentShader.replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>
      if (lampVisibility < 1.0 && lampVisibility <= rand(gl_FragCoord.xy)) discard;
    `
      );
  };
}

function mainStreet(b: Batch, obstacles: Obstacle[], scenery: Scenery, depth: T.Uniform<number>) {
  const posts = new Batch(b.kit);
  let updateClock: () => void = () => {};
  for (const street of [36, -42]) {
    const width = street === 36 ? 98 : 84,
      start = 352,
      center = start + width / 2;
    b.box("#b58063", center, 0.035, street, width, 0.038, 11.85);
    for (const side of [-1, 1]) {
      const edge = street + side * 5.86,
        depth = street === 36 ? 7.91 : 4.91;
      b.box(paving, center, 0.048, edge + (side * depth) / 2, width, 0.064, depth);
      b.box(ivory, center, 0.079, edge, width, 0.104, 0.327);
      b.box("#b55c41", center, 0.083, edge + side * 0.503, width, 0.01, 0.627);
      for (let i = 0; i < width; i += 2)
        b.box("#b99c81", start + i, 0.081, edge + (side * depth) / 2, 0.021, 0.006, depth);
      for (let i = 1; i < depth; i += 2) b.box("#b99c81", center, 0.081, edge + side * i, width, 0.006, 0.021);
      for (const [i, site] of Array.from(lamps.filter((l) => l.street === street && l.side === side).entries())) {
        const { clock, z } = site,
          x = site.x + (clock ? 4.62 : 0);
        if (clock) updateClock = streetClock(posts, x, z);
        else streetLamp(posts, x, z, side === 1 ? "#cf3d32" : "#f18566");
        const radius = clock ? 0.51 : 0.19;
        obstacles.push({ x, z, w: radius, d: radius });
        if (i % 2 === 0) {
          const bx = x + 4.16;
          for (const offset of [-1, 1]) b.box(iron, bx + offset, 0.361, z, 0.118, 0.585, 0.634);
          for (let t = -1; t <= 1; t++) {
            b.box(wood, bx, 0.687, z + t * 0.181, 2.643, 0.095, 0.158);
            b.box(wood, bx, 1.003 + t * 0.159, z + 0.293 * side, 2.643, 0.128, 0.083);
          }
          for (const offset of [-1, 1]) b.box(iron, bx + offset, 0.929, z + 0.344 * side, 0.083, 0.644, 0.081);
          obstacles.push({ x: bx, z, w: 1.322, d: 0.39 });
        }
      }
    }
  }
  let j = 0;
  for (const { z, street, doors } of shopRows) {
    const side = Math.sign(street - z);
    for (const x of doors) {
      const name = storefronts[j];
      const fallback = new Batch(b.kit),
        trim = [iron, "#772f27", "#3e4a59"][j % 3];
      fallback.box(["#cb704b", "#eebf76", "#b7c4a1"][j % 3], 0, 3.57, 0, 13.56, 7.14, 8.91);
      fallback.box(ivory, 0, 7.11, 0, 13.8, 0.38, 9.264);
      fallback.box(trim, 0, 3.501, 4.488, 13.623, 1.003, 0.34);
      fallback.box(b.kit.window, 0, 1.62, 4.462, 12.837, 2.46, 0.077);
      for (let i = -2; i <= 2; i++) {
        fallback.box(b.kit.window, i * 2.59, 5.456, 4.48, 1.331, 1.934, 0.14);
        fallback.box(ivory, i * 2.59, 4.457, 4.541, 1.535, 0.143, 0.226);
      }
      for (let i = -12; i <= 12; i++)
        fallback.box(i % 2 ? trim : ivory, i * 0.52, 2.682, 5.131, 0.522, 0.1, 1.478, 0, 0.333);
      const shop = scenery.site("pier", name, fallback.finish());
      b.group.add(shop);
      shop.position.set(x, 0, z);
      shop.rotation.y = side < 0 ? Math.PI : 0;
      obstacles.push({ x, z, w: 6.79, d: 4.56, overhang: 1.48 });
      if (name === "Arcade") {
        for (const dx of [-6.37, -1.157, 1.157, 6.37])
          obstacles.push({ x: x + dx, z: z + side * 5.634, w: 0.145, d: 0.145, overhang: 0.21 });
      }
      if (name === "OpenJio") {
        for (const s of [-1, 1]) {
          obstacles.push({ x: x + s * 3.791, z: z + 5.34, w: 1.26, d: 0.737 });
          visitor(b, x + s * 4.75, 0.744, z + 5.378, (-s * Math.PI) / 2, s + 4, "stool");
        }
        visitor(b, x + 1.44, 0.146, z + 2.58, 0, 5, false, true);
      } else if (j % 3 !== 2) {
        const dx = x + (j % 2 ? 3.1 : -3.1);
        visitor(b, dx, 0.081, z + side * 5.894, side > 0 ? 2.68 : 0.47, j);
        if (j % 2 === 0) visitor(b, dx + 0.91, 0.081, z + side * 6.17, side > 0 ? -2.31 : -0.82, j + 2);
      }
      j++;
    }
  }
  posts.finish().traverse((o) => {
    if (o instanceof T.Mesh) {
      o.material = o.material.clone();
      sightline(o.material, depth);
    }
  });
  b.group.add(posts.group);
  return updateClock;
}

export function boulevard(b: Batch, obstacles: Obstacle[], scenery: Scenery, depth: T.Uniform<number>) {
  const k = b.kit,
    rand = randomSequence(996);
  // Waterfront paving ends at the seawall, including the grid of joints.
  for (let j = 0; j < 31; j++) {
    const x = 159 + j * 5;
    const end = inlets.some(([a, b]) => x >= a && x < b) ? quayEdge : 85;
    b.box("#ab9382", x, 0.001, (end - 85) / 2, 0.032, 0.011, end + 85);
  }
  for (let j = -16; j <= 16; j++) {
    if (j * 5 < quayEdge) b.box("#ab9382", 234.5, 0.002, j * 5, 154.893, 0.011, 0.034);
    else
      for (const [a, d] of [
        [197, 242],
        [306, 312],
      ])
        b.box("#ab9382", (a + d) / 2, 0.002, j * 5, d - a, 0.011, 0.034);
  }
  for (const [x, z, w, d] of [
    [179, -11, 26, 67],
    [297, -12, 19, 61],
    [235, -65, 48, 23],
    [196, -19, 12, 45],
    [229, -14, 17, 45],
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
  // A planted edge around the end of the wharf replaces the exposed concrete apron.
  for (const [x, z, w, d] of [
    [226, 73, 28, 20],
    [202, 76, 8, 14],
    [238, 61, 6, 8],
    [291, 21, 31, 7],
    [256, 20, 26, 8],
    [178, 15, 40, 8],
  ]) {
    b.box("#88ac59", x, 0.017, z, w, 0.047, d);
    for (let j = 0; j < w; j++) {
      const xx = x - w / 2 + j + 0.5,
        zz = z + d * 0.39 + 0.257 * Math.sin(j * 1.6);
      b.add(k.rock, j % 3 ? "#507e3e" : "#3c7656", xx, 0.38, zz, 1.62, 1.12 + 0.404 * Math.sin(j * 0.7), 1.38, j);
      if (j % 3) b.ball(j % 2 ? ivory : gold, xx, 0.86, zz, 0.219);
    }
  }
  const updateClock = mainStreet(b, obstacles, scenery, depth);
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
  const pylons = new Batch(k);
  for (const side of [-1, 1]) {
    pylons.box(blue, side * 6.91, 2.74, 0, 0.343, 5.48, 0.316);
    obstacles.push({ x: townGate.x, z: townGate.z + side * 6.915, w: 1.045, d: 1.045 });
  }
  pylons.box(blue, 0, townGate.y, 0, 15, 1.76, 0.756);
  const entry = scenery.site("pier", "SpireGate", pylons.finish());
  entry.position.set(townGate.x, 0, townGate.z);
  entry.rotation.y = -Math.PI / 2;
  b.group.add(entry);
  const name = print(2048, 232, (c) => {
    c.fillStyle = "#143959";
    c.fillRect(0, 0, 2048, 232);
    // A dimensional signwriter's alphabet, with open counters and a low
    // crossbar. The lettering follows the rhythm of the two swept pylons.
    const forms: Record<string, string> = {
      T: "M1 0H89M45 0V100",
      O: "M45 0C10 0 0 14 0 50S10 100 45 100 90 86 90 50 80 0 45 0Z",
      M: "M0 100V0L45 72 90 0V100",
      R: "M0 100V0H53Q88 0 88 29T53 58H0M49 58L90 100",
      W: "M0 0L16 100 45 39 74 100 90 0",
      L: "M0 0V100H79",
      A: "M0 100L45 0 90 100M19 66H71",
      N: "M0 100V0L90 100V0",
      D: "M0 0H40Q90 0 90 50T40 100H0Z",
    };
    c.lineJoin = "round";
    c.lineCap = "square";
    c.lineWidth = 15;
    c.translate(148, 59);
    c.transform(1.22, 0, -0.116, 1.16, 0, 0);
    for (const glyph of "TOMORROWLAND") {
      const path = new Path2D(forms[glyph]);
      c.translate(0, 5);
      c.strokeStyle = "#168385";
      c.stroke(path);
      c.translate(0, -5);
      c.strokeStyle = "#fff2cb";
      c.stroke(path);
      c.translate(glyph === "L" ? 110 : glyph === "W" ? 117 : 126, 0);
    }
  });
  for (const side of [-1, 1])
    b.add(k.plane, name, townGate.x + side * 0.393, townGate.y, townGate.z, 14.02, 1.594, 1, (side * Math.PI) / 2);
  return updateClock;
}
