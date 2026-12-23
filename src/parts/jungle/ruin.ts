import * as T from "three";

import { dim } from "../../core/hour";
import type { Ctx } from "../../core/types";
import { boulder } from "../moat/banks";
import { noise, range, Soup, type V } from "../moat/kit";
import { shared } from "../moat/mats";
import { FALL, TEMPLE, WATER } from "./plan";

const SAND = ["#9a8c70", "#8b7f66", "#a5977a", "#7f7560", "#93866c"];
export const buildRuin = (k: Soup) => {
  const stone = (x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0) => { k.paint({ c: SAND[Math.floor(k.r() * 5)], kind: 1, rough: 0.94, vary: 0.22, ao: 0.82 + k.r() * 0.18 }); k.put(x + (k.r() - 0.5) * 0.03, y, z + (k.r() - 0.5) * 0.04, (k.r() - 0.5) * 0.03, () => k.box(0, 0, 0, w, h, d, Math.min(0.045, h * 0.16)), 0, tilt); };
  const course = (x0: number, x1: number, y: number, z: number, h: number, d: number, size: number, drop = 0) => { let x = x0; while (x < x1 - 0.05) { const w = Math.min(x1 - x, size * (0.7 + k.r() * 0.6)); if (k.r() >= drop) stone(x + w / 2, y + h / 2, z, w - 0.02, h, d, drop ? (k.r() - 0.5) * 0.05 : 0); x += w; } };
  k.put(TEMPLE.x, WATER + 0.2, TEMPLE.z, TEMPLE.yaw, () => {
    for (let i = 0; i < 5; i++) course(-5 + i * 0.32, 5 - i * 0.32, i * 0.3, 2.3 - i * 0.42, 0.3, 0.62, 1.1);
    for (let i = 0; i < 6; i++) for (const e of [-1, 1]) { const z = -0.6; course(e < 0 ? -4.3 : 1.15, e < 0 ? -1.15 : 4.3, 1.5 + i * 0.52, z, 0.52, 0.75, 0.95); }
    for (const x of [-4.05, -2.65, -1.3, 1.3, 2.65, 4.05]) {
      const broken = x === 4.05 ? 0.55 : 1, high = 2.55 * broken;
      stone(x, 1.62, 0.28, 0.72, 0.26, 0.72); stone(x, 1.84, 0.28, 0.6, 0.18, 0.6);
      k.paint({ c: SAND[2], kind: 1, rough: 0.94, vary: 0.15 }).turn([[0.25, 0], [0.27, 0.1], [0.22, 0.18], [0.22, high * 0.45], [0.27, high * 0.48], [0.27, high * 0.54], [0.21, high * 0.57], [0.2, high - 0.32], [0.27, high - 0.25], [0.3, high - 0.08], [0.24, high]], [x, 1.93, 0.28], 10);
      for (let a = 0; a < 8; a++) k.put(x, 1.93 + high * 0.51, 0.28, (a / 8) * 6.283, () => k.box(0, 0, 0.275, 0.1, 0.13, 0.05, 0.012));
      if (broken === 1) stone(x, 4.56, 0.28, 0.74, 0.2, 0.74);
    }
    course(-4.5, 3.3, 4.6, 0.1, 0.48, 0.85, 1.5); course(-4.6, 3.1, 5.08, 0.3, 0.2, 1.1, 1.1, 0.06);
    for (let i = 0; i < 21; i++) { const x = -4.3 + i * 0.36; k.paint({ c: SAND[i % 5], kind: 1, rough: 0.95, vary: 0.2 }).put(x, 4.87, 0.66, 0, () => { k.box(0, 0, 0, 0.27, 0.27, 0.07, 0.02); k.turn([[0.09, 0], [0.09, 0.03], [0.05, 0.06], [0, 0.065]], [0, 0, 0.035], 9); }, 0); }
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) k.paint({ c: SAND[(i + 1) % 5], kind: 1, rough: 0.95 }).put(e * 1.98, 1.95 + i * 0.6, -0.2, 0, () => { k.box(0, 0, 0, 0.62, 0.5, 0.06, 0.02); for (let a = 0; a < 6; a++) k.put(Math.cos(a * 1.047) * 0.14, Math.sin(a * 1.047) * 0.14, 0.04, 0, () => k.box(0, 0, 0, 0.09, 0.09, 0.05, 0.02), 0, a * 1.047); k.turn([[0.07, 0], [0.05, 0.05], [0, 0.06]], [0, 0, 0.03], 8); });
    k.paint({ c: "#030302", kind: 1, vary: 0 }).box(0, 2.9, -0.95, 2.2, 3, 0.1);
    for (const e of [-1, 1]) stone(e * 1.0, 2.9, -0.35, 0.34, 2.8, 0.6); stone(0, 4.35, -0.3, 2.5, 0.36, 0.7);
    for (let t = 0; t < 6; t++) { const w = 3.1 - t * 0.44, y = 5.28 + t * 0.62; for (let r = 0; r < 2; r++) course(-w / 2 - 0.6, w / 2 - 0.6, y + r * 0.31, -0.5, r ? 0.24 : 0.31, w * 0.8 + (r ? 0.16 : 0), 0.7, t > 3 ? 0.22 : 0.02); for (const x of [-w / 2 - 0.6, -0.6, w / 2 - 0.6]) k.paint({ c: SAND[t % 5], kind: 1, rough: 0.95 }).turn([[0.13, 0], [0.17, 0.1], [0.12, 0.24], [0.05, 0.36], [0, 0.44]], [x, y + 0.5, w * 0.4 - 0.45], 8); }
    for (const [x, z, s] of [[-5.3, 3.2, 0.7], [3.7, 2.9, 0.8], [4.9, 1.6, 0.9], [-4.2, 3.6, 0.45], [2.4, 3.5, 0.5], [5.4, 3.0, 0.55]]) { k.paint({ c: SAND[Math.floor(k.r() * 5)], kind: 1, rough: 0.95 }).put(x, 0.12 + s * 0.2, z, k.r() * 6, () => k.box(0, 0, 0, s * 1.3, s * 0.7, s * 0.8, 0.05), 0.2, 0.25 * k.r()); }
  });
};
export const buildCliff = (k: Soup) => {
  const from = k.c.length;
  k.put(FALL.x, WATER, FALL.z, FALL.yaw, () => {
    const at = (x: number, y: number, z: number, s: V, tan = true) => boulder(k, [x, y, z], s, { tan, detail: 4, flat: 0.7 });
    for (let i = 0; i < 9; i++) { const x = -5.6 + i * 1.4, gap = Math.abs(x) < 1.2, h = 5.2 - 0.11 * x * x; at(x, h * 0.28, gap ? -1.6 : -0.6 + k.r() * 0.3, [1.35, h * 0.42, 1.3]); at(x + 0.5, h * 0.72, gap ? -2 : -1.4, [1.3, h * 0.4, 1.35]); }
    at(-1.75, 3.6, -0.8, [0.75, 1.5, 0.9]); at(1.8, 3.4, -0.8, [0.8, 1.6, 0.95]); at(0, 4.15, -1.95, [1.5, 0.62, 1.3]);
    for (const [x, z, s] of [[-2.3, 0.9, 0.55], [2.4, 0.8, 0.6], [-3.6, 0.7, 0.7], [3.9, 0.6, 0.8], [0.9, 0.55, 0.36], [-0.8, 0.7, 0.3], [5.2, 0.5, 0.6], [-5.1, 0.5, 0.65]]) at(x, 0.05, z, [s, s * 0.7, s]);
  });
  for (let i = from; i < k.c.length; i += 3) { const y = k.p[i + 1], moss = Math.min(1, Math.max(0, noise(k.p[i] * 0.9, y * 0.7, k.p[i + 2] * 0.9) * 2.6 - 1.05 + Math.max(0, k.n[i + 1]) * 0.45)); k.c[i] *= 0.33 * (1 - moss * 0.45); k.c[i + 1] *= 0.34 * (1 - moss * 0.26); k.c[i + 2] *= 0.34 * (1 - moss * 0.62); }
};
export const buildFalls = (ctx: Ctx, clock: { value: number }) => {
  const p: number[] = [], t: number[] = [], idx: number[] = [], spin = new T.Matrix4().makeRotationY(FALL.yaw).setPosition(FALL.x, WATER, FALL.z), v = new T.Vector3(), top = 4.85;
  const add = (x: number, y: number, z: number, a: number, b: number, c: number) => { v.set(x, y, z).applyMatrix4(spin); p.push(v.x, v.y, v.z); t.push(a, b, c); };
  for (const [wide, back, seed] of [[3.0, 0.1, 0], [2.6, -0.15, 41]]) {
    const base = p.length / 3, rows = 16, cols = 10;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) { const f = j / rows, u = i / cols, d = Math.max(0, (f - 0.12) / 0.88); add((u - 0.5) * wide * (1 + d * 0.12) + (noise(u * 5 + seed, f * 3) - 0.5) * 0.16, f < 0.12 ? top : top - d * top, back - 1.35 + (f < 0.12 ? f * 6 : 0.72 + Math.sqrt(d) * 0.95) + (noise(u * 6 + seed, 2) - 0.5) * 0.35, u * wide + seed, f * top, Math.min(u, 1 - u) * wide); }
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = base + j * (cols + 1) + i; idx.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2); }
  }
  for (const [z, tall] of [[0.35, 0.9], [0.75, 0.55]]) { const base = p.length / 3; for (const f of range(12)) for (const j of [0, 1]) add((f - 0.5) * 4, 0.02 + j * tall, z + j * 0.15, 1000 + f * 4 + z * 9, j, Math.min(f, 1 - f)); for (let i = 0; i < 12; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("aAt", new T.Float32BufferAttribute(t, 3)); g.setIndex(idx);
  const m = dim(new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { uRip: shared.uRip, uClock: clock },
    vertexShader: "attribute vec3 aAt; varying vec3 vAt; void main() { vAt = aAt; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `varying vec3 vAt; uniform sampler2D uRip; uniform float uClock;
      void main() {
        if (vAt.x > 500.0) { float puff = texture2D(uRip, vec2(vAt.x * 0.21, vAt.y * 0.2 - uClock * 0.16)).r * 0.6 + texture2D(uRip, vec2(vAt.x * 0.7, vAt.y * 0.4 - uClock * 0.3)).g * 0.4; gl_FragColor = vec4(vec3(0.82, 0.86, 0.82), smoothstep(0.3 + vAt.y * 0.3, 0.7 + vAt.y * 0.2, puff) * smoothstep(1.0, 0.3, vAt.y) * smoothstep(0.0, 0.2, vAt.z) * 0.6); return; }
        float down = vAt.y, speed = uClock * 0.7;
        float a = texture2D(uRip, vec2(vAt.x * 0.31, down * 0.045 - speed * 0.12)).r, b = texture2D(uRip, vec2(vAt.x * 1.3 + 0.3, down * 0.09 - speed * 0.26)).g, c = texture2D(uRip, vec2(vAt.x * 3.1 + 0.7, down * 0.18 - speed * 0.45)).r;
        float k = a * 0.36 + b * 0.36 + c * 0.28, cover = smoothstep(0.3, 0.54, k + 0.12 * smoothstep(0.8, 0.0, down)) * smoothstep(0.0, 0.3, vAt.z + (b - 0.5) * 0.7);
        gl_FragColor = vec4(mix(vec3(0.26, 0.33, 0.3), vec3(0.95, 0.98, 0.95), smoothstep(0.42, 0.74, k)), cover * 0.86);
      }`,
  }));
  const mesh = new T.Mesh(g, m); mesh.name = "falls"; mesh.renderOrder = 3; return mesh;
};
export const buildMist = (clock: { value: number }, spots: [number, number, number, number][]) => {
  const g = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1) as unknown as T.InstancedBufferGeometry), a = new Float32Array(spots.flat());
  g.instanceCount = spots.length; g.setAttribute("aSpot", new T.InstancedBufferAttribute(a, 4));
  const m = dim(new T.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uRip: shared.uRip, uClock: clock },
    vertexShader: `attribute vec4 aSpot; varying vec3 vAt; varying float vDim; uniform float uClock;
      void main() { vec3 c = vec3(aSpot.x + sin(uClock * 0.05 + aSpot.z) * 1.4, ${(WATER + 0.55).toFixed(2)} + aSpot.w * 0.13, aSpot.y); vec4 v = viewMatrix * vec4(c, 1.0); float d = length(v.xyz); vDim = smoothstep(3.5, 11.0, d); v.xy += position.xy * vec2(aSpot.w, aSpot.w * 0.42); vAt = vec3(position.xy, aSpot.z); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `varying vec3 vAt; varying float vDim; uniform sampler2D uRip; uniform float uClock;
      void main() { float n = texture2D(uRip, vAt.xy * vec2(0.16, 0.09) + vAt.z * 0.37 + vec2(uClock * 0.004, 0.0)).r * 0.6 + texture2D(uRip, vAt.xy * vec2(0.4, 0.2) + vAt.z - vec2(uClock * 0.006, 0.0)).g * 0.4; float e = smoothstep(0.5, 0.05, length(vAt.xy * vec2(1.0, 1.05))); gl_FragColor = vec4(0.66, 0.72, 0.66, e * smoothstep(0.25, 0.75, n) * vDim * 0.26); }`,
  }));
  const mesh = new T.Mesh(g, m); mesh.name = "mist"; mesh.frustumCulled = false; mesh.renderOrder = 4; return mesh;
};
