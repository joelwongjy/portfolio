import * as T from "three";

import { random, SUN } from "../../core/tools";

export type V2 = [number, number];
export type V3 = [number, number, number];
export type Rgb = [number, number, number];
export type Mat = "stone" | "cast" | "paint" | "slate" | "gold" | "wood" | "glass" | "cloth";
export type Level = [number, number, number?];

export const rgb = (r: number, g: number, b: number): Rgb => { const c = new T.Color().setRGB(r / 255, g / 255, b / 255, T.SRGBColorSpace); return [c.r, c.g, c.b]; };
export const dim = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
export const blend = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix3 = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

class Soup {
  n = 0; k = 0;
  p = new Float32Array(3 * 4096); q = new Float32Array(3 * 4096); t = new Float32Array(2 * 4096); c = new Float32Array(4 * 4096); e = new Float32Array(4 * 4096);
  i = new Uint32Array(8192);
  private grow(a: Float32Array) { const b = new Float32Array(a.length * 2); b.set(a); return b; }
  vert(p: V3, n: V3, u: number, v: number, c: Rgb, a: number, e?: number[]) {
    if (this.n * 3 + 3 > this.p.length) { this.p = this.grow(this.p); this.q = this.grow(this.q); this.t = this.grow(this.t); this.c = this.grow(this.c); this.e = this.grow(this.e); }
    const i = this.n++;
    this.p.set(p, i * 3); this.q.set(n, i * 3); this.t.set([u, v], i * 2); this.c.set([c[0], c[1], c[2], a], i * 4);
    if (e) this.e.set(e, i * 4);
    return i;
  }
  tri(a: number, b: number, c: number) {
    if (this.k + 3 > this.i.length) { const g = new Uint32Array(this.i.length * 2); g.set(this.i); this.i = g; }
    this.i[this.k++] = a; this.i[this.k++] = b; this.i[this.k++] = c;
  }
  sunless(both: boolean) {
    const { p, i: ix } = this, keep: number[] = [], rest: number[] = [];
    for (let j = 0; j < this.k; j += 3) {
      const [a, b, c] = [ix[j] * 3, ix[j + 1] * 3, ix[j + 2] * 3], n = cross([p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]], [p[c] - p[a], p[c + 1] - p[a + 1], p[c + 2] - p[a + 2]]);
      (both || n[0] * SUN.x + n[1] * SUN.y + n[2] * SUN.z < 1e-9 ? keep : rest).push(ix[j], ix[j + 1], ix[j + 2]);
    }
    ix.set(keep); ix.set(rest, keep.length);
    return keep.length;
  }
  geometry(kind: Mat) {
    const g = new T.BufferGeometry(), q = new Int8Array(this.n * 4), c = new Uint16Array(this.n * 4);
    for (let i = 0; i < this.n; i++) for (let j = 0; j < 3; j++) q[i * 4 + j] = Math.round(this.q[i * 3 + j] * 127);
    for (let i = 0; i < c.length; i++) c[i] = Math.round(Math.max(0, Math.min(1, this.c[i])) * 65535);
    g.setAttribute("position", new T.BufferAttribute(this.p.slice(0, this.n * 3), 3));
    g.setAttribute("normal", new T.BufferAttribute(q, 4, true));
    g.setAttribute("uv", new T.BufferAttribute(this.t.slice(0, this.n * 2), 2));
    g.setAttribute("color", new T.BufferAttribute(c, 4, true));
    if (kind === "slate" || kind === "glass" || kind === "cloth") g.setAttribute("extra", new T.BufferAttribute(this.e.slice(0, this.n * 4), 4));
    g.setIndex(new T.BufferAttribute(this.i.slice(0, this.k), 1));
    g.computeBoundingSphere();
    return g;
  }
}

