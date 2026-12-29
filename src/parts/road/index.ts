import * as T from "three";

import { FACADE_EAST, FACADE_WEST, TREES, type P } from "../../core/plan";
import { random } from "../../core/tools";
import type { Build } from "../../core/types";
import { leaves } from "../hub/shade";
import { drift } from "./drift";
import * as G from "./ground";
import { LINES } from "./layout";
import { add, Drape, finish, lay, sheet, type Sheet } from "./mesh";
import { materials } from "./shade";
import { at, ccw, Field, grid, intersect, ribbon, split, subtract, type Poly, type Station } from "./shape";

const linear = (hex: string) => new T.Color(hex).toArray();
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const rect = (x: number, z: number, dx: number, dz: number, l: number, w: number): Poly => {
  const m = Math.hypot(dx, dz) || 1, a = (dx / m) * l * 0.5, b = (dz / m) * l * 0.5, c = (-dz / m) * w * 0.5, d = (dx / m) * w * 0.5;
  return [[x - a - c, z - b - d], [x + a - c, z + b - d], [x + a + c, z + b + d], [x - a + c, z - b + d]];
};

export const build: Build = (ctx) => {
  const r = random(1908), range = (a: number, b: number) => a + (b - a) * r();
  const road = sheet(), bed = sheet(), pave = sheet(), stone = sheet(), rail = sheet(), mark = sheet(), litter = sheet();
  const { west, east, north, south, island, hubWest, hubEast } = G.kerbs;
  const slope = (x: number, z: number): [number, number, number] => {
    const e = 0.12, a = (G.base(x - e, z) - G.base(x + e, z)) / (2 * e), b = (G.base(x, z - e) - G.base(x, z + e)) / (2 * e), l = Math.hypot(a, b, 1);
    return [a / l, 1 / l, b / l];
  };
  const crown = (x: number, z: number) => {
    const d = Math.max(0, G.kerbDistance(x, z)), y = G.camber(d);
    const e = 0.15, a = (G.camber(G.kerbDistance(x - e, z)) - G.camber(G.kerbDistance(x + e, z))) / (2 * e), b = (G.camber(G.kerbDistance(x, z - e)) - G.camber(G.kerbDistance(x, z + e))) / (2 * e), l = Math.hypot(a, b, 1);
    return { y, d, n: (d < 0.2 ? [0, 1, 0] : [a / l, 1 / l, b / l]) as [number, number, number] };
  };

  const islandPieces = split(G.island), kerbLines = [west, east, north, south, hubWest, hubEast];
  const gutters = kerbLines.map((l) => ribbon(l, -G.GUTTER, 0.02));
  const box = (l: { from: number; to: number }): Poly => ccw([[-60, l.to], [60, l.to], [60, l.from], [-60, l.from]]);
  const inner = G.HALF - G.GROOVE - G.LIP, outer = G.HALF + G.HEAD;
  const tracks = G.tracks.map((line, k) => {
    const clip = (p: Poly[]) => p.map((q) => intersect(q, box(LINES[k]))).filter((q) => q.length);
    const pair = (a: number, b: number) => [...clip(ribbon(line, a, b)), ...clip(ribbon(line, -b, -a))];
    return { line, full: clip(ribbon(line, -G.BED, G.BED)), brick: [...clip(ribbon(line, -inner, inner)), ...pair(outer, G.BED)], groove: pair(G.HALF - G.GROOVE, G.HALF), head: pair(G.HALF, outer), lip: pair(inner, G.HALF - G.GROOVE), all: pair(inner, outer) };
  });
  const along = (line: Station[]) => {
    let hint = 0;
    return (x: number, z: number, wide = 3) => {
      let best = 1e9, s = 0, l = 0, dir: P = [0, 1];
      const scan = (a: number, b: number) => {
        for (let i = Math.max(1, a); i < Math.min(line.length, b); i++) {
          const p = line[i - 1], q = line[i], ex = q.x - p.x, ez = q.z - p.z; const mx = x - p.x - ex / 2, mz = z - p.z - ez / 2, away = best + Math.sqrt(ex * ex + ez * ez) * 0.6; if (mx * mx + mz * mz > away * away) continue;
          let f = 0.5, off = 0;
          for (let k = 0; k < 4; k++) {
            const cx = p.x + ex * f, cz = p.z + ez * f, nx = p.nx + (q.nx - p.nx) * f, nz = p.nz + (q.nz - p.nz) * f, tx = nz, tz = -nx, m = Math.hypot(nx, nz);
            off = ((x - cx) * nx + (z - cz) * nz) / m;
            const run = (ex + off * (q.nx - p.nx)) * tx + (ez + off * (q.nz - p.nz)) * tz;
            f = Math.min(1.05, Math.max(-0.05, f + ((x - cx) * tx + (z - cz) * tz) / (run || 1)));
          }
          const cx = p.x + ex * f, cz = p.z + ez * f, nx = p.nx + (q.nx - p.nx) * f, nz = p.nz + (q.nz - p.nz) * f, d = Math.hypot(x - cx - nx * off, z - cz - nz * off) * 20 + Math.abs(off);
          if (d < best) { best = d; s = p.s + (q.s - p.s) * f; l = off; dir = [nx, nz]; hint = i; }
        }
      };
      scan(hint - wide, hint + wide + 1);
      if (best > 0.3) scan(1, line.length);
      return { s, l, dir };
    };
  };

  const steel = (pieces: Poly[], line: Station[], kind: number, lift: number) => {
    const find = along(line);
    for (const p of pieces) lay(rail, [p], (x, z) => {
      const { s, l, dir } = find(x, z), a = Math.abs(l), side = Math.sign(l) || 1;
      const u = kind === 0 ? (a - G.HALF + G.GROOVE) / G.GROOVE : kind === 1 ? (a - G.HALF) / G.HEAD : (a - inner) / G.LIP;
      return { ...crown(x, z), y: crown(x, z).y + lift, u, v: s, dir: [dir[1] * side, -dir[0] * side], tint: [kind === 1 ? 1 : kind === 2 ? 0.85 : 0, side > 0 ? 0.1 : 0.6, kind ? 1 : 0.35] };
    });
  };
  const masonry = (pieces: Poly[], line: Station[], tint: number[]) => {
    const find = along(line);
    for (const p of pieces) {
      const c = p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]), edge = Math.abs(find(c[0], c[1]).l) > G.BED - 0.112;
      lay(bed, [p], (x, z) => {
        const { s, l, dir } = find(x, z), k = crown(x, z);
        return edge ? { ...k, u: s, v: G.BED - Math.abs(l) + 0.224 * 3, dir: [dir[1], -dir[0]], tint } : { ...k, u: l + 5, v: -s, dir, tint };
      });
    }
  };
  tracks.forEach((t, k) => {
    const others = tracks.filter((_, i) => i !== k), earlier = tracks.slice(0, k);
    const all = (l: typeof tracks, key: "groove" | "head" | "lip" | "all" | "full") => l.flatMap((o) => o[key]);
    steel(subtract(t.groove, all(earlier, "groove")), t.line, 0, -0.024);
    steel(subtract(subtract(t.head, all(others, "groove")), all(earlier, "head")), t.line, 1, G.RAIL_TOP);
    steel(subtract(subtract(subtract(t.lip, all(others, "groove")), all(others, "head")), all(earlier, "lip")), t.line, 2, 0.001);
        const rim = [...ribbon(t.line, G.BED - 0.112, G.BED), ...ribbon(t.line, -G.BED, -G.BED + 0.112)];
    let field = subtract(subtract(subtract(t.brick, all(others, "all")), all(earlier, "full")), islandPieces);
    const edges = field.flatMap((q) => rim.map((e) => intersect(q, e)).filter((e) => e.length));
    field = subtract(field, rim);
    masonry(edges, t.line, [0.92, 0.92, 0.92]);
    masonry(field, t.line, [1, 1, 1]);
    for (const e of [G.HALF - G.GROOVE, G.HALF]) for (const side of [1, -1]) for (let i = 1; i < t.line.length; i++) {
      const a = t.line[i - 1], b = t.line[i], p = at(a, e * side), q = at(b, e * side);
      if (p[1] > LINES[k].from || q[1] < LINES[k].to || q[1] > LINES[k].from || p[1] < LINES[k].to) continue;
      const wall = [[p, 0], [q, 0], [q, 1], [p, 0], [q, 1], [p, 1]] as [P, number][], facing = (e === G.HALF ? -1 : 1) * side;
      for (const [c, up] of facing * (q[1] - p[1] > 0 ? 1 : -1) > 0 ? wall : wall.reverse()) add(rail, c[0], c[1], { y: crown(c[0], c[1]).y + (up ? 0.002 : -0.025), n: [a.nx * facing, 0, a.nz * facing], u: 0, v: a.s, dir: [a.nz, -a.nx], tint: [0, 0.3, up ? 1.3 : 0.3] });
    }
  });
  const taken = tracks.flatMap((t) => t.full);
  const throat = ccw([[0.17, -5], [-1.64, 0.88], [-3.07, 3.4], [-1.81, 4.2], [-0.86, 3.7], [0.19, 3.36], [1.04, 3.5], [1.63, 3.82], [3.28, 3.25], [2.03, 0.86]]);
  const wedge = subtract(subtract(split(throat), taken), islandPieces);
  lay(bed, grid(wedge, 1.25), (x, z) => ({ ...crown(x, z), u: x + 5, v: -z, dir: [1, 0], tint: [0.95, 0.95, 0.95] }));

  const tone = { old: linear("#66686c"), dark: linear("#54565a"), pale: linear("#747475"), fresh: linear("#4d4f53") };
  const patches: { p: Poly; c: number[]; u: number }[] = [
    [-3.5, -9.6, 1.3, 2.7, 0.03, 0], [4.3, -14.4, 0.9, 4.4, -0.02, 0], [4.6, -27.6, 1.2, 1.5, 0.04, 1], [-3.7, -33, 1, 6.1, 0.01, 2], [2.9, -45.6, 2.2, 1.1, 0.12, 0], [-3.3, -58, 1.4, 3, 0, 0],
  ].map(([x, z, w, l, a, c]) => ({ p: ccw(rect(x, z, Math.sin(a), Math.cos(a), l, w)), c: [tone.dark, tone.fresh, tone.pale][c], u: 0 }));
  patches.forEach((p, i) => (p.u = 1.7 * (i + 1)));
  let field = split(G.road, [G.island]);
  field = subtract(field, taken);
  field = subtract(field, wedge);
  field = subtract(field, gutters.flat());
  const panelTone = Array.from({ length: 64 }, () => range(-0.5, 0.55));
  const asphalt = (c: number[] | null, off: number, row?: (x: number, z: number) => number) => (x: number, z: number) => { const k = crown(x, z); return { ...k, u: x + off, v: -z + off * 2, dir: [1, 0] as P, edge: [k.d - G.GUTTER, row?.(x, z) ?? 9] as P, tint: c ?? tone.old }; };
  const bays: { p: Poly; c: number[]; row: (x: number, z: number) => number }[] = [];
  const cuts: P[] = [];
  for (let z = 5, i = 0; z > -104; i++) {
    const next = z - range(4.4, 6.3), start = z;
    cuts.push([z, i]);
    for (const side of [-1, 1]) bays.push({ p: ccw([[0, z], [side * 7.4, z + side * 0.12], [side * 7.4, next + side * 0.12], [0, next]]), row: (x, q) => 10 + i * 2 + (2 * (start + (x / 7.4) * 0.12 - q)) / (start - next), c: mix(tone.old, panelTone[(i * 2 + (side > 0 ? 1 : 0)) % 64] > 0 ? tone.pale : tone.dark, Math.abs(panelTone[(i * 2 + (side > 0 ? 1 : 0)) % 64])) });
    z = next;
  }
  for (const q of patches) lay(road, grid(field.map((f) => intersect(f, q.p)).filter((f) => f.length), 1.25), asphalt(q.c, q.u));
  field = subtract(field, patches.map((q) => q.p));
  for (const b of bays) lay(road, grid(field.map((f) => intersect(f, b.p)).filter((f) => f.length), 1.25), asphalt(b.c, b.c[0] * 90, b.row));
  field = subtract(field, bays.map((q) => q.p));
  lay(road, grid(field, 1.5), asphalt(null, 0));

  const concrete = linear("#6c6d6e");
  kerbLines.forEach((l, i) => {
    const find = along(l), pieces = gutters[i].flatMap((q) => subtract([q], taken));
    for (const q of pieces) lay(stone, [q], (x, z) => { const { s, l: t, dir } = find(x, z), k = crown(x, z), g = 0.56 + 0.3 * Math.min(1, Math.abs(t) / G.GUTTER); return { ...k, u: s, v: t, dir: [dir[1], -dir[0]], tint: [...concrete.map((v) => v * g), 0.9] }; });
  });

  const face = linear("#7a7a78"), chip = linear("#8d8c88");
  const kerb = (l: Station[], near: (q: Station) => boolean) => {
    const rows: { x: number; z: number; nx: number; nz: number; s: number; pull: number; joint: number; top: number; low: number; dirt: number }[] = [];
    let nextJoint = 1.1, chipAt = 0.6, chipEnd = 0, chipDeep = 0;
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1], b = l[i], d = b.s - a.s, fine = near(a), k = Math.max(1, Math.ceil(d / (fine ? 0.07 : 1.3)));
      const stops = Array.from({ length: k }, (_, j) => a.s + (d * j) / k), joints: number[] = [];
      while (nextJoint < b.s) { if (nextJoint >= a.s && fine) { joints.push(nextJoint); stops.push(nextJoint - 0.008, nextJoint - 0.003, nextJoint + 0.003, nextJoint + 0.008); } nextJoint += range(1.75, 2.05); }
      if (i === l.length - 1) stops.push(b.s);
      stops.sort((p, q) => p - q);
      for (const s of stops) {
        const f = d ? (s - a.s) / d : 0, x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f, nx = a.nx + (b.nx - a.nx) * f, nz = a.nz + (b.nz - a.nz) * f;
        if (fine && s > chipAt) { chipEnd = s + range(0.05, 0.22); chipDeep = range(0.004, 0.018); chipAt = s + range(0.7, 5); }
        const px = x + nx * 0.02, pz = z + nz * 0.02;
        const top = G.deck(px, pz), low = G.camber(0);
        rows.push({ x, z, nx, nz, s, pull: s < chipEnd ? chipDeep * range(0.5, 1) : 0, joint: joints.some((v) => Math.abs(v - s) < 0.004) ? 1 : 0, top, low, dirt: r() });
      }
    }
    const shape = (q: (typeof rows)[number]) => {
      const h = Math.max(0.004, q.top - q.low), k = Math.min(1, h / 0.09), j = q.joint * 0.006 * k, w = Math.sin(q.s * 1.3) * 0.002 + Math.sin(q.s * 5.1) * 0.0012, c = q.pull * k;
      const rise = (t: number) => (q.top > 0.125 ? 0 : G.deck(q.x + q.nx * t, q.z + q.nz * t) - q.top);
      return [[0.0 + j, q.low - 0.03, 0.5], [0.003 + j + w, q.low + h * 0.3, 0.68], [0.007 + j + w + c * 0.2, q.top - 0.026 * k - c * 0.7, 0.86], [0.011 + j + w + c * 0.8, q.top - 0.01 * k - c * 0.7 - j, 0.98], [0.021 + j * 0.5 + c, q.top - 0.002 * k - c * 0.35 - j, 1.06], [0.042 + c * 1.1, q.top + rise(0.042) - j, 1.04], [0.17, q.top + rise(0.17) + 0.001 * k - j, 0.98], [0.29, q.top + rise(0.29) - j, 0.86], [0.301, q.top + rise(0.3) - 0.0015, 0.7]];
    };
    let prev: ReturnType<typeof shape> | null = null;
    const vert = (q: (typeof rows)[number], p: number[][], i: number) => {
      const [t, y, g] = p[i], a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dt = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dt, dy) || 1;
      let v = 0;
      for (let k = 1; k <= i; k++) v += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]);
      const fresh = i > 1 && i < 6 ? Math.min(1, q.pull * 60) : 0, c = mix(face, chip, fresh), dark = g * (q.joint ? 0.5 : 1) * (1 - (i < 5 ? q.dirt * 0.07 : 0));
      add(stone, q.x + q.nx * t, q.z + q.nz * t, { y, n: [(-dy / m) * q.nx, dt / m, (-dy / m) * q.nz], u: q.s, v, dir: [q.nz, -q.nx], tint: [...c.map((n) => n * dark), 0.5] });
    };
    rows.forEach((q, i) => {
      const p = shape(q);
      if (prev && i) {
        const o = rows[i - 1], out = (q.x - o.x) * q.nz - (q.z - o.z) * q.nx < 0;
        for (let k = 0; k < p.length - 1; k++) {
          const list: [number, number][] = [[0, k], [1, k], [1, k + 1], [0, k], [1, k + 1], [0, k + 1]];
          for (const [w, n] of out ? list : list.reverse()) vert(w ? q : o, w ? p : prev, n);
        }
      }
      prev = p;
    });
  };
  const close = (q: Station) => q.z < 9 && q.z > -62 && Math.abs(q.x) < 16;
  for (const l of [west, east, north]) kerb(l, close);
  for (const l of [south, hubWest, hubEast]) kerb(l, () => false);
  kerb(island, (q) => q.z < 12);

  const walls = new Field(-46, -133, 369, 761, 0.25, 5);
  for (const f of [FACADE_WEST, FACADE_EAST]) for (let i = 1; i < f.length; i++) walls.near(f[i - 1][0], f[i - 1][1], f[i][0], f[i][1], 5);
  const back = (l: Station[]): Poly => l.map((q) => at(q, G.KERB_WIDTH));
  const plots: { poly: Poly; line: Station[]; buff: number }[] = [
    { poly: [...back(west), [-27, -98.4], [-27, -8], [-41.3, -8]], line: west, buff: 0 }, { poly: back(east), line: east, buff: 0 }, { poly: back(north), line: north, buff: 0 },
    { poly: [...back(south), [-44, 13], [-44, 56], [44, 56], [44, 6.4]], line: south, buff: 0 }, { poly: back(island).slice(0, -1), line: island, buff: 1 },
    { poly: [...back(hubWest), [-27, -131], [-27, -104]], line: hubWest, buff: 0 }, { poly: [...back(hubEast), [27, -131], [27, -103.6]], line: hubEast, buff: 0 },
  ];
  const slabs = G.slots.map((q) => {
    const half = q.width / 2 + G.FLARE, l = q.line.filter((p) => Math.abs(p.s - q.s) < half + 1), rows: Station[] = [];
    for (let s = -half; s <= half + 1e-6; s += half / 9) {
      const i = Math.max(1, l.findIndex((p) => p.s - q.s >= s)), a = l[i - 1], b = l[i], f = (s + q.s - a.s) / (b.s - a.s);
      rows.push({ x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, nx: a.nx + (b.nx - a.nx) * f, nz: a.nz + (b.nz - a.nz) * f, s: s + q.s });
    }
    const mid = rows[9], place = (i: number, t: number): P => {
      const a = at(rows[i], G.KERB_WIDTH), f = (t - G.KERB_WIDTH) / (G.RAMP_DEPTH - G.KERB_WIDTH), w = (rows[i].s - q.s) * 0.82, b: P = [mid.x + mid.nx * G.RAMP_DEPTH + mid.nz * w, mid.z + mid.nz * G.RAMP_DEPTH - mid.nx * w];
      const flip = (rows[18].x - rows[0].x) * mid.nz - (rows[18].z - rows[0].z) * mid.nx > 0 ? b : ([mid.x + mid.nx * G.RAMP_DEPTH - mid.nz * w, mid.z + mid.nz * G.RAMP_DEPTH + mid.nx * w] as P);
      return [a[0] + (flip[0] - a[0]) * f, a[1] + (flip[1] - a[1]) * f];
    };
    const cells = Array.from({ length: 5 }, (_, k) => Array.from({ length: 18 }, (_, i) => { const u = G.KERB_WIDTH + (k * (G.RAMP_DEPTH - G.KERB_WIDTH)) / 5, v = u + (G.RAMP_DEPTH - G.KERB_WIDTH) / 5; return ccw([place(i, u), place(i + 1, u), place(i + 1, v), place(i, v)]); })).flat();
    return { q, place, cells };
  });
  const cement = linear("#727273");
  for (const { q, cells } of slabs) { const dir: P = [Math.sin(q.heading), Math.cos(q.heading)]; lay(stone, cells, (x, z) => ({ y: G.deck(x, z), n: slope(x, z), u: x * dir[1] - z * dir[0], v: x * dir[0] + z * dir[1], dir: [dir[1], -dir[0]], tint: [...cement, 0.7] })); }
  const ramps = slabs.flatMap((s) => s.cells);
  for (const { poly, line, buff } of plots) {
    const course = ribbon(line, G.KERB_WIDTH, G.KERB_WIDTH + 0.212), find = along(line);
    const lit = (x: number, z: number): P => [Math.max(0, -G.kerbDistance(x, z) - G.KERB_WIDTH), walls.get(x, z)];
    const rest = subtract(subtract(split(poly), ramps), course);
    lay(pave, subtract(course, ramps), (x, z) => { const { s, l, dir } = find(x, z); return { y: G.deck(x, z), u: Math.abs(l) - G.KERB_WIDTH, v: s, dir: [dir[0], dir[1]], edge: lit(x, z), tint: [0.86, 0.84, 0.84, buff] }; });
    lay(pave, grid(rest, 1.25), (x, z) => ({ y: G.deck(x, z), u: x + 20, v: -z, dir: [1, 0], edge: lit(x, z), tint: [1, 1, 1, buff] }));
  }

  const drape = new Drape([road, bed, pave, stone, rail]);
  const stamp = (on: Sheet[], poly: Poly, a: [number, number, number, number], o: { tint?: number[]; iron?: boolean; turn?: boolean } = {}) => {
    const c = ccw(poly), [p0, p1, , p3] = poly, ux = p1[0] - p0[0], uz = p1[1] - p0[1], vx = p3[0] - p0[0], vz = p3[1] - p0[1], uu = ux * ux + uz * uz, vv = vx * vx + vz * vz, l = Math.sqrt(uu);
    for (const { p, y } of drape.over(c, on, intersect)) {
      const byKey = new Map(p.map((q, i) => [q, y[i]]));
      let i = 0;
      const heights = p.map((q) => byKey.get(q)!);
      for (let k = 1; k < p.length - 1; k++) for (i of [0, k + 1, k]) {
        const [x, z] = p[i], u = ((x - p0[0]) * ux + (z - p0[1]) * uz) / uu, v = ((x - p0[0]) * vx + (z - p0[1]) * vz) / vv;
        add(mark, x, z, { y: heights[i], u: (a[0] + (a[2] - a[0]) * u) / 2048, v: 1 - (a[1] + (a[3] - a[1]) * v) / 2048, dir: [ux / l, uz / l], edge: [o.iron ? 0 : 9, 9], tint: o.tint ?? [1, 1, 1, 1] });
      }
    }
  };
  const strip = (on: Sheet[], a: P, b: P, w: number, row: [number, number], from = r() * 900, scale = 680, tint?: number[]) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil((l * scale) / 1900));
    for (let i = 0; i < n; i++) {
      const p = (t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], u = p(i / n), v = p((i + 1) / n), span = (l * scale) / n, s = Math.min(from, 2040 - span);
      stamp(on, rect((u[0] + v[0]) / 2, (u[1] + v[1]) / 2, b[0] - a[0], b[1] - a[1], l / n, w), [s, row[0], s + span, row[1]], { tint });
    }
  };
  const SEAM: [number, number] = [2, 62], TAR: [number, number] = [66, 190], DRY: [number, number] = [194, 318], SCUFF: [number, number] = [322, 446], SAND: [number, number] = [450, 510];

  for (const [z] of cuts) for (const s of [-1, 1]) strip([road], [s * 1.3, z + s * 0.021], [s * 7.4, z + s * 0.12], 0.085, SEAM);
  tracks.forEach((t) => { for (const side of [1, -1]) { let a = t.line[0]; for (const q of t.line.slice(1)) { if (q.s - a.s < 1 && Math.abs(q.nx - a.nx) + Math.abs(q.nz - a.nz) < 0.03) continue; strip([road, stone], at(a, side * (G.BED + 0.012)), at(q, side * (G.BED + 0.012)), 0.075, SEAM, (a.s * 680) % 1100); a = q; } } });
  if (ctx.groves) tracks.forEach((t) => { for (const side of [1, -1]) for (let i = 0; i + 6 < t.line.length; i += 6) strip([road, bed], at(t.line[i], side * (G.BED - 0.02)), at(t.line[i + 6], side * (G.BED - 0.02)), 0.42, SAND, (t.line[i].s * 340) % 1100, 340, [0.2, 0.18, 0.165, 0.8]); });
  for (const q of patches) for (let i = 0; i < 4; i++) strip([road], q.p[i], q.p[(i + 1) % 4], 0.07, SEAM, undefined, 680, [1, 1, 1, 0.75]);
  const roadSpot = (): P => { for (;;) { const p: P = [range(-5.4, 6.8), range(-62, 6)]; if (G.kerbDistance(p[0], p[1]) > 0.45) return p; } };
  const paveSpot = (): P => { for (;;) { const p: P = [r() < 0.5 ? range(-8, -4.9) : range(5.4, 8.6), range(-60, 1)], d = -G.kerbDistance(p[0], p[1]); if (d > 0.1 && d < 3.2) return p; } };
  for (let i = 0; i < 11; i++) { const [x, z] = roadSpot(), a = i % 3 ? range(-0.35, 0.35) : range(1.1, 1.9), l = range(1.6, 3.1); strip([road], [x, z], [x + Math.sin(a) * l, z - Math.cos(a) * l], range(0.15, 0.24), TAR, 0, 2040 / l, [1, 1, 1, 0.85]); }
  for (let i = 0; i < 16; i++) { const [x, z] = roadSpot(), a = range(0, 3.1), l = range(1.2, 3.4); strip([road], [x, z], [x + Math.sin(a) * l, z - Math.cos(a) * l], range(0.13, 0.2), DRY, 0, 2040 / l, [1, 1, 1, range(0.45, 0.8)]); }
  for (let i = 0; i < 34; i++) { const [x, z] = roadSpot(), a = range(-0.12, 0.12), l = range(1.2, 3.4); strip([road, bed], [x, z], [x + Math.sin(a) * l, z - Math.cos(a) * l], range(0.05, 0.12), SCUFF, 0, 2040 / l, [1, 1, 1, range(0.3, 0.75)]); }
  for (const q of G.slots) for (let i = 0; i < 7; i++) { const w = range(-0.5, 0.5) * q.width, x = q.x + Math.cos(q.heading) * w, z = q.z - Math.sin(q.heading) * w, a = q.heading + range(-0.3, 0.3); strip([road, stone], [x - Math.sin(a) * 1, z - Math.cos(a) * 1], [x + Math.sin(a) * 1.1, z + Math.cos(a) * 1.1], 0.09, SCUFF, 0, 950, [1, 1, 1, range(0.3, 0.6)]); }
  for (const { q, place } of slabs) {
    const k = (q.width / 2 / (q.width / 2 + G.FLARE)) * 9, lo = Math.round(9 - k), hi = Math.round(9 + k);
    for (const i of [lo, hi]) strip([stone], place(i, 0.31), place(i, G.RAMP_DEPTH), 0.05, SEAM);
    for (let t = 0.44; t < 1.05; t += 0.115) strip([stone], place(lo, t), place(hi, t), 0.03, SEAM, undefined, 680, [1.6, 1.6, 1.6, 0.6]);
  }
  for (const l of [west, east, north]) {
    let mark0 = 3;
    for (const q of l) { if (q.s < mark0 || q.z > 8 || q.z < -100) continue; mark0 = q.s + range(4.6, 5.6); strip([pave], at(q, G.KERB_WIDTH), at(q, 4.4), 0.06, SAND); strip([stone], at(q, -G.GUTTER), at(q, 0), 0.05, SEAM); }
  }
  const spot = (on: Sheet[], [x, z]: P, size: number, a: [number, number, number, number], o: Parameters<typeof stamp>[3] = {}, turn = range(0, 6.28), ratio = 1) => stamp(on, rect(x, z, Math.sin(turn), Math.cos(turn), size, size * ratio), a, o);
  for (let i = 0; i < 190; i++) { const on = i % 5 < 3 ? paveSpot() : roadSpot(), k = Math.floor(r() * 4), x = 512 + (k % 2) * 256, y = 1536 + (k >> 1) * 256; spot([road, bed, pave], on, range(0.028, 0.06), [x, y, x + 256, y + 256], { tint: [1, 1, 1, range(0.45, 0.95)] }); }
  for (let i = 0; i < 44; i++) { const k = [0, 2, 3, 3][Math.floor(r() * 4)]; spot([road, bed, pave, stone], i % 3 ? roadSpot() : paveSpot(), range(0.35, 1.1) * (k === 3 ? 2 : 1), [k * 512, 1024, k * 512 + 512, 1536], { tint: [1, 1, 1, range(0.15, 0.45)] }); }
  const on = (l: Station[], z: number, x?: number) => l.reduce((a, q) => (Math.hypot(q.z - z, x === undefined ? 0 : q.x - x) < Math.hypot(a.z - z, x === undefined ? 0 : a.x - x) ? q : a));
  const drains = [on(west, -8.2), on(east, -7.6), on(west, -26.6), on(east, -25.4), on(west, -39), on(east, -36.9), on(west, -52), on(north, -55)];
  const iron = (sheets: Sheet[], [x, z]: P, l: number, w: number, dir: P, a: [number, number, number, number], tint = [1, 1, 1, 1]) => stamp(sheets, rect(x, z, dir[0], dir[1], l, w), a, { iron: true, tint });
  for (const q of drains) {
    const p = at(q, -0.17);
    spot([road, stone, bed], at(q, -0.42), 2.3, [0, 1024, 512, 1536], { tint: [1, 1, 1, 0.95] }, Math.atan2(q.nz, -q.nx), 0.62);
    spot([road, stone, bed], [p[0] + q.nz * 0.5, p[1] - q.nx * 0.5], 3, [1536, 1024, 2048, 1536], { tint: [1, 1, 1, 1] }, Math.atan2(q.nz, -q.nx), 0.4);
    iron([road, stone], p, 0.52, 0.3, [q.nz, -q.nx], [1540, 588, 2044, 948]);
  }
  for (const [x, z] of [[2.75, -9.8], [-2.9, -24.2], [2.95, -37.4], [-2.2, -47.6], [3, -58], [4.6, 1.4]] as P[]) { spot([road], [x, z], 0.98, [1536, 1024, 2048, 1536], { tint: [1, 1, 1, 0.8] }); iron([road], [x, z], 0.68, 0.68, [Math.sin(x * 9), Math.cos(x * 9)], [0, 512, 512, 1024]); }
  for (const [x, z] of [[-6.5, -9.2], [7.2, -17.6], [-6.2, -33], [6.9, -33.6], [-6.4, -49], [7.4, -6.9]] as P[]) iron([pave], [x, z], 0.76, 0.57, [0, 1], [518, 578, 1018, 958], [1.15, 1.15, 1.15, 1]);
  for (const [x, z] of [[-5.75, -13.8], [6.45, -13.3], [3.7, -21], [-3.9, -35.6], [6.2, -31.4], [-5.6, -29.2], [2.1, -0.6], [-6.1, -18.4], [4.2, -45.2]] as P[]) iron([road, pave], [x, z], 0.21, 0.21, [Math.sin(z), Math.cos(z)], [1026, 514, 1534, 1022]);
  const trees = TREES.map(([x, z]) => { const l = x < 0 ? west : z < -47 ? north : east, q = on(l, z), t = (x - q.x) * q.nx + (z - q.z) * q.nz; return { q, p: at(q, Math.max(0.79, t)) }; });
  for (const { q, p } of trees) iron([pave], p, 0.92, 0.92, [q.nx, q.nz], [0, 1536, 512, 2048]);
  tracks.forEach(({ line }, k) => { if (k !== 0 && k !== 1 && k !== 2) return; let n = 4; for (const q of line) { if (q.s < n || q.z > 12) continue; n = q.s + 9.1; for (const e of [-1, 1]) strip([rail], at(q, e * G.HALF), at(q, e * (G.HALF + G.HEAD)), 0.02, SEAM, 100); } });

  const leaf = (x: number, z: number, size: number, cell: number, lift: number, curl: number) => {
    const a = range(0, 6.28), c = Math.cos(a), s = Math.sin(a), y = Math.max(...[[0, 0], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]].map(([u, v]) => G.base(x + u * size, z + v * size))) + lift, ratio = cell < 3 ? 0.52 : cell < 5 ? 0.75 : 1, tilt = range(-0.12, 0.12), tx = 1024 + (cell % 4) * 256, ty = 1536 + (cell >> 2) * 256, shade = range(0.6, 1.05), n = cell === 7 ? 6 : 4;
    const point = (i: number, j: number) => {
      const u = i / n - 0.5, v = j / 2 - 0.5, h = cell === 7 ? 0.55 * (1 - Math.hypot(u, v) * 1.5) : curl * (Math.abs(v) * 0.9 + u * u * 2.4) + tilt * u;
      return { x: x + (u * c - v * ratio * s) * size, z: z + (u * s + v * ratio * c) * size, y: y + Math.max(0.001, h * size), u: (tx + 6 + (i / n) * 244) / 2048, v: 1 - (ty + 6 + (j / 2) * 244) / 2048, nx: -(curl * u * 4.8 + tilt), nz: -curl * Math.sign(v) * 0.9 };
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) for (const [p, q] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) {
      const w = point(i + p, j + q), m = Math.hypot(w.nx, w.nz, 1);
      add(litter, w.x, w.z, { y: w.y, n: [(w.nx * c - w.nz * s) / m, 1 / m, (w.nx * s + w.nz * c) / m], u: w.u, v: w.v, dir: [c, s], tint: cell > 4 ? [1, 1, 1] : [shade, shade, shade] });
    }
  };
  const near = (l: Station[], a: number, b: number) => l.filter((q) => q.z < a && q.z > b && Math.abs(q.x) < 12);
  const edges = [near(west, 4, -100), near(east, 3, -43), near(north, -48, -100)];
  const kind = () => { const k = r(); return k < 0.42 ? 0 : k < 0.72 ? 1 : k < 0.86 ? 2 : k < 0.93 ? 3 : 4; };
  for (let i = 0; i < 820; i++) {
    const l = edges[r() < 0.45 ? 0 : r() < 0.75 ? 1 : 2], q = l[Math.floor(r() * l.length)], clump = r() < 0.4 ? drains[Math.floor(r() * drains.length)] : q, j = range(-0.7, 0.7);
    const p = at(clump, -Math.abs(range(0.02, 0.12) + r() * r() * 0.5));
    leaf(p[0] + clump.nz * j, p[1] - clump.nx * j, range(0.035, 0.075), kind(), 0.002, range(0.05, 0.4));
  }
  for (let i = 0; i < 170; i++) { const p = i % 2 ? roadSpot() : paveSpot(); leaf(p[0], p[1], range(0.035, 0.07), kind(), 0.002, range(0.05, 0.35)); }
  for (const { p } of trees) for (let i = 0; i < 26; i++) { const a = range(0, 6.28), d = 0.25 + r() * r() * 2.6; leaf(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, range(0.035, 0.06), kind(), 0.003, range(0.05, 0.3)); }
  for (let i = 0; i < 16; i++) { const p = i < 9 ? roadSpot() : paveSpot(); leaf(p[0], p[1], range(0.014, 0.022), 5 + (i % 2), 0.001, 0.25); }
  for (const [x, z] of [[2.9, -5.2], [3.02, -5.31], [-3.4, -12.6], [4.7, -18.9], [4.62, -18.8], [-4.2, -28.1], [6.3, -15.2]] as P[]) leaf(x, z, range(0.018, 0.026), 7, 0, 0);

  // drifts along the gutter: by the drains, where the water leaves them, and here and there under the trees
  const drifts = sheet();
  for (const q of drains) { const l = [west, east, north].find((k) => k.includes(q))!; drift(drifts, l, q.s + range(-3, -1), range(2.4, 4.4), G.base, range(0.85, 1)); }
  for (const l of edges) for (let s = l[0].s + range(3, 9); s < l[l.length - 1].s - 5; s += range(10, 21)) drift(drifts, l, s, range(2.4, 5.6), G.base, range(0.55, 0.9));

  const m = materials(ctx), group = new T.Group();
  group.name = "road";
  const skirt = new T.Mesh(new T.PlaneGeometry(187.8, 246).rotateX(-Math.PI / 2).translate(36.1, -0.35, -8), new T.MeshStandardMaterial({ color: "#6d665f", roughness: 1 }));
  skirt.name = "road-skirt";
  group.add(finish(road, m.road, "asphalt"), finish(bed, m.bed, "bed"), finish(pave, m.pave, "pave"), finish(stone, m.stone, "stone"), finish(rail, m.rail, "rail"), finish(litter, m.litter, "litter"), skirt);
  const marks = finish(mark, m.mark, "marks");
  const swept = finish(drifts, leaves(ctx), "drift");
  marks.renderOrder = swept.renderOrder = -1;
  group.add(marks, swept);
  return { group, height: G.height, surface: G.surface, ramps: G.ramps, treePits: trees.map(({ p }) => p), kerbDistance: G.kerbDistance, solids: [] };
};
