import { range, type Soup, type V } from "../moat/kit";
import { frame, LENGTH, point, S, side } from "./path";
import { daylight, FROM, TO } from "./rock";
import * as T from "three";

export const GAUGE = 0.42;
const TEAL = "#3f7d72", m = new T.Matrix4(), v = new T.Vector3();
const local = (s: number, x: number, y: number, z = 0): V => { frame(s, m); return v.set(x, y, z).applyMatrix4(m).toArray() as V; };
const shade = (s: number) => (s > FROM && s < TO ? 0.2 + 0.8 * daylight(s) : 1);
const PLAIN: [number, number] = [-999, 0];

export const buildRails = (k: Soup, fine: boolean) => {
  const step = fine ? 0.5 : 1.6, n = Math.ceil(LENGTH / step), vs = range(n, 0, LENGTH), sides = fine ? 8 : 4, us = range(sides, 0, 1);
  for (const e of [-1, 1]) {
    k.paint({ c: TEAL, kind: 1, rough: 0.42, vary: 0, slip: 0.5 });
    k.sheet(us, vs, (u, s) => { const a = -u * Math.PI * 2; return local(s, e * GAUGE + Math.cos(a) * 0.055, -0.055 + Math.sin(a) * 0.055); }, { ring: true, ao: (_, s) => shade(s), uv: () => PLAIN, tint: fine ? (u) => (Math.abs(u - 0.75) < 0.07 ? "#c3cac7" : TEAL) : undefined });
  }
  if (!fine) return;
  k.sheet(us, vs, (u, s) => { const a = -u * Math.PI * 2; return local(s, Math.cos(a) * 0.09, -0.31 + Math.sin(a) * 0.09); }, { ring: true, ao: (_, s) => shade(s) * 0.8, uv: () => PLAIN });
  const ties = Math.round(LENGTH / 1.05);
  for (let i = 0; i < ties; i++) {
    const s = (i * LENGTH) / ties, dim = shade(s);
    k.paint({ c: TEAL, kind: 1, rough: 0.5, ao: dim * 0.9, vary: 0.12 });
    k.bar(local(s, -GAUGE, -0.12), local(s, GAUGE, -0.12), 0.07, 0.06);
    k.bar(local(s, -GAUGE, -0.12), local(s, 0, -0.31), 0.05, 0.05); k.bar(local(s, GAUGE, -0.12), local(s, 0, -0.31), 0.05, 0.05);
    const p = point(s), wet = s > S.splash - 4 && s < S.wet + 2;
    if (s > TO - 1 || s < FROM + 1) {
      if (p.y > 0.6) { if (i % 3 === 0) for (const e of [-1, 1]) k.bar(local(s, e * 0.1, -0.3), side(s, e * 0.75, -p.y - 0.3), 0.09, 0.09); }
      else if (!wet) k.paint({ c: "#6d5a45", ao: 0.9, rough: 0.95 }).bar(local(s, -0.72, -0.22), local(s, 0.72, -0.22), 0.2, 0.14);
    } else if (i % 3 === 0) k.bar(local(s, 0, -0.3), side(s, 0, -0.75), 0.12, 0.12);
  }
  k.paint({ c: "#3b3a37", kind: 1, rough: 0.35, vary: 0 });
  const lift = range(Math.round((S.top - S.lift + 4) / 0.32), S.lift - 2, S.top + 2);
  for (const s of lift) k.put(0, 0, 0, 0, () => { const a = local(s - 0.12, 0, -0.1), b = local(s + 0.12, 0, -0.1); k.paint({ c: "#4a4844", kind: 1, rough: 0.35, ao: shade(s), vary: 0.3 }).bar(a, b, 0.06, 0.035); });
  const bed = (from: number, to: number) => k.paint({ c: "#8f8576", rough: 1, vary: 0 }).sheet([-1.15, -0.85, 0, 0.85, 1.15], range(Math.ceil((to - from) / 1), from, to), (u, s) => side(s, u, (Math.abs(u) > 1 ? -0.2 : -0.13) - Math.max(0, point(s).y - 0.2) + (((s * 7.3 + u * 3.1) % 1) - 0.5) * 0.03), { flip: true });
  bed(S.wet + 1, LENGTH + FROM - 1);
};
