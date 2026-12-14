import * as T from "three";

import { autopia, east, south } from "./anaheim";
import { depot } from "./depot";
import { gardens } from "./gardens";
import { ribbon } from "./land";
import { clamp, Obstacle, randomSequence } from "./map";
import { rocket } from "./mountain";
import { carPitch, discoveries, onShopWalk, Park, rides } from "./park";
import { pilot } from "./pilot";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, metal, Palette, wood } from "./shapes";
import { markSeven } from "./streamliner";

const orange = "#f05327",
  teal = "#118a88",
  gold = "#ffb62b",
  blue = "#203852",
  half = Math.PI / 2;
const point = (path: T.CatmullRomCurve3, t: number) => path.getPointAt((t + 1) % 1);

function peopleCar(k: Palette) {
  const b = new Batch(k),
    color = "#ffcd36",
    trim = "#dcb044";
  b.round(ink, 0, 0.165, 0, 1.442, 0.25, 2.69, 0.119);
  b.round(color, 0, 0.412, 0, 1.97, 0.638, 2.791, 0.276);
  b.round(color, 0, 0.696, 0, 1.951, 0.635, 2.743, 0.254);
  b.round("#c48d3d", 0, 0.872, 0, 1.767, 0.318, 2.418, 0.102);
  for (const a of [-1, 1]) {
    b.round("#e6bc74", 0, 0.897, a * 0.76, 1.731, 0.153, 0.696, 0.073);
    b.round("#d1a167", 0, 1.078, a * 1.064, 1.699, 0.471, 0.152, 0.069);
    b.round(color, 0, 0.782, a * 1.235, 1.817, 0.704, 0.24, 0.111);
    b.beam(k.chrome, [-0.913, 1.197, a * 1.242], [0.913, 1.197, a * 1.242], 0.028);
    b.beam(k.chrome, [-0.94, 1.416, a * 1.242], [0.94, 1.416, a * 1.242], 0.029);
    for (const s of [-1, 1]) {
      b.beam(k.chrome, [a * 0.826, 0.936, s * 0.983], [a * 0.826, 2.037, s * 1.072], 0.061);
      b.beam(k.chrome, [a * 0.825, 1.091, s * 1.037], [a * 0.914, 1.417, s * 1.242], 0.026);
      b.beam(k.chrome, [a * 0.643, 0.194, s * 1.309], [a * 0.708, 0.733, s * 1.395], 0.027);
      b.beam(k.chrome, [a * 0.708, 0.733, s * 1.395], [a * 0.675, 1.086, s * 1.32], 0.026);
      b.round(color, a * 0.895, 0.764, s * 0.883, 0.184, 0.764, 0.704, 0.092);
      b.round("#195348", a * 0.978, 0.419, s * 1.01, 0.048, 0.078, 0.273, 0.023);
    }
    const gate = new Batch(k);
    gate.round(color, a * 0.929, 1.011, 0, 0.154, 0.338, 1.056, 0.072);
    for (const h of [1.201, 1.413]) gate.beam(k.chrome, [a * 0.909, h, -1.233], [a * 0.909, h, 1.233], 0.027);
    for (const n of [-1, 1]) gate.beam(k.chrome, [a * 0.905, 1.112, n * 0.483], [a * 0.905, 1.414, n * 0.534], 0.025);
    gate.group.name = "gate";
    b.group.add(gate.finish());
  }
  b.round("#f9f6e9", 0, 2.056, 0, 2.073, 0.164, 2.947, 0.08);
  for (let j = -2; j <= 2; j++) b.round("#fffcf1", j * 0.396, 2.117, 0, 0.465, 0.172, 2.863, 0.085);
  b.round(trim, 0, 1.969, 0, 2.053, 0.033, 2.937, 0.015);
  return b.finish();
}
function track(b: Batch, id: number, obstacles: Obstacle[]) {
  const others = rides.flatMap(({ path }, i) => (i === 1 ? [] : path.getSpacedPoints(Math.ceil(path.getLength()))));
  const path = rides[id].path,
    n = Math.ceil(path.getLength() / 1.45);
  for (let j = 0; j < n; j++) {
    const p = path.getPointAt(j / n),
      q = path.getPointAt((j + 1) / n);
    const angle = Math.atan2(q.x - p.x, q.z - p.z),
      pitch = -Math.asin((q.y - p.y) / q.distanceTo(p));
    const x = (p.x + q.x) / 2,
      z = (p.z + q.z) / 2,
      y = (p.y + q.y) / 2;
    const part = (paint: string, offset: number, lift: number, w: number, h: number) => {
      b.box(
        paint,
        x + offset * Math.cos(angle),
        y + lift,
        z - offset * Math.sin(angle),
        w,
        h,
        p.distanceTo(q) + 0.127,
        angle,
        pitch
      );
    };
    part("#bfc7bc", 0, -0.464, id === 0 ? 1.958 : 0.746, 0.805);
    if (id === 0) part("#429aaf", 0, -0.467, 1.992, 0.179);
    else {
      part("#7f909a", 0, -0.784, 0.764, 0.054);
      part("#e2e1d6", 0, -0.129, 0.775, 0.093);
    }
    if (id === 0) for (const a of [-1, 1]) part(ivory, a * 0.714, -0.028, 0.134, 0.131);

    if (j % 7 === 0) {
      if (others.some((p) => p.y < y - 1.5 && Math.hypot(p.x - x, p.z - z) < 2.43)) continue;
      if (Math.hypot(x - 475, z + 7) < 29 || Math.abs(x - 554) < 5 || Math.abs(z - 36) < 6 || Math.abs(z + 42) < 5)
        continue;
      if (id === 2 && x > 490 && j % 14 !== 0) continue;
      if (x > 321 && x < 344 && Math.abs(z - 38) < 9) continue;
      if (id === 0 && x > 495 && z < -50 && j % 14 !== 0) continue;
      if (Math.abs(z - 42) < 6 || Math.abs(x - 208) < 6) continue;
      b.add(b.kit.pole, ivory, x, (y - 0.775) * 0.5, z, 0.617, y - 0.775, 0.617);
      b.box(teal, x, y - 1, z, 1.763, 0.427, 1.021, angle);
      b.box(blue, x, 0.362, z, 0.869, 0.724, 0.858);
      obstacles.push({ x, z, w: 0.42, d: 0.42 });
    }
  }
}

