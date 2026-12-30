import * as T from "three";

import { LOTS } from "../../core/plan";
import type { Build, Ctx } from "../../core/types";
import { makeArm } from "./arms";
import { makeLoot } from "./loot";
import { atlas, cloth, grained, legs, skin } from "./mats";
import rig from "./rig.json";
import { buildShell, lacquer } from "./shell";
import { block, DAYLIGHT } from "../light/low";

const BACK = 0.37, RAKE = 0.12;
const v = (a: number[]) => new T.Vector3(a[0], a[1], a[2]);

const plain = (mesh: T.Mesh) => {
  const g = new T.BufferGeometry(), from = mesh.geometry, scale = new T.Vector3().setFromMatrixScale(mesh.matrixWorld), p = new T.Vector3();
  const copy = (a: T.BufferAttribute, k: number, fn?: (p: T.Vector3) => void) => {
    const out = new Float32Array(a.count * k);
    for (let i = 0; i < a.count; i++) {
      for (let c = 0; c < k; c++) out[i * k + c] = a.getComponent(i, c);
      if (fn) { p.fromArray(out, i * k); fn(p); p.toArray(out, i * k); }
    }
    return new T.BufferAttribute(out, k);
  };
  const get = (n: string) => from.getAttribute(n) as T.BufferAttribute;
  g.setAttribute("position", copy(get("position"), 3, (q) => q.applyMatrix4(mesh.matrixWorld)));
  g.setAttribute("normal", copy(get("normal"), 3, (q) => q.normalize()));
  if (get("uv")) g.setAttribute("uv", copy(get("uv"), 2));
  if (get("color")) g.setAttribute("color", copy(get("color"), get("color").itemSize));
  if (get("_w")) g.setAttribute("w", copy(get("_w"), get("_w").itemSize));
  g.setIndex(new T.BufferAttribute(new Uint32Array(from.index!.array), 1));
  for (const n of ["position", "normal"] as const) if (from.morphAttributes[n]) g.morphAttributes[n] = from.morphAttributes[n].map((a) => copy(a as T.BufferAttribute, 3, n === "position" ? (q) => q.multiply(scale) : undefined));
  g.morphTargetsRelative = true;
  return g;
};

const mirror = (from: T.BufferGeometry) => {
  const g = from.clone(), flip = (a: T.BufferAttribute | T.InterleavedBufferAttribute) => { for (let i = 0; i < a.count; i++) a.setX(i, -a.getX(i)); };
  for (const a of [g.attributes.position, g.attributes.normal, ...(g.morphAttributes.position ?? []), ...(g.morphAttributes.normal ?? [])]) flip(a);
  const i = g.index!.array;
  for (let k = 0; k < i.length; k += 3) [i[k + 1], i[k + 2]] = [i[k + 2], i[k + 1]];
  return g;
};

const skinned = (g: T.BufferGeometry, bones: (w: number) => [number, number, number]) => {
  const w = g.getAttribute("w") as T.BufferAttribute, si = new Uint16Array(w.count * 4), sw = new Float32Array(w.count * 4);
  for (let i = 0; i < w.count; i++) {
    const k = bones(w.getX(i));
    for (let c = 0; c < 3; c++) { si[i * 4 + c] = c; sw[i * 4 + c] = k[c]; }
  }
  g.setAttribute("skinIndex", new T.BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new T.BufferAttribute(sw, 4));
  g.deleteAttribute("w");
  return g;
};

