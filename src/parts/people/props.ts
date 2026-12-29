import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

import { B } from "./rig";
import type { Mesh } from "./rig";

type Part = [T.BufferGeometry, number, { p?: [number, number, number]; r?: [number, number, number]; s?: [number, number, number]; bone?: number; dark?: number; sewn?: boolean }?];

const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const pack = (parts: Part[], home: number): Mesh => {
  const words: number[] = [];
  const index: number[] = [];
  const bytes = new ArrayBuffer(28);
  const view = new DataView(bytes);
  let base = 0;
  for (const [source, colour, o = {}] of parts) {
    const g = source.index ? source : source;
    const m = new T.Matrix4().compose(V(...(o.p ?? [0, 0, 0])), new T.Quaternion().setFromEuler(new T.Euler(...(o.r ?? [0, 0, 0]))), V(...(o.s ?? [1, 1, 1])));
    const nm = new T.Matrix3().getNormalMatrix(m);
    const [pos, nor] = [g.attributes.position, g.attributes.normal];
    const [p, n] = [V(0, 0, 0), V(0, 0, 0)];
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(m);
      n.fromBufferAttribute(nor, i).applyMatrix3(nm).normalize();
      [p.x, p.y, p.z, 0].forEach((v, k) => view.setInt16(k * 2, Math.round((v / 2.2) * 32767), true));
      [n.x * 127, n.y * 127, n.z * 127, 4].forEach((v, k) => view.setInt8(8 + k, Math.round(v)));
      view.setUint32(12, 0, true);
      view.setUint32(16, o.bone ?? home, true);
      view.setUint32(20, 255, true);
      [0, colour, Math.round((o.dark ?? 0) * 255), o.sewn ? 255 : 0].forEach((v, k) => view.setUint8(24 + k, v));
      words.push(...new Uint32Array(bytes));
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) index.push(base + g.index.getX(i));
    else for (let i = 0; i < pos.count; i++) index.push(base + i);
    base += pos.count;
  }
  return { verts: base, words: new Uint32Array(words), index: new Uint32Array(index) };
};
let fine = true;
const seg = (n: number, least = 4) => (fine ? n : Math.max(least, Math.round(n * 0.42)));
const cyl = (a: number, b: number, h: number, n: number) => (fine || n > 4 ? new T.CylinderGeometry(a, b, h, seg(n)) : new T.CylinderGeometry(a, b, h, 3, 1, true));
const ball = (r: number, a: number, b: number, ...arc: number[]) => new T.SphereGeometry(r, seg(a, 6), seg(b, 4), ...arc);
const ring = (r: number, w: number, a: number, b: number) => new T.TorusGeometry(r, w, seg(a, 3), seg(b, 12));
const box = (w: number, h: number, d: number, r = 0.01, s = 2) => {
  const round = Math.min(r, w / 2.01, h / 2.01, d / 2.01);
  return fine ? new RoundedBoxGeometry(w, h, d, s, round) : s > 2 ? new RoundedBoxGeometry(w, h, d, 1, round) : new T.BoxGeometry(w, h, d);
};
const lathe = (pts: number[][], n = 26) => {
  const g = new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg(n, 10));
  return g;
};
const bend = (g: T.BufferGeometry, f: (p: T.Vector3) => void) => {
  const p = g.attributes.position;
  const v = V(0, 0, 0);
  for (let i = 0; i < p.count; i++) {
    f(v.fromBufferAttribute(p, i));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
};
const tube = (pts: [number, number, number][], r: number, n = 0, round = 7) => new T.TubeGeometry(pts.length === 2 ? new T.LineCurve3(V(...pts[0]), V(...pts[1])) : new T.CatmullRomCurve3(pts.map((p) => V(...p)), false, "catmullrom", 0.2), pts.length === 2 && !fine ? 1 : seg(n || (pts.length - 1) * 4, pts.length - 1), r, seg(round, 4));
const wheel = (r: number, w: number, spokes: number, bone: number, p: [number, number, number], rim = 4): Part[] => {
  const out: Part[] = [[ring(r - w * 0.5, w * 0.5, 7, 26), 3, { r: [0, Math.PI / 2, 0], bone, p }]];
  out.push([cyl(w * 0.7, w * 0.7, w * 1.6, 10), rim, { r: [0, 0, Math.PI / 2], bone, p }]);
  for (let i = 0; i < spokes; i += fine ? 1 : 2) {
    const a = (i / spokes) * Math.PI * 2;
    out.push([cyl(w * 0.1, w * 0.1, r - w, 4), rim, { r: [a, 0, 0], p: [p[0], p[1] + (Math.cos(a) * (r - w)) / 2, p[2] + (Math.sin(a) * (r - w)) / 2], bone }]);
  }
  return out;
};

const cap = () => {
  const crown = bend(ball(1, 22, 8, 0, Math.PI * 2, 0, Math.PI / 2), (v) => v.set(v.x * 0.089, v.y * 0.098 - 0.004, v.z * 0.113));
  const bill = bend(new T.PlaneGeometry(2, 1, seg(14), seg(3, 1)), (v) => {
    const a = v.x * 1.02;
    const k = v.y + 0.5;
    v.set(Math.sin(a) * (0.088 + k * 0.012), 0.006 - k * 0.018 - a * a * 0.02 * k, Math.cos(a) * 0.108 + k * 0.078 * Math.cos(a * 0.9) ** 0.6);
  });
  const under = bill.clone();
  under.translate(0, -0.004, 0);
  return pack([[crown, 0, { sewn: true }], [bill, 1], [under, 1, { dark: 0.4 }], [ball(0.008, 6, 4), 1, { p: [0, 0.094, 0] }]], B.head);
};
const straw = () => {
  const g = bend(lathe([[0, 0.112], [0.05, 0.11], [0.068, 0.098], [0.078, 0.06], [0.086, 0.0], [0.12, -0.012], [0.165, -0.014], [0.185, -0.006]], 30), (v) => {
    const a = Math.atan2(v.x, v.z);
    const r = Math.hypot(v.x, v.z);
    if (r > 0.1) v.y += Math.sin(a * 2 + 0.6) * 0.016 * ((r - 0.1) / 0.08) - Math.abs(Math.cos(a)) * 0.012;
    v.z *= 1.18;
    v.x *= 1.02;
  });
  const band = bend(lathe([[0.0866, 0.002], [0.0852, 0.03]], 30), (v) => v.set(v.x * 1.03, v.y, v.z * 1.19));
  return pack([[g, 8], [band, 0]], B.head);
};
const ears = () => {
  const band = bend(new T.TorusGeometry(1, 0.052, seg(8, 4), seg(30, 14), Math.PI), (v) => v.set(v.x * 0.092, v.y * 0.112 - 0.012, v.z * 0.12));
  const parts: Part[] = [[band, 1]];
  for (const s of [1, -1]) {
    const pad = bend(ball(1, 20, 12), (v) => v.set(v.x * 0.054, v.y * 0.052, v.z * 0.0115 * (1 - 0.35 * Math.exp(-(v.x * v.x + v.y * v.y) * 5))));
    parts.push([pad, 1, { p: [s * 0.069, 0.121, 0], r: [-0.1, s * 0.16, 0] }]);
    parts.push([bend(ball(1, 10, 8), (v) => { const k = Math.abs(v.x); v.set(v.x * 0.03, v.y * (0.011 + 0.013 * Math.max(0, v.x * s + 0.4)), v.z * 0.011 * (0.6 + 0.4 * k)); }), 0, { p: [s * 0.027, 0.108, 0.012], r: [0, 0, s * 0.18], sewn: false }]);
  }
  parts.push([ball(0.0105, 8, 6), 0, { p: [0, 0.107, 0.016] }]);
  return pack(parts, B.head);
};
const boater = () => {
  const g = bend(lathe([[0, 0.085], [0.084, 0.085], [0.087, 0.08], [0.087, 0.004], [0.148, 0.002], [0.15, -0.003], [0.087, -0.004]], 30), (v) => v.set(v.x, v.y, v.z * 1.2));
  const band = bend(lathe([[0.0885, 0.004], [0.0885, 0.042]], 30), (v) => v.set(v.x, v.y, v.z * 1.2));
  return pack([[g, 8], [band, 0]], B.head);
};
const bucket = () => pack([[bend(lathe([[0, 0.098], [0.06, 0.096], [0.074, 0.085], [0.088, 0.018], [0.09, 0.0], [0.115, -0.026], [0.136, -0.042]], 28), (v) => v.set(v.x, v.y, v.z * 1.2)), 0]], B.head);
const shades = () => {
  const parts: Part[] = [], rim = (k: number) => Array.from({ length: 28 }, (_, i) => {
    const a = (i / 28) * Math.PI * 2, c = Math.cos(a), v = Math.sin(a), p = (u: number) => Math.sign(u) * Math.abs(u) ** 0.72, y = p(v) * (0.0195 + k);
    return new T.Vector2(p(c) * (0.0265 + k) * (1 + y * 5.5) + 0.001, y);
  });
  const wrap = (g: T.BufferGeometry, s: number) => bend(g, (v) => { const x = v.x * s; v.set(s * 0.0335 + x, v.y + x * s * 0.05, v.z + 0.0245 - (0.0335 + x * s) ** 2 * 3.4 - v.y * v.y * 3); });
  for (const s of [1, -1]) {
    const lens = new T.ShapeGeometry(new T.Shape(rim(0.0005)), 1), frame = new T.Shape(rim(0.0032));
    frame.holes.push(new T.Path(rim(-0.0006)));
    const round = new T.ExtrudeGeometry(frame, { depth: 0.0034, bevelEnabled: false, curveSegments: 1 });
    parts.push([wrap(lens.translate(0, 0, 0.0016), s), 7], [wrap(round.toNonIndexed() as T.ExtrudeGeometry, s), 0]);
    parts.push([box(0.0032, 0.0095, 0.03, 0.0014, 1), 0, { p: [s * 0.0655, 0.0085, -0.006], r: [0, s * -0.16, 0] }], [box(0.0028, 0.006, 0.082, 0.0013, 1), 0, { p: [s * 0.0705, 0.007, -0.058], r: [-0.03, s * -0.05, 0] }]);
  }
  parts.push([box(0.016, 0.0045, 0.0036, 0.0016, 1), 0, { p: [0, 0.0075, 0.0225] }]);
  return pack(parts, B.head);
};
const pack1 = () => {
  const main = bend(box(0.29, 0.43, 0.16, 0.055, 4), (v) => {
    const t = v.y / 0.215;
    v.x *= 1 - Math.max(0, t) * 0.14;
    v.z *= 1 - Math.max(0, t) * 0.24 + Math.max(0, -t) * 0.06;
    v.x += Math.sin(v.y * 19 + v.z * 30) * 0.004;
  });
  return pack(
    [
      [main, 0, { p: [0, -0.18, -0.085] }],
      [box(0.225, 0.19, 0.06, 0.03, 3), 0, { p: [0, -0.285, -0.17], dark: 0.12 }],
      [box(0.2, 0.012, 0.012, 0.005, 1), 3, { p: [0, -0.215, -0.196], r: [0.2, 0, 0] }],
      [tube([[-0.13, 0.0, -0.07], [-0.08, 0.022, -0.11], [0, 0.03, -0.12], [0.08, 0.022, -0.11], [0.13, 0.0, -0.07]], 0.004, 14, 5), 3],
      [tube([[-0.035, 0.02, -0.05], [-0.02, 0.055, -0.05], [0.02, 0.055, -0.05], [0.035, 0.02, -0.05]], 0.006, 10, 5), 0, { dark: 0.3 }],
      [cyl(0.032, 0.03, 0.19, 12), 4, { p: [0.165, -0.28, -0.08], r: [0, 0, -0.06] }],
      [cyl(0.018, 0.024, 0.04, 10), 3, { p: [0.172, -0.168, -0.08] }],
    ],
    B.chest
  );
};
const pouch = () => pack([[box(0.21, 0.155, 0.075, 0.03, 3), 0], [box(0.19, 0.08, 0.02, 0.01, 2), 0, { p: [0, 0.03, 0.038], dark: 0.2 }], [box(0.03, 0.01, 0.01, 0.004, 1), 4, { p: [0, -0.012, 0.05] }]], B.pelvis);
const phone = () => pack([[box(0.074, 0.152, 0.009, 0.004, 2), 0], [box(0.068, 0.144, 0.002, 0.001, 1), 7, { p: [0, 0, 0.005] }]], B.root);
const cup = () => pack([[lathe([[0, 0], [0.029, 0], [0.04, 0.125], [0.041, 0.13]], 16), 5], [lathe([[0.0302, 0.03], [0.0372, 0.095]], 16), 0], [lathe([[0, 0.142], [0.036, 0.14], [0.043, 0.13]], 16), 5], [cyl(0.0035, 0.0035, 0.1, 6), 0, { p: [0.008, 0.18, 0], r: [0, 0, -0.12] }]], B.root);
const cone = () => pack([[new T.ConeGeometry(0.028, 0.11, seg(12)), 10, { r: [Math.PI, 0, 0], p: [0, 0.05, 0] }], [ball(0.033, 12, 9), 5, { p: [0, 0.122, 0], s: [1, 0.95, 1] }], [ball(0.022, 10, 7), 5, { p: [0.004, 0.152, 0] }]], B.root);
const popcorn = () => {
  const parts: Part[] = [[bend(box(0.1, 0.15, 0.07, 0.003, 1), (v) => { v.x *= 1 + v.y * 1.4; v.z *= 1 + v.y * 1.2; }), 5, { p: [0, 0.075, 0] }]];
  for (const s of [-0.036, -0.012, 0.012, 0.036]) parts.push([bend(box(0.011, 0.147, 0.0735, 0.002, 1), (v) => { v.x += v.y * s * 1.4; v.z *= 1 + v.y * 1.2; }), 0, { p: [s, 0.075, 0] }]);
  for (let i = 0; i < 26; i += fine ? 1 : 4) parts.push([new T.IcosahedronGeometry(0.011 + (i % 3) * 0.002, 0), 10, { p: [Math.sin(i * 2.4) * 0.043 * Math.sqrt((i % 7) / 7), 0.158 + (i % 4) * 0.005, Math.cos(i * 3.1) * 0.03 * Math.sqrt((i % 5) / 5)], r: [i, i * 2, 0] }]);
  return pack(parts, B.root);
};
const tote = () => pack([[bend(box(0.3, 0.3, 0.11, 0.02, 3), (v) => { v.x *= 1 - v.y * 0.3; v.z *= 0.75 - v.y * 1.4; }), 0, { p: [0, -0.42, 0] }], [tube([[-0.09, -0.28, 0.02], [-0.05, -0.05, 0.01], [0, 0, 0], [0.05, -0.05, 0.01], [0.09, -0.28, 0.02]], 0.006, 16, 5), 9], [tube([[-0.09, -0.28, -0.02], [-0.05, -0.05, -0.01], [0, 0, 0], [0.05, -0.05, -0.01], [0.09, -0.28, -0.02]], 0.006, 16, 5), 9]], B.root);

const stroller = () => {
  const hood = bend(ball(1, 16, 7, Math.PI, Math.PI, 0, Math.PI * 0.52), (v) => v.set(v.x * 0.215, v.y * 0.3, v.z * 0.25));
  const parts: Part[] = [
    [hood, 0, { p: [0, 0.8, -0.1], r: [0.95, 0, 0] }],
    [bend(box(0.38, 0.46, 0.045, 0.02, 2), (v) => (v.z += v.x * v.x * 1.3)), 0, { p: [0, 0.69, -0.13], r: [-0.38, 0, 0], dark: 0.25 }],
    [bend(box(0.38, 0.05, 0.3, 0.02, 2), (v) => (v.y += v.x * v.x * 1.2)), 0, { p: [0, 0.47, 0.07], dark: 0.25 }],
    [box(0.33, 0.18, 0.012, 0.005, 1), 0, { p: [0, 0.37, 0.24], r: [-0.35, 0, 0], dark: 0.4 }],
    [box(0.36, 0.13, 0.4, 0.03, 2), 3, { p: [0, 0.22, -0.02] }],
    [box(0.2, 0.1, 0.2, 0.05, 3), 1, { p: [0.03, 0.29, -0.03], r: [0, 0.3, 0.1] }],
    [tube([[-0.23, 1.02, -0.52], [-0.12, 1.035, -0.545], [0.12, 1.035, -0.545], [0.23, 1.02, -0.52]], 0.017, 14, 8), 3],
    [tube([[-0.19, 0.66, 0.2], [-0.12, 0.7, 0.27], [0.12, 0.7, 0.27], [0.19, 0.66, 0.2]], 0.014, 14, 7), 3],
    [tube([[-0.2, 0.12, -0.24], [0.2, 0.12, -0.24]], 0.012), 4],
  ];
  for (const s of [-1, 1]) {
    parts.push([tube([[s * 0.23, 1.02, -0.52], [s * 0.225, 0.62, -0.12], [s * 0.21, 0.14, 0.34]], 0.0125, 10), 4]);
    parts.push([tube([[s * 0.225, 0.72, -0.2], [s * 0.225, 0.13, -0.26]], 0.0125, 4), 4]);
    parts.push(...wheel(0.115, 0.036, 5, 1, [s * 0.245, 0.115, -0.26], 4));
    parts.push(...wheel(0.09, 0.034, 5, 2, [s * 0.205, 0.09, 0.36], 4));
  }
  return pack(parts, 0);
};
const chair = () => {
  const parts: Part[] = [
    [box(0.42, 0.05, 0.42, 0.02, 2), 3, { p: [0, 0.48, 0.0] }],
    [bend(box(0.41, 0.42, 0.03, 0.012, 2), (v) => (v.z -= 0.03 - v.x * v.x * 0.7)), 0, { p: [0, 0.72, -0.21], r: [-0.12, 0, 0] }],
    [tube([[-0.2, 0.2, 0.18], [0.2, 0.42, -0.1]], 0.011), 4],
    [tube([[0.2, 0.2, 0.18], [-0.2, 0.42, -0.1]], 0.011), 4],
  ];
  for (const s of [-1, 1]) {
    parts.push([tube([[s * 0.21, 0.93, -0.34], [s * 0.21, 0.9, -0.25], [s * 0.21, 0.46, -0.2], [s * 0.21, 0.2, -0.18]], 0.012, 14), 4]);
    parts.push([cyl(0.017, 0.017, 0.1, 9), 3, { p: [s * 0.21, 0.925, -0.38], r: [Math.PI / 2 - 0.15, 0, 0] }]);
    parts.push([tube([[s * 0.21, 0.46, -0.2], [s * 0.21, 0.46, 0.2], [s * 0.19, 0.3, 0.31], [s * 0.17, 0.1, 0.42]], 0.012, 14), 4]);
    parts.push([tube([[s * 0.225, 0.46, -0.18], [s * 0.225, 0.69, -0.17], [s * 0.225, 0.69, 0.1], [s * 0.225, 0.47, 0.14]], 0.011, 12), 4]);
    parts.push([box(0.05, 0.028, 0.26, 0.012, 2), 3, { p: [s * 0.225, 0.705, -0.04] }]);
    parts.push([box(0.14, 0.014, 0.17, 0.006, 1), 3, { p: [s * 0.1, 0.1, 0.45], r: [0.2, 0, 0] }]);
    parts.push(...wheel(0.3, 0.03, 14, 1, [s * 0.29, 0.3, -0.14], 4));
    parts.push([ring(0.262, 0.008, 6, 26), 4, { r: [0, Math.PI / 2, 0], p: [s * 0.325, 0.3, -0.14], bone: 1 }]);
    parts.push(...wheel(0.075, 0.032, 0, 2, [s * 0.2, 0.075, 0.24], 5));
  }
  return pack(parts, 0);
};
const scooter = () => {
  const parts: Part[] = [
    [box(0.46, 0.1, 0.62, 0.04, 3), 0, { p: [0, 0.18, 0.14] }],
    [box(0.4, 0.014, 0.44, 0.005, 1), 3, { p: [0, 0.236, 0.18] }],
    [bend(box(0.5, 0.26, 0.5, 0.09, 4), (v) => (v.x *= 1 - Math.max(0, v.y) * 0.7)), 0, { p: [0, 0.3, -0.38] }],
    [cyl(0.035, 0.045, 0.2, 10), 3, { p: [0, 0.46, -0.3] }],
    [bend(box(0.48, 0.09, 0.44, 0.04, 3), (v) => (v.y += v.x * v.x * 0.25)), 3, { p: [0, 0.57, -0.22] }],
    [bend(box(0.45, 0.46, 0.08, 0.04, 3), (v) => (v.z += v.x * v.x * 0.6)), 3, { p: [0, 0.84, -0.44], r: [-0.14, 0, 0] }],
    [bend(box(0.3, 0.4, 0.15, 0.05, 3), (v) => (v.x *= 1 + Math.max(0, -v.y) * 0.8)), 0, { p: [0, 0.36, 0.5], r: [-0.22, 0, 0] }],
    [tube([[0, 0.5, 0.5], [0, 0.93, 0.3]], 0.03, 4, 9), 3],
    [box(0.22, 0.13, 0.07, 0.03, 3), 3, { p: [0, 0.96, 0.28], r: [-0.75, 0, 0] }],
    [tube([[-0.29, 0.93, 0.18], [-0.14, 0.97, 0.27], [0.14, 0.97, 0.27], [0.29, 0.93, 0.18]], 0.014, 16, 8), 3],
    [ball(0.035, 12, 8), 5, { p: [0, 0.6, 0.56], s: [1, 1, 0.5] }],
  ];
  const weave = (x0: number, x1: number, y: number, z: number, rx: number): Part => [cyl(0.003, 0.003, Math.abs(x1 - x0), 4), 3, { p: [(x0 + x1) / 2, y, z], r: [rx, 0, Math.PI / 2] }];
  for (let i = 0; i < 7; i += fine ? 1 : 3) for (const z of [0.44, 0.68]) parts.push(weave(-0.17, 0.17, 0.64 + i * 0.032, z, 0));
  for (let i = 0; i <= 9; i += fine ? 1 : 3) for (const z of [0.44, 0.68]) parts.push([cyl(0.003, 0.003, 0.2, 4), 3, { p: [-0.17 + i * 0.0378, 0.735, z] }]);
  for (let i = 0; i <= 6; i += fine ? 1 : 3) for (const s of [-1, 1]) parts.push([cyl(0.003, 0.003, 0.2, 4), 3, { p: [s * 0.17, 0.735, 0.44 + i * 0.04] }]);
  parts.push([box(0.33, 0.008, 0.24, 0.003, 1), 3, { p: [0, 0.638, 0.56] }], [box(0.2, 0.13, 0.14, 0.05, 3), 1, { p: [0.03, 0.71, 0.56] }]);
  for (const s of [-1, 1]) {
    parts.push([tube([[s * 0.25, 0.6, -0.36], [s * 0.27, 0.77, -0.38], [s * 0.27, 0.78, -0.12]], 0.016, 8), 3]);
    parts.push(...wheel(0.125, 0.075, 0, 1, [s * 0.24, 0.125, -0.42], 4));
    parts.push(...wheel(0.115, 0.07, 0, 2, [s * 0.2, 0.115, 0.56], 4));
  }
  return pack(parts, 0);
};

const meal = () => pack([
  [box(0.285, 0.014, 0.2, 0.006, 1), 0],
  [lathe([[0, 0.014], [0.06, 0.012], [0.085, 0.024], [0.088, 0.022]], 18), 5, { p: [-0.055, 0, 0.0] }],
  [lathe([[0.046, 0.024], [0.05, 0.036], [0.05, 0.044], [0, 0.044]], 14), 10, { p: [-0.055, 0, 0.0] }],
  [ball(0.051, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 10, { p: [-0.055, 0.046, 0.0], s: [1, 0.62, 1] }],
  [box(0.105, 0.006, 0.1, 0.002, 1), 1, { p: [-0.055, 0.042, 0], r: [0, 0.5, 0] }],
  [lathe([[0, 0.01], [0.027, 0.01], [0.037, 0.118], [0.038, 0.123], [0, 0.128]], 14), 5, { p: [0.1, 0, 0.045] }],
  [lathe([[0.0296, 0.036], [0.0356, 0.095]], 14), 0, { p: [0.1, 0, 0.045] }],
  [cyl(0.0035, 0.0035, 0.1, 6), 0, { p: [0.106, 0.165, 0.045], r: [0, 0, -0.12] }],
  [box(0.07, 0.045, 0.045, 0.004, 1), 0, { p: [0.095, 0.032, -0.055], dark: 0.15 }],
  ...[-0.024, -0.012, 0, 0.012, 0.024].map((x, i): Part => [box(0.008, 0.055, 0.008, 0.002, 1), 10, { p: [0.095 + x, 0.062, -0.055 + (i % 2) * 0.012], r: [0.1 * (i - 2), 0, 0.12 * (i - 2)] }]),
], 0);

export const props = (detail: boolean) => {
  fine = detail;
  return { cap: cap(), ears: ears(), straw: straw(), boater: boater(), bucket: bucket(), shades: shades(), pack: pack1(), pouch: pouch(), phone: phone(), cup: cup(), cone: cone(), popcorn: popcorn(), tote: tote(), stroller: stroller(), chair: chair(), scooter: scooter(), meal: meal() };
};
export type Prop = keyof ReturnType<typeof props>;
