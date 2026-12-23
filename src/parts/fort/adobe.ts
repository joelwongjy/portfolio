import { clad, pane, place, reveal, solid, type Hole } from "../halls/parts";
import { lantern, shift, turned, word } from "../inn/bits";
import { arc, dim, rgb, type Kit, type Rgb, type V2, type V3 } from "../shops/kit";
import { C, lid, log, shade, tiles } from "./timber";

const HALL = turned([[-79.84, -216.2], [-83.58, -218.64], [-84.93, -215.21], [-89.7, -217.29], [-90.15, -216.66], [-89.34, -215.82], [-87.46, -215.06], [-88.36, -212.96], [-91.63, -214.03], [-97.96, -202.88], [-93.11, -199.8], [-92.49, -200.84], [-90.93, -199.91], [-90.13, -201.21], [-87.28, -199.85], [-85.79, -202.7], [-82.7, -203.53], [-78.63, -211.33]]);
const KITCHEN = turned([[-83.58, -218.64], [-84.05, -222.22], [-92.36, -227.05], [-94.66, -222.45], [-95.03, -219.12], [-93.62, -218.17], [-90.15, -216.66], [-89.7, -217.29], [-84.93, -215.21]]);
const LODGE = shift(turned([[-76.09, -216.95], [-75.74, -217.03], [-74.38, -211.23], [-65.44, -213.1], [-64.16, -213.66], [-62.47, -215.06], [-59.99, -215.8], [-55.37, -218.08], [-54.03, -218.58], [-55.49, -223.84], [-62.1, -223.09], [-64.83, -222.6], [-66.44, -227.67], [-63.96, -232.12], [-65.82, -232.86], [-58.38, -247.07], [-57.77, -256.09], [-65.82, -260.17], [-73.88, -246.33], [-86.04, -238.18], [-92.36, -227.05], [-84.05, -222.22], [-83.58, -218.64], [-79.84, -216.2]]), 0.16);
const LOW: V2[] = [[-114.01, -211.21], [-110.18, -218.36], [-107.94, -217.26], [-105.45, -221.59], [-97.26, -223.93], [-94.78, -228.63]];

