import * as T from "three";
import { height, Obstacle, randomSequence } from "./map";
import { allotment, atLot, beds, bench, headland, headlandRail } from "./neighborhoods";
import { Batch, ink, ivory, Palette, wood } from "./shapes";

export function openPlots(scene: T.Scene, k: Palette, obstacles: Obstacle[]) {
  const rand = randomSequence(724);
  // The gap between the cottages opens onto the water. The seat faces
  // away from the road and leaves the middle of the path clear.
  const view = new Batch(k);
  view.group.position.set(headland.x, 0, headland.z);
  view.group.rotation.y = headland.yaw;
  const ground = (u: number, v: number) => {
    const p = atLot(headland, u, v);
    return height(p.x, p.z);
  };
  const y = height(bench.x, bench.z);
  for (const x of [-2.91, -0.97]) {
    for (const z of [0.12, 0.67]) view.box(ink, x, y + 0.18, z, 0.096, 0.62, 0.116);
    view.box(ink, x, y + 0.73, 0.694, 0.077, 0.65, 0.079);
  }
  for (let i = 0; i < 5; i++)
    view.box(i % 2 ? wood : "#bc7541", -1.94, y + 0.51, 0.096 + i * 0.14, 2 * bench.w, 0.085, 0.126);
  for (let i = 0; i < 3; i++) view.box("#b86c3d", -1.94, y + 0.72 + i * 0.148, 0.689, 2 * bench.w, 0.125, 0.067);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 1.54,
      z = -2.76,
      h = ground(x, z);
    view.cylinder(wood, x, h + 0.48, z, 0.168, 1.31);
    view.cylinder(ivory, x, h + 1.074, z, 0.18, 0.136);
    if (i === 5) continue;
    for (const l of [0.54, 0.973]) {
      const near = h + l,
        far = ground(x + 1.54, z) + l,
        mid = (near + far) * 0.5 - 0.137;
      view.beam("#debc89", [x, near, z], [x + 0.77, mid, z], 0.043);
      view.beam("#debc89", [x + 0.77, mid, z], [x + 1.54, far, z], 0.043);
    }
  }
  for (let i = 0; i < 15; i++) {
    const f = 5.27 - i * 0.462,
      x = 0.31 * Math.sin(i * 0.298);
    view.box(i % 3 ? "#bd9570" : "#c49d78", x, ground(x, f) - 0.057, f, 1.81, 0.173, 0.453, 0, -0.108);
  }
  for (let i = 0; i < 68; i++) {
    const x = (i % 2 ? 1 : -1) * (2.87 + rand() * 1.23),
      f = 1.42 + rand() * 3.44;
    const h = ground(x, f);
    view.add(k.rock, i % 3 ? "#638333" : "#819834", x, h + 0.15, f, 0.66, 0.42 + rand() * 0.42, 0.58, i);
    view.ball(i % 4 ? ivory : "#ffb940", x, h + 0.43, f, 0.146);
  }
  scene.add(view.finish());
  obstacles.push(bench, headlandRail, ...beds);

  // Three terraces follow the grade. Climbing tomatoes, lettuces and
  // sunflowers cast different silhouettes from the road.
  const plot = new Batch(k);
  plot.group.position.set(allotment.x, 0, allotment.z);
  plot.group.rotation.y = allotment.yaw;
  for (let i = 0; i < 17; i++) {
    const f = 5.24 - i * 0.484;
    const p = atLot(allotment, 0, f);
    plot.box(i % 2 ? "#d6b489" : "#cba879", 0, height(p.x, p.z) - 0.064, f, 1.37, 0.177, 0.487, 0, -0.098);
  }
  for (const bed of beds) {
    const { f, w, d, side } = bed,
      x = side * 2.12,
      y = height(bed.x, bed.z) + 0.354;
    plot.box("#633e30", x, y - 0.295, f, 2 * w - 0.057, 0.61, 2 * d - 0.056);
    for (const s of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const tint = j === 1 ? wood : "#bc7650";
        plot.box(tint, x, y - 0.39 + j * 0.186, f + s * d, 2 * w, 0.177, 0.068);
        plot.box(tint, x + w * s, y - 0.39 + j * 0.186, f, 0.077, 0.177, 2 * d);
      }
      for (const q of [-1, 1])
        plot.box("#784c38", x + s * (w - 0.07), y - 0.161, f + q * (d - 0.07), 0.102, 0.631, 0.102);
    }
    const tomato = f === 0;
    if (tomato) {
      for (const a of [-1, 0, 1]) plot.cylinder(wood, x + a * 1.16, y + 0.842, f, 0.076, 1.81);
      for (let j = 0; j < 3; j++) plot.box("#e6be7d", x, y + 0.61 + j * 0.477, f, 2.51, 0.049, 0.054);
    }
    for (let j = 0; j < 5; j++) {
      const u = x + (j - 2) * 0.493;
      if (f < 0 || tomato) {
        const top = y + (tomato ? 1.23 : 1.72) + rand() * 0.43;
        plot.beam("#426533", [u, y, f], [u, top, f], 0.046);
        for (let m = 0; m < 7; m++) {
          const a = m * 2.39 + j,
            v = y + (top - y) * (0.18 + m * 0.107);
          plot.add(
            k.rock,
            m % 2 ? "#4f862e" : "#87a638",
            u + 0.166 * Math.cos(a),
            v,
            f + 0.166 * Math.sin(a),
            0.48,
            0.132,
            0.229,
            -a,
            0,
            0.35
          );
          if (tomato)
            plot.ball(m % 3 ? "#db4522" : "#f08d29", u + 0.14 * Math.sin(a), v - 0.076, f + 0.209 * Math.cos(a), 0.176);
        }
        if (!tomato) {
          for (let m = 0; m < 11; m++) {
            const a = (m * 2 * Math.PI) / 11;
            plot.ball("#efab22", u + 0.164 * Math.cos(a), top + 0.164 * Math.sin(a), f, 0.125, 0.121, 0.077);
          }
          plot.ball("#673928", u, top, f, 0.266, 0.266, 0.139);
        }
      } else
        for (const q of [-1, 1]) {
          for (let m = 0; m < 6; m++) {
            const a = m * 2.39 + j;
            plot.add(
              k.rock,
              m < 3 ? "#5c953f" : "#9abb42",
              u + 0.116 * Math.cos(a),
              y + 0.126,
              f + 0.26 * q + 0.116 * Math.sin(a),
              0.198,
              0.32,
              0.217,
              -a,
              0,
              -0.6
            );
          }
        }
    }
  }
  scene.add(plot.finish());
}
