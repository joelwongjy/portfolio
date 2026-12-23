import * as T from "three";

import { CELL, Leaves } from "../green/leaves";
import { cupRect, lanternRect, SIGNS, STYLES } from "./atlas";
import { cabinet } from "./desk";
import { GOLD, shape, Shape, smooth, TAU, type P, type Rect, type V } from "./kit";
import { hutPosts, HUT, railing, spot, TEA } from "./yard";

export const BIG = 8.3, OFF = 4.42, SMALL = 3.78, CUP = 2.52, TABLE = 0.12;
export const EYE: V = [0, 1.36, -0.66], WHEEL = 0.8;
const MINT = { rail: "#7fbfa6", bar: "#8fcab2", knob: "#8fcab2" };
const WIRES: [P, P][] = [[[72.62, -326.86], [56.7, -331.93]], [[70.68, -319.6], [54.42, -321.4]], [[62.33, -314.93], [66.7, -333.22]], [[72.62, -326.86], [54.42, -321.4]], [[56.7, -331.93], [70.68, -319.6]], [[54.42, -321.4], [66.7, -333.22]]];
const local = ([x, z]: P): P => [x - TEA.x, z - TEA.z];

const VINED = [0, 1, 2, 5];
const wires = () => WIRES.map(([a, b]) => {
  const [p, q] = [a, b].map((e): P => { const [x, z] = local(e), o = Math.atan2(x, z), r = Math.max(9.5, Math.hypot(x, z)), t = Math.abs(o - HUT.a) < 0.2 ? HUT.a - 0.33 : o; return [Math.sin(t) * r, Math.cos(t) * r]; });
  return { p, q, long: Math.hypot(q[0] - p[0], q[1] - p[1]), at: (t: number): V => [p[0] + (q[0] - p[0]) * t, 5.5 - 3 * t * (1 - t), p[1] + (q[1] - p[1]) * t] };
});
export const vines = (thick: number) => {
  const s = new Leaves(), r = s.r, up = new T.Vector3(0, 1, 0);
  for (const [n, w] of wires().entries()) {
    if (!VINED.includes(n)) continue;
    for (let i = 0; i < w.long * thick; i++) {
      const t = r(), clump = 0.45 + 0.55 * Math.sin(t * 23 + n * 2) ** 2, [x, y, z] = w.at(t), a = r() * TAU, far = 0.42 * clump * r() ** 0.6;
      if (r() > 0.35 + clump * 0.65) continue;
      const out = new T.Vector3(Math.cos(a), 0.35 + Math.sin(a * 2) * 0.5, Math.sin(a)).normalize(), dir = out.clone().add(new T.Vector3(r() - 0.5, r() * 0.9 - 0.75, r() - 0.5)).normalize();
      s.add({ at: [x + Math.cos(a) * far, y + 0.05 + (r() - 0.45) * 0.34 * clump, z + Math.sin(a) * far], dir, out: out.lerp(up, 0.35).normalize(), size: 0.24 + r() * 0.2, cell: CELL.elm[Math.floor(r() * 4)], tint: ["#c3c47c", "#aab068", "#d2cc86", "#94a05c"][i % 4], ao: 0.55 + r() * 0.45, flex: 0.8 });
    }
  }
  return s.build();
};
const swirl = (s: Shape, r0: number, r1: number, y: number, n: number, hues: string[], twist: number, rows = 14) => {
  for (let i = 0; i < n; i++) {
    s.lacquer(hues[i % hues.length], 0.42);
    const k = [...s.kind];
    k[3] = 0.4;
    s.sheet((u, v) => { const t = 1 - v, r = r0 + (r1 - r0) * t, a = ((i + u) * TAU) / n + twist * t ** 0.8 + 0.12 * Math.sin(t * 6); return [Math.sin(a) * r, y, Math.cos(a) * r]; }, [0, 0, 1, 3], n > 20 ? 2 : 4, rows, () => k);
  }
};
export const bigTable = (q = 1) => shape((s) => {
  swirl(s, 0.3, BIG, TABLE, 24, ["#43355c", "#7d4a72", "#6f659c", "#5b2c4c"], 1.5, 18);
  s.metal("#777b80", 0.4).turn([[BIG + 0.03, -0.05], [BIG + 0.03, TABLE + 0.004], [BIG - 0.03, TABLE + 0.004]], [0, 0, 0], 96);
  s.lacquer("#8a4f7e", 0.35).turn([[0.55, TABLE], [0.5, TABLE + 0.06], [0.0001, TABLE + 0.1]], [0, 0, 0], 32);
}, q);
export const smallTable = (q = 1) => shape((s) => {
  swirl(s, 0.2, SMALL, 0.006, 16, ["#7f76b0", "#4b3a68", "#8a4f7e", "#4b3a68"], -1.3, 14);
  s.metal("#777b80", 0.4).turn([[SMALL + 0.03, 0], [SMALL + 0.03, 0.009], [SMALL - 0.02, 0.009]], [0, 0, 0], 72);
  s.lacquer("#d8a0c4", 0.35).turn([[0.42, 0.006], [0.38, 0.05], [0.0001, 0.08]], [0, 0, 0], 28);
}, q);

