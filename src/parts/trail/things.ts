import { dye, IRON, lit, type Kit } from "../hub/kit";
import type { Paint, V } from "../hub/soup";

export const BARK: Paint = { c: "#6e543c", k: [2, 0.86, 0.45, 0.8], wash: 0.3 };
export const PALE: Paint = { c: "#927a5c", k: [2, 0.84, 0.35, 0.8], wash: 0.28 };
const DARK: Paint = { c: "#4a3727", k: [2, 0.8, 0.4, 0.8], wash: 0.25 }, CANE: Paint = { c: "#a08a52", k: [2, 0.62, 0.2, 0.6], wash: 0.3 }, ROPE: Paint = { c: "#a8906a", k: [2, 0.95, 0, 0.6] }, HOOP = dye("#4b4641", 0.6, 0.5, 0.7);
const mix = (a: V, b: V, f: number, up = 0): V => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f + up, a[2] + (b[2] - a[2]) * f];
const far = (a: V, b: V) => Math.hypot(b[0] - a[0], b[2] - a[2]);

const post = (k: Kit, p: V, r: number, h: number, paint = BARK) => k.ware.paint(paint).turn([[r * 1.06, -0.05], [r, 0.3], [r * 0.95, h - 0.03], [r * 0.7, h], [0.001, h + 0.012]], p, 8, { sharp: 0.6, whole: true });
export const log = (k: Kit, pts: V[]) => {
  const s = k.ware;
  pts.forEach((p, i) => {
    post(k, p, 0.085, 1.12);
    const n = pts[i + 1];
    if (!n) return;
    for (const y of [0.42, 0.9]) s.paint(PALE).tube([mix(p, n, -0.03, y + (s.r() - 0.5) * 0.05), mix(p, n, 0.5, y), mix(p, n, 1.03, y + (s.r() - 0.5) * 0.05)], 0.046, 6);
    if (s.fine === 1) for (const y of [0.42, 0.9]) s.paint(ROPE).hoop(0.095, 0.012, [p[0], p[1] + y, p[2]], "y", 9, 3);
  });
};
export const rail = (k: Kit, pts: V[]) => {
  const s = k.ware;
  pts.forEach((p, i) => {
    s.paint(BARK).box([0.13, 1.16, 0.13], [p[0], p[1] + 0.56, p[2]], 0.012); s.box([0.17, 0.045, 0.17], [p[0], p[1] + 1.16, p[2]], 0.01);
    const n = pts[i + 1];
    if (!n) return;
    const l = far(p, n), yaw = Math.atan2(-(n[2] - p[2]), n[0] - p[0]), m = mix(p, n, 0.5);
    k.put(m[0], m[1], m[2], yaw, () => {
      s.paint(PALE).box([l - 0.1, 0.05, 0.14], [0, 1.08, 0], 0.01); s.paint(BARK).box([l - 0.12, 0.08, 0.045], [0, 0.98, 0], 0.006); s.box([l - 0.12, 0.08, 0.045], [0, 0.14, 0], 0.006);
      const c = Math.max(2, Math.round(l / (s.fine < 0.2 ? 0.5 : 0.15)));
      for (let j = 0; j < c; j++) s.box([0.035, 0.8, 0.035], [-l / 2 + 0.06 + ((l - 0.12) * (j + 0.5)) / c, 0.56, 0], 0);
    });
  });
};
export const bamboo = (k: Kit, pts: V[]) => {
  const s = k.ware;
  pts.forEach((p, i) => {
    post(k, p, 0.07, 1.5, DARK);
    const n = pts[i + 1];
    if (!n) return;
    const l = far(p, n), c = Math.max(2, Math.round(l / (s.fine < 0.2 ? 0.3 : 0.085)));
    for (let j = 0; j < c; j++) { const h = 1.28 + s.r() * 0.16, q = mix(p, n, (j + 0.5) / c); s.paint(CANE).tube([[q[0], q[1], q[2]], [q[0], q[1] + h, q[2]]], s.fine < 0.2 ? 0.07 : 0.036, 5); }
    for (const y of [0.4, 1.08]) s.paint(DARK).tube([mix(p, n, 0, y), mix(p, n, 1, y)], 0.03, 5);
  });
};
export const gate = (k: Kit, a: V, b: V) => {
  const s = k.ware, l = far(a, b), yaw = Math.atan2(-(b[2] - a[2]), b[0] - a[0]), m = mix(a, b, 0.5), n = Math.max(1, Math.round(l / 2.2)), w = l / n;
  k.put(m[0], m[1], m[2], yaw, () => {
    for (let i = 0; i <= n; i++) post(k, [-l / 2 + i * w, 0, 0], 0.13, 2.05);
    for (let i = 0; i < n; i++) {
      const x = -l / 2 + (i + 0.5) * w, t = w - 0.34, c = s.fine < 0.2 ? 2 : Math.round(t / 0.17);
      for (let j = 0; j < c; j++) s.paint(PALE).box([t / c - 0.012, 1.6 + s.r() * 0.06, 0.04], [x - t / 2 + (t * (j + 0.5)) / c, 0.9, 0], 0.004);
      for (const y of [0.35, 1.45]) for (const e of [-1, 1]) s.paint(DARK).box([t, 0.12, 0.035], [x, y, e * 0.038], 0.005);
      if (s.fine > 0.2) for (const e of [-1, 1]) s.paint(DARK).box([Math.hypot(t, 1), 0.1, 0.03], [x, 0.9, e * 0.036], 0.004, [0, 0, Math.atan2(0.98, t)]);
    }
  });
};

