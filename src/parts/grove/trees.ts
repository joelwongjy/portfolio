import { random } from "../../core/tools";
import { GROVE, hex, vary, Weave, type N3, type Shape, type Tint } from "./weave";

const ELM = [0, 1, 2, 3], BOX = [4, 5], LAUREL = [12, 13], FIR = [GROVE, GROVE + 1], PINE = [GROVE + 2, GROVE + 3], SCALE = [GROVE + 4, GROVE + 5], OLIVE = [GROVE + 6, GROVE + 7], PEPPER = [GROVE + 8, GROVE + 9], TRUMPET = [GROVE + 14, GROVE + 15];
const norm = (x: number, y: number, z: number): N3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const pick = <V>(a: V[], r: () => number) => a[Math.floor(r() * a.length)];
const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const tilted = (d: N3, polar: number, turn: number): N3 => {
  const a = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = norm(d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]), t: N3 = [d[1] * s[2] - d[2] * s[1], d[2] * s[0] - d[0] * s[2], d[0] * s[1] - d[1] * s[0]];
  const c = Math.cos(polar), w = Math.sin(polar), u = Math.cos(turn), v = Math.sin(turn);
  return norm(d[0] * c + (s[0] * u + t[0] * v) * w, d[1] * c + (s[1] * u + t[1] * v) * w, d[2] * c + (s[2] * u + t[2] * v) * w);
};

