import * as T from "three";

import { cabinMaterials } from "./interior";
import { pose, stations } from "./rail";
import { Batch, ink, ivory, metal, Palette, texture } from "./shapes";
import { sideAt } from "./walk";

const half = Math.PI / 2;
const colours = ["#107a73", "#306199", "#a44a32", "#227e94", "#477844", "#915482", "#bd672d", "#176287"];

function vending(b: Batch, s: number, z: number, tint: string, lit: T.Material) {
  const k = b.kit,
    x = s * 4.66;
  b.shadow(x, 0.226, z, 1.51, 2.19);
  b.box(ink, x, 0.344, z, 0.657, 0.221, 1.037);
  b.round(tint, x, 1.267, z, 0.761, 1.812, 1.199, 0.049);
  b.box("#edf3e8", s * 4.277, 1.256, z, 0.036, 1.708, 1.112);
  b.box("#326378", s * 4.253, 1.631, z, 0.034, 0.865, 1.018);
  const labels = ["#e94b30", "#428f76", "#ffbe2c", "#1f678f", "#91c940", "#b4594e", "#f09232", "#3da2bf"];
  for (let j = 0; j < 3; j++) {
    const y = 1.299 + 0.272 * j;
    b.box(lit, s * 4.212, y, z, 0.077, 0.043, 1.007);
    for (let a = 0; a < 8; a++) {
      const f = z + (a - 3.5) * 0.122,
        paint = labels[(a + 3 * j) % 8];
      b.add(k.pole, paint, s * 4.191, y + 0.122, f, 0.077, 0.143, 0.077);
      b.add(k.pole, ivory, s * 4.191, y + 0.131, f, 0.08, 0.033, 0.08);
      b.add(k.pole, metal, s * 4.191, y + 0.201, f, 0.056, 0.019, 0.056);
      b.box(j === 0 ? "#f05d34" : "#2986c3", s * 4.169, y, f, 0.017, 0.027, 0.07);
    }
  }
  b.box(ink, s * 4.236, 0.99, z + 0.324, 0.058, 0.319, 0.272);
  b.box("#b7f379", s * 4.201, 1.047, z + 0.324, 0.024, 0.092, 0.153);
  b.box("#4e6570", s * 4.229, 0.633, z, 0.064, 0.242, 0.797);
  b.box(ink, s * 4.184, 0.656, z, 0.031, 0.134, 0.683);
  b.box(tint, s * 4.223, 1.011, z - 0.158, 0.053, 0.227, 0.559);
  b.box(ivory, s * 4.191, 1.01, z - 0.158, 0.014, 0.039, 0.457);
  b.add(k.pole, "#729195", x, 0.647, z + 0.977, 0.509, 0.839, 0.509);
  b.add(k.pole, ivory, x, 1.09, z + 0.977, 0.549, 0.106, 0.549);
  b.add(k.pole, ink, x, 1.147, z + 0.977, 0.304, 0.022, 0.304);
}

function clock(b: Batch, x: number, z: number) {
  b.box(ink, x, 3.112, z, 0.056, 0.423, 0.083);
  b.cylinder(ink, x, 2.738, z, 0.643, 0.113, half);
  const faces = [-1, 1].map((s) => {
    b.cylinder(ivory, x, 2.738, z + s * 0.056, 0.583, 0.028, half);
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6;
      b.box(ink, x + 0.248 * Math.sin(a), 2.738 + 0.248 * Math.cos(a), z + s * 0.071, 0.017, 0.048, 0.007, 0, 0, -a);
    }
    const hand = (len: number, width: number) => {
      const h = new Batch(b.kit, false);
      h.box(ink, 0, len * 0.5, 0, width, len, 0.01);
      h.group.position.set(x, 2.738, z + s * 0.084);
      b.group.add(h.finish());
      return h.group;
    };
    b.ball("#dd4a26", x, 2.738, z + s * 0.095, 0.043);
    return { s, hour: hand(0.15, 0.026), minute: hand(0.217, 0.017) };
  });
  return (tokyoMinutes: number) => {
    for (const { s, hour, minute } of faces) {
      hour.rotation.z = (-s * Math.PI * tokyoMinutes) / 360;
      minute.rotation.z = (-s * Math.PI * tokyoMinutes) / 30;
    }
  };
}

