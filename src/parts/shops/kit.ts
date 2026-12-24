import * as T from "three";

import { random } from "../../core/tools";
import { digest, recall, record } from "./shade";

export type V2 = [number, number];
export type V3 = [number, number, number];
export type Rgb = [number, number, number];
export type Mat = "paint" | "wood" | "floor" | "brick" | "plaster" | "stone" | "tile" | "brass" | "iron" | "gold" | "cloth" | "wall" | "goods" | "print" | "gilt" | "glass" | "globe" | "lead" | "soft" | "gloss" | "shade";
const ALIGNED = new Set<Mat>(["brick", "plaster", "stone", "tile", "floor", "wall"]);
const BARE = new Set<Mat>(["glass", "shade", "gilt", "globe", "lead"]);
const INNER = new Set<Mat>(["wood", "floor", "wall", "soft", "gloss", "goods", "print", "cloth", "brass", "iron"]);
export const NO = 8;

const cache = new Map<string, Rgb>();
export const rgb = (hex: string): Rgb => {
  let c = cache.get(hex);
  if (!c) { const k = new T.Color(hex); cache.set(hex, (c = [k.r, k.g, k.b])); }
  return c;
};
export const dim = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
export const mix = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const arc = (cx: number, cy: number, rx: number, a0: number, a1: number, n: number, ry = rx): V2[] => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as V2; });
export const rect = (x0: number, x1: number, y0: number, y1: number): V2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

class Soup {
  d: number[] = [];
  inner = false;
  n = 0; k = 0;
  p = new Float32Array(12288); q = new Int8Array(16384); t = new Float32Array(8192); c = new Uint8Array(16384); e = new Float32Array(16384); l = new Uint8Array(16384); i = new Uint32Array(16384);
  private room(n: number) {
    if ((this.n + n) * 3 <= this.p.length) return;
    const up = <A extends Float32Array | Int8Array | Uint8Array>(a: A): A => { const b = new (a.constructor as new (n: number) => A)(a.length * 2); b.set(a); return b; };
    this.p = up(this.p); this.q = up(this.q); this.t = up(this.t); this.c = up(this.c); this.e = up(this.e); this.l = up(this.l);
  }
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, r: number, g: number, b: number, a: number, e0: number, e1: number, e2: number, e3: number) {
    this.room(1);
    const i = this.n++, j = i * 4;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.q[j] = nx * 127; this.q[j + 1] = ny * 127; this.q[j + 2] = nz * 127;
    this.t[i * 2] = u; this.t[i * 2 + 1] = v;
    this.c[j] = Math.min(255, Math.sqrt(r) * 255); this.c[j + 1] = Math.min(255, Math.sqrt(g) * 255); this.c[j + 2] = Math.min(255, Math.sqrt(b) * 255); this.c[j + 3] = a * 255;
    this.e[j] = e0; this.e[j + 1] = e1; this.e[j + 2] = e2; this.e[j + 3] = e3;
    return i;
  }
  tri(a: number, b: number, c: number) {
    if (this.k + 3 > this.i.length) { const j = new Uint32Array(this.i.length * 2); j.set(this.i); this.i = j; }
    this.i[this.k++] = a; this.i[this.k++] = b; this.i[this.k++] = c;
  }
}

export type PropIndex = Record<string, { n: number; k: number; lo: V3; size: V3; p: number; q: number; u: number; i: number }>;
type Glyph = { w: number; c: number[][] };
export type Fonts = Record<string, { cap: number; space: number; g: Record<string, Glyph> }>;
type Lamp = { p: V3; c: Rgb; reach: number; near: boolean };
type Blocker = { o: V3; n: V3; r1: V3; r2: V3; box: number[] };
export type BoxOpt = { b?: number; skip?: string; a?: number; edge?: boolean };
export type Prof = V2[];
export type Place = { yaw?: number; s?: number; rx?: number; rz?: number; tint?: Rgb };

const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const unit = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const area = (c: number[]) => { let s = 0; for (let i = 0; i < c.length; i += 2) { const j = (i + 2) % c.length; s += c[i] * c[j + 1] - c[j] * c[i + 1]; } return s; };
const holds = (c: number[], x: number, y: number) => {
  let w = false;
  for (let i = 0; i < c.length; i += 2) { const j = (i + 2) % c.length; if (c[i + 1] > y !== c[j + 1] > y && x < ((c[j] - c[i]) * (y - c[i + 1])) / (c[j + 1] - c[i + 1]) + c[i]) w = !w; }
  return w;
};

