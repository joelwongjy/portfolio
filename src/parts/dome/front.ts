import type { Solid } from "../../core/types";
import { polar } from "./cone";
import { FACE } from "./signs";
import { lerp, Soup, type V } from "./soup";

type Q = [number, number];
const WHITE = "#efece4", SLATE = "#8f98a9", PANEL = "#a4aebd", DARK = "#2b2d34", STEEL = "#b9bcc0", GREY = "#6d7079";
const WALL = 4.3, EAVE = 5.2, DECK = 6.25, TOP = 6.75;
export const SIGN: Q = [174.25, -118.75];

const spun = (o: V, az: number) => { const a = (az * Math.PI) / 180, n: Q = [Math.sin(a), -Math.cos(a)]; return (x: number, y: number, d = 0): V => [o[0] + n[1] * x + n[0] * d, o[1] + y, o[2] - n[0] * x + n[1] * d]; };
type Frame = ReturnType<typeof spun>;

const offset = (p: Q[], d: number): Q[] => p.map((q, i) => {
  const e = (a: Q, b: Q): Q => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
  const m = i ? e(p[i - 1], q) : e(q, p[1]), n = i < p.length - 1 ? e(q, p[i + 1]) : m, k = Math.max(0.55, 1 + m[0] * n[0] + m[1] * n[1]);
  return [q[0] + ((m[0] + n[0]) * d) / k, q[1] + ((m[1] + n[1]) * d) / k];
});
const strip = (s: Soup, p: Q[], a: Q, b: Q, skip: number[] = []) => {
  const [lo, hi] = [offset(p, a[0]), offset(p, b[0])];
  let run = 0;
  for (let i = 0; i < p.length - 1; i++) {
    const l = Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]), h = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (!skip.includes(i)) s.quad([lo[i + 1][0], a[1], lo[i + 1][1]], [lo[i][0], a[1], lo[i][1]], [hi[i][0], b[1], hi[i][1]], [hi[i + 1][0], b[1], hi[i + 1][1]], [[run + l, 0], [run, 0], [run, h], [run + l, h]]);
    run += l;
  }
};
const railing = (s: Soup, p: Q[], y: number, fine = true) => {
  s.use({ c: STEEL, rough: 0.35 });
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b] = [p[i], p[i + 1]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.9));
    for (const h of [0.32, 0.6, 0.92]) s.pipe([[a[0], y + h, a[1]], [b[0], y + h, b[1]]], h > 0.9 ? 0.035 : 0.022, fine ? 5 : 4);
    for (let k = 0; k <= n; k++) { const t = k / n; s.pipe([[a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t], [a[0] + (b[0] - a[0]) * t, y + 0.92, a[1] + (b[1] - a[1]) * t]], 0.028, 4); }
  }
};
const skirt = (s: Soup, p: Q[], skip: number[] = []) => {
  s.use({ c: "#77808f", rough: 0.8, mode: 2 }); strip(s, p, [0.12, -0.1], [0.12, 0.42], skip); strip(s, p, [0.12, 0.42], [0, 0.42], skip);
  s.use({ c: PANEL, rough: 0.6, mode: 3 }); strip(s, p, [0, 0.42], [0, WALL], skip);
};
const march = (p: Q[], step: number, skip: number[], put: (at: (d: number, y: number) => V, i: number) => void) => {
  for (let i = 0; i < p.length - 1; i++) {
    if (skip.includes(i)) continue;
    const [a, b] = [p[i], p[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Q = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l], c = Math.max(1, Math.round(l / step));
    for (let k = 0; k < c; k++) { const t = (k + 0.5) / c, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; put((d, y) => [x + n[0] * d, y, z + n[1] * d], k); }
  }
};
const trims = (s: Soup, p: Q[], skip: number[]) => {
  march(p, 0.4, skip, (at) => { s.use({ c: "#b3bcc9", rough: 0.55, mode: 2 }); s.bar(at(0.02, 0.42), at(0.02, WALL), 0.06, 0.05); });
  march(p, 1.6, skip, (at) => { s.use({ c: "#4b515d", rough: 0.8 }); s.bar(at(0.122, -0.05), at(0.122, 0.42), 0.02, 0.012); });
  s.use({ c: "#7c8594", rough: 0.6, mode: 2 }); for (const y of [1.88, 4.0]) { strip(s, p, [0.07, y], [0.07, y + 0.09], skip); strip(s, p, [0.07, y + 0.09], [0, y + 0.09], skip); }
  march(p, 2.6, skip, (at) => { s.use({ c: "#2f3136", rough: 0.5 }); s.pipe([at(0.42, 0), at(0.42, 0.06)], 0.1, 10); s.use({ c: "#ffe3b0", rough: 0.4, glow: 3 }); const q = Array.from({ length: 8 }, (_, i): V => { const c = at(0.42, 0.065), a = -i * Math.PI / 4; return [c[0] + Math.cos(a) * 0.075, c[1], c[2] + Math.sin(a) * 0.075]; }); s.poly(q); });
  march(p, 2.2, [], (at) => { s.use({ c: "#8b8a86", rough: 0.8 }); s.bar(at(1.005, EAVE + 0.1), at(-0.445, TOP + 0.005), 0.018, 0.012); s.bar(at(0.01, WALL), at(1.005, EAVE), 0.018, 0.012); });
  s.use({ c: "#d6d3ca", rough: 0.5, mode: 2 }); strip(s, p, [1.06, EAVE - 0.03], [1.06, EAVE + 0.15]); strip(s, p, [1.06, EAVE + 0.15], [0.96, EAVE + 0.15]); strip(s, p, [0.98, EAVE - 0.03], [1.06, EAVE - 0.03]);
};
const brow = (s: Soup, p: Q[]) => {
  s.use({ c: SLATE, rough: 0.7, mode: 2 }); strip(s, p, [0, WALL], [1, EAVE]); strip(s, p, [1, EAVE], [1, EAVE + 0.1]);
  s.use({ c: WHITE, rough: 0.6, mode: 2 }); strip(s, p, [1, EAVE + 0.1], [-0.45, TOP]); strip(s, p, [-0.45, TOP], [-0.75, TOP]);
};
const struts = (s: Soup, a: Q, b: Q, gapped = 0) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t: Q = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: Q = [t[1], -t[0]], at = (x: number, y: number): V => [a[0] + t[0] * x + n[0] * 0.13, y, a[1] + t[1] * x + n[1] * 0.13];
  s.use({ c: WHITE, rough: 0.55 });
  const count = Math.max(1, Math.round((l - gapped) / 2.6)), w = l / count;
  for (let i = 0; i < count; i++) {
    const x = i * w, lean = i % 2 ? -0.75 : 0.75;
    s.bar(at(x + 0.12, WALL - 0.05), at(x + 0.12 + (lean > 0 ? 0 : 0.7), 0.42), 0.17, 0.14); s.bar(at(x + w - 0.12, WALL - 0.05), at(x + w - 0.12 - (lean > 0 ? 0.7 : 0), 0.42), 0.17, 0.14);
    for (const [u, y] of [[x + 0.12, WALL - 0.11], [x + w - 0.12, WALL - 0.11], [x + 0.12 + (lean > 0 ? 0 : 0.7), 0.5], [x + w - 0.12 - (lean > 0 ? 0.7 : 0), 0.5]]) {
      const o = (dx: number, dy: number, d: number): V => { const q = at(u + dx, y + dy); return [q[0] + n[0] * d, q[1], q[2] + n[1] * d]; };
      s.use({ c: "#dedbd2", rough: 0.5 }); s.bar(o(-0.17, 0, 0.09), o(0.17, 0, 0.09), 0.03, 0.26);
      s.use({ c: "#85878a", rough: 0.35 }); for (const dx of [-0.11, 0.11]) for (const dy of [-0.075, 0.075]) s.pipe([o(dx, dy, 0.1), o(dx, dy, 0.13)], 0.022, 6);
    }
    s.use({ c: WHITE, rough: 0.55 });
    s.bar(at(x + 0.05, WALL - 0.11), at(x + w - 0.05, WALL - 0.11), 0.16, 0.14); s.bar(at(x + 0.05, 0.5), at(x + w - 0.05, 0.5), 0.12, 0.12);
  }
};
const slab = (s: Soup, f: Frame, x0: number, x1: number, y0: number, y1: number, d0: number, d1: number) => s.hull([f(x0, y0, d1), f(x1, y0, d1), f(x1, y1, d1), f(x0, y1, d1)], [f(x0, y0, d0), f(x1, y0, d0), f(x1, y1, d0), f(x0, y1, d0)]);
const face = (s: Soup, f: Frame, p: Q[], d: number, box: readonly number[], w: number, h: number) => {
  const uv = (q: Q): Q => [(box[0] + (q[0] / w + 0.5) * box[2]) / 2048, 1 - (box[1] + (0.5 - q[1] / h) * box[3]) / 1024];
  for (let i = 1; i < p.length - 1; i++) s.tri(f(...p[0], d), f(...p[i], d), f(...p[i + 1], d), [uv(p[0]), uv(p[i]), uv(p[i + 1])]);
};