export function platform(k: Palette, i: number, m: ReturnType<typeof cabinMaterials>) {
  const b = new Batch(k),
    s = sideAt(i),
    st = stations[i],
    tint = colours[i];
  const accent = ["#e06332", "#e9b245", "#64b099", "#edab49"][i % 4];
  const yaw = -s * half;
  b.box("#d6c7ab", s * 3.584, -0.107, 0, 4.271, 0.646, 50);
  for (let j = 0; j < 100; j++) b.box("#a69a88", s * 3.801, 0.218, j * 0.5 - 24.75, 3.63, 0.003, 0.01);
  for (let j = 0; j < 7; j++) b.box("#a69a88", s * (2.46 + j * 0.5), 0.218, 0, 0.01, 0.003, 50);
  for (let j = 0; j < 5; j++) b.box("#df9421", s * (1.776 + j * 0.058), 0.248, 0, 0.021, 0.027, 50);
  b.box("#ffe468", s * 1.897, 0.224, 0, 0.304, 0.034, 50);
  b.box(ivory, s * 1.515, 0.224, 0, 0.131, 0.028, 50);
  b.box(tint, s * 4.1, 3.76, 0, 5.357, 0.307, 50);
  b.box("#fff4d9", s * 4.075, 3.548, 0, 5.36, 0.146, 50);
  b.box(tint, s * 5.544, 0.822, 0, 0.146, 1.199, 50);
  b.box("#f3eacc", s * 5.45, 0.874, 0, 0.053, 0.873, 50);
  b.box(ink, s * 5.544, 1.438, 0, 0.19, 0.112, 50);
  for (const x of [1.627, 2.551, 2.64, 4.233, 4.346]) b.box("#719297", s * x, 3.332, 0, 0.048, 0.064, 50);
  for (let j = -24; j <= 24; j += 3) {
    b.box(tint, s * 3.58, 3.404, j, 4.429, 0.197, 0.134);
    b.box("#c1d5ca", s * 5.32, 1.876, j, 0.135, 3.255, 0.152);
    b.box(ivory, s * 5.316, 1.433, j, 0.194, 0.113, 3.02);
    b.box("#6f837b", s * 2.893, 3.322, j, 0.246, 0.104, 2.408);
    b.box(m.light, s * 2.893, 3.253, j, 0.176, 0.062, 2.353);
    b.add(k.plane, m.spill, s * 3.04, 0.222, j, 3.08, 4.8, 1, 0, -half);
    b.add(k.plane, m.spill, s * 2.893, 3.47, j, 2.74, 4.25, 1, 0, half);
    if (j % 6 !== 0) continue;
    b.shadow(s * 4.941, 0.223, j, 1.46, 1.4);
    b.box("#86a3a6", s * 4.941, 1.86, j, 0.235, 3.373, 0.277);
    b.box(tint, s * 4.941, 0.51, j, 0.313, 0.579, 0.358);
    b.box(accent, s * 4.941, 0.849, j, 0.321, 0.109, 0.362);
    b.beam(tint, [s * 3.647, 3.486, j], [s * 4.946, 2.499, j], 0.151);
    if (j % 12 !== 0) b.box("#749094", s * 4.01, -5.372, j, 1.13, 10.656, 1.773);
  }
  const sign = new T.MeshBasicMaterial({
    map: texture(768, 240, (c) => {
      c.fillStyle = "#fff9e3";
      c.fillRect(0, 0, 768, 240);
      c.fillStyle = tint;
      c.fillRect(0, 162, 768, 78);
      c.fillStyle = "#12343d";
      c.font = "bold 70px sans-serif";
      c.textAlign = "center";
      c.fillText(st.local, 384, 91);
      c.font = "700 43px Barlow";
      c.fillText(st.name.toUpperCase(), 384, 145);
      c.fillStyle = "#dc4027";
      c.beginPath();
      c.arc(86, 86, 54, 0, 7);
      c.fill();
      c.fillStyle = "#fff";
      c.font = "700 50px Barlow";
      c.fillText("0" + (i + 1), 86, 103);
      c.font = "700 33px Barlow";
      c.fillText(stations[i + 1]?.name ?? "Terminus", 536, 213);
      c.fillText(stations[i - 1]?.name ?? "Terminus", 168, 213);
    }),
  });
  for (const j of [-18, -6, 6, 18]) {
    b.box(ink, s * 4.913, 2.084, j, 0.197, 1.071, 3.357);
    b.add(k.plane, sign, s * 4.809, 2.08, j, 3.293, 1.014, 1, yaw);
    for (const a of [-1, 1]) b.box(metal, s * 4.964, 2.942, j + a * 1.383, 0.069, 0.733, 0.054);
    b.shadow(s * 4.587, 0.224, j, 1.517, 3.08);
    for (const a of [-1, 0, 1]) {
      const z = j + a * 0.664;
      b.round(accent, s * 4.416, 0.652, z, 0.598, 0.128, 0.626, 0.06);
      b.round(accent, s * 4.647, 0.994, z, 0.128, 0.726, 0.626, 0.061);
      b.box(ink, s * 4.431, 0.43, z, 0.143, 0.431, 0.145);
      b.box("#567176", s * 4.431, 0.266, z, 0.461, 0.072, 0.206);
    }
    for (const a of [-1, 1]) {
      b.beam(metal, [s * 4.164, 0.65, j + a * 1.013], [s * 4.164, 0.883, j + a * 1.013], 0.041);
      b.beam(metal, [s * 4.164, 0.883, j + a * 1.013], [s * 4.687, 0.883, j + a * 1.013], 0.041);
    }
  }
  const clocks = [clock(b, s * 3.283, -6.97), clock(b, s * 3.283, 6.97)];
  for (const n of [-1, 1]) {
    const at = n * (i % 2 ? 14.25 : 9.13);
    vending(b, s, at, tint, m.light);
    b.add(k.plane, m.spill, s * 4.12, 0.223, at, 1.98, 2.93, 1, 0, -half);
    const board = n * (i % 2 ? 9.13 : 14.25);
    b.box(ink, s * 5.224, 1.725, board, 0.11, 1.578, 2.41);
    for (let j = -1; j <= 1; j++) {
      b.add(k.plane, m.posters[(i + j + 4) % 4], s * 5.157, 1.77, board + j * 0.757, 0.714, 0.972, 1, yaw);
    }
    b.add(k.plane, m.strip, s * 5.155, 1.138, board, 2.214, 0.331, 1, yaw);
    for (const dz of [-1, 1]) b.box(metal, s * 5.25, 2.924, board + dz, 0.064, 0.817, 0.061);
    for (const z of [n * 3.328, n * 11.803, n * 20.665]) {
      b.shadow(s * 4.457, 0.224, z, 1.132, 1.763);
      b.box("#b9603c", s * 4.523, 0.467, z, 0.649, 0.477, 1.397);
      b.box("#ed9761", s * 4.523, 0.698, z, 0.703, 0.099, 1.454);
      b.box("#533832", s * 4.523, 0.753, z, 0.647, 0.025, 1.39);
      for (let a = 0; a < 12; a++) {
        const x = s * (4.515 + 0.153 * Math.sin(a * 3.76)),
          f = z + (a - 5.5) * 0.097,
          y = 0.847 + 0.156 * Math.sin(a * 12.938 + i);
        b.add(k.rock, a % 2 ? "#599644" : "#228352", x, y, f, 0.403, 0.543, 0.351, a);
        b.add(
          k.rock,
          [ivory, "#ffc644", "#ff8665", "#bf9cef"][(a + i) % 4],
          x - 0.075 * s,
          y + 0.249,
          f,
          0.183,
          0.155,
          0.193,
          a
        );
      }
    }

    b.box(ink, s * 2.284, 2.853, n * 24.81, 0.45, 1.05, 0.283);
    b.cylinder("#69f296", s * 2.284, 2.62, n * 24.81, 0.324, 0.327, half);
    b.cylinder("#65291d", s * 2.284, 3.034, n * 24.81, 0.324, 0.327, half);
    b.box(ink, s * 1.773, 1.421, n * 20.17, 0.086, 2.433, 0.083);
    b.box("#e68a24", s * 1.773, 2.478, n * 20.17, 0.542, 0.542, 0.081, 0, 0, Math.PI / 4);
    if (i === 0 && n === -1) continue;
    for (let j = 0; j < 3; j++) b.box(metal, s * 3.584, 0.526 + j * 0.441, n * 24.896, 4.023, 0.065, 0.066);
    for (let j = 0; j < 5; j++) b.box(tint, s * (1.595 + j), 0.84, n * 24.896, 0.073, 1.292, 0.08);
  }
  b.box("#ffcd4d", s * 3.49, 2.812, 0, 1.913, 0.474, 0.064);
  // Central exit and the tiled floor leading to it.
  b.box(ink, s * 5.257, 1.538, 0, 0.462, 2.659, 3.72);
  for (const a of [-1, 1]) {
    b.box("#63888b", s * 5.01, 1.374, a * 0.784, 0.095, 2.253, 1.551);
    b.box("#27475a", s * 4.948, 1.674, a * 0.777, 0.051, 1.381, 1.342);
    b.box(ivory, s * 4.914, 1.302, a * 0.777, 0.021, 0.081, 1.342);
    b.box(metal, s * 3.48 + a * 0.743, 3.174, 0, 0.051, 0.432, 0.062);
    b.box(accent, s * 4.917, 1.387, a * 1.636, 0.159, 2.324, 0.133);

    b.sign(
      a * s === 1 ? "出口   EXIT  →" : "←   EXIT   出口",
      s * 3.49,
      2.812,
      a * 0.041,
      1.913,
      0.474,
      "#ffcd4d",
      ink,
      a === 1 ? 0 : Math.PI
    );
  }
  b.box("#ffce4c", s * 3.36, 0.227, 0, 2.887, 0.016, 0.356);
  for (let j = -2; j <= 2; j++) b.box("#dc9322", s * 3.406, 0.246, j * 0.063, 2.781, 0.022, 0.022);
  b.add(k.plane, m.strip, s * 4.971, 2.692, 0, 2.046, 0.327, 1, yaw);
  const g = b.finish(),
    p = pose(st.at);
  g.position.set(p.x, p.y, p.z);
  g.rotation.set(p.pitch, p.yaw, 0, "YXZ");
  return { group: g, clocks };
}
