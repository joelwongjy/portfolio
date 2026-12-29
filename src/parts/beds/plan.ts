import { pace } from "../../core/pace";
import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import { T_BUILDINGS, T_FOREST, T_HEDGES, T_ROOFS, T_TREES, T_WATER } from "../../core/tomorrow-plan";
import type { Solid } from "../../core/types";
import { EAST, LAGOON, planters, SQUARE } from "../avenue/plan";
import { clear } from "../chalet/plan";
import { LOOP } from "../track/loop";
import { HEDGE, type Bed } from "../grove/flowers";
import { Area, noise, Turf, walk } from "../grove/space";
import { hex, type Plant, type Tint } from "../grove/weave";
import { FIG, GUM, OAK, PEPPER, SLIM, SPRUCE, STONE, THICK, type Card } from "./screen";

export type Frame = { a: P; b: P; y0: number; y1: number };
type Stock = { name: Record<string, number>; near: number[] };
const GIRTH: Record<string, number> = { ficus: 0.95, ficusB: 0.6, date: 0.44, queen: 0.24, fan: 0.24, redwood: 0.5, cedar: 0.24, pine: 0.34, belt: 0.42, scrub: 0.42, wall: 0.5, olive: 0.3, bronze: 0.24, copper: 0.09, slim: 0.08, wisp: 0.13, grove: 0.24, niwaki: 0.24 };
export const NORTH: P = [73.2, -194.7], SOUTH = T_TREES[2];

