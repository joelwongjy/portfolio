import * as T from "three";

import { postcard, print } from "./prints";
import { Batch, ink, ivory, metal, wood } from "./shapes";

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

function parcels(b: Batch) {
  for (let j = 0; j < 4; j++) {
    const x = j < 2 ? -1.963 : -2.859,
      y = 0.819 + (j % 2) * 0.504,
      z = 3.928;
    b.box(j % 2 ? "#ebb762" : "#d08949", x, y, z, 0.858, 0.497, 0.681);
    b.box("#ffdfa2", x, y, z, 0.118, 0.508, 0.697);
    b.box(ivory, x + 0.216, y + 0.041, z + 0.349, 0.223, 0.145, 0.009);
    for (let q = 0; q < 3; q++) b.box(ink, x + 0.215, y + 0.009 + q * 0.031, z + 0.358, 0.156, 0.011, 0.006);
  }
  b.cylinder("#92281d", 3.18, 0.728, 4.272, 0.972, 0.319);
  b.cylinder(red, 3.18, 1.452, 4.272, 0.782, 1.388);
  b.cylinder("#b33123", 3.18, 2.157, 4.272, 0.927, 0.137);
  b.ball(red, 3.18, 2.214, 4.272, 0.895, 0.341, 0.895);
  b.box(ink, 3.18, 1.928, 4.655, 0.453, 0.102, 0.081);
  b.box(ivory, 3.18, 1.472, 4.659, 0.444, 0.451, 0.071);
  b.sign("〒", 3.18, 1.714, 4.703, 0.329, 0.24, red);
  for (let j = 0; j < 4; j++) b.box(ink, 3.18, 1.351 + j * 0.067, 4.711, 0.296, 0.019, 0.009);
}

function tools(b: Batch) {
  const k = b.kit;
  b.box("#c28548", -2.984, 2.145, 3.224, 2.488, 1.181, 0.094);
  for (let i = 0; i < 22; i++)
    for (let j = 0; j < 8; j++) b.box("#7c4928", -4.108 + i * 0.109, 1.717 + j * 0.119, 3.276, 0.029, 0.026, 0.014);
  for (let j = 0; j < 5; j++) {
    const x = -3.951 + j * 0.289;
    b.box(metal, x, 2.308, 3.308, 0.081, 0.59 - j * 0.053, 0.042);
    b.cylinder(metal, x, 2.565, 3.327, 0.185, 0.046, half);
    b.cylinder(ink, x, 2.565, 3.356, 0.09, 0.017, half);
    b.box(j % 2 ? teal : red, x, 1.979 + 0.032 * j, 3.342, 0.126, 0.379 - j * 0.027, 0.096);
  }
  b.box(wood, -2.057, 2.122, 3.338, 0.107, 0.942, 0.082);
  b.box(ink, -2.057, 2.533, 3.379, 0.452, 0.179, 0.135);
  b.box(wood, -2.827, 1.311, 3.972, 2.507, 0.149, 0.918);
  const tyre = new T.TorusGeometry(0.379, 0.039, 6, 24);
  for (const i of [-1, 1]) {
    b.box(teal, -2.827 + i * 1.033, 0.941, 3.972, 0.163, 0.739, 0.814);
    const x = 2.749 + i * 0.692;
    b.add(tyre, ink, x, 0.98, 4.206);
    b.cylinder(metal, x, 0.98, 4.206, 0.096, 0.111, half);
    for (let j = 0; j < 6; j++) {
      const dx = Math.sin((j * Math.PI) / 6) * 0.37,
        dy = Math.cos((j * Math.PI) / 6) * 0.37;
      b.beam(metal, [x + dx, 0.98 + dy, 4.206], [x - dx, 0.98 - dy, 4.206], 0.012);
    }
  }
  const crank = [2.674, 0.934, 4.245],
    seat = [2.528, 1.582, 4.245],
    fork = [3.291, 1.523, 4.245],
    rear = [2.057, 0.98, 4.245];
  for (const [a, q] of [
    [crank, seat],
    [seat, rear],
    [rear, crank],
    [seat, fork],
    [fork, crank],
    [fork, [3.441, 0.98, 4.245]],
  ])
    b.beam(ivory, a, q, 0.057);
  b.beam(metal, seat, [2.499, 1.714, 4.245], 0.054);
  b.ball(ink, 2.498, 1.727, 4.245, 0.359, 0.105, 0.152);
  b.cylinder(ink, 2.674, 0.934, 4.281, 0.215, 0.055, half);
  b.beam(metal, fork, [3.231, 1.866, 4.245], 0.044);
  b.beam(metal, [3.231, 1.866, 4.245], [3.419, 1.886, 4.245], 0.043);
  b.box(ink, 3.419, 1.886, 4.245, 0.068, 0.063, 0.468);
  b.round(red, -3.21, 1.634, 3.932, 1.071, 0.496, 0.613, 0.06);
  b.box(ink, -3.21, 1.697, 3.932, 1.08, 0.053, 0.622);
  b.box(ink, -3.21, 1.918, 3.932, 0.392, 0.063, 0.091);
  for (const a of [-1, 1]) b.box(metal, -3.21 + 0.31 * a, 1.674, 4.253, 0.087, 0.14, 0.026);
  for (let i = 0; i < 3; i++) {
    b.add(k.pole, [gold, teal, ivory][i], -2.439 + i * 0.261, 1.561, 3.968, 0.237, 0.356, 0.237);
    b.add(k.pole, metal, -2.439 + i * 0.261, 1.738, 3.968, 0.246, 0.041, 0.246);
  }
  // Shaped longboards in the rack.
  for (let i = 0; i < 3; i++) {
    const x = 2.055 + i * 0.677;
    b.ball([gold, teal, "#ff703d"][i], x, 2.119, 3.497, 0.718, 2.884 - i * 0.134, 0.207);
    b.box(ivory, x, 2.119, 3.6, 0.068, 2.481 - i * 0.117, 0.017);
    b.box(ivory, x, 2.608, 3.612, 0.569, 0.09, 0.023);
  }
  b.box(wood, 2.754, 1.561, 3.723, 2.311, 0.104, 0.122);
}