const GATE = spun([163.28, 0, -115.81], 22.45);
const portal = (s: Soup, lit: Soup) => {
  const f = GATE, g = (x: number, y: number, d = 0) => GATE(x + 0.6, y, d);
  const hex = (w: number, m: number, lo: number, mid: number, hi: number): Q[] => [[-w, lo], [w, lo], [m, mid], [w, hi], [-w, hi], [-m, mid]];
  const front = hex(2.85, 3.25, 4.36, 5.33, 6.3), inner = hex(2.6, 2.95, 4.52, 5.33, 6.14), back = hex(3.5, 4.4, 3.95, 5.1, 6.6);
  const D = 1.45;
  const [F, I, B] = [front.map((q) => g(...q, D)), inner.map((q) => g(...q, D - 0.16)), back.map((q) => g(...q, -0.4))];
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    s.use({ c: i === 0 ? "#1d1e23" : i === 1 || i === 5 ? DARK : i === 3 ? GREY : "#575a63", rough: 0.6, mode: 2 }); s.quad(F[i], B[i], B[j], F[j]);
    s.use({ c: "#8b8e97", rough: 0.45 }); s.quad(F[i], F[j], I[j], I[i]);
  }
  face(lit, (x, h, d = 0) => g(x, h + 5.33, d), inner.map((q): Q => [q[0], q[1] - 5.33]), D - 0.16, FACE.show, 5.9, 1.93);
  s.use({ c: WHITE, rough: 0.6 });
  for (const [x, l] of [[-2.3, 0.35], [-1.35, -0.4], [-0.7, 0.4], [0.1, -0.45], [0.75, 0.4], [1.5, -0.4], [2.4, 0.35]]) s.bar(g(x, 6.4, D - 0.5), g(x + l, 6.6, -0.1), 0.1, 0.04);
  const door = 2.6;
  s.use({ c: PANEL, rough: 0.6, mode: 3 }); s.quad(f(3.5, 0, 0.3), f(5.4, 0, -0.35), f(5.4, 4.5, -0.35), f(3.5, 4.5, 0.3)); s.quad(f(-5.4, 0, -0.2), f(-3.5, 0, 0.3), f(-3.5, 4.5, 0.3), f(-5.4, 4.5, -0.2));
  s.use({ c: "#e4e2dc", rough: 0.6, mode: 3 });
  s.quad(f(door, 0, 0.9), f(3.6, 0, 0.35), f(3.6, 4.5, 0.35), f(door, 4.5, 0.9)); s.quad(f(-3.6, 0, 0.35), f(-door, 0, 0.9), f(-door, 4.5, 0.9), f(-3.6, 4.5, 0.35)); s.quad(f(-door, 3.5, 0.9), f(door, 3.5, 0.9), f(door, 4.5, 0.9), f(-door, 4.5, 0.9));
  s.use({ c: "#7d8085", rough: 0.6 }); slab(s, f, -door, door, 0, 0.03, 0.72, 0.9);
  for (const k of [-1, 1]) {
    s.use({ c: "#c3c6ca", rough: 0.28 });
    const x = k * 2.95;
    for (const h of [0.55, 0.95]) s.pipe([f(x, h, 0.75), f(x, h, 2.4), f(x, h - 0.05, 2.5), f(x, 0, 2.5)], h > 0.9 ? 0.028 : 0.02, 7);
    for (const d of [0.95, 1.7]) s.pipe([f(x, 0, d), f(x, 0.95, d)], 0.024, 6);
    const side = spun(f(k * 4.42, 0, k > 0 ? 0.0 : 0.07), 22.45 - (k > 0 ? 18.9 : -14.7)), box = k > 0 ? FACE.one : FACE.two;
    s.use({ c: "#43464e", rough: 0.4 }); slab(s, side, -0.72, 0.72, 0.72, 2.86, -0.05, 0.12);
    s.use({ c: STEEL, rough: 0.3 }); for (const [a, b, c, d] of [[-0.74, -0.64, 0.7, 2.88], [0.64, 0.74, 0.7, 2.88], [-0.64, 0.64, 0.7, 0.8], [-0.64, 0.64, 2.78, 2.88]]) slab(s, side, a, b, c, d, 0, 0.19);
    s.use({ c: "#fff0cf", rough: 0.5, glow: 2.2 }); slab(s, side, -0.6, 0.6, 2.73, 2.77, 0.12, 0.17);
    face(lit, (u, h, d = 0) => side(u, 1.79 + h, d), [[-0.64, -0.99], [0.64, -0.99], [0.64, 0.94], [-0.64, 0.94]], 0.125, box, 1.28, 1.98);
  }
};

