import { pace } from "../../core/pace";
import { random } from "../../core/tools";
import { bush, broad, clipped, LEAFY, tiered } from "../grove/trees";
import { GROVE, hex, vary, Weave, type N3, type Shape, type Tint } from "../grove/weave";

const { ELM, BOX, LAUREL, FIR, PINE, SCALE, OLIVE } = LEAFY, IVY = [8, 9];
const norm = (x: number, y: number, z: number): N3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const pick = <V>(a: V[], r: () => number) => a[Math.floor(r() * a.length)];
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const globe = (r: () => number, low = -1): N3 => { const y = low + (1 - low) * r(), a = r() * 6.283, l = Math.sqrt(Math.max(0, 1 - y * y)); return [Math.cos(a) * l, y, Math.sin(a) * l]; };

type Skin = { p: N3; n?: N3; ao?: number; dim?: number };
const BROAD = 90, NEEDLE = 95;
const shell = (w: Weave, rows: number, cols: number, tint: Tint, kind: number, leaf: number, at: (d: N3) => Skin) => {
  const id: number[][] = [], r = w.r;
  for (let j = 0; j <= rows; j++) { id.push([]); for (let i = 0; i <= cols; i++) { if (i === cols) { id[j].push(id[j][0]); continue; } const p = (j / rows) * Math.PI, a = ((i + (j % 2) * 0.5) / cols) * 6.2832, d: N3 = [Math.sin(p) * Math.cos(a), Math.cos(p), Math.sin(p) * Math.sin(a)], q = at(d); id[j].push(w.point(...q.p, ...(q.n ?? d), kind, 1 / leaf, vary(tint, r, 0.1).map((v) => v * (q.dim ?? 1)) as Tint, q.ao ?? 0.7, 0, 0, 0.5, ...q.p, 0)); } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) w.faces.push({ rank: 0, i: [id[j][i], id[j][i + 1], id[j + 1][i + 1], id[j][i], id[j + 1][i + 1], id[j + 1][i]] });
};

