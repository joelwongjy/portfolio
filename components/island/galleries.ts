import * as T from "three";
import { Obstacle, randomSequence } from "./map";
import { mountainCenter, mover } from "./peopleMover";
import { Scenery } from "./scenery";
import { Batch, ivory, metal, texture } from "./shapes";
import { starTerminal } from "./terminal";
import { visitor } from "./visitors";

const blue = "#164471",
  gold = "#f98937",
  tau = 2 * Math.PI;

// The PeopleMover looks down into two lobbies on either side of the avenue.
// Keep the show floors, columns and light fittings outside the vehicle sweep.
export function galleries(b: Batch, obstacles: Obstacle[], models: Scenery) {
  const light = new T.MeshBasicMaterial({ color: "#fff0bb" });
  const cool = new T.MeshBasicMaterial({ color: "#86dfff" });
  const samples = mover.getSpacedPoints(3000);
  starTerminal(b, obstacles, models);
  {
    const z = -1.5,
      depth = 13.8,
      span = 53;
    const fallback = new Batch(b.kit);
    fallback.box(blue, 0, 1.86, 0, 29.5, 3.72, depth);
    fallback.box(ivory, 0, 8.4, 0, 30.5, 0.55, depth + 1);
    fallback.sign("CIRCLE-VISION 360°", 0, 3.24, depth / 2 + 0.04, 10, 0.92, blue);
    const hall = models.site("tomorrowland", "CircleVision", fallback.finish());
    hall.position.set(424, 0, z);
    hall.scale.set(72 / 29.5, 1, span / depth);
    b.group.add(hall);
    obstacles.push({ x: 424, z, w: 36.45, d: span / 2 + 1.2, overhang: 1 });
    // The ride runs just above the lobby ceilings. A dark service deck
    // separates the moving cars from the displays and the public floors.
    b.box("#232339", 424, 3.89, z, 71.6, 0.04, span - 0.5);
    for (let i = 0; i < 12; i++) {
      const x = 391 + i * 6;
      b.box("#435064", x, 3.917, z, 0.044, 0.012, span - 0.6);
      b.box("#27313c", x, 7.86, z, 0.51, 0.31, span - 0.6);
      for (let j = 0; j < 7; j++) {
        const zz = z + span * ((j + 0.5) / 7 - 0.5);
        b.box(cool, x, 7.69, zz, 0.29, 0.056, 3.74);
      }
    }
    for (let i = 1; i < 10; i++) {
      const zz = z + (i / 10 - 0.5) * span;
      b.box("#435064", 424, 3.919, zz, 71, 0.012, 0.041);
    }
    for (const side of [-1, 1]) {
      const end = z + side * (span / 2 - 2);
      b.box(cool, 424, 8.04, end, 69, 0.05, 0.23);
      for (let i = 0; i < 10; i++) {
        const x = 392.5 + i * 7;
        b.box(metal, x, 8.02, z, 0.14, 0.12, span);
        if (samples.some((p) => Math.hypot(x - p.x, end - p.z) < 2.27)) continue;
        b.cylinder(ivory, x, 5.96, end, 0.15, 4.14);
      }
    }
    for (let j = 0; j < 4; j++) visitor(b, 420 + j * 0.79, 0.08, 28, Math.PI, j);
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
  b.add(b.kit.plane, new T.MeshBasicMaterial({ map: view }), 424, 6, -27.33, 71, 3.82, 1);
  for (let i = 0; i < 16; i++) {
    const x = 412 + i * 2.25;
    b.box("#b05133", x, 4.16, 7.34, 1.52, 0.58, 0.72);
    if (i % 3) visitor(b, x, 4.44, 7.3, Math.PI, i, true);
  }
  for (let j = 0; j < 4; j++) {
    const z = 11 + j * 3;
    for (let i = 0; i < 17; i++) {
      const x = 407 + i * 2.16;
      b.box("#913d31", x, 4.23, z, 1.91, 0.61, 0.81);
      b.box("#b45e33", x, 4.68, z + 0.36, 1.89, 0.78, 0.19);
      if ((i + 3 * j) % 4 === 1) visitor(b, x, 4.47, z - 0.08, Math.PI, i + j, true);
    }
  }
  // The track curls around the rear of the Carousel Theater. The projection
  // walls follow that arc and open onto the upper level of the Skyway.
  const theater = new Batch(b.kit);
  const x = 534,
    z = 44;
  theater.cylinder("#365e7c", x, 1.94, z, 21.96, 3.9);
  theater.cylinder(ivory, x, 3.77, z, 23, 0.43);
  theater.cylinder(blue, x, 6.1, z, 15, 4.6);
  for (let j = 0; j < 48; j++) {
    const a = (j * tau) / 48;
    const xx = x + 7.55 * Math.sin(a),
      zz = z + 7.55 * Math.cos(a);
    theater.box(j % 4 < 2 ? "#b35440" : "#c3793c", xx, 6.25, zz, 0.89, 3.98, 0.24, a);
    theater.box(ivory, xx, 6.29, zz, 0.084, 4.12, 0.32, a);
  }
  theater.round(blue, x, 3.18, z + 11.14, 12.31, 1.43, 0.4, 0.15);
  theater.sign("CAROUSEL THEATER", x, 3.21, z + 11.36, 11.97, 1.19, blue);
  for (const side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const xx = x + side * (2.9 + j * 1.5);
      theater.box("#265174", xx, 1.33, z + 10.84, 1.45, 2.66, 0.46);
      theater.box(metal, xx, 1.36, z + 11.089, 0.052, 2.6, 0.04);
    }
  }
  for (let i = 0; i < 56; i++) {
    const a = (i * tau) / 56;
    theater.box(ivory, x + 11.02 * Math.sin(a), 2, z + 11.02 * Math.cos(a), 0.194, 3.98, 0.31, a);
    if (i % 2 === 0) theater.box(light, x + 11.18 * Math.sin(a), 3.17, z + 11.18 * Math.cos(a), 0.93, 0.088, 0.11, a);
  }
  for (const [y, d, h, c] of [
    [8.61, 20.14, 0.44, blue],
    [8.99, 21, 0.32, ivory],
    [9.27, 19, 0.31, gold],
    [9.63, 16, 0.44, ivory],
    [9.97, 11, 0.26, blue],
  ] as const)
    theater.cylinder(c, x, y, z, d, h);
  theater.group.scale.set(2.9, 1, 2.9);
  theater.group.position.set(-1.9 * x, 0, -1.9 * z);
  b.group.add(theater.finish());
  for (let i = -8; i <= 8; i++) {
    const d = 32 / 17;
    obstacles.push({
      x,
      z: z + i * d * 2,
      w: Math.sqrt(1024 - (Math.max(0, 2 * Math.abs(i) - 1) * d) ** 2) + 0.2,
      d: d + 0.12,
      overhang: 0.26,
    });
  }
  // Elevated station with paired cable sheaves and an empty gondola at the dock.
  b.box("#528eb0", 551.5, 1.65, 12.5, 7.88, 3.3, 3.39);
  b.box(ivory, 551.5, 3.37, 12.5, 8.21, 0.17, 3.7);
  obstacles.push({ x: 551.5, z: 12.5, w: 3.96, d: 1.7, overhang: 0.24 });
  for (let i = 0; i < 2; i++) {
    const x = 549.4 + i * 2.56;
    b.round(i ? gold : "#3797c8", x, 3.98, 12.31, 1.78, 0.98, 1.68, 0.31);
    b.round(ivory, x, 4.99, 12.31, 1.83, 0.14, 1.7, 0.062);
    for (const s of [-1, 1]) b.cylinder(metal, x + s * 0.71, 4.65, 12.31, 0.058, 0.78);
  }
  // The crossing over Mission to Mars belongs to the eastern show building.
  b.box("#38607b", 496, 1.9, 110, 17, 3.8, 44);
  b.box(ivory, 496, 3.82, 110, 17.5, 0.23, 44.5);
  obstacles.push({ x: 496, z: 110, w: 8.6, d: 22.1, overhang: 0.27 });
  b.sign("MISSION TO MARS", 504.54, 2.87, 110, 8.57, 0.86, blue, ivory, Math.PI / 2);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const z = 90 + i * 4;
      b.box(ivory, 496 + side * 8.53, 1.84, z, 0.3, 3.68, 0.31);
      b.box("#253d60", 496 + side * 8.56, 2.61, z, 0.15, 0.85, 3.87);
      b.box(gold, 496 + side * 8.63, 2.02, z, 0.1, 0.16, 3.89);
    }
    for (let i = 0; i < 5; i++) {
      const z = 93 + i * 8;
      b.cylinder("#586579", 496 + side * 6.14, 4.13, z, 2.67, 0.45);
      b.cylinder(ivory, 496 + side * 6.14, 4.42, z, 2.24, 0.22);
      b.cylinder("#334e60", 496 + side * 6.14, 4.55, z, 1.8, 0.11);
    }
  }
  return mountainWindow(b, light);
}