const buff = (c: Rgb) => c[0] > 0.05 && c[0] > c[1] && c[1] > c[2] && c[1] / c[0] > 0.74 && c[2] / c[0] < 0.87 && c[2] / c[0] > 0.35;
type FaceOpt = { n?: V3; uv?: V2[]; a?: number | number[]; e?: number[][] };
export class Kit {
  soups = new Map<Mat, Soup>();
  rnd = random(1955);
  hung: { pole: number; from: Map<Mat, number>; to: Map<Mat, number> }[] = [];
  marks() { return new Map([...this.soups].map(([m, s]) => [m, s.n])); }
  constructor(readonly fine: boolean) {}
  soup(m: Mat, c?: Rgb) { if (m === "paint" && c && this.fine && buff(c)) m = "cast"; let s = this.soups.get(m); if (!s) this.soups.set(m, (s = new Soup())); return s; }

  poly(m: Mat, p: V3[], c: Rgb, o: FaceOpt = {}) {
    if (!this.fine && [0, 1, 2].reduce((d, i) => { const l = p.map((q) => q[i]); return d + (Math.max(...l) - Math.min(...l)) ** 2; }, 0) < 0.25) return;
    const n = o.n ?? unit(cross(sub(p[1], p[0]), sub(p[p.length - 1], p[0]))), s = this.soup(m, c), flat = Math.abs(n[1]) > 0.75, run = Math.hypot(n[0], n[2]) || 1;
    let first = 0;
    p.forEach((q, i) => {
      const uv: V2 = o.uv?.[i] ?? (flat ? [q[0], q[2] + 246] : [(q[0] * n[2] - q[2] * n[0]) / run, q[1]]);
      const id = s.vert(q, n, uv[0], uv[1], c, Array.isArray(o.a) ? o.a[i] : (o.a ?? 1), o.e?.[i]);
      if (!i) first = id;
      if (i > 1) s.tri(first, id - 1, id);
    });
  }

  lathe(m: Mat, cx: number, cz: number, prof: Level[], c: Rgb, o: { seg?: number; from?: number; to?: number } = {}) {
    const [top, wideAll] = [prof[prof.length - 1][1] - prof[0][1], Math.max(...prof.map((p) => p[0]))];
    if (!this.fine) { if (Math.max(top, wideAll * 2) < 0.6 || (top < 0.25 && prof[prof.length - 1][0] > 0.01)) return; prof = prof.filter((p, i) => !i || i === prof.length - 1 || Math.abs(p[1] - prof[i - 1][1]) > 0.3 || Math.abs(p[0] - prof[i - 1][0]) > 0.3); }
    const seg = Math.max(5, Math.round((o.seg ?? 24) * (this.fine ? 1 : 0.4))), a0 = o.from ?? -Math.PI * 1.5, a1 = o.to ?? a0 + Math.PI * 2, s = this.soup(m, c), wide = Math.max(...prof.map((p) => p[0]));
    const slope = prof.slice(1).map((p, j): V2 => { const [dr, dy] = [p[0] - prof[j][0], p[1] - prof[j][1]], l = Math.hypot(dr, dy) || 1; return [dy / l, -dr / l]; });
    const soft = (j: number, k: number): V2 => { const a = slope[j], b = slope[k]; if (!b || a[0] * b[0] + a[1] * b[1] < 0.72) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    for (let j = 0; j < slope.length; j++) {
      const ring = ([p, n]: [Level, V2]) => Array.from({ length: seg + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / seg, [x, z] = [Math.cos(a), Math.sin(a)]; return s.vert([cx + x * p[0], p[1], cz + z * p[0]], [x * n[0], n[1], z * n[0]], -a * wide, m === "stone" ? p[1] : p[1] + p[0] * 0.3, c, p[2] ?? 1); });
      const lo = ring([prof[j], soft(j, j - 1)]), hi = ring([prof[j + 1], soft(j, j + 1)]);
      for (let i = 0; i < seg; i++) { if (prof[j][0] > 1e-4) s.tri(lo[i], hi[i + 1], lo[i + 1]); if (prof[j + 1][0] > 1e-4) s.tri(lo[i], hi[i], hi[i + 1]); }
    }
  }

  sweep(m: Mat, path: V2[], prof: Level[], c: Rgb, closed = false, caps = true) {
    const n = path.length, off: V2[] = [];
    const norm = (a: V2, b: V2): V2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    for (let i = 0; i < n; i++) {
      const p = closed || i ? norm(path[(i + n - 1) % n], path[i]) : norm(path[0], path[1]), q = closed || i < n - 1 ? norm(path[i], path[(i + 1) % n]) : p, k = 1 + p[0] * q[0] + p[1] * q[1];
      off.push([(p[0] + q[0]) / k, (p[1] + q[1]) / k]);
    }
    const at = (i: number, j: number): V3 => [path[i][0] + off[i][0] * prof[j][0], prof[j][1], path[i][1] + off[i][1] * prof[j][0]];
    let far = 0;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const k = (i + 1) % n, run = Math.hypot(path[k][0] - path[i][0], path[k][1] - path[i][1]);
      for (let j = 0; j < prof.length - 1; j++) {
        const [a, b] = [prof[j][2] ?? 1, prof[j + 1][2] ?? 1];
        this.poly(m, [at(i, j), at(k, j), at(k, j + 1), at(i, j + 1)], c, { a: [a, a, b, b], ...(m === "stone" && Math.abs(prof[j + 1][1] - prof[j][1]) > 0.08 ? { uv: [[far, prof[j][1]], [far + run, prof[j][1]], [far + run, prof[j + 1][1]], [far, prof[j + 1][1]]] as V2[] } : {}) });
      }
      far += run;
    }
    if (caps && !closed && prof.length > 2) for (const [i, flip] of [[0, true], [n - 1, false]] as const) for (const t of T.ShapeUtils.triangulateShape(prof.map(([d, y]) => new T.Vector2(d, y)), [])) this.poly(m, (flip ? [t[0], t[1], t[2]] : [t[0], t[2], t[1]]).map((j) => at(i, j)), c);
  }