export type Broad = { thin?: number;
  seed: number; fork: number; high: number; wide: number; girth: number; limbs: number; polar: [number, number]; bark: string; cells: number[]; tints: string[]; size: number; sprays: number;
  stems?: number; lean?: number; lumps?: number; drift?: [number, number]; wob?: number; lift?: number; flat?: number; gaps?: number; shine?: number; bloom?: { puffs: number; tints: string[]; size: number; young: string[] }; hang?: number; twist?: number; low?: number; dense?: number;
};
export const broad = (o: Broad): Shape => {
  const r = random(o.seed), w = new Weave(random(o.seed + 7)), bark = hex(o.bark), tints = o.tints.map(hex), blooms = o.bloom?.tints.map(hex) ?? [];
  const drift = o.drift ?? [(r() - 0.5) * o.wide * 0.35, (r() - 0.5) * o.wide * 0.35], mid: N3 = [drift[0], o.fork * 0.82 + o.high * 0.46, drift[1]], up = o.high * 0.54, down = o.high * (o.low ?? 0.4);
  const lumps = [...Array(11)].map(() => ({ d: norm(r() - 0.5, r() - 0.35, r() - 0.5), a: (r() - 0.42) * (o.lumps ?? 0.5) }));
  const edge = (p: N3) => {
    const x = (p[0] - mid[0]) / o.wide, y = (p[1] - mid[1]) / (p[1] > mid[1] ? up : down), z = (p[2] - mid[2]) / o.wide, l = Math.hypot(x, y, z) || 1e-6;
    let e = 0.9; for (const q of lumps) e += q.a * smooth(0.55, 1, (x * q.d[0] + y * q.d[1] + z * q.d[2]) / l);
    return Math.hypot(l) / Math.max(0.45, e);
  };
  const reach = (p: N3, d: N3) => { let t = 0, was = edge(p) <= 1; const q: N3 = [...p]; while (t < o.wide * 2.2) { q[0] += d[0] * 0.2; q[1] += d[1] * 0.2; q[2] += d[2] * 0.2; t += 0.2; const e = edge(q) <= 1; if (was && !e) break; if (!was && t > o.high * 0.3) return 0.2; was = e; } return t; };
  const holes = [...Array(Math.round((o.gaps ?? 0.5) * 12))].map(() => { const d = norm(r() - 0.5, r() - 0.4, r() - 0.5), l = 0.6 + r() * 0.4; return [mid[0] + d[0] * o.wide * l, mid[1] + d[1] * up * l, mid[2] + d[2] * o.wide * l, o.wide * (0.13 + r() * 0.14)]; });
  const open = (p: N3) => holes.some((h) => Math.hypot(p[0] - h[0], p[1] - h[1], p[2] - h[2]) < h[3]);
  const tips: { p: N3; d: N3; l: number; end: boolean }[] = [];
  const wob = o.wob ?? 0.3, lift = o.lift ?? 0.06, dense = o.dense ?? 1;
  // Every limb leaves along the way its parent was going and then bends to its own; it thins to nothing; and near a fork its rings stand close, so the join can be moulded.
  const branch = (from: N3, dir: N3, len: number, thick: number, level: number, run: N3 = dir, stem?: number[]) => {
    const pts: { p: N3; d: N3; f: number; t: number; s: number }[] = [], line: number[] = stem ? stem.slice() : [], pace = [0.4, 0.4, 0.34, 0.3][level], swing = Math.min(len * 0.45, thick * 5 + 0.12);
    let p: N3 = [...from], d: N3 = [...run], s = 0, veer: N3 = [0, 0, 0], next = 0, turn: N3 = [0, 0, 0];
    for (let go = true; go; ) {
      const f = Math.min(1, s / len), t = Math.max(0.0035, thick * ((1 - f) ** 0.8 * 0.93 + 0.07) * (stem ? 1 : (0.62 + 0.38 * smooth(0, thick * 2.6, s)) * (1 + 0.16 * Math.exp((-s / thick) * 0.3))));
      if (!stem || s > 0) line.push(p[0], p[1], p[2], t);
      pts.push({ p: [...p], d: [...d], f, t, s });
      go = f < 1; if (!go) break;
      if (s >= next) { turn = [(r() - 0.5) * wob, (r() - 0.5) * wob * 0.6, (r() - 0.5) * wob]; next = s + pace * 2.6; }
      const step = Math.min(len - s < pace * 0.4 ? 1e9 : len - s, level < 2 && s < thick * 5 ? Math.max(0.07, thick * 0.95) : pace * (0.8 + 0.4 * f)), k = step / 0.34;
      veer = [veer[0] + (turn[0] - veer[0]) * 0.5, veer[1] + (turn[1] - veer[1]) * 0.5, veer[2] + (turn[2] - veer[2]) * 0.5];
      const own = smooth(0, swing, s + step * 0.5), pull = Math.min(1, own * 0.9 * k + 0.08) * smooth(swing * 2.6, swing * 0.9, s);
      d = norm(d[0] + (dir[0] - d[0]) * pull + veer[0] * k, d[1] + (dir[1] - d[1]) * pull + (veer[1] + lift * (level < 2 ? 1 : 0.4) - (level === 3 ? 0.06 : 0)) * k, d[2] + (dir[2] - d[2]) * pull + veer[2] * k);
      s = Math.min(len, s + step); p = [p[0] + d[0] * step, p[1] + d[1] * step, p[2] + d[2] * step];
    }
    const rank = stem ? 0 : level === 0 ? 0.008 * (o.thin ?? 1) : Math.min(0.9, (o.thin ?? 1) * 0.5 * (0.0065 / Math.max(0.0065, thick)) ** 1.15 * (0.8 + r() * 0.4)), last = pts[pts.length - 1];
    w.tube(level === 3 ? [...line.slice(0, 4), ...line.slice(-4)] : line, stem ? 12 : level === 0 ? 8 : level === 1 ? (thick > 0.035 ? 6 : 5) : level === 2 ? 4 : 3, stem ? bark : vary(bark, r, 0.07), rank, level > 1 ? 0.25 : 0, level > 1 ? 0.75 : 0.95, { flare: stem ? 1 : 0, joint: thick > 0.03 && level < 2 });
    if (level === 3) { for (const q of pts.slice(1)) tips.push({ p: q.p, d: q.d, l: edge(last.p), end: q === last }); return; }
    const gap = [0.62, 0.5, 0.34][level] / dense, start = [0.3, 0.26, 0.16][level];
    let az = r() * 7;
    for (let at = len * start; at < len * 0.99; at += gap * (0.7 + r() * 0.6)) {
      const q = pts.reduce((a, b) => (Math.abs(b.s - at) < Math.abs(a.s - at) ? b : a)); az += 2.4 + (r() - 0.5) * 0.9;
      const go = tilted(q.d, 0.55 + r() * 0.6, az); if (level < 2) go[1] = go[1] * 0.7 + 0.1;
      const g = norm(...go), room = reach(q.p, g), want = level === 0 ? room * (0.72 + r() * 0.3) : level === 1 ? Math.min(room, len * 0.62) * (0.65 + r() * 0.45) : Math.min(room + 0.1, 0.4 + r() * 0.45);
      if (want > 0.22) branch(q.p, g, want, Math.max(0.006, q.t * (0.46 + r() * 0.2)), level + 1, norm(q.d[0] * 0.7 + g[0] * 0.5, q.d[1] * 0.7 + g[1] * 0.5, q.d[2] * 0.7 + g[2] * 0.5));
    }
    if (reach(last.p, last.d) > 0.12) branch(last.p, last.d, Math.min(0.75, Math.max(0.25, reach(last.p, last.d))), Math.max(0.006, last.t), 3);
    else tips.push({ p: last.p, d: last.d, l: edge(last.p), end: true });
  };
  const stems = o.stems ?? 1;
  for (let s = 0; s < stems; s++) {
    const a = (s / stems) * 6.28 + r(), out = stems > 1 ? 0.12 : 0, lean = o.lean ?? 0.14, line: number[] = [], h = o.fork * (0.85 + r() * 0.3), n = Math.max(6, Math.ceil(h / 0.26)), wide = o.girth / Math.sqrt(stems);
    const sway = r() * 6, way = Math.atan2(drift[1], drift[0]), runs: N3[] = [];
    let p: N3 = [0, 0, 0], d: N3 = [0, 1, 0];
    for (let i = 0; i <= n; i++) {
      const f = (i / n) ** 1.35, y = f * h, bend = lean * h * f * f;     // rings crowd at the root, where the flare is
      p = [Math.cos(a) * (out + (stems > 1 ? 0.42 * y * 0.55 : 0)) + Math.cos(way) * bend + Math.sin(y * 2.3 + sway) * 0.05 * (o.twist ?? 1) * f, y - 0.12, Math.sin(a) * (out + (stems > 1 ? 0.42 * y * 0.55 : 0)) + Math.sin(way) * bend + Math.cos(y * 1.9 + sway) * 0.05 * (o.twist ?? 1) * f];
      if (i) d = norm(p[0] - line[i * 4 - 4], p[1] - line[i * 4 - 3], p[2] - line[i * 4 - 2]);
      runs.push(d); line.push(...p, wide * (1 - 0.2 * f) * (1 + 0.85 * Math.exp(-y * 3.6)));
    }
    const limbs = Math.max(2, Math.round(o.limbs / stems)), top = line.slice(-4); let az = r() * 7;
    for (let i = 0; i < limbs; i++) {
      az += 2.4 + (r() - 0.5) * 0.6;
      const polar = o.polar[0] + (o.polar[1] - o.polar[0]) * (limbs > 1 ? i / (limbs - 1) : 0) * (0.85 + r() * 0.3), back = i ? Math.max(2, n - Math.floor((0.02 + r() ** 1.4 * 0.34) * n)) : n, from: N3 = [line[back * 4], line[back * 4 + 1], line[back * 4 + 2]], was = runs[back];
      const g = tilted(stems > 1 ? d : [0, 1, 0], polar, az), long = reach(from, g) * (0.9 + r() * 0.1);
      // the first limb is the trunk itself going on; the others part from it
      if (i && long < 0.7) continue;
      if (!i) branch(from, g, Math.max(0.8, long), top[3], 0, was, line);
      else branch(from, g, long, line[back * 4 + 3] * (0.5 + r() * 0.2), 0, norm(was[0] * 0.75 + g[0] * 0.45, was[1] * 0.75 + g[1] * 0.45, was[2] * 0.75 + g[2] * 0.45));
    }
  }
  const kept = tips.filter((t) => !open(t.p)), total = o.sprays;
  if (o.bloom) {
    const ends = kept.filter((t) => t.end && t.l > 0.4 && t.l < 1.04).filter((t, _, all) => all.filter((q) => Math.hypot(q.p[0] - t.p[0], q.p[1] - t.p[1], q.p[2] - t.p[2]) < 1).length > 4), puffs = [...Array(o.bloom.puffs)].map(() => ({ ...pick(ends, r), wide: 0.3 + r() * 0.3, tint: vary(pick(blooms, r), r, 0.1) })), young = o.bloom.young.map(hex);
    for (let i = 0; i < total; i++) {
      if (i % 12 === 0) {     // the twigs no flower has reached yet are in leaf
        const t = pick(kept, r), p: N3 = [t.p[0] + (r() - 0.5) * 0.25, t.p[1] + (r() - 0.5) * 0.2, t.p[2] + (r() - 0.5) * 0.25], up3 = norm((p[0] - mid[0]) / o.wide, 0.5, (p[2] - mid[2]) / o.wide);
        w.spray({ at: p, dir: norm(t.d[0] + (r() - 0.5) * 1.2, t.d[1] + (r() - 0.5), t.d[2] + (r() - 0.5) * 1.2), out: up3, size: o.size * (0.9 + r() * 0.6), cell: pick(o.cells, r), tint: vary(pick(tints, r), r, 0.2), rank: r(), ao: 0.45 + 0.4 * smooth(0.3, 1, t.l), flex: 0.6, shine: 0.35 }); continue;
      }
      const q = pick(puffs, r), v = norm(r() - 0.5, r() - 0.42, r() - 0.5), l = r() ** 0.45, at: N3 = [q.p[0] + v[0] * q.wide * l, q.p[1] + v[1] * q.wide * 0.72 * l, q.p[2] + v[2] * q.wide * l];
      const away = norm((at[0] - mid[0]) / o.wide, (at[1] - mid[1]) / up + 0.25, (at[2] - mid[2]) / o.wide), high = (at[1] - mid[1]) / up, ao = (0.35 + 0.65 * smooth(0.3, 0.95, edge(at))) * (0.5 + 0.5 * smooth(-0.7, 0.5, v[1] * l)) * (0.8 + 0.2 * smooth(-0.9, 0.35, high)), leaf = v[1] > 0.3 && r() < 0.06, under = !leaf && r() < 0.1;
      const out = norm(v[0] * 0.8 + away[0] * 0.7, v[1] * 0.8 + away[1] * 0.7, v[2] * 0.8 + away[2] * 0.7), dir = norm(v[0] + away[0] * 0.4 + (r() - 0.5) * 1.1, v[1] + away[1] * 0.4 + (r() - 0.5) * 1.1, v[2] + away[2] * 0.4 + (r() - 0.5) * 1.1);
      if (under) { w.spray({ at: [q.p[0] + v[0] * q.wide * 0.72, q.p[1] - 0.1 + v[1] * q.wide * 0.45, q.p[2] + v[2] * q.wide * 0.72], dir, out, size: o.size * (1 + r() * 0.5), cell: pick(o.cells, r), tint: vary(pick(tints, r), r, 0.2), rank: r(), ao: ao * 0.75, flex: 0.6, shine: 0.35 }); continue; }
      if (leaf) w.spray({ at: [at[0] + v[0] * 0.1, at[1] + v[1] * 0.1, at[2] + v[2] * 0.1], dir, out, size: o.size * (0.7 + r() * 0.5), cell: pick(o.cells, r), tint: vary(pick(young, r), r, 0.2), rank: r(), ao, flex: 0.7, shine: 0.35 });
      else w.spray({ at, dir, out, size: o.bloom.size * (0.7 + r() * 0.5), cell: pick(TRUMPET, r), tint: vary(q.tint, r, 0.06), rank: r(), ao, flex: 0.6, shine: 0, soft: 0.86, bend: 0.12 });
    }
    return w.build();
  }
  for (let i = 0; i < total && kept.length; i++) {
    const t = kept[Math.floor(r() * kept.length)], a = r() - 0.5, b = r() - 0.5, c = r() - 0.5, at: N3 = [t.p[0] + a * 0.34, t.p[1] + b * 0.3, t.p[2] + c * 0.34], l = Math.min(1.25, edge(at));
    const away = norm((at[0] - mid[0]) / o.wide, (at[1] - mid[1]) / up + 0.25, (at[2] - mid[2]) / o.wide), dir = norm(t.d[0] * 0.5 + away[0] * 0.55 + a * 1.5, t.d[1] * 0.5 + away[1] * 0.45 + b * 1.3, t.d[2] * 0.5 + away[2] * 0.55 + c * 1.5);
    const high = (at[1] - mid[1]) / up, ao = (0.3 + 0.7 * smooth(0.25, 1.0, l)) * (0.72 + 0.28 * smooth(-0.9, 0.35, high));
    w.spray({ at, dir, out: norm(away[0] * 0.7 + dir[0] * 0.4, away[1] * 0.7 + dir[1] * 0.4, away[2] * 0.7 + dir[2] * 0.4), size: o.size * (0.65 + r() * 0.6), cell: pick(o.cells, r), tint: vary(pick(tints, r), r, 0.2), rank: r(), ao, flex: 0.4 + 0.5 * l, shine: o.shine ?? 0.5 });
  }
  if (o.hang) {
    const rim = kept.filter((t) => t.l > 0.72);
    for (let i = 0; i < o.hang && rim.length; i++) {
      const t = pick(rim, r), long = 0.7 + r() * 1.5, away = norm(t.p[0] - mid[0], 0.1, t.p[2] - mid[2]), n = Math.ceil(long / 0.34), rank = r();
      let x = t.p[0], y = t.p[1], z = t.p[2]; const line = [x, y, z, 0.005];
      for (let q = 0; q < n && y > 0.9; q++) {
        const f = q / n, dir = norm(away[0] * 0.55 * (1 - f) + (r() - 0.5) * 0.25, -0.5 - f, away[2] * 0.55 * (1 - f) + (r() - 0.5) * 0.25);
        w.spray({ at: [x, y, z], dir, out: norm(away[0], 0.55, away[2]), size: 0.52 * (0.8 + r() * 0.4), cell: pick(o.cells, r), tint: vary(pick(tints, r), r, 0.18), rank: r(), ao: 0.7 + 0.3 * f, flex: 0.6 + 0.4 * f, shine: 0.35, hang: true, soft: 0.6 });
        x += dir[0] * 0.33; y += dir[1] * 0.33; z += dir[2] * 0.33; line.push(x, y, z, 0.004);
      }
      if (line.length > 8) w.tube(line, 3, bark, 0.5 + rank * 0.45, 0.5, 0.8);
    }
  }
  return w.build();
};

