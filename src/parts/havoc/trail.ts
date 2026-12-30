import * as T from "three";

import { hour } from "../../core/hour";
import type { Ctx } from "../../core/types";
import { SUN } from "../../core/tools";
import { block, DAYLIGHT } from "../light/low";

/** What wheels and falling bodies leave behind: rubber on the ground, dust in the air, and the specks that hang in sunlight. */
type Height = (x: number, z: number) => number;
type Puff = { on: boolean; x: number; y: number; z: number; vx: number; vy: number; vz: number; s: number; g: number; t: number; l: number; a: number; e: number };
const keep = { blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor } as const;     // the picture's alpha carries movement and is left alone
const LIGHT = (low: boolean) => `${low ? "vec3 daylight(vec3 p, vec3 n) { return vec3(0.34, 0.34, 0.36); } float sunny(vec3 p) { return 0.6; }" : `${DAYLIGHT}
float sunny(vec3 p) { float up = 0.0; vec3 a = daylight(p, vec3(0.0, 1.0, 0.0)); return smoothstep(0.22, 0.6, dot(a, vec3(0.3333))); }`}`;

export const trail = (ctx: Ctx, group: T.Group) => {
  // ---- rubber: strips from where a wheel was to where it is
  const MOST = ctx.low ? 160 : 600, pos = new Float32Array(MOST * 12), dark = new Float32Array(MOST * 4), side = new Float32Array(MOST * 4), run = new Float32Array(MOST * 4), index: number[] = [];
  for (let i = 0; i < MOST; i++) { side.set([-1, 1, -1, 1], i * 4); index.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4 + 1, i * 4 + 2, i * 4 + 3); }
  const strips = new T.BufferGeometry(), aPos = new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage), aDark = new T.BufferAttribute(dark, 1).setUsage(T.DynamicDrawUsage), aRun = new T.BufferAttribute(run, 1).setUsage(T.DynamicDrawUsage);
  strips.setAttribute("position", aPos); strips.setAttribute("dark", aDark); strips.setAttribute("run", aRun); strips.setAttribute("side", new T.BufferAttribute(side, 1)); strips.setIndex(index);
  const marks = new T.Mesh(strips, new T.ShaderMaterial({
    vertexShader: "attribute float dark, side, run; varying vec3 v; void main() { v = vec3(side, run, dark); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
    fragmentShader: `varying vec3 v; float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
      void main() { float rib = 0.72 + 0.28 * sin(v.x * 9.0), worn = 0.45 + 0.75 * n(vec2(v.x * 3.0, v.y * 9.0)) * (0.6 + 0.6 * n(vec2(v.x * 11.0, v.y * 60.0))); float a = v.z * smoothstep(1.0, 0.6, abs(v.x)) * rib * worn; if (a < 0.004) discard; gl_FragColor = vec4(mix(vec3(1.0), vec3(0.20, 0.195, 0.19), min(a, 1.0)), 1.0); }`,
    transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, ...keep,
  }));
  marks.name = "tyre-marks"; marks.frustumCulled = false; marks.renderOrder = 2; marks.visible = false; group.add(marks);
  const last: ({ x: number; z: number; k: number; run: number } | null)[] = [null, null, null, null];
  let next = 0;
  const roll = (i: number, x: number, z: number, k: number, wide: number, height: Height) => {
    if (k <= 0.02) return void (last[i] = null);
    const l = last[i];
    if (!l) return void (last[i] = { x, z, k: 0, run: Math.random() * 9 });
    const dx = x - l.x, dz = z - l.z, far = Math.hypot(dx, dz);
    if (far < 0.09) return;
    if (far < 1.4) {
      const o = next * 12, a = (-dz / far) * wide, b = (dx / far) * wide, y0 = height(l.x, l.z) + 0.005, y1 = height(x, z) + 0.005;
      pos.set([l.x - a, y0, l.z - b, l.x + a, y0, l.z + b, x - a, y1, z - b, x + a, y1, z + b], o);
      dark.set([l.k, l.k, k, k], next * 4); run.set([l.run, l.run, l.run + far, l.run + far], next * 4);
      next = (next + 1) % MOST; marks.visible = true; aPos.needsUpdate = aDark.needsUpdate = aRun.needsUpdate = true;
    }
    last[i] = { x, z, k, run: l.run + far };
  };

  // ---- dust and specks: cards that face the camera
  const DUST = ctx.low ? 60 : 220, card = new T.PlaneGeometry(2, 2), geo = new T.InstancedBufferGeometry(), at = new T.InstancedBufferAttribute(new Float32Array(DUST * 4), 4).setUsage(T.DynamicDrawUsage), by = new T.InstancedBufferAttribute(new Float32Array(DUST * 2), 2).setUsage(T.DynamicDrawUsage);
  geo.setAttribute("position", card.getAttribute("position")); geo.setIndex(card.index); geo.setAttribute("iAt", at); geo.setAttribute("iBy", by); geo.instanceCount = 0;
  const uniforms = { ...block, uHour: { value: hour.state }, uSun: { value: new T.Vector3(SUN.x, SUN.y, SUN.z).normalize() }, uTime: { value: 0 } };
  const dust = new T.Mesh(geo, new T.ShaderMaterial({
    uniforms,
    vertexShader: `attribute vec4 iAt; attribute vec2 iBy; varying vec2 v; varying vec4 vTint; uniform vec4 uHour; uniform vec3 uSun; ${LIGHT(ctx.low)}
      void main() { v = position.xy; vec4 e = viewMatrix * vec4(iAt.xyz, 1.0); float c = cos(iBy.y * 40.0), s = sin(iBy.y * 40.0); vec3 way = normalize(iAt.xyz - cameraPosition);
        float to = pow(0.5 + 0.5 * dot(way, uSun), 4.0); vec3 lit = daylight(iAt.xyz, vec3(0.0, 1.0, 0.0)) * 1.1 + sunny(iAt.xyz) * vec3(1.05, 0.88, 0.66) * (0.42 + 0.9 * to);
        vTint = vec4(vec3(0.62, 0.55, 0.46) * lit * (uHour.x + 0.12), iBy.x * smoothstep(0.35, 1.1, -e.z)); e.xy += (mat2(c, s, -s, c) * position.xy) * iAt.w; gl_Position = projectionMatrix * e; }`,
    fragmentShader: `varying vec2 v; varying vec4 vTint; float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.0), f.x), f.y); }
      void main() { float r = length(v), torn = n(v * 2.1 + vTint.rg + 3.0) * 0.6 + n(v * 5.3 + 9.0) * 0.4, a = vTint.a * smoothstep(1.0, 0.1, r + (torn - 0.5) * 0.5); if (a < 0.003) discard; gl_FragColor = vec4(vTint.rgb, a); }`,
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, ...keep,
  }));
  dust.name = "dust"; dust.frustumCulled = false; dust.renderOrder = 6; dust.visible = false; group.add(dust);
  const list: Puff[] = Array.from({ length: DUST }, () => ({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0, g: 0, t: 0, l: 1, a: 0, e: 0 }));
  let turn = 0, live = false;
  const r = (a: number, b: number) => a + Math.random() * (b - a);
  const puff = (x: number, y: number, z: number, vx: number, vy: number, vz: number, s: number, g: number, l: number, a: number) => { Object.assign(list[(turn = (turn + 1) % DUST)], { on: true, x, y, z, vx, vy, vz, s, g, t: 0, l, a, e: Math.random() }); live = true; };

  // ---- seeds and gnats in the evening air: they stay where they are in the world, a box of them goes along with the camera, and they only show against the light
  const SPECKS = ctx.low ? 0 : 170, air = new T.InstancedBufferGeometry(), seed = new Float32Array(SPECKS * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  air.setAttribute("position", card.getAttribute("position")); air.setIndex(card.index); air.setAttribute("iSeed", new T.InstancedBufferAttribute(seed, 4)); air.instanceCount = SPECKS;
  const specks = new T.Mesh(air, new T.ShaderMaterial({
    uniforms,
    vertexShader: `attribute vec4 iSeed; varying vec2 v; varying vec3 vTint; uniform vec4 uHour; uniform vec3 uSun; uniform float uTime; ${LIGHT(ctx.low)}
      void main() { v = position.xy; const vec3 B = vec3(18.0, 4.6, 18.0); vec3 f = -vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z), C = cameraPosition + vec3(f.x, 0.0, f.z) * 6.5 + vec3(0.0, 0.6, 0.0);
        float gnat = step(0.68, iSeed.w), w = 0.6 + 2.6 * fract(iSeed.w * 7.3), ph = iSeed.x * 40.0; vec3 q = iSeed.xyz * B + vec3(0.16, -0.02, 0.09) * uTime * (1.0 - gnat); q = C + (q - C) - B * floor((q - C) / B + 0.5);
        q += vec3(sin(uTime * w * 2.1 + ph), sin(uTime * w * 2.9 + ph * 3.0) * 0.7, cos(uTime * w * 1.7 + ph * 2.0)) * mix(0.03, 0.16, gnat);
        vec3 way = q - cameraPosition; float far = length(way); way /= far; vec3 o = abs(q - C); float edge = min(1.0, (9.0 - max(o.x, o.z)) / 2.0) * smoothstep(0.5, 1.6, far);
        float to = max(dot(way, uSun), 0.0); vTint = vec3(1.0, 0.86, 0.62) * (0.05 + 1.5 * pow(to, 5.0)) * (0.3 + 1.5 * pow(iSeed.z, 3.0)) * sunny(q) * edge * uHour.x * step(cameraPosition.y, 14.0);
        vec4 e = viewMatrix * vec4(q, 1.0); e.xy += position.xy * max(0.0022 + 0.0042 * iSeed.y * iSeed.y, far * 0.00075); gl_Position = dot(vTint, vec3(1.0)) < 0.01 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * e; }`,
    fragmentShader: "varying vec2 v; varying vec3 vTint; void main() { float a = smoothstep(1.0, 0.2, length(v)); if (a < 0.02) discard; gl_FragColor = vec4(vTint * a, 1.0); }",
    transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, ...keep,
  }));
  specks.name = "specks"; specks.frustumCulled = false; specks.renderOrder = 7; specks.visible = SPECKS > 0; group.add(specks);

  let was = 0, face = 0;
  return {
    update(dt: number, height: Height, riding: boolean) {
      const { ride } = ctx, v = Math.abs(ride.speed), fx = -Math.sin(ride.heading), fz = -Math.cos(ride.heading);
      const spin = (() => { const d = ride.heading - face; return dt > 0 ? (d - 2 * Math.PI * Math.round(d / 2 / Math.PI)) / dt : 0; })(), slow = dt > 0 ? (was - v) / dt : 0;
      face = ride.heading; was = v;
      const step = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      const brake = step(1.7, 2.4, slow) * step(1.4, 3.4, v), slide = step(1.7, 3.6, Math.abs(spin) * v) * step(3, 5.5, v), k = riding && Math.abs(spin) < 6 ? Math.max(brake * 0.75, slide) : 0;
      for (const [i, [along, over]] of ([[-0.43, -0.235], [-0.43, 0.235], [0.43, -0.2], [0.43, 0.2]] as const).entries()) {
        const x = ride.x + fx * along - fz * over, z = ride.z + fz * along + fx * over, load = i < 2 ? 1 : 0.55, outer = Math.sign(over) === Math.sign(spin) ? 1.15 : 0.7;
        roll(i, x, z, k * load * (slide > brake ? outer : 1) * 1.25, 0.042, height);
        if (k > 0.15 && Math.random() < dt * 60 * k * load) { const y = height(x, z); puff(x, y + 0.03, z, fx * v * r(0.05, 0.4) + r(-0.4, 0.4), r(0.05, 0.5), fz * v * r(0.05, 0.4) + r(-0.4, 0.4), r(0.04, 0.09), r(0.35, 1), r(0.5, 1.3), r(0.09, 0.22) * k); }
      }
      uniforms.uTime.value = ctx.time;
      if (!live) return;
      live = false; let n = 0;
      for (const p of list) {
        if (!p.on) continue;
        if ((p.t += dt) > p.l) { p.on = false; continue; }
        live = true; const drag = Math.exp(-3.6 * dt), f = p.t / p.l;
        p.vx *= drag; p.vz *= drag; p.vy = p.vy * drag + 0.1 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.g * dt;
        at.array.set([p.x, p.y + p.s * 0.35, p.z, p.s], n * 4); by.array.set([p.a * Math.min(1, p.t / 0.04) * (1 - f) * (1 - f), p.e], n * 2); n++;
      }
      geo.instanceCount = n; dust.visible = n > 0; at.needsUpdate = by.needsUpdate = true;
    },
  };
};