export const barrel = (k: Kit) => {
  const s = k.ware, side = (y: number) => 0.25 + 0.055 * (1 - ((y - 0.44) / 0.44) ** 2);
  s.paint({ c: "#7d5b3b", k: [2, 0.7, 0.4, 0.75], wash: 0.3 }).turn([0, 0.14, 0.3, 0.44, 0.58, 0.74, 0.88].map((y): [number, number] => [side(y), y]), [0, 0, 0], 18, { whole: true });
  s.paint(DARK).turn([[side(0.88), 0.88], [0.225, 0.885], [0.222, 0.85], [0.001, 0.85]], [0, 0, 0], 18, { sharp: 0.3, whole: true });
  for (const y of [0.06, 0.24, 0.64, 0.82]) s.paint(HOOP).turn([[side(y - 0.022) + 0.002, y - 0.022], [side(y) + 0.007, y - 0.018], [side(y) + 0.007, y + 0.018], [side(y + 0.022) + 0.002, y + 0.022]], [0, 0, 0], 18, { sharp: 0.4, whole: true });
};
export const crate = (k: Kit) => {
  const s = k.ware;
  s.paint(PALE);
  for (const e of [-1, 1]) for (let j = 0; j < 4; j++) { const y = 0.1 + j * 0.15; s.box([0.74, 0.135, 0.022], [0, y, e * 0.29], 0.004); s.box([0.022, 0.135, 0.56], [e * 0.36, y, 0], 0.004); }
  s.paint(DARK); for (const x of [-0.33, 0.33]) for (const z of [-0.305, 0.305]) s.box([0.07, 0.62, 0.022], [x, 0.32, z], 0.004);
  s.paint(PALE); for (let j = 0; j < 4; j++) s.box([0.78, 0.024, 0.145], [0, 0.635, -0.23 + j * 0.153], 0.004);
};
export const lamp = (k: Kit) => {
  const s = k.ware, top = 3.05;
  post(k, [0, 0, 0], 0.095, top);
  s.paint(DARK).box([0.95, 0.09, 0.09], [0.32, top - 0.26, 0], 0.01); s.box([0.6, 0.06, 0.06], [0.24, top - 0.52, 0], 0.008, [0, 0, 0.75]);
  s.paint(IRON).tube([[0.7, top - 0.3, 0], [0.7, top - 0.42, 0]], 0.012, 4);
  k.put(0.7, top - 0.84, 0, 0, () => {
    s.paint(IRON).turn([[0.03, -0.03], [0.12, 0], [0.12, 0.035], [0.1, 0.045]], [0, 0, 0], 10, { sharp: 0.4 });
    s.paint(lit("#f3c98a", 0.35)).turn([[0.085, 0.04], [0.105, 0.14], [0.085, 0.27]], [0, 0, 0], 10, { whole: true });
    s.paint(IRON).turn([[0.09, 0.27], [0.15, 0.275], [0.08, 0.35], [0.05, 0.42], [0.001, 0.43]], [0, 0, 0], 10, { sharp: 0.4 });
    for (let j = 0; j < 4; j++) { const a = (j / 4) * 6.283; s.tube([[Math.cos(a) * 0.105, 0.03, Math.sin(a) * 0.105], [Math.cos(a) * 0.125, 0.15, Math.sin(a) * 0.125], [Math.cos(a) * 0.1, 0.28, Math.sin(a) * 0.1]], 0.007, 3); }
  });
};
export const torch = (k: Kit) => {
  const s = k.ware;
  for (let j = 0; j < 3; j++) { const a = j * 2.094; s.paint(CANE).tube([[Math.cos(a) * 0.075, -0.05, Math.sin(a) * 0.075], [Math.cos(a) * 0.045, 1.5, Math.sin(a) * 0.045], [Math.cos(a) * 0.06, 2.35, Math.sin(a) * 0.06]], 0.036, 6); }
  for (const y of [0.35, 1.2, 2.1]) for (const e of [0, 0.03, 0.06]) s.paint(ROPE).hoop(0.095, 0.014, [0, y + e, 0], "y", 10, 3);
  s.paint(CANE).turn([[0.05, 2.28], [0.12, 2.42], [0.16, 2.6], [0.145, 2.6], [0.1, 2.44]], [0, 0, 0], 10, { sharp: 0.4, whole: true });
  s.paint(lit("#f0b25e", 0.4)).turn([[0.09, 2.46], [0.12, 2.6], [0.1, 2.74], [0.04, 2.82], [0.001, 2.84]], [0, 0, 0], 10, { whole: true });
  s.paint(DARK).turn([[0.2, 2.82], [0.19, 2.86], [0.09, 2.98], [0.001, 3.03]], [0, 0, 0], 8, { sharp: 0.4, whole: true });
  for (let j = 0; j < 4; j++) { const a = (j / 4) * 6.283 + 0.4; s.paint(DARK).tube([[Math.cos(a) * 0.15, 2.58, Math.sin(a) * 0.15], [Math.cos(a) * 0.17, 2.84, Math.sin(a) * 0.17]], 0.014, 4); }
};
export const settle = (k: Kit) => {
  const s = k.ware;
  for (const x of [-0.72, 0.72]) { s.paint(BARK); for (const z of [-0.2, 0.2]) post(k, [x, 0, z], 0.055, z < 0 ? 0.9 : 0.42); s.paint(BARK).tube([[x, 0.36, -0.26], [x, 0.36, 0.26]], 0.045, 6); }
  for (let j = 0; j < 3; j++) s.paint(PALE).box([1.8, 0.055, 0.145], [0, 0.435, -0.15 + j * 0.155], 0.012);
  for (const y of [0.62, 0.8]) s.paint(PALE).box([1.8, 0.13, 0.045], [0, y, -0.225], 0.012, [-0.1, 0, 0]);
};
export const bin = (k: Kit) => {
  const s = k.ware, w = 0.56;
  s.paint(DARK).box([w, 0.92, w], [0, 0.5, 0], 0.006);
  for (const f of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) k.put(0, 0, 0, f, () => {
    for (let j = 0; j < 4; j++) s.paint(PALE).box([0.142, 0.66, 0.024], [-0.225 + j * 0.15, 0.4, w / 2 + 0.012], 0.005);
    s.paint(BARK).box([w + 0.07, 0.08, 0.035], [0, 0.76, w / 2 + 0.02], 0.006); s.box([w + 0.07, 0.08, 0.035], [0, 0.1, w / 2 + 0.02], 0.006);
    s.paint(dye("#15110d", 0.85, 0, 0)).box([0.36, 0.13, 0.012], [0, 0.88, w / 2 + 0.002], 0);
  });
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.paint(BARK).box([0.075, 1, 0.075], [(x * w) / 2, 0.5, (z * w) / 2], 0.008);
  s.paint(PALE); for (let j = 0; j < 4; j++) s.box([0.72, 0.04, 0.172], [0, 1.02, -0.264 + j * 0.176], 0.008);
};
