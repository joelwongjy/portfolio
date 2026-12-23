import * as T from "three";

import { area, BRASS, IRON, OAK, RED, RUBBER, type Kit } from "./kit";
import { kernels, tub, wheel } from "./things";
import type { Paint } from "./soup";

const YELLOW: Paint = { c: "#b0822f", k: [0, 0.46, 0.4, 0.75] };

export const wagon = (k: Kit) => {
  const s = k.paint, [L, D] = [1.62, 0.66];
  for (const z of [-1, 1]) { wheel(k, [-0.5, 0.42, z * 0.34], 0.42, 14, YELLOW, RUBBER); wheel(k, [0.56, 0.31, z * 0.34], 0.31, 12, YELLOW, RUBBER); }
  s.paint(IRON).tube([[-0.5, 0.42, -0.36], [-0.5, 0.42, 0.36]], 0.016, 6); s.tube([[0.56, 0.31, -0.36], [0.56, 0.31, 0.36]], 0.016, 6);
  for (const z of [-0.2, 0.2]) { s.tube([[-0.86, 0.6, z], [-0.68, 0.48, z], [-0.5, 0.44, z], [-0.32, 0.48, z], [-0.14, 0.6, z]], 0.013, 5, 12); s.tube([[0.3, 0.58, z], [0.44, 0.42, z], [0.56, 0.36, z], [0.68, 0.42, z], [0.8, 0.58, z]], 0.013, 5, 12); }
  k.wood.paint(OAK).box([L - 0.1, 0.07, D - 0.12], [0, 0.63, 0], 0.008);
  s.paint(RED).box([L, 0.38, D], [0, 0.86, 0], 0.012);
  for (const y of [0.69, 1.035]) s.paint(YELLOW).box([L + 0.03, 0.03, D + 0.03], [0, y, 0], 0.01);
  for (const f of [0, Math.PI]) k.put(0, 0, 0, f, () => { k.panel("wagon", [0, 0.863, D / 2 + 0.003], 1.5, 0.31); k.put(0, 0, 0, Math.PI / 2, () => k.panel("end", [0, 0.863, L / 2 + 0.003], 0.5, 0.31)); });
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.paint(YELLOW).turn([[0.022, 0.7], [0.022, 0.74], [0.014, 0.76], [0.02, 0.86], [0.014, 0.97], [0.022, 0.99], [0.022, 1.03]], [x * (L / 2), 0, z * (D / 2)], 10);
  k.wood.paint({ ...OAK, c: "#7a4526" }).box([L + 0.12, 0.034, D + 0.12], [0, 1.065, 0], 0.01);
  const [y0, y1, w, d] = [1.082, 1.98, L - 0.1, D - 0.08];
  for (const x of [-w / 2, 0.08, w / 2]) for (const z of [-d / 2, d / 2]) s.paint(BRASS).turn([[0.022, y0], [0.022, y0 + 0.03], [0.012, y0 + 0.045], [0.015, y0 + 0.36], [0.012, y1 - 0.045], [0.022, y1 - 0.03], [0.022, y1]], [x, 0, z], 10);
  for (const z of [-d / 2, d / 2]) { k.pane([-w / 2, y0, z], [0.08, y0, z], y1 - y0); if (z < 0) k.pane([0.08, y0, z], [w / 2, y0, z], y1 - y0); else { k.pane([0.08, y0, z], [w / 2, y0, z], 0.3); s.paint(BRASS).tube([[0.08, y0 + 0.3, z], [w / 2, y0 + 0.3, z]], 0.007, 6); } }
  for (const x of [-w / 2, w / 2]) k.pane([x, y0, -d / 2], [x, y0, d / 2], y1 - y0);
  s.paint(BRASS).box([w, 0.012, 0.012], [0, y0 + 0.5, -d / 2], 0.003);
  const r = s.r, heap = (x: number, z: number) => 0.27 * Math.max(0, 1 - ((x + 0.36) / 0.44) ** 2) * Math.max(0, 1 - (z / 0.36) ** 2) + 0.05;
  s.paint({ c: "#d6b873", k: [0, 0.9, 0, 0] }).sheet((u, v) => { const [x, z] = [-0.74 + u * 0.8, d / 2 - 0.02 - v * (d - 0.04)]; return [x, y0 + heap(x, z) - 0.012, z]; }, [0, 0, 0.8, 0.6], 12, 8, () => [0, 0.9, 0, 0]);
  kernels(k, 820, () => { const [x, z] = [-0.74 + r() * 0.8, (r() - 0.5) * (d - 0.05)]; return [x, y0 + heap(x, z) + r() * 0.012, z]; }, 0.0145, 0.3);
  for (const e of [-1, 1]) { s.sheet((u, v) => { const x = -0.74 + u * 0.8, z = e * (d / 2 - 0.022); return [x, y0 + (heap(x, z) - 0.01) * v, z]; }, [0, 0, 0.8, 0.2], 12, 1, () => [0, 0.9, 0, 0]); kernels(k, 170, () => { const x = -0.74 + r() * 0.8, z = e * (d / 2 - 0.018); return [x, y0 + heap(x, z) * r(), z]; }, 0.0145, 0.3); }
  s.paint({ c: "#a9743c", k: [1, 0.24, 0.1, 0.1] }).turn([[0.001, -0.02], [0.08, -0.015], [0.125, 0.03], [0.14, 0.1], [0.136, 0.16], [0.146, 0.168], [0.138, 0.176], [0.05, 0.2], [0.001, 0.206]], [-0.33, y0 + 0.55, -0.02], 24);
  s.paint(BRASS).tube([[-0.33, y0 + 0.75, -0.02], [-0.33, y1, -0.02]], 0.008, 6); s.tube([[-0.47, y0 + 0.72, -0.02], [-0.44, y1, -0.02]], 0.005, 5); s.tube([[-0.19, y0 + 0.72, -0.02], [-0.22, y1, -0.02]], 0.005, 5);
  kernels(k, 26, () => [-0.33 + (r() - 0.5) * 0.3, y0 + 0.36 + r() * 0.17, 0.12 + (r() - 0.5) * 0.12], 0.013, 0.3);
  for (let j = 0; j < 5; j++) tub(k, [0.2 + (j % 3) * 0.17, y0, -0.1 - Math.floor(j / 3) * 0.13], j < 3 ? 34 : 18);
  k.panel("price", [0.42, y0 + 0.6, -d / 2 + 0.02], 0.36, 0.3);
  s.paint({ c: "#a3272a", k: [0, 0.4, 0.2, 0.2] }).box([0.1, 0.12, 0.1], [0.66, y0 + 0.06, 0.18], 0.01);
  s.paint(RED).box([L + 0.1, 0.07, D + 0.1], [0, y1 + 0.03, 0], 0.015);
  s.paint(YELLOW).box([L + 0.15, 0.025, D + 0.15], [0, y1 + 0.075, 0], 0.01);
  s.paint({ c: "#7a1c1a", k: [0, 0.5, 0.4, 0.8] }).box([L - 0.3, 0.13, D - 0.26], [0, y1 + 0.15, 0], 0.015);
  for (const z of [-1, 1]) for (let j = 0; j < 7; j++) k.lit("#d8a35a", 0.35).box([0.13, 0.075, 0.006], [-0.51 + j * 0.17, y1 + 0.15, z * (D / 2 - 0.128)], 0.002);
  s.paint(YELLOW).sheet((u, v) => [(u - 0.5) * (L - 0.16), y1 + 0.215 + Math.sin(v * Math.PI) * 0.075, (0.5 - v) * (D - 0.14)], [0, 0, 1.5, 0.6], 1, 10, () => [0, 0.5, 0.4, 0.8]);
  for (const e of [-1, 1]) s.paint(BRASS).turn([[0.03, 0], [0.012, 0.02], [0.024, 0.05], [0.001, 0.1]], [e * 0.6, y1 + 0.285, 0], 10);
  const uv = area("red"), out = 0.44;
  k.cloth(uv, (u, v) => [(u - 0.5) * (L + 0.1), y1 + 0.03 - (1 - v) * 0.2 - Math.sin((1 - v) * 3.14) * 0.015, D / 2 + 0.05 + (1 - v) * out], 8, 4, () => 0.03, 1);
  k.cloth(uv, (u, v) => [(u - 0.5) * (L + 0.1), y1 - 0.17 - (1 - v) * (0.075 + 0.045 * Math.abs(Math.sin(u * Math.PI * 8))), D / 2 + 0.05 + out + 0.002], 48, 2, (_, v) => (1 - v) * 0.3, 1);
  for (const e of [-1, 1]) s.paint(BRASS).tube([[e * (L / 2 + 0.04), y1 - 0.17, D / 2 + 0.05 + out], [e * (L / 2 + 0.04), y1 - 0.4, D / 2 + 0.03]], 0.008, 6);
  s.tube([[-L / 2 - 0.05, y1 - 0.17, D / 2 + 0.048 + out], [L / 2 + 0.05, y1 - 0.17, D / 2 + 0.048 + out]], 0.008, 6);
  for (let j = 0; j < 13; j++) k.lit("#f1cf95", 1.5).ball(0.018, [-L / 2 + 0.02 + (j * (L - 0.04)) / 12, y1 + 0.035, D / 2 + 0.064], 9);
  for (const x of [-0.33, 0.44]) { s.paint(BRASS).turn([[0.012, 0], [0.02, -0.02], [0.05, -0.05], [0.055, -0.06]], [x, y1 - 0.005, 0.08], 12); k.lit("#f3cf90", 1.9).ball(0.034, [x, y1 - 0.08, 0.08], 12); }
  s.paint(IRON).tube([[L / 2, 0.66, 0.18], [L / 2 + 0.12, 0.7, 0.18], [L / 2 + 0.16, 1.02, 0.18]], 0.013, 6, 10); s.tube([[L / 2, 0.66, -0.18], [L / 2 + 0.12, 0.7, -0.18], [L / 2 + 0.16, 1.02, -0.18]], 0.013, 6, 10);
  k.wood.paint(OAK).tube([[L / 2 + 0.16, 1.02, -0.24], [L / 2 + 0.16, 1.02, 0.24]], 0.018, 8);
};

