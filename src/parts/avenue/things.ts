import * as T from "three";

import { area, dye, lit, RUBBER, type Kit } from "../hub/kit";
import type { Paint, V } from "../hub/soup";

export const STEEL: Paint = { c: "#aeb3b6", k: [1, 0.4, 0.08, 0.3], wash: 0.08 };
const SILVER = dye("#b4babd", 0.4, 0.1, 0.4), BIN = dye("#6c8cb4", 0.42, 0.08, 0.4), PALE = dye("#a9b3be", 0.45, 0.06, 0.4), DARK = dye("#24282d", 0.6, 0.1, 0.4), GREY = dye("#8f969b", 0.5, 0.2, 0.5);
export const BLUES = ["#1f5fb4", "#3b82c9", "#5a9fd4", "#2a6fc0"];
const ring = (n: number, f: (c: number, s: number, a: number) => void, turn = 0) => { for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2 + turn; f(Math.cos(a), Math.sin(a), a); } };
export const bar = (k: Kit, a: V, b: V, w: number, h: number) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); k.ware.at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(-d[2], d[0]), () => k.ware.box([l, h, w], [0, 0, 0], 0.004, [0, 0, Math.asin(d[1] / l)])); };

export const lamp = (k: Kit) => {
  const s = k.ware;
  s.paint(GREY).turn([[0.17, -0.02], [0.17, 0.03], [0.13, 0.05], [0.12, 0.42], [0.09, 0.46], [0.07, 0.5]], [0, 0, 0], 12, { sharp: 0.3 });
  s.turn([[0.062, 0.48], [0.05, 3.62], [0.062, 3.63], [0.062, 3.7], [0.04, 3.72]], [0, 0, 0], 10, { sharp: 0.4, whole: true });
  for (const e of [-1, 1]) {
    s.paint(GREY).tube([[0, 3.5, 0], [e * 0.2, 3.62, 0], [e * 0.34, 3.86, 0]], 0.026, 6, 5);
    s.paint(PALE).box([0.52, 0.07, 0.4], [e * 0.42, 3.94, 0], 0.012, [0, 0, e * 0.32]);
    s.paint(lit("#e9ecef", 0.25)).box([0.42, 0.012, 0.31], [e * 0.43, 3.9, 0], 0, [0, 0, e * 0.32]);
  }
};

export const bench = (k: Kit) => {
  const s = k.ware, w = 1.12, side: [number, number][] = [[0.3, 0.36], [0.31, 0.41], [0.27, 0.44], [0.12, 0.42], [-0.06, 0.415], [-0.16, 0.46], [-0.22, 0.6], [-0.27, 0.76], [-0.3, 0.86], [-0.35, 0.87]], n = s.fine === 1 ? 26 : s.mid ? 13 : 6;
  s.paint(SILVER);
  for (let j = 0; j < n; j++) {
    const x = -w + (2 * w * (j + 0.5)) / n, e = s.fine === 1 ? 0.021 : (w / n) * 0.72, pts = s.fine < 0.2 ? side.filter((_, i) => i % 3 === 0) : side;
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), up: V = [0, (a[0] - b[0]) / l, (b[1] - a[1]) / l], p = (q: [number, number], u: number, t: number) => new T.Vector3(x + u * e, q[1] - up[1] * t, q[0] - up[2] * t), top = new T.Vector3(...up), under = top.clone().negate();
      const f = [s.v(p(a, -1, 0), top, 0, 0), s.v(p(a, 1, 0), top, 0.04, 0), s.v(p(b, 1, 0), top, 0.04, l), s.v(p(b, -1, 0), top, 0, l)]; s.quad(f[0], f[1], f[2], f[3]);
      const g = [s.v(p(a, -1, 0.008), under, 0, 0), s.v(p(a, 1, 0.008), under, 0.04, 0), s.v(p(b, 1, 0.008), under, 0.04, l), s.v(p(b, -1, 0.008), under, 0, l)]; s.quad(g[0], g[1], g[2], g[3]);
    }
  }
  for (const e of [-w, 0, w]) {
    s.tube([[e, 0.02, 0.3], [e, 0.36, 0.24], [e, 0.4, 0]], 0.022, 5, 5); s.tube([[e, 0.02, -0.3], [e, 0.3, -0.16], [e, 0.41, -0.06], [e, 0.62, -0.24], [e, 0.85, -0.32]], 0.022, 5, 8);
    s.tube([[e, 0.36, 0.26], [e, 0.6, 0.27], [e, 0.65, 0.18], [e, 0.63, -0.1], [e, 0.64, -0.24]], 0.019, 5, 9);
    for (const z of [-0.3, 0.3]) s.box([0.07, 0.016, 0.1], [e, 0.008, z], 0.003);
  }
};

