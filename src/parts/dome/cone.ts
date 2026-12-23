import { cross, lerp, Soup, sub, table, unit, type V } from "./soup";

export const C: [number, number] = [135, -47];
export const RIBS = 34, STEP = 360 / RIBS, FIRST = 93.17, SKIRT = 5.5;
const WHITE = "#ffeed3", BONE = "#fae6c9", D = Math.PI / 180;
const TIPS: Record<number, number> = { 0: 24.7, 1: 24.75, 5: 25, 6: 24.9, 11: 26.25, 12: 26.95, 13: 27.85 };
const UPPER: [number, number][] = [[113, 29.8], [137.1, 30.8], [156.1, 31.75]];
const SLOPE: [number, number][] = [[10.3, 21.08], [12.6, 19.62], [15.2, 17.95], [20, 14.95], [25, 11.7], [28.7, 9.15], [33.2, SKIRT]];

export const polar = (r: number, az: number, y: number, side = 0): V => {
  const s = Math.sin(az * D), c = Math.cos(az * D);
  return [C[0] + r * s + side * c, y, C[1] - r * c + side * s];
};
const slope = (r: number) => table(SLOPE, r);
const lip1 = (az: number) => 11.62 - 0.12 * Math.sin(az * D);
const lip2 = (az: number): [number, number] => [8 + 0.4 * (1 - Math.cos(az * D)), 25 + 0.83 * Math.sin(az * D) - 0.3 * Math.cos(az * D)];
const TOP = { x: -0.2, z: -0.88, r: 5.88, y: 25.78, dz: -0.084 };
const lip3 = (az: number, r = TOP.r, down = 0): V => { const x = r * Math.sin(az * D), z = -r * Math.cos(az * D); return [C[0] + TOP.x + x, TOP.y + TOP.dz * z - down, C[1] + TOP.z + z]; };

const blade = (s: Soup, az: number, outline: [number, number][], thick: (y: number) => number) => {
  const L = outline.map(([r, y]) => polar(r, az, y, thick(y) / 2)), R = outline.map(([r, y]) => polar(r, az, y, -thick(y) / 2));
  const half = outline.length / 2;
  for (let i = 0; i < half - 1; i++) {
    const [o, q, m, n] = [i, i + 1, outline.length - 2 - i, outline.length - 1 - i];
    s.quad(R[o], R[q], R[m], R[n]); s.quad(L[n], L[m], L[q], L[o]);
  }
  for (let i = 0; i < outline.length; i++) { const j = (i + 1) % outline.length; s.quad(L[i], L[j], R[j], R[i]); }
};

const rib = (s: Soup, az: number, tip: number | undefined, cuts: number) => {
  const from = tip ? 13.9 : 10.45, rows = Array.from({ length: cuts + 1 }, (_, i) => from + (33.2 - from) * (i / cuts));
  const at = (r: number) => {
    const t = (r - 10.3) / 22.2, w = 0.42 + 0.4 * t, h = 0.62 + 0.62 * t, y = slope(r);
    return { a: polar(r + 0.52 * h, az, y + 0.85 * h, -w / 2), b: polar(r + 0.52 * h, az, y + 0.85 * h, w / 2), c: polar(r, az, y - 0.1, -w / 2 - 0.05), d: polar(r, az, y - 0.1, w / 2 + 0.05) };
  };
  const k = rows.map(at);
  for (let i = 0; i < cuts; i++) {
    const [p, q] = [k[i], k[i + 1]], v0 = i / cuts, v1 = (i + 1) / cuts;
    s.quad(p.a, p.b, q.b, q.a, [[0.5, v0], [0.5, v0], [0.5, v1], [0.5, v1]]);
    s.quad(p.b, p.d, q.d, q.b, [[0.4, v0], [0.05, v0], [0.05, v1], [0.4, v1]]);
    s.quad(p.c, p.a, q.a, q.c, [[0.95, v0], [0.6, v0], [0.6, v1], [0.95, v1]]);
  }
  s.quad(k[0].a, k[0].c, k[0].d, k[0].b);
  const e = k[cuts]; s.quad(e.a, e.b, e.d, e.c);
  if (!tip) return;
  const h = tip - 22.5, notch = tip - (0.6 + 0.25 * h);
  const out: [number, number][] = [[12.02, tip], [12.2, tip - 0.35 * h], [12.42, 22.6], [12.62, 21.7], [12.95, 20.9], [13.5, 20.1], [14.4, slope(14.4) + 0.62]];
  const into: [number, number][] = [[13.2, slope(13.2)], [12, 20.1], [11.5, 20.9], [11.35, 21.7], [11.45, 22.7], [11.58, notch], [11.98, tip]];
  const lines = [...out, ...into];
  const step = notch + 0.35;
  lines.splice(1, 0, [12.1, step]); lines.splice(lines.length - 1, 0, [11.8, step]);
  blade(s, az, lines, (y) => 0.4 - 0.26 * Math.max(0, (y - 22.5) / (tip - 22.5)));
};