function station(b: Batch) {
  const { x, z } = discoveries[0],
    y = 5;
  b.cylinder(blue, x, y - 0.643, z, 10.594, 0.799);
  b.cylinder(ivory, x, y - 0.172, z, 10.327, 0.248);
  b.cylinder(teal, x, y + 2.941, z, 11.715, 0.377);
  b.cylinder(ivory, x, y + 3.216, z, 10.262, 0.342);
  for (let j = 0; j < 3; j++) b.cylinder([orange, ivory, teal][j], x, y + 3.6 + j * 0.725, z, 6.416 - j * 1.25, 0.717);
  b.add(b.kit.cone, gold, x, y + 9.074, z, 1.392, 8.82, 1.392);
  b.cylinder(blue, x, y * 0.434, z, 2.241, y * 0.855);
  for (let j = 0; j < 4; j++) b.cylinder(teal, x, 1 + j * 0.758, z, 2.413, 0.166);
  b.sign("PEOPLEMOVER", x, 2.798, z + 1.277, 5.43, 0.994, blue, ivory);

  const f = z + 2.244;
  b.box(blue, x, 0.733, f, 1.487, 1.442, 0.679);
  b.box(metal, x, 1.433, f, 1.571, 0.133, 0.778, 0, 0.19);
  for (let i = -2; i <= 2; i++)
    b.cylinder([orange, gold, teal, ivory, orange][i + 2], x + i * 0.246, 1.562, f, 0.142, 0.086);
}

