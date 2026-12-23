import * as T from "three";

import { WATER_LEVEL } from "../../core/castle-plan";
import type { Ctx } from "../../core/types";
import { ghosts } from "./ghosts";
import { gap, inside } from "./kit";
import { shared } from "./mats";
import { castle, MAIN, RINGS, rocks } from "./plan";

const FIELD = { x: -67, z: -256, w: 128, h: 108, res: 4 };
export type Stir = { x: number; z: number; power: number; tight: number };

const field = () => {
  const [w, h] = [FIELD.w * FIELD.res, FIELD.h * FIELD.res], far = 5, near = new Float32Array(w * h).fill(far), wall = new Float32Array(w * h).fill(far);
  const stamp = (into: Float32Array, a: [number, number], b: [number, number]) => {
    const lo = (v: number, o: number) => Math.max(0, Math.floor((v - far - o) * FIELD.res)), hi = (v: number, o: number, n: number) => Math.min(n - 1, Math.ceil((v + far - o) * FIELD.res));
    for (let y = lo(Math.min(a[1], b[1]), FIELD.z); y <= hi(Math.max(a[1], b[1]), FIELD.z, h); y++) for (let x = lo(Math.min(a[0], b[0]), FIELD.x); x <= hi(Math.max(a[0], b[0]), FIELD.x, w); x++) {
      const d = gap(FIELD.x + (x + 0.5) / FIELD.res, FIELD.z + (y + 0.5) / FIELD.res, a, b);
      if (d < into[y * w + x]) into[y * w + x] = d;
    }
  };
  for (const ring of RINGS) ring.forEach((p, i) => stamp(near, p, ring[(i + 1) % ring.length]));
  for (const r of rocks) r.forEach((p, i) => stamp(near, p, r[(i + 1) % r.length]));
  castle.forEach((p, i) => stamp(wall, p, castle[(i + 1) % castle.length]));
  for (const x of [MAIN.west - 0.4, MAIN.east + 0.4]) stamp(wall, [x, -223.4], [x, MAIN.gate]);
  const out = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) out.set([(near[i] / far) * 255, (Math.min(near[i], wall[i]) / far) * 255, (wall[i] / far) * 255, 255], i * 4);
  const t = new T.DataTexture(out, w, h, T.RGBAFormat);
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
};

