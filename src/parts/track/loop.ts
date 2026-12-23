import * as T from "three";

import type { P } from "../../core/plan";
import { T_PEOPLE_MOVER } from "../../core/tomorrow-plan";
import type { V } from "../moat/kit";
import { DECK, Line, NORTH, smooth, STAGE } from "./plan";

const part = (x: number, z: number) => T_PEOPLE_MOVER.find((s) => Math.hypot(s.p[0][0] - x, s.p[0][1] - z) < 0.1)!.p;
const step = T.MathUtils.smoothstep;
const ring: P[] = Array.from({ length: 27 }, (_, i) => { const a = Math.PI + 0.62 - 0.1 + (i / 26) * 5.24; return [STAGE[0] - Math.sin(a - Math.PI / 2) * 11.5, STAGE[1] + Math.cos(a - Math.PI / 2) * 11.5]; });
export const EXIT: P = [169.54, -39.37], RETURN: P = [157.6, -378.6];
const HIDDEN: P[] = [[177, -46.5], [190, -64], [214, -92], [242, -130], [262, -185], [271, -245], [271, -300], [264, -350], [244, -382], [214, -394], [190, -394]];
const DOME = [135, -47, 29.65];
export const LOOP = (() => {
  const curve = smooth([
    ...part(139.6, -228.67), ...part(129.24, -227.79).slice(1), ...part(75.12, -192.22).slice(1, 11), [79, -173.2], [88, -173.25], [100, -173.38], [112, -173.45], [124, -173.42], [136, -173.42], [145, -173.5], [148.7, -173.75], [151.2, -174.3],
    ...ring, [151.2, -169.75], [148.34, -171], [144, -171.35], [136, -171.4], [124, -171.33], [112, -171.2], [100, -171.05], [88, -170.92], [79, -170.95], ...part(153.29, -168.43).slice(5), ...part(74.48, -152.44).slice(1), ...HIDDEN,
    ...[...NORTH.pts].reverse().filter((q, i) => i % 3 === 0 && q[0] > 141),
  ], 0.5, true);
  const raw = new Line(curve, () => 0, true);
  const inner = curve.map(([x, z], i): P => {
    const s = raw.s[i], w = step(s, 492, 502) * (1 - step(s, 613, 624)), r = Math.hypot(x - DOME[0], z - DOME[1]), k = w && r > DOME[2] ? 1 + (DOME[2] / r - 1) * w : 1;
    return [DOME[0] + (x - DOME[0]) * k, DOME[1] + (z - DOME[1]) * k];
  });
  for (let n = 0; n < 60; n++) for (let i = 1; i < inner.length - 1; i++) if (raw.s[i] > 495 && raw.s[i] < 517 || raw.s[i] > 607 && raw.s[i] < 622) inner[i] = [0, 1].map((a) => inner[i][a] * 0.5 + (inner[i - 1][a] + inner[i + 1][a]) * 0.25) as P;
  return new Line(inner, () => 0, true);
})();
const L = LOOP.length, wrap = (s: number) => ((s % L) + L) % L;
export const S = { stageIn: LOOP.near(153.4, -175.6), stageOut: LOOP.near(153.3, -168.4), down: LOOP.near(...EXIT), up: LOOP.near(...RETURN), front: LOOP.near(72.1, -172.35), south: LOOP.near(74.48, -152.44), north: LOOP.near(75.12, -192.22), lagoon: LOOP.near(197.2, -240.4), hall: LOOP.near(129.24, -227.79) };
export const levelAt = (s: number) => {
  s = wrap(s);
  const top = DECK - 0.05;
  if (s > S.down && s < S.up) return -3.6 + (top + 3.6) * (1 - step(s, S.down, S.down + 62)) + (top - 0.9 + 3.6) * step(s, S.up - 95, S.up);
  const [, z] = LOOP.flat(s);
  return s >= S.up ? top - 0.9 * step(-z, 285, 305) : top;
};
export const spotAt = (s: number, off = 0, up = 0): V => { const p = LOOP.at(s, off); return [p[0], levelAt(s) + up, p[2]]; };

const KNOTS: P[] = [[0, 1.4], [12, 1.1], [45, 1], [80, 1.05], [100, 1.1], [155, 1], [177, 0.69], [250, 0.69], [272, 1], [330, 1.1], [347, 1.05], [390, 1], [437, 1.05], [470, 1.15], [503, 1], [605, 1], [640, 1.3], [715, 3.1], [1030, 3.1], [1092, 1.7], [1165, 3.1], [1275, 3.1], [L, 1.4]];
const N = 4096, pace = (s: number) => { let i = 1; while (i < KNOTS.length - 1 && s > KNOTS[i][0]) i++; const [a, b] = [KNOTS[i - 1], KNOTS[i]]; return a[1] + (b[1] - a[1]) * step(s, a[0], b[0]); };
export const CREEP = 0.69;
const clock = [0];
for (let i = 0; i < N; i++) clock.push(clock[i] + L / N / pace(((i + 0.5) * L) / N));
export const ROUND = clock[N];
export const placeAt = (t: number) => { t = ((t % ROUND) + ROUND) % ROUND; let [a, b] = [0, N]; while (b - a > 1) { const m = (a + b) >> 1; if (clock[m] <= t) a = m; else b = m; } return ((a + (t - clock[a]) / (clock[b] - clock[a])) * L) / N; };
export const timeAt = (s: number) => { const x = (wrap(s) / L) * N, i = Math.min(N - 1, Math.floor(x)); return clock[i] + (clock[i + 1] - clock[i]) * (x - i); };
export const paceAt = (s: number) => pace(wrap(s));

const M = 2830, STEP = L / M, TOP = 15.6;
const quick = (() => {
  const v = Array.from({ length: M }, (_, i) => {
    const s = i * STEP, [a, b, c] = [-3, 0, 3].map((d) => LOOP.flat(wrap(s + d))), u = Math.atan2(b[0] - a[0], b[1] - a[1]), w = Math.atan2(c[0] - b[0], c[1] - b[1]);
    const bend = Math.abs(Math.atan2(Math.sin(w - u), Math.cos(w - u))) / 3;
    return Math.min(s > S.stageIn - 2 && s < S.stageOut + 1 ? 4 : TOP, Math.sqrt(4.6 / Math.max(1e-4, bend)));
  });
  for (let i = 0; i < M * 2; i++) { const a = v[i % M], n = (i + 1) % M; v[n] = Math.min(v[n], Math.sqrt(a * a + 2 * 4.2 * STEP)); }
  for (let i = M * 2; i > 0; i--) { const a = v[i % M], n = (i - 1) % M; v[n] = Math.min(v[n], Math.sqrt(a * a + 2 * 4.6 * STEP)); }
  return v;
})();
export const dashAt = (s: number) => { const x = wrap(s) / STEP, i = Math.floor(x) % M, f = x - Math.floor(x); return quick[i] + (quick[(i + 1) % M] - quick[i]) * f; };
export const DASH = quick.reduce((t, v) => t + STEP / v, 0);