export type Ficus = { seed: number; mid: number; wide: number; up: number; down: number; girth: number; puffs: number; count: number; size: number; notch: boolean; rough?: number; core?: [number, number]; fine?: number; limbs?: number; tints: string[]; bark: string };
export const ficus = async (o: Ficus): Promise<Shape> => {
  const r = random(o.seed), w = new Weave(random(o.seed + 3)), tints = o.tints.map(hex), fresh = ["#86966c", "#7a8b62"].map(hex), bark = hex(o.bark), n = 2.2;
  const swell = [...Array(18)].map(() => ({ d: globe(r), a: (r() - 0.5) * (o.rough ?? 0.12) }));
  const reach = (d: N3) => { const b = d[1] > 0 ? o.up : o.down; let e = (Math.abs(d[0] / o.wide) ** n + Math.abs(d[1] / b) ** n + Math.abs(d[2] / o.wide) ** n) ** (-1 / n); for (const s of swell) e *= 1 + s.a * smooth(0.75, 1, d[0] * s.d[0] + d[1] * s.d[1] + d[2] * s.d[2]); return e; };
  const floor = (x: number) => (o.notch ? 8.05 * smooth(0.2, 1.4, x) : 0);
  const lift = (p: N3, k = 0): N3 => [p[0], Math.max(p[1], floor(p[0]) + k), p[2]];
  const limbs = o.limbs ?? 7, fine = o.fine ?? 0.8;
  // Smooth grey wood, as these figs have it: a short fluted foot running out into roots, then boughs that peel away from it one after another and stay round to the tips.
  const boughs: { p: N3; d: N3; t: number }[] = [], trunk: number[] = [], top = 1.9, whole = !o.core;
  for (let i = 0; i <= 7; i++) { const f = i / 7, y = f ** 1.3 * top; trunk.push(Math.sin(f * 3) * 0.06, y - 0.15, Math.cos(f * 2) * 0.05, o.girth * (0.98 - 0.12 * f + 0.7 * Math.exp(-y * 3))); }
  if (whole) for (let i = 0, a = r() * 6; i < 7; i++) {
    a += 0.9 + (r() - 0.5) * 0.5; const c = Math.cos(a), v = Math.sin(a), g = o.girth, l = g * (1.9 + r() * 1.1), bow = (r() - 0.5) * 0.5;
    w.tube([c * g * 0.45, 0.95 + r() * 0.3, v * g * 0.45, g * 0.36, c * g * 0.8, 0.42, v * g * 0.8, g * 0.33, c * g * 1.25 - v * bow * 0.3, 0.1, v * g * 1.25 + c * bow * 0.3, g * 0.24, c * l * 0.85 - v * bow * 0.6, -0.04, v * l * 0.85 + c * bow * 0.6, g * 0.16, c * l * 1.15 - v * bow, -0.2, v * l * 1.15 + c * bow, g * 0.07], 7, vary(bark, r, 0.05), 0.01, 0, 0.72, { joint: true });
  }
  for (let i = 0; i < limbs; i++) {
    const lead = i === 0, az = (i / limbs) * 6.283 + (r() - 0.5) * 0.5, out = lead ? 0.12 : 0.5 + r() * 0.34, foot = lead ? 7 : 3 + Math.floor(r() * 4), line: number[] = lead ? trunk.slice() : [], long = 9.4 - trunk[foot * 4 + 1] + r() * 0.8, wob = r() * 6, thick = lead ? trunk[31] : o.girth * (0.5 + r() * 0.16), goal = norm(Math.cos(az) * out, 1, Math.sin(az) * out);
    let p: N3 = [trunk[foot * 4], trunk[foot * 4 + 1], trunk[foot * 4 + 2]], d: N3 = lead ? [0, 1, 0] : norm(goal[0] * 0.35, 1, goal[2] * 0.35), s = 0;
    for (;;) {
      const f = Math.min(1, s / long), t = Math.max(0.02, thick * ((1 - f) ** 0.7 * 0.86 + 0.14 * (1 - f) + 0.02) * (lead ? 1 : 0.65 + 0.35 * smooth(0, thick * 2.2, s)));
      if (!lead || s) line.push(...p, t);
      if (s > 1.6) boughs.push({ p: [...p], d: [...d], t });
      if (f >= 1) break;
      const step = Math.min(long - s, s < thick * 6 && whole ? Math.max(0.16, thick * 0.9) : 0.78), low = o.notch && p[0] > 0.5 && p[1] < 7.2, e = smooth(thick, thick * 7, s) * 0.32 * (step / 0.4), k = step / 0.65;
      d = norm(d[0] + (goal[0] * (low ? 0.2 : 1.1) - d[0]) * e * smooth(3.2, 1.6, s) + (Math.sin(f * 9 + wob) * 0.1 + (low ? -0.16 : 0)) * k, d[1] + 0.03 * k, d[2] + (goal[2] * 1.1 - d[2]) * e * smooth(3.2, 1.6, s) + Math.cos(f * 8 + wob) * 0.1 * k);
      s = Math.min(long, s + step); p = [p[0] + d[0] * step, p[1] + d[1] * step, p[2] + d[2] * step];
    }
    w.tube(line, o.core ? (lead ? 7 : 5) : lead ? 16 : 10, lead ? bark : vary(bark, r, 0.06), lead ? 0 : o.core ? 0.06 : 0.004, 0, lead ? 1 : 0.88, { flare: lead ? 0.9 : 0, joint: whole });
  }
  for (let i = 0; i < (o.core ? 8 : 46); i++) {
    const b = pick(boughs, r), az = Math.atan2(b.p[2], b.p[0]) + (r() - 0.5) * 1.8, l = 1.6 + r() * 3.2, d = norm(Math.cos(az), 0.55 + r() * 0.5, Math.sin(az)), e: N3 = [b.p[0] + d[0] * l, b.p[1] + d[1] * l, b.p[2] + d[2] * l];
    const off = norm(e[0], e[1] - o.mid, e[2]), far = Math.hypot(e[0], e[1] - o.mid, e[2]);
    if ((o.notch && e[0] > 0.9 && b.p[1] < 7.2) || far > reach(off) * 0.84) continue;
    w.tube([...b.p, b.t * 0.6, b.p[0] + b.d[0] * 0.25 + d[0] * 0.1, b.p[1] + b.d[1] * 0.25 + d[1] * 0.1, b.p[2] + b.d[2] * 0.25 + d[2] * 0.1, b.t * 0.55, (b.p[0] + e[0]) / 2 + (r() - 0.5) * 0.3, (b.p[1] + e[1]) / 2 - 0.15, (b.p[2] + e[2]) / 2 + (r() - 0.5) * 0.3, b.t * 0.42, ...e, 0.03], 5, vary(bark, r, 0.08), 0.03 + r() * 0.08, 0, 0.7);
  }
  w.knit();
  for (let i = 0; i < w.count; i++) {
    const p: N3 = [w.p[i * 3], w.p[i * 3 + 1] - o.mid, w.p[i * 3 + 2]], l = Math.hypot(...p) || 1, deep = smooth(1.22, 0.9, l / reach([p[0] / l, p[1] / l, p[2] / l]));
    w.k[i * 4] *= 1 - 0.8 * deep; for (let q = 0; q < 3; q++) w.c[i * 3 + q] *= 1 - 0.6 * deep;
  }
  const puffs = [...Array(o.puffs)].map((_, i) => {
    const y = 1 - (2 * (i + 0.5)) / o.puffs, a = i * 2.39996 + (r() - 0.5) * 0.35, l = Math.sqrt(1 - y * y), d = norm(Math.cos(a) * l + (r() - 0.5) * 0.1, y + (r() - 0.5) * 0.1, Math.sin(a) * l + (r() - 0.5) * 0.1), wide = 0.5 + r() * 0.42, e = reach(d) - wide * (o.core ? 0.55 + r() * 0.4 : 0.42 + r() * 0.5);
    const p: N3 = [d[0] * e, o.mid + d[1] * e, d[2] * e], q = lift(p, 0.35), raised = q[1] > p[1] + 0.05;
    return { p: q, d: raised ? norm(d[0], -0.8, d[2]) : d, wide, tint: vary([1, 1, 1], r, 0.26), skip: r() < 0.035 || (!o.core && y < -0.8 && !raised), y: d[1] };
  }).filter((p) => !p.skip);
  const mean = tints.reduce<Tint>((m, t) => [m[0] + t[0] / tints.length, m[1] + t[1] / tints.length, m[2] + t[2] / tints.length], [0, 0, 0]);
  shell(w, ...(o.core ?? [26, 44]), mean, BROAD, 0.38, (d) => {
    const base = reach(d) * (o.core ? 0.86 : 0.85 - 0.42 * smooth(0.5, 0.86, -d[1])); let e = base, n: N3 = d;
    for (const q of puffs) {
      const c: N3 = [q.p[0], q.p[1] - o.mid, q.p[2]], along = c[0] * d[0] + c[1] * d[1] + c[2] * d[2], gap = q.wide ** 2 * 0.86 - (c[0] ** 2 + c[1] ** 2 + c[2] ** 2 - along ** 2);
      if (along < 0 || gap < 0) continue;
      const l = along + Math.sqrt(gap); if (l > e) { e = l; n = norm(d[0] * l - c[0], d[1] * l - c[1], d[2] * l - c[2]); }
    }
    const p = lift([d[0] * e, o.mid + d[1] * e, d[2] * e], 0.2), under = p[1] > o.mid + d[1] * e + 0.02 ? 1 : smooth(-0.2, -0.6, d[1]);
    return { p, n: norm((n[0] * 0.75 + d[0] * 0.5) * (1 - 0.8 * under), (n[1] * 0.75 + d[1] * 0.5) * (1 - under) - 1.2 * under, (n[2] * 0.75 + d[2] * 0.5) * (1 - 0.8 * under)), ao: (0.32 + 0.58 * smooth(0, 0.13, e / base - 1)) * (0.5 + 0.5 * smooth(-0.75, 0.25, d[1])) * (1 - 0.2 * under), dim: 1 + 0.5 * under };
  });
  const area = puffs.map((p) => p.wide ** 1.7), sum = area.reduce((a, b) => a + b, 0);
  for (const [i, q] of puffs.entries()) {
    if (pace.due()) await pace.rest();
    const m = Math.round((o.count * area[i] * (o.core || q.y > -0.35 ? 1 : 1.5)) / sum);
    for (let k = 0; k < m; k++) {
      let v = globe(r); const s = v[0] * q.d[0] + v[1] * q.d[1] + v[2] * q.d[2]; if (s < -0.15) v = [-v[0], -v[1], -v[2]];
      const face = Math.abs(s), deep = r() < 0.2 ? 0.45 + r() * 0.4 : 0.9 + r() * 0.16, sprig = !o.core && q.y > -0.1 && face > 0.75 && r() < 0.05, l = q.wide * deep * (sprig ? 1.22 : 1), at: N3 = [q.p[0] + v[0] * l, q.p[1] + v[1] * l, q.p[2] + v[2] * l];
      if (at[1] < floor(at[0]) - 0.2) continue;
      const out = norm(v[0] * 0.62 + q.d[0] * 0.7, v[1] * 0.62 + q.d[1] * 0.7, v[2] * 0.62 + q.d[2] * 0.7), tone = pick(sprig ? fresh : tints, r), t = vary([tone[0] * q.tint[0], tone[1] * q.tint[1], tone[2] * q.tint[2]], r, 0.13);
      const ao = Math.max(0.3 + 0.2 * smooth(-0.2, -0.6, q.y), (0.24 + 0.76 * smooth(0.12, 0.92, face * deep)) * (0.5 + 0.5 * smooth(-0.75, 0.25, q.y)));
      w.spray({ at, dir: norm(out[0] * 0.75 + (r() - 0.5) * 1.5, out[1] * 0.6 + 0.4 + (r() - 0.5) * 1.3, out[2] * 0.75 + (r() - 0.5) * 1.5), out, size: o.size * (0.7 + r() * 0.55), cell: r() < fine ? pick(BOX, r) : pick(LAUREL, r), tint: t, rank: r(), ao, flex: 0.1 + (sprig ? 0.2 : 0), shine: 0.55, soft: 0.7, mid: true });
    }
  }
  if (pace.due()) await pace.rest();
  return w.build();
};

