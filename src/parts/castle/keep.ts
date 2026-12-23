import { along, arch, dim, door, Frame, type Kit, rect, rgb, type V2, type V3 } from "./kit";
import { COPPER, DECK, GOLD, hip, KEEP, PALE, PINK, ROSE, SPIRE, TRIM } from "./plan";
import { arrow, band, bracket, crest, dome, finial, hole, light, machic, ogee, pinnacle } from "./trim";
import { back, east, face, west } from "./gate";

const BRASS = rgb(176, 134, 74), EAVE = 11, OVER = 0.12;
const dormer = (k: Kit, f: Frame, big: number, reach: number, grand: boolean) => {
  const W = 0.62 * big, y0 = 10.3, top = y0 + 1.95 * big, h = 0.33 * big, p = door(0, 10.45, 10.45 + 1.34 * big, h, h * 0.62, 5), d = 0.06;
  f.flat("paint", [[-W, y0], [W, y0], [W, top], [-W, top]], [p], 0, ROSE);
  f.rim("paint", p, -d, 0, TRIM, { inward: true, a: 0.75 });
  light(f, 0, 10.45, h, 10.45 + 1.34 * big, h * 0.62, { trim: 0.09 * big, out: 0.05, deep: d, kind: 1, mull: 1, bars: [0.4], frame: BRASS });
  if (k.fine) for (const s of [-1, 1]) band(f.at(s * h * 0.5, 0, -d + 0.015), "paint", arch(0, 10.45 + 1.22 * big, h * 0.43, h * 0.62, 5), 0.035 * big, 0, 0.035, BRASS, false);
  for (const s of [-1, 1]) {
    const q: V3[] = [[s * W, y0, 0], [s * W, y0, -reach * 0.5], [s * W, top, -reach], [s * W, top, 0]];
    f.face("paint", s > 0 ? q : q.reverse(), ROSE, { a: 0.9 });
    f.box("paint", s * W - 0.075 * big, s * W + 0.075 * big, y0 - 0.1, top, -0.03, 0.1, TRIM, { worn: 0.015 });
    const [l, r] = [s * W - 0.075 * big, s * W + 0.075 * big];
    f.face("paint", [[r, y0 - 0.1, -0.03], [l, y0 - 0.1, -0.03], [l, top, -0.03], [r, top, -0.03]], TRIM);
    const e = f.world(s * (W + 0.02), top, 0.03); pinnacle(k, e[0], e[2], top, top + 0.2 * big, top + 0.95 * big, 0.07 * big, PALE);
  }
  f.box("paint", -W - 0.06, W + 0.06, top - 0.09, top + 0.05, -0.05, 0.13, TRIM, { worn: 0.015 });
  const g = grand ? 0.86 * big : 0.66 * big, r: V2[] = [[W * 0.94, top + 0.05], [W * 0.84, top + g * 0.2], [W * 0.62, top + g * 0.34], [W * 0.5, top + g * 0.56], [W * 0.26, top + g * 0.72], [W * 0.2, top + g]], all: V2[] = [...r, ...[...r].reverse().map(([x, y]): V2 => [-x, y])];
  f.slab("paint", all, -0.1, 0.03, PINK);
  band(f, "paint", all, 0.05 * big, -0.1, 0.08, TRIM, false);
  if (k.fine) { dome(f, "paint", 0, top + g * 0.34, 0.03, 0.11 * big, 0.06, TRIM, 10); }
  const t = f.world(0, top + g, -0.03);
  finial(k, t[0], t[1] + 0.02, t[2], 0.62 * big, 0.1 * big, 1);
  const at = (u: number, v: number, w: number) => f.world(u, v, w), ry = top + g * 0.55;
  k.pitch(at(W + 0.05, top, -0.08), at(W + 0.05, top, -reach), at(0, ry, -reach * 1.22), at(0, ry, -0.08), { row: 0.1, tile: 0.12 });
  k.pitch(at(-W - 0.05, top, -reach), at(-W - 0.05, top, -0.08), at(0, ry, -0.08), at(0, ry, -reach * 1.22), { row: 0.1, tile: 0.12 });
};

