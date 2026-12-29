import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import { block, minus } from "../avenue/floor";
import { linear } from "../hub/floor";
import { add, lay, sheet, type Sheet } from "../hub/mesh";
import { inside, intersect, split, type Poly } from "../hub/shape";
import { DIRT, WET } from "./shade";
import { garden, lagoon, level, planted } from "./ground";
import { DECK, EAST, GATE, houses, jungle, NORTH, PATIO, planters, plaza, shore, SOUTH, WEST, type Planter } from "./plan";

const ROCK = linear("#8d7a66"), CAP = linear("#a08d76"), MOSS = linear("#726f60"), MOSSCAP = linear("#85816f");
const wall = (s: Sheet, b: Planter) => {
  const h = b.high, face = b.wild ? MOSS : ROCK, cope = b.wild ? MOSSCAP : CAP;
  const shape: [number, number, number][] = [[-0.03, 0.001, 0.42], [0.01, 0.002, 0.6], [0, 0.16, 0.92], [0.03, h - 0.07, 0.95], [0.0, h - 0.05, 0.7], [0.015, h - 0.01, 1.02], [0.05, h, 1.1], [0.32, h, 1], [0.34, h - 0.14, 0.45]];
  const line = b.line.filter((q, i, l) => { if (!i || i === l.length - 1 || i % 2 === 0) return true; const [o, n] = [l[i - 1], l[i + 1]]; return o.nx * n.nx + o.nz * n.nz < 0.965; });
  const rows = line.map((q) => { const y0 = level(q.x, q.z); return shape.map(([t, y, g], i) => { const [p, n] = [shape[Math.max(0, i - 1)], shape[Math.min(shape.length - 1, i + 1)]], dt = n[0] - p[0], dy = n[1] - p[1], m = Math.hypot(dt, dy) || 1, on = i > 0 && i < 4; return { x: q.x + q.nx * t, z: q.z + q.nz * t, v: { y: y0 + y, n: [(-dy / m) * q.nx, dt / m, (-dy / m) * q.nz] as [number, number, number], u: q.s, v: y + t, dir: [q.nz, -q.nx] as P, edge: [0, on ? 1 : 0] as P, tint: [...(on ? face : cope).map((w) => w * g), 0.3] } }; }); });
  for (let i = 1; i < rows.length; i++) {
    const [p, q] = [rows[i - 1], rows[i]], a = line[i - 1], e = line[i], outward = (e.x - a.x) * e.nz - (e.z - a.z) * e.nx < 0;
    for (let k = 0; k < shape.length - 1; k++) { const f = [p[k], q[k], q[k + 1], p[k], q[k + 1], p[k + 1]]; for (const w of outward ? f : f.reverse()) add(s, w.x, w.z, w.v); }
  }
};

