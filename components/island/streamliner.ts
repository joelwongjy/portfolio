import * as T from "three";

import { Scenery } from "./scenery";
import { Batch, ink, metal, Palette, texture } from "./shapes";

// One continuous skin per car. Each section describes longitudinal position,
// half beam, skirt, waist and crown. The waist stays level as the skirt sweeps
// upward into the observation nose.
const endSections = [
  [-4.26, 0.012, 0.902, 0.924, 0.949],
  [-4.196, 0.31, 0.804, 0.941, 1.098],
  [-4.04, 0.568, 0.696, 0.952, 1.31],
  [-3.811, 0.761, 0.598, 0.973, 1.553],
  [-3.568, 0.878, 0.513, 0.99, 1.718],
  [-3.246, 0.962, 0.394, 1.009, 1.872],
  [-2.952, 0.992, 0.174, 1.033, 1.976],
  [-2.73, 1.015, 0.048, 1.049, 2.013],
  [-2.535, 1.022, -0.234, 1.067, 2.035],
  [-2.237, 1.034, -0.403, 1.073, 2.051],
  [-1.908, 1.039, -0.43, 1.073, 2.054],
  [-1.561, 1.041, -0.43, 1.073, 2.056],
  [2.49, 1.041, -0.43, 1.073, 2.056],
];

function enamel(end: boolean) {
  return texture(1536, 640, (c) => {
    c.fillStyle = "#d32320";
    c.fillRect(0, 0, 1536, 640);
    const band = (y: number, h: number, col: string) => {
      c.fillStyle = col;
      c.fillRect(0, y, 1536, h);
    };
    const polygon = (col: string, ...p: number[]) => {
      c.beginPath();
      c.fillStyle = col;
      for (let j = 0; j < p.length; j += 2) c.lineTo(p[j], p[j + 1]);
      c.closePath();
      c.fill();
    };
    band(0, 60, "#f4402e");
    band(60, 7, "#a71923");
    band(238, 13, "#871424");
    band(253, 34, "#192538");
    band(287, 122, "#e5e6de");
    band(406, 8, "#a4afaf");
    band(414, 88, "#c9241c");
    band(497, 94, "#fff8e7");
    band(591, 13, "#b51d23");
    band(604, 36, "#202633");
    for (let j = 0; j < 8; j++) band(293 + j * 15, 2, "#adbcbc");
    const glass = c.createLinearGradient(0, 55, 0, 224);
    glass.addColorStop(0, "#12203a");
    glass.addColorStop(0.41, "#294664");
    glass.addColorStop(0.68, "#486287");
    glass.addColorStop(0.72, "#294365");
    glass.addColorStop(1, "#161c32");
    if (end) {
      polygon("#e4e4dd", 0, 545, 230, 545, 404, 640, 0, 640);
      polygon("#f5efe6", 0, 278, 348, 277, 441, 445, 429, 587, 0, 587);
      polygon("#fffbef", 0, 156, 458, 0, 568, 0, 416, 247, 0, 247);
      polygon("#141a2c", 0, 0, 454, 0, 347, 248, 0, 248);
      c.fillStyle = glass;
      c.beginPath();
      c.moveTo(0, 12);
      c.lineTo(425, 12);
      c.lineTo(333, 228);
      c.lineTo(0, 228);
      c.fill();
      polygon("#ffffff44", 96, 29, 143, 29, 63, 186, 43, 189);
      c.fillStyle = "#bd171a";
      c.beginPath();
      c.moveTo(0, 245);
      c.lineTo(340, 245);
      c.bezierCurveTo(418, 246, 388, 415, 495, 415);
      c.lineTo(515, 495);
      c.lineTo(435, 495);
      c.bezierCurveTo(331, 495, 359, 287, 259, 287);
      c.lineTo(0, 287);
      c.fill();
      c.fillStyle = "#fefbed";
      c.beginPath();
      c.moveTo(0, 292);
      c.lineTo(262, 292);
      c.bezierCurveTo(337, 292, 330, 497, 425, 497);
      c.lineTo(425, 591);
      c.lineTo(0, 591);
      c.fill();
    }
    // Keep the intake on the same curved surface as the window band.
    // A separate flat grille intersects the windscreen at its edges.
    if (end) {
      for (let j = 0; j < 9; j++) {
        const x = 566 - j * 6.3;
        const y = 88 + j * 14;
        c.fillStyle = "#741d26";
        c.fillRect(x, y, 67, 6);
        c.fillStyle = "#f56748";
        c.fillRect(x, y + 6, 67, 2);
      }
    }
    const left = end ? 673 : 56,
      right = 1481,
      step = (right - left) / 6;
    for (let j = 0; j < 6; j++) {
      const x = left + j * step,
        sl = j === 0 ? 73 : -4,
        sr = j === 5 ? -68 : -4;
      polygon("#192338", x, 69, x + step - 2, 69, x + step + sr, 232, x + sl, 232);
      c.fillStyle = glass;
      c.beginPath();
      c.moveTo(x + 9, 76);
      c.lineTo(x + step - 9, 76);
      c.lineTo(x + step + sr - 8, 224);
      c.lineTo(x + sl + 8, 224);
      c.fill();
      c.fillStyle = "#b3dbea39";
      c.save();
      c.clip();
      c.fillRect(x + step * 0.49, 86, 4, 106);
      polygon("#a3c9ee29", x + step * 0.369, 70, x + step * 0.714, 70, x + step * 0.176, 221, x - step * 0.17, 221);
      c.fillStyle = "#92aebd";
      c.fillRect(x, 201, step, 2);
      c.fillStyle = "#0b1525";
      c.fillRect(x + step * 0.423, 196, step * 0.23, 8);
      c.restore();
      if (j === 1 || j === 4) {
        c.fillStyle = "#131f3459";
        c.fillRect(x, 62, 3, 424);
      }
    }
    c.fillStyle = "#861622";
    c.fillRect(left + 116, 434, right - left - 246, 16);
    c.fillStyle = "#fff0cf";
    c.fillRect(left + 116, 439, right - left - 246, 4);
    for (const x of end ? [right + 13] : [left - 31, right + 13])
      for (let j = 0; j < 12; j++) {
        c.fillStyle = "#89161f";
        c.fillRect(x, 84 + j * 12, 22, 5);
      }
  });
}

