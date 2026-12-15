import * as T from "three";
import { Obstacle, randomSequence } from "./map";
import { mountainCenter, mover } from "./peopleMover";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, metal, texture } from "./shapes";
import { visitor } from "./visitors";

const blue = "#164471",
  gold = "#f98937",
  tau = 2 * Math.PI;

// The PeopleMover looks down into two lobbies on either side of the avenue.
// Keep the show floors, columns and light fittings outside the vehicle sweep.
export function galleries(b: Batch, obstacles: Obstacle[], models: Scenery) {
  const light = new T.MeshBasicMaterial({ color: "#fff0bb" });
  const cool = new T.MeshBasicMaterial({ color: "#86dfff" });
  const samples = mover.getSpacedPoints(900);
  for (const north of [true, false]) {
    const z = north ? -53.9 : -24.6,
      depth = north ? 13.8 : 24;
    const fallback = new Batch(b.kit);
    fallback.box(blue, 0, 1.86, 0, 29.5, 3.72, depth);
    fallback.box(ivory, 0, 8.4, 0, 30.5, 0.55, depth + 1);
    fallback.sign(north ? "CIRCLE-VISION 360°" : "STAR TOURS", 0, 3.24, depth / 2 + 0.04, 10, 0.92, blue);
    const hall = models.site("tomorrowland", north ? "CircleVision" : "StarTerminal", fallback.finish());
    hall.position.set(377.8, 0, z);
    if (!north) hall.rotation.y = Math.PI;
    b.group.add(hall);
    obstacles.push({ x: 377.8, z, w: 14.94, d: depth / 2 + 0.45, overhang: 0.49 });
    for (const side of [-1, 1]) {
      const end = z + side * (depth / 2 - 1);
      b.box(north ? cool : light, 377.8, 8.04, end, 27.9, 0.05, 0.23);
      for (let i = 0; i < 10; i++) {
        const x = 364.7 + i * 2.91;
        b.box(metal, x, 8.02, z, 0.14, 0.12, depth);
        if (samples.some((p) => Math.hypot(x - p.x, end - p.z) < 2.27)) continue;
        b.cylinder(ivory, x, 5.96, end, 0.15, 4.14);
      }
    }
    for (let j = 0; j < 4; j++) visitor(b, 374 + j * 0.79, 0.08, north ? -46 : -37.89, north ? Math.PI : 0, j);
  }
  // Boarding hall with the shuttle on a maintenance cradle, overhead services
  // and switchback queue. The second bend looks down into the shop.
  const craft = new Batch(b.kit);
  craft.round("#c3cbd1", 0, 0, 0, 4.7, 1.89, 6.28, 0.53);
  craft.round(blue, 0, 0.05, 2.64, 4.13, 1.19, 1.51, 0.47);
  craft.round("#162a47", 0, 0.47, 3.24, 3.11, 0.52, 0.49, 0.13);
  for (const s of [-1, 1]) {
    craft.box(ivory, s * 0.72, 0.46, 3.492, 0.073, 0.5, 0.052);
    craft.box(light, s * 1.66, -0.18, 3.387, 0.36, 0.16, 0.05);
    craft.box(blue, s * 2.341, 0.24, 0, 0.107, 0.59, 5.212);
    for (let i = 0; i < 5; i++) craft.box(ink, s * 2.4, 0.23, 1.97 - i * 0.92, 0.056, 0.39, 0.578);
    for (const d of [-1, 1]) craft.beam(metal, [s * 1.43, -0.72, d * 1.73], [s * 1.97, -1.64, d * 2.12], 0.237);
  }
  craft.group.position.set(370.8, 5.55, -22.41);
  craft.group.rotation.y = -2.72;
  b.group.add(craft.finish());
  for (let i = 0; i < 5; i++) {
    const x = 375.72 + i * 0.97;
    b.box(blue, x, 4.65, -21, 0.06, 0.08, 6.65);
    for (let j = -1; j <= 1; j++) b.cylinder(metal, x, 4.22, -21 + j * 3.28, 0.062, 0.9);
    visitor(b, x + 0.37, 3.87, -20.42 + (i % 3), Math.PI, i);
  }
  for (let j = 0; j < 4; j++) {
    const x = 382.14 + j * 1.45;
    b.box(blue, x, 4.33, -26.18, 1.32, 0.93, 2.5);
    b.box(ivory, x, 4.83, -26.18, 1.39, 0.13, 2.56);
    for (let i = 0; i < 4; i++) {
      const c = [gold, blue, "#48b9ac", "#e3c453"][(i + j) % 4];
      b.box(c, x, 5.09, -27.03 + i * 0.584, 0.62, 0.37, 0.52);
      b.box(light, x, 5.12, -26.76 + i * 0.584, 0.43, 0.109, 0.026);
    }
  }
  // A continuous mountain panorama behind the nine projection masks.
  const view = texture(2304, 320, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 320);
    sky.addColorStop(0, "#34567f");
    sky.addColorStop(0.54, "#fbd4a4");
    sky.addColorStop(0.74, "#fe976f");
    sky.addColorStop(1, "#586c9c");
    c.fillStyle = sky;
    c.fillRect(0, 0, 2304, 320);
    c.fillStyle = "#fff3be";
    c.beginPath();
    c.arc(642, 124, 48, 0, tau);
    c.fill();
    for (let n = 0; n < 5; n++) {
      c.fillStyle = ["#b28a88", "#926d7a", "#645f78", "#394c6b", "#152d44"][n];
      c.beginPath();
      c.moveTo(0, 320);
      for (let i = 0; i <= 2304; i += 4) {
        const a = (i * tau) / 2304;
        c.lineTo(
          i,
          131 +
            n * 35 +
            Math.sin(a * (3 + n)) * 46 +
            Math.cos(a * 12 + n) * 18 +
            Math.sin(a * 38 + n) * 9 +
            Math.sin(a * 112 + n) * 5
        );
      }
      c.lineTo(2304, 320);
      c.fill();
    }
    for (let i = 0; i < 9; i++) {
      c.fillStyle = "#09182d";
      c.fillRect(i * 256, 0, 9, 320);
    }
  });
  b.add(b.kit.plane, new T.MeshBasicMaterial({ map: view }), 377.8, 6, -60.62, 29, 3.82, 1);
  for (let i = 0; i < 16; i++) {
    const x = 364.9 + i * 1.68;
    b.box("#b05133", x, 4.16, -48.34, 1.52, 0.58, 0.72);
    if (i % 3) visitor(b, x, 4.44, -48.3, Math.PI, i, true);
  }
  // The track curls around the rear of the Carousel Theater. The projection
  // walls follow that arc and open onto the upper level of the Skyway.
  const x = 424,
    z = -39;
  b.cylinder("#365e7c", x, 1.94, z, 21.96, 3.9);
  b.cylinder(ivory, x, 3.77, z, 23, 0.43);
  b.cylinder(blue, x, 6.1, z, 15, 4.6);
  for (let j = 0; j < 48; j++) {
    const a = (j * tau) / 48;
    const xx = x + 7.55 * Math.sin(a),
      zz = z + 7.55 * Math.cos(a);
    b.box(j % 4 < 2 ? "#b35440" : "#c3793c", xx, 6.25, zz, 0.89, 3.98, 0.24, a);
    b.box(ivory, xx, 6.29, zz, 0.084, 4.12, 0.32, a);
  }
  b.round(blue, x, 3.18, z + 11.14, 12.31, 1.43, 0.4, 0.15);
  b.sign("CAROUSEL THEATER", x, 3.21, z + 11.36, 11.97, 1.19, blue);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const xx = x + side * (2.9 + j * 1.5);
      b.box("#265174", xx, 1.33, z + 10.84, 1.45, 2.66, 0.46);
      b.box(metal, xx, 1.36, z + 11.089, 0.052, 2.6, 0.04);
    }
  }
  for (let i = 0; i < 56; i++) {
    const a = (i * tau) / 56;
    b.box(ivory, x + 11.02 * Math.sin(a), 2, z + 11.02 * Math.cos(a), 0.194, 3.98, 0.31, a);
    if (i % 2 === 0) b.box(light, x + 11.18 * Math.sin(a), 3.17, z + 11.18 * Math.cos(a), 0.93, 0.088, 0.11, a);
  }
  for (const [y, d, h, c] of [
    [8.61, 20.14, 0.44, blue],
    [8.99, 21, 0.32, ivory],
    [9.27, 19, 0.31, gold],
    [9.63, 16, 0.44, ivory],
    [9.97, 11, 0.26, blue],
  ] as const)
    b.cylinder(c, x, y, z, d, h);
  for (let i = -8; i <= 8; i++) {
    const d = 11 / 17;
    obstacles.push({
      x,
      z: z + i * d * 2,
      w: Math.sqrt(121 - (Math.max(0, 2 * Math.abs(i) - 1) * d) ** 2) + 0.2,
      d: d + 0.12,
      overhang: 0.26,
    });
  }
  // Elevated station with paired cable sheaves and an empty gondola at the dock.
  b.box("#528eb0", 430.5, 1.65, -51.58, 7.88, 3.3, 3.39);
  b.box(ivory, 430.5, 3.37, -51.58, 8.21, 0.17, 3.7);
  obstacles.push({ x: 430.5, z: -51.58, w: 3.96, d: 1.7, overhang: 0.24 });
  for (let i = 0; i < 2; i++) {
    const x = 428.4 + i * 2.56;
    b.round(i ? gold : "#3797c8", x, 3.98, -51.74, 1.78, 0.98, 1.68, 0.31);
    b.round(ivory, x, 4.99, -51.74, 1.83, 0.14, 1.7, 0.062);
    for (const s of [-1, 1]) b.cylinder(metal, x + s * 0.71, 4.65, -51.74, 0.058, 0.78);
  }
  // The crossing over Mission to Mars belongs to the eastern show building.
  b.box("#38607b", 405.84, 1.9, -8.24, 6.8, 3.8, 16.44);
  b.box(ivory, 405.84, 3.82, -8.24, 7.1, 0.23, 16.74);
  obstacles.push({ x: 405.84, z: -8.24, w: 3.45, d: 8.25, overhang: 0.27 });
  b.sign("MISSION TO MARS", 409.27, 2.87, -11, 8.57, 0.86, blue, ivory, Math.PI / 2);
  // Join the rocket plaza to the station with the same surface under the cars.
  b.box("#efc391", 408, 0.021, -27.6, 25, 0.08, 11.1);
  b.box("#efc391", 400, 0.025, -37, 14.3, 0.082, 17.1);

  return mountainWindow(b, light);
}

