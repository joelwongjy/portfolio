import * as T from "three";
import { lamps, sightline } from "./boulevard";
import { blueHour } from "./evening";
import { Obstacle } from "./map";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, Palette, texture, wood } from "./shapes";
import { visitor } from "./visitors";
import { print } from "./prints";

const blue = "#184353";
const gold = "#ffb84b";
const half = Math.PI / 2;

function tutorial(b: Batch, models: Scenery, obstacles: Obstacle[]) {
  const fallback = new Batch(b.kit);
  fallback.box("#bd744d", 0, 4.12, -2.42, 16, 8.24, 4.84);
  for (const x of [-7.5, 7.5]) fallback.box(ivory, x, 2.16, 4.12, 0.6, 4.32, 0.61);
  fallback.box(ivory, 0, 4.54, 0, 16, 0.32, 9.97);
  fallback.sign("NUS   /   CS2030S", 0, 4.52, 5.04, 10, 1.24, blue);
  const room = models.site("pier", "Tutorial", fallback.finish());
  room.position.set(187, 0, 26);
  b.group.add(room);
  obstacles.push({ x: 187, z: 26, w: 8.24, d: 4.99, overhang: 0.5 });
  const chalk = print(1536, 512, (c) => {
    c.fillStyle = "#204841";
    c.fillRect(0, 0, 1536, 512);
    c.fillStyle = "#f8d873";
    c.font = "600 46px Outfit";
    c.fillText("CS2030S     Java arrays", 60, 78);
    c.font = "500 40px Outfit";
    c.fillStyle = "#f9edc1";
    c.fillText("Joel Wong    ·    2021–22", 812, 75);
    c.strokeStyle = "#b4d6bd";
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(54, 105);
    c.lineTo(1481, 102);
    c.stroke();
    c.fillStyle = "#e9f4df";
    c.font = "41px monospace";
    ["int[] a = { 1, 2 };", "int[] b = a;", "b[0] = 42;", "// a[0] is now 42"].forEach((line, i) =>
      c.fillText(line, 65, 166 + i * 67)
    );
    c.fillStyle = "#f7c174";
    c.font = "56px monospace";
    for (let i = 0; i < 2; i++) {
      const y = 193 + i * 134;
      c.fillText(i ? "b" : "a", 737, y);
      c.beginPath();
      c.moveTo(799, y - 15);
      c.lineTo(1036, 234);
      c.lineTo(1002, 212 + i * 40);
      c.stroke();
      c.strokeRect(1061 + i * 155, 159, 155, 144);
      c.fillText(i ? "2" : "42", 1103 + i * 155, 252);
    }
    c.fillStyle = "#f9edc1";
    c.font = "500 38px Outfit";
    c.fillText("a and b point to the same array.", 804, 374);
  });
  b.add(b.kit.plane, chalk, 187, 2.18, 26.075, 9.46, 3.19, 1);
  [183.04, 186.41, 190.96].forEach((x, i) => visitor(b, x, 0.846, 29.78, Math.PI, i + 1, "stool"));
  visitor(b, 182.73, 0.204, 27.84, 0.75, 5);
  b.shadow(187, 0.027, 26, 23, 15);
}

