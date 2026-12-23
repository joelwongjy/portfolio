import type { P } from "../../core/plan";
import { gap, inside, noise, reach } from "../moat/kit";

export const WATER = -0.55, LANDING = { x: -98.31, z: -87.69, yaw: 1.865 };
const LINE: [number, number, number][] = [
  [-97.4, -84.6, 4.6], [-103.6, -82.6, 4.5], [-107, -77.4, 4.4], [-107.2, -69.5, 3.8], [-109.8, -61.5, 3.8], [-116, -55.5, 3.8], [-123, -51, 4.4], [-128.4, -46.2, 4.9], [-126.6, -41, 4.7], [-119.6, -40, 4], [-111.6, -43, 3.9], [-103, -46.4, 4],
  [-94, -48.4, 4.6], [-85, -46, 4.4], [-77.4, -41.6, 4], [-69, -40, 4.3], [-61.6, -42.2, 4.9], [-57.8, -48.2, 5.2], [-60.6, -54.6, 4.7], [-67, -60, 4.2], [-70.4, -67, 4.2], [-68.8, -75, 4.2], [-69.6, -82, 4.3], [-76, -87, 4.4], [-85, -88.2, 4.5], [-91.2, -86.5, 4.6],
];
export const REGION: P[] = [
  [-104.4, -91], [-100.4, -92.2], [-86.3, -96], [-77, -95], [-69, -95.4], [-62, -93.6], [-61.4, -85.8], [-58.6, -81.6], [-48.6, -64.4], [-45.6, -56], [-45, -32.4], [-146, -32.4], [-142.6, -46.6], [-138.8, -47.4], [-131.2, -53.3], [-127.6, -57], [-116.4, -69], [-115.1, -71.2], [-114.4, -73], [-114.3, -75.4], [-115.7, -78.7], [-116.4, -82], [-116.6, -85.4], [-114.4, -87.6], [-112.2, -89.2],
];
export const COVES: [number, number, number][] = [[-134.2, -43.6, 4.1], [-71.8, -56.6, 3.5], [-93.6, -52.6, 2.8]];
export const FALL = { x: -93.6, z: -53.7, yaw: 0.05 }, TEMPLE = { x: -49.2, z: -43.6, yaw: -1.35 };
export const DOCK: [P, P] = [[-111.2, -85.25], [-86.3, -92.8]];

const N = 720, n = LINE.length;
const curve = (t: number, k: 0 | 1 | 2) => {
  const i = Math.floor(t), f = t - i, [a, b, c, d] = [-1, 0, 1, 2].map((o) => LINE[(i + o + n) % n][k]);
  return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3);
};
const raw = Array.from({ length: n * 60 + 1 }, (_, i) => [curve(i / 60, 0), curve(i / 60, 1), curve(i / 60, 2)]);
const long = [0];
for (let i = 1; i < raw.length; i++) long.push(long[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
export const LENGTH = long[long.length - 1];
export const way = Array.from({ length: N }, (_, i) => {
  const want = (i / N) * LENGTH;
  let a = 0, b = long.length - 1;
  while (b - a > 1) { const m = (a + b) >> 1; if (long[m] <= want) a = m; else b = m; }
  const f = (want - long[a]) / (long[b] - long[a] || 1), at = (k: number) => raw[a][k] + (raw[b][k] - raw[a][k]) * f;
  return { x: at(0), z: at(1), w: at(2), tx: 0, tz: 0, turn: 0 };
});
way.forEach((p, i) => { const a = way[(i + N - 2) % N], b = way[(i + 2) % N], l = Math.hypot(b.x - a.x, b.z - a.z); p.tx = (b.x - a.x) / l; p.tz = (b.z - a.z) / l; });
way.forEach((p, i) => { const a = way[(i + N - 5) % N], b = way[(i + 5) % N]; p.turn = (a.tz * b.tx - a.tx * b.tz) / ((10 * LENGTH) / N); });

export const wrapS = (s: number) => ((s % LENGTH) + LENGTH) % LENGTH;
export const ahead = (from: number, to: number) => wrapS(to - from);
export const spotAt = (s: number, e = 0) => {
  const f = (wrapS(s) / LENGTH) * N, i = Math.floor(f) % N, t = f - Math.floor(f), a = way[i], b = way[(i + 1) % N], mix = (k: "x" | "z" | "w" | "tx" | "tz" | "turn") => a[k] + (b[k] - a[k]) * t;
  const tx = mix("tx"), tz = mix("tz");
  return { x: mix("x") - tz * e, z: mix("z") + tx * e, w: mix("w"), yaw: Math.atan2(-tx, -tz), turn: mix("turn"), tx, tz };
};
export const near = (x: number, z: number) => {
  let best = 1e9, k = 0;
  for (let i = 0; i < N; i++) { const p = way[i], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < best) { best = d; k = i; } }
  const p = way[k];
  let q = Math.sqrt(best) - p.w;
  for (const [cx, cz, r] of COVES) { const c = Math.hypot(x - cx, z - cz) - r + Math.sin(Math.atan2(z - cz, x - cx) * 3) * 0.25, h = Math.max(0, 2.4 - Math.abs(q - c)) / 2.4; q = Math.min(q, c) - h * h * 0.6; }
  return { q, s: (k / N) * LENGTH, e: (x - p.x) * -p.tz + (z - p.z) * p.tx };
};
const home = near(LANDING.x, LANDING.z);
export const MARK = home.s, BERTH = home.e;

const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const dockGap = (x: number, z: number) => gap(x, z, ...DOCK);
export const within = (x: number, z: number) => inside(x, z, REGION);
export const inward = (x: number, z: number) => (within(x, z) ? reach(x, z, REGION) : -reach(x, z, REGION));
export const ground = (x: number, z: number, q = near(x, z).q, edge = inward(x, z)) => {
  if (q < 0) return WATER - 0.95 * ease(0, 1.7, -q);
  const bank = WATER + 0.72 * ease(0, 1.5, q) + (noise(x * 0.5, z * 0.5) - 0.5) * 0.24 * ease(0.2, 1.4, q), hill = noise(x * 0.13 + 3, z * 0.13) * 2.6 * ease(1.6, 7, q), calm = ease(2, 9, dockGap(x, z)) * ease(4, 7, Math.hypot(x - TEMPLE.x, z - TEMPLE.z));
  return Math.min(bank + hill * calm * ease(0.8, 4.5, edge), edge < 1.4 || calm < 0.4 ? -0.07 : 9) - (edge < 0 ? 0.12 : 0);
};
