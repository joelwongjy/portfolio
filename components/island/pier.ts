import * as T from "three";

import { visitor } from "./visitors";
import { attractions } from "./attractions";
import { pierLife } from "./pierLife";
import { boulevard } from "./boulevard";
import { ribbon } from "./land";
import { interchangeBoards } from "./clearance";
import { wayfinding, WayfindingRow } from "./prints";
import { paving } from "./surfaces";
import {
  rampForks,
  arcadeWalk,
  motorWalk,
  curve,
  inlets,
  quayEdge,
  wharf,
  quayOutline,
  deckHeight,
  height,
  Obstacle,
  pierRoad,
  promenade,
  rampSlab,
} from "./map";
import { mountain } from "./mountain";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, metal, Palette, wood } from "./shapes";

const blue = "#294c64",
  red = "#e74028",
  gold = "#ffb337",
  half = Math.PI / 2;

function rehearsalRoom(k: Palette) {
  const b = new Batch(k);
  b.box("#83422c", 0, 4.1, -2.15, 19.8, 8.2, 0.4);
  b.box(ink, 0, 8.2, 0, 19.8, 0.25, 10.36);
  b.box("#975336", 0, 0.07, 0, 19.8, 0.14, 10.36);
  for (const side of [-1, 1]) {
    b.box("#16615a", side * 8.43, 4.1, 5.08, 2.9, 8.2, 0.3);
    for (const dx of [4.3, 6.06]) {
      b.box(ink, side * dx, 1.751, 3.721, 1.49, 3.25, 1.39);
      for (const h of [1.04, 2.44]) b.cylinder(blue, side * dx, h, 4.459, 1.24, 0.126, half);
    }
  }
  b.box(ink, 0, 7.324, 5.04, 19.78, 1.854, 0.661);
  b.sign("AFTER HOURS", 0, 7.33, 5.415, 7.465, 1.32, ink, ivory);
  return b.finish();
}