const ring = (s: Soup, n: number, edge: (az: number, k: number) => V, k: number, o: { flip?: boolean; ks?: number } = {}) =>
  s.sheet((u, v) => edge(-u * 360, v * k), n, o.ks ?? k, { flip: o.flip, uv: (u, v) => [u * n, v] });

const along = (pts: V[], t: number): V => { const i = Math.min(pts.length - 2, Math.floor(t)); return lerp(pts[i], pts[i + 1], t - i); };

export const crown = (s: Soup, fine: boolean) => {
  const n = fine ? 96 : 32;
  s.use({ c: "#1c1c1b", rough: 0.9 });
  ring(s, fine ? 68 : 34, (az, t) => along([polar(10.5, az, 20.9), polar(10.2, az, 21.3)], t), 1);
  s.use({ c: BONE, rough: 0.55, mode: 4, glow: 0.26 });
  ring(s, n, (az, t) => { const r = lip1(az); return along([polar(10.15, az, 21.3), polar(10.75, az, 21.5), polar(r - 0.25, az, 21.98), polar(r, az, 22.45), polar(r, az, 22.62), polar(r - 0.25, az, 22.66), polar(8.2, az, 22.62)], t); }, 6);
  ring(s, n, (az, t) => { const [r, y] = lip2(az); return along([polar(8.5, az, 22.6), polar(6.9, az, y - 0.85), polar(r - 0.7, az, y - 0.38), polar(r, az, y - 0.06), polar(r, az, y + 0.1), polar(r - 0.3, az, y + 0.13), polar(3.6, az, y + 0.13)], t); }, 6);
  ring(s, fine ? 72 : 28, (az, t) => { const y = lip2(az)[1]; const b = polar(5.1, az, y + 0.1); return along([[b[0] + TOP.x, b[1], b[2] + TOP.z], lip3(az, 4.2, 0.55), lip3(az, TOP.r - 0.5, 0.26), lip3(az, TOP.r, 0.05), lip3(az, TOP.r, -0.08), lip3(az, TOP.r - 0.25, -0.12), lip3(az, 0.01, -0.3)], t); }, 6);
  s.use({ c: WHITE, rough: 0.5, glow: 0.26 });
  for (const [az, tip] of UPPER) {
    const h = tip - 25.6, notch = tip - (0.6 + 0.22 * h);
    blade(s, az, [[8.62, tip], [8.7, notch + 0.35], [8.78, tip - 0.5 * h], [8.85, 25], [8.95, 22.6], [7.6, 22.6], [7.75, 25], [7.95, tip - 0.5 * h], [8.38, notch + 0.35], [8.58, tip]], (y) => 0.34 - 0.2 * Math.max(0, (y - 25.6) / h));
  }
  const pole = polar(5.65, 146.9, 0), rt: V = [-0.947, 0, -0.32], fw: V = [-0.32, 0, 0.947], y0 = 25.35;
  const foot = (a: number, b: number, d: number, y: number): V => [pole[0] + (rt[0] * a + fw[0] * b) * d, y, pole[2] + (rt[2] * a + fw[2] * b) * d];
  s.pipe([[pole[0], y0, pole[2]], [pole[0], 33.2, pole[2]]], 0.075, 5); s.pipe([[pole[0], 33.2, pole[2]], [pole[0], 36, pole[2]]], 0.045, 4);
  for (const [a, b, top] of [[-0.9, -0.44, 34.6], [0.9, -0.44, 33.5], [0, 1, 32.6]]) {
    const line: [number, number, number][] = [[1.02, y0, 0.3], [0.62, 28.3, 0.27], [0.45, 29.3, 0.25], [0.42, 31.6, 0.22], [0.36, top - 1.5, 0.14], [0.32, top, 0.04]];
    for (let i = 0; i < line.length - 1; i++) {
      const cut = ([d, y, w]: number[]): V[] => [foot(a, b, d - w / 2, y), foot(a, b, d + w / 2, y)], t = 0.075;
      const [p, q] = [cut(line[i]), cut(line[i + 1])], side = (v: V, k: number): V => [v[0] + (-rt[0] * b + fw[0] * a) * k, v[1], v[2] + (-rt[2] * b + fw[2] * a) * k];
      const lo = [side(p[0], -t), side(p[1], -t), side(p[1], t), side(p[0], t)], hi = [side(q[0], -t), side(q[1], -t), side(q[1], t), side(q[0], t)];
      const turn = cross(sub(lo[1], lo[0]), sub(hi[0], lo[0])), mid = sub(lerp(lo[0], lo[1], 0.5), lerp(lo[2], lo[3], 0.5));
      const out = turn[0] * mid[0] + turn[1] * mid[1] + turn[2] * mid[2] > 0;
      for (let j = 0; j < 4; j++) { const m = (j + 1) % 4; if (out) s.quad(lo[j], lo[m], hi[m], hi[j]); else s.quad(lo[m], lo[j], hi[j], hi[m]); }
    }
    if (fine) for (const y of [29.1, 30.4]) s.bar([pole[0], y, pole[2]], foot(a, b, 0.45, y), 0.09);
  }
};

