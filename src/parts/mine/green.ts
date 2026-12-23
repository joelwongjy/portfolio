import { random } from "../../core/tools";
import { range, type Soup } from "../moat/kit";
import type { Tree } from "../light/horizon";
import { around, DARK, SPOTS, TOWN } from "./plan";
import { flat, type Field } from "./rock";
import { PLAIN } from "./timber";

const clear = (x: number, z: number, r: number) => !around(x, z).some((i) => !DARK[i] && Math.hypot(SPOTS[i].x - x, SPOTS[i].z - z) < r) && !TOWN.some((t) => Math.hypot(t.x - x, t.z - z) < r + 1.4);
export const belt = (f: Field): Tree[] => {
  const r = random(5120), list: Tree[] = [];
  const put = (x: number, z: number, lo: number, hi: number, pine: number) => { const size = lo + r() * (hi - lo); if (clear(x, z, 2.6 + size * 0.3)) list.push({ x, z, y: Math.max(-0.2, f.height(x, z)) - 0.15, size, cell: r() < pine ? 5 : [0, 1, 2, 3, 4][Math.floor(r() * 5)] }); };
  for (let x = -158; x < -74; x += 4.6) { put(x + r() * 2, -346.5 - r() * 2.5, 9, 15, 0.7); put(x + r() * 3, -343 - r() * 2, 5, 9, 0.8); }
  for (let z = -346; z < -262; z += 5) { put(-76 - r() * 2, z + r() * 2, 8, 13, 0.6); }
  for (let z = -340; z < -218; z += 6.4) put(-156.5 + r() * 2.5, z + r() * 3, z < -300 ? 7 : 4.5, z < -300 ? 12 : 7.5, 0.8);
  for (let z = -258; z < -218; z += 5) put(-79 - r() * 4, z + r() * 2, 7, 11, 0.5);
  return list;
};
export const scrub = (s: Soup, f: Field) => {
  const r = random(377);
  const place = (n: number, room: number, high: number, make: (x: number, y: number, z: number) => void) => { for (let k = 0, tries = 0; k < n && tries < n * 60; tries++) { const x = -154 + r() * 74, z = -342 + r() * 126, y = f.height(x, z); if (flat(x, z) > 0.02 || y < 0 || y > high || Math.abs(f.height(x + 0.8, z) - y) + Math.abs(f.height(x, z + 0.8) - y) > 0.8 || !clear(x, z, room)) continue; k++; make(x, y, z); } };
  place(34, 2.6, 8, (x, y, z) => {
    const h = 1.6 + r() * 2.4, w = 0.13 + h * 0.022; s.paint({ c: ["#565f41", "#626a49", "#4e573c"][Math.floor(r() * 3)], kind: PLAIN, rough: 0.85, vary: 0.2 });
    s.put(x, y - 0.1, z, r() * 6, () => {
      s.sheet(range(12), [0, 0.05, 0.86, 0.95, 1], (u, v) => { const a = u * Math.PI * 2, k = w * (v > 0.99 ? 0.05 : v > 0.9 ? 0.72 : v < 0.04 ? 0.8 : 1) * (Math.round(u * 12) % 2 ? 0.86 : 1.06); return [Math.sin(a) * k, v * h, Math.cos(a) * k]; }, { ring: true });
      for (const e of [-1, 1]) if (r() < 0.65) { const b = h * (0.35 + r() * 0.2), t = h * (0.25 + r() * 0.2); s.tube([[e * w * 0.5, b, 0], [e * (w + 0.24), b + 0.03, 0], [e * (w + 0.36), b + 0.24, 0], [e * (w + 0.36), b + t, 0]], (v) => w * 0.68 * (v > 0.95 ? 0.35 : 1), 7, 7); }
    });
  });
  place(130, 2.1, 9, (x, y, z) => {
    const size = 0.3 + r() * 0.5, n = 11; s.paint({ c: ["#74805a", "#8a8a5e", "#5f7048", "#9a8c5c"][Math.floor(r() * 4)], kind: PLAIN, rough: 0.9, vary: 0.25 });
    s.put(x, y - 0.03, z, r() * 6, () => { for (let i = 0; i < n; i++) { const a = i * 2.4, lift = 0.35 + (i / n) * 1.05, [c, k] = [Math.cos(a), Math.sin(a)], l = size * (0.8 + r() * 0.4), at = (t: number, w: number): [number, number, number] => { const o = Math.cos(lift) * l * t; return [c * o - k * w, Math.sin(lift) * l * t - t * t * l * 0.12, k * o + c * w]; }; s.mesh([at(0, -0.035), at(0, 0.035), at(0.55, 0.045), at(0.55, -0.045), at(1, 0)], [], [0, 1, 2, 0, 2, 3, 3, 2, 4, 2, 1, 0, 3, 2, 0, 4, 2, 3]); } });
  });
};
