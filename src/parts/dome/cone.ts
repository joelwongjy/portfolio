import { cross, lerp, Soup, sub, unit, type V } from "./soup";

export const C: [number, number] = [135, -47];
export const SKIRT = 5.5;
const D = Math.PI / 180, TAU = Math.PI * 2;
const LIME = "#e9dcc2", PALE = "#f3ead6", BASE = "#a99f8f", GREEN = "#5b9281", COPPER = "#a4623c", BRASS = "#b98f45", NIGHT = "#141d33", INK = "#223763";
// wall of the drum, the balcony under the great dome, and the dome itself: a ball of radius R about [C, MID]
const WALL = 32.6, EAVE = 12.3, HALL = 17.4, MID = 14.7, R = 16;
const SLIT = 10, GAP = 2.7, LOW = 19, OVER = 101, TILT = 40;
const BAYS = 30, BAY = 360 / BAYS;

export const polar = (r: number, az: number, y: number, side = 0): V => {
  const s = Math.sin(az * D), c = Math.cos(az * D);
  return [C[0] + r * s + side * c, y, C[1] - r * c + side * s];
};
const add = (p: V, ...q: [V, number][]): V => q.reduce((a, [v, k]): V => [a[0] + v[0] * k, a[1] + v[1] * k, a[2] + v[2] * k], p);
const out = (az: number): V => [Math.sin(az * D), 0, -Math.cos(az * D)];
const FORE = out(SLIT), SIDE: V = [Math.cos(SLIT * D), 0, Math.sin(SLIT * D)], UP: V = [0, 1, 0], HEART: V = [C[0], MID, C[1]];

// a turned shape about any upright axis: the profile runs upwards on the outside and inwards on top
const turned = (s: Soup, at: [number, number], line: [number, number][], n: number, from = 0, to = 360) => {
  for (let k = 0; k < line.length - 1; k++) {
    const [[r0, y0], [r1, y1]] = [line[k], line[k + 1]], l = Math.hypot(r1 - r0, y1 - y0), r = Math.max(r0, r1);
    s.sheet((u, v) => { const a = (to + (from - to) * u) * D, q = r0 + (r1 - r0) * v; return [at[0] + Math.sin(a) * q, y0 + (y1 - y0) * v, at[1] - Math.cos(a) * q]; }, Math.max(3, Math.round((n * (to - from)) / 360)), 1, { uv: (u, v) => [u * r * (to - from) * D, (Math.abs(y1 - y0) > 0.01 ? y0 : 0) + v * l] });
  }
};
const block = (s: Soup, az: number, w: number, r0: number, r1: number, y0: number, y1: number) => {
  const at = (r: number, y: number, e: number) => polar(r, az, y, (e * w) / 2);
  s.quad(at(r1, y0, 1), at(r1, y0, -1), at(r1, y1, -1), at(r1, y1, 1)); s.quad(at(r0, y0, 1), at(r1, y0, 1), at(r1, y1, 1), at(r0, y1, 1));
  s.quad(at(r1, y0, -1), at(r0, y0, -1), at(r0, y1, -1), at(r1, y1, -1)); s.quad(at(r1, y1, 1), at(r1, y1, -1), at(r0, y1, -1), at(r0, y1, 1));
};
const facing = (az: number, y: number, r: number) => (x: number, h: number, d = 0): V => polar(r + d, az, y + h, -x);

// the shed for the queue stands against this stretch of wall
const shed = (az: number) => { const p = polar(WALL, az, 0), x = p[0] - 163.28, z = p[2] + 115.81, l = x * 0.92421 + z * 0.38188; return Math.cos((az - 20) * D) > 0.7 && l > -4 && l < 11.6; };

