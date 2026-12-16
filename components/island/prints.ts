import * as T from "three";

import { Service, stations } from "./rail";
import { ink, ivory, texture } from "./shapes";

type Pen = CanvasRenderingContext2D;
const vermilion = "#db442c";

export function print(w: number, h: number, draw: (c: Pen) => void) {
  return new T.MeshBasicMaterial({ map: texture(w, h, draw) });
}

function dot(c: Pen, x: number, y: number, r: number, color: string) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

function polygon(c: Pen, color: string, ...pts: number[]) {
  c.fillStyle = color;
  c.beginPath();
  for (let j = 0; j < pts.length; j += 2) c.lineTo(pts[j], pts[j + 1]);
  c.closePath();
  c.fill();
}

function text(c: Pen, value: string, x: number, y: number, px: number, color: string, width: number) {
  c.fillStyle = color;
  c.textAlign = "center";
  c.font = "700 " + px + "px Outfit, sans-serif";
  c.fillText(value, x, y, width);
}

// A small series of original screen prints for the local railway.
const editions = [
  ["江の島", "ENOSHIMA", "#4bb7cb", "#076176", "#ffbe47"],
  ["富士山", "FUJI", "#faa47a", "#304867", "#ffe39c"],
  ["鎌倉", "KAMAKURA", "#74b7a6", "#105457", "#fdd384"],
  ["七里ヶ浜", "SHICHIRIGAHAMA", "#545583", "#252e55", "#ff9366"],
];
export function postcard(i: number) {
  return print(384, 512, (c) => {
    const [jp, en, sky, deep, sun] = editions[i];
    c.fillStyle = ivory;
    c.fillRect(0, 0, 384, 512);
    c.save();
    c.beginPath();
    c.rect(12, 12, 360, 440);
    c.clip();
    c.fillStyle = sky;
    c.fillRect(0, 0, 384, 452);
    dot(c, i % 2 ? 103 : 264, 186, 74, sun);
    for (let j = 0; j < 6; j++) {
      const x = (j * 137 + 59) % 360,
        y = 116 + j * 21;
      c.fillStyle = ivory;
      c.fillRect(x - 34, y, 70, 3);
      c.fillRect(x - 18, y - 3, 25, 3);
    }
    polygon(c, deep, -20, 336, 113, 255, 195, 168, 237, 168, 319, 259, 410, 303, 410, 400, -20, 400);
    polygon(
      c,
      ivory,
      134,
      233,
      195,
      167,
      237,
      167,
      295,
      233,
      245,
      203,
      252,
      230,
      223,
      206,
      194,
      246,
      200,
      205,
      176,
      221,
      181,
      204
    );
    polygon(c, "#427e80", -4, 263, 74, 276, 167, 320, 237, 306, 389, 248, 389, 338, -4, 338);
    c.fillStyle = deep;
    c.fillRect(0, 329, 384, 130);
    for (let j = 0; j < 30; j++) {
      c.fillStyle = j % 4 ? sky : sun;
      c.fillRect((j * 73) % 380, 337 + ((j * 47) % 115), 9 + (j % 5) * 9, 3);
    }
    if (i === 0) {
      polygon(c, "#193f48", 72, 368, 113, 320, 164, 289, 251, 291, 345, 354, 409, 369);
      c.fillStyle = ivory;
      c.fillRect(192, 224, 10, 67);
      c.fillRect(180, 226, 34, 9);
      c.fillRect(195, 197, 4, 29);
      for (let j = 0; j < 10; j++) c.fillRect(124 + j * 17, 335 + (j % 3) * 7, 10, 6);
    } else if (i === 2) {
      for (let j = 0; j < 4; j++) {
        const x = 32 + j * 76;
        c.fillStyle = "#a42722";
        c.fillRect(x + 7, 288, 8, 116);
        c.fillRect(x + 58, 288, 8, 116);
        c.fillStyle = vermilion;
        c.fillRect(x, 301, 73, 7);
        c.fillRect(x - 4, 279, 82, 10);
        c.fillStyle = ink;
        c.fillRect(x - 7, 276, 88, 5);
      }
    } else {
      for (let j = 0; j < 3; j++) {
        const x = 44 + j * 103,
          y = 367 + (j % 2) * 51;
        polygon(c, ivory, x, y, x + 33, y - 58, x + 33, y);
        polygon(c, sun, x + 37, y, x + 37, y - 41, x + 63, y);
        polygon(c, vermilion, x - 6, y + 4, x + 69, y + 4, x + 55, y + 14, x + 6, y + 14);
      }
    }
    text(c, jp, 192, 86, 60, ivory, 310);
    c.restore();
    text(c, en, 192, 495, 40, deep, 342);
  });
}

