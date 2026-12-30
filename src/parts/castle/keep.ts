import { along, dim, Frame, type Kit, rect, type V2, type V3 } from "./kit";
import { CORAL, DECK, GOLD, GREAT, hip, LIME, LOZENGE, OAK, PALE, RIDGE, RUSSET, SHEET, STONE, TRIM } from "./plan";
import { band, emblem, finial, light, machic, pinnacle } from "./trim";
import { back, east, face } from "./gate";
import { stepped } from "./towers";

const CASE = dim(OAK, 0.8);
/** A dormer in the great roof: limewash and oak under its own little gable. */
const dormer = (k: Kit, f: Frame, y0: number, big: number) => {
  const W = 0.62 * big, top = y0 + 1.25 * big, peak = top + 0.95 * big, reach = 1.5 * big;
  f.slab("paint", [[-W, y0], [W, y0], [W, top], [0, peak], [-W, top]], -0.08, 0, LIME);
  for (const s of [-1, 1]) { const q: V3[] = [[s * W, y0, 0], [s * W, y0, -reach * 0.45], [s * W, top, -reach], [s * W, top, 0]]; f.face("paint", s > 0 ? q : q.reverse(), LIME, { a: 0.9 }); }
  if (k.fine) { for (const s of [-1, 1]) f.box("wood", s * W - 0.07, s * W + 0.07, y0, top, -0.02, 0.05, CASE, { worn: 0.012 }); f.box("wood", -W - 0.05, W + 0.05, top - 0.08, top + 0.06, -0.02, 0.07, CASE, { worn: 0.012 }); f.box("wood", -0.05, 0.05, top, peak - 0.1, -0.02, 0.05, CASE, { worn: 0.01 }); }
  light(f, 0, y0 + 0.2, 0.36 * big, top - 0.2, 0.001, { trim: 0.08, kind: 1, mull: 1, bars: [0.55], c: PALE, frame: OAK });
  const w = W + 0.2, y = top - 0.12, o = { row: 0.11, tile: 0.13, mark: RUSSET };
  k.pitch(f.world(w, y, 0.2), f.world(w, y, -reach), f.world(0, peak + 0.12, -reach * 1.5), f.world(0, peak + 0.12, 0.2), o); k.pitch(f.world(-w, y, -reach), f.world(-w, y, 0.2), f.world(0, peak + 0.12, 0.2), f.world(0, peak + 0.12, -reach * 1.5), o);
  const t = f.world(0, peak, 0.12); finial(k, t[0], peak + 0.08, t[2], 0.55 * big, 0.05);
};
const chimney = (k: Kit, x: number, z: number, y0: number, y1: number) => {
  k.sweep("stone", rect(x, z, 0.62, 0.34), [[0, y0], [0, y1]], STONE, true); k.sweep("paint", rect(x, z, 0.62, 0.34), [[0, y1 - 0.3], [0.08, y1 - 0.22], [0.12, y1 - 0.05], [0.12, y1 + 0.08], [-0.1, y1 + 0.12]], PALE, true); k.lid("paint", rect(x, z, 0.6, 0.32), y1 + 0.11, dim(DECK, 0.4));
  for (const d of [-0.32, 0.02, 0.36]) k.lathe("paint", x + d, z, [[0.13, y1 + 0.08], [0.11, y1 + 0.5], [0.15, y1 + 0.54], [0.15, y1 + 0.6], [0.09, y1 + 0.6]], CORAL, { seg: 12 });
};

