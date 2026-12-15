import * as T from "three";

import { autopia, east, mover, south } from "./anaheim";
import { skyway, traffic, catwalks, basin, motorBoats } from "./skyway";
import { galleries } from "./galleries";
import { loading, tour, seatView, enclosures } from "./peopleMover";
import { depot } from "./depot";
import { gardens } from "./gardens";
import { ribbon } from "./land";
import { nearArcade, Obstacle, randomSequence } from "./map";
import { darkRide } from "./mountain";
import {
  autopiaPosts,
  discoveries,
  driveTires,
  moverColors,
  moverDistance,
  moverDoor,
  moverPaint,
  moverScale,
  moverTrains,
  moverWidth,
  platformSpeed,
  Park,
  rides,
} from "./park";
import { pilot } from "./pilot";
import { Scenery } from "./scenery";
import { Batch, ink, ivory, metal, Palette, wood } from "./shapes";
import { visitor } from "./visitors";
import { gangways } from "./express";
import { markSeven } from "./streamliner";

const orange = "#f05327",
  teal = "#118a88",
  gold = "#ffb62b",
  blue = "#203852",
  half = Math.PI / 2;
const point = (path: T.CatmullRomCurve3, t: number) => path.getPointAt((t + 1) % 1);

function peopleCar(k: Palette, models: Scenery, index: number) {
  const b = new Batch(k);
  const shade = moverPaint[index];
  b.round(ivory, 0, 0.31, 0, 1.82, 0.26, 2.66, 0.11);
  for (const s of [-1, 1]) {
    b.round(ivory, 0, 0.756, s * 1.168, 1.882, 0.752, 0.485, 0.172);
    b.round(shade, 0, 0.55, s * 1.168, 1.9, 0.205, 0.492, 0.06);
    b.round(ivory, 0, 0.669, s * 0.82, 1.558, 0.189, 0.554, 0.081);
    b.cylinder(metal, 0, 1.5, s * 1.15, 0.052, 1.01);
  }
  const car = models.site("tomorrowland", moverColors[index], b.finish());
  car.scale.set(moverWidth, 1, moverScale);
  const fallback = new Batch(k);
  fallback.round("#fafaf1", 0, 0.118, 0, 2.036, 0.166, 2.95, 0.08);
  const roof = models.site("tomorrowland", "MoverCanopy", fallback.finish());
  roof.position.y = 1.95;
  car.add(roof);
  return Object.assign(car, { roof });
}

