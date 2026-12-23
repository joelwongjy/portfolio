import * as T from "three";

import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import { type Look, type Soup, type V } from "../moat/kit";
import { LOOP } from "./loop";
import { BAND, DECK, depth, forks, Line, margin, NORTH, onDeck, OUTLINE, RING, smooth, SPINE, STAGE } from "./plan";

export const CREAM = "#bdad8f", SLATE = "#4b4f58", GOLD = "#866a4b", STEEL = "#8d9396", PLAIN = [-999, 0] as P;
const DECKTOP = "#8b877b";
const out = (x: number, z: number) => Math.hypot(x - STAGE[0], z - STAGE[1]);

const clip = (ring: P[], x0: number, z0: number, x1: number, z1: number) => {
  let poly = ring;
  for (const [axis, at, side] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]] as const) {
    const old = poly;
    poly = [];
    for (let i = 0; i < old.length; i++) {
      const a = old[i], b = old[(i + 1) % old.length], s = (a[axis] - at) * side, t = (b[axis] - at) * side;
      if (s >= 0) poly.push(a);
      if (s >= 0 !== t >= 0) { const k = s / (s - t); poly.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]); }
    }
  }
  return poly;
};

const sheet = (k: Soup, size: number, top: boolean) => {
  const pts: V[] = [], tops: V[] = [], uv: P[] = [], own: V[] = [], tris: number[] = [], up: number[] = [], ids = new Map<string, number>();
  const run = (x: number, z: number, zone: number): P => (zone === 0 ? [x, z] : zone === 1 ? [z * 1.02, x] : [Math.atan2(x - STAGE[0], z - STAGE[1]) * 11.5, out(x, z)]);
  const put = (x: number, z: number, zone: number) => {
    const r = out(x, z);
    if (r < RING) { x = STAGE[0] + ((x - STAGE[0]) / r) * RING; z = STAGE[1] + ((z - STAGE[1]) / r) * RING; }
    const key = `${x.toFixed(3)},${z.toFixed(3)},${zone}`, old = ids.get(key);
    if (old !== undefined) return old;
    const e = 0.12, slope = (a: number, b: number) => (depth(margin(a, b)) - depth(margin(2 * x - a, 2 * z - b))) / (2 * e), n = new T.Vector3(-slope(x + e, z), -1, -slope(x, z + e)).normalize();
    pts.push([x, DECK - depth(margin(x, z)), z]); tops.push([x, DECK - 0.05, z]); own.push([n.x, n.y, n.z]); uv.push(run(x, z, zone));
    ids.set(key, pts.length - 1);
    return pts.length - 1;
  };
  const xs = OUTLINE.map((p) => p[0]), zs = OUTLINE.map((p) => p[1]);
  for (let x = Math.floor(Math.min(...xs)); x < Math.max(...xs); x += size) for (let z = Math.floor(Math.min(...zs)); z < Math.max(...zs); z += size) {
    const cx = x + size / 2, cz = z + size / 2, d = margin(cx, cz), within = onDeck(cx, cz);
    if (!within && d > size) continue;
    if (out(cx, cz) < RING - size * 0.8) continue;
    const poly = within && d > size ? [[x, z], [x + size, z], [x + size, z + size], [x, z + size]] as P[] : clip(OUTLINE, x, z, x + size, z + size);
    if (poly.length < 3) continue;
    const zone = out(cx, cz) < 13.5 ? 2 : x > 76 ? 0 : 1, id = poly.map(([a, b]) => put(a, b, zone));
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(poly.map(([a, b]) => new T.Vector2(a, b)), [])) {
      const [i, j, l] = [id[a], id[b], id[c]], turn = (pts[j][0] - pts[i][0]) * (pts[l][2] - pts[i][2]) - (pts[j][2] - pts[i][2]) * (pts[l][0] - pts[i][0]);
      if (Math.abs(turn) < 1e-7) continue;
      tris.push(...(turn > 0 ? [i, j, l] : [i, l, j]));
      up.push(...(turn > 0 ? [i, l, j] : [i, j, l]));
    }
  }
  if (!top) k.paint({ c: CREAM, vary: 0, rough: 0.82 }).mesh(pts, uv, tris, null, null, null, own);
  else k.paint({ c: DECKTOP, vary: 0, rough: 0.92 }).mesh(tops, uv, up);
};