export type Spire = { seed: number; high: number; wide: number; girth: number; bare: number; count: number; cells: number[]; tints: string[]; bark: string; size: number; droop: number; shape: number; gap: number; tuft?: boolean; sway?: number; shine?: number };
export const spire = (o: Spire): Shape => {
  const r = random(o.seed), w = new Weave(random(o.seed + 3)), bark = hex(o.bark), tints = o.tints.map(hex), trunk: number[] = [], n = 16, a = r() * 6, sway = o.sway ?? 0.12;
  const at = (f: number): N3 => [Math.sin(f * 3.1 + a) * sway * f * 2, f * o.high - 0.1, Math.cos(f * 2.6 + a) * sway * f * 2];
  for (let i = 0; i <= n; i++) { const f = i / n; trunk.push(...at(f), Math.max(0.012, o.girth * (1 - f) ** 0.85 * (1 + 0.6 * Math.exp(-f * o.high * 4)))); }
  w.tube(trunk, 10, bark, 0, 0, 0.9, { flare: 0.8 });
  const side = [...Array(6)].map(() => 0.72 + r() * 0.5);
  let az = r() * 6;
  for (let i = 0; i < o.count; i++) {
    const f = o.bare + (0.985 - o.bare) * ((i + r() * 0.8) / o.count) ** 0.92, h = (f - o.bare) / (1 - o.bare); az += 2.4 + (r() - 0.5) * 0.9;
    if (r() < o.gap) continue;
    const sector = side[Math.floor((((az % 6.283) + 6.283) % 6.283) / 1.0472) % 6], full = o.wide * (1 - h) ** o.shape * (0.35 + 0.65 * smooth(0, 0.14, h)), len = Math.max(0.25, full * (0.55 + r() * 0.55) * sector), from = at(f);
    const rise = o.tuft ? 0.25 + h * 0.5 + r() * 0.2 : 0.12 + h * 0.75 - o.droop * (1 - h) * 0.4, line: number[] = [], m = Math.max(3, Math.ceil(len / 0.32)), thick = Math.min(o.girth * 0.4, 0.008 + len * 0.013);
    let p: N3 = [...from], d = norm(Math.cos(az), rise, Math.sin(az)); const bow = (r() - 0.5) * 0.12;
    for (let q = 0; q <= m; q++) {
      const g = q / m; line.push(...p, Math.max(0.004, thick * (1 - 0.8 * g)));
      const ao = (0.32 + 0.68 * smooth(0.05, 0.85, (g * len) / Math.max(0.3, full))) * (0.8 + 0.2 * h);
      if (!o.tuft && q > 0) for (let s = 0; s < 3; s++) {
        const lat = s === 2 ? 0 : s ? 1 : -1, dir = norm(d[0] + -d[2] * lat * (0.8 + r() * 0.5), d[1] - o.droop * (0.25 + r() * 0.5) * (0.4 + g), d[2] + d[0] * lat * (0.8 + r() * 0.5));
        w.spray({ at: [p[0], p[1] + (r() - 0.5) * 0.1, p[2]], dir, out: norm(d[0] * 0.35, 1, d[2] * 0.35), size: o.size * (1.15 - 0.55 * g) * (0.7 + r() * 0.55) * (0.55 + 0.45 * (1 - h)), cell: pick(o.cells, r), tint: vary(pick(tints, r), r, 0.2), rank: r(), ao, flex: 0.2 + g * 0.6, shine: o.shine ?? 0.35, lie: r() < 0.75, soft: 0.4, bend: 0.3 });
      }
      if (o.tuft && g > 0.42) for (let s = 0; s < 7; s++) {
        const j: N3 = [r() - 0.5, r() - 0.35, r() - 0.5], c: N3 = [p[0] + j[0] * 0.5, p[1] + j[1] * 0.35, p[2] + j[2] * 0.5];
        w.spray({ at: c, dir: norm(d[0] * 0.55 + j[0] * 2, 0.45 + j[1], d[2] * 0.55 + j[2] * 2), out: norm(d[0] * 0.4 + j[0], 0.8 + j[1], d[2] * 0.4 + j[2]), size: o.size * (0.65 + r() * 0.6), cell: pick(o.cells, r), tint: vary(pick(tints, r), r, 0.2), rank: r(), ao: Math.min(1, ao * (0.75 + (j[1] + 0.35) * 0.4)), flex: 0.3 + g * 0.5, shine: 0.35, soft: 0.5 });
      }
      d = norm(d[0] - d[2] * bow, d[1] + (o.tuft ? 0.05 : -o.droop * 0.075 * (1 + g * 1.5)), d[2] + d[0] * bow); p = [p[0] + (d[0] * len) / m, p[1] + (d[1] * len) / m, p[2] + (d[2] * len) / m];
    }
    w.tube(line, len > 1.4 ? 5 : 3, vary([bark[0] * 0.58, bark[1] * 0.6, bark[2] * 0.6], r, 0.14), Math.min(0.85, 0.35 * (0.012 / Math.max(0.012, thick)) ** 1.1), 0.2, 0.7);
  }
  return w.build();
};