// Every stripe, kerb and walk uses the same normals as the road surface.
// The section at the studio stays open for the crossing street.
function approach(scene: T.Scene, b: Batch) {
  const stone = paving(false),
    brick = paving(true);
  ribbon(scene, pierRoad, 5.344, 0.09, "#dd9f6b", 0, 0, stone, 10);
  const surface = (from: number[], to: number[], width: number, y: number, color: string, pavers: boolean) =>
    ribbon(scene, curve([from, to]), width, y, color, 0, 0, pavers ? brick : stone, pavers ? 5.6 : 6.8);
  surface([352, 36], [476, 36], 5.6, 0.073, "#f6c88a", true);
  // Split the avenue around the foot of the boarding ramp.
  rampForks.forEach((fork, i) => {
    ribbon(scene, fork, 2.32, 0.078, "#efc391", 0, 0, stone, 6.8);
    ribbon(scene, fork, 0.1, 0.086, ivory, i ? -2.07 : 2.07);
  });
  ribbon(scene, arcadeWalk, 5.79, 0.077, "#f2d6ac", 0, 0, stone, 6.8);
  ribbon(scene, motorWalk, 4.9, 0.075, "#efc391", 0, 0, brick, 6.8);
  for (const side of [-1, 1]) {
    for (const [d, w, color] of [
      [5.45, 0.42, teal],
      [5.1, 0.16, ivory],
    ] as const) {
      ribbon(scene, arcadeWalk, w / 2, 0.092, color, side * d);
      b.box(color, 416, 0.081, 36 + side * d, 94, 0.011, w);
    }
    surface([384, 36 + side * 8.35], [464, 36 + side * 8.35], 2.8, 0.071, "#f7d8ae", false);
  }
  for (const r of [16.4, 17, 20.1, 20.4]) {
    b.add(
      new T.RingGeometry(r - 0.074, r + 0.074, 128),
      r === 17 ? ivory : teal,
      476,
      0.131,
      36,
      1,
      1,
      1,
      0,
      -Math.PI / 2
    );
  }
  const length = pierRoad.getLength();
  const pt = (d: number) => pierRoad.getPointAt(d / length);
  for (let d = 18; d < length - 3; d += 7.5) {
    const p = pt(d);
    if (Math.abs(p.x - 208) < 8 || Math.abs(p.x - 310) < 4 || Math.abs(p.x - 347) < 5) continue;
    const a = pt(d - 1.74),
      e = pt(d + 1.74);
    b.box(
      ivory,
      p.x,
      height(p.x, p.z) + 0.111,
      p.z,
      3.48,
      0.017,
      0.135,
      -Math.atan2(e.z - a.z, e.x - a.x),
      0,
      Math.atan2(height(e.x, e.z) - height(a.x, a.z), 3.48)
    );
  }
  for (const s of [-1, 1]) {
    for (const [a, end] of [
      [61, 106],
      [118, length],
    ]) {
      const section = curve(
        Array.from({ length: Math.ceil(end - a) + 1 }, (_, i) => {
          const p = pt(Math.min(end, a + i));
          return [p.x, p.z];
        })
      );
      const edge = (w: number, y: number, tint: string, d: number, map: T.Texture | null = null) =>
        ribbon(scene, section, w, y, tint, s * d, 0, map, 5.6);
      edge(2.21, 0.055, "#eacba4", 7.46, brick);
      edge(0.19, 0.131, "#ffe4bd", 5.33);
      edge(0.125, 0.079, "#be6445", 5.76);
      edge(0.064, 0.102, "#ffc753", 4.81);
      edge(0.065, 0.078, "#b98369", 9.43);
      if (a > 100) {
        // Outer planting strip curves around the open station forecourt.
        const verge = curve(
          section
            .getSpacedPoints(140)
            .slice(68, 96)
            .map((p) => [p.x, p.z])
        );
        ribbon(scene, verge, 2.19, 0.061, "#82ac51", s * 11.79);
        ribbon(scene, verge, 0.129, 0.105, "#ffdbac", s * 9.78);
        for (let i = 0; i < 33; i++) {
          const t = i / 32,
            p = verge.getPointAt(t),
            v = verge.getTangentAt(t);
          const r = s * (10.8 + 0.25 * Math.sin(i * 1.55));
          const x = p.x + v.z * r,
            z = p.z - v.x * r;
          const h = 0.65 + 0.31 * Math.cos(0.38 * i + s);
          b.add(b.kit.rock, i % 3 ? "#488448" : "#679c48", x, 0.34, z, 1.37, h, 1.52, i);
          for (let j = 0; j < 3; j++)
            b.ball(
              j === 1 ? "#ffe1a1" : i % 9 < 4 ? "#dc5638" : "#ffac34",
              x + 0.32 * Math.cos(i + j * 2),
              0.32 + h * 0.46,
              z + 0.31 * Math.sin(i + j * 2),
              0.175
            );
        }
      }
    }
  }
  for (const d of [214, 251]) {
    const p = pt(d),
      v = pierRoad.getTangentAt(d / length);
    for (let i = -5; i <= 5; i++)
      b.box(ivory, p.x - v.z * i * 0.84, 0.11, p.z + v.x * i * 0.84, 2.55, 0.013, 0.432, -Math.atan2(v.z, v.x));
  }
}

