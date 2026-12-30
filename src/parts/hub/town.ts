import * as T from "three";

import { BLOCKS, BUILDINGS, type Shape } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import type { Solid } from "../../core/types";
import { level } from "./ground";
import { area, ccw, inside, type Poly } from "./shape";
import type { Soup, V } from "./soup";

type Style = { wall: 0 | 1 | 2; c: string[]; trim: string; roof: string[]; pitch: number; eave: number; timber?: string; plain?: boolean; gable: number; dormer: number };
const STYLES = {
  tudor: { wall: 0, c: ["#c9b592", "#c2a57c", "#bfb8a2", "#b9977f", "#a9ab93"], trim: "#4a3220", roof: ["#4f5b66", "#5b6152", "#7a4f40"], pitch: 1.25, eave: 0.42, timber: "#43301f", gable: 0.5, dormer: 0.6 },
  rose: { wall: 0, c: ["#b98f7c", "#c4a78c", "#a99a8c", "#b7a27c", "#96a0a0"], trim: "#4c3a2c", roof: ["#7c5243", "#4d5a63", "#56604f"], pitch: 1.35, eave: 0.4, timber: "#4d3826", gable: 0.45, dormer: 0.55 },
  timber: { wall: 1, c: ["#7d6248", "#86705a", "#6f6050"], trim: "#574230", roof: ["#66594a", "#5a5f58"], pitch: 0.7, eave: 0.6, gable: 0.3, dormer: 0.3 },
  island: { wall: 1, c: ["#a08a64", "#97876f", "#8c8560"], trim: "#5c4a2e", roof: ["#7c6d4d", "#6d6a50"], pitch: 0.8, eave: 0.8, gable: 0.2, dormer: 0.35 },
  hut: { wall: 1, c: ["#8e8d7c"], trim: "#33463a", roof: ["#50544f"], pitch: 0.8, eave: 0.3, gable: 0, dormer: 0 },
  yard: { wall: 0, c: ["#cfc4a6"], trim: "#a89d83", roof: ["#8b8578"], pitch: 0.1, eave: 0.35, plain: true, gable: 0, dormer: 0 },
  shed: { wall: 0, c: ["#8d8a7d"], trim: "#6d6a60", roof: ["#6d6a60"], pitch: 0.08, eave: 0.06, plain: true, gable: 0, dormer: 0 },
} satisfies Record<string, Style>;
type Name = keyof typeof STYLES;
const B: Record<number, [Name, number]> = { 1: ["hut", 2.6], 2: ["island", 3.6], 3: ["island", 3.4], 4: ["shed", 2.2], 5: ["timber", 3.2], 9: ["timber", 4], 11: ["tudor", 4.4], 12: ["tudor", 3.4], 14: ["timber", 7], 15: ["island", 5.7], 16: ["island", 5], 18: ["timber", 3], 19: ["island", 5], 20: ["timber", 9], 25: ["shed", 2.2], 26: ["hut", 2.9], 27: ["shed", 1.3], 28: ["shed", 1.3], 31: ["island", 5], 33: ["timber", 6], 34: ["island", 5.2], 35: ["island", 4.6], 36: ["island", 5], 37: ["yard", 4.2], 38: ["timber", 5], 39: ["timber", 5] };
const K: Record<number, [Name, number]> = { 12: ["rose", 6.8], 14: ["rose", 7.6], 16: ["rose", 7.4], 18: ["tudor", 7.8], 19: ["rose", 7.4], 20: ["tudor", 8.2], 23: ["tudor", 6], 25: ["island", 6.4], 26: ["island", 7.6], 32: ["timber", 8.4], 33: ["timber", 9], 34: ["tudor", 5] };
const EYE: P[] = [[0, -172], [0, -212], [0, -270], [40, -200], [-38, -190]];

const tidy = (p: P[]) => { const q = p.filter((a, i) => i === 0 || Math.hypot(a[0] - p[i - 1][0], a[1] - p[i - 1][1]) > 0.35); while (q.length > 3 && Math.hypot(q[0][0] - q[q.length - 1][0], q[0][1] - q[q.length - 1][1]) < 0.35) q.pop(); const m = q.length >> 1, e = q.length > 8 ? 0.55 : 0.12; return ccw([...ease(q.slice(0, m + 1), e).slice(0, -1), ...ease([...q.slice(m), q[0]], e).slice(0, -1)]); };
const away = (x: number, z: number, a: P, b: P) => { const [u, v] = [b[0] - a[0], b[1] - a[1]], t = Math.min(1, Math.max(0, ((x - a[0]) * u + (z - a[1]) * v) / (u * u + v * v || 1))); return Math.hypot(x - a[0] - u * t, z - a[1] - v * t); };
const ease = (p: P[], e: number): P[] => { if (p.length < 3) return p; let far = 0, k = 0; for (let i = 1; i < p.length - 1; i++) { const d = away(p[i][0], p[i][1], p[0], p[p.length - 1]); if (d > far) { far = d; k = i; } } return far > e ? [...ease(p.slice(0, k + 1), e).slice(0, -1), ...ease(p.slice(k), e)] : [p[0], p[p.length - 1]]; };
const inset = (p: Poly, d: number): Poly => p.map((q, i) => {
  const a = p[(i + p.length - 1) % p.length], b = p[(i + 1) % p.length], [u, v] = [[q[0] - a[0], q[1] - a[1]], [b[0] - q[0], b[1] - q[1]]].map(([x, z]) => { const l = Math.hypot(x, z) || 1; return [-z / l, x / l]; }), m = [u[0] + v[0], u[1] + v[1]], k = Math.max(0.5, (m[0] ** 2 + m[1] ** 2) / 2);
  for (const f of d > 0 ? [1, 0.7, 0.45, 0.25, 0.1] : [1]) { const x = q[0] + (m[0] / k) * d * f, z = q[1] + (m[1] / k) * d * f; if (d < 0.2 || (inside(p, x, z) && p.every((s, j) => away(x, z, s, p[(j + 1) % p.length]) > d * f * 0.8))) return [x, z]; }
  return [q[0], q[1]];
});

