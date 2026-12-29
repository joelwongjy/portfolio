import { arc, dim, Frame, rgb, type Town, type V2 } from "./kit";
import { word } from "./print";
import { balustrade, belt, bracket, chimney, cornice, fan, finial, flagpole, GOLD, pilaster, post, quoins, runs, TAR, wall, window, type Open } from "./trim";
import { building, cone, gable, mansard, oculus, paint, poly, dark, display, rect, shell, type Spec } from "./block";

const W = { tall: { w: 0.8, h: 1.55, head: "cap" as const }, arch: { w: 0.78, h: 1.65, top: "round" as const, head: "hood" as const }, stone: { w: 0.86, h: 1.55, top: "seg" as const, head: "stone" as const, case: 0, mat: "stone" as const, sill: "stone" as const, cols: 2, colsLow: 2 }, ped: { w: 0.8, h: 1.45, head: "pediment" as const }, plain: { w: 0.86, h: 1.45, head: "plain" as const, cols: 2, colsLow: 2 } };
const rich = { brackets: 0.7, dentils: 0.14, bulbs: 0.3, panels: true, h: 0.72, d: 0.48 };
const light = { brackets: 0.9, pair: true, h: 0.6, d: 0.42, bulbs: 0.3 };
const at = (t: Town, x0: number, z0: number, x1: number, z1: number, s: Spec) => building(Frame.between(t, [x0, z0], [x1, z1]), s);

const drum = (t: Town, x: number, z: number, r: number, v: number, p = paint("#cfc3a4", "#f4ecd9", "#7a3030", "#3c4a48", "#b09a76")) => {
  const f = new Frame(t, [x, 0, z], 1, 0), ring = poly(0, 0, r, 12);
  for (const [i, s] of runs(f, [...ring, ring[0]]).entries()) {
    const L = s.len, o: Open[] = i % 2 ? [] : [{ u: L / 2, v: 4.4, w: 0.62, h: 1.5, top: "round" }];
    wall(s, "paint", rect(0, L, 3.4, v), o, p.body);
    for (const k of o) window(s, k, { p, head: "hood", case: 0.06, streak: 0.3 });
    window(s, { u: L / 2, v: 0.8, w: L - 0.24, h: 2 }, { p, head: "none", case: 0.05, glass: display("flowers", i >> 1), streak: 0, sill: "none" });
    s.box("paint", 0, L, 0.1, 0.78, -0.1, 0.02, p.mid); s.box("paint", 0, L, 2.85, 3.5, -0.1, 0.02, p.mid); pilaster(s, 0, 0.16, 0.1, 3.4, p.trim, p.accent, 0.04);
  }
  const loop = [...ring, ring[0]];
  belt(f, loop, 3.45, 0.26, 0.14, p.trim); cornice(f, loop, v - 0.05, { ...rich, trim: p.trim, accent: p.accent, frieze: p.mid, panels: false });
  cone(f, 0, 0, r + 0.2, v + 0.66, 2.6, 12, rgb("#6d7f86"), rgb("#94624f"), 0.16, true);
};