const wall = smooth([[0.46, 0.1], [0.53, 0.15], [0.7, 0.29], [0.83, 0.5], [0.9, 0.76], [0.94, 1.1]], 60);
const at = (y: number) => { const i = wall.findIndex((p) => p[1] >= y); if (i <= 0) return wall[i ? wall.length - 1 : 0][0]; const [a, b] = [wall[i - 1], wall[i]]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]); };
const DOOR = 0.3, SILL = 0.42, TOP = 1.1, FOOT = 0.1;
export const cup = (i: number, q = 1) => shape((s) => {
  const c = STYLES[i], full = cupRect(i), seg = 40;
  const strip = (y0: number, y1: number, n: number, inset = 0): P[] => Array.from({ length: n + 1 }, (_, k) => { const y = y0 + ((y1 - y0) * k) / n; return [at(y) - inset, y]; });
  const uv = (a0: number, a1: number, y0: number, y1: number): Rect => { const x = (a: number) => full[0] + (full[2] - full[0]) * (a / TAU), v = (y: number) => full[1] + ((full[3] - full[1]) * (y - FOOT)) / (TOP - FOOT); return [x(a0), v(y0), x(a1), v(y1)]; };
  s.lacquer(c.body, 0.14).arc(smooth([[0.5, 0.05], [0.8, 0.06], [1.02, 0.12], [1.17, 0.19]], 6), 0, TAU, 44);
  s.lacquer("#efece6", 0.14).arc([[1.08, 0.17], [0.96, 0.115], [0.7, 0.075], [0.48, 0.07]], 0, TAU, 44);
  s.lacquer(c.rim, 0.14).arc([[1.17, 0.18], [1.2, 0.195], [1.19, 0.212], [1.16, 0.208], [1.07, 0.165]], 0, TAU, 44);
  s.lacquer(c.rim, 0.2).turn([[0.52, 0.02], [0.54, 0.06], [0.5, 0.11]], [0, 0, 0], 32);
  s.printed(0.13).arc(strip(FOOT, SILL + 0.01, 5, 0.002), 0, TAU, seg, uv(0, TAU, FOOT, SILL + 0.01));
  s.printed(0.13).arc(strip(SILL, TOP, 6), DOOR, TAU - DOOR, seg, uv(DOOR, TAU - DOOR, SILL, TOP));
  s.lacquer(c.in, 0.2).arc(strip(0.14, SILL + 0.03, 3, 0.053).reverse(), 0, TAU, 32);
  s.arc(strip(SILL, TOP, 4, 0.05).reverse(), DOOR, TAU - DOOR, 36);
  const ring = (r: number, y: number, a0: number, a1: number, n: number): V[] => Array.from({ length: n + 1 }, (_, k) => { const a = a0 + ((a1 - a0) * k) / n; return [Math.sin(a) * r, y, Math.cos(a) * r]; });
  s.lacquer(c.rim, 0.14).tube([...ring(at(SILL) - 0.02, SILL, 0, DOOR, 4), ...Array.from({ length: 6 }, (_, k): V => { const y = SILL + 0.06 + k * 0.114, r = at(y) - 0.022; return [Math.sin(DOOR) * r, y, Math.cos(DOOR) * r]; }), ...ring(0.925, TOP + 0.005, DOOR + 0.03, TAU - DOOR - 0.03, 44), ...Array.from({ length: 6 }, (_, k): V => { const y = SILL + 0.63 - k * 0.114, r = at(y) - 0.022; return [-Math.sin(DOOR) * r, y, Math.cos(DOOR) * r]; }), ...ring(at(SILL) - 0.02, SILL, -DOOR, 0, 4)], 0.036, 7, 0, false);
  s.matt("#4d4650", 0.8).arc([[0.52, 0.145], [0.0001, 0.145]], 0, TAU, 28);
  s.lacquer(c.in, 0.3).arc([[0.82, 0.56], [0.46, 0.55], [0.44, 0.52], [0.44, 0.145]], 0.62, TAU - 0.62, 30);
  for (const e of [-1, 1]) { const k = [...s.kind], a = e * 0.62; s.sheet((u, v) => { const r = 0.44 + (e > 0 ? u : 1 - u) * (0.12 + 0.25 * v); return [Math.sin(a) * r, 0.145 + v * 0.41, Math.cos(a) * r]; }, [0, 0, 1, 1], 1, 1, () => k); }
  s.metal("#a9adb0", 0.3).turn([[0.12, 0.145], [0.1, 0.17], [0.05, 0.2], [0.045, WHEEL - 0.03]], [0, 0, 0], 16);
  s.lacquer(c.rim, 0.15).at(0, 0, 0, Math.PI / 2 + 0.55, () => {
    const line = smooth([[0.91, 0.97], [1.06, 1.03], [1.23, 0.95], [1.25, 0.77], [1.13, 0.59], [0.99, 0.51], [0.83, 0.52]], 22);
    s.tube(line.map(([r, y]): V => [0, y, r]), (f) => 0.05 + 0.012 * Math.cos(f * TAU), 8, 0, true);
  });
}, q);
export const wheel = (q = 1) => shape((s) => {
  s.metal("#c9ccce", 0.24).turn([[0.0001, -0.03], [0.2, -0.026], [0.27, -0.012]], [0, 0, 0], 32);
  s.lacquer("#dcd8cf", 0.25).turn([[0.27, 0.006], [0.2, 0.012], [0.06, 0.02], [0.05, 0.04], [0.0001, 0.046]], [0, 0, 0], 32);
  s.metal("#c9ccce", 0.2).hoop(0.275, 0.018, [0, 0, 0], "y", 40, 9);
  for (let i = 0; i < 6; i++) s.lacquer(["#c8416f", "#2f9dac", "#d3a71c"][i % 3], 0.25).at(0, 0, 0, (i * TAU) / 6, () => { const k = [...s.kind]; s.sheet((u, v) => { const a = (u - 0.5) * 0.7 * (1 - v * 0.9), r = 0.07 + 0.18 * (1 - v); return [Math.sin(a) * r, 0.021 - 0.012 * (1 - v) + 0.003, Math.cos(a) * r]; }, [0, 0, 1, 1], 4, 3, () => k); });
}, q);

