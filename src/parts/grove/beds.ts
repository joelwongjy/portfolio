import { BRIDGES, FOREST, GARDENS, GRASS, HEDGES, HUB_TREES, CASTLE, MOAT, PATHS, ROCKS, WALLS, WATER, WATER_LEVEL } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import type { Solid } from "../../core/types";
import { HEDGE, type Bed } from "./flowers";
import { along, Area, noise, smooth, Turf, walk } from "./space";
import type { Named } from "./trees";
import { hex, type Plant, type Tint } from "./weave";

const EDGE = 50, EAST = Math.PI, C: P = [-0.27, -172];
const STAND: Record<number, [string, number, number?]> = {
  3: ["shadeA", 0.85], 4: ["pineB", 1], 5: ["pineA", 0.9], 6: ["elm", 0.88], 7: ["olive", 1.25], 8: ["trumpetA", 1, 0.1], 9: ["olive", 1.02], 10: ["olive", 0.92], 11: ["elm", 0.78], 12: ["trumpetB", 1, EAST], 13: ["trumpetA", 0.98, EAST - 0.2], 14: ["shadeA", 0.78], 15: ["olive", 1.05],
  16: ["shadeB", 0.92], 18: ["trumpetB", 0.9, 0.1], 19: ["shadeB", 0.85], 20: ["elm", 0.8], 21: ["olive", 1], 22: ["shadeA", 0.74], 23: ["pineA", 0.8], 24: ["ball", 1], 25: ["boxYard", 0.92, 0.06], 26: ["boxYard", 1.04, -0.05], 27: ["shadeB", 1], 28: ["elm", 0.85], 29: ["airy", 0.72], 30: ["airy", 1.05],
  31: ["airy", 0.86], 32: ["pepper", 0.86], 33: ["trumpetB", 0.78], 34: ["airy", 0.92], 35: ["shadeA", 0.72], 36: ["shadeB", 0.66, 2.2], 37: ["elm", 1], 38: ["shadeA", 1], 39: ["pineA", 1], 40: ["pepper", 1], 41: ["airy", 0.74], 42: ["airy", 0.7], 43: ["olive", 1.05], 44: ["olive", 0.9], 45: ["airy", 1.12], 46: ["airy", 1.2],
  47: ["boxLow", 1.05, 0.5], 48: ["boxLow", 0.95, -0.6], 49: ["pepper", 1.08], 50: ["boxLow", 0.9, -0.7], 51: ["cedarB", 0.95], 52: ["olive", 1], 54: ["airy", 1.05], 55: ["cedarA", 1], 56: ["shadeA", 1.18], 57: ["olive", 0.95], 58: ["pineB", 0.95], 59: ["cedarA", 0.85], 60: ["cedarB", 0.85], 61: ["cedarA", 0.95], 62: ["shadeB", 1], 63: ["pineA", 0.95], 64: ["pineB", 0.85], 65: ["pepper", 0.95],
  66: ["elm", 0.8], 67: ["juniper", 1], 68: ["juniper", 0.78], 69: ["olive", 0.62], 71: ["shadeA", 0.9], 72: ["elm", 1], 73: ["shadeA", 0.9], 74: ["elm", 0.9], 75: ["olive", 0.6], 76: ["pepper", 0.9], 77: ["elm", 0.95], 78: ["shadeB", 0.95], 79: ["shadeA", 0.9],
};
const EXTRA: [string, number, number, number][] = [
  ["box", 21.5, -235.4, 1.02], ["boxLow", 20.5, -233.0, 1], ["box", 21.2, -231.3, 1.0], ["box", 18.1, -229.3, 1.05],
  ["cedarA", 20.9, -246.4, 0.9], ["juniper", 18.6, -250.6, 0.8], ["juniper", -13.9, -250.2, 0.62], ["cedarA", -21.4, -245.6, 0.8], ["cedarB", -21.8, -240.3, 0.72],
  ["boxLow", -22.6, -228.4, 1], ["boxLow", -29.2, -228.2, 1.1], ["box", -31.8, -230.6, 0.9],
  ["pineB", -19.6, -252.8, 0.72], ["shadeB", -23.6, -250.4, 0.8], ["shadeB", 33.2, -236.4, 1.2], ["shadeA", 27.8, -247.4, 1.25], ["cedarB", 30.4, -251.4, 1.15], ["shadeA", 24.6, -252.6, 1.05], ["ball", 17.6, -254.6, 0.72],
];
const SHIFT: Record<number, number> = { 25: 1.45 };
const GIRTH: Record<string, number> = { trumpetA: 0.27, trumpetB: 0.27, shadeA: 0.32, shadeB: 0.34, airy: 0.13, elm: 0.26, olive: 0.36, pepper: 0.34, cedarA: 0.24, cedarB: 0.28, pineA: 0.32, pineB: 0.33, juniper: 0.45, ball: 0.5, box: 0.12, boxLow: 0.1, boxYard: 0.16 };

