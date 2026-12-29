import * as T from "three";

import { random } from "../../core/tools";
import { Soup, v3, type V } from "./soup";

export const CELL = { elm: [0, 1, 2, 3], box: [4, 5], geranium: [6, 7], ivy: [8, 9], grass: [10, 11], laurel: [12, 13], dry: [14], fallen: [15] };
const [SIDE, FACE, DIR, P, N] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()];

export type Spray = { at: V | T.Vector3; dir: V | T.Vector3; out: V | T.Vector3; size: number; cell: number; tint: string; ao?: number; flex?: number; soft?: number; bend?: number; steps?: [number, number]; shine?: number; flat?: V | T.Vector3; quarter?: number; grid?: number };

export class Leaves extends Soup {
  add(o: Spray) {
    const { r } = this, at = v3(o.at), out = v3(o.out);
    DIR.copy(v3(o.dir)).normalize();
    if (o.flat) FACE.copy(v3(o.flat));
    else FACE.copy(out).add(P.set(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.5));
    FACE.addScaledVector(DIR, -FACE.dot(DIR)).normalize();
    SIDE.crossVectors(DIR, FACE).normalize();
    const [nu, nv] = o.steps ?? [2, 1], soft = o.soft ?? 0.65, bend = o.bend ?? 0.22;
    const grid = o.grid ?? 4, wide = (o.quarter === undefined ? 1 : 0.5) / grid, [cx, cy] = [(o.cell % grid) / grid + ((o.quarter ?? 0) % 2) * wide, Math.floor(o.cell / grid) / grid + ((o.quarter ?? 0) >> 1) * wide], pad = 0.004, flip = r() < 0.5;
    this.tint.set(o.tint).multiplyScalar(0.82 + r() * 0.36);
    const flex = o.flex ?? 1, phase = r() * 6.28, rows: number[][] = [];
    for (let j = 0; j <= nv; j++) {
      rows.push([]);
      for (let q = 0; q <= nu; q++) {
        const [u, v] = [q / nu, j / nv], x = (u - 0.5) * o.size;
        P.copy(at).addScaledVector(DIR, v * o.size).addScaledVector(SIDE, x).addScaledVector(FACE, -(v * v * bend + (u - 0.5) ** 2 * bend * 1.6) * o.size);
        N.copy(FACE).addScaledVector(SIDE, (u - 0.5) * 0.7).addScaledVector(DIR, v * bend).normalize().multiplyScalar(1 - soft).addScaledVector(out, soft).normalize();
        rows[j].push(this.v(P, N, cx + pad + (flip ? 1 - u : u) * (wide - pad * 2), 1 - (cy + pad + (1 - v) * (wide - pad * 2)), this.tint, [o.ao ?? 1, flex * (0.4 + 0.6 * v), phase, o.shine ?? 0.5]));
      }
    }
    for (let j = 0; j < nv; j++) for (let q = 0; q < nu; q++) this.i.push(rows[j][q], rows[j][q + 1], rows[j + 1][q + 1], rows[j][q], rows[j + 1][q + 1], rows[j + 1][q]);
  }
}

