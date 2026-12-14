import * as T from "three";

import { notices, postcard, print } from "./prints";
import { Batch, ink, ivory, metal, texture } from "./shapes";

const half = Math.PI / 2,
  rubber = "#344347",
  trim = "#bac9c5";
export function finishes() {
  const floorMap = texture(256, 1024, (c) => {
    const g = c.createLinearGradient(0, 0, 256, 0);
    for (const [x, v] of [
      [0, "#616e69"],
      [0.22, "#949e95"],
      [0.36, "#adb7ad"],
      [0.5, "#bfcbc0"],
      [0.64, "#adb7ad"],
      [0.78, "#949e95"],
      [1, "#616e69"],
    ] as const)
      g.addColorStop(x, v);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 1024);
    for (let j = 0; j < 15000; j++) {
      c.fillStyle = j % 2 ? "#ffffff20" : "#16253616";
      c.fillRect((j * 2317.356) % 256, (j * 343.259) % 1024, 1.2, 1.4);
    }
    c.filter = "blur(3px)";
    c.fillStyle = "#ffffef65";
    for (let y = 46; y < 1024; y += 93) for (const x of [111, 145]) c.fillRect(x, y, 3, 68);
  });
  const cloth = texture(128, 128, (c) => {
    c.fillStyle = "#214f89";
    c.fillRect(0, 0, 128, 128);
    for (let j = 0; j < 128; j += 4) {
      c.fillStyle = "#a5e5ff21";
      c.fillRect(0, j, 128, 1);
      c.fillStyle = "#10295659";
      c.fillRect(j, 0, 2, 128);
    }
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        c.fillStyle = j % 2 ? "#8ccbdf50" : "#fdd7854d";
        c.fillRect(i * 16 + (j % 2) * 7, j * 16, 3, 5);
      }
  });
  cloth.wrapS = cloth.wrapT = T.RepeatWrapping;
  cloth.repeat.set(2, 2);
  // Printed, radiused window seals on both sides of a moving door.
  const gasket = print(256, 512, (c) => {
    for (const [margin, color] of [
      [0, "#d8d9cb"],
      [4, "#84928e"],
      [9, "#e4ede9"],
      [14, "#344347"],
    ] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(margin, margin, 256 - margin * 2, 512 - margin * 2, 46);
      c.fill();
    }
    c.globalCompositeOperation = "destination-out";
    c.beginPath();
    c.roundRect(19, 19, 218, 474, 40);
    c.fill();
  });
  gasket.alphaTest = 0.5;
  gasket.side = T.DoubleSide;
  return {
    ...notices(),
    gasket,
    posters: [0, 1, 2, 3].map(postcard),
    floor: new T.MeshPhongMaterial({ map: floorMap, emissive: "#383935", shininess: 27 }),
    fabric: new T.MeshLambertMaterial({ map: cloth, emissive: "#08152a" }),
  };
}
type Materials = ReturnType<typeof finishes>;

// All fittings on end walls face inward. s identifies the longitudinal end.
function hatch(b: Batch, s: number, x: number, y: number, z: number, w: number, h: number, paint: string) {
  b.box("#657576", x, y, z, w, h, 0.016);
  b.box(paint, x, y, z - s * 0.01, w - 0.018, h - 0.018, 0.014);
  for (const a of [-1, 1]) {
    b.cylinder(rubber, x + w * 0.4, y + a * h * 0.36, z - s * 0.02, 0.018, 0.01, half);
    b.box(metal, x - w * 0.48, y + a * h * 0.31, z - s * 0.022, 0.021, 0.07, 0.022);
  }
}

