import * as T from "three";

import type { Ctx, Solid } from "../core/types";
import type { Box } from "./model";

/** What was touched: which way is out, how deep, and a box about its size for whoever wants to be thrown over it. */
export type Met = { nx: number; nz: number; deep: number; box: Box };
export type Place = {
  solids: Solid[];                                                   // lamps, trees, bins {x, z, r} and walls, benches {a, b}; read every step, so things may be moved or taken out
  boxes: Box[];                                                      // carts and cars, likewise
  touch: (x: number, z: number, r: number) => Met | null;            // the deepest thing within r of (x, z)
  free: (x: number, z: number) => { x: number; z: number };          // the nearest spot with room for a scooter
  sight: (x0: number, z0: number, x1: number, z1: number) => number; // 0..1: how far one can look from one point to another before a wall, a car or a hedge
};

const WALL = 0.12;
// Where the street ends there is always something to be seen: a barrier across a road, a hedge along the rest.
type P = [number, number];
export const BARRIERS: P[][] = [[[-4.7, -115.4], [4.2, -115.4]], [[-20.6, -109.4], [-20.2, -98.6]], [[20.6, -108.9], [20.3, -99.6]], [[-39.7, 1.8], [-39.5, 14]], [[37.3, 6.2], [29.2, 4]]];
export const HEDGES: P[][] = [[[-4.7, -115.4], [-9, -115.2], [-13, -112.6], [-20.6, -109.4]], [[4.2, -115.4], [9, -115.2], [13, -112.4], [20.6, -108.9]], [[-20.2, -98.6], [-11.9, -100]], [[20.3, -99.6], [10.3, -100.5]], [[-39, 50.8], [-25, 51.4]], [[24, 51.4], [37.8, 50.8]]];
// little gaps between and beside the houses
const CLOSED: P[][] = [[[-8.8, -21.4], [-8.9, -26.2]], [[9.4, -10.8], [9.4, -21.6]], [[8, -53.2], [10.8, -50.4]], [[-10.4, -8], [-10.4, -10.6]], [[20.9, 3.1], [20.9, 4.8]], [[-37.6, 7], [-37.6, 41.6]], [[-37.6, 41.6], [-39.8, 41.6]], [[37.6, 21.6], [34.3, 21.6]], [[34.3, 36.2], [37.6, 36.2]], [[-39.6, 41.5], [-40, 51]], [[37.6, 36], [38, 51]], [[-40, 51.5], [38, 51.5]]];

