import { F_PAVING, F_SEATING } from "../../core/fantasy-plan";
import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import { annulus, block, minus } from "../avenue/floor";
import { linear } from "../hub/floor";
import { add, lay, sheet, type Sheet } from "../hub/mesh";
import { inside, intersect, split, type Poly } from "../hub/shape";
import { open } from "../hub/plan";
import { level, planted } from "./ground";
import { CAROUSEL, CUPS, EAST, FLYER, houses, NORTH, planters, SOUTH, WEST, type Planter } from "./plan";

const BLOCKS = linear("#93806f"), COPE = linear("#a69785"), KERB = linear("#8b877e");
const wall = (s: Sheet, b: Planter) => {
  const { high: h, stone } = b, broad = stone ? 0.34 : 0.17, face = stone ? BLOCKS : KERB, cope = stone ? COPE : KERB;
  const shape: [number, number, number][] = stone ? [[-0.045, 0.002, 0.5], [0.03, 0.002, 0.62], [0.03, 0.2, 0.92], [0.03, h - 0.085, 0.9], [-0.025, h - 0.08, 0.6], [-0.035, h - 0.015, 1.02], [-0.015, h, 1.12], [broad, h, 1.05], [broad, h - 0.14, 0.5]] : [[-0.045, 0.002, 0.5], [0, 0.002, 0.6], [0.006, h - 0.025, 0.95], [0.03, h, 1.06], [broad, h, 0.95], [broad, h - 0.1, 0.4]];
  const line = b.line.filter((q, i, l) => { if (!i || i === l.length - 1 || i % 2 === 0) return true; const [o, n] = [l[i - 1], l[i + 1]]; return o.nx * n.nx + o.nz * n.nz < 0.98; });
  const rows = line.map((q) => { const y0 = level(q.x, q.z); return shape.map(([t, y, g], i) => { const [p, n] = [shape[Math.max(0, i - 1)], shape[Math.min(shape.length - 1, i + 1)]], dt = n[0] - p[0], dy = n[1] - p[1], m = Math.hypot(dt, dy) || 1, on = stone && i > 0 && i < 4; return { x: q.x + q.nx * t, z: q.z + q.nz * t, v: { y: y0 + y, n: [(-dy / m) * q.nx, dt / m, (-dy / m) * q.nz] as [number, number, number], u: q.s, v: y + t, dir: [q.nz, -q.nx] as P, edge: [0, on ? 1 : 0] as P, tint: [...(on ? face : cope).map((w) => w * g), 0.3] } }; }); });
  for (let i = 1; i < rows.length; i++) {
    const [p, q] = [rows[i - 1], rows[i]], a = line[i - 1], e = line[i], outward = (e.x - a.x) * e.nz - (e.z - a.z) * e.nx < 0;
    for (let k = 0; k < shape.length - 1; k++) { const f = [p[k], q[k], q[k + 1], p[k], q[k + 1], p[k + 1]]; for (const w of outward ? f : f.reverse()) add(s, w.x, w.z, w.v); }
  }
};

