import { pace } from "../../core/pace";
import * as T from "three";

import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import type { Ctx, Solid } from "../../core/types";
import { type Card, FIG, GUM, OAK, PEPPER, screen, SPRUCE, STONE, THICK } from "../beds/screen";
import { looks } from "../grove/look";
import { bush, LEAFY } from "../grove/trees";
import { Thicket, type Plant, type Shape } from "../grove/weave";
import { rough, Soup, type V } from "../moat/kit";
import { bankMaterial, stoneMaterial, woodMaterial } from "../moat/mats";
import { at, beside, gone, HALF, LENGTH, near, outer, WL } from "./route";
import { chain } from "./shape";

const ease = T.MathUtils.smoothstep;
const SPINE: P[] = [[-190, -190], [-228, -195], [-243, -225], [-243, -265], [-232, -292], [-212, -290], [-203, -265], [-200, -235], [-190, -205]];
const heart = (x: number, z: number): P => { let best = 1e9, p: P = [0, 0]; const [ax, az, bx, bz] = [-200, -196, -226, -285], t = Math.min(1, Math.max(0, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2))); best = t; p = [ax + (bx - ax) * best, az + (bz - az) * best]; return p; };
void SPINE;
const flank = (s: number) => { const [x, z] = beside(s, outer(s)); return x > -166 && z > -246 ? 1 : x > -183 && z < -240 ? 0.75 : 0; };
export const bankAt = (s: number, d: number) => {
  const [x, z] = beside(s, outer(s) + d), low = flank(s), n = rough(x * 0.13, z * 0.13);
  const shoreline = d < 0 ? WL - 0.1 + d * 0.55 : WL - 0.1 + 0.88 * ease(d, 0, 1.7);
  const hill = (1 - low) * (ease(d, 2, 17) * 5.2 + n * 1.3 * ease(d, 1.5, 6));
  return d > 0 ? Math.min(shoreline, -0.02) + hill - (low > 0 ? 0.13 * ease(d, 2.2, 3.4) : 0) : shoreline;
};
const DOCK = { x0: -145.15, x1: -141.02, z0: -205.5, z1: -177.5 };
export { DOCK };

const rock = (s: Soup, x: number, y: number, z: number, r: number) => {
  const seed = s.r() * 90, yaw = s.r() * 6, flat = 0.55 + s.r() * 0.3;
  s.paint({ c: ["#8a8478", "#7d776b", "#978e7e"][Math.floor(s.r() * 3)], kind: 0, rough: 0.92, vary: 0.2 }).put(x, y, z, yaw, () => s.sheet(Array.from({ length: 10 }, (_, i) => i / 9), [0, 0.22, 0.4, 0.58, 0.78, 1], (u, v) => { const a = u * Math.PI * 2, b = v * Math.PI, d = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], k = r * (1 + rough(d[0] * 1.5 + seed, d[1] * 1.5, d[2] * 1.5) * 0.9); return [d[0] * k * 1.25, d[1] * k * flat, d[2] * k]; }, { ring: true }));
};

