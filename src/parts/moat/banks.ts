import * as T from "three";

import { WATER_LEVEL } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import { inside, noise, Path, range, reach, rough, type Soup, type V } from "./kit";
import { crag, shard, shelf } from "./crag";
import { coping, face } from "./masonry";
import { castle, RINGS, rocks, ROUTES } from "./plan";

const GRANITE = ["#918d84", "#9b968b", "#86827a", "#938a7b", "#a09a8e"];
const TAN = ["#bcb09b", "#b0a38c", "#c6bba7", "#a99d8a"];

const ball = (detail: number) => {
  const g = new T.IcosahedronGeometry(1, detail), a = g.attributes.position, pts: V[] = [], tris: number[] = [], seen = new Map<string, number>();
  for (let i = 0; i < a.count; i++) {
    const q: V = [a.getX(i), a.getY(i), a.getZ(i)], key = q.map((v) => v.toFixed(4)).join();
    let j = seen.get(key);
    if (j === undefined) { j = pts.length; pts.push(q); seen.set(key, j); }
    tris.push(j);
  }
  return { pts, tris };
};
const BALLS = new Map<number, ReturnType<typeof ball>>();

export const boulder = (k: Soup, at: V, size: V, o: { yaw?: number; detail?: number; tan?: boolean; cuts?: number; flat?: number } = {}) => {
  const { yaw = k.r() * 6.283, detail = 4, cuts = 13, flat = 0.62 } = o, seed = k.r() * 90;
  if (!BALLS.has(detail)) BALLS.set(detail, ball(detail));
  const { pts, tris } = BALLS.get(detail)!;
  const planes = Array.from({ length: cuts }, (_, i) => { const a = (i * 2.4 + k.r() * 1.3), y = (k.r() - 0.42) * 1.25, v = new T.Vector3(Math.cos(a), y, Math.sin(a)).normalize(); return { v, h: 0.6 + k.r() * 0.24 }; });
  planes.push({ v: new T.Vector3((k.r() - 0.5) * 0.4, 1, (k.r() - 0.5) * 0.4).normalize(), h: flat });
  const d = new T.Vector3(), g = new T.Vector3(), ao: number[] = [], own: V[] = [];
  const out = pts.map((q): V => {
    d.set(...q);
    let r = 1.05, next = 9, face: T.Vector3 | null = null;
    for (const c of planes) { const t = c.v.dot(d); if (t > 0.05) { const e = c.h / t; if (e < r) { next = r; r = e; face = c.v; } else next = Math.min(next, e); } }
    const edge = Math.max(0, 1 - (next - r) / 0.06), n = rough(q[0] * 2.2 + seed, q[1] * 2.2, q[2] * 2.2), bed = Math.abs((((q[1] * 2.6 + q[0] * 0.7 + n * 0.6 + seed) % 1) + 1) % 1 - 0.5), split = Math.max(0, 1 - bed / 0.07) * 0.03;
    r += n * 0.07 - split - edge * 0.018;
    g.copy(face ?? d).addScaledVector(d, face ? 0.12 + edge * 0.5 : 0);
    own.push([g.x / size[0], g.y / size[1], g.z / size[2]].map((v) => v * size[1]) as V);
    ao.push(Math.max(0.5, 1 - split * 9) * Math.min(1, 0.7 + (q[1] + 0.5) * 0.45));
    return [q[0] * r, q[1] * r, q[2] * r];
  });
  k.paint({ c: (o.tan ? TAN : GRANITE)[Math.floor(k.r() * (o.tan ? TAN.length : GRANITE.length))], vary: 0.2, rough: 0.92 });
  k.put(at[0], at[1], at[2], yaw, () => k.mesh(out.map(([x, y, z]): V => [x * size[0], y * size[1], z * size[2]]), [], tris, null, ao, null, own));
};

export const FALLS = {
  lip: [34.0, 1.75, -246.8] as V, pool: [32.35, WATER_LEVEL, -245.35] as V,
  steps: [{ d: 0.05, y0: 1.86, y1: 1.06, w: 0.36 }, { d: 0.42, y0: 1.08, y1: 0.38, w: 0.55 }, { d: 0.82, y0: 0.42, y1: -0.24, w: 0.66 }, { d: 1.22, y0: -0.2, y1: WATER_LEVEL - 0.02, w: 0.78 }],
};