const bay = (k: Kit, x: number, half: number, y0: number, y1: number, kind: "door" | "win", col: Rgb, wood: Rgb, fine: boolean) => {
  const h: Hole = [x - half, x + half, y0, y1], z = -0.32;
  reveal(k, h, 0.36, dim(col, 0.92), "plaster");
  k.quad("soft", [h[0], y0, z - 0.03], [h[1], y0, z - 0.03], [h[1], y1, z - 0.03], [h[0], y1, z - 0.03], C.night);
  if (!fine) return;
  log(k, [x - half - 0.35, y1 + 0.1, 0], [x + half + 0.35, y1 + 0.1, 0], 0.12, C.old, { seg: 8 });
  for (const [a, b, c, d] of [[h[0], h[0] + 0.09, y0, y1], [h[1] - 0.09, h[1], y0, y1], [h[0], h[1], y1 - 0.09, y1], [x - 0.05, x + 0.05, y0, y1], ...(kind === "win" ? [[h[0], h[1], y0, y0 + 0.08], [h[0], h[1], (y0 + y1) / 2 - 0.025, (y0 + y1) / 2 + 0.025]] : [[h[0], h[1], y0, y0 + 0.95]])] as Hole[]) k.box("paint", a, b, c, d, z - 0.02, z + 0.06, wood, { b: 0.01, skip: "b" });
  pane(k, h[0], h[1], y0, y1, z);
  if (kind === "win") { k.box("plaster", x - half - 0.12, x + half + 0.12, y0 - 0.12, y0, -0.02, 0.12, col, { b: 0.03, skip: "b" }); for (let i = 1; i < 6; i++) k.tube("iron", [[h[0] + (i * 2 * half) / 6, y0, 0.0], [h[0] + (i * 2 * half) / 6, y1, 0.0]], 0.013, 4, C.black); }
};
const block = (k: Kit, plan: V2[], h: number, col: Rgb, fine: boolean, look: (i: number, L: number) => string, roof = true) => {
  plan.forEach((p, i) => place(k, p, plan[(i + 1) % plan.length], (L) => {
    k.outside = true;
    const row = look(i, L), n = row.length, holes = [...row].map((c, j): Hole => { const x = (L * (j + 0.5)) / n, w = c === "d" ? 0.85 : 0.6; return c === "d" ? [x - w, x + w, 0, 2.55] : [x - w, x + w, 1.05, 2.4]; });
    clad(k, 0, L, 0, h, col, { mat: "plaster", step: 3, holes, block: false });
    [...row].forEach((c, j) => bay(k, (holes[j][0] + holes[j][1]) / 2, (holes[j][1] - holes[j][0]) / 2, holes[j][2], holes[j][3], c === "d" ? "door" : "win", col, C.teal, fine));
    k.box("plaster", -0.12, L + 0.12, h, h + 0.16, -0.36, 0.1, col, { b: fine ? 0.05 : 0 });
    if (!roof || L < 1) return;
    shade(k, -0.4, L + 0.4, h - 1.3, h - 0.45, -0.05, 0.62, 0.62);
    tiles(k, [-0.1, h - 0.42, 0.85], [L + 0.1, h - 0.42, 0.85], [L + 0.1, h + 0.12, -0.02], [-0.1, h + 0.12, -0.02], fine); k.quad("floor", [-0.1, h + 0.08, -0.02], [L + 0.1, h + 0.08, -0.02], [L + 0.1, h - 0.45, 0.83], [-0.1, h - 0.45, 0.83], dim(C.deck, 0.6));
    if (fine) for (let j = 0, m = Math.max(1, Math.round(L / 0.95)); j <= m; j++) log(k, [(j * L) / m, h - 0.62, -0.05], [(j * L) / m, h - 0.62, 0.72], 0.085, C.old, { seg: 7, ends: "b" });
  }));
  lid(k, plan, h - 0.05, rgb("#a98f70")); solid(k, [...plan, plan[0]]);
};
const near = (p: V2, x: number, z: number) => Math.hypot(p[0] - x, p[1] - z) < 0.1;