// eight ages of the moon in copper, set in a band of dark tile
const moon = (s: Soup, az: number, age: number, r: number) => {
  const f = facing(az, 11.02, WALL + 0.17), n = 6, lit = Math.cos((age / 8) * TAU), way = age < 4 ? 1 : -1;
  if (age % 8 === 0) { s.use({ c: COPPER, rough: 0.5, mode: 7 }); for (let i = 0; i < 10; i++) { const [a, b] = [(i / 10) * TAU, ((i + 1) / 10) * TAU], q = (g: number, k: number) => f(Math.cos(g) * k, Math.sin(g) * k); s.quad(q(a, r * 0.86), q(a, r), q(b, r), q(b, r * 0.86)); } return; }
  s.use({ c: "#e0a56a", rough: 0.35, mode: 0, glow: 0.12 });
  for (let i = 0; i < n; i++) {
    const at = (k: number): [V, V] => { const g = -Math.PI / 2 + (k / n) * Math.PI, y = Math.sin(g) * r, x = Math.cos(g) * r * way; return [f(x, y), f(x * lit, y)]; }, [[a, b], [c, d]] = [at(i), at(i + 1)];
    if (way > 0) s.quad(b, a, c, d); else s.quad(a, b, d, c);
  }
};

const drum = (s: Soup, fine: boolean) => {
  const n = fine ? 60 : 30, at = C;
  s.use({ c: BASE, rough: 0.85, mode: 2 });
  turned(s, at, [[WALL + 0.62, SKIRT], [WALL + 0.55, 6.85], [WALL + 0.32, 7.05], [WALL, 7.05]], n);
  s.use({ c: LIME, rough: 0.75, mode: 2, glow: 0.05 });
  turned(s, at, [[WALL, 7.05], [WALL, 10.36]], n);
  // the back of the far wall, seen from under the building
  if (fine) { s.use({ c: "#4a4742", rough: 0.9, mode: 2 }); turned(s, at, [[WALL - 0.12, 12.2], [WALL - 0.12, SKIRT]], n); }
  s.use({ c: PALE, rough: 0.65, mode: 2, glow: 0.05 });
  if (fine) turned(s, at, [[WALL, 10.3], [WALL + 0.26, 10.4], [WALL + 0.26, 10.52], [WALL + 0.14, 10.54]], n);
  s.use({ c: INK, rough: 0.3, mode: 8 });
  turned(s, at, [[WALL + 0.14, 10.5], [WALL + 0.14, 11.56]], n);
  s.use({ c: PALE, rough: 0.65, mode: 2, glow: 0.05 });
  turned(s, at, fine ? [[WALL + 0.14, 11.52], [WALL + 0.34, 11.6], [WALL + 0.42, 11.8], [WALL + 0.82, 11.98], [WALL + 0.9, 12.12], [WALL + 0.9, 12.28], [WALL + 0.5, 12.36]] : [[WALL + 0.14, 11.52], [WALL + 0.9, 12.05], [WALL + 0.9, 12.28], [WALL + 0.5, 12.36]], n);
  s.use({ c: COPPER, rough: 0.55, mode: 7 }); turned(s, at, [[WALL + 0.94, 12.2], [WALL + 0.94, 12.34], [WALL + 0.78, 12.36]], n);
  s.use({ c: "#7f8a90", rough: 0.6, mode: 9 });
  turned(s, at, [[WALL + 0.5, 12.3], [HALL + 0.4, 13.7]], fine ? 40 : 30);
  // the upper ring that carries the great dome, with its gallery
  s.use({ c: LIME, rough: 0.75, mode: 2, glow: 0.05 });
  turned(s, at, [[HALL - 0.5, 13.3], [HALL - 0.5, 14.2], [HALL, 14.35], [HALL, 14.62], [R + 0.1, 14.66]], fine ? 48 : 30);
  s.use({ c: COPPER, rough: 0.5, mode: 7 });
  turned(s, at, [[R + 0.42, 14.66], [R + 0.42, 15.05], [R + 0.05, 15.2], [R - 0.3, 15.2]], fine ? 48 : 30);
  if (fine) {
    s.use({ c: BRASS, rough: 0.4 });
    for (const y of [15.02, 15.52]) for (let i = 0; i < 40; i++) s.pipe([polar(HALL - 0.12, i * 9, y), polar(HALL - 0.12, i * 9 + 9, y)], 0.035, 3);
    for (let i = 0; i < 40; i++) s.pipe([polar(HALL - 0.12, i * 9, 14.6), polar(HALL - 0.12, i * 9, 15.52)], 0.035, 3);
  }
  for (let i = 0; i < BAYS; i++) {
    const az = i * BAY, mid = az + BAY / 2;
    if (!fine && Math.cos((az - 10) * D) < -0.2) continue;
    if (!shed(az)) {
      s.use({ c: PALE, rough: 0.7, mode: 2, glow: 0.05 }); block(s, az, 0.95, WALL - 0.1, WALL + 0.36, 7, 10.32);
      if (fine) { s.use({ c: BASE, rough: 0.85, mode: 2 }); block(s, az, 1.2, WALL, WALL + 0.5, 7, 7.5); s.use({ c: COPPER, rough: 0.5, mode: 7 }); block(s, az, 1.08, WALL, WALL + 0.44, 10.02, 10.16); }
    }
    if (fine) for (const k of [0, 1]) moon(s, az + k * BAY / 2, (i * 2 + k) % 8, 0.36);
    if (shed(mid)) continue;
    const f = facing(mid, 7.05, WALL);
    if (i % 2) {
      // three narrow lights under one lintel
      for (const x of [-1.15, 0, 1.15]) { s.use({ c: "#1d2c49", rough: 0.12, glow: 0.25 }); s.quad(f(x - 0.36, 0.55, 0.03), f(x + 0.36, 0.55, 0.03), f(x + 0.36, 2.72, 0.03), f(x - 0.36, 2.72, 0.03)); }
      if (!fine) continue;
      s.use({ c: PALE, rough: 0.7, mode: 2, glow: 0.05 });
      for (const x of [-1.62, -0.57, 0.57, 1.62]) s.bar(f(x, 0.5, 0.08), f(x, 2.76, 0.08), 0.2, 0.26);
      s.bar(f(-1.86, 2.86, 0.1), f(1.86, 2.86, 0.1), 0.34, 0.24); s.bar(f(-1.86, 0.44, 0.14), f(1.86, 0.44, 0.14), 0.42, 0.16);
      s.use({ c: COPPER, rough: 0.5, mode: 7 }); for (const x of [-1.15, 0, 1.15]) for (const y of [1.25, 1.98]) s.bar(f(x - 0.4, y, 0.05), f(x + 0.4, y, 0.05), 0.05);
    } else if (fine) {
      s.use({ c: PALE, rough: 0.7, mode: 2, glow: 0.05 });
      for (const [a, b, c, d] of [[-1.75, 0.6, 1.75, 0.6], [-1.75, 2.7, 1.75, 2.7], [-1.75, 0.6, -1.75, 2.7], [1.75, 0.6, 1.75, 2.7]]) s.bar(f(a, b, 0.03), f(c, d, 0.03), 0.12, 0.12);
    }
  }
};

