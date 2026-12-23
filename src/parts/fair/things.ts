import { Shape } from "three";

import { rails } from "../avenue/things";
import { BRASS, dye, lit, type Kit } from "../hub/kit";
import type { V } from "../hub/soup";

const TEAL = dye("#1e3f39", 0.42, 0.25, 0.5), BLACK = dye("#1a1c1f", 0.42, 0.25, 0.5), MINT = dye("#5c8379", 0.45, 0.2, 0.5), SKY = dye("#8db3cf", 0.4, 0.2, 0.5), GOLD = { ...BRASS, c: "#b98c35" };
export const fence = (k: Kit, pts: V[], kind: "canal" | "iron" | "mint") => {
  const s = k.ware, paint = kind === "canal" ? TEAL : kind === "mint" ? MINT : BLACK, high = 1.06, band = 0.2;
  rails(k, pts, { high: high - band, bars: 1, paint, thick: 0.012, post: 2.1, pickets: 0.115 });
  s.paint(paint);
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], l = Math.hypot(b[0] - a[0], b[2] - a[2]), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]);
    k.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, yaw, () => {
      s.box([l, 0.026, 0.05], [0, high, 0], 0);
      const n = Math.max(1, Math.round(l / 2.1)); for (let j = 0; j <= n; j++) { s.box([0.05, high + 0.05, 0.05], [-l / 2 + (l * j) / n, (high + 0.05) / 2, 0], 0); if (s.fine > 0.2) s.ball(0.034, [-l / 2 + (l * j) / n, high + 0.075, 0], 5); }
      if (s.fine < 0.2) return;
      const m = Math.max(1, Math.round(l / (s.fine === 1 ? 0.24 : 0.36)));
      for (let j = 0; j < m; j++) { const x = -l / 2 + (l * (j + 0.5)) / m, e = j % 2 ? 1 : -1; if (s.fine === 1) s.tube([[-0.11, -0.07], [-0.04, 0.055], [0.05, 0.05], [0.065, -0.02], [0.01, -0.035], [0.0, 0.01]].map(([u, v]): V => [x + u, high - band / 2 + e * v, 0]), 0.0085, 3, 0, false); else s.hoop(0.07, 0.013, [x, high - band / 2, 0], "z", 6, 3); }
    });
  }
};

export const globes = (k: Kit) => {
  const s = k.ware, top = 3.35;
  s.paint(SKY).turn([[0.2, -0.05], [0.2, 0.08], [0.17, 0.12], [0.15, 0.3], [0.17, 0.33], [0.12, 0.38], [0.085, 0.62], [0.1, 0.65], [0.06, 0.7], [0.048, top - 0.3], [0.07, top - 0.26], [0.05, top - 0.2], [0.04, top + 0.1]], [0, 0, 0], 12, { sharp: 0.5 });
  s.paint(GOLD).turn([[0.045, top + 0.08], [0.09, top + 0.14], [0.05, top + 0.2], [0.075, top + 0.3], [0.035, top + 0.38], [0.055, top + 0.5], [0.022, top + 0.58], [0.034, top + 0.68], [0.004, top + 0.86]], [0, 0, 0], 10);
  for (const e of [-1, 1]) {
    s.paint(GOLD).tube([[0, top - 0.12, 0], [e * 0.16, top - 0.2, 0], [e * 0.33, top - 0.14, 0], [e * 0.36, top - 0.02, 0]], 0.017, 5, 6);
    s.turn([[0.03, top - 0.05], [0.09, top], [0.095, top + 0.03], [0.05, top + 0.045]], [e * 0.36, 0, 0], 10);
    s.paint(lit("#f1ece0", 0.3)).ball(0.165, [e * 0.36, top + 0.19, 0], 14);
    s.paint(GOLD).tube([[0, top - 0.42, 0.03], [e * 0.36, top - 0.42, 0.03]], 0.011, 4);
    s.paint(dye(e > 0 ? "#dfe3e6" : "#2c5b95", 0.7, 0, 0.3)).slab(pennant(), 0.006, [e * 0.2, top - 1.5, 0.03], [0, 0, 0], 2);
  }
};
const pennant = () => { const p = new Shape(); p.moveTo(-0.13, 1.07); p.lineTo(-0.13, 0.12); p.lineTo(0, 0); p.lineTo(0.13, 0.12); p.lineTo(0.13, 1.07); return p; };

