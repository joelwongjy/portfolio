import { pace } from "../../core/pace";
import * as T from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { KERB_HEIGHT } from "../../core/plan";
import { random } from "../../core/tools";
import type { Ctx } from "../../core/types";
import { rough } from "../moat/kit";
import { around, bore, DARK, N, ROOF, SPOTS, TOWN, WIDE, type V } from "./plan";

const [X0, X1, Z0, Z1] = [-159, -74, -350, -213];
const MASS: [number, number, number, number, number, number][] = [
  [-140, -263, 13, 13, 8.5, 0.35], [-141, -281, 13, 17, 10.5, 0.4], [-138, -300, 16, 20, 12, 0.4], [-131, -308, 13, 14, 15, 0.4], [-128, -302.5, 7, 8, 18, 0.5], [-135, -327, 13, 13, 12, 0.45], [-126, -337, 9, 8, 11, 0.5],
  [-111.4, -277.6, 5, 5, 13, 0.45], [-110, -294, 5, 13, 11, 0.5], [-107, -306, 5, 8, 7, 0.6], [-89.5, -277, 5, 14, 5.5, 0.5], [-90, -311, 5, 12, 5, 0.6], [-77, -290, 6, 40, 7, 0.6], [-77, -330, 7, 18, 8, 0.6],
  [-98, -246, 6.5, 12, 2.6, 0.6], [-94, -262, 5, 6, 3.4, 0.7], [-100, -262, 5, 7, 3.2, 0.7], [-104, -345, 34, 7, 7.5, 0.6], [-146, -345, 12, 10, 9, 0.6], [-83, -243, 7, 14, 6, 0.6], [-84, -221, 7, 9, 5, 0.7],
];
const step = T.MathUtils.smoothstep, clamp = T.MathUtils.clamp;
const PONDS: [number, number, number, number][] = [[-126, -250.6, 10.5, 5.2], [-100, -262.5, 3.4, 2]];
export const band = (y: number) => 0.55 * Math.sin(y * 1.9 + 0.6) + 0.3 * Math.sin(y * 4.3 + 2) + 0.25 * Math.sin(y * 0.83);

const natural = (x: number, z: number) => {
  const wx = x + rough(x * 0.13, z * 0.13, 3) * 6, wz = z + rough(x * 0.13, z * 0.13, 9) * 6;
  let h = rough(x * 0.18, z * 0.18, 5) * 0.35 - 0.05;
  for (const [cx, cz, rx, rz, top, soft] of MASS) {
    const d = Math.hypot((wx - cx) / rx, (wz - cz) / rz);
    if (d < 1) h = Math.max(h, top * (1 - step(d, 1 - soft, 1)) * (0.86 + 0.4 * (rough(x * 0.24, z * 0.24, top) + 0.35)));
  }
  if (h > 2) { const t = 2.3, k = h / t, f = k - Math.floor(k); h = (Math.floor(k) + step(f, 0.25, 0.85)) * t * 0.55 + h * 0.45; }
  for (const [cx, cz, rx, rz] of PONDS) { const d = Math.hypot((x - cx) / rx, (z - cz) / rz); if (d < 1.25) h = Math.min(h, -0.75 + 2.4 * Math.max(0, d - 0.72)); }
  return h;
};
export const rise = (z: number) => KERB_HEIGHT * step(z, -219, -213.8);
export const flat = (x: number, z: number) => step(z, -243, -238) * step(x, -146, -142) * (1 - step(x, -113, -109));

