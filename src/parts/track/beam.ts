import type { P } from "../../core/plan";
import { inside, reach, type Soup } from "../moat/kit";
import { northPosts, PLAIN } from "./deck";
import { BEAM, LAGOON, margin, onDeck } from "./plan";

const PALE = "#c9cabd";
const PROFILE: P[] = [[-0.29, 0], [-0.29, -0.26], [-0.24, -0.31], [-0.24, -0.63], [-0.31, -0.7], [-0.31, -0.92], [0.31, -0.92], [0.31, -0.7], [0.24, -0.63], [0.24, -0.31], [0.29, -0.26], [0.29, 0], [-0.29, 0]];
export const SPAN = 13, PHASE = 0.12;
const count = Math.round(BEAM.length / SPAN), pitch = BEAM.length / count;
const TAKEN: [number, number, number][] = [[111.4, -233, 1.3], [123.4, -231.3, 1.8], [186.3, -393, 3.2]];
const clear = (x: number, z: number) => !TAKEN.some(([a, b, r]) => Math.hypot(a - x, b - z) < r) && !(onDeck(x, z) || margin(x, z) < 1) && !northPosts().some(({ p }) => Math.hypot(p[0] - x, p[2] - z) < 1.2);
export const pylons = Array.from({ length: count }, (_, i) => {
  let s = (i + PHASE) * pitch;
  for (const d of [0, 1.5, -1.5, 3, -3, 4.5, -4.5]) { const [x, z] = BEAM.flat(s + d); if (clear(x, z)) { s += d; break; } }
  const [x, y, z] = BEAM.at(s), wet = inside(x, z, LAGOON);
  return { s, x, y, z, wet, shore: reach(x, z, LAGOON), yaw: BEAM.yaw(s) };
});
export const quick = (z: number) => z < -330;

export const buildBeam = (k: Soup, step: number, fine: boolean) => {
  const stops: number[] = [];
  for (let s = 0; s < BEAM.length; s += quick(BEAM.flat(s)[1]) ? step * 2.5 : step) stops.push(s);
  stops.push(BEAM.length);
  for (let j = 1; j < PROFILE.length; j++) k.paint({ c: PALE, vary: 0, rough: 0.8, ao: j === 3 || j === 9 ? 0.9 : 1 }).sheet(stops, [j - 1, j], (s, v) => BEAM.at(s, PROFILE[v][0], PROFILE[v][1]), { uv: (s, v) => [(s / pitch - PHASE) * 4.8 + 2.4, PROFILE[v][0] + PROFILE[v][1]] });
  if (!fine) return;
  const lit = stops.filter((s) => !quick(BEAM.flat(s)[1]));
  const runs: number[][] = [[]];
  lit.forEach((s, i) => { if (i && s - lit[i - 1] > step * 1.5) runs.push([]); runs[runs.length - 1].push(s); });
  for (const run of runs) for (const side of [-1, 1]) for (const y of [-0.4, -0.53]) for (const [a, b] of [[[0.275, 0.02], [0.31, 0.02]], [[0.31, 0.02], [0.31, -0.02]], [[0.31, -0.02], [0.275, -0.02]]] as [P, P][]) k.paint({ c: "#23262a", kind: 1, vary: 0 }).sheet(run, [0, 1], (s, v) => BEAM.at(s, side * (v ? b : a)[0], y + (v ? b : a)[1]), { uv: () => PLAIN });
  for (let s = 0.7; s < BEAM.length; s += 1.9) { const [x, y, z] = BEAM.at(s); if (z < -300 || z > -200 && x < 60) continue; k.paint({ c: "#3a3d40", kind: 1, vary: 0.1 }).put(x, y, z, BEAM.yaw(s), () => { for (const side of [-1, 1]) k.box(side * 0.275, -0.465, 0, 0.07, 0.24, 0.05); }); }
};

const block = (k: Soup, rows: [number, number, number][]) => {
  const corner = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let j = 1; j < rows.length; j++) for (let i = 0; i < 4; i++) {
    const [a, b] = [corner[i], corner[(i + 1) % 4]], [p, q] = [rows[j - 1], rows[j]];
    k.mesh([[a[0] * p[1], p[0], a[1] * p[2]], [b[0] * p[1], p[0], b[1] * p[2]], [b[0] * q[1], q[0], b[1] * q[2]], [a[0] * q[1], q[0], a[1] * q[2]]], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 2, 1, 0, 3, 2]);
  }
};
export const buildPylons = (k: Soup, fine: boolean) => {
  for (const { x, y, z, yaw, wet } of pylons) {
    if (!fine && z < -300) continue;
    const base = wet ? -2.2 : -0.2, top = y - 0.92;
    k.paint({ c: "#d3d6ca", rough: 0.78, vary: 0.07 }).put(x, 0, z, yaw, () => {
      block(k, fine ? [[base, 0.64, 0.4], [top - 0.85, 0.36, 0.25], [top - 0.62, 0.47, 0.31], [top - 0.05, 0.47, 0.31], [top - 0.02, 0.44, 0.28], [top - 0.02, 0, 0]] : [[base, 0.64, 0.4], [top, 0.42, 0.28]]);
      if (fine) for (const side of [-1, 1]) for (const e of [-0.2, 0.2]) k.box(side * 0.21, top + 0.02, e, 0.12, 0.1, 0.12);
    });
  }
};