export function gangway(b: Batch, s: number, m: Materials, unit: number) {
  const k = b.kit,
    yaw = s === 1 ? Math.PI : 0;
  for (const a of [-1, 1]) {
    const x = 0.78 * a;
    b.box(trim, a * 0.435, 1.333, s * 6.145, 0.065, 2.171, 0.112);
    b.box("#70807d", a * 0.411, 1.333, s * 6.087, 0.012, 2.171, 0.015);
    b.box(trim, a * 0.783, 0.312, s * 6.15, 0.735, 0.105, 0.048);
    b.beam(k.chrome, [a * 0.485, 1.04, s * 6.07], [a * 0.485, 1.83, s * 6.07], 0.031);
    for (const y of [1.04, 1.83]) b.box(metal, a * 0.485, y, s * 6.115, 0.044, 0.043, 0.115);
    for (let j = 0; j < 8; j++)
      b.box(j % 2 ? "#6c7775" : "#485358", a * 0.416, 1.32, s * (6.34 + j * 0.073), 0.045, 2.14, 0.036);
    hatch(b, s, x, 0.804, s * 6.154, 0.481, 0.554, "#cdd3c7");
    for (let j = 0; j < 6; j++) b.box("#768683", x, 0.657 + 0.031 * j, s * 6.134, 0.321, 0.012, 0.009);
    if (a === s) {
      hatch(b, s, x, 1.942, s * 6.154, 0.51, 0.48, "#d7ddcf");
      b.add(k.plane, m.alarm, x, 1.841, s * 6.128, 0.28, 0.105, 1, yaw);
      b.box(trim, x, 1.48, s * 6.111, 0.198, 0.31, 0.105);
      for (let j = 0; j < 6; j++) b.box(ink, x, 1.53 + j * 0.015, s * 6.054, 0.107, 0.005, 0.012);
      b.cylinder(ink, x, 1.426, s * 6.052, 0.098, 0.026, half);
      b.cylinder("#ed4325", x, 1.426, s * 6.031, 0.073, 0.033, half);
      b.box("#c3321e", a * 0.986, 0.58, s * 5.904, 0.146, 0.55, 0.164);
      b.cylinder("#f14326", a * 0.972, 0.614, s * 5.837, 0.157, 0.502);
      b.cylinder(ivory, a * 0.972, 0.654, s * 5.837, 0.16, 0.171);
      b.box(ink, a * 0.972, 0.864, s * 5.837, 0.074, 0.094, 0.16);
      b.beam(ink, [a * 0.972, 0.906, s * 5.843], [a * 0.876, 0.611, s * 5.756], 0.024);
    } else {
      b.box("#7a8985", x, 1.669, s * 6.148, 0.525, 0.772, 0.044);
      b.box(ivory, x, 1.669, s * 6.118, 0.503, 0.745, 0.028);
      b.add(k.plane, m.posters[(unit + 2 + s + 4) % 4], x, 1.669, s * 6.1, 0.48, 0.707, 1, yaw);
    }
  }
  b.box("#728280", 0, 2.352, s * 6.175, 0.91, 0.168, 0.129);
  b.box(trim, 0, 2.346, s * 6.101, 0.871, 0.127, 0.021);
  for (let j = 0; j < 8; j++) b.box("#35444b", 0, 0.252, s * (6.32 + j * 0.074), 0.848, 0.009, 0.032);
}