type Direction = "up" | "down" | "left" | "right";
export type WayfindingRow = readonly [destination: string, direction: Direction, color: string];

// Use one scale for both lines and reserve a fixed lane for the arrows.
// Drawing the arrow avoids missing glyphs in the condensed Latin font.
export function wayfinding(aspect: number, rows: readonly WayfindingRow[]) {
  const w = 1536,
    h = Math.round(w / aspect);
  return print(w, h, (c) => {
    const row = h / rows.length;
    c.font = "700 100px Barlow, sans-serif";
    const longest = Math.max(...rows.map(([name]) => c.measureText(name).width));
    const scale = Math.min(row / 120, (w * 0.92 - row) / longest);
    rows.forEach(([name, direction, color], i) => {
      c.fillStyle = color;
      c.fillRect(0, i * row, w, Math.ceil(row));
      const y = (i + 0.5) * row;
      c.save();
      c.translate(row, y);
      c.scale(scale, scale);
      c.fillStyle = "#fffaf0";
      c.fillText(name, 0, 34);
      c.restore();
      c.save();
      c.translate(row / 2, y);
      c.rotate(({ up: 0, right: 1, down: 2, left: -1 }[direction] * Math.PI) / 2);
      c.scale(row / 100, row / 100);
      polygon(c, "#ffdf8c", 0, -33, 31, -2, 21, 8, 7, -6, 7, 31, -7, 31, -7, -6, -21, 8, -31, -2);
      c.restore();
    });
  });
}

function routeStrip() {
  return print(1152, 224, (c) => {
    c.fillStyle = "#fff9eb";
    c.fillRect(0, 0, 1152, 224);
    c.fillStyle = ink;
    c.fillRect(0, 0, 1152, 57);
    text(c, "湘南モノレール     SHONAN MONORAIL", 576, 42, 36, ivory, 1100);
    c.fillStyle = vermilion;
    c.fillRect(74, 101, 1004, 12);
    stations.forEach(({ name, local }, j) => {
      const x = 74 + j * 143;
      dot(c, x, 107, 33, vermilion);
      dot(c, x, 107, 26, "#fff9eb");
      text(c, "0" + (j + 1), x, 117, 30, ink, 48);
      text(c, local, x, 171, 27, ink, 134);
      text(c, name, x, 203, 21, ink, 134);
    });
  });
}

export function placard(title: string, detail: string, color: string) {
  return print(384, 152, (c) => {
    c.fillStyle = "#fff9eb";
    c.fillRect(0, 0, 384, 152);
    c.fillStyle = color;
    c.fillRect(6, 6, 372, 83);
    text(c, title, 192, 68, 54, ivory, 340);
    text(c, detail, 192, 134, 38, color, 352);
  });
}