// everything of a triangle that lies outside the slot of the shutters
type Side = (p: V) => number;
const rel = (p: V) => sub(p, HEART), dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const slot = (wide: number, lo: number, hi: number): Side[] => { const edge = (g: number, k: number): Side => { const m = add([0, 0, 0], [FORE, -Math.sin(g * D) * k], [UP, Math.cos(g * D) * k]); return (p) => dot(rel(p), m); }; return [(p) => wide - dot(rel(p), SIDE), (p) => wide + dot(rel(p), SIDE), edge(lo, 1), edge(hi, -1)]; };
const cut = (poly: V[], side: Side, keep: number) => {
  const made: V[] = [];
  poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length], [p, q] = [side(a) * keep, side(b) * keep]; if (p >= 0) made.push(a); if (p >= 0 !== q >= 0) made.push(lerp(a, b, p / (p - q))); });
  return made;
};
const spare = (s: Soup, poly: V[], sides: Side[], uv: (p: V) => [number, number]) => {
  let rest = poly;
  const put = (q: V[]) => { for (let i = 1; i < q.length - 1; i++) { const t = [q[0], q[i], q[i + 1]]; s.tri(t[0], t[1], t[2], t.map(uv), t.map((p) => unit(rel(p)))); } };
  if (!sides.every((f) => poly.some((p) => f(p) > 0))) { put(poly); return; }
  for (const f of sides) { put(cut(rest, f, -1)); rest = cut(rest, f, 1); if (rest.length < 3) return; }
};
const ball = (az: number, el: number, r = R): V => [C[0] + Math.sin(az * D) * Math.cos(el * D) * r, MID + Math.sin(el * D) * r, C[1] - Math.cos(az * D) * Math.cos(el * D) * r];
const across = (x: number, g: number, r: number): V => { const k = Math.sqrt(r * r - x * x); return add(HEART, [SIDE, x], [FORE, k * Math.cos(g * D)], [UP, k * Math.sin(g * D)]); };