export const cart = (k: Kit) => {
  const s = k.paint, teal: Paint = { c: "#2b5560", k: [0, 0.4, 0.55, 0.6] };
  for (const z of [-1, 1]) wheel(k, [-0.05, 0.27, z * 0.21], 0.27, 10, YELLOW, RUBBER);
  s.paint(IRON).tube([[-0.05, 0.27, -0.22], [-0.05, 0.27, 0.22]], 0.012, 6);
  s.paint(teal).box([0.78, 0.32, 0.34], [0, 0.6, 0], 0.012);
  k.wood.paint(OAK).box([0.86, 0.028, 0.42], [0, 0.775, 0], 0.008); k.wood.paint(OAK).box([0.82, 0.026, 0.38], [0, 0.43, 0], 0.008);
  for (const f of [0, Math.PI]) k.put(0, 0, 0, f, () => k.panel("balloons", [0, 0.602, 0.1735], 0.7, 0.233));
  for (const z of [-0.12, 0.12]) s.paint(IRON).tube([[0.36, 0.42, z], [0.36, 0.0, z]], 0.012, 6);
  for (const z of [-0.17, 0.17]) s.paint(IRON).tube([[-0.36, 0.6, z], [-0.5, 0.7, z], [-0.6, 0.86, z]], 0.011, 6, 8);
  k.wood.paint(OAK).tube([[-0.6, 0.86, -0.2], [-0.6, 0.86, 0.2]], 0.015, 8);
  s.paint({ c: "#46664c", k: [0, 0.4, 0.6, 0.6] }).turn([[0.001, 0], [0.085, 0.004], [0.088, 0.03], [0.088, 0.42], [0.075, 0.48], [0.035, 0.52], [0.03, 0.55]], [0.22, 0.79, 0], 18);
  s.paint(BRASS).turn([[0.022, 0.54], [0.022, 0.58], [0.034, 0.59], [0.034, 0.61], [0.01, 0.62], [0.001, 0.63]], [0.22, 0.79, 0], 10); s.tube([[0.22, 1.36, 0], [0.22, 1.36, 0.09]], 0.009, 6);
  s.paint(BRASS).tube([[-0.16, 0.78, 0], [-0.16, 1.22, 0]], 0.011, 8); s.hoop(0.035, 0.006, [-0.16, 1.255, 0], "z", 14, 5);
};