export function notices() {
  const led = print(768, 100, () => {});
  let status = "";
  return {
    led,
    strip: routeStrip(),
    warning: placard("ドアに注意", "Watch your hands", vermilion),
    excursion: placard("湘南散歩", "Day trips", "#147361"),
    escape: placard("非常口", "Emergency exit", "#147361"),
    voltage: placard("高電圧", "High voltage", vermilion),
    priority: placard("優先席", "Priority seats", "#147361"),
    alarm: placard("非常通報器", "Emergency call", vermilion),
    staff: placard("乗務員室", "Crew only", ink),
    update(sim: Service) {
      const id = sim.index + "/" + sim.locked;
      if (status === id) return;
      status = id;
      const c = (led.map!.image as HTMLCanvasElement).getContext("2d")!;
      c.fillStyle = "#132124";
      c.fillRect(0, 0, 768, 100);
      const st = stations[sim.index];
      text(c, sim.locked ? "次は" : "現在", 85, 69, 51, "#b8ee5c", 145);
      text(c, st.local, 337, 72, 59, "#ffa345", 315);
      text(c, st.name, 623, 68, 44, "#ffdb80", 260);
      c.fillStyle = "#14232759";
      for (let j = 0; j < 768; j += 5) c.fillRect(j, 0, 1, 100);
      for (let j = 0; j < 100; j += 5) c.fillRect(0, j, 768, 1);
      led.map!.needsUpdate = true;
    },
  };
}

// The market print points through the level crossing.
export function parkPrint() {
  return print(1536, 976, (c) => {
    const navy = "#112d48",
      paper = "#fff2cd",
      sun = "#ffbd54",
      sky = "#2694ae";
    c.fillStyle = navy;
    c.fillRect(0, 0, 1536, 976);
    c.fillStyle = paper;
    c.fillRect(12, 12, 1512, 952);
    c.save();
    c.beginPath();
    c.rect(25, 25, 1486, 678);
    c.clip();
    c.fillStyle = sky;
    c.fillRect(0, 0, 1536, 728);
    dot(c, 1034, 399, 323, sun);
    for (const [x, y, s] of [
      [241, 176, 43],
      [1314, 136, 31],
      [646, 182, 17],
      [707, 103, 24],
      [345, 115, 13],
      [117, 281, 19],
    ]) {
      polygon(
        c,
        paper,
        x,
        y - s * 1.5,
        x + s * 0.18,
        y - s * 0.16,
        x + s,
        y,
        x + s * 0.18,
        y + s * 0.16,
        x,
        y + s * 1.5,
        x - s * 0.18,
        y + s * 0.16,
        x - s,
        y,
        x - s * 0.18,
        y - s * 0.16
      );
    }
    // The fluted roof behind the outbound beam.
    c.fillStyle = navy;
    c.fillRect(0, 523, 1536, 200);
    polygon(c, paper, 647, 525, 947, 294, 1075, 294, 1419, 525);
    for (let j = -6; j <= 6; j++) {
      const x = 1014 + j * 55;
      polygon(c, "#aed9da", 1014 + j * 10, 297, x, 524, x + 29, 524);
      polygon(c, paper, 1014 + j * 26, 333, 1014 + j * 26 + 3, 224 + Math.abs(j) * 11, 1027 + j * 26, 354);
    }
    c.fillStyle = paper;
    c.fillRect(907, 280, 208, 18);
    c.fillRect(949, 257, 126, 14);
    polygon(c, paper, 935, 280, 975, 247, 1054, 247, 1097, 280);
    polygon(c, paper, 997, 252, 1014, 112, 1033, 252);
    c.fillStyle = navy;
    c.fillRect(905, 288, 213, 7);
    c.translate(-20, 486);
    c.rotate(-0.12);
    c.fillStyle = navy;
    c.fillRect(0, 94, 1666, 65);
    c.fillStyle = "#a0d5dc";
    c.fillRect(0, 112, 1666, 28);
    for (const x of [285, 1209])
      polygon(c, navy, x - 87, 145, x + 87, 145, x + 29, 212, x + 29, 472, x - 29, 472, x - 29, 212);
    c.fillStyle = paper;
    c.beginPath();
    c.moveTo(0, -92);
    c.lineTo(641, -92);
    c.bezierCurveTo(736, -92, 792, 8, 886, 33);
    c.bezierCurveTo(942, 52, 882, 96, 741, 96);
    c.lineTo(0, 96);
    c.fill();
    c.fillStyle = vermilion;
    c.beginPath();
    c.moveTo(0, -83);
    c.lineTo(642, -83);
    c.bezierCurveTo(734, -83, 781, 15, 882, 38);
    c.bezierCurveTo(941, 58, 823, 74, 704, 72);
    c.lineTo(0, 72);
    c.fill();
    polygon(c, navy, 602, -66, 660, -66, 705, -49, 799, 19, 638, 19);
    for (let i = 0; i < 8; i++) {
      const x = 7 + i * 73 + (i > 3 ? 13 : 0);
      c.fillStyle = navy;
      c.beginPath();
      c.roundRect(x, -65, 61, 86, 10);
      c.fill();
      polygon(c, "#4c7486", x + 7, -59, x + 30, -59, x + 13, 13, x + 7, 13);
    }
    c.fillStyle = navy;
    c.fillRect(286, -91, 19, 187);
    c.fillStyle = paper;
    c.fillRect(0, 35, 821, 8);
    dot(c, 826, 53, 9, paper);
    c.restore();

    c.fillStyle = navy;
    c.fillRect(25, 716, 1486, 235);
    c.font = "400 161px Audiowide, sans-serif";
    c.fillStyle = paper;
    c.fillText("MONORAIL", 79, 892, 1089);
    polygon(c, sun, 1228, 806, 1341, 806, 1341, 754, 1464, 833, 1341, 911, 1341, 858, 1228, 858);
  });
}

