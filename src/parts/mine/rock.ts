import { pace } from "../../core/pace";
import * as T from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { KERB_HEIGHT } from "../../core/plan";
import { random } from "../../core/tools";
import type { Ctx } from "../../core/types";
import { rough } from "../moat/kit";
import { around, bore, DARK, N, ROOF, SPOTS, TOWN, WIDE, type V } from "./plan";

const [X0, X1, Z0, Z1] = [-159, -74, -350, -213];
// the hill as cut by the quarry: a flat top [x, z, half width, half depth, height], how steeply it falls away, and the way the cut runs
const MASS: [number, number, number, number, number, number, number][] = [
  [-129, -305, 5.6, 8, 24, 1.12, 0.28], [-133, -328, 7, 5, 16.5, 1.15, -0.2], [-142, -291, 3.5, 15, 13.5, 1.25, 0.06], [-141.5, -270, 4, 7, 9.5, 1.3, 0.1],
  [-110.4, -291, 2.6, 13, 10.5, 1.7, -0.1], [-111.4, -278, 2.6, 2.6, 12, 1.8, 0.4], [-107, -306, 2.4, 5, 7, 1.7, 0.1], [-89.5, -277, 2, 9, 6, 1.5, 0.1], [-90, -312, 2, 8, 6, 1.5, -0.1], [-77, -290, 2, 34, 7.5, 1.4, 0], [-77, -330, 3, 13, 8.5, 1.4, 0],
  [-98, -246, 3, 7, 2.6, 1, 0.2], [-94, -262, 2, 3, 3.4, 1.4, 0.3], [-100, -262, 2, 3, 3.2, 1.4, 0], [-104, -345, 28, 3, 7.5, 1.4, 0], [-146, -345, 7, 5, 9.5, 1.3, 0], [-83, -243, 3, 9, 6, 1.4, 0.1], [-84, -221, 3, 5, 5, 1.4, 0],
];
const BENCH = 3; // height of one step of the quarry
const step = T.MathUtils.smoothstep, clamp = T.MathUtils.clamp;
const PONDS: [number, number, number, number][] = [[-126, -250.6, 10.5, 5.2], [-100, -262.5, 3.4, 2]];

// height before the steps are cut; joints break the walls into square-cornered bays
const hill = (x: number, z: number) => {
  const bay = (u: number, k: number) => { const f = u / k, i = Math.floor(f); return (rough(i * 0.83 + 0.5, k * 3.1) * 1.0 + 0.1) * step(f - i, 0, 0.12) + (rough((i - 1) * 0.83 + 0.5, k * 3.1) + 0.1) * (1 - step(f - i, 0, 0.12)); };
  const wear = bay(x + z * 0.28, 5.2) * 2.6 + bay(z - x * 0.28, 6.4) * 2.6 + rough(x * 0.3, z * 0.3, 5) * 0.9;
  let h = -9;
  for (const [cx, cz, hx, hz, top, fall, turn] of MASS) {
    const c = Math.cos(turn), k = Math.sin(turn), u = Math.max(0, Math.abs((x - cx) * c - (z - cz) * k) - hx), v = Math.max(0, Math.abs((x - cx) * k + (z - cz) * c) - hz), d = (u ** 4 + v ** 4) ** 0.25;
    h = Math.max(h, top + 0.4 - d * fall + wear * Math.min(1, d * 0.4) * Math.min(1, top / 10));
  }
  return h;
};
// the beds dip a little, so a bench climbs gently as it goes round
const dip = (x: number, z: number) => (x + 130) * 0.028 - (z + 290) * 0.02;
const CUT = 0.86;
const stepped = (raw: number, x: number, z: number) => { const o = dip(x, z), k = (raw + o) / BENCH, i = Math.floor(k), f = k - i; return (i + f * 0.05 + 0.95 * step(f, CUT, 1)) * BENCH - o; };
const natural = (x: number, z: number, raw = hill(x, z)) => {
  const ground = rough(x * 0.18, z * 0.18, 5) * 0.35 - 0.05;
  let h = Math.max(ground, raw > 0.3 ? stepped(raw, x, z) : -9);
  for (const [cx, cz, rx, rz] of PONDS) { const d = Math.hypot((x - cx) / rx, (z - cz) / rz); if (d < 1.25) h = Math.min(h, -0.75 + 2.4 * Math.max(0, d - 0.72)); }
  return h;
};
export const rise = (z: number) => KERB_HEIGHT * step(z, -219, -213.8);
export const flat = (x: number, z: number) => step(z, -243, -238) * step(x, -146, -142) * (1 - step(x, -113, -109));

