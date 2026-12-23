import { pace } from "../../core/pace";
import * as T from "three";

import { WATER_LEVEL } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import { noise, type Soup, type V } from "../moat/kit";
import { pylons } from "./beam";
import { BEAM, Line, smooth } from "./plan";

const WL = WATER_LEVEL;
export const SHORE = new Line(smooth([[238, -288.9], [227.79, -280.2], [215.71, -274.5], [204.79, -274.74], [194.87, -271.52], [184.45, -270.78], [181.72, -275.23], [180.23, -279.93], [178.83, -285.44], [180.48, -291.3], [176.3, -295.01], [170.3, -295.75], [163.8, -294.89], [157.22, -293.56], [148.82, -288.8], [141.5, -283]], 0.4), () => 0);
export const FALL = SHORE.near(180.3, -279.9), WIDE = 3.9, LIP = 1.75;
const step = T.MathUtils.smoothstep, mix = T.MathUtils.lerp;
const TINT = ["#866f55", "#72604c", "#927e63", "#695745", "#806a51", "#82745d", "#8d7254"];

const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
type Block = { n: V[]; d: number[]; at: V; span: number; tint: string; pts: V[]; own: V[]; tris: number[] };

const carve = (at: V, half: V, yaw: number, r: () => number, bevel: number, cuts: number, wild: number, tint: string): Block => {
  const n: V[] = [], d: number[] = [], [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const add = (v: V, gap: number) => { const q = unit([v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]); n.push(q); d.push(gap - bevel); };
  const lean = () => (r() - 0.5) * wild;
  for (let a = 0; a < 3; a++) for (const e of [-1, 1]) { const v: V = [lean(), lean(), lean()]; v[a] = e; add(v, half[a] * (0.92 + r() * 0.12)); }
  for (let i = 0; i < cuts; i++) {
    const e = [0, 1, 2].map(() => (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.55)) as V;
    if (r() < 0.6) e[Math.floor(r() * 3)] *= 0.15;
    if (e[1] < 0 && r() < 0.7) e[1] *= -1;
    const v = unit([e[0] / half[0], e[1] / half[1], e[2] / half[2]]);
    add(v, (Math.abs(v[0]) * half[0] + Math.abs(v[1]) * half[1] + Math.abs(v[2]) * half[2]) * (0.62 + r() * 0.2));
  }
  const faces: { v: V; key: number }[][] = n.map(() => []), pts: V[] = [], own: V[] = [], tris: number[] = [], corner: number[][] = [], slot = new Map<string, number>();
  let corners = 0;
  for (let i = 0; i < n.length; i++) for (let j = i + 1; j < n.length; j++) for (let k = j + 1; k < n.length; k++) {
    const jk = cross(n[j], n[k]), det = dot(n[i], jk);
    if (Math.abs(det) < 1e-4) continue;
    const ki = cross(n[k], n[i]), ij = cross(n[i], n[j]), v = [0, 1, 2].map((a) => (d[i] * jk[a] + d[j] * ki[a] + d[k] * ij[a]) / det) as V;
    if (n.some((q, m) => dot(q, v) > d[m] + 1e-5)) continue;
    for (const f of [i, j, k]) faces[f].push({ v, key: corners });
    corner.push([i, j, k]); corners++;
  }
  const put = (v: V, q: V) => { pts.push([v[0] + q[0] * bevel + at[0], v[1] + q[1] * bevel + at[1], v[2] + q[2] * bevel + at[2]]); own.push(q); return pts.length - 1; };
  const face3 = (a: number, b: number, c3: number, out: V) => { const [p, q, t] = [pts[a], pts[b], pts[c3]], w = cross([q[0] - p[0], q[1] - p[1], q[2] - p[2]], [t[0] - p[0], t[1] - p[1], t[2] - p[2]]); if (dot(w, out) >= 0) tris.push(a, b, c3); else tris.push(a, c3, b); };
  const edges = new Map<string, [number, V][]>();
  faces.forEach((list, f) => {
    if (list.length < 3) return;
    const mid = list.reduce((m, { v }) => [m[0] + v[0] / list.length, m[1] + v[1] / list.length, m[2] + v[2] / list.length] as V, [0, 0, 0] as V), x = unit([list[0].v[0] - mid[0], list[0].v[1] - mid[1], list[0].v[2] - mid[2]]), y = cross(n[f], x);
    const turn = ({ v }: { v: V }) => { const e: V = [v[0] - mid[0], v[1] - mid[1], v[2] - mid[2]]; return Math.atan2(dot(e, y), dot(e, x)); };
    list.sort((a, b) => turn(a) - turn(b));
    const ids = list.map(({ v, key }) => { const id = put(v, n[f]); slot.set(`${f},${key}`, id); return id; }), centre = put(mid, n[f]);
    list.forEach((e, i) => {
      const next = list[(i + 1) % list.length], [lo, hi] = e.key < next.key ? [e.key, next.key] : [next.key, e.key], tag = `${lo},${hi}`;
      face3(centre, ids[i], ids[(i + 1) % list.length], n[f]);
      edges.set(tag, [...(edges.get(tag) ?? []), [f, n[f]]]);
    });
  });
  for (const [tag, pair] of edges) if (pair.length === 2) {
    const [lo, hi] = tag.split(","), [f, g] = pair, out: V = [f[1][0] + g[1][0], f[1][1] + g[1][1], f[1][2] + g[1][2]], [a, b, c3, e] = [slot.get(`${f[0]},${lo}`)!, slot.get(`${f[0]},${hi}`)!, slot.get(`${g[0]},${lo}`)!, slot.get(`${g[0]},${hi}`)!];
    face3(a, b, c3, out); face3(b, e, c3, out);
  }
  corner.forEach((list, key) => { const ids = list.map((f) => slot.get(`${f},${key}`)); if (ids.every((q) => q !== undefined)) face3(ids[0]!, ids[1]!, ids[2]!, unit(list.reduce((m, f) => [m[0] + n[f][0], m[1] + n[f][1], m[2] + n[f][2]] as V, [0, 0, 0] as V))); });
  return { n, d: d.map((v) => v + bevel), at, span: Math.hypot(...half), tint, pts, own, tris };
};

const height = (s: number) => {
  const [x, z] = SHORE.flat(s), high = z < -282 ? mix(3.5, 0.5, step(z < -290 || x < 176 ? 186 - x : 0, 6, 42)) : mix(2.3, 3.7, step(-Math.abs(x - 186), -42, -4));
  return Math.max(0.4, Math.min(3.6, high + (noise(s * 0.33, 3) - 0.5) * 1.7));
};

export const buildRocks = async (k: Soup, low: boolean) => {
  const r = random(19), blocks: Block[] = [], beam: P[] = Array.from({ length: Math.floor(BEAM.length) }, (_, i) => BEAM.flat(i)).filter(([, z]) => z < -262 && z > -310);
  const rock = (x: number, y: number, z: number, half: V, yaw: number, bevel = 0.07, wild = 0.62, tint = TINT[Math.floor(r() * TINT.length)]) => {
    if (beam.some((p) => Math.hypot(p[0] - x, p[1] - z) < 1.9 + half[0])) y = Math.min(y, 3.75 - half[1]);
    blocks.push(carve([x, y, z], half, yaw, r, Math.min(bevel, Math.min(...half) * 0.3), low ? 3 : 6 + Math.floor(r() * 3), wild, tint));
  };
  const on = (s: number, off: number, y: number, half: V, bevel?: number, wild?: number, tint?: string) => { const [x, , z] = SHORE.at(s, off); rock(x, y, z, half, SHORE.yaw(s) + Math.PI / 2 + (r() - 0.5) * 0.9, bevel, wild, tint); };
  for (let s = 0.6; s < SHORE.length;) {
    if (pace.due()) await pace.rest(); 
    const wide = 1.2 + r() ** 1.4 * 2.2, at = s + wide / 2, gap = Math.abs(at - FALL);
    s += wide;
    if (gap < WIDE + 1.1) continue;
    const top = height(at);
    let y = WL - 0.5;
    while (y < top - 0.25) {
      const tall = Math.min(0.65 + r() ** 1.3 * 2.1, Math.max(0.7, top - y + 0.2)), slide = (r() - 0.5) * 1.1;
      on(at + slide, 0.45 + (y - WL) * 0.24 + (r() - 0.5) * 0.7, y + tall / 2, [wide * (0.6 + r() * 0.16), tall * (0.62 + r() * 0.1), 1.05 + r() * 0.4], 0.06 + r() * 0.07);
      y += tall * 0.94;
    }
    if (top > 1) on(at + (r() - 0.5), 2.5 + r() * 0.5, top - 0.55 - r() * 0.5, [wide * 0.62, 0.75 + r() * 0.3, 1.1], 0.1);
    if (top > 1.8 && !low) on(at + (r() - 0.5), 4.2, top - 1.6, [wide * 0.7, 1, 1.2], 0.1);
  }
  const dim = "#463a30";
  for (let u = -WIDE - 0.9; u < WIDE + 0.6; u += 1.15) on(FALL + u, 1.05, (WL + LIP) / 2 - 0.12, [0.82, (LIP - WL) / 2, 1.05], 0.05, 0.12, dim);
  for (let i = 0; i < 8; i++) on(FALL - WIDE - 0.4 + i * 1.2 + (r() - 0.5) * 0.4, 2.45 + r() * 0.4, LIP + 0.25 + r() * 0.35, [0.75 + r() * 0.35, 0.65 + r() * 0.3, 0.8], 0.12);
  for (let i = 0; i < 7; i++) on(FALL - WIDE - 0.2 + i * 1.35 + (r() - 0.5) * 0.5, 3.5 + r() * 0.5, LIP + 1.05 + r() * 0.45, [0.9 + r() * 0.4, 0.8 + r() * 0.25, 0.95], 0.14);
  for (const [u, off, y, a, b, c] of [[WIDE + 1.05, 0.1, 0.1, 0.95, 1.35, 1.35], [WIDE + 1.2, 0.8, 1.9, 0.95, 0.95, 1.1], [-WIDE - 1.75, 0.2, 0, 0.85, 1.2, 1.25], [-WIDE - 1.6, 0.9, 1.75, 0.95, 0.9, 1.1], [WIDE + 0.5, -1, WL, 0.6, 0.5, 0.55], [-WIDE - 1.5, -1.2, WL + 0.05, 0.75, 0.5, 0.6]]) on(FALL + u, off, y, [a, b, c], 0.09);
  for (const p of pylons) if (p.wet && p.z > -300) for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + r() * 0.6, d = 0.78 + r() * 0.3; rock(p.x + Math.cos(a) * d, WL - 0.02, p.z + Math.sin(a) * d, [0.36 + r() * 0.24, 0.16 + r() * 0.16, 0.3 + r() * 0.2], -a, 0.05, 0.5); }
  for (let i = 0; i < 30; i++) { const s = r() * SHORE.length; if (Math.abs(s - FALL) < WIDE + 1.6) continue; const w = 0.35 + r() ** 2 * 0.8; on(s, -1 - r() * 1.1, WL + w * 0.05, [w, w * (0.45 + r() * 0.3), w * (0.6 + r() * 0.4)], 0.06, 0.6); }
  const west = new Line(smooth([[141.5, -283], [137.78, -279.59], [135.82, -274.74], [134.89, -269.66], [135.32, -263.37], [142.7, -251.91], [146.54, -248.94]], 0.5), () => 0);
  for (let i = 0; i < 32; i++) { const [x, , z] = west.at(((i + r()) / 32) * west.length, (r() - 0.4) * 1.1), w = 0.4 + r() ** 2 * 0.9; rock(x, WL + 0.1 + r() * 0.3, z, [w, w * 0.62, w * 0.8], r() * 6.28, 0.07, 0.6); }

  for (const b of blocks) {
    if (pace.due()) await pace.rest();
    const close = blocks.filter((o) => o !== b && Math.hypot(o.at[0] - b.at[0], o.at[1] - b.at[1], o.at[2] - b.at[2]) < o.span + b.span + 0.3);
    const gap = (o: Block, p: V) => { const q: V = [p[0] - o.at[0], p[1] - o.at[1], p[2] - o.at[2]]; let m = -9; for (let i = 0; i < o.n.length; i++) m = Math.max(m, dot(o.n[i], q) - o.d[i]); return m; };
    const away = b.pts.map((p) => close.map((o) => gap(o, p))), ao = b.pts.map((p, i) => { const near = Math.min(0.6, ...away[i]); return mix(0.2, 1, step(near, -0.12, 0.42)) * mix(0.6, 1, step(b.own[i][1], -0.7, 0.2)); });
    const tris: number[] = [];
    for (let i = 0; i < b.tris.length; i += 3) { const t = b.tris.slice(i, i + 3); if (t.every((q) => b.own[q][1] < -0.75) || t.every((q) => b.pts[q][1] < WL - 0.9) || close.some((_, c) => t.every((q) => away[q][c] < -0.03))) continue; tris.push(...t); }
    k.paint({ c: b.tint, vary: 0.22, rough: 0.93 }).mesh(b.pts, b.pts.map(() => [0, 0] as P), tris, null, ao, null, b.own);
  }
  const us: number[] = [];
  for (let s = 0; s <= SHORE.length; s += 1.1) us.push(s);
  k.paint({ c: "#3b3129", vary: 0, rough: 0.95, ao: 0.5 }).sheet(us, [0, 0.4, 0.6, 0.8, 1], (s, v) => { const face = Math.min(1, v / 0.4), back = Math.max(0, (v - 0.4) / 0.6), h = (Math.abs(s - FALL) < WIDE + 1 ? LIP : height(s)) - 0.55; const [x, , z] = SHORE.at(s, 1.2 + back * 5.4); return [x, back > 0 ? h - back ** 1.6 * (h + 0.3) : -1.7 + (h + 1.7) * face, z]; }, { flip: true });
};