export const place = (ctx: Ctx, boxes: Box[]): Place => {
  const solids: Solid[] = [...["green", "upper", "shops"].flatMap((n) => { const l = ctx.parts[n]?.solids; return (typeof l === "function" ? l() : l) ?? []; }), ...[...BARRIERS, ...HEDGES, ...CLOSED].flatMap((line) => line.slice(1).map((b, i): Solid => ({ a: line[i], b })))];
  const touch = (x: number, z: number, r: number): Met | null => {
    let deep = 0, met: Met | null = null;
    const take = (px: number, pz: number, reach: number, w: number, l: number) => {
      const dx = x - px, dz = z - pz, d = Math.hypot(dx, dz), in2 = reach - d;
      if (in2 <= deep) return;
      deep = in2; const k = d || 1; met = { nx: d ? dx / k : 1, nz: d ? dz / k : 0, deep: in2, box: { x: px - (dx / k) * w, z: pz - (dz / k) * l, w, l } };
    };
    for (const o of solids) {
      if ("r" in o) { if (Math.abs(o.x - x) < o.r + r && Math.abs(o.z - z) < o.r + r) take(o.x, o.z, o.r + r, Math.min(0.5, o.r), Math.min(0.5, o.r)); continue; }
      const [ax, az] = o.a, bx = o.b[0] - ax, bz = o.b[1] - az, l = bx * bx + bz * bz || 1, t = Math.min(1, Math.max(0, ((x - ax) * bx + (z - az) * bz) / l));
      take(ax + bx * t, az + bz * t, r + WALL, 0.3, 0.3);
    }
    for (const b of boxes) {
      const dx = x - b.x, dz = z - b.z, ox = Math.abs(dx) - b.w, oz = Math.abs(dz) - b.l;
      if (ox >= r || oz >= r) continue;
      if (ox < 0 && oz < 0) { const flat = ox > oz, in2 = r - Math.max(ox, oz); if (in2 > deep) { deep = in2; met = { nx: flat ? Math.sign(dx) || 1 : 0, nz: flat ? 0 : Math.sign(dz) || 1, deep: in2, box: b }; } }
      else { const px = b.x + Math.max(-b.w, Math.min(b.w, dx)), pz = b.z + Math.max(-b.l, Math.min(b.l, dz)), d = Math.hypot(x - px, z - pz), in2 = r - d; if (in2 > deep) { deep = in2; met = { nx: (x - px) / (d || 1), nz: (z - pz) / (d || 1), deep: in2, box: b }; } }
    }
    return met;
  };
  const free = (x: number, z: number) => { for (let d = 0; d < 4; d += 0.25) for (let a = 0; a < 6.28; a += 0.5) { const X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (!touch(X, Z, 0.8) && (d === 0 || sight(x, z, X, Z) > 0.99)) return { x: X, z: Z }; } return { x, z }; };
  const sight = (x0: number, z0: number, x1: number, z1: number) => {
    let far = 1; const dx = x1 - x0, dz = z1 - z0;
    for (const o of solids) {
      if ("r" in o) { if (o.r < 0.5) continue; const l = dx * dx + dz * dz || 1, t = ((o.x - x0) * dx + (o.z - z0) * dz) / l; if (t > 0 && t < far && Math.hypot(x0 + dx * t - o.x, z0 + dz * t - o.z) < o.r) far = t; continue; }
      if (o.loose) continue;
      const ex = o.b[0] - o.a[0], ez = o.b[1] - o.a[1], k = dx * ez - dz * ex; if (Math.abs(k) < 1e-6) continue;
      const wx = o.a[0] - x0, wz = o.a[1] - z0, t = (wx * ez - wz * ex) / k, u = (wx * dz - wz * dx) / k; if (t > 0 && t < far && u >= -0.02 && u <= 1.02) far = t;
    }
    for (const b of boxes) { if (b.l < 1.2) continue; let a = 0, c = 1; for (const [p, d, m, h] of [[x0, dx, b.x, b.w + 0.2], [z0, dz, b.z, b.l + 0.2]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(p - m) > h) c = -1; continue; } const t0 = (m - h - p) / d, t1 = (m + h - p) / d; a = Math.max(a, Math.min(t0, t1)); c = Math.min(c, Math.max(t0, t1)); } if (a < c && a < far) far = a; }
    return far;
  };
  return { solids, boxes, touch, free, sight };
};

