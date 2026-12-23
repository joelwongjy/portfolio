import { dim, mix, NO, rgb, type Kit, type Rgb, type V2, type V3 } from "../shops/kit";
import { lerp } from "./parts";

const set = (l: string) => l.split(" ").map((h) => rgb(`#${h}`));
const LEFT = set("8f7f92 9b8a8c 7c7390 a59aa6 6d7898 93a5b8 8a7468 b0a6a0"), MID = set("78aecb a3d2d2 5f86c8 8f93c4 b3dccb 4f78b8 d5e0dc 9c97c0"), RIGHT = set("c98a5c e6cfa0 8fc0d6 4f7cc0 b0664a e2dcc6 a49ccb 86c4bb"), COLD = set("8d9ba6 75858f 5f6e7a 9aa9ad 7d8c98 4d5a68 6c7f8a 8a959b");
type Cell = [V2, V2, V2, V2];

export const relief = (k: Kit, path: V2[], top: (t: number) => number, warm: boolean, fine: boolean, edge: Rgb) => {
  const run = [0]; for (let i = 1; i < path.length; i++) run.push(run[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const S = run[run.length - 1], s = k.soup("tile"), r = () => k.rnd(), tall = Math.max(...Array.from({ length: 21 }, (_, i) => top(i / 20)));
  const at = (d: number): { p: V2; n: V2 } => { let i = 1; while (i < run.length - 1 && run[i] < d) i++; const a = path[i - 1], b = path[i], l = run[i] - run[i - 1]; return { p: lerp(a, b, (d - run[i - 1]) / l), n: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }; };
  const on = (d: number, y: number, z: number): V3 => { const q = at(Math.max(0, Math.min(S, d))); return [q.p[0] + q.n[0] * z, y, q.p[1] + q.n[1] * z]; };
  const lid = (d: number) => top(Math.max(0, Math.min(1, d / S))) - 0.07, crop = (p: V2): V2 => { const d = Math.max(0.03, Math.min(S - 0.03, p[0])); return [d, Math.max(0.1, Math.min(lid(d), p[1]))]; };
  const face = (P: V3[], c: Rgb, e?: number[][]) => {
    const u = [P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], v = [P[3][0] - P[0][0], P[3][1] - P[0][1], P[3][2] - P[0][2]], n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1, w = r() * 4;
    const ids = P.map((p, i) => k.put(s, p, [n[0] / l, n[1] / l, n[2] / l], w + (i === 1 || i === 2 ? 0.2 : 0), p[1], c, 1, ...((e?.[i] ?? [NO, NO, NO, NO]) as [number, number, number, number])));
    s.tri(ids[0], ids[1], ids[2]); s.tri(ids[0], ids[2], ids[3]);
  };
  const block = (Q: Cell, z0: number, z1: number, c: Rgb, bev: number, tilt = 0) => {
    const q = Q.map(crop) as Cell, w = Math.min(Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]), Math.hypot(q[2][0] - q[3][0], q[2][1] - q[3][1])), h = Math.min(Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1]), Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]));
    if (w < 0.018 || h < 0.06) return;
    const m: V2 = [(q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4], fx = Math.min(0.3, (bev * 1.4) / w), fy = Math.min(0.3, (bev * 1.4) / h), ax = lerp(q[0], q[3], 0.5), bx = lerp(q[1], q[2], 0.5), lx = Math.hypot(bx[0] - ax[0], bx[1] - ax[1]) || 1, dx: V2 = [(bx[0] - ax[0]) / lx, (bx[1] - ax[1]) / lx];
    const I = q.map((p) => { const a = (p[0] - m[0]) * dx[0] + (p[1] - m[1]) * dx[1], o: V2 = [m[0] + dx[0] * a, m[1] + dx[1] * a], rest: V2 = [p[0] - o[0], p[1] - o[1]]; return [m[0] + dx[0] * a * (1 - 2 * fx) + rest[0] * (1 - 2 * fy), m[1] + dx[1] * a * (1 - 2 * fx) + rest[1] * (1 - 2 * fy)] as V2; });
    const hi = [z1, z1 + tilt, z1 + tilt, z1], F = I.map((p, i) => on(p[0], p[1], hi[i])), B = q.map((p) => on(p[0], p[1], z0));
    face(F, c, [[0, w, 0, h], [w, 0, 0, h], [w, 0, h, 0], [0, w, h, 0]]); if (!fine) return;
    for (const [i, j, d] of [[1, 2, 0.84], [2, 3, 1.06], [3, 0, 0.84], [0, 1, 0.62]]) if (d > 0.7 || h > 0.5) face([B[i], B[j], F[j], F[i]], dim(c, d));
  };
  const P = (c: Cell, u: number, v: number): V2 => lerp(lerp(c[0], c[1], u), lerp(c[3], c[2], u), v), sub = (c: Cell, u0: number, u1: number, v0: number, v1: number): Cell => [P(c, u0, v0), P(c, u1, v0), P(c, u1, v1), P(c, u0, v1)];
  const pick = (d: number, y: number, h: number) => { const u = d / S + Math.sin(y * 0.8) * 0.08 + (r() - 0.5) * 0.3, l = !warm ? COLD : u < 0.36 ? LEFT : u < 0.66 ? MID : RIGHT; return mix(l[(h + Math.floor(r() * 3)) % l.length], l[Math.floor(r() * l.length)], r() * 0.45); };
  const wash = (c: Rgb) => mix(warm ? mix(c, rgb("#d3d5d0"), r() * 0.22) : c, dim(c, 0.5), Math.pow(r(), 2.2) * 0.6);
  const ribs = (c: Cell, base: number, hue: number, lean: number, fan: number, m: V2) => {
    const w = Math.hypot(P(c, 1, 0.5)[0] - P(c, 0, 0.5)[0], P(c, 1, 0.5)[1] - P(c, 0, 0.5)[1]), n = Math.max(1, Math.round(w / (fine ? 0.15 : 0.9)));
    let u = 0; const cut = r() < 0.4 ? 0.25 + r() * 0.5 : 0, slope = (r() - 0.5) * 0.6, plan: number[] = Array.from({ length: n }, () => 0.35 + Math.pow(r(), 1.5) * 1.6), all = plan.reduce((a, b) => a + b, 0);
    for (const g of plan) {
      const a = u, b = Math.min(1, u + g / all); u = b; const sh = (v: number, t: number) => Math.max(0, Math.min(1, 0.5 + (v - 0.5) * (t ? 1 : 1 - fan) + (t ? lean : 0) * (v > 0.001 && v < 0.999 ? 1 : 0))), q: Cell = [P(c, sh(a, 0), 0), P(c, sh(b, 0), 0), P(c, sh(b, 1), 1), P(c, sh(a, 1), 1)];
      const tone = wash(pick(m[0], m[1], hue)), z = base + 0.035 + r() * 0.05, tilt = (r() - 0.5) * 0.02; const y = Math.max(0.12, Math.min(0.88, cut + slope * (a - 0.5)));
      if (!cut || !fine) block(q, 0, z, tone, 0.024, tilt); else { block(sub(q, 0, 1, 0, y), 0, z, tone, 0.024, tilt); block(sub(q, 0, 1, y + 0.015, 1), 0, z * (0.55 + r() * 0.8), wash(pick(m[0], m[1], hue + 3)), 0.024, -tilt); }
    }
  };
  const line = (pts: V2[], z: number, t: number, c: Rgb) => { const p = pts.filter(([d, y]) => d > 0.08 && d < S - 0.08 && y > 0.2 && y < lid(d) - 0.05); if (p.length > 1) k.tube("tile", p.map(([d, y]) => on(d, y, z)), t, 5, c); };
  const fill = (c: Cell) => {
    const m = P(c, 0.5, 0.5), w = Math.hypot(P(c, 1, 0.5)[0] - P(c, 0, 0.5)[0], P(c, 1, 0.5)[1] - P(c, 0, 0.5)[1]), h = Math.hypot(P(c, 0.5, 1)[0] - P(c, 0.5, 0)[0], P(c, 0.5, 1)[1] - P(c, 0.5, 0)[1]);
    if (P(c, 0.5, 0)[1] > lid(m[0])) return;
    const hue = Math.floor(r() * 8), base = Math.pow(r(), 1.7) * 0.09, plain = 0.6, roll = r(), full = m[1] + h / 2 < lid(m[0]) && fine;
    if (roll < plain) {
      const col = wash(pick(m[0], m[1], hue)), dark = dim(col, 0.55), z = base + 0.06, kind = full ? Math.floor(r() * 6) : 0;
      if (kind === 1) { const x = 0.35 + r() * 0.3; block([P(c, 0, 0), P(c, 1 - x, 0), P(c, x, 1), P(c, 0, 1)], 0, z, col, 0.05, 0.04); block([P(c, 1 - x + 0.03, 0), P(c, 1, 0), P(c, 1, 1), P(c, x + 0.03, 1)], 0, z * 0.55, wash(pick(m[0], m[1], hue + 2)), 0.05, 0.05); return; }
      if (kind === 2) { for (const [a, b] of [[0, 0.36], [0.38, 0.7], [0.72, 1]]) block([P(c, 0, a), P(c, 1, a + 0.12 * (b < 1 ? 1 : 0.6)), P(c, 1, b === 1 ? 1 : b + 0.12), P(c, 0, b)], 0, base + 0.05 + r() * 0.08, mix(col, wash(pick(m[0], m[1], hue)), 0.5), 0.05); return; }
      block(c, 0, z, col, 0.045, (r() - 0.5) * 0.05); if (!full) return;
      const R = Math.min(w, h) * 0.34;
      if (kind === 3) for (let i = 0; i < 7; i++) { const g = (i * Math.PI * 2) / 7 + 0.3; line([[m[0] + Math.cos(g) * R * 0.28, m[1] + Math.sin(g) * R * 0.28], [m[0] + Math.cos(g + 0.12) * R * 0.7, m[1] + Math.sin(g + 0.12) * R * 0.7], [m[0] + Math.cos(g) * R, m[1] + Math.sin(g) * R]], z + 0.01, R * 0.13, dark); }
      if (kind === 4) for (let i = 0; i < 5; i++) line([P(c, 0.16 + i * 0.04, 0.16 + i * 0.16), P(c, 0.5, 0.2 + i * 0.16), P(c, 0.62 + i * 0.06, 0.24 + i * 0.16)], z, 0.035, dark);
      if (kind === 5) { line([P(c, 0.1, 0.1), P(c, 0.5, 0.5), P(c, 0.9, 0.92)], z, 0.05, dark); line([P(c, 0.1, 0.9), P(c, 0.36, 0.62)], z, 0.05, dark); line([P(c, 0.62, 0.36), P(c, 0.9, 0.1)], z, 0.05, dark); }
      return;
    }
    if (roll < plain + 0.1) { const turn: Cell = [c[1], c[2], c[3], c[0]], n = Math.max(3, Math.round(h / 0.24)); for (let i = 0; i < n; i++) block(sub(turn, (i + 0.06) / n, (i + 0.94) / n, 0, 1), 0, base + 0.04 + (i % 2) * 0.04, wash(pick(m[0], m[1], hue)), 0.03); return; }
    ribs(c, base, hue, roll < plain + 0.3 ? (r() < 0.5 ? -0.28 : 0.28) : 0, roll > 0.86 ? 0.55 : 0, m);
  };
  const split = (c: Cell, deep: number) => {
    const w = (Math.hypot(c[1][0] - c[0][0], c[1][1] - c[0][1]) + Math.hypot(c[2][0] - c[3][0], c[2][1] - c[3][1])) / 2, h = (Math.hypot(c[3][0] - c[0][0], c[3][1] - c[0][1]) + Math.hypot(c[2][0] - c[1][0], c[2][1] - c[1][1])) / 2, m = P(c, 0.5, 0.5), big = 1.5 + r() * 3.2;
    if (deep > 8 || (w * h < big && h < 2.3 && w < 2.6)) { fill(sub(c, 0.012 / Math.max(0.05, w / 2), 1 - 0.012 / Math.max(0.05, w / 2), 0.014 / Math.max(0.05, h / 2), 1 - 0.014 / Math.max(0.05, h / 2))); return; }
    const t = 0.36 + r() * 0.28, j = (r() - 0.5) * (deep < 2 ? 0.1 : 0.24), a = Math.max(0.2, Math.min(0.8, t - j)), b = Math.max(0.2, Math.min(0.8, t + j));
    if (h > w * (0.75 + r() * 0.5)) { split([c[0], c[1], lerp(c[1], c[2], b), lerp(c[0], c[3], a)], deep + 1); split([lerp(c[0], c[3], a), lerp(c[1], c[2], b), c[2], c[3]], deep + 1); } else { split([c[0], lerp(c[0], c[1], a), lerp(c[3], c[2], b), c[3]], deep + 1); split([lerp(c[0], c[1], a), c[1], c[2], lerp(c[3], c[2], b)], deep + 1); }
  };
  const border = (y: number) => S * (0.3 + 0.07 * Math.sin(y * 0.62 + 0.8) + 0.012 * y);
  const field = () => {
    const joint = (j: number, d: number) => 0.1 + j * 1.24 + 0.07 * Math.sin(d * 0.5 + j) + (d / S - 0.6) * 0.3 * (j ? 1 : 0), rows = Math.ceil(tall / 1.24), leaf = (d: number, y: number) => Math.hypot(d - S * 0.12, y - 2.4) < 6.4 && Math.hypot(d - S * 1.02, y - 3.6) < 5.9;
    let d = S * 0.18, hue = 0, left = 0, tone: Rgb = MID[0];
    while (d < S - 0.03) {
      if (left-- <= 0) { hue = Math.floor(r() * 8); left = 2 + Math.floor(r() * 5); }
      const w = Math.min(S - d, 0.07 + Math.pow(r(), 1.8) * 0.2), a = d, b = d + w, m = (a + b) / 2; d = b; tone = mix(wash(pick(m, 3, hue)), tone, 0.12); const stay = Math.pow(r(), 2) * 0.05, drift = wash(pick(m, 9, hue + 2));
      for (let j = 0; j < rows; j++) {
        const y0 = joint(j, m) + 0.014, y1 = joint(j + 1, m) - 0.014, y = (y0 + y1) / 2; if (m < border(y) || y0 > lid(m) - 0.05) continue;
        const flow = mix(mix(tone, drift, Math.min(1, y / 11)), dim(tone, 0.7), r() * 0.3), c = warm && leaf(m, y) ? mix(flow, rgb("#6fb7b4"), 0.42) : flow, roll = r(), z = 0.035 + stay + r() * 0.035;
        if (roll < 0.05 && w > 0.13) { for (let i = 0; i < 5; i++) block([[a, y0 + ((y1 - y0) * i) / 5], [b, y0 + ((y1 - y0) * i) / 5], [b, y0 + ((y1 - y0) * (i + 0.84)) / 5], [a, y0 + ((y1 - y0) * (i + 0.84)) / 5]], 0, z + 0.05, c, 0.022); continue; }
        block([[a + 0.006, y0], [b - 0.006, y0], [b - 0.006, y1], [a + 0.006, y1]], 0, z, c, 0.02, (r() - 0.5) * 0.02);
      }
    }
  };
  const slash = (a: V2, b: V2, w: number, n: number) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * w, ny = ((b[0] - a[0]) / l) * w; for (let i = 0; i < n; i++) { const t0 = i / n + 0.008, t1 = (i + 1) / n - 0.008, f = 0.6 + 0.4 * Math.sin(((i + 0.5) / n) * Math.PI), p = lerp(a, b, t0), q = lerp(a, b, t1), m = lerp(p, q, 0.5); if (m[1] + w > lid(m[0]) || m[0] > S - 0.2) continue; block([p, q, [q[0] + nx * f, q[1] + ny * f], [p[0] + nx * f, p[1] + ny * f]], 0, 0.13 + (i % 3) * 0.05, wash(pick(m[0], m[1], i)), 0.035, 0.03); } };
  const slab = (x: number, y: number, w: number, h: number, lean: number, z: number, i: number) => { const c: Cell = [[x, y], [x + w, y + lean * 0.4], [x + w * 0.94, y + h + lean], [x + lean * 0.5, y + h]], m = P(c, 0.5, 0.5); if (m[1] + h / 2 > lid(m[0])) return; const col = mix(dim(wash(pick(m[0], m[1], i)), 0.82), warm ? rgb("#8b7f95") : COLD[2], 0.38); block(c, 0, z, col, 0.06, 0.05); const R = Math.min(w, h) * 0.32, dark = dim(col, 0.55); if (i % 3 === 0) k.tube("tile", Array.from({ length: 14 }, (_, q) => on(m[0] + Math.cos((q * Math.PI) / 7) * R, m[1] + Math.sin((q * Math.PI) / 7) * R * 1.2, z + 0.03)), 0.04, 5, dark, true); else if (i % 3 === 1) for (let q = 0; q < 4; q++) line([P(c, 0.2, 0.2 + q * 0.18), P(c, 0.5, 0.3 + q * 0.18), P(c, 0.8, 0.2 + q * 0.18)], z + 0.03, 0.035, dark); else line([P(c, 0.15, 0.12), P(c, 0.5, 0.52), P(c, 0.85, 0.88)], z + 0.03, 0.05, dark); };
  if (fine) {
    const cells: Cell[] = []; for (const [y0, y1] of [[0.1, 3.4], [3.4, 7.2], [7.2, tall]]) cells.push([[0.02, y0], [border(y0) + 0.02, y0], [border(y1) + 0.02, y1], [0.02, y1]]);
    field(); for (const c of cells) split(c, 1);
    slash([S * 0.33, 7.3], [S * 0.62, 5.5], 0.5, 5); slash([S * 0.7, 6.0], [S * 0.99, 7.6], 0.44, 6);
    for (const [a, b, t] of [[[0.36, 6.4], [0.97, 3.0], 0.04], [[0.36, 6.15], [0.97, 2.75], 0.03], [[0.4, 0.7], [0.84, 7.2], 0.045], [[0.6, 0.6], [0.98, 5.2], 0.035], [[0.02, 6.9], [0.4, 4.6], 0.045]] as [V2, V2, number][]) line(Array.from({ length: 13 }, (_, i) => lerp([a[0] * S, a[1]], [b[0] * S, b[1]], i / 12)), 0.12, t, warm ? rgb("#5a6076") : COLD[5]);
    ([[0.46, 4.9, 1.5, 1.15, 0.3], [0.74, 1.7, 1.15, 1.5, -0.2], [0.82, 6.4, 1.3, 1.1, 0.25], [0.88, 3.7, 0.8, 1.7, 0.1]] as number[][]).forEach(([u, y, w, h, q], i) => slab(u * S, y, w, h, q, 0.12 + (i % 3) * 0.06, i));
  } else for (let i = 0; i < 10; i++) for (let j = 0; j < 9; j++) { const c: Cell = [[(S * i) / 10, 0.1 + (j * tall) / 9], [(S * (i + 1)) / 10, 0.1 + (j * tall) / 9], [(S * (i + 1)) / 10, 0.1 + ((j + 1) * tall) / 9], [(S * i) / 10, 0.1 + ((j + 1) * tall) / 9]], m = P(c, 0.5, 0.5); if (c[0][1] < lid(m[0])) block(c, 0, 0.1, wash(pick(m[0], m[1], j)), 0.03); }

  const n = fine ? 40 : 10, wall = warm ? rgb("#4c4a58") : rgb("#39434d");
  for (let i = 0; i < n; i++) { const a = (S * i) / n, b = (S * (i + 1)) / n, t1 = top(i / n), t2 = top((i + 1) / n); face([on(a, 0, -0.005), on(b, 0, -0.005), on(b, t2, -0.005), on(a, t1, -0.005)], wall); face([on(b, 0, -0.34), on(a, 0, -0.34), on(a, t1, -0.34), on(b, t2, -0.34)], edge); face([on(a, t1, 0.2), on(b, t2, 0.2), on(b, t2, -0.34), on(a, t1, -0.34)], edge); face([on(a, t1 - 0.13, 0.2), on(b, t2 - 0.13, 0.2), on(b, t2, 0.2), on(a, t1, 0.2)], edge); }
  for (let i = 0; i < path.length - 1; i += 4) { const a = path[i], b = path[Math.min(path.length - 1, i + 4)]; k.block([a[0], 0, a[1]], [b[0], 0, b[1]], [a[0], 7, a[1]]); }
  if (!fine) return;
  const bow = (d0: number, y0: number, R: number, a0: number, a1: number, c: Rgb, t: number, beads = false) => { const pts: V2[] = []; for (let i = 0; i <= 30; i++) { const a = a0 + ((a1 - a0) * i) / 30, d = d0 + Math.cos(a) * R, h = y0 + Math.sin(a) * R; if (d > 0.1 && d < S - 0.1 && h > 0.3 && h < lid(d) - 0.12) pts.push([d, h]); else if (pts.length > 2) break; else pts.length = 0; } if (pts.length < 3) return; k.tube("tile", pts.map(([d, y]) => on(d, y, 0.12)), t * 0.72, 6, c); if (beads) for (let i = 1; i < pts.length - 1; i += 2) { const q = at(pts[i][0] + 0.26); k.at(q.p[0], pts[i][1], q.p[1], Math.atan2(q.n[0], q.n[1]), () => k.lathe("tile", 0, 0, 0, [[0.07, 0.1], [0.07, 0.24], [0, 0.27]], 7, dim(c, 0.8)), Math.PI / 2); } };
  const tint = (a: string, b: number) => (warm ? rgb(a) : COLD[b]);
  bow(S * 0.12, 2.4, 6.4, -0.3, 1.5, tint("#565f7a", 5), 0.12, true); bow(S * 1.02, 3.6, 5.9, 1.7, 3.6, tint("#6d7f9a", 1), 0.12); bow(S * 1.02, 3.6, 5.3, 1.7, 3.6, tint("#4c5570", 5), 0.075); bow(S * 0.1, 8.4, 3.6, -1.5, 0.4, tint("#6e5f6c", 2), 0.1); bow(S * 0.62, -1.4, 4.8, 0.7, 2.5, tint("#5f6f8a", 6), 0.09, true);
};