export function shopfront(b: Batch, label: string) {
  const k = b.kit;
  const workshop = label === "WORKSHOP",
    mail = label === "POST OFFICE";
  for (const a of [-1, 1]) {
    b.box(wood, a * 1.233, 2.79, 3.217, 0.104, 0.493, 0.209);
    b.box(ink, a * 1.233, 3.108, 3.362, 0.343, 0.071, 0.369);
    b.ball("#ffdc72", a * 1.233, 2.901, 3.358, 0.223, 0.383, 0.225);
    b.box(ink, a * 1.233, 2.701, 3.357, 0.231, 0.049, 0.222);
    b.beam(wood, [a * 4.69, 2.84, 4.579], [a * 3.906, 3.884, 4.579], 0.123);
    if (!workshop) flowers(b, a * 2.991, 1.378, 3.437);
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
  b.sign(mail ? "郵便局" : workshop ? "OPEN" : "TICKETS", 0, 2.466, 3.391, 0.88, 0.347, mail ? red : teal);
  for (const a of [-1, 1]) b.beam(ink, [0, 2.979, 3.373], [0.361 * a, 2.605, 3.373], 0.016);
  if (mail) parcels(b);
  if (workshop) tools(b);
  if (!workshop && !mail) {
    for (const a of [-1, 1]) b.add(k.plane, postcard(a > 0 ? 1 : 3), a * 2.322, 2.302, 3.242, 0.693, 0.923, 1, 0);
    b.box(wood, -2.831, 1.914, 3.543, 2.598, 0.156, 0.689);
    b.box("#0e3b42", -3.459, 2.276, 3.532, 0.789, 0.661, 0.257);
    b.box("#83deb6", -3.459, 2.346, 3.667, 0.651, 0.261, 0.026);
    for (let i = 0; i < 4; i++) b.box(ivory, -3.721 + i * 0.166, 2.094, 3.667, 0.108, 0.081, 0.031);
  }
}

export function marquee(b: Batch, cy: number) {
  const k = b.kit;
  const art = print(1152, 500, (c) => {
    c.fillStyle = "#183646";
    c.fillRect(0, 0, 1152, 500);
    const g = c.createLinearGradient(0, 0, 0, 436);
    g.addColorStop(0, "#343666");
    g.addColorStop(0.52, "#e36455");
    g.addColorStop(1, "#ffce78");
    c.fillStyle = g;
    c.fillRect(14, 14, 1124, 457);
    c.fillStyle = "#ffd47e";
    c.beginPath();
    c.arc(917, 282, 160, 0, 7);
    c.fill();
    for (let j = 0; j < 44; j++) {
      c.fillStyle = ivory;
      c.fillRect(21 + ((j * 313) % 1100), 19 + ((j * 47) % 126), 4, 4);
    }
    c.fillStyle = "#193d55";
    c.beginPath();
    c.moveTo(14, 439);
    for (let j = 0; j <= 1124; j += 4)
      c.lineTo(14 + j, 368 + 26 * Math.sin(j * 0.011) - 157 * Math.exp(-(((j - 881) / 99) ** 2)));
    c.lineTo(1138, 489);
    c.lineTo(14, 489);
    c.fill();
    c.fillStyle = ivory;
    c.font = "700 47px Outfit";
    c.fillText("NOW SHOWING", 75, 112);
    c.font = "700 122px Outfit";
    c.fillText("NUS & beyond", 68, 244, 677);
    c.fillStyle = "#ffde8c";
    c.font = "700 41px Outfit";
    c.fillText("JOEL WONG   /   5,100+ ON YOUTUBE", 76, 308, 702);
    for (let j = 0; j < 19; j++) {
      c.fillStyle = j % 3 ? "#57a6b3" : "#fabb69";
      c.fillRect(59 + ((j * 203) % 1036), 399 + ((j * 29) % 75), 16 + ((j * 28) % 90), 4);
    }
    // Light from the headland.
    c.fillStyle = "#ffefab91";
    c.beginPath();
    c.moveTo(1002, 216);
    c.lineTo(754, 132);
    c.lineTo(713, 211);
    c.fill();
    for (let j = 0; j < 5; j++) {
      c.fillStyle = j % 2 ? ivory : red;
      c.fillRect(977 - j * 3, 232 + j * 27, 43 + j * 6, 28);
    }
    c.fillStyle = ink;
    c.fillRect(964, 225, 69, 9);
    c.fillRect(970, 192, 58, 9);
    c.fillStyle = ivory;
    c.fillRect(979, 199, 39, 26);
  });
  b.add(k.plane, art, 114.544, cy + 5.115, 9, 15.88, 7.529, 1, -half);
  const lamp = new T.MeshBasicMaterial({ color: "#ffefaf" });
  for (const a of [-1, 1]) {
    b.box(red, 114.501, cy + 5.113 + a * 3.941, 9, 0.289, 0.427, 16.578);
    b.box(red, 114.501, cy + 5.113, 9 + a * 8.101, 0.292, 7.722, 0.409);
    for (let j = -16; j <= 16; j++) b.ball(lamp, 114.307, cy + 5.113 + a * 3.948, 9 + j * 0.489, 0.164);
    for (let j = -7; j <= 7; j++) b.ball(lamp, 114.307, cy + 5.113 + j * 0.476, 9 + a * 8.101, 0.164);
  }
}

// A looping, original drive-in short drawn on the screen at film cadence.
export function projector(b: Batch, cy: number) {
  const film = print(896, 420, () => {});
  const screen = new T.Mesh(b.kit.plane, film);
  screen.position.set(114.498, cy + 5.115, 9);
  screen.scale.set(15.86, 7.509, 1);
  screen.rotation.y = -half;
  screen.visible = false;
  b.group.add(screen);
  const c = (film.map!.image as HTMLCanvasElement).getContext("2d")!;
  // The campus thumbnail and channel masthead are from Joel's project
  // artwork. The little animated short plays after the personal reel.
  let start = -1;
  const slides = [
    ["projects/youtube.jpg", "NUS Open House", "A bouncy castle at CAPT", 486, 250, 273, 154],
    ["projects/openjio.jpg", "OpenJio", "Supper with friends at NUS", 0, 0, 0, 0],
    ["projects/wadio.jpg", "Wadio", "My first iOS app", 0, 0, 0, 0],
    ["projects/youtube.jpg", "Joel Wong", "Vlogs about NUS and after", 487, 42, 136, 74],
  ] as const;
  const images = slides.map(([file]) => {
    const pic = new Image();
    pic.src = "/" + file;
    return pic;
  });
  let frame = -1;
  const ellipse = (x: number, y: number, w: number, h: number, r = 0) => {
    c.beginPath();
    c.ellipse(x, y, w, h, r, 0, Math.PI * 2);
    c.fill();
  };
  const limb = (x: number, y: number, x2: number, y2: number, w: number) => {
    c.lineWidth = w;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x2, y2);
    c.stroke();
  };
  return (t: number, on: boolean) => {
    screen.visible = on;
    if (!on) {
      start = -1;
      return;
    }
    if (start < 0) start = t;
    t = (t - start) % 36;
    if (Math.floor(t * 20) === frame) return;
    frame = Math.floor(t * 20);
    if (t < 20) {
      const i = Math.floor(t / 5),
        age = t % 5,
        pic = images[i];
      const [, title, subtitle, sx, sy, sw, sh] = slides[i];
      c.save();
      c.fillStyle = "#102635";
      c.fillRect(0, 0, 896, 420);
      c.globalAlpha = Math.min(1, age * 4, (5 - age) * 4);
      const lift = 10 * Math.sin(0.62 * age);
      c.fillStyle = "#ffce6c";
      c.fillRect(38, 57, 92, 8);
      c.font = "700 24px Outfit";
      c.fillText("JOEL WONG    /    0" + (i + 1), 38, 110);
      c.fillStyle = ivory;
      c.font = "700 58px Outfit";
      c.fillText(title, 38, 203, 332);
      c.font = "500 26px Outfit";
      c.fillText(subtitle, 38, 253, 317);
      c.font = "700 22px Outfit";
      c.fillStyle = "#75d5c7";
      c.fillText("SINGAPORE", 38, 359);
      c.translate(629, 210 - lift);
      c.rotate(0.034 - age * 0.009);
      c.fillStyle = ivory;
      c.fillRect(-233, -142, 466, 294);
      if (pic.naturalWidth)
        c.drawImage(pic, sx, sy, sw || pic.naturalWidth, sh || pic.naturalHeight, -223, -132, 446, 251);
      c.restore();
      film.map!.needsUpdate = true;
      return;
    }
    t -= 20;
    const g = c.createLinearGradient(0, 0, 0, 398);
    g.addColorStop(0, "#171635");
    g.addColorStop(0.6, "#8d4680");
    g.addColorStop(1, "#ff8a5f");
    c.fillStyle = g;
    c.fillRect(0, 0, 896, 420);
    c.fillStyle = "#ffdf91";
    ellipse(656, 163, 111, 111);
    for (let j = 0; j < 100; j++) c.fillRect((j * 137) % 896, (j * j * 137) % 196, 2, 2);
    c.fillStyle = "#493861";
    for (let j = 0; j < 16; j++) ellipse(j * 67, 385, 103, 132 + 55 * Math.sin(j));
    const u = t % 16;
    c.fillStyle = "#ffc68c";
    ellipse(884 - u * 54, 79 + 15 * Math.sin(t), 32, 11);
    c.fillStyle = "#61eadd";
    ellipse(884 - u * 54, 74 + 15 * Math.sin(t), 16, 11);
    for (let j = 0; j < 3; j++) {
      const x = 970 + 244 * j - u * 105,
        y = 301 + Math.sin(t * 4 + j) * 4;
      c.fillStyle = c.strokeStyle = j === 0 ? "#292542" : "#171a31";
      ellipse(x, y, 77, 38);
      limb(x - 49, y - 1, x - 101, y - 52, 37);
      limb(x - 101, y - 52, x - 127, y - 137, 28);
      ellipse(x - 141, y - 136, 28, 15);
      limb(x + 38, y, x + 144, y + 18, 17);
      limb(x + 144, y + 18, x + 187, y + 8, 7);
      for (let i = 0; i < 4; i++) {
        const a = x + (i % 2 ? 41 : -41) + i * 3;
        limb(a, y + 11, a + Math.sin(t * 6 + i * 3) * 16, y + 62, 18);
      }
      c.fillStyle = "#ffed99";
      ellipse(x - 144, y - 141, 3, 3);
    }
    c.fillStyle = "#12172a";
    c.fillRect(0, 355, 896, 65);
    for (let j = 0; j < 96; j++) ellipse(j * 10, 359, 6, 9 + Math.sin(j * 8) * 8, 0.35);
    c.fillStyle = ivory;
    c.font = "700 19px Outfit";
    c.fillText("LOST ORBIT    /    35 MM", 27, 393);
    c.fillStyle = "#ffffff0c";
    for (let j = 0; j < 420; j += 4) c.fillRect(0, j, 896, 1);
    film.map!.needsUpdate = true;
  };
}