const isle = (s: number, t: number): V => { const [x, z] = beside(s, -HALF - t * 1), [hx, hz] = heart(x, z), k = Math.max(0, t) / 26, px = x + (hx - x) * k * k, pz = z + (hz - z) * k * k, d = Math.max(0, t); return [px + rough(px * 0.3, pz * 0.3) * 0.8 * (1 - k), t < 0 ? WL - 0.1 + t * 0.5 : WL - 0.1 + 1.0 * ease(d, 0, 1.8) + 2.2 * ease(d, 2, 20) + rough(px * 0.09, pz * 0.09) * 2.4 * ease(d, 1.5, 7), pz]; };
export const soil = async () => {
  const bank = new Soup(), stone = new Soup(), wood = new Soup(), solids: Solid[] = [], r = random(512);
  const n = 300, ss = Array.from({ length: n + 1 }, (_, i) => (i / n) * LENGTH), ds = [-2.5, -0.8, 0, 0.35, 0.8, 1.7, 3, 5, 8, 12, 17, 22];
  const reachOf = (s: number, d: number) => { const low = flank(s); return low > 0 && d > 1.7 ? 1.7 + (d - 1.7) * 0.62 : d; };
  bank.paint({ c: "#ffffff", kind: 0, rough: 0.95, vary: 0 }).sheet(ss, ds, (s, d) => { const e = reachOf(s, d), [x, z] = beside(s, outer(s) + e + (d < 2 && d > -1 ? rough(s * 0.21, d, 3) * 0.9 : 0)); return [x, bankAt(s, e), z]; }, { uv: (s, d) => beside(s, outer(s) + reachOf(s, d)), ao: (_, d) => ease(d, 0.4, 3) });
  if (pace.due()) await pace.rest(); 
  bank.sheet(ss, [-2.5, -0.8, 0, 0.4, 1, 1.8, 3.2, 5.5, 9, 13, 18, 26], (s, t) => isle(s, t), { uv: (s, t) => { const q = isle(s, t); return [q[0], q[2]]; }, ao: (_, t) => ease(t, 0.4, 3) });
  for (let i = 0; i < 330; i++) {
    if (pace.due()) await pace.rest();
    const s = r() * LENGTH, inner = r() < 0.55, big = r() ** 3, size = 0.22 + big * 1.15, off = inner ? -HALF - 0.2 - r() * 1.3 + big * 0.3 : outer(s) + 0.2 + r() * 1.1 - big * 0.2;
    if (!inner && Math.abs(gone(s)) < 19) continue;
    const [x, z] = beside(s, off); if (x > -142.4) continue; rock(stone, x, WL + 0.08 + r() * 0.35, z, size);
  }
  if (pace.due()) await pace.rest(); 
  wood.put(0, 0.12, 0, 0, () => dock(wood, solids));
  const line: P[] = [], fence: P[] = [];
  for (let i = 0; i <= 220; i++) { const s = (i / 220) * LENGTH, [x, z] = beside(s, outer(s) + 1.25); if (x > -142.5 && z > DOCK.z0 - 0.2 && z < DOCK.z1 + 0.2) { if (line.length > 1) solids.push(...chain(line.splice(0))); line.length = 0; continue; } line.push([x, z]); if (x > -168 && z > -243 && x < -142.4) fence.push([x, z]); }
  solids.push(...chain(line));
  fence.sort((a, b) => a[1] - b[1]);
  wood.paint({ c: "#6f5c47", kind: 1, rough: 0.9, vary: 0.2 });
  fence.forEach((p, i) => { const q = fence[i + 1]; const y = -0.05; wood.paint({ c: "#7a654e", kind: 1, rough: 0.9, vary: 0.25 }).turn([[0.075, 0], [0.08, 0.5], [0.07, 1.02], [0.001, 1.06]], [p[0], y, p[1]], 7); if (q && Math.hypot(q[0] - p[0], q[1] - p[1]) < 5.5) for (const h of [0.42, 0.86]) wood.bar([p[0], y + h, p[1]], [q[0], y + h + (r() - 0.5) * 0.03, q[1]], 0.07, 0.09); });
  return { bank: bank.geometry(), stone: stone.geometry(), wood: wood.geometry(), solids };
};
export const buildLand = async (ctx: Ctx, made: Awaited<ReturnType<typeof soil>>) => {
  const group = new T.Group(), { solids } = made;
  const add = (g: T.BufferGeometry, m: T.Material, name: string, cast = true) => { const o = new T.Mesh(g, m); o.name = name; o.castShadow = cast; o.receiveShadow = true; group.add(o); };
  add(made.bank, Object.assign(bankMaterial(ctx), { side: T.DoubleSide }), "river-bank", false);
  if (pace.due()) await pace.rest(); 
  add(made.stone, Object.assign(stoneMaterial(ctx), { side: T.DoubleSide }), "river-stone"); add(made.wood, Object.assign(woodMaterial(ctx), { side: T.DoubleSide }), "river-wood");
  return { group, solids, isle };
};