const grotto = (k: Soup) => {
  const front = new Path([[34.0, -242.9], [33.75, -244.3], [34.15, -245.7], [33.4, -247.0], [31.9, -247.8], [30.6, -248.9], [29.8, -250.2], [29.2, -252.0], [28.0, -253.2], [26.7, -253.3]]);
  const high = [0.0, 0.9, 2.15, 2.6, 2.0, 1.2, 0.75, 0.45, 0.25, 0.1], crest = (s: number) => { let i = 1; while (i < front.s.length - 1 && front.s[i] < s) i++; const t = (s - front.s[i - 1]) / (front.s[i] - front.s[i - 1]); return high[i - 1] + (high[i] - high[i - 1]) * t; };
  crag(k, front, 1, crest, { rows: 5, back: 0.5, step: 1.05, out: 0.42, tan: true, fine: 3 });
  const [lx, , lz] = FALLS.lip, l = Math.hypot(FALLS.pool[0] - lx, FALLS.pool[2] - lz), [ux, uz] = [(FALLS.pool[0] - lx) / l, (FALLS.pool[2] - lz) / l], yaw = Math.atan2(ux, uz);
  FALLS.steps.forEach((step, i) => {
    shard(k, [lx + ux * (step.d - 0.5), step.y0 - 0.62, lz + uz * (step.d - 0.5)], [step.w * 2.5, 0.66, 1.0], { yaw, lean: 0, tan: true, fine: 3, flat: 0.05 });
    for (const e of [-1, 1]) shard(k, [lx + ux * (step.d - 0.3) - e * uz * (step.w + 0.62), step.y0 - 0.85, lz + uz * (step.d - 0.3) + e * ux * (step.w + 0.62)], [0.8 + i * 0.08, 1.12, 0.8], { yaw: yaw + e * 0.3, lean: e * -0.1, tan: true, fine: 3 });
  });
};

const card = (leaf: Soup, at: V, yaw: number, up: number, size: number, cell: number, ao: number) => leaf.paint({ c: ["#c2c488", "#a9b274", "#d2cf9a", "#93a066"][Math.floor(leaf.r() * 4)], vary: 0.4, slip: 0.5, ao }).put(at[0], at[1], at[2], yaw, () => {
  const [cx, cy] = [(cell % 4) / 4, Math.floor(cell / 4) / 4], hang = cell === 8 || cell === 9;
  leaf.sheet([0, 1], [0, 1], (a, t) => [(a - 0.5) * size, t * size * Math.sin(up), t * size * Math.cos(up)], { uv: (a, t) => [cx + 0.006 + a * 0.238, 1 - (cy + 0.006 + (hang ? t : 1 - t) * 0.238)] });
});

export const dressGrotto = (leaf: Soup) => {
  const front = new Path([[34.1, -242.7], [33.9, -244.3], [34.3, -245.6]]), rest = new Path([[33.2, -247.6], [31.9, -248.0], [30.6, -249.1], [29.8, -250.4], [29.2, -252.2], [28.0, -253.4], [26.7, -253.5]]);
  for (const [path, tall, clumps] of [[front, 1.5, 16], [rest, 1.7, 46]] as const) for (let i = 0; i < clumps; i++) {
    const s = leaf.r() * path.length, rise = leaf.r(), q = path.at(s, 0.05 + rise * 1.1, 0.6), y = -0.35 + rise * tall * Math.max(0.35, 1 - (path === rest ? s / path.length : 1 - s / path.length) * 0.75), n = path.at(s, -1, 0.6), yaw = Math.atan2(n[0] - q[0], n[1] - q[1]), fern = leaf.r() < 0.35;
    for (let j = 0; j < 11; j++) card(leaf, [q[0] + (leaf.r() - 0.5) * 0.6, y + (leaf.r() - 0.5) * 0.4, q[1] + (leaf.r() - 0.5) * 0.6], yaw + (leaf.r() - 0.5) * 2, fern ? 0.3 + leaf.r() * 0.9 : -1.2 + leaf.r() * 0.6, 0.2 + leaf.r() * 0.16, fern ? 4 + Math.floor(leaf.r() * 2) : 8 + Math.floor(leaf.r() * 2), 0.6 + leaf.r() * 0.4);
  }
};

export const buildRocks = (k: Soup) => {
  grotto(k);
  shelf(k, rocks[0], 0.35, [1.0, 1.5], 0.85);
  shelf(k, rocks[1], 0.2, [0.95, 1.1], 0.6);
  shelf(k, rocks[6], -0.3, [0.98, 1.3], 0.85);
  boulder(k, [17.3, -0.72, -244.55], [2.1, 1.45, 1.5], { yaw: 0.35, detail: 7, flat: 0.66, cuts: 11 });
  boulder(k, [18.85, -0.75, -244.8], [1.05, 1.05, 0.95], { yaw: 1.2, detail: 5 });
  boulder(k, [15.7, WATER_LEVEL + 0.12, -243.9], [0.7, 0.55, 0.6], { detail: 4 });
  for (const [x, z, w, h] of [[-14.3, -231.7, 1.15, 0.95], [-15.5, -230.5, 0.95, 0.72], [-13.75, -232.6, 0.72, 0.8], [-15.4, -231.9, 0.9, 0.95], [-16.5, -230.5, 0.55, 0.42], [-14.6, -230.0, 0.6, 0.8]]) boulder(k, [x, 0.05 + h * 0.12, z], [w, h * 1.05, w * 0.8], { detail: 3 });
};

