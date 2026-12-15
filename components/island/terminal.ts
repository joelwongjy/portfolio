import * as T from "three";
import { Obstacle, randomSequence } from "./map";
import { mover, terminal } from "./peopleMover";
import { Scenery } from "./scenery";
import { Batch, ivory, metal, texture } from "./shapes";
import { visitor } from "./visitors";

const lit = (color: string) => new T.MeshBasicMaterial({ color, fog: false });

// Hand-painted planets and flight paths on the recessed wall between the
// entrance blade and the fan of tinted glass.
function mural() {
  const map = texture(3072, 416, (c) => {
    const random = randomSequence(1987);
    c.fillStyle = "#09152c";
    c.fillRect(0, 0, 3072, 416);
    for (let i = 0; i < 70; i++) {
      const x = random() * 3072,
        y = 260 + 85 * Math.sin(x * 0.004) + (random() - 0.5) * 100;
      const glow = c.createRadialGradient(x, y, 1, x, y, 220);
      glow.addColorStop(0, i % 3 ? "#3cb8c029" : "#a870d841");
      glow.addColorStop(1, "#3859ac00");
      c.fillStyle = glow;
      c.fillRect(x - 220, y - 220, 440, 440);
    }
    for (let i = 0; i < 1200; i++) {
      const x = random() * 3072,
        y = random() * 416,
        r = 0.31 + random() ** 8 * 2.21;
      c.fillStyle = i % 4 ? "#91c8e9" : "#fff1e7";
      c.fillRect(x, y, r, r);
      if (r > 2.35) {
        c.fillRect(x - 6, y, 14, 1);
        c.fillRect(x, y - 6, 1, 14);
      }
    }
    for (const [x, y, r, color] of [
      [170, 329, 105, "#317ea8"],
      [541, 81, 48, "#ef997f"],
      [820, 322, 242, "#7c8bc2"],
      [1181, 220, 71, "#2c96a8"],
      [1495, -51, 197, "#b38abb"],
      [1921, 202, 45, "#ff8e7c"],
      [2250, 95, 161, "#5595b2"],
      [2727, 296, 91, "#a37bc3"],
      [3016, 39, 130, "#3488a5"],
    ] as const) {
      c.save();
      c.beginPath();
      c.arc(x, y, r, 0, 2 * Math.PI);
      c.clip();
      const g = c.createRadialGradient(x - r * 0.63, y - r * 0.78, 0, x - r * 0.44, y - r * 0.64, r * 1.55);
      g.addColorStop(0, "#f9edd7");
      g.addColorStop(0.3, color);
      g.addColorStop(0.93, "#0b1835");
      g.addColorStop(1, "#325686");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
      for (let i = 0; i < 84; i++) {
        c.beginPath();
        c.strokeStyle = i % 3 ? "#f5d5dd19" : "#071d4132";
        c.lineWidth = random() * r * 0.05;
        c.ellipse(x - r * 0.9, y - r + random() * r * 2, 2 * r, r * 0.35, -0.18, 0, Math.PI);
        c.stroke();
      }
      c.restore();
    }
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.strokeStyle = "#c8f9fcab";
      c.lineWidth = 1 + i;
      c.ellipse(1520, 204, 1160, 103 + i * 7, -0.127, 0, Math.PI * 2);
      c.stroke();
    }
    // Silver transport painted over a fan of blue exhaust trails.
    c.translate(1830, 268);
    c.rotate(-0.09);
    const polygon = (fill: string, xy: number[]) => {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(xy[0], xy[1]);
      for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
      c.closePath();
      c.fill();
    };
    for (let i = 0; i < 38; i++) {
      c.strokeStyle = i % 2 ? "#459ec571" : "#9dd0f650";
      c.lineWidth = random() * 3;
      c.beginPath();
      c.moveTo(160, random() * 60 - 41);
      c.lineTo(1150, (random() - 0.2) * 340);
      c.stroke();
    }
    polygon("#b6bcc9", [-297, 26, -124, -61, 154, -41, 204, 4, 134, 24, -223, 43]);
    polygon("#6f89a6", [-292, 26, -102, -23, 176, -2, 167, 33, -282, 48]);
    polygon("#243853", [-282, 48, 167, 33, 121, 57, -192, 69]);
    polygon("#12243f", [-246, 12, -137, -46, -62, -39, -112, -8]);
    polygon("#2551a7", [-292, 38, -101, 10, 166, 26, -107, 26]);
    for (let i = 0; i < 9; i++) {
      c.fillStyle = "#223a5a";
      c.fillRect(-85 + i * 27, -16 + i * 2, 17, 11);
      c.fillStyle = "#fff5bd";
      c.fillRect(-79 + i * 27, -14 + i * 2, 9, 4);
    }
  });
  return new T.MeshBasicMaterial({ map });
}