const dock = (s: Soup, solids: Solid[]) => {
  const { x0, x1, z0, z1 } = DOCK, r = s.r;
  for (let z = z0; z < z1; z += 0.19) s.paint({ c: ["#8f7a5f", "#836f57", "#9a856a"][Math.floor(r() * 3)], kind: 1, rough: 0.85, vary: 0.25 }).box((x0 + x1) / 2, -0.03, z + 0.09, x1 - x0, 0.06, 0.182, 0.006);
  s.paint({ c: "#5a4836", kind: 1, rough: 0.9 }); for (const x of [x0 + 0.1, x1 - 0.4]) s.box(x, -0.2, (z0 + z1) / 2, 0.2, 0.28, z1 - z0);
  for (let z = z0 + 0.3; z < z1; z += 3.05) { s.paint({ c: "#5d4c3a", kind: 1, rough: 0.9, vary: 0.3 }).turn([[0.17, -1.6], [0.17, 0.0], [0.16, 0.42], [0.12, 0.47], [0.001, 0.48]], [x0 + 0.05, 0, z], 10); }
  const run = (a: P, b: P) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(l / 1.9));
    for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; s.paint({ c: "#e2dccb", kind: 1, rough: 0.6, vary: 0.1 }).box(x, 0.55, z, 0.11, 1.1, 0.11, 0.012); s.box(x, 1.13, z, 0.16, 0.05, 0.16, 0.01); }
    for (const h of [0.2, 0.62, 1.02]) s.bar([a[0], h, a[1]], [b[0], h, b[1]], 0.06, 0.08);
    solids.push(...chain([a, b]));
  };
  const lip = x0 + 0.28;
  run([lip, z0 + 0.1], [lip, -187.05]); run([lip, -185.35], [lip, z1 - 0.1]); run([lip, z0 + 0.1], [x1, z0 + 0.1]); run([lip, z1 - 0.1], [x1, z1 - 0.1]);
  const [px, pz] = [-143.1, -194.5];
  for (const a of [-1.25, 1.25]) for (const b of [-4.5, -1.5, 1.5, 4.5]) { s.paint({ c: "#e2dccb", kind: 1, rough: 0.6, vary: 0.08 }).box(px + a, 1.45, pz + b, 0.15, 2.9, 0.15, 0.015); s.bar([px + a, 2.35, pz + b], [px + a, 2.85, pz + b + (b > 0 ? -0.6 : 0.6)], 0.07, 0.07); solids.push({ x: px + a, z: pz + b, r: 0.12 }); }
  for (const e of [-1, 1]) for (let i = 0; i < 13; i++) for (let j = 0; j < 24; j++) { const u = i / 13, z = pz - 5.3 + (j + 0.5) * 0.442 + (i % 2) * 0.1; s.paint({ c: ["#6d5a47", "#7c6852", "#5f5041"][Math.floor(r() * 3)], kind: 1, rough: 0.95, vary: 0.3 }).put(px + e * (0.08 + u * 1.75), 3.8 - u * 0.92, z, 0, () => s.box(0, 0, 0, 0.27, 0.03, 0.42), 0, -e * 0.42); }
  s.paint({ c: "#d8d1bd", kind: 1, rough: 0.7 }); for (const e of [-1, 1]) s.box(px + e * 1.25, 2.88, pz, 0.16, 0.18, 10.4); for (const e of [-1, 1]) { s.mesh([[px - 1.75, 2.86, pz + e * 5.2], [px + 1.75, 2.86, pz + e * 5.2], [px, 3.76, pz + e * 5.2]], [[0, 0], [1, 0], [0.5, 1]], [0, 1, 2]); }
  for (const b of [-3, 0, 3]) { s.paint({ c: "#7a5636", kind: 1, rough: 0.7 }).box(px + 0.85, 0.45, pz + b, 0.42, 0.06, 1.8, 0.01); for (const e of [-1, 1]) s.box(px + 0.85, 0.22, pz + b + e * 0.7, 0.36, 0.42, 0.07); }
};

