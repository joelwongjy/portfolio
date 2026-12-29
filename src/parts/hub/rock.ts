import * as T from "three";

import type { P } from "../../core/plan";
import { fill, random } from "../../core/tools";

export type V = [number, number, number];
export type Look = { c: string; ao?: number; kind?: number; rough?: number; slip?: number; vary?: number };

const fade = (t: number) => t * t * (3 - 2 * t);
const hash = (x: number, y: number, z: number) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647 - 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const noise = (x: number, y: number, z = 0) => {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)], [u, v, w] = [fade(x - i), fade(y - j), fade(z - k)];
  const e = (c: number) => { const a = hash(i, j, k + c), b = hash(i + 1, j, k + c), d = hash(i, j + 1, k + c), f = hash(i + 1, j + 1, k + c); return (a + (b - a) * u) * (1 - v) + (d + (f - d) * u) * v; };
  return e(0) * (1 - w) + e(1) * w;
};
export const rough = (x: number, y: number, z = 0) => noise(x, y, z) * 0.6 + noise(x * 2.1 + 7, y * 2.1, z * 2.1) * 0.27 + noise(x * 4.3, y * 4.3 + 3, z * 4.3) * 0.13 - 0.5;

export class Rock {
  p: number[] = []; n: number[] = []; t: number[] = []; c: number[] = []; k: number[] = []; i: number[] = [];
  r = random(4401);
  m = new T.Matrix4();
  private colour = new T.Color();
  private v = new T.Vector3();
  look: Look = { c: "#888888" };
  slip = 0;
  shade = 1;
  paint(look: Look) {
    this.look = look;
    this.slip = look.slip ?? this.r();
    this.shade = 1 + (this.r() - 0.5) * (look.vary ?? 0.2);
    return this;
  }
  put(x: number, y: number, z: number, yaw: number, make: () => void, pitch = 0, roll = 0) {
    const old = this.m;
    this.m = old.clone().multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll, "YXZ")).setPosition(x, y, z));
    make();
    this.m = old;
  }
  mesh(pts: V[], uv: P[], tris: number[], weld: number[] | null = null, ao: number[] | null = null, tint: ((i: number) => string | null) | null = null, own: V[] | null = null) {
    const base = this.p.length / 3, acc = new Float32Array(pts.length * 3), world = pts.map((q) => this.v.set(...q).applyMatrix4(this.m).toArray() as V);
    const id = (i: number) => (weld ? weld[i] : i);
    for (let j = 0; j < tris.length; j += 3) {
      const [a, b, c] = [world[tris[j]], world[tris[j + 1]], world[tris[j + 2]]];
      const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]];
      const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      for (let e = 0; e < 3; e++) { const o = id(tris[j + e]) * 3; acc[o] += nx; acc[o + 1] += ny; acc[o + 2] += nz; }
    }
    const { look } = this;
    for (let i = 0; i < pts.length; i++) {
      const o = id(i) * 3, l = Math.hypot(acc[o], acc[o + 1], acc[o + 2]) || 1, dye = tint?.(i);
      if (acc[o] === 0 && acc[o + 1] === 0 && acc[o + 2] === 0) acc[o + 1] = 1;
      this.p.push(...world[i]);
      if (own) { this.v.set(...own[i]).transformDirection(this.m).multiplyScalar(0.8); this.v.set(this.v.x + (acc[o] / l) * 0.2, this.v.y + (acc[o + 1] / l) * 0.2, this.v.z + (acc[o + 2] / l) * 0.2).normalize(); this.n.push(this.v.x, this.v.y, this.v.z); } else this.n.push(acc[o] / l, acc[o + 1] / l, acc[o + 2] / l);
      this.t.push(uv[i]?.[0] ?? 0, uv[i]?.[1] ?? 0);
      this.colour.set(dye ?? look.c).multiplyScalar(this.shade);
      this.c.push(this.colour.r, this.colour.g, this.colour.b);
      this.k.push(this.slip, (look.ao ?? 1) * (ao ? ao[i] : 1), look.kind ?? 0, look.rough ?? 0.85);
    }
    for (const q of tris) this.i.push(base + q);
  }
  sheet(us: number[], vs: number[], f: (u: number, v: number) => V, o: { flip?: boolean; ring?: boolean; ao?: (u: number, v: number) => number; uv?: (u: number, v: number) => P; tint?: (u: number, v: number) => string } = {}) {
    const pts: V[] = [], uv: P[] = [], ao: number[] = [], tris: number[] = [], w = us.length;
    for (const v of vs) for (const u of us) { pts.push(f(u, v)); uv.push(o.uv ? o.uv(u, v) : [u, v]); ao.push(o.ao ? o.ao(u, v) : 1); }
    for (let y = 0; y < vs.length - 1; y++) for (let x = 0; x < w - 1; x++) {
      const a = y * w + x, b = a + 1, c = a + w, d = c + 1;
      if (o.flip) tris.push(a, c, b, b, c, d); else tris.push(a, b, c, b, d, c);
    }
    const weld = o.ring ? pts.map((_, i) => (i % w === w - 1 ? i - w + 1 : i)) : null;
    this.mesh(pts, uv, tris, weld, ao, o.tint ? (i) => o.tint!(us[i % w], vs[Math.floor(i / w)]) : null);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, bevel = 0) {
    const [a, b, c] = [w / 2, h / 2, d / 2];
    const face = (o: V, s: V, t: V, l: number, m: number, along: boolean) => {
      const e = bevel, us = e ? [-1, -1 + e / l, 1 - e / l, 1] : [-1, 1], vs = e ? [-1, -1 + e / m, 1 - e / m, 1] : [-1, 1], k = Math.hypot(...o);
      this.sheet(us, vs, (u, v) => { const drop = e && (Math.abs(u) === 1 || Math.abs(v) === 1) ? 1 - (e * 0.6) / k : 1; const pu = e ? u * (1 - (Math.abs(u) === 1 ? (e * 0.4) / l : 0)) : u, pv = e ? v * (1 - (Math.abs(v) === 1 ? (e * 0.4) / m : 0)) : v; return [x + o[0] * drop + s[0] * pu + t[0] * pv, y + o[1] * drop + s[1] * pu + t[1] * pv, z + o[2] * drop + s[2] * pu + t[2] * pv]; }, { uv: (u, v) => (along ? [(v * m) / 0.6 + this.slip * 9, (u * l) / 1.2 + this.slip * 5] : [(u * l) / 0.6 + this.slip * 9, (v * m) / 1.2 + this.slip * 5]) });
    };
    face([0, 0, c], [a, 0, 0], [0, b, 0], a, b, a > b);
    face([0, 0, -c], [-a, 0, 0], [0, b, 0], a, b, a > b);
    face([a, 0, 0], [0, 0, -c], [0, b, 0], c, b, c > b);
    face([-a, 0, 0], [0, 0, c], [0, b, 0], c, b, c > b);
    face([0, b, 0], [a, 0, 0], [0, 0, -c], a, c, a > c);
    face([0, -b, 0], [a, 0, 0], [0, 0, c], a, c, a > c);
  }
  bar(a: V, b: V, w: number, h: number, bevel = 0) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d);
    this.put((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(d[0], d[2]), () => this.box(0, 0, 0, w, h, l, bevel), -Math.asin(d[1] / l));
  }
  tube(pts: V[], r: number | ((f: number) => number), sides = 6, steps = pts.length === 2 ? 1 : 10) {
    const line = pts.length === 2 ? new T.LineCurve3(new T.Vector3(...pts[0]), new T.Vector3(...pts[1])) : new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(...q)));
    const fr = line.computeFrenetFrames(steps, false), at = new T.Vector3();
    this.sheet(Array.from({ length: sides + 1 }, (_, i) => i / sides), Array.from({ length: steps + 1 }, (_, i) => i / steps), (u, v) => {
      line.getPointAt(v, at);
      const j = Math.round(v * steps), a = u * Math.PI * 2, R = typeof r === "function" ? r(v) : r, [c, s] = [Math.cos(a) * R, Math.sin(a) * R];
      return [at.x + fr.normals[j].x * c + fr.binormals[j].x * s, at.y + fr.normals[j].y * c + fr.binormals[j].y * s, at.z + fr.normals[j].z * c + fr.binormals[j].z * s];
    }, { ring: true });
  }
  turn(profile: P[], at: V = [0, 0, 0], sides = 12, from = 0, to = Math.PI * 2) {
    const whole = to - from > 6.28;
    this.sheet(Array.from({ length: sides + 1 }, (_, i) => i / sides), profile.map((_, i) => i), (u, v) => { const a = from + (to - from) * u, [r, y] = profile[v]; return [at[0] + Math.sin(a) * r, at[1] + y, at[2] + Math.cos(a) * r]; }, { ring: whole, uv: (u, v) => [u * 2, profile[v][1]] });
  }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new T.Int8BufferAttribute(fill(new Int8Array(this.n.length), (i) => Math.round(this.n[i] * 127)), 3, true));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.t, 2));
    g.setAttribute("color", new T.Uint8BufferAttribute(fill(new Uint8Array(this.c.length), (i) => Math.round(Math.min(1, Math.max(0, this.c[i])) * 255)), 3, true));
    g.setAttribute("aKind", new T.Uint8BufferAttribute(fill(new Uint8Array(this.k.length), (i) => (i % 4 === 2 ? this.k[i] * 50 : Math.min(1, Math.max(0, this.k[i])) * 255)), 4, true));
    g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1));
    return g;
  }
}