export const keep = (k: Kit) => {
  const { x0, x1, z0, z1, eave, ridge } = GREAT, mz = (z0 + z1) / 2, S = face(k, z1), N = back(k, z0), body: V2[] = rect((x0 + x1) / 2, mz, (x1 - x0) / 2, (z1 - z0) / 2);
  k.sweep("stone", body, [[0, 5.5], [0, 7, 0.9]], STONE, true);
  k.sweep("paint", body, [[0, 6.92, 0.6], [0.1, 7], [0.1, 7.12], [0, 7.24]], TRIM, true);
  k.sweep("paint", body, [[0, 7.2], [0, 9.7], [0, eave, 0.5]], LIME, true);
  // five bays: a buttress between each, a tall traceried window in each
  for (const [f, s] of [[S, 1], [N, -1]] as const) {
    const n = 5, w = (x1 - x0) / n;
    for (let i = 0; i <= n; i++) {
      const u = s * (x0 + i * w);
      f.box("stone", u - 0.2, u + 0.2, 6, 9.2, 0, 0.34, STONE, { skip: "bd", worn: 0.02 });
      f.face("paint", [[u - 0.22, 9.2, 0.38], [u + 0.22, 9.2, 0.38], [u + 0.22, 9.72, 0], [u - 0.22, 9.72, 0]], PALE); f.box("paint", u - 0.23, u + 0.23, 9.1, 9.2, 0, 0.39, PALE, { worn: 0.012 });
      if (k.fine) for (const e of [-1, 1]) f.face("paint", e > 0 ? [[u + 0.2, 9.2, 0.34], [u + 0.2, 9.2, 0], [u + 0.2, 9.7, 0]] : [[u - 0.2, 9.2, 0], [u - 0.2, 9.2, 0.34], [u - 0.2, 9.7, 0]], TRIM);
    }
    for (let i = 0; i < n; i++) { const u = s * (x0 + (i + 0.5) * w); light(f, u, 7.6, 0.46, 8.95, 0.62, { trim: 0.13, out: 0.08, kind: 1, mull: 2, bars: [0.35, 0.7], c: PALE, frame: TRIM }); if (k.fine) band(f, "paint", [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((j): V2 => [u + Math.cos((j / 10) * Math.PI * 2) * 0.13, 9.12 + Math.sin((j / 10) * Math.PI * 2) * 0.13]), 0.035, 0, 0.05, PALE); }
    const [p, q]: [V2, V2] = s > 0 ? [[x0, z1], [x1, z1]] : [[x1, z0], [x0, z0]];
    along(k, p, q, 22, eave - 0.42, 0.14).forEach((g) => { machic(g, { out: 0.14, rise: 0.17, open: 0.7, high: 0.26, c: TRIM, m: "paint", n: 3 }); });
    k.sweep("paint", [p, q], [[0.14, eave - 0.18], [0.24, eave - 0.1], [0.28, eave + 0.02], [0.1, eave + 0.06]], PALE, false);
  }
  const e = 0.3, y = eave - 0.02, a = x0 - 0.1, b = x1 - 0.2, o = { mark: LOZENGE, tile: 0.17, row: 0.15, bell: 0.1 };
  k.pitch([a, y, z1 + e], [b, y, z1 + e], [b, ridge, mz], [a, ridge, mz], o); k.pitch([b, y, z0 - e], [a, y, z0 - e], [a, ridge, mz], [b, ridge, mz], o);
  k.tube("slate", [[a, ridge + 0.02, mz], [b, ridge + 0.02, mz]], 0.08, RIDGE, 6);
  if (k.fine) for (let i = 0; i < 17; i++) k.lathe("paint", a + 0.5 + i * 0.62, mz, [[0.05, ridge + 0.06], [0.07, ridge + 0.14], [0.03, ridge + 0.2], [0.075, ridge + 0.27], [0, ridge + 0.36]], CORAL, { seg: 8 });
  const E = east(k, x1 + 0.12).at(-mz, 0, 0);
  stepped(E, (z1 - z0) / 2 + 0.12, 5.5, eave, ridge + 0.55, 8, 0.42);
  light(E, 0, 10.9, 0.55, 12.1, 0.62, { trim: 0.16, out: 0.09, kind: 1, mull: 2, bars: [0.45], c: PALE, frame: TRIM });
  if (k.fine) for (const p of emblem(0.5)) E.slab("gold", p.map(([u, v]): V2 => [u, 13.75 + v]), 0, 0.05, GOLD);
  for (const u of [-1.35, 1.35]) light(E, u, 7.8, 0.3, 9, 0.34, { trim: 0.12, kind: 1, mull: 1, bars: [0.5], c: PALE });
  const t = E.world(0, 0, -0.2); pinnacle(k, t[0], t[2], ridge + 0.6, ridge + 0.95, ridge + 1.8, 0.1, PALE);
  for (const [x, big] of [[-1.4, 0.9], [1.95, 1.12], [5.1, 0.9]]) dormer(k, S.at(x, 0, -0.62 + big * 0.1), 11.15, big);
  for (const x of [0.6, 3.9]) dormer(k, N.at(-x, 0, -0.6), 11.15, 0.9);
  chimney(k, 6.2, mz, ridge - 0.9, ridge + 1.05);
  // a small copper louvre astride the ridge lets the hall's smoke out
  const [lx, lz] = [1.95, mz]; k.sweep("wood", rect(lx, lz, 0.36), [[0.06, ridge - 0.5], [0, ridge + 0.1], [0, ridge + 0.95]], OAK, true);
  if (k.fine) rect(lx, lz, 0.36).forEach((p, i, all) => { const f = Frame.between(k, p, all[(i + 1) % 4]); for (let j = 0; j < 5; j++) f.box("wood", 0.07, f.len - 0.07, ridge + 0.2 + j * 0.14, ridge + 0.27 + j * 0.14, 0, 0.05, dim(OAK, 0.6), { worn: 0.006 }); });
  hip(k, lx, lz, 0.56, 0.56, ridge + 0.9, ridge + 2.1, 0.02, 0.3, { mark: SHEET, tile: 0.2, row: 0.2 }); finial(k, lx, ridge + 2.05, lz, 0.7, 0.05, 1);
};

export const chapels = (k: Kit) => {
  // the west lodging, from the belfry to the little saddleback tower
  const [x, z, hx, hz] = [-8.75, -247.4, 1.15, 2.75], body = rect(x, z, hx, hz);
  k.sweep("paint", body, [[0, 5.6, 0.6], [0, 6.2], [0, 7.3, 0.6]], LIME, true); k.sweep("paint", body, [[0, 7.15], [0.1, 7.2], [0.16, 7.34]], TRIM, true);
  const S = face(k, z + hz); light(S, x, 6.2, 0.3, 6.85, 0.001, { trim: 0.1, kind: 1, mull: 1, bars: [0.5] });
  for (const l of hip(k, x, z, hx + 0.24, hz + 0.24, 7.3, 9.3, 3.6, 0.08, { mark: RUSSET, tile: 0.15, row: 0.13, alongX: false })) k.tube("slate", l, 0.03, RIDGE, 5);
  k.tube("slate", [[x, 9.32, z + 1.8], [x, 9.32, z - 1.8]], 0.05, RIDGE, 6);
  k.lid("paint", [[-5.85, -243.2], [5.45, -243.2], [5.45, -252.5], [-5.85, -252.5]], 6.6, DECK);
  k.lid("paint", [[-9.6, -244.5], [-5.8, -243.2], [-5.8, -252.4], [-9.6, -252.4]], 6.1, DECK);
  k.lid("paint", [[5.4, -243.1], [9.3, -244.7], [9.3, -250], [8.6, -252], [5.4, -252]], 6.1, DECK);
};
