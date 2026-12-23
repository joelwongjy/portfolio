import * as T from "three";

import { range, Soup, type V } from "../moat/kit";

const TAU = Math.PI * 2, PLASTIC = 0, METAL = 1, CANDY = 2, GLOW = 3;
const RED = { c: "#7c0510", kind: CANDY, rough: 0.2, vary: 0 }, DARK = { c: "#1c1d1f", kind: PLASTIC, rough: 0.58, vary: 0 }, VINYL = { c: "#17181a", kind: PLASTIC, rough: 0.46, vary: 0 }, TUBE = { c: "#121315", kind: PLASTIC, rough: 0.34, vary: 0 }, CHROME = { c: "#c9ccd0", kind: METAL, rough: 0.16, vary: 0 }, GREY = { c: "#a9adb1", kind: METAL, rough: 0.38, vary: 0 }, RUBBER = { c: "#101011", kind: PLASTIC, rough: 0.9, vary: 0 };
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const round = (a: number, w: number, h: number, e: number): [number, number] => { const [c, s] = [Math.cos(a), Math.sin(a)]; return [Math.sign(c) * Math.abs(c) ** (2 / e) * w, Math.sign(s) * Math.abs(s) ** (2 / e) * h]; };
type Cut = { y: number; w: number; d: number; z?: number };

const stack = (k: Soup, cuts: Cut[], e: number, bend: (p: V, cut: number) => V = (p) => p, sides = 44) =>
  k.sheet(range(sides), cuts.map((_, i) => i), (u, v) => { const c = cuts[v], [x, z] = round(u * TAU, c.w, c.d, e); return bend([x, c.y, z + (c.z ?? 0)], v); }, { ring: true, flip: true });

const along = (k: Soup, cuts: { z: number; x: number; y: number; w: number; h: number }[], e: number, sides = 18) =>
  k.sheet(range(sides), cuts.map((_, i) => i), (u, v) => { const c = cuts[v], [x, y] = round(u * TAU, c.w, c.h, e); return [c.x + x, c.y + y, c.z]; }, { ring: true });

const fender = (k: Soup, side: number, z: number, from: number, to: number, tail: number) => {
  const us = [-1, -0.97, -0.9, -0.75, -0.5, -0.2, 0.1, 0.4, 0.65, 0.82, 0.93, 0.985, 1];
  k.paint(RED).sheet(us, range(26), (u, v) => {
    const a = from + (to - from) * v, crown = 0.166 + 0.012 * Math.cos(u * 1.3) + tail * smooth(0.55, 1, v) * 0.012, lip = 0.03 * smooth(0.82, 1, Math.abs(u)), end = smooth(0, 0.08, v) * (1 - smooth(0.92, 1, v)), r = crown - lip - (1 - end) * 0.004;
    return [side * (0.247 + u * (0.062 - 0.008 * (1 - end))), 0.127 + Math.sin(a) * r, z - Math.cos(a) * r];
  }, { flip: side > 0 });
  k.paint({ ...DARK, c: "#0b0b0c", rough: 0.9 }).sheet([-0.96, 0, 0.96], range(16), (u, v) => { const a = from + (to - from) * v; return [side * (0.247 + u * 0.06), 0.127 + Math.sin(a) * 0.146, z - Math.cos(a) * 0.146]; }, { flip: side < 0 });
};