const facet = (s: Soup, az: number, rows: number) => {
  const f = 10.35, l = 33.2, half = STEP / 2;
  const open = Math.abs(((az % 360) + 360) % 360 - 320) < 9;
  for (let i = 0; i < rows - (open && rows > 3 ? 1 : 0); i++) {
    const [r, q] = [f + ((l - f) * i) / rows, f + ((l - f) * (i + 1)) / rows], [v, w] = [i / rows, (i + 1) / rows];
    const [a, b, c, d] = [polar(r, az - half, slope(r)), polar(r, az + half, slope(r)), polar(q, az + half, slope(q)), polar(q, az - half, slope(q))];
    s.quad(a, b, c, d, [[0, v], [1, v], [1, w], [0, w]]);
  }
};

export const dome = (s: Soup, fine: boolean) => {
  for (let i = 0; i < RIBS; i++) {
    const az = FIRST - STEP * i, back = !fine && i > 16 && i < 32;
    s.use({ c: WHITE, rough: 0.55, mode: 1, glow: 0.26 });
    facet(s, az - STEP / 2, fine ? 8 : 3);
    if (back) continue;
    s.use({ c: WHITE, rough: 0.5, mode: 5, glow: 0.26 });
    rib(s, az, TIPS[i], fine ? 8 : 3);
  }
  crown(s, fine);
  if (!fine) return;
  s.use({ c: WHITE, rough: 0.55, glow: 0.26 });
  for (let i = 0; i < RIBS; i++) {
    const az = FIRST - STEP * (i + 0.5), y = lip2(az)[1];
    s.bar(polar(8.6, az, 22.6), polar(7.05, az, y - 0.75), 0.14, 0.2);
    s.bar(lip3(az, 4.7, 0.62), lip3(az, TOP.r - 0.3, 0.2), 0.12, 0.2);
  }
  s.use({ c: "#bdb9ae", rough: 0.7, mode: 3 });
  const [a, b] = [polar(8.75, 26, 22.75, 0.6), polar(8.75, 26, 22.75, -0.6)], [c, d] = [polar(7.7, 26, 24, -0.6), polar(7.7, 26, 24, 0.6)];
  s.hull([a, b, c, d], [a, b, c, d].map((p): V => { const n = unit([p[0] - C[0], 0, p[2] - C[1]]); return [p[0] - n[0] * 0.6, p[1], p[2] - n[2] * 0.6]; }), true);
};
