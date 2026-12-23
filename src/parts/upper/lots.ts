import { LOTS } from "../../core/plan";
import { arc, blend, dim, Frame, rgb, type Mat, type Rgb, type Town, type V2 } from "./kit";
import { lettered, word } from "./print";
import { awning, balustrade, belt, boards, bracket, chimney, cornice, cresting, fan, finial, flagpole, GOLD, LEAD, pigeon, pilaster, post, quoins, runs, slates, swag, TAR, urn, wall, window, type Open } from "./trim";
import { bargeboard, bay, cone, dark, G, gable, mansard, oculus, paint, poly, rect, shell, shopfront, shutters, sunburst } from "./block";

const lot = (t: Town, id: string) => { const l = LOTS.find((x) => x.id === id)!; return id[0] === "w" ? Frame.between(t, l.a, l.b) : Frame.between(t, l.b, l.a); };
const local = (f: Frame, x: number, z: number): V2 => { const dx = x - f.o[0], dz = z - f.o[2]; return [dx * f.xx + dz * f.xz, dx * f.zx + dz * f.zz]; };
const slab = (f: Frame, p: V2[], v: number, c: Rgb) => { const s = f.t.soup("paint"), ids = p.map(([u, w]) => { const g = f.world(u, v, w); return s.vert(g[0], g[1], g[2], [0, 1, 0], g[0], g[2], c); }); for (let i = 1; i < ids.length - 1; i++) s.tri(ids[0], ids[i], ids[i + 1]); };
const ceil = (t: Town, p: V2[]) => { const s = t.soup("paint"), ids = p.map(([x, z]) => s.vert(x, G + 0.012, z, [0, -1, 0], x, z, rgb("#6f675a"))); const turn = p.reduce((q, [x, z], i) => { const [a, b] = p[(i + 1) % p.length]; return q + x * b - a * z; }, 0); for (let i = 1; i < ids.length - 1; i++) turn > 0 ? s.tri(ids[0], ids[i], ids[i + 1]) : s.tri(ids[0], ids[i + 1], ids[i]); };
const top = (f: Frame, u: number, v: number, w: number) => pigeon(f, u, v, w, (f.t.rnd() - 0.5) * 3);
const TERRA = rgb("#b98459");

const w1 = (t: Town) => {
  const f = lot(t, "w1"), W = f.len, p = paint("#ecbf88", "#f6eedd", "#7c2420", "#2f5552", "#bd8258"), H = 6.62, roofTone = rgb("#93a7ab"), band = rgb("#6d848c");
  const c = Frame.between(t, [-13.71, 3.42], [-7.67, -2.67]), s = Frame.between(t, [-24.7, 3.6], [-13.71, 3.42]);
  const face = (g: Frame, us: [number, number, number][], strips: [number, number][]) => {
    const opens: Open[] = us.map(([u, w]) => ({ u, v: 4.5, w, h: 1.62 }));
    wall(g, "paint", rect(0, g.len, G, H + 0.15), opens, p.body);
    us.forEach(([, , n], i) => window(g, opens[i], { p, head: "plain", case: 0.085, colsLow: n, cols: n, sill: "stone", open: i === 2 ? 0.3 : 0, glass: g === f && i === 3 ? "dark" : undefined }));
    for (const [a, b] of strips) { g.box("paint", a, b, G + 0.25, H, 0, 0.045, TERRA, "bt"); g.ring("paint", rect(a + 0.07, b - 0.07, G + 0.4, H - 0.14), rect(a + 0.1, b - 0.1, G + 0.43, H - 0.17), 0.062, 0.045, 0.045, dim(TERRA, 1.12)); }
  };
  face(f, [[1.35, 0.92, 1], [3.7, 0.92, 1], [10, 0.92, 1], [12.3, 0.92, 1]], [[0.02, 0.42], [2.3, 2.76], [4.55, 4.95], [8.75, 9.2], [10.94, 11.36], [13.2, 13.65]]);
  const o = { u: 6.85, v: 4.42, w: 1.9, h: 1.72 };
  const g = f.at(5.05, 0, 0.32, 0, 3.6);
  wall(g, "paint", rect(0, 3.6, G, H + 0.15), [{ ...o, u: 1.8 }], p.body);
  f.box("paint", 5.05, 8.65, G, H + 0.15, 0, 0.32, p.body, "fbtd");
  window(g, { ...o, u: 1.8 }, { p, head: "cap", case: 0.13, cols: 3, colsLow: 3, glass: "parted", sill: "none" });
  for (const u of [0.24, 3.36]) pilaster(g, u, 0.38, G + 0.25, H, p.trim, TERRA, 0.05);
  for (const u of [0.35, 1.32, 2.28, 3.25]) bracket(g, u, G + 0.26, 0.46, 0.62, 0.12, p.trim, p.accent);
  g.box("paint", -0.1, 3.7, G + 0.26, G + 0.42, 0, 0.82, p.trim, "b");
  g.sweep("paint", [[-0.1, 0], [-0.1, 0.82], [3.7, 0.82], [3.7, 0]], [[0, G + 0.24], [0.03, G + 0.24], [0.07, G + 0.33], [0.07, G + 0.4], [0, G + 0.43]], p.trim);
  balustrade(g, [[0.02, 0.05], [0.02, 0.72], [3.58, 0.72], [3.58, 0.05]], G + 0.42, 0.66, p.trim, 0.155, false);
  for (const u of [0.02, 1.8, 3.58]) post(g, u, 0.72, G + 0.42, 0.72, 0.17, p.trim, u === 1.8 ? "ball" : "urn");
  swag(g, 0.1, 1.72, G + 1.05, 0.8, 0.34); swag(g, 1.88, 3.5, G + 1.05, 0.8, 0.34);
  face(c, [[1.35, 0.92, 1], [c.len - 1.35, 0.92, 1]], [[0.02, 0.42], [2.25, 2.65], [c.len - 2.65, c.len - 2.25], [c.len - 0.42, c.len - 0.02]]);
  const tw = c.at(c.len / 2 - 1.55, 0, 0.22, 0, 3.1);
  const to: Open = { u: 1.55, v: 4.42, w: 1.5, h: 1.95, top: "round" };
  wall(tw, "paint", rect(0, 3.1, G, H + 0.15), [to], p.body);
  c.box("paint", c.len / 2 - 1.55, c.len / 2 + 1.55, G, H + 0.15, 0, 0.22, p.body, "fbtd");
  window(tw, to, { p, head: "hood", case: 0.12, cols: 2, colsLow: 2, glass: "parted", sill: "corbel" });
  for (const u of [0.2, 2.9]) pilaster(tw, u, 0.34, G + 0.25, H, p.trim, TERRA, 0.05);
  face(s, [[1.6, 0.92, 1], [4.2, 0.92, 1], [6.8, 0.92, 1], [9.4, 0.92, 1]], [[0.02, 0.42], [2.7, 3.1], [5.3, 5.7], [7.9, 8.3], [s.len - 0.42, s.len - 0.02]]);
  shopfront(s, s.len, { p, m: "paint", floors: 2, n: 4, win: { w: 1, h: 1, head: "cap" }, crown: {}, roof: "flat", sign: "tailor", awn: ["#8e2a26", "#8e2a26"], base: p.body });
  ceil(t, [[-7.67, -2.67], [-13.71, 3.42], [-24.7, 3.6], [-24.7, -2.67]]);
  t.solids.push({ a: [-24.7, 3.6], b: [-13.71, 3.5] });
  dark(c, c.len, G, H); dark(s, s.len, G, H); dark(s, s.len - 0.8, 0, G);
  const path: V2[] = [local(f, -24.7, 3.6), local(f, -13.71, 3.42), local(f, ...(c.world(c.len / 2 - 1.55, 0, 0).filter((_, i) => i !== 1) as V2)), local(f, ...(c.world(c.len / 2 - 1.55, 0, 0.22).filter((_, i) => i !== 1) as V2)), local(f, ...(c.world(c.len / 2 + 1.55, 0, 0.22).filter((_, i) => i !== 1) as V2)), local(f, ...(c.world(c.len / 2 + 1.55, 0, 0).filter((_, i) => i !== 1) as V2)), [0, 0], [5.05, 0], [5.05, 0.32], [8.65, 0.32], [8.65, 0], [W, 0], [W, -0.4]];
  belt(f, path.slice(0, -1), G - 0.02, 0.26, 0.12, p.trim);
  cornice(f, path, H, { h: 0.78, d: 0.6, trim: p.trim, accent: TERRA, frieze: blend(p.body, p.trim, 0.45), brackets: 0.6, dentils: 0.13, bulbs: 0.24, panels: true, soot: 0.65 });
  const y = H + 0.78, h = 1.72, K = 0.4142;
  mansard(f, 0, W, y, y + h, { inset: 0.85, left: K, tone: roofTone, band, crest: 0.42 });
  mansard(c, 0, c.len, y, y + h, { inset: 0.85, left: K, right: K, tone: roofTone, band, crest: 0.42 });
  mansard(s, 0, s.len, y, y + h, { inset: 0.85, right: K, tone: roofTone, band, crest: 0.42 });
  for (const u of [1.35, 3.8, 6.85, 9.9, 12.3]) oculus(f, u, y + 0.24, -0.12, u === 6.85 ? 1.3 : 1.05, p);
  for (const u of [1.3, c.len - 1.3]) oculus(c, u, y + 0.24, -0.12, 1.05, p);
  for (const u of [1.6, 4.2, 6.8, 9.4]) oculus(s, u, y + 0.24, -0.12, 1.05, p);
  for (const u of [2.55, 5.05, 8.65, 11.1]) fan(f, u, y - 0.04, u === 5.05 || u === 8.65 ? 0.94 : 0.63, 0.6);
  for (const u of [2.45, c.len - 2.45]) fan(c, u, y - 0.04, 0.63, 0.6);
  const m = c.at(c.len / 2, 0, -1.25);
  const ring = poly(0, 0, 1.62 * Math.SQRT1_2 * 1.42, 4);
  m.sweep("paint", ring, [[0, y], [0, y + 1.35]], p.body, true);
  for (const [i, r] of runs(m, [...ring, ring[0]]).entries()) if (i !== 2) { const L = r.len; for (const u of [0.18, L - 0.18]) pilaster(r, u, 0.28, y, y + 1.3, p.trim, TERRA, 0.04); const o2: Open = { u: L / 2, v: y + 0.25, w: 0.95, h: 0.9, top: "round" }; window(r.at(0, 0, 0.1), o2, { p, head: "none", case: 0.09, deep: 0.08, glass: "lace", sill: "none", streak: 0 }); }
  cornice(m, [...ring, ring[0]], y + 1.3, { h: 0.5, d: 0.36, trim: p.trim, accent: TERRA, brackets: 0.42, dentils: 0.11, bulbs: 0.24, soot: 0 });
  for (const [, r] of runs(m, [...ring, ring[0]]).entries()) mansard(r, 0, r.len, y + 1.8, y + 3.5, { inset: 0.98, left: 1, right: 1, tone: roofTone, band, flare: 0.62, crest: 0.3 });
  slab(m, poly(0, 0, 0.98, 4), y + 3.55, LEAD);
  const inn = (g: Frame, u: number): V2 => { const q = g.world(u, 0, -0.8); return local(f, q[0], q[2]); };
  slab(f, [[W, -0.8], [W, -9], inn(c, 1.6), inn(c, c.len - 0.35), [0.35, -0.8]], y + h, TAR); slab(f, [[W, -9], local(f, -24.7, -4), inn(s, 0), inn(s, s.len - 0.35), inn(c, 0.35), inn(c, 1.6)], y + h, TAR);
  shell(f, W, 10, y + h, y + h, "paint", p.body, { sides: "r", eave: y, inset: 0.85 });
  s.face("paint", [[0, 0, -9], [0, 0, 0], [0, y + h, -0.8], [0, y + h, -9]], p.body);
  chimney(f, 3.4, y + h - 0.2, -4.2, 1.5, rgb("#a5614c")); chimney(f, 11.6, y + h - 0.2, -3.6, 1.3, rgb("#a5614c"));
  top(f, 9.35, y + 0.03, 0.4); top(f, 9.6, y + 0.03, 0.46); top(f, 7.4, y + 0.03, 0.8); top(c, 6.2, y + 0.03, 0.45);
  lettered(f, "drums", { u: 12.3, v: 4.5, w: 0.92, h: 1.62 }, -0.05);
};

