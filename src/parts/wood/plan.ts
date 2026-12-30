import { pace } from "../../core/pace";
import { clear as station } from "../chalet/plan";
import { F_BUILDINGS, F_FOREST, F_GARDENS, F_GRASS, F_HEDGES, F_MONORAIL, F_PARTS, F_ROOFS, F_TREES } from "../../core/fantasy-plan";
import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import type { Solid } from "../../core/types";
import { planters } from "../fair/plan";
import { FIG, GUM, OAK, PEPPER, SLIM, SPRUCE, STONE, THICK, type Card } from "../beds/screen";
import { HEDGE, type Bed } from "../grove/flowers";
import { along, Area, noise, smooth, Turf, walk } from "../grove/space";
import { hex, type Plant, type Tint } from "../grove/weave";

const STAND: Record<number, [string, number]> = {
  0: ["elm", 0.8], 1: ["pineB", 0.8], 2: ["shadeB", 0.95], 3: ["olive", 1.2], 4: ["airy", 1], 6: ["shadeA", 0.9], 7: ["elm", 0.95], 9: ["olive", 1], 10: ["elm", 0.85], 12: ["cedarA", 0.9], 13: ["pineB", 0.75], 14: ["cedarA", 0.8], 15: ["pineB", 0.6], 16: ["shadeA", 1.1], 17: ["olive", 0.9], 18: ["cedarB", 0.8], 19: ["cedarA", 0.8], 20: ["airy", 1.1],
  21: ["elm", 0.8], 22: ["airy", 0.8], 23: ["pineB", 0.6], 24: ["shadeB", 0.75], 25: ["cedarA", 0.65], 26: ["airy", 0.9], 27: ["cedarA", 0.55], 28: ["cedarA", 0.72], 29: ["cedarA", 0.6], 30: ["elm", 0.8], 31: ["elm", 0.9], 32: ["elm", 0.85], 33: ["airy", 0.95], 34: ["olive", 0.9], 44: ["airy", 0.9], 46: ["airy", 0.8], 47: ["olive", 0.6], 48: ["airy", 0.95], 49: ["cedarA", 0.6], 50: ["cedarA", 0.55], 51: ["elm", 0.75], 52: ["cedarA", 0.55],
};
const GIRTH: Record<string, number> = { shadeA: 0.32, shadeB: 0.34, airy: 0.13, elm: 0.26, olive: 0.36, cedarA: 0.24, cedarB: 0.28, pineB: 0.33 };
const BANK = [2, 8, 9, 13, 24, 25, 26, 28, 34, 108, 109, 112, 115, 119, 126, 130, 139], LINES = [2, 30, 31, 55, 56, 58, 60, 61, 66], PATCH = ["#7d8a4a", "#a65a78", "#c9a24a", "#5f7a4c", "#8f7aa8", "#b9745a", "#93a35a", "#d0b06a", "#6d8f6a", "#b0486a"].map(hex);
const TIERS: [number, P[]][] = [
  [1.55, [[-19, -360.2], [-12, -365.2], [-6, -367.4], [1.3, -367.9], [11.5, -367.5], [18, -364.6], [23.8, -359.6]]],
  [2.6, [[-25, -363], [-14, -368.6], [-6, -371], [1.3, -371.6], [12, -371.4], [20, -369.4], [27.5, -363.4]]],
  [1.9, [[-52, -358.6], [-44, -361], [-34, -360.8], [-26, -360.6], [-20.5, -360.6]]],
];
const BARE = [41, 43, 44, 136], WALLS = new Map(planters.map((q) => [q.id, q.poly as P[]]));
const inset = (p: P[], d: number): P[] => {
  const q = new Area(p).p, turn = Math.sign(q.reduce((n, a, i) => { const b = q[(i + 1) % q.length]; return n + a[0] * b[1] - b[0] * a[1]; }, 0)), whole = new Area(q);
  return q.map((b, i): P => {
    const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length], u = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, v = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1;
    const n: P = [-(b[1] - a[1]) / u, (b[0] - a[0]) / u], m: P = [-(c[1] - b[1]) / v, (c[0] - b[0]) / v], k = (turn * d) / Math.max(0.4, 1 + n[0] * m[0] + n[1] * m[1]);
    return [b[0] + (n[0] + m[0]) * k, b[1] + (n[1] + m[1]) * k];
  }).filter(([x, z]) => whole.has(x, z) && whole.rim(x, z) > d * 0.8);
};
export const hill = (x: number, z: number) => 0.45 + smooth(-368, -388, z) * (3.6 + noise(x * 0.06, z * 0.06) * 2) * (0.55 + 0.45 * smooth(32, 14, x));

