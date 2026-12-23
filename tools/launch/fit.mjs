import { readFileSync, writeFileSync } from "node:fs";
const dir = new URL("./", import.meta.url).pathname, dots = JSON.parse(readFileSync(dir + "dots.json")), mover = JSON.parse(readFileSync(dir + "mover.json"));
const W = 0.75;
const HEART = 74.4, BASE = -3.97, K = 0.05794, CX = 640, CY = +(process.env.CY ?? 575), TOP = BASE + 20.7;
const lx = (x) => -(x - CX) * K, lz = (y) => HEART - (y - CY) * K;
let P = dots.map(([t, x, y]) => ({ t, x: lx(x), z: lz(y) }));
const sm = (a, sig, keys) => a.map((p, i) => { const o = { ...p }; for (const k of keys) { let s = 0, w = 0; for (let j = Math.max(0, i - 6); j <= Math.min(a.length - 1, i + 6); j++) { const g = Math.exp(-(((a[j].t - p.t) / sig) ** 2) / 2); s += a[j][k] * g; w += g; } o[k] = s / w; } return o; });
P = sm(P, 0.3, ["x", "z"]);
const line = lz(803), first = P.findIndex((p) => p.t >= 4.3), last = P.findIndex((p) => p.t >= 153.4);
P = P.slice(first, last + 1);
const add = [];
const A = P.at(-1), B = P[0];
const arc = (a, ta, b, tb, n) => { const d = Math.hypot(b.x - a.x, b.z - a.z) * 1.1; return Array.from({ length: n }, (_, i) => { const u = (i + 1) / (n + 1), h = [2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, -2 * u ** 3 + 3 * u * u, u ** 3 - u * u]; return { x: h[0] * a.x + h[1] * ta[0] * d + h[2] * b.x + h[3] * tb[0] * d, z: h[0] * a.z + h[1] * ta[1] * d + h[2] * b.z + h[3] * tb[1] * d }; }); };
const dir2 = (a, b) => { const l = Math.hypot(b.x - a.x, b.z - a.z); return [(b.x - a.x) / l, (b.z - a.z) / l]; };
const s0 = { x: lx(905), z: line }, s1 = { x: lx(335), z: line };
const pre = [s0, ...Array.from({ length: 11 }, (_, i) => ({ x: s0.x + ((s1.x - s0.x) * (i + 1)) / 12, z: line })), s1, ...arc(s1, [1, 0], B, dir2(P[0], P[2]), 5)];
const post = arc(A, dir2(P.at(-3), A), s0, [1, 0], 5);
const raw = [...pre, ...P, ...post], n0 = raw.length;
const cum = [0]; for (let i = 1; i <= n0; i++) cum.push(cum[i - 1] + Math.hypot(raw[i % n0].x - raw[i - 1].x, raw[i % n0].z - raw[i - 1].z));
const FLAT = cum[n0], H = 0.5, N = Math.round(FLAT / H), G = FLAT / N;
let q = [], j = 0; for (let i = 0; i < N; i++) { const s = i * G; while (cum[j + 1] < s) j++; const u = (s - cum[j]) / (cum[j + 1] - cum[j]), a = raw[j], b = raw[(j + 1) % n0]; q.push({ s, x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, t: a.t != null && b.t != null ? a.t + (b.t - a.t) * u : null }); }
for (let k = 0; k < 14; k++) for (const c of ["x", "z"]) { const v = q.map((p, i) => (q[(i + N - 1) % N][c] + 2 * p[c] + q[(i + 1) % N][c]) / 4); v.forEach((w, i) => (q[i][c] = w)); }
const at = (t) => { let b = 0, d = 1e9; q.forEach((p, i) => { if (p.t != null && Math.abs(p.t - t) < d) { d = Math.abs(p.t - t); b = i; } }); return b; };
q.forEach((p, i) => { let a = p, b = p; if (p.t != null) for (let k = 1; k < 60; k++) { const e = q[Math.max(0, i - k)], f = q[Math.min(N - 1, i + k)]; if (e.t != null && p.t - e.t < W) a = e; if (f.t != null && f.t - p.t < W) b = f; } p.v = a.t != null && b.t != null ? (b.s - a.s) / (b.t - a.t) : null; });
const M = { one0: at(5.8), one1: at(14.4), two0: at(27.2), two1: at(45), three0: at(55), three1: at(66.2), home: at(141.2), end: at(146.5) };
const y = q.map(() => BASE), Y1 = +(process.env.Y1 ?? -0.45), Y1b = Y1 - 0.25, Y2 = +(process.env.Y2 ?? 8), Y2b = Y2 - 0.1;
const seg = (a, b, y0, y1) => { for (let i = a; i <= b; i++) { const u = (i - a) / (b - a), e = u * u * (3 - 2 * u); y[i] = y0 + (y1 - y0) * (u * 0.78 + e * 0.22); } };
seg(M.one0, M.one1, BASE, Y1); seg(M.one1, M.two0, Y1, Y1b); seg(M.two0, M.two1, Y1b, Y2); seg(M.two1, M.three0, Y2, Y2b); seg(M.three0, M.three1, Y2b, TOP);
{ const w = q.map((p) => p.v); for (let i = M.three1; i <= M.end; i++) { let a = 0, n = 0; for (let k = -16; k <= 16; k++) { const g = 17 - Math.abs(k); if (w[i + k] != null) { a += w[i + k] * g; n += g; } } q[i].v = i - M.three1 < 16 ? w[i] : a / n; } }
const v0 = 1.3, end = BASE + 0.9, vE = q[M.end].v, drop = TOP - end - (vE ** 2 - v0 ** 2) / 19.62, c = drop / (q[M.end].s - q[M.three1].s);
for (let i = M.three1; i <= M.end; i++) y[i] = TOP - c * (q[i].s - q[M.three1].s) - ((q[i].v ?? v0) ** 2 - v0 ** 2) / 19.62;
for (let i = M.end; i < N; i++) { const u = Math.min(1, (i - M.end) / 30); y[i] = end + (BASE - end) * u * u * (3 - 2 * u); }
for (let k = 0; k < 40; k++) { const w = y.slice(); for (let i = M.three1 + 2; i < M.end; i++) y[i] = (w[i - 1] + 2 * w[i] + w[i + 1]) / 4; }
const est = y.slice();
const lock = (i) => i <= M.three1 || i >= M.end + 28;
const pairs = []; for (let i = 0; i < N; i++) for (let k = i + 24; k < N; k++) { if (N - k + i < 24) continue; const d = Math.hypot(q[i].x - q[k].x, q[i].z - q[k].z); if (d < 2.3) pairs.push([i, k]); }
const sgn = new Map(); { const seen = []; for (const [i, k] of pairs) { let g = seen.find((e) => Math.abs(e[0] - i) < 14 && Math.abs(e[1] - k) < 14); if (!g) { g = [i, k, 0]; seen.push(g); } g[2] += est[i] - est[k]; sgn.set(i * N + k, g); } console.log("crossings", seen.length, seen.filter((g) => Math.abs(g[2]) < 1).length); }
const NEED = 2.6, need2 = mover.map((m) => ({ x: m[0], y: m[1], z: m[2] }));
const near = q.map((p) => need2.some((m) => Math.hypot(m.x - p.x, m.z - p.z) < 2.9));
const shell = (r) => { const S = [[34.4, 8], [32.4, 11], [28, 15], [22, 20], [14, 25], [6, 28], [0, 28.6]]; for (let i = 1; i < S.length; i++) if (r >= S[i][0]) { const [a, b] = [S[i], S[i - 1]]; return b[1] + ((a[1] - b[1]) * (b[0] - Math.min(r, 34.4))) / (b[0] - a[0]); } return 28.6; };
const cap = q.map((p) => shell(Math.hypot(p.x, p.z - HEART) + 1.4) - 2.3);
const room = q.map((p) => p.z > line - 11.3 && p.z < line + 6.6 && Math.abs(p.x) < 15);
const PEAK = 5.85 + 0.9, EAVE = 1.85 + 1.4, roof = q.map((p, i) => (room[i] ? Math.max(EAVE, PEAK - (Math.abs(p.z - (line - 2.3)) / 8.3) * (PEAK - EAVE)) : -99));
for (let it = 0; it < 3000; it++) {
  for (const [i, k] of pairs) { const g = sgn.get(i * N + k)[2] >= 0 ? 1 : -1, gap = (y[i] - y[k]) * g; if (gap < NEED) { const e = (NEED - gap) * 0.35, li = lock(i), lk = lock(k); if (!li) y[i] += g * e * (lk ? 1 : 0.5); if (!lk) y[k] -= g * e * (li ? 1 : 0.5); } }
  const w = y.slice(); for (let i = M.three1 + 1; i < M.end + 28; i++) { const a = (i0) => w[Math.min(N - 1, Math.max(0, i0))]; y[i] = a(i) * 0.5 + (a(i - 1) + a(i + 1)) * 0.25; y[i] += (est[i] - y[i]) * 0.0015; if (near[i]) y[i] = y[i] > 5.5 ? Math.max(y[i], 8.6) : Math.min(y[i], 2.4); if (i > 0 && y[i] > cap[i]) y[i] = cap[i]; if (y[i] < roof[i]) y[i] = roof[i]; if (y[i] < BASE + 0.35 && i < M.end) y[i] = BASE + 0.35; }
  for (let i = M.three1 + 1; i < M.end + 28; i++) { const lim = (i - M.three1 < 12 ? 0.62 : 0.5) * G, e = y[i] - y[i - 1], over = Math.abs(e) - lim; if (over > 0) { const g = Math.sign(e) * over * 0.5; if (!lock(i - 1)) y[i - 1] += g; y[i] -= g * (lock(i - 1) ? 2 : 1); } }
}
let worst = 1e9, bad = 0; const list = []; for (const [i, k] of pairs) { const d = Math.abs(y[i] - y[k]); if (d < worst) worst = d; if (d < 2.3) { bad++; if (list.length < 12 && !list.some((e) => Math.abs(e[0] - i) < 14 && Math.abs(e[1] - k) < 14)) list.push([i, k, +(q[i].t ?? 0).toFixed(0), +(q[k].t ?? 0).toFixed(0), +y[i].toFixed(1), +y[k].toFixed(1)]); } }
let rmax = 0, over = 0, steep = 0, len = 0, up = 0; for (let i = 0; i < N; i++) { rmax = Math.max(rmax, Math.hypot(q[i].x, q[i].z - HEART)); if (y[i] > cap[i] + 0.05) over++; const dy = y[(i + 1) % N] - y[i]; steep = (i > M.three1 ? Math.max(steep, Math.abs(dy / G)) : steep); len += Math.hypot(dy, G); if (i > M.three1 && i < M.end) up = Math.max(up, dy / G); }
console.log({ line: +line.toFixed(2), FLAT: +FLAT.toFixed(1), len: +len.toFixed(1), worst: +worst.toFixed(2), bad, rmax: +rmax.toFixed(1), over, steep: +steep.toFixed(2), up: +up.toFixed(2), M: Object.fromEntries(Object.entries(M).map(([k, i]) => [k, +q[i].s.toFixed(1)])) }, "\nclose:", JSON.stringify(list), "\nroom bad", q.filter((p, i) => room[i] && y[i] < roof[i] - 0.05 && !(i < M.one0 || i > M.end)).length, "mover bad", q.filter((p, i) => near[i] && y[i] > 2.6 && y[i] < 8).length, "err", Math.max(...y.map((v, i) => Math.abs(v - est[i]))).toFixed(2));
console.log([...Array(41).keys()].map((n) => 67 + n * 2).map((t) => { const i = at(t); return t + ':' + est[i].toFixed(1) + '>' + y[i].toFixed(1) + '/' + q[i].v.toFixed(1); }).join(' '));
writeFileSync(dir + "fit.json", JSON.stringify({ line, G, M, q: q.map((p, i) => [+p.x.toFixed(3), +y[i].toFixed(3), +p.z.toFixed(3), p.t && +p.t.toFixed(2), p.v && +p.v.toFixed(2), +est[i].toFixed(2)]) }));