const SCREENS: P[][] = [
  [[30.9, -131.15], [30, -131.7], [28.5, -131.95], [27.1, -131.85], [25.95, -131.5], [24.5, -130.45], [23.5, -129.35], [22.8, -128.1], [21.65, -125.55], [21.05, -123.4], [20.85, -117.5], [21.25, -113.25], [21.85, -110.6], [22.9, -108.2], [23.85, -106.55], [24.6, -105.5], [26.5, -104.2], [28.2, -103.8]],
  [[33.3, -136.35], [32.1, -137.3], [30.8, -140.5], [30.95, -142.6], [31.55, -143.95], [32.65, -145.3], [36.5, -149.2], [38.65, -150.8], [40.3, -151.6], [45.65, -153.7], [47.9, -154.2], [51.9, -154.65], [54.2, -154.6], [56, -154.2], [57.7, -153.45], [59, -152.3], [60.4, -150.3], [61.9, -149.2], [63.6, -147.4], [65.2, -145.6]],
  [[53.2, -145.9], [53.2, -154.2]],
];
const SPREAD: Record<string, number> = { ivy: 0.95, geranium: 0.9, trail: 1, violet: 0.7, fern: 0.9, reed: 0.5, iris: 0.4, shrub: 0.8, spread: 0.9, tall: 1.4 };
export type Face = { x: number; y: number; z: number; nx: number; nz: number };
export type Land = { height: (x: number, z: number) => number; face: (x: number, y: number, z: number, dx: number, dz: number) => Face | null };
export const plan = (trees: { name: Named; near: number[] }, beds: Record<string, Bed>, land: Land) => {
  const r = random(1955), tall: Plant[] = [], low: Plant[] = [], solids: Solid[] = [], lawn = new Turf(), mulch = new Turf(), wood: P[] = [], stems: { x: number; z: number; r: number }[] = [];
  const order = Object.keys(beds), means = Object.fromEntries(order.map((n) => [n, hex(beds[n].mean)])) as Record<string, Tint>, water = [new Area(MOAT), new Area(WATER[0].p)];
  const shore = (x: number, z: number) => Math.min(water[0].rim(x, z), water[1].rim(x, z)), wet = (x: number, z: number) => water.some((w) => w.has(x, z));
  const keep = new Area(CASTLE), rocks = ROCKS.map((q) => new Area(q.p)), walls = WALLS.map((w) => w.p).filter((p) => p.some(([x, z]) => Math.abs(x) < 10 && z < -216 && z > -225));
  const bare = (x: number, z: number, wall = 0.4) => keep.has(x, z) || keep.rim(x, z) < 1 || rocks.some((q) => q.has(x, z) || q.rim(x, z) < 0.35) || walls.some((w) => along(x, z, w) < wall) || (Math.abs(x) < 3.1 && z < -217 && z > -243);
  const decks = [...[1, 2, 5, 6, 7].map((i) => BRIDGES[i].p), [[22.6, -238.2], [25.45, -238.2], [24.95, -243.1], [22.1, -243.1]] as P[], [[-50.6, -175.2], [-44, -175.2], [-44, -169.5], [-50.6, -169.5]] as P[]].map((p) => new Area(p));
  const decked = (x: number, z: number, room: number) => decks.some((d) => d.has(x, z) || d.rim(x, z) < room);
  const tone = (): Tint => { const v = 0.86 + r() * 0.28, w = (r() - 0.5) * 0.12; return [v * (1 + w), v, v * (1 - w)]; };
  const tree = (name: string, x: number, z: number, size: number, yaw = r() * 6.283, near = 0, solid = true) => {
    const shade = near ? 0.84 : 1, t = tone();
    const y = Math.max(land.height(x, z), wet(x, z) ? 0 : WATER_LEVEL);
    tall.push({ shape: trees.name[name], x, y: y - 0.03, z, yaw, size, tint: name.startsWith("trumpet") ? [1, 1, 1] : [t[0] * shade, t[1] * shade, t[2] * shade], near: (near || 1) * trees.near[trees.name[name]] * size });
    stems.push({ x, z, r: (GIRTH[name] ?? 0.4) * size + 0.12 });
    if (solid && GIRTH[name]) solids.push({ x, z, r: GIRTH[name] * size + 0.05 });
  };
  const put = (name: string, x: number, z: number, o: { size?: number; yaw?: number; tint?: Tint; y?: number; tilt?: number } = {}) => {
    if (name !== "climb" && name !== "moss" && decked(x, z, SPREAD[name] ?? 0.3)) return;
    const size = o.size ?? 0.85 + r() * 0.35, i = trees.name[name];
    if (i !== undefined) { if (stems.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 0.2)) return; tall.push({ shape: i, x, y: (o.y ?? land.height(x, z)) - 0.02, z, yaw: o.yaw ?? r() * 6.283, size, tint: o.tint ?? tone(), near: trees.near[i] * size }); return; }
    const b = beds[name];
    if (stems.some((s) => Math.hypot(s.x - x, s.z - z) < s.r) || SCREENS.some((p) => along(x, z, p) < 0.6)) return;
    low.push({ shape: order.indexOf(name), x, y: (o.y ?? land.height(x, z)) + 0.012, z, yaw: o.yaw ?? r() * 6.283, size, tint: o.tint ?? tone(), near: b.near * size * (b.cast ? 1 : -1), tilt: o.tilt });
  };

  const lane = PATHS.map((q) => q.p).filter((p) => p.length > 1);
  const facing = (x: number, z: number) => { let d = 1e9; for (const p of lane) d = Math.min(d, along(x, z, p)); return d; };
  HUB_TREES.forEach(([x, z], i) => { const s = STAND[i]; if (s && z < -100 && x < EDGE) { const u = x + (SHIFT[i] ?? 0); tree(s[0], u, z, s[1], s[2]); wood.push([u, z]); } });
  const soil = [...GARDENS.filter((_, i) => i !== 3), ...FOREST, { p: GARDENS[3].p.filter((q) => q[1] < -130) }].map((g) => new Area(g.p));
  for (const [n, x, z, s] of EXTRA) for (let q = 0; q < 90; q++) {
    const l = Math.sqrt(q) * 0.42, u = x + Math.cos(q * 2.4) * l, v = z + Math.sin(q * 2.4) * l;
    if (wet(u, v) || facing(u, v) < 1 || shore(u, v) < 0.5 || !soil.some((a) => a.has(u, v)) || stems.some((t) => Math.hypot(t.x - u, t.z - v) < 1.5)) continue;
    tree(n, u, v, s, n.startsWith("box") ? (x > 0 ? 0.42 : -0.3) : undefined);
    break;
  }

  const drift = (names: string[], x: number, z: number, wide = 0.42, slip = 0) => names[Math.min(names.length - 1, Math.floor(Math.max(0, Math.min(0.999, (noise(x * wide + slip, z * wide + 7) - 0.5) * 1.5 + 0.5)) * names.length))];
  const line = (name: string, points: P[], solid = true, size = 1) => {
    walk(points, HEDGE * size * (name === "screen" ? 0.88 : 0.98), (x, z, yaw) => { const b = beds[name]; low.push({ shape: order.indexOf(name), x, y: land.height(x, z) - 0.02, z, yaw: yaw + (r() < 0.5 ? Math.PI : 0), size, tint: tone(), near: b.near * size * (b.cast ? 1 : -1) }); });
    if (solid) for (let i = 1; i < points.length; i++) solids.push({ a: points[i - 1], b: points[i] });
  };

  const arcs: P[][] = [];
  for (const i of [12, 13, 14, 15]) { arcs.push(HEDGES[i].p); line("hedge", HEDGES[i].p); }
  for (const i of [0, 1, 2, 3]) line("hedge", HEDGES[i].p, true, 0.82);
  for (const i of [4, 5, 8, 9, 11]) line("hedge", HEDGES[i].p);
  for (const p of SCREENS) line("screen", p);
  mulch.add(new Area([[52.65, -145.7], [53.75, -145.7], [53.75, -154.3], [52.65, -154.3]]), 0.5, (x, z) => land.height(x, z) + 0.03, 0.05, () => null);
  for (const i of [6, 7]) line("border", HEDGES[i].p, false, 0.62);

  const turfs: Area[] = [], seasonal = ["purple", "yellow", "pink", "white", "red"];
  const quarter = (a: Area, main: string[], front: string) => {
    const mid = Math.atan2((a.z0 + a.z1) / 2 - C[1], (a.x0 + a.x1) / 2 - C[0]), outer: P[] = [], inner: P[] = [];
    for (let i = -40; i <= 40; i++) { const t = mid + i * 0.018, at = (l: number): P => [C[0] + Math.cos(t) * l, C[1] + Math.sin(t) * l]; if (a.has(...at(12.5)) && a.rim(...at(12.5)) > 1.15) outer.push(at(12.5)); if (a.has(...at(9.35)) && a.rim(...at(9.35)) > 1.15) inner.push(at(9.35)); }
    const grass = new Area([...outer, ...inner.reverse()]);
    turfs.push(grass);
    const kind = (x: number, z: number, e: number) => {
      const l = Math.hypot(x - C[0], z - C[1]), h = l - 13.2;
      if (Math.abs(h) < 0.42) return "";
      if (h > 0) return e < 0.36 ? "alyssum" : e < 1.15 ? drift([front, front, "violet"], x, z) : h < 0.75 ? (noise(x * 0.8, z * 0.8) > 0.5 ? "foxglove" : "") : drift(main, x, z, 0.3);
      if (l > 12.3) return noise(x * 0.7 + 3, z * 0.7) > 0.42 ? "foxglove" : "geranium";
      return grass.has(x, z) ? "" : e < 0.36 ? "alyssum" : e < 0.8 ? "violet" : drift([front, "pink"], x, z);
    };
    a.scatter(0.47, r, (x, z, e) => { const n = kind(x, z, e); if (n) put(n, x, z); }, 0.24);
    mulch.add(a, 0.8, land.height, 0.06, (x, z, e) => { const n = kind(x, z, Math.max(0.2, e)); return n ? { tint: means[n], much: 0.85 } : null; });
  };
  quarter(new Area(GARDENS[49].p), ["yellow", "yellow", "white"], "purple");
  quarter(new Area(GARDENS[51].p), ["yellow", "pink", "yellow"], "purple");
  quarter(new Area(GARDENS[47].p), ["pink", "white", "purple"], "violet");
  quarter(new Area(GARDENS[50].p), ["purple", "pink", "white"], "violet");

  const round = new Area(GARDENS[48].p), petal = (x: number, z: number, e: number) => { const l = Math.hypot(x + 0.3, z - C[1]); return l < 1.55 ? "" : e < 0.6 ? "alyssum" : e < 1.05 ? "violet" : drift(["pink", "purple"], x, z, 0.7); };
  const heap = (x: number, z: number) => land.height(x, z) + 0.2 * smooth(0.1, 0.5, round.rim(x, z));
  round.scatter(0.33, r, (x, z, e) => { const n = petal(x, z, e); if (n) put(n, x, z, { size: 0.78 + r() * 0.2, y: heap(x, z) }); }, 0.3);
  mulch.add(round, 0.4, heap, 0.05, (x, z, e) => { const n = petal(x, z, Math.max(0.2, e)); return n ? { tint: means[n], much: 0.85 } : null; });

  const far = (a: Area) => Math.hypot(Math.max(0, Math.abs((a.x0 + a.x1) / 2) - 8), 0) > 38;
  const generic = (a: Area, seed: number) => {
    const back = far(a), wide = Math.sqrt((a.x1 - a.x0) * (a.z1 - a.z0)), palette = [seasonal[seed % 5], seasonal[(seed * 3 + 1) % 5]];
    const kind = (x: number, z: number, e: number) => {
      const w = shore(x, z), n = noise(x * 0.33 + seed, z * 0.33);
      if (w < 0.75) return n > 0.62 ? "iris" : n > 0.45 ? "fern" : n > 0.32 ? "ivy" : n > 0.2 ? "reed" : "geranium";
      if (w < 1.6) return drift(["geranium", "violet", "fern", "ivy"], x, z, 0.5, seed);
      if (!back && e < 0.42) return "alyssum";
      if (!back && e < 1.25) return drift([palette[0], palette[1], "violet"], x, z, 0.34, seed);
      return drift(["ivy", "geranium", "fern", "violet", "ivy"], x, z, 0.3, seed);
    };
    a.scatter(back ? 1 : 0.52, r, (x, z, e) => { if (z > -100 || z < -291 || wet(x, z)) return; const n = kind(x, z, e), thin = e > 1.25 && r() < 0.28; if (n && !thin) put(n, x, z, back ? { size: 1.5 } : {}); }, 0.18);
    a.scatter(back ? 2 : 1.45, r, (x, z, e) => {
      if (z > -100 || z < -291 || shore(x, z) < 0.9 || wet(x, z)) return;
      if (e > 0.75) put(drift(["shrub", "bright", "rose", "spread", "shrub"], x, z, 0.4, seed + 3), x, z, { size: 0.7 + r() * 0.5 });
    }, wide > 5 ? 0.75 : 0.5);
    mulch.add(a, 0.8, land.height, 0.1, (x, z, e) => { const n = kind(x, z, Math.max(0.2, e)); return n ? { tint: means[n], much: 0.7 } : null; });
  };

  const entrance = (a: Area) => {
    const kind = (x: number, z: number, e: number) => e < 0.8 ? "stick" : e < 1.5 ? drift(["stick", "alyssum", "pinks"], x, z, 0.5, 2) : e < 2.6 ? drift(["pinks", "stick", "pinks"], x, z, 0.42, 5) : drift(["stick", "pinks", "aloe", "stick"], x, z, 0.4, 9);
    a.scatter(0.4, r, (x, z, e) => put(kind(x, z, e), x, z), 0.2);
    mulch.add(a, 0.8, land.height, 0.12, (x, z, e) => ({ tint: means[kind(x, z, Math.max(0.2, e))], much: 0.7 }));
  };
  const bank = (a: Area) => {
    const kind = (x: number, z: number) => { const w = shore(x, z), n = noise(x * 0.5, z * 0.5); return w < 0.5 ? (n > 0.78 ? "iris" : n > 0.64 ? "fern" : n > 0.4 ? "ivy" : "violet") : w < 0.95 ? (n > 0.5 ? "violet" : "ivy") : n > 0.24 ? "violet" : "geranium"; };
    a.scatter(0.37, r, (x, z) => { const n = kind(x, z), room = Math.min(...walls.map((w) => along(x, z, w))); if (wet(x, z) || bare(x, z, 0.26)) return; if (room < 0.62) put(n === "iris" || n === "fern" ? "ivy" : n, x, z, { size: 0.35 + room * 0.6 }); else { put(n, x, z, { size: n === "fern" || n === "iris" ? 0.7 + r() * 0.3 : undefined }); if (n === "violet") put("ivy", x + 0.18, z + 0.1, { size: 0.8 + r() * 0.25 }); } }, 0.1);
    a.scatter(1.35, r, (x, z, e) => { if (shore(x, z) > 1.05 && e > 0.55 && !bare(x, z, 0.8)) put(r() < 0.72 ? "rose" : "bright", x, z, { size: 0.45 + r() * 0.28 }); }, 0.5);
    mulch.add(a, 0.6, land.height, 0.04, () => ({ tint: means.ivy, much: 0.92 }));
  };
  bank(new Area(GARDENS[5].p));
  const G3 = GARDENS[3].p, tip = G3.findIndex((p) => p[1] > -130);
  bank(new Area(G3.filter((_, i) => i !== tip)));
  for (const a of [5, 3]) {
    const ring = GARDENS[a].p.filter((p) => p[1] < -200), edge: P[] = [];
    for (const p of ring) if (shore(p[0], p[1]) < 0.35 && p[1] > -228 && Math.abs(p[0]) > 4.4) edge.push(p);
    const pull = new Area(ring), inset = edge.map(([x, z]): P => { let best: P = [x, z], d = 0; for (let t = 0; t < 12; t++) { const q: P = [x + Math.cos(t * 0.5236) * 0.72, z + Math.sin(t * 0.5236) * 0.72], e = pull.has(...q) ? shore(...q) : 0; if (e > d) { d = e; best = q; } } return best; });
    for (let i = 1; i < inset.length; i++) if (Math.hypot(inset[i][0] - inset[i - 1][0], inset[i][1] - inset[i - 1][1]) < 4) line("border", [inset[i - 1], inset[i]], false);
  }

  GARDENS.forEach((g, i) => { if ([3, 5, 12, 28, 38, 47, 48, 49, 50, 51].includes(i)) return; const a = new Area(g.p); if (a.z1 > -99 || a.z0 < -293 || a.x0 > 62 || a.x1 < -64) return; generic(a, i); });

  GRASS.forEach((g, i) => { const a = new Area(g.p); if (i === 8 || i === 6) return; if (a.x0 > 28 && a.x1 > 45 && a.z0 < -150) entrance(a); else turfs.push(a); });
  for (const a of turfs) {
    const mine = wood.filter(([x, z]) => a.has(x, z)), ring = (x: number, z: number) => { let d = 9; for (const q of mine) d = Math.min(d, Math.hypot(q[0] - x, q[1] - z) + (noise(x * 1.3, z * 1.3) - 0.5) * 0.5); return d; };
    lawn.add(a, 0.7, (x, z) => land.height(x, z) + 0.022, 0.07);
    a.scatter(0.36, r, (x, z, e) => {
      const d = ring(x, z);
      if (d < 1.35) { if (d > 0.45 && r() < 0.6) put(d > 1 ? "violet" : "ivy", x, z, { size: 0.55 + r() * 0.3, y: land.height(x, z) + 0.05 }); }
      else if (e < 0.22 || r() < 0.2) put("tuft", x, z, { size: 0.5 + r() * (e < 0.22 ? 0.6 : 0.3), y: land.height(x, z) + 0.02 + smooth(0, 3, e) * 0.06 });
    }, 0.05);
  }

  FOREST.forEach((f, k) => {
    const a = new Area(f.p), kinds = k === 0 ? ["cedarA", "elm", "shadeB", "olive"] : k === 2 ? ["cedarB", "shadeA", "pineB", "cedarA", "shadeB", "elm", "cedarB"] : k === 3 ? ["shadeA", "cedarB", "shadeB", "elm", "cedarA", "shadeB"] : ["shadeA", "cedarB", "pineA", "elm", "cedarB", "shadeB", "pineB", "cedarA"], calm = k === 0 ? 0.7 : k === 3 ? 1.15 : 0.98;
    a.scatter(k === 0 ? 4.2 : 3.9, r, (x, z, e) => { if (e < 0.9 || x > EDGE || wet(x, z) || stems.some((s) => Math.hypot(s.x - x, s.z - z) < 2.2)) return; tree(kinds[Math.floor(r() * kinds.length)], x, z, calm * (0.7 + r() * 0.5), undefined, 0.62, false); }, 0.9);
    a.scatter(2.1, r, (x, z, e) => { if (!wet(x, z) && shore(x, z) > 0.8 && e < 4.4) put(e < 1.6 ? drift(["shrub", "tall", "bright", "spread"], x, z, 0.4, k) : "tall", x, z, { size: 0.65 + r() * 0.5 }); }, 0.7);
    a.scatter(0.95, r, (x, z, e) => { if (e < 2.6 && !wet(x, z) && !bare(x, z)) put(shore(x, z) < 0.8 ? drift(["fern", "iris", "ivy", "reed"], x, z, 0.5, k) : drift(["ivy", "fern", "geranium", "ivy"], x, z, 0.4, k), x, z, { size: 1.15 + r() * 0.4 }); }, 0.15);
    mulch.add(a, 1.4, (x, z) => land.height(x, z) - 0.012, 0.2, () => ({ tint: means.ivy, much: 0.75 }));
  });

  for (const w of water) walk([...w.p, w.p[0]], 0.55, (x, z, yaw) => {
    if (facing(x, z) < 0.1 || decked(x, z, 1.1)) return;
    const out = w.has(x + Math.sin(yaw) * 0.3, z + Math.cos(yaw) * 0.3) ? yaw : yaw + Math.PI;
    if (r() < 0.26 && !bare(x, z)) put("trail", x, z, { yaw: out, size: 0.55 + r() * 0.35, y: Math.min(0.02, land.height(x - Math.sin(out) * 0.2, z - Math.cos(out) * 0.2)) });
    for (const d of [0.25, 0.62]) {
      const u = x + Math.sin(out) * d, v = z + Math.cos(out) * d, room = Math.min(...walls.map((w) => along(u, v, w)));
      if (r() < 0.86 && !bare(u, v, 0.34) && keep.rim(u, v) > 2.4) put(drift(["ivy", "geranium", "ivy", "violet"], x, z, 0.5, 2), u, v, { y: -0.05 - d * 0.85, tilt: 0.85, yaw: out, size: Math.min(0.75 + r() * 0.35, room * 1.15) });
    }
    if (r() < 0.07 && !bare(x, z)) put("reed", x + Math.sin(out) * 0.55, z + Math.cos(out) * 0.55, { y: WATER_LEVEL + 0.05, size: 0.7 + r() * 0.35 });
  });
  const cling = (x: number, y: number, z: number, dx: number, dz: number, size: number) => {
    const f = land.face(x, y, z, dx, dz);
    if (!f) return;
    const yaw = Math.atan2(f.nx, f.nz);
    if (size > 0) put("climb", f.x, f.z, { y: f.y, yaw, size });
    for (let i = 0; i < 3; i++) put("moss", f.x + Math.cos(yaw) * (r() - 0.5) * 1.1, f.z - Math.sin(yaw) * (r() - 0.5) * 1.1, { y: f.y - 0.12 + (r() - 0.5) * 0.25, yaw, size: 0.45 + r() * 0.5 });
  };
  let since = 0;
  walk([...keep.p, keep.p[0]], 0.5, (x, z, yaw) => {
    since += 0.5;
    for (const side of [1, -1]) {
      const nx = Math.sin(yaw) * side, nz = Math.cos(yaw) * side;
      if (since < 3.4 || keep.has(x + nx * 0.4, z + nz * 0.4) || !wet(x + nx * 1.6, z + nz * 1.6) || Math.abs(x) < 3.4 || r() > 0.4) continue;
      since = 0;
      cling(x + nx * 1.6, WATER_LEVEL + 0.35, z + nz * 1.6, -nx, -nz, r() < 0.62 ? 0.8 + r() * 0.7 : 0);
    }
  });
  for (const [z, side, size] of [[-226.2, 1, 0.85], [-232.8, 1, 0], [-226.8, -1, 0], [-232.6, -1, 0.7], [-237.4, 1, 0]]) cling(side * 5, WATER_LEVEL + 0.3, z, -side, 0, size);
  for (const [a, b] of [[[-23.9, -220.1], [-29, -221.83]], [[-27.9, -224.9], [-22.9, -223.18]]] as [P, P][]) for (const f of [0.14, 0.34, 0.55, 0.8]) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, s = decks[3].has(a[0] + (b[0] - a[0]) / 2 + nx * 0.4, a[1] + (b[1] - a[1]) / 2 + nz * 0.4) ? -1 : 1;
    cling(a[0] + (b[0] - a[0]) * f + nx * s * 1.4, WATER_LEVEL + 0.3, a[1] + (b[1] - a[1]) * f + nz * s * 1.4, -nx * s, -nz * s, r() < 0.7 ? 0.6 + r() * 0.25 : 0);
  }
  return { tall, low, solids, lawn, mulch };
};