export const buildShell = () => {
  const k = new Soup();
  for (const s of [-1, 1]) {
    fender(k, s, -0.8, -0.12, Math.PI + 0.32, 1);
    fender(k, s, 0.06, -0.34, Math.PI + 0.05, 0);
    k.paint(RED);
    along(k, [[-0.665, 0.2, 0.0], [-0.66, 0.7, 0.4], [-0.64, 0.95, 0.8], [-0.6, 1, 1], [-0.4, 1, 1], [-0.16, 1, 1], [-0.115, 0.95, 0.8], [-0.1, 0.7, 0.4], [-0.095, 0.2, 0]].map(([z, w, h]) => ({ z, x: s * 0.222, y: 0.118, w: 0.034 * w, h: 0.004 + 0.034 * h })), 3.2);
    k.paint({ c: "#d8690e", kind: GLOW, rough: 0.2, vary: 0 });
    for (const z of [-0.565, -0.2]) k.box(s * 0.2565, 0.116, z, 0.006, 0.024, 0.066, 0.002);
    k.paint(GREY).sheet(range(20), [0, 1, 2], (u, v) => { const [z, y] = round(u * TAU, [0.056, 0.053, 0][v], [0.0135, 0.0115, 0][v], 3); return [s * (0.1885 + [0, 0.0025, 0.0028][v]), 0.292 + y + z * 0.16, 0.005 - z * s * -1]; }, { ring: true, flip: s < 0 });
    k.paint({ c: "#8e0912", kind: CANDY, rough: 0.25, vary: 0 });
    for (const [z, w] of [[-0.028, 0.02], [0.0, 0.011], [0.02, 0.007]]) k.box(s * 0.1915, 0.292 + z * 0.16 * -s * -1, 0.005 - z, 0.0014, 0.008, w);
    k.paint({ c: "#8a0b08", kind: GLOW, rough: 0.16, vary: 0 }).box(s * 0.155, 0.213, 0.2525, 0.05, 0.022, 0.006, 0.002);
    k.paint(TUBE).tube([[s * 0.09, 0.13, 0.2], [s * 0.09, 0.09, 0.26], [s * 0.09, 0.05, 0.29]], 0.009, 8);
    k.put(s * 0.09, 0.034, 0.295, 0, () => { k.paint(RUBBER).turn([[0, -0.011], [0.022, -0.011], [0.026, -0.006], [0.026, 0.006], [0.022, 0.011], [0, 0.011]], [0, 0, 0], 18); }, 0, Math.PI / 2);
    k.paint(TUBE).tube([[s * 0.12, 0.475, 0.1], [s * 0.262, 0.472, 0.11], [s * 0.292, 0.5, 0.112], [s * 0.295, 0.6, 0.11], [s * 0.295, 0.752, 0.085]], 0.0125, 12, 24);
    k.paint({ ...DARK, rough: 0.5 }).put(s * 0.295, 0.745, 0.085, 0, () => k.turn([[0.019, -0.045], [0.021, -0.04], [0.021, 0.01], [0.016, 0.018]], [0, 0, 0], 14));
    k.paint(VINYL);
    along(k, [[-0.215, 0.15, 0.2], [-0.21, 0.6, 0.62], [-0.195, 0.88, 0.88], [-0.165, 1, 1], [-0.05, 1.02, 1], [0.08, 1, 1], [0.115, 0.9, 0.9], [0.13, 0.62, 0.64], [0.135, 0.15, 0.2]].map(([z, w, h]) => ({ z, x: s * 0.295, y: 0.777 - z * 0.03, w: 0.034 * w, h: 0.021 * h })), 2.7, 22);
  }
  k.paint({ ...DARK, c: "#151617" }).box(0, 0.098, -0.38, 0.4, 0.04, 0.62, 0.008);
  k.paint(RUBBER).sheet(range(12, -1, 1), range(112), (u, v) => { const z = -0.655 + v * 0.47, rib = Math.sin(v * TAU * 19), edge = smooth(1, 0.94, Math.abs(u)); return [u * 0.192, 0.124 + (rib > 0 ? 0.0035 : 0) * edge * (Math.abs(u) > 0.045 ? 1 : 0), z]; }, { flip: false, tint: (u, v) => (Math.sin(v * TAU * 19) > 0 && Math.abs(u) < 0.94 ? "#1d1d1e" : "#0c0c0d") });
  k.paint(DARK);
  stack(k, [{ y: 0.085, w: 0.13, d: 0.12, z: -0.8 }, { y: 0.09, w: 0.176, d: 0.176, z: -0.81 }, { y: 0.17, w: 0.18, d: 0.182, z: -0.81 }, { y: 0.225, w: 0.172, d: 0.17, z: -0.803 }, { y: 0.262, w: 0.142, d: 0.142, z: -0.796 }, { y: 0.283, w: 0.105, d: 0.112, z: -0.793 }, { y: 0.297, w: 0.074, d: 0.082, z: -0.795 }, { y: 0.318, w: 0.058, d: 0.06, z: -0.805 }, { y: 0.345, w: 0.052, d: 0.052, z: -0.812 }, { y: 0.35, w: 0, d: 0, z: -0.812 }], 3.4);
  k.paint({ ...DARK, c: "#070708", rough: 0.85 }).sheet(range(28, -1, 1), range(16), (u, v) => { const cell = (Math.floor((u + 1) * 14) + Math.floor(v * 16)) % 2; return [u * 0.062, 0.135 + v * 0.07, -0.9965 - cell * 0.002 + Math.abs(u) ** 4 * 0.004]; }, { flip: true, tint: (u, v) => ((Math.round((u + 1) * 14) + Math.round(v * 16)) % 2 ? "#55585c" : "#050506") });
  k.paint(CHROME).put(0, 0.246, -0.958, 0, () => k.sheet(range(28), [0, 1, 2, 3], (u, v) => { const [x, y] = round(u * TAU, [0.056, 0.054, 0.049, 0.047][v], [0.021, 0.02, 0.0155, 0.014][v], 3); return [x, y, [0.03, -0.012, -0.013, -0.004][v] + (x / 0.056) ** 2 * 0.012]; }, { ring: true, flip: true }), 0.62);
  k.paint({ c: "#d9dce0", kind: GLOW, rough: 0.08, vary: 0 }).put(0, 0.246, -0.958, 0, () => k.sheet(range(28), [0, 1], (u, v) => { const [x, y] = round(u * TAU, v ? 0 : 0.0475, v ? 0 : 0.0145, 3); return [x, y, -0.005 + (x / 0.056) ** 2 * 0.012 - (v ? 0.002 : 0)]; }, { ring: true, flip: true }), 0.62);
  k.paint(TUBE).tube([[-0.17, 0.1, -0.9], [-0.15, 0.092, -0.985], [-0.08, 0.09, -1.012], [0.08, 0.09, -1.012], [0.15, 0.092, -0.985], [0.17, 0.1, -0.9]], 0.0105, 10, 26);
  k.paint(DARK);
  stack(k, [{ y: 0.09, w: 0.15, d: 0.18 }, { y: 0.095, w: 0.18, d: 0.212 }, { y: 0.2, w: 0.187, d: 0.215 }, { y: 0.246, w: 0.187, d: 0.213 }, { y: 0.25, w: 0.184, d: 0.21 }, { y: 0.254, w: 0.187, d: 0.212 }, { y: 0.31, w: 0.184, d: 0.204 }, { y: 0.352, w: 0.175, d: 0.19 }, { y: 0.379, w: 0.155, d: 0.168 }, { y: 0.394, w: 0.125, d: 0.136 }, { y: 0.4, w: 0.08, d: 0.09 }, { y: 0.401, w: 0, d: 0 }].map((c) => ({ ...c, z: 0.012 })), 4.6);
  k.paint({ ...DARK, c: "#131415" }).box(0, 0.15, 0.232, 0.36, 0.09, 0.04, 0.012);
  k.paint({ c: "#050506", kind: PLASTIC, rough: 0.9, vary: 0 }); for (let i = 0; i < 9; i++) k.box(-0.08 + i * 0.02, 0.165, 0.2535, 0.009, 0.032, 0.002);
  k.paint(CHROME).turn([[0.03, 0], [0.03, 0.014], [0.021, 0.018], [0.021, 0.075], [0.034, 0.078], [0.034, 0.088]], [0, 0.398, 0.02], 24);
  k.paint({ ...TUBE, c: "#0e0f10" }).box(0, 0.481, 0.01, 0.25, 0.018, 0.24, 0.004);
  k.paint(TUBE).tube([[0.12, 0.476, -0.1], [0.2, 0.472, -0.14], [0.232, 0.466, -0.16]], 0.006, 8);

  const pad = (x: number, z: number) => 0.584 + 0.02 * smooth(0.45, 1, Math.abs(x) / 0.235) - 0.03 * smooth(-0.12, -0.245, z) - 0.01 * Math.exp(-((x / 0.14) ** 2) - ((z - 0.03) / 0.13) ** 2) + 0.018 * smooth(0.1, 0.2, z);
  const seams = [1, 0.985, 0.955, 0.93, 0.915, 0.9, 0.82, 0.8, 0.785, 0.77, 0.6, 0.4, 0.2, 0];
  k.paint(VINYL).sheet(range(52), [-4, -3, -2, -1, ...seams.map((_, i) => i)], (u, v) => {
    const e = 3.1;
    if (v < 0) { const [w, y] = [[0.16, 0.49], [0.215, 0.492], [0.236, 0.507], [0.242, 0.535]][v + 4], [x, z] = round(u * TAU, w, w * 0.94, e); return [x, y, z - 0.028]; }
    const s = seams[v], [x, z] = round(u * TAU, 0.242 * s, 0.228 * s, e), dip = s === 0.785 ? 0.0045 : s === 0.915 ? 0.004 : 0;
    return [x, pad(x, z) - (s >= 0.955 ? [0.02, 0.012, 0.004][v] : 0) - dip, z - 0.028];
  }, { ring: true, flip: true, tint: undefined });

  const rows = [0, 0.006, 0.02, 0.05, 0.1, 0.16, 0.2, 0.206, 0.212, 0.26, 0.32, 0.38, 0.42, 0.446, 0.458, 0.463];
  const back = (u: number, v: number): V => {
    const h = rows[v], end = Math.min(1, Math.min(h / 0.03, (0.463 - h) / 0.03)), puff = Math.sqrt(Math.max(0, 1 - (1 - end) ** 2)), seam = v === 7 ? 0.004 : 0, half = (0.205 + 0.018 * Math.sin((h / 0.463) * 2.2) - 0.045 * smooth(0.27, 0.463, h) ** 1.5) * (0.9 + 0.1 * puff), [x, d] = round(u * TAU, half, 0.004 + (0.032 - seam) * puff, 3.4), bow = (x / 0.22) ** 2;
    return [x, 0.612 + h * 0.985, 0.158 + h * 0.2 + d - bow * 0.05 - (d < 0 ? 0.014 * Math.exp(-(((h - 0.14) / 0.09) ** 2)) * (1 - bow) : 0)];
  };
  k.sheet(range(48), rows.map((_, i) => i), back, { ring: true, flip: true });
  k.paint(TUBE); for (const s of [-1, 1]) k.tube([[s * 0.1, 0.482, 0.1], [s * 0.1, 0.49, 0.2], [s * 0.1, 0.56, 0.222], [s * 0.1, 0.72, 0.232]], 0.011, 10, 18);
  k.paint({ ...DARK, rough: 0.5 }).box(0, 0.7, 0.225, 0.26, 0.11, 0.016, 0.005);
  k.paint(GREY).sheet(range(24), [0, 1, 2], (u, v) => { const [x, y] = round(u * TAU, [0.05, 0.047, 0][v], [0.015, 0.0128, 0][v], 2.6); return [x, 0.99 + y, 0.2725 + y * 0.2 - (x / 0.22) ** 2 * 0.05 + [0, 0.002, 0.0022][v]]; }, { ring: true, flip: false });
  k.paint({ c: "#8e0912", kind: CANDY, rough: 0.25, vary: 0 }); for (let i = 0; i < 3; i++) k.box(-0.016 + i * 0.016, 0.99, 0.2752, 0.007, 0.012 - Math.abs(i - 1) * 0.003, 0.0014);

  const w = new Soup(), tyre: [number, number][] = [[0.083, 0.028], [0.088, 0.034], [0.1, 0.0385], [0.112, 0.0375], [0.12, 0.032], [0.1245, 0.024], [0.1268, 0.012], [0.1273, 0.003], [0.1255, 0.0015], [0.1255, -0.0015], [0.1273, -0.003], [0.1268, -0.012], [0.1245, -0.024], [0.12, -0.032], [0.112, -0.0375], [0.1, -0.0385], [0.088, -0.034], [0.083, -0.028]];
  w.paint({ ...RUBBER, c: "#151515" }).sheet(range(108), tyre.map((_, i) => i), (u, v) => { const [r0, x] = tyre[v], tread = Math.abs(x) > 0.008 && Math.abs(x) < 0.0355, cut = tread && (Math.floor(u * 108) + (x > 0 ? 1 : 0) * 2) % 4 === 0 ? 0.0035 : 0, a = u * TAU + Math.abs(x) * 2.2; return [x, Math.cos(a) * (r0 - cut), Math.sin(a) * (r0 - cut)]; }, { ring: true });
  const rings = [0, 0.012, 0.0185, 0.02, 0.028, 0.034, 0.05, 0.066, 0.072, 0.076, 0.0785, 0.083, 0.0865];
  for (const s of [-1, 1]) {
    const gap = (u: number, r: number) => { const a = ((u * 5) % 1) * 2 - 1, wide = 0.2 + 0.2 * smooth(0.034, 0.07, r); return smooth(wide + 0.1, wide, Math.abs(a)) * smooth(0.033, 0.04, r) * (1 - smooth(0.0705, 0.0755, r)); };
    w.paint({ c: "#a4a8ac", kind: PLASTIC, rough: 0.4, vary: 0 }).sheet(range(100), rings.map((_, i) => i), (u, v) => { const r = rings[v], g = gap(u, r), x = 0.027 + 0.006 * (1 - smooth(0.0, 0.05, r)) + (r > 0.077 ? 0.004 : 0) - (r > 0.084 ? 0.006 : 0) - (r > 0.0186 && r < 0.03 ? 0.002 : 0) - g * 0.021; return [s * x, Math.cos(u * TAU) * r, Math.sin(u * TAU) * r]; }, { ring: true, flip: s > 0, tint: (u, v) => (gap(u, rings[v]) > 0.6 ? "#17181a" : v < 3 ? "#84888c" : "#a4a8ac") });
  }
  return { shell: k.geometry(), wheel: w.geometry() };
};

