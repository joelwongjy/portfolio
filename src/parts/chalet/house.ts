import { pace } from "../../core/pace";
import type { P } from "../../core/plan";
import { range, type Soup, type V } from "../moat/kit";
import { FLOOR, GLOW, METAL, STEEL, WET } from "../stations/mats";
import { plate } from "./print";
import { BACK, EAST, EAVE, EDGE, GATE, GATES, LEVEL, MOUTH, PATH, POSTS, RAIL, REAR, RIDGE, SIGN, slope, WEST } from "./plan";

const PLAIN: P = [-999, 0], OAK = "#4a2f1f", DARK = "#2f1f16", PLASTER = "#d8ccb2", IRON = "#1d2023", RED = "#9a2f25", GREEN = "#41594a", CREAM = "#d9cfb8", BLUE = "#3f6076", GOLD = "#c39a48", STONE = ["#8d8a83", "#7a776f", "#a09a8d", "#6e6f6d", "#958c7c"];
const wood = (k: Soup, c = OAK, vary = 0.22) => k.paint({ c, kind: METAL, rough: 0.74, vary });
const mix = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const flat = (k: Soup, pts: V[], tris: number[]) => k.mesh(pts, pts.map(() => PLAIN), tris);

const shingles = (k: Soup, low: P, high: P, x0: number, x1: number, step = 0.21, row = 0.27) => {
  const long = Math.hypot(high[0] - low[0], high[1] - low[1]), rows = Math.round(long / row), nz = -(high[1] - low[1]) / long, ny = Math.abs(high[0] - low[0]) / long, side = Math.sign(low[0] - high[0]), off = (p: P, h: number): P => [p[0] - nz * h * side, p[1] + ny * h];
  for (let j = 0; j < rows; j++) {
    const a = mix(low, high, j / rows), b = mix(low, high, Math.min(1, (j + 1.35) / rows));
    for (let x = x0 - (j % 2) * step * 0.5; x < x1 - 0.02;) {
      const w = step * (0.72 + k.r() * 0.56), u = Math.max(x, x0), v = Math.min(x + w, x1), lift = 0.034 + k.r() * 0.014, drop = (k.r() - 0.5) * 0.035;
      x += w;
      if (v - u < 0.03) continue;
      const m = mix(a, b, drop), [p, q, r] = [off(m, lift), off(b, 0.006), off(m, 0)];
      k.paint({ c: ["#4d6455", "#5a6e5c", "#445a4f", "#66705c", "#53604f"][Math.floor(k.r() * 5)], kind: WET, rough: 0.92, vary: 0.24 });
      flat(k, [[u + 0.004, p[1], p[0]], [v - 0.004, p[1], p[0]], [v - 0.004, q[1], q[0]], [u + 0.004, q[1], q[0]], [u + 0.004, r[1], r[0]], [v - 0.004, r[1], r[0]]], side > 0 ? [0, 1, 2, 0, 2, 3, 4, 5, 1, 4, 1, 0] : [0, 2, 1, 0, 3, 2, 4, 1, 5, 4, 0, 1]);
    }
  }
};
const lantern = (k: Soup, x: number, y: number, z: number) => k.put(x, y, z, 0, () => {
  k.paint({ c: IRON, kind: STEEL, rough: 0.5, vary: 0 }).turn([[0.012, 0.34], [0.012, 0.22], [0.13, 0.13], [0.115, 0.12]], [0, 0, 0], 6); k.turn([[0, -0.2], [0.06, -0.18], [0.085, -0.15]], [0, 0, 0], 6);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.bar([Math.sin(a) * 0.08, -0.16, Math.cos(a) * 0.08], [Math.sin(a) * 0.112, 0.12, Math.cos(a) * 0.112], 0.012, 0.012); }
  k.paint({ c: "#ffca80", kind: GLOW, rough: 0.4, vary: 0 }).turn([[0.07, -0.15], [0.1, 0.12]], [0, 0, 0], 6);
});
const flower = (k: Soup, x: number, y: number, s: number, c: string, z: number) => { for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, p = (d: number, q: number): V => [x + Math.sin(a + q) * d, y + Math.cos(a + q) * d, z]; k.paint({ c, kind: METAL, vary: 0.1 }); flat(k, [p(s * 0.2, 0), p(s * 0.75, -0.34), p(s, 0), p(s * 0.75, 0.34)], [0, 1, 2, 0, 2, 3]); } k.paint({ c: GOLD, kind: METAL, vary: 0 }); flat(k, range(6).slice(0, 6).map((t): V => [x + Math.sin(t * 6.283) * s * 0.24, y + Math.cos(t * 6.283) * s * 0.24, z + 0.002]), [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]); };