const tower = (s: Soup, lit: Soup) => {
  const f = spun([SIGN[0], 0, SIGN[1]], 4), y = 7.0, n = 30;
  const round = (r: number, h: number) => Array.from({ length: n }, (_, i): V => { const a = (-i / n) * Math.PI * 2; return [SIGN[0] + Math.sin(a) * r, h, SIGN[1] - Math.cos(a) * r]; });
  const drum = (r: number, a: number, b: number, c: string, mode = 0) => { s.use({ c, rough: 0.8, mode }); const [p, q] = [round(r, a), round(r, b)]; for (let i = 0; i < n; i++) { const j = (i + 1) % n; s.quad(p[i], p[j], q[j], q[i]); } s.poly(q); };
  drum(1.72, -0.05, 0.78, "#9a958b", 2); drum(1.85, 0.78, 0.98, "#35373d"); drum(1.62, 0.98, 1.16, "#e2e0da");
  s.use({ c: WHITE, rough: 0.5, mode: 2 });
  for (const k of [-1, 1]) {
    const lo: V[] = [f(k * 1.22 - 0.34, 1.14, 0.24), f(k * 1.22 + 0.34, 1.14, 0.24), f(k * 1.22 + 0.34, 1.14, -0.24), f(k * 1.22 - 0.34, 1.14, -0.24)], hi: V[] = [f(k * 0.42 - 0.31, 6.2, 0.26), f(k * 0.42 + 0.31, 6.2, 0.26), f(k * 0.42 + 0.31, 6.2, -0.26), f(k * 0.42 - 0.31, 6.2, -0.26)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(lo[i], lo[j], hi[j], hi[i]); }
  }
  slab(s, f, -0.13, 0.13, 1.1, 6.2, -0.13, 0.13); slab(s, f, -0.42, 0.42, 1.1, 1.28, -0.36, 0.36);
  const shape = (w: number, e: number, m: number, b: number): Q[] => [[-b, -e], [0, -m], [b, -e], [w, e], [0, m], [-w, e]];
  const [o, inr, mid] = [shape(2.06, 0.42, 0.78, 1.72), shape(1.62, 0.3, 0.56, 1.42), shape(2.0, 0.4, 0.74, 1.66)];
  const at = (p: Q[], d: number, dy = 0) => p.map((q) => f(q[0], y + dy + q[1], d));
  for (const side of [1, -1]) {
    const g: Frame = side > 0 ? f : spun([SIGN[0], 0, SIGN[1]], 184), O = o.map((q) => g(q[0], y + q[1], 0.52)), J = inr.map((q) => g(q[0], y + q[1], 0.36));
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; s.use({ c: i < 2 ? "#777b82" : i > 2 && i < 5 ? "#b4b9be" : "#c9cbcc", rough: 0.35 }); s.quad(O[i], O[j], J[j], J[i]); }
    face(lit, (x, h, d = 0) => g(x, y + h, d), inr, 0.36, FACE.count, 3.24, 1.12);
  }
  s.use({ c: "#a7abaf", rough: 0.4 }); s.hull(at(o, 0.52), at(o, -0.52), false);
  s.use({ c: "#ff2a45", rough: 0.4, glow: 3.2 });
  for (const d of [0.5, -0.5]) { const p = at(mid, d); for (const [i, j, k] of [[0, 1, -0.07], [1, 2, -0.07], [3, 4, 0.07], [4, 5, 0.07]]) s.bar([p[i][0], p[i][1] + k, p[i][2]], [p[j][0], p[j][1] + k, p[j][2]], 0.045); }
  s.use({ c: WHITE, rough: 0.5 }); s.hull([f(-0.8, 6.2, 0.3), f(0, 5.98, 0.3), f(0.8, 6.2, 0.3), f(0.8, 6.4, 0.3), f(-0.8, 6.4, 0.3)], [f(-0.8, 6.2, -0.3), f(0, 5.98, -0.3), f(0.8, 6.2, -0.3), f(0.8, 6.4, -0.3), f(-0.8, 6.4, -0.3)]);
  // a ring dial over the sign: hour ring, polar rod and a bead for the sun
  const dial = (tilt: number, k: number): V => { const a = (k / 28) * Math.PI * 2; return f(Math.cos(a) * 1.15, 8.75 + Math.sin(a) * 1.15 * Math.cos(tilt), Math.sin(a) * 1.15 * Math.sin(tilt)); }, turn = Array.from({ length: 29 }, (_, k) => k);
  s.use({ c: "#a4623c", rough: 0.5, mode: 7 }); s.pipe([f(0, 6.4, 0), f(0, 7.62, 0)], 0.13, 8);
  s.use({ c: "#b98f45", rough: 0.35, mode: 7 }); s.pipe(turn.map((k) => dial(0, k)), 0.075, 6); s.pipe(turn.map((k) => dial(1.25, k)), 0.06, 6);
  s.pipe([f(-0.95, 7.8, 0), f(0.95, 9.7, 0)], 0.045, 6); s.hull([f(-0.17, 8.75, 0.17), f(0, 8.58, 0.17), f(0.17, 8.75, 0.17), f(0, 8.92, 0.17)], [f(-0.17, 8.75, -0.17), f(0, 8.58, -0.17), f(0.17, 8.75, -0.17), f(0, 8.92, -0.17)]);
};

