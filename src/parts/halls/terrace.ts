import { dim, mix, rgb, type Kit, type V2, type V3 } from "../shops/kit";
import { kitchen } from "./kitchen";
import { art, C, clad, lampDisc, place, room, signText, slab, solid, type Hole } from "./parts";

const EDGE: V2[] = [[155.95, -195.87], [165.2, -195.68], [174.44, -195.5], [174.51, -196.77], [172.87, -200.4], [172.3, -202.64], [172.13, -204.94], [172.75, -207.12], [174.67, -210.42], [175.03, -211.57], [174.76, -212.63], [156.04, -213.4]];
const LOW = 4.75, HIGH = 6.35;
export const STOP: V2 = [160.7, -204.6];
const COLS: V2[] = [[161.6, -197.4], [161.6, -211.4], [170.6, -198.6], [170.9, -210.6]];

const column = (k: Kit, x: number, z: number, fine: boolean) => {
  const P = ([[0, 0.34], [0.5, 0.31], [2.6, 0.27], [3.5, 0.34], [4.1, 0.56], [4.45, 0.9], [LOW, 1.5]] as V2[]).filter((_, i) => fine || i % 2 === 0), s = k.soup("plaster");
  for (const a of [0, 1, 2, 3]) k.at(x, 0, z, (a * Math.PI) / 2, () => { for (let i = 1; i < P.length; i++) { const [y0, r0] = P[i - 1], [y1, r1] = P[i], w = Math.hypot(y1 - y0, r1 - r0), n: V3 = [0, (r0 - r1) / w, (y1 - y0) / w], w0 = Math.min(r0, 0.5), w1 = Math.min(r1, 0.62), ids = ([[-r0, y0, r0, w0], [r0, y0, r0, w0], [r1, y1, r1, w1], [-r1, y1, r1, w1]] as number[][]).map((p) => k.put(s, [p[0], p[1], p[2]], n, p[0], p[1], C.cream)); s.tri(ids[0], ids[1], ids[2]); s.tri(ids[0], ids[2], ids[3]); } });
  k.box("plaster", x - 0.4, x + 0.4, 0, 0.16, z - 0.4, z + 0.4, dim(C.cream, 0.7), { b: 0.015, skip: "d" });
  if (fine) for (let i = 0; i < 4; i++) k.solids.push({ a: [x + (i === 1 || i === 2 ? 0.4 : -0.4), z + (i > 1 ? 0.4 : -0.4)], b: [x + (i < 2 ? 0.4 : -0.4), z + (i === 0 || i === 3 ? -0.4 : 0.4)] });
};

