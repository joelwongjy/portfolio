import * as T from "three";

import { FLOOR, HUB_TREES } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import { drift } from "../road/drift";
import * as G from "./ground";
import { add, Drape, lay, sheet, type Sheet, type Vertex } from "./mesh";
import { beds, castle, COMPASS, decks, EDGE, inner, mainBridge, outer, outline, rocks, tracks, water } from "./plan";
import { area, at, ccw, grid, inside, intersect, ribbon, scraps, split, subtract, type Poly, type Station } from "./shape";

export const linear = (hex: string) => new T.Color(hex).toArray();
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);
const rect = (x: number, z: number, dx: number, dz: number, l: number, w: number): Poly => {
  const m = Math.hypot(dx, dz) || 1, a = (dx / m) * l * 0.5, b = (dz / m) * l * 0.5, c = (-dz / m) * w * 0.5, d = (dx / m) * w * 0.5;
  return [[x - a - c, z - b - d], [x + a - c, z + b - d], [x + a + c, z + b + d], [x - a + c, z - b + d]];
};
const block = (x0: number, x1: number, z0: number, z1: number): Poly => ccw([[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
const bounds = (p: Poly) => { let [a, b, c, d] = [1e9, 1e9, -1e9, -1e9]; for (const [x, z] of p) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };
const meet = (a: number[], b: number[]) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const disc = (c: P, r: number, n = 48): Poly => ccw(Array.from({ length: n }, (_, i): P => { const a = (i / n) * Math.PI * 2; return [c[0] + Math.sin(a) * r, c[1] - Math.cos(a) * r]; }));
const annulus = (c: P, a: number, b: number, n = 48): Poly[] => Array.from({ length: n }, (_, i) => { const [p, q] = [(i / n) * Math.PI * 2, ((i + 1) / n) * Math.PI * 2], v = (t: number, r: number): P => [c[0] + Math.sin(t) * r, c[1] - Math.cos(t) * r]; return ccw([v(p, a), v(q, a), v(q, b), v(p, b)]); });

export const SLATE = "#505356", CLAY = "#86695d";
export const ORBIT: P = [61.3, -172.6];
export const polar = (s: Sheet, pieces: Poly[], c: P, tint: number[], edge: P, level: (x: number, z: number) => number) => {
  for (const p of pieces) {
    const m = p.reduce((q, [x, z]) => [q[0] + x / p.length, q[1] + z / p.length], [0, 0]), a = Math.round(Math.atan2(m[0] - c[0], c[1] - m[1]) * 32 / Math.PI - 0.5) * Math.PI / 32 + Math.PI / 64, dir: P = [Math.cos(a), Math.sin(a)], r = Math.hypot(m[0] - c[0], m[1] - c[1]);
    lay(s, [p], (x, z) => ({ y: level(x, z), u: (x - c[0]) * dir[0] + (z - c[1]) * dir[1] + a * r + 100, v: (x - c[0]) * -dir[1] + (z - c[1]) * dir[0] + 50, dir, edge, tint }));
  }
};

export const along = (line: Station[]) => {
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

export const buildFloor = (low: boolean) => {
  const r = random(1955), range = (a: number, b: number) => a + (b - a) * r();
  const road = sheet(), bed = sheet(), pave = sheet(), slab = sheet(), stone = sheet(), rail = sheet(), mark = sheet(), litter = sheet(), soil = sheet();
  const lift = (z: number) => (z > -131 ? 0.004 : 0);
  const crown = (x: number, z: number) => {
    const d = Math.max(0, G.kerbDistance(x, z)), y = G.camber(d) + lift(z);
    const e = 0.15, a = (G.camber(G.kerbDistance(x - e, z)) - G.camber(G.kerbDistance(x + e, z))) / (2 * e), b = (G.camber(G.kerbDistance(x, z - e)) - G.camber(G.kerbDistance(x, z + e))) / (2 * e), l = Math.hypot(a, b, 1);
    return { y, d, n: (d < 0.2 ? [0, 1, 0] : [a / l, 1 / l, b / l]) as [number, number, number] };
  };
  const slope = (x: number, z: number): [number, number, number] => {
    const e = 0.12, a = (G.deck(x - e, z) - G.deck(x + e, z)) / (2 * e), b = (G.deck(x, z - e) - G.deck(x, z + e)) / (2 * e), l = Math.hypot(a, b, 1);
    return [a / l, 1 / l, b / l];
  };

  const inn = G.HALF - G.GROOVE - G.LIP, out = G.HALF + G.HEAD;
  const runs = tracks.map((line) => {
    const pair = (a: number, b: number) => [...ribbon(line, a, b), ...ribbon(line, -b, -a)];
    return { line, full: ribbon(line, -G.BED, G.BED), brick: [...ribbon(line, -inn, inn), ...pair(out, G.BED)], groove: pair(G.HALF - G.GROOVE, G.HALF), head: pair(G.HALF, out), lip: pair(inn, G.HALF - G.GROOVE), all: pair(inn, out) };
  });
  const rough = (list: Poly[]) => { const boxes = list.map(bounds); return (p: Poly) => { const b = bounds(p); return list.filter((_, i) => meet(b, boxes[i])); }; };
  const minus = (pieces: Poly[], cuts: Poly[]) => { const near = rough(cuts); return pieces.flatMap((p) => subtract([p], near(p))); };
  const steel = (pieces: Poly[], line: Station[], kind: number, up: number) => {
    const find = along(line);
    for (const p of pieces) lay(rail, [p], (x, z) => {
      const { s, l, dir } = find(x, z), a = Math.abs(l), side = Math.sign(l) || 1, k = crown(x, z);
      const u = kind === 0 ? (a - G.HALF + G.GROOVE) / G.GROOVE : kind === 1 ? (a - G.HALF) / G.HEAD : (a - inn) / G.LIP;
      return { ...k, y: k.y + up, u, v: s, dir: [dir[1] * side, -dir[0] * side], tint: [kind === 1 ? 1 : kind === 2 ? 0.85 : 0, side > 0 ? 0.1 : 0.6, kind ? 1 : 0.35] };
    });
  };
  const masonry = (pieces: Poly[], line: Station[], tint: number[]) => {
    const find = along(line);
    for (const p of pieces) {
      const c = p.reduce((a, q) => [a[0] + q[0] / p.length, a[1] + q[1] / p.length], [0, 0]), rim = Math.abs(find(c[0], c[1]).l) > G.BED - 0.112;
      lay(bed, [p], (x, z) => {
        const { s, l, dir } = find(x, z), k = crown(x, z);
        return rim ? { ...k, u: s, v: G.BED - Math.abs(l) + 0.224 * 3, dir: [dir[1], -dir[0]], tint } : { ...k, u: l + 5, v: -s, dir, tint };
      });
    }
  };
  runs.forEach((t, k) => {
    const others = runs.filter((_, i) => i !== k), earlier = runs.slice(0, k), all = (l: typeof runs, key: "groove" | "head" | "lip" | "all" | "full") => l.flatMap((o) => o[key]);
    steel(minus(t.groove, all(earlier, "groove")), t.line, 0, -0.024);
    steel(minus(minus(t.head, all(others, "groove")), all(earlier, "head")), t.line, 1, G.RAIL_TOP);
    steel(minus(minus(minus(t.lip, all(others, "groove")), all(others, "head")), all(earlier, "lip")), t.line, 2, 0.001);
    const rim = [...ribbon(t.line, G.BED - 0.112, G.BED), ...ribbon(t.line, -G.BED, -G.BED + 0.112)];
    const field = minus(minus(t.brick, all(others, "all")), all(earlier, "full")), near = rough(rim);
    masonry(field.flatMap((q) => near(q).map((e) => intersect(q, e)).filter((e) => e.length)), t.line, [0.92, 0.92, 0.92]);
    masonry(minus(field, rim), t.line, [1, 1, 1]);
    for (const e of [G.HALF - G.GROOVE, G.HALF]) for (const side of [1, -1]) for (let i = 1; i < t.line.length; i++) {
      const a = t.line[i - 1], b = t.line[i], p = at(a, e * side), q = at(b, e * side), facing = (e === G.HALF ? -1 : 1) * side;
      const wall = [[p, 0], [q, 0], [q, 1], [p, 0], [q, 1], [p, 1]] as [P, number][], ax = q[0] - p[0], az = q[1] - p[1];
      for (const [c, up] of facing * (a.nx * az - a.nz * ax) > 0 ? wall : wall.reverse()) add(rail, c[0], c[1], { y: crown(c[0], c[1]).y + (up ? 0.002 : -0.025), n: [a.nx * facing, 0, a.nz * facing], u: 0, v: a.s, dir: [a.nz, -a.nx], tint: [0, 0.3, up ? 1.3 : 0.3] });
    }
  });
  const taken = runs.flatMap((t) => t.full);
  const roadPieces = split(G.roadOuter, [G.island]);
  const gutters = [ribbon(outer, -G.GUTTER, 0), ribbon(inner, -G.GUTTER, 0)];
  const throat = ccw([[0.1, -137.5], [5.6, -149.0], [4.3, -150.35], [-4.4, -150.2], [-5.5, -149.2]]);
  const wedge = minus(minus(split(throat).flatMap((p) => roadPieces.map((q) => intersect(p, q)).filter((q) => q.length)), taken), gutters.flat());
  lay(bed, grid(wedge, 1.25), (x, z) => ({ ...crown(x, z), u: x + 5, v: -z, dir: [1, 0], tint: [0.95, 0.95, 0.95] }));

  const tone = { old: linear("#66686c"), dark: linear("#54565a"), pale: linear("#747475"), fresh: linear("#4d4f53") };
  const centre: P = [0.35, -171.8];
  const spots = (list: number[][]) => list.map(([x, z, w, l, a, c], i) => ({ p: ccw(rect(x, z, Math.sin(a), Math.cos(a), l, w)), c: [tone.dark, tone.fresh, tone.pale][c], u: 1.7 * (i + 1) }));
  const patches = spots([[-2.9, -134.4, 1.1, 2.2, 0.02, 0], [-26.2, -166, 1.5, 3.4, 0.2, 0], [26.4, -178.5, 1.6, 2.4, 0.3, 1], [9.5, -196.6, 1.3, 3.2, 1.35, 2], [-14.6, -194.2, 1.1, 2.6, 0.9, 0], [18.3, -151.5, 1.2, 1.9, 0.8, 1]]);
  let field = minus(minus(minus(grid(roadPieces, 6), taken), wedge), gutters.flat());
  const asphalt = (c: number[], off: number, row?: (x: number, z: number) => number) => (x: number, z: number) => { const k = crown(x, z); return { ...k, u: x + off, v: -z + off * 2, dir: [1, 0] as P, edge: [k.d - G.GUTTER, row?.(x, z) ?? 9] as P, tint: c }; };
  for (const q of patches) lay(road, grid(field.map((f) => intersect(f, q.p)).filter((f) => f.length), 1.6), asphalt(q.c, q.u));
  field = minus(field, patches.map((q) => q.p));
  const cuts: [P, P][] = [], n = 30;
  for (let i = 0; i < n; i++) {
    const a = ((i + range(-0.18, 0.18)) / n) * Math.PI * 2, dir: P = [Math.sin(a), -Math.cos(a)], reach = (from: number, to: number) => { for (let t = from; t < to; t += 0.1) if (!(G.kerbDistance(centre[0] + dir[0] * t, centre[1] + dir[1] * t) > G.GUTTER)) return t; return to; };
    const mid = 25.6, a0 = mid - 0.1;
    if (Math.abs(centre[0] + dir[0] * mid) < 5 && dir[1] > 0) continue;
    let near = a0; while (near > 18 && G.kerbDistance(centre[0] + dir[0] * near, centre[1] + dir[1] * near) > G.GUTTER) near -= 0.1;
    let track = a0; while (track > near && G.railDistance(centre[0] + dir[0] * track, centre[1] + dir[1] * track) > G.BED) track -= 0.05;
    cuts.push([[centre[0] + dir[0] * track, centre[1] + dir[1] * track], [centre[0] + dir[0] * reach(mid, 34), centre[1] + dir[1] * reach(mid, 34)]]);
  }
  const bays: { p: Poly; c: number[]; row: (x: number, z: number) => number }[] = cuts.map(([a], i) => {
    const b = cuts[(i + 1) % cuts.length][0], far = (p: P): P => { const d = Math.hypot(p[0] - centre[0], p[1] - centre[1]); return [centre[0] + ((p[0] - centre[0]) / d) * 40, centre[1] + ((p[1] - centre[1]) / d) * 40]; }, t = range(-0.5, 0.55), away = (p: P, q: P) => { const v = Math.atan2(p[0] - centre[0], centre[1] - p[1]) - Math.atan2(q[0] - centre[0], centre[1] - q[1]); return v - Math.round(v / (Math.PI * 2)) * Math.PI * 2; }, wide = away(b, a);
    return { p: ccw([centre, far(a), far(b)]), row: (x, z) => 10 + i * 2 + Math.min(1.9999, Math.max(0, (2 * away([x, z], a)) / wide)), c: mix(tone.old, t > 0 ? tone.pale : tone.dark, Math.abs(t)) };
  });
  const cells = grid(field, 2.5);
  for (const b of bays) lay(road, cells.map((f) => intersect(f, b.p)).filter((f) => f.length), asphalt(b.c, b.c[0] * 90, b.row));
  lay(road, minus(cells, bays.map((q) => q.p)), asphalt(tone.old, 0));

  const concrete = linear("#6c6d6e");
  [outer, inner].forEach((l, i) => {
    const find = along(l);
    for (const q of gutters[i]) lay(stone, minus([q], taken), (x, z) => { const { s, l: t, dir } = find(x, z), k = crown(x, z), g = 0.56 + 0.3 * Math.min(1, Math.abs(t) / G.GUTTER); return { ...k, u: s, v: t, dir: [dir[1], -dir[0]], tint: [...concrete.map((v) => v * g), 0.9] }; });
  });

  const face = linear("#7a7a78"), chip = linear("#8d8c88");
  type Row = { main: boolean; x: number; z: number; nx: number; nz: number; s: number; pull: number; joint: number; top: number; low: number; dirt: number };
  const kerb = (l: Station[], shape: (q: Row) => number[][], step: (q: Station) => number, tops: (q: Row) => [number, number], tint = face, bare = false) => {
    const rows: Row[] = [];
    let nextJoint = 1.1, chipAt = 0.6, chipEnd = 0, chipDeep = 0;
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1], b = l[i], d = b.s - a.s, k = Math.max(1, Math.ceil(d / step(a))), stops = Array.from({ length: k }, (_, j) => a.s + (d * j) / k), joints: number[] = [];
      while (nextJoint < b.s) { if (nextJoint >= a.s && !bare) { joints.push(nextJoint); stops.push(nextJoint - 0.009, nextJoint, nextJoint + 0.009); } nextJoint += range(1.75, 2.05); }
      if (i === l.length - 1) stops.push(b.s);
      stops.sort((p, q) => p - q);
      for (const s of stops) {
        const f = d ? (s - a.s) / d : 0, x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f, nx = a.nx + (b.nx - a.nx) * f, nz = a.nz + (b.nz - a.nz) * f;
        if (s > chipAt) { chipEnd = s + range(0.05, 0.3); chipDeep = range(0.004, 0.016); chipAt = s + range(1, 6); }
        const q: Row = { main: s === a.s || s === b.s, x, z, nx, nz, s, pull: s < chipEnd ? chipDeep * range(0.5, 1) : 0, joint: joints.some((v) => Math.abs(v - s) < 0.004) ? 1 : 0, top: 0, low: 0, dirt: r() };
        [q.top, q.low] = tops(q);
        rows.push(q);
      }
    }
    const thin = (p: number[][]) => (p.length < 6 ? p.filter((_, i) => i !== 1) : [p[1], p[4], p[6], p[p.length - 1]]);
    const vert = (q: Row, p: number[][], i: number) => {
      const [t, y, g] = p[i], a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], dt = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dt, dy) || 1;
      let v = 0;
      for (let k = 1; k <= i; k++) v += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]);
      const fresh = i > 1 && i < 5 ? Math.min(1, q.pull * 60) : 0, c = mix(tint, chip, fresh), dark = g * (q.joint ? 0.5 : 1) * (1 - (i < 5 ? q.dirt * 0.07 : 0));
      add(stone, q.x + q.nx * t, q.z + q.nz * t, { y, n: [(-dy / m) * q.nx, dt / m, (-dy / m) * q.nz], u: q.s, v, dir: [q.nz, -q.nx], tint: [...c.map((w) => w * dark), 0.5] });
    };
    const run = (list: Row[], cut: (p: number[][]) => number[][]) => {
      let prev: number[][] | null = null;
      list.forEach((q, i) => {
        const p = cut(shape(q));
        if (prev && i) {
          const o = list[i - 1], outward = (q.x - o.x) * q.nz - (q.z - o.z) * q.nx < 0;
          if (q.top > -50 && o.top > -50) for (let k = 0; k < p.length - 1; k++) {
            const turns: [number, number][] = [[0, k], [1, k], [1, k + 1], [0, k], [1, k + 1], [0, k + 1]];
            for (const [w, m] of outward ? turns : turns.reverse()) vert(w ? q : o, w ? p : prev, m);
          }
        }
        prev = p;
      });
    };
    for (let from = 0; from < rows.length - 1;) {
      let to = from + 1;
      while (to < rows.length - 1 && !(rows[to].main && rows[to].s - rows[from].s > 7)) to++;
      const part = rows.slice(from, to + 1), a = stone.pos.length / 3;
      run(part, (p) => p);
      const b = stone.pos.length / 3;
      run(part.filter((q, i) => i === 0 || i === part.length - 1 || q.main), thin);
      const c = stone.pos.length / 3;
      if (b > a) { const [p, q] = [part[0], part[part.length - 1]]; stone.items.push({ x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, r: (q.s - p.s) / 2, levels: [[a, b - a], [b, c - b]] }); }
      from = to;
    }
  };
  const street = (q: Row) => {
    const h = Math.max(0.004, q.top - q.low), k = Math.min(1, h / 0.09), j = q.joint * 0.006 * k, w = Math.sin(q.s * 1.3) * 0.002 + Math.sin(q.s * 5.1) * 0.0012, c = q.pull * k;
    const rise = (t: number) => (q.top > 0.125 ? 0 : G.deck(q.x + q.nx * t, q.z + q.nz * t) - q.top);
    return [[0.0 + j, q.low - 0.03, 0.5], [0.003 + j + w, q.low + h * 0.3, 0.68], [0.007 + j + w + c * 0.2, q.top - 0.026 * k - c * 0.7, 0.86], [0.011 + j + w + c * 0.8, q.top - 0.01 * k - c * 0.7 - j, 0.98], [0.021 + j * 0.5 + c, q.top - 0.002 * k - c * 0.35 - j, 1.06], [0.17, q.top + rise(0.17) + 0.001 * k - j, 0.98], [0.29, q.top + rise(0.29) - j, 0.86], [0.301, q.top + rise(0.3) - 0.0015, 0.7]];
  };
  const byRamp = (q: Station) => (G.slots.some((s) => Math.abs(Math.hypot(q.x - s.x, q.z - s.z) - s.width / 2 - s.flare / 2) < s.flare / 2 + 0.4) ? 0.32 : 1.4);
  for (const l of [outer, inner]) kerb(l, street, byRamp, (q) => [G.deck(q.x + q.nx * 0.02, q.z + q.nz * 0.02), G.camber(0)]);

  const plots = beds.map((b) => ({ ...b, poly: outline(b.line) }));
  const waterEdge = (x: number, z: number) => G.bankDistance(x, z) < 0.75;
  const drowned = (x: number, z: number) => waterEdge(x, z) || G.onWater(x, z) || inside(castle, x, z);
  const curb = linear("#827d74");
  const EDGING = 0.2;
  for (const b of plots) {
    const high = b.kind === "middle" ? 0.34 : b.kind === "lawn" ? 0.17 : 0.13, broad = b.kind === "middle" ? 0.32 : EDGING;
    const bare = b.kind === "garden" || b.kind === "lawn", shore = bare && b.line.some((q) => G.bankDistance(q.x, q.z) < 4), line = bare ? b.line.filter((q, i, l) => { if (!i || i === l.length - 1) return true; const o = l[i - 1], n = l[i + 1]; return i % 2 === 0 || o.nx * n.nx + o.nz * n.nz < 0.985; }) : b.line;
    kerb(line, (q) => { const j = q.joint * 0.005, c = q.pull; return [[j, bare && G.bankDistance(q.x, q.z) < 4 ? Math.min(q.low, G.soil(q.x, q.z)) - 0.12 : q.low - 0.04, 0.55], [0.008 + j + c * 0.6, q.top - 0.022 - c * 0.5, 0.92], [0.026 + c, q.top - 0.002 - j, 1.05], [broad - 0.015, q.top - j, 0.94], ...(bare && !shore ? [] : [[broad, shore ? Math.min(q.top - high, G.soil(q.x + q.nx * 0.2, q.z + q.nz * 0.2)) - 0.1 : q.top - high * 0.8, 0.5]])]; }, () => 3, (q) => {
      const x = q.x + q.nx * 0.1, z = q.z + q.nz * 0.1;
      if (drowned(x, z) || plots.some((o) => o !== b && inside(o.poly, q.x - q.nx * 0.12, q.z - q.nz * 0.12))) return [-99, 0];
      const y = G.level(x, z);
      return [y + high, y];
    }, b.kind === "middle" ? linear("#8b8478") : curb, bare);
  }

  const holes = [...plots.flatMap((b) => split(b.poly)), ...minus(water.flatMap((w) => split(w)), decks.flatMap((w) => split(ccw(w)))), ...split(ccw(castle)), ...mainBridge.flatMap((w) => split(ccw(w))), ...rocks.flatMap((w) => split(ccw(w)))];
  const dirt = [...water.flatMap((w) => split(w)), ...split(ccw(castle))];
  for (const b of plots) lay(soil, minus(grid(split(b.poly), 6).flatMap((p) => { const q = bounds(p); return G.bankDistance((q[0] + q[2]) / 2, (q[1] + q[3]) / 2) < 4 ? grid([p], 2.5) : [p]; }), dirt), (x, z) => ({ y: z > -131 ? G.level(x, z) + 0.05 : b.kind === "middle" ? G.level(x, z) + 0.26 : G.soil(x, z), u: x, v: z, dir: [1, 0], tint: [1, 1, 1] }));

  lay(soil, minus(grid(rocks.flatMap((w) => split(ccw(w))), 0.8), [...dirt, ...plots.flatMap((b) => split(b.poly))]), (x, z) => ({ y: G.soil(x, z), u: x, v: z, dir: [1, 0], tint: [1, 1, 1] }));
  for (const b of plots) if (b.kind === "garden") {
    const over = split(b.poly).flatMap((p) => water.flatMap((w) => split(w)).map((w) => intersect(p, w))).filter((p) => p.length > 2), size = over.reduce((n, p) => n + Math.abs(area(p)), 0);
    if (size < 4) lay(soil, grid(over, 0.8), (x, z) => ({ y: Math.min(-0.03, G.soil(x, z)), u: x, v: z, dir: [1, 0], tint: [1, 1, 1] }));
  }

  const slabs = G.slots.filter((q) => !G.wide(q)).map((q) => {
    const half = q.width / 2 + q.flare, l = q.line.filter((p) => Math.abs(p.s - q.s) < half + 1.5), rows: Station[] = [], m = 10;
    for (let i = 0; i <= m * 2; i++) {
      const s = (-1 + i / m) * half, k = Math.max(1, l.findIndex((p) => p.s - q.s >= s)), a = l[k - 1], b = l[k], f = (s + q.s - a.s) / (b.s - a.s || 1);
      rows.push({ x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, nx: a.nx + (b.nx - a.nx) * f, nz: a.nz + (b.nz - a.nz) * f, s: s + q.s });
    }
    const place = (i: number, t: number): P => at(rows[i], t), deep = (k: number) => G.KERB_WIDTH + (k * (q.depth - G.KERB_WIDTH)) / 4;
    const tiles = Array.from({ length: 4 }, (_, k) => Array.from({ length: m * 2 }, (_, i) => ccw([place(i, deep(k)), place(i + 1, deep(k)), place(i + 1, deep(k + 1)), place(i, deep(k + 1))]))).flat();
    return { q, place, tiles, m };
  });
  const cement = linear("#727273"), fine = { y: G.deck, n: slope };
  for (const { q, tiles } of slabs) { const dir: P = [Math.sin(q.heading), Math.cos(q.heading)]; lay(stone, tiles, (x, z) => ({ y: fine.y(x, z), n: fine.n(x, z), u: x * dir[1] - z * dir[0], v: x * dir[0] + z * dir[1], dir: [dir[1], -dir[0]], tint: [...cement, 0.7] })); }
  const ramped = slabs.flatMap((s) => s.tiles);

  const [plain, forecourt, court, side, terra, terraDark] = ["#77746e", "#62676a", "#77736c", "#76716a", "#6d615b", "#5f534e"].map(linear);
  const outerCuts = [...split(G.roadOuter), ...ribbon(outer, 0, G.KERB_WIDTH)], islandCuts = ribbon(inner, 0, G.KERB_WIDTH);
  const course = [...ribbon(outer, G.KERB_WIDTH, G.KERB_WIDTH + 0.212), ...ribbon(inner, G.KERB_WIDTH, G.KERB_WIDTH + 0.212)];
  const fineCell = (p: Poly) => { const b = bounds(p); return G.slots.some((q) => G.wide(q) && Math.abs((b[0] + b[2]) / 2 - q.x) < q.width / 2 + q.flare + 4 && Math.abs((b[1] + b[3]) / 2 - q.z) < q.width / 2 + q.depth + 2 && G.drop((b[0] + b[2]) / 2, (b[1] + b[3]) / 2) + G.drop(b[0], b[1]) + G.drop(b[2], b[3]) + G.drop(b[0], b[3]) + G.drop(b[2], b[1]) > 0); };
  const tiles: Poly[] = [];
  for (let x = EDGE.west; x < EDGE.east; x += 3) for (let z = EDGE.south; z > EDGE.north; z -= 3) tiles.push(block(x, Math.min(EDGE.east, x + 3), Math.max(EDGE.north, z - 3), z));
  for (const s of [-1, 1]) for (let x = 27; x < 60; x += 3) for (let z = -131; z < -98; z += 3) { const e = s > 0 ? EDGE.east : -EDGE.west; if (x < e) tiles.push(block(s * x, s * Math.min(e, x + 3), z, Math.min(-98, z + 3))); }
  const loose = scraps(holes, [EDGE.west, EDGE.north, EDGE.east, EDGE.south], 15), whole = minus(minus(tiles, holes), [...outerCuts, ...ramped]), open: Poly[] = [], odd: Poly[] = [];
  for (const p of whole) (loose(p) ? odd : open).push(p);
  lay(soil, odd, (x, z) => ({ y: G.soil(x, z), u: x, v: z, dir: [1, 0], tint: [1, 1, 1] }));
  const under = (x: number, z: number, e: number) => {
    const cell = block(x, x + e, z - e, z), ring = [...cell, [x + e / 2, z - e / 2] as P];
    if (!ring.some(([a, b]) => G.inBed(a, b) || rocks.some((q) => inside(q, a, b)))) return;
    if (ring.every(([a, b]) => G.bankDistance(a, b) > 0.25 && !G.onWater(a, b) && !inside(castle, a, b) && G.kerbDistance(a, b) < 0)) lay(soil, [cell], (a, b) => ({ y: Math.min(G.level(a, b), G.soil(a, b)) - 0.16, u: a, v: b, dir: [1, 0], tint: [0.6, 0.6, 0.6] }));
    else if (e > 0.5) for (const i of [0, 1]) for (const j of [0, 1]) under(x + (i * e) / 2, z - (j * e) / 2, e / 2);
  };
  for (let x = EDGE.west; x < EDGE.east; x += 4) for (let z = EDGE.south; z > EDGE.north; z -= 4) under(x, z, 4);
  const isle = minus(minus(grid(split(G.island), 3), holes), [...islandCuts, ...ramped]);
  const lit = (x: number, z: number): P => [Math.max(0, -G.kerbDistance(x, z) - G.KERB_WIDTH), 5];
  const top = (x: number, z: number) => (z > -131 ? G.level(x, z) : G.deck(x, z));
  const brick = (x: number, z: number): Vertex => ({ y: top(x, z), n: slope(x, z), u: x + 20, v: -z, dir: [1, 0], edge: lit(x, z), tint: [1, 1, 1, 0] });
  const worn = (x: number, z: number): Vertex => ({ ...brick(x, z), tint: [0.8, 0.74, 0.74, 0] });
  const paved = (tint: number[], flag: number, turn = 0, off = 0) => (x: number, z: number): Vertex => { const [c, s] = [Math.cos(turn), Math.sin(turn)]; return { y: top(x, z), n: slope(x, z), u: x * c + z * s + 200 + off, v: -x * s + z * c + 400 + off, dir: [c, s], edge: [9, 9], tint: [...tint, flag] }; };
  const all = [...open, ...isle];
  const pull = (from: Poly[], zone: Poly[]): [Poly[], Poly[]] => { const near = rough(zone); return [from.flatMap((p) => near(p).map((q) => intersect(p, q)).filter((q) => q.length)), minus(from, zone)]; };
  let rest = all, got: Poly[];
  const dense = (ps: Poly[]) => ps.flatMap((p) => (fineCell(p) ? grid([p], 0.8) : [p]));
  [got, rest] = pull(rest, course);
  const finders = [along(outer), along(inner)];
  lay(pave, got, (x, z) => { const { s, l, dir } = finders[inside(G.island, x, z) ? 1 : 0](x, z); return { y: top(x, z), n: slope(x, z), u: Math.abs(l) - G.KERB_WIDTH, v: s, dir: [dir[0], dir[1]], edge: lit(x, z), tint: [0.86, 0.84, 0.84, 0] }; });

  const tail = split(G.island);
  [got, rest] = pull(rest, tail);
  lay(pave, grid(got, 2.5), worn);
  const star: { p: Poly; c: number[]; f: number }[] = [];
  const point = (a: number, d: number): P => [COMPASS[0] + Math.sin(a) * d, COMPASS[1] - Math.cos(a) * d];
  const [sky, deep, cream, sand] = ["#7d8c91", "#5f727c", "#918b80", "#7f766a"].map(linear);
  for (const [long, wide, from, a0, b0] of [[3.55, 0.92, Math.PI / 4, deep, sky], [4.05, 1.0, 0, cream, sand]] as [number, number, number, number[], number[]][]) for (let i = 0; i < 4; i++) {
    const a = from + (i * Math.PI) / 2;
    star.push({ p: ccw([COMPASS, point(a, long), point(a + Math.PI / 4, wide)]), c: a0, f: 0 }, { p: ccw([COMPASS, point(a, long), point(a - Math.PI / 4, wide)]), c: b0, f: 0 });
  }
  star.reverse();
  const smooth = (tint: number[], off: number) => (x: number, z: number): Vertex => ({ y: top(x, z), n: slope(x, z), u: x + off, v: z + off * 1.7, dir: [1, 0], edge: [9, 9], tint });
  star.push(...annulus(COMPASS, 4.1, 4.24).map((p) => ({ p, c: cream, f: 0 })), ...annulus(COMPASS, 4.24, 5.05).map((p, i) => ({ p, c: mix(terra, terraDark, (i % 3) * 0.3), f: 0 })), ...annulus(COMPASS, 5.05, 5.17).map((p) => ({ p, c: cream, f: 0 })), ...annulus(COMPASS, 6.9, 7.25).map((p, i) => ({ p, c: mix(terra, terraDark, (i % 4) * 0.25), f: 0 })));
  for (const s of star) { [got, rest] = pull(rest, [s.p]); lay(road, got, smooth(s.c, s.c[0] * 40)); }
  [got, rest] = pull(rest, split(disc(COMPASS, 4.1)));
  lay(road, got, smooth(linear("#5c6367"), 3));
  const lane = [block(-0.9, 0.9, COMPASS[1] + 5.17, -198), block(-0.9, 0.9, -221.6, COMPASS[1] - 5.17), block(-4.6, 4.6, -222.6, -221.7)];
  [got, rest] = pull(rest, lane);
  lay(slab, dense(got), paved(terra, 1, Math.PI / 2));
  const mouth = [block(-4.6, 4.6, -224.5, -222.6)];
  [got, rest] = pull(rest, mouth);
  lay(slab, got, paved(linear("#77746f"), 1));

  const band = ribbon(outer, G.KERB_WIDTH + 0.212, 3.1), plaza = [block(-27, 27, -141.2, -131)];
  [got, rest] = pull(rest, [...plaza, ...band]);
  lay(pave, dense(got).flatMap((p) => grid([p], 2.5)), brick);
  const trim = [...ribbon(outer, 3.1, 3.32), block(-27, 27, -141.42, -141.2), block(-27.22, -27, -141.42, -98), block(27, 27.22, -141.42, -98)];
  [got, rest] = pull(rest, trim);
  lay(stone, got, (x, z) => ({ y: top(x, z), n: slope(x, z), u: x + z, v: x - z, dir: [1, 0], tint: [...linear("#77756f"), 0.4] }));
  const strips: Poly[] = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.2; if (Math.cos(a) > 0.85 || (Math.cos(a) < -0.6 && Math.abs(Math.sin(a)) < 0.5)) continue; const long = Math.sin(a) > 0.7 ? 14 : 28, mid = 33 + long / 2; strips.push(rect(centre[0] + Math.sin(a) * mid, centre[1] - Math.cos(a) * mid, Math.sin(a), -Math.cos(a), long, 0.62)); }
  const outside = strips.map((p) => ccw(p));
  let zone = rest;
  const pick = (test: (x: number, z: number) => boolean): Poly[] => { const yes: Poly[] = [], no: Poly[] = []; for (const p of zone) { const b = bounds(p); (test((b[0] + b[2]) / 2, (b[1] + b[3]) / 2) ? yes : no).push(p); } zone = no; return yes; };
  const court1 = pick((x, z) => z < -257 || (Math.abs(x) < 15 && z < -248)), front = pick((x, z) => z < -197 && z > -224 && Math.abs(x) < 17), paths = pick((_, z) => z < -224), around = zone;
  lay(slab, court1, paved(court, 1, 0.02, 3));
  lay(slab, dense(front), paved(forecourt, 0, 0, 1.1));
  lay(slab, paths, paved(side, 0, 0.25, 7));
  const [red, grey] = pull(around, outside);
  lay(pave, dense(red), (x, z) => { const a = Math.atan2(x - centre[0], centre[1] - z), k = Math.round((a - 0.2) / (Math.PI / 8)) * (Math.PI / 8) + 0.2, [s, c] = [Math.sin(k), -Math.cos(k)]; return { ...brick(x, z), u: (x - centre[0]) * s + (z - centre[1]) * c, v: (x - centre[0]) * -c + (z - centre[1]) * s + 50, dir: [s, c] }; });
  const [ringed, field2] = pull(grey, annulus(ORBIT, 11.4, 13.6, 64));
  polar(slab, ringed, ORBIT, [...linear(CLAY), 0], [9, 9], top);
  const bar = pull(field2, [ccw([[centre[0] + 24, centre[1] - 24.9], [centre[0] + 52, centre[1] - 52.9], [centre[0] + 52, centre[1] - 52], [centre[0] + 24, centre[1] - 24]])]);
  lay(slab, dense(bar[0]), paved(linear(CLAY), 0, Math.PI / 4));
  const [gate, still] = pull(bar[1], [ccw([centre, [centre[0] + 52, centre[1] - 52], [56, -224], [56, -126.1]])]);
  lay(slab, dense(gate), paved(linear(SLATE), 0, 0.42, 0.4));
  lay(slab, dense(still), paved(plain, 0, 0, 0.4));

  const drape = new Drape([road, bed, pave, stone, rail, slab]);
  const stamp = (on: Sheet[], poly: Poly, a: [number, number, number, number], o: { tint?: number[]; iron?: boolean } = {}) => {
    const c = ccw(poly), [p0, p1, , p3] = poly, ux = p1[0] - p0[0], uz = p1[1] - p0[1], vx = p3[0] - p0[0], vz = p3[1] - p0[1], uu = ux * ux + uz * uz, vv = vx * vx + vz * vz, l = Math.sqrt(uu);
    for (const { p, y } of drape.over(c, on, intersect)) for (let k = 1; k < p.length - 1; k++) for (const i of [0, k + 1, k]) {
      const [x, z] = p[i], u = ((x - p0[0]) * ux + (z - p0[1]) * uz) / uu, v = ((x - p0[0]) * vx + (z - p0[1]) * vz) / vv;
      add(mark, x, z, { y: y[i], u: (a[0] + (a[2] - a[0]) * u) / 2048, v: 1 - (a[1] + (a[3] - a[1]) * v) / 2048, dir: [ux / l, uz / l], edge: [o.iron ? 0 : 9, 9], tint: o.tint ?? [1, 1, 1, 1] });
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
  const ground = [road, bed, pave, slab, stone];
  for (const [a, b] of cuts) strip([road], a, b, 0.085, SEAM);
  tracks.forEach((line, k) => { for (const e of [1, -1]) { let a = line[0]; for (const q of line.slice(1)) { if (q.s - a.s < 1.2 && Math.abs(q.nx - a.nx) + Math.abs(q.nz - a.nz) < 0.05) continue; if (!(k && q.z > -139)) strip([road], at(a, e * (G.BED + 0.012)), at(q, e * (G.BED + 0.012)), 0.075, SEAM, (a.s * 680) % 1100); a = q; } } });
  for (const q of patches) for (let i = 0; i < 4; i++) strip([road], q.p[i], q.p[(i + 1) % 4], 0.07, SEAM, undefined, 680, [1, 1, 1, 0.75]);
  for (const R of [4.1, 5.17]) for (let i = 0; i < 48; i += 2) strip([road], point((i / 48) * Math.PI * 2, R), point(((i + 2) / 48) * Math.PI * 2, R), 0.04, SEAM, undefined, 680, [1, 1, 1, 0.5]);
  const free = (x: number, z: number) => !G.onWater(x, z) && !G.inBed(x, z) && !inside(castle, x, z) && !mainBridge.some((b) => inside(b, x, z));
  const roadSpot = (): P => { for (;;) { const a = range(0, 6.283), d = range(21, 30), p: P = [centre[0] + Math.sin(a) * d, centre[1] - Math.cos(a) * d]; if (G.kerbDistance(p[0], p[1]) > 0.5) return p; } };
  const paveSpot = (): P => { for (;;) { const p: P = r() < 0.72 ? [range(-28, 28), range(-222, -131)] : [range(-9, 5), range(-290, -254)]; if (free(p[0], p[1]) && G.kerbDistance(p[0], p[1]) < -0.4) return p; } };
  const count = low ? 0.5 : 1;
  for (let i = 0; i < 9; i++) { const [x, z] = roadSpot(), a = range(0, 6.2), l = range(1.6, 3); strip([road], [x, z], [x + Math.sin(a) * l, z - Math.cos(a) * l], range(0.15, 0.24), TAR, 0, 2040 / l, [1, 1, 1, 0.85]); }
  for (let i = 0; i < 28 * count; i++) { const [x, z] = i % 2 ? roadSpot() : paveSpot(), a = range(0, 3.1), l = range(1.2, 3.4); strip([road, slab], [x, z], [x + Math.sin(a) * l, z - Math.cos(a) * l], range(0.13, 0.2), DRY, 0, 2040 / l, [1, 1, 1, range(0.45, 0.85)]); }
  for (let i = 0; i < 50 * count; i++) { const [x, z] = i % 3 ? roadSpot() : paveSpot(), a = Math.atan2(x - centre[0], centre[1] - z) + Math.PI / 2 + range(-0.15, 0.15), l = range(1.2, 3.4); strip([road, bed, slab], [x, z], [x + Math.sin(a) * l, z - Math.cos(a) * l], range(0.05, 0.12), SCUFF, 0, 2040 / l, [1, 1, 1, range(0.3, 0.75)]); }
  for (const { q, place, m } of slabs) {
    const k = (q.width / 2 / (q.width / 2 + q.flare)) * m, lo = Math.round(m - k), hi = Math.round(m + k);
    for (const i of [lo, hi]) strip([stone], place(i, 0.31), place(i, q.depth), 0.05, SEAM);
    for (let t = 0.44; t < 1.05; t += 0.115) for (let i = lo; i < hi; i += 5) strip([stone], place(i, t), place(Math.min(hi, i + 5), t), 0.03, SEAM, undefined, 680, [1.6, 1.6, 1.6, 0.6]);
    for (let i = 0; i < 4; i++) { const w = range(-0.5, 0.5) * q.width, x = q.x + Math.cos(q.heading) * w, z = q.z - Math.sin(q.heading) * w, a = q.heading + range(-0.3, 0.3); strip([road, stone], [x - Math.sin(a), z - Math.cos(a)], [x + Math.sin(a) * 1.1, z + Math.cos(a) * 1.1], 0.09, SCUFF, 0, 950, [1, 1, 1, range(0.3, 0.6)]); }
  }
  for (const l of [outer, inner]) { let next = 3; for (const q of l) { if (q.s < next) continue; next = q.s + range(4.6, 5.6); strip([pave], at(q, G.KERB_WIDTH), at(q, 3.05), 0.06, SAND); strip([stone], at(q, -G.GUTTER), at(q, 0), 0.05, SEAM); } }
  const spot = (on: Sheet[], [x, z]: P, size: number, a: [number, number, number, number], o: Parameters<typeof stamp>[3] = {}, turn = range(0, 6.28), ratio = 1) => stamp(on, rect(x, z, Math.sin(turn), Math.cos(turn), size, size * ratio), a, o);
  for (let i = 0; i < 180 * count; i++) { const on = i % 5 < 4 ? paveSpot() : roadSpot(), k = Math.floor(r() * 4), x = 512 + (k % 2) * 256, y = 1536 + (k >> 1) * 256; spot(ground, on, range(0.028, 0.06), [x, y, x + 256, y + 256], { tint: [1, 1, 1, range(0.45, 0.95)] }); }
  for (let i = 0; i < 90 * count; i++) { const k = [0, 2, 3, 3][Math.floor(r() * 4)]; spot(ground, i % 3 ? paveSpot() : roadSpot(), range(0.35, 1.2) * (k === 3 ? 2 : 1), [k * 512, 1024, k * 512 + 512, 1536], { tint: [1, 1, 1, range(0.15, 0.42)] }); }
  const on = (l: Station[], x: number, z: number) => l.reduce((a, q) => (Math.hypot(q.z - z, q.x - x) < Math.hypot(a.z - z, a.x - x) ? q : a));
  const drains = [[outer, -30, -164], [outer, -26, -187], [outer, 29, -164], [outer, 25.8, -186], [outer, -14, -146], [outer, 12.5, -145.4], [outer, -11.8, -199.3], [inner, 17.7, -159], [inner, -16, -158], [inner, -16, -185.4], [inner, 15.4, -186.9]].map(([l, x, z]) => on(l as Station[], x as number, z as number));
  const iron = (sheets: Sheet[], [x, z]: P, l: number, w: number, dir: P, a: [number, number, number, number], tint = [1, 1, 1, 1]) => stamp(sheets, rect(x, z, dir[0], dir[1], l, w), a, { iron: true, tint });
  for (const q of drains) {
    const p = at(q, -0.17);
    spot(ground, at(q, -0.42), 2.3, [0, 1024, 512, 1536], { tint: [1, 1, 1, 0.95] }, Math.atan2(q.nz, -q.nx), 0.62);
    iron([road, stone], p, 0.52, 0.3, [q.nz, -q.nx], [1540, 588, 2044, 948]);
  }
  for (const [x, z] of [[-26.6, -172.6], [25.9, -166], [-1.9, -198], [-12.3, -148.4], [2.4, -133.6]] as P[]) { spot([road], [x, z], 0.98, [1536, 1024, 2048, 1536], { tint: [1, 1, 1, 0.8] }); iron([road], [x, z], 0.68, 0.68, [Math.sin(x * 9), Math.cos(x * 9)], [0, 512, 512, 1024]); }
  for (const [x, z] of [[-7.4, -141.9], [7.8, -133], [-31.6, -168.6], [6.3, -204.6], [-8.4, -213.2], [-1.4, -163], [3.1, -258], [-6.5, -270]] as P[]) iron(ground, [x, z], 0.76, 0.57, [0, 1], [518, 578, 1018, 958], [1.15, 1.15, 1.15, 1]);
  for (const [x, z] of [[-5.6, -134.2], [5.3, -146], [-9.4, -204.2], [9, -208], [2, -178.4], [-31, -176], [0.9, -262], [-3.4, -281]] as P[]) iron(ground, [x, z], 0.21, 0.21, [Math.sin(z), Math.cos(z)], [1026, 514, 1534, 1022]);
  tracks.forEach((line) => { let n = 4; for (const q of line) { if (q.s < n) continue; n = q.s + 9.1; for (const e of [-1, 1]) strip([rail], at(q, e * G.HALF), at(q, e * (G.HALF + G.HEAD)), 0.02, SEAM, 100); } });

  const leaf = (x: number, z: number, size: number, cell: number, up: number, curl: number, hue?: number[]) => {
    const a = range(0, 6.28), c = Math.cos(a), s = Math.sin(a), y = Math.max(G.base(x, z), G.base(x + size * 0.4, z), G.base(x - size * 0.4, z)) + up, ratio = cell < 3 ? 0.52 : cell < 5 ? 0.75 : 1, tilt = range(-0.12, 0.12), tx = 1024 + (cell % 4) * 256, ty = 1536 + (cell >> 2) * 256, shade = range(0.6, 1.05), n = 2;
    const point = (i: number, j: number) => {
      const u = i / n - 0.5, v = j / 2 - 0.5, h = curl * (Math.abs(v) * 0.9 + u * u * 2.4) + tilt * u;
      return { x: x + (u * c - v * ratio * s) * size, z: z + (u * s + v * ratio * c) * size, y: y + Math.max(0.001, h * size), u: (tx + 6 + (i / n) * 244) / 2048, v: 1 - (ty + 6 + (j / 2) * 244) / 2048, nx: -(curl * u * 4.8 + tilt), nz: -curl * Math.sign(v) * 0.9 };
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) for (const [p, q] of [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]]) {
      const w = point(i + p, j + q), m = Math.hypot(w.nx, w.nz, 1);
      add(litter, w.x, w.z, { y: w.y, n: [(w.nx * c - w.nz * s) / m, 1 / m, (w.nx * s + w.nz * c) / m], u: w.u, v: w.v, dir: [c, s], tint: hue ?? (cell > 4 ? [1, 1, 1] : [shade, shade, shade]) });
    }
  };
  const kind = () => { const k = r(); return k < 0.42 ? 0 : k < 0.72 ? 1 : k < 0.86 ? 2 : k < 0.93 ? 3 : 4; };
  const rims = plots.filter((b) => b.kind !== "garden").map((b) => b.line);
  for (let i = 0; i < 620 * count; i++) {
    const rim = i % 3 === 0, l = rim ? rims[Math.floor(r() * rims.length)] : r() < 0.55 ? outer : inner, q = l[Math.floor(r() * l.length)], d = 0.02 + r() * 0.12 + r() * r() * 0.6, j = range(-0.7, 0.7), p = at(q, -d);
    if (free(p[0] + q.nz * j, p[1] - q.nx * j)) leaf(p[0] + q.nz * j, p[1] - q.nx * j, range(0.035, 0.075), kind(), 0.002, range(0.05, 0.4));
  }
  for (let i = 0; i < 160 * count; i++) { const p = i % 3 ? paveSpot() : roadSpot(); leaf(p[0], p[1], range(0.035, 0.07), kind(), 0.002, range(0.05, 0.35)); }
  for (let i = 0; i < 20; i++) { const p = i < 9 ? roadSpot() : paveSpot(); leaf(p[0], p[1], range(0.014, 0.022), 5 + (i % 2), 0.001, 0.25); }
  for (const t of [8, 12, 13, 18, 33]) for (let i = 0; i < 260 * count; i++) {
    const [x, z] = HUB_TREES[t], a = range(0, 6.28), d = 1.2 + 5.6 * Math.sqrt(r()), u = x + Math.cos(a) * d, v = z + Math.sin(a) * d, k = range(1.5, 2.6);
    if (z < -100 && free(u, v)) leaf(u, v, range(0.022, 0.042), 4, 0.002, range(0.1, 0.5), [k * 1.9, k * 0.95, k * 1.75]);
  }
  // drifts, in the lee of the kerbs where the brooms miss
  const drifts = sheet();
  for (const q of drains) drift(drifts, q.x * q.x + (q.z + 171.8) ** 2 > 520 ? outer : inner, q.s + range(-3.4, -1.2), range(2.6, 4.6), G.base, range(0.85, 1));
  for (const l of [outer, inner]) for (let s = range(6, 14); s < l[l.length - 1].s - 8; s += range(13, 27)) drift(drifts, l, s, range(2.4, 6), G.base, range(0.55, 0.9));
  void FLOOR;
  return { road, bed, pave, slab, stone, rail, drift: drifts, mark, litter, soil };
};