function filmVan(b: Batch, models: Scenery, obstacles: Obstacle[]) {
  const fallback = new Batch(b.kit);
  fallback.box(blue, 0, 2.67, 0, 10.88, 3.02, 3.26);
  fallback.box(ivory, 0, 4.12, 0, 11.43, 0.21, 3.53);
  const van = models.site("pier", "FilmVan", fallback.finish());
  van.position.set(228, 0, 54);
  van.rotation.y = Math.PI;
  b.group.add(van);
  b.shadow(228, 0.032, 54, 16, 6);
  obstacles.push({ x: 228, z: 54, w: 5.72, d: 1.82, overhang: 0.36 }, { x: 234.13, z: 54, w: 0.69, d: 0.17 });
  const prints = ["/projects/youtube.jpg", "/hero.jpg", "/projects/wadio.jpg"];
  prints.forEach((path, i) => {
    const mat = new T.MeshBasicMaterial({ color: 0xf3ead1 });
    // Small paper prints cropped directly from Joel's portfolio.
    const paper = texture(768, 452, (c) => {
      c.fillStyle = "#ffefcf";
      c.fillRect(0, 0, 768, 452);
      c.fillStyle = "#173345";
      c.font = "600 39px Outfit";
      c.textAlign = "center";
      c.fillText(["NUS   /   The vlogs", "Off campus", "Wadio   /   My first app"][i], 384, 430);
    });
    mat.map = paper;
    const photo = new Image();
    photo.onload = () => {
      const ctx = (paper.image as HTMLCanvasElement).getContext("2d")!;
      const w = photo.width,
        h = photo.height;
      if (i === 0) ctx.drawImage(photo, w * 0.56, h * 0.518, w * 0.335, h * 0.331, 8, 7, 752, 368);
      else ctx.drawImage(photo, 0, h * 0.062, w, h * 0.875, 8, 7, 752, 368);
      paper.needsUpdate = true;
    };
    photo.src = path;
    b.add(b.kit.plane, mat, 228 + (1 - i) * 3.47, 2.916, 52.171, 3.098, 1.851, 1, Math.PI);
  });
  // A camera on sticks is pointing across the road at the rehearsal.
  const x = 224.91,
    z = 49.56;
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094;
    b.beam(ink, [x, 1.42, z], [x + 0.643 * Math.sin(a), 0.02, z + 0.643 * Math.cos(a)], 0.058);
  }
  b.box(ink, x, 1.569, z, 0.43, 0.35, 0.376);
  b.cylinder(ink, x, 1.569, z - 0.289, 0.296, 0.309, half);
  b.cylinder("#488e9c", x, 1.569, z - 0.449, 0.223, 0.019, half);
  b.ball("#ff342a", x - 0.159, 1.694, z - 0.2, 0.052);
  b.shadow(x, 0.034, z, 1.61);
  obstacles.push({ x, z, w: 0.43, d: 0.41 });
}

// Grounded two-step. The planted shoe stays on the floor as weight shifts;
// the knee joint follows the hip and ankle instead of stretching the limb.
function practice(k: Palette, j: number) {
  const root = new T.Group(),
    upper = new Batch(k);
  const jersey = ["#ec673f", "#38aca0", "#f8bc43"][j],
    skin = ["#e5a278", "#b5704c", "#ffa778"][j];
  upper.box(jersey, 0, 0.25, 0, 0.535, 0.562, 0.333);
  upper.box(ivory, 0, 0.111, 0, 0.548, 0.063, 0.335);
  upper.box(ink, 0, 0.341, 0.172, 0.283, 0.124, 0.009);
  upper.box(ivory, 0, 0.341, 0.179, 0.204, 0.045, 0.009);
  upper.box(skin, 0, 0.751, 0.021, 0.445, 0.437, 0.415);
  upper.box(ink, 0, 0.943, -0.012, 0.496, 0.174, 0.48);
  upper.box(jersey, 0, 1.041, 0, 0.537, 0.153, 0.505);
  upper.box(jersey, 0.097, 0.991, 0.245, 0.496, 0.058, 0.26);
  for (const s of [-1, 1]) upper.box(ink, 0.093 * s, 0.772, 0.234, 0.038, 0.067, 0.024);
  root.add(upper.finish());
  const limbs = [-1, 1].map((s) => {
    const arm = new Batch(k),
      leg = new Batch(k),
      shoe = new Batch(k);
    arm.box(jersey, s * 0.043, -0.139, 0, 0.189, 0.337, 0.26);
    arm.beam(skin, [s * 0.043, -0.293, 0], [s * 0.054, -0.414, 0.294], 0.139);
    arm.box(skin, s * 0.054, -0.414, 0.292, 0.162, 0.156, 0.155);
    arm.group.position.set(s * 0.295, 0.463, 0);
    upper.group.add(arm.finish());
    leg.box(ink, 0, -0.212, 0, 0.236, 0.427, 0.262);
    const calf = leg.finish().clone();
    shoe.box(ivory, 0, 0.074, 0.049, 0.242, 0.148, 0.398);
    shoe.box(jersey, 0, 0.128, 0.045, 0.251, 0.071, 0.362);
    root.add(leg.group, calf, shoe.finish());
    return { s, arm: arm.group, leg: leg.group, calf, shoe: shoe.group };
  });
  root.position.set(228 + 2.128 * (j - 1), 0.16, 26.24);
  root.rotation.y = (1 - j) * 0.173;
  return {
    root,
    step(t: number) {
      const beat = (t - j * 0.041) * Math.PI * 2;
      const shift = Math.cos(beat),
        bounce = Math.sin(beat * 2);
      const hip = 0.811 + 0.059 * bounce;
      upper.group.position.set(0.192 * shift, hip, 0);
      upper.group.rotation.set(0.123 + 0.086 * bounce, 0.34 * Math.sin(beat), -0.18 * shift);
      for (const { s, arm, leg, calf, shoe } of limbs) {
        const lift = Math.max(0, -s * shift);
        const ankle = 0.125 + 0.159 * lift;
        const reach = s * 0.285 - 0.192 * shift;
        const len = Math.hypot(hip - ankle, reach);
        const bend = Math.sqrt(Math.max(0, 0.427 ** 2 - len ** 2 * 0.25));
        leg.position.set(upper.group.position.x + s * 0.134, hip, 0);
        calf.position.set(leg.position.x + reach / 2, (hip + ankle) / 2, bend);
        shoe.position.set(s * 0.419, ankle - 0.125, 0);
        for (const part of [leg, calf]) {
          part.rotation.set(
            (part === leg ? -1 : 1) * Math.atan2(bend, len / 2),
            0,
            Math.atan2(reach, hip - ankle),
            "ZXY"
          );
        }
        arm.rotation.z = s * (0.55 + 0.42 * Math.sin(beat * 2)) - 0.48 * shift;
        arm.rotation.x = -0.41 - s * 0.72 * Math.sin(beat) + 0.42 * Math.cos(beat * 0.5);
      }
    },
  };
}

