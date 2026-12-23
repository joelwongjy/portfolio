import { writeFileSync } from "node:fs";
import { MeshoptSimplifier } from "meshoptimizer";
await MeshoptSimplifier.ready;
const { hypot, min, max, abs, sin, cos, atan2, floor, sqrt, PI } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);
const ease = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const ball = (p, c, r) => hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r;
const egg = (p, c, r) => { const q = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]], l = hypot(...q), g = hypot(q[0] / r[0], q[1] / r[1], q[2] / r[2]); return g ? (l * (l - 1)) / g : -min(...r); };
const cap = (p, a, b, r, s = r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e = [p[0] - a[0], p[1] - a[1], p[2] - a[2]], t = clamp((d[0] * e[0] + d[1] * e[1] + d[2] * e[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)); return hypot(e[0] - d[0] * t, e[1] - d[1] * t, e[2] - d[2] * t) - mix(r, s, t); };
const chain = (p, pts, rs, k) => { let d = 9; for (let i = 1; i < pts.length; i++) d = smin(d, cap(p, pts[i - 1], pts[i], rs[i - 1], rs[i]), k); return d; };
const block = (p, c, h, r) => { const q = [abs(p[0] - c[0]) - h[0] + r, abs(p[1] - c[1]) - h[1] + r, abs(p[2] - c[2]) - h[2] + r]; return hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) + min(max(...q), 0) - r; };
const turned = (p, c, ax, ay, az) => { let [x, y, z] = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; let t = x * cos(ay) - z * sin(ay); z = x * sin(ay) + z * cos(ay); x = t; t = y * cos(ax) + z * sin(ax); z = -y * sin(ax) + z * cos(ax); y = t; t = x * cos(az) + y * sin(az); y = -x * sin(az) + y * cos(az); x = t; return [x, y, z]; };
const skirt = (p, c, y0, y1, r0, r1, folds, deep, turn = 0) => {
  const t = clamp((y1 - p[1]) / (y1 - y0)), cx = mix(c[0], c[2], t), cz = mix(c[1], c[3], t), a = atan2(p[2] - cz, p[0] - cx) + turn, w = t ** 1.4;
  const ripple = (0.6 * sin(a * folds + 1.2 * sin(a * 2)) + 0.4 * sin(a * (folds + 4) + 2 + t * 1.5)) * deep * w;
  const rx = mix(r0[0], r1[0], t ** 0.85) + ripple, rz = mix(r0[1], r1[1], t ** 0.85) + ripple, q = hypot((p[0] - cx) / rx, (p[2] - cz) / rz);
  const side = (q - 1) * min(rx, rz) * 0.86;
  return smax(side, max(y0 - p[1], p[1] - y1), 0.012);
};
const hand = (p, c, dir, face, size, curl) => {
  const l = hypot(...dir), d = dir.map((v) => v / l), m = face[0] * d[0] + face[1] * d[1] + face[2] * d[2], f0 = face.map((v, i) => v - d[i] * m), fl = hypot(...f0), f = f0.map((v) => v / fl), s = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]];
  const at = (a, b, e) => c.map((v, i) => v + (d[i] * a + s[i] * b + f[i] * e) * size);
  let h = cap(p, at(-0.05, -0.018, 0), at(0.035, -0.018, 0.002), 0.03 * size, 0.028 * size); h = smin(h, cap(p, at(-0.05, 0.02, 0), at(0.035, 0.02, 0.002), 0.03 * size, 0.026 * size), 0.02);
  for (let i = 0; i < 4; i++) { const b = -0.034 + i * 0.0225, n = [0.95, 1, 0.94, 0.8][i]; h = smin(h, chain(p, [at(0.04, b, 0.004), at(0.04 + 0.042 * n, b, 0.004 + 0.02 * curl), at(0.04 + mix(0.075, 0.04, curl) * n, b, 0.004 + 0.055 * curl), at(0.04 + mix(0.098, 0.012, curl) * n, b, 0.004 + 0.056 * curl)], [0.0125 * size, 0.0118 * size, 0.011 * size, 0.0095 * size], 0.006), 0.009); }
  return smin(h, chain(p, [at(-0.03, -0.035, 0.012), at(0.015, -0.056, 0.03), at(0.045, -0.045, 0.046)], [0.018 * size, 0.0145 * size, 0.011 * size], 0.008), 0.014);
};
const boot = (p, heel, toe, up) => { const f = [heel[0], heel[1] + up, heel[2]]; let d = smin(cap(p, [heel[0], heel[1] + 0.045, heel[2]], [toe[0], toe[1] + 0.04, toe[2]], 0.05, 0.05), cap(p, [heel[0], heel[1] + 0.07, heel[2]], f, 0.056, 0.06), 0.05); d = smax(d, heel[1] - p[1], 0.008); return min(d, smax(smin(cap(p, [heel[0], heel[1], heel[2]], [toe[0], toe[1], toe[2]], 0.058, 0.057), 9, 0.01), p[1] - heel[1] - 0.022, 0.004), smax(cap(p, [f[0], f[1] - 0.005, f[2]], [f[0], f[1] + 0.012, f[2]], 0.068), 0, 0.001) ); };
const face = (q, r, child) => {
  let d = egg(q, [0, 0, -0.012], [0.079 * r, 0.107 * r, 0.096 * r]);
  d = smin(d, egg(q, [0, -0.062 * r, 0.026 * r], [0.05 * r, 0.047 * r, 0.05 * r]), 0.045);
  if (child) for (const e of [-1, 1]) d = smin(d, ball(q, [e * 0.036 * r, -0.036 * r, 0.052 * r], 0.026 * r), 0.03);
  for (const e of [-1, 1]) {
    d = smax(d, -egg(q, [e * 0.031 * r, 0.006 * r, 0.099 * r], [0.021 * r, 0.013 * r, 0.018 * r]), 0.016);
    d = smin(d, egg(q, [e * 0.031 * r, 0.004 * r, 0.074 * r], [0.0145 * r, 0.0085 * r, 0.011 * r]), 0.004);
    d = smin(d, cap(q, [e * 0.014 * r, 0.026 * r, 0.09 * r], [e * 0.05 * r, 0.024 * r, 0.074 * r], 0.007 * r, 0.004 * r), 0.014);
    d = smin(d, egg(q, [e * 0.08 * r, -0.004 * r, -0.008 * r], [0.01 * r, 0.027 * r, 0.017 * r]), 0.008);
  }
  d = smin(d, cap(q, [0, 0.014 * r, 0.088 * r], [0, -0.022 * r, (child ? 0.099 : 0.108) * r], 0.006 * r, (child ? 0.0085 : 0.0115) * r), 0.012);
  d = smin(d, cap(q, [-0.017 * r, -0.0535 * r, 0.082 * r], [0.017 * r, -0.0535 * r, 0.082 * r], 0.0066 * r), 0.006);
  d = smin(d, cap(q, [-0.013 * r, -0.064 * r, 0.08 * r], [0.013 * r, -0.064 * r, 0.08 * r], 0.0072 * r), 0.006);
  return smax(d, -cap(q, [-0.021 * r, -0.0585 * r, 0.092 * r], [0.021 * r, -0.0585 * r, 0.092 * r], 0.0032 * r), 0.004);
};
const weave = (p, f, a) => (sin(p[0] * f + sin(p[1] * f * 0.31) * 1.7 + p[2] * f * 0.4) * sin(p[1] * f * 0.55 + p[2] * f * 0.8)) * a;
const HOLD = [0.285, 1.735, 0.215], STICK = [-0.64, 1.2, 0.2];
const man = (p) => {
  let d = 9;
  if (p[1] < 0.95) { d = chain(p, [[-0.44, 0.1, 0.0], [-0.445, 0.54, 0.035], [-0.42, 1.0, -0.02]], [0.062, 0.078, 0.1], 0.03); d = min(d, chain(p, [[-0.19, 0.1, 0.09], [-0.215, 0.54, 0.09], [-0.25, 1.0, -0.02]], [0.062, 0.078, 0.1], 0.03)); d += weave(p, 34, 0.0035) + 0.004 * sin(p[1] * 62 + p[0] * 20) * ease(0.36, 0.1, p[1]); d = min(d, boot(p, [-0.445, 0.0, -0.035], [-0.49, 0.0, 0.17], 0.13), boot(p, [-0.185, 0.0, 0.06], [-0.13, 0.0, 0.265], 0.13)); }
  let coat = skirt(p, [-0.325, -0.015, -0.325, 0.02], 0.52, 1.18, [0.185, 0.14], [0.285, 0.235], 7, 0.02);
  const slit = abs(p[0] + 0.3 - (1.1 - p[1]) * 0.06) - 0.004 - ease(1.0, 0.52, p[1]) * 0.05;
  if (p[2] > 0.03) coat = smax(coat, -max(slit, 0.09 - p[2], p[1] - 1.05), 0.014);
  let body = smin(egg(p, [-0.325, 1.36, -0.015], [0.2, 0.3, 0.145]), egg(p, [-0.32, 1.5, -0.03], [0.225, 0.17, 0.14]), 0.09);
  body = smin(body, cap(p, [-0.52, 1.61, -0.02], [-0.11, 1.61, 0.0], 0.072, 0.072), 0.07);
  body = smin(body, coat, 0.045);
  body = smin(body, chain(p, [[-0.525, 1.61, -0.02], [-0.65, 1.36, 0.03], [-0.655, 1.215, 0.15]], [0.078, 0.066, 0.056], 0.035), 0.035);
  body = smin(body, chain(p, [[-0.11, 1.61, 0.0], [0.045, 1.46, 0.13], [0.225, 1.665, 0.2]], [0.078, 0.066, 0.054], 0.035), 0.035);
  const cr = max(0, 1 - hypot(p[0] - 0.045, p[1] - 1.46, p[2] - 0.13) / 0.17) + max(0, 1 - hypot(p[0] + 0.65, p[1] - 1.36, p[2] - 0.03) / 0.17);
  body += weave(p, 27, 0.0045) + cr * 0.007 * sin((p[0] * 0.6 + p[1] - p[2] * 0.4) * 95);
  if (p[1] > 0.6 && p[2] > 0) body = smin(body, max(abs(p[0] + 0.255 - (1.1 - p[1]) * 0.05) - 0.006, body - 0.006, p[1] - 1.5), 0.006);
  body = smin(body, smax(abs(body) - 0.008, abs(hypot(p[1] - 1.13, 0) - 0) - 0.024, 0.006), 0.006);
  for (const [w, r] of [[[-0.655, 1.225, 0.143], 0.066], [[0.215, 1.653, 0.196], 0.063]]) body = smin(body, ball(p, w, r), 0.012);
  for (let i = 0; i < 4; i++) for (const e of [-0.05, 0.05]) body = smin(body, ball(p, [-0.305 + e, 1.24 + i * 0.09, 0.128 - abs(i - 1.2) * 0.006], 0.013), 0.004);
  for (const e of [-1, 1]) body = smin(body, block(turned(p, [-0.325 + e * 0.13, 0.95, 0.135], -0.12, e * 0.55, 0), [0, 0, 0], [0.058, 0.035, 0.014], 0.01), 0.006);
  d = min(d, body);
  if (p[1] > 1.5) {
    let neck = cap(p, [-0.31, 1.6, -0.01], [-0.29, 1.78, 0.02], 0.062, 0.058);
    let scarf = hypot(hypot((p[0] + 0.3) / 1.15, (p[2] - 0.01)) - 0.072, (p[1] - 1.7 - p[2] * -0.25) * 0.85) - 0.036; scarf += 0.005 * sin(atan2(p[2], p[0] + 0.3) * 9 + p[1] * 90);
    d = min(d, neck, smin(scarf, body, 0.012));
    const q = turned(p, [-0.265, 1.875, 0.045], -0.12, 0.5, -0.1); let h = face(q, 1.08, false);
    h = smin(h, cap(q, [-0.026, -0.043, 0.094], [0.026, -0.043, 0.094], 0.0095), 0.006); h = smin(h, smin(ball(q, [-0.034, -0.049, 0.085], 0.0075), ball(q, [0.034, -0.049, 0.085], 0.0075), 0.004), 0.008);
    const hair = max(egg(q, [0, 0.0, -0.028], [0.092, 0.108, 0.098]), q[2] - 0.0) + 0.003 * sin(q[1] * 190 + q[0] * 60);
    h = smin(h, max(hair, -q[1] - 0.075), 0.008);
    let cp = smin(egg(q, [0, 0.083, -0.01], [0.115, 0.047, 0.125]), egg(q, [0, 0.066, 0.05], [0.09, 0.02, 0.09]), 0.022); cp = smin(cp, max(egg(q, [0, 0.052, 0.1], [0.078, 0.012, 0.062]), 0.03 - q[2]), 0.008); cp = smin(cp, ball(q, [0, 0.13, -0.01], 0.011), 0.006) + 0.0025 * sin(atan2(q[0], q[2]) * 8) * ease(0.02, 0.08, hypot(q[0], q[2]));
    d = min(d, h, cp);
  }
  d = min(d, hand(p, [0.268, 1.71, 0.232], [0.5, 0.75, 0.08], [0.55, -0.2, -0.65], 1.08, 0.72));
  d = min(d, hand(p, STICK, [0.12, 0.05, 1], [1, 0, -0.1], 1.08, 0.95));
  return d;
};
const child = (p) => {
  const cx = 0.13, cz = 0.2, y = 0.42;
  let d = chain(p, [[cx - 0.055, y + 0.08, cz], [cx - 0.05, y + 0.36, cz]], [0.04, 0.05], 0.02); d = min(d, chain(p, [[cx + 0.06, y + 0.1, cz - 0.02], [cx + 0.05, y + 0.36, cz]], [0.04, 0.05], 0.02)); d += 0.003 * sin(p[1] * 120);
  const small = (h, t, lift) => { let b = smin(cap(p, [h[0], h[1] + 0.036 + lift, h[2]], [t[0], t[1] + 0.03, t[2]], 0.036, 0.037), cap(p, [h[0], h[1] + 0.05 + lift, h[2]], [h[0], h[1] + 0.13 + lift, h[2]], 0.043, 0.046), 0.035); return smax(b, h[1] - p[1] + lift * clamp((t[2] - p[2]) / 0.12), 0.006); };
  d = min(d, small([cx - 0.06, y, cz - 0.02], [cx - 0.085, y, cz + 0.11], 0.012), small([cx + 0.062, y, cz - 0.045], [cx + 0.09, y, cz + 0.085], 0.03));
  let coat = skirt(p, [cx, cz, cx, cz], y + 0.26, y + 0.62, [0.088, 0.074], [0.175, 0.16], 6, 0.013, 1);
  let body = smin(coat, egg(p, [cx, y + 0.63, cz - 0.004], [0.108, 0.17, 0.084]), 0.045);
  body = smin(body, cap(p, [cx - 0.085, y + 0.735, cz], [cx + 0.09, y + 0.75, cz], 0.042), 0.045);
  body = smin(body, chain(p, [[cx + 0.092, y + 0.75, cz], [cx + 0.155, y + 0.99, cz + 0.035], [HOLD[0] - 0.012, HOLD[1] - 0.115, HOLD[2] + 0.005]], [0.046, 0.041, 0.035], 0.02), 0.03);
  body = smin(body, chain(p, [[cx - 0.092, y + 0.74, cz], [cx - 0.16, y + 0.6, cz + 0.035], [cx - 0.13, y + 0.5, cz + 0.115]], [0.046, 0.04, 0.034], 0.02), 0.025);
  body += weave(p, 44, 0.003); body = smin(body, ball(p, [HOLD[0] - 0.012, HOLD[1] - 0.125, HOLD[2] + 0.005], 0.041), 0.008); body = smin(body, ball(p, [cx - 0.132, y + 0.508, cz + 0.109], 0.04), 0.008);
  for (let i = 0; i < 3; i++) body = smin(body, ball(p, [cx + 0.004, y + 0.56 + i * 0.065, cz + 0.083 - abs(i - 1) * 0.004], 0.0105), 0.004);
  d = min(d, body);
  let scarf = hypot(hypot(p[0] - cx, p[2] - cz) - 0.054, (p[1] - y - 0.83) * 0.8) - 0.029 + 0.004 * sin(atan2(p[2] - cz, p[0] - cx) * 9 + p[1] * 90); scarf = smin(scarf, chain(p, [[cx - 0.035, y + 0.82, cz + 0.07], [cx - 0.06, y + 0.7, cz + 0.095], [cx - 0.065, y + 0.58, cz + 0.105]], [0.022, 0.024, 0.026], 0.01), 0.012);
  d = min(d, scarf);
  const q = turned(p, [cx + 0.012, y + 0.955, cz + 0.02], -0.34, 0.32, -0.08); let h = face(q, 0.98, true);
  let hat = smax(egg(q, [0, 0.03, -0.014], [0.095, 0.105, 0.108]), 0.05 - q[1] - q[2] * 0.1, 0.012) + 0.0022 * sin(atan2(q[0], q[2] + 0.014) * 34); const rimY = q[1] - 0.063 + q[2] * -0.02; hat = smin(hat, hypot(max(hypot(q[0] * 1.08, q[2] + 0.014) - 0.09, -0.02) * 0.9, rimY) - 0.017 + 0.0016 * sin(atan2(q[0], q[2] + 0.014) * 44), 0.006); hat = smin(hat, ball(q, [0, 0.145, -0.03], 0.034) + 0.003 * sin(q[0] * 260) * sin(q[1] * 260) * sin(q[2] * 260), 0.008);
  const hair = max(egg(q, [0, -0.005, -0.03], [0.09, 0.115, 0.088]), q[2] - 0.01) + 0.003 * sin(q[0] * 200);
  h = smin(h, hair, 0.008); d = min(d, h, hat);
  d = min(d, hand(p, HOLD, [0.12, 1, -0.02], [0.9, 0, -0.3], 0.74, 0.92)); d = min(d, hand(p, [cx - 0.115, y + 0.47, cz + 0.145], [0.25, -0.9, 0.3], [1, 0.1, -0.3], 0.7, 0.35));
  return d;
};
const shape = (p) => min(man(p), child(p));
const lo = [-0.8, -0.012, -0.32], hi = [0.46, 2.08, 0.44], c = 0.0095, N = lo.map((v, i) => Math.ceil((hi[i] - v) / c) + 1), id = (i, j, k) => (k * N[1] + j) * N[0] + i, F = new Float32Array(N[0] * N[1] * N[2]);
for (let k = 0; k < N[2]; k += 2) for (let j = 0; j < N[1]; j += 2) for (let i = 0; i < N[0]; i += 2) { const v = shape([lo[0] + (i + 0.5) * c, lo[1] + (j + 0.5) * c, lo[2] + (k + 0.5) * c]); for (let a = 0; a < 8; a++) { const [x, y, z] = [i + (a & 1), j + ((a >> 1) & 1), k + (a >> 2)]; if (x < N[0] && y < N[1] && z < N[2]) F[id(x, y, z)] = abs(v) > c * 3.5 ? v : shape([lo[0] + x * c, lo[1] + y * c, lo[2] + z * c]); } }
const V = [], cellId = new Int32Array(F.length).fill(-1), I = [];
for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) {
  let s = [0, 0, 0], n = 0;
  for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]]) { const at = (q) => [i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2)], u = at(a), v = at(b), f = F[id(...u)], g = F[id(...v)]; if (f < 0 === g < 0) continue; const t = f / (f - g); s = s.map((x, e) => x + u[e] + (v[e] - u[e]) * t); n++; }
  if (n) { cellId[id(i, j, k)] = V.length / 3; V.push(...s.map((x, e) => lo[e] + (x / n) * c)); }
}
for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const f = F[id(i, j, k)] < 0; const put = (g, q) => { if (f === g) return; const [a, b, d, e] = q.map((x) => cellId[id(...x)]); if (f) I.push(a, b, d, a, d, e); else I.push(a, d, b, a, e, d); }; put(F[id(i + 1, j, k)] < 0, [[i, j - 1, k - 1], [i, j, k - 1], [i, j, k], [i, j - 1, k]]); put(F[id(i, j + 1, k)] < 0, [[i - 1, j, k - 1], [i - 1, j, k], [i, j, k], [i, j, k - 1]]); put(F[id(i, j, k + 1)] < 0, [[i - 1, j - 1, k], [i, j - 1, k], [i, j, k], [i - 1, j, k]]); }
const P = new Float32Array(V), want = +(process.argv[2] ?? 12000), normal = (p, e = 0.003) => { const g = [0, 1, 2].map((a) => { const u = [...p], v = [...p]; u[a] += e; v[a] -= e; return shape(u) - shape(v); }), l = hypot(...g) || 1; return g.map((v) => v / l); };
const nn = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) nn.set(normal([P[i], P[i + 1], P[i + 2]]), i);
const detail = [[-0.265, 1.89, 0.08, 0.2], [0.14, 1.4, 0.25, 0.17], [0.28, 1.73, 0.22, 0.12], [-0.64, 1.2, 0.2, 0.1]]; for (let i = 0; i < P.length; i += 3) { const k = detail.some(([x, y, z, r]) => hypot(P[i] - x, P[i + 1] - y, P[i + 2] - z) < r) ? 5 : 1; for (let a = 0; a < 3; a++) nn[i + a] *= k; }
const [out, err] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(I), P, 3, nn, 3, [0.35, 0.35, 0.35], null, want * 3, 0.05, []);
const map = new Map(), pos = [], nor = [], tone = [], idx = [];
const polish = [[...HOLD, 0.1], [0.27, 1.71, 0.23, 0.09], [0.03, 0.92, 0.35, 0.09], [-0.13, 0.03, 0.27, 0.1], [-0.49, 0.03, 0.18, 0.08], [0.045, 0.44, 0.31, 0.08], [0.22, 0.44, 0.28, 0.08], [0.14, 1.5, 0.2, 0.05]];
for (const o of out) { if (!map.has(o)) { map.set(o, map.size); const p = [P[o * 3], P[o * 3 + 1], P[o * 3 + 2]], n = normal(p, 0.0035); let open = 0; for (const h of [0.012, 0.03, 0.07]) open += clamp(shape(p.map((v, e) => v + n[e] * h)) / h) / 3; const rub = max(...polish.map(([x, y, z, r]) => ease(r, r * 0.35, hypot(p[0] - x, p[1] - y, p[2] - z)))); pos.push(...p); nor.push(...n); tone.push(open, rub); } idx.push(map.get(o)); }
const nv = pos.length / 3, size = 8 + nv * (6 + 3 + 2) + idx.length * 2 + 8, buf = Buffer.alloc(size); let q = 0; buf.writeUInt32LE(nv, q); q += 4; buf.writeUInt32LE(idx.length, q); q += 4;
for (const v of pos) { buf.writeInt16LE(Math.round(v * 8000), q); q += 2; } for (const v of idx) { buf.writeUInt16LE(v, q); q += 2; } for (const v of nor) { buf.writeInt8(Math.round(v * 127), q++); } for (const v of tone) buf.writeUInt8(Math.round(v * 255), q++);
writeFileSync("public/hub/statue.bin", buf.subarray(0, q)); console.log("full", I.length / 3, "kept", idx.length / 3, "verts", nv, "bytes", q, "err", err);
