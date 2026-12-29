import { arc, blend, curve, dim, rgb, type Frame, type Mat, type Rgb, type V2, type V3 } from "./kit";

export type Open = { u: number; v: number; w: number; h: number; top?: "flat" | "round" | "seg" };
export type Paint = { body: Rgb; trim: Rgb; accent: Rgb; sash: Rgb; mid: Rgb };
export type Glass = "dark" | "lace" | "parted" | "blind" | "lamp" | "stained" | "fan" | `shop${number}`;
const KIND: Record<string, number> = { dark: 0, lace: 1, parted: 2, blind: 3, lamp: 4, stained: 6, fan: 7 };
export const LEAD = rgb("#6f7577"), IRON = rgb("#2a3030"), GOLD = rgb("#d9a94a"), TAR = rgb("#5d5a55"), ZINC = rgb("#8d9693");

export const outline = (o: Open, g = 0, gb = g): V2[] => {
  const a = o.u - o.w / 2, b = o.u + o.w / 2, t = o.v + o.h;
  if (o.top === "round") return [[a - g, o.v - gb], [b + g, o.v - gb], ...arc(o.u, t - o.w / 2, o.w / 2 + g, 0, Math.PI, 14)];
  if (o.top === "seg") {
    const rise = o.w * 0.17, r = (o.w * o.w / 4 + rise * rise) / (2 * rise), cy = t - r, h = Math.asin(Math.min(1, (o.w / 2 + g) / (r + g)));
    return [[a - g, o.v - gb], [b + g, o.v - gb], ...arc(o.u, cy, r + g, Math.PI / 2 - h, Math.PI / 2 + h, 8)];
  }
  return [[a - g, o.v - gb], [b + g, o.v - gb], [b + g, t + g], [a - g, t + g]];
};

export const wall = (f: Frame, m: Mat, shape: V2[], opens: Open[], c: Rgb, w = 0) => f.flat(m, shape, opens.map((o) => outline(o)), w, c);

const cross = (p: V2[], v: number) => {
  const x: number[] = [];
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; if (a[1] > v !== b[1] > v) x.push(a[0] + ((v - a[1]) / (b[1] - a[1])) * (b[0] - a[0])); }
  return x.sort((a, b) => a - b);
};
export const boards = (f: Frame, shape: V2[], opens: Open[], c: Rgb, size = 0.112, scallop = false) => {
  const vs = shape.map((p) => p[1]), lo = Math.min(...vs), hi = Math.max(...vs), rnd = f.t.rnd, rims = opens.map((o) => outline(o));
  if (scallop) wall(f, "paint", shape, opens, dim(c, 0.5));
  for (let v0 = lo; v0 < hi - 0.004; v0 += size) {
    const v1 = Math.min(hi, v0 + size), a = cross(shape, v0 + 0.002), b = cross(shape, v1 - 0.002), mid = (v0 + v1) / 2;
    if (a.length < 2) continue;
    const top = b.length === a.length ? b : a;
    const gaps = rims.map((r) => cross(r, mid)).filter((x) => x.length === 2).sort((p, q) => p[0] - q[0]);
    for (let k = 0; k + 1 < a.length; k += 2) {
      let runs: [number, number, number, number][] = [[a[k], a[k + 1], top[k], top[k + 1]]];
      for (const [g0, g1] of gaps) runs = runs.flatMap(([p, q, r, s]) => (g1 <= p || g0 >= q ? [[p, q, r, s]] : [[p, g0, r, g0], [g1, q, g1, s]].filter((x) => x[1] - x[0] > 0.01 || x[3] - x[2] > 0.01)) as [number, number, number, number][]);
      for (const [p, q, r, s] of runs) {
        if (scallop) { scales(f, p, q, r, s, v0, v1, c); continue; }
        let x = p;
        while (x < q - 1e-3) {
          let e = x + 1.6 + rnd() * 2.6;
          if (q - e < 0.7) e = q;
          const lip = 0.02 + rnd() * 0.004, back = 0.002, row = Math.floor(rnd() * 8), t0 = (row + 0.13) / 8, t1 = (row + 0.97) / 8, s0 = rnd(), tone = dim(c, 0.955 + rnd() * 0.075), d = (rnd() - 0.5) * 0.004;
          const x0t = x === p ? r : x, x1t = e === q ? s : e, y = v0 + d;
          f.face("clap", [[x, y, lip], [e, y + (rnd() - 0.5) * 0.004, lip], [x1t, v1 + 0.006, back], [x0t, v1 + 0.006, back]], tone, { uv: [[s0, t0], [s0 + (e - x) / 1.1, t0], [s0 + (x1t - x) / 1.1, t1], [s0 + (x0t - x) / 1.1, t1]] });
          f.face("clap", [[x, y, 0], [e, y, 0], [e, y, lip], [x, y, lip]], dim(tone, 0.62), { uv: [[s0, t0], [s0 + 1, t0], [s0 + 1, t0], [s0, t0]] });
          x = e;
        }
      }
    }
  }
};
const scales = (f: Frame, p: number, q: number, r: number, s: number, v0: number, v1: number, c: Rgb) => {
  const wide = 0.13, row = Math.round(v0 / (v1 - v0)), rnd = f.t.rnd, h = v1 - v0;
  for (let u = Math.floor(Math.min(p, r) / wide) * wide + (row % 2) * wide * 0.5; u < Math.max(q, s); u += wide) {
    const a = Math.max(u, Math.min(p, r)), b = Math.min(u + wide - 0.005, Math.max(q, s));
    if (b - a < 0.02 || (a + b) / 2 < Math.min(p, r) + 0.02 || (a + b) / 2 > Math.max(q, s) - 0.02) continue;
    const t = dim(c, 0.9 + rnd() * 0.14), k = Math.floor(rnd() * 8) / 8 + 0.02, m = (a + b) / 2, g = h * 0.55, z = 0.018 + rnd() * 0.004;
    const pts: V3[] = [[m - (b - a) * 0.22, v0 - g * 0.35, z], [m + (b - a) * 0.22, v0 - g * 0.35, z], [b, v0 + g * 0.2, z], [b, v1, 0.003], [a, v1, 0.003], [a, v0 + g * 0.2, z]];
    f.face("clap", pts, t, { uv: pts.map((x) => [x[1] * 0.9 + k, k + (x[0] - a) * 0.5] as V2) });
  }
};