export const keep = (k: Kit) => {
  const { x0, x1, z0, z1, ridge, hip: hz } = KEEP, mid = (x0 + x1) / 2, F = face(k, z1), low = F.at(0, 0, -0.14);
  const win: V2[] = [[-0.4, 8.2], [0.3, 8.2], [0.3, 9.32], [-0.4, 9.32]];
  low.flat("paint", [[x0, 6], [x1, 6], [x1, 10.15], [x0, 10.15]], [win], 0, PINK, (_, v) => (v > 9.9 ? 0.2 : v < 6.5 ? 0.6 : 1));
  low.rim("paint", win, -0.16, 0, TRIM, { inward: true, a: 0.7 });
  light(low, -0.05, 8.2, 0.35, 9.32, 0.001, { trim: 0.1, out: 0.06, deep: 0.16, mull: 1, bars: [0.5], frame: BRASS });
  for (const u of [-0.66, 0.56]) { low.box("paint", u - 0.09, u + 0.09, 7.6, 9.5, -0.02, 0.07, TRIM, { worn: 0.02 }); low.box("paint", u - 0.12, u + 0.12, 9.3, 9.46, -0.02, 0.1, TRIM, { worn: 0.015 }); }
  const sides: [V2, V2, Frame][] = [[[x0, z1], [x1, z1], F], [[x1, z1], [x1, z0], east(k, x1)], [[x0, z0], [x0, z1], west(k, x0)]];
  sides.forEach(([p, q], i) => {
    if (i) k.sweep("paint", [p, q], [[-0.14, 6.58, 0.7], [-0.14, 7], [-0.14, 9.3], [-0.14, 9.7, 0.7], [-0.14, 10.15, 0.2]], PINK, false, false);
    const n = i ? 16 : 10, len = Math.hypot(q[0] - p[0], q[1] - p[1]);
    along(k, p, q, n, 9.72, 0.02).forEach((f) => { machic(f, { out: 0.16, rise: 0.26, open: 0.72, high: 0.38, c: TRIM, m: "paint", n: 4 }); if (k.fine) { bracket(f, 0.22, 0.15, 0.11, TRIM, "paint", -f.len / 2); hole(f, [[-0.03, 0.29], [0, 0.26], [0.03, 0.29], [0, 0.32]]); } });
    k.sweep("paint", [p, q], [[0.02, 10.06], [0.08, 10.1], [0.09, 10.18], [0, 10.22]], TRIM, false);
    k.sweep("paint", [p, q], [[0, 10.18], [0, 10.7], [0, 11.02, 0.55]], ROSE, false, false);
    k.sweep("paint", [p, q], [[0, 10.88], [0.07, 10.92], [0.1, 11.02]], TRIM, false, false);
    const f = Frame.between(k, p, q);
    for (const t of i ? [0.12, 0.9] : [0.24, 0.76]) arrow(f, 10.36, 0.4, 0.004, len * t);
  });
  dormer(k, face(k, z1 + 0.2), 1, 1.05, true);
  dormer(k, new Frame(k, [x0 - 0.2, 0, -248.6], 0, 1), 0.86, 0.85, false);
  dormer(k, new Frame(k, [x1 + 0.2, 0, -248.75], 0, -1), 0.86, 0.85, false);

  const A: V3 = [mid, ridge, hz], B: V3 = [mid, ridge + 0.3, z0 - 0.06], e = OVER, y = EAVE, o = { bell: 0.12, mark: 3, tile: 0.16, row: 0.135 };
  const S = k.pitch([x0 - e, y, z1 + e], [x1 + e, y, z1 + e], A, A, o);
  k.pitch([x1 + e, y, z1 + e], [x1 + e, y, z0 - 0.06], B, A, o);
  k.pitch([x0 - e, y, z0 - 0.06], [x0 - e, y, z1 + e], A, B, o);
  for (const p of [[x0 - e, y, z1 + e], [x1 + e, y, z1 + e]] as V3[]) k.tube("slate", S.edge(p, A), 0.035, dim(SPIRE, 0.4), 5);
  crest(k, A, B, 0.3, GOLD, 0.24);
  finial(k, mid, ridge - 0.04, hz, 1.28, 0.17, 1);

  const R = back(k, z0), rx0 = -x1, rx1 = -x0, c = -mid;
  const three = [-0.7, 0, 0.7].map((d) => door(c + d, 8.6, 9.68, 0.26, 0.37, 5)), twin = [-0.235, 0.235].map((d) => door(c + d, 11.65, 12.42, 0.19, 0.28, 5));
  R.flat("paint", [[rx0, 6.58], [rx1, 6.58], [rx1, EAVE], [c, ridge + 0.24], [rx0, EAVE]], k.fine ? [...three, ...twin] : [], 0, PINK, (_, v) => (v < 6.7 ? 0.7 : 1));
  for (const [i, p] of [...three, ...twin].entries()) {
    const small = i > 2, u = (p[0][0] + p[1][0]) / 2, h = (p[1][0] - p[0][0]) / 2;
    if (k.fine) R.rim("paint", p, -0.17, 0, TRIM, { inward: true, a: 0.7 });
    light(R, u, p[0][1], h, p[2][1], small ? 0.28 : 0.37, { trim: small ? 0.05 : 0.04, out: 0.04, deep: k.fine ? 0.17 : 0, kind: 0, sill: false, c: TRIM });
  }
  if (k.fine) {
    for (const u of [c - 1.03, c - 0.35, c + 0.35, c + 1.03]) { const w = R.world(u, 0, 0.05); k.lathe("paint", w[0], w[2], [[0.075, 8.5], [0.075, 8.58], [0.05, 8.62], [0.05, 9.56], [0.085, 9.66], [0.085, 9.74]], TRIM, { seg: 9 }); }
    R.box("paint", c - 1.24, c + 1.24, 8.38, 8.52, -0.01, 0.15, TRIM, { worn: 0.02 });
    const big = door(c, 8.5, 9.75, 1.14, 1.12, 9);
    band(R, "paint", big.slice(1).concat([big[0]]), 0.13, -0.02, 0.09, (i) => dim(ROSE, 0.95 + (i % 3) * 0.04), false);
    for (const d of [-0.36, 0.36]) band(R, "paint", Array.from({ length: 12 }, (_, i): V2 => [c + d + Math.cos((i / 12) * Math.PI * 2) * 0.16, 10.42 + Math.sin((i / 12) * Math.PI * 2) * 0.16]), 0.05, 0, 0.05, ROSE);
    band(R, "paint", door(c, 11.55, 12.5, 0.52, 0.5, 7), 0.09, -0.02, 0.06, ROSE);
    const eye = Array.from({ length: 14 }, (_, i): V2 => [c + Math.cos((i / 14) * Math.PI * 2) * 0.13, 13.96 + Math.sin((i / 14) * Math.PI * 2) * 0.13]);
    hole(R, eye, 0.01); band(R, "paint", eye, 0.09, -0.02, 0.07, PALE);
  }
  const slope = (u: number) => EAVE + (ridge + 0.24 - EAVE) * (1 - Math.abs(u - c) / (rx1 - c));
  for (const s of [-1, 1]) {
    const line = (d: number, t: number): V2 => { const u = c + s * (rx1 - c) * (1 - t); return [u - s * d * 0.92, slope(u) - d * 0.39]; };
    R.slab("paint", s > 0 ? [line(-0.03, 0), line(-0.03, 1), line(0.16, 0.985), line(0.16, 0)] : [line(0.16, 0), line(0.16, 0.985), line(-0.03, 1), line(-0.03, 0)], -0.02, 0.17, PALE);
    const n = 9;
    for (let i = 0; i < n; i++) {
      const a = line(0.12, i / n), b = line(0.12, (i + 1) / n), w = Math.abs(b[0] - a[0]), foot = a[1] - 0.44 + i * 0.012, u = (a[0] + b[0]) / 2;
      const q: V2[] = [[u - w / 2, foot], ...(k.fine ? [[u - w * 0.22, foot - 0.07], [u + w * 0.22, foot - 0.07]] as V2[] : []), [u + w / 2, foot], s > 0 ? [u + w / 2, a[1]] : [u + w / 2, b[1]], s > 0 ? [u - w / 2, b[1]] : [u - w / 2, a[1]]];
      R.slab("paint", q, 0, 0.055, ROSE);
    }
  }
  finial(k, mid, ridge + 0.2, z0 - 0.02, 1.9, 0.14, 1);
  for (const [cx, cz] of [[2.17, -250.6], [-2.35, -250.5]]) {
    k.sweep("paint", rect(cx, cz + 0.12, 0.3), [[0.05, 6.58, 0.7], [0.05, 6.9], [0, 6.95], [0, 9.9]], PALE, true);
    k.lathe("paint", cx, cz, [[0.1, 9.75], [0.22, 9.86], [0.24, 10.05], [0.36, 10.14], [0.38, 10.36], [0.5, 10.46], [0.52, 10.7], [0.62, 10.8], [0.62, 10.9], [0.57, 10.96]], TRIM, { seg: k.fine ? 8 : 12 });
    k.lathe("paint", cx, cz, [[0.57, 10.94], [0.57, 11.9], [0.6, 11.92], [0.6, 11.99], [0.57, 12.01], [0.57, 12.46, 0.6]], ROSE, { seg: k.fine ? 8 : 12 });
    if (k.fine) for (let i = 0; i < 8; i++) { const f = Frame.out(k, cx, cz, 0.527, ((i + 0.5) / 8) * Math.PI * 2, 0); band(f, "paint", [[-0.12, 12.08], [0.12, 12.08], [0.12, 12.38], [-0.12, 12.38]], 0.035, 0, 0.035, PALE); hole(f, [[-0.12, 12.08], [0.12, 12.08], [0.12, 12.38], [-0.12, 12.38]], 0.008); }
    k.lathe("gold", cx, cz, [[0.55, 12.4], [0.7, 12.44], [0.71, 12.49], [0.5, 12.66], [0.31, 12.95], [0.2, 13.3], [0.12, 13.7], [0.05, 14.2], [0.012, 14.7]], COPPER, { seg: k.fine ? 8 : 12 });
    finial(k, cx, 14.45, cz, 0.7, 0.045, 1);
  }
};