// Sweep each face of the guideway around the closed curve. Adjacent spans
// share the same cross section even on the outside of a tight bend.
function guideway(b: Batch, id: number) {
  const path = rides[id].path;
  const count = Math.ceil(path.getLength() / 0.61);
  const sections = Array.from({ length: count }, (_, i) => {
    const p = path.getPointAt(i / count),
      t = path.getTangentAt(i / count);
    return { p, side: new T.Vector3(t.z, 0, -t.x).normalize() };
  });
  const vertices: number[] = [],
    colors: number[] = [],
    indices: number[] = [];
  function sweep(paint: string, offset: number, lift: number, w: number, h: number) {
    const color = new T.Color(paint);
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (let face = 0; face < 4; face++) {
      const start = vertices.length / 3;
      sections.forEach(({ p, side }, i) => {
        for (const corner of [face, (face + 1) % 4]) {
          const [a, v] = corners[corner],
            x = offset + (a * w) / 2;
          vertices.push(p.x + x * side.x, p.y + lift + (v * h) / 2, p.z + x * side.z);
          colors.push(color.r, color.g, color.b);
        }
        const j = start + i * 2,
          next = start + ((i + 1) % count) * 2;
        indices.push(j, j + 1, next, j + 1, next + 1, next);
      });
    }
  }
  sweep("#bfc7bc", 0, -0.464, id === 0 ? 1.51 : 0.746, 0.805);
  if (id === 0) {
    sweep("#429aaf", 0, -0.467, 1.54, 0.179);
    for (const a of [-1, 1]) sweep(ivory, a * 0.55, -0.028, 0.134, 0.131);
  } else {
    sweep("#7f909a", 0, -0.784, 0.764, 0.054);
    sweep("#e2e1d6", 0, -0.129, 0.775, 0.093);
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const beam = new T.Mesh(geometry, new T.MeshLambertMaterial({ vertexColors: true }));
  beam.castShadow = beam.receiveShadow = true;
  b.group.add(beam);
}
function track(b: Batch, id: number, obstacles: Obstacle[]) {
  guideway(b, id);
  const others = rides.flatMap(({ path }, i) => (i === 1 ? [] : path.getSpacedPoints(Math.ceil(path.getLength()))));
  const path = rides[id].path,
    n = id === 0 ? driveTires * 2 : Math.ceil(path.getLength() / 1.45);
  for (let j = 0; j < n; j++) {
    const p = path.getPointAt(j / n),
      q = path.getPointAt((j + 1) / n);
    const angle = Math.atan2(q.x - p.x, q.z - p.z),
      pitch = -Math.asin((q.y - p.y) / q.distanceTo(p));
    const x = (p.x + q.x) / 2,
      z = (p.z + q.z) / 2,
      y = (p.y + q.y) / 2;
    if (id === 0 && j % 2 === 0) {
      b.box("#445058", x, y - 0.046, z, 0.392, 0.045, 0.603, angle, pitch);
      b.add(b.kit.pole, ink, x, y - 0.176, z, 0.444, 0.208, 0.444, angle, pitch, half);
    }
    if (j % 7 === 0) {
      if (Math.abs(z - 283) < 10 && Math.abs(x - 507) < 18) continue;
      if (
        Math.hypot((x - basin.x) / basin.rx, (z - basin.z) / basin.rz) < 1.08 ||
        nearArcade(x, z) ||
        Math.hypot(x - east(1648), z - south(489)) < 34 ||
        Math.hypot(x - loading.x, z - loading.z) < 19 ||
        (x > 385 && x < 463 && z > -31 && z < 117) ||
        Math.hypot(x - 446.7, z - 160.8) < 39 ||
        Math.hypot(x - 534, z - 44) < 34 ||
        (x > 480 && x < 505 && z > 85 && z < 150) ||
        (x > 540 && x < 563 && z > 6 && z < 19) ||
        Math.abs(z - 36) < 7 ||
        (x < 345 && z < 68 && z > 16)
      )
        continue;
      if (others.some((p) => p.y < y - 1.5 && Math.hypot(p.x - x, p.z - z) < 2.43)) continue;
      if (id === 2 && j % 14 !== 0) continue;
      b.add(b.kit.pole, ivory, x, (y - 0.775) * 0.5, z, 0.617, y - 0.775, 0.617);
      if (id === 0) {
        for (const a of [-1, 1])
          b.beam(
            ivory,
            [x, y - 2.29, z],
            [x + 0.78 * a * Math.cos(angle), y - 0.85, z - 0.78 * a * Math.sin(angle)],
            0.317
          );
      } else b.box(teal, x, y - 1, z, 1.763, 0.427, 1.021, angle);
      b.box(blue, x, 0.362, z, 0.869, 0.724, 0.858);
      obstacles.push({ x, z, w: 0.42, d: 0.42, overhang: 0.47 });
    }
  }
}

function station(b: Batch, models: Scenery, obstacles: Obstacle[]) {
  const { x, z } = discoveries[0];
  const fallback = new Batch(b.kit);
  fallback.cylinder(blue, 0, 2, 0, 2.6, 4);
  fallback.cylinder(ivory, 0, 4.53, 0, 12, 0.78);
  fallback.cylinder(ivory, 0, 7.99, 0, 12, 0.51);
  fallback.sign("PEOPLEMOVER", 0, 3.25, 4.7, 7.91, 1.01, blue);
  const tower = models.site("tomorrowland", "JetTower", fallback.finish());
  const jets = models.site("tomorrowland", "OrbitJets");
  tower.add(jets);
  jets.position.y = 14.7;
  tower.scale.set(2.36, 1, 2.36);
  tower.position.set(x, 0, z);
  b.group.add(tower);
  obstacles.push(
    { x: x - 2.71, z: z + 11.16, w: 7.85, d: 0.32 },
    { x, z, w: 3.69, d: 3.69 },
    { x: x - 14, z, w: 9.6, d: 2.47 }
  );
  b.cylinder("#e2ba8c", x, 0.038, z, 44, 0.061);
  b.cylinder("#e6d5b6", x, 0.075, z, 38, 0.037);
  b.cylinder("#88abb2", x, 0.104, z, 29, 0.035);
  const deck = new Batch(b.kit);
  deck.add(new T.RingGeometry(5.4, 10.61, 160), "#94aab0", 0, 4.913, 0, 1, 1, 1, 0, -half);
  deck.add(new T.RingGeometry(10.33, 10.54, 160), gold, 0, 4.921, 0, 1, 1, 1, 0, -half);
  for (let i = 0; i < 80; i++) {
    const angle = (i * Math.PI) / 40;
    deck.box("#586d76", 8 * Math.sin(angle), 4.918, 8 * Math.cos(angle), 0.023, 0.007, 5.16, angle);
  }
  // The open centre of the rotating floor surrounds the fixed speed ramp.
  visitor(deck, -1.482, 4.93, 7.11, -2.9, 1, false, true);
  visitor(deck, 0.45, 4.93, 7.42, -2.81, 3);
  visitor(deck, 1.18, 4.93, 7.73, -2.49, 4);
  const turntable = deck.finish();
  turntable.position.set(x, 0, z);
  b.group.add(turntable);
  for (const s of [-1, 1]) {
    b.box("#edbb85", x + s * 11.2, 0.05, z + 23, 1.92, 0.14, 5.44);
    for (let i = 0; i < 8; i++)
      b.ball(i % 2 ? "#3b8448" : "#699a48", x + s * 11.2, 0.36, z + 21 + i * 0.62, 1.42, 0.92, 1.4);
    const palm = models.site("pier", "Palm");
    palm.position.set(x + s * 11.2, 0, z + 22.4);
    palm.scale.setScalar(1.34);
    b.group.add(palm);
    obstacles.push({ x: x + s * 11.2, z: z + 22.4, w: 0.52, d: 0.52 });
  }
  // Dispatch monitors are hung on the fixed inside rim, clear of the
  // waiting guest and the tilting canopy.
  for (let n = -2; n <= 2; n++) {
    const a = n * 0.158;
    const dx = 7.8 * Math.cos(a),
      dz = 7.8 * Math.sin(a);
    b.box(ink, x + dx, 7.19, z + dz, 0.58, 0.66, 0.94, -a);
    b.box("#69adb0", x + dx * 1.039, 7.19, z + dz * 1.039, 0.036, 0.49, 0.73, -a);
    b.cylinder(metal, x + dx, 7.56, z + dz, 0.07, 0.26);
  }
  visitor(b, x + 5.13, 0.12, z + 4.11, -1.94, 0);
  visitor(b, x + 5.34, 0.12, z + 5.02, -2.89, 4);
  return { jets, turntable };
}

// The speed tunnel wraps around the back of the theater. Each
// panel follows the guideway so the outside shell clears the beam above it.
function showTunnel(b: Batch) {
  // Original projected animation: an entry in darkness, angular wire
  // frames, then low lanes of light and a blue curtain at the exit.
  // Use actual surface distance so both sides move in the same direction.
  const clock = { value: 0 };
  const walls = new T.ShaderMaterial({
    uniforms: { clock },
    side: T.DoubleSide,
    vertexShader: `varying vec2 st;
       void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 st;
    uniform float clock;
    float line(float v,float w) {
      float edge=abs(fract(v+.5)-.5);
      return 1.-smoothstep(w,w+.016,edge);
    }
    void main(){
      float d=st.x;
      float x=d*17.7+clock*.5;
      float y=st.y;
      float pulse=.5+.5*sin(6.28*(x*.42+clock*.2));
      float depth=1./(.3+abs(y-.53));
      float grid=max(line((d-.25)*14.*depth+clock*.54,.025),line(depth*1.8,.021));
      vec2 cell=vec2(fract(x*.27)-.5,y-.53);
      vec2 q=vec2(cell.x*3.,cell.y+.08*sin(x));
      float shell=abs(abs(q.y)+max(0.,abs(q.x)-.13)*.68-.16);
      float hull=1.-smoothstep(.005,.016,shell);
      float slit=(1.-smoothstep(.005,.017,abs(q.y-.027)))*(1.-smoothstep(.13,.25,abs(q.x)));
      float edge=smoothstep(.02,.16,y)*(1.-smoothstep(.85,.99,y));
      float border=1.-smoothstep(.009,.024,abs(abs(y-.46)-.29));
      vec3 col=vec3(.0006,.0012,.003);
      vec3 cyan=vec3(.22,.61,.78);
      vec3 amber=vec3(.95,.29,.07);
      vec3 tint=mix(cyan,amber,smoothstep(.77,.95,pulse));
      vec3 mesh=vec3(.13,.4,.33)*grid*(.13+.33*pulse)*edge;
      float v=y-.34-.12*sin(x*.8+clock*.37);
      float lanes=line(v*7.,.024)*smoothstep(.22,.34,y)*(1.-smoothstep(.47,.67,y));
      float sweep=fract(.41*x+clock*.92);
      float streak=smoothstep(.24,.94,sweep)*(1.-smoothstep(.94,1.,sweep));
      vec3 run=tint*(.035+.64*lanes)*streak+cyan*border*.29;
      float gate=smoothstep(.09,.2,d)*(1.-smoothstep(.74,.84,d));
      col+=gate*mix(mesh,run,smoothstep(.32,.48,d));
      col+=gate*(tint*hull*.59+cyan*slit)*(.71+.22*pulse);
      col+=gate*vec3(.12,.33,.51)*exp(-12.*shell)*.32;
      float end=smoothstep(.78,.87,d)*(1.-smoothstep(.89,.93,d));
      col+=end*vec3(.095,.23,.75)*(.34+.53*line(x*4.,.07)+.22*pulse);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
  });

  const segments = Math.ceil((tour.daylight - tour.tunnel) / 0.55);
  const panel = new T.PlaneGeometry(1, 1, segments, 1);
  for (const s of [-1, 1]) {
    const side = new Batch(b.kit);

    b.group.add(side.group);
    const surface = panel.clone();
    const pos = surface.getAttribute("position");
    for (let i = 0; i <= segments; i++) {
      const t = (tour.tunnel + ((tour.daylight - tour.tunnel) * i) / segments) / mover.getLength(),
        p = mover.getPointAt(t),
        v = mover.getTangentAt(t);
      const a = Math.atan2(v.x, v.z);
      const x = p.x + s * 1.57 * Math.cos(a),
        z = p.z - s * 1.57 * Math.sin(a);
      for (let r = 0; r < 2; r++) pos.setXYZ(i + (segments + 1) * r, x, p.y + (r ? -0.13 : 2.63), z);
      side.box(blue, x + s * 0.103 * Math.cos(a), p.y + 1.25, z - s * 0.103 * Math.sin(a), 0.149, 2.83, 0.85, a);
      if (i % 8 === 0 || i === segments)
        side.box(ivory, x + s * 0.177 * Math.cos(a), p.y + 1.25, z - s * 0.177 * Math.sin(a), 0.131, 2.62, 0.086, a);
      if (s === 1) b.box("#254869", p.x, p.y + 2.71, p.z, 3.59, 0.139, 0.87, a);
    }
    side.finish().add(new T.Mesh(surface, walls));
  }
  panel.dispose();
  return (seconds: number) => {
    clock.value = seconds;
  };
}

export function attractions(scene: T.Scene, k: Palette, obstacles: Obstacle[], models: Scenery) {
  const b = new Batch(k);
  for (const i of [0, 2]) track(b, i, obstacles);
  const { jets, turntable } = station(b, models, obstacles);
  const tunnel = showTunnel(b);
  // Frame the double guideway with paired piers, leaving the road open.
  for (const x of [391, 404, 417, 430, 443]) {
    for (const side of [-1, 1]) {
      const z = 36 + side * 5.24;
      b.box(ivory, x, 1.69, z, 0.412, 3.38, 0.48);
      b.beam(ivory, [x, 2.6, z], [x, 3.97, 36 + side * 1.7], 0.398);
      b.box(teal, x, 0.321, z, 0.73, 0.642, 0.721);
      obstacles.push({ x, z, w: 0.366, d: 0.365, overhang: 0.04 });
    }
    b.box(ivory, x, 4.02, 36, 0.493, 0.298, 10.94);
    b.box(blue, x, 3.877, 36, 0.5, 0.06, 4.6);
  }
  // Paired palm courtyards mark the end of the two show buildings.
  for (const [x, z] of [
    [377, 24],
    [377, 48],
    [464, 13],
    [504, 59],
    [517, 92],
    [460, 120],
    [514, 155],
    [516, 186],
    [474, 225],
    [544, -21],
    [536, 10],
  ]) {
    b.cylinder(ivory, x, 0.237, z, 5, 0.474);
    b.cylinder("#41825a", x, 0.51, z, 4.72, 0.57);
    const palm = models.site("pier", "Palm");
    palm.position.set(x, 0.55, z);
    b.group.add(palm);
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        xx = x + 1.9 * Math.cos(a),
        zz = z + 1.9 * Math.sin(a);
      b.ball(i % 3 ? "#61a444" : "#407e50", xx, 0.745, zz, 1.16, 0.83, 1.16);
      b.ball(i % 4 ? gold : ivory, xx, 1.12, zz, 0.216);
    }
    obstacles.push({ x, z, w: 2.12, d: 2.12, overhang: 0.37 });
  }
  const stops = [depot(k, false, obstacles, models), depot(k, true, obstacles, models)];
  for (const stop of stops) scene.add(stop.group);
  motorway(scene, b, obstacles);
  const mountainView = galleries(b, obstacles, models);
  const cruise = motorBoats(b, obstacles);
  const cable = skyway(b, models, obstacles);
  const autos = traffic(b);
  catwalks(b);
  const lagoon = gardens(b, obstacles, models);
  const rand = randomSequence(12);
  const samples = rides.flatMap(({ path }, id) =>
    id === 1 ? [] : path.getSpacedPoints(Math.ceil(path.getLength() / 2))
  );
  const canopy = new Batch(k);
  const pine: T.Matrix4[] = [];
  for (let j = 0; j < 2800; j++) {
    const x = 329 + rand() * 317,
      z = -225 + rand() * 513;
    if (
      nearArcade(x, z) ||
      (x < 353 && z > -16 && z < 89) ||
      (x > 431 && x < 467 && z > -157 && z < -102) ||
      (x > 456 && x < 549 && z > -46 && z < -31) ||
      (x > 380 && x < 590 && z > -39 && z < 226) ||
      Math.hypot(x - east(1648), z - south(489)) < 36 ||
      obstacles.some((o) => Math.abs(o.x - x) < o.w + 3.6 && Math.abs(o.z - z) < o.d + 3.6) ||
      samples.some((p) => Math.hypot(x - p.x, z - p.z) < 3.7)
    )
      continue;
    const h = 3 + rand() * 6;
    pine.push(
      new T.Matrix4()
        .makeRotationY(j)
        .scale(new T.Vector3(h / 13, h / 11, h / 13))
        .setPosition(x, 0, z)
    );
    canopy.add(k.pole, wood, x, h * 0.38, z, 0.355, h * 0.76, 0.355);
    canopy.add(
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
  models.grove(b.group, canopy.finish(), new Map([["CloudPine", pine]]));
  const scenery = b.finish();
  scene.add(scenery);
  const express = markSeven(k, models);
  const joints = gangways(express.cars);
  scene.add(joints.mesh);
  const interior = new T.Scene();
  let animateRide: ReturnType<typeof darkRide> | undefined;
  const canopies: T.Group[] = [];
  const fleets = rides.map((_, id) =>
    id === 1
      ? []
      : id === 2
      ? express.cars.map((g) => {
          scene.add(g);
          return g;
        })
      : Array.from({ length: id === 3 ? 1 : 4 * moverTrains }, (_, i) => {
          const makeCar = () => {
            const car = peopleCar(k, models, Math.floor(i / 4) % moverColors.length);
            canopies.push(car.roof);
            return car;
          };
          const g = id === 3 ? roadster(k) : makeCar();
          if (id === 0 && i % 4 !== 0 && i % 3 !== 0) {
            const riders = new Batch(k, false);
            visitor(riders, 0.342, 0.85, 0.748, Math.PI + 0.16, i, true);
            if (i % 2) visitor(riders, -0.366, 0.85, 0.748, Math.PI - 0.26, i + 1, true);
            g.add(riders.finish());
          }
          scene.add(g);
          return g;
        })
  );
  const drawbars = new T.InstancedMesh(k.cube, new T.MeshLambertMaterial({ color: ink }), 3 * moverTrains);
  drawbars.frustumCulled = false;
  scene.add(drawbars);
  const leaves = new T.InstancedMesh(k.rounded(0.082, 0.718, 0.448, 0.039), k.paint, 4 * fleets[0].length);
  const stripes = new T.InstancedMesh(k.cube, k.paint, leaves.count);
  stripes.frustumCulled = false;
  stripes.receiveShadow = true;
  scene.add(stripes);
  leaves.frustumCulled = false;
  leaves.castShadow = leaves.receiveShadow = true;
  fleets[0].forEach((_, i) => {
    const color = new T.Color(moverPaint[Math.floor(i / 4) % moverPaint.length]);
    for (let j = 0; j < 4; j++) stripes.setColorAt(4 * i + j, color);
  });
  scene.add(leaves);
  const leaf = new T.Object3D();
  const bar = new T.Object3D();
  const panel = pilot(k);
  fleets[2][0].add(panel.group);
  const rider = new T.Group();
  scene.add(rider);
  // Anchor the wait on the platform. At the open door the car and
  // platform frames coincide, avoiding a cut through the canopy.
  const atDoor = (d: number) => point(mover, d / mover.getLength());
  const wait = new T.PerspectiveCamera();
  wait.position.copy(atDoor(-2));
  wait.lookAt(atDoor(-0.96).sub(atDoor(-3.04)).add(wait.position));
  wait.translateX(1.79);
  wait.translateY(1.688);
  const view = new T.Object3D();
  let previous = -2;
  return {
    interior,
    rider,
    pick: panel.pick,
    dispose: panel.dispose,
    rearview: panel.rearview,
    update: (state: Park, camera: T.PerspectiveCamera, orbit: number, tilt: number) => {
      rider.visible = (state.id === 0 || state.id === 3) && !state.guest;
      if (state.id === 1) {
        animateRide ??= darkRide(interior, k, models);
        animateRide(state, camera, orbit, tilt);
        return;
      }
      cruise(state.elapsed);
      cable(state.elapsed);
      // The stationary driveable car occupies the same guide rail at the
      // platform. Only draw it when the player has the course.
      fleets[3][0].visible = state.id === 3;
      autos(state.elapsed, state.id !== 3 && camera.position.x > 300);
      lagoon(state.elapsed);
      tunnel(state.elapsed);
      mountainView(state.elapsed);

      turntable.rotation.y = (-state.beltSeconds * platformSpeed) / 11.6;
      jets.rotation.y = state.elapsed * 0.39;
      panel.group.visible = state.id === 2 && state.guest && !state.passenger;
      if (panel.group.visible) panel.update(state);
      express.doors(state.dock ? 1 : -1, state.id === 2 || (state.platform && !state.inService) ? state.doorOpen : 0);
      stops.forEach((stop, i) => stop.signal(state.id === 2 && state.locked && Boolean(i) === Boolean(state.dock)));
      rides.forEach(({ path }, id) => {
        const length = path.getLength();
        const riding = state.id === id;
        if (!riding && id !== 0 && id !== 2 && previous !== id && previous !== -2) return;
        if (id === 0) {
          const active = riding || camera.position.x >= 150;
          if (drawbars.visible !== active) {
            drawbars.visible = leaves.visible = stripes.visible = active;
            fleets[id].forEach((car) => (car.visible = active));
          }
          if (!active) return;
        }
        const d = riding ? state.dock * length + state.travel : id === 2 ? state.expressDistance : 0;
        if (id === 2) joints.update(d);
        fleets[id].forEach((g, i) => {
          const t = (id === 0 ? moverDistance(state.belt, i) : id === 2 ? d : d - i * 4.04) / length;
          if (id !== 2) {
            const p = point(path, t);
            g.position.copy(p);
            view.position.copy(p);
            if (id === 0) {
              if (i % 4) {
                const front = fleets[0][i - 1].position;
                bar.position.lerpVectors(front, p, 0.5);
                bar.lookAt(front);
                bar.position.y += 0.22;
                bar.scale.set(0.173, 0.143, front.distanceTo(p));
                bar.updateMatrix();
                drawbars.setMatrixAt(i - 1 - Math.floor(i / 4), bar.matrix);
              }
              view.lookAt(
                point(path, t + 1.04 / length)
                  .sub(point(path, t - 1.04 / length))
                  .add(p)
              );
            } else view.lookAt(point(path, t + 1.39 / length));
            view.rotateY(Math.PI);
            if (id === 3 && riding) {
              const dir = path.getTangentAt((t + 1) % 1);
              g.position.x -= state.offset * dir.z;
              g.position.z += state.offset * dir.x;
              view.rotateY(-state.steering * 0.106);
              g.getObjectByName("wheel")!.rotation.z = -state.steering * 0.881;
            }
            g.quaternion.copy(view.quaternion);
          }
          const p = g.position;
          if (id === 0) {
            const open = moverDoor(t * length);
            // A single sunroof tips toward the outside rail as the two
            // door leaves retract on the turntable side.
            canopies[i].rotation.z = 0.32 * open;
            for (let j = 0; j < 4; j++) {
              const slide = j >= 2 ? open : 0;
              leaf.position
                .set(
                  (j < 2 ? -1 : 1) * moverWidth * (0.918 + 0.107 * Math.min(slide * 4, 1)),
                  0.739,
                  (j % 2 ? 1 : -1) * (0.226 + 0.43 * slide) * moverScale
                )
                .applyQuaternion(g.quaternion)
                .add(p);
              leaf.quaternion.copy(g.quaternion);
              leaf.scale.set(1, 1, moverScale);
              leaf.updateMatrix();
              leaves.setMatrixAt(4 * i + j, leaf.matrix);
              leaf.translateY(-0.187);
              leaf.scale.set(0.084, 0.215, 0.448 * moverScale);
              leaf.updateMatrix();
              stripes.setMatrixAt(4 * i + j, leaf.matrix);
            }
          }
          if (id === 2) {
            const cabin = g.getObjectByName("seats");
            if (cabin) cabin.visible = !!state.platform || (riding && (state.passenger || state.doorOpen > 0));
            if (!riding || i !== (state.passenger ? state.coach : 0)) return;
          } else if (!riding || i !== (id === 0 ? state.boarded * 4 : 0)) return;

          if (state.guest) {
            camera.position
              .set(
                id === 2 ? (state.passenger ? 0.235 : 0.057) : id === 0 ? 0.32 * moverWidth : 0,
                id === 2 ? (state.passenger ? 1.329 : 1.519) : id === 3 ? 1.163 : 1.621,
                id === 2 ? (state.passenger ? 0.12 : -1.216) : id === 0 ? 0.8 * moverScale : 0.292
              )
              .applyQuaternion(g.quaternion)
              .add(g.position);
            camera.quaternion.copy(g.quaternion);
            if (id === 0 && (d < 0 || d > length - 2)) {
              // Enter through the open side before settling onto the rear
              // bench. Reverse that path as the train reaches unloading.
              const board = T.MathUtils.smoothstep(d < 0 ? d : -2 + length - d, -2, 0);
              const cross = T.MathUtils.smoothstep(board, 0, 0.62);
              const sit = T.MathUtils.smoothstep(board, 0.53, 1);
              camera.position
                .set(1.79 - (1.79 - 0.32 * moverWidth) * cross, 1.688 - 0.067 * sit, 0.8 * moverScale * sit)
                .applyQuaternion(g.quaternion)
                .add(p);
              if (d < -2) {
                camera.position.copy(wait.position);
                camera.quaternion.copy(wait.quaternion);
                camera.rotateY(2.17 * T.MathUtils.smoothstep(-d, 2, 6));
              }
            }
            if (id === 0) {
              const { lean, heading, pitch } = seatView(d, orbit, tilt);
              camera.translateX((lean > 0 ? -0.71 : -0.31) * lean);
              camera.translateY(0.105 * Math.abs(lean));
              camera.translateZ(-0.39 * Math.abs(lean));
              camera.rotateY(heading);
              camera.rotateX(pitch);
            } else {
              camera.rotateY(orbit);
              camera.rotateX(tilt);
            }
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
            rider.quaternion.copy(g.quaternion);
            if (id === 0) rider.position.set(0.17 * moverWidth, -0.19, 0.906 * moverScale);
            else rider.position.set(0.49, -0.45, 0.44);
            rider.position.applyQuaternion(g.quaternion).add(g.position);
            if (id === 0) {
              // Keep the lens below the loading canopy and above the deck.
              // Aim between the first two cars so the consist stays in shot.
              const gap = Math.min(Math.abs(d), length - d);
              // Follow from just behind the first roof inside the enclosed galleries.
              const indoors = Math.max(
                ...enclosures.map(
                  ([a, b]) => T.MathUtils.smoothstep(d, a - 8, a - 2) * (1 - T.MathUtils.smoothstep(d, b + 2, b + 8))
                )
              );
              // Pull inside the tree line through the orchard. Keep the
              // outside view broad on the lagoon and the open avenue.
              const woods = T.MathUtils.smoothstep(d, 648, 679) * (1 - T.MathUtils.smoothstep(d, 952, 980));
              const radius = 4.22 + T.MathUtils.smoothstep(gap, 6, 15) * 1.04;
              const reach = T.MathUtils.lerp(T.MathUtils.lerp(radius, 2.62, woods), 1.24, indoors);
              const target = point(path, t - 1.545 / length);
              camera.position
                .set(
                  Math.sin(angle) * reach,
                  T.MathUtils.lerp(T.MathUtils.clamp(1.53 + tilt * 1.6, 0.67, 2.19), 2.38, indoors),
                  Math.cos(angle) * reach
                )
                .applyQuaternion(g.quaternion)
                .add(target);
              camera.lookAt(target.x, target.y + 0.996, target.z);
              return;
            }
            camera.position
              .set(Math.sin(orbit) * 4.6, T.MathUtils.clamp(2.03 + tilt * 2, 0.82, 2.81), Math.cos(orbit) * 4.6)
              .applyQuaternion(g.quaternion)
              .add(g.position);
            camera.lookAt(g.position.x, g.position.y + 0.791, g.position.z);
          }
        });
        if (id === 0)
          drawbars.instanceMatrix.needsUpdate =
            leaves.instanceMatrix.needsUpdate =
            stripes.instanceMatrix.needsUpdate =
              true;
      });
      previous = state.id;
    },
  };
}

function motorway(scene: T.Scene, b: Batch, obstacles: Obstacle[]) {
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
  const { x, z } = discoveries[3];
  for (let i = 0; i < 720; i++) {
    const p = autopia.getPointAt(i / 720),
      v = autopia.getTangentAt(i / 720);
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
  for (const post of autopiaPosts) {
    b.cylinder(metal, post.x, 1.777, post.z, 0.184, 3.611);
    obstacles.push({ ...post, w: 0.1, d: 0.1 });
  }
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