export const slates = (f: Frame, width: (t: number) => [number, number], path: (t: number) => V2, girth: number, tone: (row: number, x: number) => Rgb, size = 0.15, row = 0.115, cut: "square" | "fish" | ((r: number) => boolean) = "square") => {
  const rows = Math.max(2, Math.round(girth / row)), rnd = f.t.rnd;
  for (let j = 0, n = 5; j < n; j++) { const [a, b] = [width(j / n), width((j + 1) / n)], [p, q] = [path(j / n), path((j + 1) / n)], e = 0.012; f.face("slate", [[a[0], p[1] - e, p[0] - e], [a[1], p[1] - e, p[0] - e], [b[1], q[1] - e, q[0] - e], [b[0], q[1] - e, q[0] - e]], dim(tone(0, 0), 0.45)); }
  for (let j = 0; j < rows; j++) {
    const t0 = j / rows, t1 = (j + 1) / rows, [a0, b0] = width(t0), [a1, b1] = width(t1), [w0, v0] = path(t0), [w1, v1] = path(t1), n = Math.max(1, Math.round((b0 - a0) / size)), odd = j % 2 ? 0.5 : 0;
    const l = Math.hypot(w1 - w0, v1 - v0) || 1, ov = (v1 - v0) / l, ow = -(w1 - w0) / l, fish = typeof cut === "function" ? cut(j) : cut === "fish";
    for (let i = 0; i < n + (odd ? 1 : 0); i++) {
      const s0 = Math.max(0, (i - odd) / n), s1 = Math.min(1, (i + 1 - odd) / n), x0 = a0 + (b0 - a0) * s0 + 0.002, x1 = a0 + (b0 - a0) * s1 - 0.002, y0 = a1 + (b1 - a1) * s0, y1 = a1 + (b1 - a1) * s1;
      const z = 0.011 + rnd() * 0.006, c = dim(tone(j, i), 0.8 + rnd() * 0.34), uu = rnd(), uv = rnd(), lo: V3 = [0, v0 + ow * z * 0, w0], up = (x: number, e: number): V3 => [x, v0 + (v1 - v0) * e + (Math.abs(ow) * z) * (1 - e), w0 + (w1 - w0) * e + ov * z * (1 - e)];
      const pts: V3[] = fish ? [up(x0 + (x1 - x0) * 0.27, -0.16), up(x0 + (x1 - x0) * 0.73, -0.16), up(x1, 0.22), [y1, v1, w1], [y0, v1, w1], up(x0, 0.22)] : [up(x0, -0.02 - rnd() * 0.05), up(x1, -0.02 - rnd() * 0.05), [y1, v1, w1], [y0, v1, w1]];
      f.face("slate", pts, c, { uv: pts.map((p) => [uu + (p[0] - x0) * 0.33, uv + (p[1] - lo[1]) * 0.33] as V2) });
      if (!fish) f.face("slate", [[x0, pts[0][1] - 0.012, w0 - 0.004], [x1, pts[1][1] - 0.012, w0 - 0.004], pts[1], pts[0]], dim(c, 0.4), { uv: [[uu, uv], [uu, uv], [uu, uv], [uu, uv]] });
    }
  }
};

export const grime = (f: Frame, u0: number, u1: number, vTop: number, len: number, w: number, a: number, kind: "streak" | "soot" | "damp" = "streak") => {
  const rnd = f.t.rnd, s = rnd() * 0.8, run = (u1 - u0) / 3.2, [t0, t1] = kind === "streak" ? [0.36, 0.64] : kind === "soot" ? [0.03, 0.31] : [0.69, 0.97];
  f.face("grime", [[u0, vTop - len, w + 0.006], [u1, vTop - len, w + 0.006], [u1, vTop, w + 0.006], [u0, vTop, w + 0.006]], [1, 1, 1], { n: [0, 0, 1], uv: [[s, t0], [s + run, t0], [s + run, t1], [s, t1]], a: [a, a, a, a] });
};