const post = (k: Soup, x: number, z: number, top: number) => {
  wood(k, STONE[1]).box(x, LEVEL + 0.15, z, 0.34, 0.3, 0.34, 0.03);
  wood(k, DARK, 0.1).box(x, (LEVEL + top) / 2, z, 0.19, top - LEVEL, 0.19, 0.015);
  k.paint({ c: RED, kind: METAL, vary: 0.06 }).box(x, 1.36, z, 0.215, 0.07, 0.215, 0.01); k.paint({ c: GOLD, kind: METAL, vary: 0 }).box(x, 1.43, z, 0.22, 0.025, 0.22);
  k.paint({ c: RED, kind: METAL, vary: 0.06 }).box(x, 2.42, z, 0.225, 0.09, 0.225, 0.012);
  wood(k, DARK, 0.1);
  for (const s of [-1, 1]) k.tube([[x + s * 0.08, top - 0.72, z], [x + s * 0.24, top - 0.52, z], [x + s * 0.4, top - 0.26, z], [x + s * 0.62, top - 0.05, z]], 0.05, 5, 5);
};
const iron = (k: Soup, x0: number, x1: number, z: number, y = LEVEL, along: (t: number) => V = (t) => [x0 + (x1 - x0) * t, y, z]) => {
  const a = along(0), b = along(1), long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.round(long / 0.125)), up = (t: number, h: number): V => { const p = along(t); return [p[0], p[1] + h, p[2]]; };
  k.paint({ c: IRON, kind: METAL, rough: 0.42, vary: 0.05 });
  for (const [h, w] of [[1.04, 0.055], [0.86, 0.022], [0.12, 0.03]]) k.bar(up(0, h), up(1, h), w, h > 1 ? 0.035 : 0.022);
  for (let i = 0; i <= n; i++) k.bar(up(i / n, 0.12), up(i / n, i % 2 ? 0.86 : 1.03), 0.016, 0.016);
  for (let i = 0; i + 2 <= n; i += 2) { const [p, m, q] = [i / n, (i + 1) / n, (i + 2) / n]; k.tube([up(p, 0.78), up(m, 0.68), up(q, 0.78)], 0.009, 4, 4); k.turn([[0, -0.028], [0.022, 0], [0, 0.028]], up(m, 0.68), 5); }
  for (const t of [0, 1]) { const p = up(t, 0.52); k.box(p[0], p[1], p[2], 0.045, 1.04, 0.045); }
};
export const gateLeaf = (k: Soup) => iron(k, 0, GATE * 2 - 0.05, 0, 0);