const gate = (s: Soup) => {
  const f = spun([179.1, 0, -116.4], -6);
  s.use({ c: "#e6e5e0", rough: 0.5 });
  for (const k of [-1, 1]) { slab(s, f, k * 1.75 - 0.09, k * 1.75 + 0.09, 0, 3.3, -0.09, 0.09); slab(s, f, k * 2.35 - 0.07, k * 2.35 + 0.07, 0, 2.7, -0.07, 0.07); for (let i = 0; i < 4; i++) slab(s, f, k * 2.05 - 0.24, k * 2.05 + 0.24, 0.5 + i * 0.6, 0.56 + i * 0.6, -0.04, 0.04); }
  slab(s, f, -2.6, 2.6, 2.7, 2.86, -0.1, 0.1); slab(s, f, -2.2, 2.2, 3.05, 3.17, -0.08, 0.08);
  for (const [x, h] of [[-0.22, 4.4], [0, 5], [0.22, 4.2]]) slab(s, f, x - 0.07, x + 0.07, 2.8, h, -0.06, 0.06);
  for (const [x, w] of [[-1.35, 0.62], [0, 0.78], [1.35, 0.62]]) {
    const p = (k: number, d: number): V[] => [f(x, 3.25 - w * 1.45 * k - 0.05, d), f(x + w * k, 3.2, d), f(x - w * k, 3.2, d)];
    s.use({ c: "#c5203a", rough: 0.5 }); s.hull(p(1.13, 0.13), p(1.13, 0.1)); s.use({ c: "#23348c", rough: 0.4 }); s.hull(p(1, 0.17), p(1, 0.12));
    s.use({ c: "#cdd6ff", rough: 0.5, glow: 0.5 }); s.poly([f(x - 0.1 * w, 2.9, 0.175), f(x + 0.32 * w, 2.9, 0.175), f(x + 0.1 * w, 2.72, 0.175)]);
  }
  s.use({ c: STEEL, rough: 0.35 });
  for (const k of [-1, 1]) { s.pipe([f(k * 1.6, 1, 0), f(k * 1.6, 1, -7)], 0.03, 5); s.pipe([f(k * 1.6, 0.5, 0), f(k * 1.6, 0.5, -7)], 0.02, 4); for (let i = 0; i < 5; i++) s.pipe([f(k * 1.6, 0, -i * 1.75), f(k * 1.6, 1, -i * 1.75)], 0.028, 4); }
};