export const buildBanks = (soil: Soup, k: Soup, leaf: Soup) => {
  for (const ring of RINGS) {
    const path = new Path([...ring, ring[0]]), n = Math.round(path.length / 0.5), step = path.length / n;
    const soft = (s: number, off: number): P => {
      const w = path.length, p = path.spot(((s % w) + w) % w), a = path.spot((((s - 0.55) % w) + w) % w), b = path.spot((((s + 0.55) % w) + w) % w), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [p[0] - ((b[1] - a[1]) / l) * off, p[1] + ((b[0] - a[0]) / l) * off];
    };
    const bare = (s: number) => { const p = path.spot(s); return reach(p[0], p[1], castle) < 0.12 || rocks.some((r, i) => i !== 5 && i !== 2 && reach(p[0], p[1], r) < 0.1) || (Math.abs(p[0]) < 2.3 && p[1] < -223.2) || (p[1] < -240 && p[0] > -3.8 && p[0] < 5.2); };
    const room = (s: number) => { let free = 1.05; for (const d of [0.5, 1, 1.5, 2, 2.6]) { const q = soft(s, d); if (!inside(q[0], q[1], ring) || reach(q[0], q[1], ring) < d * 0.55) { free = Math.min(free, d * 0.36); break; } } return free; };
    const rooms = range(n - 1, 0, n - 1).map((i) => room(i * step)), wide = (i: number) => { let s = 0; for (let j = -3; j <= 3; j++) s += rooms[(i + j + n) % n]; return s / 7; };
    let run: number[] = [];
    const flush = () => {
      if (run.length > 1) {
        const cut: P[] = [[-0.32, -0.03], [-0.02, 0.0], [0.12, -0.06], [0.38, -0.3], [0.68, -0.64], [0.82, -0.78]];
        soil.paint({ c: "#ffffff", vary: 0.0 }).sheet(run, cut.map((_, i) => i), (i, j) => {
          const s = i * step, w = wide(((i % n) + n) % n), [d, y] = cut[j], q = rough(s * 0.9, j * 0.4, ring.length) * (j > 1 ? 0.22 : 0), p = soft(s, d * w + q * 0.5);
          return [p[0], y + q * 0.45, p[1]];
        }, { flip: true, uv: (i, j) => [i * step, cut[j][0] - cut[j][1]], ao: (_, j) => (j > 4 ? 0.0 : j > 3 ? 0.6 : 1) });
        k.paint({ c: "#6f6a60", vary: 0, ao: 0.85, rough: 0.8 }).sheet(run, range(3, 0, 3), (i, j) => {
          const w = wide(((i % n) + n) % n), s = i * step, h = noise(s * 1.1, 2) * 0.05 - 0.03, [d, y] = ([[0.74, -0.83], [0.78, -0.812], [0.89, -0.84], [0.92, -1.25]] as P[])[j];
          const p = soft(s, d * w + (noise(s * 1.7, 9) - 0.5) * 0.1);
          return [p[0], y + h + (noise(s * 3, j) - 0.5) * 0.02, p[1]];
        }, { flip: true });
        for (const i of run) {
          const s0 = i * step, mid = path.spot(((s0 % path.length) + path.length) % path.length), many = Math.hypot(mid[0], mid[1] + 228) < 30 ? 11 : Math.hypot(mid[0], mid[1] + 228) < 48 ? 5 : 2;
          for (let q = 0; q < many; q++) {
            const s = s0 + leaf.r() * step, v = leaf.r() ** 0.8 * 0.92, w = wide(((i % n) + n) % n), p = soft(s, -0.08 + v * w * 0.92), y = -0.02 - 0.76 * v ** 1.25, e = soft(s, 0), dx = (p[0] - e[0]) || 1e-3, dz = (p[1] - e[1]) || 1e-3, l = Math.hypot(dx, dz);
            const grass = leaf.r() < 0.12, cell = grass ? 10 + Math.floor(leaf.r() * 2) : leaf.r() < 0.62 ? 8 + Math.floor(leaf.r() * 2) : 4 + Math.floor(leaf.r() * 2), size = grass ? 0.2 + leaf.r() * 0.16 : 0.15 + leaf.r() * 0.15, yaw = Math.atan2(dx / l, dz / l) + (leaf.r() - 0.5) * (grass ? 3 : 1.9), up = grass ? 1.2 + leaf.r() * 0.3 : cell < 6 ? 0.5 + leaf.r() * 0.7 : -0.75 + leaf.r() * 0.5;
            card(leaf, [p[0], y + 0.03 + leaf.r() * 0.05, p[1]], yaw, up, size, cell, 0.62 + v * 0.38);
          }
        }
      }
      run = [];
    };
    for (let i = 0; i <= n; i++) { if (bare((i % n) * step)) flush(); else run.push(i); }
    flush();
    for (let i = 0; i < n; i++) {
      const p = path.spot((i + 0.5) * step);
      if (![3, 4, 7, 8, 9].some((j) => reach(p[0], p[1], rocks[j]) < 0.35)) continue;
      k.paint({ c: "#4b4033", ao: 0.5, vary: 0 }).sheet([i * step - 0.02, (i + 1) * step + 0.02], [-1.2, -0.5, 0.02], (s, y) => { const q = path.spot(Math.min(path.length, Math.max(0, s))); return [q[0], y, q[1]]; });
    }
    let s = 3;
    while (s < path.length) {
      const i = Math.round(s / step) % n;
      if (!bare(i * step) && k.r() < 0.72) {
        const p = soft(s, wide(i) * (0.72 + k.r() * 0.2)), group = k.r() < 0.35 ? 3 : 1;
        for (let g = 0; g < group; g++) { const q = 0.18 + k.r() ** 2.2 * 0.5, a = k.r() * 6.283; boulder(k, [p[0] + Math.cos(a) * g * 0.38, WATER_LEVEL + q * 0.22, p[1] + Math.sin(a) * g * 0.38], [q * 1.3, q * 0.75, q * 0.9], { detail: p[1] > -205 || p[0] > 37 ? 1 : q > 0.55 ? 3 : q > 0.34 ? 2 : 1 }); }
      }
      s += 3.5 + k.r() * 6;
    }
  }
};

