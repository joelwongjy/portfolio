import * as T from "three";

import { pace } from "../../core/pace";
import { add, M, type Kit, type Q } from "./kit";
import { frame, HEART, LENGTH, LOW, point, S, SHIFT, type V } from "./path";

const m = new T.Matrix4(), v = new T.Vector3();
export const local = (s: number, x: number, y: number, z = 0): V => { frame(s, m); return v.set(x, y, z).applyMatrix4(m).toArray() as V; };
const span = (a: number, b: number, step: number) => { const n = Math.max(1, Math.round((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n); };
export const GAUGE = 0.5, PIT = -4.7;

export const track = async (k: Kit, low: boolean) => {
  if (pace.due()) await pace.rest(); const steel = { c: "#5c6f8c", rough: 0.35, mode: M.rail }, ss = span(0, LENGTH, low ? 0.9 : 0.55);
  if (pace.due()) await pace.rest(); k.use(steel); for (const e of [-1, 1]) k.pipe(ss.map((s) => local(s, e * GAUGE, -0.05)), 0.055, 6);
  if (pace.due()) await pace.rest(); k.use({ ...steel, c: "#3f4c62" }); k.pipe(ss.map((s) => local(s, 0, -0.42)), 0.1, 6);
  if (pace.due()) await pace.rest(); for (const s of span(0, LENGTH - 0.75, low ? 1.1 : 0.75)) { for (const e of [-1, 1]) k.bar(local(s, e * GAUGE, -0.08), local(s, 0, -0.4), 0.05); if (!low) k.quad(local(s, -0.42, -0.13, -0.13), local(s, 0.42, -0.13, -0.13), local(s, 0.42, -0.13, 0.13), local(s, -0.42, -0.13, 0.13), { cell: 9 }); }
  if (pace.due()) await pace.rest(); const P = span(S.oneTop, LENGTH, 0.5).map((s) => ({ s, p: point(s) }));
  if (pace.due()) await pace.rest(); k.use({ c: "#39465a", rough: 0.5, mode: M.rail });
  if (pace.due()) await pace.rest(); for (let s = S.oneTop + 2; s < S.home; s += low ? 13 : 8.5) for (const e of s > S.two - 1 && s < S.twoTop + 1 ? [] : [-1, 1]) {
    if (pace.due()) await pace.rest();
    const a = local(s, e * 0.1, -0.5), foot: V = [a[0] + (a[0] / 20) * 0.2, PIT, a[2]], clear = P.every((q) => Math.abs(q.s - s) < 4 || q.p.y > a[1] || Math.min(Math.hypot(q.p.x - a[0], q.p.z - a[2]), Math.hypot(q.p.x - foot[0] - e * 0.25, q.p.z - foot[2])) > (q.s > S.home - 1 ? 2.5 : 1.7));
    if (!clear || a[1] < PIT + 0.7 || (Math.abs(a[0]) < 18.4 && a[2] < 65.6)) continue; k.pipe([a, [foot[0] + e * 0.25, foot[1], foot[2]]], 0.075, 6);
  }
  if (pace.due()) await pace.rest(); k.use({ c: "#7a7d85", rough: 0.4 }); for (const [a, b] of [[S.one - 1, S.oneTop + 0.5], [S.two - 1, S.twoTop + 0.5], [S.three - 1, S.top]]) for (const s of span(a, b, 0.4)) k.bar(local(s, 0, -0.16, -0.12), local(s, 0, -0.16, 0.12), 0.07, 0.03);
};

const ribs = (k: Kit, from: number, to: number, sec: Q[], look: Parameters<Kit["use"]>[0], step = 0.8, wrap = 1) => {
  const ss = span(from, to, step), len = sec.reduce<number[]>((a, q, i) => (i ? [...a, a[i - 1] + Math.hypot(q[0] - sec[i - 1][0], q[1] - sec[i - 1][1])] : [0]), []);
  k.use(look); for (let i = 1; i < ss.length; i++) for (let j = 1; j < sec.length; j++) k.quad(local(ss[i - 1], ...sec[j - 1]), local(ss[i], ...sec[j - 1]), local(ss[i], ...sec[j]), local(ss[i - 1], ...sec[j]), { eye: local((ss[i] + ss[i - 1]) / 2, 0, 1.2), uv: [[ss[i - 1], len[j - 1] * wrap], [ss[i], len[j - 1] * wrap], [ss[i], len[j] * wrap], [ss[i - 1], len[j] * wrap]] });
};
const hoop = (k: Kit, s: number, sec: Q[], w: number, d: number) => { for (let j = 1; j < sec.length; j++) k.bar(local(s, ...sec[j - 1]), local(s, ...sec[j]), w, d, [0.01, 1, 0.02]); };

const arch = (r: number, y: number, reach: number, n: number): Q[] => Array.from({ length: n + 1 }, (_, i) => { const a = -reach + (i / n) * 2 * reach; return [Math.sin(a) * r, y + Math.cos(a) * r]; });
const tunnel = (k: Kit, from: number, to: number, sec: Q[], reach: number, step = 0.8) => { const ss = span(from, to, step), n = sec.length - 1, w = (j: number) => (j / n) * 2 * reach; for (let i = 1; i < ss.length; i++) for (let j = 1; j <= n; j++) k.quad(local(ss[i - 1], ...sec[j - 1]), local(ss[i], ...sec[j - 1]), local(ss[i], ...sec[j]), local(ss[i - 1], ...sec[j]), { eye: local((ss[i] + ss[i - 1]) / 2, 0, 0.9), uv: [[ss[i - 1], w(j - 1)], [ss[i], w(j - 1)], [ss[i], w(j)], [ss[i - 1], w(j)]], cell: 9 }); };
const base = (k: Kit, from: number, to: number, w: number, y: number, tone = "#7a7e8c") => { k.use({ c: tone, rough: 0.5, mode: M.floor }); const g = span(from, to, 0.9); for (let i = 1; i < g.length; i++) for (const [p, q] of [[-w, 0], [0, w]]) k.quad(local(g[i - 1], p, y), local(g[i], p, y), local(g[i], q, y), local(g[i - 1], q, y), { eye: local(g[i], 0, 1), uv: [[g[i - 1], p], [g[i], p], [g[i], q], [g[i - 1], q]] }); };

export const lifts = (k: Kit) => {
  const blue = arch(1.95, 0.72, 2.3, 22), end = S.oneTop - 1.2;
  k.use({ c: "#2a50ff", mode: M.bands, glow: 1.5, rough: 0.25 }); tunnel(k, S.gate, end, blue, 2.3);
  base(k, S.gate, end, 1.5, -0.56); for (let s = S.gate + 1; s < end; s += 2.6) k.lamp(local(s, s % 2 > 1 ? 1 : -1, 1.9), [0.05, 0.13, 1.1], 1.3);
  const from = S.two - 2, to = S.twoTop - 5.2, wide = arch(2.12, 0.85, 2.25, 20), bay = 2.75, bays = Math.round((to - from) / bay);
  for (let q = 0; q < bays; q++) { const a = from + ((to - from) * q) / bays, b = from + ((to - from) * (q + 1)) / bays, t = q / bays; k.use({ c: "#000", mode: M.panels, glow: 1.25 }); (k as unknown as { tint: T.Color }).tint.setRGB(t, 0, 0); tunnel(k, a + 0.34, b, wide, 2.25, 0.8); }
  for (let q = 0; q <= bays; q++) { const s = from + ((to - from) * q) / bays + 0.17; k.use({ c: "#0b0b0e", rough: 0.85 }); hoop(k, s, wide.map(([x, y]): Q => [x * 0.95, 0.85 + (y - 0.85) * 0.95]), 0.3, 0.2); }
  k.use({ c: "#09090c", rough: 0.9 }); for (const g of [0, -1.12, 1.12]) { const ss = span(from, to, 1.2), x = Math.sin(g) * 2.03, y = 0.85 + Math.cos(g) * 2.03; for (let i = 1; i < ss.length; i++) k.bar(local(ss[i - 1], x, y), local(ss[i], x, y), g ? 0.2 : 0.62, g ? 0.34 : 0.12); }
  base(k, from, to, 1.62, -0.56, "#1c1a20"); for (let s = from + 1.4, i = 0; s < to; s += bay * 1.5, i++) k.lamp(local(s, i % 2 ? 1.2 : -1.2, 1.9), i < 2 ? [0.14, 0.03, 0.4] : [0.42, 0.02, 0.005], 1.2);
  const black = arch(1.62, 0.5, 2.3, 18), a0 = S.home, b0 = S.brake + 1;
  k.use({ c: "#050507", mode: M.comets, glow: 1.9 }); tunnel(k, a0, b0, black, 2.3, 0.9); base(k, a0, S.back - 1, 1.3, -0.56, "#1b1b20");
  const tail: Q[] = [[-1.9, -0.7], [-1.9, 2.3], [1.9, 2.3], [1.9, -0.7]], out = S.back - 5; ribs(k, b0 - 0.2, out, tail, { c: "#3a2a38", rough: 0.6 }, 1);
  { const g = span(out, S.back - 0.2, 0.8), at = (s: number, i: number): V => { const t = (s - out) / (S.back - out); return local(s, tail[i][0] + (i < 2 ? -1.35 : 0.75) * t, tail[i][1] - (i === 1 || i === 2 ? 0.02 : 0) * t); }; k.use({ c: "#4a3040", rough: 0.6 }); for (let i = 1; i < g.length; i++) for (const j of [1, 2, 3]) k.quad(at(g[i - 1], j - 1), at(g[i], j - 1), at(g[i], j), at(g[i - 1], j), { eye: local(g[i], 0, 0.8) }); }
  { const x = -13.56, y0 = LOW - 1.35, y1 = LOW + 2.7, z = (v: number) => v + SHIFT, eye: V = [-20, -2, z(30)]; k.use({ c: "#3a2430", rough: 0.6 }); k.plate([[x, LOW + 2.36, z(33.42)], [x, LOW + 2.36, z(32.1)], [x, LOW - 0.9, z(33.42)]], eye); k.quad([x, y0, z(33.4)], [x, y0, z(36)], [x, y1, z(36)], [x, y1, z(33.4)], { eye }); k.quad([x, y0, z(25)], [x, y0, z(27.05)], [x, y1, z(27.05)], [x, y1, z(25)], { eye }); }
  for (let s = b0 + 2; s < S.back - 3; s += 3) { k.use({ c: "#ff8a96", glow: 1.5 }); k.bar(local(s, -1.86, 1.95), local(s + 1.1, -1.86, 1.95), 0.05, 0.09); k.lamp(local(s + 0.5, -1.4, 1.7), [0.7, 0.16, 0.24], 1.0); }
  k.lamp(local(S.back - 2, 0.6, 1.7), [1.5, 0.36, 0.42], 1.8);
};
export const wonder = (k: Kit, at: V, eye: V, size: number, mode: number, tone: string, glow: number, tip = 0) => {
  const d = new T.Vector3(...eye).sub(new T.Vector3(...at)).normalize(), x = new T.Vector3(0, 1, 0).cross(d).normalize(), y = d.clone().cross(x); x.applyAxisAngle(y, tip); y.applyAxisAngle(x, tip * 0.9);
  const p = (i: number, j: number): V => new T.Vector3(...at).addScaledVector(x, (i * size) / 2).addScaledVector(y, (j * size) / 2).toArray() as V; k.use({ c: tone, mode, glow }); k.one([p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], [[-1, -1], [1, -1], [1, 1], [-1, 1]], d.toArray() as V);
};
export const catwalk = async (k: Kit) => {
  if (pace.due()) await pace.rest(); const P = span(0, LENGTH, 0.5).map((s) => ({ s, p: point(s) })), clear = (s: number) => { const a = local(s, -1.5, 0.4); return Math.hypot(a[0], a[2] - HEART) < 33.4 && !(Math.abs(a[0]) < 14.6 && a[2] < 65.4 && a[1] < 5) && P.every((q) => Math.abs(q.s - s) < 7 || Math.abs(q.s - s) > LENGTH - 7 || Math.hypot(q.p.x - a[0], q.p.z - a[2]) > 1.75 || q.p.y - a[1] > 2.2 || a[1] - q.p.y > 2.4); };
  if (pace.due()) await pace.rest(); const ss = span(S.oneTop + 1, S.home - 1, 1.1), ok = ss.map((s) => !(s > S.two - 3 && s < S.twoTop - 4) && clear(s)), rail = (i: number, x: number, y: number) => local(ss[i], x, y);
  if (pace.due()) await pace.rest(); for (let i = 1; i < ss.length; i++) {
    if (pace.due()) await pace.rest();
    if (!ok[i] || !ok[i - 1]) continue;
    k.use({ c: "#54565e", rough: 0.6, mode: M.floor }); k.quad(rail(i - 1, -1.95, -0.3), rail(i, -1.95, -0.3), rail(i, -1.05, -0.3), rail(i - 1, -1.05, -0.3), { cell: 9 });
    k.use({ c: "#6d7078", rough: 0.4, mode: M.rail }); for (const y of [0.25, 0.72]) k.bar(rail(i - 1, -1.95, y), rail(i, -1.95, y), 0.035); if (i % 2) k.bar(rail(i, -1.95, -0.3), rail(i, -1.95, 0.72), 0.035);
  }
};
const SKY: Q[] = [[34.4, PIT - 0.1], [34.4, 8], [32.4, 11], [28, 15], [22, 20], [14, 25], [6, 28], [0.01, 28.6]];
export const heavens = (k: Kit, low: boolean) => {
  const n = low ? 48 : 80; let up = 0; k.use({ c: "#030409", rough: 0.95, mode: M.void, glow: 0.42 });
  const ring = (r: number, a: number, y: number): V => [Math.sin(a) * r, y, HEART - Math.cos(a) * r];
  for (let j = 1; j < SKY.length; j++) { const [p, q] = [SKY[j - 1], SKY[j]], h = up + Math.hypot(q[0] - p[0], q[1] - p[1]); for (let i = 0; i < n; i++) { const [a, b] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2]; k.quad(ring(p[0], a, p[1]), ring(p[0], b, p[1]), ring(q[0], b, q[1]), ring(q[0], a, q[1]), { eye: [0, 6, HEART], uv: [[a * 24, up], [b * 24, up], [b * 24, h], [a * 24, h]], cell: 99 }); } up = h; }
  k.use({ c: "#030406", rough: 0.9, mode: M.void, glow: 0.2 }); for (let i = 0; i < 48; i++) for (let j = 0; j < 4; j++) { const [a, b, r, q] = [(i / 48) * Math.PI * 2, ((i + 1) / 48) * Math.PI * 2, j * 8.6 + 0.01, (j + 1) * 8.6], c = [ring(r, a, PIT), ring(r, b, PIT), ring(q, b, PIT), ring(q, a, PIT)] as [V, V, V, V]; k.quad(...c, { eye: [0, 9, HEART], uv: c.map((p) => [p[0], p[2]]) as [Q, Q, Q, Q], cell: 99 }); }
};
export const sparks = (count: number) => {
  const P = span(0, LENGTH, 1).map((s) => point(s)), at: number[] = [], hue: number[] = [], size: number[] = []; let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647, top = (d: number) => { for (let i = 2; i < SKY.length; i++) if (d >= SKY[i][0]) { const [a, b] = [SKY[i], SKY[i - 1]]; return b[1] + ((a[1] - b[1]) * (b[0] - d)) / (b[0] - a[0]); } return 28; };
  for (let i = 0; at.length < count * 3 && i < count * 8; i++) {
    const near = r() < 0.72, p = near ? P[Math.floor(r() * P.length)] : null, a = r() * 6.283, d = Math.sqrt(r()) * 32, q: V = p ? [p.x + (r() - 0.5) * 13, p.y + (r() - 0.35) * 11, p.z + (r() - 0.5) * 13] : [Math.sin(a) * d, PIT + r() * 28, HEART + Math.cos(a) * d], out = Math.hypot(q[0], q[2] - HEART);
    if (out > 32 || (Math.abs(q[0]) < 18.4 && q[2] < 66 && q[1] < 5.2) || q[1] < PIT + 0.4 || q[1] > top(out) - 0.8 || P.some((o) => Math.abs(o.x - q[0]) < 2.3 && Math.abs(o.z - q[2]) < 2.3 && q[1] > o.y - 1.2 && q[1] < o.y + 3)) continue;
    at.push(...q); const w = r(); hue.push(...(w < 0.62 ? [0.75, 0.86, 1] : w < 0.82 ? [1, 0.93, 0.82] : w < 0.92 ? [0.45, 0.6, 1] : [1, 0.55, 0.35])); size.push(0.011 + 0.03 * r() ** 4);
  }
  return { at: new Float32Array(at), hue: new Float32Array(hue), size: new Float32Array(size) };
};
void add;