const turnOf = (ring: P[]) => ring.reduce((s, p, i) => { const q = ring[(i + 1) % ring.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
const EDGE = new Line(OUTLINE, () => DECK, true), OUT = turnOf(OUTLINE);

const band = (k: Soup, step: number, fine: boolean) => {
  const r = random(5), n = Math.round(EDGE.length / 2.4), run = EDGE.length / n;
  for (let i = 0; i < n; i++) {
    const s0 = i * run, lift = fine ? (r() - 0.5) * 0.014 : 0, proud = fine ? 0.012 + r() * 0.02 : 0.02, count = Math.max(1, Math.round(run / step)), us = Array.from({ length: count + 1 }, (_, j) => s0 + (j * (run - (fine ? 0.018 : 0))) / count);
    const prof: P[] = fine ? [[-0.16, 0.035], [proud, 0.035], [proud + 0.012, 0.02], [proud + 0.012, -0.2], [proud, -BAND], [-0.05, -BAND - 0.012]] : [[-0.1, 0.035], [proud, 0.035], [proud, -BAND]];
    k.paint({ c: SLATE, kind: 1, rough: 0.55, vary: fine ? 0.2 : 0 });
    for (let j = 1; j < prof.length; j++) k.sheet(us, [j - 1, j], (u, v) => EDGE.at(u, -prof[v][0] * OUT, prof[v][1] + lift), { uv: () => PLAIN, flip: OUT < 0 });
  }
};

const ease = (pts: P[], n: number): P[] => new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 0)), false, "centripetal").getPoints(n).map((q) => [q.x, q.y] as P);
const OUTER: P[] = [[0.64, -0.05], [0.53, 0.6], [0.5, 1.1], [0.6, 1.55], [1.02, 2.14], [1.5, 2.52], [2, 2.84], [3, 3.44], [3.9, 3.9], [4.6, 4.22], [5.2, 4.46]];
const INNER: P[] = [[0, 2.34], [0.34, 2.4], [1.05, 2.76], [1.75, 3.27], [2.2, 3.66], [2.4, 3.92], [2.26, 4.07], [2, 4.09]];
export const fork = (k: Soup, line: Line, s: number, reach: number, n: number) => {
  const half = 0.5, stretch = (reach - 0.6) / 4.6, wide = (p: P): P => [p[0] < 0.7 ? p[0] : 0.7 + (p[0] - 0.7) * stretch, p[1]];
  const right = ease(OUTER, n * 2).map(wide), inner = ease(INNER, n).map(([x, y]) => [x * stretch, y] as P);
  const outer: P[] = [...right, ...right.map(([x, y]) => [-x, y] as P).reverse()], hole: P[] = [...inner, ...inner.slice(1).map(([x, y]) => [-x, y] as P).reverse()];
  const at = (p: P, w: number): V => line.at(s + p[0], w, p[1]);
  const wide2 = (y: number) => half * (0.8 + 0.28 * T.MathUtils.smoothstep(y, 0.8, 4));
  const face = [outer, hole].map((l) => l.map(([x, y]) => new T.Vector2(x, y)));
  if (!T.ShapeUtils.isClockWise(face[1])) face[1].reverse();
  if (T.ShapeUtils.isClockWise(face[0])) face[0].reverse();
  const flat = face.flat().map((q) => [q.x, q.y] as P), tris = T.ShapeUtils.triangulateShape(face[0], [face[1]]);
  for (const side of [-1, 1]) k.paint({ c: CREAM, vary: 0.05, rough: 0.75, ao: 0.97 }).mesh(flat.map((q) => at(q, side * wide2(q[1]))), flat.map(() => PLAIN), tris.flatMap(([a, b, c]) => (side < 0 ? [a, b, c] : [a, c, b])));
  for (const [ring, sign] of [[outer.slice(0, right.length), 1], [outer.slice(right.length), 1], [[...hole, hole[0]], -1]] as [P[], number][]) {
    const us = ring.map((_, i) => i);
    k.paint({ c: SLATE, kind: 1, vary: 0.06, rough: 0.7, ao: 0.92 }).sheet(us, [-1, 1], (u, v) => at(ring[u], v * (wide2(ring[u][1]) + 0.012)), { uv: () => PLAIN, flip: sign > 0 });
  }
};