export const twisted = (seed: number, high: number, tints: string[]): Shape => {
  const r = random(seed), w = new Weave(random(seed + 3)), colour = tints.map(hex), bark = hex("#8a7a66"), leaders = 6;
  for (let s = 0; s < leaders; s++) {
    const a = (s / leaders) * 6.28 + r(), h = high * (s ? 0.42 + r() * 0.45 : 1), line: number[] = [], n = Math.ceil(h / 0.22), spin = 1.6 + r() * 1.6, wide = 0.2 + r() * 0.34;
    for (let i = 0; i <= n; i++) {
      const f = i / n, y = f * h, p: N3 = [Math.cos(a) * wide * smooth(0, 0.5, f) * 1.5 + Math.cos(f * spin * 3 + a) * 0.16 * f, y - 0.05, Math.sin(a) * wide * smooth(0, 0.5, f) * 1.5 + Math.sin(f * spin * 3 + a) * 0.16 * f];
      line.push(...p, 0.075 * (1 - f * 0.85));
      const fat = (0.5 + 0.18 * Math.sin(f * 17 + a * 3)) * Math.sqrt(Math.max(0.05, 1 - f)) * (0.55 + high * 0.09);
      if (y > 0.15) for (let q = 0; q < 62; q++) {
        const b = r() * 6.28, l = r() ** 0.5, out = norm(Math.cos(b), 0.25, Math.sin(b)), c: N3 = [p[0] + out[0] * fat * l, p[1] + (r() - 0.5) * 0.25, p[2] + out[2] * fat * l];
        w.spray({ at: c, dir: norm(out[0] * 0.5 + (r() - 0.5) * 0.5, 0.9, out[2] * 0.5 + (r() - 0.5) * 0.5), out, size: 0.13 + r() * 0.1, cell: pick(SCALE, r), tint: vary(pick(colour, r), r, 0.2), rank: r(), ao: (0.28 + 0.72 * smooth(0.25, 0.95, l)) * (0.75 + 0.25 * f), flex: 0.15 + 0.3 * f, shine: 0.35 });
      }
    }
    w.tube(line, 6, bark, 0.02, 0, 0.6);
  }
  return w.build();
};

