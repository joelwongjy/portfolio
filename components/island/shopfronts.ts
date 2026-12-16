import * as T from "three";

import { postcard, cinemaPrint } from "./prints";
import { Batch, ink, ivory, wood } from "./shapes";

const red = "#e54526",
  teal = "#126960",
  gold = "#ffba39",
  half = Math.PI / 2;
function flowers(b: Batch, x: number, y: number, z: number) {
  b.box("#ba5931", x, y, z, 2.648, 0.321, 0.477);
  b.box("#f29959", x, y + 0.132, z, 2.738, 0.133, 0.51);
  b.box("#683429", x, y + 0.199, z, 2.584, 0.028, 0.411);
  for (let i = 0; i < 12; i++) {
    const f = x + (i - 5.5) * 0.216,
      h = y + 0.314 + 0.092 * Math.cos(i * 4.6);
    b.add(b.kit.rock, i % 2 ? "#5fa42b" : "#18694c", f, h, z, 0.416, 0.383, 0.412, i);
    b.ball([gold, "#ff7464", ivory][i % 3], f, h + 0.164, z + 0.118, 0.188);
  }
}

export function shopfront(b: Batch, label: string) {
  const k = b.kit;
  for (const a of [-1, 1]) {
    b.box(wood, a * 1.233, 2.79, 3.217, 0.104, 0.493, 0.209);
    b.box(ink, a * 1.233, 3.108, 3.362, 0.343, 0.071, 0.369);
    b.ball("#ffdc72", a * 1.233, 2.901, 3.358, 0.223, 0.383, 0.225);
    b.box(ink, a * 1.233, 2.701, 3.357, 0.231, 0.049, 0.222);
    b.beam(wood, [a * 4.69, 2.84, 4.579], [a * 3.906, 3.884, 4.579], 0.123);
    flowers(b, a * 2.991, 1.378, 3.437);
    b.box(wood, a * 4.787, 3.777, 3.278, 0.171, 0.223, 0.552);
  }
  for (let j = -8; j <= 8; j++) {
    b.beam(
      ink,
      [j * 0.497, 3.351 + 0.004 * j * j, 4.798],
      [(j + 1) * 0.497, 3.351 + 0.004 * (j + 1) ** 2, 4.798],
      0.022
    );
    b.ball(j % 2 ? ivory : "#ffe07d", j * 0.497, 3.253 + 0.004 * j * j, 4.798, 0.116, 0.153, 0.116);
  }
  b.box(ink, 0, 0.58, 3.81, 1.877, 0.025, 0.765);
  for (let j = -7; j <= 7; j++) b.box("#936448", j * 0.119, 0.598, 3.81, 0.068, 0.011, 0.696);
  b.box(wood, 0, 2.466, 3.366, 0.924, 0.399, 0.041);
  b.sign(label === "STATION" ? "RAIL" : "TICKETS", 0, 2.466, 3.391, 0.88, 0.347, teal);
  for (const a of [-1, 1]) b.beam(ink, [0, 2.979, 3.373], [0.361 * a, 2.605, 3.373], 0.016);
  if (label === "BOX OFFICE") {
    for (const a of [-1, 1]) b.add(k.plane, postcard(a > 0 ? 1 : 3), a * 2.322, 2.302, 3.242, 0.693, 0.923, 1, 0);
    b.box(wood, -2.831, 1.914, 3.543, 2.598, 0.156, 0.689);
    b.box("#0e3b42", -3.459, 2.276, 3.532, 0.789, 0.661, 0.257);
    b.box("#83deb6", -3.459, 2.346, 3.667, 0.651, 0.261, 0.026);
    for (let i = 0; i < 4; i++) b.box(ivory, -3.721 + i * 0.166, 2.094, 3.667, 0.108, 0.081, 0.031);
  }
}

export function marquee(b: Batch, cy: number) {
  const k = b.kit;
  const art = cinemaPrint();
  b.add(k.plane, art, 114.544, cy + 5.115, 9, 15.88, 7.529, 1, -half);
  const lamp = new T.MeshBasicMaterial({ color: "#ffefaf" });
  for (const a of [-1, 1]) {
    b.box("#174839", 114.501, cy + 5.113 + a * 3.941, 9, 0.289, 0.427, 16.578);
    b.box("#174839", 114.501, cy + 5.113, 9 + a * 8.101, 0.292, 7.722, 0.409);
    b.box("#cb973e", 114.343, cy + 5.113 + a * 4.13, 9, 0.058, 0.064, 16.655);
    b.box("#cb973e", 114.343, cy + 5.113, 9 + a * 8.291, 0.058, 8.269, 0.065);
    for (let j = -16; j <= 16; j++) b.ball(lamp, 114.307, cy + 5.113 + a * 3.948, 9 + j * 0.489, 0.164);
    for (let j = -7; j <= 7; j++) b.ball(lamp, 114.307, cy + 5.113 + j * 0.476, 9 + a * 8.101, 0.164);
  }
}