const caster = (list: Blocker[]) => {
  const order: Blocker[] = [], boxes: number[] = [], next: number[] = [], from: number[] = [], to: number[] = [];
  const split = (part: Blocker[]) => {
    const id = from.length, box = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9];
    for (const b of part) for (let i = 0; i < 6; i += 2) { box[i] = Math.min(box[i], b.box[i]); box[i + 1] = Math.max(box[i + 1], b.box[i + 1]); }
    boxes.push(...box); from.push(0); to.push(0); next.push(0);
    if (part.length <= 4) { from[id] = order.length; order.push(...part); to[id] = order.length; }
    else {
      const wide = [box[1] - box[0], box[3] - box[2], box[5] - box[4]], k = wide.indexOf(Math.max(...wide)) * 2;
      part.sort((a, b) => a.box[k] + a.box[k + 1] - b.box[k] - b.box[k + 1]);
      split(part.slice(0, part.length >> 1)); split(part.slice(part.length >> 1));
    }
    next[id] = from.length;
  };
  if (list.length) split(list.slice());
  const B = new Float64Array(boxes), total = from.length;
  return (p: V3, d: V3, far: number) => {
    const ix = 1 / (d[0] || 1e-12), iy = 1 / (d[1] || 1e-12), iz = 1 / (d[2] || 1e-12);
    for (let i = 0; i < total;) {
      const j = i * 6, x0 = (B[j] - p[0]) * ix, x1 = (B[j + 1] - p[0]) * ix, y0 = (B[j + 2] - p[1]) * iy, y1 = (B[j + 3] - p[1]) * iy, z0 = (B[j + 4] - p[2]) * iz, z1 = (B[j + 5] - p[2]) * iz;
      if (Math.max(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1), 0) > Math.min(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1), far)) { i = next[i]; continue; }
      for (let q = from[i]; q < to[i]; q++) {
        const b = order[q], w = b.n[0] * d[0] + b.n[1] * d[1] + b.n[2] * d[2];
        if (w > -1e-5 && w < 1e-5) continue;
        const ox = b.o[0] - p[0], oy = b.o[1] - p[1], oz = b.o[2] - p[2], t = (b.n[0] * ox + b.n[1] * oy + b.n[2] * oz) / w;
        if (t < 0.012 || t > far) continue;
        const hx = d[0] * t - ox, hy = d[1] * t - oy, hz = d[2] * t - oz, u = hx * b.r1[0] + hy * b.r1[1] + hz * b.r1[2];
        if (u < 0 || u > 1) continue;
        const v = hx * b.r2[0] + hy * b.r2[1] + hz * b.r2[2];
        if (v >= 0 && v <= 1) return true;
      }
      i++;
    }
    return false;
  };
};

export class Kit {
  soups = new Map<string, Soup>();
  chunk = "west";
  lot = 0;
  rnd = random(41);
  m = new T.Matrix4();
  base = new T.Matrix4();
  front = 0;
  outside = false;
  private starts = new Map<Soup, number>();
  private blockers: Blocker[] = [];
  private lamps: Lamp[] = [];
  solids: { a: V2; b: V2 }[] = [];
  constructor(readonly fonts: Fonts, readonly index: PropIndex, readonly bin: ArrayBuffer) {}

