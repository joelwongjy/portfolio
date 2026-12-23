import * as T from "three";

import { dim } from "../../core/hour";
import { WATER_LEVEL } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import { SUN } from "../../core/tools";
import type { Ctx } from "../../core/types";
import { noise, reach, type Soup, type V } from "../moat/kit";
import { shared } from "../moat/mats";
import { pylons } from "./beam";
import { PLAIN } from "./deck";
import { LAGOON } from "./plan";
import { FALL, LIP, SHORE, WIDE } from "./rocks";

const WL = WATER_LEVEL;
const step = T.MathUtils.smoothstep, mix = T.MathUtils.lerp;

const FIELD = { x: 130, z: -300, w: 120, h: 64, res: 2 };
const field = () => {
  const [w, h] = [FIELD.w * FIELD.res, FIELD.h * FIELD.res], out = new Uint8Array(w * h * 4);
  const [a, b] = [SHORE.at(FALL - WIDE + 0.3, -1.5), SHORE.at(FALL + WIDE - 0.3, -1.5)].map((v) => [v[0], v[2]] as P), piers = pylons.filter((p) => p.wet);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const px = FIELD.x + (x + 0.5) / FIELD.res, pz = FIELD.z + (y + 0.5) / FIELD.res, edge = reach(px, pz, LAGOON), pier = Math.min(9, ...piers.map((p) => Math.hypot(p.x - px, p.z - pz) - 0.8)), fall = reach(px, pz, [a, b], false);
    out.set([Math.min(255, (edge / 12) * 255), Math.max(0, Math.min(255, (pier / 6) * 255)), Math.max(0, 255 - (fall / 14) * 255), 255], (y * w + x) * 4);
  }
  const t = new T.DataTexture(out, w, h, T.RGBAFormat);
  t.magFilter = t.minFilter = T.LinearFilter;
  t.needsUpdate = true;
  return t;
};

