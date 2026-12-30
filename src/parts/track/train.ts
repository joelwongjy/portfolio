import * as T from "three";

import type { P } from "../../core/plan";
import type { Ctx } from "../../core/types";
import { buildMotion } from "./motion";
import { BEAM } from "./plan";

export const K = 0.84;
const  END = 12.9, SNUB = 0.9, MID = 8.7, JOINT = 1;
const LONG = END * 2 + MID * 3 + JOINT * 4;
const starts = [0, END + JOINT, END + MID + JOINT * 2, END + MID * 2 + JOINT * 3, END + MID * 3 + JOINT * 4], lengths = [END, MID, MID, MID, END], centres = starts.map((s, i) => (s + lengths[i] / 2) * K);

const SLIDE = 0.95, DOOR_LOW = 0.19, DOOR_TOP = 2.12;
const DOORS = lengths.map((l, i) => { const mid = i === 0 ? 8.9 : i === 4 ? END - 8.9 : l / 2; return [-1, 1].map((e) => { const [p, q] = [mid + e * 1.2, mid + e * 2.15].sort((a, b) => a - b); return { from: starts[i] + p, to: starts[i] + q, mid: starts[i] + mid }; }); }).map((pair, i) => pair.map((d) => ({ ...d, from: d.from - starts[i] - lengths[i] / 2 + 0, to: d.to - starts[i] - lengths[i] / 2, at: starts[i] + lengths[i] / 2, toward: Math.sign(d.mid - (d.from + d.to) / 2) })));

const FULL: P[] = [[0, 2.36], [0.35, 2.35], [0.68, 2.29], [0.93, 2.18], [1.1, 2.03], [1.19, 1.86], [1.27, 1.62], [1.34, 1.36], [1.385, 1.16], [1.4, 1.08], [1.455, 1.06], [1.475, 0.98], [1.455, 0.905], [1.4, 0.885], [1.395, 0.7], [1.375, 0.46], [1.34, 0.22], [1.332, 0.17], [1.292, 0.14], [1.262, -0.1], [1.235, -0.28], [1.19, -0.6], [1.15, -0.92], [1.12, -1.06], [1.06, -1.09], [0.98, -1.06], [0.93, -0.6], [0.9, 0], [0.85, 0.13], [0, 0.13]];
const step = T.MathUtils.smoothstep, mix = T.MathUtils.lerp;
// a loaf-fronted car: the face is nearly upright and turns the corner quickly
export const section = (u: number): P[] => {
  const bulge = (a: number, p: number, q: number) => (u >= a ? 1 : (1 - (1 - u / a) ** p) ** q);
  const wide = bulge(1.7, 2.2, 0.36), high = bulge(1.9, 2.3, 0.36), deep = 0.82 * (0.6 + 0.4 * bulge(0.5, 2, 0.4)), round = 0.75 * (1 - step(u, 0.3, 2.4)), leg = step(u, 1.7, 2.9), drop = mix(0.42, 1, step(u, 1.9, 3.3));
  return FULL.map(([x, y], i) => {
    if (i < 10) { const f = (y - 1.08) / 1.28, e = 1.4 * Math.sqrt(Math.max(0, 1 - f * f)) ** 0.9; return [mix(x, e, round) * wide, 1.08 + f * 1.28 * high]; }
    if (i < 14) return [x - 1.4 + 1.4 * wide - (u < 0.3 ? (x - 1.4) * (1 - u / 0.3) : 0), y + (u < 0.4 ? (1 - y) * 0.35 * (1 - u / 0.4) : 0)];
    const a = ((i - 13) / 16) * (Math.PI / 2), bx = 1.4 * wide * Math.cos(a) ** 0.42, by = 0.885 - deep * Math.sin(a) ** 0.72;
    return [mix(bx, x * wide, leg), mix(by, 0.885 - (0.885 - y) * drop, leg)];
  });
};