const hall = (s: Soup) => {
  const a: Q = [171.2, -110.9], line: Q[] = [a, [174.6, -111.4], [178.6, -111.2], [182.4, -109.9], [185.6, -107.6]];
  s.use({ c: WHITE, rough: 0.6, mode: 2 }); strip(s, line, [0.5, 4.35], [0.35, 5.2]); strip(s, line, [0.35, 5.2], [0, 5.2]);
  s.use({ c: SLATE, rough: 0.7, mode: 2 }); strip(s, line, [-0.6, 3.75], [0.5, 4.35]);
  s.use({ c: "#4a4e58", rough: 0.8 }); strip(s, line, [-6, 3.75], [-0.6, 3.75]);
  railing(s, offset(line, 0.15), 5.2);
  s.use({ c: "#191c26", rough: 0.9 }); s.quad([187, 0, -103.2], [168, 0, -103.2], [168, 6, -103.2], [187, 6, -103.2]);
  const deep = spun([178.7, 0, -103.4], 0);
  for (let i = 0; i < 4; i++) {
    const w = 2.7 - i * 0.55, h = 1.42 - i * 0.29, y = 1.95, hex: Q[] = [[-w * 0.72, y - h], [w * 0.72, y - h], [w, y], [w * 0.72, y + h], [-w * 0.72, y + h], [-w, y]];
    s.use({ c: ["#3d63ff", "#4a7dff", "#6fa4ff", "#a8ccff"][i], rough: 0.4, glow: 1.5 + i * 0.3 });
    hex.forEach((q, k) => s.bar(deep(...q, 0.34 - i * 0.03), deep(...hex[(k + 1) % 6], 0.34 - i * 0.03), 0.07));
  }
  s.use({ c: "#55585f", rough: 0.9 }); s.quad([169.5, 0.02, -111], [185.5, 0.02, -108], [185.5, 0.9, -103.3], [169.5, 0.9, -103.3]);
  s.use({ c: "#7f8898", rough: 0.6 });
  for (const [x, z] of [[172.6, -109.6], [177.2, -109.6], [182, -108.4]]) s.pipe([[x, 0, z], [x, 3.8, z]], 0.26, 10);
  s.use({ c: "#2c3a86", rough: 0.4, glow: 1.4 }); for (let i = 0; i < 7; i++) s.bar([171 + i * 2.1, 3.66, -106.5], [172.4 + i * 2.1, 3.66, -106.5], 0.07);
  s.use({ c: WHITE, rough: 0.7, mode: 2 });
  const wing: Q[] = [[184.6, -107.2], [185.02, -106.58], [190.11, -103.74], [190.73, -97.8], [199.28, -92.37], [202.51, -94.22], [211.12, -89.1]];
  strip(s, wing, [0, 0], [0, 7]);
  s.use({ c: "#34363d", rough: 0.8 }); strip(s, wing, [-1.6, 7], [-1.6, 9.3]); strip(s, wing, [-1.6, 9.3], [2.4, 10.3]);
  s.use({ c: WHITE, rough: 0.6, mode: 2 }); strip(s, wing, [0, 7], [-1.6, 7]); strip(s, wing, [2.4, 10.3], [2.3, 10.85]); strip(s, wing, [2.3, 10.85], [-6, 11.8]);
  railing(s, offset(wing.slice(1, 5), -0.1), 7);
};