const w2 = (t: Town) => {
  const f = lot(t, "w2"), W = f.len, p = paint("#b9cfb8", "#f5efe0", "#2f5a4c", "#2f5a4c", "#8fb09b"), H = 6.75, a = 3.55, b = W - 3.55, m = (a + b) / 2;
  const [q0, q1] = [LOTS[0].b, LOTS[1].a], v = Frame.between(t, q0, q1), V = v.len;
  boards(v, rect(0, V, G, H), [], p.body); dark(v, V, G, H, -0.3); belt(v, [[0, 0], [V, 0]], G - 0.02, 0.24, 0.1, p.trim); v.box("paint", 0, 0.09, G, H, 0, 0.04, p.trim, "btd"); v.box("paint", V - 0.09, V, G, H, 0, 0.04, p.trim, "btd");
  cornice(v, [[0, 0], [V, 0]], H, { h: 0.66, d: 0.3, trim: p.trim, accent: p.accent, frieze: p.mid, dentils: 0.12 }); slab(v, [[0, 0], [V, 0], [V, -2], [0, -2]], H + 0.67, LEAD);
  for (const [x0, x1] of [[0, a], [b, W]]) {
    const w = (x1 - x0) / 2, os: Open[] = [0.5, 1.5].map((k) => ({ u: x0 + w * k, v: 4.55, w: 0.78, h: 1.75, top: "round" as const }));
    boards(f, rect(x0, x1, G, H), os, p.body);
    for (const [i, o] of os.entries()) window(f, o, { p, head: "hood", case: 0.085, sill: "corbel", cols: x0 || i ? 2 : 1, colsLow: 1, glass: x0 || i ? undefined : "dark", open: x0 && !i ? 0.4 : 0 });
    f.box("paint", x0 ? W - 0.16 : 0, x0 ? W : 0.16, G, H, 0, 0.04, p.trim, "btd");
    const path: V2[] = x0 ? [[x0, 0], [x1, 0], [x1, -0.3]] : [[x0, -0.3], [x0, 0], [x1, 0]];
    cornice(f, path, H, { h: 0.66, d: 0.44, trim: p.trim, accent: p.accent, frieze: p.mid, brackets: 0.84, pair: true, dentils: 0.12, bulbs: 0.24, panels: true });
    const y = H + 0.68;
    balustrade(f, [[x0 + 0.1, 0.02], [x1 - 0.1, 0.02]], y, 0.66, p.trim, 0.16);
    for (const u of [x0 + 0.12, (x0 + x1) / 2, x1 - 0.12]) post(f, u, 0.02, y, 0.72, 0.21, p.trim, u === (x0 + x1) / 2 ? "ball" : "urn");
    fan(f, (x0 + x1) / 2, H + 0.6, 0.48, 0.6);
  }
  const g = f.at(a, 0, 0.42, 0, b - a), L = b - a, c = L / 2, e = 7.35, peak = 8.35, cut = 1.35;
  const o: Open = { u: c, v: 4.32, w: 3.1, h: 1.55, top: "round" };
  const shape: V2[] = [[0, G], [L, G], [L, e], [L - cut, peak], [cut, peak], [0, e]];
  const hole: V2[] = arc(c, o.v, 1.55, 0, Math.PI, 20);
  g.flat("paint", shape, [hole], 0, p.mid);
  for (const [u0, u1] of [[0, 0], [L, L]]) g.face("paint", u0 ? [[u1, G, 0], [u1, G, -1.4], [u1, e, -1.4], [u1, e, 0]] : [[u0, G, -1.4], [u0, G, 0], [u0, e, 0], [u0, e, -1.4]], dim(p.body, 0.95));
  const arch = (r0: number, r1: number, z: number, w0: number, col: Rgb) => g.ring("paint", arc(c, o.v, r1, 0, Math.PI, 28), arc(c, o.v, r0, 0, Math.PI, 28), z, w0, w0, col, false);
  arch(1.55, 1.66, 0.1, -0.16, rgb("#a23c30")); arch(1.66, 2.16, 0.035, 0, p.accent); arch(2.16, 2.27, 0.12, 0, p.trim); arch(1.73, 1.77, 0.055, 0.03, GOLD); arch(2.05, 2.09, 0.055, 0.03, GOLD);
  for (let i = 0; i < 17; i++) { const q = ((i + 0.5) / 17) * Math.PI, x = c + Math.cos(q) * 1.91, y = o.v + Math.sin(q) * 1.91, d = i % 2 ? 0.07 : 0.045; g.slab("gold", [[x - d * 0.55, y], [x, y - d], [x + d * 0.55, y], [x, y + d]], 0.03, 0.055, GOLD); }
  sunburst(g, o, { ...p, sash: rgb("#a23c30") });
  for (let i = 0; i <= 30; i++) { const q = (i / 30) * Math.PI; g.bulb(c + Math.cos(q) * 2.215, o.v + Math.sin(q) * 2.215, 0.145); if (i % 2) g.bulb(c + Math.cos(q) * 1.605, o.v + Math.sin(q) * 1.605, 0.125); }
  for (const s of [0, 1]) { const x0 = s ? L - 0.62 : 0, x1 = x0 + 0.62; pilaster(g, (x0 + x1) / 2, 0.5, G + 0.24, e, p.body, p.accent, 0.09); bracket(g, (x0 + x1) / 2, e + 0.02, 0.75, 0.5, 0.2, p.trim, p.accent, 0.08); }
  for (const s of [-1, 1]) { const q: V2[] = s < 0 ? [[0.75, 6.62], [1.55, 7.35], [1.5, 7.98], [0.75, 7.42]] : [[L - 0.75, 6.62], [L - 0.75, 7.42], [L - 1.5, 7.98], [L - 1.55, 7.35]]; g.slab("paint", q, 0, 0.022, p.accent); }
  for (const x of [c - 0.8, c, c + 0.8]) { g.ring("paint", rect(x - 0.33, x + 0.33, 7.0, 7.9), rect(x - 0.29, x + 0.29, 7.04, 7.86), 0.03, 0, 0, p.trim); g.quad("paint", x - 0.29, x + 0.29, 7.04, 7.86, 0.004, p.accent); }
  const eaves: V2[][] = [[[-0.35, e - 0.22], [0, e + 0.03], [cut, peak + 0.03], [L - cut, peak + 0.03], [L, e + 0.03], [L + 0.35, e - 0.22]]];
  for (const l of eaves) for (let i = 0; i + 1 < l.length; i++) { const [q, r] = [l[i], l[i + 1]], dx = r[0] - q[0], dy = r[1] - q[1], k = Math.hypot(dx, dy), nx = -dy / k, ny = dx / k, off = (z: number): [V2, V2] => [[q[0] + nx * z, q[1] + ny * z], [r[0] + nx * z, r[1] + ny * z]]; const [A, B] = off(0), [C, D] = off(0.1), [E, F] = off(0.2); g.slab("paint", [A, B, D, C], -1.4, 0.62, p.trim); g.slab("paint", [C, D, F, E], -1.4, 0.74, p.mid); g.slab("paint", [E, F, off(0.24)[1], off(0.24)[0]], -1.4, 0.77, LEAD); const n = Math.max(1, Math.round(k / 0.62)); for (let j = 0; j < n; j++) { const s = (j + 0.5) / n, x = q[0] + dx * s, y = q[1] + dy * s; if (i > 0 && i < l.length - 2) g.side("paint", [[0, y - 0.3], [0.14, y - 0.26], [0.2, y - 0.14], [0.5, y - 0.1], [0.55, y + 0.02], [0, y + 0.02]], x - 0.05, x + 0.05, p.trim); g.bulb(x, y - 0.03, 0.66); } }
  cresting(g, [[cut + 0.1, 0.5], [L - cut - 0.1, 0.5]], peak + 0.27, 0.5);
  belt(f, [[0, 0], [a, 0], [a, 0.42], [b, 0.42], [b, 0], [W, 0]], G - 0.02, 0.24, 0.1, p.trim);
  shell(f, W, 9, H + 0.4, H + 0.68, "clap", p.body);
  g.face("paint", [[0, H + 0.4, -1.4], [L, H + 0.4, -1.4], [L, e, -1.4], [L - cut, peak, -1.4], [cut, peak, -1.4], [0, e, -1.4]].reverse() as [number, number, number][], p.body);
  f.box("paint", 4.6, 8.4, H + 0.4, H + 1.1, -5.6, -3.2, p.trim); gable(f.at(4.6, 0, -3.2), 0, 3.8, H + 1.1, 0.55, 2.4, rgb("#9fb4b4"), 0.1, true);
  lettered(f, "react", { u: a / 4, v: 4.55, w: 0.78, h: 1.62 }, -0.05);
  top(f, 1.2, H + 1.36, 0.02); top(g, 1.9, peak + 0.27, 0.2);
};

