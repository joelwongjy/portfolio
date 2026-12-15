import * as T from "three";
import { Obstacle } from "./map";
import { townGate } from "./clearance";
import { print } from "./prints";
import { visitor } from "./visitors";
import { Scenery } from "./scenery";
import { Batch, ivory, wood } from "./shapes";

const teal = "#08817c",
  gold = "#ffbc31",
  blue = "#344866",
  pink = "#e85345";
const iron = "#193c36",
  brass = "#c68b38";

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

export const lamps = [343, 362].flatMap((x) => [28.2, 43.8].map((z) => ({ x, z })));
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

function forecourt(b: Batch, obstacles: Obstacle[], depth: T.Uniform<number>) {
  const posts = new Batch(b.kit);
  for (const { x, z } of lamps) {
    streetLamp(posts, x, z, "#f18566");
    obstacles.push({ x, z, w: 0.19, d: 0.19 });
  }
  // The split comes before the arch. Point to the two boarding areas
  // while the driver can still choose the western approach.
  b.cylinder(blue, 341, 1.98, 29.2, 0.162, 3.96);
  for (const [text, y] of [
    ["← PEOPLEMOVER", 3.57],
    ["SPACE MOUNTAIN ↑", 2.7],
  ] as const) {
    b.box(blue, 341, y, 29.2, 0.16, 0.85, 5.24);
    b.sign(text, 340.91, y, 29.2, 5.17, 0.8, blue, ivory, -Math.PI / 2);
  }
  obstacles.push({ x: 341, z: 29.2, w: 0.17, d: 0.17 });
  for (const side of [-1, 1]) {
    b.box("#f1d5ac", 360, 0.018, 36 + side * 8.55, 23, 0.071, 5.8);
    b.box(ivory, 360, 0.081, 36 + side * 5.83, 23, 0.113, 0.32);
    b.box(teal, 360, 0.071, 36 + side * 6.18, 23, 0.018, 0.21);
    for (const x of [350, 358, 366]) {
      const z = 36 + side * 9.1;
      b.cylinder(ivory, x, 0.34, z, 2.8, 0.68);
      b.ball("#36865d", x, 0.83, z, 2.68, 1.12, 2.68);
      for (let j = 0; j < 8; j++)
        b.ball(j % 2 ? gold : pink, x + Math.cos(j * 0.785), 1.21, z + Math.sin(j * 0.785), 0.27);
      obstacles.push({ x, z, w: 1.36, d: 1.36 });
    }
  }
  posts.finish().traverse((o) => {
    if (o instanceof T.Mesh) {
      o.material = o.material.clone();
      sightline(o.material, depth);
    }
  });
  b.group.add(posts.group);
}

export function boulevard(b: Batch, obstacles: Obstacle[], scenery: Scenery, depth: T.Uniform<number>) {
  const k = b.kit;
  // A planted edge around the end of the wharf replaces the exposed concrete apron.
  for (const [x, z, w, d] of [
    [226, 73, 28, 20],
    [202, 76, 8, 14],
    [238, 61, 6, 8],
    [286, 24.7, 24, 3.4],
    [255, 25.3, 21, 4],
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
  forecourt(b, obstacles, depth);
  // A planetarium court at the entrance to Tomorrowland.
  for (const a of [-1, 1]) {
    b.box(ivory, 446.7 + a * 12, 0.087, 211.0, 0.443, 0.162, 19);
    for (let j = 0; j < 3; j++) {
      const x = 446.7 + a * 13,
        z = 203 + j * 4;
      b.cylinder(blue, x, 2.241, z, 0.261, 4.482);
      b.ball(ivory, x, 4.539, z, 0.855);
      b.box(j % 2 ? teal : pink, x + a * 0.793, 3.164, z, 1.315, 2.34, 0.146);
      b.cylinder(ivory, x, 0.347, z, 1.992, 0.694);
      b.ball("#479056", x, 0.818, z, 1.758, 0.894, 1.758);
      obstacles.push({ x, z, w: 0.93, d: 0.93 });
    }
  }
  visitor(b, 443.29, 0.069, 206.37, 0.65, 1, false, true);
  visitor(b, 450.13, 0.068, 208.59, -2.89, 5);
  visitor(b, 450.64, 0.068, 209.27, -2.87, 4);
  // An inlaid compass and a paved approach to the launch pavilion.
  b.box("#edb97e", 446.7, 0.012, 233.5, 13.6, 0.043, 25.84);
  for (const side of [-1, 1])
    for (let j = 0; j < 5; j++) {
      b.box(ivory, 446.7 + side * 6.651, 0.06, 223.0 + j * 5, 0.303, 0.139, 5.06);
      b.box("#c49073", 446.7, 0.041, 224.0 + j * 5, 13.139, 0.015, 0.037);
    }
  b.cylinder("#d58c61", 446.7, 0.053, 215.0, 12.57, 0.014);
  b.cylinder("#ffdd9e", 446.7, 0.064, 215.0, 11.786, 0.014);
  b.cylinder(teal, 446.7, 0.075, 215.0, 3.462, 0.012);
  for (let i = 0; i < 20; i++) {
    const a = (i * Math.PI) / 10;
    b.add(
      k.leaf,
      i % 2 ? gold : teal,
      446.7 + 3.132 * Math.cos(a),
      0.079,
      215.0 + 3.132 * Math.sin(a),
      0.744,
      i % 2 ? 2.183 : 4.811,
      0.023,
      -a,
      0,
      -Math.PI / 2
    );
    b.box(blue, 446.7 + 6.3 * Math.cos(a), 0.081, 215.0 + 6.3 * Math.sin(a), 0.063, 0.025, 1.946, -a);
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
}