const fold = (s: Soup, f: Frame, count: number, w: number, deep: number, way: number) => {
  for (let k = 0; k < count; k++) {
    const x = way * (k - count / 2) * w, lift = 0.3 * k, t = 0.13, p = (u: number, v: number, d = 0): V => f(x + way * u * w * 1.2, lift + u * 0.72 + (1 - v) * 1.05 + d, deep * (0.5 - v));
    const turn = (q: V[]) => (way > 0 ? q : q.reverse()), q = turn([p(0, 0), p(1, 0), p(1, 1), p(0, 1)]), top = turn([p(0, 0, t), p(1, 0, t), p(1, 1, t), p(0, 1, t)]);
    s.use({ c: WHITE, rough: 0.6, mode: 2 }); s.poly(top);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; s.quad(q[i], q[j], top[j], top[i]); }
    s.use({ c: "#4a4f5a", rough: 0.75, mode: 2 }); s.poly([...q].reverse());
    const rows = 6, thick = 0.042;
    s.use({ c: "#77736a", rough: 0.75 });
    for (let r = 0; r < rows; r++) for (let i = 0; i < 2; i++) { const v = 0.05 + r * 0.118, a = i ? 0.27 : 0, b = 0.27 - a, m = i ? 0.5 : 0.05, n = i ? 0.95 : 0.5, z = turn([p(m, v + a, -0.02), p(n, v + b, -0.02), p(n, v + b + thick, -0.02), p(m, v + a + thick, -0.02)]); s.poly(z.reverse()); }
    s.use({ c: "#5a606c", rough: 0.6 });
    for (const u of [0.02, 0.98]) s.bar(p(u, 0.02, -0.07), p(u, 0.98, -0.07), 0.09, 0.14);
    s.bar(p(0.5, 0.6, -0.04), f(x + way * w * 0.56, -1.6, -deep * 0.1), 0.16);
  }
};
// the meridian mark: a stone needle that the transit instrument in the dome is set by
export const pylon = (s: Soup) => {
  const f = spun([159.4, 0, -147.2], 31), square = (rows: [number, number][]) => { for (let i = 0; i < rows.length - 1; i++) { const at = ([w, y]: [number, number]): V[] => [f(-w, y, w), f(w, y, w), f(w, y, -w), f(-w, y, -w)], [p, q] = [at(rows[i]), at(rows[i + 1])]; for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; s.quad(p[k], p[j], q[j], q[k]); } } };
  s.use({ c: "#a99f8f", rough: 0.85, mode: 2 }); square([[1.12, 0], [1.12, 0.5], [0.94, 0.56], [0.94, 1.05], [0.78, 1.15]]);
  s.use({ c: "#e9dcc2", rough: 0.75, mode: 2 }); square([[0.7, 1.12], [0.62, 4.2]]); square([[0.6, 4.9], [0.42, 11.6]]);
  s.use({ c: "#223763", rough: 0.3, mode: 8 }); square([[0.64, 4.24], [0.63, 4.86]]);
  s.use({ c: "#a4623c", rough: 0.5, mode: 7 }); square([[0.62, 4.16], [0.7, 4.18], [0.7, 4.26], [0.6, 4.28]]); square([[0.6, 4.84], [0.69, 4.86], [0.69, 4.94], [0.58, 4.98]]); square([[0.42, 11.55], [0.52, 11.6], [0.52, 11.74], [0.02, 12.9]]);
  s.use({ c: "#b98f45", rough: 0.35, mode: 7 }); s.bar(f(0, 1.15, 0.7), f(0, 4.15, 0.625), 0.07, 0.05); s.bar(f(0, 4.95, 0.6), f(0, 11.55, 0.425), 0.07, 0.05);
  s.pipe(Array.from({ length: 17 }, (_, k): V => { const a = (k / 16) * Math.PI * 2; return f(Math.cos(a) * 0.4, 13.3 + Math.sin(a) * 0.4, 0); }), 0.05, 5); s.pipe([f(0, 12.8, 0), f(0, 14.1, 0)], 0.035, 5);
};