export const buildWalls = (k: Soup, w: Soup) => {
  const solids: { a: P; b: P }[] = [], low = (z: number) => () => (z < 0 ? WATER_LEVEL - 0.12 : -0.1);
  const wall = (a: P, b: P, out: number, over: boolean) => {
    const path = new Path([a, b]), top = () => 0.72;
    face(w, path, { off: 0, out: -out, top, low: () => -0.08 });
    face(w, path, { off: out * 0.36, out, top, low: low(over ? -1 : 1) });
    coping(k, path, { off: 0, wide: out * 0.36, top });
    solids.push({ a, b });
  };
  wall([-28.14, -224.98], [-22.66, -223.1], -1, true);
  wall([-29.23, -221.9], [-23.68, -220.01], 1, true);
  wall([31.25, -222.24], [37.94, -226.71], -1, true);
  wall([37.52, -214.69], [41.28, -217.02], 1, true);
  const deckOf = (ps: P[], y: number, c: string) => {
    const [a, b, d, e] = ps, at = (u: number, v: number): V => { const p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], q = [e[0] + (d[0] - e[0]) * u, e[1] + (d[1] - e[1]) * u]; return [p[0] + (q[0] - p[0]) * v, y, p[1] + (q[1] - p[1]) * v]; };
    const [nu, nv] = [Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.62), Math.round(Math.hypot(e[0] - a[0], e[1] - a[1]) / 0.42)];
    const up = (b[0] - a[0]) * (e[1] - a[1]) - (b[1] - a[1]) * (e[0] - a[0]) > 0;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) k.paint({ c, kind: 1, vary: 0.28, rough: 0.88 }).sheet([(i + 0.01) / nu, (i + 0.99) / nu], [(j + 0.014) / nv, (j + 0.986) / nv], at, { flip: up });
    k.paint({ c: "#4a463f", kind: 1, ao: 0.6 }).sheet([0, 1], [0, 1], (u, v) => { const p = at(u, v); return [p[0], p[1] - 0.012, p[2]]; }, { flip: up });
  };
  deckOf(ROUTES.frontier, 0.003, "#8a857c");
  deckOf(ROUTES.east, -0.015, "#8d8981");
  deckOf([[-50, -169.45], [-44.6, -169.45], [-44.6, -175.25], [-50, -175.25]], 0.003, "#8d8981");
  return solids;
};