export function ceiling(b: Batch, unit: number, m: Materials) {
  const k = b.kit;
  for (let j = -5; j <= 5; j++) {
    const z = j * 1.1;
    b.box("#acb4a8", 0, 2.457, z, 2.29, 0.012, 0.015);
    if (j % 2 === 0) continue;
    b.box("#84958e", 0, 2.447, z, 0.511, 0.029, 0.657);
    b.box("#e2e3d6", 0, 2.428, z, 0.486, 0.017, 0.639);
    for (let q = -5; q <= 5; q++) b.box("#637477", 0, 2.417, z + q * 0.042, 0.401, 0.01, 0.021);
  }
  for (const s of [-1, 1]) {
    b.box(trim, s * 0.589, 2.447, 0, 0.241, 0.041, 12.45);
    for (let j = -5; j <= 5; j++) b.box(metal, s * 0.59, 2.411, j * 1.144, 0.164, 0.017, 0.023);
    for (let j = 0; j < 5; j++)
      b.beam(k.chrome, [s * (0.789 + j * 0.074), 2.069, -3.53], [s * (0.789 + j * 0.074), 2.069, 3.53], 0.019);
    for (let j = -2; j <= 2; j++) {
      const z = j * 1.75;
      b.beam(k.chrome, [s * 0.498, 2.449, z], [s * 0.498, 2.238, z], 0.025);
      b.beam(k.chrome, [s * 0.782, 2.069, z], [s * 1.16, 2.069, z], 0.033);
      b.beam(k.chrome, [s * 0.782, 2.069, z], [s * 0.937, 2.448, z], 0.021);
    }
    for (const t of [-1, 1]) {
      const z = t * 3.474;
      // Two clips suspend a double-sided local advert clear of the aisle.
      for (const x of [0.712, 1.006]) b.beam(metal, [s * x, 2.224, z], [s * x, 2.437, z], 0.013);
      b.box(ivory, s * 0.858, 2.035, z, 0.458, 0.398, 0.014);
      b.box(metal, s * 0.858, 2.24, z, 0.474, 0.021, 0.025);
      for (const a of [-1, 1]) {
        const id = (unit + 1 + (s > 0 ? 1 : 0) + (t > 0 ? 2 : 0) + (a > 0 ? 1 : 0)) % 4;
        b.add(k.plane, m.posters[id], s * 0.759, 2.035, z + a * 0.009, 0.239, 0.363, 1, a > 0 ? 0 : Math.PI);
        b.add(k.plane, m.excursion, s * 0.981, 2.111, z + a * 0.009, 0.173, 0.076, 1, a > 0 ? 0 : Math.PI);
        for (let r = 0; r < 5; r++)
          b.box("#6b8783", s * 0.981, 1.921 + r * 0.025, z + a * 0.009, r === 0 ? 0.093 : 0.152, 0.008, 0.003);
      }
    }
  }
}