const frond = (w: Weave, r: () => number, o: { at: N3; dir: N3; long: number; wide: number; vee: number; sag: number; cell: number; tint: Tint; rank: number; ao: number; out: N3 }) => {
  const m = 6, step = o.long / m, phase = r(); let p: N3 = [...o.at], d = norm(...o.dir), last: number[] = [];
  const yaw = Math.atan2(o.dir[2], o.dir[0]), side: N3 = [-Math.sin(yaw), 0, Math.cos(yaw)], twist = (r() - 0.5) * 0.7;
  for (let i = 0; i <= m; i++) {
    const f = i / m, up = norm(side[1] * d[2] - side[2] * d[1], side[2] * d[0] - side[0] * d[2], side[0] * d[1] - side[1] * d[0]), c = Math.cos(twist * f), s = Math.sin(twist * f), a: N3 = [side[0] * c + up[0] * s, side[1] * c + up[1] * s, side[2] * c + up[2] * s], b: N3 = [up[0] * c - side[0] * s, up[1] * c - side[1] * s, up[2] * c - side[2] * s], row: number[] = [];
    for (const k of [-1, 0, 1]) {
      const l = (o.wide / 2) * Math.abs(k), h = l * Math.sin(o.vee), q: N3 = [p[0] + a[0] * k * l * Math.cos(o.vee) + b[0] * h, p[1] + a[1] * k * l * Math.cos(o.vee) + b[1] * h, p[2] + a[2] * k * l * Math.cos(o.vee) + b[2] * h], nn = norm(b[0] - a[0] * k * 0.45 + o.out[0] * 0.5, b[1] - a[1] * k * 0.45 + o.out[1] * 0.5, b[2] - a[2] * k * 0.45 + o.out[2] * 0.5);
      row.push(w.point(...q, ...nn, -1 + 0.25 * o.cell + 0.125 + k * 0.1235, 0.004 + f * 0.992, o.tint, o.ao * (0.62 + 0.38 * f), 0.15 + 0.85 * f * f, phase, 0.42, ...o.at, o.rank));
    }
    if (i) for (const k of [0, 1]) w.faces.push({ rank: o.rank, i: [last[k], last[k + 1], row[k + 1], last[k], row[k + 1], row[k]] });
    last = row;
    d = norm(d[0], d[1] - (o.sag / m) * (0.5 + f * 1.1) * (0.35 + Math.hypot(d[0], d[2])), d[2]); p = [p[0] + d[0] * step, p[1] + d[1] * step, p[2] + d[2] * step];
  }
};
const stalk = (w: Weave, line: number[], cell: number, tint: Tint, per: number) => {
  const sides = 12, n = line.length / 4;
  for (let j = 1; j < n; j++) {
    const a = (j - 1) * 4, b = j * 4, rows = [a, b].map((q, e) => [...Array(sides + 1)].map((_, s) => { const t = (s / sides) * 6.2832, c = Math.cos(t), v = Math.sin(t), h = (((j - 1) % per) + e) / per; return w.point(line[q] + c * line[q + 3], line[q + 1], line[q + 2] + v * line[q + 3], c, 0.12, v, -0.5 + cell * 0.25 + 0.003 + (s / sides) * 0.244, 0.003 + h * 0.494, tint, 0.9, 0, 0, 0.1, line[q], line[q + 1], line[q + 2], 0); }));
    for (let s = 0; s < sides; s++) w.faces.push({ rank: 0, i: [rows[0][s], rows[1][s + 1], rows[0][s + 1], rows[0][s], rows[1][s], rows[1][s + 1]] });
  }
};
export type Palm = { seed: number; high: number; lean: number; foot: number; neck: number; head: number; bark: number; barkTint: string; per: number; stems?: number; fronds: number; long: number; wide: number; cell: number; up: [number, number]; sag: number; vee: number; tints: string[]; dead: number; fruit?: boolean };
export const palm = (o: Palm): Shape => {
  const r = random(o.seed), w = new Weave(random(o.seed + 3)), tints = o.tints.map(hex), bark = hex(o.barkTint), brown = ["#a88d62", "#94784f", "#b89c6e"].map(hex), stems = o.stems ?? 1;
  for (let s = 0; s < stems; s++) {
    const way = stems > 1 ? (s / stems) * 6.283 + r() : 0, high = o.high * (stems > 1 ? 0.7 + 0.3 * r() : 1), m = Math.max(4, Math.ceil(high / 0.42)), line: number[] = [];
    for (let i = 0; i <= m; i++) { const f = i / m, y = f * high, l = o.lean * f ** 1.5 + (stems > 1 ? 0.18 : 0); line.push(Math.cos(way) * l + Math.sin(f * 5 + way) * 0.04, y - 0.12, Math.sin(way) * l, (o.foot + (o.neck - o.foot) * f) * (1 + 0.45 * Math.exp(-y * 3)) + (o.head - o.neck) * smooth(high - 0.85, high - 0.2, y)); }
    stalk(w, line, o.bark, bark, o.per);
    const top: N3 = [line[m * 4], line[m * 4 + 1], line[m * 4 + 2]], tilt = o.lean ? 0.1 : 0;
    if (o.head > o.neck) for (let i = 0; i < 46; i++) { const a = i * 2.4, y = top[1] - 0.75 + (i / 46) * 0.8, c = Math.cos(a), v = Math.sin(a), rad = o.head * 0.92, l = 0.2 + r() * 0.2; w.tube([top[0] + c * rad * 0.8, y, top[2] + v * rad * 0.8, 0.055, top[0] + c * (rad + l * 0.55), y + l * 0.8, top[2] + v * (rad + l * 0.55), 0.03], 4, vary(brown[i % 3], r, 0.2), 0.12 + r() * 0.3, 0, 0.6); }
    const total = o.fronds + o.dead, start = Math.ceil(total * 0.42);
    for (let i = 0; i < total; i++) {
      const old = i >= o.fronds, f = old ? 1 : i / o.fronds, e = old ? -0.75 - r() * 0.55 : o.up[0] + (o.up[1] - o.up[0]) * f ** 0.85 + (r() - 0.5) * 0.22, a = i * 2.39996 + (r() - 0.5) * 0.4 + s, c = Math.cos(e), dir: N3 = [Math.cos(a) * c + tilt, Math.sin(e), Math.sin(a) * c], q = Math.min(1, o.head * 0.7);
      const slot = (i * 7) % total, rank = slot < start ? 0.002 + (slot / start) * 0.02 : 0.03 + 0.4 * ((slot - start) / (total - start));
      frond(w, r, { at: [top[0] + Math.cos(a) * q * c, top[1] + 0.05 + Math.sin(e) * 0.3, top[2] + Math.sin(a) * q * c], dir, long: o.long * (0.82 + r() * 0.25) * (old ? 0.72 : 0.72 + 0.28 * smooth(0, 0.3, f)), wide: o.wide * (old ? 0.6 : 0.9 + r() * 0.2), vee: old ? 0.9 : o.vee * (0.7 + r() * 0.6), sag: o.sag * (0.75 + r() * 0.5) * (old ? 0.5 : 1), cell: o.cell, tint: vary(pick(old ? brown : tints, r), r, 0.16), rank, ao: old ? 0.45 : 0.62 + 0.38 * smooth(-0.5, 0.6, e), out: norm(Math.cos(a), 0.9, Math.sin(a)) });
    }
    if (o.fruit) for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + r(), gold = hex("#6e5636"), l = 0.75 + r() * 0.3, e: N3 = [top[0] + Math.cos(a) * l, top[1] + 0.1 - r() * 0.2, top[2] + Math.sin(a) * l];
      w.tube([...top, 0.035, (top[0] + e[0]) / 2, top[1] + 0.45, (top[2] + e[2]) / 2, 0.03, ...e, 0.02], 4, gold, 0.1, 0, 0.8);
      for (let q = 0; q < 26; q++) w.spray({ at: [e[0] + (r() - 0.5) * 0.35, e[1] - r() * 0.55, e[2] + (r() - 0.5) * 0.35], dir: norm((r() - 0.5) * 0.6, -1, (r() - 0.5) * 0.6), out: norm(Math.cos(a), 0.4, Math.sin(a)), size: 0.2 + r() * 0.12, cell: GROVE + 12, quarter: 3, tint: vary(gold, r, 0.25), rank: r() * 0.5, ao: 0.8, flex: 0.2, shine: 0.2, soft: 0.6 });
    }
  }
  return w.build();
};
export const fans = (o: { seed: number; high: number; foot: number; neck: number; count: number; size: number; tints: string[]; skirt: number }): Shape => {
  const r = random(o.seed), w = new Weave(random(o.seed + 3)), tints = o.tints.map(hex), brown = ["#a08a62", "#8b7450"].map(hex), m = Math.ceil(o.high / 0.45), line: number[] = [];
  for (let i = 0; i <= m; i++) { const f = i / m; line.push(Math.sin(f * 4) * 0.09, f * o.high - 0.1, Math.cos(f * 3) * 0.08, o.foot + (o.neck - o.foot) * f + 0.1 * Math.exp(-f * o.high * 2)); }
  stalk(w, line, 1, hex("#8d7c68"), 8);
  const top: N3 = [line[m * 4], line[m * 4 + 1], line[m * 4 + 2]];
  for (let i = 0; i < o.count + o.skirt; i++) {
    const old = i >= o.count, f = i / o.count, e = old ? -1.1 - r() * 0.3 : 1.35 - 1.9 * f + (r() - 0.5) * 0.2, a = i * 2.4 + r() * 0.3, d: N3 = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], l = o.size * (old ? 0.35 : 0.75 + r() * 0.35), h = old ? r() * 1.1 : 0, c: N3 = [top[0] + d[0] * l, top[1] - h + d[1] * l, top[2] + d[2] * l], size = o.size * (0.95 + r() * 0.3), tint = vary(pick(old ? brown : tints, r), r, 0.16), rank = 0.003 + r() * 0.2;
    w.tube([top[0], top[1] - h, top[2], 0.014, ...c, 0.009], 3, tint, rank + 0.05, 0.2, 0.7);
    const s: N3 = [-Math.sin(a), 0, Math.cos(a)], u = norm(s[1] * d[2] - s[2] * d[1], s[2] * d[0] - s[0] * d[2], s[0] * d[1] - s[1] * d[0]), id: number[] = [], phase = r();
    for (let q = 0; q < 6; q++) { const x = (q % 3) - 1, b = (q / 3) | 0, back = (b - 0.42) * size, side = x * size * 0.5, k = Math.abs(x) * 0.16 * size - b * 0.24 * size; id.push(w.point(c[0] + d[0] * back + s[0] * side + u[0] * k, c[1] + d[1] * back + s[1] * side + u[1] * k, c[2] + d[2] * back + s[2] * side + u[2] * k, ...norm(u[0] + d[0] * 0.5 - s[0] * x * 0.35, u[1] + 0.3, u[2] + d[2] * 0.5 - s[2] * x * 0.35), -0.248 + x * 0.246, 0.506 + b * 0.49, tint, old ? 0.5 : 0.7 + 0.3 * smooth(-0.6, 0.6, e), 0.35 + 0.5 * b, phase, 0.4, ...c, rank)); }
    for (const x of [0, 1]) w.faces.push({ rank, i: [id[x], id[x + 1], id[x + 4], id[x], id[x + 4], id[x + 3]] });
  }
  return w.build();
};