const stones = (k: Soup, x0: number, x1: number, y0: number, y1: number, z: number, deep: number, cap = true) => {
  for (let y = y0; y < y1 - 0.04;) {
    const h = Math.min(y1 - y, 0.17 + k.r() * 0.16);
    for (let x = x0; x < x1 - 0.02;) { let w = 0.22 + k.r() * 0.42; if (x1 - x - w < 0.2) w = x1 - x; k.paint({ c: STONE[Math.floor(k.r() * 5)], kind: WET, rough: 0.95, vary: 0.3 }).box(x + w / 2, y + h / 2, z + (k.r() - 0.5) * 0.05, w - 0.018, h - 0.018, deep, 0.035); x += w; }
    y += h;
  }
  k.paint({ c: "#5a564e", kind: WET, vary: 0 }).box((x0 + x1) / 2, (y0 + y1) / 2 - 0.02, z, x1 - x0 - 0.04, y1 - y0 - 0.04, deep - 0.07);
  if (cap) for (let x = x0; x < x1 - 0.05;) { const w = Math.min(x1 - x, 0.6 + k.r() * 0.4); k.paint({ c: STONE[2], kind: WET, vary: 0.2 }).box(x + w / 2, y1 + 0.04, z, w - 0.012, 0.09, deep + 0.1, 0.02); x += w; }
};
const boards = (k: Soup, x0: number, x1: number, y0: number, top: (x: number) => number, z: number, c = OAK) => { for (let x = x0; x < x1 - 0.02;) { const w = Math.min(x1 - x, 0.15 + k.r() * 0.06), a = top(x), b = top(x + w); wood(k, c, 0.3); const d = z + 0.02 + k.r() * 0.01; flat(k, [[x + 0.005, y0, d], [x + w - 0.005, y0, d], [x + w - 0.005, b, d], [x + 0.005, a, d]], [0, 1, 2, 0, 2, 3]); x += w; } };
const windowAt = (k: Soup, x: number, y: number, z: number) => {
  k.paint({ c: "#141a1f", kind: STEEL, rough: 0.14, vary: 0 }).box(x, y, z + 0.03, 0.86, 1.0, 0.03);
  k.paint({ c: CREAM, kind: METAL, vary: 0.05 });
  for (const s of [-1, 1]) { k.box(x + s * 0.45, y, z + 0.06, 0.08, 1.12, 0.08); k.box(x, y + s * 0.53, z + 0.06, 0.98, 0.08, 0.08); }
  k.box(x, y, z + 0.055, 0.045, 1.0, 0.04); k.box(x, y + 0.14, z + 0.055, 0.86, 0.04, 0.04);
  for (const s of [-1, 1]) {
    const u = x + s * 0.75;
    k.paint({ c: GREEN, kind: METAL, vary: 0.08 }).box(u, y, z + 0.06, 0.44, 1.1, 0.04);
    k.paint({ c: CREAM, kind: METAL, vary: 0 }); for (const h of [-0.52, 0, 0.52]) k.box(u, y + h, z + 0.084, 0.44, 0.03, 0.012);
    flower(k, u, y + 0.27, 0.15, RED, z + 0.086); flower(k, u, y - 0.27, 0.15, CREAM, z + 0.086);
  }
  wood(k, DARK, 0.1).box(x, y - 0.68, z + 0.17, 1.2, 0.2, 0.24);
  for (let i = 0; i < 46; i++) { const c = k.r(), s = 0.045 + k.r() * 0.05; k.paint({ c: c < 0.5 ? "#4b6b34" : c < 0.85 ? "#b3271f" : "#d8584a", kind: METAL, vary: 0.3 }).turn([[0, -s * 0.6], [s, 0], [0, s * 0.7]], [x - 0.56 + k.r() * 1.12, y - 0.58 + k.r() * 0.2 * (c < 0.5 ? 0.7 : 1), z + 0.09 + k.r() * 0.2], 5); }
};