export const buildFloor = () => {
  const paving = sheet(), setts = sheet(), stone = sheet(), soil = sheet(), mark = sheet();
  const tiles: Poly[] = [];
  for (let x = WEST; x < EAST; x += 13.55) for (let z = SOUTH; z > NORTH; z -= 11) tiles.push(block(x, Math.min(EAST, x + 13.55), z - 11, z));
  for (let x = 55; x < 61; x += 1.5) for (let z = SOUTH; z > -303; z -= 2.2) tiles.push(block(x, x + 1.5, z - 2.2, z));
  const fine = block(55, 61, -303, SOUTH), whole = tiles.flatMap((p, i) => (i < 60 ? minus([p], [fine]) : [p]));
  let rest = minus(whole, planters.flatMap((b) => split(b.poly)));
  const pull = (zone: Poly[]): Poly[] => { const got = rest.flatMap((p) => zone.map((q) => intersect(p, q)).filter((q) => q.length)); rest = minus(rest, zone); return got; };
  const flat = (s: Sheet, pieces: Poly[], o: { tint: string; size: P; turn?: number; flag?: number; gain?: number }) => { const t = o.turn ?? 0, [c, n] = [Math.cos(t), Math.sin(t)], tint = linear(o.tint).map((v) => v * (o.gain ?? 1)); lay(s, pieces, (x, z) => ({ y: level(x, z), u: x * c + z * n + 300.4, v: -x * n + z * c + 500.4, dir: [c, n], edge: o.size, tint: [...tint, o.flag ?? 0] })); };
  const round = (pieces: Poly[], c: P, tint: string, size: P) => { for (const p of pieces) { const m = p.reduce((q, [x, z]) => [q[0] + x / p.length, q[1] + z / p.length], [0, 0]), a = Math.atan2(m[0] - c[0], c[1] - m[1]), k = Math.PI / 32, b = Math.floor(a / k) * k + k / 2, dir: P = [Math.cos(b), Math.sin(b)], r = Math.hypot(m[0] - c[0], m[1] - c[1]); lay(paving, [p], (x, z) => ({ y: level(x, z), u: (x - c[0]) * dir[0] + (z - c[1]) * dir[1] + b * r + 100, v: (x - c[0]) * -dir[1] + (z - c[1]) * dir[0] + 50, dir, edge: size, tint: [...linear(tint), 0] })); } };

  flat(paving, pull(annulus(CAROUSEL.c, 0, CAROUSEL.r, 48)), { tint: "#6d6660", size: [1.83, 1.83] });
  flat(paving, pull(annulus(FLYER.c, 0, FLYER.r, 48)), { tint: "#70737a", size: [1.83, 1.83] });
  flat(paving, pull(annulus(CUPS.c, 0, CUPS.r, 48)), { tint: "#6f6a70", size: [1.83, 1.83] });
  round(pull(annulus(FLYER.c, FLYER.r, FLYER.r + 1.5, 64)), FLYER.c, "#7a5247", [0.2, 0.1]);
  round(pull(annulus(CUPS.c, CUPS.r, CUPS.r + 0.5, 64)), CUPS.c, "#8a8390", [0.5, 0.5]);
  const brick = [2, 3, 4, 5, 7].flatMap((i) => split(open(F_PAVING[i].p)));
  flat(paving, pull(brick), { tint: "#74524a", size: [0.21, 0.105], flag: 1, turn: 0.5 });
  flat(setts, pull([1].flatMap((i) => split(open(F_PAVING[i].p)))), { tint: "#ffffff", size: [1, 1], gain: 1.15 });
  flat(paving, pull([block(-14, 9, -296, SOUTH)]), { tint: "#77716b", size: [0.84, 0.44], flag: 1 });
  flat(setts, pull([...annulus(CAROUSEL.c, 0, 24.5, 48)].map((p) => p.map(([x, z]): P => [x, Math.min(SOUTH - 4, Math.max(-330.5, z))]))), { tint: "#ffffff", size: [1, 1] });
  flat(paving, pull(F_SEATING.slice(0, 2).flatMap((q) => split(open(q.p)))), { tint: "#8a7a6a", size: [0.92, 0.61], flag: 1, turn: 0.18 });
  flat(paving, pull([block(WEST, 24, NORTH, -330.5)]), { tint: "#6c6864", size: [2.75, 2.75], turn: 0.08 });
  flat(paving, pull([block(40, EAST, -345, -302)]), { tint: "#69655f", size: [2.4, 2.4], turn: -0.12 });
  flat(paving, rest, { tint: "#6c665f", size: [2.75, 2.75], turn: 0.05 });

  for (const b of planters) { wall(stone, b); lay(soil, split(b.poly), (x, z) => ({ y: level(x, z) + b.high - 0.09, u: x, v: z, dir: [1, 0], tint: [1, 1, 1] })); }
  const skirt = ([a, c]: [P, P], n: [number, number, number]) => { const l = Math.hypot(c[0] - a[0], c[1] - a[1]), m = Math.ceil(l / 1.5), at = (i: number): P => [a[0] + ((c[0] - a[0]) * i) / m, a[1] + ((c[1] - a[1]) * i) / m]; for (let i = 0; i < m; i++) { const [p, q] = [at(i), at(i + 1)], s = l / m; for (const [e, y, u] of [[p, -0.8, 0], [q, 0, s], [q, -0.8, s], [p, -0.8, 0], [p, 0, 0], [q, 0, s]] as [P, number, number][]) add(stone, e[0], e[1], { y: level(e[0], e[1]) + y, n, u, v: y, dir: [n[2], -n[0]], edge: [0, 0], tint: [...KERB.map((v) => v * 0.7), 0.3] }); } };
  skirt([[WEST, NORTH], [EAST, NORTH]], [0, 0, -1]); skirt([[EAST, NORTH], [EAST, SOUTH]], [1, 0, 0]); skirt([[WEST, SOUTH], [WEST, NORTH]], [-1, 0, 0]);

  const r = random(1983), range = (a: number, b: number) => a + (b - a) * r(), shut = (x: number, z: number) => planted(x, z) || houses.some((h) => inside(h, x, z)) || [CAROUSEL, FLYER, CUPS].some(({ c, r: q }) => Math.hypot(x - c[0], z - c[1]) < q + 0.6);
  const stamp = (x: number, z: number, l: number, w: number, turn: number, a: number[], alpha: number, iron = false) => { const [c, n] = [Math.cos(turn), Math.sin(turn)], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: x + (c * i * l - n * j * w) / 2, z: z + (n * i * l + c * j * w) / 2, u: (i < 0 ? a[0] : a[2]) / 2048, v: 1 - (j < 0 ? a[1] : a[3]) / 2048 })); for (const k of [0, 2, 1, 0, 3, 2]) add(mark, q[k].x, q[k].z, { y: level(q[k].x, q[k].z), u: q[k].u, v: q[k].v, dir: [c, n], edge: [iron ? 0 : 9, 9], tint: [1, 1, 1, alpha] }); };
  const AREAS = [[-22, 20, -334, -296], [-52, 24, -348, -331], [24, 74, -339, -332], [43, 75, -335, -308]];
  const spot = (): P => { for (;;) { const [a, b, c, d] = AREAS[Math.floor(r() * 4)], p: P = [range(a, b), range(c, d)]; if (!shut(...p)) return p; } };
  for (let i = 0; i < 70; i++) { const k = Math.floor(r() * 4), s = range(0.5, 1.7) * (k === 3 ? 1.8 : 1); stamp(...spot(), s, s, range(0, 6.2), [k * 512, 1024, k * 512 + 512, 1536], range(0.3, 0.75)); }
  for (let i = 0; i < 34; i++) stamp(...spot(), range(1.2, 3.2), range(0.06, 0.13), range(0, 3.1), [0, 194, 2040, 318], range(0.3, 0.7));
  for (let i = 0; i < 160; i++) { const k = Math.floor(r() * 4), x = 512 + (k % 2) * 256, y = 1536 + (k >> 1) * 256, s = range(0.028, 0.06); stamp(...spot(), s, s, range(0, 6.2), [x, y, x + 256, y + 256], range(0.4, 0.9)); }
  for (const [x, z] of [[-15.4, -322], [14.6, -326.5], [-8, -333.6], [22, -334], [44.6, -335.4], [-36, -344.6]] as P[]) if (!shut(x, z)) stamp(x, z, 0.72, 0.72, x, [0, 512, 512, 1024], 1, true);
  for (const [x, z] of [[-12.6, -304.5], [13.4, -309], [34, -336], [-24, -341.6], [44, -326]] as P[]) if (!shut(x, z)) stamp(x, z, 0.76, 0.57, 0, [518, 578, 1018, 958], 1, true);
  return { paving, setts, wall: stone, soil, mark };
};