const w3 = (t: Town) => {
  const f = lot(t, "w3"), W = f.len, p = paint("#b5654f", "#eee3cc", "#23382f", "#efe6d2", "#d9c9a8"), H = 6.72, stone = rgb("#d5c6a6");
  const os: Open[] = [1.15, W / 2, W - 1.15].map((u, i) => ({ u, v: 4.5, w: i === 1 ? 0.98 : 0.86, h: 1.62, top: "seg" as const }));
  wall(f, "brick", rect(0, W, G, H + 0.05), os, p.body);
  for (const [i, o] of os.entries()) { window(f, o, { p, head: "stone", case: 0, mat: "paint", casing: stone, sill: "stone", deep: 0.17, cols: i === 1 ? 1 : 2, colsLow: i === 1 ? 1 : 2, open: i === 2 ? 0.34 : 0, glass: i === 1 ? "dark" : undefined }); if (i !== 1) shutters(f, o, p.accent, 0.02); }
  for (const u of [0.02, W - 0.36]) for (let i = 0; i < 11; i++) f.box("brick", u, u + 0.34, G + 0.25 + i * 0.262, G + 0.45 + i * 0.262, 0, 0.035, dim(p.body, 0.92 + t.rnd() * 0.14), "b");
  for (let k = 0; k < 4; k++) f.box("brick", 0, W, H + k * 0.085, H + (k + 1) * 0.085, -0.2, 0.03 + k * 0.035, dim(p.body, 0.95));
  const n = 24; for (let i = 0; i < n; i++) f.box("brick", (i + 0.2) * (W / n), (i + 0.75) * (W / n), H - 0.15, H + 0.02, 0, 0.075, dim(p.body, 0.9 + t.rnd() * 0.15));
  const y = H + 0.34;
  f.sweep("stone", [[0, -0.2], [0, 0], [W, 0], [W, -0.2]], [[0.12, y], [0.2, y + 0.02], [0.22, y + 0.1], [0.14, y + 0.15], [-0.05, y + 0.16]], stone);
  const steps: [number, number][] = [[0, 0.42], [1.05, 0.78], [1.75, 1.12]];
  for (const [a, h] of steps) { f.box("brick", a, W - a, y, y + h, -0.24, 0.02, p.body, ""); f.box("stone", a - 0.05, a ? a + 0.75 : W + 0.05, y + h, y + h + 0.07, -0.29, 0.08, stone, ""); if (a) f.box("stone", W - a - 0.75, W - a + 0.05, y + h, y + h + 0.07, -0.29, 0.08, stone, ""); }
  f.box("stone", 1.7, W - 1.7, y + 1.12, y + 1.19, -0.29, 0.08, stone, "");
  f.ring("stone", arc(W / 2, y + 0.58, 0.34, 0, Math.PI * 2, 20).slice(0, -1), arc(W / 2, y + 0.58, 0.25, 0, Math.PI * 2, 20).slice(0, -1), 0.075, 0.02, 0.02, stone);
  f.slab("gold", arc(W / 2, y + 0.65, 0.085, 0, Math.PI * 2, 12).slice(0, -1), 0.02, 0.05, GOLD); f.slab("gold", [[W / 2 - 0.035, y + 0.58], [W / 2 - 0.075, y + 0.4], [W / 2 + 0.075, y + 0.4], [W / 2 + 0.035, y + 0.58]], 0.02, 0.05, GOLD);
  for (const u of [0.18, W - 0.18]) urn(f, u, y + 0.49, -0.1, 0.55, stone, "stone");
  belt(f, [[0, 0], [W, 0]], G - 0.02, 0.24, 0.1, stone, 0.4);
  shell(f, W, 9, y + 0.1, y + 0.42, "brick", p.body);
  chimney(f, W - 0.9, y, -3, 1.9, dim(p.body, 0.9));
  lettered(f, "wadio", { u: W / 2, v: 4.5, w: 0.98, h: 1.55 }, -0.11);
  awning(f, 0.62, 1.68, 6.05, 0.5, 0.42, [rgb("#28483a"), rgb("#efe6d2")], 0.06, 0.13); awning(f, W - 1.68, W - 0.62, 6.05, 0.5, 0.42, [rgb("#28483a"), rgb("#efe6d2")], 0.06, 0.13);
  top(f, 2.1, y + 0.85, 0); top(f, 2.35, y + 0.85, -0.1);
};

