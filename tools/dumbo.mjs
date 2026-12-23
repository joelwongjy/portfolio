import { writeFileSync } from "node:fs";
import { MeshoptSimplifier } from "meshoptimizer";

const STEP = Number(process.env.STEP ?? 0.016), { hypot, abs, min, max, sin, cos, PI, sqrt, atan2 } = Math, TAU = PI * 2;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), soft = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
const join = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - (h * h * h * k) / 6; };
const cut = (a, b, k) => -join(-a, -b, k);
const egg = (x, y, z, c, r) => { const px = x - c[0], py = y - c[1], pz = z - c[2], a = hypot(px / r[0], py / r[1], pz / r[2]), b = hypot(px / r[0] ** 2, py / r[1] ** 2, pz / r[2] ** 2); return b < 1e-9 ? -min(...r) : (a * (a - 1)) / b; };
const limb = (x, y, z, pts, k) => {
  let d = 9;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2];
    const t = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz));
    d = join(d, hypot(px - bx * t, py - by * t, pz - bz * t) - mix(a[3], b[3], t), k);
  }
  return d;
};
const spline = (pts, n) => { const out = []; for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < n; j++) { const t = j / n, [p0, p1, p2, p3] = [-1, 0, 1, 2].map((o) => pts[clamp(i + o, 0, pts.length - 1)]); out.push(p1.map((_, q) => 0.5 * (2 * p1[q] + (p2[q] - p0[q]) * t + (2 * p0[q] - 5 * p1[q] + 4 * p2[q] - p3[q]) * t * t + (3 * p1[q] - p0[q] - 3 * p2[q] + p3[q]) * t ** 3))); } out.push(pts.at(-1)); return out; };

const torso = (x, y, z) => join(egg(x, y, z, [0, 0.565, 0.56], [0.55, 0.545, 0.6]), egg(x, y, z, [0, 0.55, -0.16], [0.47, 0.49, 0.52]), 0.3);
const TRUNK = spline([[0, 0.7, -0.98, 0.215], [0, 0.63, -1.12, 0.165], [0, 0.555, -1.25, 0.118], [0, 0.515, -1.37, 0.092], [0, 0.535, -1.48, 0.074], [0, 0.61, -1.56, 0.061], [0, 0.7, -1.575, 0.053], [0, 0.755, -1.535, 0.05]], 3);
const skull = (x, y, z) => {
  let d = egg(x, y, z, [0, 0.87, -0.78], [0.405, 0.385, 0.42]);
  d = join(d, egg(x, y, z, [0, 0.7, -0.88], [0.36, 0.27, 0.29]), 0.2);
  d = join(d, egg(x, y, z, [0.2, 0.62, -0.95], [0.155, 0.135, 0.165]), 0.14);
  return d;
};
const jaw = (x, y, z) => egg(x, y - 0.25 * (z + 1), z, [0, 0.475, -0.965], [0.165, 0.062, 0.185]);
const gape = (x, y, z) => egg(x, y - 2.1 * x * x, z, [0, 0.497, -1.1], [0.235, 0.03, 0.16]);
const LONG = 0.98;
const plate = (x, y, z) => {
  const s = (x - 0.26) / 0.96, t = clamp(s, 0, 1), w = t < 0.52 ? mix(0.13, 0.3, soft(-0.1, 0.52, t)) : 0.3 * sqrt(max(0, 1 - ((t - 0.52) / 0.48) ** 2.6));
  const mid = -0.7 + 0.42 * t ** 1.25, up = 1.0 + 0.2 * t - 0.12 * t * t, c = (z - mid) / 0.3, high = up - 0.05 * c * c * t + 0.018 * sin(c * 5 + 1) * t, thick = mix(0.034, 0.017, t);
  const flat = max(abs(z - mid) - w, (s - 1) * 0.96) * 0.86, tall = abs(y - high) - thick;
  return max(cut(flat, tall, 0.045), (0 - s) * 0.96 - 0.12);
};
const fore = [[0.27, 0.36, -0.26, 0.2], [0.33, 0.245, -0.5, 0.15], [0.32, 0.2, -0.72, 0.12], [0.3, 0.225, -0.86, 0.118]];
const hind = [[0.27, 0.38, 0.72, 0.29], [0.35, 0.235, 1.0, 0.19], [0.37, 0.165, 1.2, 0.135], [0.37, 0.165, 1.3, 0.13]];
const sole = (d, z, at, k) => cut(d, (z - at) * k, 0.045);

