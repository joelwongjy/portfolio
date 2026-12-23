import * as T from "three";

import { WATER_LEVEL } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import { inside, type Path, reach, rough, type Soup, type V } from "./kit";
import { castle } from "./plan";

const GREY = ["#77736a", "#6b675f", "#807a6c", "#6f695d", "#74716a"];
const TAN = ["#85775f", "#796c57", "#8d7f67", "#6f6350", "#807259"];
type Plane = { n: T.Vector3; d: number };

const cell = (planes: Plane[], q: number): T.Vector3[] => {
  const { n, d } = planes[q], u = new T.Vector3(Math.abs(n.y) > 0.9 ? 1 : 0, Math.abs(n.y) > 0.9 ? 0 : 1, 0).cross(n).normalize(), v = n.clone().cross(u), o = n.clone().multiplyScalar(d);
  let poly = [[-9, -9], [9, -9], [9, 9], [-9, 9]].map(([a, b]) => o.clone().addScaledVector(u, a).addScaledVector(v, b));
  planes.forEach((p, i) => {
    if (i === q || poly.length < 3) return;
    poly = poly.flatMap((a, j) => {
      const b = poly[(j + 1) % poly.length], s = p.n.dot(a) - p.d, t = p.n.dot(b) - p.d, out = s <= 0 ? [a] : [];
      if (s <= 0 !== t <= 0) out.push(a.clone().lerp(b, s / (s - t)));
      return out;
    });
  });
  return poly;
};

export type Crag = { yaw: number; lean?: number; tan?: boolean; fine?: number; flat?: number };
export const shard = (k: Soup, at: V, [w, h, d]: V, o: Crag) => {
  const { lean = 0.2, fine = 2, flat = 0.55 } = o, r = () => k.r() - 0.5, seed = k.r() * 40, planes: Plane[] = [];
  const cut = (x: number, y: number, z: number, away: number) => planes.push({ n: new T.Vector3(x, y, z).normalize(), d: away });
  cut(1, r() * 0.3, r() * 0.5, w / 2); cut(-1, r() * 0.3, r() * 0.5, w / 2);
  cut(r() * 0.5, 0.05 + k.r() * 0.3, 1, d / 2); cut(r() * 0.5, r() * 0.2, -1, d / 2);
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) if (k.r() < 0.7) cut(x * d, 0.1 + k.r() * 0.5, z * w, (Math.hypot(w, d) / 2) * (0.5 + k.r() * 0.26));
  cut(r() * flat * 2, 1, r() * flat * 1.6, h * 0.93); cut(r() * 1.5, 1, 0.3 + k.r() * 0.9, h * (0.8 + k.r() * 0.12)); cut(r() * 1.6, 1, r() * 1.2, h * (0.84 + k.r() * 0.12));
  const wall = planes.length;
  cut(0, -1, 0, 0);
  const swing = lean + r() * 0.34;
  k.paint({ c: (o.tan ? TAN : GREY)[Math.floor(k.r() * 5)], vary: 0.24, rough: 0.93 });
  k.put(at[0], at[1], at[2], o.yaw + r() * 0.8, () => {
    for (let q = 0; q < wall; q++) {
      const poly = cell(planes, q);
      if (poly.length < 3) continue;
      const c = poly.reduce((s, p) => s.add(p), new T.Vector3()).multiplyScalar(1 / poly.length), pts: V[] = [], tris: number[] = [], ao: number[] = [], dark = 0.86 + k.r() * 0.2;
      const id = new Map<string, number>(), put = (p: T.Vector3) => {
        const key = `${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)}`, old = id.get(key);
        if (old !== undefined) return old;
        const ridge = rough(p.x * 5.5 + seed, p.y * 1.1, p.z * 5.5), big = rough(p.x * 1.9 + seed, p.y * 1.5, p.z * 1.9), l = Math.hypot(p.x, p.z) || 1, push = (ridge * 0.3 + big * 0.28) * Math.min(0.55, Math.min(w, d));
        pts.push([p.x + (p.x / l) * push + p.y * swing, p.y + big * 0.12 * Math.min(1, p.y * 3), p.z + (p.z / l) * push - p.y * 0.1]);
        ao.push(Math.min(1, 0.5 + (p.y / h) * 0.55 + ridge * 0.5) * dark);
        id.set(key, pts.length - 1);
        return pts.length - 1;
      };
      poly.forEach((a, i) => {
        const b = poly[(i + 1) % poly.length], g = (x: number, y: number) => put(c.clone().multiplyScalar(1 - (x + y) / fine).addScaledVector(a, x / fine).addScaledVector(b, y / fine));
        for (let x = 0; x < fine; x++) for (let y = 0; x + y < fine; y++) { tris.push(g(x, y), g(x + 1, y), g(x, y + 1)); if (x + y < fine - 1) tris.push(g(x + 1, y), g(x + 1, y + 1), g(x, y + 1)); }
      });
      k.mesh(pts, [], tris.flatMap((_, i) => (i % 3 ? [] : tris[i] === tris[i + 1] || tris[i + 1] === tris[i + 2] || tris[i] === tris[i + 2] ? [] : [tris[i], tris[i + 1], tris[i + 2]])), null, ao);
    }
  });
};