export const buildFloor = () => {
  const seam = sheet(), earth = sheet(), paving = sheet(), planks = sheet(), stone = sheet(), soil = sheet(), mark = sheet();
  const tiles: Poly[] = [], cuts = [...planters.map((b) => b.poly), ...plaza, ...shore].flatMap((p) => split(p));
  const fill = (x0: number, x1: number, z0: number, z1: number, size: number) => { const n = Math.ceil((x1 - x0) / size), m = Math.ceil((z1 - z0) / size); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) tiles.push(block(x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n, z0 + ((z1 - z0) * j) / m, z0 + ((z1 - z0) * (j + 1)) / m)); };
  fill(DECK, GATE.west, NORTH, -146.5, 7); fill(GATE.west, EAST, NORTH, GATE.z, 7); fill(PATIO.west, PATIO.east, PATIO.north, NORTH, 8); fill(DECK, GATE.west, -146.5, SOUTH, 7); fill(GATE.west, EAST, GATE.z, SOUTH, 7);
  const cover = (p: Poly) => { const m = p.reduce((q, [x, z]) => [q[0] + x / p.length, q[1] + z / p.length], [0, 0]); return jungle(m[0], m[1]); };
  const all = minus(tiles, cuts), edges = [block(DECK, -119.2, -143.2, -138.2), block(-124.2, -119.2, -149.9, -143.2), block(-119.2, -82.9, -149.9, -144.9), block(-82.9, -78, -152.8, -144.9)];
  const strip = all.flatMap((p) => edges.map((q) => intersect(p, q)).filter((q) => q.length)), rest = minus(all, edges);
  lay(seam, strip, (x, z) => ({ y: level(x, z), u: x + 300.4, v: z + 500.4, dir: [1, 0], edge: [1, 1], tint: [1, 1, 1, 1] }));
  const dirt = linear(DIRT), wet = linear(WET);
  for (const p of rest) { const wild = cover(p); lay(wild ? paving : earth, [p], (x, z) => ({ y: level(x, z), u: x + 300.4, v: z + 500.4, dir: [1, 0], edge: wild ? [1.22, 0.92] : [4.6, 4.6], tint: [...(wild ? wet : dirt), wild ? 1 : 0] })); }
  const deck: Poly[] = []; for (let z = NORTH; z < SOUTH; z += 13) deck.push(block(WEST, DECK, z, Math.min(SOUTH, z + 13)));
  lay(planks, minus(deck, cuts), (x, z) => ({ y: level(x, z), u: x + 300, v: z + 500, dir: [1, 0], edge: [3.2, 0.19], tint: [...linear("#6f6152"), 1] }));

  const beam = (x0: number, x1: number, z0: number, z1: number) => { const along = x1 - x0 > z1 - z0; lay(planks, minus([block(x0, x1, z0, z1)], cuts), (x, z) => ({ y: level(x, z) + 0.006, u: along ? x + 300 : z + 300, v: (along ? z - z0 : x - x0) + 500.08, dir: along ? [1, 0] : [0, 1], edge: [3.2, 0.19], tint: [...linear("#5f5246"), 1] })); };
  beam(GATE.west, EAST, GATE.z - 0.19, GATE.z + 0.19); beam(EAST - 0.38, EAST, GATE.z, SOUTH);

  for (const b of planters) { wall(stone, b); lay(soil, split(b.poly), (x, z) => ({ y: level(x, z) + b.high - 0.09, u: x, v: z, dir: [1, 0], tint: [1, 1, 1] })); }
  const skirt = (a: P, c: P, n: [number, number, number]) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]); for (const [e, y, u] of [[a, -2.2, 0], [c, 0, l], [c, -2.2, l], [a, -2.2, 0], [a, 0, 0], [c, 0, l]] as [P, number, number][]) add(stone, e[0], e[1], { y: level(e[0], e[1]) + y, n, u, v: y, dir: [n[2], -n[0]], edge: [0, 1], tint: [...ROCK.map((v) => v * 0.6), 0.3] }); };
  skirt([WEST, SOUTH], [WEST, NORTH], [-1, 0, 0]); skirt([WEST, NORTH], [EAST, NORTH], [0, 0, -1]); skirt([EAST, SOUTH], [WEST, SOUTH], [0, 0, 1]);

  const r = random(1849), range = (a: number, b: number) => a + (b - a) * r(), shut = (x: number, z: number) => Boolean(planted(x, z)) || garden(x, z) || lagoon(x, z) || houses.some((h) => inside(h.poly, x, z));
  const stamp = (x: number, z: number, l: number, w: number, turn: number, a: number[], alpha: number) => { const [c, n] = [Math.cos(turn), Math.sin(turn)], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: x + (c * i * l - n * j * w) / 2, z: z + (n * i * l + c * j * w) / 2, u: (i < 0 ? a[0] : a[2]) / 2048, v: 1 - (j < 0 ? a[1] : a[3]) / 2048 })); for (const k of [0, 2, 1, 0, 3, 2]) add(mark, q[k].x, q[k].z, { y: level(q[k].x, q[k].z), u: q[k].u, v: q[k].v, dir: [c, n], edge: [9, 9], tint: [1, 1, 1, alpha] }); };
  const spot = (): P => { for (;;) { const p: P = [range(DECK + 1, EAST - 1), range(-205, -98)]; if (!shut(...p)) return p; } };
  for (let i = 0; i < 70; i++) { const k = [0, 2, 3, 3][Math.floor(r() * 4)], s = range(0.5, 1.7) * (k === 3 ? 1.8 : 1); stamp(...spot(), s, s, range(0, 6.2), [k * 512, 1024, k * 512 + 512, 1536], range(0.15, 0.4)); }
  return { earth, paving, seam, planks, wall: stone, soil, mark };
};