const HEM = spline([[0.74, 1.3], [0.86, 1.05], [0.95, 0.78], [1.01, 0.53], [0.93, 0.475], [0.76, 0.515], [0.58, 0.505], [0.4, 0.42], [0.2, 0.355], [0.04, 0.4], [-0.08, 0.56], [-0.18, 0.78], [-0.29, 1.0], [-0.36, 1.3]], 6);
const inHem = (z, y) => {
  let d = 9, on = false;
  for (let i = 0, j = HEM.length - 1; i < HEM.length; j = i++) {
    const [ax, ay] = HEM[j], [bx, by] = HEM[i], ex = bx - ax, ey = by - ay, px = z - ax, py = y - ay, t = clamp((px * ex + py * ey) / (ex * ex + ey * ey));
    d = min(d, hypot(px - ex * t, py - ey * t));
    if (ay > y !== by > y && z < ((bx - ax) * (y - ay)) / (by - ay) + ax) on = !on;
  }
  return on ? -d : d;
};
const tub = (x, z, r) => { const a = 0.53 + r, b = 0.61 + r, u = ((abs(x) / a) ** 2.4 + (abs(z - 0.29) / b) ** 2.4) ** (1 / 2.4); return (u - 1) * min(a, b); };
const brink = (z) => { const back = soft(0.35, 0.45, z), nose = soft(0.03, -0.27, z); return 0.575 + back * (0.52 + 0.05 * soft(0.5, 0.85, z)) + nose * 0.46; };
const slope = (z) => (z > 0.3 && z < 0.5 ? 0.3 : z < 0.05 ? 0.6 : 1);
const belly = (x, y, z, d) => torso(x, y, z) + d - 0.4 * soft(0.5, 0.64, y);
const well = (x, y, z) => cut(cut(tub(x, z, -0.055), 0.15 - y, 0.05), belly(x, y, z, 0.065), 0.04);

const hide = (px, y, z) => {
  const x = abs(px);
  let body = torso(x, y, z);
  body = join(body, sole(limb(x, y, z, hind, 0.06), z, 1.37, 1), 0.05);
  body = join(body, sole(limb(x, y, z, fore, 0.06), -z, 0.95, 1), 0.045);
  body = max(body, -cut(cut(tub(x, z, -0.03), 0.12 - y, 0.03), belly(x, y, z, 0.035), 0.03));
  let head = join(skull(x, y, z), limb(x, y, z, TRUNK, 0.02), 0.1);
  head = join(head, jaw(x, y, z), 0.035);
  head = cut(head, -gape(x, y, z), 0.02);
  head = join(head, plate(x, y, z), 0.075);
  return join(body, head, 0.04);
};
const cloth = (px, y, z) => {
  const x = abs(px), drape = cut(cut(torso(x, y, z) - 0.03, inHem(z, y), 0.022), -(torso(x, y, z) + 0.03), 0.01), wall = cut(cut(tub(x, z, 0), (y - brink(z)) * slope(z), 0.05), min(inHem(z, y), torso(x, y, z) + 0.02), 0.02);
  return cut(join(max(drape, y - brink(z) - 0.02), wall, 0.035), -well(x, y, z), 0.045);
};
const TIP = spline([[0, 0.02, 0, 0.134], [0, 0.12, -0.012, 0.122], [0, 0.205, -0.004, 0.097], [0, 0.265, 0.035, 0.076], [0.01, 0.3, 0.095, 0.06], [0.02, 0.29, 0.165, 0.046], [0.03, 0.245, 0.205, 0.032]], 3);
const inHat = (x, y, z) => { const a = -0.42, b = 0.14, ty = y - 1.205, tz = z + 0.93, y1 = ty * cos(a) - tz * sin(a), z1 = ty * sin(a) + tz * cos(a); return [x * cos(b) + y1 * sin(b), -x * sin(b) + y1 * cos(b), z1]; };
const hat = (wx, wy, wz) => {
  const [x, y, z] = inHat(wx, wy, wz), r = hypot(x, z), a = atan2(z, x);
  const cone = limb(x, y, z, TIP, 0.03) + 0.007 * max(0, sin(y * 62 + z * 26 + x * 9)) * soft(0.06, 0.1, y);
  const lift = 0.012 + 0.075 * soft(0.12, 0.215, r) * (1 + 0.35 * sin(a * 2 + 0.6)), rim = 0.212 + 0.014 * sin(a * 3 + 1);
  const brim = cut(abs(y - lift) * 0.82 - 0.0125, r - rim, 0.014);
  return max(join(cone, brim, 0.03), -y - 0.03);
};