export function pierLife(scene: T.Scene, k: Palette, models: Scenery, obstacles: Obstacle[], depth: T.Uniform<number>) {
  const b = new Batch(k);
  tutorial(b, models, obstacles);
  // Three bands of paint continue from the record label onto the west
  // wall. This side of the studio is what drivers on the bridge see first.
  const sleeve = print(1280, 960, (c) => {
    c.fillStyle = "#1e3942";
    c.fillRect(0, 0, 1280, 960);
    const stripes = ["#e05438", "#fe9853", "#ffd076", "#f9e5ba", "#3ca197"];
    stripes.forEach((color, i) => {
      c.beginPath();
      c.moveTo(0, 800 - 78 * i);
      c.lineTo(121, 800 - 78 * i);
      c.bezierCurveTo(501, 800 - 78 * i, 492, 119 + i * 16, 1040, 119 + i * 78);
      c.lineTo(1290, 119 + i * 78);
      c.lineWidth = 75;
      c.strokeStyle = color;
      c.stroke();
    });
    c.translate(649, 490);
    c.fillStyle = "#10232e";
    c.beginPath();
    c.arc(0, 0, 366, 0, Math.PI * 2);
    c.fill();
    for (let i = 0; i < 23; i++) {
      c.beginPath();
      c.arc(0, 0, 158 + i * 8.99, 0, Math.PI * 2);
      c.strokeStyle = i % 6 ? "#29424a" : "#45606b";
      c.lineWidth = 3;
      c.stroke();
    }
    c.fillStyle = "#f4ae4b";
    c.beginPath();
    c.arc(0, 0, 140, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#173640";
    c.beginPath();
    c.arc(0, 0, 16, 0, Math.PI * 2);
    c.fill();
    c.font = "700 47px Barlow";
    c.textAlign = "center";
    c.fillText("33 RPM", 0, -55);
    c.font = "700 34px Outfit";
    c.fillText("SIDE B", 0, 81);
  });
  b.add(k.plane, sleeve, 218.093, 4.18, 24, 10.23, 7.82, 1, -Math.PI / 2);
  filmVan(b, models, obstacles);
  const trio = [0, 1, 2].map((j) => practice(k, j));
  scene.add(...trio.map((d) => d.root));
  // Strings hang between the lamp standards along the two pavements.
  const pools = new Batch(k, false);
  const light = new T.MeshBasicMaterial({
    map: texture(128, 128, (c) => {
      const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, "#ffb148c3");
      g.addColorStop(0.55, "#ff963051");
      g.addColorStop(1, "#eb5b2400");
      c.fillStyle = g;
      c.fillRect(0, 0, 128, 128);
    }),
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  });
  const pool = (x: number, z: number, y: number, w: number) => pools.add(k.plane, light, x, y, z, w, w, 1, 0, -half);
  const bulbs: number[] = [];
  for (const { x, z, clock } of lamps) {
    if (clock) continue;
    pool(x, z, 0.124, 8.83);
    bulbs.push(x, 3.631, z, x - 0.64, 3.31, z, x + 0.64, 3.31, z);
  }
  // Paper lanterns and light spilling through the five-foot way.
  for (let i = 0; i < 6; i++) {
    const x = 388.235 + 2.334 * i;
    bulbs.push(x, 2.27, 22.308);
    b.cylinder(k.bulb, x, 2.08, 22.021, 0.264, 0.032);
    pool(x, 24.92, 0.136, 5.2);
  }
  for (const x of [359, 373, 387, 408, 422, 429, 443]) {
    const side = x === 408 || x === 422 ? 1 : -1;
    for (const dx of [-3.55, 3.55]) {
      const z = 36 - side * 12.46;
      b.cylinder(ink, x + dx, 2.96, z, 0.034, 0.691);
      b.add(k.cone, "#b85133", x + dx, 2.623, z, 0.482, 0.283, 0.482);
      b.ball(k.bulb, x + dx, 2.449, z, 0.23);
      bulbs.push(x + dx, 2.449, z);
      pool(x + dx, z + side * 1.49, 0.134, 6.26);
    }
  }
  for (const x of [462, 488]) for (const z of [24, 29, 34]) pool(x, z, 0.143, 8.41);
  for (const x of [183, 191, 226, 230]) pool(x, 32, 0.091, 10.26);
  const glow = new T.MeshBasicMaterial({ color: "#ffe5a3" });
  for (const [start, end, z] of [
    [166, 202, 35],
    [167, 203, 49],
    [248, 284, 35],
    [248, 296, 49],
  ]) {
    for (let x = start; x <= end; x += 12) {
      const edge = (u: number) => z - (start === 248 ? 1.82 * T.MathUtils.smoothstep(u, 266, 288) : 0);
      const poleZ = edge(x);
      pool(x, poleZ, 0.144, 10.39);
      b.cylinder(blue, x, 2.858, poleZ, 0.13, 5.716);
      b.cylinder(blue, x, 0.594, poleZ, 0.291, 1.2);
      b.ball(glow, x, 5.821, poleZ, 0.432);
      bulbs.push(x, 5.821, poleZ);
      obstacles.push({ x, z: poleZ, w: 0.159, d: 0.159 });
      if (x === end) continue;
      const point = (i: number) => [x + i, 4.476 + 0.03 * (i - 6) ** 2, edge(x + i)];
      for (let i = 0; i < 12; i++) {
        b.beam(ink, point(i), point(i + 1), 0.04);
        if (!i) continue;
        const [u, y, wireZ] = point(i);
        b.cylinder(blue, u, y - 0.069, wireZ, 0.094, 0.156);
        b.ball(glow, u, y - 0.22, wireZ, 0.169, 0.233, 0.169);
        bulbs.push(u, y - 0.22, wireZ);
      }
    }
  }
  for (const [x, z] of [
    [171, 32],
    [200, 32],
    [189, 51],
    [251, 31],
    [270, 31],
    [284, 29],
    [292, 54],
    [274, 52],
    [252, 52],
  ]) {
    b.box("#b86440", x, 0.278, z, 4.34, 0.512, 1.63);
    b.box(ivory, x, 0.551, z, 4.427, 0.101, 1.69);
    for (let j = -3; j <= 3; j++) {
      b.add(k.rock, j % 2 ? "#247558" : "#449548", x + 0.544 * j, 0.88, z, 0.963, 0.866, 1.486, j);
      for (let i = 0; i < 4; i++)
        b.ball(
          i % 2 ? gold : "#e87645",
          x + j * 0.54 + Math.cos(i + j) * 0.281,
          1.238 + 0.086 * Math.sin(i),
          z + 0.352 * Math.sin(i + j),
          0.187
        );
    }
    b.shadow(x, 0.045, z, 6.89, 3.24);
    obstacles.push({ x, z, w: 2.22, d: 0.86 });
  }
  // Long benches face the crossing. The west end looks back to the market.
  for (const x of [175, 194, 256, 278, 287]) {
    const z = 50;
    for (const dx of [-1, 1]) b.box(ink, x + dx, 0.31, z, 0.116, 0.62, 0.733);
    for (let i = -1; i <= 1; i++) {
      b.box(wood, x, 0.59, z + i * 0.208, 2.813, 0.088, 0.184);
      b.box(wood, x, 0.944 + i * 0.153, z + 0.311, 2.813, 0.13, 0.079);
    }
    if (x !== 194) visitor(b, x + 0.53, 0.718, z, Math.PI, x, "bench");
    obstacles.push({ x, z, w: 1.417, d: 0.42 });
  }
  const halos = new T.BufferGeometry();
  halos.setAttribute("position", new T.Float32BufferAttribute(bulbs, 3));
  const flare = new T.PointsMaterial({
    map: light.map,
    size: 3.8,
    color: "#fff8dc",
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  sightline(flare, depth);
  const haze = new T.Points(halos, flare);
  scene.add(b.finish(), pools.finish(), haze);
  return (time: number) => {
    light.opacity = blueHour(time) * 0.72;
    flare.opacity = light.opacity * 0.84;
    haze.visible = pools.group.visible = light.opacity > 0.02;
    trio.forEach((d) => d.step(time));
  };
}