const FULL_AT = FULL.map((_, i) => (i > 24 ? 1 : 0));
const build = (coarse: boolean) => {
  const p: number[] = [], kind: number[] = [], si: number[] = [], sw: number[] = [], idx: number[] = [];
  const pick = coarse ? [0, 2, 4, 6, 9, 11, 13, 16, 20, 24, 27, 29] : FULL.map((_, i) => i);
  const loop = (pts: P[]) => { const half = pick.map((i) => pts[i]); return [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y] as P), half[0]]; };
  const skin = (car: number, w: number) => { si.push(car, Math.min(4, car + 1), 0, 0); sw.push(1 - w, w, 0, 0); };
  const weld: number[] = [];
  const tube = (rings: { z: number; pts: P[]; car: number; w: number }[], k: number) => {
    const base = p.length / 3, n = rings[0].pts.length;
    for (const r of rings) r.pts.forEach(([x, y], i) => { weld.push(i === n - 1 ? p.length / 3 - n + 1 : p.length / 3); p.push(x, y, r.z); const j = i < pick.length ? i : 2 * pick.length - 2 - i; kind.push(k, k ? 0 : FULL_AT[pick[Math.max(0, j)]]); skin(r.car, r.w); });
    for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < n - 1; i++) { const a = base + j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(a, c, b, b, c, d); }
  };
  const nose = coarse ? [0, 0.12, 0.45, 1.1, 2, 2.8, 3.6, 4.4, 5.2, END] : [0, 0.015, 0.05, 0.11, 0.2, 0.32, 0.48, 0.68, 0.92, 1.22, 1.56, 1.94, 2.3, 2.6, 2.85, 3.1, 3.35, 3.6, 3.85, 4.1, 4.35, 4.65, 5, 5.6, END];
  tube(nose.map((u) => ({ z: u < END ? u * SNUB : u, pts: loop(section(u)), car: 0, w: 0 })), 0);
  for (let c = 1; c < 4; c++) tube([starts[c], starts[c] + MID].map((z) => ({ z, pts: loop(FULL), car: c, w: 0 })), 0);
  tube([...nose].reverse().map((u) => ({ z: LONG - (u < END ? u * SNUB : u), pts: loop(section(u)), car: 4, w: 0 })), 0);
  for (let c = 0; c < 4; c++) {
    const a = starts[c] + lengths[c] - 0.06, folds = coarse ? 1 : 9, n = folds * 2;
    tube(Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = i === 0 || i === n ? 0.995 : i % 2 ? 0.985 : 0.93; return { z: a + t * (JOINT + 0.12), pts: loop(FULL.map(([x, y]) => [x * s, (y - 0.6) * (i % 2 ? 0.995 : 0.965) + 0.6] as P)), car: c, w: t }; }), 1);
  }
  const box = (car: number, x: number, y: number, z: number, w: number, h: number, d: number, k: number) => {
    for (const [o, s, t] of [[[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]]]) {
      const b = p.length / 3;
      for (const [e, f] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { weld.push(p.length / 3); p.push(x + ((o[0] + s[0] * e + t[0] * f) * w) / 2, y + ((o[1] + s[1] * e + t[1] * f) * h) / 2, z + ((o[2] + s[2] * e + t[2] * f) * d) / 2); kind.push(k, 0); skin(car, 0); }
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
  };
  if (!coarse) for (let c = 0; c < 5; c++) {
    const [a, b] = [c === 0 ? 4.9 : starts[c] + 0.35, c === 4 ? LONG - 4.9 : starts[c] + lengths[c] - 0.35], m = (a + b) / 2;
    for (const side of [-1, 1]) { box(c, side * 0.62, 2.41, m, 0.045, 0.04, b - a, 2); for (let z = a + 0.1; z < b; z += 1.05) box(c, side * 0.62, 2.35, z, 0.045, 0.1, 0.1, 2); }
    for (const z of [a + 0.7, b - 0.7]) box(c, 0, 2.4, z, 0.78, 0.1, 0.9, 2);
    for (const side of [-1, 1]) for (const z of [c === 0 ? 6.4 : a + 1.2, c === 4 ? LONG - 6.4 : b - 1.2]) box(c, side * 0.63, -0.5, z, 0.5, 0.62, 1.5, 3);
  }
  if (!coarse) {
    const cutAt = (y: number): P => { const i = FULL.findIndex((q, j) => j > 0 && q[1] <= y), [a, b] = [FULL[i - 1], FULL[i]], t = (a[1] - y) / (a[1] - b[1]); return [a[0] + (b[0] - a[0]) * t, y]; };
    const line = [cutAt(DOOR_TOP), ...FULL.filter(([, y]) => y < DOOR_TOP && y > DOOR_LOW), cutAt(DOOR_LOW)];
    DOORS.forEach((pair, car) => pair.forEach(({ from, to, at, toward }) => {
      const strip = (rows: { x: number; y: number; z: number }[][]) => {
        const base = p.length / 3, w = rows[0].length;
        for (const row of rows) for (const q of row) { weld.push(p.length / 3); p.push(q.x, q.y, q.z); kind.push(4, toward); skin(car, 0); }
        for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < w - 1; i++) { const a = base + j * w + i, b = a + 1, c = a + w, d = c + 1; idx.push(a, b, c, b, d, c); }
      };
      const [z0, z1] = [at + from + 0.012, at + to - 0.012], side = (dx: number, z: number) => line.map(([x, y]) => ({ x: -(x + dx), y, z }));
      strip([side(0.006, z0), side(0.006, z1)]);
      strip([side(-0.05, z1), side(-0.05, z0)]);
      strip([side(-0.05, z0), side(0.006, z0)]);
      strip([side(0.006, z1), side(-0.05, z1)]);
    }));
  }
  const g = new T.BufferGeometry(), n = new Float32Array(p.length), va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3();
  for (let i = 0; i < idx.length; i += 3) {
    va.fromArray(p, idx[i] * 3); vb.fromArray(p, idx[i + 1] * 3).sub(va); vc.fromArray(p, idx[i + 2] * 3).sub(va); vb.cross(vc);
    for (let j = 0; j < 3; j++) { const o = weld[idx[i + j]] * 3; n[o] += vb.x; n[o + 1] += vb.y; n[o + 2] += vb.z; }
  }
  const q = new Int8Array(p.length);
  for (let i = 0; i < weld.length; i++) { va.fromArray(n, weld[i] * 3).normalize(); q.set([va.x * 127, va.y * 127, va.z * 127], i * 3); }
  g.setAttribute("position", new T.Float32BufferAttribute(p.map((v) => v * K), 3));
  g.setAttribute("normal", new T.Int8BufferAttribute(q, 3, true));
  g.setAttribute("uv", new T.Float32BufferAttribute(kind, 2));
  g.setAttribute("skinIndex", new T.Uint8BufferAttribute(si, 4));
  g.setAttribute("skinWeight", new T.Float32BufferAttribute(sw, 4));
  g.setIndex(idx);
  return g;
};

