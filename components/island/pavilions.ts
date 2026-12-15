import * as T from "three";
import { randomSequence } from "./map";
import { mover, passage, terminal } from "./peopleMover";
import { Batch, ivory, metal, texture } from "./shapes";
import { Scenery } from "./scenery";
import { visitor } from "./visitors";

const lit = (color: string) => new T.MeshBasicMaterial({ color, fog: false });
const black = lit("#060811");
const point = (d: number) => mover.getPointAt(d / mover.getLength());

function section(d: number) {
  const p = point(d),
    v = mover.getTangentAt(d / mover.getLength());
  return { p, angle: Math.atan2(v.x, v.z), side: (s: number) => ({ x: p.x + s * v.z, z: p.z - s * v.x }) };
}

// The covered bridge starts in darkness. Cross the last part of the
// mountain in a service passage, then round the bend behind glass.
export function mountainPass(b: Batch) {
  const blue = lit("#648ca9");
  const glass = new T.MeshBasicMaterial({
    color: "#b2e5ed",
    transparent: true,
    opacity: 0.095,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const start = terminal.exit,
    end = passage.balcony,
    count = Math.ceil((end - start) / 0.53);
  for (let i = 0; i < count; i++) {
    const d = start + ((i + 0.5) * (end - start)) / count;
    const { p, angle: a, side } = section(d);
    const open = d > 281 && d < 383,
      windows = d >= passage.glass;
    const w = windows ? 1.94 : 1.69;
    if (!open || d < 292 || d > 377) {
      b.box(windows ? ivory : black, p.x, 7.69, p.z, 2 * w + 0.22, 0.18, 0.79, a);
      b.box(windows ? "#637584" : black, p.x, 4.9, p.z, 2 * w + 0.22, 0.13, 0.79, a);
    }
    for (const s of [-1, 1]) {
      const { x, z } = side(w * s);
      const pane = windows && (s === -1 || d >= 406);
      if (!pane && (!open || s < 0)) b.box(windows ? "#617786" : black, x, 6.3, z, 0.14, 2.78, 0.78, a);
      if (pane) {
        b.add(b.kit.plane, glass, x, 6.33, z, 0.55, 2.55, 1, a + Math.PI / 2);
        b.box("#344752", x, 5.11, z, 0.13, 0.37, 0.76, a);
        b.box(metal, x, 7.56, z, 0.15, 0.13, 0.76, a);
        if (i % 4 === 0) b.box("#394757", x, 6.3, z, 0.092, 2.57, 0.109, a);
        if (s === -1 && i % 4 === 0 && d > 414 && d < 444) {
          const bed = side(-2.43);
          b.box("#f3ebdd", bed.x, 4.96, bed.z, 0.88, 0.67, 2.25, a);
          for (let j = -2; j <= 2; j++) {
            const f = section(d + j * 0.39).side(-2.45);
            b.ball("#408553", f.x, 5.35, f.z, 0.72, 0.53, 0.61);
            b.ball(j % 2 ? "#f4416f" : "#fe7863", f.x, 5.57 + 0.075 * Math.cos(i + j), f.z, 0.43, 0.34, 0.41);
          }
        }
      } else if (d > 382 && i % 5 === 0) {
        const r = side(s * 1.59);
        b.box("#556270", r.x, 6.34, r.z, 0.07, 2.07, 1.71, a);
        b.box(blue, r.x, 6.82, r.z, 0.1, 0.105, 0.34, a);
      }
      if (open && s > 0 && i % 6 === 0) b.box(black, x, 6.26, z, 0.058, 2.72, 0.059, a);
    }
    if (windows && i % 9 === 0) b.cylinder(metal, p.x, 7.571, p.z, 0.206, 0.069);
  }
}

// Original backlit illustrations. One continuous atlas lets adjacent
// frames share a draw call even as the guideway curves.
function landscapes() {
  return texture(4096, 384, (c) => {
    const rand = randomSequence(1955);
    for (let i = 0; i < 8; i++) {
      c.save();
      c.translate(i * 512, 0);
      c.beginPath();
      c.rect(0, 0, 512, 384);
      c.clip();
      const sky = c.createLinearGradient(0, 0, 0, 340);
      sky.addColorStop(0, ["#5797a6", "#4589a8", "#508089", "#84aac3", "#e4805f", "#eca071", "#6997b6", "#283050"][i]);
      sky.addColorStop(0.68, i === 7 ? "#ffb175" : "#fff3ce");
      sky.addColorStop(1, "#455e71");
      c.fillStyle = sky;
      c.fillRect(0, 0, 512, 384);
      const disk = (x: number, y: number, r: number, color: string) => {
        c.fillStyle = color;
        c.beginPath();
        c.arc(x, y, r, 0, Math.PI * 2);
        c.fill();
      };
      disk(361, 112, 31, "#fffad7");
      for (let j = 0; j < 28; j++) {
        c.beginPath();
        c.ellipse(256 * rand() + 222, 74 + rand() * 54, rand() * 66, rand() * 9, 0.04, 0, 2 * Math.PI);
        c.fillStyle = "#ffffff39";
        c.fill();
      }
      if (i < 6) {
        for (let ridge = 0; ridge < 4; ridge++) {
          c.fillStyle = ["#9ba8a7", "#597780", "#304e59", "#202f33"][ridge];
          c.beginPath();
          for (let x = 0; x <= 512; x += 2) {
            const y =
              140 + ridge * 44 + 47 * Math.sin(x * 0.014 + i + ridge) + 14 * Math.cos(x * 0.035 + i) + rand() * 10;
            c.lineTo(x, y);
          }
          c.lineTo(512, 384);
          c.lineTo(0, 384);
          c.fill();
        }
        c.fillStyle = i === 5 ? "#e59771" : "#669ca4";
        c.fillRect(0, 277, 512, 107);
        for (let j = 0; j < 420; j++) {
          c.fillStyle = j % 4 ? "#172d4540" : "#fffdeb84";
          c.fillRect(rand() * 510, 277 + rand() * 110, rand() * 49, rand() * 3);
        }
        if (i === 1) {
          for (let j = 0; j < 4; j++) {
            const x = 115 + j * 82,
              y = 96 + rand() * 87;
            disk(x, y, 26 - j * 3, ["#f7c847", "#cc553a", "#edf0cc", "#326381"][j]);
            c.fillStyle = "#352e35";
            c.fillRect(x - 4, y + 28, 8, 7);
          }
        }
        if (i === 4) {
          for (let j = 0; j < 7; j++) {
            const x = j * 75 + 20,
              h = rand() * 90 + 51;
            c.fillStyle = "#703e38";
            c.fillRect(x - 29, 205 - h, 59, h + 92);
            c.fillStyle = "#c97754";
            c.fillRect(x - 26, 205 - h, 26, h + 91);
          }
        }
        if (i === 2) {
          c.fillStyle = "#ba7548";
          c.fillRect(170, 187, 176, 97);
          c.fillStyle = "#342c2d";
          c.beginPath();
          c.moveTo(145, 195);
          c.lineTo(252, 111);
          c.lineTo(367, 195);
          c.fill();
          c.fillRect(208, 202, 93, 82);
        }
        for (let j = 0; j < 47; j++) {
          const x = j % 2 ? rand() * 124 : 512 - rand() * 124,
            h = rand() * 164 + 70;
          c.fillStyle = j % 2 ? "#102b29" : "#163537";
          c.beginPath();
          c.moveTo(x, 381 - h);
          c.lineTo(x - h * 0.15, 384);
          c.lineTo(x + h * 0.15, 384);
          c.fill();
        }
      } else {
        for (let j = 0; j < 50; j++) {
          const x = rand() * 512,
            y = 69 + rand() * 186,
            w = 19 + rand() * 56;
          c.fillStyle = j % 3 ? "#192638" : "#313f50";
          c.fillRect(x, y, w, 320 - y);
          for (let a = 5; a < w - 4; a += 8)
            for (let h = y + 8; h < 314; h += 12)
              if (rand() > 0.54) {
                c.fillStyle = rand() < 0.3 ? "#b9dfdc" : "#ffc777";
                c.fillRect(x + a, h, 3, 5);
              }
        }
        c.fillStyle = "#1a2836";
        c.fillRect(0, 320, 512, 64);
        for (let j = 0; j < 280; j++) {
          c.fillStyle = j % 2 ? "#e8b176ba" : "#6e9da566";
          c.fillRect(rand() * 512, 321 + rand() * 63, rand() * 18, 2);
        }
      }
      c.restore();
    }
  });
}

function mural(exterior: boolean) {
  return texture(4096, 448, (c) => {
    const rand = randomSequence(1967);
    c.fillStyle = exterior ? "#d7ceaf" : "#201a32";
    c.fillRect(0, 0, 4096, 448);
    const ink = ["#aa3543", "#e36544", "#fcbb5c", "#f9e39c", "#459491", "#485a8a", "#a35165"];
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.fillStyle = ink[i];
      const y = (x: number) => 150 + 28 * i + 65 * Math.sin(x * 0.005 + i * 0.43) + 27 * Math.cos(x * 0.017 + i * 0.64);
      for (let j = 0; j <= 4096; j += 8) c.lineTo(j, y(j));
      for (let j = 4096; j >= 0; j -= 8) c.lineTo(j, y(j) + 20 + 15 * Math.sin(j * 0.01));
      c.closePath();
      c.fill();
    }
    for (let i = 0; i < (exterior ? 62 : 145); i++) {
      const x = rand() * 4096,
        y = rand() * 324 + 66,
        r = 12 + rand() * 39;
      c.save();
      c.translate(x, y);
      c.fillStyle = ink[i % 7];
      c.strokeStyle = exterior ? "#f0e5c6" : "#1e182c";
      c.lineWidth = 4;
      for (let j = 0; j < 7; j++) {
        c.rotate((Math.PI * 2) / 7);
        c.beginPath();
        c.ellipse(0, r * 0.61, r * 0.32, r * 0.55, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
      c.fillStyle = "#ffdc91";
      c.beginPath();
      c.arc(0, 0, 0.34 * r, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.restore();
    }
    // Groups of dancers in the procession, inlaid into the tile field.
    for (let group = 0; group < (exterior ? 7 : 15); group++) {
      const cx = 213 + group * (exterior ? 590 : 267);
      for (let j = -2; j <= 2; j++) {
        const x = cx + 45 * j,
          y = 269 + 66 * Math.sin(x * 0.0038) - rand() * 70;
        c.save();
        c.translate(x, y);
        c.rotate(0.25 * Math.sin(group + j));
        c.strokeStyle = "#522f38";
        c.lineWidth = 7;
        c.beginPath();
        c.moveTo(-25, 0);
        c.lineTo(0, 26);
        c.lineTo(26, 4);
        c.stroke();
        c.fillStyle = ink[(group + 2 + j) % 7];
        c.beginPath();
        c.moveTo(-12, 6);
        c.lineTo(12, 6);
        c.lineTo(22, 54);
        c.lineTo(-22, 54);
        c.fill();
        c.fillStyle = "#432738";
        c.beginPath();
        c.arc(0, -14, 21, 0, 2 * Math.PI);
        c.fill();
        c.fillStyle = ["#edc187", "#855145", "#dd8e61"][(j + 2 + group) % 3];
        c.beginPath();
        c.arc(0, -10, 16, 0, 2 * Math.PI);
        c.fill();
        c.fillStyle = "#2b242e";
        for (const dx of [-8, 6]) c.fillRect(dx, -12, 3, 4);
        c.restore();
      }
    }
    for (let i = 0; i < 4096; i += 19) {
      c.fillStyle = "#3a334023";
      c.fillRect(i, 0, 1, 448);
      c.fillRect(0, i, 4096, 1);
    }
  });
}

function screen(b: Batch, mat: T.Material, a: number, z: number, offset: number, y: number, h: number) {
  const n = Math.ceil((z - a) * 3);
  const panel = new T.PlaneGeometry(1, 1, n, 1);
  const pos = panel.getAttribute("position");
  for (let i = 0; i <= n; i++) {
    const p = section(a + ((z - a) * i) / n).side(offset);
    for (let row = 0; row < 2; row++) pos.setXYZ(i + row * (n + 1), p.x, y + (0.5 - row) * h, p.z);
  }
  panel.computeBoundingSphere();
  b.group.add(new T.Mesh(panel, mat));
}

export function circle(b: Batch, models: Scenery) {
  const marquee = models.site("tomorrowland", "FilmMarquee");
  marquee.position.set(395.8, 5.75, 25.51);
  b.group.add(marquee);
  b.add(b.kit.plane, new T.MeshLambertMaterial({ map: mural(true) }), 430.49, 5.62, 25.47, 55.43, 3.49, 1);
  const frame = lit("#171521"),
    lamp = lit("#fff2bd");
  const art = (map: T.Texture) => new T.MeshBasicMaterial({ map, side: T.DoubleSide, fog: false });
  screen(b, art(landscapes()), 1221, 1251, 4.4, 6.24, 2.64);
  screen(b, art(mural(false)), 1256, 1282, 6.39, 5.75, 2.72);
  const title = texture(1024, 256, (c) => {
    c.fillStyle = "#0c0b15";
    c.fillRect(0, 0, 1024, 256);
    c.fillStyle = "#e14844";
    c.font = "900 111px Arial";
    c.textAlign = "center";
    c.fillText("CIRCLE-VISION", 512, 154);
    c.fillStyle = "#fde299";
    for (let i = 0; i < 34; i++) c.fillRect(113 + 24 * i, 177, 14, 6);
  });
  screen(b, art(title), 1215.4, 1218.6, 4.19, 6.31, 0.88);
  for (let i = 0; i <= 8; i++) {
    const { angle, side } = section(1221 + (30 * i) / 8),
      p = side(4.36);
    b.box(black, p.x, 6.24, p.z, 0.19, 2.74, i % 2 ? 0.18 : 0.47, angle);
  }
  const from = passage.pictures,
    to = passage.exit,
    n = Math.ceil((to - from) * 2);
  for (let i = 0; i < n; i++) {
    const d = from + ((i + 0.5) * (to - from)) / n,
      { p, angle: a, side } = section(d);
    const lobby = d >= passage.lobby && d < 1283;
    const show = d > 1213 && d < 1252;
    const w = lobby ? 6.76 : show ? 4.79 : 1.74;
    const mid = side((w - 1.73) / 2);
    b.box(black, mid.x, 7.92, mid.z, w + 2, 0.16, 0.82, a);
    b.box(frame, mid.x, lobby ? 3.99 : 4.79, mid.z, w + 2, 0.11, 0.82, a);
    for (const s of [-1.69, w]) {
      const wall = side(s);
      b.box(black, wall.x, 6, wall.z, 0.15, 4.06, 0.87, a);
      if (d < 1211 && i % 2 === 0) {
        const r = side(s * 0.93);
        b.ball([litRed, litBlue, lamp][(i / 2) % 3], r.x, 5.5 + 0.43 * (i % 4), r.z, 0.32, 0.46, 0.38);
      }
    }
    if (lobby && i % 5 === 0) {
      const r = side(4.83);
      b.ball(lamp, r.x, 7.71, r.z, 0.103);
      for (const offset of [2.01, 3.37, 4.78]) {
        const u = side(offset);
        b.cylinder("#897f81", u.x, 4.56, u.z, 0.065, 1.09);
        const v = section(d + 0.5 * 5).side(offset);
        b.beam("#beb29a", [u.x, 5.08, u.z], [v.x, 5.08, v.z], 0.039);
      }
    }
  }
  for (let i = 0; i < 14; i++) {
    const { angle, side } = section(1258 + i * 1.53),
      u = side(i % 2 ? 3.92 : 5.45);
    visitor(b, u.x, 4.055, u.z, angle + (i % 2 ? 0 : Math.PI), i);
  }
}
const litRed = lit("#df6044"),
  litBlue = lit("#53aabd");
