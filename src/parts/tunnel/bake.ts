import { pace } from "../../core/pace";
import * as T from "three";

import { cross, Soup, sub, unit, type V } from "../dome/soup";
import { spotAt } from "../track/loop";

export type Q = [number, number];
export type Frame = (x: number, y: number, z: number) => V;
type Lamp = { p: V; c: V; r: number };

export const range = (a: number, b: number, step: number) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
export const chance = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const turned = (o: V, a: number): Frame => { const [c, s] = [Math.cos(a), Math.sin(a)]; return (x, y, z) => [o[0] + x * c + z * s, o[1] + y, o[2] - x * s + z * c]; };

export class Zone extends Soup {
  lamps: Lamp[] = [];
  constructor(public ambient: V) { super(); }
  lamp(p: V, c: V, r: number) { this.lamps.push({ p, c, r }); }
  toward(a: V, b: V, c: V, d: V, eye: V, uv?: Q[]) {
    const n = unit(cross(sub(b, a), sub(d, a))), e = sub(eye, a), k: V = n[0] * e[0] + n[1] * e[1] + n[2] * e[2] < 0 ? [-n[0], -n[1], -n[2]] : n;
    this.quad(a, b, c, d, uv, [k, k, k, k]);
  }
  strip(ss: number[], a: Q | ((s: number) => Q), b: Q | ((s: number) => Q), cuts = 1, eye = 1.3) {
    const at = (s: number, t: number) => { const [p, q] = [typeof a === "function" ? a(s) : a, typeof b === "function" ? b(s) : b]; return { v: spotAt(s, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t), l: Math.hypot(q[0] - p[0], q[1] - p[1]) * t, o: p[0] + (q[0] - p[0]) * t, flat: Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]) }; };
    for (let i = 1; i < ss.length; i++) for (let j = 0; j < cuts; j++) {
      const [p, q, r, t] = [at(ss[i - 1], j / cuts), at(ss[i], j / cuts), at(ss[i], (j + 1) / cuts), at(ss[i - 1], (j + 1) / cuts)], w = (o: typeof p) => (o.flat ? o.o : o.l);
      this.toward(p.v, q.v, r.v, t.v, spotAt((ss[i - 1] + ss[i]) / 2, 0, eye), [[ss[i - 1], w(p)], [ss[i], w(q)], [ss[i], w(r)], [ss[i - 1], w(t)]]);
    }
  }
  box(f: Frame, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) {
    const p = (y: number): V[] => [f(x0, y, z1), f(x1, y, z1), f(x1, y, z0), f(x0, y, z0)], [lo, hi] = [p(y0), p(y1)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(lo[i], lo[j], hi[j], hi[i]); }
    this.quad(hi[0], hi[1], hi[2], hi[3]); this.quad(lo[3], lo[2], lo[1], lo[0]);
  }
  lathe(at: (r: number, a: number, h: number) => V, rows: Q[], sides: number) {
    for (let j = 1; j < rows.length; j++) for (let i = 0; i < sides; i++) {
      const [a, b] = [(i / sides) * Math.PI * 2, ((i + 1) / sides) * Math.PI * 2], [r, h] = rows[j - 1], [q, k] = rows[j], slope = Math.atan2(q - r, k - h), axis = at(0, 0, 1).map((v, m) => v - at(0, 0, 0)[m]) as V;
      const n = (g: number): V => { const o = sub(at(1, g, 0), at(0, 0, 0)); return unit([0, 1, 2].map((m) => o[m] * Math.cos(slope) - axis[m] * Math.sin(slope)) as V); }, [na, nb] = [n(a), n(b)];
      this.quad(at(r, a, h), at(r, b, h), at(q, b, k), at(q, a, k), [[i / sides, h], [(i + 1) / sides, h], [(i + 1) / sides, k], [i / sides, k]], [na, nb, nb, na]);
    }
  }
  async baked() {
    const g = this.geometry(), p = g.attributes.position.array, n = g.attributes.normal.array, count = p.length / 3, lit = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      if (!(i & 127) && pace.due()) await pace.rest();
      const k = i * 3, out = [this.ambient[0], this.ambient[1], this.ambient[2]];
      for (const { p: q, c, r } of this.lamps) {
        const x = q[0] - p[k], y = q[1] - p[k + 1], z = q[2] - p[k + 2], d2 = x * x + y * y + z * z;
        if (d2 > r * r * 36) continue;
        const d = Math.sqrt(d2) + 1e-4, w = Math.max(0, ((x * n[k] + y * n[k + 1] + z * n[k + 2]) / d) * 0.85 + 0.15), f = (1 - d2 / (r * r * 36)) ** 2 / (1 + d2 / (r * r));
        for (let m = 0; m < 3; m++) out[m] += c[m] * w * f;
      }
      lit.set(out, k);
    }
    g.setAttribute("aLit", new T.BufferAttribute(lit, 3));
    return g;
  }
}