export const bin = (k: Kit) => {
  const s = k.ware, w = 0.6, d = 0.56, h = 1.16;
  const arch = (x: number, y0: number, y1: number, rise: number) => { const q = new T.Shape(); q.moveTo(-x / 2, y0); q.lineTo(x / 2, y0); q.lineTo(x / 2, y1); q.absellipse(0, y1, x / 2, rise, 0, Math.PI, false, 0); q.lineTo(-x / 2, y0); return q; };
  s.paint(DARK).box([w - 0.04, 0.05, d - 0.04], [0, 0.025, 0], 0.006);
  s.paint(BIN).slab(arch(w, 0.05, h - 0.17, 0.17), d, [0, 0, -d / 2], [0, 0, 0], 10);
  for (const f of [0, Math.PI]) k.put(0, 0, 0, f, () => {
    const z = d / 2 + 0.005;
    s.paint(PALE).slab(arch(w - 0.12, 0.12, 0.8, 0.015), 0.006, [0, 0, z], [0, 0, 0], 4);
    s.paint(SILVER).slab(arch(w - 0.12, 0.86, 1.0, 0.1), 0.012, [0, 0, z], [0, 0, 0], 8);
    s.paint(dye("#0c0d0f", 0.8, 0, 0)).box([0.34, 0.12, 0.008], [0, 0.94, z + 0.016], 0.002);
    if (s.fine < 1) return;
    s.paint(BIN).hoop(0.085, 0.007, [0, 0.55, z + 0.012], "z", 18, 4);
    s.turn([[0.03, 0], [0.03, 0.004], [0.001, 0.005]], [0, 0.55, z + 0.008], 10);
    s.at(0, 0.55, z + 0.012, 0, () => s.hoop(0.12, 0.005, [0, 0, 0], "x", 18, 4), 1, [0, 1.15, 0.5]);
  });
};

export const chair = (k: Kit) => {
  const s = k.ware, t = s.fine < 0.2 ? 0.0195 : s.fine < 1 ? 0.014 : 0.0105;
  s.paint(STEEL);
  s.tube([[-0.2, 0.01, -0.22], [-0.19, 0.45, -0.17], [-0.2, 0.72, -0.2], [-0.1, 0.87, -0.24], [0.1, 0.87, -0.24], [0.2, 0.72, -0.2], [0.19, 0.45, -0.17], [0.2, 0.01, -0.22]], t, 5, 16);
  if (s.fine === 1) s.tube([[-0.11, 0.45, -0.18], [-0.11, 0.68, -0.2], [0, 0.77, -0.22], [0.11, 0.68, -0.2], [0.11, 0.45, -0.18]], t * 0.8, 4, 10);
  for (const e of [-1, 1]) s.tube([[e * 0.2, 0.01, 0.2], [e * 0.17, 0.44, 0.15]], t, 5);
  s.paint(SILVER).turn([[0.0001, 0.445], [0.2, 0.445], [0.215, 0.455], [0.2, 0.468], [0.0001, 0.462]], [0, 0, 0], 14, { sharp: 0.5 });
};

export const table = (k: Kit, chairs: number) => {
  const s = k.ware;
  s.paint(STEEL).turn([[0.0001, 0.725], [0.37, 0.725], [0.385, 0.735], [0.385, 0.752], [0.37, 0.76], [0.0001, 0.76]], [0, 0, 0], 26, { sharp: 0.4 });
  s.paint(GREY).turn([[0.24, 0.0], [0.24, 0.02], [0.05, 0.05], [0.035, 0.09], [0.035, 0.7], [0.1, 0.725]], [0, 0, 0], 14, { sharp: 0.4 });
  ring(chairs, (_, __, a) => { const r = 0.66 + s.r() * 0.14, b = a + (s.r() - 0.5) * 0.35; k.put(Math.cos(b) * r, 0, Math.sin(b) * r, -Math.PI / 2 - b + (s.r() - 0.5) * 0.5, () => chair(k)); }, 0.6);
};

