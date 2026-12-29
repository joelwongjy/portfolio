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

const hues = new Map<string, T.Color>();
const hue = (c: string) => { let had = hues.get(c); if (!had) { if (hues.size > 4000) hues.clear(); hues.set(c, (had = new T.Color(c))); } return had; };

export class Soup {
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
    const base = this.p.length / 3, many = pts.length, acc = new Float32Array(many * 3), world = new Float64Array(many * 3), { v, look, colour, m } = this;
    for (let i = 0, o = 0; i < many; i++, o += 3) { const q = pts[i]; v.set(q[0], q[1], q[2]).applyMatrix4(m); world[o] = v.x; world[o + 1] = v.y; world[o + 2] = v.z; }
    for (let j = 0; j < tris.length; j += 3) {
      const a = tris[j] * 3, b = tris[j + 1] * 3, c = tris[j + 2] * 3, ax = world[a], ay = world[a + 1], az = world[a + 2];
      const ux = world[b] - ax, uy = world[b + 1] - ay, uz = world[b + 2] - az, vx = world[c] - ax, vy = world[c + 1] - ay, vz = world[c + 2] - az;
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (let e = 0; e < 3; e++) { const i = tris[j + e], o = (weld ? weld[i] : i) * 3; acc[o] += nx; acc[o + 1] += ny; acc[o + 2] += nz; }
    }
    for (let i = 0; i < many; i++) {
      const o = (weld ? weld[i] : i) * 3, l = Math.hypot(acc[o], acc[o + 1], acc[o + 2]) || 1, dye = tint?.(i), u = uv[i], w = i * 3;
      this.p.push(world[w], world[w + 1], world[w + 2]);
      if (own) { v.set(...own[i]).transformDirection(m).multiplyScalar(0.8); v.set(v.x + (acc[o] / l) * 0.2, v.y + (acc[o + 1] / l) * 0.2, v.z + (acc[o + 2] / l) * 0.2).normalize(); this.n.push(v.x, v.y, v.z); } else this.n.push(acc[o] / l, acc[o + 1] / l, acc[o + 2] / l);
      this.t.push(u?.[0] ?? 0, u?.[1] ?? 0);
      colour.copy(hue(dye ?? look.c)).multiplyScalar(this.shade);
      this.c.push(colour.r, colour.g, colour.b);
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
  geometry(clear = false) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new T.Int8BufferAttribute(fill(new Int8Array(this.n.length), (i) => Math.round(this.n[i] * 127)), 3, true));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.t, 2));
    if (clear) g.setAttribute("color", new T.Uint8BufferAttribute(fill(new Uint8Array((this.p.length / 3) * 4), (i) => (i % 4 === 3 ? 255 : Math.min(255, this.c[(i >> 2) * 3 + (i % 4)] * 255))), 4, true));
    else g.setAttribute("color", new T.Uint8BufferAttribute(fill(new Uint8Array(this.c.length), (i) => Math.round(Math.min(1, Math.max(0, this.c[i])) * 255)), 3, true));
    if (!clear) g.setAttribute("aKind", new T.Uint8BufferAttribute(fill(new Uint8Array(this.k.length), (i) => (i % 4 === 2 ? this.k[i] * 50 : Math.min(1, Math.max(0, this.k[i])) * 255)), 4, true));
    g.setIndex(this.p.length / 3 > 65535 ? new T.Uint32BufferAttribute(this.i, 1) : new T.Uint16BufferAttribute(this.i, 1));
    return g;
  }
}

export const range = (n: number, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
export const inside = (x: number, z: number, ps: P[]) => {
  let hit = false;
  for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) if (ps[i][1] > z !== ps[j][1] > z && x < ((ps[j][0] - ps[i][0]) * (z - ps[i][1])) / (ps[j][1] - ps[i][1]) + ps[i][0]) hit = !hit;
  return hit;
};
export const gap = (x: number, z: number, a: P, b: P) => {
  const [ex, ez] = [b[0] - a[0], b[1] - a[1]], t = Math.min(1, Math.max(0, ((x - a[0]) * ex + (z - a[1]) * ez) / (ex * ex + ez * ez || 1)));
  return Math.hypot(x - a[0] - ex * t, z - a[1] - ez * t);
};
export const reach = (x: number, z: number, ps: P[], closed = true) => {
  let d = 1e9;
  for (let i = closed ? 0 : 1; i < ps.length; i++) d = Math.min(d, gap(x, z, ps[(i + ps.length - 1) % ps.length], ps[i]));
  return d;
};
export const area = (ps: P[]) => ps.reduce((s, p, i) => { const q = ps[(i + 1) % ps.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

export const shifted = (pts: P[], off: number) => {
  const out: P[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], u = Math.atan2(p[1] - a[1], p[0] - a[0]), v = Math.atan2(b[1] - p[1], b[0] - p[0]), first = i ? u : v, turn = i && i < pts.length - 1 ? Math.atan2(Math.sin(v - u), Math.cos(v - u)) : 0, t = first + turn / 2, l = off / Math.max(0.6, Math.cos(turn / 2));
    const q: P = [p[0] - Math.sin(t) * l, p[1] + Math.cos(t) * l];
    if (reach(q[0], q[1], pts, false) > Math.abs(off) - 0.03) out.push(q);
  });
  return out;
};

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