  lid(m: Mat, plan: V2[], y: number, c: Rgb, down = false) {
    for (const t of T.ShapeUtils.triangulateShape(plan.map(([x, z]) => new T.Vector2(x, -z)), [])) {
      const p = t.map((i): V3 => [plan[i][0], y, plan[i][1]]), up = cross(sub(p[1], p[0]), sub(p[2], p[0]))[1] > 0;
      this.poly(m, up === down ? [p[0], p[2], p[1]] : p, c, { n: [0, down ? -1 : 1, 0] });
    }
  }

  tube(m: Mat, pts: V3[], r: number | ((t: number) => number), c: Rgb, sides = 6) {
    const s = this.soup(m, c), rings: number[][] = [];
    let n = pts.length - 1;
    if (!this.fine) { if (typeof r !== "number" || r < 0.05) return; sides = 3; pts = [pts[0], pts[pts.length - 1]]; n = 1; }
    pts.forEach((p, i) => {
      const d = unit(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])), u = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v = cross(d, u), w = typeof r === "number" ? r : r(i / n);
      rings.push(Array.from({ length: sides + 1 }, (_, j) => { const a = (j / sides) * Math.PI * 2, [x, y] = [Math.cos(a), Math.sin(a)], q: V3 = [u[0] * x + v[0] * y, u[1] * x + v[1] * y, u[2] * x + v[2] * y]; return s.vert([p[0] + q[0] * w, p[1] + q[1] * w, p[2] + q[2] * w], q, j * 0.05, i * 0.3, c, 1); }));
    });
    for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const [a, b, d, e] = [rings[i][j], rings[i][j + 1], rings[i + 1][j + 1], rings[i + 1][j]]; s.tri(a, b, d); s.tri(a, d, e); }
  }

  cone(cx: number, cz: number, prof: V2[], o: { tint?: Rgb; tile?: number; row?: number; seg?: number; mark?: number } = {}) {
    const { tint = [1, 1, 1], tile = 0.15, row = 0.13, mark = 0 } = o, seg = Math.max(6, Math.round((o.seg ?? 28) * (this.fine ? 1 : 0.4))), s = this.soup("slate"), len = [0];
    for (let i = 1; i < prof.length; i++) len.push(len[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
    const total = len[len.length - 1], rows = Math.max(2, Math.round(total / row)), step = this.fine ? 1 : Math.ceil(rows / 3), seed = Math.floor(this.rnd() * 900);
    const at = (d: number): V2 => { let i = 1; while (i < len.length - 1 && len[i] < d) i++; const t = (d - len[i - 1]) / (len[i] - len[i - 1]); return [prof[i - 1][0] + (prof[i][0] - prof[i - 1][0]) * t, prof[i - 1][1] + (prof[i][1] - prof[i - 1][1]) * t]; };
    for (let r = 0; r < rows; r += step) {
      const lap = this.fine && r < rows - 1 ? 0.4 : 0, [r0, y0] = at((r / rows) * total), [r1, y1] = at((Math.min(rows, r + step + lap) / rows) * total), l = Math.hypot(r1 - r0, y1 - y0) || 1, count = Math.max(6, Math.round((Math.PI * (r0 + r1)) / tile)), n: V2 = [(y1 - y0) / l, (r0 - r1) / l];
      const ring = (rad: number, y: number, f: number) => Array.from({ length: seg + 1 }, (_, i) => { const a = (i / seg) * Math.PI * 2, [x, z] = [Math.cos(a), Math.sin(a)]; return s.vert([cx + x * rad, y, cz + z * rad], [x * n[0], n[1], z * n[0]], -a * rad, y, tint, 1, [(i / seg) * count, r + seed * 8, f, mark]); });
      const lo = ring(r0 + (this.fine ? 0.016 : 0), y0 - 0.012, 0), hi = ring(r1 + 0.002, y1, this.fine ? 1 + lap : step);
      for (let i = 0; i < seg; i++) { s.tri(lo[i], hi[i + 1], lo[i + 1]); s.tri(lo[i], hi[i], hi[i + 1]); }
    }
  }

  pitch(a: V3, b: V3, c: V3, d: V3, o: { bell?: number; tint?: Rgb; tile?: number; row?: number; mark?: number } = {}) {
    const { bell = 0, tint = [1, 1, 1], tile = 0.19, row = 0.17, mark = 0 } = o, s = this.soup("slate"), dir = unit(sub(b, a)), mid = (p: V3, q: V3) => mix3(p, q, 0.5), slope = Math.hypot(...sub(mid(c, d), mid(a, b)));
    const rows = Math.max(2, Math.round(slope / row)), step = this.fine ? 1 : Math.ceil(rows / 3), seed = Math.floor(this.rnd() * 900), base = unit(cross(sub(b, a), sub(mid(c, d), a)));
    const at = (p: V3, q: V3, t: number): V3 => { const e = mix3(p, q, t); e[1] = p[1] + (q[1] - p[1]) * (t * (1 - bell) + bell * t * t); return e; };
    for (let r = 0; r < rows; r += step) {
      const lap = this.fine && r < rows - 1 ? 0.4 : 0, [t0, t1] = [r / rows, Math.min(1, (r + step + lap) / rows)], p = [at(a, d, t0), at(b, c, t0), at(b, c, t1), at(a, d, t1)], up = unit(sub(mid(p[2], p[3]), mid(p[0], p[1]))), n = unit(cross(dir, up)), lift = this.fine ? 0.018 : 0;
      const ids = p.map((q, i) => { const low = i < 2 ? lift : 0; return s.vert([q[0] + n[0] * low, q[1] + n[1] * low, q[2] + n[2] * low], n, q[0], q[1], tint, 1, [((q[0] - a[0]) * dir[0] + (q[1] - a[1]) * dir[1] + (q[2] - a[2]) * dir[2]) / tile + 40, r + seed * 8, i < 2 ? 0 : this.fine ? 1 + lap : step, mark]); });
      s.tri(ids[0], ids[1], ids[2]); if (Math.hypot(...sub(p[2], p[3])) > 0.001) s.tri(ids[0], ids[2], ids[3]);
    }
    return { base, edge: (p: V3, q: V3, n = 8) => Array.from({ length: n + 1 }, (_, i) => at(p, q, i / n)) };
  }
}

export class Frame {
  readonly zx: number; readonly zz: number;
  constructor(readonly k: Kit, readonly o: V3, readonly xx: number, readonly xz: number, readonly len = 0) { this.zx = -xz; this.zz = xx; }
  static between(k: Kit, p: V2, q: V2, y = 0) { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return new Frame(k, [p[0], y, p[1]], (q[0] - p[0]) / d, (q[1] - p[1]) / d, d); }
  static out(k: Kit, cx: number, cz: number, r: number, a: number, y = 0, len = 0) { return new Frame(k, [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], Math.sin(a), -Math.cos(a), len); }
  world(u: number, v: number, w: number): V3 { return [this.o[0] + u * this.xx + w * this.zx, this.o[1] + v, this.o[2] + u * this.xz + w * this.zz]; }
  dir(u: number, v: number, w: number): V3 { return [u * this.xx + w * this.zx, v, u * this.xz + w * this.zz]; }
  at(u: number, v: number, w: number, len = this.len) { return new Frame(this.k, this.world(u, v, w), this.xx, this.xz, len); }
  face(m: Mat, p: V3[], c: Rgb, o: FaceOpt = {}) { this.k.poly(m, p.map((q) => this.world(...q)), c, o.n ? { ...o, n: this.dir(...o.n) } : o); }
  box(m: Mat, u0: number, u1: number, v0: number, v1: number, w0: number, w1: number, c: Rgb, o: { skip?: string; worn?: number; a?: number } = {}) {
    const { skip = "b", a = 1 } = o, b = this.k.fine ? (o.worn ?? 0) : 0, j = () => (b ? b * (0.5 + this.k.rnd()) : 0);
    const [U0, U1, V0, V1, W0, W1] = [u0 + j(), u1 - j(), v0 + (skip.includes("d") ? 0 : j()), v1 - j(), w0 + (skip.includes("b") ? 0 : j()), w1 - j()];
    const f = (s: string, p: V3[]) => { if (!skip.includes(s)) this.face(m, p, c, { a }); };
    f("f", [[U0, V0, w1], [U1, V0, w1], [U1, V1, w1], [U0, V1, w1]]);
    f("b", [[U1, V0, w0], [U0, V0, w0], [U0, V1, w0], [U1, V1, w0]]);
    f("l", [[u0, V0, W0], [u0, V0, W1], [u0, V1, W1], [u0, V1, W0]]);
    f("r", [[u1, V0, W1], [u1, V0, W0], [u1, V1, W0], [u1, V1, W1]]);
    f("t", [[U0, v1, W1], [U1, v1, W1], [U1, v1, W0], [U0, v1, W0]]);
    f("d", [[U0, v0, W0], [U1, v0, W0], [U1, v0, W1], [U0, v0, W1]]);
    if (!b) return;
    f("t", [[U0, V1, w1], [U1, V1, w1], [U1, v1, W1], [U0, v1, W1]]);
    f("l", [[u0, V0, W1], [U0, V0, w1], [U0, V1, w1], [u0, V1, W1]]);
    f("r", [[U1, V0, w1], [u1, V0, W1], [u1, V1, W1], [U1, V1, w1]]);
    f("t", [[u0, V1, W0], [u0, V1, W1], [U0, v1, W1], [U0, v1, W0]]);
    f("t", [[u1, V1, W1], [u1, V1, W0], [U1, v1, W0], [U1, v1, W1]]);
    f("t", [[u0, V1, W1], [U0, V1, w1], [U0, v1, W1]]);
    f("t", [[U1, V1, w1], [u1, V1, W1], [U1, v1, W1]]);
    if (!skip.includes("d")) f("d", [[U0, v0, W1], [U1, v0, W1], [U1, V0, w1], [U0, V0, w1]]);
    if (!skip.includes("b")) f("t", [[U1, V1, w0], [U0, V1, w0], [U0, v1, W0], [U1, v1, W0]]);
  }
  flat(m: Mat, p: V2[], holes: V2[][], w: number, c: Rgb, a: number | ((u: number, v: number) => number) = 1) {
    const span = (i: 0 | 1) => { const l = p.map((q) => q[i]); return Math.max(...l) - Math.min(...l); };
    if (!this.k.fine && Math.min(span(0), span(1)) < 0.3) return;
    const all = [p, ...holes].map((l) => l.map(([x, y]) => new T.Vector2(x, y)));
    if (T.ShapeUtils.isClockWise(all[0])) all[0].reverse();
    for (let i = 1; i < all.length; i++) if (!T.ShapeUtils.isClockWise(all[i])) all[i].reverse();
    const pts = all.flat(), s = this.k.soup(m, c), n = this.dir(0, 0, 1), g0 = this.o[0] * n[2] - this.o[2] * n[0];
    const ids = pts.map((q) => s.vert(this.world(q.x, q.y, w), n, g0 + q.x, q.y + this.o[1], c, typeof a === "number" ? a : a(q.x, q.y)));
    for (const [i, j, k] of T.ShapeUtils.triangulateShape(all[0], all.slice(1))) s.tri(ids[i], ids[j], ids[k]);
  }
  rim(m: Mat, p: V2[], w0: number, w1: number, c: Rgb, o: { closed?: boolean; inward?: boolean; a?: number } = {}) {
    const n = p.length, { closed = true, inward = false, a = 1 } = o;
    let run = this.o[1] + p[0][1];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [q, r] = [p[i], p[(i + 1) % n]], next = run + Math.hypot(r[0] - q[0], r[1] - q[1]), f: V3[] = [[q[0], q[1], w1], [q[0], q[1], w0], [r[0], r[1], w0], [r[0], r[1], w1]], uv: V2[] = [[w1, run], [w0, run], [w0, next], [w1, next]];
      this.face(m, inward ? f.reverse() : f, c, m === "stone" ? { a, uv: inward ? uv.reverse() : uv } : { a });
      run = next;
    }
  }
  slab(m: Mat, p: V2[], w0: number, w1: number, c: Rgb, a = 1) { this.flat(m, p, [], w1, c, a); this.rim(m, area(p) > 0 ? p : [...p].reverse(), w0, w1, c, { a }); }
  side(m: Mat, p: V2[], u0: number, u1: number, c: Rgb, a = 1) {
    const tris = T.ShapeUtils.triangulateShape(p.map(([w, v]) => new T.Vector2(w, v)), []), up = area(p) > 0;
    for (const [u, k] of [[u0, -1], [u1, 1]]) for (const t of tris) { const q = t.map((i): V3 => [u, p[i][1], p[i][0]]); this.face(m, (k < 0) === up ? q : q.reverse(), c, { n: [k, 0, 0], a }); }
    const l = up ? p : [...p].reverse();
    for (let i = 0; i < l.length; i++) { const [q, r] = [l[i], l[(i + 1) % l.length]]; if (q[0] < 1e-4 && r[0] < 1e-4) continue; this.face(m, [[u0, q[1], q[0]], [u1, q[1], q[0]], [u1, r[1], r[0]], [u0, r[1], r[0]]], c, { a }); }
  }
}
const area = (p: V2[]) => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0);