const f = (n: number) => n.toFixed(3);
const uniforms = { uDoors: { value: 0 }, uShown: { value: [0, 0, 0, 0, 0] } };
const SHIFT = /* glsl */ `if (uv.x > 3.5) { float out1 = smoothstep(0.0, 0.12, uDoors) * ${f(K)}; transformed.x -= 0.05 * out1; transformed.z += uv.y * ${f(SLIDE * K)} * smoothstep(0.06, 1.0, uDoors); }`;
const PLACES = /* glsl */ `
        uniform float uDoors, uShown[5]; varying float vCar;
        float shown() { int i = int(vCar + 0.5); return i == 0 ? uShown[0] : i == 1 ? uShown[1] : i == 2 ? uShown[2] : i == 3 ? uShown[3] : uShown[4]; }
        float doorway(vec3 p, float q) { return p.x < 0.0 ? min(0.475 - abs(q - 1.675), min(p.y - ${f(DOOR_LOW)}, ${f(DOOR_TOP)} - p.y)) : -1.0; }`;
const paint = () => {
  const m = new T.MeshStandardMaterial({ color: "#ffffff", roughness: 0.25, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vAt, vLook; varying vec2 vPart; varying float vCar; uniform float uDoors;")
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${SHIFT}`)
      .replace("#include <project_vertex>", "#include <project_vertex>\nvAt = position / 0.84; vPart = uv.x > 3.5 ? vec2(0.0, 4.0) : uv; vCar = skinIndex.x; vLook = transpose(mat3(skinMatrix)) * (cameraPosition - (modelMatrix * vec4(transformed, 1.0)).xyz);");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", /* glsl */ `#include <common>
        varying vec3 vAt, vLook; varying vec2 vPart;
${PLACES}
        float chance(float p) { return fract(sin(p * 91.345) * 47453.5453); }
        float cut(float d) { return clamp(d / max(fwidth(d), 1e-5) + 0.5, 0.0, 1.0); }
        float past(float d, float w) { return clamp(d / max(w, 1e-5) + 0.5, 0.0, 1.0); }
        float along(float z) { float s = min(z, ${f(LONG)} - z); if (s < ${f(END)}) return -s - 1.0; float m = mod(z - ${f(END + JOINT)}, ${f(MID + JOINT)}); return m; }
        vec3 cabin(vec3 p, vec3 d) {
          float side = p.x < 0.0 ? -1.0 : 1.0;
          vec3 c = vec3(0.012, 0.011, 0.016);
          float t = (-side * 1.3 - p.x) / (abs(d.x) < 1e-3 ? -side * 1e-3 : d.x);
          vec3 h = p + d * t;
          if (t > 0.0) {
            float lit = smoothstep(1.1, 1.18, h.y) * smoothstep(2.06, 1.98, h.y) * smoothstep(0.05, 0.09, abs(fract(h.z / 1.05) - 0.5) * 1.05 + 0.02);
            c = mix(c, mix(vec3(0.07, 0.09, 0.08), vec3(0.34, 0.42, 0.56), smoothstep(-0.08, 0.3, d.y)), lit * 0.5);
          } else if (d.y > 0.1) c *= 2.0;
          for (int k = 0; k < 2; k++) {
            float x = k == 0 ? -side * 0.5 : side * 0.62;
            float u = (x - p.x) / d.x; if (u < 0.0 || u * abs(d.x) > 2.6) continue;
            vec3 q = p + d * u; float cell = floor(q.z / 0.72), r = chance(cell + float(k) * 37.0 + side * 3.0);
            if (r < 0.38) continue;
            vec2 e = vec2((fract(q.z / 0.72) - 0.5) * 0.72 + (r - 0.7) * 0.2, q.y - 1.54 - r * 0.1);
            float body = max(smoothstep(0.012, -0.012, length(e * vec2(1.12, 0.92)) - 0.122), smoothstep(0.015, -0.015, length((e + vec2(0.0, 0.42)) * vec2(1.0, 0.72)) - 0.262));
            c = mix(c, mix(vec3(0.008), vec3(chance(cell * 3.1), chance(cell * 5.3), chance(cell * 7.7)) * 0.018, step(e.y, -0.12)), body);
          }
          return c;
        }`)
      .replace("#include <color_fragment>", /* glsl */ `
        vec3 teal = vec3(0.010, 0.150, 0.158), ivory = vec3(0.640, 0.585, 0.455), seal = vec3(0.010, 0.022, 0.024);
        float y = vAt.y, S = min(vAt.z, ${f(LONG)} - vAt.z), m = along(vAt.z), nose = step(m, -0.5), rough1 = 0.2, pane = 0.0, N = S / 0.9;
        float wy = max(fwidth(y), 1e-5), wz = max(fwidth(S), 1e-5);
        float rear = nose > 0.5 ? ${f(END)} - S : min(m, ${f(MID)} - m);
        float t1 = clamp((y - 1.15) / 0.88, 0.0, 1.0);
        float lean = nose > 0.5 ? mix(1.0, 0.5, t1) : mix(1.2, 0.5, t1), inX = rear - lean;
        if (nose > 0.5) inX = min(inX, S - mix(5.95, 5.2, t1));
        float inY = min(y - 1.15, 2.035 - y);
        vec2 corner = max(vec2(0.11) - vec2(inX, inY), 0.0);
        float win = 0.11 - length(corner);
        if (inX < 0.0 || inY < 0.0) win = min(inX, inY);
        float q = abs(nose > 0.5 ? S - 8.9 : m - 4.35), post = min(q, min(abs(q - 1.2), abs(q - 2.15)));
        float back = 3.72 - 1.0 * pow(clamp((y - 1.1) / 1.2, 0.0, 1.0), 1.5), hoodW = max(wy, wz);
        // openings of the room within, which its own glazing fills; only looked through from inside
        float open1 = max(past(win - 0.055, hoodW) * past(post - 0.04, wz), past(min((back - N) * 0.9, y - 1.165), hoodW) * nose);
        // seen from outside: one round-cornered window to a bay, a split windscreen and a quarter light
        vec2 bay = abs(vec2(q < 1.2 ? q - 0.6 : q < 2.15 ? q - 1.675 : q - 2.7, y - 1.6)) - vec2(q < 1.2 ? 0.47 : q < 2.15 ? 0.3 : 0.38, 0.37) + 0.17;
        float glass1 = 0.17 - length(max(bay, 0.0)) - min(max(bay.x, bay.y), 0.0);
        if (nose > 0.5 && S < 5.0) glass1 = -1.0;
        vec2 side1 = abs(vec2((N - 2.1) * 0.9, y - 1.62)) - vec2(0.66, 0.35) + 0.17;
        float quarter = 0.17 - length(max(side1, 0.0)) - min(max(side1.x, side1.y), 0.0);
        float screen1 = min(min(y - 1.27, 2.02 - 0.10 * vAt.x * vAt.x - y), min((1.12 - N) * 0.9, abs(vAt.x) - 0.035));
        float front1 = max(quarter, screen1);
        glass1 = mix(glass1, front1, nose * step(S, 5.0));
        vec3 c = mix(ivory, teal, past(y - 2.1 + 0.05 * smoothstep(3.0, 0.5, N) * nose, hoodW));
        c *= 1.0 - 0.55 * past(0.007 - abs(y - 2.1), wy) * step(3.0, nose > 0.5 ? N : 9.0);
        c = mix(c, seal, past(glass1 + 0.035, hoodW));
        pane = past(glass1, hoodW);
        float cap = 1.0;
        if (y < 1.075) {
          vec3 low = mix(teal, teal * 0.55, past(-0.42 - y, wy));
          low = mix(low, ivory, past(0.022 - abs(y - 0.70), wy) + past(0.011 - abs(y - 0.63), wy));
          float seam = min(abs(q - 1.2), abs(q - 2.15)), wide1 = q < 1.6 ? 0.016 : 0.007;
          low *= 1.0 - 0.6 * past(wide1 - seam, wz) * step(4.9, nose > 0.5 ? N : 9.0);
          low *= 1.0 - 0.4 * past(0.006 - abs(y - 0.155), wy) * step(5.6, nose > 0.5 ? N : 9.0);
          float eye1 = length(vec2(abs(vAt.x) - 0.60, y - 0.66)), lamp1 = step(S, 1.3) * nose;
          low = mix(low, ivory, past(0.165 - eye1, wy) * lamp1); low = mix(low, seal, past(0.135 - eye1, wy) * lamp1); low = mix(low, vec3(0.62, 0.60, 0.50) * (0.7 + 0.3 * sin(vAt.x * 190.0)), past(0.112 - eye1, wy) * lamp1);
          float grille = min(0.32 - abs(vAt.x), 0.10 - abs(y - 0.55)); low = mix(low, seal, past(grille, wy) * step(0.42, fract(y * 15.0)) * lamp1);
          c = mix(low, vec3(0.045, 0.040, 0.030), past(y - 0.893, wy)); c = mix(c, vec3(0.30, 0.20, 0.085), past(0.022 - abs(y - 0.985), wy));
          pane = 0.0; rough1 = 0.24;
          if (vPart.y > 0.5 && vPart.y < 2.0) { c = N > 2.2 ? vec3(0.02) : teal; rough1 = N > 2.2 ? 0.9 : 0.24; }
        }
        float door = abs((nose > 0.5 ? S : -9.0) - 4.55);
        c *= 1.0 - 0.8 * past(0.014 - door, wz) * step(-0.95, y);
        if (vPart.x > 0.5) { c = vPart.x < 1.5 ? vec3(0.013) : vPart.x < 2.5 ? teal * 0.8 : vec3(0.02); rough1 = vPart.x < 1.5 ? 0.62 : vPart.x < 2.5 ? 0.4 : 0.85; pane = 0.0; }
        bool leaf = vPart.y > 3.0;
        float way1 = leaf ? -1.0 : doorway(vAt, q);
        if (leaf && uDoors < 0.002) discard;
        if (vPart.x < 0.5 && way1 > 0.0 && uDoors >= 0.002) { if (shown() > 0.5) discard; pane = 1.0; }
        if (shown() > 0.5 && !gl_FrontFacing && max(open1 * step(1.075, y), way1 > 0.0 && uDoors >= 0.002 ? 1.0 : 0.0) > 0.5) discard; // open from inside only: outside the glass stays painted, the cabin's lining is a different shape
        if (leaf) { float rim = min(0.475 - abs(q - 1.675), min(y - ${f(DOOR_LOW)}, ${f(DOOR_TOP)} - y)); c *= 1.0 - 0.7 * past(0.026 - rim, wz); }
        if (!gl_FrontFacing) { c = vec3(0.01); rough1 = 0.9; pane = 0.0; }
        vec3 inside1 = vec3(0.0);
        if (pane > 0.0) inside1 = cabin(vAt, -normalize(vLook)) * vec3(0.72, 0.66, 0.92) * cap;
        diffuseColor.rgb = mix(c, vec3(0.002, 0.002, 0.004), pane);
        rough1 = mix(rough1, 0.05, pane);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = rough1;")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += inside1 * pane;")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.specularColor = mix(material.specularColor, vec3(0.05, 0.055, 0.07), pane);");
  };
  m.customProgramCacheKey = () => "track-train-teal";
  return m;
};