const great = (s: Soup, fine: boolean) => {
  const n = fine ? 30 : 20, gore = 360 / n, hole = slot(GAP, LOW, OVER), rows = fine ? [1.5, 15, 30, 45, 60, 74, 90] : [1.5, 20, 40, 60, 78, 90];
  s.use({ c: GREEN, rough: 0.62, mode: 7, glow: 0.04 });
  for (let i = 0; i < n; i++) for (let k = 0; k < rows.length - 1; k++) {
    const a = i * gore, b = a + gore, [e, g] = [rows[k], rows[k + 1]], q = [ball(b, e), ball(a, e), ball(a, g), ball(b, g)];
    const uv = (p: V): [number, number] => { const d = rel(p); let z = Math.atan2(d[0], -d[2]) / D - a; if (z < -180) z += 360; return [(Math.min(1, Math.max(0, z / gore)) + i) * 2.4, (Math.asin(Math.min(1, d[1] / R)) / D) * 0.28]; };
    spare(s, q[2][0] === q[3][0] && g === 90 ? q.slice(0, 3) : q, hole, uv);
  }
  if (fine) {
    s.use({ c: "#4d8272", rough: 0.6, mode: 7 });
    const free = slot(GAP + 4.4, -5, OVER + 6);
    for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) {
      const [e, g] = [rows[k], rows[k + 1]], az = i * gore, [p, q] = [ball(az, e, R + 0.05), ball(az, g, R + 0.05)];
      if (free.every((f) => f(lerp(p, q, 0.5)) > 0)) continue;
      const w = 0.07, t: V = [Math.cos(az * D) * w, 0, Math.sin(az * D) * w], [a, b, c, d] = [sub(p, t), add(p, [t, 1]), add(q, [t, 1]), sub(q, t)], [o, m] = [ball(az, e, R + 0.12), ball(az, g, R + 0.12)];
      s.quad(o, a, d, m); s.quad(b, o, m, c);
    }
  }
  // the two shutters, drawn apart, and the leaf that stays shut below the slot
  const leaf = (x0: number, x1: number, g0: number, g1: number, r: number, thick: number, c: string, steps: number) => {
    s.use({ c, rough: 0.48, mode: 7 });
    const nx = fine ? 2 : 1;
    s.sheet((u, v) => across(x0 + (x1 - x0) * u, g0 + (g1 - g0) * v, r), nx, steps, { flip: true, uv: (u, v) => [(x0 + (x1 - x0) * u) * 0.7, v * steps] });
    for (const e of [0, 1]) s.sheet((u, v) => across(e ? x1 : x0, g0 + (g1 - g0) * v, r - thick * (e ? u : 1 - u)), 1, steps, { flip: true });
    for (const e of [0, 1]) s.sheet((u, v) => across(x0 + (x1 - x0) * u, e ? g1 : g0, r - thick * (e ? v : 1 - v)), nx, 1, { flip: true });
  };
  const st = fine ? 15 : 7;
  for (const e of [-1, 1]) {
    const a = e < 0 ? -GAP - 3.1 : GAP + 0.12, b = e < 0 ? -GAP - 0.12 : GAP + 3.1;
    leaf(a, b, 9, 103, R + 0.62, 0.36, COPPER, st);
    s.use({ c: "#6d4029", rough: 0.6, mode: 7 }); leaf(e < 0 ? -GAP - 0.16 : GAP - 0.1, e < 0 ? -GAP + 0.1 : GAP + 0.16, 4, 108, R + 0.36, 1.1, "#6d4029", st);
    if (fine) { s.use({ c: BRASS, rough: 0.4 }); for (let g = 14; g < 102; g += 11) { const k = (x: number, r: number) => across(x, g, r); s.bar(k(a + 0.05, R + 0.66), k((a + b) / 2, R + 0.72), 0.16, 0.12); s.bar(k((a + b) / 2, R + 0.72), k(b - 0.05, R + 0.66), 0.16, 0.12); } }
  }
  leaf(-GAP, GAP, 3, LOW, R + 0.24, 0.3, COPPER, 3);
  for (const g of [3.5, 107]) { s.use({ c: "#6d4029", rough: 0.6, mode: 7 }); s.bar(across(-GAP - 3.2, g, R + 0.25), across(GAP + 3.2, g, R + 0.25), 0.4, 0.4); }
  // the room behind the slot
  const deep = R - 0.55, g0 = 17;
  s.use({ c: NIGHT, rough: 0.9, glow: 0.35 });
  s.sheet((u, v) => ball(u * 360, g0 + (90 - g0) * v, deep), fine ? 30 : 14, fine ? 5 : 3, { flip: false });
  const floor = MID + Math.sin(g0 * D) * deep, fr = Math.cos(g0 * D) * deep;
  s.use({ c: "#3c2a22", rough: 0.8 }); s.poly(Array.from({ length: 16 }, (_, i) => polar(fr, -i * 22.5, floor)));
  if (fine) { s.use({ c: "#ffc27a", rough: 0.5, glow: 1.6 }); for (const e of [-1, 1]) s.bar(across(e * (GAP + 0.5), 22, deep - 0.3), across(e * (GAP + 0.5), 60, deep - 0.3), 0.14); }
};