function entrance(b: Batch, obstacles: Obstacle[]) {
  b.add(b.kit.plane, mural(), 412, 6.4, 46.43, 34.94, 4.51, 1, Math.PI);
  const rand = randomSequence(1990);
  for (let line = 0; line < 3; line++) {
    const z = 42.47 + line * 1.62;
    for (let j = 0; j < 11; j++) {
      const x = 398 + j * 2.31;
      b.cylinder(metal, x, 0.58, z, 0.072, 1.15);
      b.ball(ivory, x, 1.17, z, 0.12);
      if (j < 10) b.beam("#303a50", [x, 1.02, z], [x + 2.31, 1.02, z], 0.064);
    }
    if (line === 2) continue;
    for (let j = 0; j < 23; j++) {
      const x = 398 + j * 0.96 + rand() * 0.2;
      if (Math.abs(x - 404) < 0.82 || Math.abs(x - 417) < 0.76 || rand() < 0.18) continue;
      visitor(
        b,
        x,
        0.08,
        z + 0.65 + rand() * 0.27,
        (line ? 1 : -1) * 1.57 + (rand() - 0.5) * 1.1,
        Math.floor(rand() * 40)
      );
    }
  }
  obstacles.push({ x: 409.55, z: 44.08, w: 11.63, d: 1.63 }, { x: 396.3, z: 44.77, w: 4.73, d: 0.17 });
}