export type Boxed = { seed: number; wide: number; high: number; deep: number; stem: number; girth: number; fan: number; count: number; size: number; tints: string[] };
export const boxed = (o: Boxed): Shape => {
  const r = random(o.seed), w = new Weave(random(o.seed + 3)), tints = o.tints.map(hex), bark = hex("#75695c"), x = o.wide / 2, z = o.deep / 2, y0 = o.stem, y1 = o.stem + o.high;
  const trunk: number[] = [], top = y0 * (o.fan ? 0.62 : 1) + (o.fan ? 0 : 0.2), a = r() * 6;
  for (let k = 0; k <= 8; k++) { const f = k / 8; trunk.push(Math.sin(f * 4 + a) * 0.05 * o.fan * f, f * top - 0.08, Math.cos(f * 3.3 + a) * 0.05 * o.fan * f, o.girth * (1 - 0.25 * f) * (1 + 0.6 * Math.exp(-f * 12))); }
  w.tube(trunk, 10, bark, 0, 0, 0.9, { flare: 0.7, joint: true });
  const e = trunk.slice(-4), e0 = trunk.slice(-8, -4);
  for (let k = 0; k < (o.fan ? 9 : 5); k++) {
    const b = k * 2.4 + r(), l = 0.35 + 0.6 * r(), tx = Math.cos(b) * x * l, tz = Math.sin(b) * z * l, my = o.fan ? (e[1] + y0) / 2 : y0 * 0.95;
    w.tube([e0[0], e0[1], e0[2], o.girth * 0.5, e[0] + (tx - e[0]) * 0.07, e[1], e[2] + (tz - e[2]) * 0.07, o.girth * 0.47, e[0] + (tx - e[0]) * 0.42 + (r() - 0.5) * 0.1, my + 0.04, e[2] + (tz - e[2]) * 0.42 + (r() - 0.5) * 0.1, o.girth * 0.36, tx, y0 + 0.12, tz, o.girth * 0.2], 6, bark, k < 4 ? 0.01 : 0.12, 0, 0.75, { joint: true });
  }
  // cut by eye, not by ruler: a rounded block whose faces swell and dip together with the leaves on them, thin in places
  const bend = (d: N3) => 1 + 0.05 * Math.sin(d[0] * 4.1 + o.seed) * Math.sin(d[1] * 4.7 + d[2] * 3.3 + o.seed * 2) + 0.035 * Math.sin(d[2] * 7.3 - d[0] * 5.9 + d[1] * 6.1 + o.seed), thin = (d: N3) => smooth(0.35, 0.95, Math.sin(d[0] * 6.7 + d[1] * 4.3 + o.seed) * Math.sin(d[2] * 6.1 - d[1] * 5.2 + o.seed * 3));
  const mid = (y0 + y1) / 2, half = o.high / 2, m = 6, far = (d: N3) => (Math.abs(d[0] / x) ** m + Math.abs(d[1] / half) ** m + Math.abs(d[2] / z) ** m) ** (-1 / m) * bend(d);
  const lie = (d: N3): N3 => { const l = far(d), g = (v: number, e: number) => Math.sign(v) * Math.abs((v * l) / e) ** (m - 1) / e; return norm(g(d[0], x) + d[0] * 0.12, g(d[1], half) + d[1] * 0.12, g(d[2], z) + d[2] * 0.12); };
  const deep = o.size * 1.05, side = (f: number, u: number, v: number): N3 => { const s = f % 2 ? 1 : -1; return f < 2 ? [s * x, v * half, -s * u * z] : f < 4 ? [s * u * x, v * half, s * z] : [u * x, s * half, s * v * z]; };
  for (let f = 0; f < 6; f++) w.hull(5, 5, tints[1], o.size * 2.4, (u, v) => { const d = norm(...side(f, Math.sin((u - 0.5) * Math.PI), Math.sin((v - 0.5) * Math.PI))), l = far(d), n = lie(d); return { p: [d[0] * l - n[0] * deep, mid + d[1] * l - n[1] * deep, d[2] * l - n[2] * deep], n, ao: f === 4 ? 0.16 : 0.34 + 0.22 * smooth(-1, 1, d[1] * 1.5) }; });
  const area = [o.high * o.deep, o.high * o.deep, o.high * o.wide, o.high * o.wide, o.wide * o.deep * 0.55, o.wide * o.deep], sum = area.reduce((p, q) => p + q, 0);
  for (let k = 0; k < o.count; k++) {
    let q = r() * sum, f = 0; while (f < 5 && q > area[f]) q -= area[f++];
    const d = norm(...side(f, r() * 2 - 1, r() * 2 - 1)), gap = thin(d); if (r() < gap * 0.55) continue;
    const l = far(d), n = lie(d), shoot = r() < 0.025, sunk = shoot ? -o.size * (0.3 + r() * 0.4) : r() < 0.3 ? r() * deep : (r() - 0.5) * o.size * 0.3, out = norm(n[0], n[1] + 0.22, n[2]), high = d[1] * l / half, bulge = (bend(d) - 1) * 8;
    w.spray({ at: [d[0] * l - n[0] * sunk, mid + d[1] * l - n[1] * sunk, d[2] * l - n[2] * sunk], dir: norm(n[0] * 0.5 + (r() - 0.5) * 1.7, n[1] * 0.4 + 0.4 + (r() - 0.5) * 1.1, n[2] * 0.5 + (r() - 0.5) * 1.7), out, size: o.size * (0.65 + r() * 0.6), cell: pick(BOX, r), tint: vary(pick(tints, r), r, shoot ? 0.3 : 0.17), rank: r(), ao: f === 4 ? 0.3 + r() * 0.2 : Math.max(0.3, (0.8 + 0.2 * smooth(-0.9, 0.8, high) + bulge * 0.35) * (1 - 0.45 * Math.max(0, sunk / deep)) * (1 - 0.25 * gap)), flex: shoot ? 0.1 : 0.03, shine: 0.45, soft: 0.85, mid: true, bend: 0.1 });
  }
  return w.build();
};