const deck = (k: Soup, print: Soup) => {
  const xs = range(9, WEST, EAST), zs = range(2, BACK, EDGE);
  for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) k.paint({ c: "#77736b", kind: FLOOR, rough: 0.8, vary: 0.12 }).sheet([xs[i] + 0.006, xs[i + 1] - 0.006], [zs[j] + 0.006, zs[j + 1] - 0.006], (x, z) => [x, LEVEL, z], { uv: () => PLAIN, flip: true });
  k.paint({ c: "#4e4b46", kind: WET, vary: 0 }).box((WEST + EAST) / 2, LEVEL - 0.21, (BACK + EDGE) / 2, EAST - WEST, 0.4, EDGE - BACK);
  for (let x = WEST; x < EAST - 0.1; x += 2.32) plate(print, "strip", (u, v) => [x + 1.16 + u, LEVEL + 0.006, EDGE - 0.15 - v], Math.min(2.32, EAST - x), 0.24);
  k.paint({ c: "#77736b", kind: FLOOR, rough: 0.85, vary: 0 });
  const n = 7, left = (t: number): P => mix(mix(PATH[0], PATH[1], 0), PATH[2], t), right = (t: number): P => mix(PATH[5], PATH[3], t);
  for (let i = 0; i < n; i++) { k.paint({ c: "#7d786e", kind: FLOOR, rough: 0.85, vary: 0.14 }); k.sheet([0, 0.5, 1], [i / n + 0.002, (i + 1) / n - 0.002], (u, t) => { const [x, z] = mix(left(t), right(t), u); return [x, slope(x) + 0.004, z]; }, { uv: () => PLAIN }); }
  k.paint({ c: "#4e4b46", kind: WET, vary: 0 }).sheet([0, 1], range(n), (u, t) => { const [x, z] = mix(left(t), right(t), u); return [x, slope(x) - 0.012, z]; }, { uv: () => PLAIN });
  for (const e of [left, right]) k.paint({ c: STONE[2], kind: WET, vary: 0.1 }).sheet(range(n), [0, 1], (t, v) => { const [x, z] = e(t); return [x, v ? slope(x) + 0.004 : -0.3, z]; }, { uv: () => PLAIN });
};
const roof = (k: Soup) => {
  const x0 = WEST - 0.6, x1 = EAST + 0.6;
  for (const [low, high] of [[EAVE, RIDGE], [REAR, RIDGE]] as [P, P][]) {
    shingles(k, low, high, x0, x1);
    wood(k, "#5c4433", 0.1).sheet([x0, x1], [0, 1], (x, t) => { const p = mix(low, high, t); return [x, p[1] - 0.02, p[0]]; }, { uv: () => PLAIN });
    for (let x = x0 + 0.1; x < x1; x += 0.68) { const [a, b] = [mix(low, high, 0.01), mix(low, high, 0.97)]; wood(k, DARK, 0.12).bar([x, a[1] - 0.09, a[0]], [x, b[1] - 0.09, b[0]], 0.08, 0.13); }
    wood(k, GREEN, 0.05).bar([x0, low[1] - 0.03, low[0]], [x1, low[1] - 0.03, low[0]], 0.05, 0.16);
  }
  k.paint({ c: "#45564a", kind: WET, vary: 0.05 }).tube([[x0, RIDGE[1] + 0.03, RIDGE[0]], [x1, RIDGE[1] + 0.03, RIDGE[0]]], 0.07, 7);
  for (const z of [RAIL - 0.12, BACK + 0.1]) wood(k, DARK, 0.05).bar([WEST, 3.33, z], [EAST, 3.33, z], 0.18, 0.24);
  for (const x of POSTS) wood(k, DARK, 0.1).bar([x, 3.5, BACK + 0.1], [x, 3.5, RAIL - 0.12], 0.14, 0.18);
  for (const x of [x0, x1]) for (const low of [EAVE, REAR]) { const s = x === x0 ? -1 : 1; wood(k, CREAM, 0.05).bar([x + s * 0.03, low[1] + 0.02, low[0]], [x + s * 0.03, RIDGE[1] + 0.02, RIDGE[0]], 0.045, 0.2); }
};
const gable = (k: Soup, print: Soup) => {
  const cx = GATES[1], half = 3.1, z = EAVE[0] - 0.12, base = 3.42, peak = 5.75, inner = (peak - RIDGE[1]) / 1, deep = RIDGE[0] - inner, top = (x: number) => base + (peak - base) * (1 - Math.abs(x - cx) / half);
  k.paint({ c: PLASTER, kind: WET, rough: 0.9, vary: 0 }); flat(k, [[cx - half, base, z], [cx + half, base, z], [cx, peak, z]], [0, 1, 2]);
  wood(k, DARK, 0.08).bar([cx - half - 0.2, base, z + 0.05], [cx + half + 0.2, base, z + 0.05], 0.14, 0.2);
  for (const s of [-1, 1]) {
    wood(k, DARK, 0.08).bar([cx + s * 1.55, base, z + 0.03], [cx + s * 1.55, top(cx + 1.55), z + 0.03], 0.07, 0.14);
    const eave: P = [half + 0.42, base - 0.3], at = (t: number, d: number, up = 0): V => [cx + s * eave[0] * (1 - t), eave[1] + (peak + 0.06 - eave[1]) * t + up, d];
    const rows = 13, width = z + 0.42 - deep, cols = 18;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      const d0 = z + 0.42 - (i * width) / cols, d1 = d0 - width / cols + 0.006, t0 = j / rows, t1 = Math.min(1, (j + 1.3) / rows), jog = k.r() * 0.02;
      if (at(t0, 0)[1] < EAVE[1] + ((EAVE[0] - (d0 + d1) / 2) / (EAVE[0] - RIDGE[0])) * (RIDGE[1] - EAVE[1]) - 0.02) continue;
      k.paint({ c: ["#4d6455", "#5a6e5c", "#445a4f", "#66705c"][Math.floor(k.r() * 4)], kind: WET, rough: 0.92, vary: 0.22 });
      const [p, q, r, u] = [at(t0, d0, 0.045 + jog), at(t0, d1, 0.045 + jog), at(t1, d1, 0.008), at(t1, d0, 0.008)];
      flat(k, [p, q, r, u, at(t0, d0), at(t0, d1)], s > 0 ? [0, 1, 2, 0, 2, 3, 4, 5, 1, 4, 1, 0] : [0, 2, 1, 0, 3, 2, 4, 1, 5, 4, 0, 1]);
    }
    wood(k, "#5c4433", 0.05); flat(k, [at(0, z + 0.4, -0.03), at(1, z + 0.4, -0.03), at(1, deep, -0.03), at(0, z - 0.4, -0.03)], [0, 1, 2, 0, 2, 3]);
    wood(k, CREAM, 0.03).bar(at(0, z + 0.44, -0.02), at(1, z + 0.44, -0.02), 0.05, 0.24);
    k.paint({ c: RED, kind: METAL, vary: 0.05 }); for (let i = 0; i < 13; i++) { const [x, y] = at((i + 0.5) / 13, 0, -0.17); k.turn([[0, -0.012], [0.07, -0.012], [0.07, 0.012], [0, 0.012]].map(([a, b]): P => [a, b]), [x, y, z + 0.44], 8); }
    flower(k, cx + s * 1.95, base + 0.34, 0.2, RED, z + 0.012); flower(k, cx + s * 0.62, base + 1.18, 0.24, BLUE, z + 0.012);
  }
  k.paint({ c: PLASTER, kind: WET, vary: 0 }); flower(k, cx, base + 1.72, 0.2, RED, z + 0.012);
  wood(k, DARK, 0.05).box(cx, base + 0.48, z + 0.09, 2.96, 0.64, 0.07, 0.02);
  plate(print, "sign", (x, y) => [cx + x, base + 0.48 + y, z + 0.13], 2.84, 0.555);
  k.paint({ c: GOLD, kind: STEEL, vary: 0 }).turn([[0, 0], [0.05, 0.05], [0.02, 0.12], [0.06, 0.2], [0.015, 0.34], [0, 0.5]], [cx, peak + 0.08, z + 0.4], 8);
};
const walls = (k: Soup, print: Soup) => {
  stones(k, WEST + 0.05, EAST, LEVEL - 0.3, 1.02, BACK, 0.3);
  boards(k, WEST + 0.05, EAST, 1.1, () => 3.3, BACK - 0.02);
  boards(k, WEST + 0.05, EAST, 1.1, () => 2.75, BACK - 0.14, "#6b4a34");
  for (const x of POSTS) wood(k, DARK, 0.08).box(x, 2.2, BACK + 0.08, 0.17, 2.25, 0.14);
  for (const x of [10.2, 12.6, 15, 17.7, 20.7]) windowAt(k, x, 2.16, BACK);
  k.put(EAST, 0, (BACK + RAIL) / 2, -Math.PI / 2, () => {
    const w = (RAIL - BACK) / 2, top = (x: number) => { const z = (BACK + RAIL) / 2 + x; return z > RIDGE[0] ? RIDGE[1] + ((z - RIDGE[0]) / (EAVE[0] - RIDGE[0])) * (EAVE[1] - RIDGE[1]) - 0.06 : RIDGE[1] + ((z - RIDGE[0]) / (REAR[0] - RIDGE[0])) * (REAR[1] - RIDGE[1]) - 0.06; };
    stones(k, -w, w, LEVEL - 0.3, 1.02, 0, 0.3); boards(k, -w, w, 1.1, top, -0.02);
    boards(k, -w, w, 1.1, top, -0.08, "#6b4a34");
    k.paint({ c: GREEN, kind: METAL, vary: 0.05 }).box(-0.2, 1.17, 0.18, 0.95, 2.05, 0.06); k.paint({ c: CREAM, kind: METAL, vary: 0 }); for (const s of [-1, 1]) k.box(-0.2 + s * 0.52, 1.2, 0.19, 0.1, 2.12, 0.1); k.box(-0.2, 2.26, 0.19, 1.14, 0.1, 0.1); flower(k, -0.2, 1.6, 0.24, RED, 0.214);
  });
  plate(print, "mind", (x, y) => [7.35 + x, 2.1 + y, BACK + 0.06], 0.74, 0.58);
  wood(k, "#6b4a34").box(18.9, LEVEL + 0.45, BACK + 0.4, 3.2, 0.06, 0.42, 0.01); for (const x of [17.6, 18.9, 20.2]) wood(k, DARK).box(x, LEVEL + 0.22, BACK + 0.4, 0.08, 0.44, 0.36);
};
const far = (k: Soup) => {
  const z = 1.72;
  k.paint({ c: CREAM, kind: METAL, rough: 0.6, vary: 0 }).box(12.6, 0.62, z, 15.8, 0.78, 0.05);
  k.paint({ c: "#b7a888", kind: METAL, vary: 0 }); for (const y of [0.22, 1.02]) k.box(12.6, y, z, 15.9, 0.07, 0.1);
  for (let i = 0; i <= 8; i++) { const x = 4.8 + i * 1.95; k.paint({ c: "#34403d", kind: METAL, vary: 0.05 }).box(x, 0.62, z, 0.14, 1.24, 0.14); k.turn([[0.12, 0], [0.13, 0.05], [0.06, 0.12], [0, 0.14]], [x, 1.24, z], 8); }
  const kinds = [RED, BLUE, "#2d2a28", GOLD, GREEN];
  k.put(0, 0, z - 0.03, Math.PI, () => { for (let i = 0; i < 60; i++) { const x = -(4.95 + i * 0.262), c = kinds[i % 5], y = 0.62; if (Math.abs(((-x - 4.8) / 1.95) % 1 - 0.5) > 0.44) continue; if (i % 3 === 0) { flower(k, x, y + 0.14, 0.085, c, 0); k.paint({ c, kind: METAL, vary: 0 }).box(x, y - 0.1, 0, 0.018, 0.3, 0.004); } else { k.paint({ c, kind: METAL, vary: 0 }); const s = i % 3 === 1 ? 1 : -1; flat(k, [[x - 0.05, y + s * 0.2, 0], [x + 0.05, y + s * 0.2, 0], [x + 0.014, y, 0], [x + 0.05, y - s * 0.2, 0], [x - 0.05, y - s * 0.2, 0], [x - 0.014, y, 0]], [0, 5, 1, 1, 5, 2, 2, 5, 4, 2, 4, 3]); } } });
  stones(k, 3.2, 22, -0.3, 1.15, 2.75, 0.42);
};

