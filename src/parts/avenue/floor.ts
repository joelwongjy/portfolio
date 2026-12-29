import type { P } from "../../core/plan";
import { T_BUILDINGS } from "../../core/tomorrow-plan";
import { random } from "../../core/tools";
import { add, lay, sheet, type Sheet, type Vertex } from "../hub/mesh";
import { along, linear, ORBIT, polar as turned, SLATE, CLAY } from "../hub/floor";
import { area, at, ccw, grid, inside, intersect, ribbon, split, subtract, type Poly, type Station } from "../hub/shape";
import { inLagoon, LAGOON_DEEP, level, planted, taken } from "./ground";
import { ARCS_AT, LAGOON, planters, type Planter, ponds, POOLS, RING, shared, SQUARE, WEST } from "./plan";

const bounds = (p: Poly) => { let [a, b, c, d] = [1e9, 1e9, -1e9, -1e9]; for (const [x, z] of p) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };
const meet = (a: number[], b: number[]) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const near = (list: Poly[]) => { const boxes = list.map(bounds); return (p: Poly) => { const b = bounds(p); return list.filter((_, i) => meet(b, boxes[i])); }; };
export const minus = (pieces: Poly[], cuts: Poly[]) => { const find = near(cuts); return pieces.flatMap((p) => subtract([p], find(p))); };
export const block = (x0: number, x1: number, z0: number, z1: number): Poly => ccw([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
export const spoke = (c: P, a: number, r: number): P => [c[0] + Math.sin(a) * r, c[1] - Math.cos(a) * r];
export const annulus = (c: P, r0: number, r1: number, n: number, from = 0, to = Math.PI * 2): Poly[] => Array.from({ length: n }, (_, i) => { const [p, q] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]; return ccw(r0 < 0.01 ? [c, spoke(c, q, r1), spoke(c, p, r1)] : [spoke(c, p, r0), spoke(c, q, r0), spoke(c, q, r1), spoke(c, p, r1)]); });

type Pave = { tint: number[]; size: P; flag?: number; turn?: number; off?: P };
const lay2 = (s: Sheet, pieces: Poly[], o: Pave) => {
  const [c, n] = [Math.cos(o.turn ?? 0), Math.sin(o.turn ?? 0)], [u, v] = o.off ?? [200.4, 400.4];
  lay(s, pieces, (x, z): Vertex => ({ y: level(x, z), u: x * c + z * n + u, v: -x * n + z * c + v, dir: [c, n], edge: o.size, tint: [...o.tint, o.flag ?? 0] }));
};
const polar = (s: Sheet, pieces: Poly[], c: P, tint: number[], size: P, flag = 0) => turned(s, pieces, c, [...tint, flag], size, level);

const GLAZE = linear("#43566c"), MINT = linear("#a9bcb2"), BUFF = linear("#a18a72"), CURB = linear("#8a877f"), COPE = linear("#52657e");
const wall = (s: Sheet, b: Planter) => {
  const { high: h } = b, curb = b.style === "kerb", tint = curb ? CURB : b.style === "mint" ? MINT : b.style === "tan" ? BUFF : GLAZE, cope = curb ? CURB : b.style === "mint" ? MINT : b.style === "tan" ? BUFF : COPE, broad = curb ? 0.18 : 0.3;
  const shape: [number, number, number][] = curb ? [[-0.012, 0.001, 0.6], [0, 0.002, 0.6], [0.006, h - 0.025, 0.95], [0.03, h, 1.05], [broad, h, 0.95], [broad, h - 0.12, 0.4]] : [[-0.012, 0.001, 0.5], [0.05, 0.002, 0.5], [0.05, 0.1, 0.62], [0.02, h * 0.55, 0.9], [0.0, h - 0.13, 0.95], [-0.03, h - 0.1, 1], [-0.03, h - 0.03, 1.08], [0.0, h, 1.12], [broad, h, 1], [broad, h - 0.2, 0.4]];
  const line = b.line.filter((q, i, l) => { if (!i || i === l.length - 1 || i % 2 === 0) return true; const [o, n] = [l[i - 1], l[i + 1]]; return o.nx * n.nx + o.nz * n.nz < 0.985; });
  let run = 0;
  const rows = line.map((q: Station) => { run = q.s; return shape.map(([t, y, g], i) => { const [p, n] = [shape[Math.max(0, i - 1)], shape[Math.min(shape.length - 1, i + 1)]], dt = n[0] - p[0], dy = n[1] - p[1], m = Math.hypot(dt, dy) || 1, c = !curb && i > 4 ? cope : tint; return { x: q.x + q.nx * t, z: q.z + q.nz * t, v: { y, n: [(-dy / m) * q.nx, dt / m, (-dy / m) * q.nz] as [number, number, number], u: run, v: y * 1.3 + t * 1.3, dir: [q.nz, -q.nx] as P, tint: [...c.map((w) => w * g), b.style === "kerb" ? 0.3 : 0.95] } }; }); });
  for (let i = 1; i < rows.length; i++) {
    const [p, q] = [rows[i - 1], rows[i]], a = line[i - 1], e = line[i], outward = (e.x - a.x) * e.nz - (e.z - a.z) * e.nx < 0;
    for (let k = 0; k < shape.length - 1; k++) { const f = [p[k], q[k], q[k + 1], p[k], q[k + 1], p[k + 1]]; for (const w of outward ? f : f.reverse()) add(s, w.x, w.z, w.v); }
  }
};

const COURSE = 0.4, SETT = linear("#5b5b5a"), DRAINS: [number, number, number][] = [[93, 150, -234.4], [150, 199, -231.2]];
const halls: Poly[] = [17, 18, 20, 39, 40].map((i) => T_BUILDINGS[i].p);

export const buildFloor = () => {
  const paving = sheet(), stone = sheet(), soil = sheet();
  const beds = planters.flatMap((b) => split(b.poly)), old = shared.flatMap((p) => split(p)), pond = ponds.flatMap((p) => split(p)), pools = POOLS.flatMap((p) => split(p)), lagoon = split(LAGOON);
  const tiles: Poly[] = [];
  for (let x = WEST; x < WEST + 6; x += 3) for (let z = -131; z > -292; z -= 3) tiles.push(block(x, x + 3, Math.max(-292, z - 3), z));
  tiles.push(block(WEST, 73, -131, -9.4));
  for (let x = WEST + 6; x < 73; x += 12) tiles.push(block(x, 73, -292, -131));
  for (let x = 73; x < 216; x += 13) for (let z = -310.6; z < -9.4; z += 12.05) tiles.push(block(x, x + 13 > 215 ? 216.6 : x + 13, z, z + 12.05));
  tiles.push(block(216.6, 247.6, -310.6, -237.4));
  let rest = minus(tiles, [...beds, ...old, ...pond, ...pools, ...lagoon]);
  const pull = (zone: Poly[]): Poly[] => { const find = near(zone), got = rest.flatMap((p) => find(p).map((q) => intersect(p, q)).filter((q) => q.length)); rest = minus(rest, zone); return got; };

  const [terra, tan, blue, warm, stamped, slate] = [CLAY, "#8f7d6c", "#6b7074", "#78736c", "#6e6a66", "#7d7c7a"].map(linear);
  polar(paving, pull(annulus(ORBIT, 11.4, 13.6, 64)), ORBIT, terra, [1.83, 1.83]);
  const back = [block(WEST, 62.5, -131, -9), block(62.5, 86, -128, -9), block(86, 140, -84, -9), block(140, 217, -80, -9), block(203, 248, -311, -9), block(199, 217, -190, -9), block(WEST, 248, -311, -297), block(178, 248, -297, -262)];
  const wild = pull(back);
  lay(soil, wild, (x, z) => ({ y: level(x, z) - 0.02, u: x, v: z, dir: [1, 0], tint: [1, 1, 1] }));

  // a course of dark setts round every planter: each piece loses what the one before it already covers
  for (const b of planters) {
    const l = b.line.filter((_, i, a) => i % 2 === 0 || i === a.length - 1), find = along(l), done: Poly[] = [];
    for (const p of ribbon(l, -COURSE, 0)) done.push(...subtract([p], done));
    for (const p of pull(done)) lay(paving, [p], (x, z): Vertex => { const { s, l: t, dir } = find(x, z); return { y: level(x, z), u: s + 200, v: t + 400 * COURSE, dir: [dir[1], -dir[0]], edge: [0.305, COURSE], tint: [...SETT, 0] }; });
  }

  const C = SQUARE, half = 0.185;
  polar(paving, pull(annulus(C, 0, 5.4, 32)), C, slate, [1.5, 1.35]);
  for (const a of ARCS_AT) polar(paving, pull(annulus(C, 5.4, RING[0], 3, a + Math.PI / 4 - half, a + Math.PI / 4 + half)), C, slate, [1.5, 3.05]);
  polar(paving, pull(annulus(C, 5.4, RING[0], 64)), C, terra, [2.3, 3.05]);
  polar(paving, pull(annulus(C, RING[0], RING[1], 96)), C, linear("#6d635a"), [0.105, 0.34]);
  const wedges = Array.from({ length: 8 }, (_, i): Poly => { const a = ARCS_AT[0] + ((i + 0.5) / 8) * Math.PI * 2; return ccw([spoke(C, a, RING[1] + 1.3), spoke(C, a + 0.24, 24), spoke(C, a, 25), spoke(C, a - 0.24, 24)]); });
  lay2(paving, pull(wedges), { tint: linear("#87857f"), size: [0.92, 0.92], turn: 0.4 });
  for (let i = 0; i < 8; i++) { const a = ARCS_AT[0] + (i / 8) * Math.PI * 2; polar(paving, pull(annulus(C, RING[1], 24, 8, a - Math.PI / 8, a + Math.PI / 8)), C, i % 2 ? terra : tan, [3.2, 3.05]); }

  const bands: Poly[] = [];
  for (let i = 0; i < 5; i++) { const x = 84 + i * 13.5, s = i % 2 ? 1 : -1; bands.push(ccw([[x, -196], [x + 2.6, -196], [x + 2.6 + s * 9, -154], [x + s * 9, -154]])); }
  const lane = [block(73, 150, -196, -154)];
  const inLane = (l: Poly[]) => l.flatMap((p) => lane.map((q) => intersect(p, q)).filter((q) => q.length));
  lay2(paving, pull(inLane(bands)), { tint: terra, size: [1.3, 2.6], turn: 0.21 });
  lay2(paving, pull([block(73, 150, -174.6, -169.4)]), { tint: linear("#6a625c"), size: [1.83, 1.3] });
  lay2(paving, pull(lane), { tint: blue, size: [2.75, 3.05] });

  // the wide floors: a slot drain down the middle in a pale margin, and narrow bands that divide them up
  for (const [x0, x1, z] of DRAINS) { lay2(paving, pull([block(x0, x1, z - 0.29, z + 0.29)]), { tint: linear("#8a877e"), size: [1.22, 0.58], off: [200, 0.29 - z + 58] }); }
  const band = (x0: number, x1: number, z0: number, z1: number) => { const long = x1 - x0 > z1 - z0; lay2(paving, pull([block(x0, x1, z0, z1)]), { tint: SETT, size: [0.61, 0.305], turn: long ? 0 : Math.PI / 2, off: long ? [200, 61 - z0] : [600, 61 + x0] }); };
  for (const x of [100.65, 109.8, 118.95, 128.1, 137.25, 146.4]) band(x, x + 0.305, -243, -226);
  for (const x of [159.2, 168.35, 177.5, 186.65]) band(x, x + 0.305, -240, -178);
  for (const z of [-221.9, -212.75, -203.6, -194.45, -185.3]) band(150, 203, z, z + 0.305);
  lay2(paving, pull([block(150, 203, -240, -178)]), { tint: stamped, size: [0.92, 0.61], flag: 1, turn: 0.12 });
  lay2(paving, pull([block(93, 150, -243, -226)]), { tint: warm, size: [1.83, 1.83], turn: -0.02 });
  lay2(paving, pull([block(WEST, 73, -311, -224)]), { tint: linear("#76716a"), size: [1.83, 1.83], turn: 0.25, off: [207, 407] });
  lay2(paving, pull([block(WEST, 73, -224, -9)]), { tint: linear(SLATE), size: [1.83, 1.83], turn: 0.42 });
  lay2(paving, rest, { tint: warm, size: [2.4, 2.4] });

  for (const b of planters) {
    wall(stone, b);
    lay(soil, split(b.poly), (x, z) => ({ y: b.high - 0.06, u: x, v: z, dir: [1, 0], tint: [1, 1, 1] }));
  }
  const rim = (poly: Poly, deep: number, shade: (p: P) => number[]) => {
    const p = area(poly) < 0 ? [...poly].reverse() : poly;
    let s = 0;
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], tint = shade([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n: [number, number, number] = [-(b[1] - a[1]) / l, 0, (b[0] - a[0]) / l];
      const f: [P, number][] = [[a, 0], [b, deep], [b, 0], [a, 0], [a, deep], [b, deep]];
      for (const [q, y] of f) add(stone, q[0], q[1], { y, n, u: q === a ? s : s + l, v: y, dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], tint: [...tint.map((w) => w * (y < 0 ? 0.55 : 0.9)), 0.4] });
      s += l;
    });
  };
  const [curb, bank, damp] = ["#85806f", "#604836", "#2a1f18"].map(linear);
  rim(LAGOON, LAGOON_DEEP, ([x, z]) => (Math.hypot(x - 180.3, z + 279.9) < 7 ? damp : x > 184 || z < -262 ? bank : curb));
  POOLS.forEach((p) => rim(p, -0.6, () => curb));
  lay(soil, pools, (x, z) => ({ y: -0.6, u: x, v: z, dir: [1, 0], tint: [1, 1, 1] }));
  lay(soil, grid(lagoon, 30), (x, z) => ({ y: LAGOON_DEEP, u: x, v: z, dir: [1, 0], tint: [1, 1, 1] }));
  const mark = sheet(), r = random(1967), range = (a: number, b: number) => a + (b - a) * r();
  const stamp = (x: number, z: number, l: number, w: number, turn: number, a: [number, number, number, number], o: { alpha?: number; iron?: boolean; shade?: number } = {}) => {
    const [c, n] = [Math.cos(turn), Math.sin(turn)], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => ({ x: x + (c * i * l - n * j * w) / 2, z: z + (n * i * l + c * j * w) / 2, u: (i < 0 ? a[0] : a[2]) / 2048, v: 1 - (j < 0 ? a[1] : a[3]) / 2048 })), t = o.shade ?? 1;
    for (const k of [0, 2, 1, 0, 3, 2]) add(mark, q[k].x, q[k].z, { y: level(q[k].x, q[k].z), u: q[k].u, v: q[k].v, dir: [c, n], edge: [o.iron ? 0 : 9, 9], tint: [t, t, t, o.alpha ?? 1] });
  };
  const closed = [...halls, [[148.6, -119.6], [178, -108], [178, -78], [135, -78]] as Poly], clear = (x: number, z: number) => !planted(x, z) && !taken(x, z) && !inLagoon(x, z) && !closed.some((p) => inside(p, x, z));
  const AREAS: [number, number, number, number, number][] = [[56, 73, -196, -156, 3], [73, 150, -181, -165, 6], [150, 196, -160, -112, 5], [152, 198, -238, -180, 6], [74, 160, -240, -231, 4]], sum = AREAS.reduce((n, a) => n + a[4], 0);
  const spot = (): P => { for (;;) { let k = r() * sum, i = 0; while ((k -= AREAS[i][4]) > 0) i++; const [a, b, c, d] = AREAS[i], p: P = [range(a, b), range(c, d)]; if (clear(...p)) return p; } };
  for (let i = 0; i < 80; i++) { const k = [0, 2, 3, 3][Math.floor(r() * 4)], s = range(0.5, 1.7) * (k === 3 ? 1.8 : 1); stamp(...spot(), s, s, range(0, 6.2), [k * 512, 1024, k * 512 + 512, 1536], { alpha: range(0.15, 0.42) }); }
  for (let i = 0; i < 26; i++) { const l = range(1.4, 3.6); stamp(...spot(), l, range(0.13, 0.2), range(0, 3.1), [0, 194, 2040, 318], { alpha: range(0.35, 0.8) }); }
  for (let i = 0; i < 24; i++) stamp(...spot(), range(1.2, 3), range(0.05, 0.11), range(0, 3.1), [0, 322, 2040, 446], { alpha: range(0.15, 0.4) });
  for (let i = 0; i < 150; i++) { const k = Math.floor(r() * 4), x = 512 + (k % 2) * 256, y = 1536 + (k >> 1) * 256, s = range(0.028, 0.06); stamp(...spot(), s, s, range(0, 6.2), [x, y, x + 256, y + 256], { alpha: range(0.4, 0.9) }); }
  for (let i = 0; i < 8; i++) { const [x, z] = spoke(C, ARCS_AT[0] + ((i + 0.5) / 8) * 6.2832 + 0.33, 13.1); stamp(x, z, 0.34, 0.34, i, [1026, 514, 1534, 1022], { iron: true }); }
  for (const [x, z] of [[92, -178.6], [118, -167.4], [133.4, -177.2], [154.6, -157], [176.4, -201.6], [189.4, -222], [150.6, -236.4], [106, -236.8], [79.4, -235.2], [66.2, -190]] as P[]) if (clear(x, z)) stamp(x, z, 0.76, 0.57, 0, [518, 578, 1018, 958], { iron: true, shade: 1.15 });
  for (const [x, z] of [[84.6, -179.4], [112.4, -164], [140, -178.8], [147, -160], [174, -197.4], [193.4, -200], [128, -236.6], [90, -237.6]] as P[]) if (clear(x, z)) stamp(x, z, 0.68, 0.68, x, [0, 512, 512, 1024], { iron: true });
  for (const [x, z, a] of [[86.8, -180.6, 0.2], [124.2, -178.9, 0], [111.4, -163.4, 0], [172.4, -226, 0], [142.6, -237.6, -0.5], [190.6, -176, 1.57], [189.8, -141, 1.57]]) if (clear(x, z)) { stamp(x, z, 2.2, 1.4, a, [0, 1024, 512, 1536], { alpha: 0.9 }); stamp(x, z, 0.52, 0.3, a, [1540, 588, 2044, 948], { iron: true }); }
  for (const [x0, x1, z] of DRAINS) for (let x = x0 + 0.5; x < x1 - 0.4; x += 0.98) if (clear(x, z) && clear(x - 0.5, z) && clear(x + 0.5, z)) stamp(x, z, 0.978, 0.17, 0, [1560, 606, 2024, 676], { iron: true, shade: 0.9 });
  // leaves gather against the planters, thickest at the foot, and only where something grows above them
  for (const b of planters) if (b.style !== "tan") for (const q of b.line) for (let i = 0; i < 2; i++) {
    if (r() > 0.55) continue;
    const d = 0.05 + r() * r() * 1.5, j = range(-0.6, 0.6), [x, z] = at(q, -d), px = x + q.nz * j, pz = z - q.nx * j, s = range(0.035, 0.07), c = [0, 0, 1, 1, 2, 3][Math.floor(r() * 6)];
    if (clear(px, pz)) stamp(px, pz, s, s * (c < 3 ? 0.55 : 0.8), range(0, 6.2), [1030 + c * 256, 1542, 1274 + c * 256, 1786], { shade: range(0.55, 0.95) });
  }
  return { paving, stone, soil, mark };
};
