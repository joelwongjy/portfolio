import * as T from "three";

import type { Floor, Spot } from "../../core/rides";
import type { Ctx } from "../../core/types";
import type { V } from "../moat/kit";
import { buildCar, CAR } from "./car";
import { CREEP, dashAt, LOOP, paceAt, placeAt, ROUND, S, spotAt, timeAt } from "./loop";
import { STAGE } from "./plan";
import { buildCap, DIM } from "./way";

const COUNT = 62, CARS = 4, GAP = ROUND / COUNT, TURN = CREEP / 11.5, STRIPES = ["#2a2658", "#8e1a20", "#232c4c", "#2a2658", "#8e1a20", "#232c4c"];

const table = (() => {
  const n = Math.ceil(LOOP.length / 0.25), step = LOOP.length / n, all = new Float32Array((n + 1) * 3);
  for (let i = 0; i <= n; i++) all.set(spotAt((i % n) * step), i * 3);
  return (s: number, out: T.Vector3) => {
    const x = (((s % LOOP.length) + LOOP.length) % LOOP.length) / step, i = Math.min(n - 1, Math.floor(x)), f = x - i, a = i * 3;
    return out.set(all[a] + (all[a + 3] - all[a]) * f, all[a + 1] + (all[a + 4] - all[a + 1]) * f, all[a + 2] + (all[a + 5] - all[a + 2]) * f);
  };
})();

const digits = () => {
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = 640; c.height = 96;
  g.fillStyle = "#000"; g.fillRect(0, 0, 640, 96);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 92px Arial, Helvetica, sans-serif";
  for (let i = 0; i < 10; i++) { g.save(); g.translate(i * 64 + 32, 52); g.scale(1.12, 1); g.fillText(String(i), 0, 0); g.restore(); }
  const t = new T.CanvasTexture(c);
  t.anisotropy = 4;
  return t;
};

