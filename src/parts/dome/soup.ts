import * as T from "three";

export type V = [number, number, number];
export type Look = { c: string | T.Color; rough?: number; mode?: number; glow?: number };

export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const ease = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export const table = (rows: [number, number][], x: number) => {
  let i = 0;
  while (i < rows.length - 2 && x > rows[i + 1][0]) i++;
  const [a, b] = [rows[i], rows[i + 1]], t = Math.min(1, Math.max(0, (x - a[0]) / (b[0] - a[0])));
  return a[1] + (b[1] - a[1]) * t;
};

export class Soup {
  private pos: number[] = [];
  private nor: number[] = [];
  private col: number[] = [];
  private mat: number[] = [];
  private uv: number[] = [];
  private tint = new T.Color();
  private look: Look = { c: "#fff" };

  use(look: Look) { this.look = look; this.tint.set(look.c); return this; }
  private put(p: V, n: V, u: number, v: number) {
    const { rough = 0.6, mode = 0, glow = 0 } = this.look;
    this.pos.push(...p); this.nor.push(...n); this.uv.push(u, v);
    this.col.push(this.tint.r, this.tint.g, this.tint.b); this.mat.push(rough, mode, glow);
  }
  tri(a: V, b: V, c: V, uv?: [number, number][], ns?: V[]) {
    const n = cross(sub(b, a), sub(c, a));
    if (Math.hypot(...n) < 1e-7) return;
    const f = unit(n);
    [a, b, c].forEach((p, i) => { const q = uv?.[i] ?? this.plan(p, f); this.put(p, ns?.[i] ?? f, q[0], q[1]); });
  }
  private plan(p: V, n: V): [number, number] {
    if (Math.abs(n[1]) > 0.8) return [p[0], p[2]];
    const l = Math.hypot(n[0], n[2]) || 1;
    return [(-p[0] * n[2] + p[2] * n[0]) / l, p[1]];
  }
  quad(a: V, b: V, c: V, d: V, uv?: [number, number][], ns?: V[]) {
    this.tri(a, b, c, uv && [uv[0], uv[1], uv[2]], ns && [ns[0], ns[1], ns[2]]);
    this.tri(a, c, d, uv && [uv[0], uv[2], uv[3]], ns && [ns[0], ns[2], ns[3]]);
  }
  both(a: V, b: V, c: V, d: V) { this.quad(a, b, c, d); this.quad(d, c, b, a); }
  poly(p: V[]) { for (let i = 1; i < p.length - 1; i++) this.tri(p[0], p[i], p[i + 1]); }
  flat(p: [number, number][], y: number) {
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(p.map((q) => new T.Vector2(...q)), [])) {
      const t = [a, b, c].map((i): V => [p[i][0], y, p[i][1]]), up = cross(sub(t[1], t[0]), sub(t[2], t[0]))[1] > 0;
      if (up) this.tri(t[0], t[1], t[2]); else this.tri(t[0], t[2], t[1]);
    }
  }
  hull(front: V[], back: V[], caps = true) {
    const n = front.length;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.quad(front[i], back[i], back[j], front[j]); }
    if (caps) { this.poly(front); this.poly([...back].reverse()); }
  }
  bar(a: V, b: V, w: number, h = w, up: V = [0, 1, 0]) {
    const d = unit(sub(b, a)), s = unit(Math.abs(d[1]) > 0.95 && up[1] === 1 ? cross(d, [1, 0, 0]) : cross(d, up)), t = cross(s, d);
    const at = (p: V, i: number, j: number): V => [0, 1, 2].map((k) => p[k] + (s[k] * i * w + t[k] * j * h) / 2) as V;
    const ring = (p: V) => [at(p, -1, -1), at(p, 1, -1), at(p, 1, 1), at(p, -1, 1)];
    const [r, q] = [ring(a), ring(b)];
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; this.quad(r[j], r[i], q[i], q[j]); }
    this.quad(r[0], r[1], r[2], r[3]); this.quad(q[3], q[2], q[1], q[0]);
  }
  pipe(line: V[], r: number, sides = 6) {
    for (let i = 0; i < line.length - 1; i++) {
      const [a, b] = [line[i], line[i + 1]], d = unit(sub(b, a)), s = unit(Math.abs(d[1]) > 0.95 ? cross(d, [1, 0, 0]) : cross(d, [0, 1, 0])), t = cross(s, d);
      const n = (k: number): V => { const g = (k / sides) * Math.PI * 2; return [0, 1, 2].map((m) => s[m] * Math.cos(g) + t[m] * Math.sin(g)) as V; };
      const at = (p: V, m: V): V => [p[0] + m[0] * r, p[1] + m[1] * r, p[2] + m[2] * r];
      for (let k = 0; k < sides; k++) { const [m, q] = [n(k), n(k + 1)]; this.quad(at(a, q), at(a, m), at(b, m), at(b, q), undefined, [q, m, m, q]); }
    }
  }
  sheet(at: (u: number, v: number) => V, nu: number, nv: number, o: { flip?: boolean; uv?: (u: number, v: number) => [number, number] } = {}) {
    const p: V[] = [], n: V[] = [], e = 1e-3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv;
      p.push(at(u, v));
      const du = sub(at(u + e, v), at(u - e, v)), dv = sub(at(u, Math.min(1, v + e)), at(u, Math.max(0, v - e))), m = unit(cross(du, dv));
      n.push(o.flip ? [-m[0], -m[1], -m[2]] : m);
    }
    const w = nu + 1, t = o.uv ?? ((u: number, v: number): [number, number] => [u, v]);
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
      const q = [j * w + i, j * w + i + 1, (j + 1) * w + i + 1, (j + 1) * w + i], k: [number, number][] = [t(i / nu, j / nv), t((i + 1) / nu, j / nv), t((i + 1) / nu, (j + 1) / nv), t(i / nu, (j + 1) / nv)];
      if (o.flip) { q.reverse(); k.reverse(); }
      this.quad(p[q[0]], p[q[1]], p[q[2]], p[q[3]], k, q.map((x) => n[x]));
    }
  }
  geometry() {
    const g = new T.BufferGeometry(), set = (n: string, a: number[], s: number) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s));
    set("position", this.pos, 3); set("normal", this.nor, 3); set("color", this.col, 3); set("aMat", this.mat, 3); set("uv", this.uv, 2);
    g.computeBoundingSphere();
    return g;
  }
  get count() { return this.pos.length / 9; }
}
