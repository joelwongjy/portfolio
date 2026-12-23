import type { V } from "../dome/soup";
import { spotAt } from "../track/loop";
import { range, type Q, type Zone } from "./bake";

const REACH = (133 * Math.PI) / 180;
export const tube = (k: Zone, from: number, to: number, low: boolean) => {
  const n = low ? 18 : 28, wide = (s: number) => Math.min(1, Math.max(0, (s - from) / 14), Math.max(0, (to - s) / 14)), ease = (t: number) => t * t * (3 - 2 * t);
  const at = (s: number, a: number): V => {
    const t = ease(wide(s)), g = a * REACH, x = Math.sin(g), y = Math.cos(g), box = Math.min(1.62 / Math.max(1e-4, Math.abs(x)), y > 0 ? 1.45 / y : 1.35 / Math.max(1e-4, -y));
    return spotAt(s, x * (box + (2.75 - box) * t), 1.3 + y * (box + (2.15 - box) * t));
  };
  k.use({ c: "#ffffff" });
  const ss = [...range(from, from + 16, 1), ...range(from + 16, to - 16, 2.2).slice(1), ...range(to - 16, to, 1).slice(1)];
  for (let i = 1; i < ss.length; i++) for (let j = 0; j < n; j++) { const [a, b] = [-1 + (2 * j) / n, -1 + (2 * (j + 1)) / n], [s, q] = [ss[i - 1], ss[i]]; k.toward(at(s, a), at(q, a), at(q, b), at(s, b), spotAt(s, 0, 1.3), [[s, a], [q, a], [q, b], [s, b]]); }
  const edge = (s: number, side: number): Q => [side * (1.62 + 0.45 * ease(wide(s))), -0.03];
  for (let i = 1; i < ss.length; i++) { const [s, q] = [ss[i - 1], ss[i]], [a, b, c, d] = [edge(s, -1), edge(q, -1), edge(q, 1), edge(s, 1)]; k.toward(spotAt(s, ...a), spotAt(q, ...b), spotAt(q, ...c), spotAt(s, ...d), spotAt(s, 0, 1.3), [[s, 10 + a[0]], [q, 10 + b[0]], [q, 10 + c[0]], [s, 10 + d[0]]]); }
};