  soup(mat: Mat) {
    const key = `${this.chunk}/${mat}`;
    let s = this.soups.get(key);
    if (!s) { this.soups.set(key, (s = new Soup())); s.inner = INNER.has(mat); }
    if (!this.starts.has(s)) this.starts.set(s, s.n);
    return s;
  }
  at(x: number, y: number, z: number, yaw: number, make: () => void, rx = 0, rz = 0, s = 1) {
    const keep = this.m;
    this.m = keep.clone().multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, yaw, rz, "YXZ")), new T.Vector3(s, s, s)));
    make();
    this.m = keep;
  }
  world(x: number, y: number, z: number): V3 { const e = this.m.elements; return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]]; }
  dir(x: number, y: number, z: number): V3 { const e = this.m.elements; return unit([e[0] * x + e[4] * y + e[8] * z, e[1] * x + e[5] * y + e[9] * z, e[2] * x + e[6] * y + e[10] * z]); }
  put(s: Soup, p: V3, n: V3, u: number, v: number, c: Rgb, a = 1, e0 = NO, e1 = NO, e2 = NO, e3 = NO) {
    const w = this.world(p[0], p[1], p[2]), d = this.dir(n[0], n[1], n[2]);
    const b = this.base.elements;
    s.d[s.n] = s.inner && !this.outside ? Math.max(0, -((w[0] - b[12]) * b[8] + (w[2] - b[14]) * b[10]) - this.front) : 0;
    return s.vert(w[0], w[1], w[2], d[0], d[1], d[2], u, v, c[0], c[1], c[2], a, e0, e1, e2, e3);
  }

  open(make: () => void) { const keep = this.outside; this.outside = true; make(); this.outside = keep; }
  block(o: V3, a: V3, b: V3) {
    const O = this.world(...o), A = sub(this.world(...a), O), B = sub(this.world(...b), O), n = unit(cross(A, B)), k = dot(cross(A, B), n);
    this.blockers.push({ o: O, n, r1: cross(B, n).map((v) => v / k) as V3, r2: cross(n, A).map((v) => v / k) as V3, box: [0, 1, 2].flatMap((i) => { const e = [O[i], O[i] + A[i], O[i] + B[i], O[i] + A[i] + B[i]]; return [Math.min(...e) - 1e-3, Math.max(...e) + 1e-3]; }) });
  }
  lamp(x: number, y: number, z: number, c: Rgb, reach = 1, near = false) { this.lamps.push({ p: this.world(x, y, z), c, reach, near }); }

  quad(mat: Mat, a: V3, b: V3, c: V3, d: V3, col: Rgb, o: { uv?: V2[]; e?: boolean | number[][]; a?: number; block?: boolean } = {}) {
    const n = unit(cross(sub(b, a), sub(d, a))), s = this.soup(mat), w = Math.hypot(...sub(b, a)), h = Math.hypot(...sub(d, a)), pts = [a, b, c, d];
    let uv = o.uv;
    if (!uv) {
      if (ALIGNED.has(mat)) uv = pts.map((p) => (Math.abs(n[1]) > 0.7 ? [p[0], p[2]] : Math.abs(n[0]) > Math.abs(n[2]) ? [p[2], p[1]] : [p[0], p[1]]) as V2);
      else { const r = this.rnd() * 5, q = this.rnd() * 5; uv = w >= h ? [[r, q], [r + w, q], [r + w, q + h], [r, q + h]] : [[r, q], [r, q + w], [r + h, q + w], [r + h, q]]; }
    }
    const e = o.e === true ? [[0, w, 0, h], [w, 0, 0, h], [w, 0, h, 0], [0, w, h, 0]] : Array.isArray(o.e) ? o.e : null;
    const ids = pts.map((p, i) => this.put(s, p, n, uv![i][0], uv![i][1], col, o.a ?? 1, ...((e ? e[i] : [NO, NO, NO, NO]) as [number, number, number, number])));
    s.tri(ids[0], ids[1], ids[2]); s.tri(ids[0], ids[2], ids[3]);
    if (o.block) this.block(a, b, d);
  }

  box(mat: Mat, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, c: Rgb, o: BoxOpt = {}) {
    const size = [x1 - x0, y1 - y0, z1 - z0], b = Math.min(o.b ?? 0.004, size[0] * 0.3, size[1] * 0.3, size[2] * 0.3), skip = o.skip ?? "", s = this.soup(mat), lo = [x0, y0, z0], hi = [x1, y1, z1];
    const long = size[0] >= size[1] && size[0] >= size[2] ? 0 : size[1] >= size[2] ? 1 : 2, r = this.rnd() * 5, q = this.rnd() * 5, al = ALIGNED.has(mat);
    const names = ["l", "r", "d", "t", "b", "f"];
    const uvOf = (p: number[], ax: number): V2 => {
      if (al) return ax === 1 ? [p[0], p[2]] : ax === 0 ? [p[2], p[1]] : [p[0], p[1]];
      const others = [0, 1, 2].filter((k) => k !== ax), g = others.includes(long) ? long : others[0], h = others.find((k) => k !== g)!;
      return [p[g] + r, p[h] + q + ax * 0.37];
    };
    const face = (ax: number, side: number) => {
      const i = (ax + 1) % 3, j = (ax + 2) % 3, ids: number[] = [], n: V3 = [0, 0, 0];
      n[ax] = side ? 1 : -1;
      for (const [a, d] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const p = [0, 0, 0]; p[ax] = side ? hi[ax] : lo[ax]; p[i] = a ? hi[i] - b : lo[i] + b; p[j] = d ? hi[j] - b : lo[j] + b;
        const t = uvOf(p, ax), S = size[i], H = size[j], ea = a ? S - b : b, eb = d ? H - b : b;
        ids.push(o.edge === false ? this.put(s, p as V3, n, t[0], t[1], c, o.a ?? 1) : this.put(s, p as V3, n, t[0], t[1], c, o.a ?? 1, ea, S - ea, eb, H - eb));
      }
      if (side) { s.tri(ids[0], ids[1], ids[2]); s.tri(ids[0], ids[2], ids[3]); } else { s.tri(ids[0], ids[2], ids[1]); s.tri(ids[0], ids[3], ids[2]); }
    };
    const on = (ax: number, side: number) => !skip.includes(names[ax * 2 + side]);
    for (let ax = 0; ax < 3; ax++) for (const side of [0, 1]) if (on(ax, side)) face(ax, side);
    if (b < 0.0008) return;
    for (let ax = 0; ax < 3; ax++) {
      const i = (ax + 1) % 3, j = (ax + 2) % 3;
      for (const a of [0, 1]) for (const d of [0, 1]) {
        if (!on(i, a) || !on(j, d)) continue;
        const n: V3 = [0, 0, 0]; n[i] = a ? 0.7071 : -0.7071; n[j] = d ? 0.7071 : -0.7071;
        const ids: number[] = [];
        for (const [t, w] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
          const p = [0, 0, 0]; p[ax] = t ? hi[ax] - b : lo[ax] + b;
          p[i] = w ? (a ? hi[i] : lo[i]) : a ? hi[i] - b : lo[i] + b; p[j] = w ? (d ? hi[j] - b : lo[j] + b) : d ? hi[j] : lo[j];
          const uv = uvOf(p, i); ids.push(this.put(s, p as V3, n, uv[0], uv[1], c, o.a ?? 1, 0, NO, NO, NO));
        }
        if ((a === d) === true) { s.tri(ids[0], ids[2], ids[1]); s.tri(ids[0], ids[3], ids[2]); } else { s.tri(ids[0], ids[1], ids[2]); s.tri(ids[0], ids[2], ids[3]); }
      }
    }
  }

  sweep(mat: Mat, path: V2[], prof: Prof, c: Rgb | Rgb[], o: { plane?: "xz" | "xy"; closed?: boolean; base?: number; caps?: boolean; smooth?: number; mitre?: [number, number] } = {}) {
    const n = path.length, flat = o.plane === "xy", closed = o.closed ?? false, base = o.base ?? 0, soft = Math.cos(((o.smooth ?? 40) * Math.PI) / 180), s = this.soup(mat);
    const norm = (a: V2, b: V2): V2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
    const off = path.map((_, i): V2 => {
      const p = closed || i ? norm(path[(i + n - 1) % n], path[i]) : norm(path[0], path[1]), q = closed || i < n - 1 ? norm(path[i], path[(i + 1) % n]) : p, k = Math.max(0.3, 1 + p[0] * q[0] + p[1] * q[1]);
      return [(p[0] + q[0]) / k, (p[1] + q[1]) / k];
    });
    const at = (i: number, j: number): V3 => { const a = path[i][0] + off[i][0] * prof[j][0], b = path[i][1] + off[i][1] * prof[j][0], h = prof[j][1] + base; if (o.mitre && !flat && (i === 0 || i === n - 1)) return [a + (i ? 1 : -1) * o.mitre[i ? 1 : 0] * b, h, b]; return flat ? [a, b, h] : [a, h, b]; };
    const segs = prof.slice(1).map((p, j) => { const d: V2 = [p[0] - prof[j][0], p[1] - prof[j][1]], l = Math.hypot(d[0], d[1]) || 1e-6; return { d: [d[0] / l, d[1] / l] as V2, l }; });
    const joint = (j: number) => { const a = segs[j - 1], b = segs[j]; if (!a || !b) return { smooth: false, s: 0 }; return { smooth: a.d[0] * b.d[0] + a.d[1] * b.d[1] > soft, s: a.d[0] * b.d[1] - a.d[1] * b.d[0] }; };
    const slip = this.rnd() * 5;
    let run = slip;
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const k = (i + 1) % n, L = Math.hypot(path[k][0] - path[i][0], path[k][1] - path[i][1]), N = norm(path[i], path[k]);
      const nor = (d: V2): V3 => (flat ? [N[0] * d[1], N[1] * d[1], -d[0]] : [N[0] * d[1], -d[0], N[1] * d[1]]);
      let girth = 0;
      for (let j = 0; j < segs.length; j++) {
        const g = segs[j], A = joint(j), B = joint(j + 1), avg = (x: V2, y: V2): V2 => { const q: V2 = [x[0] + y[0], x[1] + y[1]], l = Math.hypot(q[0], q[1]) || 1; return [q[0] / l, q[1] / l]; };
        const n0 = nor(A.smooth ? avg(g.d, segs[j - 1].d) : g.d), n1 = nor(B.smooth ? avg(g.d, segs[j + 1].d) : g.d);
        const e0 = A.smooth || !A.s ? [NO, NO] : A.s > 0 ? [0, g.l] : [0, -g.l], e1 = B.smooth || !B.s ? [NO, NO] : B.s > 0 ? [g.l, 0] : [-g.l, 0], col = Array.isArray(c[0]) ? (c as Rgb[])[j % c.length] : (c as Rgb);
        const ids = [this.put(s, at(i, j), n0, run, girth, col, 1, e0[0], e1[0]), this.put(s, at(k, j), n0, run + L, girth, col, 1, e0[0], e1[0]), this.put(s, at(k, j + 1), n1, run + L, girth + g.l, col, 1, e0[1], e1[1]), this.put(s, at(i, j + 1), n1, run, girth + g.l, col, 1, e0[1], e1[1])];
        if (flat) { s.tri(ids[0], ids[2], ids[1]); s.tri(ids[0], ids[3], ids[2]); } else { s.tri(ids[0], ids[1], ids[2]); s.tri(ids[0], ids[2], ids[3]); }
        girth += g.l;
      }
      run += L;
    }
    if (closed || o.caps === false || prof.length < 3) return;
    const col = Array.isArray(c[0]) ? (c as Rgb[])[0] : (c as Rgb), tris = T.ShapeUtils.triangulateShape(prof.map(([x, y]) => new T.Vector2(x, y)), []);
    for (const i of [0, n - 1]) {
      const N = i ? norm(path[n - 2], path[n - 1]) : norm(path[0], path[1]), t: V2 = i ? [N[1], -N[0]] : [-N[1], N[0]], nn: V3 = flat ? [t[0], t[1], 0] : [t[0], 0, t[1]];
      const ids = prof.map((_, j) => this.put(s, at(i, j), nn, prof[j][0], prof[j][1], col));
      for (const [a, b, d] of tris) {
        const u = sub(at(i, b), at(i, a)), v = sub(at(i, d), at(i, a));
        if (dot(cross(u, v), nn) > 0) s.tri(ids[a], ids[b], ids[d]); else s.tri(ids[a], ids[d], ids[b]);
      }
    }
  }

  lathe(mat: Mat, x: number, y: number, z: number, prof: Prof, seg: number, c: Rgb | Rgb[], o: { flute?: number; from?: number; to?: number; smooth?: number } = {}) {
    const s = this.soup(mat), a0 = o.from ?? 0, a1 = o.to ?? Math.PI * 2, soft = Math.cos(((o.smooth ?? 38) * Math.PI) / 180), wide = Math.max(...prof.map((p) => p[0])), r0 = this.rnd() * 3;
    const segs = prof.slice(1).map((p, j) => { const d: V2 = [p[0] - prof[j][0], p[1] - prof[j][1]], l = Math.hypot(d[0], d[1]) || 1e-6; return { d: [d[0] / l, d[1] / l] as V2, l }; });
    let girth = 0;
    for (let j = 0; j < segs.length; j++) {
      const g = segs[j], p = segs[j - 1], q = segs[j + 1], near = (h: typeof g | undefined): V2 => { if (!h || h.d[0] * g.d[0] + h.d[1] * g.d[1] < soft) return g.d; const v: V2 = [h.d[0] + g.d[0], h.d[1] + g.d[1]], l = Math.hypot(v[0], v[1]) || 1; return [v[0] / l, v[1] / l]; };
      const sp = p ? p.d[0] * g.d[1] - p.d[1] * g.d[0] : 0, sq = q ? g.d[0] * q.d[1] - g.d[1] * q.d[0] : 0, da = near(p), db = near(q), col = Array.isArray(c[0]) ? (c as Rgb[])[j % c.length] : (c as Rgb);
      const e0: V2 = da !== g.d || !sp ? [NO, NO] : sp > 0 ? [0, g.l] : [0, -g.l], e1: V2 = db !== g.d || !sq ? [NO, NO] : sq > 0 ? [g.l, 0] : [-g.l, 0], ids: number[][] = [[], []];
      for (let i = 0; i <= seg; i++) {
        const t = a0 + ((a1 - a0) * i) / seg, cs = Math.cos(t), sn = Math.sin(t), fl = o.flute ? 1 - o.flute * (0.5 - 0.5 * Math.cos((i * Math.PI * 2) / 4)) : 1;
        for (const [k, [r, h], d, e] of [[0, prof[j], da, 0], [1, prof[j + 1], db, 1]] as [number, V2, V2, number][]) ids[k].push(this.put(s, [x + cs * r * fl, y + h, z + sn * r * fl], [cs * d[1], -d[0], sn * d[1]], girth + e * g.l + r0, t * wide, col, 1, e0[e], e1[e]));
      }
      for (let i = 0; i < seg; i++) {
        const [a, b, d, e] = [ids[0][i], ids[0][i + 1], ids[1][i + 1], ids[1][i]];
        if (prof[j][0] > 1e-5) s.tri(a, d, b);
        if (prof[j + 1][0] > 1e-5) s.tri(a, e, d);
      }
      girth += g.l;
    }
  }

  tube(mat: Mat, pts: V3[], r: number | ((t: number) => number), seg: number, c: Rgb, closed = false) {
    const s = this.soup(mat), n = pts.length, rows: number[][] = [];
    let up: V3 = [0.1, 1, 0.05], run = 0;
    for (let i = 0; i <= (closed ? n : n - 1); i++) {
      const p = pts[i % n], a = closed ? pts[(i + n - 1) % n] : pts[Math.max(0, i - 1)], b = closed ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)], t = unit(sub(b, a));
      let x = cross(up, t); if (Math.hypot(...x) < 0.05) x = cross([1, 0, 0.1], t); x = unit(x);
      const y = cross(t, x); up = y;
      if (i) run += Math.hypot(...sub(p, pts[(i - 1) % n]));
      const R = typeof r === "function" ? r(i / Math.max(1, n - 1)) : r;
      rows.push(Array.from({ length: seg + 1 }, (_, k) => { const q = (k / seg) * Math.PI * 2, cs = Math.cos(q), sn = Math.sin(q), d: V3 = [x[0] * cs + y[0] * sn, x[1] * cs + y[1] * sn, x[2] * cs + y[2] * sn]; return this.put(s, [p[0] + d[0] * R, p[1] + d[1] * R, p[2] + d[2] * R], d, run, q * R, c); }));
    }
    for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < seg; k++) { const [a, b, d, e] = [rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k]]; s.tri(a, b, d); s.tri(a, d, e); }
  }

  extrude(mat: Mat, outer: V2[], holes: V2[][], z0: number, z1: number, c: Rgb, o: { b?: number; side?: Rgb; sideMat?: Mat; bevelC?: Rgb; back?: boolean; smooth?: number } = {}) {
    const b = o.b ?? 0.003, soft = Math.cos(((o.smooth ?? 32) * Math.PI) / 180), side = o.side ?? c, sm = o.sideMat ?? mat;
    const cw = (l: V2[]) => { let a = 0; l.forEach((p, i) => { const q = l[(i + 1) % l.length]; a += p[0] * q[1] - q[0] * p[1]; }); return a < 0; };
    const loops = [outer, ...holes].map((l, i) => (cw(l) === (i > 0) ? l : l.slice().reverse()));
    const insets = loops.map((l) => l.map((p, i): V2 => {
      const a = l[(i + l.length - 1) % l.length], q = l[(i + 1) % l.length], n0 = unit([-(p[1] - a[1]), p[0] - a[0], 0]), n1 = unit([-(q[1] - p[1]), q[0] - p[0], 0]), k = Math.max(0.35, 1 + n0[0] * n1[0] + n0[1] * n1[1]);
      return [p[0] + ((n0[0] + n1[0]) / k) * b, p[1] + ((n0[1] + n1[1]) / k) * b];
    }));
    const fs = this.soup(mat), all = insets.map((l) => l.map(([x, y]) => new T.Vector2(x, y))), pts = insets.flat(), r = this.rnd() * 3, tris = T.ShapeUtils.triangulateShape(all[0], all.slice(1)), al = ALIGNED.has(mat);
    const cap = (z: number, nz: number) => { const ids = pts.map((p) => this.put(fs, [p[0], p[1], z], [0, 0, nz], p[0] + (al ? 0 : r), p[1], c)); for (const [a, d, e] of tris) nz > 0 ? fs.tri(ids[a], ids[d], ids[e]) : fs.tri(ids[a], ids[e], ids[d]); };
    cap(z1, 1); if (o.back) cap(z0, -1);
    loops.forEach((l, li) => {
      const inn = insets[li]; let run = 0;
      const ns = l.map((p, i) => { const q = l[(i + 1) % l.length]; return unit([q[1] - p[1], -(q[0] - p[0]), 0]); });
      for (let i = 0; i < l.length; i++) {
        const j = (i + 1) % l.length, n = ns[i], p0 = ns[(i + l.length - 1) % l.length], n2 = ns[j], N0 = dot(n, p0) > soft ? unit([n[0] + p0[0], n[1] + p0[1], 0]) : n, N1 = dot(n, n2) > soft ? unit([n[0] + n2[0], n[1] + n2[1], 0]) : n, L = Math.hypot(l[j][0] - l[i][0], l[j][1] - l[i][1]);
        const S = this.soup(sm), zt = z1 - b, H = zt - z0, ids = [this.put(S, [l[i][0], l[i][1], z0], N0, run, 0, side, 1, H), this.put(S, [l[j][0], l[j][1], z0], N1, run + L, 0, side, 1, H), this.put(S, [l[j][0], l[j][1], zt], N1, run + L, H, side, 1, 0), this.put(S, [l[i][0], l[i][1], zt], N0, run, H, side, 1, 0)];
        S.tri(ids[0], ids[1], ids[2]); S.tri(ids[0], ids[2], ids[3]);
        if (b > 0) {
          const up = (v: V3): V3 => unit([v[0], v[1], 1]), B = this.soup(mat), bc = o.bevelC ?? c, k = [this.put(B, [l[i][0], l[i][1], zt], up(N0), run, 0, bc, 1, 0), this.put(B, [l[j][0], l[j][1], zt], up(N1), run + L, 0, bc, 1, 0), this.put(B, [inn[j][0], inn[j][1], z1], up(N1), run + L, b, bc, 1, 0), this.put(B, [inn[i][0], inn[i][1], z1], up(N0), run, b, bc, 1, 0)];
          B.tri(k[0], k[1], k[2]); B.tri(k[0], k[2], k[3]);
        }
        run += L;
      }
    });
  }

  grid(mat: Mat, nu: number, nv: number, fn: (u: number, v: number) => V3, col: Rgb | ((u: number, v: number) => Rgb), scale: V2 = [1, 1]) {
    const s = this.soup(mat), h = 1e-3, base = s.n;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = fn(u, v), a = sub(fn(Math.min(1, u + h), v), fn(Math.max(0, u - h), v)), b = sub(fn(u, Math.min(1, v + h)), fn(u, Math.max(0, v - h)));
      this.put(s, p, unit(cross(a, b)), u * scale[0], v * scale[1], typeof col === "function" ? col(u, v) : col);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = base + j * (nu + 1) + i, b = a + 1, c = b + nu + 1, d = a + nu + 1; s.tri(a, b, c); s.tri(a, c, d); }
  }

  letters(str: string, font: string, h: number, max = 1e9, gap = 0.04) {
    const f = this.fonts[font], track = gap * 1000, w = [...str].reduce((a, c) => a + (c === " " ? f.space + track : (f.g[c]?.w ?? 0) + track), -track), k = Math.min(h / f.cap, max / w);
    let x = (-w * k) / 2;
    const out: { x: number; outer: V2[]; holes: V2[][] }[] = [];
    for (const ch of str) {
      const g = f.g[ch];
      if (!g || ch === " ") { x += (f.space + track) * k; continue; }
      const big = g.c.filter((c) => area(c) < 0), pts = (c: number[]) => { const l: V2[] = []; for (let i = 0; i < c.length; i += 2) l.push([x + c[i] * k, c[i + 1] * k]); return l; };
      for (const c of big) out.push({ x, outer: pts(c), holes: g.c.filter((q) => area(q) > 0 && holds(c, q[0], q[1])).map(pts) });
      x += (g.w + track) * k;
    }
    return { shapes: out, width: w * k, height: f.cap * k };
  }
  text(mat: Mat, str: string, font: string, h: number, x: number, y: number, z: number, depth: number, c: Rgb, o: { max?: number; gap?: number; side?: Rgb; sideMat?: Mat; b?: number; bevelC?: Rgb } = {}) {
    const l = this.letters(str, font, h, o.max, o.gap);
    this.at(x, y - l.height / 2, z, 0, () => { for (const s of l.shapes) this.extrude(mat, s.outer, s.holes, 0, depth, c, { b: o.b ?? Math.min(0.009, h * 0.032), side: o.side, sideMat: o.sideMat, bevelC: o.bevelC }); });
    return l;
  }

  prop(id: string, x: number, y: number, z: number, o: Place = {}) {
    const g = this.index[id];
    if (!g) throw new Error(`no prop ${id}`);
    const P = new Uint16Array(this.bin, g.p, g.n * 3), N = new Int8Array(this.bin, g.q, g.n * 3), U = new Uint16Array(this.bin, g.u, g.n * 2), I = new Uint16Array(this.bin, g.i, g.k), s = this.soup("goods"), base = s.n, c = o.tint ?? ([1, 1, 1] as Rgb);
    this.at(x, y, z, o.yaw ?? 0, () => {
      for (let i = 0; i < g.n; i++) this.put(s, [g.lo[0] + (P[i * 3] / 65535) * g.size[0], g.lo[1] + (P[i * 3 + 1] / 65535) * g.size[1], g.lo[2] + (P[i * 3 + 2] / 65535) * g.size[2]], [N[i * 3] / 127, N[i * 3 + 1] / 127, N[i * 3 + 2] / 127], U[i * 2] / 65535, U[i * 2 + 1] / 65535, c);
    }, o.rx ?? 0, o.rz ?? 0, o.s ?? 1);
    for (let i = 0; i < g.k; i += 3) s.tri(base + I[i], base + I[i + 1], base + I[i + 2]);
  }

  bake() {
    const spans = [...this.starts].map(([s, from]) => ({ s, from, bare: BARE.has([...this.soups].find(([, v]) => v === s)![0].split("/")[1] as Mat) }));
    for (const { s, from } of spans) for (let i = from; i < s.n; i++) { const deep = s.d[i] ?? 0; s.l[i * 4 + 3] = this.lot * 20 + (deep > 0.08 ? 3 + Math.round(15 * Math.sqrt(Math.min(1, deep / 4))) : 1); }
    const sum = digest(), lit = spans.filter((q) => !q.bare);
    for (const { s, from } of lit) {
      sum.word(s.n - from);
      sum.reals(s.p, from * 3, s.n * 3);
      for (let i = from; i < s.n; i++) { sum.word((s.q[i * 4] << 16) ^ (s.q[i * 4 + 1] << 8) ^ s.q[i * 4 + 2]); sum.real(s.d[i] ?? 0); }
    }
    for (const b of this.blockers) for (const v of [...b.o, ...b.n, ...b.r1, ...b.r2]) sum.real(v);
    for (const q of this.lamps) for (const v of [...q.p, ...q.c, q.reach, q.near ? 1 : 0]) sum.real(v);
    const id = sum.end(), had = recall(id);
    if (had) {
      let at = 0;
      for (const { s, from } of lit) for (let i = from; i < s.n; i++) { s.l[i * 4] = had[at++]; s.l[i * 4 + 1] = had[at++]; s.l[i * 4 + 2] = had[at++]; s.c[i * 4 + 3] = had[at++]; }
    } else {
      this.trace(lit);
      record(id, () => {
        const out = new Uint8Array(lit.reduce((n, { s, from }) => n + s.n - from, 0) * 4);
        let at = 0;
        for (const { s, from } of lit) for (let i = from; i < s.n; i++) { out[at++] = s.l[i * 4]; out[at++] = s.l[i * 4 + 1]; out[at++] = s.l[i * 4 + 2]; out[at++] = s.c[i * 4 + 3]; }
        return out;
      });
    }
    this.starts.clear(); this.blockers = []; this.lamps = [];
  }

  private trace(lit: { s: Soup; from: number }[]) {
    const rays: V3[] = [], N = 22, g = 2.399963;
    for (let i = 0; i < N; i++) { const y = 1 - (i + 0.5) / N, r = Math.sqrt(1 - y * y); rays.push([Math.cos(i * g) * r, y, Math.sin(i * g) * r]); }
    const hit = caster(this.blockers);
    const seen = new Map<number, [number, number, number, number]>(), step = 0.09;
    for (const { s, from } of lit) {
      for (let i = from; i < s.n; i++) {
        const deep = s.d[i] ?? 0;
        const nx = s.q[i * 4] / 127, ny = s.q[i * 4 + 1] / 127, nz = s.q[i * 4 + 2] / 127, px = s.p[i * 3] + nx * 0.04, py = s.p[i * 3 + 1] + ny * 0.04, pz = s.p[i * 3 + 2] + nz * 0.04;
        const kx = Math.round(px / step) + 512, ky = Math.round(py / step) + 8, kz = Math.round(pz / step) + 1024, kn = Math.round(nx * 1.4 + 1.5) * 16 + Math.round(ny * 1.4 + 1.5) * 4 + Math.round(nz * 1.4 + 1.5), id = (((kx * 4096 + kz) * 512 + ky) * 64 + kn) * 2 + (deep > 0.08 ? 1 : 0);
        let v = seen.get(id);
        if (!v) {
          let open = 0;
          const p: V3 = [px, py, pz];
          for (const r of rays) {
            let d: V3 = [r[0] + nx * 1.02, r[1] * 1 + ny * 1.02, r[2] + nz * 1.02];
            const k = r[0] * nx + r[1] * ny + r[2] * nz;
            if (k < 0) d = [nx * 1.02 - r[0], ny * 1.02 - r[1], nz * 1.02 - r[2]];
            if (!hit(p, unit(d), 7)) open++;
          }
          const l: Rgb = [0, 0, 0];
          for (const q of this.lamps) {
            const dx = q.p[0] - px, dy = q.p[1] - py, dz = q.p[2] - pz, d2 = dx * dx + dy * dy + dz * dz;
            if (d2 > 30 || (q.near && deep <= 0.08)) continue;
            const d = Math.sqrt(d2) || 1e-3, f = Math.max(0.06, ((nx * dx + ny * dy + nz * dz) / d) * 0.8 + 0.2) / (deep > 0.08 ? (1 + (d2 / (q.reach * q.reach)) * 0.9) ** 2 : 2 + (d2 / (q.reach * q.reach)) * 3.2);
            if (f < 0.004) continue;
            const k = hit(p, [dx / d, dy / d, dz / d], d - 0.05) ? f * 0.12 : f;
            l[0] += q.c[0] * k; l[1] += q.c[1] * k; l[2] += q.c[2] * k;
          }
          seen.set(id, (v = [l[0], l[1], l[2], open / N]));
        }
        for (let k = 0; k < 3; k++) s.l[i * 4 + k] = Math.min(255, Math.sqrt(v[k] / 3) * 255);
        s.c[i * 4 + 3] = v[3] * 255;
      }
    }
  }

  geometry(s: Soup, mat: Mat) {
    const g = new T.BufferGeometry(), n = s.n;
    g.setAttribute("position", new T.BufferAttribute(s.p.slice(0, n * 3), 3));
    g.setAttribute("normal", new T.BufferAttribute(s.q.slice(0, n * 4), 4, true));
    g.setAttribute("uv", new T.BufferAttribute(s.t.slice(0, n * 2), 2));
    g.setAttribute("tone", new T.BufferAttribute(s.c.slice(0, n * 4), 4, true));
    g.setAttribute("lit", new T.BufferAttribute(s.l.slice(0, n * 4), 4, true));
    if (mat !== "goods") { const e = new Uint16Array(n * 4); for (let i = 0; i < e.length; i++) e[i] = T.DataUtils.toHalfFloat(s.e[i]); g.setAttribute("edge", new T.Float16BufferAttribute(e, 4)); }
    g.setIndex(new T.BufferAttribute(s.i.slice(0, s.k), 1));
    g.computeBoundingSphere();
    return g;
  }
}