export const umbrella = (k: Kit, colour: string, r = 1.42) => {
  const s = k.ware, n = 8, rim = 2.14, top = 2.72, cell = area("linen", 20);
  s.paint(SILVER).turn([[0.024, 0.76], [0.024, top + 0.04], [0.045, top + 0.05], [0.03, top + 0.1], [0.001, top + 0.14]], [0, 0, 0], 8);
  if (s.fine < 1) return;
  const q = k.print;
  ring(n, (_, __, a) => {
    const step = (Math.PI * 2) / n, at = (u: number, v: number): V => { const e = a + u * step, flat = Math.cos(step / 2) / Math.cos((u - 0.5) * step), w = r * v * flat; return [Math.cos(e) * w, top - (top - rim) * v ** 1.12 - 0.05 * Math.sin(u * Math.PI) * v, Math.sin(e) * w]; };
    q.paint({ c: colour, wash: 0.16 });
    q.sheet((u, v) => at(1 - u, 0.05 + v * 0.95), cell, 4, 3, (_u, v) => [v * 0.05, a, 0.85, 0.8]);
    q.sheet((u, v) => { const p = at(1 - u, 1); return [p[0], p[1] - v * (0.09 + 0.06 * Math.abs(Math.sin(u * Math.PI * 3))), p[2]]; }, cell, 6, 1, (_u, v) => [v * 0.12, a, 0.85, 0.8]);
    s.paint(SILVER).tube([[Math.cos(a) * 0.03, top, Math.sin(a) * 0.03], [Math.cos(a) * r * 0.98, rim, Math.sin(a) * r * 0.98]], 0.008, 3, 0, false);
  });
};

export const stud = (k: Kit, at: V, yaw: number) => {
  if (k.ware.fine < 0.2) return;
  k.put(...at, yaw, () => {
    k.ware.paint(SILVER).turn([[0.092, -0.03], [0.092, 0.012], [0.07, 0.018], [0.066, 0.008]], [0, 0, 0], 14, { sharp: 0.4 });
    k.ware.paint(dye("#9da29f", 0.25, 0, 0.2)).turn([[0.068, 0.008], [0.04, 0.013], [0.0001, 0.015]], [0, 0, 0], 12);
  }, [Math.PI / 2, 0, 0]);
};

const CLOTH = ["#2b3a4e", "#5d2230", "#33363a"];
export const pram = (k: Kit, i: number) => {
  const s = k.ware, q = k.print, t = s.fine < 0.2 ? 0.02 : 0.013, cell = area("linen", 20), fold = (f: (u: number, v: number) => V, n = 1, m = 1) => q.sheet(f, cell, n, m, () => [0, 0, 0.9, 0.3]);
  s.paint(DARK);
  for (const e of [-0.25, 0.25]) {
    s.tube([[e, 1.02, 0.5], [e, 0.98, 0.4], [e, 0.45, 0.02], [e, 0.12, -0.36]], t, 5); s.tube([[e, 0.62, 0.14], [e, 0.12, 0.34]], t, 5);
    for (const z of [-0.36, 0.34]) { s.paint(RUBBER).hoop(0.085, 0.022, [e, 0.107, z], "x", 14, 5); s.paint(GREY).ball(0.03, [e, 0.107, z], 6); s.paint(DARK); }
  }
  s.paint(RUBBER).tube([[-0.25, 1.02, 0.5], [0.25, 1.02, 0.5]], 0.018, 6);
  s.paint(DARK).tube([[-0.25, 0.3, -0.22], [0.25, 0.3, -0.22]], t, 4);
  q.paint({ c: CLOTH[i], wash: 0.12 });
  fold((u, v) => [(0.5 - u) * 0.44, v < 0.5 ? 0.46 : 0.46 + (v - 0.5) * 0.84, v < 0.5 ? -0.24 + v * 0.68 : 0.1 + (v - 0.5) * 0.44], 1, 2);
  fold((u, v) => [(0.5 - u) * 0.42, 0.46 - v * 0.26, -0.24 - v * 0.08]);
  fold((u, v) => { const a = 0.35 + v * 1.75; return [(0.5 - u) * 0.5, 0.74 + Math.sin(a) * 0.36 - (2 * u - 1) ** 2 * 0.05, 0.1 + Math.cos(a) * 0.36]; }, s.fine < 0.2 ? 1 : 4, s.fine < 0.2 ? 2 : 6);
  fold((u, v) => [(0.5 - u) * 0.4, 0.24 - 0.05 * Math.sin(u * Math.PI), -0.15 + v * 0.4]);
  s.paint(dye(["#7d5a3c", "#3d5a78", "#8a8f86"][i], 0.8, 0, 0.3)).box([0.26, 0.2, 0.14], [0, 0.78, 0.44], 0.03);
};