export type Rail = { line: Line; from: number; to: number; off: number; kind: "gold" | "glass"; every: number; light?: boolean };
export const railing = (k: Soup, pane: Soup, o: Rail) => {
  const n = Math.max(1, Math.round((o.to - o.from) / o.every)), run = (o.to - o.from) / n, at = (s: number, up: number) => o.line.at(s, o.off, up), us = Array.from({ length: n * 2 + 1 }, (_, i) => o.from + (i * run) / 2);
  const pipe = (up: number, r: number) => k.sheet((o.light ? [0, 1, 2, 3] : [0, 1, 2, 3, 4, 5]).map((i, _, all) => i / (all.length - 1)), o.light ? us.filter((_, i) => i % 2 === 0) : us, (u, s) => { const a = u * Math.PI * 2; return o.line.at(s, o.off + Math.cos(a) * r, up + Math.sin(a) * r); }, { ring: true, uv: () => PLAIN });
  const gold = o.kind === "gold";
  k.paint({ c: gold ? GOLD : STEEL, kind: 1, rough: gold ? 0.6 : 0.42, vary: 0.05 });
  if (gold) { pipe(1.06, 0.024); pipe(0.6, 0.017); if (!o.light) pipe(0.16, 0.017); } else pipe(0.58, 0.014);
  for (let i = 0; i <= n; i++) {
    const s = o.from + i * run, [x, y, z] = at(s, 0), h = gold ? 1.05 : 0.98, w = gold ? 0.042 : 0.05;
    k.paint({ c: gold ? GOLD : STEEL, kind: 1, rough: gold ? 0.6 : 0.42, vary: 0.12 }).put(x, y, z, o.line.yaw(s), () => { k.box(0, h / 2, 0, w, h, w); if (!o.light) k.box(0, 0.05, 0, w * 2.4, 0.02, w * 2.4); });
    if (!gold && i < n) pane.paint({ c: "#ffffff", vary: 0 }).sheet([s + 0.06, s + run / 2, s + run - 0.06], [0.1, 1.16], (u, v) => o.line.at(u, o.off - Math.sign(o.off) * 0.045, v), { uv: () => PLAIN });
  }
};

const tracks = LOOP.pts.filter((_, i) => i % 2 === 0), clearOf = (x: number, z: number, d: number) => !tracks.some((p) => Math.abs(p[0] - x) < d && Math.hypot(p[0] - x, p[1] - z) < d);
const stretch = (test: (x: number, z: number) => boolean) => {
  const runs: [number, number][] = [];
  let from = -1;
  for (let s = 0; s <= EDGE.length; s += 0.5) { const ok = s < EDGE.length && test(...EDGE.flat(s)); if (ok && from < 0) from = s; if (!ok && from >= 0) { if (s - from > 3) runs.push([from, s - 0.5]); from = -1; } }
  return runs;
};

const lamp = (k: Soup, x: number, z: number) => {
  const y = DECK - depth(margin(x, z)), e = 0.1, n = new T.Vector3(-(depth(margin(x + e, z)) - depth(margin(x - e, z))) / 0.2, -1, -(depth(margin(x, z + e)) - depth(margin(x, z - e))) / 0.2).normalize(), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), n);
  const ring = (r0: number, r1: number, d0: number, d1: number, look: Look) => k.paint(look).sheet(Array.from({ length: 13 }, (_, i) => i / 12), [0, 1], (u, v) => { const a = u * Math.PI * 2, r = v ? r1 : r0, w = new T.Vector3(Math.cos(a) * r, -(v ? d1 : d0), Math.sin(a) * r).applyQuaternion(q); return [x + w.x, y + w.y, z + w.z]; }, { ring: true, uv: () => PLAIN, flip: true });
  ring(0.105, 0.15, 0.022, 0.012, { c: "#b7ab92", kind: 1, vary: 0.1 });
  ring(0.0, 0.105, 0.006, 0.02, { c: "#1c1a17", kind: 1, vary: 0 });
};

const weeds = (k: Soup, x: number, y: number, z: number, size: number, r: () => number) => {
  const n = 9 + Math.floor(r() * 9);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, l = size * (0.45 + r() * 0.75), lean = 0.25 + r() * 0.95, w = 0.008 + r() * 0.012, [dx, dz] = [Math.cos(a), Math.sin(a)], curl = r() * 0.7;
    const spot = (t: number, side: number): V => { const reach = l * lean * t * (1 + curl * t), h = l * t * (1 - lean * 0.35 * t - curl * t * t * 0.9); return [x + dx * reach - dz * side * w * (1.02 - t), y + h, z + dz * reach + dx * side * w * (1.02 - t)]; };
    k.paint({ c: ["#5f6b2e", "#77783c", "#4e5c2a", "#8d8449"][Math.floor(r() * 4)], kind: 1, rough: 0.8, vary: 0.3 }).sheet([-1, 1], [0, 0.35, 0.7, 1], (u, v) => spot(v, u), { uv: () => PLAIN });
  }
};