// The still is from the CAPT open house thumbnail on Joel's channel.
// Leave YouTube unloaded until the player actually asks to watch a vlog.
export function cinemaPrint() {
  const paper = "#fff1c9",
    night = "#132d3c",
    orange = "#ffac47";
  const poster = print(2048, 972, (c) => {
    c.fillStyle = night;
    c.fillRect(0, 0, 2048, 972);
    c.fillStyle = paper;
    c.fillRect(24, 24, 2000, 924);
    c.fillStyle = "#993027";
    c.fillRect(37, 37, 1974, 898);
    c.fillStyle = paper;
    c.font = "700 74px Barlow, sans-serif";
    c.fillText("JOEL WONG", 116, 205);
    c.fillRect(118, 244, 605, 6);
    c.font = "bold 178px Georgia,serif";
    c.fillText("Life at", 103, 444, 645);
    c.fillStyle = orange;
    c.font = "bold 275px Georgia,serif";
    c.fillText("NUS", 91, 686, 655);
    c.fillRect(118, 750, 605, 6);
    c.fillStyle = paper;
    c.font = "700 60px Barlow,sans-serif";
    c.fillText("CAMPUS VLOGS", 117, 849);
    c.save();
    c.translate(1408, 484);
    c.rotate(-0.062);
    c.fillStyle = night;
    c.fillRect(-578, -397, 1156, 794);
    for (const side of [-1, 1])
      for (let i = -9; i <= 9; i++) {
        c.fillStyle = paper;
        c.beginPath();
        c.roundRect(i * 59 - 17, side * 357 - 19, 34, 38, 5);
        c.fill();
      }
    c.restore();
  });
  const still = new Image();
  still.onload = () => {
    const c = (poster.map!.image as HTMLCanvasElement).getContext("2d")!;
    c.save();
    c.translate(1408, 484);
    c.rotate(-0.062);
    const w = still.naturalWidth,
      h = still.naturalHeight;
    c.drawImage(still, w * 0.566, h * 0.519, w * 0.317, h * 0.315, -550, -309, 1100, 618);
    c.restore();
    poster.map!.needsUpdate = true;
  };
  still.src = "/projects/youtube.jpg";
  return poster;
}