export const plan = async (trees: Stock, beds: Record<string, Bed>, height: (x: number, z: number) => number, rock: (x: number, z: number) => number | null, frames: Frame[] = []) => {
  const r = random(1967), tall: Plant[] = [], low: Plant[] = [], cards: Card[] = [], solids: Solid[] = [], mulch = new Turf(), order = Object.keys(beds), done = new Set<Area>(), stems: { x: number; z: number; r: number }[] = [];
  const zones = planters.map((p) => new Area(p.poly)), at = (x: number, z: number) => zones.find((a) => a.has(x, z)) ?? zones.reduce((b, a) => (a.rim(x, z) < b.rim(x, z) ? a : b)), deck = new Area(T_ROOFS[8].p), ring = (x: number, z: number) => Math.hypot(x - 164.6, z + 172);
  const under = (x: number, z: number, room = 0.5) => deck.has(x, z) || deck.rim(x, z) < room || ring(x, z) < 12.6 + room;
  const blocks = [2, 7, 17, 18, 20, 40, 42].map((i) => new Area(T_BUILDINGS[i].p)), lagoon = new Area(LAGOON), pools = [5, 6].map((i) => new Area(T_WATER[i].p));
  const built = (x: number, z: number, room = 0.6) => blocks.some((b) => b.has(x, z) || b.rim(x, z) < room) || pools.some((b) => b.has(x, z) || b.rim(x, z) < room);
  const tone = (wide = 0.24): Tint => { const v = 1 - wide / 2 + r() * wide, w = (r() - 0.5) * 0.1; return [v * (1 + w), v, v * (1 - w)]; };
  const tree = (name: string, x: number, z: number, size = 1, o: { yaw?: number; solid?: boolean; dim?: number; tint?: Tint; y?: number } = {}) => {
    const t = o.tint ?? tone(), i = trees.name[name], bed = GIRTH[name] || name === "cloud" || name === "column" || name === "pygmy" ? zones.find((a) => a.has(x, z)) : undefined;
    for (let k = 0; bed && k < 8 && bed.rim(x, z) < 0.62; k++) {
      let best = bed.rim(x, z), to: P = [x, z];
      for (let q = 0; q < 12; q++) { const u = x + Math.cos(q * 0.5236) * 0.12, v = z + Math.sin(q * 0.5236) * 0.12, e = bed.has(u, v) ? bed.rim(u, v) : 0; if (e > best) { best = e; to = [u, v]; } }
      [x, z] = to;
    }
    tall.push({ shape: i, x, y: (o.y ?? height(x, z)) - 0.04, z, yaw: o.yaw ?? r() * 6.283, size, tint: t, near: trees.near[i] * size * (o.dim ?? 1) });
    if (GIRTH[name]) { stems.push({ x, z, r: GIRTH[name] * size + 0.1 }); if (o.solid !== false) solids.push({ x, z, r: GIRTH[name] * size }); }
  };
  const ramp = (x: number, z: number) => (x > 169.4 && x < 185 && z < -238.4 && z > -243.8) || (x > 146.2 && x < 154.8 && z > -172.5 && z < -168.2);
  const put = (name: string, x: number, z: number, o: { size?: number; yaw?: number; tint?: Tint; y?: number; dim?: number } = {}) => {
    const size = o.size ?? 0.85 + r() * 0.35, i = trees.name[name];
    if (ramp(x, z) || stems.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + (i === undefined ? 0 : 0.3))) return;
    if (i !== undefined) { tree(name, x, z, size, { ...o, solid: false }); return; }
    const b = beds[name];
    low.push({ shape: order.indexOf(name), x, y: (o.y ?? height(x, z)) + 0.01, z, yaw: o.yaw ?? r() * 6.283, size, tint: o.tint ?? tone(), near: b.near * size * (o.dim ?? 1) * (b.cast ? 1 : -1) });
  };
  const drift = (names: string[], x: number, z: number, wide = 0.42, slip = 0) => names[Math.min(names.length - 1, Math.floor(Math.max(0, Math.min(0.999, (noise(x * wide + slip, z * wide + 7) - 0.5) * 1.5 + 0.5)) * names.length))];
  const line = (name: string, points: P[], size = 1, solid = true) => {
    walk(points, HEDGE * size * 0.98, (x, z, yaw) => { const b = beds[name]; low.push({ shape: order.indexOf(name), x, y: height(x, z) - 0.02, z, yaw: yaw + (r() < 0.5 ? Math.PI : 0), size, tint: tone(), near: b.near * size * (b.cast ? 1 : -1) }); });
    if (solid) for (let i = 1; i < points.length; i++) solids.push({ a: points[i - 1], b: points[i] });
  };
  const cover = (a: Area, names: string[], gap: number, o: { edge?: string; margin?: number; size?: number; wide?: number; when?: (x: number, z: number) => boolean } = {}) => { done.add(a); a.scatter(gap, r, (x, z, e) => { if (!o.when || o.when(x, z)) put(o.edge && e < 0.75 ? o.edge : drift(names, x, z, o.wide ?? 0.42), x, z, o.size ? { size: o.size * (0.8 + r() * 0.4) } : {}); }, o.margin ?? 0.42); };
  const mass = (a: Area, names: string[], gap: number, size: number, margin = 0.9, when: (x: number, z: number) => boolean = () => true) => { done.add(a); a.scatter(gap, r, (x, z) => { if (when(x, z) && !built(x, z, 0.5)) put(drift(names, x, z, 0.5, 3), x, z, { size: size * (0.75 + r() * 0.5) }); }, margin); };

  if (pace.due()) await pace.rest(); tree("ficus", NORTH[0], NORTH[1], 1, { yaw: -0.735, tint: [1, 1, 1] });
  if (pace.due()) await pace.rest(); tree("ficus", SOUTH[0], SOUTH[1], 0.98, { yaw: 0.64, tint: [0.97, 0.98, 1] });
  if (pace.due()) await pace.rest(); tree("ficusB", T_TREES[4][0], T_TREES[4][1], 1, { tint: [0.94, 0.95, 0.98] });
  if (pace.due()) await pace.rest(); tree("grove", T_TREES[1][0], T_TREES[1][1], 1.1);

  if (pace.due()) await pace.rest(); const tip = at(84, -184), shade = (x: number, z: number, c: P) => Math.hypot(x - c[0], z - c[1]) < 6;
  if (pace.due()) await pace.rest(); tree("niwaki", 84.6, -183.9, 0.96, { yaw: 1 }); tree("niwaki", 80.6, -185.3, 1.05, { yaw: 3.1 }); tree("niwaki", 77.6, -187.6, 0.86, { yaw: 5 });
  if (pace.due()) await pace.rest(); mass(tip, ["mound"], 0.95, 0.72, 0.5, (x, z) => !shade(x, z, NORTH));
  if (pace.due()) await pace.rest(); mass(tip, ["shrub", "tall", "shrub"], 1.1, 0.72, 0.5, (x, z) => shade(x, z, NORTH));
  if (pace.due()) await pace.rest(); cover(tip, ["fern", "ivy"], 0.6, { when: (x, z) => shade(x, z, NORTH) });
  if (pace.due()) await pace.rest(); const south = at(SOUTH[0], SOUTH[1]);
  if (pace.due()) await pace.rest(); mass(south, ["mound"], 1.0, 0.72, 0.5, (x, z) => !shade(x, z, SOUTH) && z < -155);
  if (pace.due()) await pace.rest(); mass(south, ["shrub", "tall", "shrub"], 1.15, 0.75, 0.55, (x, z) => shade(x, z, SOUTH) || z >= -155);
  if (pace.due()) await pace.rest(); cover(south, ["ivy", "fern", "ivy"], 0.62, { when: (x, z) => shade(x, z, SOUTH) });
  if (pace.due()) await pace.rest(); for (const i of [27, 26, 30, 28, 12]) tree("column", T_TREES[i][0], T_TREES[i][1], 0.92 + r() * 0.12);
  if (pace.due()) await pace.rest(); tree("niwaki", 80.4, -159.7, 0.95, { yaw: 2 });
  if (pace.due()) await pace.rest(); for (const [x, z] of [[73, -173], [70.6, -178.4]] as P[]) { const a = at(x, z); mass(a, ["mound", "shrub"], 0.95, 0.6, 0.45); cover(a, ["violet", "geranium", "white"], 0.42, { margin: 0.36 }); }

  if (pace.due()) await pace.rest(); const dates = at(99, -184);
  if (pace.due()) await pace.rest(); tree("date", T_TREES[31][0], T_TREES[31][1], 1.04, { yaw: 0.5 }); tree("date", T_TREES[11][0], T_TREES[11][1], 0.98, { yaw: 2.7 }); tree("date", T_TREES[32][0], T_TREES[32][1], 0.9, { yaw: -1.2 });
  if (pace.due()) await pace.rest(); mass(dates, ["mound", "shrub", "mound"], 1.05, 0.68, 0.5); cover(dates, ["purple", "yellow"], 0.42, { edge: "alyssum", margin: 0.36 });
  if (pace.due()) await pace.rest(); for (const [x, z] of [[98, -161], [102, -166]] as P[]) { const a = at(x, z); mass(a, ["mound", "shrub"], 0.95, 0.62, 0.5); cover(a, ["violet", "white"], 0.4, { margin: 0.36 }); }

  if (pace.due()) await pace.rest(); const nook = at(139, -188);
  if (pace.due()) await pace.rest(); tree("grove", 139.1, -186.4, 0.78); tree("bronze", 144.4, -190.3, 0.95);
  if (pace.due()) await pace.rest(); mass(nook, ["shrub", "mound"], 1.1, 0.66, 0.55); cover(nook, ["pink", "purple"], 0.42, { edge: "alyssum", margin: 0.36 });

  if (pace.due()) await pace.rest(); const stages = [at(150, -174), at(156, -162)].filter((a, i, all) => all.indexOf(a) === i), open = (x: number, z: number) => ring(x, z) > 12.7;
  if (pace.due()) await pace.rest(); const spot = (name: string, x: number, z: number, size: number) => { if (stages.some((a) => a.has(x, z))) tree(name, x, z, size); };
  if (pace.due()) await pace.rest(); spot("grove", 152.6, -178.8, 0.7); spot("grove", 147.6, -174.6, 0.56); spot("grove", 156.4, -161.3, 0.7); spot("bronze", 176.4, -182.4, 0.9); spot("bronze", 153.2, -166.4, 0.85);
  if (pace.due()) await pace.rest(); for (const a of stages) { mass(a, ["shrub", "mound", "mound"], 1.15, 0.6, 0.55, open); cover(a, ["mound"], 1.5, { size: 0.55, when: (x, z) => !open(x, z) && ring(x, z) > 10.6 }); cover(a, ["violet", "yellow", "alyssum"], 0.5, { margin: 0.36, when: open }); }

  if (pace.due()) await pace.rest(); for (const [x, z, name, size] of [[151.2, -130.4, "column", 0.95], [T_TREES[36][0], T_TREES[36][1], "olive", 0.78], [146.4, -118.8, "column", 0.9], [140.9, -157, "column", 0.8]] as [number, number, string, number][]) {
    const a = at(x, z); if (!a) continue;
    tree(name, x, z, size); mass(a, ["mound"], 1.25, 0.5, 0.45); cover(a, ["pink", "violet", "white"], 0.46, { margin: 0.34 });
  }
  if (pace.due()) await pace.rest(); const corner = at(159.6, -140); mass(corner, ["mound"], 0.95, 0.55, 0.45); cover(corner, ["pink", "violet", "white"], 0.42, { margin: 0.34 });

  if (pace.due()) await pace.rest(); const terrace = at(166, -215.7);
  if (pace.due()) await pace.rest(); for (const [x, z, s] of [[161.4, -217.2, 0.98], [163.9, -216.3, 1.08], [166.6, -215.8, 0.94], [169.2, -215.2, 1.05]]) tree("cloud", x, z, s);
  if (pace.due()) await pace.rest(); cover(terrace, ["geranium", "violet", "geranium"], 0.4, { margin: 0.34 });
  if (pace.due()) await pace.rest(); const stairs = at(142.6, -227);
  if (pace.due()) await pace.rest(); if (stairs) { tree("pygmy", 142.9, -226.9, 1); cover(stairs, ["fern", "geranium"], 0.5); }

  if (pace.due()) await pace.rest(); for (const i of [3, 4]) { const p = T_HEDGES[i].p; line("hedge", p.map(([x, z]): P => [x, z - 0.55]), 0.92, false); }
  if (pace.due()) await pace.rest(); const wall = (a: P, b: P, size: number, keep = 1) => walk([a, b], 2.25 * size, (x, z, yaw) => { if (r() < keep) put("vine", x, z, { yaw, size: size * (0.94 + r() * 0.12), y: height(x, z), tint: tone(0.16) }); });
  if (pace.due()) await pace.rest(); for (const { a, b } of frames) { const x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2; tree("climber", x, z - 0.05, 1, { yaw: Math.PI + Math.atan2(a[1] - b[1], b[0] - a[0]), y: height(x, z - 0.3) }); }
  if (pace.due()) await pace.rest(); if (!frames.length) { wall([112.4, -229.86], [96.6, -229.86], 1.1); wall([118.6, -229.86], [114.2, -229.86], 1.1); }

  if (pace.due()) await pace.rest(); T_FOREST.slice(0, 2).forEach((f, k) => {
    const a = new Area(f.p);
    if (!k) {
      for (const [n, x, z, s] of [["redwood", 80.8, -205.6, 1.02], ["redwood", 85.6, -211.6, 0.9], ["redwood", 78.2, -211.2, 0.82], ["pine", 82.4, -200.6, 0.86], ["scrub", T_TREES[13][0], T_TREES[13][1], 1.05], ["pine", T_TREES[14][0], T_TREES[14][1], 0.85], ["scrub", 78, -222.4, 0.85], ["redwood", 88.4, -221.8, 0.74]] as [string, number, number, number][]) if (!built(x, z, 0.3)) tree(n, x, z, s);
    } else { tree("redwood", T_TREES[24][0], T_TREES[24][1], 0.8); tree("cedar", 88.6, -231.6, 0.95); }
    a.scatter(1.9, r, (x, z, e) => { if (!built(x, z, 0.6)) put(e < 1.5 ? drift(["shrub", "mound", "shrub"], x, z) : drift(["tall", "shrub", "tall"], x, z), x, z, { size: 0.7 + r() * 0.45 }); }, 0.7);
    a.scatter(0.95, r, (x, z, e) => { if (e < 2.2 && !built(x, z, 0.3)) put(drift(["ivy", "fern", "geranium", "ivy"], x, z, 0.4), x, z, { size: 1.15 + r() * 0.4 }); }, 0.36);
  });
  if (pace.due()) await pace.rest(); const small = at(92.4, -225.4); if (small) { tree("fan", T_TREES[23][0], T_TREES[23][1], 1); cover(small, ["fern", "geranium"], 0.5); }
  if (pace.due()) await pace.rest(); for (const [x, z, n, s] of [[69, -143.4, "grove", 1.15], [73.1, -141.1, "bronze", 1.0], [76, -141.8, "column", 0.85]] as [number, number, string, number][]) { const a = at(x, z); if (!a) continue; tree(n, x, z, s); mass(a, ["shrub", "mound"], 1.1, 0.62, 0.5); cover(a, ["violet", "pink", "alyssum"], 0.42, { margin: 0.3 }); }

  if (pace.due()) await pace.rest(); for (const [name, a, size] of [["slim", 0.8, 1], ["copper", 1.36, 1], ["slim", 0, 0.95], ["copper", -0.62, 1.06], ["wisp", 2.52, 0.95], ["slim", 3.12, 0.66], ["wisp", 4.42, 1.05]] as [string, number, number][]) {
    const x = SQUARE[0] + Math.sin(a) * 6.8, z = SQUARE[1] - Math.cos(a) * 6.8;
    tree(name, x, z, size); if (name === "slim") tree("stake", x + 0.16, z + 0.05, size);
  }
  if (pace.due()) await pace.rest(); zones.filter((a) => Math.hypot((a.x0 + a.x1) / 2 - SQUARE[0], (a.z0 + a.z1) / 2 - SQUARE[1]) < 8 && a.x1 - a.x0 < 13).forEach((a) => cover(a, ["tuft", "geranium", "tuft", "violet"], 0.62, { margin: 0.36, when: () => r() < 0.72 }));

  if (pace.due()) await pace.rest(); const foot = at(100, -245.5), rocks = new Area(T_BUILDINGS[2].p);
  if (pace.due()) await pace.rest(); foot.scatter(2.5, r, (x, z, e) => { if (built(x, z, 0.7) || e < 0.8) return; tree(drift(["cedar", "pine", "scrub", "cedar", "olive"], x, z, 0.9), x, z, 0.34 + r() * 0.32, { solid: false }); }, 0.8);
  if (pace.due()) await pace.rest(); foot.scatter(1.5, r, (x, z) => { if (!built(x, z, 0.5)) put(drift(["shrub", "mound", "tall", "mound"], x, z), x, z, { size: 0.5 + r() * 0.45 }); }, 0.5);
  if (pace.due()) await pace.rest(); foot.scatter(0.9, r, (x, z, e) => { if (e < 2.2 && !built(x, z, 0.3)) put(drift(["ivy", "violet", "fern", "geranium"], x, z, 0.4), x, z, { size: 1.05 + r() * 0.35 }); }, 0.36);
  if (pace.due()) await pace.rest(); walk([...rocks.p, rocks.p[0]], 3.2, (x, z, yaw) => {
    const s = rocks.has(x + Math.sin(yaw) * 0.5, z + Math.cos(yaw) * 0.5) ? -1 : 1, d = 1.5 + r() * 2.4, u = x + Math.sin(yaw) * s * d, v = z + Math.cos(yaw) * s * d;
    if (foot.has(u, v) || v > -250 || u > 124 || built(u, v, 0.8) || lagoon.has(u, v) || lagoon.rim(u, v) < 1.5 || !clear(u, v, 0.8)) return;
    tree(drift(["cedar", "pine", "cedar", "scrub"], u, v, 0.6), u, v, 0.45 + r() * 0.4, { solid: false, dim: 0.8 });
    put("tall", u + (r() - 0.5) * 2, v + (r() - 0.5) * 2, { size: 0.8, dim: 0.8 });
  });

  if (pace.due()) await pace.rest(); for (const [x, z, n, s] of [[150.4, -243.3, "queen", 1.02], [152.6, -242.2, "queen", 0.88], [148.9, -245.2, "queen", 0.97], [146.6, -246.9, "fan", 1.05], [153.8, -240.4, "pygmy", 1.1], [148.4, -244.6, "pygmy", 0.95]] as [number, number, string, number][]) if (!lagoon.has(x, z)) tree(n, x, z, s);

  if (pace.due()) await pace.rest(); for (const [x0, x1] of [[147.2, 159.4]]) {
    const edge: P[] = [], back: P[] = [];
    walk([...LAGOON, LAGOON[0]], 0.8, (x, z, yaw) => {
      if (x < x0 || x > x1 || z < -255) return;
      const s = lagoon.has(x + Math.sin(yaw) * 0.5, z + Math.cos(yaw) * 0.5) ? -1 : 1, d = 1.5 + 2.1 * Math.sin((Math.PI * (x - x0)) / (x1 - x0)) ** 0.5;
      edge.push([x + Math.sin(yaw) * s * 1.05, z + Math.cos(yaw) * s * 1.05]); back.unshift([x + Math.sin(yaw) * s * d, z + Math.cos(yaw) * s * d]);
    });
    if (edge.length < 3) continue;
    const a = new Area([...edge, ...back]);
    mulch.add(a, 0.5, (x, z) => 0.02 + 0.16 * Math.min(1, a.rim(x, z) / 0.7), 0.1, () => ({ tint: hex("#4c6037"), much: 0.4 }));
    for (let i = 1; i < back.length; i += 2) solids.push({ a: back[i - 1], b: back[Math.min(back.length - 1, i + 1)] });
    a.scatter(1.15, r, (x, z) => put(drift(["tall", "shrub", "mound", "shrub"], x, z, 0.6), x, z, { size: 0.5 + r() * 0.35 }), 0.6);
    a.scatter(0.62, r, (x, z) => put(drift(["reed", "fern", "ivy", "fern", "geranium"], x, z, 0.5), x, z, { size: 0.95 + r() * 0.4 }), 0.18);
  }

  if (pace.due()) await pace.rest(); const clip = new Area([[157.7, -236.1], [158.6, -234.5], [160.4, -233.3], [164, -233.1], [167.2, -233.3], [168.4, -234.2], [168.7, -236.7], [163, -236.35]]), post = (x: number, z: number) => Math.hypot(x - 163.1, z + 235.5) < 1.15;
  if (pace.due()) await pace.rest(); const pale = (): Tint => { const [a, b, c] = tone(); return [a * 2.3, b * 2.2, c * 2.3]; };
  if (pace.due()) await pace.rest(); mulch.add(clip, 0.5, (x, z) => 0.02 + 0.2 * Math.min(1, clip.rim(x, z) / 0.5), 0.1, () => ({ tint: hex("#4c6037"), much: 0.4 }));
  if (pace.due()) await pace.rest(); clip.p.forEach((b, i) => solids.push({ a: clip.p[(i + clip.p.length - 1) % clip.p.length], b }));
  if (pace.due()) await pace.rest(); walk([...clip.p, clip.p[0]], HEDGE * 0.78, (x, z, yaw) => {
    const s = clip.has(x + Math.sin(yaw) * 0.1, z + Math.cos(yaw) * 0.1) ? 1 : -1, u = x + Math.sin(yaw) * s * 0.42, v = z + Math.cos(yaw) * s * 0.42;
    if (clip.has(u, v) && clip.rim(u, v) > 0.3 && !post(u, v)) put("screen", u, v, { yaw, size: 0.8 + r() * 0.06, tint: pale() });
  });
  if (pace.due()) await pace.rest(); clip.scatter(0.72, r, (x, z) => { if (!post(x, z)) put("screen", x, z, { size: 0.76 + r() * 0.08, tint: pale() }); }, 0.8);
  if (pace.due()) await pace.rest(); for (const [n, x, z, s] of [["pygmy", 160.6, -234.7, 1.35], ["pygmy", 166.2, -234.8, 1.4], ["queen", 175.2, -226.6, 1.14], ["queen", 178.2, -225.8, 1.24], ["fan", 178.9, -227.4, 1.05]] as [string, number, number, number][]) tree(n, x, z, s);

  if (pace.due()) await pace.rest(); const bank = new Area([[126, -297], [127.2, -293], [129.6, -289], [133.6, -262], ...LAGOON.filter(([x, z]) => (x < 186 && z < -262)).sort((a, b) => Math.atan2(a[1] + 268, a[0] - 160) - Math.atan2(b[1] + 268, b[0] - 160)), [187, -273], [204, -276.5], [204, -300], [126, -300]]);
  if (pace.due()) await pace.rest(); const belt = (x0: number, x1: number, z0: number, z1: number, ok: (x: number, z: number, half: number, high: number) => boolean) => {
    const a = new Area([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]), of = (list: number[], x: number, z: number, slip: number) => list[Math.min(list.length - 1, Math.floor(Math.max(0, Math.min(0.999, (noise(x * 0.12 + slip, z * 0.12 + 3) - 0.5) * 1.7 + 0.5 + (r() - 0.5) * 0.4)) * list.length))];
    const card = (x: number, z: number, cell: number, high: number) => { if (ok(x, z, high * [0.12, 0.1, 0.32, 0.36, 0.14, 0.12, 0.28, 0.66][cell], high)) cards.push({ x, y: -0.15, z, cell, high, tone: (0.8 + r() * 0.36) * (cell === PEPPER ? 0.72 : cell === THICK ? 0.85 : 1) }); };
    a.scatter(3.3, r, (x, z) => { if (r() < 0.55) card(x, z, THICK, 2.6 + r() * 3.4); }, 0.2);
    a.scatter(5.4, r, (x, z) => card(x, z, of([OAK, FIG, PEPPER, OAK, FIG], x, z, 0), 7.5 + r() * 5.5), 0.2);
    a.scatter(6.6, r, (x, z) => { if (noise(x * 0.09 + 40, z * 0.09) > 0.42) card(x, z, of([GUM, SPRUCE, SLIM, STONE, GUM, SPRUCE], x, z, 60), 12.5 + r() * 7.5); }, 0.2);
  };
  if (pace.due()) await pace.rest(); const shore = (x: number, z: number, room: number) => !lagoon.has(x, z) && lagoon.rim(x, z) > room;
  if (pace.due()) await pace.rest(); const course = (x: number, z: number, room: number) => x > 166 - room && x < 256 + room && z > -384 - room && z < -309 + room;
  if (pace.due()) await pace.rest(); const north = Array.from({ length: Math.ceil(LOOP.length) }, (_, i) => LOOP.flat(i)).filter(([x, z]) => z < -286 && x > 150 && x < 242), ahead = (x: number, z: number) => x > 150 && north.every((p) => Math.abs(p[0] - x) > 2 || z > p[1]);
  if (pace.due()) await pace.rest(); belt(134, 236, -306, -272, (x, z, half, high) => shore(x, z, 2 + half) && (z < -284 || x > 183) && x + z * 0.1 > 106 && (high < 3.3 || !ahead(x, z)));
  if (pace.due()) await pace.rest(); belt(164, 250, -338, -292, (x, z, half) => !course(x, z, half) && !ahead(x, z) && (z < -306 || x > 236) && north.every((p) => Math.hypot(p[0] - x, p[1] - z) > 2 + half) && !built(x, z, 2 + half));
  if (pace.due()) await pace.rest(); const around: [number, number, number][] = [];
  walk([...LAGOON, LAGOON[0]], 1.7, (x, z, yaw) => around.push([x, z, yaw]));
  for (const [x, z, yaw] of around) {
    if (pace.due()) await pace.rest();
    const s = lagoon.has(x + Math.sin(yaw) * 0.5, z + Math.cos(yaw) * 0.5) ? -1 : 1, d = 1.1 + r() * 1.3, u = x + Math.sin(yaw) * s * d, v = z + Math.cos(yaw) * s * d;
    if (v > -268 && !(x > 200)) continue;
    if (Math.hypot(u - 182, v + 280) < 9) {
      const y = r() < 0.4 ? rock(u, v) : null;
      if (y !== null) put(drift(["fern", "ivy", "fern"], u, v), u, v, { size: 0.7 + r() * 0.35, y: y - 0.08 });
      continue;
    }
    put(drift(["tall", "shrub", "tall", "mound"], u, v), u, v, { size: 0.85 + r() * 0.5 });
    if (r() < 0.4) put(drift(["reed", "fern", "ivy"], u, v), x + Math.sin(yaw) * s * 0.5, z + Math.cos(yaw) * s * 0.5, { size: 1.1 });
  }
  if (pace.due()) await pace.rest(); const strip = (x: number, z: number) => zones.find((a) => a.x0 > 176 && a.has(x, z));
  if (pace.due()) await pace.rest(); const edge = EAST.flat(), rim = (z: number) => { const k = edge.findIndex((p) => p[1] <= z); if (k < 0) return edge[edge.length - 1][0]; if (!k) return edge[0][0]; const a = edge[k - 1], b = edge[k]; return a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]); };
  if (pace.due()) await pace.rest(); const beyond = (x: number, z: number) => x > Math.max(rim(z - 3), rim(z), rim(z + 3)) + 1.2 && !strip(x, z);
  if (pace.due()) await pace.rest(); belt(190, 222, -270, -96, (x, z, half) => beyond(x - half, z) && shore(x, z, 2 + half) && !built(x, z, 3));
  if (pace.due()) await pace.rest(); for (const a of zones) if (a.x0 > 176 && a.z1 > -240 && a.x1 - a.x0 < 13 && !done.has(a)) {
    a.scatter(5.6, r, (x, z) => tree(drift(["scrub", "redwood", "grove", "scrub", "cedar"], x, z, 0.7), x, z, 0.62 + r() * 0.3, { solid: false }), 0.8);
    a.scatter(1.35, r, (x, z) => put(drift(["tall", "shrub", "tall"], x, z), x, z, { size: 0.75 + r() * 0.4 }), 0.6);
    a.scatter(0.8, r, (x, z, e) => { if (e < 1.4) put(drift(["ivy", "geranium", "fern"], x, z), x, z, { size: 1.1 + r() * 0.3 }); }, 0.4);
  }
  if (pace.due()) await pace.rest(); belt(58, 78, -300, -262, (x, z, half) => !built(x, z, 1.5 + half) && z - half * 0.3 > -297);
  if (pace.due()) await pace.rest(); mulch.add(bank, 1.5, (x, z) => (lagoon.has(x, z) ? -4 : lagoon.rim(x, z) < 1.6 ? -1.5 : 0.03), 0.15, () => ({ tint: hex("#4c6037"), much: 0.7 }));
  if (pace.due()) await pace.rest(); for (const a of zones) if (!done.has(a) && Math.hypot((a.x0 + a.x1) / 2 - 166, (a.z0 + a.z1) / 2 + 121) < 21) { mass(a, ["mound"], 0.9, 0.5, 0.42); cover(a, ["violet", "geranium", "white"], 0.4, { edge: "alyssum", margin: 0.3 }); }
  return { tall, low, solids, mulch, cards };
};