const w4 = (t: Town) => {
  const f = lot(t, "w4"), W = f.len, p = paint("#dcb0a4", "#f7efe2", "#74323a", "#74323a", "#c08d82"), H = 7.72, r = 1.35, side = Frame.between(t, [-7.96, -45.36], [-18.6, -43.6]), S = side.len;
  const mid = 6.02, os: Open[] = [], end = W - r * 0.85;
  for (const u of [0.95, 5.0, 6.35]) { os.push({ u, v: 4.38, w: 0.82, h: 1.3 }); os.push({ u, v: 6.4, w: 0.72, h: 0.98 }); }
  boards(f, rect(0, end, G, H), os, p.body, 0.105);
  for (const [i, o] of os.entries()) window(f, o, { p, head: i % 2 ? "plain" : "cap", case: 0.08, cols: i === 2 ? 1 : 2, colsLow: i === 2 ? 1 : 2, glass: i === 2 ? "dark" : undefined, open: i === 3 ? 0.3 : 0 });
  bay(f, { u: 2.98, v: 4.0, w: 1.35, h: 3.3, d: 0.62 }, p, "clap", { glass: "parted" }, { brackets: 0.35, d: 0.26, h: 0.42 }, "lace", false);
  f.box("paint", 0, 0.14, G, H, 0, 0.035, p.trim);
  f.sweep("paint", [[0, 0], [2.0, 0]], [[0, mid - 0.08], [0.05, mid - 0.07], [0.06, mid + 0.03], [0, mid + 0.06]], p.trim); f.sweep("paint", [[3.95, 0], [end, 0]], [[0, mid - 0.08], [0.05, mid - 0.07], [0.06, mid + 0.03], [0, mid + 0.06]], p.trim);
  const crown = { h: 0.52, d: 0.42, trim: p.trim, accent: p.accent, frieze: p.mid, brackets: 0.44, dentils: 0.1, bulbs: 0.24, soot: 0.5 };
  cornice(f, [[0, -0.3], [0, 0], [end, 0]], H, crown);
  const y = H + 0.52, ga = 0.9, gb = 5.1, gh = 1.35, gm = (ga + gb) / 2, go: Open = { u: gm, v: y + 0.22, w: 0.62, h: 0.68, top: "round" };
  boards(f.at(0, 0, 0.02), [[ga, y], [gb, y], [gm, y + gh]], [go], blend(p.body, p.accent, 0.12), 0.12, true); window(f.at(0, 0, 0.02), go, { p, head: "none", case: 0.07, sill: "none", streak: 0, glass: "stained" });
  gable(f, ga, gb, y, gh, 5, rgb("#8d8580"), 0.3); bargeboard(f, ga, gb, y, gh, 0.32, p.trim); finial(f, gm, y + gh - 0.05, 0.28, 0.75, p.trim, "paint");
  const q = f.at(W - 0.2, 0, -0.25), oct = poly(0, 0, r, 8);
  for (const [i, s] of runs(q, [...oct, oct[0]]).entries()) {
    const L = s.len, o1: Open = { u: L / 2, v: 4.4, w: 0.6, h: 1.28 }, o2: Open = { u: L / 2, v: 6.42, w: 0.54, h: 1.0, top: "round" }, blank = i > 3 && i < 7;
    wall(s, "paint", rect(0, L, 3.95, 7.9), blank ? [] : [o1, o2], p.body);
    if (!blank) { window(s, o1, { p, head: "plain", case: 0.07, streak: 0.3, sill: "wood", glass: i % 2 ? "lace" : "parted" }); window(s, o2, { p, head: "arch", case: 0.06, streak: 0.3, key: false }); }
    s.box("paint", 0, 0.05, 3.95, 7.9, -0.02, 0.03, p.trim); s.box("paint", L - 0.05, L, 3.95, 7.9, -0.02, 0.03, p.trim);
  }
  const loop = [...oct];
  q.sweep("paint", loop, [[-1.1, 3.05], [-0.95, 3.1], [-0.7, 3.3], [-0.42, 3.62], [-0.12, 3.82], [0.06, 3.86], [0.08, 3.95], [0.03, 4.02], [0, 4.04]], [p.trim, p.mid, p.trim, p.mid, p.trim, p.trim, p.trim, p.trim], true);
  q.sweep("paint", loop, [[0, mid - 0.1], [0.06, mid - 0.08], [0.07, mid + 0.04], [0, mid + 0.07]], p.trim, true);
  cornice(q, [...oct, oct[0]], 7.8, { ...crown, h: 0.46, d: 0.34, brackets: 0.5, soot: 0.3 });
  cone(q, 0, 0, r + 0.12, 8.27, 2.7, 8, rgb("#6f7f7c"), rgb("#9a5a50"));
  finial(q, 0, 10.85, 0, 0.95, GOLD, "gold");
  const so: Open[] = []; for (const u of [2.4, 4.3, 6.2, 8.1, 9.8]) { so.push({ u, v: 4.38, w: 0.82, h: 1.3 }); so.push({ u, v: 6.4, w: 0.72, h: 0.98 }); }
  boards(side, rect(0.9, S, G, H), so, p.body, 0.105); for (const [i, o] of so.entries()) window(side, o, { p, head: i % 2 ? "plain" : "cap", case: 0.08, cols: 2, colsLow: 2 });
  cornice(side, [[0.9, 0], [S, 0], [S, -0.3]], H, crown);
  dark(side, S, G, H); dark(side.at(2.3, 0, 0, 0, S - 2.3), S - 2.3, 0, G);
  belt(f, [[0, 0], [end, 0]], G - 0.02, 0.22, 0.1, p.trim); belt(side, [[1, 0], [S, 0]], G - 0.02, 0.22, 0.1, p.trim);
  const low = side.at(1.6, 0, -0.02, 0, S - 1.6); shopfront(low, low.len, { p, m: "clap", floors: 3, n: 3, win: { w: 1, h: 1, head: "cap" }, crown: {}, roof: "flat", sign: "clocks", awn: ["#a8493a", "#f3e8d4"] });
  t.solids.push({ a: [-9.6, -45.2], b: [-18.6, -43.6] });
  shell(f, W - 1.95, 10.4, y - 0.05, y, "clap", p.body, { sides: "l" }); ceil(t, [[-7.93, -43.3], [-7.96, -45.36], [-18.6, -43.6], [-18.6, -43.3]]);
  slab(f, [[W - 0.4, 0], local(f, -18.6, -43.62), [W - 1.95, -10.6], [W - 1.95, 0]], y - 0.05, TAR);
  chimney(f, 6.6, y - 0.1, -4.6, 1.8, rgb("#a5614c"));
  lettered(f, "docker", { u: 5.0, v: 4.38, w: 0.82, h: 1.3 }, -0.055);
  top(f, 6.1, y + 0.03, 0.3); top(f, 6.75, y + 0.03, 0.25);
};

