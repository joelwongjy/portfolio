import * as T from "three";

import { fill, random } from "../../core/tools";

export type V = [number, number, number];
export type Paint = { c: string; k?: [number, number, number, number]; wash?: number };
export const v3 = (p: V | T.Vector3) => (p instanceof T.Vector3 ? p : new T.Vector3(...p));
const [A, B, N, F] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()];

export class Soup {
  p: number[] = []; n: number[] = []; u: number[] = []; c: number[] = []; k: number[] = []; i: number[] = [];
  m = new T.Matrix4();
  r = random(11);
  tint = new T.Color("#ffffff");
  kind: number[] = [0, 0, 0, 0];
  ou = 0; ov = 0; fine = 1;

  paint(x: Paint) {
    const w = 1 + (this.r() - 0.5) * (x.wash ?? 0.06);
    this.tint.set(x.c).multiplyScalar(w);
    this.kind = x.k ?? [0, 0.42, 0.4, 0.5];
    this.ou = this.r() * 7;
    this.ov = this.r() * 7;
    return this;
  }
  at(x: number, y: number, z: number, yaw: number, make: () => void, scale = 1, tilt: V = [0, 0, 0]) {
    const old = this.m.clone();
    this.m.multiply(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(tilt[0], yaw + tilt[1], tilt[2], "YXZ")), new T.Vector3(scale, scale, scale)));
    make();
    this.m = old;
  }
  v(p: T.Vector3, n: T.Vector3, u: number, v: number, tint = this.tint, kind = this.kind) {
    F.copy(p).applyMatrix4(this.m);
    this.p.push(F.x, F.y, F.z);
    F.copy(n).transformDirection(this.m);
    this.n.push(F.x, F.y, F.z);
    this.u.push(u, v);
    this.c.push(tint.r, tint.g, tint.b);
    this.k.push(kind[0], kind[1], kind[2], kind[3]);
    return this.p.length / 3 - 1;
  }
  tri(a: number, b: number, c: number) {
    const { p, n } = this;
    A.set(p[b * 3] - p[a * 3], p[b * 3 + 1] - p[a * 3 + 1], p[b * 3 + 2] - p[a * 3 + 2]);
    B.set(p[c * 3] - p[a * 3], p[c * 3 + 1] - p[a * 3 + 1], p[c * 3 + 2] - p[a * 3 + 2]);
    N.crossVectors(A, B);
    const s = N.x * (n[a * 3] + n[b * 3] + n[c * 3]) + N.y * (n[a * 3 + 1] + n[b * 3 + 1] + n[c * 3 + 1]) + N.z * (n[a * 3 + 2] + n[b * 3 + 2] + n[c * 3 + 2]);
    if (s < 0) this.i.push(a, c, b);
    else this.i.push(a, b, c);
  }
  get mid() { return this.fine < 1 && this.fine >= 0.2; }
  quad(a: number, b: number, c: number, d: number) { this.tri(a, b, c); this.tri(a, c, d); }

  box(size: V, at: V, bevel = 0.006, rot: V = [0, 0, 0]) {
    if (this.fine < 0.2 && [...size].sort((a, b) => b - a)[1] < 0.03) return;
    const old = this.m.clone();
    this.m.multiply(new T.Matrix4().compose(new T.Vector3(...at), new T.Quaternion().setFromEuler(new T.Euler(...rot)), new T.Vector3(1, 1, 1)));
    const h = size.map((s) => s / 2), b = this.fine < 1 ? 0 : Math.min(bevel, ...h.map((s) => s * 0.45));
    const long = size.indexOf(Math.max(...size));
    const id: number[][][] = [];
    const key = (s: number[]) => (s[0] > 0 ? 4 : 0) + (s[1] > 0 ? 2 : 0) + (s[2] > 0 ? 1 : 0);
    const corners = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x, y, z])));
    for (let a = 0; a < 3; a++) {
      id[a] = [];
      const others = [0, 1, 2].filter((q) => q !== a), g = others.includes(long) ? long : others[1], w = others.find((q) => q !== g)!;
      for (const s of corners) {
        const q = s.map((e, j) => e * (j === a ? h[j] : h[j] - b));
        const n = new T.Vector3();
        n.setComponent(a, s[a]);
        id[a][key(s)] = [this.v(new T.Vector3(...(q as V)), n, q[w] + this.ou + a * 0.37, q[g] + this.ov)];
      }
      for (const s of [-1, 1]) {
        const c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const e = [0, 0, 0]; e[a] = s; e[others[0]] = x; e[others[1]] = y; return id[a][key(e)][0]; });
        this.quad(c[0], c[1], c[2], c[3]);
      }
    }
    if (b > 0.0005) {
      for (let a = 0; a < 3; a++) {
        const [x, y] = [0, 1, 2].filter((q) => q !== a);
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
          const e = [-1, 1].map((sa) => { const s = [0, 0, 0]; s[a] = sa; s[x] = sx; s[y] = sy; return key(s); });
          this.quad(id[x][e[0]][0], id[x][e[1]][0], id[y][e[1]][0], id[y][e[0]][0]);
        }
      }
      for (const s of corners) this.tri(id[0][key(s)][0], id[1][key(s)][0], id[2][key(s)][0]);
    }
    this.m = old;
  }
  turn(profile: [number, number][], at: V, seg = 16, o: { flute?: number; count?: number; from?: number; to?: number; sharp?: number; phase?: number; squash?: number; whole?: boolean } = {}) {
    if (o.whole && this.mid) seg = Math.min(seg, 10);
    else if (this.fine < 1) { if (Math.max(...profile.map((q) => q[0])) < (this.fine < 0.2 ? 0.05 : 0.024)) return; if (this.fine < 0.2 && profile.length > 4) profile = profile.filter((_, j) => j === 0 || j === profile.length - 1 || j % 2 === 1); o = { ...o, flute: 0 }; seg = Math.max(4, Math.round(seg > 30 ? 5 : seg * this.fine)); if (profile.length > 5) profile = profile.filter((_, j) => j === 0 || j === profile.length - 1 || j % 3 === 1); }
    const old = this.m.clone();
    this.m.multiply(new T.Matrix4().makeTranslation(...at));
    const [from, to, phase, z] = [o.from ?? 0, o.to ?? 1e9, o.phase ?? 0, o.squash ?? 1];
    const slope = (j: number) => { const [a, b] = [profile[j], profile[j + 1]]; const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
    const cut = Math.cos(o.sharp ?? 0.6);
    for (let j = 0; j < profile.length - 1; j++) {
      const s = slope(j), flat = Math.abs(s[1]) > 0.94;
      const blend = (q: number) => { if (q < 0 || q >= profile.length - 1) return s; const t = slope(q); return t[0] * s[0] + t[1] * s[1] > cut ? [t[0] + s[0], t[1] + s[1]] : s; };
      const ends = [blend(j - 1), blend(j + 1)];
      let last: number[] = [];
      for (let q = 0; q <= seg; q++) {
        const t = (q / seg) * Math.PI * 2 + phase;
        const row = [0, 1].map((e) => {
          const [r0, y] = profile[j + e];
          const on = o.flute && y >= from && y <= to;
          const w = on ? Math.cos(t * o.count!) : 0;
          const r = r0 * (1 - (on ? o.flute! * (0.5 - 0.5 * w) ** 2 : 0));
          const lean = on ? Math.sin(t * o.count!) * (0.5 - 0.5 * w) * o.flute! * o.count! : 0;
          const [nr, ny] = ends[e];
          const n = new T.Vector3(Math.cos(t) * nr - Math.sin(t) * lean, ny, (Math.sin(t) * nr + Math.cos(t) * lean) / z).normalize();
          return this.v(new T.Vector3(Math.cos(t) * r, y, Math.sin(t) * r * z), n, flat ? Math.cos(t) * r0 + this.ou : t * Math.max(r0, 0.03) + this.ou, flat ? Math.sin(t) * r0 + this.ov : y + this.ov);
        });
        if (q) this.quad(last[0], row[0], row[1], last[1]);
        last = row;
      }
    }
    this.m = old;
  }
  tube(points: (V | T.Vector3)[], radius: number | ((f: number) => number), seg = 6, smooth = 0, round = true) {
    if (this.fine < 1) { if (Math.max(typeof radius === "number" ? radius : Math.max(radius(0), radius(1))) < (this.fine < 0.2 ? 0.019 : 0.0135)) return; seg = 3; round = false; smooth = Math.ceil(smooth * this.fine * 0.8); }
    let pts = points.map((p) => v3(p).clone());
    if (smooth) pts = new T.CatmullRomCurve3(pts, false, "centripetal").getPoints(smooth);
    const f = typeof radius === "number" ? () => radius : radius;
    const side = new T.Vector3(0, 0, 1);
    let [last, along]: [number[], number] = [[], 0];
    const dir = new T.Vector3();
    for (let j = 0; j < pts.length; j++) {
      dir.copy(pts[Math.min(j + 1, pts.length - 1)]).sub(pts[Math.max(j - 1, 0)]).normalize();
      if (!j && Math.abs(dir.z) > 0.9) side.set(1, 0, 0);
      side.addScaledVector(dir, -side.dot(dir)).normalize();
      const up = new T.Vector3().crossVectors(dir, side);
      if (j) along += pts[j].distanceTo(pts[j - 1]);
      const r = f(j / (pts.length - 1));
      const row: number[] = [];
      for (let q = 0; q <= seg; q++) {
        const t = (q / seg) * Math.PI * 2;
        const n = side.clone().multiplyScalar(Math.cos(t)).addScaledVector(up, Math.sin(t));
        row.push(this.v(pts[j].clone().addScaledVector(n, r), n, t * r + this.ou, along + this.ov));
      }
      if (j) for (let q = 0; q < seg; q++) this.quad(last[q], last[q + 1], row[q + 1], row[q]);
      if (round && (!j || j === pts.length - 1)) {
        const n = dir.clone().multiplyScalar(j ? 1 : -1), c = this.v(pts[j].clone().addScaledVector(n, r * 0.5), n, this.ou, along + this.ov);
        for (let q = 0; q < seg; q++) this.tri(c, row[q], row[q + 1]);
      }
      last = row;
    }
  }
  ball(r: number, at: V, seg = 12, squash = 1) {
    if (this.fine < 1 && r < 0.05) return;
    const rows = Math.max(4, Math.round(seg * 0.6));
    this.turn([...Array(rows + 1)].map((_, j) => { const a = -Math.PI / 2 + (j / rows) * Math.PI; return [Math.max(0.0001, Math.cos(a) * r), Math.sin(a) * r * squash] as [number, number]; }), at, seg, { sharp: 1.5, whole: r > 0.15 });
  }
  hoop(r: number, thick: number, at: V, axis: "x" | "y" | "z" = "y", seg = 20, side = 6) {
    if (this.fine < 1) { if (thick < 0.0135) return; seg = Math.ceil(seg * 0.5); }
    const pts = [...Array(seg + 1)].map((_, j) => { const a = (j / seg) * Math.PI * 2, [c, s] = [Math.cos(a) * r, Math.sin(a) * r]; return new T.Vector3(...(axis === "y" ? [c, 0, s] : axis === "x" ? [0, c, s] : [c, s, 0]) as V).add(v3(at)); });
    this.tube(pts, thick, side, 0, false);
  }
  slab(shape: T.Shape, depth: number, at: V, rot: V = [0, 0, 0], steps = 8) {
    const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: this.fine === 1, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 1, curveSegments: Math.ceil(steps * this.fine) });
    this.at(at[0], at[1], at[2], 0, () => this.geometry(g), 1, rot);
  }
  geometry(g: T.BufferGeometry) {
    const [p, n, x] = [g.attributes.position, g.attributes.normal, g.index];
    const base = this.p.length / 3, [a, b] = [new T.Vector3(), new T.Vector3()];
    for (let j = 0; j < p.count; j++) { a.fromBufferAttribute(p, j); b.fromBufferAttribute(n, j); this.v(a, b, (Math.abs(b.x) > 0.7 ? a.z : a.x) + this.ou, (Math.abs(b.y) > 0.7 ? a.z : a.y) + this.ov); }
    const count = x ? x.count : p.count;
    for (let j = 0; j < count; j += 3) this.tri(base + (x ? x.getX(j) : j), base + (x ? x.getX(j + 1) : j + 1), base + (x ? x.getX(j + 2) : j + 2));
    g.dispose();
  }
  sheet(f: (u: number, v: number) => V, uv: [number, number, number, number], nu: number, nv: number, flex: (u: number, v: number) => number[] = () => [0, 0, 0.8, 0]) {
    const at = (u: number, v: number) => new T.Vector3(...f(u, v));
    const e = 0.004, rows: number[][] = [];
    for (let j = 0; j <= nv; j++) {
      rows.push([]);
      for (let q = 0; q <= nu; q++) {
        const [u, v] = [q / nu, j / nv];
        const du = at(Math.min(1, u + e), v).sub(at(Math.max(0, u - e), v)), dv = at(u, Math.min(1, v + e)).sub(at(u, Math.max(0, v - e)));
        rows[j].push(this.v(at(u, v), du.cross(dv).normalize(), uv[0] + (uv[2] - uv[0]) * u, uv[1] + (uv[3] - uv[1]) * v, this.tint, flex(u, v)));
      }
    }
    for (let j = 0; j < nv; j++) for (let q = 0; q < nu; q++) this.quad(rows[j][q], rows[j][q + 1], rows[j + 1][q + 1], rows[j + 1][q]);
  }
  stamp(o: Soup, m: T.Matrix4) {
    const base = this.p.length / 3, e = this.m.clone().multiply(m), q = new T.Matrix3().getNormalMatrix(e);
    for (let j = 0; j < o.p.length; j += 3) {
      F.set(o.p[j], o.p[j + 1], o.p[j + 2]).applyMatrix4(e); this.p.push(F.x, F.y, F.z);
      F.set(o.n[j], o.n[j + 1], o.n[j + 2]).applyMatrix3(q).normalize(); this.n.push(F.x, F.y, F.z);
      this.c.push(o.c[j], o.c[j + 1], o.c[j + 2]);
    }
    for (const v of o.u) this.u.push(v);
    for (const v of o.k) this.k.push(v);
    for (const v of o.i) this.i.push(v + base);
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute("normal", new T.BufferAttribute(fill(new Int8Array(this.n.length), (i) => Math.round(this.n[i] * 127)), 3, true));
    g.setAttribute("uv", new T.BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute("color", new T.BufferAttribute(fill(new Uint16Array(this.c.length), (i) => Math.round(Math.min(1, this.c[i]) * 65535)), 3, true));
    g.setAttribute("kind", new T.BufferAttribute(new Float32Array(this.k), 4));
    g.setIndex(new T.BufferAttribute(this.p.length / 3 > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), 1));
    this.p = this.n = this.u = this.c = this.k = this.i = [];
    return g;
  }
}