function exhibits(b: Batch, obstacles: Obstacle[], glow: T.Material) {
  // Open-sided show buildings straddle the elevated PeopleMover.
  for (const [u, v, r, color] of [
    [1534, 702, 7.38, "#417ec0"],
    [1698, 646, 11, "#118d91"],
    [1541, 602, 3.27, "#b64834"],
  ] as const) {
    const x = east(u),
      z = south(v);
    const raise = u === 1698 ? 3.986 : 0;
    b.cylinder(blue, x, 2.001, z, r * 2, 3.99);
    b.cylinder(color, x, 8.138 + raise, z, r * 2.13, 0.731);
    b.cylinder(ivory, x, 8.729 + raise, z, r * 1.978, 0.463);
    b.cylinder(blue, x, 9.319 + raise, z, r * 1.495, 0.715);
    b.cylinder(glow, x, 9.727 + raise, z, r * 1.511, 0.131);
    obstacles.push({ x, z, w: r * 0.8, d: r * 0.8 });
    for (let j = 0; j < 24; j++) {
      const a = (j * Math.PI) / 12,
        xx = x + Math.sin(a) * r,
        zz = z + Math.cos(a) * r;
      b.box(ivory, xx, 2.135, zz, 0.218, 4.147, 0.187, a);
      b.box(glow, xx, 7.803 + raise, zz, 0.168, 0.262, 0.257, a);
      if (u === 1698 && j % 4 === 0) {
        const h = 1 + (j % 5) * 0.353;
        b.box(metal, x + Math.sin(a) * (2 + (j % 3)), 4.11 + h / 2, z + Math.cos(a) * (2 + (j % 3)), 0.631, h, 0.556);
        b.ball(glow, x + Math.sin(a) * (2 + (j % 3)), 4.15 + h, z + Math.cos(a) * (2 + (j % 3)), 0.164);
      }
    }
  }
  // Miniature illuminated skyline in the progress theatre.
  const downtown = east(1698),
    theatre = south(646);
  for (let j = 0; j < 27; j++) {
    const a = j * 2.471,
      rad = 1.2 + (j % 5) * 0.65;
    const tx = downtown + Math.sin(a) * rad,
      tz = theatre + Math.cos(a) * rad,
      h = 1 + (j % 4) * 0.411;
    b.box(j % 2 ? blue : ivory, tx, 4.186 + h * 0.5, tz, 0.746, h, 0.739);
    for (let r = 0; r < 4; r++) b.box(glow, tx, 4.34 + h * 0.195 * r, tz, 0.751, 0.047, 0.747);
  }
  for (let n = 0; n < 9; n++) {
    const a = (n * Math.PI * 2) / 9;
    b.add(
      b.kit.rock,
      n % 2 ? ivory : gold,
      east(1534) + 2.202 * Math.sin(a),
      6 + 0.47 * Math.cos(a * 3),
      south(702) + 2.204 * Math.cos(a),
      0.518,
      0.518,
      0.518
    );
  }
  b.ball(glow, east(1534), 6, south(702), 1.35);
  b.add(new T.TorusGeometry(2.752, 0.068, 6, 42), glow, east(1534), 6, south(702), 1, 1, 1, 0.21, 1.248);
  for (let n = 0; n < 10; n++) {
    const a = (n * Math.PI) / 5;
    b.box(
      n % 2 ? orange : teal,
      east(1541) + 1.317 * Math.sin(a),
      5.893,
      south(602) + 1.317 * Math.cos(a),
      0.771,
      2.826,
      0.124,
      a
    );
  }
}