const nets = (f, lo, hi, step) => {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / step) + 1), at = (i, j, k) => i + n[0] * (j + n[1] * k), d = new Float32Array(n[0] * n[1] * n[2]);
  const B = 5;
  for (let K = 0; K < n[2]; K += B) for (let J = 0; J < n[1]; J += B) for (let I = 0; I < n[0]; I += B) {
    const m = (B - 1) / 2, c = f(lo[0] + (I + m) * step, lo[1] + (J + m) * step, lo[2] + (K + m) * step), far = abs(c) > step * B * 2.2;
    for (let k = K; k < min(n[2], K + B); k++) for (let j = J; j < min(n[1], J + B); j++) for (let i = I; i < min(n[0], I + B); i++) d[at(i, j, k)] = far ? c : f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  }
  const id = new Int32Array(d.length).fill(-1), pos = [], idx = [];
  const E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const c = [0, 1, 2, 3, 4, 5, 6, 7].map((q) => d[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]); let m = 0; for (const v of c) if (v < 0) m++;
    if (!m || m === 8) continue;
    let s = [0, 0, 0], q = 0;
    for (const [a, b] of E) if (c[a] < 0 !== c[b] < 0) { const t = c[a] / (c[a] - c[b]); s[0] += (a & 1) + t * ((b & 1) - (a & 1)); s[1] += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1)); s[2] += (a >> 2) + t * ((b >> 2) - (a >> 2)); q++; }
    id[at(i, j, k)] = pos.length / 3; pos.push(lo[0] + (i + s[0] / q) * step, lo[1] + (j + s[1] / q) * step, lo[2] + (k + s[2] / q) * step);
  }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const a = d[at(i, j, k)] < 0;
    for (let ax = 0; ax < 3; ax++) {
      const o = [0, 0, 0]; o[ax] = 1;
      if (a === d[at(i + o[0], j + o[1], k + o[2])] < 0) continue;
      const u = [0, 0, 0], v = [0, 0, 0]; u[(ax + 1) % 3] = 1; v[(ax + 2) % 3] = 1;
      const q = [id[at(i, j, k)], id[at(i - u[0], j - u[1], k - u[2])], id[at(i - u[0] - v[0], j - u[1] - v[1], k - u[2] - v[2])], id[at(i - v[0], j - v[1], k - v[2])]];
      if (a) idx.push(q[0], q[1], q[2], q[0], q[2], q[3]); else idx.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
  }
  return { pos: new Float32Array(pos), idx: new Uint32Array(idx) };
};
const grad = (f, x, y, z, e = 0.004) => { const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], l = hypot(...g) || 1; return g.map((v) => v / l); };
const slim = (m, f, goal, dye) => {
  const p = m.pos;
  if (!m.firm) for (let r = 0; r < 2; r++) for (let i = 0; i < p.length; i += 3) { const d = f(p[i], p[i + 1], p[i + 2]), g = grad(f, p[i], p[i + 1], p[i + 2], 0.002); for (let q = 0; q < 3; q++) p[i + q] -= g[q] * clamp(d, -0.008, 0.008) * 0.8; }
  m.firm = true;
  const [idx] = MeshoptSimplifier.simplify(m.idx, p, 3, goal * 3, 0.02, []), map = new Map(), pos = [], nor = [], hue = [], out = [];
  for (const i of idx) { let j = map.get(i); if (j === undefined) { map.set(i, (j = pos.length / 3)); const q = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], g = grad(f, ...q); pos.push(...q); nor.push(...g); hue.push(dye(...q, g)); } out.push(j); }
  return { pos, nor, hue, idx: out };
};
const add = (a, b) => { const base = a.pos.length / 3; for (const v of b.pos) a.pos.push(v); for (const v of b.nor) a.nor.push(v); for (const v of b.hue) a.hue.push(v); for (const v of b.idx) a.idx.push(v + base); return a; };
const empty = () => ({ pos: [], nor: [], hue: [], idx: [] });
const patch = (f, nu, nv, hue) => {
  const m = empty(), e = 0.004;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, a = f(u + e, v), b = f(u - e, v), c = f(u, min(1, v + e)), d = f(u, max(0, v - e)), x = a.map((t, q) => t - b[q]), y = c.map((t, q) => t - d[q]);
    const n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]], l = hypot(...n) || 1;
    m.pos.push(...f(u, v)); m.nor.push(...n.map((t) => t / l)); m.hue.push(hue);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = i + j * (nu + 1), b = a + 1, c = b + nu + 1, d = a + nu + 1; m.idx.push(a, b, c, a, c, d); }
  return m;
};
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };
const pipe = (pts, r, seg, hue, twist = 0) => {
  const n = pts.length - 1; let side = null; const frames = pts.map((p, i) => { const t = unit(pts[min(n, i + 1)].map((v, q) => v - pts[max(0, i - 1)][q])); side ??= abs(t[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0]; const d = side.reduce((s, v, q) => s + v * t[q], 0); side = unit(side.map((v, q) => v - t[q] * d)); return [side, cross(t, side)]; });
  const m = patch((u, v) => { const i = min(n, Math.round(v * n)), a = u * TAU, [s, b] = frames[i], w = (typeof r === "function" ? r(i / n) : r) * (1 + (twist ? 0.2 * cos(3 * a - i * twist) : 0)); return pts[i].map((c, q) => c + (s[q] * cos(a) + b[q] * sin(a)) * w); }, seg, n, hue);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= seg; i++) { const o = (j * (seg + 1) + i) * 3; const v = [0, 1, 2].map((q) => m.pos[o + q] - pts[j][q]); m.nor.splice(o, 3, ...unit(v)); }
  const tri = m.idx.slice(0, 3).map((i) => m.pos.slice(i * 3, i * 3 + 3)), face = cross(tri[1].map((v, q) => v - tri[0][q]), tri[2].map((v, q) => v - tri[0][q])), out = m.nor.slice(m.idx[0] * 3, m.idx[0] * 3 + 3);
  if (face[0] * out[0] + face[1] * out[1] + face[2] * out[2] < 0) for (let i = 0; i < m.idx.length; i += 3) [m.idx[i + 1], m.idx[i + 2]] = [m.idx[i + 2], m.idx[i + 1]];
  return m;
};
const meet = (f, from, dir, far = 1.5) => { let t = far; const p = (s) => from.map((v, q) => v + dir[q] * s); while (t > 0 && f(...p(t)) > 0) t -= 0.004; let a = t, b = t + 0.004; for (let i = 0; i < 12; i++) { const m = (a + b) / 2; if (f(...p(m)) > 0) b = m; else a = m; } return p(a); };