export type TreeShape = { seed: number; trunk: number; high: number; wide: number; points: number; sprays: number; size: number; cells: number[]; tints: string[]; girth: number; steps?: [number, number]; thin?: number; step?: number; loose?: number; sides?: number; clumps?: number; puff?: number; twigs?: number; boughs?: number };
export const grow = (o: TreeShape) => {
  const r = random(o.seed), step = (o.step ?? 0.15) * Math.max(1, o.wide / 1.8), reach = step * 11, kill = step * 1.6;
  const mid = new T.Vector3(0, o.trunk + o.high * 0.47, 0), half = o.high / 2;
  const loose = o.loose ?? 0.3, drift = new T.Vector3((r() - 0.5) * loose, 0, (r() - 0.5) * loose).multiplyScalar(o.wide);
  const lumps = [...Array(7)].map(() => ({ d: new T.Vector3(r() - 0.5, r() - 0.4, r() - 0.5).normalize(), a: (r() - 0.45) * loose * 1.5 }));
  const edge = (d: T.Vector3) => { let e = 0.86; for (const l of lumps) e += l.a * Math.max(0, d.dot(l.d) * 2 - 1); return d.y < 0 ? e * (1 - 0.3 * d.y * d.y) : e; };
  const clumps: { c: T.Vector3; r: number }[] = [];
  for (let t = 0; t < 4000 && clumps.length < (o.clumps ?? 24); t++) {
    const d = new T.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
    if (d.length() > 1) continue;
    d.normalize();
    const l = edge(d) * (0.3 + 0.7 * r() ** 0.5), size = o.wide * (o.puff ?? 0.3) * (0.62 + r() * 0.72) * (1.12 - l * 0.3);
    const c = new T.Vector3(d.x * o.wide * l, d.y * half * l, d.z * o.wide * l).add(mid).addScaledVector(drift, 0.5 + d.y * 0.5);
    if (clumps.every((q) => q.c.distanceTo(c) > (q.r + size) * (o.boughs ? 0.92 : 0.76))) clumps.push({ c, r: size });
  }
  const nearest = (p: T.Vector3) => { let best = clumps[0], low = 1e9; for (const q of clumps) { const l = Math.hypot(p.x - q.c.x, (p.y - q.c.y) * 1.35, p.z - q.c.z) / q.r; if (l < low) { low = l; best = q; } } return { d: p.clone().sub(best.c).normalize(), l: low }; };
  const depth = (p: T.Vector3) => { const d = p.clone().sub(mid); return Math.hypot(d.x / o.wide, d.y / half, d.z / o.wide); };
  const mass = clumps.reduce((n, q) => n + q.r ** 2.4, 0), pull: { p: T.Vector3; n: number; d: number }[] = [];
  while (pull.length < o.points) {
    const d = new T.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
    if (d.length() > 1) continue;
    let at = r() * mass, j = 0;
    while (j < clumps.length - 1 && (at -= clumps[j].r ** 2.4) > 0) j++;
    const q = clumps[j], far = r() < 0.05 ? 1.45 : 1;
    pull.push({ p: new T.Vector3(d.x, d.y / 1.35, d.z).multiplyScalar(q.r * far).add(q.c), n: 0, d: 1e9 });
  }
  const nodes: { p: T.Vector3; up: number; kids: number; r: number }[] = [];
  const lean = [(r() - 0.5) * 0.22, (r() - 0.5) * 0.22];
  for (let y = 0; y < o.trunk + o.high * 0.12; y += step) { const f = y / o.trunk; nodes.push({ p: new T.Vector3(lean[0] * f * f + Math.sin(y * 2.1 + o.seed) * 0.018, y, lean[1] * f * f + Math.cos(y * 1.7 + o.seed) * 0.018), up: nodes.length - 1, kids: 0, r: 0 }); }
  let fresh = 0, alive = pull;
  for (let turn = 0; turn < 90 && alive.length; turn++) {
    const force = new Map<number, T.Vector3>();
    for (const a of alive) for (let j = fresh; j < nodes.length; j++) { const d = nodes[j].p.distanceTo(a.p); if (d < a.d && nodes[j].p.y > o.trunk * 0.86) { a.d = d; a.n = j; } }
    alive = alive.filter((a) => a.d > kill);
    for (const a of alive) if (a.d < reach || turn < 8) { if (!force.has(a.n)) force.set(a.n, new T.Vector3()); force.get(a.n)!.add(a.p.clone().sub(nodes[a.n].p).normalize()); }
    fresh = nodes.length;
    for (const [j, f] of force) { if (nodes[j].kids > 3) continue; const n = nodes[j]; const run = n.up >= 0 ? n.p.clone().sub(nodes[n.up].p).normalize() : new T.Vector3(0, 1, 0); f.normalize().addScaledVector(run, 0.35).add(new T.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(0.35)).normalize(); nodes.push({ p: n.p.clone().addScaledVector(f, step * (0.85 + r() * 0.3)), up: j, kids: 0, r: 0 }); n.kids++; }
    if (fresh === nodes.length) break;
  }
  const tips = new Float32Array(nodes.length);
  for (const n of nodes) if (n.up >= 0) nodes[n.up].kids = Math.max(1, nodes[n.up].kids);
  for (let j = nodes.length - 1; j > 0; j--) { if (!nodes[j].kids) tips[j] = 1; tips[nodes[j].up] += tips[j]; }
  const total = tips[0];
  for (let j = 0; j < nodes.length; j++) nodes[j].r = Math.max(0.0035, o.girth * (tips[j] / total) ** 0.44);
  const wood = new Soup();
  wood.r = random(o.seed + 5);
  const child = nodes.map(() => [] as number[]);
  nodes.forEach((n, j) => { if (n.up >= 0) child[n.up].push(j); });
  const queue: [number, number[]][] = [[0, [0]]];
  while (queue.length) {
    const [, line] = queue.pop()!;
    let j = line[line.length - 1];
    for (;;) { const c = child[j]; if (!c.length) break; const main = c.reduce((a, b) => (nodes[b].r > nodes[a].r ? b : a)); for (const x of c) if (x !== main) queue.push([j, [j, x]]); line.push(main); j = main; }
    if (line.length < 2) continue;
    const first = nodes[line[1]].r, low = line[0] === 0;
    if (first < (o.thin ?? 0.0045)) continue;
    wood.paint({ c: low ? "#a9a094" : "#978d7e", wash: 0.2 });
    const sides = o.sides ?? (first > 0.045 ? 12 : first > 0.015 ? 7 : 4);
    const n = line.length - 1;
    wood.tube(line.map((x) => nodes[x].p), (f) => { const q = Math.round(f * n), y = nodes[line[q]].p.y; const base = q === 0 && !low ? Math.min(nodes[line[0]].r, first * 1.25) : nodes[line[q]].r; return low ? base * (1 + 0.5 * Math.exp(-y * 3.2) + 0.9 * Math.exp(-y * 11)) : base; }, sides, 0, false);
  }
  const leaves = new Leaves();
  leaves.r = random(o.seed + 9);
  const ends = nodes.map((n, j) => ({ n, j })).filter(({ n, j }) => tips[j] <= Math.max(3, total * 0.02) && n.p.y > o.trunk * 0.9 && j > 3);
  const q = leaves.r, out = new T.Vector3(), dir = new T.Vector3();
  const crown = new T.Vector3();
  for (let s = 0, tries = 0; s < (o.boughs ?? 0) && tries < o.boughs! * 8; tries++) {
    const { n } = ends[Math.floor(q() * ends.length)], from = nodes[Math.max(0, n.up)].p, { d, l } = nearest(n.p);
    if (l > 1.25) continue;
    s++;
    const size = o.size * (0.62 + q() * 0.6) * (l > 0.85 ? 0.82 : 1);
    dir.copy(n.p).sub(from).normalize().multiplyScalar(0.6).addScaledVector(d, 0.45 + l * 0.3).add(new T.Vector3(q() - 0.5, q() - 0.32, q() - 0.5).multiplyScalar(1.15)).normalize();
    const at = n.p.clone().addScaledVector(dir, -size * (0.2 + q() * 0.25)), far = at.clone().addScaledVector(dir, size * 0.6);
    crown.set((far.x - mid.x) / o.wide, ((far.y - mid.y) / half) * 0.9 + 0.12, (far.z - mid.z) / o.wide);
    const deep = T.MathUtils.smoothstep(crown.length(), 0.15, 0.95), low = T.MathUtils.smoothstep(crown.y, -0.9, 0.3);
    out.copy(crown).normalize().addScaledVector(d, 0.4).normalize();
    leaves.add({ at, dir, out: out.clone(), size, grid: 2, cell: Math.floor(q() * 4), tint: o.tints[Math.floor(q() * o.tints.length)], ao: (0.32 + 0.68 * deep) * (0.72 + 0.28 * low), flex: 0.3 + 0.5 * deep, steps: o.steps ?? [2, 2], soft: 0.8, bend: 0.3 });
  }
  for (let s = 0, tries = 0; s < o.sprays && tries < o.sprays * 6; tries++) {
    const { n } = ends[Math.floor(q() * ends.length)], from = nodes[Math.max(0, n.up)].p;
    const at = from.clone().lerp(n.p, q()).add(new T.Vector3(q() - 0.5, q() - 0.5, q() - 0.5).multiplyScalar(step * 1.1)), { d, l } = nearest(at);
    if (l > 1.08 && q() < 0.8) continue;
    s++;
    out.copy(d).add(new T.Vector3(0, 0.3, 0)).normalize();
    dir.copy(n.p).sub(from).normalize().multiplyScalar(0.55).addScaledVector(d, 0.25 + l * 0.4).add(new T.Vector3(q() - 0.5, q() - 0.4, q() - 0.5).multiplyScalar(1.2)).normalize();
    const size = o.size * (l < 0.6 ? 1.05 + q() * 0.4 : l > 0.95 ? 0.55 + q() * 0.35 : 0.72 + q() * 0.45);
    const deep = T.MathUtils.smoothstep(l, 0.1, 0.95), under = T.MathUtils.lerp(0.75, 1, T.MathUtils.smoothstep(d.y, -0.8, 0.5)), core = T.MathUtils.lerp(0.72, 1, T.MathUtils.smoothstep(depth(at), 0.2, 0.8));
    leaves.add({ at, dir, out: out.clone().multiplyScalar(0.7).addScaledVector(dir, 0.4).normalize(), size, cell: o.cells[Math.floor(q() * o.cells.length)], tint: o.tints[Math.floor(q() * o.tints.length)], ao: (0.55 + 0.45 * deep) * under * core, flex: 0.35 + l * 0.6, steps: [1, 1], soft: 0.42 });
  }
  const rim = ends.filter(({ n }) => depth(n.p) > 0.7 && n.p.y < mid.y + half * 0.75);
  for (let t = 0; t < (o.twigs ?? 0) && rim.length; t++) {
    const { n } = rim[Math.floor(q() * rim.length)], away = n.p.clone().sub(mid).setY(0).normalize().add(new T.Vector3(q() - 0.5, 0, q() - 0.5).multiplyScalar(0.7)).normalize();
    const long = o.wide * (0.24 + q() * 0.26), sag = long * (0.35 + q() * 0.65), rise = long * q() * 0.45;
    const at = (f: number) => n.p.clone().addScaledVector(away, long * f * (1 - 0.22 * f)).add(new T.Vector3(0, rise * f - (rise + sag) * f * f, 0));
    wood.paint({ c: "#8d8570", wash: 0.2 }).tube([0, 0.33, 0.66, 1].map(at), (f) => 0.0042 * (1 - f * 0.6) * Math.max(1, o.wide / 2.4), 3, 0, false);
    const count = Math.round((long / o.size) * 3.6) + 2;
    for (let j = 0; j < count; j++) {
      const f = 0.12 + (0.88 * (j + q() * 0.6)) / count, p = at(f), run = at(Math.min(1.05, f + 0.08)).sub(p).normalize();
      const dir = run.multiplyScalar(0.9).add(new T.Vector3(q() - 0.5, q() * 0.5 - 0.45, q() - 0.5)).normalize();
      leaves.add({ at: p, dir, out: away.clone().add(new T.Vector3(0, 0.6, 0)).normalize(), size: o.size * (0.95 - f * 0.4) * (0.8 + q() * 0.4), cell: o.cells[Math.floor(q() * o.cells.length)], tint: o.tints[Math.floor(q() * o.tints.length)], ao: 0.9, flex: 0.9 + f, steps: [1, 1], soft: 0.42 });
    }
  }
  return { wood: wood.build(), leaves: leaves.build(), nodes: nodes.length };
};

