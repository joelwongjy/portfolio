import { pace } from "../../core/pace";
import { lerp, type V } from "../dome/soup";
import { spotAt } from "../track/loop";
import { chance, range, turned, type Q, type Zone } from "./bake";
import { floor, HOLE, LOW, portal } from "./passage";

const O: Q = [135, -47], SHELL: Q[] = [[34.4, -0.5], [34.4, 5], [34.4, 8], [32.4, 11], [28, 15], [22, 20], [14, 25], [6, 28], [0.01, 28.6]];
const ring = (r: number, a: number, y: number): V => [O[0] + r * Math.sin(a), y, O[1] - r * Math.cos(a)];
export const space = async (k: Zone, enter: number, leave: number, low: boolean) => {
  if (pace.due()) await pace.rest(); const near = [...range(enter - 14, enter + 2, 0.4), ...range(leave - 1, leave + 16, 0.4)].map((s) => spotAt(s)), sides = low ? 60 : 96, skip = (p: V) => p[1] < 8.15 && p[1] > 4.6 && near.some((q) => Math.hypot(p[0] - q[0], p[2] - q[2]) < 2);
  if (pace.due()) await pace.rest(); k.use({ c: "#0b0d18", rough: 0.95, mode: 4 });
  if (pace.due()) await pace.rest(); for (let i = 0; i < sides; i++) { let up = 0; for (let j = 1; j < SHELL.length; j++) {
    if (pace.due()) await pace.rest();
    const [g, h] = [(i / sides) * Math.PI * 2, ((i + 1) / sides) * Math.PI * 2], [p, q] = [SHELL[j - 1], SHELL[j]], v = up + Math.hypot(q[0] - p[0], q[1] - p[1]), c = [ring(p[0], g, p[1]), ring(p[0], h, p[1]), ring(q[0], h, q[1]), ring(q[0], g, q[1])];
    const parts = q[1] < 12 && c.some((e) => near.some((n) => Math.hypot(e[0] - n[0], e[2] - n[2]) < 5)) ? 8 : 1;
    for (let x = 0; x < parts; x++) for (let w = 0; w < parts * 2 - 1; w++) {
      const m = parts * 2 - 1, [e, n, t, o] = [x / parts, (x + 1) / parts, w / m, (w + 1) / m], on = (a: number, b: number): V => lerp(lerp(c[0], c[1], a), lerp(c[3], c[2], a), b), uv = (a: number, b: number): Q => [(g + (h - g) * a) * 24, up + (v - up) * b];
      if (parts > 1 && skip(on((e + n) / 2, (t + o) / 2))) continue;
      k.toward(on(e, t), on(n, t), on(n, o), on(e, o), [O[0], 5, O[1]], [uv(e, t), uv(n, t), uv(n, o), uv(e, o)]);
    }
    up = v;
  } }
  if (pace.due()) await pace.rest(); k.use({ c: "#15171f", rough: 0.7, mode: 6 }); for (let i = 0; i < 48; i++) for (let j = 0; j < 6; j++) { const [g, h, r, q] = [(i / 48) * Math.PI * 2, ((i + 1) / 48) * Math.PI * 2, j * 5.74, (j + 1) * 5.74], c = [ring(r, g, 0), ring(r, h, 0), ring(q, h, 0), ring(q, g, 0)]; k.toward(c[0], c[1], c[2], c[3], [O[0], 9, O[1]], c.map((p): Q => [p[0], p[2]])); }
  if (pace.due()) await pace.rest(); portal(k, enter, [4.4, 4.4, -5, 5], HOLE, "#0b0d18", 0.5, 4); portal(k, leave, [4.4, 4.4, -5, 5], [[-1.62, LOW], [-1.62, 2.4], [-1.35, 2.75], [1.35, 2.75], [1.62, 2.4], [1.62, LOW]], "#0b0d18", 0.5, 4);
  if (pace.due()) await pace.rest(); k.use({ c: "#05060a", rough: 1 }); for (const [p, q] of [[enter - 14, enter], [leave - 0.45, leave + 36]]) { const box: Q[] = [[-3, -0.7], [-3, 4.1], [3, 4.1], [3, -0.7], [-3, -0.7]]; for (let i = 1; i < 5; i++) k.strip(range(p, q, 1), box[i - 1], box[i]); }
  if (pace.due()) await pace.rest(); floor(k, enter - 0.1, leave + 0.6);
  if (pace.due()) await pace.rest(); const ss = range(enter, leave, 1.6);
  if (pace.due()) await pace.rest(); for (const side of [-1, 1]) {
    if (pace.due()) await pace.rest();
    k.use({ c: "#272a33", rough: 0.6 }); k.strip(ss, [side * 1.75, 0.17], [side * 1.75, -0.7], 1, 9); k.strip(ss, [side * 1.75, -0.7], [side * 0.5, -1.0], 1, -9);
    k.use({ c: "#8d939c", rough: 0.3 }); k.pipe(ss.map((s) => spotAt(s, side * 1.68, 0.95)), 0.028, 6); k.pipe(ss.map((s) => spotAt(s, side * 1.68, 0.58)), 0.018, 5);
    for (const s of ss) k.pipe([spotAt(s, side * 1.68, 0.1), spotAt(s, side * 1.68, 0.95)], 0.022, 5);
    k.use({ c: "#3f6cff", rough: 0.5, glow: 0.55 }); k.strip(ss, [side * 1.525, 0.03], [side * 1.525, 0.07]);
  }
  if (pace.due()) await pace.rest(); for (let s = enter + 4; s < leave - 3; s += 9) { const p = spotAt(s); k.use({ c: "#2b2f3a", rough: 0.6 }); k.pipe([[p[0], 0, p[2]], [p[0], p[1] - 0.95, p[2]]], 0.34, 12); k.lamp(spotAt(s, 0, 0.6), [0.05, 0.09, 0.26], 2.4); }
  if (pace.due()) await pace.rest(); k.use({ c: "#94b4ff", rough: 1, glow: 2.2 });
  if (pace.due()) await pace.rest(); const globe = (r: number, g: number, y: number, size: number, c: string, halo = false) => {
    const o = ring(r, g, y), seg = low ? 24 : 40, tilt = 0.42;
    k.use({ c, rough: 1, mode: 5 });
    k.lathe((q, t, h) => { const x = Math.cos(t) * q, z = Math.sin(t) * q; return [o[0] + x * Math.cos(tilt) - h * Math.sin(tilt), o[1] + x * Math.sin(tilt) + h * Math.cos(tilt), o[2] + z]; }, Array.from({ length: seg / 2 + 1 }, (_, i): Q => { const t = -Math.PI / 2 + (i / (seg / 2)) * Math.PI; return [Math.max(1e-3, Math.cos(t) * size), Math.sin(t) * size]; }), seg);
    if (halo) for (const [q, w, tone] of [[1.45, 1.72, "#a58c6a"], [1.76, 2.05, "#6d5a49"], [2.08, 2.16, "#93806a"]] as [number, number, string][]) { k.use({ c: tone, rough: 1, mode: 5 }); for (let i = 0; i < 64; i++) { const v = (m: number, i: number): V => { const t = (i / 64) * Math.PI * 2, x = Math.cos(t) * m * size, z = Math.sin(t) * m * size; return [o[0] + x * Math.cos(tilt), o[1] + x * Math.sin(tilt), o[2] + z]; }; k.quad(v(q, i), v(q, i + 1), v(w, i + 1), v(w, i), [[0.2, q], [0.2, q], [0.2, w], [0.2, w]], Array(4).fill([-0.4, 0.55, 0.6] as V)); } }
  };
  if (pace.due()) await pace.rest(); globe(5, 4.4, 17.5, 3.6, "#d99a5c", true); globe(13.5, 1.4, 14, 1.6, "#4a8fb5"); globe(12, 3, 10, 2, "#b3553a"); globe(12.5, 5.6, 22.2, 0.7, "#b9b6ad"); globe(20.5, 3.65, 19.6, 0.55, "#c9c4b4");
  if (pace.due()) await pace.rest(); for (let i = 0; i < 9; i++) k.lamp(ring(12 + 10 * chance(i), i * 0.72, 2 + 6 * chance(i + 40)), i % 3 ? [0.16, 0.3, 0.75] : [0.6, 0.2, 0.32], 5.2);
};