const COLOURS = ["#b3161d", "#e09a08", "#1566a8", "#c23f6b", "#d8480f", "#3f94c4", "#e8a80c", "#e2dccf", "#1c7a4c", "#63408e"];
export const bunch = (tie: T.Vector3, middle: T.Vector3, count: number) => {
  let seed = 4;
  const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const seats: { p: T.Vector3; r: number }[] = [];
  for (let j = 0; j < count; j++) seats.push({ p: middle.clone().add(new T.Vector3(r() - 0.5, (r() - 0.5) * 1.1, r() - 0.5).multiplyScalar(0.7)), r: 0.145 + r() * 0.026 });
  for (let t = 0; t < 260; t++) for (const a of seats) {
    const pull = middle.clone().sub(a.p); pull.x *= 0.02; pull.z *= 0.02; pull.y = pull.y * 0.014; a.p.add(pull);
    for (const b of seats) if (a !== b) { const d = a.p.clone().sub(b.p), l = d.length(), need = (a.r + b.r) * 0.95; if (l < need && l > 0) a.p.addScaledVector(d.divideScalar(l), (need - l) * 0.5); }
  }
  const profile: [number, number][] = [];
  for (let j = 0; j <= 14; j++) { const a = -Math.PI / 2 + (j / 14) * Math.PI, y = Math.sin(a); profile.push([Math.max(0.0001, Math.cos(a) * (y < 0 ? 1 - 0.1 * y * y : 1)), y < 0 ? y * 1.16 : y]); }
  return { seats, profile, r, colours: COLOURS };
};
