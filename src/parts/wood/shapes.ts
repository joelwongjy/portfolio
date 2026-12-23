import { random } from "../../core/tools";
import { LEAFY } from "../grove/trees";
import { hex, vary, Weave, type N3, type Shape, type Tint } from "../grove/weave";

const norm = (x: number, y: number, z: number): N3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const greens = ["#5f6e50", "#536147", "#6a7a58"].map(hex);

const turned = (seed: number, high: number, stem: number, count: number, reach: (f: number, a: number) => number): Shape => {
  const r = random(seed), w = new Weave(random(seed + 1)), rows = 34, cols = 18, id: number[][] = [], tone: Tint = greens[1];
  const at = (f: number, a: number, k = 1): N3 => { const l = reach(f, a) * k; return [Math.cos(a) * l, stem + f * high, Math.sin(a) * l]; };
  const face = (f: number, a: number): N3 => { const s = ((reach(Math.min(1, f + 0.02), a) - reach(Math.max(0, f - 0.02), a)) / (0.04 * high)); return norm(Math.cos(a), -s, Math.sin(a)); };
  for (let j = 0; j <= rows; j++) { id.push([]); for (let i = 0; i <= cols; i++) { const f = j / rows, a = ((i % cols) / cols) * 6.2832, p = at(f, a, 0.94); id[j].push(w.point(...p, ...face(f, a), 90, 1 / 0.24, vary(tone, r, 0.08), 0.5, 0, 0, 0.5, ...p, 0)); } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) w.faces.push({ rank: 0, i: [id[j][i], id[j + 1][i + 1], id[j][i + 1], id[j][i], id[j + 1][i], id[j + 1][i + 1]] });
  w.tube([0, -0.1, 0, 0.06, 0, stem + high * 0.8, 0, 0.03], 6, hex("#7a6a58"), 0, 0, 0.8);
  let most = 0; for (let j = 0; j <= rows; j++) most = Math.max(most, reach(j / rows, 0), reach(j / rows, 2));
  for (let i = 0; i < count; ) {
    const f = r(), a = r() * 6.2832, l = reach(f, a); if (r() > 0.12 + l / most) continue; i++;
    const n = face(f, a), p = at(f, a, 0.97 + r() * 0.06), t = greens[Math.floor(r() * 3)];
    w.spray({ at: p, dir: norm(n[0] * 0.5 + (r() - 0.5) * 1.4, n[1] * 0.4 + 0.5 + (r() - 0.5), n[2] * 0.5 + (r() - 0.5) * 1.4), out: n, size: 0.1 * (0.7 + r() * 0.6), cell: LEAFY.BOX[Math.floor(r() * LEAFY.BOX.length)], tint: vary(t, r, 0.2), rank: r(), ao: 0.55 + 0.45 * Math.min(1, l / most + 0.2), flex: 0.02, shine: 0.5, soft: 0.65, mid: true });
  }
  return w.build();
};

const ball = (f: number, c: number, h: number, wide: number) => { const u = (f - c) / h; return Math.abs(u) < 1 ? wide * Math.sqrt(1 - u * u) : 0; };
export const shapes = (k: number): Record<string, { shape: Shape; near: number }> => ({
  cone: { shape: turned(3, 1.75, 0.06, Math.round(1500 * k), (f) => 0.52 * (1 - f) ** 0.92 * Math.min(1, f * 14 + 0.6)), near: 8 },
  tiers: { shape: turned(5, 2.2, 0.12, Math.round(1700 * k), (f) => Math.max(0.035, ball(f, 0.2, 0.2, 0.56), ball(f, 0.56, 0.15, 0.41), ball(f, 0.86, 0.12, 0.28))), near: 9 },
  spiral: { shape: turned(8, 2.3, 0.08, Math.round(1900 * k), (f, a) => { const q = (((a / 6.2832 + f * 4.2) % 1) + 1) % 1; return Math.max(0.03, 0.6 * (1 - f) ** 0.85 * (0.52 + 0.48 * Math.sin(Math.PI * q) ** 0.7)); }), near: 9 },
});
