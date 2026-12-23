import * as T from "three";

import type { P } from "../../core/plan";
import type { Tint } from "./weave";

const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); };
export const noise = (x: number, z: number) => {
  const i = Math.floor(x), j = Math.floor(z), a = x - i, b = z - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v;
};
export const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const span = (x: number, z: number, a: P, b: P) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export const along = (x: number, z: number, line: P[]) => { let d = 1e9; for (let i = 1; i < line.length; i++) d = Math.min(d, span(x, z, line[i - 1], line[i])); return d; };
export const walk = (line: P[], step: number, visit: (x: number, z: number, yaw: number, s: number) => void) => {
  let left = step / 2, total = 0;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], l = Math.hypot(bx - ax, bz - az), yaw = Math.atan2(-(bz - az), bx - ax);
    let s = left;
    for (; s <= l; s += step) visit(ax + ((bx - ax) * s) / l, az + ((bz - az) * s) / l, yaw, total + s);
    left = s - l; total += l;
  }
};

export class Area {
  p: P[]; x0 = 1e9; x1 = -1e9; z0 = 1e9; z1 = -1e9;
  constructor(points: P[]) {
    const p = points.slice(), [a, b] = [p[0], p[p.length - 1]];
    if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.02) p.pop();
    this.p = p;
    for (const [x, z] of p) { this.x0 = Math.min(this.x0, x); this.x1 = Math.max(this.x1, x); this.z0 = Math.min(this.z0, z); this.z1 = Math.max(this.z1, z); }
  }
  has(x: number, z: number) {
    if (x < this.x0 || x > this.x1 || z < this.z0 || z > this.z1) return false;
    const { p } = this; let c = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
    return c;
  }
  rim(x: number, z: number) { const { p } = this; let d = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) d = Math.min(d, span(x, z, p[j], p[i])); return d; }
  scatter(gap: number, r: () => number, visit: (x: number, z: number, edge: number) => void, margin = 0) {
    const row = gap * 0.866; let k = 0;
    for (let z = this.z0; z <= this.z1; z += row, k++) for (let x = this.x0 + (k % 2) * gap * 0.5; x <= this.x1; x += gap) {
      const u = x + (r() - 0.5) * gap * 0.62, v = z + (r() - 0.5) * gap * 0.62;
      if (this.has(u, v)) { const e = this.rim(u, v); if (e >= margin) visit(u, v, e); }
    }
  }
}

const cut = (p: P[], axis: 0 | 1, at: number, keep: number) => {
  const out: P[] = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length], u = (a[axis] - at) * keep, v = (b[axis] - at) * keep;
    if (u >= 0) out.push(a);
    if ((u > 0 && v < 0) || (u < 0 && v > 0)) { const t = u / (u - v); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return out;
};

export type Crop = { tint: Tint; much: number };
export class Turf {
  private pos: number[] = []; private edge: number[] = []; private crop: number[] = []; private index: number[] = [];
  add(area: Area, cell: number, height: (x: number, z: number) => number, rise: number, crop?: (x: number, z: number, edge: number) => Crop | null) {
    const seen = new Map<string, number>(), v = area.p.map(([x, z]) => new T.Vector2(x, z));
    const point = ([x, z]: P) => {
      const key = `${x.toFixed(3)},${z.toFixed(3)}`; let i = seen.get(key);
      if (i !== undefined) return i;
      const e = area.rim(x, z), soft = smooth(0, 0.9, e), c = crop?.(x, z, e);
      i = this.edge.length; seen.set(key, i);
      this.pos.push(x, height(x, z) + 0.006 - 0.06 * (1 - smooth(0, 0.12, e)) + soft * (rise * smooth(0, 3, e) + (noise(x * 0.9, z * 0.9) - 0.4) * 0.05 + 0.012), z); this.edge.push(e); this.crop.push(...(c ? [...c.tint, c.much] : [0, 0, 0, 0]));
      return i;
    };
    for (const f of T.ShapeUtils.triangulateShape(v, [])) {
      const t = f.map((i) => area.p[i]), xs = t.map((q) => q[0]), zs = t.map((q) => q[1]);
      for (let i = Math.floor(Math.min(...xs) / cell); i * cell < Math.max(...xs); i++) {
        const s = cut(cut(t, 0, i * cell, 1), 0, (i + 1) * cell, -1);
        if (s.length > 2) for (let j = Math.floor(Math.min(...zs) / cell); j * cell < Math.max(...zs); j++) {
          const q = cut(cut(s, 1, j * cell, 1), 1, (j + 1) * cell, -1);
          if (q.length < 3) continue;
          const id = q.map(point);
          for (let k = 2; k < id.length; k++) {
            const [a, b, c] = [q[0], q[k - 1], q[k]], turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
            if (Math.abs(turn) > 1e-6) this.index.push(id[0], ...(turn > 0 ? [id[k], id[k - 1]] : [id[k - 1], id[k]]));
          }
        }
      }
    }
  }
  build() {
    const g = new T.BufferGeometry(), n = this.edge.length, uv = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) { uv[i * 2] = this.pos[i * 3]; uv[i * 2 + 1] = -this.pos[i * 3 + 2]; }
    g.setAttribute("position", new T.Float32BufferAttribute(this.pos, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setAttribute("edge", new T.Float32BufferAttribute(this.edge, 1)); g.setAttribute("crop", new T.Float32BufferAttribute(this.crop, 4));
    g.setIndex(this.index); g.computeVertexNormals();
    return g;
  }
}