export const build: Build = async (ctx: Ctx) => {
  const glb = await ctx.gltf("scooter/scooter.glb");
  glb.scene.updateMatrixWorld(true);
  const shapes: Record<string, T.BufferGeometry> = {};
  glb.scene.traverse((o) => { if ((o as T.Mesh).isMesh) shapes[o.name] = plain(o as T.Mesh); });

  const group = new T.Group(), body = new T.Group(), post = new T.Group(), tiller = new T.Group();
  group.name = "scooter";
  body.position.z = BACK;
  group.add(body);
  const foot = v(rig.tiller.steer[0]), stem = v(rig.tiller.steer[1]);
  post.position.copy(foot);
  tiller.position.copy(foot).negate();
  const rake = new T.Group();
  rake.rotation.x = RAKE;
  rake.updateMatrix();
  rake.add(tiller);
  post.add(rake);
  body.add(post);

  const plastic = grained(ctx, atlas(ctx, "tiller"));
  const put = (name: string, parent: T.Object3D, material: T.Material, pivot?: number[]) => {
    const g = shapes[name], m = new T.Mesh(g, material);
    m.name = name;
    if (pivot) { g.translate(-pivot[0], -pivot[1], -pivot[2]); m.position.fromArray(pivot); }
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const face = v(rig.tiller.dial[1]), up = v(rig.tiller.normal);
  put("tiller", tiller, plastic);
  const dial = put("dial", tiller, plastic, rig.tiller.dial[0]), needle = put("needle", tiller, plastic, rig.tiller.needle[0]);
  const key = put("key", tiller, plastic, rig.tiller.key[0]), fob = put("fob", tiller, plastic, rig.tiller.key[0]);
  const levers = [put("leverL", tiller, plastic, rig.tiller.leverL[0]), put("leverR", tiller, plastic, rig.tiller.leverR[0])];
  const horns = [put("hornL", tiller, plastic), put("hornR", tiller, plastic)];
  for (const m of [needle, dial, key, fob, ...horns]) m.castShadow = false;
  const glass = new T.Mesh(new T.CircleGeometry(0.0253, 40), new T.MeshStandardMaterial({ color: "#20262a", transparent: true, opacity: 0.16, roughness: 0.06, metalness: 0, depthWrite: false }));
  glass.position.fromArray(rig.tiller.glass[0]);
  glass.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), face);
  tiller.add(glass);

  const paper = atlas(ctx, "loot");
  paper.side = T.DoubleSide;
  const map = put("map", tiller, paper);
  const loot = makeLoot(LOTS.map((l) => l.stop), shapes, rig.loot.pivots, paper);
  tiller.add(loot.mesh, ...loot.slots);

  await ctx.rest();
  const made = buildShell(), shell = lacquer(), frame = new T.Mesh(made.shell, shell);
  frame.name = "body";
  frame.castShadow = frame.receiveShadow = true;
  body.add(frame);
  await ctx.rest();
  put("legs", body, legs(ctx));
  const wheels = new T.InstancedMesh(made.wheel, shell, 4);
  wheels.castShadow = wheels.receiveShadow = true;
  wheels.frustumCulled = false;
  body.add(wheels);
  const ghost = new T.Mesh(shapes.ghost, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  ghost.name = "ghost";
  ghost.castShadow = true;
  ghost.raycast = () => {};
  body.add(ghost);

  const flesh = skin(ctx);
  const right = skinned(shapes.hand, (w) => [w, 1 - w, 0]), left = mirror(right);
  const arms = [makeArm(-1, body), makeArm(1, body)];
  const cotton = cloth(ctx);
  const sleeve = skinned(shapes.sleeve, (w) => [0, w, 1 - w]);
  [mirror(sleeve), sleeve].forEach((g, i) => {
    const m = new T.SkinnedMesh(g, cotton);
    m.name = i ? "sleeveR" : "sleeveL";
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    body.add(m);
    m.bind(arms[i].skeleton, new T.Matrix4());
  });
  put("shirt", body, cotton).castShadow = false;
  put("watch", arms[0].fore, plastic).castShadow = false;
  put("band", arms[1].fore, plastic).castShadow = false;
  const hands = [left, right].map((g, i) => {
    const m = new T.SkinnedMesh(g, flesh);
    m.name = i ? "handR" : "handL";
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    m.morphTargetInfluences = [0, 0];
    body.add(m);
    m.bind(arms[i].skeleton, new T.Matrix4());
    return m;
  });

  // the dark under it: the floor board keeps the sky off the ground, and where a tyre stands no light gets in at all. Half as strong where the sun lies.
  const under = new T.Mesh(new T.PlaneGeometry(2.6, 3.2).rotateX(-Math.PI / 2), new T.ShaderMaterial({
    uniforms: { ...block }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
    blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: `varying vec2 v, away; varying float k; ${ctx.low ? "" : DAYLIGHT} void main() { v = position.xz; away = vec2(0.0); vec4 p = modelMatrix * vec4(position, 1.0); k = 0.75; ${ctx.low ? "" : "daylight(p.xyz + vec3(0.0, 0.6, 0.0), vec3(0.0, 1.0, 0.0)); k = 1.0 - 0.45 * smoothstep(0.2, 0.8, daySun); away = -(transpose(mat3(modelMatrix)) * vec3(dayLean.x, 0.0, dayLean.z)).xz * 1.5 * (1.0 - smoothstep(0.2, 0.7, daySun));"} gl_Position = projectionMatrix * viewMatrix * p; }`,
    fragmentShader: `varying vec2 v, away; varying float k;
      float slab(vec2 p, vec2 b, float h) { vec4 e = vec4(b + p, b - p); e = 0.5 + 0.5 * e / sqrt(e * e + h * h); return max(e.x + e.z - 1.0, 0.0) * max(e.y + e.w - 1.0, 0.0); }
      void main() {
        float open = 1.0 - 0.78 * slab(v - vec2(0.0, ${(-0.37 + BACK).toFixed(3)}), vec2(0.23, 0.46), 0.13);
        float lean = min(length(away), 0.8); if (lean > 0.02) open *= 1.0 - 0.75 * lean * slab(v - away / length(away) * (0.2 + 0.55 * lean), vec2(0.3, 0.52), 0.34);     // in shade it stands between the ground and the open side
        for (int i = 0; i < 4; i++) { vec2 d = v - vec2(i % 2 == 0 ? -0.245 : 0.245, (i < 2 ? -0.8 : 0.06) + ${BACK.toFixed(3)}); float x = length(max(abs(d) - vec2(0.022, 0.012), 0.0)); open *= (1.0 - 0.85 * exp(-x * x / 0.0005)) * (1.0 - 0.42 * exp(-x * x / 0.006)); }
        vec2 rim = smoothstep(vec2(1.29, 1.59), vec2(0.8, 1.1), abs(v)); gl_FragColor = vec4(vec3(mix(1.0, open, k * rim.x * rim.y)), 1.0); }`,
  }));
  under.name = "under"; under.position.y = 0.008; under.renderOrder = 1; under.raycast = () => {}; group.add(under);

  const eye = new T.Object3D();
  eye.name = "eye";
  body.add(eye);
  const seat = { y: 1.34, z: -0.02, pitch: -0.2 };
  const resize = (w: number, h: number) => {
    const tall = T.MathUtils.clamp((1.2 - w / h) / 0.7, 0, 1);
    Object.assign(seat, { y: 1.34 + tall * 0.05, z: tall * 0.15 - 0.02, pitch: -0.2 - tall * 0.04 });
  };
  resize(innerWidth, innerHeight);

  const now = { steer: 0, go: 0, back: 0, horn: 0, slide: 0, dial: ctx.ride.dial, needle: 0, on: 0, y: 0 };
  const spin = new T.Matrix4(), place = new T.Matrix4(), turn = new T.Matrix4();
  let roll = 0;
  const near = (k: keyof typeof now, to: number, rate: number, dt: number) => (now[k] += (to - now[k]) * (1 - Math.exp(-rate * dt)));
  const ground = (x: number, z: number) => { const f = ctx.parts.road?.height; return typeof f === "function" ? (f as (x: number, z: number) => number)(x, z) : 0; };

  return {
    group, eye, key, dial, horn: horns[1], levers, map, resize,
    slots: loot.slots,
    drop: (id: string) => loot.drop(LOTS.find((l) => l.id === id)?.stop ?? id, ctx.calm),
    update(dt: number) {
      const { ride } = ctx, t = ctx.time, lively = ctx.calm ? 0 : 1, speed = Math.abs(ride.speed);
      near("steer", ride.steer * 0.38, 14, dt);
      near("go", Math.max(0, ride.throttle), 16, dt);
      near("back", Math.max(0, -ride.throttle), 16, dt);
      near("horn", ride.horn > 0 ? 1 : 0, 22, dt);
      near("dial", ride.dial, 14, dt);
      near("on", ride.on ? 1 : 0, 12, dt);
      near("needle", ride.on ? ride.battery - now.go * 0.05 : 0, 3.5, dt);
      const shake = lively * Math.min(1, speed / 1.5) * 0.0011, breath = lively * Math.sin(t * 1.55) * 0.0022;
      group.position.set(ride.x, ground(ride.x, ride.z) + lively * ride.bump * 0.012 * Math.abs(Math.sin(t * 24)), ride.z);
      group.rotation.set(0, ride.heading, 0, "YXZ");
      body.rotation.set(-lively * ride.bump * 0.006, 0, -ride.lean * 0.012 * lively);
      body.position.y = shake * 0.5 * Math.sin(t * 47);
      post.quaternion.setFromAxisAngle(stem, now.steer + shake * 0.8 * Math.sin(t * 61));
      post.updateMatrix();
      tiller.updateMatrix();
      turn.multiplyMatrices(post.matrix, rake.matrix).multiply(tiller.matrix);
      const press = [now.go, now.back], thumb = now.back > 0.3 ? 0 : 1;
      for (const i of [0, 1]) {
        const h = i === thumb ? now.horn : 0;
        levers[i].setRotationFromAxisAngle(up, (i ? 1 : -1) * (0.02 + press[i] * 0.2));
        horns[i].position.copy(up).multiplyScalar(-h * 0.0028);
        hands[i].morphTargetInfluences![0] = press[i] * (1 - h);
        hands[i].morphTargetInfluences![1] = h;
        arms[i].pose(turn, h * 0.034, breath);
      }
      dial.setRotationFromAxisAngle(face, (120 - 240 * now.dial) * (Math.PI / 180));
      needle.setRotationFromAxisAngle(face, (70 - 140 * now.needle) * (Math.PI / 180));
      key.setRotationFromAxisAngle(face, (0.9 - now.on * 0.9));
      fob.setRotationFromAxisAngle(face, Math.sin(t * 9) * shake * 14);
      roll += (ride.speed * dt) / 0.127;
      rig.body.axles.forEach((a, i) => {
        spin.makeRotationX(-roll);
        place.makeRotationY(a[2] < -0.4 ? now.steer * 1.3 : 0).multiply(spin).setPosition(a[0], a[1], a[2]);
        wheels.setMatrixAt(i, place);
      });
      wheels.instanceMatrix.needsUpdate = true;
      loot.step(dt);
      eye.position.set(lively * Math.sin(t * 0.7) * 0.0012, seat.y + breath * 0.9, seat.z);
      eye.rotation.set(seat.pitch, 0, 0);
    },
  };
};