export const makeField = async (low: boolean) => {
  const cell = low ? 1 : 0.68, nx = Math.round((X1 - X0) / cell) + 1, nz = Math.round((Z1 - Z0) / cell) + 1, h = new Float32Array(nx * nz), free = new Float32Array(nx * nz);
  const pads = TOWN.map((t) => ({ ...t, y: Math.max(0.05, natural(t.x, t.z)) }));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (!(i & 31) && pace.due()) await pace.rest();
    const x = X0 + i * cell, z = Z0 + j * cell;
    let y = natural(x, z);
    for (const t of pads) { const d = Math.hypot(t.x - x, t.z - z); if (d < 3.6) y += (t.y - y) * (1 - step(d, 2, 3.6)); }
    y = y * (1 - flat(x, z)) + (rise(z) - 0.04) * flat(x, z);
    let [lid, cap, room] = [-9, 99, 9];
    for (const k of around(x, z)) {
      const p = SPOTS[k], d = Math.hypot(p.x - x, p.z - z);
      if (DARK[k]) { lid = Math.max(lid, p.y + ROOF + 1.5 - Math.max(0, d - 3) * 2.1); room = Math.min(room, Math.max(d, 2.4)); }
      else { cap = Math.min(cap, p.y - 0.62 + Math.max(0, d - 1.75) * 3.4); room = Math.min(room, d); }
    }
    y = Math.min(Math.max(y, lid + rough(x * 0.4, z * 0.4) * 1.4), cap);
    const edge = Math.min(x - X0, X1 - x);
    y = Math.min(y, -0.35 + edge * 1.6);
    if (i === 0 || i === nx - 1 || j === 0) y = -3;
    h[j * nx + i] = y; free[j * nx + i] = clamp((room - 2.6) / 2, 0, 1);
  }
  const height = (x: number, z: number) => {
    const u = clamp((x - X0) / cell, 0, nx - 1.001), v = clamp((z - Z0) / cell, 0, nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * nx + i;
    return (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + nx] * (1 - a) + h[o + nx + 1] * a) * b;
  };
  return { cell, nx, nz, h, free, height };
};
export type Field = Awaited<ReturnType<typeof makeField>>;

class Shell {
  p: number[] = []; shade: number[] = []; i: number[] = [];
  put(x: number, y: number, z: number, s: number) { this.p.push(x, y, z); this.shade.push(s); return this.shade.length - 1; }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("aShade", new T.Float32BufferAttribute(this.shade, 1));
    g.setIndex(this.i);
    g.computeVertexNormals();
    return g;
  }
}

const cutInto = (s: Shell, a: number, b: number, c: number, depth = 0) => {
  const { p } = s, at = (i: number): V => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], [A, B, C] = [at(a), at(b), at(c)], far = (u: V, v: V) => Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]);
  const e = [far(A, B), far(B, C), far(C, A)], long = Math.max(...e), m: V = [(A[0] + B[0] + C[0]) / 3, (A[1] + B[1] + C[1]) / 3, (A[2] + B[2] + C[2]) / 3];
  if (long < 0.34 || depth > 9) { if (!bore(...m)) s.i.push(a, b, c); return; }
  if (!bore(...m, long * 0.7)) { s.i.push(a, b, c); return; }
  const k = e.indexOf(long), [u, v, w] = [[a, b, c], [b, c, a], [c, a, b]][k], [U, W] = [at(u), at(v)], n = s.put((U[0] + W[0]) / 2, (U[1] + W[1]) / 2, (U[2] + W[2]) / 2, (s.shade[u] + s.shade[v]) / 2);
  cutInto(s, u, n, w, depth + 1); cutInto(s, n, v, w, depth + 1);
};

export const land = async (f: Field, every = 1) => {
  const s = new Shell(), { nx, nz, h, free, cell } = f, w = Math.floor((nx - 1) / every) + 1, d = Math.floor((nz - 1) / every) + 1;
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    if (!(i & 31) && pace.due()) await pace.rest();
    const a = i * every, b = j * every, o = b * nx + a, y = h[o], g = (di: number, dj: number) => h[clamp(b + dj, 0, nz - 1) * nx + clamp(a + di, 0, nx - 1)];
    const gx = g(1, 0) - g(-1, 0), gz = g(0, 1) - g(0, -1), l = Math.hypot(gx, gz) || 1, steep = step(l / (2 * cell), 0.7, 2) * free[o], x = X0 + a * cell, z = Z0 + b * cell;
    const push = (band(y) * 0.55 + rough(x * 0.7, y * 0.7, z * 0.7) * 1.5) * steep;
    let round = 0; for (const [p, q] of [[5, 0], [-5, 0], [0, 5], [0, -5], [3, 3], [-3, 3], [3, -3], [-3, -3]]) round += Math.max(0, g(p, q) - y);
    s.put(x - (gx / l) * push, y, z - (gz / l) * push, clamp(1 - round / 8 / 7, 0.35, 1));
  }
  for (let j = 0; j < d - 1; j++) for (let i = 0; i < w - 1; i++) {
    if (!(i & 15) && pace.due()) await pace.rest();
    const a = j * w + i, b = a + 1, c = a + w, e = c + 1;
    if (every > 1) s.i.push(a, c, b, b, c, e);
    else { cutInto(s, a, c, b); cutInto(s, b, c, e); }
  }
  if (pace.due()) await pace.rest(); 
  return s.geometry();
};