export const makeField = async (low: boolean) => {
  const cell = low ? 1 : 0.68, nx = Math.round((X1 - X0) / cell) + 1, nz = Math.round((Z1 - Z0) / cell) + 1, h = new Float32Array(nx * nz), free = new Float32Array(nx * nz), raw = new Float32Array(nx * nz);
  const pads = TOWN.map((t) => ({ ...t, y: Math.max(0.05, natural(t.x, t.z)) }));
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    if (!(i & 31) && pace.due()) await pace.rest();
    const x = X0 + i * cell, z = Z0 + j * cell;
    let [lid, cap, room] = [-9, 99, 9];
    for (const k of around(x, z)) {
      const p = SPOTS[k], d = Math.hypot(p.x - x, p.z - z);
      if (DARK[k]) { lid = Math.max(lid, p.y + ROOF + 1.5 - Math.max(0, d - 3) * 2.1); room = Math.min(room, Math.max(d, 2.4)); }
      else { cap = Math.min(cap, p.y - 0.62 + Math.max(0, d - 1.75) * 3.4); room = Math.min(room, d); }
    }
    const deep = raw[j * nx + i] = Math.max(hill(x, z), lid + BENCH); let y = natural(x, z, deep);
    for (const t of pads) { const d = Math.hypot(t.x - x, t.z - z); if (d < 3.6) y += (t.y - y) * (1 - step(d, 2, 3.6)); }
    y = y * (1 - flat(x, z)) + (rise(z) - 0.04) * flat(x, z);
    y = Math.min(Math.max(y, lid), cap);
    const edge = Math.min(x - X0, X1 - x);
    y = Math.min(y, -0.35 + edge * 1.6);
    if (i === 0 || i === nx - 1 || j === 0) y = -3;
    h[j * nx + i] = y; free[j * nx + i] = clamp((room - 2.6) / 2, 0, 1);
  }
  const height = (x: number, z: number) => {
    const u = clamp((x - X0) / cell, 0, nx - 1.001), v = clamp((z - Z0) / cell, 0, nz - 1.001), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * nx + i;
    return (h[o] * (1 - a) + h[o + 1] * a) * (1 - b) + (h[o + nx] * (1 - a) + h[o + nx + 1] * a) * b;
  };
  return { cell, nx, nz, h, free, raw, height };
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