export const shelf = (k: Soup, ps: P[], yaw: number, tall: [number, number], step: number, tan = false) => {
  const xs = ps.map((p) => p[0]), zs = ps.map((p) => p[1]), low = WATER_LEVEL - 0.35;
  const dense = step * 0.82;
  for (let x = Math.min(...xs); x <= Math.max(...xs) + dense; x += dense) for (let z = Math.min(...zs); z <= Math.max(...zs) + dense; z += dense) {
    const [px, pz] = [x + (k.r() - 0.5) * dense * 0.7, z + (k.r() - 0.5) * dense * 0.7], edge = reach(px, pz, ps);
    if (!inside(px, pz, ps) && edge > 0.12) continue;
    if (inside(px, pz, castle) && reach(px, pz, castle) > 0.25) continue;
    const lift = rough(px * 0.9 + 3, pz * 0.9) + 0.5, h = Math.max(1.06 + (inside(px, pz, ps) ? edge * 0.36 : 0), tall[0] + (tall[1] - tall[0]) * Math.min(1, Math.max(0, lift * 1.9 - 0.45)) * Math.min(1, 0.55 + edge * 0.8));
    shard(k, [px, low, pz], [step * (0.7 + k.r() ** 1.5 * 1.3), h * (0.94 + k.r() * 0.22) + 0.4, step * (1.15 + k.r() * 0.7)], { yaw, lean: 0.2, tan, fine: 3, flat: 0.4 });
  }
};

export const crag = (k: Soup, path: Path, side: number, high: (s: number) => number, o: { rows: number; back: number; step: number; yaw?: number; tan?: boolean; fine?: number; out?: number }) => {
  for (let row = 0; row < o.rows; row++) {
    let s = k.r() * o.step * 0.5;
    while (s < path.length) {
      const w = o.step * (0.75 + k.r() * 0.8), grow = (row + 1) / o.rows, h = 1.02 + high(s) * (grow - 0.7 / o.rows + (k.r() - 0.5) * 0.2), p = path.at(s, side * (row * o.back - (o.out ?? 0) + (k.r() - 0.5) * 0.22), 0.6), n = path.at(s, side * (row * o.back + 1.5), 0.6);
      shard(k, [p[0], WATER_LEVEL - 0.35, p[1]], [w * 1.45, h + 0.4, o.back * 1.9 + 0.4], { yaw: o.yaw ?? Math.atan2(p[0] - n[0], p[1] - n[1]), lean: 0.1, tan: o.tan, fine: o.fine, flat: 0.24 });
      s += w * 0.78;
    }
  }
};