const SPIRES: [number, number, number, number][] = [
  [-127.6, -302.6, 4.6, 32], [-131.6, -307.4, 3.6, 28.5], [-125.6, -307.6, 3, 26], [-130.6, -298.4, 3, 25], [-126.9, -313, 3, 22.5], [-137.5, -304, 2.8, 23.5], [-138.6, -295, 2.7, 20.5], [-129, -291, 3, 19.5], [-130, -318.6, 2.8, 18],
  [-134, -312, 3, 25.5], [-142, -309, 2.6, 19.5], [-133.4, -323, 2.6, 21], [-145, -297, 3, 19], [-144.6, -276, 2.8, 15.5], [-138, -271, 2.4, 15.5], [-124.4, -298, 2.2, 21], [-140, -287.5, 2.9, 19.5], [-139.4, -276, 2.6, 16.5], [-131, -279, 2.6, 15.6], [-150.5, -291, 2.4, 14], [-148.4, -304, 2.6, 16], [-146, -317, 2.4, 15.4], [-129.4, -329.6, 2.4, 17], [-140.5, -266, 2.2, 13], [-150, -268, 2, 10],
  [-111.6, -277.4, 3.4, 19.5], [-109.6, -279.4, 2.2, 16], [-113, -279.6, 1.9, 15], [-109.4, -290.5, 2, 14.5], [-110, -297.5, 2.2, 15.5], [-108.6, -304, 1.8, 11.5], [-90.6, -273.5, 1.9, 9], [-90.4, -283, 1.8, 10.5], [-91, -290, 1.5, 8],
  [-87.8, -313, 1.7, 8.5], [-88, -322, 1.7, 9.5], [-120, -335, 2, 12.5], [-76.8, -300, 2.6, 13], [-76.6, -283, 2.4, 12], [-77, -318, 2.4, 13.5], [-106.5, -338, 2, 11], [-94, -345, 2.2, 11.5], [-126, -291, 2, 13.5], [-128.4, -270, 2, 10.5], [-128, -264.4, 1.7, 7.5],
];
export const spires = (f: Field, coarse: boolean) => {
  const s = new Shell(), sides = coarse ? 9 : 20;
  SPIRES.forEach(([cx, cz, wide, top], n) => {
    let r0 = wide, perch = -9;
    for (const i of around(cx, cz)) { const p = SPOTS[i], d = Math.hypot(p.x - cx, p.z - cz); if (p.y > top + 1) continue; if (DARK[i] && top > 18 && p.y < 9) { if (d < wide * 1.25 + 2.4) perch = Math.max(perch, p.y + ROOF + 0.7); continue; } r0 = Math.min(r0, Math.hypot(p.x - cx, p.z - cz) - (DARK[i] ? 2.6 : 2)); }
    if (r0 < 0.9) return;
    r0 = Math.min(r0 / 1.22, wide);
    const foot = Math.max(perch, Math.min(f.height(cx, cz), f.height(cx + r0, cz), f.height(cx - r0, cz), f.height(cx, cz + r0), f.height(cx, cz - r0)) - 2.5), tall = top - foot, rows = Math.max(6, Math.round(tall / (coarse ? 2.4 : 0.62))), first = s.shade.length;
    const dx = (rough(n * 3.1, 1) * 2) * 0.6, dz = (rough(n * 5.7, 2) * 2) * 0.6;
    for (let j = 0; j <= rows; j++) for (let i = 0; i < sides; i++) {
      const t = j / rows, y = foot + tall * t, a = (i / sides) * Math.PI * 2, c = Math.cos(a), k = Math.sin(a), up = top - y;
      const body = 1.04 - 0.46 * t + 0.075 * Math.exp(-(((up - 2.2) / 1.5) ** 2)) - 0.075 * Math.exp(-(((up - 5) / 1.3) ** 2)), cap = Math.sqrt(clamp(1 - (1 - Math.min(1, up / (r0 * 0.62))) ** 2, 0, 1));
      const ridge = rough(c * 1.5 + n * 7, y * 0.16, k * 1.5) * 0.62 + rough(c * 3.2 + n, y * 0.42, k * 3.2) * 0.42, r = r0 * Math.min(1.2, body * (1 + ridge * 0.9 + band(y) * 0.085)) * cap;
      s.put(cx + c * r + dx * t * t, y - (1 - cap) * 0.2, cz + k * r + dz * t * t, clamp(0.72 + 0.28 * t + ridge * 0.5, 0.5, 1));
    }
    for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) { const a = first + j * sides + i, b = first + j * sides + ((i + 1) % sides), c = a + sides, d = b + sides; s.i.push(a, c, b, b, c, d); }
  });
  return s.geometry();
};

