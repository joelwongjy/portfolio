import * as T from "three";

import { autopia, east, mover, south } from "./anaheim";
import { skyway, traffic, catwalks, basin, motorBoats } from "./skyway";
import { galleries } from "./galleries";
import { loading, tour, seatView, enclosures, passage } from "./peopleMover";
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

// Pre-bake a uniform arc-length lookup table for the PeopleMover loop so
// per-frame fleet updates run in O(1) without binary searches or allocations.
const moverLutCount = 4096;
const moverLut = (() => {
  const arr = new Float32Array(moverLutCount * 3);
  const v = new T.Vector3();
  for (let i = 0; i < moverLutCount; i++) {
    mover.getPointAt(i / moverLutCount, v);
    arr[i * 3] = v.x;
    arr[i * 3 + 1] = v.y;
    arr[i * 3 + 2] = v.z;
  }
  return arr;
})();
function sampleMover(t: number, out: T.Vector3) {
  const u = (((t % 1) + 1) % 1) * moverLutCount;
  const i0 = Math.floor(u) % moverLutCount;
  const i1 = (i0 + 1) % moverLutCount;
  const f = u - Math.floor(u);
  const o0 = i0 * 3,
    o1 = i1 * 3;
  return out.set(
    moverLut[o0] + (moverLut[o1] - moverLut[o0]) * f,
    moverLut[o0 + 1] + (moverLut[o1 + 1] - moverLut[o0 + 1]) * f,
    moverLut[o0 + 2] + (moverLut[o1 + 2] - moverLut[o0 + 2]) * f
  );
}

function peopleCarFallback(k: Palette, index: number) {
  const b = new Batch(k);
  const shade = moverPaint[index];
  b.round(ivory, 0, 0.31, 0, 1.82, 0.26, 2.66, 0.11);
  for (const s of [-1, 1]) {
    b.round(ivory, 0, 0.756, s * 1.168, 1.882, 0.752, 0.485, 0.172);
    b.round(shade, 0, 0.55, s * 1.168, 1.9, 0.205, 0.492, 0.06);
    b.round(ivory, 0, 0.669, s * 0.82, 1.558, 0.189, 0.554, 0.081);
    b.cylinder(metal, 0, 1.5, s * 1.15, 0.052, 1.01);
  }
  return b.finish();
}