export type Tiered = { seed: number; high: number; wide: number; girth: number; bare: number; tiers: number; arms: number; size: number; tints: string[]; bark: string; sway: number };
export const tiered = (o: Tiered): Shape => {
  const r = random(o.seed), w = new Weave(random(o.seed + 3)), bark = hex(o.bark), tints = o.tints.map(hex), trunk: number[] = [], n = 18, a = r() * 6;
  const at = (f: number): N3 => [Math.sin(f * 3.1 + a) * o.sway * f * 2, f * o.high - 0.1, Math.cos(f * 2.4 + a) * o.sway * f * 2];
  for (let i = 0; i <= n; i++) { const f = i / n; trunk.push(...at(f), Math.max(0.014, o.girth * (1 - f) ** 0.8 * (1 + 0.6 * Math.exp(-f * o.high * 4)))); }
  w.tube(trunk, 10, bark, 0, 0, 0.9, { flare: 0.8 });
  const tuft = (p: N3, d: N3, ao: number, size: number) => {
    for (let s = 0; s < 3; s++) { const v: N3 = [r() - 0.5, r() * 0.5, r() - 0.5]; w.spray({ at: [p[0] + v[0] * 0.16, p[1] + v[1] * 0.1, p[2] + v[2] * 0.16], dir: norm(d[0] + v[0] * 1.3, d[1] + 0.3 + v[1] * 0.8, d[2] + v[2] * 1.3), out: norm(d[0] * 0.3 + v[0] * 0.5, 1, d[2] * 0.3 + v[2] * 0.5), size: size * (0.7 + r() * 0.5), cell: r() < 0.62 ? pick(FIR, r) : pick(PINE, r), tint: vary(pick(tints, r), r, 0.2), rank: r(), ao: ao * (0.8 + 0.2 * r()), flex: 0.45, shine: 0.3, lie: r() < 0.6, soft: 0.55, bend: -0.12 }); }
  };
  let az = r() * 6;
  for (let i = 0; i < o.tiers; i++) {
    const h = i / (o.tiers - 1), f = o.bare + (0.97 - o.bare) * h ** 0.9, reach = o.wide * (h < 0.22 ? 0.62 + h * 1.72 : (1 - (h - 0.22) / 0.78) ** 0.72) * (0.78 + r() * 0.42) + 0.25, arms = Math.max(3, Math.round(o.arms * (1 - h * 0.35) + (r() - 0.5) * 2));
    for (let k = 0; k < arms; k++) {
      az += 6.283 / arms + (r() - 0.5) * 0.7;
      if (r() < 0.14) continue;
      const len = reach * (0.55 + r() * 0.55), from = at(Math.min(0.99, f + (r() - 0.5) * 0.018)), m = Math.max(3, Math.ceil(len / 0.42)), thick = Math.min(o.girth * 0.36, 0.01 + len * 0.012), line: number[] = [], bow = (r() - 0.5) * 0.16;
      let p: N3 = [...from], d = norm(Math.cos(az), 0.05 + h * 0.7 + (r() - 0.5) * 0.16, Math.sin(az));
      for (let q = 0; q <= m; q++) {
        const g = q / m; line.push(...p, Math.max(0.005, thick * (1 - 0.8 * g)));
        if (g > 0.26) for (const lat of [-1, 1]) {
          const twig = Math.min(1.1, len * 0.42) * (1.15 - g) * (0.6 + r() * 0.6) + 0.12, e = norm(d[0] * 0.75 - d[2] * lat, d[1] + 0.14, d[2] * 0.75 + d[0] * lat), end: N3 = [p[0] + e[0] * twig, p[1] + e[1] * twig, p[2] + e[2] * twig], shade = 0.45 + 0.55 * smooth(0.2, 0.9, g);
          if (twig > 0.3) w.tube([...p, thick * 0.3, ...end, 0.004], 3, bark, 0.5 + r() * 0.3, 0.3, 0.7);
          for (let c = twig > 0.6 ? 0.45 : 0.75; c <= 1.05; c += 0.3) tuft([p[0] + e[0] * twig * c, p[1] + e[1] * twig * c, p[2] + e[2] * twig * c], e, shade, o.size);
        }
        if (q === m) tuft(p, d, 1, o.size * 1.05);
        d = norm(d[0] - d[2] * bow, d[1] + 0.045 * (g > 0.5 ? 1.6 : -0.4), d[2] + d[0] * bow); p = [p[0] + (d[0] * len) / m, p[1] + (d[1] * len) / m, p[2] + (d[2] * len) / m];
      }
      w.tube(line, len > 1.4 ? 5 : 3, vary([bark[0] * 0.58, bark[1] * 0.6, bark[2] * 0.6], r, 0.14), Math.min(0.8, 0.3 * (0.014 / Math.max(0.014, thick)) ** 1.1), 0.2, 0.7);
    }
  }
  return w.build();
};