const e1 = (t: Town) => {
  const f = lot(t, "e1"), W = f.len, p = paint("#a9bfca", "#f6f0e3", "#2c4160", "#2c4160", "#7e97a6"), H = 6.3, c = Frame.between(t, [7.99, -2.81], [13.73, 2.74]), C = c.len, tone = rgb("#86888a");
  const m = 2.75, o = [{ u: 0.72, v: 4.5, w: 0.68, h: 1.35 }, { u: W - 0.92, v: 4.5, w: 0.68, h: 1.35 }];
  boards(f, rect(0, W, G, H + 0.1), o, p.body);
  for (const k of o) window(f, k, { p, head: "pediment", case: 0.085, cols: 1, glass: k === o[1] ? "dark" : undefined });
  bay(f, { u: m, v: 4.0, w: 1.45, h: 2.02, d: 0.68 }, p, "clap", { glass: "lamp" }, { brackets: 0.34, h: 0.36, d: 0.22 }, "lamp");
  for (const u of [0, W - 0.13]) f.box("paint", u, u + 0.13, G, H, 0, 0.036, p.trim);
  cornice(f, [[0, -0.2], [0, 0], [W, 0]], H, { h: 0.34, d: 0.32, trim: p.trim, accent: p.accent, brackets: 0.5, bulbs: 0.24 });
  const y = H + 0.34, h = 1.95, x1 = W - 0.05, go: Open = { u: W / 2, v: y + 0.35, w: 0.62, h: 0.95, top: "round" };
  const tri: V2[] = [[0.05, y], [x1, y], [W / 2, y + h]];
  boards(f.at(0, 0, 0.02), tri, [go], p.mid, 0.12, true); window(f.at(0, 0, 0.02), go, { p, head: "hood", case: 0.075, glass: "lace", sill: "corbel" });
  gable(f, 0.05, x1, y, h, 8, tone, 0.34); bargeboard(f, 0.05, x1, y, h, 0.36, p.trim); finial(f, W / 2, y + h - 0.05, 0.3, 0.8, p.trim, "paint");
  const co: Open[] = [{ u: 1.5, v: 4.5, w: 0.74, h: 1.35 }, { u: C - 1.5, v: 4.5, w: 0.74, h: 1.35 }], cm = C / 2;
  boards(c, rect(0, C, G, H + 0.1), co, p.body); for (const k of co) window(c, k, { p, head: "pediment", case: 0.085 });
  for (const u of [0, C - 0.13]) c.box("paint", u, u + 0.13, G, H, 0, 0.036, p.trim);
  bay(c, { u: cm, v: 4.0, w: 1.6, h: 2.02, d: 0.6 }, p, "clap", { glass: "parted" }, { brackets: 0.34, h: 0.36, d: 0.22 }, "lace");
  cornice(c, [[0, 0], [C, 0], [C, -0.3]], H, { h: 0.34, d: 0.32, trim: p.trim, accent: p.accent, brackets: 0.5, bulbs: 0.24 });
  const g2 = 2.1, gh = 1.55, k2: Open = { u: cm, v: y + 0.42, w: 0.6, h: 0.6, top: "round" };
  boards(c.at(0, 0, 0.02), [[cm - g2, y], [cm + g2, y], [cm, y + gh]], [k2], p.mid, 0.12, true); window(c.at(0, 0, 0.02), k2, { p, head: "none", case: 0.07, glass: "stained", sill: "none", streak: 0 });
  gable(c, cm - g2, cm + g2, y, gh, 4, tone, 0.3); bargeboard(c, cm - g2, cm + g2, y, gh, 0.32, p.trim);
  const slope = (t: number): V2 => [0.3 - 4 * t, y + 0.02 + 2.0 * t]; slates(c, (t) => [0.2 + t * 1.6, C - 0.967 * Math.max(0, 4 * t - 0.3)], slope, 4.5, () => tone, 0.17, 0.15);
  c.face("paint", [[C, G, 0], [C - 3.58, G, -3.7], [C - 3.58, y + 2, -3.7], [C, y + 0.15, 0]], p.body);
  dark(c, C, G, y); ceil(t, [[7.99, -2.81], [13.73, 2.74], [13.73, -8], [15, -8], [15, -2.81]]);
  belt(f, [[0, 0], [W, 0]], G - 0.02, 0.24, 0.1, p.trim); belt(c, [[0, 0], [C, 0]], G - 0.02, 0.24, 0.1, p.trim);
  shell(f, W, 8, y - 0.05, y, "clap", p.body, { sides: "l" });
  f.face("clap", [[x1, y, -8], [0.05, y, -8], [W / 2, y + h, -8]], p.body);
  chimney(f, W * 0.72, y + 0.6, -4.2, 2.2, rgb("#b0705a"));
  lettered(f, "java", o[1], -0.05);
  top(f, 4.55, y + 0.36, 0.28);
};