export type Cloud = { seed: number; high: number; wide: number; pads: number; pad: [number, number]; flat: number; girth: number; cells: number[]; tints: string[]; size: number; count: number; bark: string; bare: number; stems: number };
export const cloud = (o: Cloud): Shape => {
  const r = random(o.seed), w = new Weave(random(o.seed + 3)), tints = o.tints.map(hex), bark = hex(o.bark), pads: { p: N3; wide: number }[] = [];
  for (let s = 0; s < o.stems; s++) {
    const turn = (s / o.stems) * 6.283 + r(), line: number[] = [], m = 12, high = o.high * (s ? 0.62 + r() * 0.3 : 0.92), tilt = o.stems > 1 ? 0.35 : 0.14;
    for (let i = 0; i <= m; i++) { const f = i / m; line.push(Math.cos(turn) * (tilt * o.wide * f + 0.1) + Math.sin(f * 6 + s) * 0.13, f * high - 0.1, Math.sin(turn) * (tilt * o.wide * f + 0.1) + Math.cos(f * 5 + s) * 0.13, (o.girth / Math.sqrt(o.stems)) * (1 - 0.65 * f) * (1 + 0.5 * Math.exp(-f * 9))); }
    w.tube(line, 9, bark, 0, 0, 0.85, { flare: 0.8, joint: true });
    const mine = Math.round(o.pads / o.stems);
    for (let k = 0; k < mine; k++) {
      const f = k === mine - 1 ? 1 : o.bare + (0.95 - o.bare) * (k / mine), j = Math.round(f * m) * 4, a = k * 2.4 + turn + r() * 0.5, l = k === mine - 1 ? 0 : o.wide * (0.5 + r() * 0.5) * (1.15 - f * 0.6), from: N3 = [line[j], line[j + 1], line[j + 2]], e: N3 = [from[0] + Math.cos(a) * l, Math.min(o.high, from[1] + l * 0.22 + 0.08), from[2] + Math.sin(a) * l];
      if (l) w.tube([...from, line[j + 3] * 0.55, from[0] + Math.cos(a) * line[j + 3] * 1.1, from[1] + line[j + 3] * 1.7, from[2] + Math.sin(a) * line[j + 3] * 1.1, line[j + 3] * 0.55, (from[0] + e[0]) / 2, (from[1] + e[1]) / 2 - 0.08, (from[2] + e[2]) / 2, line[j + 3] * 0.42, ...e, 0.02], 6, bark, 0.02, 0, 0.75, { joint: true });
      pads.push({ p: e, wide: o.pad[0] + (o.pad[1] - o.pad[0]) * r() * (1.2 - f * 0.4) });
    }
  }
  for (const q of pads) shell(w, 7, 11, tints[0], NEEDLE, 0.32, (d) => { const l = q.wide * (0.8 + r() * 0.14); return { p: [q.p[0] + d[0] * l, q.p[1] + d[1] * l * o.flat * (d[1] < 0 ? 0.4 : 1), q.p[2] + d[2] * l], ao: 0.25 + 0.45 * smooth(-0.3, 0.5, d[1]) }; });
  const sum = pads.reduce((a, q) => a + q.wide ** 2, 0);
  for (const q of pads) {
    const tone = vary([1, 1, 1], r, 0.12), lobes = [...Array(7)].map(() => ({ d: globe(r, -0.2), a: r() * 0.26 }));
    for (let k = Math.round((o.count * q.wide ** 2) / sum); k > 0; k--) {
      const d = globe(r, -0.55), l = 0.84 + r() * 0.18 + lobes.reduce((a, b) => a + b.a * smooth(0.7, 1, d[0] * b.d[0] + d[1] * b.d[1] + d[2] * b.d[2]), 0), y = d[1] * (d[1] < 0 ? 0.4 : 1) * o.flat, t = pick(tints, r);
      w.spray({ at: [q.p[0] + d[0] * q.wide * l, q.p[1] + y * q.wide * l, q.p[2] + d[2] * q.wide * l], dir: norm(d[0] * 0.8 + (r() - 0.5) * 0.9, 0.55 + d[1] * 0.4 + (r() - 0.5) * 0.7, d[2] * 0.8 + (r() - 0.5) * 0.9), out: norm(d[0], d[1] / o.flat + 0.15, d[2]), size: o.size * (0.7 + r() * 0.6), cell: pick(o.cells, r), tint: vary([t[0] * tone[0], t[1] * tone[1], t[2] * tone[2]], r, 0.16), rank: r(), ao: (0.3 + 0.7 * smooth(-0.4, 0.35, d[1])) * (0.55 + 0.45 * smooth(0.86, 1.02, l)), flex: 0.1, shine: 0.35, soft: 0.65, mid: true });
    }
  }
  return w.build();
};
export type Conifer = { seed: number; high: number; wide: number; girth: number; bare: number; count: number; size: number; shape: number; droop: number; tints: string[]; bark: string };
export const conifer = (o: Conifer): Shape => {
  const r = random(o.seed), w = new Weave(random(o.seed + 3)), tints = o.tints.map(hex), bark = hex(o.bark), line: number[] = [], turn = r() * 6;
  const at = (f: number): N3 => [Math.sin(f * 3 + turn) * 0.2 * f, f * o.high - 0.1, Math.cos(f * 2.5 + turn) * 0.2 * f], reach = (f: number) => { const h = (f - o.bare) / (1 - o.bare); return o.wide * Math.max(0.02, 1 - h) ** o.shape * (0.55 + 0.45 * smooth(0, 0.16, h)); };
  for (let i = 0; i <= 12; i++) { const f = i / 12; line.push(...at(f), Math.max(0.015, o.girth * (1 - f) ** 0.85 * (1 + 0.6 * Math.exp(-f * o.high * 1.5)))); }
  w.tube(line, 10, bark, 0, 0, 0.8, { flare: 0.8 });
  const side = [...Array(8)].map(() => 0.74 + r() * 0.42), sector = (a: number) => side[Math.floor((((a % 6.2832) + 6.2832) % 6.2832) / 0.7855) % 8], bumps = [...Array(30)].map(() => r() * 0.6 + 0.6);
  const rows = Math.round(o.high * 0.9) + 5;
  shell(w, rows, 13, tints[1], NEEDLE, 0.85, (d) => { const t = Math.acos(Math.max(-1, Math.min(1, d[1]))) / Math.PI, j = Math.round(t * rows), f = o.bare + (0.97 - o.bare) * (1 - t), p = at(f), k = Math.hypot(d[0], d[2]) || 1, a = Math.atan2(d[2], d[0]), b = bumps[(Math.abs(Math.round(a * 2.07)) * 7 + j * 11) % 30], l = j === 0 ? 0 : reach(f) * sector(a) * b * (j % 2 ? 0.8 + 0.16 * r() : 0.42) * (j === rows ? 0 : 1); return { p: [p[0] + (d[0] / k) * l, p[1] - l * (j % 2 ? 0.3 : 0.05), p[2] + (d[2] / k) * l], n: norm(d[0], j % 2 ? 0.75 : 0.2, d[2]), ao: j % 2 ? 0.8 : 0.3 }; });
  let az = 0;
  for (let i = 0; i < o.count; i++) {
    az += 2.39996 + (r() - 0.5) * 0.6; const f = o.bare + (0.99 - o.bare) * ((i + r()) / o.count) ** 0.86, h = (f - o.bare) / (1 - o.bare), l = reach(f) * sector(az) * (0.68 + r() * 0.42) + 0.15, p = at(f), rise = 0.55 * h - o.droop * (1 - h) * 0.6, c = Math.cos(az), v = Math.sin(az), tone = vary(pick(tints, r), r, 0.13), n = Math.max(4, Math.round(4 + l * 1.7));
    if (l > 1) w.tube([...p, 0.02 + l * 0.012, p[0] + c * l * 0.8, p[1] + rise * l * 0.8, p[2] + v * l * 0.8, 0.006], 3, bark, 0.12 + r() * 0.4, 0.1, 0.4);
    for (let k = 0; k < n; k++) {
      const g = 0.36 + 0.64 * ((k + r()) / n), lat = (r() - 0.5) * l * 0.42 * g, y = p[1] + rise * l * g - o.droop * 0.5 * l * g * g * (1 - h * 0.7) + (r() - 0.5) * 0.14;
      w.spray({ at: [p[0] + c * l * g - v * lat, y, p[2] + v * l * g + c * lat], dir: norm(c * 0.9 - v * (lat * 0.9 + (r() - 0.5) * 0.7), rise * 0.7 + (r() - 0.62) * 0.5, v * 0.9 + c * (lat * 0.9 + (r() - 0.5) * 0.7)), out: norm(c * 0.62, 0.85, v * 0.62), size: o.size * (0.62 + 0.5 * r()) * (0.6 + 0.4 * (1 - h)), cell: r() < 0.45 ? pick(FIR, r) : pick(PINE, r), tint: vary(tone, r, 0.12), rank: r(), ao: 0.22 + 0.78 * smooth(0.4, 0.95, g), flex: 0.12 + 0.35 * g, shine: 0.3, lie: r() < 0.7, soft: 0.6, bend: 0.25 });
    }
  }
  return w.build();
};
export const vine = (seed: number, wide: number, high: number, count: number, tints: string[]): Shape => {
  const r = random(seed), w = new Weave(random(seed + 3)), tone = tints.map(hex);
  const top = (x: number) => high * (0.86 + 0.08 * Math.sin(x * 3.1 + seed) + 0.05 * Math.sin(x * 7.7));
  for (let i = 0; i < 6; i++) { const a = (i / 6 - 0.5) * wide, b = ((i + 1) / 6 - 0.5) * wide; const id = [[a, 0], [b, 0], [b, top(b) - 0.12], [a, top(a) - 0.12]].map(([x, y]) => w.point(x, y, 0.04, 0, 0.25, 0.97, BROAD, 1.7, tone[0], 0.42, 0, 0, 0.5, x, y, 0.04, 0)); w.faces.push({ rank: 0, i: [id[0], id[1], id[2], id[0], id[2], id[3]] }); }
  for (let i = 0; i < count; i++) {
    const x = (r() - 0.5) * wide, y = r() ** 0.9 * (top(x) + (r() < 0.06 ? 0.3 : 0)), bulge = 0.05 + 0.13 * (0.5 + 0.5 * Math.sin(x * 2.3 + seed) * Math.sin(y * 2.9 + x)) * (0.4 + r() * 0.8);
    w.spray({ at: [x, y, bulge], dir: norm((r() - 0.5) * 1.3, -0.7 - r() * 0.4, 0.35 + r() * 0.3), out: norm((r() - 0.5) * 0.5, 0.45, 1), size: 0.3 * (0.65 + r() * 0.6), cell: r() < 0.7 ? pick(IVY, r) : pick(LAUREL, r), tint: vary(pick(tone, r), r, 0.2), rank: r(), ao: 0.3 + 0.7 * smooth(0.06, 0.2, bulge), flex: 0.05, shine: 0.5, soft: 0.65, lie: r() < 0.6, mid: true });
  }
  return w.build();
};