export function cabFittings(b: Batch, s: number, m: Materials) {
  const k = b.kit,
    yaw = s > 0 ? Math.PI : 0;
  const x = 0.637 * s;
  // Fold-down driver's seat on the glazed cab partition.
  b.shadow(x, 0.26, s * 5.18, 0.95, 1.26);
  for (const a of [-1, 1]) {
    b.box(rubber, x + 0.204 * a, 0.65, s * 4.801, 0.039, 0.71, 0.05);
    b.beam(k.chrome, [x + 0.204 * a, 0.401, s * 4.83], [x + 0.204 * a, 0.788, s * 5.216], 0.039);
  }
  b.round(m.fabric, x, 0.84, s * 5.046, 0.519, 0.115, 0.431, 0.053);
  b.round(m.fabric, x, 1.139, s * 4.855, 0.531, 0.339, 0.122, 0.055);
  b.box("#293435", x, 0.267, s * 5.434, 1.046, 0.02, 0.961);
  for (let j = -13; j <= 13; j++) b.box("#455153", x + j * 0.037, 0.281, s * 5.433, 0.017, 0.012, 0.925);
  for (const a of [-1, 1]) {
    b.box(trim, x + a * 0.523, 0.272, s * 5.43, 0.024, 0.019, 0.992);
    const px = x + a * 0.184;
    b.beam(metal, [px, 0.301, s * 5.615], [px, 0.456, s * 5.681], 0.049);
    b.box(ink, px, 0.389, s * 5.56, 0.183, 0.058, 0.262, 0, -s * 0.51);
    for (let j = -3; j <= 3; j++)
      b.box("#728084", px, 0.422 + j * 0.016, s * (5.549 + j * 0.029), 0.157, 0.018, 0.012, 0, -s * 0.51);
  }
  hatch(b, s, x, 0.647, s * 5.66, 0.939, 0.59, "#384749");
  for (let j = 0; j < 9; j++) b.box("#172127", x, 0.531 + 0.03 * j, s * 5.638, 0.582, 0.015, 0.015);
  b.box(metal, x, 0.876, s * 5.624, 0.211, 0.028, 0.041);
  // Escape door and the equipment cabinet to its right.
  hatch(b, s, -s * 0.176, 0.725, s * 6.139, 0.493, 0.824, "#ccd0c0");
  b.add(k.plane, m.escape, -s * 0.176, 1.031, s * 6.109, 0.247, 0.099, 1, yaw);
  b.box(metal, -s * 0.341, 1.423, s * 6.227, 0.042, 0.34, 0.058);
  b.box(rubber, -s * 0.341, 1.481, s * 6.192, 0.047, 0.163, 0.041);
  const cx = -s * 0.851;
  hatch(b, s, cx, 0.814, s * 5.878, 0.656, 0.748, "#8fa49f");
  for (let j = 0; j < 9; j++) b.box("#38494b", cx, 0.544 + 0.031 * j, s * 5.852, 0.486, 0.015, 0.013);
  b.box(rubber, cx, 0.941, s * 5.84, 0.257, 0.073, 0.026);
  b.box(metal, cx, 0.946, s * 5.812, 0.201, 0.026, 0.035);
  b.add(k.plane, m.voltage, cx, 1.102, s * 5.853, 0.241, 0.093, 1, yaw);
  b.box("#566767", cx, 1.267, s * 6.119, 0.513, 0.022, 0.278);
  for (let j = 0; j < 8; j++) b.box(ink, cx, 1.281, s * (6.01 + j * 0.029), 0.412, 0.006, 0.013);
  for (const a of [-1, 1]) {
    b.box(trim, 1.12 * a, 1.23, s * 5.695, 0.116, 0.089, 1.01);
    b.box(rubber, 1.154 * a, 1.279, s * 5.696, 0.028, 0.014, 0.839);
    b.box(trim, 1.123 * a, 2.112, s * 5.695, 0.106, 0.094, 1.04);
    for (const z of [5.289, 6.109]) b.box(rubber, 1.14 * a, 1.69, s * z, 0.029, 0.846, 0.027);
    b.box(trim, 1.114 * a, 0.724, s * 5.57, 0.051, 0.892, 0.883);
    b.box("#859994", 1.08 * a, 0.718, s * 5.559, 0.019, 0.78, 0.767);
    for (let j = 0; j < 7; j++) b.box("#4b5e60", 1.067 * a, 0.457 + j * 0.039, s * 5.518, 0.014, 0.019, 0.501);
    b.box(trim, a * 0.415, 1.706, s * 6.275, 0.089, 1.189, 0.05);
    for (let j = 0; j < 5; j++) b.ball("#4e6061", a * 0.415, 1.276 + j * 0.207, s * 6.247, 0.017);
    b.box(ink, a * 0.829, 2.299, s * 6.248, 0.741, 0.064, 0.112);
    b.box("#466568", a * 0.829, 2.225, s * 6.225, 0.729, 0.109, 0.023);
  }
  // Side-wall interphone and coiled cable, independent of the working desk.
  const z = s * 5.278;
  b.box("#546763", s * 1.084, 1.687, z, 0.117, 1.006, 0.292);
  b.box("#abbbb3", s * 1.015, 1.682, z, 0.033, 0.977, 0.272);
  for (let j = 0; j < 7; j++) b.box(rubber, s * 0.996, 2.005 + j * 0.016, z, 0.012, 0.007, 0.136);
  for (let j = -1; j <= 1; j++) {
    b.cylinder(ink, s * 0.99, 1.911, z + j * 0.077, 0.065, 0.028, 0, half);
    b.cylinder(["#61df83", "#df4d2c", "#492e25"][j + 1], s * 0.972, 1.911, z + j * 0.077, 0.042, 0.023, 0, half);
    b.box(ink, s * 0.994, 1.849, z + j * 0.077, 0.009, 0.036, 0.057);
  }
  b.box(rubber, s * 0.995, 1.56, z, 0.066, 0.349, 0.099);
  b.round(ivory, s * 0.918, 1.56, z, 0.049, 0.338, 0.065, 0.023);
  for (const a of [-1, 1]) b.round(ivory, s * 0.951, 1.56 + a * 0.139, z, 0.109, 0.072, 0.096, 0.026);
  for (let j = 0; j <= 32; j++) {
    const f = j / 32;
    b.ball(
      ivory,
      s * (0.97 + 0.106 * f),
      1.398 - 0.21 * f - 0.097 * Math.sin(f * Math.PI),
      z + 0.09 * s * f,
      0.022,
      0.019,
      0.03
    );
  }
  b.box(rubber, s * 1.073, 1.187, z + s * 0.09, 0.047, 0.066, 0.049);
  b.add(k.plane, m.strip, -s * 1.06, 0.949, s * 5.558, 0.706, 0.145, 1, s * half);
}
