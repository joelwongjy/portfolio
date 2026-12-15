import * as T from "three";
import { Obstacle, randomSequence } from "./map";
import { mountainCenter } from "./peopleMover";
import { Scenery } from "./scenery";
import { Batch, ivory, metal, texture } from "./shapes";
import { starTerminal } from "./terminal";
import { circle, mountainPass } from "./pavilions";

const blue = "#164471",
  gold = "#f98937",
  tau = 2 * Math.PI;

// The PeopleMover looks down into two lobbies on either side of the avenue.
// Keep the show floors, columns and light fittings outside the vehicle sweep.
export function galleries(b: Batch, obstacles: Obstacle[], models: Scenery) {
  const light = new T.MeshBasicMaterial({ color: "#fff0bb" });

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
  }
  const interior = new Batch(b.kit, false);
  circle(interior, models);
  mountainPass(interior);
  b.group.add(interior.finish());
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
      new T.PointsMaterial({ color: "#a4c9fd", size: 0.046, fog: false })
    )
  );
  const orbit = new T.CatmullRomCurve3(
    Array.from({ length: 40 }, (_, i) => {
      const a = (i * tau) / 40;
      const r = 20.2 + 3.8 * Math.cos(a * 3);
      return new T.Vector3(x + r * Math.cos(a), 5.57 + 1.03 * Math.sin(2 * a - 0.7), z + r * Math.sin(a));
    }),
    true
  );
  b.group.add(new T.Mesh(new T.TubeGeometry(orbit, 128, 0.06, 6, true), new T.MeshBasicMaterial({ color: "#090f27" })));
  const trail = new T.MeshBasicMaterial({ color: "#4565a2", fog: false });
  const tail = new T.MeshBasicMaterial({ color: "#fa426b", fog: false });
  const beacon = new T.MeshBasicMaterial({ color: "#80d8ff", fog: false });
  for (let i = 0; i < 100; i++) {
    const p = orbit.getPointAt(i / 100);
    if (i % 4 === 0) b.ball(trail, p.x, p.y - 0.03, p.z, 0.073);
  }
  const cars = Array.from({ length: 6 }, (_, i) => {
    const rocket = new Batch(b.kit, false);
    rocket.round("#9eafcf", 0, 0.23, 0, 1.03, 0.45, 1.6, 0.16);
    for (const s of [-1, 1]) {
      if (i === 0) rocket.box(light, s * 0.326, 0.284, 0.804, 0.23, 0.135, 0.051);
      rocket.box(i === 5 ? tail : beacon, s * 0.511, 0.31, 0, 0.054, 0.058, 1.32);
      if (i === 5) rocket.box(tail, s * 0.326, 0.284, -0.797, 0.22, 0.121, 0.051);
      rocket.round("#202639", s * 0.245, 0.458, -0.36, 0.39, 0.44, 0.27, 0.085);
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
      g.rotateZ(0.18 + 0.23 * Math.cos(t * tau * 3));
    }
  };
}
