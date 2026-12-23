import * as T from "three";

import { random } from "../../core/tools";

export type V2 = [number, number];
export type V3 = [number, number, number];
export type Rgb = [number, number, number];
export type Mat = "clap" | "brick" | "paint" | "slate" | "roof" | "stone" | "iron" | "gold" | "glass" | "grime" | "print" | "cloth";

export const rgb = (hex: string): Rgb => { const c = new T.Color(hex); return [c.r, c.g, c.b]; };
export const dim = (c: Rgb, k: number): Rgb => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
export const blend = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

class Soup {
  n = 0; k = 0;
  p = new Float32Array(3 * 4096); q = new Float32Array(3 * 4096); t = new Float32Array(2 * 4096); c = new Float32Array(4 * 4096); e = new Float32Array(4 * 4096);
  i = new Uint32Array(8192);
  private grow(a: Float32Array) { const b = new Float32Array(a.length * 2); b.set(a); return b; }
  vert(x: number, y: number, z: number, n: V3, u: number, v: number, c: Rgb, a = 1, e?: number[]) {
    if (this.n * 3 + 3 > this.p.length) { this.p = this.grow(this.p); this.q = this.grow(this.q); this.t = this.grow(this.t); this.c = this.grow(this.c); this.e = this.grow(this.e); }
    const i = this.n++;
    this.p.set([x, y, z], i * 3); this.q.set(n, i * 3); this.t.set([u, v], i * 2); this.c.set([c[0], c[1], c[2], a], i * 4);
    if (e) this.e.set(e, i * 4);
    return i;
  }
  tri(a: number, b: number, c: number) {
    if (this.k + 3 > this.i.length) { const b2 = new Uint32Array(this.i.length * 2); b2.set(this.i); this.i = b2; }
    this.i[this.k++] = a; this.i[this.k++] = b; this.i[this.k++] = c;
  }
  geometry(kind: Mat) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(this.p.slice(0, this.n * 3), 3));
    const q = new Int8Array(this.n * 4);
    for (let i = 0; i < this.n; i++) for (let j = 0; j < 3; j++) q[i * 4 + j] = Math.round(this.q[i * 3 + j] * 127);
    g.setAttribute("normal", kind === "glass" ? new T.BufferAttribute(this.q.slice(0, this.n * 3), 3) : new T.BufferAttribute(q, 4, true));
    g.setAttribute("uv", new T.BufferAttribute(this.t.slice(0, this.n * 2), 2));
    const alpha = kind === "grime";
    const size = 4;
    const c = new Uint16Array(this.n * size);
    for (let i = 0; i < c.length; i++) c[i] = Math.round(Math.max(0, Math.min(1, this.c[i])) * 65535);
    if (!alpha) for (let i = 3; i < c.length; i += 4) c[i] = 65535;
    g.setAttribute("color", new T.BufferAttribute(c, size, true));
    if (kind === "glass" || kind === "cloth") g.setAttribute("extra", new T.BufferAttribute(this.e.slice(0, this.n * 4), 4));
    g.setIndex(new T.BufferAttribute(this.i.slice(0, this.k), 1));
    g.computeBoundingSphere();
    return g;
  }
}

export class Town {
  chunk = "west"; seed = 1;
  soups = new Map<string, Soup>();
  bulbs = new Map<string, number[]>();
  solids: { a: V2; b: V2 }[] = [];
  rnd = random(77);
  words = new Map<string, V3 | number[]>();
  soup(m: Mat) {
    const key = `${this.chunk}/${m}`;
    let s = this.soups.get(key);
    if (!s) this.soups.set(key, (s = new Soup()));
    return s;
  }
}