export const north = (t: Town) => {
  t.chunk = "north";
  const far = { cheap: true };
  const P = {
    cafe: paint("#d9c3a0", "#f7f0e0", "#3f5e52", "#3f5e52", "#b89a70"), rose: paint("#c99a8c", "#f3e9d6", "#5c2a30", "#ece2cd", "#d9c7a4"), blue: paint("#8fa9b5", "#f3eee0", "#2f4659", "#e9e2d0", "#6f8c99"), red: paint("#a45443", "#ece1ca", "#2c3f37", "#e6dcc6", "#cdbb95"),
    cream: paint("#e6d7b0", "#faf4e4", "#8a4a34", "#5b3a2c", "#cbb27c"), sage: paint("#a9b99a", "#f3eedd", "#6a3a34", "#40594a", "#8a9d7c"), lilac: paint("#b9aebf", "#f4eee4", "#4a3c5c", "#4a3c5c", "#958aa0"), ochre: paint("#d3ab66", "#f5ecd6", "#4a3426", "#4a3426", "#b08648"), tan: paint("#b98468", "#efe4cb", "#27484c", "#27484c", "#d5c4a0"), grey: paint("#b6b3a6", "#f2ecdd", "#6c2a2c", "#6c2a2c", "#8f8d82"),
  };
  at(t, -9.6, -55.1, -6.9, -57.4, { p: P.cafe, m: "paint", floors: 2, n: 1, win: { ...W.arch, w: 1.1 }, crown: rich, roof: "flat", sign: undefined, stock: "tea", doors: [0], D: 5, solid: true });
  at(t, -7.05, -57.4, -7.05, -64.2, { p: P.cafe, m: "paint", floors: 2, n: 3, win: W.arch, crown: rich, roof: "balustrade", sign: "tea", awn: ["#3f5e52", "#f1e8d4"], D: 8 });
  at(t, -8.2, -64.3, -8.2, -69.6, { p: P.rose, m: "brick", floors: 2, n: 3, win: W.stone, crown: light, roof: "pediment", sign: "ices", awn: ["#b8584e", "#f5ead6"], quoin: true, D: 10, chimney: 0.8, ...far });
  at(t, -8.2, -69.6, -8.2, -74.6, { p: P.blue, m: "clap", floors: 3, n: 2, win: { ...W.plain, pair: true, w: 0.66 }, crown: light, roof: "gable", sign: "toys", D: 10, tone: rgb("#77757a"), ...far });
  at(t, -8.15, -74.6, -8.1, -82.7, { p: paint("#8f3a34", "#f4ead2", "#2e4668", "#f0e6cf", "#d8bd84"), m: "paint", floors: 2, n: 3, win: { ...W.arch, w: 1.1, h: 1.7 }, crown: { ...rich, bulbs: 0.2 }, roof: "pediment", sign: "music", D: 12, ...far });
  at(t, -8.1, -82.7, -8.1, -91.8, { p: P.cream, m: "clap", floors: 2, n: 4, win: W.tall, crown: rich, roof: "mansard", sign: "candy", awn: ["#a84a50", "#f6ecd8"], D: 12, tone: rgb("#7b8a86"), ...far });
  at(t, -8.1, -91.8, -8.1, -97.6, { p: P.sage, m: "paint", floors: 3, n: 3, win: W.tall, crown: rich, roof: "balustrade", sign: "coffee", awn: ["#6a3a34", "#f3e8d0"], D: 12, ...far });
  at(t, -8.1, -97.6, -10.7, -100.2, { p: P.sage, m: "paint", floors: 3, n: 1, win: { ...W.arch, w: 1 }, crown: rich, roof: "flat", stock: "coffee", doors: [0], D: 6, ...far });
  drum(t, 9.2, -51.3, 2.1, 6.9);
  at(t, 8.1, -57.3, 8, -53, { p: P.cream, m: "paint", floors: 2, n: 2, win: W.arch, crown: rich, roof: "balustrade", sign: "flowers", D: 9 });
  at(t, 8.2, -62.2, 8.15, -57.3, { p: P.lilac, m: "clap", floors: 2, n: 2, win: { ...W.plain, pair: true, w: 0.64 }, bay: undefined, crown: light, roof: "gable", sign: "photo", awn: ["#4a3c5c", "#ece3d2"], D: 9, tone: rgb("#7d7a80"), ...far });
  at(t, 8.2, -66.2, 8.2, -62.2, { p: P.red, m: "brick", floors: 3, n: 2, win: W.stone, crown: light, roof: "step", sign: "tailor", quoin: true, D: 9, chimney: 0.2, ...far });
  at(t, 7.4, -74.2, 7.35, -66.3, { p: P.ochre, m: "paint", floors: 2, n: 3, win: W.ped, bay: 1, crown: rich, roof: "mansard", sign: "glass", awn: ["#3a5a60", "#f2e8d2"], D: 10, tone: rgb("#6c7a80"), ...far });
  at(t, 7.35, -79.6, 7.35, -74.2, { p: P.grey, m: "clap", floors: 2, n: 2, win: W.tall, crown: light, roof: "pediment", sign: "hats", awn: ["#7a3034", "#efe5d0"], D: 10, ...far });
  at(t, 8.5, -84.3, 8.4, -79.6, { p: P.tan, m: "brick", floors: 3, n: 2, win: W.stone, crown: rich, roof: "flat", sign: "chemist", quoin: true, D: 9, ...far });
  at(t, 7.7, -90, 7.7, -84.3, { p: P.blue, m: "clap", floors: 2, n: 3, win: W.ped, crown: rich, roof: "balustrade", sign: "bakery", awn: ["#2f4659", "#f0e8d6"], D: 10, ...far });
  at(t, 8.6, -96, 8.5, -90, { p: P.rose, m: "brick", floors: 2, n: 3, win: W.stone, crown: rich, roof: "mansard", sign: "clocks", quoin: true, D: 9, tone: rgb("#75706e"), ...far });
  at(t, 10.3, -100.7, 7.2, -97.3, { p: P.cream, m: "paint", floors: 3, n: 2, win: W.arch, crown: rich, roof: "balustrade", stock: "clocks", doors: [0], D: 6, ...far });
  for (const [x, z, face, r] of [[-8.0, -67, 1, 0.45], [-8.0, -79, 1, 0.6], [-8, -85, 1, 0.45], [-8, -89.6, 1, 0.45], [8, -60, -1, 0.4], [7.2, -68, -1, 0.45], [7.2, -72.4, -1, 0.45], [8.3, -82, -1, 0.4], [8.3, -93, -1, 0.45]]) fan(new Frame(t, [x, 0, z], 0, -face), 0, 7, 0.4, r);

  at(t, -16.9, -54.4, -9.7, -55.2, { p: P.cafe, m: "paint", floors: 2, n: 3, win: W.tall, crown: rich, roof: "balustrade", sign: "books", D: 5, sides: "l" });
  at(t, -29.2, -51.4, -16.9, -54.4, { p: P.red, m: "brick", floors: 2, n: 5, win: W.stone, crown: light, roof: "flat", sign: "chemist", quoin: true, D: 5, chimney: 0.3 });
  at(t, -18.6, -43.6, -28.8, -41.9, { p: P.ochre, m: "clap", floors: 2, n: 4, win: W.plain, crown: light, roof: "gable", sign: "toys", D: 5, cheap: true });
  at(t, -29, -41.4, -29.2, -51.8, { p: P.grey, m: "paint", floors: 3, n: 4, win: W.ped, crown: rich, roof: "mansard", sign: "bank", D: 6, cheap: true, tone: rgb("#707a7c") });
  at(t, 11.1, -50.5, 23, -52.7, { p: P.cream, m: "paint", floors: 2, n: 5, win: W.tall, crown: rich, roof: "balustrade", sign: "flowers", awn: ["#7b8f6c", "#f4ecd8"], D: 5 });
  at(t, 23, -52.7, 36, -51.6, { p: P.tan, m: "brick", floors: 2, n: 5, win: W.stone, crown: light, roof: "step", sign: "hats", quoin: true, D: 5 });
  at(t, 27, -45.3, 16.4, -42.9, { p: P.sage, m: "clap", floors: 2, n: 4, win: W.tall, crown: light, roof: "pediment", sign: "photo", awn: ["#6a3a34", "#efe6d2"], D: 5 });
  at(t, 36, -43.5, 27, -45.3, { p: P.rose, m: "brick", floors: 3, n: 3, win: W.stone, crown: light, roof: "flat", sign: "tailor", D: 5 });
  at(t, 36, -51.8, 35.6, -43.4, { p: P.blue, m: "clap", floors: 2, n: 3, win: W.ped, crown: rich, roof: "gable", sign: "bakery", D: 6, cheap: true });
};