const shadowOnly = () => {
  const m = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vAt; varying float vCar, vLeaf; uniform float uDoors;").replace("#include <begin_vertex>", `#include <begin_vertex>\nvAt = position / ${f(K)}; vCar = skinIndex.x; vLeaf = uv.x;\n${SHIFT}`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\nvarying vec3 vAt; varying float vLeaf;\n${PLACES}`).replace("#include <clipping_planes_fragment>", /* glsl */ `
      if (vLeaf > 0.5 && vLeaf < 3.5) {} else {
        float S = min(vAt.z, ${f(LONG)} - vAt.z), m = mod(vAt.z - ${f(END + JOINT)}, ${f(MID + JOINT)}), q = abs(S < ${f(END)} ? S - 8.9 : m - 4.35); bool leaf = vLeaf > 3.5;
        if (leaf && uDoors < 0.002) discard;
        if (!leaf && uDoors >= 0.002 && doorway(vAt, q) > 0.0) discard;
        if (shown() > 0.5 && vAt.y > 1.17 && ((q < 3.1 && vAt.y < 2.02) || (S < 3.1 && S > 0.1))) discard;
      }`);
  };
  m.customProgramCacheKey = () => "track-train-shadow";
  return m;
};
export const buildTrain = (ctx: Ctx) => {
  const material = paint(), shade = shadowOnly(), bones = centres.map(() => new T.Bone()), rig = new T.Group();
  rig.name = "rig";
  rig.add(...bones);
  const skeleton = new T.Skeleton(bones, centres.map((c) => new T.Matrix4().makeTranslation(0, 0, -c)));
  const sphere = new T.Sphere(new T.Vector3(), LONG * K / 2 + 2);
  const [near, far] = [false, true].map((coarse) => {
    const mesh = new T.SkinnedMesh(build(coarse), material);
    if (!coarse) mesh.customDepthMaterial = shade;
    mesh.bind(skeleton, new T.Matrix4());
    mesh.name = "train"; mesh.castShadow = !coarse; mesh.receiveShadow = true; mesh.userData.moves = true;
    mesh.boundingSphere = sphere;
    return mesh;
  });
  const now = { x: 0, y: 0, z: 0, speed: 0, heading: 0, s: 0, length: LONG * K };
  const a = new T.Vector3(), b = new T.Vector3(), axis = new T.Vector3(), up = new T.Vector3(0, 1, 0), side = new T.Vector3(), basis = new T.Matrix4();
  const place = (head: number) => {
    centres.forEach((c, i) => {
      const reach = lengths[i] * K / 2 - 1.5;
      a.fromArray(BEAM.at(head - c + reach)); b.fromArray(BEAM.at(head - c - reach));
      axis.subVectors(b, a).normalize(); side.crossVectors(up, axis).normalize();
      basis.makeBasis(side, new T.Vector3().crossVectors(axis, side), axis);
      bones[i].position.addVectors(a, b).multiplyScalar(0.5); bones[i].quaternion.setFromRotationMatrix(basis);
    });
    rig.updateMatrixWorld(true);
    const m = bones[2].position;
    sphere.center.copy(m);
    Object.assign(now, { x: m.x, y: m.y, z: m.z, s: head, heading: Math.atan2(axis.x, axis.z) });
  };
  const motion = buildMotion(ctx.calm);
  const leaves = centres.map((c, i) => DOORS[i].map(({ toward }) => { const o = new T.Object3D(); o.userData.toward = toward; bones[i].add(o); return o; }));
  const sync = () => {
    place(motion.now.s);
    const d = motion.now.doors, out = T.MathUtils.smoothstep(d, 0, 0.12);
    uniforms.uDoors.value = d;
    for (const pair of leaves) for (const o of pair) o.position.set(-0.05 * out * K, 0, o.userData.toward * SLIDE * K * T.MathUtils.smoothstep(d, 0.06, 1));
    now.speed = motion.now.speed;
  };
  sync();
  return {
    near, far, rig, now, motion, bones, leaves,
    seek: (s: number) => { motion.jump(s); sync(); },
    show: (car: number, on: boolean) => { uniforms.uShown.value[car] = on ? 1 : 0; },
    update(dt: number) { motion.step(Math.min(dt, 0.1)); sync(); },
  };
};