export function attractions(scene: T.Scene, k: Palette, obstacles: Obstacle[], models: Scenery) {
  const glow = new T.MeshBasicMaterial({ color: "#ffca4f" });
  const b = new Batch(k);
  for (const i of [0, 2]) track(b, i, obstacles);
  station(b);
  const stops = [depot(k, false, obstacles), depot(k, true, obstacles)];
  for (const stop of stops) scene.add(stop.group);
  motorway(scene, b);
  exhibits(b, obstacles, glow);
  gardens(b, obstacles);
  const rand = randomSequence(12);
  const samples = rides.flatMap(({ path }) => path.getSpacedPoints(Math.ceil(path.getLength() / 2)));
  for (let j = 0; j < 485; j++) {
    const x = 325 + rand() * 244,
      z = -114 + rand() * 192;
    if (
      x < 329 ||
      (x < 338 && z > 13 && z < 33) ||
      onShopWalk(x, z) ||
      obstacles.some((o) => Math.abs(o.x - x) < o.w + 3.6 && Math.abs(o.z - z) < o.d + 3.6) ||
      Math.hypot(x - 475, z + 7) < 33 ||
      Math.abs(x - 554) < 8 ||
      Math.abs(x - 471) < 11 ||
      (x > 451 && x < 494 && z > 17 && z < 61) ||
      Math.abs(z - 36) < 9 ||
      Math.abs(z + 42) < 8 ||
      (x < 491 && z < 25 && z > -36) ||
      samples.some((p) => Math.hypot(x - p.x, z - p.z) < 3.7)
    )
      continue;
    const h = 3 + rand() * 6;
    b.add(k.pole, wood, x, h * 0.38, z, 0.355, h * 0.76, 0.355);
    b.add(
      k.rock,
      ["#3c9460", "#7eb749", "#38824a", "#4a9943"][j % 4],
      x,
      h * 0.788,
      z,
      h * 0.776,
      h * 0.776,
      h * 0.699,
      j
    );
    b.shadow(x, 0.059, z, 4.64);
    obstacles.push({ x, z, w: 0.213, d: 0.213 });
  }
  const scenery = b.finish();
  scene.add(scenery);
  const express = markSeven(k, models);
  const fleets = rides.map((_, id) =>
    id === 2
      ? express.cars.map((g) => {
          scene.add(g);
          return g;
        })
      : Array.from({ length: id === 1 ? 2 : id === 3 ? 1 : 4 }, () => {
          const g = id === 1 ? rocket(k, "#33e9ff") : id === 3 ? roadster(k) : peopleCar(k);
          scene.add(g);
          return g;
        })
  );
  const panel = pilot(k);
  fleets[2][0].add(panel.group);
  const view = new T.Object3D();
  let previous = -2;
  return {
    pick: panel.pick,
    dispose: panel.dispose,
    rearview: panel.rearview,
    update: (state: Park, camera: T.PerspectiveCamera, orbit: number, tilt: number) => {
      scenery.visible = state.id !== 1;
      panel.group.visible = state.id === 2 && state.guest && !state.passenger;
      if (panel.group.visible) panel.update(state);
      express.doors(state.dock ? 1 : -1, state.id === 2 || (state.platform && !state.inService) ? state.doorOpen : 0);
      stops.forEach((stop, i) => stop.signal(state.id === 2 && state.locked && Boolean(i) === Boolean(state.dock)));
      rides.forEach(({ path }, id) => {
        const length = path.getLength();
        const riding = state.id === id;
        if (!riding && id !== 2 && previous !== id && previous !== -2) return;
        const d = riding ? state.dock * length + state.travel : id === 2 ? state.expressDistance : 0;
        fleets[id].forEach((g, i) => {
          const t = (d - i * (id === 2 ? carPitch : id === 1 ? 4.04 : 3.08)) / length;
          const p = point(path, t),
            q = point(path, t + 1.39 / length);
          g.position.copy(p);
          view.position.copy(p);
          if (id === 2) {
            const back = point(path, t - 2.9 / length),
              front = point(path, t + 2.9 / length);
            view.lookAt(front.sub(back).add(p));
          } else view.lookAt(q);
          view.rotateY(Math.PI);
          if (id === 0) {
            for (const child of g.children)
              if (child.name === "gate") child.position.y = riding ? -state.doorOpen * 0.482 : 0;
          }
          if (id === 3 && riding) {
            const dir = path.getTangentAt((t + 1) % 1);
            g.position.x -= state.offset * dir.z;
            g.position.z += state.offset * dir.x;
            view.rotateY(-state.steering * 0.106);
            g.getObjectByName("wheel")!.rotation.z = -state.steering * 0.881;
          }
          if (id === 1) {
            g.visible = riding;
            const next = point(path, t + 3.5 / length)
                .sub(q)
                .normalize(),
              now = q.clone().sub(p).normalize();
            view.rotateZ(clamp((now.x * next.z - now.z * next.x) * 0.82, -0.48, 0.48));
          }
          g.quaternion.copy(view.quaternion);
          if (id === 2) {
            const cabin = g.getObjectByName("seats");
            if (cabin) cabin.visible = !!state.platform || (riding && (state.passenger || state.doorOpen > 0));
            if (!riding || i !== (state.passenger ? state.coach : 0)) return;
          } else if (!riding || i) return;
          if (state.guest || id === 1) {
            camera.position
              .set(
                id === 2 ? (state.passenger ? 0.235 : 0.057) : 0,
                id === 1 ? 1.586 : id === 2 ? (state.passenger ? 1.329 : 1.519) : id === 3 ? 1.163 : 1.694,
                id === 2 ? (state.passenger ? 1.173 : -1.216) : id === 1 ? -0.967 : 0.292
              )
              .applyQuaternion(g.quaternion)
              .add(g.position);
            camera.quaternion.copy(g.quaternion);
            camera.rotateY(orbit);
            camera.rotateX(tilt);
          } else {
            if (id === 2) {
              const angle = orbit + (state.dock ? -0.848 : 0.846);
              camera.position
                .set(Math.sin(angle) * 11.3, 2.033 + tilt * 5, -Math.cos(angle) * 11.3)
                .applyQuaternion(g.quaternion)
                .add(p);
              camera.lookAt(point(path, t - 4 / length).add(new T.Vector3(0, 0.83, 0)));
              return;
            }
            const angle = orbit + 1.231;
            camera.position.set(p.x + Math.sin(angle) * 7, p.y + 1.76 + tilt * 3, p.z + Math.cos(angle) * 7);
            camera.lookAt(p.x, p.y + 0.791, p.z);
          }
        });
      });
      previous = state.id;
    },
  };
}