// the fronts that turn the corner on to the plaza, and the bakery along its west side
export const plaza = (t: Town) => {
  t.chunk = "plaza";
  const red = paint("#9c4a3a", "#f4ead6", "#7c1f26", "#efe5cf", "#d9c5a0"), milk = paint("#ece2cc", "#fbf7ec", "#8c2129", "#8c2129", "#d8c39c"), sea = paint("#9fb3a8", "#f5efe0", "#6c2f2c", "#33564b", "#86988c"), honey = paint("#dcbb84", "#f8f1df", "#2f4f55", "#2f4f55", "#bc9863"), rose = paint("#c4968a", "#f5ecdb", "#5a2a33", "#f0e6d2", "#dcc9a8");
  const jolly = paint("#f1ebdd", "#fdfaf2", "#5f8397", "#5f8397", "#c9d6d8"), blue = rgb("#5c7384");
  at(t, -10.7, -100.2, -17.4, -100.0, { p: milk, m: "paint", floors: 3, n: 3, win: W.arch, crown: rich, roof: "balustrade", sign: "soda", stock: "ices", awn: ["#a3202a", "#fbf3e2"], doors: [0, 2], D: 4 });
  at(t, -17.4, -100.0, -23.4, -99.7, { p: red, m: "brick", floors: 2, n: 3, win: W.stone, crown: light, roof: "mansard", sign: "terrace", stock: "coffee", awn: ["#a3202a", "#fbf3e2"], quoin: true, D: 4, tone: rgb("#707b80") });
  at(t, -23.4, -99.7, -28.9, -99.4, { p: honey, m: "clap", floors: 2, n: 2, win: { ...W.plain, pair: true, w: 0.66 }, crown: light, roof: "gable", sign: "candy", stock: "candy", awn: ["#2f4f55", "#f4ead4"], D: 4 });
  at(t, 17.2, -99.9, 10.3, -100.7, { p: rose, m: "brick", floors: 3, n: 3, win: W.stone, crown: rich, roof: "mansard", sign: "bakery", stock: "bakery", awn: ["#5a2a33", "#f5ead6"], quoin: true, D: 4, tone: rgb("#6d7579") });
  at(t, 23.4, -99.3, 17.2, -99.9, { p: sea, m: "clap", floors: 2, n: 3, win: W.ped, bay: 1, crown: rich, roof: "balustrade", sign: "market", stock: "flowers", awn: ["#33564b", "#f1e8d4"], D: 4 });
  at(t, 29.2, -98.7, 23.4, -99.3, { p: honey, m: "brick", floors: 2, n: 3, win: W.arch, crown: light, roof: "pediment", sign: "clocks", stock: "clocks", D: 4, chimney: 0.7 });
  at(t, 29.2, -90.6, 29.2, -98.7, { p: honey, m: "brick", floors: 2, n: 3, win: W.arch, crown: light, roof: "flat", stock: "glass", D: 4 });

  at(t, -29.0, -99.6, -29.0, -107.4, { p: jolly, m: "clap", floors: 2, n: 3, win: W.tall, crown: rich, roof: "gable", sign: "jolly", stock: "bakery", awn: ["#5f8397", "#fbf6ea"], doors: [1], D: 4, tone: blue, chimney: 0.2 });
  at(t, -29.0, -107.4, -29.0, -115.6, { p: jolly, m: "clap", floors: 2, n: 3, win: W.tall, bay: 1, crown: rich, roof: "mansard", stock: "bakery", awn: ["#5f8397", "#fbf6ea"], doors: [0, 2], D: 4, tone: blue });
  drum(t, -28.2, -118.1, 2.5, 7.0, jolly);
  at(t, -30.2, -120.6, -38.7, -129.1, { p: jolly, m: "clap", floors: 2, n: 4, win: W.tall, crown: rich, roof: "mansard", sign: "jolly", stock: "coffee", awn: ["#5f8397", "#fbf6ea"], doors: [1, 3], D: 4, tone: blue, chimney: 0.5 });
  at(t, -38.7, -129.1, -41.6, -134.6, { p: jolly, m: "paint", floors: 2, n: 2, win: W.arch, crown: rich, roof: "gable", stock: "tea", doors: [0], D: 4, tone: blue });
};