export const boulders = (f: Field) => {
  const s = new Shell(), r = random(733), ball = mergeVertices(new T.IcosahedronGeometry(1, 1).deleteAttribute("normal").deleteAttribute("uv")), at = ball.attributes.position, ix = ball.index!;
  for (let n = 0, tries = 0; n < 150 && tries < 4000; tries++) {
    const x = X0 + 5 + r() * (X1 - X0 - 10), z = Z0 + 4 + r() * (Z1 - Z0 - 8), size = 0.25 + r() ** 3 * 1.5, y = f.height(x, z);
    if (flat(x, z) > 0.02 || y < -0.1 || y > 9 || Math.abs(f.height(x + 1, z) - y) > 1.2 || around(x, z).some((i) => Math.hypot(SPOTS[i].x - x, SPOTS[i].z - z) < size * 1.3 + 1.8 && (!DARK[i] || y < SPOTS[i].y + ROOF + size)) || TOWN.some((t) => Math.hypot(t.x - x, t.z - z) < 3 + size)) continue;
    const base = s.shade.length, turn = r() * 6.28, [a, b, c] = [0.8 + r() * 0.5, 0.55 + r() * 0.4, 0.8 + r() * 0.5]; n++;
    for (let i = 0; i < at.count; i++) { const [u, v, w] = [at.getX(i), at.getY(i), at.getZ(i)], k = size * (1 + rough(u * 1.3 + n, v * 1.3, w * 1.3) * 1.1), p = u * a * k, q = w * c * k; s.put(x + p * Math.cos(turn) - q * Math.sin(turn), y + v * b * k + size * 0.15, z + p * Math.sin(turn) + q * Math.cos(turn), clamp(0.75 + v * 0.35, 0.45, 1)); }
    for (let i = 0; i < ix.count; i++) s.i.push(base + ix.getX(i));
  }
  return s.geometry();
};