const e2 = (t: Town) => {
  const f = lot(t, "e2"), W = f.len, p = paint("#c08a6c", "#f2e8d3", "#1f5058", "#1f5058", "#dccaa8"), H = 7.0, stone = rgb("#dccaa8");
  const us = [0.98, 2.02, W - 2.02, W - 0.98], os: Open[] = us.map((u) => ({ u, v: 4.52, w: 0.72, h: 1.85, top: "round" as const })), mo: Open = { u: W / 2, v: 5.35, w: 0.62, h: 0.62, top: "round" };
  wall(f, "brick", rect(0, W, G, H + 0.1), [...os, mo], p.body);
  for (const [i, o] of os.entries()) window(f, o, { p, head: "hood", case: 0.07, mat: "paint", casing: stone, sill: "none", deep: 0.16, cols: 1, glass: i === 1 ? "lace" : i === 2 ? "dark" : undefined, streak: 0 });
  window(f, mo, { p, head: "hood", case: 0.08, mat: "paint", casing: stone, sill: "corbel", glass: "stained", key: true });
  for (const [a, b] of [[0.4, 2.62], [W - 2.62, W - 0.4]]) { f.box("stone", a, b, 4.38, 4.52, 0, 0.11, stone); for (const u of [a + 0.15, (a + b) / 2, b - 0.15]) bracket(f, u, 4.38, 0.26, 0.1, 0.1, stone); f.t.rnd(); }
  quoins(f, 0, 1, G + 0.24, H, stone, "stone", 0.26, [0.34, 0.22]); quoins(f, W, -1, G + 0.24, H, stone, "stone", 0.26, [0.34, 0.22]);
  for (const u of [W / 2 - 0.62, W / 2 + 0.62]) f.box("brick", u - 0.13, u + 0.13, G + 0.22, H, 0, 0.055, dim(p.body, 0.95), "btd");
  cornice(f, [[0, -0.35], [0, 0], [W, 0], [W, -0.35]], H, { h: 0.92, d: 0.62, trim: p.trim, accent: p.accent, frieze: blend(p.trim, p.accent, 0.12), brackets: 1.08, pair: true, dentils: 0.13, panels: true, bulbs: 0.24, bh: 0.58, soot: 0.7 });
  const y = H + 0.94, m = W / 2, hw = 1.1;
  f.box("paint", 0.1, W - 0.1, y, y + 0.2, -0.3, -0.05, p.trim, "b");
  f.slab("paint", [[m - hw, y], [m + hw, y], [m + hw, y + 0.42], ...arc(m, y + 0.42, hw * 0.92, 0, Math.PI, 14).map(([u, v]) => [u, y + 0.42 + (v - y - 0.42) * 0.52] as V2), [m - hw, y + 0.42]], -0.2, 0.05, p.trim);
  f.slab("paint", [[m - hw + 0.14, y + 0.12], [m + hw - 0.14, y + 0.12], [m + hw - 0.14, y + 0.42], ...arc(m, y + 0.4, hw * 0.78, 0, Math.PI, 14).map(([u, v]) => [u, y + 0.42 + (v - y - 0.4) * 0.5] as V2), [m - hw + 0.14, y + 0.42]], 0, 0.058, p.accent);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; f.slab("gold", [[m, y + 0.46], [m + Math.cos(a - 0.2) * 0.12, y + 0.46 + Math.sin(a - 0.2) * 0.12], [m + Math.cos(a) * 0.25, y + 0.46 + Math.sin(a) * 0.25], [m + Math.cos(a + 0.2) * 0.12, y + 0.46 + Math.sin(a + 0.2) * 0.12]], 0.055, 0.08, GOLD); }
  for (const u of [0.25, W - 0.25]) { post(f, u, -0.12, y, 0.42, 0.3, p.trim, "urn"); }
  flagpole(f, m, y + 0.9, -0.1, 2.6, "pennant", 0.9);
  fan(f, 1.5, y - 0.06, 0.66, 0.6); fan(f, W - 1.5, y - 0.06, 0.66, 0.6);
  belt(f, [[0, 0], [W, 0]], G - 0.02, 0.26, 0.11, stone, 0.45, "stone");
  shell(f, W, 9, y - 0.3, y, "brick", p.body);
  chimney(f, 1.1, y - 0.3, -3.4, 1.7, dim(p.body, 0.85));
  lettered(f, "typescript", { u: us[2], v: 4.52, w: 0.72, h: 1.72 }, -0.105);
  top(f, 1.7, y + 0.03, 0.4); top(f, 4.9, y + 0.03, 0.35); top(f, 5.1, y + 0.03, 0.45);
};