export const clipped = (o: { seed: number; wide: number; high: number; deep: number; stem: number; girth: number; count: number; size: number; cells: number[]; tints: string[]; rough: number; stems?: number }): Shape => {
  const r = random(o.seed), w = new Weave(random(o.seed + 3)), tints = o.tints.map(hex), bark = hex("#a0927f"), y0 = o.stem + o.high / 2, bumps = [...Array(14)].map(() => ({ d: norm(r() - 0.5, r() - 0.5, r() - 0.5), a: (r() - 0.5) * o.rough }));
  const stems = o.stems ?? 1;
  for (let s = 0; s < stems; s++) {
    const a = s * 2.2 + r(), spread = stems > 1 ? 0.35 : 0, line: number[] = [];
    for (let i = 0; i <= 7; i++) { const f = i / 7; line.push(Math.cos(a) * spread * (0.4 + f * 1.6) + Math.sin(f * 5 + a) * 0.035, f * (o.stem + o.high * 0.45) - 0.08, Math.sin(a) * spread * (0.4 + f * 1.6) + Math.cos(f * 4 + a) * 0.035, o.girth * (1 - 0.35 * f) * (1 + 0.6 * Math.exp(-f * 14))); }
    w.tube(line, 8, bark, 0, 0, 0.85, { flare: 0.7, joint: true });
    for (let i = 0; i < 7; i++) { const b = r() * 6.28, h = o.stem * (0.92 + r() * 0.1), l = o.wide * (0.45 + r() * 0.4); w.tube([line[24], h - o.girth * 2.2, line[26], o.girth * 0.4, line[24] + Math.cos(b) * o.girth * 0.7, h, line[26] + Math.sin(b) * o.girth * 0.7, o.girth * 0.42, line[24] + Math.cos(b) * l * 0.5, h + o.high * 0.12, line[26] + Math.sin(b) * l * 0.5, o.girth * 0.28, line[24] + Math.cos(b) * l, h + o.high * 0.4, line[26] + Math.sin(b) * l, 0.01], 5, bark, 0.08, 0, 0.6, { joint: true }); }
  }
  for (let i = 0; i < o.count; i++) {
    const deep = r() < 0.22 ? r() * 0.4 : 1 - r() * r() * 0.12;
    const out = norm(r() * 2 - 1 + 1e-3, r() * 2 - 1, r() * 2 - 1);
    let e = 1; for (const b of bumps) e += b.a * smooth(0.5, 1, out[0] * b.d[0] + out[1] * b.d[1] + out[2] * b.d[2]);
    const p: N3 = [out[0] * o.wide * e * deep, y0 + out[1] * (o.high / 2) * e * deep * (out[1] < 0 ? 0.86 : 1), out[2] * o.deep * e * deep];
    const low = smooth(-0.5, 0.4, (p[1] - y0) / o.high);
    w.spray({ at: p, dir: norm(out[0] + (r() - 0.5) * 1.5, out[1] + 0.35 + (r() - 0.5) * 1.3, out[2] + (r() - 0.5) * 1.5), out, size: o.size * (0.65 + r() * 0.65), cell: pick(o.cells, r), tint: vary(pick(tints, r), r, 0.2), rank: r(), ao: (deep < 0.5 ? 0.22 : 0.72 + 0.28 * r()) * (0.66 + 0.34 * low), flex: 0.12, shine: 0.55, soft: 0.6, mid: true });
  }
  return w.build();
};

export const bush = (o: { seed: number; high: number; wide: number; count: number; size: number; cells: number[]; tints: string[]; bloom?: { tints: string[]; size: number; share: number; cell: number; quarter: number }; arch?: number }): Shape => {
  const r = random(o.seed), w = new Weave(random(o.seed + 3)), tints = o.tints.map(hex), blooms = o.bloom?.tints.map(hex) ?? [], pads = [...Array(9)].map((_, i) => { const a = i * 2.4 + r(), l = i ? 0.35 + r() * 0.4 : 0; return [Math.cos(a) * o.wide * l, o.high * (0.42 + r() * 0.3 - l * 0.25), Math.sin(a) * o.wide * l, o.wide * (0.38 + r() * 0.22), o.high * (0.3 + r() * 0.22)]; });
  for (let i = 0; i < 9; i++) { const q = pads[i]; w.tube([(r() - 0.5) * 0.2, -0.05, (r() - 0.5) * 0.2, 0.022, q[0] * 0.5, q[1] * 0.55, q[2] * 0.5, 0.014, q[0], q[1], q[2], 0.006], 4, hex("#83735d"), 0.12, 0.1, 0.5); }
  for (let i = 0; i < o.count; i++) {
    const q = pick(pads, r), d = norm(r() * 2 - 1 + 1e-3, r() * 1.7 - 0.7, r() * 2 - 1), l = 0.45 + 0.62 * r() ** 0.6, p: N3 = [q[0] + d[0] * q[3] * l, Math.max(0.04, q[1] + d[1] * q[4] * l), q[2] + d[2] * q[3] * l], flower = blooms.length && l > 0.85 && d[1] > -0.2 && r() < o.bloom!.share;
    const ao = (0.3 + 0.7 * smooth(0.5, 1, l)) * (0.6 + 0.4 * smooth(0, 0.6, p[1] / o.high)), out = norm(d[0], d[1] + 0.35, d[2]);
    if (flower) w.spray({ at: [p[0] + d[0] * 0.05, p[1] + d[1] * 0.05, p[2] + d[2] * 0.05], dir: norm(r() - 0.5, r() - 0.5, r() - 0.5), out: norm(d[0], d[1] + 0.4, d[2]), size: o.bloom!.size * (0.7 + r() * 0.6), cell: o.bloom!.cell, quarter: o.bloom!.quarter, tint: vary(pick(blooms, r), r, 0.16), rank: r() * 0.7, ao: 1, flex: 0.4, shine: 0, lie: true, mid: true });
    else w.spray({ at: p, dir: norm(d[0] * 0.8 + (r() - 0.5) * 1.3, d[1] * 0.6 + 0.4 - (o.arch ?? 0) + (r() - 0.5), d[2] * 0.8 + (r() - 0.5) * 1.3), out, size: o.size * (0.65 + r() * 0.65), cell: pick(o.cells, r), tint: vary(pick(tints, r), r, 0.2), rank: r(), ao, flex: 0.25 + 0.3 * l, shine: 0.45 });
  }
  return w.build();
};

