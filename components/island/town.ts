import * as T from "three";

import { randomSequence } from "./map";
import { pose, stations } from "./rail";
import { Scenery } from "./scenery";
import { Batch, glass, ink, ivory, metal, Palette, texture } from "./shapes";
import { sideAt } from "./walk";

// Reusable painted bays with recesses, mullions, blinds and fine tile joints.
export function finishes() {
  const walls = ["#ffe6b8", "#f6f2df", "#dfbb9d", "#89c3c7", "#c1d9df", "#ffd598"].map((base, n) => {
    const rand = randomSequence(421 + n);
    const map = texture(768, 768, (c) => {
      c.fillStyle = base;
      c.fillRect(0, 0, 768, 768);
      for (let j = 0; j < 64; j++) {
        c.fillStyle = "#75453422";
        c.fillRect(0, j * 12, 768, 1);
        for (let i = 0; i < 12; i++) c.fillRect(i * 64 + (j % 2) * 32, j * 12, 1, 12);
      }
      for (let j = 0; j < 3; j++) {
        const y = j * 256;
        c.fillStyle = "#65584444";
        c.fillRect(0, y, 768, 21);
        for (let i = 0; i < 3; i++) {
          const x = i * 256 + 19;
          c.fillStyle = "#5d4a48";
          c.fillRect(x, y + 46, 218, 162);
          const g = c.createLinearGradient(x, y + 48, x + 41, y + 199);
          g.addColorStop(0, "#213e51");
          g.addColorStop(0.28, "#2b6379");
          g.addColorStop(0.79, "#68a8af");
          g.addColorStop(1, "#396776");
          c.fillStyle = g;
          c.fillRect(x + 7, y + 53, 204, 145);
          c.fillStyle = "#f7fcf84a";
          c.fillRect(x + 7, y + 54, rand() * 81, 144);
          if (rand() < 0.43) {
            c.fillStyle = "#ffeace97";
            c.fillRect(x + 133, y + 53, 78, 144);
          }
          c.fillStyle = "#d7e0d9";
          c.fillRect(x + 103, y + 46, 7, 155);
          c.fillRect(x, y + 84, 218, 5);
          c.fillStyle = "#72574c55";
          c.fillRect(x - 3, y + 201, 233, 26);
          c.fillStyle = "#fff4d7";
          c.fillRect(x - 6, y + 201, 229, 11);
        }
      }
    });
    return new T.MeshLambertMaterial({ map });
  });
  const shops = ["珈琲店", "本と文具", "そば", "江ノ島電器", "パン屋", "花と緑"].map(
    (name, i) =>
      new T.MeshBasicMaterial({
        map: texture(384, 96, (c) => {
          c.fillStyle = ["#b93924", "#008477", "#283d67", "#e35b1f", "#10868a", "#dc4f5f"][i];
          c.fillRect(0, 0, 384, 96);
          c.fillStyle = ivory;
          c.font = "bold 56px sans-serif";
          c.textAlign = "center";
          c.fillText(name, 192, 69);
          c.fillRect(6, 6, 372, 3);
          c.fillRect(6, 87, 372, 3);
        }),
      })
  );
  return { walls, shops, lamp: new T.MeshBasicMaterial({ color: "#fff3b1" }) };
}

const roofColors = ["#39747a", "#b84d2c", "#4b697e", "#bf6137"];
const greens = ["#7eb32c", "#479443", "#259466", "#347337", "#b0ba35", "#ffba34"];
const plaster = [ivory, "#fbdaa3", "#ffe2c5", "#f3efcf", "#b5d7ce"];
const paint = [ivory, "#ec6d24", "#318b9a", "#f3e9d6", "#377383"];
export const inTunnel = (d: number) => (d > 3730 && d < 4040) || (d > 6253 && d < 6488);