function body(end: boolean, paint: T.Material, leaf = 0, windows = false) {
  const sections = end
    ? endSections
    : [-2.49, -1.95, -1.35, -0.75, 0.75, 1.35, 1.95, 2.49].map((z) => [z, 1.041, -0.43, 1.073, 2.056]);
  const verts: number[] = [],
    uv: number[] = [],
    idx: number[] = [];
  const profile = [
    [0, 640],
    [0.831, 640],
    [0.927, 590],
    [0.964, 501],
    [0.989, 418],
    [1, 286],
    [1, 253],
    [0.998, 241],
    [0.992, 222],
    [0.961, 162],
    [0.897, 93],
    [0.831, 65],
    [0.712, 36],
    [0.49, 13],
    [0.21, 2],
    [0, 0],
  ];
  const rows = profile.length;
  for (const side of [-1, 1]) {
    for (let j = 0; j < sections.length; j++) {
      const [z, w, floor, waist, roof] = sections[j];
      for (let r = 0; r < rows; r++) {
        const [scale, y] = profile[r],
          q = 1 - y / 253;
        const a = verts.length / 3;
        const h =
          y > 253 ? waist + ((floor - waist) * (y - 253)) / 387 : waist + (roof - waist) * (1 - Math.pow(1 - q, 1.42));
        verts.push(side * scale * w, h, z);
        uv.push((z - sections[0][0]) / (2.49 - sections[0][0]), 1 - y / 640);
        if (r && j) {
          const segment = !end && r > 3 && r <= 11 && [2, 3, 5, 6].includes(j) ? side * j : 0;
          // The glazing and moving leaves stay live when the bodywork is swapped.
          if (leaf !== segment || (!leaf && windows !== (r >= 7 && (r <= 12 || (end && z <= -2.535))))) continue;
          const base = a - rows - 1;
          if (side > 0) idx.push(base, base + 1, a, base, a, a - 1);
          else idx.push(base, a, base + 1, base, a - 1, a);
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return new T.Mesh(g, paint);
}

// Sliding leaves follow the same section curves and UVs as the shell. The
// central and end benches face the windows on both sides of the cabin.
function coachInterior(k: Palette, b: Batch) {
  const pearl = "#d6dfea",
    slate = "#516379",
    edge = "#7e8fa3";
  const light = new T.MeshBasicMaterial({ color: "#7ebfff" });
  // Lightbox set into the tapered casting over the end bench.
  const badge = new T.MeshBasicMaterial({
    map: texture(960, 360, (c) => {
      for (const [inset, paint] of [
        [0, "#8693aa"],
        [18, "#455368"],
        [39, "#17345d"],
        [56, "#97e6ff"],
        [62, "#223d74"],
      ] as const) {
        c.fillStyle = paint;
        c.beginPath();
        c.moveTo(200 + inset, inset);
        c.lineTo(760 - inset, inset);
        c.lineTo(960 - inset * 1.8, 360 - inset);
        c.lineTo(inset * 1.8, 360 - inset);
        c.fill();
      }
      c.strokeStyle = c.fillStyle = "#abeaff";
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(337, 110);
      c.bezierCurveTo(520, 97, 580, 109, 649, 159);
      c.lineTo(329, 159);
      c.moveTo(414, 108);
      c.lineTo(455, 158);
      c.moveTo(462, 110);
      c.lineTo(506, 158);
      c.moveTo(376, 180);
      c.lineTo(601, 180);
      c.stroke();
      c.font = "400 69px Audiowide, sans-serif";
      c.textAlign = "center";
      c.fillText("MONORAIL", 480, 267, 494);
    }),
    alphaTest: 0.5,
  });
  const cast = new T.ShapeGeometry(
    new T.Shape(
      [
        [-0.702, 1.946],
        [0.702, 1.946],
        [0.758, 1.671],
        [0.451, 1.402],
        [-0.451, 1.402],
        [-0.758, 1.671],
      ].map(([x, y]) => new T.Vector2(x, y))
    )
  );
  const wash = new T.MeshBasicMaterial({
    map: texture(8, 128, (c) => {
      const g = c.createLinearGradient(0, 0, 0, 128);
      g.addColorStop(0, "#263cff00");
      g.addColorStop(0.51, "#3456ffdc");
      g.addColorStop(1, "#263cff00");
      c.fillStyle = g;
      c.fillRect(0, 0, 8, 128);
    }),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  b.box("#344664", 0, 0.102, 0, 2.018, 0.104, 6.317);
  b.box(pearl, 0, 1.992, 0, 1.571, 0.074, 6.324);
  b.box(slate, 0, 1.946, 0, 0.091, 0.013, 6.312);
  b.round(pearl, 0, 0.471, 0, 0.827, 0.129, 3.491, 0.059);
  b.round(edge, 0, 0.342, 0, 0.571, 0.168, 3.117, 0.046);
  b.round(pearl, 0, 0.737, 0, 0.113, 0.42, 3.363, 0.051);
  b.round(k.chrome, 0, 0.955, 0, 0.127, 0.037, 3.367, 0.018);
  for (const side of [-1, 1]) {
    const s = side;
    const facing = s > 0 ? Math.PI : 0;
    b.add(k.plane, wash, s * 0.289, 0.349, 0, 3.09, 0.164, 1, (s * Math.PI) / 2);
    b.box(light, s * 0.29, 0.354, 0, 0.009, 0.012, 2.988);
    b.box("#b1bed1", 0, 1.029, s * 3.104, 1.995, 1.881, 0.092);
    b.add(cast, "#344158", 0, 0, s * 3.053, 1, 1, 1, facing);
    b.round(k.chrome, 0, 1.053, s * 2.969, 1.869, 0.037, 0.087, 0.017);
    b.add(k.plane, badge, 0, 1.236, s * 3.049, 0.935, 0.35, 1, facing);
    b.round(pearl, 0, 0.481, s * 2.816, 1.977, 0.14, 0.448, 0.068);
    b.box(pearl, 0, 0.849, s * 2.994, 1.979, 0.407, 0.118);
    b.add(k.plane, wash, 0, 0.61, s * 2.927, 1.865, 0.162, 1, facing);
    for (let j = -2; j <= 2; j++) b.box(light, j * 0.349, 0.609, s * 2.931, 0.29, 0.028, 0.017);
    b.box(ink, 0, 0.309, s * 2.881, 1.735, 0.226, 0.239);
    for (let j = 0; j < 5; j++) b.box(slate, 0, 0.226 + j * 0.033, s * 2.751, 1.671, 0.011, 0.035);
    b.box(pearl, s * 0.955, 0.584, 0, 0.087, 0.882, 1.819);
    b.box(slate, s * 0.938, 1.034, 0, 0.104, 0.077, 1.843);
    b.box(pearl, s * 0.834, 1.878, 0, 0.225, 0.191, 6.311, 0, 0, s * 0.328);
    for (const n of [-1, 1]) {
      b.box(pearl, s * 0.956, 0.584, n * 2.827, 0.081, 0.882, 0.64);
      b.box(pearl, s * 0.923, 1.469, n * 2.868, 0.11, 0.947, 0.363, 0, 0, s * 0.143);
      b.box(slate, s * 0.718, 1.878, n * 2.206, 0.048, 0.053, 0.831);
      for (let i = 0; i < 8; i++) b.box(ink, s * 0.72, 1.868, n * (1.92 + i * 0.081), 0.057, 0.062, 0.018);
      for (const pos of [0.943, 2.482]) {
        b.box(pearl, s * 0.933, 1.452, n * pos, 0.076, 0.887, 0.081, 0, 0, s * 0.152);
        b.box(pearl, s * 0.968, 0.591, n * pos, 0.076, 0.901, 0.081);
      }
      b.box(slate, s * 0.724, 0.159, n * 1.369, 0.033, 0.007, 2.713);
      b.round(pearl, s * 0.288, 1.923, n * 1.463, 0.387, 0.062, 0.227, 0.028);
      b.box(light, s * 0.288, 1.889, n * 1.463, 0.27, 0.013, 0.1);
    }
    b.box(metal, s * 0.966, 1.14, 0, 0.035, 0.025, 1.812);
    b.box(ink, s * 0.94, 1.142, 0, 0.053, 0.036, 0.294);
  }
}

export function markSeven(k: Palette, scenery: Scenery) {
  const finish = (end: boolean) =>
    new T.MeshPhongMaterial({ map: enamel(end), shininess: 53, specular: "#333945", emissive: "#131214" });
  const paint = finish(false),
    cabPaint = finish(true);
  const nose = body(true, cabPaint),
    coach = body(false, paint);
  const windscreen = body(true, cabPaint, 0, true),
    glazing = body(false, paint, 0, true);
  const sliding: { side: number; dir: number; group: T.Group }[] = [];
  const leaves = [-6, -5, -3, -2, 2, 3, 5, 6].map((n) => ({ n, mesh: body(false, paint, n) }));
  const inside = new Batch(k, false);
  coachInterior(k, inside);
  inside.finish();
  const cars = Array.from({ length: 5 }, (_, i) => {
    const b = new Batch(k, false);
    const end = i === 0 || i === 4;
    const fallback = new T.Group();
    const shell = (end ? nose : coach).clone();
    shell.castShadow = shell.receiveShadow = true;
    shell.scale.z = 1.27;
    fallback.add(shell);
    const windows = (end ? windscreen : glazing).clone();
    windows.scale.z = 1.27;
    const bodywork = scenery.site("rollingstock", end ? "ExpressCab" : "ExpressCoach", fallback);
    bodywork.add(windows);
    if (i === 4) bodywork.rotation.y = Math.PI;
    b.group.add(bodywork);
    if (i > 0 && i < 4) {
      const cabin = inside.group.clone();
      cabin.name = "seats";
      b.group.add(cabin);
      for (const { n, mesh } of leaves) {
        const side = Math.sign(n),
          dir = Math.abs(n) % 2 ? -Math.sign(Math.abs(n) - 4) : Math.sign(Math.abs(n) - 4);
        const door = new Batch(k, false),
          panel = mesh.clone(),
          z = Math.sign(Math.abs(n) - 4) * 1.7145 + dir * 0.381;
        panel.scale.z = 1.27;
        door.group.add(panel);
        door.box("#b0becc", side * 0.983, 0.589, z, 0.039, 0.902, 0.747);
        door.box(ink, side * 0.98, 1.039, z, 0.047, 0.046, 0.75);
        door.box(ink, side * 0.951, 1.451, z - dir * 0.353, 0.042, 0.834, 0.039, 0, 0, side * 0.149);
        door.box(metal, side * 0.98, 0.594, z - dir * 0.353, 0.043, 0.897, 0.029);
        b.group.add(door.finish());
        sliding.push({ side, dir, group: door.group });
      }
    }
    for (let j = 0; j < 4; j++) b.box("#942026", 0, 2.066, j * 0.236 - 0.224, 0.73, 0.047, 0.127);
    for (const s of [-1, 1]) {
      b.beam("#bd2c23", [s * 0.521, 2.069, -1.783], [s * 0.521, 2.069, 1.783], 0.053);
      for (let j = -1; j <= 1; j++) b.box("#862129", s * 0.521, 2.028, j * 1.702, 0.051, 0.136, 0.071);
    }
    if (!i) {
      for (const s of [-1, 1]) {
        b.box("#435564", s * 0.869, 0.797, -1.26, 0.253, 0.664, 2.306);
        b.box(metal, s * 0.848, 1.115, -1.26, 0.234, 0.039, 2.251);
        b.ball("#fff8cb", s * 0.498, 0.877, -5.15, 0.149, 0.069, 0.09);
      }
      b.round("#283952", 0, 0.224, -1.327, 1.886, 0.119, 4.968, 0.049);
      b.round("#1c3048", 0.071, 0.628, -1.358, 0.572, 0.178, 0.641, 0.079);
      b.round("#1c3048", 0.071, 1.02, -1.038, 0.535, 0.771, 0.137, 0.068);
      b.round("#1c3048", 0.071, 1.426, -1.038, 0.364, 0.202, 0.133, 0.065);
      for (let j = 0; j < 5; j++) b.round(ink, 0.071, 0.345 + j * 0.039, -1.374, 0.413, 0.032, 0.392, 0.015);
      b.round("#354455", 0, 1.965, -1.01, 1.527, 0.121, 3.792, 0.054);
      b.round("#a3b3c7", 0, 1.934, -1.809, 1.184, 0.058, 1.921, 0.026);
      b.round("#233444", 0, 1.897, -1.947, 0.396, 0.031, 0.677, 0.015);
      for (let j = 0; j < 13; j++) b.box("#516676", 0, 1.878, -2.194 + j * 0.044, 0.316, 0.008, 0.02);
      for (const s of [-1, 1]) {
        b.round("#7990a5", s * 0.373, 1.879, -2.269, 0.219, 0.075, 0.462, 0.035);
        b.round("#d9f3ff", s * 0.373, 1.832, -2.269, 0.136, 0.027, 0.312, 0.013);
        b.box("#627789", s * 0.385, 0.296, -1.926, 0.023, 0.009, 0.668);
      }
      const strip = new T.MeshBasicMaterial({ color: "#759dff" });
      for (let j = 0; j < 24; j++) {
        const a = ((j + 0.5) * Math.PI) / 24,
          xx = Math.cos(a),
          zz = Math.sin(a);
        b.box("#b9c9e3", xx * 0.877, 0.869, -3.16 - zz * 0.911, 0.126, 0.309, 0.141, a);
        b.box(strip, xx * 0.819, 0.718, -3.16 - zz * 0.854, 0.043, 0.052, 0.122, a);
        b.box("#4b5d80", xx * 0.746, 0.611, -3.16 - zz * 0.782, 0.347, 0.141, 0.133, a);
        b.box("#bdcde2", xx * 0.87, 1.022, -3.16 - zz * 0.963, 0.184, 0.064, 0.144, a);
      }
      b.round("#445471", -0.741, 0.61, -1.834, 0.364, 0.143, 2.826, 0.065);
      b.box(strip, -0.73, 0.733, -1.842, 0.057, 0.045, 2.823);
      b.box("#c2d3e7", -0.836, 0.892, -1.84, 0.204, 0.281, 2.83);
      b.box("#bdcde2", 0.836, 0.892, -2.619, 0.204, 0.281, 1.461);
      b.round("#aebed1", 0, 0.86, -4.441, 1.354, 0.323, 0.951, 0.149);
      b.round("#203349", 0, 0.917, -4.817, 1.229, 0.099, 0.351, 0.043);
      for (const s of [-1, 1]) {
        for (let j = 0; j < 9; j++) {
          const at = (n: number) => [
            s * 0.916 * Math.cos((n * Math.PI) / 18),
            1.034 - (0.092 * n) / 9,
            -4.012 - 1.297 * Math.sin((n * Math.PI) / 18),
          ];
          b.beam("#14202e", at(j), at(j + 1), 0.053);
        }
        b.beam("#455666", [s * 0.918, 1.014, -4.134], [s * 0.966, 1.066, -1.381], 0.102);
        b.beam(ink, [s * 0.723, 1.914, -2.758], [s * 0.958, 1.053, -1.672], 0.085);
        b.round("#303e4d", s * 0.73, 1.829, -0.986, 0.157, 0.224, 2.713, 0.073);
        b.round(ink, s * 0.882, 1.416, 0.054, 0.153, 0.921, 0.121, 0.042);
        b.round("#34738a", s * 0.534, 0.919, 0.847, 0.604, 0.732, 0.275, 0.108);
        b.round("#548c94", s * 0.534, 1.361, 0.868, 0.418, 0.278, 0.213, 0.083);
      }
      b.round("#425563", 0, 1.048, 1.524, 1.936, 1.989, 0.154, 0.059);
      b.round("#122234", 0, 1.328, 1.427, 0.847, 0.672, 0.065, 0.031);
    }
    return b.finish();
  });
  return {
    cars,
    doors(side: number, amount: number) {
      for (const leaf of sliding) {
        const progress = side === leaf.side ? amount * amount * (3 - 2 * amount) : 0;
        leaf.group.position.set(side * 0.113 * Math.min(1, progress * 8), 0, leaf.dir * 0.718 * progress);
      }
    },
  };
}