export const pane = (f: Frame, o: Open, shape: V2[], w: number, kind: Glass, seed: number, still = false) => {
  const rnd = f.t.rnd, k = still ? 0 : 1, a = (rnd() - 0.5) * 0.1 * k, b = (rnd() - 0.5) * 0.07 * k, l = Math.hypot(a, b, 1), s = f.t.soup("glass"), n = f.dir(a / l, b / l, 1 / l);
  const ids = shape.map(([u, v]) => { const g = f.world(u, v, w); return s.vert(g[0], g[1], g[2], n, (u - o.u) / o.w + 0.5, (v - o.v) / o.h, [1, 1, 1], 1, [seed, KIND[kind] ?? 10 + Number(kind.slice(4)), o.w, o.h]); });
  for (let i = 1; i < shape.length - 1; i++) s.tri(ids[0], ids[i], ids[i + 1]);
};
const clip = (p: V2[], at: number, above: boolean) => {
  const out: V2[] = [];
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], ia = above ? a[1] >= at : a[1] <= at, ib = above ? b[1] >= at : b[1] <= at; if (ia) out.push(a); if (ia !== ib) out.push([a[0] + ((at - a[1]) / (b[1] - a[1])) * (b[0] - a[0]), at]); }
  return out;
};

export type Look = { p: Paint; head?: "plain" | "cap" | "pediment" | "hood" | "arch" | "stone" | "none"; case?: number; proud?: number; deep?: number; sill?: "wood" | "stone" | "corbel" | "none"; cols?: number; colsLow?: number; glass?: Glass; open?: number; casing?: Rgb; streak?: number; mat?: Mat; key?: boolean; print?: string; cheap?: boolean };
const POOL: Glass[] = ["lace", "parted", "blind", "lace", "parted", "blind", "dark", "lamp", "lace", "parted"];
export const sash = (f: Frame, o: Open, l: Look) => {
  const { p } = l, rnd = f.t.rnd, d = l.deep ?? 0.11, seed = rnd(), kind = l.glass ?? POOL[Math.floor(rnd() * POOL.length)], w = -d, mid = o.v + (o.top === "round" ? (o.h - o.w / 2) * 0.62 : o.h * 0.5), b = Math.min(0.055, o.w * 0.075);
  const rim = outline(o), inn = outline(o, -b);
  f.ring("paint", rim, inn, w + 0.055, w + 0.05, w, p.sash);
  const open = l.open ?? 0;
  const low = Math.min(mid - 0.05, o.v + b + open);
  if (!l.cheap || o.h > 0.9) {
    f.box("paint", o.u - o.w / 2 + b * 0.6, o.u + o.w / 2 - b * 0.6, mid - 0.022, mid + 0.026, w - 0.01, w + 0.062, dim(p.sash, 1.04));
    pane(f, o, clip(inn, mid, true), w + 0.012, kind, seed);
    if (open) {
      pane(f, o, clip(clip(inn, mid, false), low, true), w + 0.03, kind, seed);
      pane(f, o, clip(inn, low, false), w - 0.03, "dark", seed, true);
      f.box("paint", o.u - o.w / 2 + b, o.u + o.w / 2 - b, low - 0.05, low + 0.01, w - 0.01, w + 0.045, p.sash);
    } else pane(f, o, clip(inn, mid, false), w + 0.026, kind, seed);
  } else pane(f, o, inn, w + 0.02, kind, seed);
  const bar = 0.011;
  for (const [n, lo, hi, z] of [[l.cols ?? 1, mid, o.v + o.h - b, w + 0.03], [l.colsLow ?? 1, low, mid, w + 0.044]]) for (let i = 1; i < n; i++) {
    const u = o.u + (i / n - 0.5) * (o.w - b * 2), t = o.top === "round" ? Math.min(hi, o.v + o.h - o.w / 2 + Math.sqrt(Math.max(0, (o.w / 2 - b) ** 2 - (u - o.u) ** 2))) : hi;
    f.box("paint", u - bar, u + bar, lo, t, w, z, p.sash, "btd");
  }
};
const bow = (o: Open, g0: number, g1: number): [V2[], V2[]] => {
  const a = outline(o, g0).slice(2), b = outline(o, g1).slice(2);
  return [[...a], [...b]];
};
export const window = (f: Frame, o: Open, l: Look) => {
  const { p } = l, cw = l.case ?? 0.1, cp = l.proud ?? 0.035, c = l.casing ?? p.trim, m = l.mat ?? "paint", d = l.deep ?? 0.11, a = o.u - o.w / 2, b = o.u + o.w / 2, t = o.v + o.h, head = l.head ?? "cap", rnd = f.t.rnd;
  if (cw) { f.ring(m, outline(o, cw, 0), outline(o, 0, 0), cp, 0, -d, c); } else f.ring(m, outline(o, 0.001, 0), outline(o, 0, 0), 0.001, 0, -d, c);
  sash(f, o, l);
  if (l.sill !== "none") {
    const s = l.sill ?? "wood", over = cw + 0.05, sc = s === "stone" ? c : dim(c, 0.97), sm: Mat = s === "stone" ? "stone" : m;
    f.side(sm, [[-d, o.v - 0.02], [cp + 0.075, o.v - 0.045], [cp + 0.075, o.v - 0.005 - 0.02], [-d, o.v + 0.012]], a - over, b + over, sc);
    f.box(sm, a - cw, b + cw, o.v - 0.13, o.v - 0.03, 0, cp + 0.012, sc);
    if (s === "corbel") for (const u of [a - cw + 0.05, b + cw - 0.05]) f.side(m, [[0, o.v - 0.26], [cp + 0.02, o.v - 0.22], [cp + 0.055, o.v - 0.1], [cp + 0.055, o.v - 0.04], [0, o.v - 0.04]], u - 0.035, u + 0.035, sc);
  }
  const k = l.streak ?? 0.5;
  if (k) { grime(f, a - cw - 0.08, b + cw + 0.08, o.v - 0.13, 0.55 + rnd() * 0.5, 0.022, k); }
  if (head === "plain") f.box(m, a - cw, b + cw, t + (o.top && o.top !== "flat" ? cw : 0), t + cw + 0.02, 0, cp + 0.012, c);
  if (head === "cap" || head === "pediment") {
    const y = t + cw, x0 = a - cw - 0.04, x1 = b + cw + 0.04;
    f.box(m, a - cw, b + cw, y - 0.005, y + 0.11, 0, cp + 0.004, dim(c, 0.96));
    f.box(m, a - cw + 0.09, b + cw - 0.09, y + 0.03, y + 0.08, 0, cp + 0.014, p.accent);
    f.sweep(m, [[x0, 0], [x0, cp], [x1, cp], [x1, 0]].reverse().map(([u, w]) => [u, w] as V2).reverse(), [[0, y + 0.1], [0.018, y + 0.1], ...curve(0.02, y + 0.12, 0.085, y + 0.165, "cyma", 3), [0.095, y + 0.165], [0.095, y + 0.185], [0, y + 0.205]], c);
    for (const u of [a - cw + 0.035, b + cw - 0.035]) f.side(m, [[0, y - 0.14], [cp + 0.012, y - 0.13], [cp + 0.03, y - 0.05], [cp + 0.075, y + 0.03], [cp + 0.08, y + 0.1], [0, y + 0.1]], u - 0.032, u + 0.032, c);
    if (head === "pediment") {
      const h = (x1 - x0) * 0.24, y2 = y + 0.19, um = (x0 + x1) / 2, e = 0.09;
      f.slab(m, [[x0, y2], [x1, y2], [um, y2 + h]], 0, cp + 0.02, dim(p.mid, 1));
      for (const s of [-1, 1]) { const x = s < 0 ? x0 - 0.06 : x1 + 0.06; const q: V2[] = s < 0 ? [[x, y2], [x + 0.07, y2], [um, y2 + h], [um, y2 + h + e]] : [[x - 0.07, y2], [x, y2], [um, y2 + h + e], [um, y2 + h]]; f.slab(m, q, 0, cp + 0.09, c); }
      f.lathe(m, um, cp + 0.03, [[0.045, 0], [0.04, 0.02], [0, 0.03]].map(([r, v]) => [r, v] as V2), 8, p.accent, y2 + h * 0.33, 0.4);
    }
  }
  if (head === "hood" || head === "arch" || head === "stone") {
    const [i0, i1] = head === "stone" ? [0.002, 0.2] : [cw, cw + 0.09], [A, B] = bow(o, i1, i0), z = head === "stone" ? 0.028 : cp + 0.05;
    if (head === "stone") {
      const n = A.length - 1;
      for (let i = 0; i < n; i++) { const s = 0.06, L = (x: V2, y: V2, q: number): V2 => [x[0] + (y[0] - x[0]) * q, x[1] + (y[1] - x[1]) * q], tone = dim(c, 0.9 + rnd() * 0.16), out = i % 2 ? 0.03 : 0; const q: V2[] = [L(A[i], A[i + 1], s), L(A[i], A[i + 1], 1 - s), L(B[i], B[i + 1], 1 - s), L(B[i], B[i + 1], s)]; f.slab("stone", q, 0, z + out * 0.3, tone); }
    } else {
      const [q, r] = bow(o, i1 + 0.045, i1 - 0.02);
      f.ring(m, A, B, z, 0, 0, c, false);
      f.ring(m, q, r, z + 0.035, 0, z, dim(c, 1.03), false);
      for (const u of [a - cw - 0.045, b + cw + 0.045]) { const y = o.top === "flat" || !o.top ? t : A[0][1]; f.side(m, [[0, y - 0.2], [0.03, y - 0.19], [0.05, y - 0.1], [z + 0.04, y - 0.05], [z + 0.045, y + 0.01], [0, y + 0.01]], u - 0.055, u + 0.055, c); }
    }
    if (l.key !== false) { const y = t + (head === "stone" ? 0.02 : cw - 0.03), h = head === "stone" ? 0.24 : 0.2; f.slab(m === "paint" ? m : "stone", [[o.u - 0.045, y], [o.u + 0.045, y], [o.u + 0.075, y + h], [o.u - 0.075, y + h]], 0, z + 0.07, head === "stone" ? c : p.accent === c ? c : dim(c, 1.04)); }
  }
};