// the great refractor, looking out through the slot
const scope = (s: Soup, fine: boolean) => {
  const way = add([0, 0, 0], [FORE, Math.cos(TILT * D)], [UP, Math.sin(TILT * D)]), over = unit(cross(SIDE, way)), root: V = [C[0], MID + 6.6, C[1]], n = fine ? 22 : 10;
  const tube = (rows: [number, number][]) => { for (let k = 0; k < rows.length - 1; k++) { const [[a, r], [b, q]] = [rows[k], rows[k + 1]]; s.sheet((u, v) => { const g = u * TAU, w = r + (q - r) * v; return add(root, [way, a + (b - a) * v], [SIDE, Math.cos(g) * w], [over, Math.sin(g) * w]); }, n, 1, { flip: dot(cross(SIDE, over), way) < 0, uv: (u, v) => [u * 6, a + (b - a) * v] }); } };
  s.use({ c: "#efe6d0", rough: 0.35, glow: 0.05 }); tube([[-5, 0.8], [-4.2, 1.05], [5, 1.18], [16.4, 1.36]]);
  s.use({ c: INK, rough: 0.3 }); tube([[14.6, 1.44], [18.6, 1.62]]);
  s.use({ c: BRASS, rough: 0.35, mode: 7 }); for (const [t, r] of [[4.8, 1.24], [11.6, 1.36], [14.3, 1.46]]) tube([[t, r - 0.1], [t, r + 0.1], [t + 0.42, r + 0.1], [t + 0.42, r - 0.1]]);
  tube([[18.4, 1.5], [18.4, 1.74], [18.75, 1.76], [18.75, 1.5]]);
  s.use({ c: "#0d1018", rough: 0.8 }); tube([[18.75, 1.5], [17.4, 1.46]]);
  s.use({ c: "#6f9fc4", rough: 0.08, glow: 0.35 }); tube([[17.5, 1.46], [17.75, 0.8], [17.85, 0.02]]);
  s.use({ c: "#2c3a56", rough: 0.5 }); for (const e of [-1, 1]) s.bar(add(root, [SIDE, e * 1.5], [UP, -2.4]), add(root, [SIDE, e * 1.5], [UP, 0.5]), 0.5, 1.6);
  if (!fine) return;
  s.use({ c: BRASS, rough: 0.35 });
  for (const e of [-1, 1]) s.pipe([add(root, [way, 2], [SIDE, e * 1.05], [over, 1.1]), add(root, [way, 15.6], [SIDE, e * 1.05], [over, 1.32])], 0.13, 6);
};