const e3 = (t: Town) => {
  const f = lot(t, "e3"), W = f.len, p = paint("#ead9b4", "#fbf4e4", "#7a1e2a", "#5a2a26", "#d8bf8e"), H = 7.55, m = W / 2, R = 1.62, sv = 4.75;
  const hole = [[m - R, sv - 0.42], [m + R, sv - 0.42], ...arc(m, sv, R, 0, Math.PI, 22)] as V2[];
  f.flat("paint", rect(0, W, G, H + 0.1), [hole], 0, p.body);
  const d = -0.55;
  f.ring("paint", hole, hole.map(([u, v]) => [m + (u - m) * 0.9, sv + (v - sv) * 0.9] as V2), 0.001, 0, d, p.trim, true, dim(p.trim, 0.95));
  f.ring("paint", arc(m, sv, R + 0.26, 0, Math.PI, 26), arc(m, sv, R, 0, Math.PI, 26), 0.09, 0, 0, p.trim, false); f.ring("paint", arc(m, sv, R + 0.31, 0, Math.PI, 26), arc(m, sv, R + 0.2, 0, Math.PI, 26), 0.15, 0, 0.09, p.trim, false);
  for (let i = 0; i <= 20; i++) { const q = (i / 20) * Math.PI; f.bulb(m + Math.cos(q) * (R + 0.1), sv + Math.sin(q) * (R + 0.1), 0.115); }
  const g = f.at(0, 0, d + 0.02), rays = 15;
  for (let i = 0; i < rays; i++) { const a0 = (i / rays) * Math.PI, a1 = ((i + 1) / rays) * Math.PI, am = (a0 + a1) / 2, r0 = 0.62, r1 = R * 0.93, P = (a: number, r: number, z: number): [number, number, number] => [m + Math.cos(a) * r, sv + Math.sin(a) * r, z], cc = i % 2 ? p.accent : rgb("#c99a4e"); g.face("paint", [P(a0, r0, 0), P(a0, r1, 0), P(am, r1, 0.1), P(am, r0, 0.04)], cc); g.face("paint", [P(am, r0, 0.04), P(am, r1, 0.1), P(a1, r1, 0), P(a1, r0, 0)], dim(cc, 0.96)); }
  g.quad("paint", m - R, m + R, sv - 0.42, sv, 0, p.mid);
  sunburst(f.at(0, 0, d + 0.2), { u: m, v: sv, w: 1.24, h: 0.62, top: "round" }, p, 0.1);
  g.ring("paint", arc(m, sv, 0.72, 0, Math.PI, 18), arc(m, sv, 0.6, 0, Math.PI, 18), 0.2, 0, 0.02, p.trim, false);
  for (const u of [0.42, 1.12, W - 1.12, W - 0.42]) { pilaster(f, u, 0.36, G + 0.24, H, p.trim, p.mid, 0.12); f.slab("gold", arc(u, H - 0.52, 0.07, 0, Math.PI * 2, 10).slice(0, -1), 0.12, 0.15, GOLD); }
  for (const u of [0.77, W - 0.77]) { const o: Open = { u, v: 4.7, w: 0.26, h: 1.5 }; window(f.at(0, 0, 0.12), o, { p, head: "none", case: 0.03, proud: 0.01, deep: 0.1, sill: "none", streak: 0, glass: "stained" }); }
  cornice(f, [[0, -0.35], [0, 0], [W, 0], [W, -0.35]], H, { h: 0.66, d: 0.52, trim: p.trim, accent: p.accent, frieze: p.mid, brackets: 0.5, dentils: 0.12, bulbs: 0.2, soot: 0.65 });
  const y = H + 0.66, prof: V2[] = [[0.1, y], [W - 0.1, y], [W - 0.1, y + 0.42], [W - 1.25, y + 0.5], [W - 1.55, y + 0.72], ...arc(m, y + 0.72, 1.55, 0.05, Math.PI - 0.05, 18).map(([u, v]) => [u, y + 0.72 + (v - y - 0.72) * 0.62] as V2), [1.55, y + 0.72], [1.25, y + 0.5], [0.1, y + 0.42]];
  f.slab("paint", prof, -0.26, 0.04, p.body);
  const edge = prof.slice(2).reverse();
  for (let i = 0; i + 1 < edge.length; i++) { const [a, b] = [edge[i], edge[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n: V2 = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; f.slab("paint", [a, b, [b[0] + n[0] * 0.1, b[1] + n[1] * 0.1], [a[0] + n[0] * 0.1, a[1] + n[1] * 0.1]], -0.32, 0.13, p.trim); if (i % 2 === 0) f.bulb((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.02, 0.15); }
  f.ring("gold", arc(m, y + 0.82, 0.42, 0, Math.PI * 2, 22).slice(0, -1), arc(m, y + 0.82, 0.36, 0, Math.PI * 2, 22).slice(0, -1), 0.09, 0.04, 0.04, GOLD);
  f.slab("paint", arc(m, y + 0.82, 0.37, 0, Math.PI * 2, 20).slice(0, -1), 0.03, 0.06, p.accent);
  for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i / 5) * Math.PI * 2, b = 0.63, S = (q: number, r: number): V2 => [m + Math.cos(q) * r, y + 0.82 + Math.sin(q) * r]; f.slab("gold", [S(a, 0), S(a - b, 0.1), S(a, 0.26), S(a + b, 0.1)].map((q) => q), 0.06, 0.085, GOLD); }
  for (const u of [0.35, W - 0.35]) urn(f, u, y + 0.44, -0.1, 0.8, p.trim);
  belt(f, [[0, 0], [W, 0]], G - 0.02, 0.26, 0.11, p.trim, 0.4);
  shell(f, W, 11, y - 0.2, y + 0.3, "paint", p.body);
  f.box("brick", 0.8, W - 0.8, y - 0.2, y + 1.6, -10.5, -5, rgb("#a87058")); f.box("paint", 0.6, W - 0.6, y + 1.6, y + 1.7, -10.7, -4.8, LEAD, "");
  top(f, 2.4, y + 0.5, 0.35); top(f, 5.2, y + 0.03, 0.35);
};

const e4 = (t: Town) => {
  const f = lot(t, "e4"), W = f.len, p = paint("#efdba4", "#fbf5e6", "#3b5a34", "#3b5a34", "#d3b878"), H = 6.4, m = W / 2, tone = rgb("#67786a");
  const b1 = 1.72, b2 = W - 1.72, o: Open[] = [{ u: m - 0.36, v: 4.55, w: 0.56, h: 1.4 }, { u: m + 0.36, v: 4.55, w: 0.56, h: 1.4 }];
  boards(f, rect(0, W, G, H), o, p.body); for (const k of o) window(f, k, { p, head: "plain", case: 0.07, cols: k === o[1] ? 1 : 2, colsLow: 1, glass: k === o[1] ? "dark" : undefined });
  for (const u of [0, W - 0.14]) f.box("paint", u, u + 0.14, G, H, 0, 0.036, p.trim);
  for (const u of [b1, b2]) bay(f, { u, v: 3.98, w: 1.95, h: 2.3, d: 0.42, slope: 0.12 }, p, "clap", { cols: 2 }, { h: 0.3, d: 0.16 }, "lace", false);
  cornice(f, [[0, -0.3], [0, 0], [b1 - 1.1, 0], [b1 - 0.98, 0.42], [b1 + 0.98, 0.42], [b1 + 1.1, 0], [b2 - 1.1, 0], [b2 - 0.98, 0.42], [b2 + 0.98, 0.42], [b2 + 1.1, 0], [W, 0], [W, -0.3]], H, { h: 0.5, d: 0.4, trim: p.trim, accent: p.accent, frieze: p.mid, brackets: 0.48, dentils: 0.11, bulbs: 0.24, soot: 0.45 });
  const y = H + 0.5, hh = 2.1, roof = (t: number): V2 => [0.38 - 3.2 * t, y + 0.02 + hh * t];
  slates(f, (t) => [-0.05 + t * 1.6, W + 0.05 - t * 1.6], roof, Math.hypot(3.2, hh), (j) => (j % 12 > 7 ? rgb("#8c6d58") : tone), 0.16, 0.13, (j) => j % 12 > 7);
  for (const s of [0, 1]) { const g = s ? f.at(W + 0.05, 0, 0.38, Math.PI / 2, 6) : f.at(-0.05, 0, -5.62, -Math.PI / 2, 6); slates(g, (t) => (s ? [t * 3.2, 6] : [0, 6 - t * 3.2]), (t) => [-1.6 * t, y + 0.02 + hh * t], 2.6, () => tone, 0.17, 0.15); }
  slab(f, [[1.6, -2.8], [W - 1.6, -2.8], [W - 1.6, -8], [1.6, -8]], y + hh, LEAD);
  const gw = 1.35, gh = 0.95, d0 = f.at(0, 0, 0.12), dop: Open = { u: m, v: y + 0.24, w: 0.78, h: 0.95 };
  boards(d0, [[m - gw, y], [m + gw, y], [m + gw, y + 1.0], [m - gw, y + 1.0]], [dop], p.body); window(d0, dop, { p, head: "plain", case: 0.09, cols: 3, colsLow: 3, glass: "lamp" });
  boards(d0, [[m - gw, y + 1.0], [m + gw, y + 1.0], [m, y + 1.0 + gh]], [], p.mid, 0.12, true);
  for (const u of [m - gw, m + gw]) { d0.box("paint", u - 0.07, u + 0.07, y, y + 1.05, -0.05, 0.05, p.trim); d0.box("paint", u < m ? u : u - 0.03, u < m ? u + 0.03 : u, y, y + 1.0, -2.6, 0, p.body); }
  gable(d0, m - gw, m + gw, y + 1.0, gh, 3.2, tone, 0.22); bargeboard(d0, m - gw, m + gw, y + 1.0, gh, 0.24, p.trim);
  const q = f.at(m, 0, -4.2), v = y + hh;
  q.box("paint", -0.75, 0.75, v - 0.1, v + 0.5, -0.75, 0.75, p.trim, "");
  for (const x of [-0.58, 0.58]) for (const z of [-0.58, 0.58]) { q.box("paint", x - 0.08, x + 0.08, v + 0.5, v + 1.55, z - 0.08, z + 0.08, p.trim, ""); }
  q.lathe("gold", 0, 0, [[0.36, 0], [0.34, 0.05], [0.24, 0.2], [0.2, 0.36], [0.12, 0.46], [0, 0.48]], 14, rgb("#b98a3e"), v + 0.85);
  cornice(q, [...poly(0, 0, 0.98, 4), poly(0, 0, 0.98, 4)[0]], v + 1.5, { h: 0.3, d: 0.18, trim: p.trim, accent: p.accent, dentils: 0.1, soot: 0 });
  cone(q, 0, 0, 1.08, v + 1.8, 1.25, 4, tone, rgb("#8c6d58"), 0.14); finial(q, 0, v + 2.95, 0, 0.9, GOLD, "gold");
  belt(f, [[0, 0], [W, 0]], G - 0.02, 0.24, 0.1, p.trim);
  shell(f, W, 9, y, y, "clap", p.body);
  swag(f, m - 0.62, m + 0.62, H + 0.32, 0.5, 0.26);
  lettered(f, "openjio", o[1], -0.05);
  top(f, 0.4, y + 0.03, 0.3);
};

const e5 = (t: Town) => {
  const f = lot(t, "e5"), W = f.len, p = paint("#a9523f", "#efe5cf", "#26365c", "#e9dfc8", "#d3c19c"), H = 7.55, stone = rgb("#d3c19c"), mid = 5.98, tone = rgb("#6c7479"), band = rgb("#8f5a52");
  const two = (g: Frame, us: number[], from = 0, to = g.len) => {
    const os: Open[] = us.flatMap((u) => [{ u, v: 4.42, w: 0.84, h: 1.22 }, { u, v: 6.3, w: 0.74, h: 0.92, top: "seg" as const }]);
    wall(g, "brick", rect(from, to, G, H + 0.05), os, p.body);
    for (const [i, o] of os.entries()) window(g, o, i % 2 ? { p, head: "stone", case: 0, casing: stone, sill: "stone", deep: 0.15, cols: 2, colsLow: 2 } : { p, head: us.length > 2 && i % 4 ? "cap" : "pediment", case: 0.09, casing: stone, sill: "stone", deep: 0.15, cols: g === f && i === 4 ? 1 : 2, colsLow: g === f && i === 4 ? 1 : 2, glass: g === f && i === 4 ? "dark" : undefined, open: i === 6 ? 0.3 : 0 });
    g.sweep("stone", [[from, 0], [to, 0]], [[0, mid - 0.09], [0.05, mid - 0.08], [0.07, mid + 0.03], [0, mid + 0.07]], stone);
    quoins(g, from, 1, G + 0.24, H, stone, "stone", 0.25, [0.36, 0.24]); quoins(g, to, -1, G + 0.24, H, stone, "stone", 0.25, [0.36, 0.24]);
  };
  two(f, [1.15, 3.15, 5.28, 7.28]);
  const j = Frame.between(t, [6.67, -39.65], [8.03, -38.52]), c = Frame.between(t, [9.26, -42.64], [6.67, -39.65]), n1 = Frame.between(t, [16.4, -42.9], [10.57, -41.54]), n2 = Frame.between(t, [10.57, -41.54], [9.26, -42.64]);
  wall(j, "brick", rect(0, j.len, G, H + 0.05), [], p.body); quoins(j, 0, 1, G + 0.24, H, stone, "stone", 0.25, [0.36, 0.24]);
  const co: Open[] = [{ u: c.len / 2, v: 4.42, w: 1.3, h: 1.5, top: "round" }];
  wall(c, "brick", rect(0, c.len, G, H + 0.05), co, p.body); window(c, co[0], { p, head: "hood", case: 0.11, casing: stone, sill: "corbel", deep: 0.16, cols: 3, colsLow: 3, glass: "parted" });
  quoins(c, 0, 1, G + 0.24, H, stone, "stone", 0.25, [0.36, 0.24]); quoins(c, c.len, -1, G + 0.24, H, stone, "stone", 0.25, [0.36, 0.24]);
  c.ring("stone", arc(c.len / 2, 6.98, 0.5, 0, Math.PI * 2, 28).slice(0, -1), arc(c.len / 2, 6.98, 0.38, 0, Math.PI * 2, 28).slice(0, -1), 0.09, 0, 0.02, stone); word(c, "clock", c.len / 2, 6.98, 0.03, 0.76, 0.76);
  wall(n2, "brick", rect(0, n2.len, G, H + 0.05), [], p.body); two(n1, [1.5, 4.4]);
  const low = n1.at(0, 0, 0, 0, n1.len); shopfront(low, low.len, { p, m: "brick", floors: 3, n: 2, win: { w: 1, h: 1, head: "cap" }, crown: {}, roof: "flat", sign: "books", awn: ["#2b3d66", "#f1e8d5"] });
  ceil(t, [[8.03, -38.52], [6.67, -39.65], [9.26, -42.64], [10.57, -41.54], [16.4, -42.9], [17, -38.52]]);
  t.solids.push({ a: [16.4, -42.9], b: [10.57, -41.54] }, { a: [10.57, -41.54], b: [9.26, -42.64] });
  const path: V2[] = [local(f, 16.4, -42.9), local(f, 10.57, -41.54), local(f, 9.26, -42.64), local(f, 6.67, -39.65), [0, 0], [W, 0], [W, -0.35]];
  cornice(f, path, H, { h: 0.62, d: 0.5, trim: p.trim, accent: p.accent, frieze: stone, brackets: 0.52, dentils: 0.12, bulbs: 0.24, soot: 0.7 });
  belt(f, path.slice(0, -1), G - 0.02, 0.26, 0.11, stone, 0.45, "stone");
  dark(c, c.len, G, H, -0.5); dark(n1, n1.len, G, H); dark(n1, n1.len - 0.9, 0, G);
  const y = H + 0.62, h = 1.5;
  mansard(f, 0.2, W, y, y + h, { inset: 0.7, tone, band, crest: 0.36 }); for (const u of [1.9, 4.2, 6.5]) { const g = f.at(u, 0, -0.1), o: Open = { u: 0, v: y + 0.22, w: 0.56, h: 0.85, top: "round" }; g.flat("paint", rect(-0.46, 0.46, y + 0.02, y + 1.3), [[[-0.28, y + 0.22], [0.28, y + 0.22], ...arc(0, y + 0.79, 0.28, 0, Math.PI, 14)]], 0, p.trim); g.box("paint", -0.46, 0.46, y + 0.02, y + 1.3, -0.8, 0, p.trim, "fb"); window(g, o, { p, head: "none", case: 0.06, deep: 0.08, streak: 0 }); g.slab("paint", [[-0.6, y + 1.28], [0.6, y + 1.28], [0, y + 1.62]], -0.85, 0.12, p.trim); }
  mansard(n1, 0, n1.len, y, y + h, { inset: 0.7, tone, band, crest: 0.36 });
  const q = f.at(...(([u, w]) => [u, 0, w] as const)(local(f, 9.0, -40.4)), 0), ring = poly(0, 0, 2.15, 8), wall8 = 0.75;
  q.sweep("paint", ring, [[0, y - 0.2], [0, y + wall8]], stone, true);
  cornice(q, [...ring, ring[0]], y + wall8 - 0.1, { h: 0.34, d: 0.26, trim: p.trim, accent: p.accent, dentils: 0.12, bulbs: 0.24, soot: 0 });
  for (const r of runs(q, [...ring, ring[0]])) { r.ring("paint", rect(0.2, r.len - 0.2, y + 0.12, y + 0.56), rect(0.26, r.len - 0.26, y + 0.18, y + 0.5), 0.03, 0, 0.004, p.trim); r.quad("paint", 0.25, r.len - 0.25, y + 0.17, y + 0.51, 0.006, p.accent); mansard(r, 0, r.len, y + wall8 + 0.26, y + wall8 + 1.95, { inset: 1.45, left: 0.4142, right: 0.4142, tone, band, flare: 1.7 }); }
  slab(q, poly(0, 0, 0.8, 8), y + wall8 + 2.02, LEAD); cresting(q, [...poly(0, 0, 0.62, 8), poly(0, 0, 0.62, 8)[0]], y + wall8 + 2.0, 0.34);
  flagpole(q, 0, y + wall8 + 2.0, 0, 2.7, "stripes", 0.95);
  slab(f, [local(f, 9.3, -41.9), [0.2, -0.7], [W, -0.7], [W, -9], local(f, 16.6, -42.15), local(f, 10.75, -40.8)], y + h, TAR); shell(f, W, 9, y + h, y + h, "brick", p.body, { sides: "r", eave: y, inset: 0.7 });
  for (const u of [2.15, 6.28]) fan(f, u, y - 0.05, 0.54, 0.58);
  chimney(f, 5.4, y + h - 0.1, -3.4, 1.5, dim(p.body, 0.9)); chimney(f, 2, y + h - 0.1, -5, 1.4, dim(p.body, 0.9));
  lettered(f, "postgres", { u: 5.28, v: 4.42, w: 0.84, h: 1.22 }, -0.095);
  top(f, 3.4, y + 0.03, 0.35); top(f, 3.65, y + 0.03, 0.3);
};
export const lots = (t: Town) => { t.chunk = "west"; w1(t); w2(t); w3(t); w4(t); t.chunk = "east"; e1(t); e2(t); e3(t); e4(t); e5(t); };