export const scroll = (h: number, d: number): V2[] => {
  const top: V2[] = [[0, 0], [0, -h], [d * 0.16, -h]];
  return [...top, [d * 0.3, -h * 0.95], [d * 0.34, -h * 0.84], [d * 0.24, -h * 0.72], [d * 0.3, -h * 0.56], [d * 0.52, -h * 0.44], [d * 0.84, -h * 0.4], [d, -h * 0.28], [d * 0.98, -h * 0.13], [d * 0.9, -h * 0.08], [d * 0.9, 0]];
};
export const bracket = (f: Frame, u: number, vt: number, h: number, d: number, w: number, c: Rgb, face?: Rgb, w0 = 0, m: Mat = "paint") => {
  f.side(m, scroll(h, d).map(([x, y]) => [x + w0, y + vt] as V2), u - w / 2, u + w / 2, c, dim(c, 0.98));
  if (face) for (const s of [-1, 1]) { const x = u + (s * (w + 0.008)) / 2, q: V3[] = [[x, vt - h * 0.32, w0 + d * 0.3], [x, vt - h * 0.32, w0 + d * 0.74], [x, vt - h * 0.12, w0 + d * 0.74], [x, vt - h * 0.12, w0 + d * 0.3]]; f.face(m, s < 0 ? q : q.reverse(), face); }
  f.lathe(m, u, w0 + d * 0.22, [[0, -0.05], [0.022, -0.035], [0.028, -0.01], [0.012, 0.01]], 6, face ?? c, vt - h);
};