export const LEAFY = { ELM, BOX, LAUREL, FIR, PINE, SCALE, OLIVE, PEPPER, TRUMPET };
export type Named = Record<string, number>;
export const nursery = (k: number): { shapes: Shape[]; name: Named; near: number[] } => {
  const name: Named = {}, shapes: Shape[] = [], near: number[] = [], add = (n: string, s: Shape, d: number) => { name[n] = shapes.length; shapes.push(s); near.push(d); };
  const n = (v: number) => Math.round(v * k), deep = ["#a3a978", "#8f9a6a", "#b0b180", "#838f62"], fresh = ["#a5ad70", "#97a268", "#b1b278", "#8a9762"];
  const pink = { puffs: 620, tints: ["#ec94b2", "#e586a6", "#f0a2be", "#dd7a9d", "#f4b2c8"], size: 0.36, young: ["#b89a62", "#a88c56", "#9aa060"] };
  const trumpet = { fork: 2.2, high: 6.2, wide: 4.9, girth: 0.22, limbs: 7, polar: [0.35, 1.2] as [number, number], bark: "#4d433c", cells: ELM, tints: fresh, size: 0.2, sprays: n(11000), wob: 0.5, lift: 0.05, lumps: 0.55, gaps: 0.35, lean: 0.16, bloom: pink };
  add("trumpetA", broad({ ...trumpet, seed: 41, drift: [1.3, 0.2] }), 18);
  add("trumpetB", broad({ ...trumpet, seed: 58, drift: [1.1, -0.5], high: 5.9 }), 18);
  add("shadeA", broad({ seed: 23, fork: 2.5, high: 7.4, wide: 4.5, girth: 0.25, limbs: 6, polar: [0.25, 1.15], bark: "#8d8375", cells: LAUREL, tints: deep, size: 0.35, sprays: n(11500), wob: 0.3, lumps: 0.5, gaps: 0.2, shine: 0.42 }), 9.5);
  add("shadeB", broad({ seed: 77, fork: 2.2, high: 8.2, wide: 4.2, girth: 0.27, limbs: 6, polar: [0.2, 1.05], bark: "#7d7468", cells: LAUREL, tints: ["#949c68", "#838d5e", "#a3a672"], size: 0.33, sprays: n(10500), wob: 0.34, lumps: 0.7, gaps: 0.35, shine: 0.42 }), 9.5);
  add("airy", broad({ seed: 52, fork: 1.75, high: 5.5, wide: 2.35, girth: 0.11, limbs: 5, polar: [0.18, 0.85], bark: "#857b6f", cells: ELM, tints: fresh, size: 0.2, sprays: n(3000), wob: 0.4, lift: 0.09, lumps: 0.9, gaps: 1.9 }), 9.5);
  add("elm", broad({ seed: 12, fork: 2.7, high: 8.4, wide: 3.9, girth: 0.2, limbs: 5, polar: [0.18, 0.8], bark: "#8a8073", cells: ELM, tints: fresh, size: 0.23, sprays: n(9000), wob: 0.32, lift: 0.09, lumps: 0.7, gaps: 1.1 }), 9.5);
  add("olive", broad({ seed: 35, fork: 1.25, high: 4.4, wide: 2.7, girth: 0.17, limbs: 6, stems: 2, polar: [0.35, 1.0], bark: "#91897b", cells: OLIVE, tints: ["#c4cbb4", "#aeb8a0", "#d0d2b8"], size: 0.24, sprays: n(5600), wob: 0.55, lumps: 0.75, gaps: 1.2, twist: 2.2, shine: 0.4 }), 9);
  add("pepper", broad({ seed: 19, fork: 2.0, high: 5.6, wide: 4.6, girth: 0.27, limbs: 6, polar: [0.4, 1.2], bark: "#7c6c5a", cells: PEPPER, tints: ["#858f5a", "#768252", "#929a62"], size: 0.3, sprays: n(4300), wob: 0.45, lumps: 0.45, gaps: 0.7, hang: n(1150), low: 0.3 }), 11);
  const cedar = { bark: "#6d6054", cells: FIR, tints: ["#aebfae", "#9cb0a2", "#bccab4", "#8da396"], droop: 0.6, shape: 0.82, gap: 0.12 };
  add("cedarA", spire({ ...cedar, seed: 6, high: 8.6, wide: 2.9, girth: 0.15, bare: 0.07, count: n(165), size: 0.62, sway: 0.16 }), 21);
  add("cedarB", spire({ ...cedar, seed: 31, high: 11.5, wide: 3.5, girth: 0.2, bare: 0.11, count: n(190), size: 0.72, sway: 0.2, gap: 0.12 }), 21);
  const pine = { bark: "#66503f", tints: ["#aab79a", "#97a88f", "#b4bf9e"] };
  add("pineA", tiered({ ...pine, seed: 9, high: 14.5, wide: 4.1, girth: 0.24, bare: 0.24, tiers: n(15), arms: 6, size: 0.5, sway: 0.3 }), 22);
  add("pineB", tiered({ ...pine, seed: 66, high: 17.5, wide: 3.9, girth: 0.25, bare: 0.17, tiers: n(19), arms: 6, size: 0.5, sway: 0.24 }), 22);
  add("juniper", twisted(14, 3.9, ["#8f9a72", "#7f8b68", "#9ca47a"]), 13);
  add("ball", clipped({ seed: 4, wide: 2.35, high: 4.4, deep: 2.25, stem: 0.9, girth: 0.12, count: n(5200), size: 0.3, cells: LAUREL, tints: ["#93a368", "#82945f", "#a0ab6e"], rough: 0.2, stems: 3 }), 10);
  const box = { tints: ["#768a63", "#6a7e58", "#83966e", "#728457"], size: 0.115 };
  add("box", boxed({ ...box, seed: 8, wide: 2.35, high: 2.2, deep: 2.2, stem: 1.5, girth: 0.085, fan: 0, count: n(4700) }), 13);
  add("boxLow", boxed({ ...box, seed: 18, wide: 1.45, high: 1.35, deep: 1.4, stem: 1.35, girth: 0.06, fan: 0, count: n(2100) }), 12);
  add("boxYard", boxed({ ...box, seed: 28, wide: 2.5, high: 1.5, deep: 2.3, stem: 2.25, girth: 0.12, fan: 1, count: n(4500) }), 13);
  add("shrub", bush({ seed: 5, high: 1.5, wide: 1.1, count: n(1300), size: 0.24, cells: LAUREL, tints: deep }), 10);
  add("tall", bush({ seed: 25, high: 3.6, wide: 1.9, count: n(3000), size: 0.34, cells: LAUREL, tints: ["#8c9664", "#7c875a", "#9a9f6c"] }), 9);
  add("bright", bush({ seed: 15, high: 1.15, wide: 0.95, count: n(2600), size: 0.115, cells: BOX, tints: ["#a3a968", "#929b5e", "#b0b273"] }), 9);
  add("rose", bush({ seed: 45, high: 1.05, wide: 0.75, count: n(1050), size: 0.17, cells: ELM, tints: ["#8c9c66", "#7b8d5e", "#99a46a"], bloom: { tints: ["#e08aa6", "#d96f93", "#efb3c0", "#c94f78"], size: 0.115, share: 0.17, cell: GROVE + 12, quarter: 2 } }), 9);
  add("spread", bush({ seed: 55, high: 0.55, wide: 1.25, count: n(2300), size: 0.16, cells: SCALE, tints: ["#8c9678", "#7d8a6c", "#989f7e"], arch: 0.35 }), 9);
  return { shapes, name, near };
};
export type { Tint };