const span = (a: V, b: V, size: number) => { const l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / size)); return Array.from({ length: n }, (_, i) => ({ yaw: Math.atan2(-(b[2] - a[2]), b[0] - a[0]), w: l / n, at: [0, 1, 2].map((j) => a[j] + ((b[j] - a[j]) * (i + 0.5)) / n) as V })); };

const FRAME = dye("#5a76a8", 0.5, 0.12, 0.45), LAVENDER = dye("#8a9ac6", 0.62, 0.06, 0.45);
export const panel = (k: Kit, a: V, b: V) => {
  const s = k.ware, h = 2.44;
  for (const q of span(a, b, 1.25)) k.put(...q.at, q.yaw, () => {
    s.paint(LAVENDER).box([q.w, h - 0.1, 0.05], [0, h / 2, 0], 0);
    s.paint(FRAME); for (const x of [-1, 1]) s.box([0.07, h, 0.08], [x * (q.w / 2 - 0.035), h / 2, 0], 0.004);
    for (const y of [0.09, h - 0.06]) s.box([q.w, 0.12, 0.085], [0, y, 0], 0.004);
    s.box([q.w + 0.02, 0.03, 0.14], [0, h + 0.015, 0], 0.004);
  });
};

const MINT = dye("#a3c6b2", 0.55, 0.16, 0.5), LEAFY = dye("#7da892", 0.55, 0.16, 0.5);
export const lattice = (k: Kit, a: V, b: V) => {
  const s = k.ware, h = 2.3;
  for (const q of span(a, b, 1.5)) k.put(...q.at, q.yaw, () => {
    const w = q.w - 0.12, x0 = -w / 2;
    s.paint(MINT); for (const x of [-1, 1]) s.box([0.12, h + 0.08, 0.12], [(x * q.w) / 2, h / 2 + 0.04, 0], 0.006);
    s.box([q.w, 0.11, 0.09], [0, h - 0.05, 0], 0.005); s.box([q.w, 0.1, 0.09], [0, 0.95, 0], 0.005); s.box([q.w, 0.16, 0.09], [0, 0.08, 0], 0.005); s.box([w, 0.76, 0.035], [0, 0.54, 0], 0);
    s.paint(LEAFY);
    if (s.fine < 0.2) { s.box([w, 1.2, 0.02], [0, 1.6, 0], 0); return; }
    const gap = s.fine === 1 ? 0.15 : 0.3, y0 = 1, y1 = h - 0.1, tall = y1 - y0;
    for (const e of [-1, 1]) for (let c = gap / 2; c < w + tall; c += gap) { const p0 = Math.max(0, c - tall), p1 = Math.min(w, c), [u0, u1] = [e > 0 ? x0 + p0 : -x0 - p0, e > 0 ? x0 + p1 : -x0 - p1]; bar(k, [u0, y0 + c - p0, e * 0.008], [u1, y0 + c - p1, e * 0.008], 0.01, 0.028); }
  });
};

export const gate = (k: Kit, a: V, b: V) => {
  const s = k.ware, h = 2.1, l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(2, 2 * Math.round(l / 5));
  for (const q of span(a, b, l / n)) k.put(...q.at, q.yaw, () => {
    s.paint(GREY); for (const x of [-1, 1]) s.box([0.07, h, 0.07], [x * (q.w / 2 - 0.04), h / 2 + 0.06, 0], 0.005);
    for (const y of [0.16, 1.15, h]) s.box([q.w - 0.1, 0.055, 0.045], [0, y, 0], 0.004);
    const m = Math.round((q.w - 0.2) / (s.fine === 1 ? 0.13 : s.mid ? 0.26 : 0.6));
    for (let j = 1; j < m; j++) s.box([0.018, h - 0.2, 0.018], [-q.w / 2 + 0.08 + ((q.w - 0.16) * j) / m, h / 2 + 0.06, 0], 0);
    s.paint(BIN).box([0.5, 0.32, 0.02], [0, 1.45, 0.04], 0.006);
    s.paint(PALE).box([0.42, 0.05, 0.006], [0, 1.52, 0.053], 0); s.box([0.3, 0.035, 0.006], [0, 1.43, 0.053], 0); s.box([0.36, 0.035, 0.006], [0, 1.37, 0.053], 0);
  });
  for (const p of [a, b]) { s.paint(PALE).box([0.42, 2.45, 0.42], [p[0], p[1] + 1.22, p[2]], 0.02, [0, Math.atan2(-(b[2] - a[2]), b[0] - a[0]), 0]); s.paint(FRAME).box([0.5, 0.08, 0.5], [p[0], p[1] + 2.49, p[2]], 0.015, [0, Math.atan2(-(b[2] - a[2]), b[0] - a[0]), 0]); }
};