const face = (fine) => {
  const out = empty();
  for (const e of [-1, 1]) {
    const only = (x, y, z) => join(skull(abs(x), y, z), limb(abs(x), y, z, TRUNK, 0.02), 0.1), dir = unit([e * 0.66, -0.13, -0.75]), P = meet(only, [0, 0.83, -0.8], dir), N = grad(only, ...P, 0.03), R = unit(cross([0, 1, 0], N).map((v) => v * -e)), U = unit(cross(N, R).map((v) => v)), up = U[1] < 0 ? U.map((v) => -v) : U;
    const put = (a, b, c) => P.map((v, q) => v + R[q] * a * 0.88 + up[q] * b * 0.88 + N[q] * c);
    const disc = (rx, ry, ox, oy, high, hue, lean = 0, seg = 22) => { const m = patch((u, v) => { const a = -e * u * TAU, w = 1 - v, x = cos(a) * w * rx, y = sin(a) * w * ry, X = ox + x * cos(lean) - y * sin(lean), Y = oy + x * sin(lean) + y * cos(lean), k = (X / 0.06) ** 2 + (Y / 0.08) ** 2; return put(X, Y, 0.027 * sqrt(max(0, 1.02 - k)) - 0.004 + high); }, fine ? seg : 12, fine ? 5 : 2, hue); let t = 0; for (let i = 0; i < m.nor.length; i += 3) t += m.nor[i] * N[0] + m.nor[i + 1] * N[1] + m.nor[i + 2] * N[2]; if (t < 0) { for (let i = 0; i < m.nor.length; i++) m.nor[i] *= -1; for (let i = 0; i < m.idx.length; i += 3) [m.idx[i + 1], m.idx[i + 2]] = [m.idx[i + 2], m.idx[i + 1]]; } return m; };
    add(out, disc(0.052, 0.07, 0, 0, 0, 6)); add(out, disc(0.03, 0.042, 0.011, 0.008, 0.0022, 7)); add(out, disc(0.0155, 0.024, 0.013, 0.011, 0.0042, 8)); add(out, disc(0.007, 0.009, 0.005, 0.026, 0.006, 6, 0, 10));
    const arc = (a0, a1, rx, ry, n) => Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n); return put(cos(a) * rx, sin(a) * ry, 0.007 + 0.008 * sin((i / n) * PI)); });
    add(out, pipe(arc(0.02, PI + 0.05, 0.054, 0.05, fine ? 16 : 7), (f) => 0.0045 + 0.0075 * sin(PI * f) ** 0.7, fine ? 6 : 4, 10));
    add(out, pipe(arc(0.0, PI, 0.062, 0.066, fine ? 16 : 7), (f) => 0.007 + 0.016 * sin(PI * f) ** 0.6, fine ? 8 : 4, 0));
    const brow = Array.from({ length: fine ? 11 : 6 }, (_, i, l = fine ? 10 : 5) => { const t = i / l, g = put(mix(-0.05, 0.058, t), 0.165 + 0.024 * sin(PI * (0.25 + t * 0.7)), 0), h = unit([g[0], g[1] - 0.83, g[2] + 0.8]), s = meet(only, [0, 0.83, -0.8], h); return s.map((v, q) => v + h[q] * 0.001); });
    add(out, pipe(brow, (f) => 0.0025 + 0.0075 * sin(PI * f ** 0.8), fine ? 6 : 4, 10));
    for (const [pts, z, y] of [[fore, -0.945, 0.225], [hind, 1.366, 0.165]]) for (const i of [-1, 0, 1]) {
      const cx = e * (pts[3][0] + i * 0.062), cy = y - 0.05 + abs(i) * 0.022, s = Math.sign(z), ball = patch((u, v) => { const a = u * TAU, b = v * PI; return [cx + sin(b) * cos(a) * 0.036, cy - cos(b) * 0.038, z - s * 0.012 + sin(b) * sin(a) * 0.026]; }, fine ? 12 : 6, fine ? 8 : 4, 5);
      for (let q = 0; q < ball.pos.length; q += 3) ball.nor.splice(q, 3, ...unit([ball.pos[q] - cx, ball.pos[q + 1] - cy, ball.pos[q + 2] - z + s * 0.02]));
      wind(ball); add(out, ball);
    }
  }
  return out;
};
const wind = (m) => { for (let i = 0; i < m.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map((q) => m.idx[i + q]), p = (j) => m.pos.slice(j * 3, j * 3 + 3), A = p(a), n = cross(p(b).map((v, q) => v - A[q]), p(c).map((v, q) => v - A[q])); if (n[0] * m.nor[a * 3] + n[1] * m.nor[a * 3 + 1] + n[2] * m.nor[a * 3 + 2] < 0) [m.idx[i + 1], m.idx[i + 2]] = [c, b]; } return m; };
const frill = (fine) => {
  const out = empty(), seat = (x, y, z) => join(torso(abs(x), y, z), skull(abs(x), y, z), 0.06), ring = (a, z) => { const o = [0, 0.72, z], d = [sin(a), cos(a), 0]; return meet(seat, o, d, 0.75); };
  const N = 240, rows = [-0.5, -0.4, -0.3, -0.2].map((z) => Array.from({ length: N }, (_, i) => ring((i / N) * TAU, z)));
  const base = (a, z) => { const f = clamp((z + 0.5) / 0.1, 0, 2.999), i = Math.floor(f), t = f - i, u = (((a / TAU) % 1) + 1) % 1 * N, k = Math.floor(u) % N, w = u - Math.floor(u), at = (r) => rows[r][k].map((v, q) => mix(v, rows[r][(k + 1) % N][q], w)); const p = at(i), q = at(min(3, i + 1)); return p.map((v, n) => mix(v, q[n], t)); };
  const layer = (waves, z0, reach, puff, phase, flip) => {
    const f = (u, v, off) => { const a = u * TAU, s = a * waves + phase + 0.5 * sin(a * 2.3), top = 0.5 + 0.5 * cos(a), long = reach * (1 - 0.35 * top), z = z0 + long * v + 0.02 * v * sin(s), aa = a - v * 0.055 * cos(s + 0.4) , b = base(aa, z), g = unit([b[0], b[1] - 0.68, 0]), h = 0.016 + 0.03 * sin(v * PI * 0.8) + puff * v * (0.55 + 0.45 * sin(s + 0.9)) + off; return [b[0] + g[0] * h, b[1] + g[1] * h, z]; };
    const [nu, nv] = fine ? [waves * 12, 5] : [waves * 4, 2];
    for (const o of [0, -0.011]) { const m = patch((u, v) => f(u, v, o), nu, nv, 4); let t = 0; for (let i = 0; i < m.nor.length; i += 3) t += m.nor[i] * m.pos[i] + m.nor[i + 1] * (m.pos[i + 1] - 0.68); if (t < 0 === (o === 0)) for (let i = 0; i < m.nor.length; i++) m.nor[i] *= -1; add(out, wind(m)); }
  };
  layer(13, -0.46, 0.24, 0.055, 0, 1); layer(11, -0.49, 0.13, 0.08, 1.3, 1);
  return out;
};
const trim = (fine) => {
  const out = empty(), f = (x, y, z) => torso(abs(x), y, z) - 0.03, line = spline(HEM.filter(([z, y]) => y < (z > 0.5 ? 0.98 : 1.0)), 2);
  const onto = (e, z, y) => { let x = 0.75; while (x > 0 && f(x, y, z) > 0) x -= 0.004; return x <= (y > 0.7 && z > 0.5 ? 0.3 : 0.004) ? null : [e * (x + 0.004), y, z]; };
  for (const e of [-1, 1]) {
    const pts = []; for (const [z, y] of line) { const p = onto(e, z, y); if (p && (!pts.length || hypot(...p.map((v, q) => v - pts.at(-1)[q])) > (fine ? 0.02 : 0.055))) pts.push(p); }
    add(out, pipe(pts, 0.02, fine ? 9 : 5, 3, fine ? 1.15 : 0));
    const curl = []; for (let i = 0; i <= (fine ? 44 : 16); i++) { const t = i / (fine ? 44 : 16), a = -2.2 + t * 11, r = 0.105 * (1 - t * 0.86), p = onto(e, 0.865 + cos(a) * r * 0.9, 0.61 + sin(a) * r); if (p) curl.push(p); }
    add(out, pipe(curl, (q) => 0.0165 - 0.006 * q, fine ? 8 : 5, 3, 0));
  }
  return out;
};
const tail = (fine) => pipe(spline([[0, 0.78, 1.08], [0, 0.8, 1.19], [0.02, 0.75, 1.27], [0.05, 0.76, 1.34], [0.06, 0.82, 1.37]], fine ? 5 : 2), (f) => 0.036 - 0.024 * f, fine ? 9 : 5, 0);