export const buildHouse = async (k: Soup, print: Soup) => {
  if (pace.due()) await pace.rest(); deck(k, print); if (pace.due()) await pace.rest(); roof(k); if (pace.due()) await pace.rest(); gable(k, print); if (pace.due()) await pace.rest(); walls(k, print); if (pace.due()) await pace.rest(); far(k);
  if (pace.due()) await pace.rest(); for (const x of POSTS) post(k, x, RAIL - 0.12, 3.3);
  if (pace.due()) await pace.rest(); const ends = [WEST + 0.06, ...GATES.flatMap((g) => [g - GATE, g + GATE]), EAST - 0.1];
  if (pace.due()) await pace.rest(); for (let i = 0; i < ends.length; i += 2) iron(k, ends[i], ends[i + 1], RAIL);
  if (pace.due()) await pace.rest(); iron(k, 0, 0, 0, 0, (t) => [WEST + 0.04, LEVEL, RAIL + (MOUTH - RAIL) * t]);
  if (pace.due()) await pace.rest(); for (const [a, b] of [[PATH[1], PATH[2]], [PATH[4], PATH[3]]]) iron(k, 0, 0, 0, 0, (t) => { const [x, z] = mix(a, b, t); return [x, slope(x), z]; });
  if (pace.due()) await pace.rest(); for (const x of [8.0, 12.6, 17.2, 20.8]) { wood(k, IRON, 0).bar([x, 3.42, -3.4], [x, 2.98, -3.4], 0.014, 0.014); lantern(k, x, 2.62, -3.4); }
  if (pace.due()) await pace.rest(); const [x, z] = SIGN, y = slope(x);
  if (pace.due()) await pace.rest(); k.put(x, y, z, -Math.PI / 2, () => {
    wood(k, DARK, 0.05); for (const s of [-0.62, 0.62]) k.box(s, 1.3, 0, 0.12, 2.6, 0.12); k.box(0, 2.62, 0, 1.6, 0.14, 0.16);
    for (const s of [-1, 1]) shingles(k, [s * 0.4, 2.62], [0, 2.98], -0.92, 0.92);
    wood(k, DARK, 0).box(0, 1.96, 0, 1.14, 0.9, 0.05);
    const old = print.m; print.m = k.m;
    for (const s of [-1, 1]) plate(print, "queue", (u, v) => [s * u, 1.96 + v, s * 0.03], 1.1, 0.86);
    print.m = old;
  });
};
export const buildFar = (k: Soup) => {
  for (const [low, high] of [[EAVE, RIDGE], [REAR, RIDGE]] as [P, P][]) k.paint({ c: "#53665a", kind: WET, vary: 0 }).sheet([WEST - 0.6, EAST + 0.6], [0, 1], (x, t) => { const p = mix(low, high, t); return [x, p[1] + 0.03, p[0]]; }, { uv: () => PLAIN });
  wood(k, OAK, 0).box((WEST + EAST) / 2, 2.2, BACK, EAST - WEST, 2.3, 0.2); k.paint({ c: STONE[0], kind: WET, vary: 0 }).box((WEST + EAST) / 2, 0.5, BACK, EAST - WEST, 1.1, 0.3); k.box(EAST, 0.5, (BACK + RAIL) / 2, 0.3, 1.1, RAIL - BACK); wood(k, OAK, 0).box(EAST, 2.5, (BACK + RAIL) / 2, 0.2, 2.9, RAIL - BACK);
  k.paint({ c: PLASTER, kind: WET, vary: 0 }); flat(k, [[GATES[1] - 3.1, 3.42, EAVE[0]], [GATES[1] + 3.1, 3.42, EAVE[0]], [GATES[1], 5.75, EAVE[0]]], [0, 1, 2]);
  k.paint({ c: "#77736b", kind: FLOOR, vary: 0 }).box((WEST + EAST) / 2, LEVEL - 0.2, (BACK + EDGE) / 2, EAST - WEST, 0.4, EDGE - BACK);
  for (const x of POSTS) wood(k, DARK, 0).box(x, 1.7, RAIL, 0.19, 3.2, 0.19);
  k.paint({ c: STONE[1], kind: WET, vary: 0 }).box(12.6, 0.45, 2.75, 18.8, 1.5, 0.42);
};