export const runs = (f: Frame, path: V2[]) => path.slice(1).map((q, i) => { const p = path[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return f.at(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), l); });
export type Crown = { h?: number; d?: number; frieze?: Rgb; trim: Rgb; accent: Rgb; brackets?: number; pair?: boolean; dentils?: number; bulbs?: number; panels?: boolean; soot?: number; cap?: Rgb; bh?: number };
export const cornice = (f: Frame, path: V2[], v: number, o: Crown) => {
  const h = o.h ?? 0.7, d = o.d ?? 0.42, c = o.trim, fr = o.frieze ?? dim(c, 0.95), y1 = v + h * 0.12, y2 = v + h * 0.64, y3 = v + h * 0.76, y4 = v + h;
  f.sweep("paint", path, [[0, v - 0.03], [0.03, v - 0.03], [0.045, v], [0.05, v + 0.03], [0.03, y1 - 0.01], [0.025, y1]], c);
  f.sweep("paint", path, [[0.012, y1], [0.012, y2]], fr, false, false);
  f.sweep("paint", path, [[0.012, y2], ...curve(0.02, y2, 0.075, y2 + h * 0.07, "ovolo", 3), [0.08, y3 - 0.01]], c, false, false);
  f.sweep("paint", path, [[0.08, y3 - 0.012], [d * 0.86, y3 - 0.012]], dim(c, 0.9), false, false);
  f.sweep("paint", path, [[d * 0.86, y3 - 0.03], [d * 0.88, y3 - 0.03], [d * 0.88, y3 + h * 0.08], [d * 0.9, y3 + h * 0.08], ...curve(d * 0.9, y3 + h * 0.09, d, y4 - 0.03, "cyma", 5), [d + 0.01, y4 - 0.03], [d + 0.01, y4 - 0.005]], c, false, true);
  f.sweep("paint", path, [[d + 0.012, y4 - 0.006], [d * 0.4, y4 + 0.02], [-0.12, y4 + 0.035]], o.cap ?? LEAD, false, false);
  for (const s of runs(f, path)) {
    const L = s.len;
    if (L < 0.12) continue;
    if (o.dentils) { const n = Math.max(1, Math.round(L / o.dentils)), g = L / n; for (let i = 0; i < n; i++) s.box("paint", (i + 0.24) * g, (i + 0.76) * g, y2 - 0.052, y2 + 0.004, 0.01, 0.062, c, "bt"); }
    if (o.brackets) {
      const n = Math.max(1, Math.round(L / o.brackets)), g = L / n, bw = Math.min(0.1, g * 0.24), bh = o.bh ?? (y3 - y1) * 0.98;
      for (let i = 0; i <= n; i++) for (const e of o.pair ? [-0.09, 0.09] : [0]) { const u = Math.min(L - bw * 0.7, Math.max(bw * 0.7, i * g + e)); if (o.pair && (i * g + e < 0 || i * g + e > L)) continue; bracket(s, u, y3 - 0.012, bh, d * 0.8, bw, c, o.accent, 0.012); }
      if (o.panels) for (let i = 0; i < n; i++) { const a = i * g + bw * 0.5 + (o.pair ? 0.2 : 0.1), b = (i + 1) * g - bw * 0.5 - (o.pair ? 0.2 : 0.1); if (b - a > 0.08) { s.ring("paint", [[a, y1 + 0.05], [b, y1 + 0.05], [b, y2 - 0.08], [a, y2 - 0.08]], [[a + 0.022, y1 + 0.072], [b - 0.022, y1 + 0.072], [b - 0.022, y2 - 0.102], [a + 0.022, y2 - 0.102]], 0.03, 0.012, 0.012, c); s.quad("paint", a + 0.02, b - 0.02, y1 + 0.07, y2 - 0.1, 0.014, o.accent); } }
    }
    if (o.bulbs) { const n = Math.max(1, Math.round(L / o.bulbs)); for (let i = 0; i <= n; i++) s.bulb(Math.min(L - 0.03, Math.max(0.03, (i * L) / n)), y3 - 0.055, d * 0.8); }
    if (o.soot !== 0) grime(s, 0, L, v - 0.03, 0.75, 0.024, (o.soot ?? 0.5), "soot");
  }
};
export const belt = (f: Frame, path: V2[], v: number, h: number, d: number, c: Rgb, streak = 0.35, m: Mat = "paint") => {
  f.sweep(m, path, [[0, v], [d * 0.4, v], [d * 0.45, v + h * 0.3], ...curve(d * 0.5, v + h * 0.35, d, v + h * 0.75, "cyma", 3), [d, v + h * 0.88], [0, v + h]], c);
  if (streak) for (const s of runs(f, path)) grime(s, 0, s.len, v, 0.4, 0.012, streak);
};