export const buildWater = (ctx: Ctx, cube: T.CubeTexture) => {
  const g = new T.ShapeGeometry(new T.Shape(LAGOON.map(([x, z]) => new T.Vector2(x, -z)))).rotateX(-Math.PI / 2);
  g.deleteAttribute("uv");
  const uniforms = { uField: { value: field() }, uCube: { value: cube }, uStone: { value: ctx.tex("moat/rock_boulder_dry_color.webp", { srgb: true }) }, uReady: { value: 0 }, uFall: { value: new T.Vector2() }, uCars: { value: Array.from({ length: 5 }, () => new T.Vector4()) }, uPass: { value: 0 }, uSun: { value: SUN }, uHull: { value: new T.Vector4(0, 0, 0, 1) }, uHullSize: { value: new T.Vector2() }, ...shared };
  const [fx, , fz] = SHORE.at(FALL, -1.5);
  uniforms.uFall.value.set(fx, fz);
  const m = new T.MeshStandardMaterial({ roughness: 0.08 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        varying vec3 vWp; uniform sampler2D uField, uRip, uStone; uniform samplerCube uCube; uniform float uClock, uReady; uniform vec2 uFall; uniform vec4 uCars[5]; uniform float uPass; uniform vec3 uSun; uniform vec4 uHull; uniform vec2 uHullSize;
        vec2 rip(vec2 p) { return texture2D(uRip, p).rg - 0.498; }
        vec2 slope(vec2 p, float wild) {
          float t = uClock;
          vec2 s = rip(p * 0.21 + vec2(t * 0.017, -t * 0.012)) * 0.055 + rip(p.yx * 0.61 + vec2(-t * 0.023, t * 0.027)).yx * 0.036 + rip(p * 0.047 + t * 0.004) * 0.035;
          s *= mix(0.6, 1.3, smoothstep(0.35, 0.65, texture2D(uRip, p * 0.013 + t * 0.001).r));
          vec2 d = p - uFall; float r = length(d) + 1e-3;
          s += d / r * sin(r * 3.1 - t * 4.2) * 0.05 * exp(-r * 0.16);
          return s * (1.0 + wild * 2.5);
        }
        vec3 mirror(vec3 p, vec3 r) {
          vec3 lo = (vec3(128.0, -30.0, -306.0) - p) / r, hi = (vec3(252.0, 22.0, -222.0) - p) / r, far3 = max(lo, hi);
          vec3 hit = p + r * min(min(far3.x, far3.y), far3.z) - vec3(170.0, 0.4, -262.0);
          return clamp(textureCube(uCube, hit).rgb, vec3(0.0), vec3(3.0));
        }
        vec4 passing(vec3 p, vec3 r) {
          float best = 1e5; vec3 seen = vec3(0.0);
          for (int i = 0; i < 5; i++) {
            vec4 c = uCars[i]; vec2 axis = vec2(sin(c.w), cos(c.w)), flank = vec2(axis.y, -axis.x);
            vec2 off = p.xz - c.xz; float side = dot(off, flank), run = dot(off, axis), half1 = i == 0 || i == 4 ? 5.42 : 3.65;
            vec3 from = vec3(side, p.y - c.y - 0.55, run), go = vec3(dot(r.xz, flank), r.y, dot(r.xz, axis)), size = vec3(1.12, 1.44, half1 + 0.42);
            vec3 inv = 1.0 / (go + vec3(1e-5)), first = (-size * sign(inv) - from) * inv, last = (size * sign(inv) - from) * inv;
            float t = max(first.x, max(first.y, first.z));
            if (t <= 0.0 || t > best || t > min(last.x, min(last.y, last.z))) continue;
            vec3 h = from + go * t; float a = h.z, y = (h.y + 0.55) / 0.84; bool belly = first.y > first.x && first.y > first.z;
            float N = i == 0 ? half1 + a : i == 4 ? half1 - a : 9.0;
            if (N < 0.0 || (!belly && y < mix(0.1, -1.06, smoothstep(1.8, 3.5, N))) || (belly && N < 2.6) || y > 1.08 + 1.28 * sqrt(1.0 - pow(1.0 - min(N / 3.8, 1.0), 2.0))) continue;
            vec3 red = vec3(0.31, 0.010, 0.012), white = vec3(0.53, 0.59, 0.555), dye = red;
            if (y < 0.89) dye = y > 0.25 || (y < -0.46 && y > -0.92) ? white : red * (y > -0.1 ? 0.5 : 1.0);
            else if (y < 1.08) dye = vec3(0.006);
            else if (y > 1.15 && y < 2.03 && ((N > 4.6 && abs(a) < half1 - 0.7) || N < 2.8)) dye = vec3(0.02, 0.022, 0.05);
            if (abs(a) > half1 && N > 1.0) dye = vec3(0.013);
            if (belly) { if (abs(h.x) < 0.32) continue; dye = vec3(0.03); }
            vec3 face = vec3(flank * sign(side), 0.0).xzy;
            seen = dye * (0.75 + 2.6 * max(dot(face, uSun), 0.0)); best = t;
          }
          return vec4(seen, step(best, 9e4));
        }`)
      .replace("#include <color_fragment>", /* glsl */ `
        { vec2 q = vWp.xz - uHull.xy; vec2 h = vec2(dot(q, vec2(uHull.w, -uHull.z)), dot(q, uHull.zw)) / max(uHullSize, vec2(1e-4)); if (uHullSize.x > 0.0 && dot(pow(abs(h), vec2(2.7)), vec2(1.0)) < 1.0) discard; }
        vec4 near = texture2D(uField, (vWp.xz - vec2(${FIELD.x.toFixed(1)}, ${FIELD.z.toFixed(1)})) / vec2(${FIELD.w.toFixed(1)}, ${FIELD.h.toFixed(1)}));
        float edge = near.r * 12.0, fall = (1.0 - near.b) * 14.0;
        vec2 tilt = slope(vWp.xz, smoothstep(5.0, 0.5, fall));
        vec3 way = normalize(cameraPosition - vWp);
        float bed = 0.35 + min(edge, 9.0) * 0.3;
        vec2 under = vWp.xz - way.xz / max(way.y, 0.3) * bed * 0.6 + tilt * 3.0;
        vec3 stone = texture2D(uStone, under * 0.17).rgb * texture2D(uStone, under * 0.061 + 0.4).g * 2.6;
        float web = min(texture2D(uRip, under * 0.29 + uClock * 0.012, 2.4).b, texture2D(uRip, under.yx * 0.23 - uClock * 0.01, 2.4).b) * 0.6 + texture2D(uRip, under * 0.11 - uClock * 0.006, 1.5).b * 0.3;
        vec3 sunk = stone * vec3(0.30, 0.46, 0.36) * (0.85 + web * 1.1);
        vec3 deep = mix(vec3(0.007, 0.052, 0.062), vec3(0.012, 0.088, 0.092), smoothstep(0.4, 0.65, texture2D(uRip, vWp.xz * 0.017).g));
        vec3 body = mix(deep, sunk + vec3(0.008, 0.036, 0.034), exp(-bed * 0.95));
        body *= 0.94 + web * 0.2;
        float churn = texture2D(uRip, vWp.xz * 0.23 + vec2(uClock * 0.05, -uClock * 0.03)).r + texture2D(uRip, vWp.zx * 0.61 - uClock * 0.07).g;
        float foam = smoothstep(2.3, 0.5, fall + (churn - 1.0) * 2.4) + 0.65 * smoothstep(0.96, 1.25, churn) * smoothstep(8.0, 1.8, fall);
        foam += 0.35 * smoothstep(0.22, 0.02, min(near.g * 6.0, edge) + (churn - 1.0) * 0.3);
        foam = clamp(foam, 0.0, 1.0);
        body = mix(body, vec3(0.62, 0.7, 0.7), foam);
        diffuseColor.rgb = body;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(0.09, 0.8, foam);")
      .replace("#include <normal_fragment_maps>", "normal = normalize((viewMatrix * vec4(-tilt.x, 1.0, -tilt.y, 0.0)).xyz);")
      .replace("#include <opaque_fragment>", /* glsl */ `
        vec3 flat3 = normalize(vec3(-tilt.x, 1.0, -tilt.y));
        float fresnel = 0.022 + 0.978 * pow(1.0 - clamp(dot(way, flat3), 0.0, 1.0), 5.0);
        vec3 bounce = reflect(-way, flat3); bounce.y = abs(bounce.y) + 0.01;
        vec3 seen = mix(reflectedLight.indirectSpecular / max(fresnel, 0.02), mirror(vWp, normalize(bounce)), uReady);
        if (uPass > 0.5) { vec4 train1 = passing(vWp, normalize(bounce)); seen = mix(seen, train1.rgb, train1.a); }
        if (streetHour.x < 1.0) seen *= vec3(streetHour.x) + streetHour.y * vec3(0.42, 0.3, 0.32) + streetHour.z * vec3(0.045, 0.05, 0.08);
        outgoingLight = (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * (1.0 - fresnel) + min(reflectedLight.directSpecular, vec3(3.0)) * 0.7 * (1.0 - foam) + seen * vec3(0.9, 0.97, 0.95) * fresnel * (1.0 - foam);
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "track-water";
  const mesh = new T.Mesh(g, m);
  mesh.position.y = WL;
  mesh.receiveShadow = true;
  mesh.name = "water";
  mesh.userData.uniforms = uniforms;
  return { mesh, uniforms };
};

export const buildFalls = () => {
  const p: number[] = [], t: number[] = [], idx: number[] = [];
  const curtain = (from: number, to: number, top: number, seed: number) => {
    const [n, rows] = [12, 12], base = p.length / 3;
    for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) {
      const v = j / rows, u = i / n, f = Math.max(0, (v - 0.14) / 0.86), off = v < 0.14 ? 0.9 - (v / 0.14) * 1.4 : -0.5 - Math.sqrt(f) * 0.95, wob = (noise(u * 6 + seed, 1) - 0.5) * 0.3;
      const [x, , z] = SHORE.at(FALL + from + (to - from) * u, off + wob * v);
      p.push(x, v < 0.14 ? top + 0.06 : top + 0.05 - f * (top - WL + 0.1), z); t.push(from + (to - from) * u + seed, v * (top - WL), Math.min(u, 1 - u) * (to - from));
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const a = base + j * (n + 1) + i; idx.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
  };
  curtain(-WIDE + 0.2, WIDE - 0.2, LIP, 0);
  curtain(-WIDE - 1.0, -WIDE + 0.1, LIP - 0.35, 31);
  for (const [near, far, tall] of [[-1.05, -1.9, 0.42], [-1.3, -2.3, 0.26]]) {
    const base = p.length / 3, n = 16;
    for (let i = 0; i <= n; i++) for (let j = 0; j < 2; j++) { const u = -WIDE - 0.9 + (i / n) * (WIDE * 2 + 0.9), [x, , z] = SHORE.at(FALL + u, j ? near : far); p.push(x, WL + (j ? tall * (0.8 + noise(i * 0.9, tall * 9) * 0.5) : 0.02), z); t.push(1000 + u, j, Math.min(i, n - i) / n); }
    for (let i = 0; i < n; i++) idx.push(base + i * 2, base + i * 2 + 2, base + i * 2 + 1, base + i * 2 + 1, base + i * 2 + 2, base + i * 2 + 3);
  }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  g.setAttribute("aAt", new T.Float32BufferAttribute(t, 3));
  g.setIndex(idx);
  const m = dim(new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...shared, uSun: { value: SUN } },
    vertexShader: "attribute vec3 aAt; varying vec3 vAt; void main() { vAt = aAt; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `varying vec3 vAt; uniform sampler2D uRip; uniform float uClock;
      void main() {
        if (vAt.x > 500.0) {
          float puff = texture2D(uRip, vec2(vAt.x * 0.31, vAt.y * 0.22 + uClock * 0.21)).r * 0.55 + texture2D(uRip, vec2(vAt.x * 0.9 + 0.4, vAt.y * 0.4 + uClock * 0.34)).g * 0.45;
          gl_FragColor = vec4(vec3(1.25, 1.3, 1.28), smoothstep(0.34 + vAt.y * 0.26, 0.62 + vAt.y * 0.2, puff) * smoothstep(1.0, 0.6, vAt.y) * smoothstep(0.0, 0.25, vAt.y + 0.1) * smoothstep(0.0, 0.08, vAt.z) * 0.85);
          return;
        }
        float down = vAt.y, speed = uClock * 0.62;
        float a = texture2D(uRip, vec2(vAt.x * 0.37, down * 0.07 - speed * 0.12)).r, b = texture2D(uRip, vec2(vAt.x * 1.6 + 0.3, down * 0.17 - speed * 0.3)).g, c = texture2D(uRip, vec2(vAt.x * 3.7 + 0.7, down * 0.36 - speed * 0.6)).r;
        float k = a * 0.3 + b * 0.38 + c * 0.32, thin = smoothstep(0.0, 3.0, down);
        float cover = smoothstep(0.38 + thin * 0.09, 0.56 + thin * 0.07, k) * mix(1.0, 0.82, thin) + (1.0 - smoothstep(0.0, 0.5, down)) * 0.55;
        cover = max(cover, smoothstep(1.9, 2.6, down) * 0.75) * smoothstep(0.0, 0.22, vAt.z + (b - 0.5) * 0.5);
        vec3 colour = mix(vec3(0.34, 0.44, 0.48), vec3(1.5, 1.52, 1.45), smoothstep(0.35, 0.75, k + 0.1 * thin));
        gl_FragColor = vec4(colour, clamp(cover, 0.0, 0.93));
      }`,
  }));
  const mesh = new T.Mesh(g, m);
  mesh.name = "falls";
  mesh.renderOrder = 2;
  return mesh;
};

const YELLOW = "#f0be08", TEAL = "#1f6f78";
const sub = (k: Soup, x: number, z: number, yaw: number) => k.put(x, WL, z, yaw, () => {
  const L = 12, zs = [0, 0.012, 0.04, 0.09, 0.17, 0.3, 0.5, 0.68, 0.8, 0.88, 0.93, 0.965, 0.988, 1], ring = Array.from({ length: 21 }, (_, i) => i / 20);
  const size = (v: number) => Math.min(1, Math.sin(Math.min(1, v / 0.2) * (Math.PI / 2)) ** 0.7) * (1 - T.MathUtils.smoothstep(v, 0.62, 1) * 0.6) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.86) / 0.14) ** 2));
  const shell = (u: number, v: number): V => { const a = u * Math.PI * 2 - Math.PI / 2, s = size(v), c = Math.cos(a), n = Math.sin(a), y = n > 0 ? n ** 0.75 * 0.72 : n * 0.9; return [Math.sign(c) * Math.abs(c) ** 0.8 * 1.12 * s, y * (0.55 + 0.45 * s) + 0.02, (v - 0.5) * L]; };
  k.paint({ c: YELLOW, kind: 2, vary: 0.02 }).sheet(ring, zs, shell, { ring: true, uv: () => PLAIN });
  for (const side of [-1, 1]) {
    k.paint({ c: TEAL, kind: 2, vary: 0 }).sheet([0.12, 0.17, 0.3, 0.5, 0.68, 0.8, 0.9], [0, 1], (v, u) => [side * (1.135 * size(v) + 0.012), 0.06 + u * 0.1, (v - 0.5) * L], { uv: () => PLAIN });
    k.paint({ c: "#d8d3c2", kind: 1, rough: 0.4 }).tube([[side * 0.62, 1.12, -3.6], [side * 0.72, 1.16, -1.6]], 0.02, 5);
    k.tube([[side * 0.72, 1.16, 1.9], [side * 0.62, 1.06, 4]], 0.02, 5);
    for (const [zz, xx] of [[-3.6, 0.62], [-1.6, 0.72], [1.9, 0.72], [4, 0.62]]) k.tube([[side * xx, 0.6, zz], [side * xx, 1.12, zz]], 0.02, 5);
    k.paint({ c: "#c99a08", kind: 1, rough: 0.6 }).box(side * 0.24, 0.765, 2.9, 0.36, 0.03, 2.6);
    k.box(side * 0.24, 0.765, -2.7, 0.36, 0.03, 2);
  }
  const tower = (y0: number, y1: number, a: number, b: number, c: string) => k.paint({ c, kind: 2, vary: 0.02 }).sheet(ring, [0, 0.12, 0.9, 1], (u, v) => { const t = u * Math.PI * 2, w = mix(a, b, v), cz = Math.sin(t), cx = Math.cos(t); return [Math.sign(cx) * Math.abs(cx) ** 0.75 * 0.46 * w, y0 + (y1 - y0) * v, Math.sign(cz) * Math.abs(cz) ** 0.85 * 1.32 * w + v * 0.16]; }, { ring: true, uv: () => PLAIN, flip: true });
  tower(0.6, 1.95, 1.08, 0.92, YELLOW);
  tower(1.95, 2.03, 1, 0.98, "#9fb9c4");
  tower(2.03, 2.05, 0.98, 0, "#8ea9b6");
  k.paint({ c: "#131a22", kind: 2 }).box(0, 1.62, -1.12, 0.42, 0.22, 0.24, 0.04);
  k.paint({ c: "#cdd3d4", kind: 1 }).tube([[0, 2, 0.5], [0, 3, 0.5]], 0.025, 5);
  k.paint({ c: YELLOW, kind: 2 }).box(0, 0.72, 5.05, 0.08, 0.95, 0.85, 0.02);
});

export const buildDock = (k: Soup) => {
  const [a, b]: P[] = [[183.23, -245.12], [234.4, -269.16]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), d: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out: P = [d[1], -d[0]], yaw = Math.atan2(d[0], d[1]);
  const at = (s: number, w: number): P => [a[0] + d[0] * s + out[0] * w, a[1] + d[1] * s + out[1] * w];
  const slab = (s0: number, s1: number, w: number, y0: number, y1: number, wide: number, c: string, kind = 0) => { const [x, z] = at((s0 + s1) / 2, w); k.paint({ c, kind, rough: 0.85, vary: 0.08 }).put(x, 0, z, yaw, () => k.box(0, (y0 + y1) / 2, 0, wide, y1 - y0, s1 - s0, 0.02)); };
  for (let s = 0.5; s < l - 1; s += 4) { slab(s, s + 3.97, 0.05, -2, 0.06, 0.5, "#b9b19d"); slab(s, s + 3.97, 0.34, -0.42, -0.2, 0.1, "#3a5b60", 1); }
  for (let s = 2; s < 46; s += 3.4) { slab(s, s + 3.36, 5, -0.62, -0.42, 1.1, "#a49a84"); slab(s + 1.6, s + 1.8, 5, -2.4, -0.6, 0.2, "#5a5a52", 1); }
  for (const w of [0.05, 5]) for (let s = 4; s < 44; s += 6.8) { const [x, z] = at(s, w), y = w ? (w > 1 ? -0.42 : 0.06) : 0; k.paint({ c: "#2f3338", kind: 1, rough: 0.5 }).put(x, y, z, 0, () => k.turn([[0, 0.36], [0.13, 0.34], [0.13, 0.27], [0.07, 0.22], [0.08, 0]], [0, 0, 0], 10)); }
  for (const [s, w, t] of [[17, 8, 0.06]]) { const [x, z] = at(s, w); sub(k, x, z, yaw + t); }
  sub(k, 164, -256, -1.15);
};