export const nursery = async (low: boolean) => {
  const shapes: Shape[] = [], k = low ? 0.5 : 1, n = (v: number) => Math.round(v * k);
  if (pace.due()) await pace.rest(); shapes.push(bush({ seed: 25, high: 3.0, wide: 2.0, count: n(1000), size: 0.42, cells: LEAFY.LAUREL, tints: ["#808d58", "#707e4c", "#8f9a64"] }));
  if (pace.due()) await pace.rest(); shapes.push(bush({ seed: 5, high: 1.3, wide: 1.3, count: n(500), size: 0.32, cells: LEAFY.ELM, tints: ["#95a262", "#85935a", "#a3ad6c"] }));
  return shapes;
};
export const buildTrees = async (ctx: Ctx, isle: (s: number, t: number) => V, shapes: Shape[]) => {
  const full = { value: 1 }, want = { value: 0.4 }, look = looks(ctx, { full, palm: "beds/palm.webp" }), r = random(77);
  const plants: Plant[] = [], cards: Card[] = [], tint = () => { const v = 0.82 + r() * 0.34; return [v * (0.95 + r() * 0.12), v, v * 0.95] as [number, number, number]; };
  const put = (shape: number, x: number, y: number, z: number, size: number) => plants.push({ shape, x, y: y - 0.12, z, yaw: r() * 6.3, size, tint: tint(), near: 30 });
  // the woods are pictures of real trees, three and four deep: scrub at the water, oaks behind it, and firs and gums standing over them
  const card = (cell: number, x: number, y: number, z: number, high: number) => cards.push({ x, y: y - 0.3, z, cell, high, tone: (0.78 + r() * 0.4) * (cell === PEPPER ? 0.74 : cell === THICK ? 0.86 : 1) });
  const pick = (l: number[]) => l[Math.floor(r() * l.length)], broad = [OAK, FIG, OAK, FIG, PEPPER], high = [GUM, SPRUCE, STONE, SPRUCE];
  for (let s = 0; s < LENGTH; s += 2.3) {
    const u = s + r() * 1.6, wild = flank(u) === 0 && !(beside(u, outer(u) + 6)[0] > -150);
    { const q = isle(u, 2.4 + r() * 1.4); card(THICK, q[0], q[1], q[2], 1.9 + r() * 1.7); }
    if (r() < 0.62) { const q = isle(u, 4.6 + r() * 2.6); card(pick(broad), q[0], q[1], q[2], 6 + r() * 4); }
    if (r() < 0.4) { const q = isle(u, 9 + r() * 6); card(r() < 0.5 ? pick(broad) : pick(high), q[0], q[1], q[2], 9 + r() * 6); }
    const [ex, ez] = beside(u, outer(u) + 4), thunder = ex > -183 && ex < -140 && ez < -206;
    if (!wild && !thunder) continue;
    const out = (d: number, cell: number, tall: number) => { const [x, z] = beside(u, outer(u) + d); if (near(x, z).off > outer(u) + 1.4) card(cell, x, bankAt(u, d), z, tall); };
    if (thunder) { if (ez > -240) continue; out(1.9 + r() * 1.2, THICK, 1.3 + r() * 1.2); if (r() < 0.8) out(4 + r() * 3.4, THICK, 1.5 + r() * 1.5); if (r() < 0.3) out(3.5 + r() * 3, pick([SPRUCE, STONE, OAK]), 4.5 + r() * 4); continue; }
    out(2.6 + r() * 1.4, THICK, 1.9 + r() * 1.9);
    if (r() < 0.66) out(5 + r() * 3, pick(broad), 6 + r() * 4);
    if (r() < 0.6) out(10 + r() * 4, pick(broad), 8 + r() * 4);
    if (r() < 0.55) out(14 + r() * 7, pick(high), 11 + r() * 6);
  }
  for (let s = 0; s < LENGTH; s += 1.9) {
    const u = s + r() * 1.5; { const q = isle(u, 1.2 + r() * 1.4); put(r() < 0.35 ? 0 : 1, q[0], q[1], q[2], 0.55 + r() * 0.6); }
    const low = flank(u), e = 1.5 + r() * (low ? 0.6 : 1.7), [x, z] = beside(u, outer(u) + e), corner = z > -158 && x < -143.2; if (!corner && (Math.abs(gone(u)) < 19 || low === 1)) continue;
    put(r() < 0.4 ? 0 : 1, x, bankAt(u, e), z, 0.55 + r() * 0.6);
  }
  const skin = look.plant(0.1, [2.7, 3.2]), mesh = new Thicket(shapes, plants, skin.body, skin.depth, full, want, ctx.camera, skin.shade, 0.02), goal = ctx.low ? 50000 : 120000;
  mesh.name = "river-trees";
  const update = () => { if (mesh.seen > 0) { const next = Math.min(2.5, want.value * (goal / mesh.seen)); want.value += (Math.max(0.03, next) - want.value) * (next < want.value ? 0.6 : 0.2); } };
  const wood = screen(ctx, cards); wood.name = "river-wood";
  return { mesh, wood, update };
};
void at;