export const range = (n: number, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

export class Path {
  s = [0];
  constructor(public pts: P[]) { for (let i = 1; i < pts.length; i++) this.s.push(this.s[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); }
  get length() { return this.s[this.s.length - 1]; }
  spot(d: number): P {
    let i = 1;
    while (i < this.s.length - 1 && this.s[i] < d) i++;
    const t = (d - this.s[i - 1]) / (this.s[i] - this.s[i - 1] || 1), [a, b] = [this.pts[i - 1], this.pts[i]];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  at(d: number, off = 0, soft = 0.09): P {
    const p = this.spot(d), a = this.spot(Math.max(0, d - soft)), b = this.spot(Math.min(this.length, d + soft)), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - ((b[1] - a[1]) / l) * off, p[1] + ((b[0] - a[0]) / l) * off];
  }
}
export const STONES = ["#b1aca5", "#bdb6ab", "#b5aaa1", "#bcaba3", "#a9abac", "#a7abaf", "#c4baac", "#a29e99", "#b5a8a0", "#aeabac"];
export const BUFF = ["#b3a690", "#aa9d88", "#b9ac98", "#a69a87"];
type Fn = (s: number) => number;
export type Hole = (s: number, y: number) => [number, number] | null;

const curved = (path: Path, off: number) => (a: number, b: number) => { const p = path.at(a, off), q = path.at(b, off), m = path.at((a + b) / 2, off); return Math.hypot((p[0] + q[0]) / 2 - m[0], (p[1] + q[1]) / 2 - m[1]) > 0.006; };

export const courses = (k: Rock, path: Path, o: { off: number; out: number; top: Fn; low: Fn; tall?: number; long?: number; from?: number; to?: number; hole?: Hole; depth?: number; plain?: boolean }) => {
  const { off, out, top, low, tall = 0.2, long = 0.5, from = 0, to = path.length, depth = 0.026 } = o;
  const deep = Math.max(...range(24, from, to).map((s) => top(s) - low(s))), rows = Math.ceil(deep / tall);
  const bent = curved(path, off);
  for (let r = 0; r < rows; r++) {
    const y = (s: number, v: number) => Math.max(low(s), top(s) - (r + 1 - v) * tall);
    const spans: [number, number][] = [], mid = (from + to) / 2;
    const cut = o.hole?.(mid, top(mid) - (r + 0.5) * tall);
    if (cut) spans.push([from, cut[0]], [cut[1], to]); else spans.push([from, to]);
    for (const [a, b] of spans) {
      if (b - a < 0.04) continue;
      k.paint({ c: "#8c857b", ao: 0.72, rough: 0.95, kind: 1, vary: 0 }).sheet(range(Math.max(1, Math.ceil((b - a) / (o.plain ? 2 : 0.15))), a, b).filter((s, i, all) => !i || i === all.length - 1 || o.plain || bent(all[i - 1], all[i + 1])), [0, 1], (s, v) => { const p = path.at(s, off - out * 0.014); return [p[0], y(s, v), p[1]]; }, { flip: out < 0 });
      let s = a - (r % 2 ? long * 0.5 : k.r() * 0.1);
      while (s < b - 0.02) {
        const n = s + long * (0.72 + k.r() * 0.62), s0 = Math.max(a, s) + 0.005, s1 = Math.min(b, n) - 0.005;
        s = n;
        if (s1 - s0 < 0.05 || top(s0) - r * tall - low(s0) < 0.03) continue;
        const e = 0.022 / (s1 - s0), c = STONES[Math.floor(k.r() ** 1.15 * STONES.length)], f = k.r() * 40, puff = depth * (0.55 + k.r() * 0.8);
        k.paint({ c, vary: 0.2, rough: 0.9 }).sheet(o.plain || !bent(s0, s1) ? [0, e, 1 - e, 1] : [0, e, 0.5, 1 - e, 1], [0, 0.1, 0.9, 1], (u, v) => {
          const rim = u === 0 || u === 1 || v === 0 || v === 1, at = s0 + (s1 - s0) * u;
          const p = path.at(at, off + out * (rim ? 0 : puff * (0.45 + noise(u * 3 + f, v * 2 + f) * 1.1)));
          return [p[0], y(at, 0.03 + v * 0.94), p[1]];
        }, { flip: out < 0, ao: (u, v) => (u === 0 || u === 1 || v === 0 || v === 1 ? 0.74 : 1) });
      }
    }
  }
};

export const coping = (k: Rock, path: Path, o: { off: number; wide: number; top: Fn; tall?: number; long?: number; from?: number; to?: number }) => {
  const { off, wide, top, tall = 0.11, long = 0.78, from = 0, to = path.length } = o, sign = Math.sign(wide), w = Math.abs(wide);
  const cut: P[] = [[-0.035, 0], [-0.05, 0.018], [-0.05, tall * 0.62], [-0.028, tall * 0.93], [0.03, tall], [w / 2, tall * 1.04], [w - 0.03, tall], [w + 0.028, tall * 0.93], [w + 0.05, tall * 0.62], [w + 0.05, 0.018], [w + 0.035, 0]];
  const n = Math.max(1, Math.round((to - from) / long)), step = (to - from) / n;
  for (let i = 0; i < n; i++) {
    const s0 = from + i * step + 0.004, s1 = from + (i + 1) * step - 0.004, f = k.r() * 30, lift = (k.r() - 0.5) * 0.006;
    k.paint({ c: BUFF[Math.floor(k.r() * BUFF.length)], kind: 1, rough: 0.78, vary: 0.16 }).sheet(curved(path, off)(s0, s1) ? [0, 0.012, 0.2, 0.5, 0.8, 0.988, 1] : [0, 0.012, 0.988, 1], cut.map((_, j) => j), (u, j) => {
      const s = s0 + (s1 - s0) * u, end = u === 0 || u === 1 ? 0.012 : 0, [d, y] = cut[j], q = Math.min(w + 0.05 - end, Math.max(-0.05 + end, d)), p = path.at(s, off + sign * q);
      return [p[0], top(s) + y - (j > 1 && j < 9 ? end : 0) + lift + (noise(s * 4 + f, d * 6) - 0.5) * 0.008, p[1]];
    }, { flip: sign > 0, ao: (u) => (u === 0 || u === 1 ? 0.55 : 1) });
  }
  for (const [s, side] of [[from, 0], [to, 1]]) {
    k.paint({ c: BUFF[0], kind: 1, rough: 0.8 });
    const p = (d: number) => path.at(s, off + sign * d);
    k.sheet([-0.04, w + 0.04], [0, tall], (d, y) => { const q = p(d); return [q[0], top(s) + y, q[1]]; }, { flip: (side === 1) === sign > 0 });
  }
};

export const pier = (k: Rock, x: number, z: number, yaw: number, low: number, high: number, plain = false) => k.put(x, 0, z, yaw, () => {
  const w = 0.78, rows = Math.round((high - low) / 0.21), h = (high - low) / rows;
  for (let r = 0; r < rows; r++) for (let e = 0; e < 4; e++) k.put(0, 0, 0, (e * Math.PI) / 2, () => {
    const cut = (r + e) % 2 ? 0.58 : 0.42;
    for (const [a, b] of [[0, cut], [cut, 1]]) {
      const f = k.r() * 30;
      k.paint({ c: STONES[Math.floor(k.r() * STONES.length)], vary: 0.24, rough: 0.9 }).sheet([0, 0.08, 0.92, 1], [0, 0.1, 0.9, 1], (u, v) => {
        const rim = u === 0 || u === 1 || v === 0 || v === 1;
        return [(a + (b - a) * u - 0.5) * w + (u === 0 ? 0.004 : u === 1 ? -0.004 : 0), low + (r + 0.02 + v * 0.96) * h, w / 2 + (rim ? -0.012 : 0.008 + noise(u * 3 + f, v * 2) * 0.026)];
      }, { ao: (u, v) => (u === 0 || u === 1 || v === 0 || v === 1 ? 0.6 : 1) });
    }
  });
  k.paint({ c: "#6a635a", ao: 0.7 }).box(0, (low + high) / 2, 0, w - 0.03, high - low, w - 0.03);
  k.paint({ c: BUFF[0], kind: 1, rough: 0.8 }).box(0, high + 0.05, 0, w + 0.16, 0.1, w + 0.16, 0.022);
  k.paint({ c: BUFF[2], kind: 1, rough: 0.8 }).box(0, high + 0.13, 0, w + 0.02, 0.07, w + 0.02, 0.02);
  if (plain) return;
  k.paint({ c: BUFF[1], kind: 1, rough: 0.8 }).turn([[w * 0.68, high + 0.16], [w * 0.66, high + 0.2], [0.09, high + 0.47], [0.05, high + 0.5]], [0, 0, 0], 4, Math.PI / 4, Math.PI * 2 + Math.PI / 4);
  k.paint({ c: BUFF[3], kind: 1, rough: 0.8 }).turn([[0.05, high + 0.48], [0.075, high + 0.52], [0.11, high + 0.58], [0.115, high + 0.64], [0.085, high + 0.71], [0.03, high + 0.745], [0.001, high + 0.75]], [0, 0, 0], 12);
});