export const buildDeck = async (k: Soup, pane: Soup, low: boolean, rest: () => Promise<void> | undefined) => {
  const r = random(31);
  await rest();
  sheet(k, low ? 0.7 : 0.45, false);
  await rest();
  sheet(k, 1.5, true);
  await rest();
  band(k, 0.6, true);
  await rest();
  for (const f of forks) fork(k, f.line, f.s, f.reach, low ? 8 : 12);
  await rest();
  for (let x = 79; x < 148; x += 2.62) for (const z of [-173.75, -170.75]) lamp(k, x, z);
  await rest();
  for (let s = 4; s < SPINE.length - 3; s += 2.7) { const [x, , z] = SPINE.at(s, s % 5.4 < 2.7 ? 0.8 : -0.8); await rest(); if (margin(x, z) > 0.4) lamp(k, x, z); }
  await rest();
  for (let a = 0; a < 26; a++) { const t = (a / 26) * Math.PI * 2, [x, z] = [STAGE[0] + Math.sin(t) * 11.2, STAGE[1] + Math.cos(t) * 11.2]; await rest(); if (margin(x, z) > 0.5 && margin(x, z) < 3) lamp(k, x, z); }
  await rest();
  const inset = 0.16 * OUT;
  for (const [a, b] of stretch((x, z) => x < 74.6 && z > -191 && z < -153.5 && clearOf(x, z, 1.05))) railing(k, pane, { line: EDGE, from: a, to: b, off: inset, kind: "glass", every: 1.55 });
  await rest();
  for (const [a, b] of stretch((x, z) => x > 151 && out(x, z) > 10 && clearOf(x, z, 1.1))) railing(k, pane, { line: EDGE, from: a, to: b, off: inset, kind: "gold", every: 1.35 });
  await rest();
  const joints: V[] = [];
  for (let s = 1; s < EDGE.length; s += 2.4) if (r() < 0.55) { const p = EDGE.at(s + r() * 0.2, 0.05 * OUT, 0.02); if (clearOf(p[0], p[2], 1.45)) joints.push(p); }
  await rest();
  for (const [x, y, z] of joints) weeds(k, x, y, z, 0.14 + r() ** 2 * 0.5, r);
  await rest();
  for (const x of [96, 113, 131]) k.paint({ c: "#cfd0cb", kind: 1, rough: 0.5 }).put(x, DECK, -174.2, 0, () => { k.box(0, 0.2, 0, 0.62, 0.3, 0.42, 0.02); k.box(0, 0.05, 0, 0.1, 0.1, 0.3); k.paint({ c: "#15161a", kind: 1 }).box(0, 0.2, -0.215, 0.36, 0.2, 0.01); });
};

export const buildNorth = (k: Soup, pane: Soup, step: number, fine: boolean) => {
  const half = 1.45, prof: P[] = [[-half, 0.03], [-half, -0.26], [-half + 0.5, -0.4], [-0.55, -0.55], [0.55, -0.55], [half - 0.5, -0.4], [half, -0.26], [half, 0.03], [half - 0.12, 0.03], [half - 0.12, -0.05], [-half + 0.12, -0.05], [-half + 0.12, 0.03], [-half, 0.03]];
  const us = Array.from({ length: Math.floor(NORTH.length / step) + 1 }, (_, i) => i * step);
  for (let j = 1; j < prof.length; j++) k.paint({ c: j > 7 ? DECKTOP : "#c9c1ad", vary: 0, rough: 0.85 }).sheet(us, [j - 1, j], (u, v) => NORTH.at(u, prof[v][0], prof[v][1]), { uv: (u, v) => [u, prof[v][0]] });
  if (!fine) return;
  for (const off of [-half + 0.1, half - 0.1]) railing(k, pane, { line: NORTH, from: 32, to: NORTH.length - 12, off, kind: "gold", every: 2.2, light: true });
};
export const northPosts = () => {
  const all: { p: V; yaw: number }[] = [];
  for (let s = 45; s < NORTH.length; s += 13.5) all.push({ p: NORTH.at(s), yaw: NORTH.yaw(s) });
  return all;
};
export const buildPosts = (k: Soup) => {
  for (const { p, yaw } of northPosts()) k.paint({ c: "#cfcab9", rough: 0.85, vary: 0.08 }).put(p[0], 0, p[2], yaw, () => { k.box(0, p[1] / 2 - 0.6, 0, 0.5, p[1] + 0.3, 0.42, 0.03); k.box(0, p[1] - 0.6, 0, 1.7, 0.34, 0.46, 0.03); });
};
export const buildFarDeck = (k: Soup) => {
  sheet(k, 1.6, false);
  band(k, 2.4, false);
  for (const f of forks) fork(k, f.line, f.s, f.reach, 4);
};
