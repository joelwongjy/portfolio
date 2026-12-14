import * as T from "three";

import { mountainCenter, rocketRoute } from "./anaheim";
import { Obstacle, randomSequence } from "./map";
import { Batch, ink, ivory, metal, Palette, texture } from "./shapes";

const half = Math.PI / 2,
  tau = Math.PI * 2;
export function rocket(k: Palette, color: string) {
  const b = new Batch(k, false),
    glow = new T.MeshBasicMaterial({ color });
  b.round("#c6d8ee", 0, 0.401, 0, 1.219, 0.628, 3.487, 0.218);
  b.round(ink, 0, 0.718, 0, 1.054, 0.364, 2.823, 0.168);
  b.ball("#d2e4f3", 0, 0.654, -1.478, 1.196, 0.882, 1.576);
  for (const a of [-1, 1]) {
    b.box(glow, a * 0.613, 0.539, 0, 0.023, 0.077, 3.069);
    b.box(metal, a * 0.552, 0.918, 0, 0.089, 0.153, 3.08);
    b.beam(metal, [a * 0.434, 0.756, -0.97], [a * 0.434, 1.027, -1.166], 0.049);
    b.cylinder(glow, a * 0.319, 0.429, 1.759, 0.369, 0.121, half);
  }
  for (let j = -1; j <= 1; j++) b.round("#243348", 0, 1.088, j * 0.883 + 0.421, 0.798, 0.781, 0.159, 0.074);
  b.beam(ink, [-0.461, 1.033, -1.166], [0.461, 1.033, -1.166], 0.078);
  b.box(glow, 0, 1.078, -1.527, 0.45, 0.021, 0.037);
  return b.finish();
}