export const buildWater = (ctx: Ctx, stirs: Stir[]) => {
  const shape = RINGS.map((r) => new T.Shape(r.map(([x, z]) => new T.Vector2(x, -z))));
  const g = new T.ShapeGeometry(shape).rotateX(-Math.PI / 2);
  g.deleteAttribute("uv");
  const wide = ctx.low ? 384 : 640, target = new T.WebGLRenderTarget(wide, Math.round(wide * 0.5625), { type: T.HalfFloatType, samples: 0 });
  const uniforms = {
    uSeen: { value: target.texture }, uLook: { value: new T.Matrix4() }, uReady: { value: 0 }, uField: { value: field() },
    uStir: { value: stirs.map((s) => new T.Vector4(s.x, s.z, s.power, s.tight)) },
    uKoi: { value: Array.from({ length: 6 }, () => new T.Vector4(0, 0, 0, 1)) },
    uStone: { value: ctx.tex("moat/rock_boulder_dry_color.webp", { srgb: true }) },
    ...shared,
  };
  const m = new T.MeshStandardMaterial({ color: "#ffffff", roughness: 0.09, metalness: 0 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        varying vec3 vWp; uniform sampler2D uSeen, uField, uRip, uStone; uniform mat4 uLook; uniform float uClock, uReady; uniform vec4 uStir[${stirs.length}], uKoi[6];
        vec2 rip(vec2 p) { return texture2D(uRip, p).rg - 0.498; }
        vec2 slope(vec2 p, float open) {
          float t = uClock;
          vec2 s = rip(p * 0.31 + vec2(t * 0.013, -t * 0.009)) * 0.017 + rip(p.yx * 0.83 + vec2(-t * 0.017, t * 0.021)).yx * 0.013 + rip(p * 0.067 + t * 0.003) * 0.011;
          s *= mix(0.45, 1.0, open) * mix(0.55, 1.35, smoothstep(0.35, 0.65, texture2D(uRip, p * 0.011 + t * 0.0009).r));
          for (int i = 0; i < ${stirs.length}; i++) { vec2 d = p - uStir[i].xy; float r = length(d) + 1e-3; if (r < 6.0) s += d / r * sin(r * uStir[i].w - t * 5.0) * uStir[i].z * exp(-r * 0.85) * smoothstep(0.0, 0.25, r); }
          return s;
        }`)
      .replace("#include <color_fragment>", /* glsl */ `
        vec4 near = texture2D(uField, (vWp.xz - vec2(${FIELD.x.toFixed(1)}, ${FIELD.z.toFixed(1)})) / vec2(${FIELD.w.toFixed(1)}, ${FIELD.h.toFixed(1)})) * 5.0;
        vec2 tilt = slope(vWp.xz, smoothstep(0.0, 2.5, near.g));
        float cloudy = texture2D(uStone, vWp.xz * 0.043 + tilt * 0.4).g * 2.2;
        vec3 body = mix(vec3(0.010, 0.0135, 0.0045), vec3(0.026, 0.029, 0.0085), smoothstep(0.3, 1.5, cloudy));
        vec3 way = normalize(cameraPosition - vWp);
        float bed = clamp(near.r - 0.15, 0.0, 4.0) * 0.5 + 0.12;
        vec2 under = vWp.xz - way.xz / max(way.y, 0.25) * bed * 0.6 + tilt * 2.2;
        vec3 floor3 = texture2D(uStone, under * 0.55).rgb * vec3(0.2, 0.18, 0.1);
        float web = min(texture2D(uRip, under * 0.55 + uClock * 0.012).b, texture2D(uRip, under.yx * 0.47 - uClock * 0.01).b);
        floor3 *= 0.75 + web * 2.2;
        body = mix(body, floor3, exp(-bed * 5.5) * 0.7);
        float fish = 0.0; vec3 skin = vec3(0.0);
        for (int i = 0; i < 6; i++) {
          vec2 d = under - uKoi[i].xy; if (dot(d, d) > 0.6) continue;
          float c = cos(uKoi[i].z), n = sin(uKoi[i].z); vec2 q = vec2(d.x * c - d.y * n, d.x * n + d.y * c) / uKoi[i].w;
          q.x += sin(q.y * 7.0 + uClock * 2.4 + float(i)) * 0.03 * smoothstep(-0.1, 0.35, q.y);
          float half1 = 0.085 * sqrt(max(0.0, 1.0 - q.y * q.y * 11.0)) + 0.05 * smoothstep(0.2, 0.36, q.y) * step(q.y, 0.42);
          float k = smoothstep(0.03, -0.02, abs(q.x) - half1) * step(-0.31, q.y) * step(q.y, 0.42);
          fish = max(fish, k); skin = mix(skin, i == 2 || i == 5 ? vec3(0.08, 0.066, 0.04) : i == 4 ? vec3(0.02, 0.02, 0.015) : vec3(0.085, 0.034, 0.01), k);
        }
        body = mix(body, mix(body, skin, 0.5), fish);
        body *= mix(0.3, 1.0, smoothstep(0.0, 1.6, near.b));
        diffuseColor.rgb = body;`)
      .replace("#include <normal_fragment_maps>", "normal = normalize((viewMatrix * vec4(-tilt.x, 1.0, -tilt.y, 0.0)).xyz);")
      .replace("#include <opaque_fragment>", /* glsl */ `
        vec3 flat3 = vec3(-tilt.x, 1.0, -tilt.y);
        float facing = clamp(dot(way, normalize(flat3)), 0.0, 1.0);
        float fresnel = 0.022 + 0.978 * pow(1.0 - facing, 4.6);
        vec2 ahead = normalize(way.xz + 1e-5), across = vec2(-ahead.y, ahead.x);
        vec4 q = uLook * vec4(vWp, 1.0);
        vec2 at = q.xy / q.w + vec2(dot(tilt, across) * way.y * 1.6, dot(tilt, ahead) * 1.5);
        vec3 seen = min(texture2D(uSeen, clamp(at, 0.002, 0.998)).rgb, vec3(4.0));
        seen = mix(reflectedLight.indirectSpecular / max(fresnel, 0.02), seen, uReady);
        outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * (1.0 - fresnel) + min(reflectedLight.directSpecular, vec3(2.5)) * 0.6 + seen * vec3(0.93, 0.96, 0.9) * fresnel;
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "moat-water";
  const mesh = new T.Mesh(g, m);
  mesh.position.y = WATER_LEVEL;
  mesh.receiveShadow = true;
  mesh.name = "water";

  const eye = new T.PerspectiveCamera(), at = new T.Vector3(), aim = new T.Vector3(), turn = new T.Matrix4(), plane = new T.Plane(), clip = new T.Vector4(), q = new T.Vector4();
  const KEEP = ["castle", "light", "moat"];
  let trees: T.InstancedMesh | null = null;
  const skip: T.Object3D[] = [mesh];
  const take = () => {
    const { renderer, scene, camera } = ctx;
    camera.updateMatrixWorld();
    at.setFromMatrixPosition(camera.matrixWorld);
    if (at.y < WATER_LEVEL + 0.05) return;
    turn.extractRotation(camera.matrixWorld);
    aim.set(0, 0, -1).applyMatrix4(turn).add(at);
    eye.position.set(at.x, 2 * WATER_LEVEL - at.y, at.z);
    eye.up.set(0, 1, 0).applyMatrix4(turn);
    eye.up.y *= -1;
    eye.lookAt(aim.x, 2 * WATER_LEVEL - aim.y, aim.z);
    eye.near = camera.near; eye.far = camera.far;
    eye.updateMatrixWorld();
    eye.projectionMatrix.copy(camera.projectionMatrix);
    eye.projectionMatrix.elements[0] *= 0.94;
    eye.projectionMatrix.elements[5] *= 0.94;
    uniforms.uLook.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(new T.Vector3(0, 1, 0), new T.Vector3(0, WATER_LEVEL - 0.02, 0)).applyMatrix4(eye.matrixWorldInverse);
    clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
    const e = eye.projectionMatrix.elements;
    q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    clip.multiplyScalar(2 / clip.dot(q));
    e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1; e[14] = clip.w;
    eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
    const child = (part: string, name: string) => ctx.parts[part]?.group.children.find((o) => o.name === name), fine = child("castle", "near"), plain = child("castle", "far"), swap = fine?.visible && plain;
    const hide = [...Object.entries(ctx.parts).filter(([n]) => !KEEP.includes(n)).map(([, p]) => p.group), swap ? fine : undefined, ...skip].filter((o): o is T.Object3D => Boolean(o?.visible));
    const was = renderer.getRenderTarget(), shadows = renderer.shadowMap.autoUpdate, tone = renderer.toneMapping;
    for (const o of hide) o.visible = false;
    if (!trees) {
      const crowns = ctx.parts.grove?.group.getObjectByName("crowns");
      if (crowns instanceof T.BatchedMesh) scene.add((trees = ghosts(crowns)));
    }
    if (trees) trees.visible = true;
    if (swap) plain.visible = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = T.NoToneMapping;
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, eye);
    renderer.setRenderTarget(was);
    renderer.shadowMap.autoUpdate = shadows;
    renderer.toneMapping = tone;
    for (const o of hide) o.visible = true;
    if (trees) trees.visible = false;
    if (swap) plain.visible = false;
    uniforms.uReady.value = 1;
  };
  const cells: T.Box3[] = [], view = new T.Frustum(), both = new T.Matrix4();
  for (let x = FIELD.x; x < FIELD.x + FIELD.w; x += 6) for (let z = FIELD.z; z < FIELD.z + FIELD.h; z += 6) {
    const wet = [0, 1, 2, 3, 4, 5, 6].some((i) => [0, 1, 2, 3, 4, 5, 6].some((j) => RINGS.some((r) => inside(x + i, z + j, r))));
    if (wet) cells.push(new T.Box3(new T.Vector3(x, WATER_LEVEL - 0.05, z), new T.Vector3(x + 6, WATER_LEVEL + 0.05, z + 6)));
  }
  const seen = () => {
    const { camera } = ctx;
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    return cells.some((c) => view.intersectsBox(c) && c.distanceToPoint(camera.position) < 90);
  };
  let count = 0;
  const last = new T.Vector3(1e6, 0, 0);
  return {
    mesh, uniforms, skip, take, target,
    update() {
      const jump = last.distanceToSquared(ctx.camera.position) > 1;
      if (!seen()) return;
      if (!jump && count++ % (ctx.low || ctx.calm ? 6 : 3)) return;
      last.copy(ctx.camera.position);
      take();
    },
  };
};
