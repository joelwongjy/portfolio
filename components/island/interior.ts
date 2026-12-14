import * as T from "three";

import { cabFittings, ceiling, finishes, gangway } from "./fittings";
import { Batch, ink, ivory, metal, Palette, texture } from "./shapes";
import { doorway, span } from "./walk";

const half = Math.PI / 2;
export function cabinMaterials() {
  return {
    windshield: new T.MeshPhongMaterial({
      color: "#073a48",
      opacity: 0.66,
      transparent: true,
      depthWrite: false,
      shininess: 54,
    }),
    glass: new T.MeshPhongMaterial({
      color: "#8ee1d8",
      opacity: 0.21,
      transparent: true,
      depthWrite: false,
      shininess: 28,
    }),
    light: new T.MeshBasicMaterial({ color: "#fffbe0" }),
    // Shared soft spill for the fluorescent strips, with no per-fixture lights.
    spill: new T.MeshBasicMaterial({
      map: texture(64, 64, (ctx) => {
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, "#ffedc467");
        g.addColorStop(0.6, "#ffe2ad25");
        g.addColorStop(1, "#ffe2ad00");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
      }),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
    white: new T.MeshLambertMaterial({ color: "#fcf4de", emissive: "#695e54" }),
    ...finishes(),
  };
}
export function inside(b: Batch, k: Palette, unit: number, m: ReturnType<typeof cabinMaterials>) {
  ceiling(b, unit, m);
  const panels: { s: number; t: number; z: number; g: T.Group }[] = [];
  const width = doorway - 0.749;
  b.box(m.floor, 0, 0.24, 0, 2.54, 0.031, 12.72);
  b.box(m.white, 0, 2.512, 0, 2.589, 0.084, 12.643);
  for (const s of [-1, 1]) {
    b.box(m.light, s * 0.588, 2.438, 0, 0.154, 0.054, 12.369);
    b.box(metal, s * 0.769, 2.439, 0, 0.049, 0.054, 12.37);
    b.box(m.white, s * 1.245, 0.548, 0, 0.148, 0.654, 2 * width);
    b.box(m.white, s * 1.238, 2.279, 0, 0.174, 0.437, 2 * width);
    b.box("#ed3726", s * 1.325, 0.675, 0, 0.025, 0.281, 2 * width);
    b.box(metal, s * 1.174, 0.928, 0, 0.119, 0.083, 2 * width);
    b.box(metal, s * 1.174, 2.012, 0, 0.119, 0.077, 2 * width);
    for (let j = -2; j <= 2; j++) {
      b.box(m.white, s * 1.217, 1.448, (j * width) / 2, 0.172, 1.271, 0.071);
      b.box(metal, s * 1.136, 1.458, (j * width) / 2, 0.022, 1.16, 0.041);
    }
    for (const y of [0.926, 2.02]) {
      b.box("#465657", s * 1.321, y, 0, 0.037, 0.054, width * 2);
      b.box(metal, s * 1.339, y + 0.029, 0, 0.014, 0.013, width * 2);
    }
    for (let j = -2; j <= 2; j++) b.box("#465657", s * 1.317, 1.469, (j * width) / 2, 0.036, 1.111, 0.035);
    b.box(m.glass, s * 1.245, 1.471, 0, 0.038, 1.207, 2 * width);
    b.beam(k.chrome, [s * 0.497, 2.25, -4.671], [s * 0.497, 2.25, 4.671], 0.037);
    b.beam(k.chrome, [s * 1.038, 2.069, -3.578], [s * 1.038, 2.069, 3.578], 0.029);
    // Transverse double seats, with an aisle grab handle on each back.
    for (let j = 0; j < 6; j++) {
      const z = (j - 2.5) * 1.118;
      const tint = j === 0 && s === 1 ? "#ee9928" : m.fabric;
      const facing = j % 2 ? 1 : -1;
      b.shadow(s * 0.749, 0.257, z, 1.282, 1.18);
      for (const a of [-1, 1]) {
        b.box(metal, s * 0.749 + a * 0.317, 0.427, z, 0.058, 0.341, 0.247);
        b.box(ink, s * 0.749 + a * 0.317, 0.276, z, 0.077, 0.039, 0.268);
      }
      b.box("#596f73", s * 0.749, 0.517, z, 0.729, 0.091, 0.473);
      for (let n = -7; n <= 7; n++)
        b.box("#233842", s * 0.749 + 0.04 * n, 0.519, z + facing * 0.238, 0.022, 0.054, 0.008);
      b.round(tint, s * 0.755, 0.715, z, 0.853, 0.171, 0.633, 0.077);
      b.round(tint, s * 0.755, 1.035, z + facing * 0.275, 0.846, 0.849, 0.172, 0.084, 0, facing * 0.109);
      b.box("#9bb2ba", s * 0.761, 0.603, z, 0.868, 0.092, 0.686);
      b.box("#132f4a", s * 0.755, 1.054, z + facing * 0.186, 0.009, 0.732, 0.016, 0, facing * 0.109);
      b.box("#132f4a", s * 0.755, 0.801, z, 0.009, 0.006, 0.489);
      b.box("#b4c8c8", s * 0.332, 0.882, z + facing * 0.096, 0.037, 0.243, 0.032);
      b.box("#364d5c", s * 0.332, 0.993, z, 0.06, 0.052, 0.317);
      const f = z + facing * 0.303;
      b.beam(metal, [s * 0.377, 1.311, f], [s * 0.377, 1.548, f], 0.032);
      b.beam(metal, [s * 0.377, 1.548, f], [s * 0.544, 1.548, f], 0.032);
      b.beam(metal, [s * 0.544, 1.548, f], [s * 0.544, 1.366, f], 0.032);
    }
    for (let j = -8; j <= 8; j++) {
      const z = j * 0.551,
        c = Math.abs(j) > 6 ? "#ffae2e" : ivory;
      b.box(ivory, s * 0.497, 2.176, z, 0.021, 0.144, 0.033);
      const tip = [s * 0.497, 2.108, z],
        a = [s * 0.497, 1.96, z - 0.084],
        q = [s * 0.497, 1.96, z + 0.084];
      b.beam(c, tip, a, 0.021);
      b.beam(c, a, q, 0.022);
      b.beam(c, q, tip, 0.021);
    }
    for (const t of [-1, 1]) {
      b.add(k.plane, m.strip, s * 1.146, 2.337, t * 1.751, 1.436, 0.269, 1, -s * half);
      if (unit === t) {
        b.box(m.white, s * 1.231, 0.737, t * 5.691, 0.189, 1.041, 1.241);
        b.box(m.white, s * 1.231, 2.286, t * 5.691, 0.189, 0.389, 1.241);
        b.box(m.glass, s * 1.244, 1.681, t * 5.691, 0.069, 0.866, 1.241);
        b.box(metal, s * 1.217, 1.678, t * 5.197, 0.137, 0.952, 0.195);
        b.box(metal, s * 1.217, 1.678, t * 6.211, 0.137, 0.952, 0.19);
      } else b.box(m.white, s * 1.231, 1.41, t * 5.691, 0.189, 2.282, 1.216);
      if (unit !== t) {
        b.add(
          k.plane,
          m.posters[(unit + 3 + (s === 1 ? 1 : 0) + (t === 1 ? 2 : 0)) % 4],
          s * 1.108,
          1.645,
          t * 5.593,
          0.561,
          0.749,
          1,
          -s * half
        );
        b.box(metal, s * 1.128, 1.645, t * 5.593, 0.031, 0.8, 0.61);
        b.box(metal, s * 1.124, 0.331, t * 5.624, 0.029, 0.142, 1.073);
        b.box("#879695", s * 1.13, 0.811, t * 5.582, 0.027, 0.565, 0.641);
        b.box(m.white, s * 1.112, 0.811, t * 5.582, 0.019, 0.544, 0.62);
        b.add(k.plane, m.priority, s * 1.095, 0.918, t * 5.582, 0.363, 0.144, 1, -s * half);
        for (let j = 0; j < 5; j++) b.box("#839394", s * 1.097, 0.622 + 0.036 * j, t * 5.582, 0.011, 0.014, 0.367);
      }
      b.box(m.white, s * 1.192, 2.442, t * doorway, 0.184, 0.276, 1.563);
      b.box("#f7a320", s * 0.991, 0.258, t * doorway, 0.617, 0.012, 1.52);
      b.box(ink, s * 1.086, 2.398, t * doorway, 0.023, 0.142, 1.191);
      b.add(k.plane, m.led, s * 1.071, 2.398, t * doorway, 1.013, 0.133, 1, -s * half);
      b.box(metal, s * 1.229, 0.266, t * doorway, 0.314, 0.015, 1.49);
      for (let j = 0; j < 5; j++) b.box(ink, s * (1.119 + j * 0.056), 0.277, t * doorway, 0.012, 0.008, 1.483);
      b.box("#768987", s * 1.146, 2.301, t * doorway, 0.16, 0.028, 1.534);
      b.add(k.plane, m.led, s * 1.29, 2.413, t * doorway, 0.987, 0.131, 1, s * half);
      for (const n of [-1, 1]) {
        const z = t * doorway + n * 0.766;
        b.beam(k.chrome, [s * 1.071, 0.333, z], [s * 1.071, 2.414, z], 0.042);
        for (const y of [0.421, 2.267]) b.box(metal, s * 1.127, y, z, 0.146, 0.05, 0.064);
        const p = new Batch(k);
        p.box(m.white, 0, 0.624, 0, 0.086, 0.752, 0.74);
        p.box(m.white, 0, 2.164, 0, 0.086, 0.306, 0.74);
        p.box("#ee3324", s * 0.046, 0.675, 0, 0.022, 0.281, 0.741);
        for (const edge of [-1, 1]) p.box(m.white, 0, 1.495, edge * 0.324, 0.086, 1.039, 0.093);
        for (const side of [-1, 1]) {
          p.add(k.plane, m.gasket, side * 0.048, 1.508, 0, 0.596, 1.067, 1, half);
          p.box(metal, side * 0.05, 0.334, 0, 0.017, 0.102, 0.734);
        }
        p.add(k.plane, m.warning, -s * 0.052, 1.271, 0, 0.327, 0.132, 1, -s * half);
        p.box(metal, -s * 0.055, 0.956, -n * 0.252, 0.022, 0.141, 0.054);
        p.box(ink, -s * 0.069, 0.956, -n * 0.252, 0.007, 0.109, 0.028);
        p.box(m.glass, 0, 1.513, 0, 0.057, 1.087, 0.617);
        p.box("#ffbe48", -s * 0.051, 1.306, -n * 0.34, 0.012, 2.012, 0.031);
        p.box(ink, s * 0.055, 1.294, -n * 0.34, 0.031, 2.092, 0.048);
        const g = p.finish();
        b.group.add(g);
        panels.push({ s, t: n, z: t * doorway, g });
      }
    }
    for (let j = -1; j <= 1; j++) b.box(metal, s * 0.783, 2.263, j * 3.51, 0.668, 0.037, 0.035);
    if (unit !== s) {
      gangway(b, s, m, unit);
      for (const a of [-1, 1]) {
        b.box(m.white, a * 0.838, 1.374, s * 6.226, 0.861, 2.239, 0.113);
        b.box(ink, a * 0.444, 1.384, s * 6.298, 0.084, 2.214, 0.058);
        b.box("#424e52", a * 0.494, 1.356, (s * span) / 2, 0.138, 2.355, 1.203);
      }
      b.box(metal, 0, 0.202, (s * span) / 2, 1.02, 0.094, 1.28);
      b.box(ink, 0, 2.412, (s * span) / 2, 1.02, 0.171, 1.28);
    } else {
      // Glazed partition to the driving compartment.
      b.box(m.white, 0, 0.706, s * 4.713, 2.534, 0.933, 0.116);
      b.box(m.white, 0, 2.322, s * 4.713, 2.534, 0.242, 0.116);
      for (const x of [-1.113, -0.459, 0.459, 1.113]) b.box(metal, x, 1.672, s * 4.713, 0.094, 1.146, 0.116);
      b.box(m.glass, 0, 1.708, s * 4.713, 2.328, 1.02, 0.059);
      b.add(k.plane, m.staff, 0, 0.916, s * 4.644, 0.419, 0.166, 1, s === 1 ? Math.PI : 0);
      for (const a of [-1, 1]) {
        b.box(metal, a * 0.44, 0.741, s * 4.631, 0.041, 0.961, 0.044);
        b.box(metal, a * 0.788, 1.171, s * 4.621, 0.659, 0.059, 0.076);
        b.box(metal, a * 0.773, 0.697, s * 4.633, 0.481, 0.629, 0.035);
        b.box(m.white, a * 0.773, 0.697, s * 4.606, 0.446, 0.595, 0.024);
        for (let j = 0; j < 6; j++) b.box("#7a8983", a * 0.773, 0.511 + j * 0.032, s * 4.59, 0.33, 0.014, 0.012);
        b.beam(k.chrome, [a * 0.401, 0.85, s * 4.593], [a * 0.401, 1.498, s * 4.593], 0.031);
      }
      cabFittings(b, s, m);
    }
  }
  return panels;
}