export function pier(scene: T.Scene, k: Palette, obstacles: Obstacle[], scenery: Scenery, mobile = false) {
  const chaseDepth = new T.Uniform(0);
  const practice = pierLife(scene, k, scenery, obstacles, chaseDepth);
  const b = new Batch(k),
    pads = new Batch(k, false);
  const lamp = new T.MeshBasicMaterial({ color: "#fff3af" });
  for (const [a, d, edge] of wharf) {
    pads.box("#bda38a", (a + d) / 2, -1.236, (quayEdge + edge) / 2, d - a, 2.46, quayEdge - edge);
    for (let x = a + 3; x < d; x += 4)
      pads.box("#ab9382", x, 0.001, (edge + quayEdge) / 2, 0.033, 0.008, quayEdge - edge);
    for (let z = quayEdge - 4; z > edge; z -= 4)
      pads.box("#ab9382", (a + d) / 2, 0.002, z, d - a, 0.008, 0.033);
  }
  // Low blue handrail and a timber cap wrap the landing on both sides.
  for (let i = 1; i < quayOutline.length; i++) {
    const a = quayOutline[i - 1],
      d = quayOutline[i],
      dx = d.x - a.x,
      dz = d.z - a.z;
    const x = (a.x + d.x) / 2,
      z = (a.z + d.z) / 2;
    const count = Math.ceil(Math.hypot(dx, dz) / 2.5);
    for (let j = 0; j < count; j++) {
      const u = a.x + (dx * j) / count,
        v = a.z + (dz * j) / count;
      b.cylinder(teal, u, -0.23, v, 0.17, 2.66);
      b.cylinder(ivory, u, 1.08, v, 0.216, 0.11);
    }
    for (const y of [0.36, 0.65, 1.03])
      b.beam(y > 1 ? wood : teal, [a.x, y, a.z], [d.x, y, d.z], y > 1 ? 0.119 : 0.059);
    b.box("#f0d6a5", x, 0.044, z, Math.abs(dx) + 0.41, 0.1, Math.abs(dz) + 0.41);
    obstacles.push({ x, z, w: Math.abs(dx) / 2 + 0.13, d: Math.abs(dz) / 2 + 0.13 });
  }
  // The short cross street ends at the moorings. The gaps in the
  // canopy frame the boats from the two benches.
  for (let j = 0; j < 33; j++) b.box(j % 4 ? "#b87952" : "#c68d62", 208, 0.025, -4.5 + j * 0.382, 13.45, 0.071, 0.37);
  for (const x of [203.85, 212.15]) {
    for (const z of [-1.8, 5.55]) {
      b.cylinder(teal, x, 0.38, z, 0.51, 0.75);
      b.cylinder(ivory, x, 1.98, z, 0.192, 3.96);
    }
  }
  for (let j = 0; j < 13; j++) b.box(ivory, 203.56 + 0.74 * j, 4.012, 1.93, 0.17, 0.233, 8.81);
  for (const z of [-1.8, 5.55]) b.box(teal, 208, 3.85, z, 9.85, 0.253, 0.223);
  for (const x of [205.9, 210.1]) {
    for (const side of [-1, 1]) b.box(ink, x + side * 1.23, 0.33, 1.5, 0.129, 0.66, 0.8);
    for (let j = -1; j <= 1; j++) {
      b.box(wood, x, 0.653, 1.5 + j * 0.244, 3.13, 0.089, 0.205);
      b.box(wood, x, 1.051 + j * 0.178, 1.851, 3.13, 0.157, 0.088);
    }
    obstacles.push({ x, z: 1.5, w: 1.59, d: 0.42 });
  }
  visitor(b, 206.36, 0.739, 1.5, Math.PI, 3, "bench");
  visitor(b, 209.54, 0.739, 1.5, Math.PI, 5, "bench");
  for (const x of [203.85, 212.15]) for (const z of [-1.8, 5.55]) obstacles.push({ x, z, w: 0.256, d: 0.256 });
  for (const x of [203, 205.5, 208, 210.5, 213]) {
    b.cylinder(teal, x, 0.465, 8.1, 0.236, 0.866);
    b.cylinder(ivory, x, 0.826, 8.1, 0.244, 0.12);
    obstacles.push({ x, z: 8.1, w: 0.12, d: 0.12 });
  }
  for (const [a, d] of [
    [197, 242],
    [306, 312],
  ])
    pads.box("#bda38a", (a + d) / 2, -1.236, (quayEdge + 85) / 2, d - a, 2.46, 85 - quayEdge);
  for (const [a, d] of inlets) {
    // Timber rubbing strakes on the exposed sides of each jetty.
    for (const x of a === 157 ? [d] : [a, d]) {
      for (const y of [-0.27, -0.74]) b.box(wood, x, y, 68.5, 0.23, 0.17, 33);
      for (let j = 0; j < 11; j++) {
        const z = 53.5 + 3 * j;
        b.cylinder(wood, x, -0.56, z, 0.42, 2.25);
        b.cylinder(ivory, x, 0.51, z, 0.442, 0.145);
      }
      obstacles.push({ x, z: 68.5, w: 0.19, d: 16.5 });
    }
    const count = Math.ceil((d - a) / 2.8);
    for (let i = 0; i <= count; i++) {
      const x = a + ((d - a) * i) / count;
      b.cylinder(wood, x, -0.37, quayEdge, 0.28, 2.55);
      b.cylinder(ivory, x, 0.899, quayEdge, 0.293, 0.12);
      if (i === count) continue;
      for (const y of [0.48, 0.82]) {
        const dx = (d - a) / count;
        b.beam(ivory, [x, y, quayEdge], [x + dx / 2, y - 0.124, quayEdge], 0.052);
        b.beam(ivory, [x + dx / 2, y - 0.124, quayEdge], [x + dx, y, quayEdge], 0.052);
      }
    }
    obstacles.push({ x: (a + d) / 2, z: quayEdge, w: (d - a) / 2, d: 0.14 });
  }
  pads.box("#92bb61", 481, -1.25, 35, 338, 2.48, 530);
  pads.box("#f5c88b", 352, 0.006, 36, 81, 0.06, 13);
  pads.box("#edbc85", 422, 0.004, 36, 84, 0.052, 22);
  pads.box("#e4c296", 505, 0.024, -19, 43, 0.082, 29);
  pads.box("#e4c296", 514, 0.029, -33, 10, 0.084, 11);
  approach(scene, b);
  ribbon(scene, promenade, 5.013, 0.066, "#e2bc85");
  for (const a of [-1, 1]) {
    for (let j = 0; j <= 13; j++) {
      const x = 118 + j * 3,
        z = 42 + a * 5.314,
        y = height(x, z);
      b.box(teal, x, y - 0.612, z, 0.344, 3.263, 0.318);
      if (j % 4 === 0) b.ball(lamp, x, y + 1.146, z, 0.379);
      if (j < 13) for (const r of [0.425, 0.892]) b.beam(ivory, [x, y + r, z], [x + 3, height(x + 3, z) + r, z], 0.112);
    }
  }
  interchange(b, obstacles);
  const shoulder = height(117, 36);
  b.box(teal, 117, shoulder + 2.221, 36, 0.261, 4.466, 0.242);
  b.box(ink, 117, shoulder + 3.976, 36, 0.314, 1.132, 4.21);
  lineBoard(b, 116.838, shoulder + 3.976, 36, 4.134, 1.067, [["Monorails", "up", blue]], -half);
  lineBoard(b, 117.162, shoulder + 3.976, 36, 4.134, 1.067, [["Town", "up", shonanLine]], half);
  obstacles.push({ x: 117, z: 36, w: 0.131, d: 0.121 });
  for (const s of [-1, 1]) obstacles.push({ x: 137.5, z: 42 + s * 5.314, w: 19.5, d: 0.13 });
  const studio = scenery.site("pier", "OrbitDiner", rehearsalRoom(k));
  studio.position.set(228, 0, 24);
  scene.add(studio);
  // Floor kit at the front of the rehearsal space.
  // The player can see both wrists over the rack toms. Keep the sticks
  // in the hands, with a different contact point on the snare and hats.
  visitor(b, 230.31, 0.814, 31.26, 0, 3, "drummer");
  b.cylinder(ink, 230.31, 0.7, 31.26, 0.54, 0.12);
  b.cylinder(metal, 230.31, 0.37, 31.26, 0.08, 0.64);
  // Woven mat, cable and stage lip join the kit to the room.
  b.box("#922e29", 229.925, 0.065, 31.224, 4.618, 0.052, 3.713);
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      b.box(i === 1 ? blue : "#e4b771", 229.925, 0.096, 31.224 + side * (1.79 - i * 0.072), 4.483, 0.011, 0.051);
      b.box(i === 1 ? blue : "#e4b771", 229.925 + side * (2.211 - i * 0.072), 0.098, 31.224, 0.051, 0.012, 3.613);
    }
  const kick = new Batch(k);
  kick.cylinder(red, 0, 0, 0, 0.935, 0.653, half);
  kick.cylinder(ivory, 0, 0, 0.34, 0.877, 0.037, half);
  kick.cylinder(blue, 0, 0, 0.37, 0.71, 0.026, half);
  kick.sign("JW", 0, 0, 0.4, 0.446, 0.245, blue, ivory);
  kick.group.position.set(230.31, 0.579, 32.09);
  scene.add(kick.finish());
  for (const side of [-1, 1]) {
    const x = 230.31 + side * 0.382;
    b.cylinder(metal, x, 1.072, 32.032, 0.056, 0.673);
    b.cylinder("#953b28", x, 1.211, 32.043, 0.517, 0.364);
    for (const y of [1.043, 1.381]) b.cylinder(ivory, x, y, 32.043, 0.529, 0.041);
    const cx = 230.31 + side * 1.166;
    b.cylinder(metal, cx, 0.915, 31.582, 0.04, 1.822);
    b.cylinder(gold, cx, 1.776, 31.582, 0.916, 0.047);
    b.cylinder(gold, cx, 1.818, 31.582, 0.218, 0.059);
    for (const dir of [-1, 1])
      b.beam(metal, [cx, 0.383, 31.582], [cx + dir * 0.303, 0.046, 31.582 + dir * 0.235], 0.037);
  }
  // Floor monitors, mic and a coiled lead
  b.cylinder(metal, 228.136, 1.094, 31.331, 0.046, 2.174);
  b.cylinder(ink, 228.136, 0.078, 31.331, 0.595, 0.131);
  b.beam(metal, [228.136, 2.121, 31.331], [228.916, 1.837, 31.256], 0.041);
  b.ball(ink, 228.947, 1.817, 31.253, 0.184);
  for (const x of [225.6, 226.98]) {
    b.box(ink, x, 0.735, 30.937, 1.315, 1.399, 0.767);
    b.cylinder("#516277", x, 0.611, 31.335, 1.015, 0.081, half);
    b.cylinder(ink, x, 0.611, 31.383, 0.808, 0.073, half);
    for (let i = 0; i < 5; i++) b.ball(ivory, x - 0.424 + 0.207 * i, 1.291, 31.352, 0.074);
  }
  b.cylinder(metal, 229.649, 0.512, 32.062, 0.046, 1.014);
  b.cylinder(red, 229.649, 1.012, 32.062, 0.491, 0.19);
  b.cylinder(ivory, 229.649, 1.114, 32.062, 0.523, 0.032);
  b.cylinder(metal, 230.91, 0.76, 31.89, 0.048, 1.49);
  const hat = new Batch(k);
  for (const y of [-0.054, 0.054]) hat.cylinder(gold, 0, y, 0, 0.736, 0.043);
  hat.group.position.set(230.91, 1.54, 31.89);
  scene.add(hat.finish());
  const sticks = [-1, 1].map((side) => {
    const stick = new Batch(k);
    const hatSide = side > 0;
    const x = 230.31 + side * 0.36,
      y = hatSide ? 1.44 : 1.298,
      z = 31.595;
    const contact = new T.Vector3(hatSide ? 230.87 : 229.62, hatSide ? 1.62 : 1.146, hatSide ? 31.905 : 32.046);
    const tip = contact.sub(new T.Vector3(x, y, z));
    const handle = tip.clone().multiplyScalar(-0.18);
    stick.beam("#efb56c", handle.toArray(), tip.toArray(), 0.034);
    stick.ball(ivory, tip.x, tip.y, tip.z, 0.048);
    stick.ball("#c07c59", 0, 0, 0, 0.157);
    stick.group.position.set(x, y, z);
    scene.add(stick.finish());
    const shoulderX = 230.31 + side * 0.246;
    b.beam("#7294d3", [shoulderX, 1.337, 31.28], [x, 1.119, 31.338], 0.161);
    b.beam("#c07c59", [x, 1.119, 31.338], [x, y, z], 0.122);
    return stick.group;
  });
  obstacles.push({ x: 230.28, z: 31.93, w: 1.38, d: 0.78 });
  obstacles.push({ x: 228, z: 24, w: 10, d: 5.32, overhang: 0.42 }, { x: 228, z: 31.32, w: 0.966, d: 0.8 });
  obstacles.push({ x: 226.29, z: 30.937, w: 1.35, d: 0.465 });
  for (const side of [-1, 1]) obstacles.push({ x: 228 + side * 5.112, z: 29.739, w: 0.922, d: 0.47 });
  mountain(scene, k, obstacles, scenery);
  boulevard(b, obstacles, scenery, chaseDepth);
  const palms = [
    [162, 49.7],
    [165, 32],
    [216, 34],
    [240, 35],
    [242, 16],
    [216, 15],
    [173, 31],
    [199, 55],
    [194, 18],

    [213, 57],
    [239, 57],
    [254, 25],

    [275, 26],
    [282, 50.4],
    [299, 46.3],
    [294, 29.5],
    [307, 45.6],
    [299, 24.4],
    [246, 34],
    [263, 34],
    [321, 46],
    [308, 19],
  ];
  const trunks = new Batch(k);
  const palmMatrices: T.Matrix4[] = [];
  const palmObj = new T.Object3D();
  palms.forEach(([x, z], i) => {
    const h = 6.389 + Math.sin(i) * 1.163;
    trunks.beam(wood, [x, 0, z], [x + 0.841, h, z], 0.382);
    for (let j = 0; j < 9; j++) {
      const a = j * 2.399;
      trunks.add(
        k.rock,
        j % 2 ? "#53a34b" : "#328453",
        x + 0.84 + Math.sin(a) * 1.48,
        h + Math.cos(j * 3) * 0.389,
        z + Math.cos(a) * 1.48,
        1.149,
        0.571,
        4.038,
        a,
        0.198
      );
    }
    palmObj.position.set(x, 0, z);
    palmObj.rotation.set(0, i * 2.4, 0);
    palmObj.scale.set(1, h / 6.27, 1);
    palmObj.updateMatrix();
    palmMatrices.push(palmObj.matrix.clone());
    b.shadow(x, 0.066, z, 5);
    obstacles.push({ x, z, w: 0.218, d: 0.218 });
  });
  scenery.instances("pier", "Palm", b.group, palmMatrices, trunks.finish());
  scene.add(b.finish(56), pads.finish(56));
  const park = attractions(scene, k, obstacles, scenery, mobile);
  return {
    ...park,
    chaseDepth,
    update: (...args: Parameters<typeof park.update>) => {
      const state = args[0],
        camera = args[1];
      const bass = state.accent("kick"),
        snare = state.accent("snare"),
        tick = state.accent("hat");
      practice(state.elapsed, bass, snare, camera.position);
      kick.group.scale.z = 1 + 0.044 * bass;
      hat.group.rotation.x = tick * 0.17 * Math.sin(state.ageOf("hat") * 56);
      sticks[0].rotation.x = -0.97 * (1 - snare);
      sticks[1].rotation.x = -0.47 * (1 - tick);
      park.update(...args);
    },
  };
}
const teal = "#107979";