const paper: [P[], number][] = [
  [[[0.12, 0], [0.21, 0.09], [0.25, 0.24], [0.21, 0.39], [0.12, 0.48]], 0], [[[0.1, 0], [0.34, 0.2], [0.34, 0.24], [0.1, 0.44]], 1],
  [[[0.12, 0], [0.26, 0.1], [0.14, 0.22], [0.26, 0.34], [0.12, 0.45]], 0], [[[0.13, 0], [0.3, 0.12], [0.36, 0.2], [0.3, 0.28], [0.13, 0.4]], 1],
];
const lantern = (s: Shape, x: number, top: number, z: number, i: number, drop: number) => {
  const [side, sharp] = paper[(i * 3) % 4], line = sharp ? side : smooth(side, 8), high = side[side.length - 1][1], y = top - drop - high, big = 1.15 + ((i * 7) % 5) * 0.17;
  s.matt("#2a2422", 0.7).tube([[x, top, z], [x, y + high * big, z]], 0.006, 4, 0, false);
  s.at(x, y + high * (1 - big), z, i, () => {
    s.printed(0.85, 0.03).arc(line, 0, TAU, 12, lanternRect(i % 6));
    s.metal(GOLD).turn([[side[0][0], -0.02], [side[0][0] + 0.012, 0.012]], [0, 0, 0], 12);
    s.turn([[side[0][0] + 0.012, high - 0.012], [side[0][0], high + 0.02], [0.02, high + 0.05]], [0, 0, 0], 12);
    s.matt(["#a3361f", "#d99a2c", "#1f8f93"][i % 3], 0.9).turn([[0.008, -0.2], [0.03, -0.19], [0.014, -0.07], [0.006, -0.02]], [0, 0, 0], 6);
  }, big);
};
const bell = (s: Shape, x: number, z: number, high: number) => {
  const a = Math.atan2(-x, -z), lilac = "#b48ac4";
  s.lacquer(lilac, 0.4).tube([[x, 0, z], [x + 0.05, high * 0.3, z], [x - 0.05, high * 0.65, z + 0.04], [x, high, z]], (f) => 0.085 - 0.035 * f, 9, 16);
  s.lacquer("#8d5fa6", 0.4).tube(Array.from({ length: 40 }, (_, k): V => { const f = k / 39, q = f * 17; return [x + Math.cos(q) * 0.1, f * high * 0.92, z + Math.sin(q) * 0.1]; }), 0.018, 5, 0, false);
  s.at(x, high * 0.7, z, a, () => {
    for (const e of [-1, 1]) {
      s.lacquer(lilac, 0.4).tube([[0, 0, 0], [e * 0.2, 0.3, 0.1], [e * 0.42, 0.28, 0.2], [e * 0.45, 0.1, 0.22]], 0.02, 6, 10);
      s.glow("#e08fc2", 0.12, 0.35).turn([[0.17, -0.2], [0.13, -0.15], [0.12, -0.02], [0.07, 0.05], [0.0001, 0.07]], [e * 0.45, 0.06, 0.22], 12, { flute: 0.2, count: 6, from: -0.3, to: -0.1 });
    }
  });
};
const frond = (s: Shape, x: number, z: number, high: number, c: string, d: string) => {
  const a = Math.atan2(-x, -z);
  s.at(x, 0, z, a, () => {
    for (const e of [1, -1]) {
      s.lacquer(c, 0.45); let k = [...s.kind];
      s.sheet((u, v) => { const w = high * 0.2 * Math.sin(Math.PI * Math.min(1, v * 0.96 + 0.04)) ** 0.7 * (1 + 0.18 * Math.sin(v * 26)), sway = 0.16 * high * Math.sin(v * 2.4); return [e * (u - 0.5) * 2 * w + sway, 0.3 + v * high, e * 0.012 - 0.06 * high * v * v]; }, [0, 0, 1, 1], 6, 26, () => k);
      s.lacquer(d, 0.4); k = [...s.kind];
      for (let i = 0; i < 6; i++) { const v = 0.14 + i * 0.13, w = high * 0.14 * Math.sin(Math.PI * v); for (const q of [-1, 1]) s.tube([[0.16 * high * Math.sin(v * 2.4), 0.3 + v * high, e * 0.016 - 0.06 * high * v * v], [0.16 * high * Math.sin(v * 2.4) + q * w * 0.7, 0.36 + v * high + w * 0.5, e * 0.016 - 0.06 * high * v * v], [0.16 * high * Math.sin(v * 2.4) + q * w, 0.3 + v * high + w * 0.95, e * 0.016 - 0.06 * high * v * v]], 0.011, 4, 5, false); }
      s.tube(Array.from({ length: 12 }, (_, j): V => { const v = j / 12; return [0.16 * high * Math.sin(v * 2.4), 0.3 + v * high, e * 0.016 - 0.06 * high * v * v]; }), 0.018, 5, 0, false);
    }
  });
};

