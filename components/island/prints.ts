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
  c.font = "700 " + px + "px Barlow, sans-serif";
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