export const climber = (seed: number, wide: number, high: number, count: number, tints: string[]): Shape => {
  const r = random(seed), w = new Weave(random(seed + 3)), tone = tints.map(hex), bark = hex("#6f6255"), lines: N3[][] = [];
  for (let s = 0; s < 7; s++) {
    let x = (s / 6 - 0.5) * wide * 0.7 + (r() - 0.5) * 0.2; const pts: N3[] = [], tube: number[] = [], top = high * (0.8 + 0.2 * r()), wob = r() * 6;
    for (let i = 0; i <= 14; i++) { const f = i / 14; x += Math.sin(f * 8 + wob) * 0.09; x = Math.max(-wide / 2, Math.min(wide / 2, x)); pts.push([x, f * top - 0.05, 0.1 + 0.05 * Math.sin(f * 14 + wob)]); tube.push(...pts[i], 0.024 * (1 - 0.65 * f)); }
    w.tube(tube, 5, bark, 0.01, 0, 0.7); lines.push(pts);
  }
  for (let i = 0; i < count; i++) {
    const line = pick(lines, r), f = r() ** 0.72 * 14, j = Math.min(13, Math.floor(f)), t = f - j, a = line[j], b = line[j + 1], full = 0.55 + 0.45 * Math.sin(a[0] * 3.3 + a[1] * 2.1 + seed), side = (r() - 0.5) * 0.85 * (0.4 + full), x = a[0] + (b[0] - a[0]) * t + side, y = a[1] + (b[1] - a[1]) * t + (r() - 0.5) * 0.3, z = 0.07 + r() * (0.1 + 0.17 * full);
    if (Math.abs(x) > wide / 2 + 0.06 || y < 0.05) continue;
    w.spray({ at: [x, y, z], dir: norm((r() - 0.5) * 1.6, -0.5 + r() * 0.7, 0.4 + r() * 0.3), out: norm((r() - 0.5) * 0.6, 0.4, 1), size: 0.23 * (0.65 + r() * 0.6), cell: r() < 0.6 ? pick(LAUREL, r) : pick(IVY, r), tint: vary(pick(tone, r), r, 0.22), rank: r(), ao: 0.4 + 0.6 * smooth(0.06, 0.22, z), flex: 0.08, shine: 0.5, soft: 0.65, lie: r() < 0.5, mid: true });
  }
  return w.build();
};