// the house behind the bakery stays inside the bakery's own walls (upper/town, plaza)
const BEHIND: Shape = { p: BUILDINGS[35].p.flatMap(([x, z], i): P[] => (i === 19 ? [[-33.4, z]] : i === 20 ? [[-33.4, -107.4]] : i === 21 ? [[-33.4, -115.2]] : i >= 22 && i <= 26 ? (i === 26 ? [[-34.2, -119.6]] : []) : i === 27 ? [[-42.6, -128.4]] : i === 28 ? [] : i === 29 || i === 30 ? (i === 29 ? [[-43.6, -131.4]] : []) : [[x, z]])) };
export const YARD: P = [0.2, -272];
export const buildTown = (s: Soup, lite = false, close = false) => {
  const solids: Solid[] = [], q0 = new T.Vector3(), q1 = new T.Vector3(), q2 = new T.Vector3();
  let slim = lite;
  const face = (p: V[], uv: P[], hint: V) => {
    const n = new T.Vector3();
    for (let i = 1; i < p.length - 1; i++) { q0.set(...p[0]); q1.set(...p[i]).sub(q0); q2.set(...p[i + 1]).sub(q0); n.add(q1.cross(q2)); }
    if (n.lengthSq() < 1e-9) return;
    n.normalize();
    if (n.x * hint[0] + n.y * hint[1] + n.z * hint[2] < 0) n.negate();
    const id = p.map((v, i) => s.v(new T.Vector3(...v), n, uv[i][0], uv[i][1]));
    for (let i = 1; i < id.length - 1; i++) s.tri(id[0], id[i], id[i + 1]);
  };
  const house = (shape: Shape, [name, h]: [Name, number], tuck: number, seed: number) => {
    const o: Style = STYLES[name], raw = tidy(shape.p), poly = tuck ? inset(raw, tuck) : raw, size = Math.abs(area(poly)), low = Math.min(...poly.map((q) => level(q[0], q[1]))), top = low + h, r = random(seed * 97 + 5), pick = <X>(l: X[]) => l[Math.floor(r() * l.length)], spare = random(seed * 13 + 3), some = <X>(l: X[]) => l[Math.floor(spare() * l.length)];
    const paint = (c: string, k: number, chip = 0.4) => { s.paint({ c, k: [k, chip, low, 0], wash: 0.05 }); s.ou = 0; s.ov = 0; };
    const roof = `#${new T.Color(pick(o.roof)).offsetHSL((r() - 0.5) * 0.02, (r() - 0.5) * 0.05, (r() - 0.5) * 0.05).getHexString()}`, small = size < 46 && poly.length < 10, deep = small ? 0 : Math.min(3.2, Math.sqrt(size) * 0.2), rise = small ? 0 : (deep + o.eave) * o.pitch, base = pick(o.c), fancy = !!o.timber;
    const sight = (a: P, b: P, out: P) => { const m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], seen = m[0] > -60 && m[0] < 60 && m[1] > -293 && EYE.some((e) => (e[0] - m[0]) * out[0] + (e[1] - m[1]) * out[1] > 0) && !inside(poly, m[0] + out[0] * 0.3, m[1] + out[1] * 0.3); return { seen, near: Math.min(...EYE.map((e) => Math.hypot(e[0] - m[0], e[1] - m[1]))) }; };
    let run = r() * 9, door = -1, best = 1e9;
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]), v = sight(a, b, [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]), d = v.near + (v.seen ? 0 : 200); if (l > 2.1 && d < best) { best = d; door = i; } });
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (l < 0.05) return;
      const dir: P = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out: P = [dir[1], -dir[0]], front: V = [out[0], 0, out[1]], m: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], { seen, near } = sight(a, b, out);
      if (m[0] > -56 && m[0] < 54 && m[1] > -292 && m[1] < -100) solids.push({ a, b });
      slim = lite || near > 34;
      const booth = name === "hut" && !slim, rich = (close && seen && Math.hypot(m[0] - YARD[0], m[1] - YARD[1]) < 12) || booth, turned = Math.atan2(-dir[1], dir[0]);
      const at = (u: number, y: number, e: number): V => [a[0] + dir[0] * u + out[0] * e, y, a[1] + dir[1] * u + out[1] * e];
      const pane = (u: number, y: number, w: number, t: number, e: number, flat = false) => { const uv: P[] = [[run + u - w / 2, y], [run + u + w / 2, y], [run + u + w / 2, y + t], [run + u - w / 2, y + t]]; face([at(u - w / 2, y, e), at(u + w / 2, y, e), at(u + w / 2, y + t, e), at(u - w / 2, y + t, e)], flat ? uv.map(([p, q]): P => [q, p]) : uv, front); };
      const block = (u: number, y: number, w: number, t: number, thick: number, lift = 0) => {
        const e = lift + thick, [x0, x1, y1] = [u - w / 2, u + w / 2, y + t];
        pane(u, y, w, t, e, w > t);
        if (thick < 0.015 || slim) return;
        for (const [x, q] of [[x0, -1], [x1, 1]]) face([at(x, y, lift), at(x, y, e), at(x, y1, e), at(x, y1, lift)], [[0, y], [thick, y], [thick, y1], [0, y1]], [dir[0] * q, 0, dir[1] * q]);
        face([at(x0, y1, lift), at(x1, y1, lift), at(x1, y1, e), at(x0, y1, e)], [[x0, 0], [x1, 0], [x1, thick], [x0, thick]], [0, 1, 0]);
        if (thick > 0.05) face([at(x0, y, lift), at(x1, y, lift), at(x1, y, e), at(x0, y, e)], [[x0, 0], [x1, 0], [x1, thick], [x0, thick]], [0, -1, 0]);
      };
      const beam = (u0: number, y0: number, u1: number, y1: number, w: number, e: number) => { const q = Math.hypot(u1 - u0, y1 - y0), [x, y] = [(-(y1 - y0) / q) * (w / 2), ((u1 - u0) / q) * (w / 2)]; face([at(u0 - x, y0 - y, e), at(u1 - x, y1 - y, e), at(u1 + x, y1 + y, e), at(u0 + x, y0 + y, e)], [[0, 0], [0, q], [w, q], [w, 0]], front); };
      const edge = (u0: number, y0: number, u1: number, y1: number, v: number, e: number) => { const q = Math.hypot(u1 - u0, y1 - y0), [x, y] = [(-(y1 - y0) / q) * v, ((u1 - u0) / q) * v], k = Math.sign(v); face([at(u0 + x, y0 + y, e), at(u1 + x, y1 + y, e), at(u1 + x, y1 + y, e + 0.048), at(u0 + x, y0 + y, e + 0.048)], [[0, 0], [0, q], [0.05, q], [0.05, 0]], [dir[0] * x * k * 9, y * k * 9, dir[1] * x * k * 9]); };
      const iron = () => paint("#232120", 4.4, 0);
      const stud = (u: number, y: number, e: number, size: number) => { const [x, h1, z] = at(u, y, e); s.at(x, h1, z, turned, () => s.turn([[size, 0], [size * 0.8, size * 0.5], [0.0005, size * 0.7]], [0, 0, 0], 7, { sharp: 1.2 }), 1, [Math.PI / 2, 0, 0]); };
      const casing = (u: number, y: number, w: number, t: number, wide: number, thick: number, lift: number, foot = true) => { for (const q of [-1, 1]) block(u + (q * (w + wide)) / 2, y - (foot ? wide : 0), wide, t + wide * (foot ? 2 : 1), thick, lift); block(u, y + t, w, wide, thick - 0.006, lift); if (foot) block(u, y - wide, w, wide, thick - 0.006, lift); };
      const casement = (u: number, y: number, w: number, t: number, e: number, dark: string) => {
        paint(dark, 5, 0); pane(u, y, w, t, e + 0.012);
        paint(o.trim, 4, 0.4); casing(u, y, w, t, 0.13, 0.115, e); block(u, y - 0.19, w + 0.44, 0.07, 0.2, e); block(u, y + t + 0.13, w + 0.36, 0.06, 0.16, e);
        paint("#5d4531", 4, 0.4); for (const q of [-1, 1]) casing(u + (q * w) / 4, y + 0.05, w / 2 - 0.1, t - 0.1, 0.05, 0.05, e + 0.014);
        iron(); for (const q of [-1, 1]) { const c = u + (q * w) / 4, [ww, tt] = [w / 2 - 0.1, t - 0.1]; block(c, y + 0.05, 0.012, tt, 0.01, e + 0.016); for (const f of [0.25, 0.5, 0.75]) block(c, y + 0.05 + tt * f, ww, 0.012, 0.01, e + 0.016); for (const f of [0.14, 0.86]) block(u + (q * w) / 2 - q * 0.02, y + t * f - 0.03, 0.05, 0.07, 0.012, e + 0.062); }
        block(u, y + t * 0.42, 0.035, 0.13, 0.014, e + 0.064); block(u + 0.03, y + t * 0.42 + 0.055, 0.09, 0.02, 0.02, e + 0.07);
        paint(o.trim, 4, 0.4); for (const q of [-1, 1]) for (const v of [-0.065, t + 0.065]) stud(u + q * (w / 2 + 0.065), y + v, e + 0.115, 0.014);
      };
      const doorway = (u: number, w: number, e: number) => {
        const t = 2.12, y = low + 0.06, leaf = w / 2 - 0.012, n = 4;
        paint("#17120e", 4, 0); pane(u, y, w, t, e + 0.008);
        paint(o.trim, 4, 0.5); casing(u, y, w, t, 0.17, 0.15, e, false); block(u, y + t + 0.17, w + 0.56, 0.075, 0.22, e);
        paint("#8f8a7e", 0, 0.8); block(u, low - 0.1, w + 0.5, 0.155, 0.3, e);
        for (const q of [-1, 1]) {
          const c = u + q * (leaf / 2 + 0.006), [gw, gt, gy] = [0.34, 0.52, y + 1.34];
          for (let k = 0; k < n; k++) { const pw = leaf / n, x = c - leaf / 2 + pw * (k + 0.5), f = 0.03 + spare() * 0.007; paint(some(["#4a3524", "#54402c", "#443121", "#4e3a2a"]), 4, 0.5); if (k === 0 || k === n - 1) block(x, y + 0.012, pw - 0.009, t - 0.024, f, e + 0.012); else { block(x, y + 0.012, pw - 0.009, gy - y - 0.012, f, e + 0.012); block(x, gy + gt, pw - 0.009, y + t - gy - gt - 0.012, f, e + 0.012); } }
          paint("#1d2224", 5, 0); pane(c, gy, gw, gt, e + 0.022);
          paint("#5d4531", 4, 0.4); casing(c, gy, gw, gt, 0.05, 0.05, e + 0.012);
          iron(); for (const f of [-0.25, 0, 0.25]) block(c + f * gw, gy, 0.014, gt, 0.014, e + 0.03); for (const f of [0.33, 0.67]) block(c, gy + gt * f, gw, 0.014, 0.014, e + 0.036);
          block(c, y + 0.04, leaf - 0.05, 0.2, 0.004, e + 0.05);
          for (const k of [0.1, 0.42, 0.74, 1]) stud(c - leaf / 2 + 0.05 + (leaf - 0.1) * k * 0.98, y + 0.14, e + 0.053, 0.009);
          for (const v of [0.42, 1.2, 1.98]) { const x0 = c + q * (leaf / 2), long = leaf * (v === 1.2 ? 0.5 : 0.78); block(x0 - (q * long) / 2, y + v - 0.028, long, 0.056, 0.009, e + 0.05); block(x0 - q * (long + 0.03), y + v - 0.045, 0.07, 0.09, 0.009, e + 0.05); for (const f of [0.12, 0.4, 0.68, 1.04]) stud(x0 - q * long * f, y + v, e + 0.058, 0.011); const [x, h1, z] = at(x0 + q * 0.012, y + v - 0.05, e + 0.066); s.turn([[0.014, 0], [0.014, 0.1], [0.0005, 0.112]], [x, h1, z], 7); }
          const hx = c - q * (leaf / 2 - 0.085); block(hx, y + 0.94, 0.075, 0.24, 0.008, e + 0.05); stud(hx, y + 1.1, e + 0.058, 0.02);
          const [x, h1, z] = at(hx, y + 1.045, e + 0.078); s.at(x, h1, z, turned, () => s.hoop(0.052, 0.0075, [0, 0, 0], "z", 18, 6), 1, [0.12, 0, 0]);
          paint("#0c0b0a", 5, 0); pane(hx, y + 0.965, 0.012, 0.03, e + 0.0585);
        }
      };
      const window = (u: number, y: number, w: number, t: number, e: number, shutter: boolean) => {
        const warm = r() < 0.15, dark = pick(["#20282b", "#2b2a22", "#1a2024"]);
        if (rich) { casement(u, y, w, t, e, some(["#20282b", "#1a2024"])); if (shutter) { paint(pick(["#6d3a2c", "#44584a", "#46566a"]), 4, 0.6); for (const q of [-1, 1]) for (let k = 0; k < 3; k++) block(u + q * (w / 2 + 0.23 + k * 0.125), y - 0.02, 0.119, t + 0.04, 0.035, e + 0.03); iron(); for (const q of [-1, 1]) for (const f of [0.16, 0.8]) block(u + q * (w / 2 + 0.33), y + t * f, 0.32, 0.035, 0.008, e + 0.065); } return; }
        if (!lite) { paint(o.trim, 4, 0.4); block(u, y - 0.1, w + 0.26, t + 0.22, 0.07, e); }
        paint(warm ? pick(["#7d5a34", "#8a6a42", "#6e4a2c"]) : dark, warm ? 6 : 5, 0); pane(u, y, w, t, e + 0.076);
        if (slim) return;
        paint(o.trim, 4, 0.3); pane(u, y, 0.05, t, e + 0.09); pane(u, y + t * 0.55, w, 0.05, e + 0.09);
        if (shutter) { paint(pick(["#6d3a2c", "#44584a", "#46566a"]), 4, 0.6); for (const q of [-1, 1]) block(u + q * (w / 2 + 0.3), y - 0.02, 0.38, t + 0.04, 0.04, e + 0.03); }
      };
      const pitched = (u: number, w: number, y: number, high: number, from: number, back: number, over: number, lip: number) => {
        const v = w / 2 + over, drop = (over * high) / (w / 2), k = Math.hypot(v, high + drop), f = from + lip;
        paint(roof, 3);
        for (const q of [-1, 1]) face([at(u + q * v, y - drop, f), at(u, y + high, f), at(u, y + high, back), at(u + q * v, y - drop, back)], [[f, 0], [f, k], [back, k], [back, 0]], [dir[0] * q, 1, dir[1] * q]);
        if (lite) return;
        paint(o.trim, 4, 0.4);
        for (const q of [-1, 1]) { beam(u + q * v, y - drop - 0.07, u, y + high - 0.07, 0.2, f + 0.01); if (!slim) face([at(u + q * v, y - drop - 0.02, f), at(u, y + high - 0.02, f), at(u, y + high - 0.02, from), at(u + q * v, y - drop - 0.02, from)], [[0, 0], [k, 0], [k, lip], [0, lip]], [0, -1, 0]); }
      };
      const wide = seen && !o.plain && o.gable > 0, bays = wide && l > 7 ? Math.max(1, Math.round(l / 5.8)) : 1, cut = Array.from({ length: bays + 1 }, (_, j) => (j === 0 ? 0 : j === bays ? l : (l * (j + (r() - 0.5) * 0.24)) / bays));
      if (booth) {
        paint(o.trim, 4, 0.3);
        for (const u of [0.05, l - 0.05]) { block(u, low + 0.32, 0.13, h - 0.5, 0.045); block(u, low + 0.32, 0.17, 0.1, 0.06); block(u, top - 0.36, 0.17, 0.1, 0.06); }
        block(l / 2, low + 0.32, l, 0.035, 0.085); block(l / 2, top - 0.27, l, 0.035, 0.13);
        const n = Math.max(2, Math.round(l / 0.42));
        for (let k = 0; k <= n; k++) { const u = 0.1 + ((l - 0.2) * k) / n; block(u, top - 0.2, 0.055, 0.07, 0.24); block(u, top - 0.13, 0.055, 0.05, 0.28); }
        paint("#8f8a7e", 0, 0.8); block(l / 2, low - 0.12, l + 0.14, 0.16, 0.09);
        if (i === door) for (const q of [-1, 1]) {
          const u = l / 2 + q * (Math.min(1.5, l - 0.6) / 2 + 0.34), y = low + 1.72;
          if (u < 0.2 || u > l - 0.2) continue;
          iron(); block(u, y - 0.02, 0.09, 0.26, 0.02); block(u, y + 0.2, 0.025, 0.025, 0.15); block(u, y + 0.13, 0.13, 0.02, 0.065, 0.075); block(u, y - 0.1, 0.1, 0.02, 0.05, 0.085);
          for (const [p, e] of [[-0.045, 0.085], [0.045, 0.085], [-0.045, 0.13], [0.045, 0.13]]) block(u + p, y - 0.08, 0.01, 0.21, 0.01, e);
          paint("#e8c890", 6, 0); block(u, y - 0.08, 0.08, 0.2, 0.04, 0.092);
        }
      }
      let was = false;
      for (let j = 0; j < bays; j++) {
        const [u0, u1] = [cut[j], cut[j + 1]], w = u1 - u0, mid = (u0 + u1) / 2, c = bays > 1 ? pick(o.c) : base, roll = r(), extra = r(), look = Math.floor(r() * 3);
        const gable: boolean = wide && !small && !was && w > 2.6 && (bays === 1 ? roll < o.gable * 0.8 : roll < o.gable), dorm = wide && !small && !gable && w > 2.4 && deep > 1.6 && o.pitch > 0.6 && roll > 1 - o.dormer;
        was = gable;
        const jet = gable ? 0.28 : 0, lift = gable ? 0.35 + extra * 1.1 : 0, gw = Math.min(w, 6.4), ends = gable ? [[u0, mid - gw / 2], [mid + gw / 2, u1]] : [[u0, u1]];
        paint(c, o.wall);
        for (const [p, q] of ends) if (q - p > 0.01) face([at(p, low - 0.2, 0), at(q, low - 0.2, 0), at(q, top, 0), at(p, top, 0)], [[run + p, -0.2], [run + q, -0.2], [run + q, h], [run + p, h]], front);
        const [f0, f1] = gable ? [mid - gw / 2, mid + gw / 2] : [u0, u1], fw = f1 - f0, wall = h + lift;
        if (gable) {
          const high = Math.min(4.6, (gw / 2) * (1.15 + extra * 0.35)), back = -Math.min(deep + 1.6, high / o.pitch + 0.9), sill = h > 5 ? low + 2.75 : low - 0.2, y = top + lift;
          paint(c, o.wall);
          if (sill > low) face([at(f0, low - 0.2, 0), at(f1, low - 0.2, 0), at(f1, sill, 0), at(f0, sill, 0)], [[run + f0, -0.2], [run + f1, -0.2], [run + f1, sill], [run + f0, sill]], front);
          face([at(f0, sill, jet), at(f1, sill, jet), at(f1, y, jet), at(mid, y + high, jet), at(f0, y, jet)], [[run + f0, sill], [run + f1, sill], [run + f1, y], [run + mid, y + high], [run + f0, y]], front);
          for (const [u, q] of [[f0, -1], [f1, 1]]) { face([at(u, sill, 0), at(u, sill, jet), at(u, y, jet), at(u, y, 0)], [[0, sill], [jet, sill], [jet, y], [0, y]], [dir[0] * q, 0, dir[1] * q]); face([at(u, top - 0.2, back), at(u, top - 0.2, 0), at(u, y, 0), at(u, y, back)], [[back, top], [0, top], [0, y], [back, y]], [dir[0] * q, 0, dir[1] * q]); }
          face([at(f0, top - 0.2, back), at(f1, top - 0.2, back), at(f1, y, back), at(mid, y + high, back), at(f0, y, back)], [[f0, 0], [f1, 0], [f1, 1], [mid, high], [f0, 1]], [-out[0], 0, -out[1]]);
          if (sill > low && !lite) { paint(o.trim, 4, 0.5); face([at(f0, sill, 0), at(f1, sill, 0), at(f1, sill, jet), at(f0, sill, jet)], [[f0, 0], [f1, 0], [f1, jet], [f0, jet]], [0, -1, 0]); block(mid, sill - 0.02, fw + 0.06, 0.24, 0.07, jet); }
          pitched(mid, gw, y, high, jet, back, 0.32, 0.38);
          if (fancy && !lite) { paint(o.timber!, 4, 0.5); block(mid, y - 0.1, fw, 0.2, 0.05, jet); if (high > 2) { beam(mid - gw * 0.24, y + 0.1, mid - gw * 0.24, y + high * 0.48, 0.15, jet + 0.04); beam(mid + gw * 0.24, y + 0.1, mid + gw * 0.24, y + high * 0.48, 0.15, jet + 0.04); beam(mid - gw * 0.25, y + high * 0.5, mid + gw * 0.25, y + high * 0.5, 0.16, jet + 0.045); } }
          if (high > 2) window(mid, y + 0.35, Math.min(0.95, gw * 0.24), Math.min(1.15, high * 0.38), jet, false);
        }
        if (seen && !lite && !o.plain) {
          paint(o.trim, 4, 0.5); if (!gable) block(mid, top - 0.24, w, 0.24, 0.1); block(mid, low - 0.1, w, 0.42, 0.05);
          if (fancy && fw > 1.1) {
            const n = Math.max(1, Math.round(fw / 1.5)), step = (fw - 0.16) / n;
            paint(o.timber!, 4, 0.5);
            for (const [y0, y1, e] of h > 5 ? [[0.32, 2.7, 0], [2.85, wall - 0.1, jet]] : [[0.32, wall - 0.2, jet]]) for (let k = 0; k <= n; k++) {
              const post = f0 + 0.08 + step * k;
              block(post, low + y0, 0.15 + (rich ? spare() * 0.03 : 0), y1 - y0, rich ? 0.062 : 0.035, e);
              if (rich) for (const y of [y0 + 0.07, y1 - 0.07]) for (const v of [-0.035, 0.035]) stud(post + v, low + y + v * 0.7, e + 0.062, 0.0125);
              if (k < n && look && (look === 1 ? k === 0 || k === n - 1 : (k + j) % 2 === 0)) { const [x0, x1] = [f0 + 0.08 + step * k, f0 + 0.08 + step * (k + 1)], flip = k < n / 2; beam(flip ? x0 : x1, low + y0 + 0.05, flip ? x1 : x0, low + y0 + 0.85, 0.12, e + (rich ? 0.048 : 0.025)); if (rich) { const [p0, p1] = flip ? [x0, x1] : [x1, x0]; for (const v of [-0.06, 0.06]) edge(p0, low + y0 + 0.05, p1, low + y0 + 0.85, v, e); } }
            }
            for (let y = 2.75; y < h - 0.6; y += 2.7) if (!gable || y > 3) block((f0 + f1) / 2, low + y, fw, 0.2, 0.05, jet);
          }
        }
        if (seen && !o.plain) {
          const storeys = h < 2.4 ? 0 : Math.max(1, Math.floor((h - 0.4) / 2.75)), n = Math.max(fw > 1.7 ? 1 : 0, Math.floor((fw - 0.5) / 2.7));
          for (let f = 0; f < storeys; f++) for (let k = 0; k < Math.max(n, i === door && !f && j === bays >> 1 ? 1 : 0); k++) {
            const u = f0 + (fw * (k + 0.5)) / Math.max(1, n), e = gable && (f || h <= 5) ? jet : 0;
            if (i === door && !f && j === bays >> 1 && k === n >> 1) {
              const wd = Math.min(1.5, l - 0.6);
              if (rich) { doorway(u, wd, e); continue; }
              if (!lite) { paint(o.trim, 4, 0.4); block(u, low - 0.08, wd + 0.26, 2.42, 0.07, e); }
              paint(name === "island" || name === "timber" ? "#4b3a28" : "#3d2c20", 4, 0.5); for (const q of [-1, 1]) pane(u + (q * wd) / 4, low + 0.02, wd / 2 - 0.03, 2.18, e + 0.082);
              if (!lite) { paint("#22282a", 5, 0); for (const q of [-1, 1]) pane(u + (q * wd) / 4, low + 1.17, wd / 2 - 0.26, 0.75, e + 0.09); }
            }
            else window(u, low + 0.95 + f * 2.7, 0.96, 1.3, e, f > 0 && fancy && extra > 0.4);
          }
        }
        if (dorm) {
          const dw = 1.35, dh = 1.2, e = -0.55, y = top + (o.eave - e - 0.1) * o.pitch * 0.72, back = e - (dh + 0.9) / o.pitch - 0.3;
          paint(c, o.wall); pane(mid, y - 0.7, dw, dh + 0.7, e);
          for (const q of [-1, 1]) face([at(mid + (q * dw) / 2, y - 0.7, e), at(mid + (q * dw) / 2, y - 0.7, back), at(mid + (q * dw) / 2, y + dh, back), at(mid + (q * dw) / 2, y + dh, e)], [[0, 0], [2, 0], [2, 2], [0, 2]], [dir[0] * q, 0, dir[1] * q]);
          face([at(mid - dw / 2, y + dh, e), at(mid + dw / 2, y + dh, e), at(mid, y + dh + 0.85, e)], [[0, 0], [dw, 0], [dw / 2, 0.85]], front);
          pitched(mid, dw, y + dh, 0.85, e, back, 0.2, 0.22); window(mid, y + 0.1, 0.75, 0.9, e, false);
        }
      }
      run += l;
    });
    const eave = inset(poly, -o.eave), up = small ? Math.sqrt(size) * 0.55 * o.pitch : rise, ridge = small ? poly : inset(poly, deep), c: P = [poly.reduce((n, q) => n + q[0], 0) / poly.length, poly.reduce((n, q) => n + q[1], 0) / poly.length], y = top - 0.05;
    const high = ridge.map((q) => (small ? 0 : y + up * Math.min(1, (Math.min(...poly.map((v, k) => away(q[0], q[1], v, poly[(k + 1) % poly.length]))) + o.eave) / (deep + o.eave))));
    eave.forEach((a, i) => {
      const j = (i + 1) % poly.length, b = eave[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = Math.hypot(up, deep + o.eave), [p, q] = [poly[i], poly[j]];
      if (l < 0.05) return;
      paint(roof, 3);
      if (small) face([[a[0], y, a[1]], [b[0], y, b[1]], [c[0], y + up + 0.2, c[1]]], [[0, 0], [l, 0], [l / 2, e]], [0, 1, 0]);
      else for (const t of [[[a[0], y, a[1]], [b[0], y, b[1]], [ridge[j][0], high[j], ridge[j][1]]], [[a[0], y, a[1]], [ridge[j][0], high[j], ridge[j][1]], [ridge[i][0], high[i], ridge[i][1]]]] as V[][]) face(t, t.map((v): P => [((v[0] - a[0]) * (b[0] - a[0]) + (v[2] - a[1]) * (b[1] - a[1])) / l, ((v[1] - y) * e) / Math.max(up, 0.01)]), [0, 1, 0]);
      if (lite) return;
      paint(o.trim, 4, 0.3);
      face([[a[0], y - 0.13, a[1]], [b[0], y - 0.13, b[1]], [b[0], y, b[1]], [a[0], y, a[1]]], [[0, 0], [l, 0], [l, 0.13], [0, 0.13]], [b[1] - a[1], 0, a[0] - b[0]]);
      face([[p[0], y - 0.13, p[1]], [q[0], y - 0.13, q[1]], [b[0], y - 0.13, b[1]], [a[0], y - 0.13, a[1]]], [[0, 0], [l, 0], [l, 0.5], [0, 0.5]], [0, -1, 0]);
    });
    if (name === "hut" && !lite) {
      const apex = y + up + 0.2;
      paint(o.roof[0], 3);
      for (const a of eave) { const [x, z, t] = [c[0] - a[0], c[1] - a[1], apex - y], w = Math.hypot(x, z), long = Math.hypot(w, t); s.at(a[0], y + 0.012, a[1], Math.atan2(x, z), () => { for (let k = 0, n = Math.round(long / 0.24); k < n; k++) s.box([0.17, 0.022, long / n + 0.03], [0, 0.012, ((k + 0.5) * long) / n], 0.004, [0.05, 0, 0]); }, 1, [-Math.atan2(t, w), 0, 0]); }
      paint(o.trim, 4, 0.2);
      s.turn([[0.17, 0], [0.17, 0.05], [0.09, 0.09], [0.055, 0.17], [0.1, 0.22], [0.12, 0.29], [0.09, 0.36], [0.035, 0.41], [0.022, 0.52], [0.0005, 0.66]], [c[0], apex - 0.04, c[1]], 16, { sharp: 0.9 });
    }
    if (!small) {
      paint(o.pitch > 0.4 ? "#7d7970" : roof, 4, 0);
      for (const f of T.ShapeUtils.triangulateShape(ridge.map((q) => new T.Vector2(...q)), [])) face(f.map((k): V => [ridge[k][0], high[k], ridge[k][1]]), f.map((k): P => ridge[k]), [0, 1, 0]);
      if (o.pitch > 0.4) for (let j = 0; j < Math.min(3, size / 200); j++) { const q = ridge[Math.floor(r() * ridge.length)], x = q[0] + (c[0] - q[0]) * 0.1, z = q[1] + (c[1] - q[1]) * 0.1; paint("#8d6a56", 2); s.box([0.7, 3, 0.55], [x, top + up + 0.3, z], 0); if (!lite) { paint(o.trim, 4); s.box([0.84, 0.14, 0.7], [x, top + up + 1.8, z], 0); } }
    }
    if (fancy && !small && h > 5.8) {
      let turret = -1, close = 44;
      poly.forEach((q, i) => { const a = poly[(i + poly.length - 1) % poly.length], b = poly[(i + 1) % poly.length], bend = (q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0]), d = Math.min(...EYE.map((e) => Math.hypot(e[0] - q[0], e[1] - q[1]))), seen = EYE.some((e) => !inside(poly, q[0] + (e[0] - q[0]) * 0.04, q[1] + (e[1] - q[1]) * 0.04)); if (bend > 3 && seen && d < close) { close = d; turret = i; } });
      if (turret >= 0) {
        const [x, z] = poly[turret], n = lite ? 6 : 10, R = 1.25, y0 = top - 2.2, y1 = top + 1.5, ring = (rad: number, j: number): P => [x + Math.cos((j / n) * Math.PI * 2) * rad, z + Math.sin((j / n) * Math.PI * 2) * rad], wall = pick(o.c), cone = pick(o.roof);
        for (let j = 0; j < n; j++) {
          const [a, b, e, f, g, h2] = [ring(R, j), ring(R, j + 1), ring(R + 0.3, j), ring(R + 0.3, j + 1), ring(0.35, j), ring(0.35, j + 1)], w = (2 * Math.PI * R) / n, hint: V = [(a[0] + b[0]) / 2 - x, 0, (a[1] + b[1]) / 2 - z];
          paint(wall, 0); face([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [[j * w, y0], [j * w + w, y0], [j * w + w, y1], [j * w, y1]], hint);
          paint(cone, 3); face([[e[0], y1 - 0.15, e[1]], [f[0], y1 - 0.15, f[1]], [x, y1 + 3.3, z]], [[j * w, 0], [j * w + w, 0], [j * w + w / 2, 3.6]], [hint[0], 1, hint[2]]);
          paint(o.trim, 4); face([[g[0], y0 - 1, g[1]], [h2[0], y0 - 1, h2[1]], [b[0], y0, b[1]], [a[0], y0, a[1]]], [[0, 0], [w, 0], [w, 1], [0, 1]], [hint[0], -1, hint[2]]);
          if (lite) continue;
          face([[a[0], y1 - 0.15, a[1]], [b[0], y1 - 0.15, b[1]], [f[0], y1 - 0.15, f[1]], [e[0], y1 - 0.15, e[1]]], [[0, 0], [w, 0], [w, 0.3], [0, 0.3]], [0, -1, 0]);
          const t = (p: P, q: P, k: number): P => [x + (p[0] + (q[0] - p[0]) * k - x) * 1.02, z + (p[1] + (q[1] - p[1]) * k - z) * 1.02];
          paint(o.timber!, 4, 0.5);
          for (const [k0, k1, g0, g1] of [[0, 0.14, y0, y1], [0, 1, y0, y0 + 0.2], [0, 1, y0 + 1.7, y0 + 1.88]]) { const [u, v] = [t(a, b, k0), t(a, b, k1)]; face([[u[0], g0, u[1]], [v[0], g0, v[1]], [v[0], g1, v[1]], [u[0], g1, u[1]]], [[0, g0], [0.2, g0], [0.2, g1], [0, g1]], hint); }
          if (j % 2 === 0) { const [u, v] = [t(a, b, 0.24), t(a, b, 0.9)]; paint("#7d5a34", 6, 0); face([[u[0], y0 + 2.1, u[1]], [v[0], y0 + 2.1, v[1]], [v[0], y1 - 0.4, v[1]], [u[0], y1 - 0.4, u[1]]], [[0, 0], [0.5, 0], [0.5, 1.2], [0, 1.2]], hint); }
        }
      }
    }
  };
  for (const [i, o] of Object.entries(B)) house(+i === 35 ? BEHIND : BUILDINGS[+i], o, 0, +i + 1);
  for (const [i, o] of Object.entries(K)) house(BLOCKS[+i], o, 0.07, +i + 101);
  return solids;
};