const HIGH = 7.35, PASS: Q[] = [[141.2, -117.4], [139.8, -114.2], [138, -110.8], [131, -102.6], [124, -96.2], [115.6, -87.6], [114, -83], [115.6, -78.2], [117.4, -75.2]];
const rim = (r: number, from: number, to: number): Q[] => Array.from({ length: 9 }, (_, i) => { const p = polar(r, from + ((to - from) * i) / 8, 0); return [p[0], p[2]]; });
export const PATH: Q[] = [[142.4, -117.95], [150.3, -116.47], [154.76, -116.6], [159.5, -116.9], [167, -113.5], [169.71, -111.5], [172.6, -110.4]];
const LW = (x: number, z: number): Q => [163.28 + x * 0.92421 - z * 0.38188, -115.81 + x * 0.38188 + z * 0.92421];
const queue = (s: Soup, lit: Soup) => {
  const p3 = (x: number, y: number, z: number): V => { const q = LW(x, z); return [q[0], y, q[1]]; }, line = (...q: Q[]) => railing(s, q.map((o) => LW(...o)), DECK, false);
  s.use({ c: "#d8d4c8", rough: 0.75, mode: 2 }); for (const [a, b] of [[[14.82, 13.86], [14.82, 19]], [[14.82, 13.86], [17.58, 13.86]], [[17.58, 13.86], [17.58, 19]]] as [Q, Q][]) s.bar(p3(a[0], DECK + 0.2, a[1]), p3(b[0], DECK + 0.2, b[1]), 0.14, 0.42);
  railing(s, ([[14.82, 19], [14.82, 13.86], [17.58, 13.86], [17.58, 19]] as Q[]).map((q) => LW(...q)), DECK + 0.38, false);
  line([17.5, 19], [17.5, 25.6], [0.2, 25.6]); line([14.9, 19], [14.9, 24], [-2, 24], [-2, 33.6], [6.9, 33.6]); line([7, 27.2], [0, 27.2]); line([-2, 28.8], [5.4, 28.8]); line([7, 30.4], [0, 30.4]); line([-2, 32], [5.4, 32]); line([7, 27.2], [7, 36.6]); line([9.6, 25.6], [9.6, 36.6]);
  const T0 = DECK + 3.35, f = (x: number, z: number, y: number) => p3(x, y, z), panel = (a: Q, b: Q, y0: number, y1: number) => { s.use({ c: WHITE, rough: 0.5, mode: 3 }); s.quad(f(a[0], a[1], y0), f(b[0], b[1], y0), f(b[0], b[1], y1), f(a[0], a[1], y1)); };
  const wall = (a: Q, b: Q) => { panel(b, a, DECK, T0); s.use({ c: "#5f82a8", rough: 0.4 }); s.bar(f(a[0], a[1], T0 - 0.12), f(b[0], b[1], T0 - 0.12), 0.16, 0.26); s.use({ c: "#77808f", rough: 0.8, mode: 2 }); s.bar(f(a[0], a[1], DECK + 0.14), f(b[0], b[1], DECK + 0.14), 0.1, 0.28); };
  wall([-2.2, 39.85], [6.85, 39.85]); wall([6.85, 39.85], [6.85, 36.5]); wall([9.78, 36.5], [9.78, 44.5]); wall([-2.2, 46], [-2.2, 39.85]);
  panel([9.78, 36.5], [6.85, 36.5], T0 - 0.42, T0);
  s.use({ c: WHITE, rough: 0.6, mode: 2 }); s.quad(f(6.75, 36.3, T0), f(6.75, 44.6, T0), f(9.9, 44.6, T0), f(9.9, 36.3, T0)); s.quad(f(-2.3, 39.7, T0), f(-2.3, 47, T0), f(6.9, 47, T0), f(6.9, 39.7, T0));
  s.use({ c: WHITE, rough: 0.5, mode: 2 }); for (const [x, e] of [[6.7, -1], [9.93, 1]] as Q[]) s.hull([f(x - 0.12, 36.6, DECK), f(x - 0.12, 34.4, T0 + 0.1), f(x - 0.12, 34.4, T0 + 0.5), f(x - 0.12, 40, T0 + 0.9), f(x - 0.12, 40, DECK)], [f(x + 0.12, 36.6, DECK), f(x + 0.12, 34.4, T0 + 0.1), f(x + 0.12, 34.4, T0 + 0.5), f(x + 0.12, 40, T0 + 0.9), f(x + 0.12, 40, DECK)]), void e;
  s.quad(f(6.7, 34.4, T0 + 0.35), f(6.7, 40, T0 + 0.72), f(9.93, 40, T0 + 0.72), f(9.93, 34.4, T0 + 0.35)); s.quad(f(9.93, 34.4, T0 + 0.25), f(9.93, 40, T0 + 0.62), f(6.7, 40, T0 + 0.62), f(6.7, 34.4, T0 + 0.25));
  s.use({ c: "#ffc170", rough: 0.5, glow: 3 }); for (const z of [35, 36]) s.bar(f(7.2, z, T0 + 0.24), f(9.4, z, T0 + 0.24), 0.08, 0.05); void lit;
  fold(s, spun([...LW(6.2, 25.6)].reduce((v, q, i) => { v[i * 2] = q; return v; }, [0, DECK + 3.1, 0] as V), 22.45), 5, 3.2, 4.2, -1);
};
export const front = (s: Soup, lit: Soup) => {
  skirt(s, PATH, [0, 3]); brow(s, PATH); trims(s, PATH, [0, 3]); pylon(s);
  struts(s, PATH[1], PATH[2]); struts(s, PATH[2], PATH[3]); struts(s, PATH[4], PATH[5]); struts(s, PATH[5], PATH[6]);
  railing(s, offset(PATH, -0.6), TOP);
  portal(s, lit); tower(s, lit); gate(s); hall(s);

  const g = spun([146.4, 0, -117.2], -10.6), red = "#8e2436";
  const arch = (w: number, h: number, c: number): Q[] => [[-w, 0], [-w + 0.9 * c, h * 0.55], [-w * 0.45, h], [w * 0.62, h], [w, h * 0.72], [w, 0]];
  const [o, n] = [arch(3.9, 4.15, 0.6).map((q) => g(...q, 0.75)), arch(3.25, 3.5, 0.6).map((q) => g(...q, 0.75))], b = arch(2.7, 3, 0.6).map((q) => g(...q, -3.4)), wall = arch(4.4, 4.3, 0.6).map((q) => g(...q, 0.05));
  for (let i = 0; i < 5; i++) {
    s.use({ c: red, rough: 0.55, mode: 2 }); s.quad(o[i], n[i], n[i + 1], o[i + 1]); s.use({ c: "#7a2435", rough: 0.6 }); s.quad(wall[i], o[i], o[i + 1], wall[i + 1]);
    s.use({ c: "#451820", rough: 0.8 }); s.quad(n[i], b[i], b[i + 1], n[i + 1]);
  }
  s.use({ c: "#dcd6d2", rough: 0.6, mode: 2 }); s.poly([[-4.6, 4.15], [-4.6, 0], [-3.9, 0], [-3.36, 2.28], [-1.75, 4.15]].map(([x, y]) => g(x, y, 0.04))); s.poly([[4.6, 4.15], [2.4, 4.15], [3.9, 2.99], [3.9, 0], [4.6, 0]].map(([x, y]) => g(x, y, 0.04)));
  s.use({ c: "#ffc170", rough: 0.5, glow: 3 }); for (const [x, d] of [[-0.6, -0.4], [1.2, -0.4], [0.4, -1.8]]) { const p = g(x, 3.2, d); s.bar(p, [p[0] + 0.24, p[1], p[2]], 0.16, 0.06); }

  s.use({ c: "#c9c6bd", rough: 0.85, mode: 2 });
  const deck: Q[] = [...offset(PATH, -0.7), [178, -110.6], [185, -107], [190.11, -103.74], [190.73, -97.8], [199.28, -92.37], [202.51, -94.22], [211.12, -89.1], [186.05, -46.54], [167.87, -30.4], ...rim(32.4, 62, -30), ...PASS.slice().reverse()], over: Q[] = [...PASS, ...rim(30.4, -32, -56), [104, -70.57], [108.56, -75.55], [107.06, -100.43], [119.28, -121], [135, -119]];
  const well = [LW(14.9, 13.94), LW(14.9, 19), LW(17.5, 19), LW(17.5, 13.94)], seam = deck.reduce((b, q, i) => (Math.hypot(q[0] - well[3][0], q[1] - well[3][1]) < Math.hypot(deck[b][0] - well[3][0], deck[b][1] - well[3][1]) ? i : b), 0);
  s.flat([...deck.slice(0, seam + 1), well[3], well[2], well[1], well[0], well[3], ...deck.slice(seam)], DECK); queue(s, lit); s.flat(over, HIGH); strip(s, PASS, [0, DECK], [0, HIGH]);
  s.use({ c: "#d8d4c8", rough: 0.8, mode: 2 });
  strip(s, [[190.73, -97.8], [199.28, -92.37], [202.51, -94.22], [211.12, -89.1], [186.05, -46.54], [167.87, -30.4], [150, -18], [134, -14.5], [117, -19.5], [104.5, -34], [102, -47.5], [97.3, -53], [100.7, -64.5], [108.5, -75.5], [106.4, -87.5]], [0, 0], [0, 6.3]);

  const low = Array.from({ length: 9 }, (_, i): Q => { const p = polar(33.4, 52 - i * 13, 0); return [p[0], p[2]]; });
  railing(s, low.reverse(), DECK, false);
  fold(s, spun([172.4, 7.1, -107], 8), 4, 3.3, 5.6, -1);
  fold(s, spun([147.6, 7.1, -111.6], -9), 5, 3.1, 5.6, 1);
  const lamp = (x: number, z: number) => { s.use({ c: "#5f82a8", rough: 0.4 }); s.pipe([[x, DECK, z], [x, DECK + 4, z]], 0.07, 6); s.use({ c: "#6da5ff", rough: 0.4, glow: 1.6 }); s.pipe([[x, DECK + 1.6, z], [x, DECK + 3, z]], 0.095, 6); s.use({ c: "#c9d3dd", rough: 0.4 }); s.bar([x - 0.6, DECK + 4.05, z], [x + 0.6, DECK + 4.05, z], 0.5, 0.07); };
  lamp(151.6, -113); lamp(169.2, -109.2); lamp(158, -112);
};

const wallOf = (p: Q[]): Solid[] => p.slice(1).map((q, i) => ({ a: p[i], b: q }));
export const solids = (): Solid[] => [
  ...wallOf([[142.4, -118.3], [150.3, -116.9], [159.5, -117.4], [160.4, -118.4], [166.2, -116], [167.2, -114], [169.9, -112], [172.6, -110.9]]),
  ...[-1, 1].map((k): Solid => { const [a, b] = [GATE(k * 2.95, 0, 0.9), GATE(k * 2.95, 0, 2.5)]; return { a: [a[0], a[2]], b: [b[0], b[2]] }; }),
  { x: SIGN[0], z: SIGN[1], r: 1.95 }, { x: 159.4, z: -147.2, r: 1.45 }, { x: 181.2, z: -116.2, r: 0.45 }, { x: 177, z: -116.7, r: 0.45 }, { a: [177.3, -116.6], b: [181, -116.2] },
  ...wallOf([[185, -107], [190.4, -104]]),
];