await MeshoptSimplifier.ready;
const big = nets(hide, [-1.32, -0.04, -1.68], [1.32, 1.36, 1.5], STEP), sheet = nets(cloth, [-0.66, 0.02, -0.42], [0.66, 1.26, 1.14], STEP), cap = nets(hat, [-0.32, 1.02, -1.22], [0.32, 1.66, -0.5], STEP * 0.5);
const hueHide = (x, y, z, n) => { const a = abs(x); return z < -0.86 && z > -1.24 && y < 0.62 && gape(a, y, z) < 0.006 && join(join(skull(a, y, z), limb(a, y, z, TRUNK, 0.02), 0.1), jaw(a, y, z), 0.035) < -0.012 ? 9 : 0; };
const hueCloth = (x, y, z, n) => (well(abs(x), y, z) < 0.012 && y < brink(z) - 0.035 ? 2 : 1);
const parts = {};
for (const [tag, fine, a, b, c] of [["fine", true, 13000, 5200, 2600], ["far", false, 2600, 900, 420]]) {
  parts[`body.${tag}`] = [slim(big, hide, a, hueHide), face(fine), frill(fine), tail(fine)].reduce(add, empty());
  parts[`dyed.${tag}`] = [slim(sheet, cloth, b, hueCloth), slim(cap, hat, c, () => 3), trim(fine)].reduce(add, empty());
}
const head = {}, chunks = []; let at = 0;
for (const [name, m] of Object.entries(parts)) {
  const n = m.pos.length / 3, p = new Int16Array(n * 4), q = new Int8Array(n * 4), x = new Uint16Array(m.idx.length + (m.idx.length % 2));
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { p[i * 4 + k] = Math.round(m.pos[i * 3 + k] * 16000); q[i * 4 + k] = Math.round(clamp(m.nor[i * 3 + k], -1, 1) * 127); } q[i * 4 + 3] = m.hue[i]; }
  x.set(m.idx); if (n > 65535) throw new Error("too many"); if (m.pos.some(Number.isNaN)) throw new Error(`nan in ${name}`);
  head[name] = [at, n, m.idx.length]; for (const c of [p, q, x]) { chunks.push(Buffer.from(c.buffer)); at += c.byteLength; }
  console.log(name, n, "verts", m.idx.length / 3, "tris");
}
const top = Buffer.from(JSON.stringify(head).padEnd(252, " ")), size = Buffer.alloc(4); size.writeUInt32LE(252);
writeFileSync(process.argv[2] ?? "public/spins/dumbo.bin", Buffer.concat([size, top, ...chunks]));
console.log(at + 256, "bytes");