export const cupsStill = () => shape((s) => {
  s.matt("#8f8a86", 0.88, 0.1).arc([[9.12, -0.2], [9.12, 0.1], [BIG + 0.02, 0.1]], 0, TAU, 96);
  const a0 = TEA.gate + TEA.half, a1 = TEA.gate - TEA.half + TAU, n = 72;
  for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * (i + 0.5 + (row ? 0.0 : 0)) ) / n, [x, z] = spot(a, 9.0);
    s.matt(["#a39a8c", "#8f877b", "#b0a797", "#9a8f80"][(i * 3 + row * 2) % 4], 0.9, 0.2).at(x, 0.2 + row * 0.2, z, a, () => s.box([(((a1 - a0) / n) * 9.0) - 0.012, 0.188, 0.24], [0, 0, 0], 0.014));
  }
  s.matt("#b9b09f", 0.85).arc([[9.15, 0.4], [9.15, 0.46], [8.85, 0.46], [8.85, 0.4]], a0, a1, 90);
  railing(s, 9.0, a0, a1, MINT, 0.42, 0.78, 0.16);
  for (const e of [-1, 1]) { const [x, z] = spot(TEA.gate + e * TEA.half * 1.1, 9.0); bell(s, x, z, 2.7); }
  const [gx, gz] = spot(TEA.gate, 9.0);
  s.at(gx, 2.62, gz, TEA.gate, () => {
    s.lacquer("#6f3a86", 0.4).box([1.7, 0.46, 0.05], [0, 0, 0], 0.012);
    s.printed(0.45).card([0, 0, 0.0265], 1.6, 0.42, SIGNS.cups);
    s.printed(0.45).card([0, 0, -0.0265], 1.6, 0.42, SIGNS.cups, [0, Math.PI, 0]);
  });
  const posts = new Map<string, P>();
  let i = 0;
  for (const [n, w] of wires().entries()) {
    for (const e of [w.p, w.q]) posts.set(e.map((v) => v.toFixed(1)).join(), e);
    s.matt("#3a332e", 0.8).tube(Array.from({ length: 11 }, (_, k) => w.at(k / 10)), 0.016, 5, 0, false);
    if (VINED.includes(n)) for (let k = 0; k < 4; k++) s.matt(["#6a5645", "#57463a", "#7b6654", "#4d3f35"][k], 0.95, 0.2).tube(Array.from({ length: 30 }, (_, j): V => { const t = j / 29, [x, y, z] = w.at(t), q = t * (17 + k * 5) + k * 1.9, r = 0.05 + 0.05 * Math.sin(t * 11 + k * 2) ** 2; return [x + Math.cos(q) * r, y + Math.sin(q) * r + 0.02, z + Math.sin(q * 0.8) * r]; }), (f) => 0.02 + 0.014 * Math.sin(f * 9 + k) ** 2, 5, 0, false);
    const many = Math.round(w.long / 2.7);
    for (let k = 0; k < many; k++, i++) { const [x, y, z] = w.at((k + 0.6) / (many + 0.2)); lantern(s, x, y, z, i, 0.35 + ((i * 5) % 4) * 0.22); }
  }
  for (const [x, z] of posts.values()) bell(s, x, z, 5.55);
  [[0.35, 2.2], [0.62, 1.6], [1.3, 2.4], [2.0, 1.8], [2.35, 2.5], [2.9, 1.9], [3.5, 2.3], [4.15, 1.7]].forEach(([a, h], j) => { const [x, z] = spot(a, 9.45); frond(s, x, z, h, ["#b06fc0", "#c98fd0", "#6fa9b8"][j % 3], ["#7c3f94", "#8a4c9e", "#3d7486"][j % 3]); });
  const [dx, dz] = spot(HUT.desk, HUT.at);
  s.at(dx, 0, dz, HUT.desk, () => cabinet(s, "#6f4a86", "#c58fc4", false));
  for (const [x, z] of hutPosts()) s.matt("#7a5638", 0.8, 0.2).tube([[x, 0, z], [x + 0.03, 1.2, z], [x, 2.4, z]], (f) => 0.09 - 0.02 * f, 8, 8);
  const [hx, hz] = spot(HUT.a, HUT.r);
  s.at(hx, 0, hz, HUT.a, () => {
    s.matt("#6b4a30", 0.8).box([HUT.w + 0.2, 0.12, 0.1], [0, 2.4, HUT.d / 2]);
    s.box([HUT.w + 0.2, 0.12, 0.1], [0, 2.4, -HUT.d / 2]);
    for (const e of [-1, 1]) s.box([0.1, 0.12, HUT.d + 0.2], [(e * HUT.w) / 2, 2.4, 0]);
    s.matt("#a98a55", 0.95, 0.3);
    const k = [...s.kind], cap = (y0: number, y1: number, w0: number, w1: number) => {
      const f = (u: number, v: number): V => { const a = u * TAU, q = w0 + (w1 - w0) * v, sq = 1 / Math.max(Math.abs(Math.cos(a)) ** 1, Math.abs(Math.sin(a)) ** 1), m = 1 + (Math.min(sq, 1.32) - 1) * 0.9 * (1 - v); return [Math.sin(a) * q * m * 1.08 + 0.02 * Math.sin(u * 190), y0 + (y1 - y0) * v ** 0.86 + 0.02 * Math.sin(u * 130), Math.cos(a) * q * m]; };
      s.sheet(f, [0, 0, 8, 2], 64, 6, () => k);
    };
    cap(2.3, 3.5, 1.72, 0.1); cap(3.2, 3.72, 0.5, 0.02);
    s.matt("#6a5230", 0.95).arc([[1.0, 2.44], [1.7, 2.3]], 0, TAU, 32);
  });
});