// A second viewing gallery inside the shell, separate from the full-size
// coaster scene. The passing train follows its own continuous banked helix.
function mountainWindow(b: Batch, light: T.Material) {
  const { x, z } = mountainCenter;
  const dark = new T.MeshBasicMaterial({ color: "#010315", fog: false });
  const random = randomSequence(1987);
  b.cylinder(dark, x, 4.14, z, 71.59, 0.098);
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

  const wall = new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false });
  // Leave the mapped entry and exit apertures open.
  for (const [a, l] of [
    [0, 1.16],
    [1.81, 1.66],
    [4.06, 2.23],
  ]) {
    b.add(new T.CylinderGeometry(35.23, 35.23, 3.42, 64, 1, true, a, l), wall, x, 5.81, z);
  }

  b.cylinder(dark, x, 7.49, z, 71.59, 0.081);
  const stars = [];
  for (let i = 0; i < 2300; i++) {
    const a = random() * tau,
      r = Math.sqrt(random()) * 24;
    stars.push(x + r * Math.sin(a), 4.26 + random() * 3.08, z + r * Math.cos(a));
  }
  b.group.add(
    new T.Points(
      new T.BufferGeometry().setAttribute("position", new T.Float32BufferAttribute(stars, 3)),
      new T.PointsMaterial({ color: "#bbeafe", size: 0.082, fog: false })
    )
  );
  const orbit = new T.CatmullRomCurve3(
    Array.from({ length: 40 }, (_, i) => {
      const a = (i * tau) / 40;
      return new T.Vector3(x + 19 * Math.cos(a), 5.39 + 0.77 * Math.sin(2 * a), z + 19 * Math.sin(a));
    }),
    true
  );
  b.group.add(new T.Mesh(new T.TubeGeometry(orbit, 128, 0.06, 6, true), new T.MeshBasicMaterial({ color: "#273c70" })));
  const trail = new T.MeshBasicMaterial({ color: "#7194ef", fog: false });
  for (let i = 0; i < 100; i++) {
    const p = orbit.getPointAt(i / 100);
    b.ball(trail, p.x, p.y - 0.03, p.z, 0.092);
  }
  const cars = Array.from({ length: 6 }, () => {
    const rocket = new Batch(b.kit, false);
    rocket.round("#9eafcf", 0, 0.23, 0, 1.03, 0.45, 1.6, 0.16);
    for (const s of [-1, 1]) {
      rocket.box(light, s * 0.326, 0.284, 0.797, 0.193, 0.117, 0.051);
      rocket.box(trail, s * 0.49, 0.32, 0, 0.1, 0.15, 1.52);
      rocket.box(light, s * 0.326, 0.284, -0.797, 0.19, 0.117, 0.051);
      rocket.box("#2665b9", s * 0.51, 0.26, 0, 0.036, 0.097, 1.28);
    }
    b.group.add(rocket.finish());
    return rocket.group;
  });
  return (time: number) => {
    for (let i = 0; i < cars.length; i++) {
      const g = cars[i];
      const t = (1 + time * 0.11 - i * 0.016) % 1;
      g.position.copy(orbit.getPointAt(t));
      g.lookAt(orbit.getPointAt((t + 0.01) % 1));
      g.rotateZ(0.27);
    }
  };
}