// Sweep each face of the guideway around the closed curve, then split into
// contiguous chunks after computing full-loop normals so frustum and shadow
// culling skip off-screen arcs with identical shading at every seam.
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
  let stripCount = 0;
  function sweep(paint: string, offset: number, lift: number, w: number, h: number) {
    const color = new T.Color(paint);
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    for (let face = 0; face < 4; face++) {
      stripCount++;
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
  const full = new T.BufferGeometry();
  full.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  full.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  full.setIndex(indices);
  full.computeVertexNormals();
  const posArr = full.getAttribute("position").array as Float32Array;
  const normArr = full.getAttribute("normal").array as Float32Array;
  const colArr = full.getAttribute("color").array as Float32Array;
  const mat = new T.MeshLambertMaterial({ vertexColors: true });
  const chunks = 8;
  for (let c = 0; c < chunks; c++) {
    const s0 = Math.floor((c * count) / chunks);
    const s1 = Math.floor(((c + 1) * count) / chunks);
    const segs = s1 - s0;
    if (segs <= 0) continue;
    const vertsPerStrip = (segs + 1) * 2;
    const cPos = new Float32Array(stripCount * vertsPerStrip * 3);
    const cNorm = new Float32Array(stripCount * vertsPerStrip * 3);
    const cCol = new Float32Array(stripCount * vertsPerStrip * 3);
    const cIdx = new Uint32Array(stripCount * segs * 6);
    let vPtr = 0,
      iPtr = 0;
    for (let st = 0; st < stripCount; st++) {
      const baseVert = vPtr / 3;
      const srcStrip = st * count * 2;
      for (let k = 0; k <= segs; k++) {
        const seg = (s0 + k) % count;
        for (let pair = 0; pair < 2; pair++) {
          const src = (srcStrip + seg * 2 + pair) * 3;
          cPos[vPtr] = posArr[src];
          cPos[vPtr + 1] = posArr[src + 1];
          cPos[vPtr + 2] = posArr[src + 2];
          cNorm[vPtr] = normArr[src];
          cNorm[vPtr + 1] = normArr[src + 1];
          cNorm[vPtr + 2] = normArr[src + 2];
          cCol[vPtr] = colArr[src];
          cCol[vPtr + 1] = colArr[src + 1];
          cCol[vPtr + 2] = colArr[src + 2];
          vPtr += 3;
        }
        if (k < segs) {
          const j = baseVert + k * 2,
            next = j + 2;
          cIdx[iPtr++] = j;
          cIdx[iPtr++] = j + 1;
          cIdx[iPtr++] = next;
          cIdx[iPtr++] = j + 1;
          cIdx[iPtr++] = next + 1;
          cIdx[iPtr++] = next;
        }
      }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.BufferAttribute(cPos, 3));
    geo.setAttribute("normal", new T.BufferAttribute(cNorm, 3));
    geo.setAttribute("color", new T.BufferAttribute(cCol, 3));
    geo.setIndex(new T.BufferAttribute(cIdx, 1));
    geo.computeBoundingSphere();
    const beam = new T.Mesh(geo, mat);
    beam.castShadow = beam.receiveShadow = true;
    beam.updateMatrix();
    beam.matrixAutoUpdate = false;
    b.group.add(beam);
  }
  full.dispose();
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

function station(b: Batch, models: Scenery, obstacles: Obstacle[], palms: T.Matrix4[]) {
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
    palms.push(new T.Matrix4().makeScale(1.34, 1.34, 1.34).setPosition(x + s * 11.2, 0, z + 22.4));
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
    const surfaceMesh = new T.Mesh(surface, walls);
    surfaceMesh.updateMatrix();
    surfaceMesh.matrixAutoUpdate = false;
    side.finish(56).add(surfaceMesh);
  }
  panel.dispose();
  return (seconds: number) => {
    clock.value = seconds;
  };
}

export function attractions(scene: T.Scene, k: Palette, obstacles: Obstacle[], models: Scenery, mobile = false) {
  const b = new Batch(k);
  for (const i of [0, 2]) track(b, i, obstacles);
  const palms: T.Matrix4[] = [];
  const { jets, turntable } = station(b, models, obstacles, palms);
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
    palms.push(new T.Matrix4().makeTranslation(x, 0.55, z));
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
  const lagoon = gardens(b, obstacles, models, palms);
  models.instances("pier", "Palm", b.group, palms);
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
  const scenery = b.finish(56);
  scene.add(scenery);
  const express = markSeven(k, models);
  const joints = gangways(express.cars);
  scene.add(joints.mesh);
  const interior = new T.Scene();
  let animateRide: ReturnType<typeof darkRide> | undefined;

  // Instance all 248 PeopleMover cars, canopies and passengers into shared
  // GPU batches and dynamically compact only the cars visible in the camera
  // or shadow frustum each frame.
  const moverTotal = 4 * moverTrains;
  const moverColorOf = new Uint8Array(moverTotal);
  const moverColorMax = [0, 0, 0, 0];
  for (let i = 0; i < moverTotal; i++) {
    const c = Math.floor(i / 4) % moverColors.length;
    moverColorOf[i] = c;
    moverColorMax[c]++;
  }
  type FleetInst = { near: T.InstancedMesh; far: T.InstancedMesh; local: T.Matrix4 };
  type FallbackInst = { src: T.InstancedMesh; copies: T.InstancedMesh };
  const carGlb: FleetInst[][] = [[], [], [], []];
  const carFallback: FallbackInst[][] = [[], [], [], []];
  const canopyGlb: FleetInst[] = [];
  const canopyFallback: FallbackInst[] = [];
  const moverRoot = new T.Group();
  moverRoot.name = "PeopleMover fleet";
  scene.add(moverRoot);

  function makeSplitInst(geo: T.BufferGeometry, mat: T.Material, maxCount: number, name: string, local: T.Matrix4) {
    const near = new T.InstancedMesh(geo, mat, maxCount);
    near.castShadow = near.receiveShadow = true;
    near.frustumCulled = false;
    near.count = 0;
    near.visible = false;
    near.name = name;
    const far = new T.InstancedMesh(geo, mat, maxCount);
    far.castShadow = false;
    far.receiveShadow = true;
    far.frustumCulled = false;
    far.count = 0;
    far.visible = false;
    far.name = name;
    moverRoot.add(near, far);
    return { near, far, local };
  }

  function buildInstancedFallback(srcGroup: T.Group, maxInstances: number): FallbackInst[] {
    const out: FallbackInst[] = [];
    for (const child of srcGroup.children) {
      if (!(child instanceof T.InstancedMesh)) continue;
      const copies = new T.InstancedMesh(child.geometry, child.material, maxInstances * child.count);
      copies.castShadow = child.castShadow;
      copies.receiveShadow = child.receiveShadow;
      copies.frustumCulled = false;
      copies.count = 0;
      const col = new T.Color();
      if (child.instanceColor) {
        for (let j = 0; j < maxInstances; j++)
          for (let m = 0; m < child.count; m++) {
            child.getColorAt(m, col);
            copies.setColorAt(j * child.count + m, col);
          }
      }
      moverRoot.add(copies);
      out.push({ src: child, copies });
    }
    return out;
  }

  for (let c = 0; c < moverColors.length; c++) {
    carFallback[c] = buildInstancedFallback(peopleCarFallback(k, c), moverColorMax[c]);
    models.template("tomorrowland", moverColors[c], (model) => {
      model.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        carGlb[c].push(makeSplitInst(o.geometry, o.material as T.Material, moverColorMax[c], moverColors[c], o.matrixWorld.clone()));
      });
      for (const fb of carFallback[c]) {
        moverRoot.remove(fb.copies);
        fb.copies.dispose();
        fb.src.dispose();
      }
      carFallback[c].length = 0;
    });
  }
  {
    const fbRoof = new Batch(k);
    fbRoof.round("#fafaf1", 0, 0.118, 0, 2.036, 0.166, 2.95, 0.08);
    canopyFallback.push(...buildInstancedFallback(fbRoof.finish(), moverTotal));
    models.template("tomorrowland", "MoverCanopy", (model) => {
      model.traverse((o) => {
        if (!(o instanceof T.Mesh)) return;
        canopyGlb.push(makeSplitInst(o.geometry, o.material as T.Material, moverTotal, "MoverCanopy", o.matrixWorld.clone()));
      });
      for (const fb of canopyFallback) {
        moverRoot.remove(fb.copies);
        fb.copies.dispose();
        fb.src.dispose();
      }
      canopyFallback.length = 0;
    });
  }

  // Merge all PeopleMover passengers across the 248 cars into shared instanced meshes.
  type MoverRiderPart = { carIndex: number; local: T.Matrix4; color: T.Color };
  const moverRiderMap = new Map<string, { shape: T.BufferGeometry; material: T.Material; parts: MoverRiderPart[] }>();
  const riderTmpM = new T.Matrix4();
  for (let i = 0; i < moverTotal; i++) {
    if (i % 4 === 0 || i % 3 === 0) continue;
    const riders = new Batch(k, false);
    visitor(riders, 0.342, 0.85, 0.748, Math.PI + 0.16, i, true);
    if (i % 2) visitor(riders, -0.366, 0.85, 0.748, Math.PI - 0.26, i + 1, true);
    const rg = riders.finish();
    for (const child of rg.children) {
      if (!(child instanceof T.InstancedMesh)) continue;
      const key = child.geometry.id + "-" + (child.material as T.Material).id;
      let entry = moverRiderMap.get(key);
      if (!entry) {
        entry = { shape: child.geometry, material: child.material as T.Material, parts: [] };
        moverRiderMap.set(key, entry);
      }
      for (let m = 0; m < child.count; m++) {
        child.getMatrixAt(m, riderTmpM);
        const col = new T.Color();
        if (child.instanceColor) child.getColorAt(m, col);
        entry.parts.push({ carIndex: i, local: riderTmpM.clone(), color: col });
      }
      child.dispose();
    }
  }
  const moverRiderBatches = Array.from(moverRiderMap.values(), ({ shape, material, parts }) => {
    const mesh = new T.InstancedMesh(shape, material, parts.length);
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.count = 0;
    // Group parts by car index so we only loop over visible cars.
    const byCar: { local: T.Matrix4; color: T.Color }[][] = Array.from({ length: moverTotal }, () => []);
    for (const part of parts) byCar[part.carIndex].push({ local: part.local, color: part.color });
    moverRoot.add(mesh);
    return { mesh, byCar };
  });

  const roadsterCar = roadster(k);
  scene.add(roadsterCar);
  const expressCars = express.cars.map((g) => {
    scene.add(g);
    return g;
  });

  const drawbars = new T.InstancedMesh(k.cube, new T.MeshLambertMaterial({ color: ink }), 3 * moverTrains);
  drawbars.frustumCulled = false;
  moverRoot.add(drawbars);
  const leafGeo = k.rounded(0.082, 0.718, 0.448, 0.039);
  const leavesNear = new T.InstancedMesh(leafGeo, k.paint, 4 * moverTotal);
  const leavesFar = new T.InstancedMesh(leafGeo, k.paint, 4 * moverTotal);
  const stripes = new T.InstancedMesh(k.cube, k.paint, 4 * moverTotal);
  stripes.frustumCulled = false;
  stripes.receiveShadow = true;
  moverRoot.add(stripes);
  leavesNear.frustumCulled = leavesFar.frustumCulled = false;
  leavesNear.castShadow = leavesNear.receiveShadow = true;
  leavesFar.castShadow = false;
  leavesFar.receiveShadow = true;
  moverRoot.add(leavesNear, leavesFar);
  const opaqueTunnels = [
    [145, 200],
    [235, 392],
    [tour.tunnel + 6, tour.daylight - 6],
    [passage.pictures + 6, passage.exit - 6],
  ] as const;
  const shadowRadius2 = (mobile ? 56 : 74) ** 2;
  const stripeColors = moverPaint.map((hex) => new T.Color(hex));
  const leaf = new T.Object3D();
  const bar = new T.Object3D();
  const panel = pilot(k);
  expressCars[0].add(panel.group);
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
  const carPositions = Array.from({ length: moverTotal }, () => new T.Vector3());
  const carDist = new Float64Array(moverTotal);
  const carVis = new Uint8Array(moverTotal);
  const carScaleVec = new T.Vector3(moverWidth, 1, moverScale);
  const carScaledMat = new T.Matrix4(),
    roofLocalMat = new T.Matrix4(),
    roofObj = new T.Object3D(),
    combMat = new T.Matrix4(),
    fbMat = new T.Matrix4(),
    pAhead = new T.Vector3(),
    pBehind = new T.Vector3(),
    lookTarget = new T.Vector3(),
    boardQuat = new T.Quaternion(),
    boardPos = new T.Vector3(),
    camFrustum = new T.Frustum(),
    projScreen = new T.Matrix4(),
    carSphere = new T.Sphere(new T.Vector3(), 4.8);
  roofObj.position.set(0, 1.95, 0);
  const moverLen = rides[0].path.getLength();
  const monorailLen = rides[2].path.getLength();
  const autopiaLen = rides[3].path.getLength();
  const autopiaLook = new T.Vector3();
  const monoLookOffset = new T.Vector3(0, 0.83, 0);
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
      const firstPass = previous === -2;
      const camX = camera.position.x;
      if (firstPass || state.id >= 0 || camX > 260) cruise(state.elapsed);
      if (firstPass || state.id >= 0 || camX > 150) {
        cable(state.elapsed);
        turntable.rotation.y = (-state.beltSeconds * platformSpeed) / 11.6;
        jets.rotation.y = state.elapsed * 0.39;
      }
      // The stationary driveable car occupies the same guide rail at the
      // platform. Only draw it when the player has the course.
      roadsterCar.visible = state.id === 3;
      autos(state.elapsed, state.id !== 3 && camX > 300);
      if (firstPass || state.id >= 0 || camX > 280) lagoon(state.elapsed);
      if (firstPass || state.id === 0 || camX > 360) tunnel(state.elapsed);
      if (firstPass || state.id === 0 || camX > 340) mountainView(state.elapsed);

      panel.group.visible = state.id === 2 && state.guest && !state.passenger;
      if (panel.group.visible) panel.update(state);
      express.doors(state.dock ? 1 : -1, state.id === 2 || (state.platform && !state.inService) ? state.doorOpen : 0);
      stops.forEach((stop, i) => stop.signal(state.id === 2 && state.locked && Boolean(i) === Boolean(state.dock)));

      // 1. PeopleMover (id === 0)
      {
        const riding = state.id === 0;
        const active = riding || camX >= 150;
        moverRoot.visible = active;
        if (active) {
          const d = riding ? state.dock * moverLen + state.travel : 0;
          const boardedIdx = riding ? state.boarded * 4 : -1;
          const invLen = 1 / moverLen;
          const stepT = 1.04 * invLen;

          for (let i = 0; i < moverTotal; i++) {
            const dist = moverDistance(state.belt, i);
            carDist[i] = dist;
            sampleMover(dist * invLen, carPositions[i]);
          }

          // Position the PeopleMover camera first so frustum culling uses the current view.
          if (riding) {
            const bi = boardedIdx;
            const t = carDist[bi] * invLen;
            boardPos.copy(carPositions[bi]);
            view.position.copy(boardPos);
            sampleMover(t + stepT, pAhead);
            sampleMover(t - stepT, pBehind);
            lookTarget.subVectors(pAhead, pBehind).add(boardPos);
            view.lookAt(lookTarget);
            view.rotateY(Math.PI);
            boardQuat.copy(view.quaternion);

            if (state.guest) {
              camera.position
                .set(0.32 * moverWidth, 1.621, 0.8 * moverScale)
                .applyQuaternion(boardQuat)
                .add(boardPos);
              camera.quaternion.copy(boardQuat);
              if (d < 0 || d > moverLen - 2) {
                const board = T.MathUtils.smoothstep(d < 0 ? d : -2 + moverLen - d, -2, 0);
                const cross = T.MathUtils.smoothstep(board, 0, 0.62);
                const sit = T.MathUtils.smoothstep(board, 0.53, 1);
                camera.position
                  .set(1.79 - (1.79 - 0.32 * moverWidth) * cross, 1.688 - 0.067 * sit, 0.8 * moverScale * sit)
                  .applyQuaternion(boardQuat)
                  .add(boardPos);
                if (d < -2) {
                  camera.position.copy(wait.position);
                  camera.quaternion.copy(wait.quaternion);
                  camera.rotateY(2.17 * T.MathUtils.smoothstep(-d, 2, 6));
                }
              }
              const { lean, heading, pitch } = seatView(d, orbit, tilt);
              camera.translateX((lean > 0 ? -0.71 : -0.31) * lean);
              camera.translateY(0.105 * Math.abs(lean));
              camera.translateZ(-0.39 * Math.abs(lean));
              camera.rotateY(heading);
              camera.rotateX(pitch);
            } else {
              const angle = orbit + 1.231;
              rider.quaternion.copy(boardQuat);
              rider.position.set(0.17 * moverWidth, -0.19, 0.906 * moverScale).applyQuaternion(boardQuat).add(boardPos);
              const gap = Math.min(Math.abs(d), moverLen - d);
              let indoors = 0;
              for (let e = 0; e < enclosures.length; e++) {
                const [ea, eb] = enclosures[e];
                const v = T.MathUtils.smoothstep(d, ea - 8, ea - 2) * (1 - T.MathUtils.smoothstep(d, eb + 2, eb + 8));
                if (v > indoors) indoors = v;
              }
              const woods = T.MathUtils.smoothstep(d, 648, 679) * (1 - T.MathUtils.smoothstep(d, 952, 980));
              const radius = 4.22 + T.MathUtils.smoothstep(gap, 6, 15) * 1.04;
              const reach = T.MathUtils.lerp(T.MathUtils.lerp(radius, 2.62, woods), 1.24, indoors);
              const target = sampleMover(t - 1.545 * invLen, lookTarget);
              camera.position
                .set(
                  Math.sin(angle) * reach,
                  T.MathUtils.lerp(T.MathUtils.clamp(1.53 + tilt * 1.6, 0.67, 2.19), 2.38, indoors),
                  Math.cos(angle) * reach
                )
                .applyQuaternion(boardQuat)
                .add(target);
              camera.lookAt(target.x, target.y + 0.996, target.z);
            }
          }

          camera.updateMatrixWorld();
          projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
          camFrustum.setFromProjectionMatrix(projScreen);
          const cx = camera.position.x,
            cy = camera.position.y,
            cz = camera.position.z;

          // carVis: 0 = hidden, 1 = far (frustum only, no shadow cast), 2 = near (casts shadow)
          for (let i = 0; i < moverTotal; i++) {
            const cd = carDist[i];
            if (!riding) {
              let enclosed = false;
              for (let e = 0; e < opaqueTunnels.length; e++) {
                if (cd > opaqueTunnels[e][0] && cd < opaqueTunnels[e][1]) {
                  enclosed = true;
                  break;
                }
              }
              if (enclosed) {
                carVis[i] = 0;
                continue;
              }
            }
            const p = carPositions[i];
            const dx = p.x - cx,
              dy = p.y - cy,
              dz = p.z - cz;
            if (dx * dx + dy * dy + dz * dz < shadowRadius2 || (riding && i >= boardedIdx && i < boardedIdx + 4)) {
              carVis[i] = 2;
            } else {
              carSphere.center.copy(p);
              carVis[i] = camFrustum.intersectsSphere(carSphere) ? 1 : 0;
            }
          }

          const nearColorCounts = [0, 0, 0, 0],
            farColorCounts = [0, 0, 0, 0],
            fbColorCounts = [0, 0, 0, 0];
          let canopyNearCount = 0,
            canopyFarCount = 0,
            canopyFbCount = 0,
            barCount = 0,
            leafNearCount = 0,
            leafFarCount = 0,
            stripeCount = 0;
          const riderCounts = moverRiderBatches.map(() => 0);

          for (let i = 0; i < moverTotal; i++) {
            const p = carPositions[i];
            const vis = carVis[i];
            if (i % 4 && (vis || carVis[i - 1])) {
              const front = carPositions[i - 1];
              bar.position.lerpVectors(front, p, 0.5);
              bar.lookAt(front);
              bar.position.y += 0.22;
              bar.scale.set(0.173, 0.143, front.distanceTo(p));
              bar.updateMatrix();
              drawbars.setMatrixAt(barCount++, bar.matrix);
            }
            if (!vis) continue;

            const isNear = vis === 2;
            const t = carDist[i] * invLen;
            view.position.copy(p);
            sampleMover(t + stepT, pAhead);
            sampleMover(t - stepT, pBehind);
            lookTarget.subVectors(pAhead, pBehind).add(p);
            view.lookAt(lookTarget);
            view.rotateY(Math.PI);

            carScaledMat.compose(p, view.quaternion, carScaleVec);
            const c = moverColorOf[i];
            if (carGlb[c].length) {
              const slotIdx = isNear ? nearColorCounts[c]++ : farColorCounts[c]++;
              for (let k = 0; k < carGlb[c].length; k++) {
                combMat.multiplyMatrices(carScaledMat, carGlb[c][k].local);
                (isNear ? carGlb[c][k].near : carGlb[c][k].far).setMatrixAt(slotIdx, combMat);
              }
            } else {
              const slotIdx = fbColorCounts[c]++;
              for (let k = 0; k < carFallback[c].length; k++) {
                const { src, copies } = carFallback[c][k];
                for (let m = 0; m < src.count; m++) {
                  src.getMatrixAt(m, fbMat);
                  combMat.multiplyMatrices(carScaledMat, fbMat);
                  copies.setMatrixAt(slotIdx * src.count + m, combMat);
                }
              }
            }

            const open = moverDoor(carDist[i]);
            roofObj.rotation.z = 0.32 * open;
            roofObj.updateMatrix();
            roofLocalMat.multiplyMatrices(carScaledMat, roofObj.matrix);
            if (canopyGlb.length) {
              const rIdx = isNear ? canopyNearCount++ : canopyFarCount++;
              for (let k = 0; k < canopyGlb.length; k++) {
                combMat.multiplyMatrices(roofLocalMat, canopyGlb[k].local);
                (isNear ? canopyGlb[k].near : canopyGlb[k].far).setMatrixAt(rIdx, combMat);
              }
            } else {
              const rIdx = canopyFbCount++;
              for (let k = 0; k < canopyFallback.length; k++) {
                const { src, copies } = canopyFallback[k];
                for (let m = 0; m < src.count; m++) {
                  src.getMatrixAt(m, fbMat);
                  combMat.multiplyMatrices(roofLocalMat, fbMat);
                  copies.setMatrixAt(rIdx * src.count + m, combMat);
                }
              }
            }

            const stripeColor = stripeColors[c];
            for (let j = 0; j < 4; j++) {
              const slide = j >= 2 ? open : 0;
              leaf.position
                .set(
                  (j < 2 ? -1 : 1) * moverWidth * (0.918 + 0.107 * Math.min(slide * 4, 1)),
                  0.739,
                  (j % 2 ? 1 : -1) * (0.226 + 0.43 * slide) * moverScale
                )
                .applyQuaternion(view.quaternion)
                .add(p);
              leaf.quaternion.copy(view.quaternion);
              leaf.scale.set(1, 1, moverScale);
              leaf.updateMatrix();
              if (isNear) leavesNear.setMatrixAt(leafNearCount++, leaf.matrix);
              else leavesFar.setMatrixAt(leafFarCount++, leaf.matrix);
              leaf.translateY(-0.187);
              leaf.scale.set(0.084, 0.215, 0.448 * moverScale);
              leaf.updateMatrix();
              stripes.setMatrixAt(stripeCount, leaf.matrix);
              stripes.setColorAt(stripeCount, stripeColor);
              stripeCount++;
            }

            for (let bIdx = 0; bIdx < moverRiderBatches.length; bIdx++) {
              const parts = moverRiderBatches[bIdx].byCar[i];
              if (!parts.length) continue;
              const mesh = moverRiderBatches[bIdx].mesh;
              let rc = riderCounts[bIdx];
              for (let m = 0; m < parts.length; m++) {
                combMat.multiplyMatrices(carScaledMat, parts[m].local);
                mesh.setMatrixAt(rc, combMat);
                mesh.setColorAt(rc, parts[m].color);
                rc++;
              }
              riderCounts[bIdx] = rc;
            }
          }

          for (let c = 0; c < moverColors.length; c++) {
            if (carGlb[c].length) {
              for (const inst of carGlb[c]) {
                inst.near.count = nearColorCounts[c];
                inst.near.visible = nearColorCounts[c] > 0;
                if (inst.near.visible) inst.near.instanceMatrix.needsUpdate = true;
                inst.far.count = farColorCounts[c];
                inst.far.visible = farColorCounts[c] > 0;
                if (inst.far.visible) inst.far.instanceMatrix.needsUpdate = true;
              }
            } else {
              for (const fb of carFallback[c]) {
                fb.copies.count = fbColorCounts[c] * fb.src.count;
                fb.copies.visible = fb.copies.count > 0;
                if (fb.copies.visible) fb.copies.instanceMatrix.needsUpdate = true;
              }
            }
          }
          if (canopyGlb.length) {
            for (const inst of canopyGlb) {
              inst.near.count = canopyNearCount;
              inst.near.visible = canopyNearCount > 0;
              if (inst.near.visible) inst.near.instanceMatrix.needsUpdate = true;
              inst.far.count = canopyFarCount;
              inst.far.visible = canopyFarCount > 0;
              if (inst.far.visible) inst.far.instanceMatrix.needsUpdate = true;
            }
          } else {
            for (const fb of canopyFallback) {
              fb.copies.count = canopyFbCount * fb.src.count;
              fb.copies.visible = fb.copies.count > 0;
              if (fb.copies.visible) fb.copies.instanceMatrix.needsUpdate = true;
            }
          }
          for (let bIdx = 0; bIdx < moverRiderBatches.length; bIdx++) {
            const mesh = moverRiderBatches[bIdx].mesh;
            mesh.count = riderCounts[bIdx];
            mesh.visible = riderCounts[bIdx] > 0;
            if (mesh.visible) {
              mesh.instanceMatrix.needsUpdate = true;
              if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
            }
          }
          drawbars.count = barCount;
          drawbars.visible = barCount > 0;
          if (drawbars.visible) drawbars.instanceMatrix.needsUpdate = true;
          leavesNear.count = leafNearCount;
          leavesNear.visible = leafNearCount > 0;
          if (leavesNear.visible) leavesNear.instanceMatrix.needsUpdate = true;
          leavesFar.count = leafFarCount;
          leavesFar.visible = leafFarCount > 0;
          if (leavesFar.visible) leavesFar.instanceMatrix.needsUpdate = true;
          stripes.count = stripeCount;
          stripes.visible = stripeCount > 0;
          if (stripes.visible) {
            stripes.instanceMatrix.needsUpdate = true;
            if (stripes.instanceColor) stripes.instanceColor.needsUpdate = true;
          }
        }
      }

      // 2. Disneyland Monorail (id === 2)
      {
        const riding = state.id === 2;
        const d = riding ? state.dock * monorailLen + state.travel : state.expressDistance;
        joints.update(d);
        const t = d / monorailLen;
        expressCars.forEach((g, i) => {
          const cabin = g.getObjectByName("seats");
          if (cabin) cabin.visible = !!state.platform || (riding && (state.passenger || state.doorOpen > 0));
          if (!riding || i !== (state.passenger ? state.coach : 0)) return;
          const p = g.position;
          if (state.guest) {
            camera.position
              .set(state.passenger ? 0.235 : 0.057, state.passenger ? 1.329 : 1.519, state.passenger ? 0.12 : -1.216)
              .applyQuaternion(g.quaternion)
              .add(p);
            camera.quaternion.copy(g.quaternion);
            camera.rotateY(orbit);
            camera.rotateX(tilt);
          } else {
            const angle = orbit + (state.dock ? -0.848 : 0.846);
            camera.position
              .set(Math.sin(angle) * 11.3, 2.033 + tilt * 5, -Math.cos(angle) * 11.3)
              .applyQuaternion(g.quaternion)
              .add(p);
            camera.lookAt(point(rides[2].path, t - 4 / monorailLen).add(monoLookOffset));
          }
        });
      }

      // 3. Autopia Roadster (id === 3)
      {
        const riding = state.id === 3;
        if (riding || previous === 3 || previous === -2) {
          const d = riding ? state.dock * autopiaLen + state.travel : 0;
          const t = d / autopiaLen;
          const p = point(rides[3].path, t);
          roadsterCar.position.copy(p);
          view.position.copy(p);
          rides[3].path.getPointAt(((t + 1.39 / autopiaLen) % 1 + 1) % 1, autopiaLook);
          view.lookAt(autopiaLook);
          view.rotateY(Math.PI);
          if (riding) {
            const dir = rides[3].path.getTangentAt(((t % 1) + 1) % 1);
            roadsterCar.position.x -= state.offset * dir.z;
            roadsterCar.position.z += state.offset * dir.x;
            view.rotateY(-state.steering * 0.106);
            roadsterCar.getObjectByName("wheel")!.rotation.z = -state.steering * 0.881;
          }
          roadsterCar.quaternion.copy(view.quaternion);
          if (riding) {
            if (state.guest) {
              camera.position.set(0, 1.163, 0.292).applyQuaternion(roadsterCar.quaternion).add(roadsterCar.position);
              camera.quaternion.copy(roadsterCar.quaternion);
              camera.rotateY(orbit);
              camera.rotateX(tilt);
            } else {
              rider.quaternion.copy(roadsterCar.quaternion);
              rider.position.set(0.49, -0.45, 0.44).applyQuaternion(roadsterCar.quaternion).add(roadsterCar.position);
              camera.position
                .set(Math.sin(orbit) * 4.6, T.MathUtils.clamp(2.03 + tilt * 2, 0.82, 2.81), Math.cos(orbit) * 4.6)
                .applyQuaternion(roadsterCar.quaternion)
                .add(roadsterCar.position);
              camera.lookAt(roadsterCar.position.x, roadsterCar.position.y + 0.791, roadsterCar.position.z);
            }
          }
        }
      }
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