// A second viewing gallery inside the shell, separate from the full-size
// coaster scene. The passing train follows its own continuous banked helix.
function mountainWindow(b: Batch, light: T.Material) {
  const { x, z } = mountainCenter;
  const dark = new T.MeshBasicMaterial({ color: "#03071a" });
  const random = randomSequence(1987);
  b.cylinder(dark, x, 4.14, z, 31.96, 0.098);
  const sky = texture(2048, 256, (c) => {
    c.fillStyle = "#03071a";
    c.fillRect(0, 0, 2048, 256);
    for (let j = 0; j < 1310; j++) {
      const x = 2048 * random(),
        y = 256 * random(),
        r = random() ** 6 * 2 + 0.3;
      c.fillStyle = j % 5 ? "#bfdfff" : "#fff3d5";
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      c.fill();
      if (r > 2) {
        c.fillRect(x - 4, y - 0.4, 8, 0.8);
        c.fillRect(x - 0.4, y - 5, 0.8, 10);
      }
    }
  });

  const wall = new T.MeshBasicMaterial({ map: sky, side: T.BackSide });
  // Leave the mapped entry and exit apertures open.
  for (const [a, l] of [
    [0, 1.16],
    [1.81, 1.66],
    [4.06, 2.23],
  ]) {
    b.add(new T.CylinderGeometry(15.73, 15.73, 3.42, 64, 1, true, a, l), wall, x, 5.81, z);
  }

  b.cylinder(dark, x, 7.49, z, 31.96, 0.081);
  const stars = [];
  for (let i = 0; i < 620; i++) {
    const a = random() * tau,
      r = Math.sqrt(random()) * 9.36;
    stars.push(x + r * Math.sin(a), 4.26 + random() * 3.08, z + r * Math.cos(a));
  }
  b.group.add(
    new T.Points(
      new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(stars, 3)),
      new T.PointsMaterial({ color: "#bbeafe", size: 0.043 })
    )
  );
  const orbit = new T.CatmullRomCurve3(
    Array.from({ length: 40 }, (_, i) => {
      const a = (i * tau) / 40;
      return new T.Vector3(x + 7.42 * Math.cos(a), 5.39 + 0.77 * Math.sin(2 * a), z + 7.42 * Math.sin(a));
    }),
    true
  );
  b.group.add(new T.Mesh(new T.TubeGeometry(orbit, 128, 0.06, 6, true), new T.MeshBasicMaterial({ color: "#273c70" })));
  const cars = Array.from({ length: 3 }, () => {
    const rocket = new Batch(b.kit, false);
    rocket.round("#9eafcf", 0, 0.23, 0, 1.03, 0.45, 1.6, 0.16);
    for (const s of [-1, 1]) {
      rocket.box(light, s * 0.326, 0.284, 0.797, 0.193, 0.117, 0.051);
      rocket.box("#2665b9", s * 0.51, 0.26, 0, 0.036, 0.097, 1.28);
    }
    b.group.add(rocket.finish());
    return rocket.group;
  });
  return (time: number) => {
    for (let i = 0; i < cars.length; i++) {
      const g = cars[i];
      const t = (1 + time * 0.191 - i * 0.042) % 1;
      g.position.copy(orbit.getPointAt(t));
      g.lookAt(orbit.getPointAt((t + 0.01) % 1));
      g.rotateZ(0.27);
    }
  };
}