export const quoins = (f: Frame, u: number, side: 1 | -1, v0: number, v1: number, c: Rgb, m: Mat = "stone", h = 0.27, w = [0.42, 0.28]) => {
  const n = Math.round((v1 - v0) / h), g = (v1 - v0) / n;
  for (let i = 0; i < n; i++) { const l = w[i % 2], a = side > 0 ? u : u - l; f.box(m, a, a + l, v0 + i * g + 0.006, v0 + (i + 1) * g - 0.006, -0.02, 0.03, dim(c, 0.92 + f.t.rnd() * 0.13)); }
};
export const pilaster = (f: Frame, u: number, w: number, v0: number, v1: number, c: Rgb, accent: Rgb, d = 0.07) => {
  const a = u - w / 2, b = u + w / 2;
  f.box("paint", a, b, v0, v1, 0, d, c, "btd");
  f.box("paint", a - 0.03, b + 0.03, v0, v0 + 0.16, 0, d + 0.03, c);
  f.ring("paint", [[a + 0.05, v0 + 0.26], [b - 0.05, v0 + 0.26], [b - 0.05, v1 - 0.36], [a + 0.05, v1 - 0.36]], [[a + 0.075, v0 + 0.285], [b - 0.075, v0 + 0.285], [b - 0.075, v1 - 0.385], [a + 0.075, v1 - 0.385]], d + 0.018, d, d, dim(c, 1.03));
  f.quad("paint", a + 0.07, b - 0.07, v0 + 0.28, v1 - 0.38, d + 0.003, accent);
  f.sweep("paint", [[a, 0], [a, d], [b, d], [b, 0]], [[0, v1 - 0.27], [0.018, v1 - 0.27], [0.018, v1 - 0.24], [0.004, v1 - 0.22], [0.004, v1 - 0.13], ...curve(0.01, v1 - 0.12, 0.05, v1 - 0.04, "cove", 3), [0.055, v1]], c);
};
export const vase: V2[] = [[0.05, 0], [0.05, 0.05], [0.03, 0.07], [0.05, 0.17], [0.056, 0.25], [0.03, 0.42], [0.022, 0.6], [0.036, 0.66], [0.026, 0.72], [0.05, 0.93], [0.05, 1]];
export const balustrade = (f: Frame, path: V2[], v: number, h: number, c: Rgb, gap = 0.17, ends = true, seg = 7) => {
  f.sweep("paint", path, [[-0.07, v], [0.07, v], [0.07, v + 0.07], [0.05, v + 0.09], [-0.05, v + 0.09], [-0.07, v + 0.07], [-0.07, v]], c);
  f.sweep("paint", path, [[-0.05, v + h - 0.1], [0.05, v + h - 0.1], [0.08, v + h - 0.06], [0.08, v + h - 0.02], [0.03, v + h], [-0.03, v + h], [-0.08, v + h - 0.02], [-0.08, v + h - 0.06], [-0.05, v + h - 0.1]], c);
  for (const s of runs(f, path)) {
    const n = Math.round(s.len / gap), k = h - 0.18;
    for (let i = ends ? 1 : 0; i < n; i++) s.lathe("paint", (i * s.len) / n, 0, vase.map(([r, y]) => [r, y * k] as V2), seg, dim(c, 0.95 + f.t.rnd() * 0.06), v + 0.085);
  }
};
export const urn = (f: Frame, u: number, v: number, w: number, h: number, c: Rgb, m: Mat = "paint") => f.lathe(m, u, w, [[0.16, 0], [0.16, 0.06], [0.07, 0.1], [0.05, 0.2], [0.12, 0.28], [0.19, 0.42], [0.2, 0.55], [0.13, 0.62], [0.15, 0.68], [0.07, 0.74], [0.04, 0.84], [0.055, 0.9], [0, 1]].map(([r, y]) => [r * h, y * h] as V2), 9, c, v);
export const finial = (f: Frame, u: number, v: number, w: number, h: number, c: Rgb, m: Mat = "iron") => f.lathe(m, u, w, [[0.09, 0], [0.05, 0.06], [0.025, 0.2], [0.07, 0.3], [0.075, 0.36], [0.03, 0.44], [0.016, 0.7], [0.03, 0.74], [0.012, 0.8], [0, 1]].map(([r, y]) => [r * h, y * h] as V2), 7, c, v);
export const post = (f: Frame, u: number, w: number, v: number, h: number, s: number, c: Rgb, top: "ball" | "urn" | "cap" = "ball") => {
  f.box("paint", u - s / 2, u + s / 2, v, v + h, w - s / 2, w + s / 2, c, "");
  f.box("paint", u - s / 2 - 0.03, u + s / 2 + 0.03, v + h - 0.03, v + h + 0.035, w - s / 2 - 0.03, w + s / 2 + 0.03, c, "");
  if (top === "ball") f.lathe("paint", u, w, [[0.3, 0], [0.3, 0.1], [0.12, 0.2], [0.42, 0.5], [0.46, 0.72], [0.34, 0.98], [0.1, 1.12], [0, 1.4]].map(([r, y]) => [r * s, y * s] as V2), 8, c, v + h + 0.035);
  if (top === "urn") urn(f, u, v + h + 0.03, w, s * 2.1, c);
};
export const cresting = (f: Frame, path: V2[], v: number, h: number, c = IRON) => {
  for (const s of runs(f, path)) {
    const g = 0.24, n = Math.max(1, Math.round(s.len / g)), k = s.len / n, t = 0.009, b = "td";
    for (const y of [0.03, h * 0.62]) s.box("iron", 0, s.len, v + y, v + y + 0.018, -t, t, c, "");
    for (let i = 0; i <= n; i++) {
      const u = i * k;
      s.box("iron", u - 0.008, u + 0.008, v, v + h * 0.85, -0.008, 0.008, c, b);
      s.lathe("iron", u, 0, [[0, -0.012], [0.02, 0.02], [0, h * 0.2]], 4, c, v + h * 0.82);
      if (i < n) for (const m of [1, -1]) { const r = Math.min(k * 0.36, h * 0.22), q = arc(u + k / 2, v + h * 0.34, r, 0, Math.PI * 2, 8), e = arc(u + k / 2, v + h * 0.34, r - 0.014, 0, Math.PI * 2, 8); if (m > 0) s.ring("iron", q, e, 0.004, 0.004, 0.004, c, false); else s.at(s.len, 0, 0, Math.PI).ring("iron", q.map(([x, y]) => [s.len - x + s.len * 0, y] as V2).reverse(), e.map(([x, y]) => [s.len - x, y] as V2).reverse(), 0.004, 0.004, 0.004, c, false); }
    }
  }
};
const RED = rgb("#a3282b"), WHITE = rgb("#e9e2d2"), BLUE = rgb("#25365f");
export const fan = (f: Frame, u: number, v: number, w: number, r: number) => {
  const n = 28, rings = [0.1, 0.36, 0.42, 0.68, 0.72, 1], cols = [BLUE, BLUE, WHITE, WHITE, RED], ph = f.t.rnd() * 6, fade = 0.9 + f.t.rnd() * 0.12;
  const at = (i: number, k: number): V3 => { const a = Math.PI + (i / n) * Math.PI, q = rings[k] * r, sag = 1 + 0.06 * Math.sin((i / n) * Math.PI); return [u + Math.cos(a) * q, v + Math.sin(a) * q * sag * 0.94, w + 0.03 + (i % 2 ? 0.034 : -0.012) * (0.4 + rings[k]) * (r / 0.55) + 0.05 * Math.sin((i / n) * Math.PI) * rings[k]]; };
  for (let k = 0; k < 5; k++) for (let i = 0; i < n; i++) f.face("cloth", [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)], dim(cols[k], fade * (i % 2 ? 1 : 0.86)), { e: [k, k + 1, k + 1, k].map((q) => [ph, rings[q] * 0.5, 0, 0]) });
  f.box("paint", u - r - 0.02, u + r + 0.02, v - 0.03, v + 0.03, w - 0.02, w + 0.06, WHITE);
  for (let i = 0; i < 5; i++) { const a = Math.PI * (1.14 + i * 0.18), x = u + Math.cos(a) * r * 0.24, y = v + Math.sin(a) * r * 0.24, s = r * 0.045; f.face("cloth", [[x - s, y, w + 0.075], [x, y - s, w + 0.075], [x + s, y, w + 0.075], [x, y + s, w + 0.075]], WHITE, { n: [0, 0, 1], e: [0, 0, 0, 0].map(() => [ph, 0.1, 0, 0]) }); }
};
export const swag = (f: Frame, u0: number, u1: number, v: number, w: number, drop: number) => {
  const n = 22, rows = 9, ph = f.t.rnd() * 6, at = (i: number, k: number): V3 => { const t = i / n, s = 4 * t * (1 - t), q = k / rows; return [u0 + (u1 - u0) * t + Math.sin(q * 9 + i) * 0.004, v - s * drop * (0.35 + 0.65 * q) - q * drop * (0.24 + 0.2 * s), w + 0.02 + Math.sin(q * Math.PI * 5) * 0.028 * (0.3 + s) + s * 0.05 * q]; };
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) f.face("cloth", [at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k)], dim(k < 3 ? BLUE : k < 6 ? WHITE : RED, k % 2 ? 1 : 0.88), { e: [k + 1, k + 1, k, k].map((q) => [ph + i * 0.2, (q / rows) * 0.7, 0, 0]) });
  for (const u of [u0, u1]) for (let i = 0; i < 6; i++) { const x = u + (i - 2.5) * 0.022, z = w + (i % 2 ? 0.045 : 0.012); f.face("cloth", [[x, v - drop * 1.35 - i * 0.012, z], [x + 0.022, v - drop * 1.35, z + (i % 2 ? -0.03 : 0.03)], [x + 0.022, v, z + (i % 2 ? -0.03 : 0.03)], [x, v, z]], i < 2 ? RED : i < 4 ? WHITE : BLUE, { e: [0.6, 0.6, 0, 0].map((q) => [ph, q, 0, 0]) }); }
};
export const flagpole = (f: Frame, u: number, v: number, w: number, h: number, kind: "stripes" | "pennant", size = 1) => {
  f.lathe("paint", u, w, [[0.05, 0], [0.05, 0.12], [0.035, 0.14], [0.022, h]], 7, rgb("#e6e0d0"), v);
  f.lathe("gold", u, w, [[0, -0.05], [0.05, 0], [0.055, 0.04], [0.035, 0.085], [0, 0.1]], 8, GOLD, v + h);
  const L = 1.7 * size, H = 0.92 * size, n = 18, rows = kind === "stripes" ? 13 : 6, ph = f.t.rnd() * 6, top = v + h - 0.12;
  const at = (i: number, k: number): V3 => { const t = i / n, taper = kind === "pennant" ? 1 - t * 0.72 : 1; return [u + t * L * 0.9, top - H / 2 + (0.5 - k / rows) * H * taper - t * t * 0.42 * size, w + Math.sin(t * 6.5) * 0.09 * t * size]; };
  for (let k = 0; k < rows; k++) for (let i = 0; i < n; i++) {
    const c = kind === "stripes" ? (i < 7 && k < 7 ? BLUE : k % 2 ? WHITE : RED) : i < 5 ? BLUE : k < 2 ? RED : k < 4 ? WHITE : RED;
    f.face("cloth", [at(i, k + 1), at(i + 1, k + 1), at(i + 1, k), at(i, k)], c, { e: [i, i + 1, i + 1, i].map((q) => [ph + q * 0.42, 0, (q / n) * size, 0]) });
  }
};
export const pigeon = (f: Frame, u: number, v: number, w: number, turn: number) => {
  const s = f.at(u, v, w, turn), c = blend(rgb("#6b7078"), rgb("#a49e96"), f.t.rnd() * 0.7), d = dim(c, 0.55);
  const body = s.at(0, 0.075, 0);
  const blob = (x: number, y: number, rx: number, ry: number, rz: number, tilt: number, col: Rgb) => { const ct = Math.cos(tilt), st = Math.sin(tilt), P = (a: number, b: number): V3 => { const px = Math.cos(a) * rx, q = Math.sin(a), py = Math.cos(b) * q * ry, pz = Math.sin(b) * q * rz; return [x + px * ct - py * st, y + px * st + py * ct, pz]; }; for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const a0 = (i / 5) * Math.PI, a1 = ((i + 1) / 5) * Math.PI, b0 = (j / 6) * Math.PI * 2, b1 = ((j + 1) / 6) * Math.PI * 2; body.face("paint", [P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1)], col); } };
  blob(0, 0, 0.1, 0.055, 0.058, 0.35, c);
  blob(0.085, 0.085, 0.032, 0.03, 0.028, 0, rgb("#3f5a56"));
  blob(-0.12, -0.03, 0.07, 0.012, 0.032, 0.2, d);
  body.face("paint", [[0.112, 0.08, 0.008], [0.112, 0.08, -0.008], [0.138, 0.074, 0]], rgb("#4a4440"), { n: [0, 1, 0] });
  for (const z of [-0.022, 0.022]) s.box("paint", -0.004, 0.004, 0, 0.035, z - 0.004, z + 0.004, rgb("#9a4a40"), "");
};
export const chimney = (f: Frame, u: number, v: number, w: number, h: number, c: Rgb, s = 0.62) => {
  f.box("brick", u - s / 2, u + s / 2, v, v + h, w - 0.23, w + 0.23, c, "");
  f.box("brick", u - s / 2 - 0.05, u + s / 2 + 0.05, v + h - 0.28, v + h - 0.12, w - 0.28, w + 0.28, dim(c, 0.92), "");
  f.box("stone", u - s / 2 - 0.08, u + s / 2 + 0.08, v + h - 0.12, v + h, w - 0.31, w + 0.31, rgb("#a89f90"), "");
  for (const x of [-0.16, 0.16]) f.lathe("brick", u + x, w, [[0.1, 0], [0.085, 0.22], [0.105, 0.26], [0.1, 0.31], [0.05, 0.3]], 8, rgb("#a8644a"), v + h);
};
export const awning = (f: Frame, u0: number, u1: number, v: number, d: number, h: number, cols: [Rgb, Rgb], w0 = 0, stripe = 0.17) => {
  const n = Math.max(2, Math.round((u1 - u0) / stripe)), g = (u1 - u0) / n, ph = f.t.rnd() * 6;
  for (let i = 0; i < n; i++) {
    const a = u0 + i * g, b = a + g, c = dim(cols[i % 2], 0.95 + f.t.rnd() * 0.06), e = [0, 0, 0, 0].map(() => [ph, 0.02, 0, 0]), z = w0 + d;
    f.face("cloth", [[a, v - h, z], [b, v - h, z], [b, v, w0], [a, v, w0]], c, { e });
    f.face("cloth", [[a, v - h, z], [a + g * 0.15, v - h - 0.11, z + 0.004], [a + g * 0.5, v - h - 0.145, z + 0.006], [b - g * 0.15, v - h - 0.11, z + 0.004], [b, v - h, z]].reverse() as V3[], c, { n: [0, 0, 1], e: [0, 0.3, 0.3, 0.3, 0].map((q) => [ph + i * 0.3, q, 0, 0]) });
  }
  for (const u of [u0, u1]) f.face("cloth", [[u, v - h, w0], [u, v - h, w0 + d], [u, v, w0]], cols[0], { e: [0, 0, 0].map(() => [0, 0, 0, 0]) });
  f.box("iron", u0, u1, v - h - 0.01, v - h + 0.012, w0 + d - 0.02, w0 + d, IRON, "");
};