const shonanLine = "#08655f",
  parkLine = "#ad392a";
function lineBoard(
  b: Batch,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  rows: readonly WayfindingRow[],
  yaw = 0
) {
  b.add(b.kit.plane, wayfinding(width / height, rows), x, y, z, width, height, 1, yaw);
}
function bothLines(first: WayfindingRow[1], second: WayfindingRow[1]): WayfindingRow[] {
  return [
    ["Shonan Monorail", first, shonanLine],
    ["Disneyland Monorail", second, parkLine],
  ];
}

// The elevated concourse links both end gates without blocking cars below.
function interchange(b: Batch, obstacles: Obstacle[]) {
  const y = deckHeight;
  b.box("#e8d6ae", 324.16, y - 0.21, 28, 18.87, 0.42, 6);
  b.box("#e8d6ae", 317, y - 0.21, 39, 4.55, 0.42, 16);
  const slab = rampSlab;
  b.box("#e8d6ae", slab.x, slab.y, slab.z, 4.55, slab.thickness, slab.length, 0, slab.slope);
  b.box("#e99f37", 324.3, y + 0.013, 28, 14.6, 0.022, 0.31);
  for (const x of [317, 331.6]) b.box("#e99f37", x, y + 0.014, x === 317 ? 26.5 : 29.5, 0.31, 0.024, 3.31);
  function fence(x: number, z: number, u: number, v: number, drop = 0) {
    const n = Math.ceil(Math.hypot(x - u, z - v) / 2);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      b.box(teal, x + (u - x) * t, y + 0.5 - drop * t, z + (v - z) * t, 0.079, 1.13, 0.079);
    }
    for (const h of [0.22, 0.63, 1.06]) b.beam(h > 1 ? ivory : teal, [x, y + h, z], [u, y + h - drop, v], 0.074);
  }
  for (let i = 0; i < 30; i++) {
    const top = (y * (i + 1)) / 30;
    b.box("#d6c8ad", 303.195 + i * 0.39, top / 2, 28, 0.391, top, 3.75);
    b.box(i === 0 || i === 29 ? gold : ivory, 303.038 + i * 0.39, top + 0.006, 28, 0.074, 0.014, 3.75);
  }
  for (const side of [-1, 1]) {
    const z = 28 + side * 1.846;
    fence(314.7, z, 303, z, y);
    obstacles.push({ x: 308.85, z, w: 5.85, d: 0.061, overhang: 0.04 });
  }
  for (const x of [305.95, 312.05]) b.box(teal, x, 1.09, 29.952, 0.127, 2.18, 0.14);
  b.box(blue, 309, 2.15, 29.982, 6.67, 1.063, 0.16);
  lineBoard(b, 309, 2.15, 30.071, 6.61, 1.01, bothLines("right", "right"));
  // Face the oncoming car at the foot of the stairs. The previous side
  // panel was nearly edge-on all the way to the zebra crossing.
  for (const z of [25.88, 30.12]) {
    b.box(blue, 303, 1.73, z, 0.14, 3.46, 0.14);
    obstacles.push({ x: 303, z, w: 0.07, d: 0.07 });
  }
  b.box(blue, 303, 3.42, 28, 0.18, 1.47, 4.54);
  lineBoard(b, 302.905, 3.42, 28, 4.47, 1.4, bothLines("up", "up"), -half);
  lineBoard(b, 303.095, 3.42, 28, 4.47, 1.4, [["Exit to town", "up", blue]], half);
  fence(318.92, 25, 333.55, 25);
  fence(319.2, 31, 329.59, 31);
  fence(333.55, 25, 333.55, 31);
  for (const s of [-1, 1]) {
    const x = 317 + s * 2.23;
    if (s < 0) fence(x, 25, x, 26.14);
    fence(x, s < 0 ? 29.86 : 31, x, 47);
    fence(x, 47, x, 77, y);
    obstacles.push({ x, z: 62, w: 0.06, d: 15 });
    b.box(teal, x, 2.55, 46, 0.36, 5.24, 0.39);
    b.box(teal, x, 1.75, 77, 0.134, 3.56, 0.132);
    const supportZ = s < 0 ? 25.68 : 27;
    b.box(teal, x, 2.53, supportZ, 0.32, 5.04, 0.39);
    obstacles.push({ x, z: 46, w: 0.18, d: 0.21 }, { x, z: supportZ, w: 0.18, d: 0.2 });
  }
  b.box(blue, 317, 3.35, 77, 4.62, 0.96, 0.17);
  lineBoard(b, 317, 3.35, 77.09, 4.55, 0.89, bothLines("up", "up"));

  for (const { x, z, width, front, back } of interchangeBoards) {
    b.box(blue, x, y + 2.89, z, width, 0.938, 0.134);
    lineBoard(b, x, y + 2.89, z + 0.072, width - 0.041, 0.893, bothLines(front[0], front[1]));
    const directions: WayfindingRow[] =
      back.length === 2
        ? [
            ["Disneyland Monorail", back[0], parkLine],
            ["Exit", back[1], blue],
          ]
        : [["Exit", back[0], blue]];
    lineBoard(b, x, y + 2.89, z - 0.072, width - 0.041, 0.893, directions, Math.PI);
    for (const side of [-1, 1]) b.box(teal, x + side * (width / 2 - 0.115), y + 1.29, z, 0.086, 2.58, 0.086);
  }
}