const counter = (k: Kit) => place(k, [155.95, -195.98], [156.04, -213.4], (L) => {
  const a = 2.6, b = L - 2.4, hole: Hole = [a, b, 1.06, 2.5], n = 5, w = (b - a) / n;
  clad(k, 0, L, 0, LOW, C.cream, { holes: [hole] }); room(k, a, b, 1.04, 2.7, 0, -3.4, rgb("#c9b797"), { floor: rgb("#7a5f4a"), roof: rgb("#8c8a84") });
  k.box("paint", a - 0.25, b + 0.25, 0, 0.98, 0, 0.82, C.teal, { b: 0.03, skip: "bd" }); k.box("paint", a - 0.25, b + 0.25, 0, 0.14, 0.82, 0.85, C.slate, { b: 0.008, skip: "bd" }); k.box("iron", a - 0.32, b + 0.32, 0.98, 1.05, -0.5, 0.92, C.silver, { b: 0.015 });
  const cols = Math.round((b - a) / 0.3); for (let i = 0; i < cols; i++) for (let j = 0; j < 2; j++) { const x = a + ((b - a) * (i + 0.5)) / cols, y = 0.36 + j * 0.34; k.extrude("gloss", [[x, y - 0.14], [x + 0.12, y], [x, y + 0.14], [x - 0.12, y]], [], 0.82, 0.842, (i + j) % 3 ? C.cream : C.orange, { b: 0.006 }); }
  for (let i = 0; i <= n; i++) k.box("iron", a + w * i - 0.06, a + w * i + 0.06, 1.05, 2.5, -0.12, 0.05, C.silver, { b: 0.012, skip: "d" });
  k.box("paint", a - 0.3, b + 0.3, 2.5, 2.68, -0.1, 0.5, C.orange, { b: 0.03, skip: "b" });
  for (let i = 0; i < n; i++) {
    const m = a + w * (i + 0.5); k.at(m, 3.42, 0.34, 0, () => { k.box("iron", -w / 2 + 0.1, w / 2 - 0.1, -0.7, 0.7, -0.1, 0, C.slate, { b: 0.03 }); art(k, "gilt", [-w / 2 + 0.17, w / 2 - 0.17, -0.63, 0.63], [1537, 2047, (i % 3) * 304 + 1, (i % 3) * 304 + 299], 0.012); }, 0.16); k.lamp(m, 3.2, 1.2, [0.4, 0.4, 0.42], 0.7);
    lampDisc(k, m, 2.7, -0.7, 0.12); k.lamp(m, 2.4, -0.7, [2.3, 1.85, 1.35], 1.25); 
    if (i % 2 === 0) { k.box("gloss", m - 0.17, m + 0.17, 1.05, 1.09, 0.2, 0.44, C.slate, { b: 0.008 }); k.at(m, 1.27, 0.28, 0, () => { k.box("gloss", -0.19, 0.19, -0.13, 0.13, -0.02, 0.02, C.dark, { b: 0.01 }); k.box("globe", -0.165, 0.165, -0.105, 0.105, -0.026, -0.02, [0.25, 0.42, 0.6], { b: 0 }); }, 0.3); k.box("gloss", m + 0.32, m + 0.44, 1.05, 1.2, 0.3, 0.42, C.cream, { b: 0.012 }); }
    else { for (let t = 0; t < 5; t++) k.box("soft", m - 0.52, m - 0.12, 1.05 + t * 0.022, 1.066 + t * 0.022, 0.1, 0.4, [C.orange, C.teal][t % 2], { b: 0.004 }); k.box("iron", m + 0.05, m + 0.6, 1.05, 1.3, 0.12, 0.36, C.silver, { b: 0.01 }); for (let q = 0; q < 3; q++) k.lathe("gloss", m + 0.15 + q * 0.17, 1.3, 0.24, [[0.045, 0], [0.055, 0.12], [0.057, 0.125], [0.05, 0.12]], 10, [rgb("#e8e4da"), rgb("#c5452c"), C.yellow][q]); }
  }
  kitchen(k, a, b, n);
  for (const [x, u] of [[1.3, 0], [L - 1.2, 0]]) { k.box("iron", x - 0.62, x + 0.62, 1.0, 1.36, 0, 0.05, C.silver, { b: 0.01, skip: "b" }); art(k, "print", [x - 0.58, x + 0.58, 1.04, 1.32], [530 + u, 1022, 1942, 2044], 0.052); }
  const bar = (x: number, z: number): V2 => { const p = k.world(x, 0, z); return [p[0], p[2]]; }; solid(k, [bar(0, 0), bar(a - 0.3, 0), bar(a - 0.3, 0.92), bar(b + 0.3, 0.92), bar(b + 0.3, 0), bar(L, 0)]);
});