export function block(k: Palette, i: number, paints: ReturnType<typeof finishes>, scenery: Scenery) {
  const b = new Batch(k),
    frontages = new Batch(k),
    rand = randomSequence(i + 472);
  const pick = <T>(list: T[]) => list[Math.floor(rand() * list.length)];
  for (let j = 0; j < 24; j++) {
    const d = i * 120 + j * 5 + 2.5;
    if (d < 48) continue;
    const p = pose(d),
      dx = Math.cos(p.yaw),
      dz = -Math.sin(p.yaw);
    const platform = stations.findIndex((st) => Math.abs(d - st.at) < 36);
    const station = platform >= 0;
    const loop = stations.findIndex((st, n) => n !== 1 && n !== 5 && Math.abs(st.at - d) < 115);
    const trees = (d > 1310 && d < 1580) || (d > 3250 && d < 4220) || (d > 5750 && d < 6250);
    const tunnel = inTunnel(d);
    const street = d < 5730 && !(d > 3220 && d < 4100);
    const urban = d < 490 || Math.abs(d - 2640) < 151 || d > 6550;
    const y = street ? -8.2 - 1.5 * Math.sin(d * 0.023) : -4.8 - 1.24 * Math.cos(d * 0.019);
    const point = (x: number, h: number, z = 0) => [p.x + x * dx - z * dz, p.y + h, p.z + x * dz + z * dx];
    let target = b;
    const part = (
      x: number,
      h: number,
      w: number,
      t: number,
      color: string | T.Material,
      l = 5.23,
      z = 0,
      pitch = 0
    ) => {
      const v = point(x, h, z);
      target.box(color, v[0], v[1], v[2], w, t, l, p.yaw, pitch);
    };
    const tree = (x: number, z: number, h: number) => {
      const [a, f, c] = point(x, y, z);
      const primary = pick(greens);
      b.add(k.pole, "#79442b", a, f + h * 0.364, c, h * 0.066, h * 0.798, h * 0.066);
      for (let n = 0; n < 7; n++) {
        const ang = n * 2.4,
          r = n === 6 ? 0 : h * 0.208;
        const tx = a + Math.cos(ang) * r,
          tz = c + Math.sin(ang) * r,
          ty = f + h * (0.68 + n * 0.044);
        if (n < 4) b.beam("#81513b", [a, f + h * 0.43, c], [tx, ty, tz], h * 0.042);
        const size = h * (0.36 + rand() * 0.24);
        b.ball(n % 3 ? primary : pick(greens.slice(0, 5)), tx, ty, tz, size, size * 0.946, size);
      }
      b.shadow(a, f + 0.09, c, h * 0.8);
    };
    // Slotted suspension beam and flange plates.
    part(0, 4.592, 1.443, 1.312, "#769099", 5.19, 0, p.pitch);
    for (const s of [-1, 1]) {
      part(s * 0.477, 3.917, 0.533, 0.173, "#365967", 5.13, 0, p.pitch);
      part(s * 0.719, 4.036, 0.085, 0.124, "#b8d7d4", 5.13, 0, p.pitch);
      for (const z of [-1.66, 0, 1.66]) part(s * 0.759, 4.594 - z * p.pitch, 0.16, 1.223, "#adc7c6", 0.096, z, p.pitch);
      part(s * 0.452, 3.801, 0.059, 0.061, "#d3dacf", 5.13, 0, p.pitch);
    }
    // The line is mostly single guideway. Passing bays split before the
    // island platforms and taper back to one beam beyond the station.
    if (loop >= 0 && !tunnel) {
      const bay = (at: number) => {
        const gap = Math.max(0, Math.abs(at - stations[loop].at) - 31);
        const q = pose(at),
          offset = sideAt(loop) * 7.41 * (0.5 + 0.5 * Math.cos(Math.PI * Math.min(1, gap / 84)));
        return { x: q.x + Math.cos(q.yaw) * offset, z: q.z - Math.sin(q.yaw) * offset, y: q.y };
      };
      const a = bay(d - 2.5),
        c = bay(d + 2.5);
      const angle = Math.atan2(c.x - a.x, c.z - a.z);
      const size = Math.hypot(c.x - a.x, c.z - a.z) + 0.09;
      if (Math.abs(d - stations[loop].at) < 102) {
        const x = (c.x + a.x) * 0.5,
          z = (c.z + a.z) * 0.5;
        b.box("#70959c", x, p.y + 4.581, z, 1.437, 1.29, size, angle, p.pitch);
        b.box("#214757", x, p.y + 3.902, z, 1.184, 0.136, size, angle, p.pitch);
        if (j % 6 === 0) {
          const side = sideAt(loop);
          part(1.496 * side, 5.573, 14.85, 0.779, "#69989d", 1.133);
          const pier = point(-5.49 * side, 0);
          b.add(k.pole, "#c7d8d0", pier[0], p.y + (y + 5.38) / 2, pier[2], 1.001, 5.51 - y, 1.001);
          part(-5.49 * side, 4.758, 1.15, 1.12, "#639492", 1.128);
          b.beam("#6e9595", point(-5.49 * side, 2.813), point(-2.62 * side, 5.382), 0.415);
        }
      }
    }
    // The first 122 metres north of the terminus run above the existing
    // park. Avoid generating a second town through the rides and concourse.
    if (d < 195) continue;
    if (tunnel) {
      part(0, 5.858, 8.61, 1.008, "#3b3538");
      part(0, -2.132, 8.5, 1.11, "#433634");
      for (const s of [-1, 1]) {
        part(s * 3.82, 1.69, 1.02, 7.32, "#684b43");
        part(s * 3.241, 0.233, 0.194, 0.228, metal);
        part(s * 3.21, 2.974, 0.123, 0.197, paints.lamp, 2.278);
        part(s * 3.272, 1.658, 0.237, 6.772, "#463d39", 0.184);
        part(s * 2.62, -1.246, 0.242, 0.19, metal);
      }
      continue;
    }
    const slope = p.pitch + Math.atan(street ? 0.0345 * Math.cos(d * 0.023) : -0.02356 * Math.sin(d * 0.019));
    part(0, y - 1.496, 139, 2.042, "#93ac42", 8.62, 0, slope);
    for (const s of [-1, 1]) part(s * 12.11, y - 0.458, 14.07, 0.838, "#aabc48", 6.25, 0, slope);
    // The side street is 6.73 m wide. Reserve its neighboring five-metre
    // cells as well, or a building centered one cell away overhangs the road.
    const crossCell = 8;
    const cross = j === crossCell && street && !station;
    if (street) {
      part(0, y - 0.33, 9.02, 0.69, "#676676", 5.46, 0, slope);
      part(0, y + 0.046, 0.133, 0.032, "#ffae4c", 4.28, 0, slope);
      if (cross) {
        part(0, y - 0.184, 60, 0.619, "#72737a", 6.73);
        for (let n = -4; n <= 4; n++) part(n * 0.93, y + 0.158, 0.526, 0.041, ivory, 2.163);
      }
    } else part(0, y - 0.046, 4.932, 0.227, "#df9e57");
    for (const s of [-1, 1]) {
      if (street) {
        part(s * 4.24, y + 0.043, 0.088, 0.031, ivory, 5.214, 0, slope);
        if (!cross) {
          part(s * 5.441, y, 0.93, 0.323, "#ecd4a7");
          part(s * 4.686, y + 0.556, 0.081, 0.128, ivory);
          part(s * 4.686, y + 0.43, 0.122, 0.77, metal, 0.128);
        }
      }
      if (cross) continue;
      if (trees || j % 3 === 2) {
        const x = s * ((station ? 9.5 : 6.9) + rand() * 2);
        if (rand() < (trees ? 0.95 : 0.745)) tree(x, 0, trees ? 9 + rand() * 6 : 4.6 + rand() * 4.85);
        for (let n = 0; n < 4; n++) {
          const [a, f, c] = point(s * (trees ? 4.736 : 5.925), y + 0.581, n - 2);
          b.add(k.rock, pick(greens), a, f, c, 1.488, 1.198, 1.736);
        }
      }
      if (trees) {
        tree(s * (16 + rand() * 9), 0, 12 + rand() * 11);
        const v = point(s * 27, y, 0);
        b.add(k.rock, "#58914b", v[0], v[1], v[2], 27, 29, 21);
        if (!street) part(s * 3.754, y + 0.552, 0.167, 1.286, "#9f9d90");
      } else if (j % 3 === 0 && (!street || Math.abs(j - crossCell) > 1)) {
        const x = s * (12.85 + rand() * 2.2),
          front = x - s * 4.486;
        const h = urban ? 8.68 + rand() * 4.314 : 5.871 + rand() * 2.257;
        const facade = pick(paints.walls),
          pl = pick(plaster),
          roof = pick(roofColors);
        const commercial = (urban && rand() < 0.73) || rand() < 0.253;
        const styles = commercial ? ["Books", "Bakery", "Radio"] : ["TeaHouse", "Villa", "Studio"];
        const model = styles[(i * 5 + j / 3 + (s > 0 ? 1 : 0)) % styles.length];
        const site = scenery.site("transit", model, frontages.group, b.group);
        const [u, v, w] = point(x, y);
        site.position.set(u, v, w);
        site.rotation.y = p.yaw - s * Math.PI / 2;
        site.scale.set(1, h / (commercial ? 9.1 : 6.1), 1.07);
        target = frontages;
        if (commercial) {
          part(x, y + h * 0.5, 8.958, h, facade, 10.487);
          part(x, y + h + 0.104, 9.35, 0.357, pl, 10.81);
          part(x, y + h + 0.428, 8.98, 0.219, roof, 10.46);
          part(x + s * 2.117, y + h + 1.198, 2.462, 1.84, pl, 3.389);
          for (let f = 0; f < 3; f++) {
            part(front - s * 0.436, y + (f * h) / 3 + 0.103, 1.279, 0.224, pl, 10.852);
            if (f) {
              part(front - s * 0.965, y + (f * h) / 3 + 0.726, 0.087, 0.763, metal, 10.862);
              part(front - s * 0.965, y + (f * h) / 3 + 1.132, 0.136, 0.098, pl, 10.888);
              for (let a = -4; a <= 4; a += 2)
                part(front - s * 0.961, y + (f * h) / 3 + 0.656, 0.093, 0.966, ink, 0.058, a);
            }
          }
          part(front - s * 0.127, y + 2.541, 0.24, 1.03, pick(paints.shops), 5.439);
          part(front - s * 0.737, y + 1.96, 1.553, 0.153, roof, 6.268);
          const sign = point(front - s * 0.595, y + h * 0.719, -4);
          frontages.box(pick(paints.shops), sign[0], sign[1], sign[2], 3.456, 0.972, 0.222, p.yaw, 0, (s * Math.PI) / 2);
        } else {
          part(x, y + h * 0.5, 8.98, h, pl, 9.41);
          for (const t of [-1, 1]) {
            part(x, y + h + 0.841, 9.846, 0.327, roof, 5.882, t * 2.574, t * 0.396);
            part(x, y + h - 1.707, 6.94, 1.482, glass, 0.13, t * 4.732);
            for (const l of [-3.366, 0, 3.366]) part(x + l, y + h - 1.688, 0.117, 1.543, ivory, 0.11, t * 4.808);
            for (let q = 0; q < 2; q++) {
              part(front, y + h - 1.694 - q * 3, 0.12, 1.739, glass, 3.045, t * 2.069);
              part(front - s * 0.082, y + h - 1.694 - q * 3, 0.107, 1.744, ivory, 0.108, t * 2.069);
              part(front - s * 0.143, y + h - 2.596 - q * 3, 0.654, 0.134, pl, 3.379, t * 2.069);
            }
          }
          for (let q = 0; q < 9; q++) part(x, y + h + 0.206 * q, 8.851, 0.239, pl, 9 - q * 0.986);
          part(front - s * 0.685, y + 0.648, 1.187, 1.301, "#c5b89a", 9.282);
        }
        target = b;
      }
      if (j % 4 === 0 && !trees) {
        const h = 7.831 + rand() * 9.416;
        part(s * 28, y + h * 0.5, 15.46, h, pick(paints.walls), 17.937);
        part(s * 28, y + h, 15.783, 0.513, pick(plaster), 18.345);
      }
      if (!tunnel && !station && j % 4 === 0) {
        const x = s * (street ? 6.4 : 4.734),
          v = point(x, 2.693);
        b.add(k.pole, "#69645d", v[0], p.y + (y + 3.487) / 2, v[2], 0.221, 3.487 - y, 0.221);
        part(x, 2.82, 1.327, 0.112, ink, 0.127);
        part(x + 0.152, 1.536, 0.562, 0.818, "#9aafad", 0.46);
        for (let n = 0; n < 3; n++) {
          const a = point(x - 0.5 + n * 0.5, 2.961);
          const q = pose(d + 20);
          const mid = [
            (a[0] + q.x + (x - 0.5 + n * 0.5) * Math.cos(q.yaw)) * 0.5,
            (a[1] + q.y + 2.961) * 0.5 - 0.664,
            (a[2] + q.z - (x - 0.5 + n * 0.5) * Math.sin(q.yaw)) * 0.5,
          ];
          b.beam(ink, a, mid, 0.034);
          b.beam(
            ink,
            mid,
            [q.x + (x - 0.5 + n * 0.5) * Math.cos(q.yaw), q.y + 2.961, q.z - (x - 0.5 + n * 0.5) * Math.sin(q.yaw)],
            0.034
          );
        }
      }
    }
    if (j % 6 === 1 && loop < 0) {
      const support = station ? -sideAt(platform) : 1;
      const v = point(support * 5.419, 0);
      b.add(k.pole, "#c3d2ca", v[0], p.y + (y + 5.428) / 2, v[2], 1.112, 5.428 - y, 1.112);
      part(support * 2.386, 5.548, 7.316, 1.018, "#56858b", 1.585);
      part(support * 2.384, 6.087, 7.426, 0.113, ivory, 1.724);
      part(support * 5.423, y + 0.817, 1.461, 1.939, "#b8ae99", 1.528);
    }
    if (street && !cross && rand() < 0.191) {
      const x = rand() > 0.5 ? 2.13 : -2.13,
        color = pick(paint);
      part(x, y + 0.592, 1.876, 0.79, color, 4.161);
      part(x, y + 1.25, 1.762, 0.566, glass, 2.72);
      part(x, y + 1.579, 1.821, 0.167, color, 2.834);
      for (const side of [-1, 1])
        for (const t of [-1, 1]) {
          part(x + 0.761 * t, y + 0.341, 0.341, 0.657, ink, 0.702, side * 1.314);
          part(x + 0.611 * t, y + 0.659, 0.396, 0.184, t === side ? ivory : "#e6442b", 0.069, side * 2.086);
        }
    }
  }
  frontages.finish(56);
  return b.finish(56);
}