export const lining = (f: Field) => {
  const s = new Shell(), ring: [number, number][] = [[-1, -0.7], [0, -0.7], [1, -0.7], [1.04, 0.3], [1.02, 1.3], [0.86, 2.3], [0.5, 3.05], [0, 3.3], [-0.5, 3.05], [-0.86, 2.3], [-1.02, 1.3], [-1.04, 0.3]], n = ring.length;
  const index = new Int32Array(N).fill(-1), hid: boolean[] = [];
  const reach = SPOTS.map((_, i) => [-4, -3, -2, -1, 0, 1, 2, 3, 4].some((k) => DARK[(i + k + N) % N]));
  SPOTS.forEach((p, i) => {
    if (!reach[i]) return;
    const a = SPOTS[(i + N - 1) % N], b = SPOTS[(i + 1) % N], l = Math.hypot(b.x - a.x, b.z - a.z), sx = (b.z - a.z) / l, sz = -(b.x - a.x) / l;
    index[i] = s.shade.length;
    ring.forEach(([u, v], k) => {
      const out = 1.03 + Math.max(0, rough(i * 0.31, k * 1.7) + 0.2) * 0.42, x = p.x + sx * u * WIDE * out, z = p.z + sz * u * WIDE * out, y = p.y + (v > 1.4 ? v * (0.97 + out * 0.06) : v);
      s.put(x, y, z, 0.34); hid.push(f.height(x, z) > y - 0.15);
    });
  });
  for (let i = 0; i < N; i++) {
    const a = index[i], b = index[(i + 1) % N];
    if (a < 0 || b < 0) continue;
    for (let k = 0; k < n; k++) { const m = (k + 1) % n; if (hid[a + k] || hid[a + m] || hid[b + k] || hid[b + m]) s.i.push(a + k, a + m, b + k, b + k, a + m, b + m); }
  }
  return s.geometry();
};

export const rockMaterial = (ctx: Ctx, side: T.Side = T.FrontSide) => {
  const m = new T.MeshStandardMaterial({ roughness: 0.94, side });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uRock: { value: ctx.tex("dome/cliff.webp") }, uNor: { value: ctx.tex("dome/cliff_n.webp") } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aShade; varying float vShade; varying vec3 vSpot, vFace;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position; vFace = normal; vShade = aShade;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", /* glsl */ `#include <common>
uniform sampler2D uRock, uNor; varying float vShade; varying vec3 vSpot, vFace; vec3 gBump = vec3(0.);
vec4 face(vec2 q, vec3 t, vec3 b, float w) { vec2 a = q * .13, c = q * .47 + .3; vec2 n = (texture2D(uNor, a).xy * 2. - 1.) + (texture2D(uNor, c).xy * 2. - 1.) * .55; return vec4(t * n.x + b * n.y, texture2D(uRock, a).r * .6 + texture2D(uRock, c).r * .4) * w; }`)
      .replace("#include <color_fragment>", /* glsl */ `
  vec3 f = normalize(vFace), g = pow(abs(f), vec3(5.)); g /= g.x + g.y + g.z;
  vec3 p = vSpot;
  vec4 r = face(p.zy, vec3(0., 0., 1.), vec3(0., 1., 0.), g.x) + face(p.xz, vec3(1., 0., 0.), vec3(0., 0., 1.), g.y) + face(p.xy, vec3(1., 0., 0.), vec3(0., 1., 0.), g.z);
  float wide = texture2D(uRock, vec2(p.x + p.z * .6, p.z - p.y * .5) * .017).r;
  float y = p.y + (wide - .4) * 2.2 + (r.w - .4) * .5;
  float b1 = sin(y * 1.9 + .6) * .5 + .5, b2 = sin(y * 4.3 + 2.) * .5 + .5, b3 = sin(y * .71 + 1.) * .5 + .5;
  vec3 col = mix(vec3(.43, .150, .070), vec3(.56, .235, .110), b1);
  col = mix(col, vec3(.30, .088, .048), smoothstep(.62, .95, b2) * .55);
  col = mix(col, vec3(.66, .385, .215), smoothstep(.72, .98, b3) * .6);
  float up = smoothstep(.72, .93, f.y + (r.w - .4) * .3);
  col = mix(col, vec3(.50, .270, .145) * (.85 + wide * .4), up * .8);
  float run = texture2D(uRock, vec2((p.x - p.z) * .19, p.y * .021)).r;
  col *= mix(1., .7, smoothstep(.5, .75, run) * (1. - up));
  col *= mix(.42, 1.34, smoothstep(.08, .78, r.w)) * vShade;
  diffuseColor.rgb = col;
  gBump = r.xyz * mix(.95, .35, up);`)
      .replace("#include <normal_fragment_maps>", "normal = normalize(normal + (viewMatrix * vec4(gBump, 0.)).xyz);");
  };
  m.customProgramCacheKey = () => "mine-rock";
  return m;
};
export const ponds = PONDS;