const shadeAt = (g: (i: number, j: number) => number, y: number) => { let round = 0; for (const [p, q] of [[5, 0], [-5, 0], [0, 5], [0, -5], [3, 3], [-3, 3], [3, -3], [-3, -3]]) round += Math.max(0, g(p, q) - y); return clamp(1 - round / 8 / 7, 0.35, 1); };
export const land = async (f: Field, every = 1) => {
  const s = new Shell(), { nx, nz, h, free, cell } = f, w = Math.floor((nx - 1) / every) + 1, d = Math.floor((nz - 1) / every) + 1;
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) {
    if (!(i & 31) && pace.due()) await pace.rest();
    const a = i * every, b = j * every, o = b * nx + a, y = h[o], g = (di: number, dj: number) => h[clamp(b + dj, 0, nz - 1) * nx + clamp(a + di, 0, nx - 1)];
    const gx = g(1, 0) - g(-1, 0), gz = g(0, 1) - g(0, -1), l = Math.hypot(gx, gz) || 1, steep = step(l / (2 * cell), 0.7, 2) * free[o], x = X0 + a * cell, z = Z0 + b * cell;
    // points beside a wall move onto its foot or its lip, so edges run clean instead of in stairs
    let push = rough(x * 0.7, y * 0.7, z * 0.7) * 0.5 * steep;
    const raw = f.raw[o], size = cell * every;
    if (free[o] > 0.9 && raw > 0.6 && Math.abs(stepped(raw, x, z) - y) < 0.02) {
      const e = (p: number, q: number) => f.raw[clamp(b + q, 0, nz - 1) * nx + clamp(a + p, 0, nx - 1)], rx = (e(1, 0) - e(-1, 0)) / (2 * cell), rz = (e(0, 1) - e(0, -1)) / (2 * cell), m = Math.hypot(rx, rz);
      if (m > 0.3) {
        const k = (raw + dip(x, z)) / BENCH, t = k - Math.floor(k), go = ((t > (1 + CUT) / 2 ? 1 - t : t < 0.4 ? -t : CUT - t) * BENCH) / m;
        if (Math.abs(go) < size * 0.55) { s.put(x + (rx / m) * go, stepped(raw + go * m * 0.999, x, z), z + (rz / m) * go, shadeAt(g, y)); continue; }
        push *= 0.4;
      }
    }
    s.put(x - (gx / l) * push, y, z - (gz / l) * push, shadeAt(g, y));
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

// sawn slate left where it was cut: stacks on the benches and long slabs leaned against each other
export const blocks = (f: Field, coarse: boolean) => {
  const s = new Shell(), r = random(1187);
  const slab = (x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, tip: number, shade: number) => {
    const [c, k, ct, kt] = [Math.cos(yaw), Math.sin(yaw), Math.cos(tip), Math.sin(tip)], q = [0, 1, 2, 3, 4, 5, 6, 7].map(() => 1 - r() * 0.12), at = (i: number): V => { const u = (i & 1 ? w : -w) / 2 * q[i], v = i & 2 ? h : 0, t = (i & 4 ? d : -d) / 2 * q[7 - i], a = u * ct - v * kt, b = u * kt + v * ct; return [x + a * c + t * k, y + b, z - a * k + t * c]; };
    for (const face of [[0, 2, 3, 1], [5, 7, 6, 4], [4, 6, 2, 0], [1, 3, 7, 5], [2, 6, 7, 3]]) { const n = face.map((i) => s.put(...at(i), shade * (i & 2 ? 1 : 0.72))); s.i.push(n[0], n[1], n[2], n[0], n[2], n[3]); }
  };
  for (let n = 0, tries = 0; n < 120 && tries < 9000; tries++) {
    const x = X0 + 6 + r() * (X1 - X0 - 12), z = Z0 + 5 + r() * (-252 - Z0), y = f.height(x, z), big = 0.8 + r() * 0.9, yaw = (r() < 0.5 ? 0.28 : 1.85) + (r() - 0.5) * 0.3;
    const low = Math.min(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => f.height(x + a * big, z + b * big))), high = Math.max(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => f.height(x + a * big, z + b * big)));
    if (y < 0.05 || high - low > 0.5 || flat(x, z) > 0.02 || (y < 2 && r() < 0.6) || Math.hypot(x - TOWER[0], z - TOWER[1]) < 9 || around(x, z).some((i) => Math.hypot(SPOTS[i].x - x, SPOTS[i].z - z) < big * 1.6 + 2.2 && (!DARK[i] || y < SPOTS[i].y + ROOF + 1)) || TOWN.some((t) => Math.hypot(t.x - x, t.z - z) < 3.4 + big)) continue;
    n++;
    if (r() < 0.3) { for (let k = 0; k < 4; k++) slab(x + Math.cos(yaw) * k * 0.34, low - 0.1, z - Math.sin(yaw) * k * 0.34, 0.16 + r() * 0.1, big * (1.1 + r() * 0.5), big * 1.3, yaw, -0.3 - k * 0.03, 0.8 + r() * 0.2); continue; }
    let up = low - 0.1; const rows = coarse ? 1 : 1 + Math.floor(r() * 3);
    for (let k = 0; k < rows; k++) { const h = (coarse ? 1.3 : 0.5 + r() * 0.45) * (0.7 + big * 0.3); slab(x + (r() - 0.5) * 0.3, up, z + (r() - 0.5) * 0.3, big * (1.7 - k * 0.3), h, big * (1.1 - k * 0.15), yaw + (r() - 0.5) * 0.16, 0, 0.82 + r() * 0.18); up += h - 0.02; }
  }
  return s.geometry();
};
export const TOWER: [number, number] = [-128.8, -306.4];