const mass = (t: Town, x0: number, x1: number, z0: number, z1: number, h: number, c = rgb("#a99a86")) => { const f = new Frame(t, [x0, 0, z1], 1, 0); f.box("paint", 0, x1 - x0, 0, h, z0 - z1, 0, c, "td"); f.face("paint", [[0, h, 0], [x1 - x0, h, 0], [x1 - x0, h, z0 - z1], [0, h, z0 - z1]], TAR, { n: [0, 1, 0] }); f.box("paint", 0, x1 - x0, h, h + 0.35, -0.3, 0, c, ""); };
const vents = (t: Town, x: number, z: number, h: number) => { const f = new Frame(t, [x, h, z], 1, 0); f.box("paint", -0.8, 0.8, 0, 1, -1.1, 0.4, rgb("#9a9a92"), "d"); f.lathe("iron", 1.7, 0, [[0.18, 0], [0.18, 0.7], [0.3, 0.75], [0.05, 1]], 9, rgb("#777b78")); };

export const square = (t: Town) => {
  t.chunk = "square";
  mass(t, -28, -17.4, -36, 1.2, 6.6); mass(t, 17, 30, -35, -6.2, 6.6); mass(t, -28, -18, -96, -56, 6.2); mass(t, 17, 29, -94, -58, 6.2);
  for (const [x, z] of [[-22, -8], [-21, -20], [-24, -30], [22, -9], [23, -22], [21, -30]]) vents(t, x, z, 6.6);
  const brick = paint("#a4513c", "#f0e6d0", "#28473f", "#ece2cb", "#d6c49d"), stone = rgb("#d6c49d");
  at(t, 13.73, 2.74, 21.4, 3.2, { p: paint("#a55b47", "#efe6d2", "#2f4a44", "#ebe1ca", "#d6c49f"), m: "brick", floors: 2, n: 3, win: W.stone, crown: rich, roof: "pediment", sign: "coffee", awn: ["#2f4a44", "#efe6d0"], quoin: true, D: 9, chimney: 0.8 });
  at(t, 21.4, 4.6, 30, 3.9, { p: paint("#dfc79a", "#f8f1e0", "#6c3a30", "#6c3a30", "#bfa06a"), m: "clap", floors: 2, n: 3, win: W.ped, bay: 1, crown: light, roof: "gable", sign: "books", D: 10.4, tone: rgb("#777a78") });
  at(t, -39.8, 2, -24.7, 3.4, { p: paint("#a9b8ae", "#f5efe0", "#74383a", "#74383a", "#889c90"), m: "clap", floors: 2, n: 5, win: W.tall, crown: rich, roof: "pediment", sign: "hats", awn: ["#8e2a26", "#f1e7d2"], D: 8 });

  const f = Frame.between(t, [25, 53], [-25, 53]), m = 25, white = brick.trim, tone = rgb("#6d6f70"), red = rgb("#8a4a3e");
  const ST = 4.5, lowW: Open[] = [];
  for (const s of [0, 1]) for (let i = 0; i < 5; i++) lowW.push({ u: s ? 50 - 2.2 - i * 3 : 2.2 + i * 3, v: 1.0, w: 1.2, h: 2.45, top: "round" });
  for (const s of [0, 1]) wall(f, "brick", rect(s ? 33.6 : 0, s ? 50 : 16.4, 0, ST), lowW.filter((o) => (o.u > 25) === Boolean(s)), brick.body);
  for (const o of lowW) window(f, o, { p: brick, head: "stone", case: 0, casing: stone, mat: "stone", sill: "stone", deep: 0.18, cols: 2, colsLow: 2 });
  for (const [a, b] of [[0, 16.4], [33.6, 50]]) {
    f.box("stone", a, b, 0, 0.7, -0.1, 0.09, stone); cornice(f, a ? [[a, 0], [b, 0], [b, -5]] : [[a, -5], [a, 0], [b, 0]], ST, { h: 0.55, d: 0.75, trim: white, accent: brick.accent, brackets: 1, dentils: 0.18 });
    mansard(f, a - 0.4, b + 0.4, ST + 0.5, ST + 2.7, { inset: 3.4, left: a ? 0 : 0.6, right: a ? 0.6 : 0, tone, band: red, flare: 1, cheap: true, crest: 0.4 });
    f.face("brick", a ? [[b, 0, 0], [b, 0, -6], [b, ST, -6], [b, ST, 0]] : [[a, 0, -6], [a, 0, 0], [a, ST, 0], [a, ST, -6]], brick.body);
    f.face("roof", [[a, ST + 2.7, -3.4], [b, ST + 2.7, -3.4], [b, ST + 0.5, -7], [a, ST + 0.5, -7]], tone);
    for (const q of a ? [38, 44] : [6, 12]) oculus(f, q, ST + 1.0, -0.7, 1.35, brick);
  }
  const cw = 17.2, c = f.at(m - cw / 2, 0, 1.1, 0, cw), CT = 7.6, co: Open[] = [], big: Open[] = [];
  for (const u of [2.6, 5.6, 8.6, 11.6, 14.6]) { if (u !== 8.6) co.push({ u, v: 4.9, w: 1.1, h: 1.9, top: "round" }); if (u > 3 && u < 14) big.push({ u, v: 0.13, w: 2.1, h: 3.7, top: "round" }); else co.push({ u, v: 1, w: 1.2, h: 2.5, top: "round" }); }
  wall(c, "brick", rect(0, cw, 0, CT), [...co, ...big], brick.body);
  for (const o of co) window(c, o, { p: brick, head: "stone", case: 0, casing: stone, mat: "stone", sill: "stone", deep: 0.2, cols: 2, colsLow: 2, glass: o.v > 4 ? undefined : "lamp" });
  for (const o of big) { window(c, { ...o, v: 0.14 }, { p: brick, head: "stone", case: 0, casing: stone, mat: "stone", sill: "none", deep: 0.5, cols: 4, colsLow: 4, glass: "lamp", streak: 0 }); }
  c.box("stone", 0, cw, 0, 0.6, -0.1, 0.04, stone); belt(c, [[0, 0], [cw, 0]], 4.3, 0.3, 0.14, stone, 0.5, "stone"); quoins(c, 0, 1, 0.6, CT, stone); quoins(c, cw, -1, 0.6, CT, stone);
  for (const u of [0, cw]) c.face("brick", u ? [[u, 0, 0], [u, 0, -8], [u, CT, -8], [u, CT, 0]] : [[u, 0, -8], [u, 0, 0], [u, CT, 0], [u, CT, -8]], brick.body);
  cornice(c, [[0, -8], [0, 0], [cw, 0], [cw, -8]], CT, { h: 0.85, d: 0.8, trim: white, accent: brick.accent, brackets: 1.05, pair: true, dentils: 0.2, panels: true, bulbs: 0.45 });
  mansard(c, -0.3, cw + 0.3, CT + 0.8, CT + 3.6, { inset: 1.9, left: 1, right: 1, tone, band: red, cheap: false, crest: 0.5 });
  c.face("paint", [[1.6, CT + 3.6, -1.9], [cw - 1.6, CT + 3.6, -1.9], [cw - 1.6, CT + 3.6, -8], [1.6, CT + 3.6, -8]], TAR);
  for (const s of [0, 1]) c.face("roof", s ? [[cw + 0.3, CT + 0.8, 0], [cw + 0.3, CT + 0.8, -8], [cw - 1.6, CT + 3.6, -8], [cw - 1.6, CT + 3.6, -1.9]] : [[-0.3, CT + 0.8, -8], [-0.3, CT + 0.8, 0], [1.6, CT + 3.6, -1.9], [1.6, CT + 3.6, -8]], tone);
  for (const u of [2.6, 14.6]) oculus(c, u, CT + 1.2, -0.4, 1.7, brick);
  const tw = c.at(cw / 2 - 2.1, 0, 0.7, 0, 4.2), TT = 12.4;
  const top: Open = { u: 2.1, v: 4.9, w: 1.7, h: 2.2, top: "round" };
  wall(tw, "brick", rect(0, 4.2, 4.2, TT), [top], brick.body); window(tw, top, { p: brick, head: "stone", case: 0, casing: stone, mat: "stone", sill: "stone", deep: 0.2, cols: 3, colsLow: 3, glass: "parted" });
  for (const u of [0, 4.2]) tw.face("brick", u ? [[u, 4.2, 0], [u, 4.2, -4.2], [u, TT, -4.2], [u, TT, 0]] : [[u, 4.2, -4.2], [u, 4.2, 0], [u, TT, 0], [u, TT, -4.2]], brick.body);
  tw.box("paint", -0.1, 4.3, 4.0, 4.2, -0.8, 0.15, white, ""); quoins(tw, 0, 1, 4.3, TT, stone); quoins(tw, 4.2, -1, 4.3, TT, stone);
  for (const u of [0.5, 3.7]) bracket(tw, u, 4.0, 0.7, 0.6, 0.22, white, brick.accent, -0.6);
  tw.sweep("stone", [[0, 0], [4.2, 0]], [[0, 8.4], [0.12, 8.45], [0.14, 8.6], [0, 8.68]], stone);
  tw.ring("paint", arc(2.1, 10.5, 1.32, 0, Math.PI * 2, 36).slice(0, -1), arc(2.1, 10.5, 1.02, 0, Math.PI * 2, 36).slice(0, -1), 0.16, 0, 0.02, white); word(tw, "clock", 2.1, 10.5, 0.03, 2.08, 2.08);
  const box: V2[] = [[0, -4.2], [0, 0], [4.2, 0], [4.2, -4.2]];
  cornice(tw, [box[0], box[1], box[2], box[3]], TT, { h: 0.7, d: 0.6, trim: white, accent: brick.accent, brackets: 0.6, dentils: 0.16, bulbs: 0.4 });
  const tc = tw.at(2.1, 0, -2.1); for (const r of runs(tc, [...poly(0, 0, 3.15, 4), poly(0, 0, 3.15, 4)[0]])) mansard(r, 0, r.len, TT + 0.7, TT + 3.6, { inset: 1.6, left: 1, right: 1, tone, band: red, crest: 0.45, flare: 0.62 });
  flagpole(tc, 0, TT + 3.6, 0, 4, "stripes", 1.5);
  word(c, "station", 8.6, 4.62, 0.17, 3.4, 0.48);
  for (const [u, g] of [[3.2, c], [14, c]] as const) chimney(g, u, CT + 3.2, -4, 2, dim(brick.body, 0.9), 0.9);
  f.sweep("paint", [[0, 2.2], [16.4, 2.2]], [[-2.2, 3.7], [0, 3.3], [0.02, 3.42], [-2.2, 3.85]], white); f.sweep("paint", [[33.6, 2.2], [50, 2.2]], [[-2.2, 3.7], [0, 3.3], [0.02, 3.42], [-2.2, 3.85]], white);
  for (let i = 0; i < 6; i++) for (const s of [0, 1]) { const u = s ? 50 - 0.7 - i * 3 : 0.7 + i * 3; f.lathe("paint", u, 2, [[0.13, 0.13], [0.13, 0.7], [0.08, 0.75], [0.07, 2.9], [0.13, 3.05], [0.13, 3.34]], 9, white); for (const k of [-1, 1]) f.slab("paint", (k < 0 ? [[u - 0.7, 3.32], [u - 0.62, 3.2], [u - 0.2, 3.0], [u, 2.7], [u, 3.32]] : [[u, 3.32], [u, 2.7], [u + 0.2, 3.0], [u + 0.62, 3.2], [u + 0.7, 3.32]]) as V2[], 1.97, 2.03, brick.accent); }
  dark(f, 16.4, 0, ST); dark(f.at(33.6, 0, 0), 16.4, 0, ST); dark(c, cw, 0, CT);
  t.solids.push({ a: [25, 50.9], b: [-25, 50.9] });

  const hall = paint("#a86a55", "#f2e9d4", "#5b2b26", "#efe6d0", "#d8c8a4"), h = Frame.between(t, [-36.6, 41.4], [-36.6, 26.4]), HW = h.len, hs = rgb("#d8c8a4");
  const ho: Open[] = []; for (const u of [1.5, 3.9, 11.1, 13.5]) { ho.push({ u, v: 0.95, w: 1.05, h: 2.2 }); ho.push({ u, v: 4.7, w: 0.95, h: 1.8, top: "round" }); } ho.push({ u: 7.5, v: 4.7, w: 1.7, h: 2.1, top: "round" });
  wall(h, "brick", rect(0, HW, 0, 7.4), ho, hall.body); for (const o of ho) window(h, o, { p: hall, head: o.top ? "hood" : "pediment", case: 0.11, sill: "stone", casing: hs, cols: 2, colsLow: 2, deep: 0.15 });
  h.box("stone", 0, HW, 0, 0.7, -0.1, 0.08, hs); quoins(h, 0, 1, 0.7, 7.4, hs); quoins(h, HW, -1, 0.7, 7.4, hs); belt(h, [[0, 0], [HW, 0]], 3.75, 0.3, 0.13, hs, 0.5, "stone");
  cornice(h, [[0, -9], [0, 0], [HW, 0], [HW, -9]], 7.4, { h: 0.8, d: 0.65, trim: hall.trim, accent: hall.accent, brackets: 0.85, dentils: 0.17, bulbs: 0.45 });
  mansard(h, 0, HW, 8.2, 10.4, { inset: 1.2, left: 1, right: 1, tone: rgb("#69777c"), band: rgb("#8c5a50"), crest: 0.45 }); for (const u of [2.7, 12.3]) oculus(h, u, 8.45, -0.2, 1.4, hall);
  for (const u of [0, HW]) h.face("brick", u ? [[u, 0, 0], [u, 0, -9], [u, 8.2, -9], [u, 8.2, 0]] : [[u, 0, -9], [u, 0, 0], [u, 8.2, 0], [u, 8.2, -9]], hall.body);
  h.face("paint", [[1.2, 10.4, -1.2], [HW - 1.2, 10.4, -1.2], [HW - 1.2, 10.4, -9], [1.2, 10.4, -9]], TAR);
  h.box("paint", 5.1, 9.9, 0, 0.42, 0, 2.6, rgb("#b5aa96")); h.box("paint", 4.8, 10.2, 0, 0.22, 0, 3.1, rgb("#b5aa96"));
  for (const u of [5.4, 6.8, 8.2, 9.6]) { h.lathe("paint", u, 2.2, [[0.2, 0.42], [0.2, 0.55], [0.155, 0.62], [0.135, 3.15], [0.2, 3.25], [0.21, 3.4]], 12, hall.trim); }
  h.box("paint", 5.1, 9.9, 3.4, 3.85, 0, 2.5, hall.trim, ""); word(h, "hall", 7.5, 3.62, 2.52, 2.6, 0.36); balustrade(h, [[5.2, 0], [5.2, 2.4], [9.8, 2.4], [9.8, 0]], 3.85, 0.75, hall.trim, 0.19, true, 6);
  h.box("paint", 6.7, 8.3, 0.42, 3.0, 0, 0.06, hall.accent); h.ring("paint", rect(6.55, 8.45, 0.42, 3.15), rect(6.7, 8.3, 0.42, 3.0), 0.12, 0, 0.06, hall.trim); for (const x of [6.8, 7.55]) for (const y of [0.6, 1.75]) h.ring("paint", rect(x, x + 0.65, y, y + 1.05), rect(x + 0.06, x + 0.59, y + 0.06, y + 0.99), 0.09, 0.06, 0.06, dim(hall.accent, 1.3));
  const dome = h.at(7.5, 0, -2.6), DR = poly(0, 0, 1.9, 8), DL = [...DR, DR[0]];
  for (const [i, r] of runs(dome, DL).entries()) { const o: Open = { u: r.len / 2, v: 10.7, w: 0.7, h: 1.5, top: "round" }; wall(r, "paint", rect(0, r.len, 8.6, 12.7), [o], hall.trim); window(r, o, { p: hall, head: "none", case: 0.07, glass: i % 2 ? "lace" : "dark" }); }
  cornice(dome, DL, 12.6, { h: 0.55, d: 0.42, trim: hall.trim, accent: hall.accent, brackets: 0.72, dentils: 0.15 });
  dome.lathe("roof", 0, 0, [[2.05, 0], [2.0, 0.35], [1.85, 0.9], [1.5, 1.5], [1.0, 1.95], [0.5, 2.15], [0.42, 2.2]], 24, rgb("#7f9a8e"), 13.1); dome.lathe("paint", 0, 0, [[0.42, 0], [0.42, 0.75], [0.55, 0.8], [0.3, 1.1], [0.06, 1.35]], 12, hall.trim, 15.3); flagpole(dome, 0, 16.6, 0, 2.2, "pennant", 1.1);
  dark(h, HW, 0, 8.2);
  t.solids.push({ a: [-36.6, 41.4], b: [-36.6, 26.4] }, { a: [-33.9, 36.3], b: [-33.9, 31.5] });

  const fr = Frame.between(t, [-37, 15.6], [-37, 7.2]), FW = fr.len, fp = paint("#9c4a3a", "#efe5cd", "#7a221e", "#efe5cd", "#cdb98f"), door: Open = { u: FW / 2, v: 0.13, w: 3.1, h: 3.25, top: "seg" };
  const fo: Open[] = [{ u: 1.25, v: 1, w: 0.9, h: 1.9, top: "seg" }, { u: FW - 1.25, v: 1, w: 0.9, h: 1.9, top: "seg" }, ...[1.25, 3.3, FW - 3.3, FW - 1.25].map((u) => ({ u, v: 4.8, w: 0.86, h: 1.7, top: "seg" as const }))];
  wall(fr, "brick", rect(0, FW, 0, 7.1), [...fo, door], fp.body); for (const o of fo) window(fr, o, { p: fp, head: "stone", case: 0, casing: rgb("#cdb98f"), mat: "stone", sill: "stone", deep: 0.17, cols: 2, colsLow: 2 });
  fr.ring("stone", [[door.u - 1.8, 0], [door.u + 1.8, 0], [door.u + 1.8, 3.65], [door.u - 1.8, 3.65]], [[door.u - 1.55, 0], [door.u + 1.55, 0], [door.u + 1.55, 3.3], [door.u - 1.55, 3.3]], 0.09, 0, -0.25, rgb("#cdb98f"));
  fr.box("paint", door.u - 1.55, door.u + 1.55, 0.1, 3.4, -0.4, -0.25, fp.accent); for (let i = 0; i < 4; i++) { const x = door.u - 1.5 + i * 0.76; fr.ring("paint", rect(x + 0.04, x + 0.7, 0.3, 2.0), rect(x + 0.12, x + 0.62, 0.38, 1.92), -0.2, -0.25, -0.25, dim(fp.accent, 1.35)); window(fr.at(0, 0, -0.14), { u: x + 0.37, v: 2.15, w: 0.56, h: 0.85 }, { p: fp, head: "none", case: 0.03, sill: "none", streak: 0, glass: "dark", cols: 2, colsLow: 2 }); }
  belt(fr, [[0, 0], [FW, 0]], 4.05, 0.28, 0.12, rgb("#cdb98f"), 0.5, "stone"); word(fr, "fire", FW / 2, 3.86, 0.1, 3.2, 0.36); quoins(fr, 0, 1, 0.3, 7.1, rgb("#cdb98f")); quoins(fr, FW, -1, 0.3, 7.1, rgb("#cdb98f"));
  cornice(fr, [[0, -9], [0, 0], [FW, 0], [FW, -9]], 7.1, { h: 0.75, d: 0.55, trim: fp.trim, accent: fp.accent, brackets: 0.7, dentils: 0.15, bulbs: 0.4 });
  shell(fr, FW, 9, 7.6, 7.85, "brick", fp.body, { base: 0 });
  const bt = fr.at(FW / 2, 0, -1.8); bt.box("paint", -1.1, 1.1, 7.6, 9.1, -1.1, 1.1, fp.trim, "d"); for (const x of [-0.95, 0.95]) for (const z of [-0.95, 0.95]) bt.box("paint", x - 0.12, x + 0.12, 9.1, 10.9, z - 0.12, z + 0.12, fp.trim, ""); bt.lathe("gold", 0, 0, [[0.55, 0], [0.5, 0.1], [0.35, 0.35], [0.28, 0.6], [0.1, 0.75], [0, 0.78]], 14, rgb("#b98a3e"), 9.75); const sq = [...poly(0, 0, 1.55, 4), poly(0, 0, 1.55, 4)[0]]; cornice(bt, sq, 10.8, { h: 0.4, d: 0.3, trim: fp.trim, accent: fp.accent, dentils: 0.14, soot: 0 }); cone(bt, 0, 0, 1.75, 11.2, 1.7, 4, rgb("#6d6f70"), red, 0.2, true); finial(bt, 0, 12.75, 0, 1.2, GOLD, "gold");
  t.solids.push({ a: [-37, 15.6], b: [-37, 7.2] });
  at(t, -39.5, 26.4, -39.5, 15.6, { p: paint("#cfc2a0", "#f6efde", "#4c5a48", "#4c5a48", "#a99a72"), m: "clap", floors: 2, n: 4, win: W.tall, crown: light, roof: "pediment", sign: "bank", D: 8, cheap: true });
  at(t, -39.5, 58, -38.8, 41.4, { p: paint("#b56a55", "#eee4cc", "#2d4540", "#e8dec6", "#cfbd96"), m: "brick", floors: 2, n: 6, win: W.stone, crown: light, roof: "flat", sign: "tailor", D: 8, quoin: true, cheap: true });

  const o = Frame.between(t, [34.7, 21.6], [34.7, 36.2]), OW = o.len, op = paint("#e6d8b8", "#fbf4e3", "#7b2f35", "#59332c", "#cfb27e"), oh: Open[] = [];
  for (const u of [1.5, OW - 1.5]) { oh.push({ u, v: 1.1, w: 1.05, h: 2.3 }); oh.push({ u, v: 5.1, w: 1.0, h: 2.0, top: "round" }); } for (const u of [4.6, 7.3, 10]) { oh.push({ u, v: 4.9, w: 1.55, h: 2.7, top: "round" }); }
  wall(o, "paint", rect(0, OW, 0, 8.7), oh, op.body); for (const k of oh) window(o, k, { p: op, head: k.top ? "hood" : "pediment", case: 0.12, sill: "corbel", cols: 2, colsLow: 2, deep: 0.16, glass: k.w > 1.5 ? "parted" : undefined });
  for (const u of [0.35, 3, 5.95, 8.65, OW - 3, OW - 0.35]) pilaster(o, u, 0.44, 4.3, 8.7, op.trim, op.mid, 0.12);
  for (const u of [4.6, 7.3, 10]) { o.box("paint", u - 0.95, u + 0.95, 0.13, 3.1, 0, 0.08, op.accent); for (const x of [-0.9, 0.05]) window(o.at(0, 0, 0.2), { u: u + x + 0.42, v: 1.0, w: 0.66, h: 1.85 }, { p: op, head: "none", case: 0.04, sill: "none", streak: 0, glass: "dark", cols: 2, colsLow: 2 }); }
  for (const u of [3.1, 5.95, 8.65, 11.5]) o.lathe("paint", u, 1.7, [[0.22, 0], [0.22, 0.25], [0.15, 0.32], [0.13, 3.1], [0.21, 3.22], [0.22, 3.4]], 12, op.trim);
  o.box("paint", 2.7, 11.9, 3.4, 3.95, 0, 2.05, op.trim, ""); word(o, "opera", OW / 2, 3.67, 2.07, 3.2, 0.42); balustrade(o, [[2.8, 0], [2.8, 1.95], [11.8, 1.95], [11.8, 0]], 3.95, 0.8, op.trim, 0.2, true, 6); belt(o, [[0, 0], [2.7, 0]], 4.0, 0.3, 0.14, op.trim); belt(o, [[11.9, 0], [OW, 0]], 4.0, 0.3, 0.14, op.trim);
  cornice(o, [[0, -10], [0, 0], [OW, 0], [OW, -10]], 8.7, { h: 0.9, d: 0.75, trim: op.trim, accent: op.accent, frieze: op.mid, brackets: 0.9, dentils: 0.18, panels: true, bulbs: 0.45 });
  shell(o, OW, 14, 9.5, 10.1, "paint", op.body, { base: 0 }); o.slab("paint", [[3, 9.6], [OW - 3, 9.6], [OW - 3, 10.2], [OW / 2, 12.2], [3, 10.2]], -0.35, 0.12, op.body); for (const s of [-1, 1]) { const x = s < 0 ? 2.8 : OW - 2.8, a: V2 = [x, 10.1], b: V2 = [OW / 2, 12.2]; o.slab("paint", s < 0 ? [a, b, [b[0], b[1] + 0.3], [a[0], a[1] + 0.3]] : [b, a, [a[0], a[1] + 0.3], [b[0], b[1] + 0.3]], -0.5, 0.4, op.trim); } oculus(o, OW / 2, 9.75, 0.16, 1.5, op); finial(o, OW / 2, 12.45, 0, 1.5, GOLD, "gold");
  for (const u of [0.5, OW - 0.5]) post(o, u, -0.3, 9.6, 0.9, 0.5, op.trim, "urn"); for (const u of [1.6, OW - 1.6]) fan(o, u, 9.45, 0.8, 0.7);
  o.box("brick", 1, OW - 1, 9.5, 13, -13, -5, rgb("#a87460"), "d"); o.flat("brick", [[1, 13], [OW - 1, 13], [OW / 2, 15.4]], [], -5, rgb("#a87460")); gable(o.at(1, 0, -5), 0, OW - 2, 13, 2.4, 8, rgb("#77736c"), 0.3, true); t.solids.push({ a: [34.7, 21.6], b: [34.7, 36.2] }, { a: [32.6, 24.3], b: [32.6, 33.5] });
  at(t, 37.8, 6.6, 37.9, 21.6, { p: paint("#b9c4b2", "#f5efdf", "#5c3a44", "#5c3a44", "#93a38c"), m: "clap", floors: 2, n: 5, win: W.tall, crown: light, roof: "mansard", sign: "music", awn: ["#5c3a44", "#eee5d2"], D: 8, tone: rgb("#74807c"), cheap: true });
  at(t, 38, 36.2, 38.4, 56, { p: paint("#ae6350", "#eee4cd", "#294048", "#e8dfc8", "#d0bf98"), m: "brick", floors: 2, n: 6, win: W.stone, crown: light, roof: "flat", sign: "bakery", D: 8, quoin: true, cheap: true });
};