export const chapels = (k: Kit) => {
  const roofs = [{ x: -6.2, z: -246.9, hx: 3.42, hz: 2.06, y: 7.02, top: 9.46, r: 3.4, sag: 0.08, mark: 1 }, { x: 5, z: -246.95, hx: 2.62, hz: 1.75, y: 9.25, top: 11.4, r: 2.6, sag: 0.02, mark: 2 }];
  for (const r of roofs) {
    const body = rect(r.x, r.z, r.hx - 0.17, r.hz - 0.15);
    k.sweep("paint", body, [[0, 5.9, 0.6], [0, 6.6], [0, r.y - 0.3], [0, r.y, 0.45]], PINK, true);
    k.sweep("paint", body, [[0, r.y - 0.2], [0.06, r.y - 0.17], [0.13, r.y - 0.03], [0.14, r.y + 0.02]], TRIM, true);
    for (const l of hip(k, r.x, r.z, r.hx, r.hz, r.y, r.top, r.r, r.sag, { mark: r.mark, tile: 0.15, row: 0.13 })) k.tube("slate", l, 0.03, dim(SPIRE, 0.42), 5);
    crest(k, [r.x - r.r / 2, r.top, r.z], [r.x + r.r / 2, r.top, r.z], 0.24, GOLD, 0.2);
    for (const s of [-1, 1]) finial(k, r.x + (s * r.r) / 2, r.top - 0.02, r.z, 0.6, 0.06, 1);
  }
  const S = face(k, -246.95 + 1.6), N = back(k, -246.95 - 1.6), E = east(k, 5 + 2.45);
  for (const [f, us] of [[S, [4.3, 5.35, 6.4]], [N, [-4.3, -5.35, -6.4]], [E, [246.3, 247.5]]] as const) for (const u of us) {
    light(f, u, 7.2, 0.24, 7.85, 0.44, { trim: 0.08, kind: 1, mull: 1 });
    band(f, "paint", ogee(u, 7.95, 0.36, 0.85), 0.05, 0, 0.09, TRIM, false);
  }
  for (const [f, us] of [[S, [3.75, 4.83, 5.88, 6.98]], [N, [-3.75, -4.83, -5.88, -6.98]], [E, [245.75, 246.9, 248.1]]] as const) for (const u of us) {
    f.box("paint", u - 0.09, u + 0.09, 6, 8.95, -0.02, 0.17, TRIM, { worn: 0.02 });
    f.face("paint", [[u - 0.09, 8.95, 0.17], [u + 0.09, 8.95, 0.17], [u + 0.09, 9.2, 0], [u - 0.09, 9.2, 0]], PALE);
    const p = f.world(u, 0, 0.12); pinnacle(k, p[0], p[2], 8.9, 9.35, 10.3, 0.07, TRIM);
  }
  const fly = (z: number, p: V2[], w: number) => { for (const f of [face(k, z + w / 2), back(k, z - w / 2)]) { const s = f.xx, q = p.map(([x, y]): V2 => [x * s, y]), a = door(s * -3.2, 8.4, 9.9, 0.62, 0.9, 6); f.flat("paint", q, [a], 0, PINK); band(f, "paint", a, 0.08, -0.02, 0.05, TRIM, true, -w / 2); } };
  fly(-248.1, [[-4.3, 7.4], [-2.1, 7.4], [-2.1, 11.1], [-4.3, 11.1]], 0.3);
  k.sweep("paint", rect(-3.2, -248.1, 1.12, 0.15), [[0, 11.06], [0.07, 11.1], [0.07, 11.2], [0, 11.24]], TRIM, true);
  k.lid("paint", rect(-3.2, -248.1, 1.14, 0.17), 11.235, TRIM);
  crest(k, [-4.2, 11.2, -248.1], [-2.2, 11.2, -248.1], 0.2, GOLD, 0.2);
  k.lid("paint", [[-5.85, -243.2], [5.45, -243.2], [5.45, -252.5], [-5.85, -252.5]], 6.6, DECK);
  k.lid("paint", [[-9.6, -244.5], [-5.8, -243.2], [-5.8, -252.4], [-9.6, -252.4]], 6.1, DECK);
  k.lid("paint", [[5.4, -243.1], [9.3, -244.7], [9.3, -250], [8.6, -252], [5.4, -252]], 6.1, DECK);
};