// a small finder's turret and a ring sphere, so that the roof is not even all round
const roof = (s: Soup, fine: boolean) => {
  const p = polar(25.6, -58, 0), at: [number, number] = [p[0], p[2]], n = fine ? 28 : 12;
  s.use({ c: LIME, rough: 0.75, mode: 2, glow: 0.05 }); turned(s, at, [[3.1, 12.4], [3.1, 16.2]], n);
  s.use({ c: PALE, rough: 0.65, mode: 2, glow: 0.05 }); turned(s, at, [[3.12, 16], [3.45, 16.25], [3.45, 16.5], [2.9, 16.55]], n);
  s.use({ c: GREEN, rough: 0.62, mode: 7, glow: 0.04 }); turned(s, at, (fine ? [0, 14, 28, 42, 56, 70, 82, 90] : [0, 30, 60, 90]).map((g): [number, number] => [Math.max(0.02, Math.cos(g * D) * 3.05), 16.5 + Math.sin(g * D) * 3.05]), n);
  s.use({ c: COPPER, rough: 0.5, mode: 7 }); turned(s, at, [[0.42, 19.45], [0.5, 19.7], [0.2, 20], [0.08, 21.6], [0.01, 21.7]], fine ? 10 : 5);
  if (fine) for (let i = 0; i < 8; i++) { const a = i * 45, o = (r: number, y: number, x: number): V => add([at[0], y, at[1]], [out(a), r], [[Math.cos(a * D), 0, Math.sin(a * D)], x]); s.use({ c: "#1d2c49", rough: 0.12, glow: 0.25 }); s.quad(o(3.13, 13.9, 0.34), o(3.13, 13.9, -0.34), o(3.13, 15.5, -0.34), o(3.13, 15.5, 0.34)); s.use({ c: PALE, rough: 0.7, mode: 2 }); s.bar(o(3.16, 13.8, -0.55), o(3.16, 13.8, 0.55), 0.26, 0.14); }
  const q = polar(26.4, 58, 0), hub: V = [q[0], 16.7, q[2]], m = fine ? 30 : 12, tip = 34 * D;
  s.use({ c: LIME, rough: 0.75, mode: 2, glow: 0.05 }); turned(s, [q[0], q[2]], [[1.6, 12.4], [1.5, 12.95], [0.7, 13.1], [0.5, 14.1], [0.9, 14.3], [0.02, 14.35]], fine ? 16 : 8);
  s.use({ c: BRASS, rough: 0.38, mode: 7 });
  const ring = (a: V, b: V, r: number, w: number) => s.pipe(Array.from({ length: m + 1 }, (_, i) => add(hub, [a, Math.cos((i / m) * TAU) * r], [b, Math.sin((i / m) * TAU) * r])), w, fine ? 5 : 3);
  const pole: V = [Math.sin(tip), Math.cos(tip), 0], flat = cross(pole, [0, 0, 1]);
  ring([1, 0, 0], UP, 2.45, 0.12); ring(flat, [0, 0, 1], 2.3, 0.1); ring(pole, [0, 0, 1], 2.3, 0.07);
  if (!fine) return;
  for (const h of [-1.15, 1.15]) ring(add([0, 0, 0], [flat, 1]), [0, 0, 1], 0.01, 0.01), s.pipe(Array.from({ length: 21 }, (_, i) => add(hub, [pole, h], [flat, Math.cos((i / 20) * TAU) * 1.98], [[0, 0, 1], Math.sin((i / 20) * TAU) * 1.98])), 0.06, 4);
  s.pipe([add(hub, [pole, -2.7]), add(hub, [pole, 3.1])], 0.07, 6);
  s.use({ c: INK, rough: 0.3 }); s.sheet((u, v) => { const a = -u * TAU, e = (v - 0.5) * Math.PI; return add(hub, [[Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)], 0.5]); }, 12, 6);
};

export const dome = (s: Soup, fine: boolean) => { drum(s, fine); great(s, fine); scope(s, fine); roof(s, fine); };
