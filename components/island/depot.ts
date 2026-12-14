import * as T from "three";

import { monorail, mover } from "./anaheim";
import { closest, Obstacle } from "./map";
import { secondStation } from "./park";
import { Batch, ink, ivory, metal, Palette } from "./shapes";

// Fit the platform edge to the beam itself. The train overhangs both sides of
// the beam, with the boarding floor just above the running surface.
export function depot(k: Palette, park: boolean, obstacles: Obstacle[]) {
  const b = new Batch(k),
    side = park ? 1 : -1,
    stop = park ? secondStation : 0;
  const steel = park ? "#497898" : "#4079a1",
    roof = park ? "#183e72" : "#225781",
    white = "#e2e3da";
  const lower = mover.getSpacedPoints(485);
  const lamps = new T.MeshBasicMaterial({ color: "#fff9c5" });
  const at = (d: number) => {
    const t = (stop + d / monorail.getLength() + 1) % 1;
    const p = monorail.getPointAt(t),
      dir = monorail.getTangentAt(t);
    const a = Math.atan2(-dir.x, -dir.z);
    const pos = (r: number, h: number) =>
      [p.x + side * r * Math.cos(a), p.y + h, p.z - side * r * Math.sin(a)] as const;
    return { pos, a };
  };
  const roofArch = (r: number) => 3.877 - 0.086 * (r - 1.25) ** 2;
  for (let j = -32; j < 5; j++) {
    const { pos, a } = at(j + 0.5);
    const block = (c: string | T.Material, r: number, y: number, w: number, h: number, d: number, roll = 0) =>
      b.box(c, ...pos(r, y), w, h, d, a, 0, roll * side);
    block("#afb8b5", 3.372, -0.207, 4.126, 0.678, 1.14);
    block("#d9d5cb", 3.399, 0.127, 4.212, 0.076, 1.126);
    block(ink, 1.387, 0.17, 0.156, 0.013, 1.07);
    for (let n = 0; n < 5; n++) {
      const pt = at(j + 0.091 + n * 0.2);
      b.box("#f8c035", ...pt.pos(1.391, 0.18), 0.131, 0.01, 0.096, pt.a);
    }
    block(steel, 5.418, 0.573, 0.074, 0.876, 1.19);
    block(metal, 5.418, 1.069, 0.095, 0.087, 1.19);
    for (let i = 0; i < 4; i++) block(metal, 5.358, 0.28 + i * 0.173, 0.046, 0.032, 1.18);
    if (j % 3 === 0) {
      block(steel, 5.19, 1.446, 0.153, 2.853, 0.153);

      const [x, y, z] = pos(3.468, -0.486);
      if (park ? closest({ x, z }, lower) > 2.18 : Math.abs(z - 38) > 8.4) {
        b.box(white, x, y * 0.5, z, 0.441, y, 0.48, a);
        obstacles.push({ x, z, w: 0.244, d: 0.244 });
      }
    }
    if (park) {
      // The low, segmented shade canopy is set back behind the exposed beam.
      block(roof, 3.446, 2.737, 4.828, 0.211, 1.337, 0.046);
      block(white, 1.056, 2.617, 0.116, 0.232, 1.183);
      block(lamps, 2.302, 2.575, 0.111, 0.041, 0.83);
      block("#306fab", -1.267, -0.917, 0.294, 0.283, 1.116);
      block("#dae0de", -0.603, -0.829, 1.722, 0.146, 1.115);
      block("#c69555", -1.429, -0.187, 0.045, 0.044, 1.13);
      if (j % 2 === 0) block("#c69555", -1.429, -0.516, 0.049, 0.711, 0.055);
    } else {
      // Downtown's open arch trusses and corrugated roof with daylight breaks.
      for (let n = 0; n < 13; n++) {
        const r = -2.341 + n * 0.663;
        const y = roofArch(r),
          slope = Math.atan(-0.172 * (r - 1.25));
        if ((j + 33) % 6 !== 0) block(roof, r, y, 0.718 / Math.cos(slope), 0.086, 1.291, slope);
        if (j % 3 === 0) {
          for (const dy of [-0.061, -0.278]) block(steel, r, y + dy, 0.714 / Math.cos(slope), 0.056, 0.077, slope);
          block(steel, r, y - 0.159, 0.039, 0.341, 0.052, n % 2 ? 0.96 : -0.96);
        }
        if (n % 3 === 0) block(steel, r, y - 0.12, 0.087, 0.134, 1.35);
      }
      if (j % 3 === 0) {
        const high = Math.abs(pos(-2.216, 0)[2] - 38) < 8.4;
        block(steel, -2.216, high ? 0.845 : -1.255, 0.194, high ? 3.482 : 7.682, 0.18);
        block(steel, -1.938, 2.148, 0.093, 1.289, 0.094, -0.714);
        block(lamps, 2.661, 3.29, 0.119, 0.053, 0.904);
        const [x, , z] = pos(-2.216, 0);
        if (high) block(steel, 0.165, -0.868, 4.941, 0.225, 0.18);
        if (!high) obstacles.push({ x, z, w: 0.142, d: 0.142 });
      }
    }
    if (j % 4 === 0) {
      block("#8b989f", 3.42, 0.169, 3.824, 0.008, 0.024);
      block("#eed48d", 2.139, 0.173, 0.812, 0.008, 0.082);
    }
    if (j % 7 === -3) {
      const [x, y, z] = pos(4.03, 2.079);
      b.box(roof, x, y + 0.15, z, 2.278, 0.491, 0.116, a);
      block(steel, 4.03, 2.478, 0.064, 0.582, 0.062);
      b.sign(
        park ? "TOMORROWLAND" : "DOWNTOWN",
        x - 0.068 * Math.sin(a),
        y + 0.15,
        z - 0.068 * Math.cos(a),
        2.19,
        0.438,
        roof,
        ivory,
        a + Math.PI
      );
    }
  }
  for (const j of park ? [-31.7, 4.87] : [-31.7]) {
    const { pos, a } = at(j);
    for (const y of [0.282, 0.542, 0.828, 1.136]) b.box(metal, ...pos(3.405, y), 3.761, 0.044, 0.05, a);
    for (let n = 0; n < 5; n++) b.box(steel, ...pos(1.513 + n * 0.953, 0.655), 0.066, 1.016, 0.068, a);
  }
  const { pos } = at(0);
  if (!park) {
    for (let j = 0; j < 2; j++) {
      const [x, , z] = at(8).pos(2.17 + j * 2.01, 0);
      b.box(steel, x, 1.092, z, 1.168, 2.116, 1.177);
      b.box("#c8e0de", x, 1.647, z + 0.601, 1.017, 0.837, 0.024);
      b.cylinder(metal, x, 2.126, z, 0.078, 2.291);
      b.add(k.cone, "#8fc982", x, 3.132, z, 2.525, 0.675, 2.525);
      for (const s of [-1, 1]) {
        for (let n = 0; n < 8; n++) b.box(roof, x + s * 0.854, 1.431, z + 0.243 * n, 0.052, 2.756, 0.065);
        b.box(steel, x + s * 0.854, 2.837, z + 0.856, 0.107, 0.141, 1.826);
      }
      obstacles.push({ x, z, w: 0.875, d: 1.67 });
    }
    b.box(roof, 331.493, 3.857, 30.02, 5.771, 1.025, 0.135);
    b.sign("MONORAIL", 331.493, 3.857, 30.102, 5.553, 0.891, roof);
    for (const s of [-1, 1]) {
      b.box(steel, 331.493 + s * 2.711, 2.119, 30, 0.162, 4.229, 0.165);
      for (let n = 0; n < 8; n++) b.box(steel, 331.493 + s * 2.711, 1.429, 30.161 + n * 0.098, 0.173, 2.658, 0.046);
    }
  } else {
    const [x, , z] = pos(7.712, 0);
    b.cylinder("#b22524", x, 2.492, z, 0.191, 4.899);
    b.ball("#edb632", x, 5.067, z, 0.886);
    for (let j = 0; j < 12; j++) {
      const r = (j * Math.PI) / 6;
      b.add(
        k.cone,
        "#fbb833",
        x + Math.cos(r) * 0.539,
        5.067 + Math.sin(r) * 0.539,
        z,
        0.162,
        0.394,
        0.159,
        0,
        0,
        r - Math.PI / 2
      );
    }
    b.box("#b92331", x, 4.016, z, 3.598, 0.713, 0.166);
    b.sign("MONORAIL", x, 4.016, z + 0.091, 3.519, 0.67, "#a22329", "#ffdf90");
    for (let j = -2; j <= 2; j++) {
      b.add(k.rock, "#49863a", x + j * 0.379, 0.741, z, 1.284, 1.834, 1.356, j);
      b.ball("#ff9954", x + j * 0.375, 1.585, z, 0.133);
    }
    obstacles.push({ x, z, w: 1.24, d: 0.664 });
    for (let j = -25; j <= 0; j += 5) {
      const { pos: q } = at(j);
      const [xx, , zz] = q(5.183, 0);
      b.cylinder(metal, xx, 1.704, zz, 0.072, 3.397);
      b.add(k.cone, roof, xx, 3.266, zz, 3.966, 1.015, 3.966);
      b.cylinder("#e6ba59", xx, 2.784, zz, 3.977, 0.083);
    }
  }
  // Two-aspect departure signal in the pilot's sightline.
  const signal = at(9);
  const [sx, sy, sz] = signal.pos(1.95, 1.377);
  b.box(ink, sx, sy, sz, 0.429, 0.881, 0.228, signal.a);
  b.box(metal, sx, sy - 1.142, sz, 0.089, 1.491, 0.106);
  const lights = ["#ff4537", "#5cffb5"].map((color, i) => {
    const m = new T.MeshBasicMaterial({ color });
    b.ball(m, sx + Math.sin(signal.a) * 0.113, sy + 0.205 - i * 0.41, sz + Math.cos(signal.a) * 0.113, 0.296);
    return m;
  });
  return {
    group: b.finish(),
    signal: (go: boolean) => {
      lights[0].color.set(go ? "#572c3a" : "#ff4035");
      lights[1].color.set(go ? "#00ffa8" : "#1a4040");
    },
  };
}
