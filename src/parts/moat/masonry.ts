import type { P } from "../../core/plan";
import { noise, type Path, range, type Soup } from "./kit";

export const BUFF = ["#a89e8c", "#a29886", "#ada391", "#9c9281"];
type Fn = (s: number) => number;

const bends = (path: Path) => path.pts.slice(1, -1).flatMap((p, i) => {
  const a = path.pts[i], b = path.pts[i + 2], t = Math.atan2(p[1] - a[1], p[0] - a[0]) - Math.atan2(b[1] - p[1], b[0] - p[0]);
  return Math.abs(Math.atan2(Math.sin(t), Math.cos(t))) > 0.42 ? [path.s[i + 1]] : [];
});

export const face = (k: Soup, path: Path, o: { off: number; out: number; top: Fn; low: Fn; base?: Fn; from?: number; to?: number; size?: number; tone?: string; step?: number; shift?: number; contact?: boolean }) => {
  const { off, out, top, low, base = () => 0, from = 0, to = path.length, size = 1, step = 0.5, shift = 0, contact = false } = o;
  const ends = [from, ...bends(path).filter((s) => s > from + 0.01 && s < to - 0.01), to];
  k.paint({ c: o.tone ?? "#e6e4e6", vary: 0 });
  for (let i = 0; i < ends.length - 1; i++) {
    const [a, b] = [ends[i], ends[i + 1]], mid = path.s.filter((s) => s > a + 0.02 && s < b - 0.02);
    const us = [...mid, ...range(Math.max(1, Math.round((b - a) / step)), a, b)].sort((x, y) => x - y).filter((s, j, all) => !j || s - all[j - 1] > 0.015);
    k.sheet(us, contact ? [0, 0.1, 0.24, 0.86, 1] : [0, 1], (s, v) => { const p = path.at(Math.min(b - 1e-4, Math.max(a + 1e-4, s)), off); return [p[0], low(s) + (top(s) - low(s)) * v, p[1]]; }, { flip: out < 0, uv: (s, v) => [(s + shift) / size, (low(s) + (top(s) - low(s)) * v - base(s)) / size], tint: contact ? (_, v) => (v === 0 ? "#8c867c" : v === 0.1 ? "#c4bfb6" : v === 1 ? "#7e7c7c" : "#ffffff") : undefined });
  }
};

const curved = (path: Path, off: number) => (a: number, b: number) => { const p = path.at(a, off), q = path.at(b, off), m = path.at((a + b) / 2, off); return Math.hypot((p[0] + q[0]) / 2 - m[0], (p[1] + q[1]) / 2 - m[1]) > 0.006; };

export const coping = (k: Soup, path: Path, o: { off: number; wide: number; top: Fn; tall?: number; long?: number; from?: number; to?: number }) => {
  const { off, wide, top, tall = 0.14, long = 1.15, from = 0, to = path.length } = o, sign = Math.sign(wide), w = Math.abs(wide);
  const cut: P[] = [[-0.01, 0], [-0.05, 0.012], [-0.075, 0.045], [-0.075, 0.085], [-0.045, 0.122], [0.01, tall], [w - 0.01, tall], [w + 0.045, 0.122], [w + 0.075, 0.085], [w + 0.075, 0.045], [w + 0.05, 0.012], [w + 0.01, 0]];
  const n = Math.max(1, Math.round((to - from) / long)), step = (to - from) / n;
  for (let i = 0; i < n; i++) {
    const s0 = from + i * step + 0.003, s1 = from + (i + 1) * step - 0.003, f = k.r() * 30;
    k.paint({ c: BUFF[Math.floor(k.r() * BUFF.length)], kind: 1, rough: 0.74, vary: 0.08 }).sheet(curved(path, off)(s0, s1) ? [0, 0.01, 0.17, 0.33, 0.5, 0.67, 0.83, 0.99, 1] : [0, 0.01, 0.99, 1], cut.map((_, j) => j), (u, j) => {
      const s = s0 + (s1 - s0) * u, end = u === 0 || u === 1 ? 0.007 : 0, [d, y] = cut[j], q = Math.min(w + 0.075 - end, Math.max(-0.075 + end, d)), p = path.at(s, off + sign * q);
      return [p[0], top(s) + y - (j > 2 && j < 9 ? end : 0) + (noise(s * 4 + f, d * 6) - 0.5) * 0.004, p[1]];
    }, { flip: sign > 0, ao: (u, j) => (u === 0 || u === 1 ? 0.6 : j < 2 || j > 9 ? 0.6 : 1) });
  }
  for (const [s, side] of [[from, 0], [to, 1]]) {
    k.paint({ c: BUFF[0], kind: 1, rough: 0.8 });
    k.sheet([-0.06, w + 0.06], [0, tall - 0.01], (d, y) => { const q = path.at(s, off + sign * d); return [q[0], top(s) + y, q[1]]; }, { flip: (side === 1) === sign > 0 });
  }
};

export const pier = (wall: Soup, k: Soup, x: number, z: number, yaw: number, low: number, high: number) => {
  const w = 0.78;
  for (const s of [wall, k]) s.put(x, 0, z, yaw, () => {
    if (s === wall) for (let e = 0; e < 4; e++) s.put(0, 0, 0, (e * Math.PI) / 2, () => s.paint({ c: "#ffffff", vary: 0 }).sheet([-0.5, 0.5], [low, high], (u, y) => [u * w, y, w / 2], { uv: (u, y) => [(u + e) * w + x, y] }));
    else {
      k.paint({ c: BUFF[0], kind: 1, rough: 0.8 }).box(0, high + 0.05, 0, w + 0.16, 0.1, w + 0.16, 0.022);
      k.paint({ c: BUFF[2], kind: 1, rough: 0.8 }).box(0, high + 0.13, 0, w + 0.02, 0.07, w + 0.02, 0.02);
      k.paint({ c: BUFF[1], kind: 1, rough: 0.8 }).turn([[w * 0.68, high + 0.16], [w * 0.66, high + 0.2], [0.09, high + 0.47], [0.05, high + 0.5]], [0, 0, 0], 4, Math.PI / 4, Math.PI * 2 + Math.PI / 4);
      k.paint({ c: BUFF[3], kind: 1, rough: 0.8 }).turn([[0.05, high + 0.48], [0.075, high + 0.52], [0.11, high + 0.58], [0.115, high + 0.64], [0.085, high + 0.71], [0.03, high + 0.745], [0.001, high + 0.75]], [0, 0, 0], 12);
    }
  });
};