const material = (atlas: T.Texture, under: boolean) => {
  const m = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uDigits = { value: atlas };
    s.vertexShader = s.vertexShader
      .replace("#include <common>", /* glsl */ `#include <common>
        attribute vec4 aKind, aCar; attribute float aShut; varying vec4 vKind; varying vec2 vRun; varying vec3 vStripe, vCloth, vSkin, vHair, vHere; varying float vNumber;
        float chance(float p) { return fract(sin(p * 91.345 + 4.1) * 47453.5453); }`)
      .replace("#include <begin_vertex>", /* glsl */ `#include <begin_vertex>
        if (aKind.x > 0.15 && aKind.x < 0.25) transformed.z += (1.0 - aShut) * 0.62;
        vKind = aKind; vRun = uv; vStripe = aCar.rgb; vNumber = floor(aCar.w); vHere = position;
        float who = fract(aCar.w) * 97.0 + floor(aKind.x * 10.0 + 0.5) * 7.3, a1 = chance(who), b1 = chance(who + 1.7), c1 = chance(who + 3.1);
        if (aKind.x > 0.3) {
          if (fract(aCar.w) < 0.02 || a1 > 0.62) transformed = vec3(0.0, 0.3, 0.0);
          else transformed.xz += (vec2(b1, c1) - 0.5) * vec2(0.08, 0.05), transformed.y -= (c1 * 0.09) * step(0.7, position.y);
        }
        vCloth = b1 < 0.3 ? vec3(0.62, 0.62, 0.6) : b1 < 0.45 ? vec3(0.03, 0.06, 0.17) : b1 < 0.58 ? vec3(0.4, 0.05, 0.05) : b1 < 0.7 ? vec3(0.07, 0.24, 0.24) : b1 < 0.82 ? vec3(0.5, 0.36, 0.13) : b1 < 0.92 ? vec3(0.42, 0.22, 0.26) : vec3(0.05);
        vSkin = mix(vec3(0.5, 0.27, 0.17), vec3(0.13, 0.06, 0.035), c1 * c1);
        vHair = a1 < 0.2 ? vec3(0.02, 0.015, 0.012) : a1 < 0.38 ? vec3(0.07, 0.035, 0.018) : a1 < 0.5 ? vec3(0.27, 0.16, 0.06) : vec3(0.28, 0.27, 0.25);`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D uDigits; varying vec4 vKind; varying vec2 vRun; varying vec3 vStripe, vCloth, vSkin, vHair, vHere; varying float vNumber;")
      .replace("#include <color_fragment>", /* glsl */ `
        float kind = floor(vKind.z * 5.1 + 0.5), shine = vKind.w;
        diffuseColor.rgb *= vColor.rgb;
        if (kind == 1.0) diffuseColor.rgb = vStripe;
        else if (kind == 2.0) { float cell = min(floor(vRun.x), 1.0), d = cell < 0.5 ? floor(vNumber / 10.0) : mod(vNumber, 10.0); if (cell < 0.5 && d < 0.5) discard; vec2 g = vec2(1.0 / 640.0, 0.0);
          float ink = textureGrad(uDigits, vec2((d + clamp(vRun.x - cell, 0.02, 0.98)) / 10.0, vRun.y), dFdx(vRun) * vec2(0.1, 1.0), dFdy(vRun) * vec2(0.1, 1.0)).r; if (ink < 0.4) discard; }
        else if (kind == 3.0) diffuseColor.rgb = vCloth; else if (kind == 4.0) diffuseColor.rgb = vSkin; else if (kind == 5.0) diffuseColor.rgb = vHair;
        diffuseColor.rgb *= vKind.y;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = shine;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = 0.0;");
    if (under) s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight = diffuseColor.rgb * vec3(1.0, 0.8, 0.55) * (0.1 + 0.34 * abs(normal.x) + 0.12 * max(normal.y, 0.0));\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => `track-mover-${under}`;
  return m;
};

const shade = () => {
  const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aKind, aCar; attribute float aShut; float chance(float p) { return fract(sin(p * 91.345 + 4.1) * 47453.5453); }").replace("#include <begin_vertex>", "#include <begin_vertex>\nif (aKind.x > 0.15 && aKind.x < 0.25) transformed.z += (1.0 - aShut) * 0.62;\nif (aKind.x > 0.3 && (fract(aCar.w) < 0.02 || chance(fract(aCar.w) * 97.0 + floor(aKind.x * 10.0 + 0.5) * 7.3) > 0.62)) transformed = vec3(0.0, 0.3, 0.0);");
  };
  m.customProgramCacheKey = () => "track-mover-shade";
  return m;
};

export type Car = T.Object3D;
export const buildMover = (ctx: Ctx) => {
  const group = new T.Group(), atlas = digits(), look = material(atlas, false), dark = shade();
  group.name = "mover";
  const total = COUNT * CARS, caps = [ctx.low ? 5 : 9, ctx.low ? 28 : 44, total];
  const pool = [0, 1, 2, 0].map((level, i) => {
    const max = i === 3 ? 12 : caps[i], g = buildCar(level).geometry(), mesh = new T.InstancedMesh(g, i === 3 ? material(atlas, true) : look, max), tag = new T.InstancedBufferAttribute(new Float32Array(max * 4), 4);
    const gate = new T.InstancedBufferAttribute(new Float32Array(max), 1);
    g.setAttribute("aCar", tag); g.setAttribute("aShut", gate); gate.setUsage(T.DynamicDrawUsage);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); tag.setUsage(T.DynamicDrawUsage);
    mesh.count = 0; mesh.frustumCulled = false; mesh.name = `cars${i}`;
    mesh.castShadow = i === 1; mesh.receiveShadow = i < 3; mesh.userData.moves = true; mesh.customDepthMaterial = dark;
    if (i === 3) { mesh.renderOrder = 910; mesh.visible = false; }
    group.add(mesh);
    return { mesh, tag, gate, max };
  });
  let lit = 0, cast = 0;
  pool[1].mesh.onBeforeShadow = () => { pool[1].mesh.count = cast; };
  pool[1].mesh.onAfterShadow = () => { pool[1].mesh.count = lit; };
  const cap = buildCap();
  group.add(cap);

  const hues = STRIPES.map((c) => new T.Color(c));
  const trains = Array.from({ length: COUNT }, (_, i) => ({ s: 0, speed: 0, number: i + 1, full: false, cars: Array.from({ length: CARS }, () => { const o = new T.Object3D(); o.matrixAutoUpdate = false; group.add(o); return o; }) }));
  const frames = trains.flatMap((t) => t.cars), where = new Float32Array(total);
  const a = new T.Vector3(), b = new T.Vector3(), axis = new T.Vector3(), up = new T.Vector3(0, 1, 0), side = new T.Vector3(), tall = new T.Vector3(), basis = new T.Matrix4(), here = new T.Vector3();
  let t = 0, rate = ctx.calm ? 0 : 1, wish = 1, turn = 0, riders = true, held = -1, ready = -1;

  const L = LOOP.length, TRAIN = CARS * CAR.step, EVERY = 10, around = (d: number) => ((d % L) + L) % L;
  const own = new Float64Array(COUNT), pace = new Float64Array(COUNT), gone = new Uint8Array(COUNT), sight = new T.Frustum(), lookAt = new T.Matrix4(), ball = new T.Sphere(new T.Vector3(), 7);
  let dash = false, easing = false, mine = 0, went = 0, shutting = 0;
  const ZONES = [[10.5, 79], [347, 437], [504, 610], [S.down, S.up]], zoneOf = (s: number, inset = 0) => ZONES.findIndex(([p, q]) => s > p + inset && s < q - inset * 0.6);
  const watch = () => { ctx.camera.getWorldPosition(here); sight.setFromProjectionMatrix(lookAt.copy(ctx.camera.matrixWorld).invert().premultiply(ctx.camera.projectionMatrix)); };
  const unseen = (s: number) => {
    table(s, ball.center);
    const far = ball.center.distanceTo(here), zone = zoneOf(around(s), 26);
    return far > 150 || (zone >= 0 && (held < 0 || zone !== zoneOf(trains[mine].s))) || (far > 9 && !sight.intersectsSphere(ball));
  };
  const launch = () => {
    mine = Math.floor(held / CARS); dash = true; easing = false; went = 0;
    trains.forEach((train, i) => { own[i] = train.s; pace[i] = train.speed; });
  };
  const settle = () => {
    t = timeAt(own[mine]) - mine * GAP; rate = 1; dash = easing = false;
    gone.fill(1); gone[mine] = 0;
  };
  const race = (dt: number) => {
    watch();
    const cap = ctx.calm ? 6 : 99, ahead = (i: number) => (i - mine + COUNT) % COUNT;
    if (held < 0) easing = true;
    let next = -1;
    for (let k = COUNT; k > 0; k--) { const i = (mine + k) % COUNT; if (!gone[i]) { next = i; break; } }
    const lead = Array.from({ length: COUNT }, (_, k) => (mine + COUNT - 1 - k) % COUNT).filter((i) => !gone[i]);
    for (const i of lead) {
      const k = ahead(i), back = k > COUNT - EVERY + 1, front = lead.length > 1 ? (i === lead[0] ? lead[lead.length - 1] : next) : i;
      let want = back || (k === 0 && easing) ? paceAt(own[i]) : Math.min(cap, dashAt(own[i]) * (k > 0 && k < EVERY ? 1.3 : 1));
      if (front !== i) { const room = around(own[front] - own[i]) - TRAIN - 0.35; want = Math.min(want, Math.sqrt(pace[front] ** 2 + 8 * Math.max(0, room))); }
      const up = k === 0 ? 3.6 : k < EVERY ? 6.5 : 4.2;
      pace[i] = Math.max(0, pace[i] + T.MathUtils.clamp(want - pace[i], -6 * dt, up * dt));
      own[i] = around(own[i] + pace[i] * dt);
      if (k === 0) went += pace[i] * dt;
      next = i;
    }
    const home = went > 120 && around(S.stageIn - own[mine]) < 260;
    let others = 0;
    for (const i of lead) {
      const k = ahead(i), room = around(own[i] - own[mine]);
      if (!k) continue;
      if ((k % EVERY || k > COUNT - EVERY || home || easing) && unseen(own[i]) && (k > EVERY || room > 50)) gone[i] = 1;
      else others++;
    }
    if (went > 120 && around(S.stageIn - own[mine]) < 9) easing = true;
    if (easing && Math.abs(pace[mine] - paceAt(own[mine])) < 0.06 && (!others || (own[mine] > S.stageIn + 6 && own[mine] < S.stageOut))) settle();
  };
  const place = () => trains.forEach((train, i) => {
    train.s = dash ? own[i] : placeAt(t + i * GAP);
    train.speed = dash ? pace[i] : paceAt(train.s) * rate;
    train.cars.forEach((car, n) => {
      const s = train.s + (1.5 - n) * CAR.step;
      table(s + 0.8, a); table(s - 0.8, b);
      axis.subVectors(b, a).normalize(); side.crossVectors(up, axis).normalize(); tall.crossVectors(axis, side);
      car.position.addVectors(a, b).multiplyScalar(0.5);
      basis.makeBasis(side, tall, axis);
      car.quaternion.setFromRotationMatrix(basis);
      car.matrix.copy(basis).setPosition(car.position);
      car.matrixWorldNeedsUpdate = true;
      where[i * CARS + n] = ((s % LOOP.length) + LOOP.length) % LOOP.length;
    });
  });

  const seat = new T.Object3D(), order = frames.map((_, i) => i), far = new Float32Array(total);
  seat.name = "mover.seat";
  group.add(seat);
  const ajar = (s: number) => (1 - shutting) * T.MathUtils.smoothstep(s, S.stageIn + 1, S.stageIn + 2.6) * (1 - T.MathUtils.smoothstep(s, S.stageOut - 4, S.stageOut - 2.4));
  const staged = (i: number) => where[i] > S.stageIn + 2.6 && where[i] < S.stageOut - 4;
  const choose = () => {
    if (held >= 0) return;
    let best = 1e9, pick = -1;
    ctx.camera.getWorldPosition(here);
    for (let i = 0; i < total; i++) {
      if (!staged(i) || gone[Math.floor(i / CARS)]) continue;
      const q = frames[i].position, d = Math.hypot(q.x - here.x, q.z - here.z) - (i === ready ? 0.5 : 0);
      if (d < best) { best = d; pick = i; }
    }
    ready = pick;
  };
  const follow = () => { const i = held >= 0 ? held : ready; if (i < 0) return; seat.position.copy(frames[i].position); seat.quaternion.copy(frames[i].quaternion); seat.updateMatrixWorld(true); };

  const deep = () => {
    ctx.camera.getWorldPosition(here);
    if (here.y > 8 || here.x < 70) return false;
    for (let s = DIM.from; s < DIM.to; s += 1) { table(s, a); if (Math.hypot(a.x - here.x, a.z - here.z) < 1.8 && here.y > a.y - 0.2 && here.y < a.y + 2.8) return true; }
    return false;
  };
  let first = true;
  const load = () => trains.forEach((train, i) => {
    let d = 1e9;
    for (const c of train.cars) d = Math.min(d, c.position.distanceTo(here));
    const staged1 = train.s > S.stageIn - 6 && train.s < S.stageOut + 8, mine = held >= 0 && Math.floor(held / CARS) === i;
    if (mine || staged1 || (d < 12 && here.y > 5.2)) train.full = false;
    else if (first || d > 26) train.full = true;
  });
  const draw = () => {
    const inside = deep(), [n0, n1, n2, n3] = [0, 1, 2, 3], used = [0, 0, 0, 0];
    pool[n3].mesh.visible = inside;
    cap.visible = !inside;
    for (let i = 0; i < total; i++) far[i] = frames[i].position.distanceToSquared(here);
    load(); first = false;
    order.sort((p, q) => far[p] - far[q]);
    for (const i of order) {
      if (gone[Math.floor(i / CARS)]) continue;
      const s = where[i], hidden = s > DIM.from && s < DIM.to;
      if (hidden && (!inside || used[n3] >= pool[n3].max)) continue;
      const near = far[i] < (ctx.low ? 12 : 20) ** 2 && used[n0] < pool[n0].max, mid = far[i] < (ctx.low ? 40 : 75) ** 2 && used[n1] < pool[n1].max - pool[n0].max, to = hidden ? n3 : near ? n0 : mid ? n1 : n2, { mesh, tag, gate } = pool[to], at = used[to]++, id = Math.floor(i / CARS), hue = hues[(id * 5) % hues.length], shut = 1 - ajar(s);
      gate.setX(at, shut);
      mesh.setMatrixAt(at, frames[i].matrix);
      tag.setXYZW(at, hue.r, hue.g, hue.b, trains[id].number + (riders && trains[id].full ? 0.05 + ((i * 0.6180339) % 1) * 0.9 : 0));
    }
    lit = used[1];
    const { mesh: main, tag: mark, gate: door } = pool[1], close = pool[0];
    for (let i = 0; i < used[0] && used[1] < pool[1].max; i++, used[1]++) { close.mesh.getMatrixAt(i, basis); main.setMatrixAt(used[1], basis); door.setX(used[1], close.gate.getX(i)); mark.setXYZW(used[1], 0, 0, 0, close.tag.getW(i)); }
    cast = used[1];
    pool.forEach(({ mesh, tag, gate }, i) => {
      mesh.count = i === 1 ? lit : used[i];
      for (const g of [mesh.instanceMatrix, tag, gate]) { g.clearUpdateRanges(); g.addUpdateRange(0, used[i] * g.itemSize); g.needsUpdate = true; }
    });
  };

  const spot: Spot = {
    id: "mover.seat", chase: { up: 1.1, far: 6.8, low: -0.12, clear: () => true }, kind: "seat", frame: seat, eye: [-0.31, CAR.eye, 0.52], yaw: 0, pitch: -0.06, swing: [2, 1.1], from: [1.05, CAR.floor, 0] as V, reach: 1.1, controls: [],
    free: () => (held < 0 ? ready >= 0 : staged(held) && !dash),
    rush: { words: "Rocket", press: () => { if (dash) easing = !easing; else if (held >= 0 && now.running) launch(); }, pace: () => (dash ? pace[mine] : 0) },
    enter: () => { held = ready; },
    leave: () => { held = -1; },
  };
  const wall = (a: [number, number], b: [number, number]) => ({ a, b }), D = CAR.door + 0.02;
  const floor: Floor = {
    id: "mover.car", frame: seat, y: CAR.floor, edge: [[-0.6, -0.95], [0.6, -0.95], [0.6, -D], [0.9, -D], [0.9, D], [0.6, D], [0.6, 0.95], [-0.6, 0.95]],
    walls: [wall([0.66, -D], [0.66, -1]), wall([0.66, D], [0.66, 1]), wall([-0.66, -1], [-0.66, 1]), wall([-0.62, -0.55], [0.62, -0.55]), wall([-0.62, 0.55], [0.62, 0.55])],
    open: () => ready >= 0 && staged(ready),
  };
  const now = {
    line: LOOP, length: LOOP.length, speed: CREEP * rate, running: !ctx.calm, trains, frames, turn: 0, gone, get dash() { return dash; }, car: CAR, stage: STAGE, spots: S,
    at: spotAt,
    setRunning(on: boolean) { now.running = on; },
    setSpeed(v: number) { wish = T.MathUtils.clamp(v, 0, 1); },
    setRiders(on: boolean) { riders = on; },
    seek(s: number, train = 0) { t = timeAt(s) - train * GAP; place(); choose(); follow(); draw(); },
    take(train: number, car: number) { held = train * CARS + car; follow(); draw(); },
  };
  place(); choose(); follow(); draw();
  return {
    group, now, spot, floor,
    update(dt: number) {
      const step = Math.min(dt, 0.1), goal = now.running ? wish : 0;
      rate += T.MathUtils.clamp(goal - rate, -step / 2.5, step / 2.5);
      if (dash) { for (let n = Math.max(1, Math.ceil(step / 0.034)), i = 0; i < n && dash; i++) race(step / n); }
      else {
        t += step * rate;
        if (gone.includes(1)) { watch(); for (let i = 0; i < COUNT; i++) if (gone[i] && unseen(placeAt(t + i * GAP))) gone[i] = 0; }
      }
      shutting = T.MathUtils.clamp(shutting + (dash ? step : -step) * 2.4, 0, 1);
      turn += step * rate * TURN;
      now.turn = turn % (Math.PI * 2); now.speed = CREEP * rate;
      place(); choose(); follow(); draw();
    },
  };
};