export const terrace = async (k: Kit, fine: boolean, rest: () => Promise<void> | undefined) => {
  k.chunk = "terrace";
  if (!fine) { for (let i = 1; i < 11; i++) place(k, EDGE[i - 1], EDGE[i], (L) => clad(k, 0, L, LOW, HIGH, C.white, { step: 9 })); slab(k, "plaster", EDGE, HIGH, C.white); return; }
  await rest();
  const uv = (x: number, z: number): V2 => [((x - 155.9) / 19.2) * 0.748 + 0.001, 1 - (0.001 + ((z + 213.5) / 18.1) * 0.748)];
  const mid = (p: number, q: number, t: number) => p + (q - p) * t, rim = EDGE.slice(2, 11).reverse(), nu = 16, nv = 20, soup = k.soup("print"), first = soup.n;
  await rest();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, e = mid(-212.63, -195.5, v), q = Math.max(1, rim.findIndex((p) => p[1] >= e - 1e-6)), a = rim[q - 1], b = rim[q], x = mid(156, a[0] + ((b[0] - a[0]) * (e - a[1])) / (b[1] - a[1]), u), z = mid(mid(-213.4, -212.63, u), mid(-195.87, -195.5, u), v); k.put(soup, [x, LOW, z], [0, -1, 0], ...uv(x, z), [1.05, 1.05, 1.05]); }
  await rest();
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = first + j * (nu + 1) + i, d = a + nu + 1; soup.tri(a, a + 1, d + 1); soup.tri(a, d + 1, d); }
  await rest();
  k.block([156, LOW + 0.12, -213.4], [18, 0, 0], [0, 0, 17.8]);
  await rest();
  for (const [x, z] of [[159.4, -199.2], [165.6, -201], [159.2, -207.8], [166, -207.4], [171, -204.6], [168.4, -197.2], [163.8, -212]] as V2[]) { k.lathe("plaster", x, LOW - 0.14, z, [[0, 0.02], [0.62, 0.05], [0.7, 0], [0.78, 0], [0.8, 0.14]], 28, [rgb("#c9ac72"), rgb("#c9ac72"), C.cream, C.cream]); }
  await rest();
  for (let i = 0; i < 26; i++) { const x = 157.5 + ((i * 3.7) % 14), z = -212 + ((i * 5.3) % 15.4); lampDisc(k, x, LOW - 0.01, z, 0.055); await rest(); if (i % 3 === 0) k.lamp(x, LOW - 0.5, z, [0.7, 0.55, 0.36], 1.5); }
  await rest();
  for (let i = 1; i < EDGE.length; i++) place(k, EDGE[i - 1], EDGE[i], (L) => { k.sweep("plaster", [[0, 0], [L, 0]], [[0, LOW], [0.16, LOW + 0.02], [0.42, LOW + 0.55], [0.44, LOW + 0.72], [0.36, LOW + 0.78], [-0.5, LOW + 0.8]], C.white, { caps: false }); k.box("paint", 0, L, LOW + 0.08, LOW + 0.17, 0.02, 0.24, C.teal, { b: 0, skip: "blr" }); });
  await rest();
  slab(k, "plaster", EDGE, LOW + 0.79, mix(C.white, C.slate, 0.25)); await rest(); const inner = EDGE.map(([x, z]) => [165 + (x - 165) * 0.86, -204.5 + (z + 204.5) * 0.84] as V2); await rest(); for (let i = 1; i < inner.length; i++) place(k, inner[i - 1], inner[i], (L) => clad(k, 0, L, LOW + 0.75, HIGH, C.white, { step: 3 })); await rest(); slab(k, "plaster", inner, HIGH, mix(C.white, C.slate, 0.25));
  await rest();
  for (const [x, z] of COLS) column(k, x, z, true);
  await rest();
  k.bake(); await rest(); counter(k); await rest(); k.bake();
  await rest();
  const word = (a: V2, b: V2, h: number) => place(k, a, b, (L) => { const y = LOW + 1.16; signText(k, "TOMORROWLAND TERRACE", "supper", h, L / 2, y, 0.16, 0.12, C.orange, C.cream, { max: L * 0.86 }); k.box("iron", L * 0.08, L * 0.92, y - h * 0.62, y - h * 0.55, 0.12, 0.3, C.steel, { b: 0.01 }); for (let i = 0; i < 6; i++) { const x = L * (0.1 + i * 0.16); k.box("iron", x - 0.02, x + 0.02, LOW + 0.7, y - h * 0.55, 0.16, 0.2, C.steel, { b: 0 }); } });
  word([163.2, -195.72], [174.3, -195.5], 0.78); await rest(); word([172.3, -200.9], [172.3, -208.3], 0.6);
  await rest();
  const W: V2[] = [[156.53, -213.31], [156.57, -213.75], [159.78, -217.47], [146.91, -229.19], [143.6, -225.72], [139.68, -229.77], [136.75, -229.9], [135.45, -228.01], [151.92, -213.48]], y = 3.35;
  slab(k, "plaster", W, y, dim(C.cream, 0.85), { down: true }); await rest(); slab(k, "plaster", W, y + 0.42, mix(C.white, C.slate, 0.3)); await rest(); for (let i = 1; i < 8; i++) place(k, W[i], W[i - 1], (L) => clad(k, 0, L, y, y + 0.44, C.white)); await rest(); for (let i = 1; i < 8; i++) place(k, W[i - 1], W[i], (L) => clad(k, 0, L, y, y + 0.44, C.white));
  await rest();
  for (const [x, z] of [[157.6, -217.6], [152.6, -222.2], [147.4, -227.0], [141.2, -226.6]] as V2[]) { k.lathe("plaster", x, 0, z, [[0.26, 0], [0.22, 0.12], [0.2, 2.6], [0.34, 3.1], [0.62, y]], 16, C.cream); await rest(); k.solids.push({ a: [x - 0.25, z], b: [x + 0.25, z] }, { a: [x, z - 0.25], b: [x, z + 0.25] }); }
  await rest();
  k.bake();
};