export const rails = (k: Kit, pts: V[], o: { high: number; bars?: number; paint: Paint; thick: number; post: number; pickets?: number }) => {
  const s = k.ware, { high } = o, t = Math.max(o.thick, s.fine < 0.2 ? 0.0195 : s.fine < 1 ? 0.0136 : 0);
  s.paint(o.paint);
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / o.post)), at = (f: number, y: number): V => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + y, a[2] + (b[2] - a[2]) * f];
    for (let j = 0; j <= (o.bars ?? 1); j++) s.tube([at(0, high - (j * (high - 0.12)) / Math.max(1, o.bars ?? 1)), at(1, high - (j * (high - 0.12)) / Math.max(1, o.bars ?? 1))], j ? t * 0.7 : t, 5, 0, false);
    for (let j = i > 1 ? 1 : 0; j <= n; j++) s.tube([at(j / n, 0), at(j / n, high)], t, 5, 0, false);
    if (o.pickets && s.fine > 0.2) { const m = Math.round(l / (o.pickets / (s.fine === 1 ? 1 : 0.45))); for (let j = 0; j < m; j++) s.tube([at((j + 0.5) / m, 0.12), at((j + 0.5) / m, high)], s.fine === 1 ? 0.0075 : 0.0137, 3, 0, false); }
  }
};
export const PIPE = { high: 1.02, bars: 2, paint: STEEL, thick: 0.021, post: 1.6 }, SHORE = { high: 1.08, bars: 1, paint: dye("#7fa9a4", 0.45, 0.3, 0.5), thick: 0.022, post: 1.9, pickets: 0.12 }, LOW = { high: 0.62, bars: 1, paint: dye("#1b1e1c", 0.45, 0.3, 0.5), thick: 0.016, post: 1.5, pickets: 0.14 }, SEAT = { high: 0.92, bars: 1, paint: STEEL, thick: 0.02, post: 1.5, pickets: 0.13 };

export const stanchions = (k: Kit, pts: V[]) => {
  const s = k.ware;
  pts.forEach((p, i) => {
    s.paint(STEEL).turn([[0.17, 0], [0.17, 0.02], [0.05, 0.045], [0.032, 0.07], [0.032, 0.94], [0.045, 0.95], [0.045, 1.0], [0.001, 1.02]], p, 10, { sharp: 0.4 });
    const n = pts[i + 1];
    if (n) for (const y of [0.9, 0.5]) { s.paint(dye("#24344f", 0.8, 0, 0.3)); bar(k, [p[0], p[1] + y, p[2]], [n[0], n[1] + y, n[2]], 0.006, 0.05); }
  });
};

export const fountain = (k: Kit) => {
  const s = k.ware;
  s.paint(dye("#1f1b1a", 0.3, 0, 0.25)).turn([[0.93, 0], [0.92, 0.03], [0.72, 0.27], [0.6, 0.31], [0.4, 0.31]], [0, 0, 0], 40, { sharp: 0.3, whole: true });
  s.paint({ c: "#1d1613", k: [0, 0.14, 0, 0], wash: 0 }).ball(0.775, [0, 0.9, 0], 40);
};