export const boulders = (f: Field) => {
  const s = new Shell(), r = random(733), ball = mergeVertices(new T.IcosahedronGeometry(1, 1).deleteAttribute("normal").deleteAttribute("uv")), at = ball.attributes.position, ix = ball.index!;
  for (let n = 0, tries = 0; n < 150 && tries < 4000; tries++) {
    const x = X0 + 5 + r() * (X1 - X0 - 10), z = Z0 + 4 + r() * (Z1 - Z0 - 8), size = 0.25 + r() ** 3 * 1.5, y = f.height(x, z);
    if (flat(x, z) > 0.02 || y < -0.1 || y > 9 || Math.abs(f.height(x + 1, z) - y) > 1.2 || around(x, z).some((i) => Math.hypot(SPOTS[i].x - x, SPOTS[i].z - z) < size * 1.3 + 1.8 && (!DARK[i] || y < SPOTS[i].y + ROOF + size)) || TOWN.some((t) => Math.hypot(t.x - x, t.z - z) < 3 + size)) continue;
    const base = s.shade.length, turn = r() * 6.28, [a, b, c] = [0.8 + r() * 0.5, 0.55 + r() * 0.4, 0.8 + r() * 0.5]; n++;
    for (let i = 0; i < at.count; i++) { const [u, v, w] = [at.getX(i), at.getY(i), at.getZ(i)], k = size * 0.8 / Math.max(Math.abs(u), Math.abs(v), Math.abs(w)) ** 0.8 * (1 + rough(u * 1.3 + n, v * 1.3, w * 1.3) * 0.6), p = u * a * k, q = w * c * k; s.put(x + p * Math.cos(turn) - q * Math.sin(turn), y + v * b * k + size * 0.15, z + p * Math.sin(turn) + q * Math.cos(turn), clamp(0.75 + v * 0.35, 0.45, 1)); }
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

export const rockMaterial = (ctx: Ctx, side: T.Side = T.FrontSide, sawn = false) => {
  const m = new T.MeshStandardMaterial({ roughness: 0.94, side });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uRock: { value: ctx.tex("dome/cliff.webp") }, uNor: { value: ctx.tex("dome/cliff_n.webp") } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aShade; varying float vShade; varying vec3 vSpot, vFace;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position; vFace = normal; vShade = aShade;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", /* glsl */ `#include <common>
uniform sampler2D uRock, uNor; varying float vShade; varying vec3 vSpot, vFace; vec3 gBump = vec3(0.);
vec4 face(vec2 q, vec3 t, vec3 b, float w) { vec2 a = q * .13, c = q * .47 + .3; vec2 n = (texture2D(uNor, a).xy * 2. - 1.) + (texture2D(uNor, c).xy * 2. - 1.) * .55; return vec4(t * n.x + b * n.y, texture2D(uRock, a).r * .6 + texture2D(uRock, c).r * .4) * w; }`)
      .replace("#include <color_fragment>", /* glsl */ `
  // the grain is laid by the face itself where the shaded normal rounds an edge, or it smears down the wall
  vec3 f = normalize(vFace), own = normalize(cross(dFdx(vSpot), dFdy(vSpot))); own *= dot(own, f) < 0. ? -1. : 1.;
  f = normalize(mix(f, own, smoothstep(.985, .93, dot(own, f))));
  vec3 g = pow(abs(f), vec3(5.)); g /= g.x + g.y + g.z;
  vec3 p = vSpot;${sawn ? " f = own; g = step(vec3(max(abs(f.x), max(abs(f.y), abs(f.z)))) - 1e-4, abs(f)); p += floor(f * 1.9 + .5) * vec3(3.7, 5.3, 7.1);" : ""}
  vec4 r = face(p.zy, vec3(0., 0., 1.), vec3(0., 1., 0.), g.x) + face(p.xz, vec3(1., 0., 0.), vec3(0., 0., 1.), g.y) + face(p.xy, vec3(1., 0., 0.), vec3(0., 1., 0.), g.z);
  float wide = texture2D(uRock, vec2(p.x + p.z * .6, p.z - p.y * .5) * .017).r;
  float y = p.y + p.x * .028 - p.z * .02 + (wide - .4) * 1.1 + (r.w - .4) * .3;
  float b1 = sin(y * 2.6 + .6) * .5 + .5, b2 = sin(y * 6.1 + 2.) * .5 + .5, b3 = sin(y * .71 + 1.) * .5 + .5;${sawn ? "\n  b1 = wide; b2 = b3 = 0.;" : ""}
  vec3 col = mix(vec3(.135, .165, .195), vec3(.215, .245, .270), b1);
  col = mix(col, vec3(.085, .100, .125), smoothstep(.7, .96, b2) * .5);
  col = mix(col, vec3(.190, .180, .215), smoothstep(.72, .98, b3) * .55);
  float up = smoothstep(.72, .93, f.y + (r.w - .4) * .3);
  col = mix(col, mix(mix(vec3(.370, .315, .235), vec3(.285, .275, .245), smoothstep(.3, 3., p.y)), vec3(.165, .215, .105), smoothstep(.42, .6, wide) * smoothstep(1., 4., p.y)) * (.85 + wide * .4), up * .85);
  float run = texture2D(uRock, vec2((p.x - p.z) * .19, p.y * .075)).r;
  col = mix(col, vec3(.30, .19, .115), smoothstep(.62, .82, run) * (1. - up) * .35);
  float drill = abs(fract((p.x * abs(f.z) + p.z * abs(f.x)) * 1.6) - .5);
  col *= 1. - .3 * smoothstep(.07, .02, drill) * (1. - up) * smoothstep(.45, .6, wide + r.w * .3);
  col *= mix(.42, 1.34, smoothstep(.08, .78, r.w)) * vShade;
  diffuseColor.rgb = col;
  gBump = r.xyz * mix(.95, .35, up);`)
      .replace("#include <normal_fragment_maps>", "vec3 sharp = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); normal = normalize(mix(normal, sharp, smoothstep(.93, .8, dot(sharp, normal))));\n normal = normalize(normal + (viewMatrix * vec4(gBump, 0.)).xyz);");
  };
  m.customProgramCacheKey = () => `mine-slate-${sawn}`;
  return m;
};
export const ponds = PONDS;