export const adobe = (k: Kit, fine: boolean) => {
  block(k, HALL, 5.4, C.adobe, fine, (i, L) => near(HALL[i], -91.63, -214.03) || near(HALL[i], -97.96, -202.88) && L > 9 ? "wdddw" : near(HALL[i], -82.7, -203.53) || near(HALL[i], -78.63, -211.33) && L > 6 ? "wdw" : L > 5 ? "wdw" : L > 2.6 ? "w" : "");
  block(k, KITCHEN, 4.6, rgb("#cfa67c"), fine, (_, L) => (L > 4.2 ? "ww" : ""));
  block(k, LODGE, 9.3, rgb("#d2ab82"), fine, (i, L) => (L > 5 && L < 10 && LODGE[i][1] > -226 && LODGE[i][0] > -78.5 ? "wdw" : ""));
  const at = HALL.findIndex((p) => near(p, -97.96, -202.88)), a = HALL[at], b = HALL[(at + 1) % HALL.length], e = near(b, -93.11, -199.8) ? b : HALL[(at + HALL.length - 1) % HALL.length];
  place(k, a, e, (L) => {
    k.outside = true;
    const c = L / 2, arch = (x: number, y: number, r: number, rise: number, n: number): V2[] => [[x - r, y], [x + r, y], ...arc(x, y + rise, r, 0, Math.PI, n)];
    k.extrude("plaster", [[0.3, 5.4], [L - 0.3, 5.4], [L - 0.3, 6.1], [L - 0.9, 6.4], [c + 1.15, 6.5], ...arc(c, 7.5, 1.15, 0, Math.PI, fine ? 12 : 6), [c - 1.15, 6.5], [0.9, 6.4], [0.3, 6.1]], [arch(c, 6.55, 0.5, 0.75, fine ? 10 : 5)], -0.45, 0.02, C.adobe, { back: true, b: 0.03 });
    k.lathe("iron", c, 6.75, -0.2, [[0.31, 0], [0.29, 0.05], [0.2, 0.22], [0.16, 0.42], [0.06, 0.5], [0, 0.5]], fine ? 14 : 6, rgb("#8a6a3a")); log(k, [c - 0.6, 7.34, -0.2], [c + 0.6, 7.34, -0.2], 0.07, C.old, { seg: 6 });
    k.box("floor", c - 1.75, c + 1.75, 3.15, 4.0, 0.03, 0.1, rgb("#3d2a1e"), { b: 0.02 }); word(k, "EL PATIO", "fell", 0.34, c, 3.7, 0.1, 0.02, rgb("#efcf85"), { max: 3.1, keep: fine ? 0.02 : 0.08 }); word(k, "DE LOS NARANJOS", "goudy", 0.17, c, 3.34, 0.1, 0.015, rgb("#f0e2c0"), { max: 3.0, keep: 0.05 });
    if (fine) for (const s of [-1, 1]) lantern(k, c + s * 2.05, 2.6, 0.3, 0.2);
  });
  for (let i = 1; i < LOW.length; i++) place(k, LOW[i - 1], LOW[i], (L) => {
    k.outside = true;
    const s = L > 3.5 ? 1 : 0.8, d = 3.2 * s, h = 3.4, n = Math.max(1, Math.round(L / 2.6));
    clad(k, 0, L, 0, h, C.adobe, { mat: "plaster", step: 3, block: false }); k.quad("plaster", [L, 0, -0.3], [0, 0, -0.3], [0, h, -0.3], [L, h, -0.3], C.adobe); k.box("plaster", -0.05, L + 0.05, h, h + 0.12, -0.35, 0.05, C.adobe, { b: 0.03 });
    shade(k, 0, L, -0.1, 2.9, -0.05, d - 0.2, 0.6);
    tiles(k, [0, 2.75, d + 0.35], [L, 2.75, d + 0.35], [L, h + 0.05, 0], [0, h + 0.05, 0], fine); k.quad("floor", [0, h, 0], [L, h, 0], [L, 2.7, d + 0.33], [0, 2.7, d + 0.33], dim(C.deck, 0.7));
    log(k, [-0.1, 2.68, d], [L + 0.1, 2.68, d], 0.12, C.old, { seg: 8 });
    for (let j = 0; j <= n; j++) { const x = 0.15 + ((L - 0.3) * j) / n; log(k, [x, 0, d], [x, 2.6, d], 0.115, C.log, { seg: 8, ends: "" }); const w = k.world(x, 0, d); k.solids.push({ a: [w[0] - 0.1, w[2]], b: [w[0] + 0.1, w[2]] }); if (fine && j < n) lantern(k, x + (L - 0.3) / n / 2, 2.0, d * 0.6, 0.5); }
    if (fine) for (let j = 0, m = Math.round(L / 0.8); j <= m; j++) log(k, [(j * L) / m, 2.66, d + 0.28], [(j * L) / m, h - 0.1, 0], 0.055, C.old, { seg: 6, ends: "a" });
  });
  for (const [p, q, h] of [[LOW[LOW.length - 1], [-92.36, -227.05], 4.6], [[-78.63, -211.33], [-74.38, -211.23], 4.2], [[-76.84, -207.21], [-74.38, -211.23], 4.2]] as [V2, V2, number][]) { place(k, p, q, (L) => { k.outside = true; for (const s of [0, 1]) k.at(s ? L : 0, 0, s ? -0.3 : 0, s * Math.PI, () => clad(k, 0, L, 0, h, C.adobe, { mat: "plaster", step: 3, block: false })); k.box("plaster", -0.05, L + 0.05, h, h + 0.14, -0.36, 0.06, C.adobe, { b: 0.03 }); }); solid(k, [p, q]); }
  solid(k, LOW);
};