/** Clipped hedges along whatever edge of the ride has neither a house nor a road. */
export const hedges = (ctx: Ctx) => {
  const p: number[] = [], uv: number[] = [], c: number[] = [], id: number[] = [], rough = (x: number, y: number, z: number) => Math.sin(x * 5.1 + z * 3.3) * 0.5 + Math.sin(x * 11.7 - z * 9.1 + y * 8) * 0.3 + Math.sin(z * 17 + y * 13) * 0.2;
  for (const line of HEDGES) line.slice(1).forEach((b, i) => {
    const a = line[i], long = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / long, uz = (b[1] - a[1]) / long, tall = a[1] > 40 ? 2.6 : 1.3, half = 0.42, n = Math.ceil(long / 0.35), ring: P[] = [[-half, -0.3], [-half - 0.02, tall * 0.33], [-half, tall * 0.7], [-half + 0.08, tall - 0.05], [-half * 0.4, tall], [half * 0.4, tall], [half - 0.08, tall - 0.05], [half, tall * 0.7], [half + 0.02, tall * 0.33], [half, -0.3]], first = p.length / 3;
    for (let k = 0; k <= n; k++) { let run = 0; const t = (k / n) * (long + 0.5) - 0.25, x0 = a[0] + ux * t, z0 = a[1] + uz * t; ring.forEach(([o, y], j) => { const x = x0 - uz * o, z = z0 + ux * o, q = rough(x, y, z) * 0.06, up = j > 2 && j < 7 ? q : 0, r = o + (j > 2 && j < 7 ? 0 : Math.sign(o) * q); if (j) run += Math.hypot(o - ring[j - 1][0], y - ring[j - 1][1]); p.push(x0 - uz * r, y + up, z0 + ux * r); uv.push(t / 0.9, run / 0.9); const d = (0.42 + 0.58 * Math.min(1, Math.max(0, y / tall))) * (0.86 + q * 2.4); c.push(d * 0.3, d * 0.5, d * 0.24); }); if (k) for (let j = 1; j < ring.length; j++) { const w = first + (k - 1) * ring.length + j - 1, e = w + ring.length; id.push(w, w + 1, e, w + 1, e + 1, e); } }
    for (const row of [first, first + n * ring.length]) for (let j = 1; j + 1 < ring.length; j++) id.push(row, row + j, row + j + 1);
  });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setIndex(id); g.computeVertexNormals();
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: T.DoubleSide, map: ctx.tex("green/tex/leafy_grass_color.webp", { srgb: true }), normalMap: ctx.tex("green/tex/leafy_grass_normal.webp") }));
  m.name = "ride/hedges"; m.castShadow = m.receiveShadow = true;
  return m;
};

/** The striped barriers themselves. */
export const barriers = (height: (x: number, z: number) => number) => {
  const p: number[] = [], n: number[] = [], c: number[] = [], one = new T.Vector3(), tint = new T.Color();
  const block = (m: T.Matrix4, w: number, h: number, d: number, hue: string) => { const g = new T.BoxGeometry(w, h, d).toNonIndexed(), q = g.attributes.position, r = g.attributes.normal, k = new T.Matrix3().getNormalMatrix(m); tint.set(hue); for (let i = 0; i < q.count; i++) { one.fromBufferAttribute(q, i).applyMatrix4(m); p.push(one.x, one.y, one.z); one.fromBufferAttribute(r, i).applyMatrix3(k).normalize(); n.push(one.x, one.y, one.z); c.push(tint.r, tint.g, tint.b); } g.dispose(); };
  const at = (x: number, y: number, z: number, yaw: number, dx = 0, dy = 0, dz = 0, lean = 0) => new T.Matrix4().makeTranslation(x, y, z).multiply(new T.Matrix4().makeRotationY(yaw)).multiply(new T.Matrix4().makeTranslation(dx, dy, dz)).multiply(new T.Matrix4().makeRotationX(lean));
  for (const [a, b] of BARRIERS) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]), count = Math.max(1, Math.round(long / 2.5)), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, y = height(x, z), w = Math.min(2.2, long / count - 0.18), turn = yaw + Math.sin(i * 7.3 + long) * 0.05;
      for (const [q, h] of [[0.93, 0.2], [0.55, 0.14]]) for (let k = 0; k < 8; k++) block(at(x, y, z, turn, -w / 2 + (w * (k + 0.5)) / 8, q, 0), w / 8, h, 0.035, k % 2 ? "#f2eee2" : "#a8201f");
      for (const e of [-1, 1]) for (const f of [-1, 1]) block(at(x, y, z, turn, e * (w / 2 - 0.18), 0.5, f * 0.15, -f * 0.27), 0.06, 1.06, 0.04, "#e9e4d6");
    }
  }
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  const m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 })); m.name = "ride/barriers"; m.castShadow = m.receiveShadow = true;
  return m;
};