type FaceOpt = { uv?: V2[]; n?: V3; a?: number[]; e?: number[][] };
export class Frame {
  readonly zx: number; readonly zz: number;
  constructor(readonly t: Town, readonly o: V3, readonly xx: number, readonly xz: number, readonly len = 0, public slip = 0) { this.zx = -xz; this.zz = xx; }
  static between(t: Town, p: V2, q: V2, y = 0) {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    return new Frame(t, [p[0], y, p[1]], (q[0] - p[0]) / d, (q[1] - p[1]) / d, d, t.rnd() * 7);
  }
  world(u: number, v: number, w: number): V3 { return [this.o[0] + u * this.xx + w * this.zx, this.o[1] + v, this.o[2] + u * this.xz + w * this.zz]; }
  dir(u: number, v: number, w: number): V3 { return [u * this.xx + w * this.zx, v, u * this.xz + w * this.zz]; }
  at(u: number, v: number, w: number, turn = 0, len = this.len) {
    const c = Math.cos(turn), s = Math.sin(turn);
    return new Frame(this.t, this.world(u, v, w), this.xx * c - this.zx * s, this.xz * c - this.zz * s, len, this.slip + u);
  }
  face(m: Mat, p: V3[], c: Rgb, o: FaceOpt = {}) {
    let n = o.n;
    if (!n) {
      let [x, y, z] = [0, 0, 0];
      for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; x += (a[1] - b[1]) * (a[2] + b[2]); y += (a[2] - b[2]) * (a[0] + b[0]); z += (a[0] - b[0]) * (a[1] + b[1]); }
      const l = Math.hypot(x, y, z);
      if (l < 1e-9) return;
      n = [x / l, y / l, z / l];
    }
    const s = this.t.soup(m), wn = this.dir(...n), [ax, ay, az] = n.map(Math.abs);
    let first = 0;
    for (let i = 0; i < p.length; i++) {
      const [u, v, w] = p[i], g = this.world(u, v, w);
      const t: V2 = o.uv ? o.uv[i] : az >= ax && az >= ay * 0.7 ? [u + this.slip, v + this.o[1]] : ax >= ay * 0.7 ? [w + this.slip, v + this.o[1]] : [u + this.slip, w];
      const id = s.vert(g[0], g[1], g[2], wn, t[0], t[1], c, o.a?.[i] ?? 1, o.e?.[i]);
      if (!i) first = id;
      if (i > 1) s.tri(first, id - 1, id);
    }
  }
  quad(m: Mat, u0: number, u1: number, v0: number, v1: number, w: number, c: Rgb, o: FaceOpt = {}) { this.face(m, [[u0, v0, w], [u1, v0, w], [u1, v1, w], [u0, v1, w]], c, { n: [0, 0, 1], ...o }); }
  box(m: Mat, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, c: Rgb, skip = "b") {
    const f = (k: string, p: V3[], n: V3) => { if (!skip.includes(k)) this.face(m, p, c, { n }); };
    f("f", [[u0, v0, w1], [u1, v0, w1], [u1, v1, w1], [u0, v1, w1]], [0, 0, 1]);
    f("b", [[u1, v0, w0], [u0, v0, w0], [u0, v1, w0], [u1, v1, w0]], [0, 0, -1]);
    f("l", [[u0, v0, w0], [u0, v0, w1], [u0, v1, w1], [u0, v1, w0]], [-1, 0, 0]);
    f("r", [[u1, v0, w1], [u1, v0, w0], [u1, v1, w0], [u1, v1, w1]], [1, 0, 0]);
    f("t", [[u0, v1, w1], [u1, v1, w1], [u1, v1, w0], [u0, v1, w0]], [0, 1, 0]);
    f("d", [[u0, v0, w0], [u1, v0, w0], [u1, v0, w1], [u0, v0, w1]], [0, -1, 0]);
  }
  flat(m: Mat, p: V2[], holes: V2[][], w: number, c: Rgb) {
    const all = [p, ...holes].map((l) => l.map(([x, y]) => new T.Vector2(x, y)));
    if (T.ShapeUtils.isClockWise(all[0])) all[0].reverse();
    for (let i = 1; i < all.length; i++) if (!T.ShapeUtils.isClockWise(all[i])) all[i].reverse();
    const pts = all.flat(), s = this.t.soup(m), n = this.dir(0, 0, 1);
    const ids = pts.map((q) => { const g = this.world(q.x, q.y, w); return s.vert(g[0], g[1], g[2], n, q.x + this.slip, q.y + this.o[1], c); });
    for (const [a, b, d] of T.ShapeUtils.triangulateShape(all[0], all.slice(1))) s.tri(ids[a], ids[b], ids[d]);
  }
  slab(m: Mat, p: V2[], w0: number, w1: number, c: Rgb, edge = c) {
    this.flat(m, p, [], w1, c);
    for (let i = 0; i < p.length; i++) { const [a, b] = [p[i], p[(i + 1) % p.length]]; this.face(m, [[a[0], a[1], w1], [a[0], a[1], w0], [b[0], b[1], w0], [b[0], b[1], w1]], edge); }
  }
  side(m: Mat, p: V2[], u0: number, u1: number, c: Rgb, edge = c) {
    const s = this.t.soup(m), pts = p.map(([w, v]) => new T.Vector2(w, v)), tris = T.ShapeUtils.triangulateShape(pts, []);
    for (const [u, k] of [[u0, -1], [u1, 1]] as V2[]) {
      const n = this.dir(k, 0, 0), ids = p.map(([w, v]) => { const g = this.world(u, v, w); return s.vert(g[0], g[1], g[2], n, w + this.slip, v + this.o[1], c); });
      for (const [a, b, d] of tris) k < 0 ? s.tri(ids[a], ids[b], ids[d]) : s.tri(ids[a], ids[d], ids[b]);
    }
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; this.face(m, [[u0, a[1], a[0]], [u1, a[1], a[0]], [u1, b[1], b[0]], [u0, b[1], b[0]]], edge); }
  }
  ring(m: Mat, a: V2[], b: V2[], w1: number, wOut: number, wIn: number, c: Rgb, closed = true, inner = c) {
    const s = this.t.soup(m), n = a.length, last = closed ? n : n - 1, fn = this.dir(0, 0, 1);
    for (let i = 0; i < last; i++) {
      const j = (i + 1) % n, [p, q, r, t] = [a[i], a[j], b[j], b[i]];
      const ids = [p, q, r, t].map(([u, v]) => { const g = this.world(u, v, w1); return s.vert(g[0], g[1], g[2], fn, u + this.slip, v + this.o[1], c); });
      s.tri(ids[0], ids[1], ids[2]); s.tri(ids[0], ids[2], ids[3]);
      if (wOut < w1) this.face(m, [[p[0], p[1], w1], [p[0], p[1], wOut], [q[0], q[1], wOut], [q[0], q[1], w1]], c);
      if (wIn < w1) this.face(m, [[r[0], r[1], w1], [r[0], r[1], wIn], [t[0], t[1], wIn], [t[0], t[1], w1]], inner);
    }
    if (!closed) for (const [i, k] of [[0, 1], [n - 1, 0]]) { const [p, q] = k ? [a[i], b[i]] : [b[i], a[i]]; this.face(m, [[p[0], p[1], w1], [q[0], q[1], w1], [q[0], q[1], wOut], [p[0], p[1], wOut]].reverse() as V3[], c); }
  }
  sweep(m: Mat, path: V2[], prof: V2[], c: Rgb | Rgb[], closed = false, caps = true) {
    const n = path.length, off: V2[] = [];
    const norm = (a: V2, b: V2): V2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    for (let i = 0; i < n; i++) {
      const p = closed || i ? norm(path[(i + n - 1) % n], path[i]) : norm(path[0], path[1]);
      const q = closed || i < n - 1 ? norm(path[i], path[(i + 1) % n]) : p;
      const k = 1 + p[0] * q[0] + p[1] * q[1];
      off.push([(p[0] + q[0]) / k, (p[1] + q[1]) / k]);
    }
    const at = (i: number, j: number): V3 => [path[i][0] + off[i][0] * prof[j][0], prof[j][1], path[i][1] + off[i][1] * prof[j][0]];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const k = (i + 1) % n, run = Math.hypot(path[k][0] - path[i][0], path[k][1] - path[i][1]);
      let girth = 0;
      for (let j = 0; j < prof.length - 1; j++) {
        const g = girth + Math.hypot(prof[j + 1][0] - prof[j][0], prof[j + 1][1] - prof[j][1]);
        this.face(m, [at(i, j), at(k, j), at(k, j + 1), at(i, j + 1)], Array.isArray(c[0]) ? (c as Rgb[])[j % c.length] : (c as Rgb), { uv: [[this.slip, girth], [this.slip + run, girth], [this.slip + run, g], [this.slip, g]] });
        girth = g;
      }
    }
    if (caps && !closed) {
      const col = Array.isArray(c[0]) ? (c as Rgb[])[0] : (c as Rgb);
      const pts = prof.map(([d, v]) => new T.Vector2(d, v));
      if (prof.length > 2) for (const [i, k] of [[0, 1], [n - 1, 0]]) for (const [a, b, d] of T.ShapeUtils.triangulateShape(pts, [])) this.face(m, (k ? [at(i, a), at(i, b), at(i, d)] : [at(i, a), at(i, d), at(i, b)]), col);
    }
  }
  lathe(m: Mat, u: number, w: number, prof: V2[], seg: number, c: Rgb, v0 = 0, squash = 1) {
    const s = this.t.soup(m), n = prof.length, base: number[][] = [];
    for (let j = 0; j < n; j++) {
      const a = prof[Math.max(0, j - 1)], b = prof[Math.min(n - 1, j + 1)], l = Math.hypot(b[1] - a[1], b[0] - a[0]) || 1, ny = -(b[0] - a[0]) / l, nr = (b[1] - a[1]) / l;
      base.push(Array.from({ length: seg + 1 }, (_, i) => {
        const t = (i / seg) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t), g = this.world(u + cs * prof[j][0], v0 + prof[j][1], w + sn * prof[j][0] * squash);
        return s.vert(g[0], g[1], g[2], this.dir(cs * nr, ny, sn * nr), (i / seg) * prof[j][0] * 6, prof[j][1], c);
      }));
    }
    for (let j = 0; j < n - 1; j++) for (let i = 0; i < seg; i++) {
      const [a, b, d, e] = [base[j][i], base[j][i + 1], base[j + 1][i + 1], base[j + 1][i]];
      if (prof[j][0] > 1e-4) s.tri(a, d, b);
      if (prof[j + 1][0] > 1e-4) s.tri(a, e, d);
    }
  }
  bulb(u: number, v: number, w: number) {
    let l = this.t.bulbs.get(this.t.chunk);
    if (!l) this.t.bulbs.set(this.t.chunk, (l = []));
    l.push(...this.world(u, v, w));
  }
}

export const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n: number): V2[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as V2; });
export const curve = (d0: number, v0: number, d1: number, v1: number, kind: "cove" | "ovolo" | "cyma", n = 4): V2[] => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n;
  const k = kind === "cove" ? 1 - Math.cos((t * Math.PI) / 2) : kind === "ovolo" ? Math.sin((t * Math.PI) / 2) : t - Math.sin(t * Math.PI * 2) / (2 * Math.PI) * 0.9;
  return [d0 + (d1 - d0) * k, v0 + (v1 - v0) * t] as V2;
});