export const kiosk = (k: Kit) => {
  const s = k.ware, w = 3.4, d = 1.9, h = 1.02, oval = (x: number, z: number, r: number) => { const q = new T.Shape(); q.moveTo(-x / 2 + r, -z / 2); q.lineTo(x / 2 - r, -z / 2); q.absarc(x / 2 - r, -z / 2 + r, r, -Math.PI / 2, 0, false); q.absarc(x / 2 - r, z / 2 - r, r, 0, Math.PI / 2, false); q.absarc(-x / 2 + r, z / 2 - r, r, Math.PI / 2, Math.PI, false); q.absarc(-x / 2 + r, -z / 2 + r, r, Math.PI, Math.PI * 1.5, false); return q; };
  const plate = (x: number, z: number, r: number, y: number, t: number) => s.slab(oval(x, z, r), t, [0, y, 0], [-Math.PI / 2, 0, 0], 6);
  s.paint(DARK); plate(w - 0.16, d - 0.16, 0.62, 0, 0.12);
  s.paint(dye("#d9dcd8", 0.4, 0.1, 0.5)); plate(w, d, 0.7, 0.12, h - 0.3);
  s.paint(dye("#3f8fa6", 0.4, 0.14, 0.5)); plate(w + 0.05, d + 0.05, 0.72, h - 0.42, 0.16);
  s.paint(SILVER); plate(w + 0.16, d + 0.16, 0.78, h - 0.18, 0.05);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { s.paint(SILVER).tube([[x * 1.28, h - 0.15, z * 0.56], [x * 1.28, 2.42, z * 0.56]], 0.032, 8); }
  s.paint(dye("#e3e4e0", 0.45, 0.1, 0.5)); plate(w + 0.7, d + 0.8, 1.0, 2.42, 0.16);
  s.paint(dye("#3f8fa6", 0.4, 0.14, 0.5)); plate(w + 0.5, d + 0.6, 0.95, 2.58, 0.1);
  s.paint(lit("#f1ead8", 0.2)); plate(w - 0.4, d - 0.3, 0.6, 2.405, 0.012);
  const y = h - 0.13;
  s.paint(DARK).box([0.34, 0.3, 0.3], [1.1, y + 0.15, 0.1], 0.02); s.paint(PALE).box([0.28, 0.2, 0.02], [1.1, y + 0.2, 0.26], 0.004);
  const tone = (c: string) => dye(c, 0.62, 0, 0.2), shades = ["#8e3b34", "#c79a45", "#3f6f9c", "#c9c2b0", "#4f7a62", "#2d3f5c"];
  for (let j = 0; j < 4; j++) for (let n = 0; n < 3 + (j % 2) * 2; n++) { s.paint(tone(shades[(j * 2 + (n >> 1)) % 6])).box([0.27, 0.028, 0.34], [-1.32 + j * 0.31 + (s.r() - 0.5) * 0.015, y + 0.016 + n * 0.031, 0.62], 0.01, [0, (s.r() - 0.5) * 0.09, 0]); }
  for (let j = 0; j < 7; j++) { const x = -1.34 + j * 0.2; s.paint(tone(shades[(j * 5 + 1) % 6])).turn([[0.062, 0], [0.082, 0.16], [0.088, 0.165], [0.088, 0.18], [0.078, 0.19], [0.03, 0.2], [0.001, 0.2]], [x, y, 0.3], 14, { sharp: 0.4 }); s.paint(SILVER).tube([[x - 0.08, y + 0.17, 0.3], [x, y + 0.26, 0.3], [x + 0.08, y + 0.17, 0.3]], 0.004, 4, 6, false); }
  for (let j = 0; j < 3; j++) { const x = 0.06 + j * 0.24; s.paint(tone(["#c9c2b0", "#8e3b34", "#3f6f9c"][j])).turn([[0.035, 0.05], [0.05, 0.12], [0.046, 0.26], [0.02, 0.37], [0.001, 0.41]], [x, y, 0.62], 12); s.paint(tone("#c79a45")); ring(3, (c, n, a) => s.box([0.07, 0.1, 0.008], [x + c * 0.055, y + 0.05, 0.62 + n * 0.055], 0, [0, -a, 0])); }
  s.paint(SILVER).turn([[0.13, 0], [0.13, 0.012], [0.014, 0.02], [0.014, 0.82], [0.001, 0.83]], [0.42, y, 0.05], 10, { sharp: 0.4 });
  for (let n = 0; n < 3; n++) ring(6, (c, q, a) => { const r = 0.15, h1 = y + 0.2 + n * 0.23, [x, z] = [0.42 + c * r, 0.05 + q * r]; if (s.fine === 1) s.paint(SILVER).tube([[0.42, h1 + 0.13, 0.05], [x, h1 + 0.13, z]], 0.003, 3, 0, false); s.paint(tone(shades[(n * 2 + Math.round(a * 2)) % 6])).box([0.085, 0.13, 0.014], [x, h1 + 0.055, z], 0.004, [0, Math.PI / 2 - a, 0]); }, n * 0.4);
  for (let j = 0; j < 5; j++) { const x = -1.25 + j * 0.32; s.paint(tone([BLUES[0], "#8e3b34", "#2d3f5c", BLUES[1], "#c9c2b0"][j])).turn([[0.095, 0], [0.097, 0.05], [0.082, 0.1], [0.045, 0.13], [0.001, 0.138]], [x, y + 0.01, -0.55], 14); s.slab(oval(0.17, 0.14, 0.06), 0.008, [x, y + 0.012, -0.66], [-Math.PI / 2, 0, 0], 5); }
};