export const hook = (k: Kit) => {
  const s = k.ware, top = 3.3, b = 2.5, t = b + 0.36, x = 0.42;
  s.paint(MINT).turn([[0.16, -0.05], [0.16, 0.1], [0.12, 0.16], [0.11, 0.5], [0.075, 0.56], [0.06, 0.6], [0.045, top - 0.4]], [0, 0, 0], 12, { sharp: 0.5 });
  s.tube([[0, top - 0.42, 0], [0, top - 0.1, 0], [0.12, top + 0.06, 0], [0.32, top + 0.04, 0], [x, top - 0.12, 0], [x, t + 0.22, 0]], 0.022, 6, 12);
  s.tube([[0.03, 2.72, 0], [0.2, 2.86, 0], [0.12, 2.98, 0], [0.05, 2.9, 0]], 0.012, 4, 8);
  s.paint(BLACK).turn([[0.03, b - 0.05], [0.13, b - 0.02], [0.13, b + 0.01], [0.1, b + 0.02]], [x, 0, 0], 4, { sharp: 0.3, whole: true, phase: Math.PI / 4 });
  s.paint(lit("#e9e4d4", 0.3)).turn([[0.11, b], [0.19, t]], [x, 0, 0], 4, { sharp: 0.2, whole: true, phase: Math.PI / 4 });
  s.paint(BLACK); for (let j = 0; j < 4; j++) { const a = (j / 4) * Math.PI * 2 + Math.PI / 4, [c, n] = [Math.cos(a), Math.sin(a)]; s.tube([[x + c * 0.115, b, n * 0.115], [x + c * 0.195, t, n * 0.195]], 0.011, 4); }
  s.turn([[0.18, t - 0.01], [0.24, t], [0.24, t + 0.025], [0.09, t + 0.14], [0.05, t + 0.16], [0.045, t + 0.21], [0.02, t + 0.24]], [x, 0, 0], 4, { sharp: 0.3, whole: true, phase: Math.PI / 4 });
};

export const bin = (k: Kit) => {
  const s = k.ware, BROWN = dye("#5a4136", 0.5, 0.2, 0.5), LEAF = dye("#6f9a88", 0.6, 0.1, 0.4), PALE = dye("#cfc4ac", 0.6, 0.1, 0.4);
  s.paint(dye("#2e221d", 0.7, 0.2, 0.7)).box([0.64, 0.07, 0.64], [0, 0.035, 0], 0.006);
  s.paint(BROWN).box([0.66, 0.92, 0.66], [0, 0.53, 0], 0.014); s.box([0.72, 0.05, 0.72], [0, 1.005, 0], 0.012); s.box([0.58, 0.05, 0.58], [0, 1.05, 0], 0.014);
  for (const f of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) k.put(0, 0, 0, f, () => {
    s.paint(dye("#1b1512", 0.8, 0, 0)).box([0.36, 0.13, 0.006], [0, 0.87, 0.332], 0);
    if (s.fine < 0.2) return;
    s.paint(BROWN).box([0.35, 0.12, 0.012], [0, 0.872, 0.34], 0.004, [0.12, 0, 0]);
    for (const e of [-1, 1]) { s.paint(LEAF).tube([[0, 0.24, 0.334], [e * 0.1, 0.34, 0.334], [e * 0.17, 0.5, 0.334], [e * 0.09, 0.62, 0.334], [e * 0.03, 0.53, 0.334]], 0.0085, 3, s.fine === 1 ? 10 : 5); for (const [u, v] of [[0.14, 0.38], [0.19, 0.56], [0.06, 0.3]]) s.ball(0.022, [e * u, v, 0.33], 5); }
    s.paint(PALE); for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2; s.ball(0.017, [Math.cos(a) * 0.045, 0.5 + Math.sin(a) * 0.045, 0.332], 4); }
  });
};

export const gate = (k: Kit, a: V, b: V) => {
  const s = k.ware, h = 2.25, l = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(l / 2.6)), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), BOARD = { ...dye("#33463b", 0.6, 0.3, 0.6), wash: 0.2 }, STONE = dye("#94826f", 0.9, 0.1, 0.8), CAP = dye("#a89a86", 0.85, 0.1, 0.8);
  const at = (f: number): V => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
  for (let i = 0; i <= n; i += i + 2 > n && i < n ? n - i : 2) k.put(...at(i / n), yaw, () => {
    for (let j = 0; j < 9; j++) s.paint({ ...STONE, wash: 0.3 }).box([0.5 + (j % 2) * 0.03, 0.262, 0.5 + (j % 2) * 0.03], [0, 0.135 + j * 0.27, 0], s.fine === 1 ? 0.016 : 0);
    s.paint(CAP).box([0.64, 0.1, 0.64], [0, 2.48, 0], 0.02); s.turn([[0.09, 2.52], [0.12, 2.58], [0.07, 2.62], [0.16, 2.72], [0.16, 2.8], [0.08, 2.9], [0.002, 2.95]], [0, 0, 0], 12);
  });
  for (let i = 0; i < n; i++) k.put(...at((i + 0.5) / n), yaw, () => {
    const w = l / n - 0.06, m = s.fine < 0.2 ? 1 : Math.round(w / 0.16), arch = (x: number) => h - 0.42 * ((2 * x) / w) ** 2 * 0.5;
    for (let j = 0; j < m; j++) { const x = -w / 2 + (w * (j + 0.5)) / m, y = arch(x); s.paint(BOARD).box([w / m - (m > 1 ? 0.008 : 0), y - 0.08, 0.036], [x, y / 2 + 0.04, 0], 0); }
    s.paint(dye("#293a31", 0.6, 0.3, 0.6)); for (const y of [0.32, 1.72]) for (const e of [-1, 1]) s.box([w, 0.13, 0.03], [0, y, e * 0.032], 0.004);
    s.paint(BLACK); for (const y of [0.32, 1.72]) for (const e of [-1, 1]) for (const z of [-1, 1]) s.box([0.42, 0.045, 0.012], [e * (w / 2 - 0.23), y, z * 0.054], 0.003);
  });
};