export const rect = (cx: number, cz: number, hx: number, hz = hx): V2[] => [[cx - hx, cz + hz], [cx + hx, cz + hz], [cx + hx, cz - hz], [cx - hx, cz - hz]];
export const arch = (cx: number, spring: number, half: number, rise: number, n = 7): V2[] => {
  const R = (half * half + rise * rise) / (2 * half), end = Math.asin(Math.min(1, rise / R)), out: V2[] = [], stop = rise < half ? end : rise > R ? Math.PI / 2 : rise >= half ? Math.atan2(rise, R - half) : end;
  for (let i = 0; i <= n; i++) { const a = (stop * i) / n; out.push([cx + half - R + Math.cos(a) * R, spring + Math.sin(a) * R]); }
  for (let i = n - 1; i >= 0; i--) out.push([2 * cx - out[i][0], out[i][1]]);
  return out;
};
export const door = (cx: number, low: number, spring: number, half: number, rise: number, n = 7): V2[] => [[cx - half, low], [cx + half, low], ...arch(cx, spring, half, rise, n)];
export const frames = (k: Kit, cx: number, cz: number, r: number, n: number, y: number, phase = 0) => Array.from({ length: n }, (_, i) => Frame.out(k, cx, cz, r, ((i + phase) / n) * Math.PI * 2, y, (2 * Math.PI * r) / n));
export const along = (k: Kit, p: V2, q: V2, n: number, y: number, out = 0) => { const f = Frame.between(k, p, q, y); return Array.from({ length: n }, (_, i) => f.at(((i + 0.5) / n) * f.len, 0, out, f.len / n)); };