function motorway(scene: T.Scene, b: Batch) {
  ribbon(scene, autopia, 1.694, 0.102, "#54586a");
  for (const a of [-1, 1]) {
    ribbon(scene, autopia, 0.066, 0.131, ivory, a * 1.502);
    ribbon(scene, autopia, 0.151, 0.179, "#ee9261", a * 1.719);
  }
  ribbon(scene, autopia, 0.113, 0.169, ink);
  for (const a of [-1, 1]) {
    ribbon(scene, autopia, 0.111, 0.112, "#484c59", a * 0.647);
    ribbon(scene, autopia, 0.021, 0.186, metal, a * 0.088);
  }
  const { x, z } = discoveries[8];
  for (let i = 0; i < 136; i++) {
    const p = autopia.getPointAt(i / 136),
      v = autopia.getTangentAt(i / 136);
    for (const a of [-1, 1]) {
      if (Math.hypot(p.x - x, p.z - z) < 7) continue;
      b.box(
        i % 4 ? ivory : orange,
        p.x + v.z * a * 1.856,
        0.364,
        p.z - v.x * a * 1.856,
        0.154,
        0.43,
        1.213,
        Math.atan2(v.x, v.z)
      );
    }
  }
  b.box(teal, x, 3.772, z, 9.347, 0.371, 6.84);
  b.box(ivory, x, 3.473, z, 9.268, 0.267, 6.72);
  for (const a of [-1, 1]) for (const q of [-1, 1]) b.cylinder(metal, x + a * 4.2, 1.777, z + q * 2.91, 0.184, 3.611);
  b.sign("AUTOPIA", x, 3.536, z + 3.47, 6.415, 1.275, orange);
}
function roadster(k: Palette) {
  const b = new Batch(k);
  b.round(orange, 0, 0.371, 0, 1.253, 0.446, 2.331, 0.191);
  b.round(ivory, 0, 0.251, 0, 1.267, 0.128, 2.343, 0.061);
  b.round(blue, 0, 0.623, 0.36, 1.073, 0.243, 1.164, 0.11);
  b.round("#1d343e", 0, 0.798, -0.428, 1.137, 0.232, 0.349, 0.081);
  b.round(ivory, 0, 0.744, -0.29, 1.059, 0.041, 0.096, 0.019);
  b.round("#418994", 0, 0.843, 0.787, 1.057, 0.426, 0.211, 0.089);
  for (let j = -3; j <= 3; j++) b.round("#57b2b0", j * 0.132, 0.864, 0.677, 0.121, 0.289, 0.029, 0.014);
  for (const a of [-1, 1]) {
    b.cylinder(k.chrome, a * 0.344, 0.827, -0.254, 0.162, 0.037, half);
    b.cylinder(ink, a * 0.344, 0.827, -0.232, 0.141, 0.011, half);
    for (let j = 0; j < 11; j++) {
      const ang = (j - 5) * 0.392;
      b.box(
        ivory,
        a * 0.344 + 0.056 * Math.sin(ang),
        0.827 + 0.056 * Math.cos(ang),
        -0.224,
        0.005,
        0.012,
        0.004,
        0,
        0,
        -ang
      );
    }
    b.beam(orange, [a * 0.344, 0.827, -0.22], [a * 0.373, 0.858, -0.22], 0.008);
    b.round(orange, a * 0.52, 0.658, -0.782, 0.288, 0.257, 0.84, 0.128);
    b.box(k.chrome, a * 0.52, 0.779, -0.788, 0.042, 0.021, 0.578);
  }
  for (const a of [-1, 1]) {
    b.round(orange, a * 0.571, 0.543, 0, 0.221, 0.389, 2.268, 0.099);
    b.cylinder(ivory, a * 0.399, 0.527, -1.137, 0.218, 0.107, half);
    for (const n of [-1, 1]) {
      b.cylinder(ink, a * 0.627, 0.189, n * 0.736, 0.421, 0.179, 0, half);
      b.cylinder(metal, a * 0.716, 0.189, n * 0.736, 0.246, 0.012, 0, half);
    }
  }
  const wheel = new Batch(k);
  wheel.add(new T.TorusGeometry(0.201, 0.021, 6, 24), ink, 0, 0, 0);
  for (let j = 0; j < 3; j++)
    wheel.beam(metal, [0, 0, 0], [Math.cos(j * 2.094) * 0.203, Math.sin(j * 2.094) * 0.203, 0], 0.021);
  wheel.cylinder(orange, 0, 0, 0.015, 0.113, 0.038, half);
  wheel.finish();
  wheel.group.name = "wheel";
  wheel.group.position.set(0, 0.881, -0.209);
  wheel.group.rotation.x = -0.313;
  b.group.add(wheel.group);
  return b.finish();
}