export const petals = (s: Soup, at: V | T.Vector3, face: T.Vector3, size: number, tint: string, count = 5, cup = 0.35, eye = "#d9b23c", flex = 1, lite = false) => {
  const f = face.clone().normalize(), a = new T.Vector3(Math.abs(f.y) > 0.9 ? 1 : 0, Math.abs(f.y) > 0.9 ? 0 : 1, 0).cross(f).normalize(), b = new T.Vector3().crossVectors(f, a), o = v3(at), spin = s.r() * 6.28, ph = s.r() * 6.28;
  const c = new T.Color(tint).multiplyScalar(0.8 + s.r() * 0.4), deep = c.clone().multiplyScalar(0.55), mid = c.clone().lerp(new T.Color("#ffffff"), 0.12), e = new T.Color(eye);
  const pt = (t: number, l: number, h: number) => o.clone().addScaledVector(a, Math.cos(t) * l * size).addScaledVector(b, Math.sin(t) * l * size).addScaledVector(f, h * size);
  const w = (Math.PI / count) * 1.08;
  for (let j = 0; j < count; j++) {
    const t = spin + (j / count) * Math.PI * 2 + (s.r() - 0.5) * 0.2, l = 0.86 + s.r() * 0.28, h = cup * (0.8 + s.r() * 0.5);
    const n = f.clone().addScaledVector(a, -Math.cos(t) * cup).addScaledVector(b, -Math.sin(t) * cup).normalize(), k = [0.75 + s.r() * 0.25, flex, ph, 0];
    const q = [s.v(o, n, 0.02, 0, deep, k), s.v(pt(t - w, 0.62 * l, h * 0.55), n, 0.62, -1, c, k), s.v(pt(t - w * 0.5, l, h), n, 1, -0.5, mid, k), s.v(pt(t + w * 0.5, l, h * 0.9), n, 1, 0.5, mid, k), s.v(pt(t + w, 0.62 * l, h * 0.5), n, 0.62, 1, c, k)];
    if (lite) { s.tri(q[0], q[1], q[4]); s.tri(q[1], q[2], q[4]); } else { s.tri(q[0], q[1], q[2]); s.tri(q[0], q[2], q[3]); s.tri(q[0], q[3], q[4]); }
  }
  const k = [0.9, flex, ph, 0], m = [0, 1, 2, 3].map((j) => s.v(pt(j * 1.57, 0.14, 0.12), f, 0, 0, e, k));
  s.quad(m[0], m[1], m[2], m[3]);
};