type Stock = { name: Record<string, number>; near: number[] };
export const plan = async (trees: Stock, beds: Record<string, Bed>, height: (x: number, z: number) => number) => {
  const r = random(1983), tall: Plant[] = [], low: Plant[] = [], cards: Card[] = [], solids: Solid[] = [], mulch = new Turf(), lawn = new Turf(), order = Object.keys(beds), stems: { x: number; z: number; r: number }[] = [];
  const blocks = [...F_BUILDINGS.filter((_, i) => ![9, 15, 16].includes(i) && (i < 21 || i > 51)), ...F_PARTS, ...F_ROOFS.filter((_, i) => i !== 2)].map((b) => new Area(b.p)), built = (x: number, z: number, room = 0.3) => blocks.some((b) => b.has(x, z) || b.rim(x, z) < room);
  const tone = (): Tint => { const v = 0.87 + r() * 0.26, w = (r() - 0.5) * 0.12; return [v * (1 + w), v, v * (1 - w)]; };
  const tree = (name: string, x: number, z: number, size: number, y = height(x, z)) => {
    const i = trees.name[name]; tall.push({ shape: i, x, y: y - 0.04, z, yaw: r() * 6.283, size, tint: tone(), near: trees.near[i] * size });
    if (GIRTH[name]) { stems.push({ x, z, r: GIRTH[name] * size + 0.15 }); if (z > -356) solids.push({ x, z, r: GIRTH[name] * size + 0.05 }); }
  };
  const put = (name: string, x: number, z: number, size = 0.85 + r() * 0.35, y = height(x, z)) => {
    if (stems.some((s) => Math.hypot(s.x - x, s.z - z) < s.r)) return;
    if (trees.name[name] !== undefined) { tree(name, x, z, size, y); return; }
    const b = beds[name]; low.push({ shape: order.indexOf(name), x, y: y + 0.01, z, yaw: r() * 6.283, size, tint: tone(), near: b.near * size * (b.cast ? 1 : -1) });
  };
  const drift = (names: string[], x: number, z: number, wide = 0.42, slip = 0) => names[Math.floor(Math.max(0, Math.min(0.999, (noise(x * wide + slip, z * wide + 7) - 0.5) * 1.5 + 0.5)) * names.length)];
  const piece = (name: string, x: number, z: number, yaw: number, size: number) => { const b = beds[name]; low.push({ shape: order.indexOf(name), x, y: height(x, z) - 0.02, z, yaw: yaw + (r() < 0.5 ? Math.PI : 0), size, tint: tone(), near: b.near * size * (b.cast ? 1 : -1) }); };
  const edge = (a: Area, inset: number, size: number) => walk([...a.p, a.p[0]], HEDGE * size * 0.95, (x, z, yaw) => {
    const s = a.has(x + Math.sin(yaw) * 0.08, z + Math.cos(yaw) * 0.08) ? 1 : -1, u = x + Math.sin(yaw) * s * inset, v = z + Math.cos(yaw) * s * inset;
    if (a.has(u, v) && a.rim(u, v) > inset * 0.8) piece("border", u, v, yaw, size);
  });

  if (pace.due()) await pace.rest(); F_TREES.forEach(([x, z], i) => { const s = STAND[i]; if (s) tree(s[0], x, z, s[1]); });
  if (pace.due()) await pace.rest(); for (const [n, x, z, s] of [["tiers", -0.2, -297.5, 0.8], ["cone", -4.35, -301.1, 0.72], ["cone", 4.1, -301.5, 0.72], ["spiral", 13.1, -336.5, 1], ["cone", -20.2, -342.6, 0.8], ["cone", -15.8, -342.6, 0.8], ["tiers", 28.4, -327.4, 0.85], ["spiral", -22, -334.6, 0.85], ["cone", 61, -316.6, 0.8], ["tiers", 69.2, -314.4, 0.8]] as [string, number, number, number][]) { tree(n, x, z, s); stems.push({ x, z, r: 0.45 * s }); }

  if (pace.due()) await pace.rest(); const season = ["pink", "yellow", "purple", "white", "red"];
  if (pace.due()) await pace.rest(); for (const [i, g] of F_GARDENS.entries()) {
    if (pace.due()) await pace.rest();
    if (BARE.includes(i)) continue;
    const shape = inset(WALLS.get(i) ?? g.p, 0.15); if (shape.length < 3) continue;
    const a = new Area(shape), cx = (a.x0 + a.x1) / 2, cz = (a.z0 + a.z1) / 2; if (cx < -66 || cx > 76 || cz > -284 || a.z0 < -378 || a.z1 < -372) continue;
    const bank = BANK.includes(i), wide = Math.max(...a.p.map((_, k) => { const q = a.p[k], m: P = [(q[0] + cx) / 2, (q[1] + cz) / 2]; return a.has(...m) ? a.rim(...m) : 0; })), pair = [season[i % 5], season[(i * 3 + 2) % 5]];
    if (cz > -358) mulch.add(a, 1, height, 0.1, () => ({ tint: hex("#4c6037"), much: 0.55 }));
    if (!bank) {
      const boxed = wide > 0.75; if (boxed) edge(a, 0.22, 0.6);
      a.scatter(0.42, r, (x, z, e) => put(e < 0.9 ? drift([pair[0], "alyssum"], x, z, 0.5, i) : drift([pair[0], pair[1], "violet"], x, z, 0.4, i), x, z), boxed ? 0.55 : 0.2);
      continue;
    }
    const front = cz > -348;
    if (front) edge(a, 0.24, 0.66);
    a.scatter(0.85, r, (x, z, e) => { if (!built(x, z, 0.1)) put(front && e < 1.1 ? drift([pair[0], "geranium", pair[1]], x, z, 0.35, i) : drift(["ivy", "fern", "geranium", "ivy"], x, z, 0.4, i), x, z, 0.95 + r() * 0.45); }, front ? 0.55 : 0.25);
    a.scatter(1.5, r, (x, z, e) => { if (e > 0.8 && !TIERS.some(([s, p]) => along(x, z, p) < s * 0.9) && !built(x, z, 0.5)) put(e > 1.7 ? drift(["tall", "shrub", "tall"], x, z, 0.4, i) : drift(["bright", "shrub", "rose", "spread"], x, z, 0.5, i), x, z, 0.62 + r() * 0.45); }, 0.8);
  }
  if (pace.due()) await pace.rest(); for (const i of LINES) { const p = F_HEDGES[i].p, name = i === 66 || i === 2 || i === 61 ? "border" : "hedge", size = name === "hedge" ? 1 : 1.5; walk(p, HEDGE * size * 0.96, (x, z, yaw) => piece(name, x, z, yaw, size)); }
  if (pace.due()) await pace.rest(); for (const [size, p] of TIERS) walk(p, HEDGE * size * 0.9, (x, z, yaw) => { const b = beds.screen, s = size * (0.97 + r() * 0.06); low.push({ shape: order.indexOf("screen"), x, y: hill(x, z) - 0.1, z, yaw: yaw + (r() < 0.5 ? Math.PI : 0), size: s, tint: tone(), near: b.near * size * (size > 2 ? 0.9 : 1) }); });
  if (pace.due()) await pace.rest(); for (const i of [1, 2, 3]) { const a = new Area(inset(i === 3 ? WALLS.get(1003) ?? F_GRASS[i].p : F_GRASS[i].p, 0.15)); lawn.add(a, 0.7, (x, z) => height(x, z) + 0.02, 0.06); a.scatter(0.42, r, (x, z, e) => { if (e < 0.25 || r() < 0.2) put("tuft", x, z, 0.5 + r() * 0.5); }, 0.06); }

  if (pace.due()) await pace.rest(); const ground = new Area([[-78, -372], [-30, -367], [20, -367], [28, -366], [58, -368], [80, -372], [84, -414], [-84, -414]]), woods = F_FOREST.map((f) => new Area(f.p));
  if (pace.due()) await pace.rest(); mulch.add(ground, 3.4, hill, 0.2, (x, z) => ({ tint: hex(noise(x * 0.2, z * 0.2) > 0.5 ? "#4f6438" : "#5b6d3c"), much: 0.95 }));
  if (pace.due()) await pace.rest(); F_GARDENS.forEach((g, i) => { const a = new Area(g.p); if (a.x0 < -24 || a.x1 > 24 || a.z1 > -376 || a.z0 < -392) return; mulch.add(a, 0.9, (x, z) => hill(x, z) + 0.3, 0.1, () => ({ tint: PATCH[(i * 7) % PATCH.length], much: 1 })); });
  if (pace.due()) await pace.rest(); ground.scatter(3.1, r, (x, z) => { if (z > -382 && !built(x, z, 0.6)) put(drift(["tall", "shrub", "bright", "tall"], x, z, 0.2), x, z, 0.8 + r() * 0.5, hill(x, z)); }, 0.6);
  if (pace.due()) await pace.rest(); ([["pineB", -33, -374, 1], ["cedarB", -20, -379, 0.95], ["shadeA", -9, -384, 1.1], ["pineB", 3, -386, 1.05], ["elm", 14, -380, 1], ["cedarB", 24, -374, 0.9], ["shadeB", 35, -372, 0.95], ["pineB", 47, -380, 0.9], ["shadeA", 60, -374, 1.1], ["pineB", 70, -372, 0.95], ["cedarB", 66, -362.5, 0.8], ["shadeA", -48, -362, 1], ["pineB", -58, -358, 0.95]] as [string, number, number, number][]).forEach(([n, x, z, s]) => tree(n, x, z, s, z > -366 ? height(x, z) : hill(x, z)));

  if (pace.due()) await pace.rest(); const clear = (x: number, z: number, half: number) => F_MONORAIL.every((m) => along(x, z, m.p) > half + 1.4) && !built(x, z, 0.8 + half * 0.4);
  if (pace.due()) await pace.rest(); const belt = (x0: number, x1: number, z0: number, z1: number, scale: number, ok: (x: number, z: number, half: number) => boolean) => {
    const a = new Area([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]), of = (list: number[], x: number, z: number, slip: number) => list[Math.floor(Math.max(0, Math.min(0.999, (noise(x * 0.12 + slip, z * 0.12 + 3) - 0.5) * 1.7 + 0.5 + (r() - 0.5) * 0.4)) * list.length)];
    const card = (x: number, z: number, cell: number, high: number) => { const h = high * scale; if (ok(x, z, h * [0.12, 0.1, 0.32, 0.36, 0.14, 0.12, 0.28, 0.66][cell])) cards.push({ x, y: (z < -367 ? hill(x, z) : 0.5) - 0.25, z, cell, high: h, tone: (0.8 + r() * 0.36) * (cell === PEPPER ? 0.72 : cell === THICK ? 0.85 : 1) }); };
    a.scatter(3.6, r, (x, z) => { if (r() < 0.55) card(x, z, THICK, 2.6 + r() * 3.2); }, 0.2);
    a.scatter(5.6, r, (x, z) => card(x, z, of([OAK, FIG, PEPPER, OAK, FIG], x, z, 0), 7.5 + r() * 5), 0.2);
    a.scatter(6.8, r, (x, z) => { if (noise(x * 0.09 + 40, z * 0.09) > 0.4) card(x, z, of([GUM, SPRUCE, SLIM, STONE, GUM, SPRUCE], x, z, 60), 12.5 + r() * 7); }, 0.2);
  };
  if (pace.due()) await pace.rest(); belt(-112, 108, -432, -386, 1, clear);
  if (pace.due()) await pace.rest(); belt(-112, -62, -386, -336, 1, (x, z, half) => clear(x, z, half) && (z < -350 || x < -72));
  if (pace.due()) await pace.rest(); belt(-108, -72, -336, -262, 1, clear);
  if (pace.due()) await pace.rest(); belt(76, 112, -386, -322, 0.9, (x, z, half) => clear(x, z, half) && station(x, z, half * 0.6));
  if (pace.due()) await pace.rest(); belt(70, 82, -322, -284, 0.55, (x, z, half) => woods[5].has(x, z) && clear(x, z, half * 0.4) && station(x, z, half * 0.6));
  if (pace.due()) await pace.rest(); belt(-52, -44, -380, -358, 0.8, clear);
  // the strip between the last kerb and the railing (-44…-30, -350) let a scooter out behind the park: grown shut with a hedge, and so is the slit beside the gate post
  for (const [size, p] of [[1.15, [[-44.2, -350], [-41.5, -348.95], [-37, -348.8], [-33.2, -349.3], [-30.4, -350.6]]], [0.8, [[-54.75, -338.3], [-54.3, -337.3]]]] as [number, P[]][]) walk(p, HEDGE * size * 0.8, (x, z, yaw) => piece("hedge", x, z, yaw, size));
  // nobody laid ground beside the petrol cars' platform nor along the lagoon path: the sky showed through
  const verge = new Turf();
  for (const p of [[[201.4, -317.4], [253.4, -317.4], [253.4, -309.6], [201.4, -309.6]], [[247.6, -309.7], [253.4, -309.7], [253.4, -238], [247.6, -238]]] as P[][]) verge.add(new Area(p), 2, () => -0.12, 0.02);
  return { tall, low, cards, solids, mulch, lawn, verge };
};