// Sweep the enclosed passage along the actual track. Only the left wall
// opens onto the lower boarding floor. The pier between windows blocks
// the first view before the same vehicle reappears over the left shoulder.
function passage(b: Batch) {
  const walls = new Batch(b.kit, false);
  const violet = lit("#949aff"),
    red = lit("#ff6b47"),
    blue = lit("#4565a9");
  const start = terminal.entry,
    end = terminal.exit;
  const segments = Math.ceil((end - start) / 0.37);
  const point = (d: number) => mover.getPointAt(d / mover.getLength());
  const glow = texture(64, 128, (c) => {
    const g = c.createRadialGradient(32, 122, 0, 32, 122, 86);
    g.addColorStop(0, "#ef5a368f");
    g.addColorStop(0.43, "#be35232c");
    g.addColorStop(1, "#48094200");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 128);
  });
  const wash = new T.MeshBasicMaterial({
    map: glow,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  for (let i = 0; i < segments; i++) {
    const d = start + ((i + 0.5) * (end - start)) / segments;
    const p = point(d),
      v = point(d + 0.23)
        .sub(point(d - 0.23))
        .normalize();
    const a = Math.atan2(v.x, v.z);
    const side = (s: number) => ({ x: p.x + v.z * s, z: p.z - v.x * s });
    const surface = (c: string | T.Material, s: number, y: number, w: number, h: number, l = 0.53) => {
      const { x, z } = side(s);
      walls.box(c, x, y, z, w, h, l, a);
    };
    const open = terminal.windows.some(([from, to]) => d >= from && d <= to);
    const vent = !open && ((d > 163 && d < 167) || (d > 174 && d < 202));
    const reveal = d > 144 && d < 176;
    surface("#14192a", 0, 7.87, 3.62, 0.23);
    surface("#171924", 0, 4.97, 3.62, 0.12);
    for (const s of [-1, 1]) {
      const isOpen = s === 1 && open;
      if (!isOpen) surface(vent ? "#34222d" : "#181e2d", s * 1.66, 6.33, 0.15, 2.95);
      else {
        surface("#162237", 1.66, 5.04, 0.15, 0.16);
        surface("#313958", 1.66, 7.58, 0.16, 0.51);
        surface(metal, 1.64, 5.14, 0.17, 0.041);
      }
      if (vent) {
        if (i % 2 === 0)
          for (let row = 0; row < 15; row++) surface("#68606a", s * 1.568, 5.26 + row * 0.137, 0.091, 0.047, 0.77);
        surface("#4c3b42", s * 1.56, 6.28, 0.064, 2.45, 0.075);
        if (i % 4 === 0) {
          surface(red, s * 1.37, 5.084, 0.136, 0.027, 0.24);
          const { x, z } = side(s * 1.51);
          walls.add(b.kit.plane, wash, x, 5.98, z, 1.23, 1.9, 1, a - (s * Math.PI) / 2);
        }
      } else if (i % 6 === 0 && !isOpen) surface("#364051", s * 1.562, 6.39, 0.068, 2.78, 0.054);
      if (reveal && i % 4 !== 0) surface(violet, s * 1.5, 7.48, 0.089, 0.074, 0.38);
      if (s === 1 && i % 8 === 0) surface("#2a3042", 0, 7.71, 3.29, 0.097, 0.077);
      if (d > 206 && !isOpen && i % 5 === 0) surface(blue, s * 1.47, 5.19, 0.046, 0.021, 0.29);
    }
  }
  b.group.add(walls.finish());
}

function hangar(b: Batch, models: Scenery) {
  const bluePanel = lit("#4768aa"),
    statusPanel = lit("#588184"),
    ice = lit("#aec8ff"),
    violet = lit("#5c73ff"),
    amber = lit("#ffad58");
  const fallback = new Batch(b.kit);
  fallback.round("#c4c9d2", 0, 0, 0, 5.5, 2.86, 11.41, 0.65);
  fallback.round("#505d70", 0, 1.09, 4.66, 3.55, 0.56, 1.35, 0.2);
  const transport = models.site("tomorrowland", "TerminalShuttle", fallback.finish());
  transport.position.set(402.6, 3.36, 60.2);
  transport.rotation.y = 1.345;
  b.group.add(transport);
  b.box("#263045", 402.6, 0.16, 60.2, 15.4, 0.27, 10);
  const rand = randomSequence(1987);
  for (let j = 0; j < 3; j++) {
    const z = 49.35 + j * 1.7;
    for (let i = 0; i < 19; i++)
      if (rand() > 0.13)
        visitor(
          b,
          393.9 + i * 1.085 + rand() * 0.27,
          0.13,
          z + 0.4 * rand() - 0.2,
          (j === 1 ? -1 : 1) * 1.57 + rand() - 0.5,
          Math.floor(rand() * 40)
        );
    for (let i = 0; i < 10; i++) b.cylinder(metal, 394 + i * 2.15, 0.64, z + 0.68, 0.078, 1.11);
    b.box(metal, 403.55, 1.17, z + 0.68, 19.6, 0.07, 0.071);
  }
  for (let i = 0; i < 6; i++) {
    const x = 393.5 + 4 * i;
    b.box("#354467", x, 4.19, 48, 3.91, 8.22, 0.5);
    b.box("#121930", x, 4.55, 48.33, 3.52, 3.96, 0.24);
    for (let j = 0; j < 3; j++) b.box(violet, x, 6.46 - j * 0.133, 48.49, 3.31, 0.073, 0.072);
    b.box(ice, x, 7.36, 48.44, 3.18, 0.072, 0.28);
    for (let j = 0; j < 9; j++) b.box(j % 4 ? metal : amber, x - 1.45 + j * 0.34, 3.28, 48.5, 0.18, 0.1, 0.04);
  }
  for (const x of [392.3, 412.1]) {
    b.box("#626e86", x, 4.44, 55.37, 1.44, 8.91, 1.21);
    for (let j = 0; j < 4; j++) b.box("#2c364e", x, 2.37 + j * 1.23, 56, 1.04, 1.02, 0.11);
    b.box(violet, x, 7.39, 56.08, 1.53, 0.24, 0.26);
    for (let j = 0; j < 3; j++) b.cylinder(metal, x - 0.51 + j * 0.17, 4.18, 56.24, 0.081, 8.19);
  }
  // Panelled equipment bay behind the nose, visible through the first window.
  b.box("#202b41", 414, 4.3, 53.14, 0.48, 8.6, 10);
  for (let k = 0; k < 3; k++) {
    const z = 49.3 + k * 2.63;
    b.box("#48526a", 413.66, 4, z, 0.38, 7.98, 2.56);
    for (let row = 0; row < 5; row++) {
      const y = 1.8 + row * 1.29;
      b.box("#172137", 413.4, y, z, 0.19, 1.17, 2.21);
      b.box(row % 2 ? bluePanel : statusPanel, 413.26, y + 0.12, z, 0.11, 0.64, 1.84);
      for (let n = 0; n < 8; n++) b.box(n % 3 ? amber : ice, 413.21, y - 0.39, z - 0.81 + n * 0.23, 0.1, 0.064, 0.1);
    }
  }
  for (let i = 0; i < 6; i++) {
    b.box("#1a2130", 397.43 + i * 1.9, 0.49, 64.1, 1.77, 0.95, 1.06);
    b.box(ice, 397.43 + i * 1.9, 0.74, 64.65, 1.35, 0.043, 0.045);
  }
  b.box("#242d3c", 392.59, 4.48, 54, 0.28, 8.82, 11.5);
  b.box("#242d3c", 394.04, 4.38, 60.59, 0.29, 8.66, 4.48);
  b.box("#323b58", 398.1, 3.91, 52.96, 7.25, 0.18, 2.64);
  for (let i = 0; i < 11; i++) b.box(amber, 393.6 + i * 0.48, 4.06, 54.3, 0.22, 0.042, 0.05);
  b.box(lit("#090d1d"), 403, 8.71, 56.7, 21.2, 0.11, 16.4);
  for (let i = 0; i < 11; i++) {
    const x = 393 + i * 2;
    b.box("#24304b", x, 8.41, 56.7, 0.26, 0.4, 16);
    b.box(ice, x, 8.17, 60.2, 0.082, 0.08, 5.3);
  }
}

function forecourt(b: Batch, obstacles: Obstacle[]) {
  b.box(ivory, 461.31, 6.6, 78.12, 3.34, 0.26, 13.24);
  b.box("#b03848", 462.96, 6.6, 78.12, 0.12, 0.14, 13.24);
  b.box("#f5d3ab", 460.88, 0.16, 78.12, 1.94, 0.27, 12.48);
  b.box("#eed3af", 463.24, 0.115, 78.12, 2.81, 0.144, 12.48, 0, 0, -0.077);
  b.box("#ebcea5", 465.81, 0.02, 78.12, 2.45, 0.088, 12.48);
  for (const z of [72.26, 83.98]) {
    b.round("#efeadc", 462, 0.51, z, 3.48, 0.77, 1.32, 0.21);
    obstacles.push({ x: 462, z, w: 1.74, d: 0.66 });
    for (let i = 0; i < 7; i++) {
      const x = 460.57 + i * 0.47;
      b.add(b.kit.rock, i % 2 ? "#578737" : "#346a50", x, 1.07, z, 0.85, 0.73 + 0.08 * Math.cos(i), 1.16, i);
      b.ball(i % 2 ? "#f8ce82" : "#ff7656", x, 1.39, z + 0.17 * Math.cos(i), 0.19);
    }
  }
}
// The last opening looks down into the arcade and its exit doors.
function arcade(b: Batch) {
  const daylight = lit("#fff5e7"),
    screen = lit("#8abcdb");
  b.box("#ac4a4c", 456, 0.17, 79, 7.8, 0.27, 16);
  b.box("#e1b9b1", 456, 4, 86.5, 7.8, 8, 0.28);
  b.box("#cc3847", 456, 4.86, 86.17, 4.36, 7, 0.18, 0, 0, 0.49);
  // The glass opens onto the walkway beside the station. Keep the
  // transoms above head height and the push bars within the doors.
  const glass = new T.MeshBasicMaterial({
    color: "#add4f5",
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: T.DoubleSide,
  });
  b.add(b.kit.plane, glass, 459.92, 3.34, 78.12, 12.24, 6.32, 1, -Math.PI / 2);
  b.box("#29374b", 456, 4, 71.87, 7.8, 8, 0.23);
  for (let i = 0; i <= 8; i++) {
    const z = 72 + i * 1.53;
    b.box("#364860", 459.92, 3.31, z, 0.15, 6.54, 0.078);
    if (i === 8) break;
    b.box("#364860", 459.92, 2.91, z + 0.765, 0.16, 0.109, 1.53);
    if (i >= 2 && i <= 5) b.box(metal, 459.76, 1.36, z + 0.765, 0.14, 0.078, 1.38);
  }
  for (const [z, id, yaw] of [
    [74, 7, 0.2],
    [77.6, 6, -1.63],
    [78.43, 3, -1.54],
    [81.4, 9, 2.1],
  ])
    visitor(b, 459.16, 0.31, z, yaw, id);
  for (let i = 0; i < 5; i++) {
    const x = 453.65 + i * 1.15;
    b.box("#17182a", x, 1.33, 85.58, 1.09, 2.12, 0.82);
    b.box(screen, x, 1.69, 85.141, 0.77, 0.57, 0.042);
    b.box(daylight, x, 2.223, 85.139, 0.91, 0.125, 0.035);
    b.box("#413947", x, 1.32, 85.09, 1.05, 0.26, 0.46, 0.2);
    b.box("#ae4341", x, 1.13, 85.03, 0.92, 0.09, 0.42);
    visitor(b, x, 0.31, 84.25, 0, i);
  }
  // Air hockey tables perpendicular to the exit, with one pair still playing.
  const top = lit("#b5c7ca"),
    stripe = lit("#ad4148");
  for (let i = 0; i < 3; i++) {
    const z = 75.8 + i * 2.07;
    b.shadow(455.9, 0.318, z, 4.35, 2.13);
    for (const side of [-1, 1]) b.box("#243144", 455.9 + side * 1.06, 0.65, z, 0.31, 0.69, 1.04);
    b.box("#943739", 455.9, 1.053, z, 3.61, 0.44, 1.53);
    b.box(top, 455.9, 1.26, z, 3.51, 0.075, 1.43);
    b.box(stripe, 455.9, 1.302, z, 0.031, 0.005, 1.36);
    b.cylinder(stripe, 455.9, 1.307, z, 0.51, 0.007);
    b.cylinder(top, 455.9, 1.312, z, 0.46, 0.007);
    for (const side of [-1, 1]) {
      b.box(metal, 455.9, 1.34, z + side * 0.71, 3.57, 0.145, 0.087);
      b.box("#28334a", 455.9 + side * 1.764, 1.328, z, 0.11, 0.079, 0.51);
      for (const end of [-1, 1]) b.box(metal, 455.9 + side * 1.764, 1.34, z + end * 0.494, 0.11, 0.145, 0.456);
      const x = 455.9 + side * (1.33 + 0.13 * Math.sin(i + side));
      b.cylinder(stripe, x, 1.329, z + 0.13 * side, 0.2, 0.052);
      b.cylinder(stripe, x, 1.394, z + 0.13 * side, 0.09, 0.097);
      if (i === 2) visitor(b, 455.9 + side * 2.14, 0.31, z, -side * 1.57, 6 + side);
    }
    b.cylinder("#24314a", 455.77 + 0.42 * Math.cos(i), 1.331, z + 0.28, 0.137, 0.041);
  }
  for (const z of [73, 82.7]) {
    b.cylinder(ivory, 458.48, 0.9, z, 1.23, 1.21);
    for (let i = 0; i < 9; i++)
      b.add(b.kit.leaf, "#387457", 458.48 + 0.4 * Math.cos(i), 2.22, z + 0.4 * Math.sin(i), 0.51, 2.21, 0.17, i, 0.5);
  }
}
export function starTerminal(b: Batch, obstacles: Obstacle[], models: Scenery) {
  const fallback = new Batch(b.kit);
  fallback.box("#1e3450", 0, 4.5, -34, 72, 9, 0.22);
  fallback.box("#182338", 0, 9, 0, 72, 0.27, 68);
  const hall = models.site("tomorrowland", "StarTerminal", fallback.finish());
  hall.position.set(424, 0, 81);
  b.group.add(hall);
  obstacles.push({ x: 424, z: 81, w: 36.45, d: 35.2, overhang: 1 });
  entrance(b, obstacles);
  forecourt(b, obstacles);
  const displays = new Batch(b.kit, false);
  hangar(displays, models);
  passage(displays);
  arcade(displays);
  b.group.add(displays.finish());
}