export function mountain(scene: T.Scene, k: Palette, obstacles: Obstacle[]) {
  const { x, z } = mountainCenter,
    b = new Batch(k);
  const white = "#fffaf0",
    blue = new T.MeshBasicMaterial({ color: "#64dfff" }),
    red = new T.MeshBasicMaterial({ color: "#ff642d" });
  // Florida's two roof stages are fluted with projecting blade-shaped ribs.
  const exterior = new Batch(k);
  const frost = "#fffdf7",
    pearl = "#f0f4f9",
    slate = "#486373";
  exterior.cylinder("#7999a7", x, 2.56, z, 54.32, 5.127);
  for (const y of [0.47, 3.81, 4.986]) exterior.cylinder(frost, x, y, z, 55.284, 0.416);
  const cone = (r1: number, r2: number, h1: number, h2: number, paint: string) => {
    exterior.add(new T.CylinderGeometry(r2, r1, h2 - h1, 96), paint, x, (h1 + h2) * 0.5, z);
  };
  // Recessed panels under the projecting ribs. The occlusion at each seam
  // remains visible even outside the moving shadow camera.
  const roofPaint = new T.MeshLambertMaterial({ vertexColors: true });
  function roof(bottom: number, top: number, base: number, rise: number) {
    const g = new T.CylinderGeometry(top, bottom, rise, 72 * 6, 4, true);
    const uv = g.getAttribute("uv"),
      colors: number[] = [];
    for (let j = 0; j < uv.count; j++) {
      const across = Math.sin(Math.PI * 72 * uv.getX(j)) ** 2;
      const shade = (0.68 + 0.32 * across ** 0.28) * (1 - 0.32 * uv.getY(j) ** 7);
      colors.push(shade * 0.94, shade * 0.97, shade);
    }
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    exterior.add(g, roofPaint, x, base + rise / 2, z);
  }
  roof(27.24, 10.23, 5.02, 12.03);
  cone(10.755, 11.42, 16.92, 17.53, "#c4d3df");
  cone(11.42, 11.48, 17.53, 17.7, frost);
  roof(10.23, 7.02, 17.64, 2.36);
  cone(6.973, 7.542, 19.94, 20.431, "#d0dae0");
  cone(7.542, 7.561, 20.431, 20.611, frost);
  cone(7.02, 4.89, 20.606, 20.948, pearl);
  const blade = (points: number[][], width: number) => {
    const shape = new T.Shape(points.map(([u, v]) => new T.Vector2(u, v)));
    const geo = new T.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
    geo.translate(0, 0, -width * 0.5);
    return geo;
  };
  const rib = blade(
    [
      [27, 4.962],
      [28.418, 4.962],
      [27.91, 6.013],
      [10.996, 17.39],
      [9.92, 16.949],
    ],
    0.307
  );
  const fin = blade(
    [
      [12.931, 15.88],
      [12.655, 16.861],
      [12.073, 17.461],
      [11.636, 21.946],
      [11.491, 21.698],
      [11.104, 17.412],
      [10.329, 16.94],
    ],
    0.207
  );
  const upper = blade(
    [
      [10.28, 17.61],
      [10.887, 17.61],
      [7.394, 20.219],
      [6.795, 19.93],
    ],
    0.162
  );
  const footing = blade(
    [
      [28, 0],
      [28.45, 0],
      [28.646, 4.816],
      [28.12, 5.677],
      [27, 5.09],
    ],
    0.313
  );
  for (let j = 0; j < 72; j++) {
    const a = (j * tau) / 72;
    exterior.add(rib, frost, x, 0, z, 1, 1, 1, a);
    exterior.add(upper, frost, x, 0, z, 1, 1, 1, a);
    exterior.box("#abc2cf", x + 27.226 * Math.cos(a), 2.268, z - 27.226 * Math.sin(a), 0.186, 3.232, 0.067, a);
    if (j % 12 < 3) exterior.add(fin, frost, x, 0, z, 1, 1, 1, a);
    if (j % 6 === 0) exterior.add(footing, white, x, 0, z, 1, 1, 1, a);
  }
  const fork = blade(
    [
      [0.53, 20.66],
      [1.907, 20.66],
      [1.283, 22.11],
      [0.876, 27.389],
      [0.633, 27.389],
    ],
    0.193
  );
  for (let j = 0; j < 4; j++) {
    const a = j * half,
      dx = Math.sin(a),
      dz = Math.cos(a);
    exterior.add(fork, frost, x, 0, z, 1, 1, 1, a);
    exterior.beam(metal, [x + dx * 1.271, 21.29, z + dz * 1.271], [x + dx * 1.271, 28.549, z + dz * 1.271], 0.082);
    for (const y of [22.86, 25.59, 27.21])
      exterior.beam(frost, [x, y - 0.434, z], [x + dx * 1.34, y, z + dz * 1.34], 0.164);
  }
  exterior.cylinder(frost, x, 24.319, z, 0.512, 7.3);
  exterior.cylinder(metal, x, 29.239, z, 0.14, 3.767);
  exterior.ball(red, x, 31.124, z, 0.159);
  // The separate, low entry pavilion, central antenna and illuminated marquee.
  exterior.round(slate, x, 1.854, z + 26.181, 23.692, 3.761, 6.446, 0.481);
  exterior.round(white, x, 4.406, z + 26.844, 24.463, 1.464, 7.892, 0.687);
  exterior.round("#5e8389", x, 3.831, z + 27.291, 25.415, 0.411, 8.161, 0.174);
  exterior.round(ivory, x, 4.063, z + 27.317, 25.436, 0.139, 8.337, 0.066);
  for (const a of [-1, 1]) {
    exterior.box("#151f33", x + 3.82 * a, 1.847, z + 29.429, 5.644, 3.583, 0.118);
    for (const t of [-1, 1]) {
      exterior.beam(
        metal,
        [x + (3.82 * a + t * 2.251), 0.091, z + 31],
        [x + 3.82 * a + t * 2.777, 3.821, z + 31],
        0.183
      );
      for (let j = 0; j < 4; j++)
        exterior.add(k.pole, metal, x + 3.82 * a + t * 1.743, 0.549, z + 30.1 + j * 1.37, 0.081, 1.082, 0.081);
      exterior.beam(
        ink,
        [x + 3.82 * a + t * 1.743, 0.937, z + 30.102],
        [x + 3.82 * a + t * 1.743, 0.937, z + 34.21],
        0.043
      );
    }
    exterior.sign(
      a > 0 ? "OMEGA   ›" : "‹   ALPHA",
      x + 3.82 * a,
      3.193,
      z + 29.535,
      2.59,
      0.406,
      "#0d2c42",
      "#b3fafa"
    );
    for (let j = 0; j < 6; j++)
      exterior.box(j === 2 ? blue : metal, x + 9.438 * a, 0.748 + j * 0.457, z + 29.46, 5.208, 0.113, 0.187);
    exterior.beam(metal, [x + a * 1.391, 0.093, z + 31.48], [x + a * 0.639, 10.711, z + 31.48], 0.176);
    for (let j = 0; j < 4; j++) exterior.box(metal, x + a * 2.448, 4.52 + j * 0.227, z + 31.687, 1.112, 0.132, 0.432);
    exterior.box("#25405b", x + 8.107 * a, 2.321, z + 31.377, 1.424, 2.581, 0.237);
    exterior.add(k.plane, a > 0 ? blue : red, x + 8.107 * a, 2.951, z + 31.5, 1.139, 0.216);
    for (let j = 0; j < 6; j++) exterior.box(ivory, x + 8.107 * a, 1.531 + j * 0.176, z + 31.514, 0.913, 0.04, 0.027);
  }
  exterior.cylinder(metal, x, 8.763, z + 31.486, 0.134, 11.122);
  const marquee = texture(1024, 384, (c) => {
    c.fillStyle = "#163342";
    c.fillRect(0, 0, 1024, 384);
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (const [txt, y, w] of [
      ["SPACE", 95, 589],
      ["MOUNTAIN", 269, 933],
    ] as const) {
      c.font = "700 196px Barlow, sans-serif";
      c.fillStyle = "#73aec1";
      c.fillText(txt, 518, y + 7, w);
      c.fillStyle = "#fffde7";
      c.fillText(txt, 512, y, w);
    }
    for (const x of [0, 820])
      for (let j = 0; j < 4; j++) {
        c.fillStyle = "#82c5ce";
        c.fillRect(x, 38 + j * 32, 204, 12);
      }
  });
  exterior.box(metal, x, 4.985, z + 31.665, 5.179, 2.061, 0.39);
  exterior.add(k.plane, new T.MeshBasicMaterial({ map: marquee }), x, 4.984, z + 31.891, 5.044, 1.941);
  for (const a of [-1, 1]) {
    exterior.cylinder(metal, x + a * 0.638, 11.52, z + 31.48, 0.059, 2.687);
    for (let j = 0; j < 3; j++) {
      exterior.beam(
        metal,
        [x, 7.71 + j * 1.391, z + 31.48],
        [x + a * (0.879 - 0.082 * j), 8.08 + j * 1.391, z + 31.48],
        0.097
      );
    }
    for (let j = 0; j < 7; j++) {
      exterior.box("#21334a", x + a * (1.294 + j * 0.856), 1.295, z + 29.51, 0.067, 2.51, 0.162);
      exterior.box(blue, x + a * (1.294 + j * 0.856), 2.784, z + 29.553, 0.505, 0.05, 0.06);
    }
    for (const s of [-1, 1]) {
      const xx = x + 3.82 * a + s * 1.743;
      for (let j = 0; j < 4; j++) {
        exterior.cylinder(metal, xx, 0.128, z + 30.1 + j * 1.37, 0.31, 0.087);
        exterior.ball(metal, xx, 1.086, z + 30.1 + j * 1.37, 0.117);
      }
    }
  }
  // Landscaping wraps the foot of the freestanding entrance mast.
  exterior.cylinder("#a48366", x, 0.427, z + 32.18, 3.283, 0.813);
  exterior.cylinder(ivory, x, 0.824, z + 32.18, 3.392, 0.126);
  for (let i = 0; i < 35; i++) {
    const a = i * 2.4,
      r = 1.353 * Math.sqrt(i / 35);
    const xx = x + r * Math.cos(a),
      zz = z + 32.18 + r * Math.sin(a),
      h = 1.18 + (1.4 - r) * 0.66;
    exterior.add(k.rock, i % 3 ? "#357246" : "#769e3e", xx, h - 0.194, zz, 0.773, h - 0.474, 0.618, i);
    exterior.ball(i % 2 ? "#ff7045" : "#ffbb3c", xx, h + 0.168, zz, 0.167);
  }
  // Arched concourse and exposed escapement beside the marquee.
  const ax = x - 15.94,
    az = z + 29.1;
  const arch = (r: number, width: number, paint: string) => {
    exterior.add(new T.TorusGeometry(r, width, 8, 56, Math.PI), paint, ax, 3.89, az);
    for (const s of [-1, 1]) exterior.cylinder(paint, ax + s * r, 1.973, az, width * 2, 3.95);
  };
  exterior.box(slate, ax, 1.963, az - 0.513, 11.559, 3.92, 0.922);
  exterior.add(new T.CircleGeometry(5.76, 56, 0, Math.PI), slate, ax, 3.86, az - 0.067);
  arch(5.796, 0.421, white);
  arch(5.29, 0.115, metal);
  for (let j = -4; j <= 4; j++) {
    const h = 3.88 + Math.sqrt(27.37 - (j * 1.15) ** 2);
    exterior.box(metal, ax + 1.15 * j, h * 0.5, az, 0.09, h, 0.141);
    exterior.box(k.window, ax + 1.15 * j, 1.994, az, 1.01, 3.258, 0.118);
  }
  exterior.box(white, ax, 3.891, az + 0.292, 12.27, 0.47, 1.314);
  for (const [dx, y, r] of [
    [-1.31, 7.499, 1.286],
    [1.293, 7.019, 1.074],
    [0, 5.316, 1.21],
  ]) {
    exterior.cylinder(ink, ax + dx, y, az + 0.35, r * 1.96, 0.328, half);
    exterior.cylinder(metal, ax + dx, y, az + 0.573, r * 1.71, 0.137, half);
    for (let j = 0; j < 24; j++) {
      const a = (tau * j) / 24;
      exterior.box(ink, ax + dx + r * Math.cos(a), y + r * Math.sin(a), az + 0.42, 0.216, 0.139, 0.156, 0, 0, a);
    }
    exterior.cylinder(dx === 0 ? ivory : ink, ax + dx, y, az + 0.68, r * 1.31, 0.132, half);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    exterior.box(
      slate,
      ax + 0.693 * Math.sin(a),
      5.316 + 0.693 * Math.cos(a),
      az + 0.759,
      0.044,
      0.132,
      0.048,
      0,
      0,
      -a
    );
  }
  obstacles.push({ x: ax, z: az - 0.47, w: 6.05, d: 1.126 });
  const hands = [0.418, 0.659].map((h) => {
    const hand = new T.Mesh(
      new T.BoxGeometry(0.064, h, 0.036).translate(0, h * 0.5, 0),
      new T.MeshBasicMaterial({ color: ink })
    );
    hand.position.set(ax, 5.316, az + 0.81);
    scene.add(hand);
    return hand;
  });
  const rnd = randomSequence(71);
  for (const a of [-1, 1])
    for (let j = 0; j < 31; j++) {
      const dx = (11.21 + j * 0.584) * a,
        dz = 25.575 - (j / 30) ** 2 * 19.88;
      const h = 1 + rnd() * 3.64;
      exterior.add(k.rock, j % 2 ? "#477b43" : "#287557", x + dx, h * 0.421, z + dz, 3.377, h, 3.05, j);
      exterior.add(k.rock, j % 3 ? "#659e39" : "#195c52", x + dx, h * 0.31, z + dz + 1.44, 2.274, h * 0.883, 2.316, j);
    }
  const shell = exterior.finish();
  scene.add(shell);
  obstacles.push({ x, z: z + 27.746, w: 12.473, d: 3.817 });
  for (let i = -6; i <= 6; i++) {
    const w = Math.sqrt(27.9 ** 2 - (i * 4) ** 2);
    obstacles.push({ x, z: z + i * 4, w, d: 2.131 });
  }
  // Only the inward-facing enclosure renders during the dark ride.
  const night = new T.Mesh(
    new T.CylinderGeometry(27.43, 27.43, 55, 64),
    new T.MeshBasicMaterial({ color: "#060720", side: T.BackSide, fog: false })
  );
  night.position.set(x, 13, z);
  scene.add(night);
  const floor = new T.MeshBasicMaterial({ color: "#05051a", fog: false });
  b.cylinder(floor, x, 0.26, z, 55.04, 0.13);
  const rand = randomSequence(156);
  for (let j = 0; j < 350; j++) {
    const a = rand() * tau,
      r = rand() * 26,
      size = 0.029 + rand() * 0.081;
    for (const y of [0.342, 25.66]) b.add(k.rock, blue, x + Math.sin(a) * r, y, z + Math.cos(a) * r, size, size, size);
  }
  for (let j = 0; j < 730; j++) {
    const a = rand() * tau,
      r = 22.67 + rand() * 4.551,
      size = 0.034 + rand() ** 5 * 0.19;
    b.add(k.rock, j % 4 ? blue : red, x + Math.sin(a) * r, rand() * 26, z + Math.cos(a) * r, size, size, size);
  }
  for (let j = 0; j < 9; j++) {
    const a = (j * tau) / 9;
    b.ball(j % 2 ? "#9550be" : "#bb5135", x + Math.cos(a) * 22, 12 + (j % 3) * 4, z + 22 * Math.sin(a), 3.13);
  }
  b.add(new T.TorusGeometry(2.52, 0.136, 6, 48), blue, x + 22, 12, z, 1, 1, 1, 0, 1.24);
  const ring = new T.TorusGeometry(1.561, 0.031, 5, 44);
  const omega = rocketRoute(-1),
    alpha = rocketRoute(1);
  const samples = [...omega.getSpacedPoints(300), ...alpha.getSpacedPoints(300)];
  for (const side of [-1, 1]) {
    const path = side > 0 ? alpha : omega;
    const len = path.getLength(),
      n = Math.ceil(len / 0.769);
    for (let j = 0; j < n; j++) {
      const p = path.getPointAt(j / n),
        q = path.getPointAt((j + 1) / n);
      const yaw = Math.atan2(q.x - p.x, q.z - p.z),
        pitch = -Math.asin((q.y - p.y) / q.distanceTo(p));
      const rail = (a: number) => [p.x + a * Math.cos(yaw), p.y - 0.13, p.z - a * Math.sin(yaw)];
      for (const a of [-0.456, 0.456])
        b.beam("#485484", rail(a), [q.x + a * Math.cos(yaw), q.y - 0.13, q.z - a * Math.sin(yaw)], 0.101);
      b.box("#31325a", p.x, p.y - 0.211, p.z, 1.16, 0.126, 0.161, yaw, pitch);
      if (j % 8 === 0 && samples.every((o) => o.y > p.y - 1.3 || Math.hypot(o.x - p.x, o.z - p.z) > 1.31))
        b.box("#252743", p.x, (p.y - 0.25) * 0.5, p.z, 0.148, p.y - 0.25, 0.148);
      if (j % 2 === 0 && ((j > 3 && j < 22) || (j > n - 23 && j < n - 3)))
        b.add(ring, j < 22 ? blue : red, p.x, p.y + 1.179, p.z, 1, 1, 1, yaw, pitch);
      if (j % 11 === 0) b.ball(blue, p.x + 0.594 * Math.cos(yaw), p.y + 0.033, p.z - 0.594 * Math.sin(yaw), 0.131);
    }
  }
  const details = b.finish(),
    other = rocket(k, "#fe6633");
  scene.add(details, other);
  return (on: boolean, time: number) => {
    const minutes = Date.now() / 60000 - 420;
    hands[0].rotation.z = -tau * ((minutes / 720) % 1);
    hands[1].rotation.z = -tau * ((minutes / 60) % 1);
    shell.visible = !on;
    night.visible = details.visible = other.visible = on;
    if (!on) return;
    const t = ((time * 8) / omega.getLength()) % 1;
    other.position.copy(omega.getPointAt(t));
    other.lookAt(omega.getPointAt((t + 0.007) % 1));
    other.rotateY(Math.PI);
  };
}