export const lacquer = () => {
  const m = new T.MeshPhysicalMaterial({ vertexColors: true, roughness: 1, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.08, side: T.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aKind; varying vec4 vKind; varying vec3 vSpot;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKind = aKind; vSpot = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
varying vec4 vKind; varying vec3 vSpot; float gKind; float gDust;
float speck(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec4 a = vec4(0., 57., 113., 170.) + dot(i, vec3(1., 57., 113.)); vec4 b = fract(sin(a) * 43758.5), c = fract(sin(a + 1.) * 43758.5); vec4 m = mix(b, c, f.x); return mix(mix(m.x, m.y, f.y), mix(m.z, m.w, f.y), f.z); }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
gKind = floor(vKind.z * 5.1 + .5);
gDust = smoothstep(.3, .05, vSpot.y) * (.35 + .65 * speck(vSpot * 38.)) * .3 + .05 * speck(vSpot * 90.);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.19, .165, .135), gDust * (gKind == 0. ? .45 : .22)) * mix(.55, 1., vKind.y);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp(vKind.w + gDust * .5 + (gKind == 0. ? .1 * (speck(vSpot * 520.) - .5) : 0.), .05, 1.);")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = gKind == 1. ? .92 : gKind == 2. ? .45 : 0.;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif (gKind == 3.) totalEmissiveRadiance += diffuseColor.rgb * .35;")
      .replace("#include <clearcoat_pars_fragment>", "#include <clearcoat_pars_fragment>")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nmaterial.clearcoat *= gKind == 2. || gKind == 3. ? 1. - gDust : 0.;");
  };
  m.customProgramCacheKey = () => "scooter-shell";
  return m;
};