const pole = (): Shape => { const w = new Weave(random(5)); w.tube([0, -0.1, 0, 0.03, 0, 2.7, 0, 0.028], 6, hex("#9a7f5c"), 0, 0, 0.9); w.tube([0, 1.5, 0, 0.012, -0.17, 1.52, -0.05, 0.012], 4, hex("#3a3630"), 0, 0, 0.9); return w.build(); };

export const nursery = async (k: number, rest: () => Promise<void> | undefined) => {
  const name: Record<string, number> = {}, shapes: Shape[] = [], near: number[] = [], add = (n: string, s: Shape, d: number) => { name[n] = shapes.length; shapes.push(s); near.push(d); };
  const n = (v: number) => Math.round(v * k), wax = ["#84946e", "#768762", "#92a07a", "#6b7c59"];
  await rest(); add("ficus", await ficus({ seed: 71, mid: 9.7, wide: 8.2, up: 6.7, down: 6.6, girth: 0.62, puffs: 430, count: n(52000), size: 0.33, notch: true, tints: wax, bark: "#857d72" }), 36);
  await rest(); add("ficusB", await ficus({ seed: 29, mid: 8.0, wide: 6.4, up: 5.4, down: 5.4, girth: 0.46, puffs: 300, count: n(26000), size: 0.33, notch: false, tints: ["#80906b", "#72835f", "#8d9b76"], bark: "#857d72" }), 32);
  const date = { bark: 0, barkTint: "#a99a88", cell: 0, tints: ["#8f9779", "#7f896c", "#9ca182", "#87896c"] };
  await rest(); add("date", palm({ ...date, seed: 3, high: 10.6, lean: 1.7, foot: 0.36, neck: 0.31, head: 0.58, per: 5, fronds: 96, long: 4.7, wide: 1.2, up: [1.45, -0.6], sag: 1.0, vee: 0.5, dead: 9, fruit: true }), 19);
  await rest(); add("queen", palm({ seed: 12, high: 8.6, lean: 0.9, foot: 0.17, neck: 0.12, head: 0.17, bark: 1, barkTint: "#a59b8c", per: 5, fronds: 25, long: 3.5, wide: 1.15, cell: 1, up: [1.4, -0.35], sag: 2.1, vee: 0.28, tints: ["#7f8f62", "#728257", "#8b9a6d"], dead: 3 }), 19);
  await rest(); add("pygmy", palm({ ...date, seed: 21, high: 1.7, lean: 0.35, foot: 0.09, neck: 0.08, head: 0.16, per: 4, stems: 3, fronds: 30, long: 1.65, wide: 0.52, up: [1.35, -0.35], sag: 1.7, vee: 0.35, tints: ["#7f8d66", "#71805b", "#8b9871"], dead: 0 }), 13);
  await rest(); add("fan", fans({ seed: 31, high: 4.6, foot: 0.13, neck: 0.11, count: 30, size: 0.95, tints: ["#74825c", "#677550", "#808d66"], skirt: 9 }), 15);
  await rest(); add("redwood", conifer({ seed: 6, high: 17.5, wide: 3.9, girth: 0.4, bare: 0.06, count: n(430), size: 0.95, shape: 0.6, droop: 0.35, tints: ["#7f8f76", "#728268", "#8c9a7e", "#69785f"], bark: "#55463b" }), 22);
  await rest(); add("cedar", conifer({ seed: 31, high: 9.5, wide: 2.6, girth: 0.17, bare: 0.05, count: n(230), size: 0.66, shape: 0.75, droop: 0.4, tints: ["#8c9d82", "#7c8e75", "#99a78b"], bark: "#5d4d41" }), 14);
  await rest(); add("pine", tiered({ seed: 66, high: 15.5, wide: 4.2, girth: 0.27, bare: 0.2, tiers: n(10), arms: 5, size: 0.56, tints: ["#93a384", "#83947a", "#a0ad8a"], bark: "#66503f", sway: 0.3 }), 20);
  await rest(); add("scrub", broad({ seed: 23, fork: 2.6, high: 10.5, wide: 5.6, girth: 0.34, limbs: 7, polar: [0.2, 1.2], bark: "#7f7466", cells: LAUREL, tints: ["#88945e", "#7a8752", "#949d66"], size: 0.5, sprays: n(9000), wob: 0.3, lumps: 0.55, gaps: 0.15, low: 0.5, shine: 0.42, thin: 5 }), 12);
  await rest(); add("olive", broad({ seed: 35, fork: 1.1, high: 3.6, wide: 2.0, girth: 0.13, limbs: 6, stems: 2, polar: [0.35, 1.0], bark: "#91897b", cells: OLIVE, tints: ["#bcc4ac", "#a7b299", "#c8ccb0"], size: 0.23, sprays: n(3000), wob: 0.5, lumps: 0.9, gaps: 1.5, twist: 2, shine: 0.4 }), 10);
  await rest(); add("bronze", broad({ seed: 47, fork: 1.0, high: 3.3, wide: 1.75, girth: 0.09, limbs: 6, stems: 2, polar: [0.3, 1.0], bark: "#83766a", cells: LAUREL, tints: ["#6e5a50", "#665349", "#7b6458", "#6a6450", "#74604f"], size: 0.33, sprays: n(1900), wob: 0.4, lumps: 0.9, gaps: 1.4, shine: 0.5 }), 11);
  await rest(); add("copper", broad({ seed: 63, fork: 0.95, high: 3.5, wide: 1.0, girth: 0.05, limbs: 6, polar: [0.08, 0.5], bark: "#7d6f62", cells: LAUREL, tints: ["#8a685a", "#7a5a50", "#9a7868", "#8a725e"], size: 0.23, sprays: n(3000), wob: 0.35, lumps: 0.8, gaps: 1.0, shine: 0.5 }), 11);
  await rest(); add("slim", broad({ seed: 72, fork: 0.6, high: 3.3, wide: 0.5, girth: 0.035, limbs: 6, polar: [0.04, 0.3], bark: "#83786a", cells: LAUREL, tints: ["#8fa15c", "#7f9152", "#a0b06e"], size: 0.21, sprays: n(1700), wob: 0.4, lumps: 0.8, gaps: 1.0, shine: 0.45 }), 11);
  await rest(); add("wisp", broad({ seed: 38, fork: 1.45, high: 3.9, wide: 1.45, girth: 0.08, limbs: 6, polar: [0.2, 0.85], bark: "#91897b", cells: OLIVE, tints: ["#c4ccb2", "#b0baa0", "#d0d4b8"], size: 0.23, sprays: n(3600), wob: 0.5, lumps: 0.85, gaps: 1.3, twist: 1.6, shine: 0.4 }), 10);
  await rest(); add("stake", pole(), 14);
  await rest(); add("grove", broad({ seed: 12, fork: 1.9, high: 5.2, wide: 2.9, girth: 0.17, limbs: 6, polar: [0.25, 1.0], bark: "#8a8073", cells: ELM, tints: ["#98a468", "#88955c", "#a5ae72"], size: 0.25, sprays: n(6500), wob: 0.4, lift: 0.07, lumps: 0.65, gaps: 0.7, thin: 2 }), 10);
  await rest(); add("column", clipped({ seed: 4, wide: 0.75, high: 3.0, deep: 0.7, stem: 0.6, girth: 0.05, count: n(2300), size: 0.26, cells: LAUREL, tints: ["#83905a", "#758350", "#8f9a62"], rough: 0.3, stems: 2 }), 11);
  await rest(); add("niwaki", cloud({ seed: 8, high: 3.4, wide: 1.35, pads: 6, pad: [0.5, 0.78], flat: 0.3, girth: 0.1, cells: PINE, tints: ["#8fa272", "#7f9266", "#9caa7a"], size: 0.24, count: n(4600), bark: "#6f5847", bare: 0.56, stems: 1 }), 15);
  await rest(); add("cloud", cloud({ seed: 18, high: 2.5, wide: 1.2, pads: 18, pad: [0.32, 0.58], flat: 1.12, girth: 0.16, cells: SCALE, tints: ["#dcea98", "#c9d986", "#eaf2a6", "#b4c672"], size: 0.18, count: n(7200), bark: "#7d6a57", bare: 0.3, stems: 4 }), 13);
  await rest(); add("mound", bush({ seed: 55, high: 0.7, wide: 1.15, count: n(2300), size: 0.2, cells: SCALE, tints: ["#98a865", "#889a5a", "#a4b06e"], arch: 0.1 }), 10);
  await rest(); add("shrub", bush({ seed: 5, high: 1.4, wide: 1.05, count: n(1500), size: 0.24, cells: LAUREL, tints: ["#8f9a62", "#7f8b56", "#9ba36a"] }), 10);
  await rest(); add("tall", bush({ seed: 25, high: 3.2, wide: 1.7, count: n(3000), size: 0.32, cells: LAUREL, tints: ["#7f8c56", "#717f4c", "#8c9660"] }), 9);
  await rest(); add("vine", vine(9, 2.4, 3.3, n(1300), ["#73855a", "#647650", "#839466"]), 10);
  await rest(); add("climber", climber(14, 2.3, 4.45, n(2600), ["#7a8b5e", "#697b51", "#8a9a6a"]), 10);
  return { shapes, name, near };
};
