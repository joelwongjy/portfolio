import { LAGOON, planters, POOLS } from "../avenue/plan";
import { AVENUE_WEST, T_BUILDINGS } from "../../core/tomorrow-plan";
import { BUILDINGS, CASTLE, FOREST, GARDENS, GRASS, MOAT, ROCKS, WATER } from "../../core/castle-plan";
import { FACADE_EAST, FACADE_WEST, KERB_EAST, KERB_HEIGHT, KERB_NORTH_EAST, KERB_WEST } from "../../core/plan";
import { W_BUILDINGS, W_FOREST, W_GARDENS, W_GRASS, W_ROCKS, W_WATER } from "../../core/west-plan";
import type { P } from "../../core/plan";
import type { Ctx, Solid } from "../../core/types";
import { route } from "./route";
import { known } from "./stand";

const TOP = 20;
const LOW = -110;
const STEP = 0.25;
const N = Math.round((TOP - LOW) / STEP) + 1;
const table = (lines: P[][], rest: number) => {
  const out = new Float32Array(N).fill(NaN);
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const [lo, hi] = a[1] < b[1] ? [a, b] : [b, a];
      for (let k = Math.max(0, Math.ceil((lo[1] - LOW) / STEP)); k < N && LOW + k * STEP <= hi[1]; k++) {
        const t = (LOW + k * STEP - lo[1]) / (hi[1] - lo[1] || 1);
        const x = lo[0] + (hi[0] - lo[0]) * t;
        if (Number.isNaN(out[k]) || Math.abs(x) < Math.abs(out[k])) out[k] = x;
      }
    }
  }
  return out.map((v) => (Number.isNaN(v) ? rest : v));
};
const kerbWest = table([KERB_WEST, KERB_NORTH_EAST.map(([x, z]): P => [-x, z])], -30);
const kerbEast = table([KERB_EAST, KERB_NORTH_EAST], 30);
const wallWest = table([FACADE_WEST, [[-8, -47.7], [-7.6, -103]]], -13);
const wallEast = table([FACADE_EAST, [[8, -47.7], [7.6, -103]]], 13);
const read = (t: Float32Array, z: number) => {
  const f = Math.min(N - 1.001, Math.max(0, (z - LOW) / STEP));
  const i = Math.floor(f);
  return t[i] + (t[i + 1] - t[i]) * (f - i);
};
export const kerb = (side: number, z: number) => read(side < 0 ? kerbWest : kerbEast, z);
export const wall = (side: number, z: number) => read(side < 0 ? wallWest : wallEast, z);

const X0 = -142;
const Z0 = -342;
const CELL = 0.25;
const W = 1385;
const D = 1449;
const FAR = 1.75;

export type Edge = { a: string; b: string; narrow: boolean; busy: number; long: number; x: Float32Array; z: Float32Array; tx: Float32Array; tz: Float32Array; w: Float32Array };
const NODES: Record<string, P> = {
  south: [0, 9], street: [0, -103], fork: [0, -138], ringS: [0, -147.5], ringSE: [18.5, -153.5], ringE: [26.2, -172], ringNE: [17.6, -191.5], ringN: [0, -198.2], ringNW: [-17.6, -191.5], ringW: [-26.2, -172], ringSW: [-18.5, -153.5],
  midS: [0, -165.6], midE: [6.2, -172], midN: [0, -178.4], midW: [-6.2, -172], fore: [0, -209.5], deck: [0.05, -221.5], yard: [-0.1, -256.5], north: [-1.4, -287], west: [-54, -172.3], southwest: [-36, -145], southeast: [24, -132], northwest: [-25.6, -221.1], northeast: [30.5, -212],
  gate: [43.5, -172.3], gateN: [57, -186], gateS: [58, -157.6], northA: [72, -182.6], northB: [90, -176.4], northC: [108, -176.6], northD: [131, -176.8], northE: [147.4, -179.2], northF: [151.6, -188],
  southA: [72, -163.4], southB: [84, -165.4], cross: [88, -172.2], southC: [96, -169.7], southD: [110, -166.6], southE: [126, -166.4], southF: [146, -161.4], southG: [158, -151.8],
  squareN: [171, -152.4], squareE: [187.6, -142], squareW: [163.2, -145], squareS: [174, -130], domeway: [163.8, -132], theatre: [171, -122.6], corner: [178.6, -115.4],
  eastA: [184, -158], eastB: [180, -170], eastC: [188.6, -171], eastD: [182, -183.6], eastE: [176, -191], terrace: [175.4, -203], terraceN: [177.4, -221], under: [160.4, -204.6], terraceS: [160.6, -194.6],
  shoreE: [166, -228.6], shoreD: [150, -233.2], shoreC: [130, -233.4], shoreB: [104, -238], shoreA: [84, -235.6], shore: [62, -238.6], fork3: [46, -224],
  frontA: [-70.5, -173.6], frontB: [-84, -178], frontC: [-101, -186.4], frontD: [-117, -185.4], frontE: [-104, -199.6], frontF: [-96, -212], frontG: [-117, -213.6], frontH: [-122, -198],
  bankN: [-137, -203], bank: [-137, -186.4], bankA: [-137.4, -168], bankB: [-138, -150], bankC: [-138, -132], bankD: [-136, -112], court: [-121, -126.6],
  bazA: [-55, -149.6], bazB: [-71, -147.5], bazC: [-74, -137], bazD: [-82, -118.6], bazE: [-103, -113.4], bazF: [-122, -106],
  fairW: [-14.4, -315], fairN: [0, -331], fairE: [14.4, -315],
};
const FAR_LINKS: [string, string, number, number][] = [
  ["ringE", "gate", 4, 1.2], ["gate", "gateN", 3.4, 1.5], ["gate", "gateS", 3.4, 1.7], ["gateN", "northA", 2.8, 1.3], ["northA", "northB", 2.6, 1.6], ["northB", "northC", 3, 4.6], ["northC", "northD", 3, 4.6], ["northD", "northE", 2.8, 3.2],
  ["northE", "northF", 2.2, 1.5], ["northF", "terraceS", 2.4, 1.5], ["gateS", "southA", 2.6, 1.7], ["southA", "southB", 2.4, 1.7], ["southB", "cross", 1.8, 1], ["cross", "northB", 1.8, 1], ["cross", "southC", 1.8, 1.5], ["southC", "southD", 3, 4.6], ["southD", "southE", 3.4, 4.6], ["southE", "southF", 3, 4.6], ["southC", "northC", 1.8, 0.7], ["southF", "southG", 3, 4.6],
  ["southG", "squareN", 3, 4.6], ["southG", "squareW", 2.6, 1.8], ["squareN", "squareE", 3, 3.2], ["squareW", "domeway", 2.6, 3.2], ["domeway", "theatre", 2.6, 3.2], ["theatre", "squareS", 2.4, 3.2], ["squareS", "squareE", 3, 2.8], ["theatre", "corner", 2, 1.2], ["squareE", "eastA", 3.4, 1.8],
  ["eastA", "eastB", 2.6, 1.8], ["eastA", "eastC", 1.8, 1], ["eastB", "eastD", 2.6, 1.8], ["eastC", "eastD", 2, 1], ["eastD", "eastE", 2.4, 3.2], ["eastE", "terrace", 2.4, 4.6], ["terrace", "terraceN", 2.2, 3], ["eastE", "terraceS", 2.6, 1.8], ["terraceS", "under", 1.8, 1], ["under", "terrace", 1.8, 0.8],
  ["terraceN", "shoreE", 2.6, 1.4], ["shoreE", "shoreD", 3, 1.4], ["shoreD", "shoreC", 2.4, 1.2], ["shoreC", "shoreB", 1.6, 1], ["shoreB", "shoreA", 1.6, 0.9], ["shoreA", "shore", 2.6, 0.8], ["shore", "fork3", 3, 0.7], ["fork3", "northeast", 2, 0.7],
  ["west", "frontA", 2.4, 1.6], ["frontA", "frontB", 2.4, 1.8], ["frontB", "frontC", 3, 2.6], ["frontC", "frontD", 2.6, 2.6], ["frontC", "frontE", 2.4, 1.8], ["frontE", "frontF", 2.4, 1.2], ["frontE", "frontH", 1.8, 1], ["frontH", "bankN", 1.8, 1], ["frontD", "bank", 2.6, 2], ["frontD", "frontH", 1.6, 1.2],
  ["bankN", "bank", 2.4, 1.6], ["bank", "bankA", 2.4, 2], ["bankA", "bankB", 2.2, 2], ["bankB", "bankC", 2.2, 1.8], ["bankC", "bankD", 2.4, 1.6], ["bankC", "court", 1.8, 2], ["court", "bankD", 1.8, 2], ["bankD", "bazF", 2, 1.4], ["bazF", "bazE", 2.4, 1.6], ["bazE", "bazD", 2.6, 2.4], ["bazD", "bazC", 2.4, 2.4], ["bazC", "bazB", 2.4, 2.2], ["bazB", "bazA", 2.4, 2], ["bazA", "southwest", 2.4, 1.6], ["bazB", "frontA", 1.8, 1.4],
  ["north", "fairW", 2.4, 1.6], ["fairW", "fairN", 2.4, 2.2], ["fairN", "fairE", 2.4, 2.2], ["fairE", "north", 2.4, 1.6],
];
const STATION: P[][] = [[[152.6, -236.1], [157.4, -236.1], [157.4, -239.4], [152.6, -239.4]], [[132.6, -237.9], [147.4, -237.9], [147.4, -241.1], [132.6, -241.1]]];
const LINKS: [string, string, number, number, number[][]][] = [
  ["south", "street", 7.3, 1, [[0, 9, 13], [0, 3.5, 9.5], [0, -0.5, 7.4], [0, -103, 7]]],
  ["street", "fork", 6.6, 0.8, []],
  ["fork", "ringS", 5, 0.8, []],
  ["ringS", "ringSE", 3.4, 0.7, [[0, -147.5], [9.6, -148.6], [18.5, -153.5]]],
  ["ringSE", "ringE", 3.2, 0.6, [[18.5, -153.5], [24.2, -161.4], [26.2, -172]]],
  ["ringE", "ringNE", 3.2, 0.6, [[26.2, -172], [24.2, -182.6], [17.6, -191.5]]],
  ["ringNE", "ringN", 3.4, 0.7, [[17.6, -191.5], [9.6, -196.5], [0, -198.2]]],
  ["ringN", "ringNW", 3.4, 0.7, [[0, -198.2], [-9.6, -196.5], [-17.6, -191.5]]],
  ["ringNW", "ringW", 3.2, 0.6, [[-17.6, -191.5], [-24.2, -182.6], [-26.2, -172]]],
  ["ringW", "ringSW", 3.2, 0.6, [[-26.2, -172], [-24.2, -161.4], [-18.5, -153.5]]],
  ["ringSW", "ringS", 3.4, 0.7, [[-18.5, -153.5], [-9.6, -148.6], [0, -147.5]]],
  ["ringS", "midS", 1.7, 1, []],
  ["midS", "midE", 1.2, 0.8, [[0, -165.6], [4.5, -167.6], [6.2, -172]]],
  ["midE", "midN", 1.2, 0.8, [[6.2, -172], [4.5, -176.4], [0, -178.4]]],
  ["midN", "midW", 1.2, 0.8, [[0, -178.4], [-4.5, -176.4], [-6.2, -172]]],
  ["midW", "midS", 1.2, 0.8, [[-6.2, -172], [-4.5, -167.6], [0, -165.6]]],
  ["midN", "ringN", 1.6, 1, []],
  ["midE", "ringE", 1.6, 0.6, []],
  ["midW", "ringW", 1.6, 0.6, []],
  ["ringN", "fore", 8, 3.4, [[0, -198.2, 9], [0, -204, 9], [0, -209.5, 8]]],
  ["fore", "deck", 4, 3.6, [[0, -209.5, 7], [0, -216, 5.2], [0, -219.5, 3], [0.05, -221.5, 2.3]]],
  ["deck", "yard", -2.1, 6, [[0.05, -221.5, 2.3], [0, -224, 2.15], [-0.02, -239.5, 2.1], [-0.08, -241.6, 1.65], [-0.1, -249.3, 1.65], [-0.1, -251.5, 2.2], [-0.1, -256.5, 5]]],
  ["yard", "north", 4, 1.6, [[-0.1, -256.5, 7], [-0.6, -262, 7], [-1.5, -270, 3.3], [-1.8, -280, 3.6], [-1.4, -287, 3.6]]],
  ["ringW", "west", 2.4, 0.15, []],
  ["ringSW", "southwest", 2.2, 0.35, [[-18.5, -153.5, 2.4], [-26, -153.8, 1.6], [-30.6, -150.9, 1], [-36, -145, 2]]],
  ["ringSE", "southeast", 1.8, 0.35, [[18.5, -153.5, 2.4], [19.8, -147, 1.6], [21.8, -141, 1.2], [24, -132, 1.8]]],
  ["fore", "northwest", 1.6, 0.7, [[0, -209.5, 6], [-8, -212.6, 2.4], [-14.6, -217.4, 1.5], [-21, -220, 1.5], [-25.6, -221.1, 1.3]]],
  ["ringNE", "northeast", 2.6, 0.9, []],
];
const link = ([a, b, w, busy, line]: (typeof LINKS)[number]): Edge => {
  const pts = line.length ? line : [NODES[a], NODES[b]];
  const [x, z, wide]: number[][] = [[], [], []];
  for (let i = 1; i < pts.length; i++) {
    const [p, q] = [pts[i - 1], pts[i]];
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) * 2));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) {
      x.push(p[0] + ((q[0] - p[0]) * k) / n);
      z.push(p[1] + ((q[1] - p[1]) * k) / n);
      wide.push((p[2] ?? Math.abs(w)) + (((q[2] ?? Math.abs(w)) - (p[2] ?? Math.abs(w))) * k) / n);
    }
  }
  const at = (l: number[], i: number) => l[Math.min(l.length - 1, Math.max(0, i))];
  const tangent = x.map((_, i): P => {
    const [dx, dz] = [at(x, i + 2) - at(x, i - 2), at(z, i + 2) - at(z, i - 2)];
    const l = Math.hypot(dx, dz) || 1;
    return [dx / l, dz / l];
  });
  return { a, b, narrow: w < 0, busy, long: (x.length - 1) / 2, x: Float32Array.from(x), z: Float32Array.from(z), tx: Float32Array.from(tangent, (t) => t[0]), tz: Float32Array.from(tangent, (t) => t[1]), w: Float32Array.from(wide) };
};
export const EDGES = LINKS.map(link);
const OLD = EDGES.length;
export const at = (e: Edge, s: number) => {
  const f = Math.min(e.x.length - 1.001, Math.max(0, s * 2));
  const i = Math.floor(f);
  const k = f - i;
  const mix = (t: Float32Array) => t[i] + (t[i + 1] - t[i]) * k;
  return { x: mix(e.x), z: mix(e.z), tx: mix(e.tx), tz: mix(e.tz), w: mix(e.w) };
};

const DOME: Solid = { x: 135, z: -47, r: 32 };

export function ground(ctx: Ctx) {
  const map = new Float32Array(W * D);
  const gather = () => {
    const skip = new Set<Solid>((ctx.parts.hub?.kerbs as Solid[]) ?? []);
    const list: Solid[] = [];
    for (const name of ["green", "havoc", "shops", "road", "hub", "moat", "castle", "grove", "avenue", "halls", "dome", "orbit", "track", "beds", "inn", "stations", "fair", "carousel", "spins", "village", "wood", "bazaar", "trail", "fort", "mine", "jungle", "river"]) {
      const s = known(ctx, name)?.solids;
      for (const q of typeof s === "function" ? s() : (s ?? [])) if (!skip.has(q)) list.push(q);
    }
    return list;
  };
  const landed = (name: string) => {
    const s = known(ctx, name)?.solids;
    return (typeof s === "function" ? s() : (s ?? [])).length > 4;
  };
  const near = (x: number, z: number, d: number) => {
    const [i, j] = [Math.round((x - X0) / CELL), Math.round((z - Z0) / CELL)];
    const r = Math.ceil(d / CELL);
    return [Math.max(0, i - r), Math.min(W - 1, i + r), Math.max(0, j - r), Math.min(D - 1, j + r)];
  };
  const segment = (ax: number, az: number, bx: number, bz: number) => {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 3));
    for (let k = 0; k < n; k++) {
      const [px, pz] = [ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n];
      const [ux, uz] = [(bx - ax) / n, (bz - az) / n];
      const [i0, i1, j0, j1] = near(px + ux / 2, pz + uz / 2, FAR + Math.hypot(ux, uz) / 2);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const [x, z] = [X0 + i * CELL - px, Z0 + j * CELL - pz];
        const t = Math.min(1, Math.max(0, (x * ux + z * uz) / (ux * ux + uz * uz || 1)));
        const d = Math.hypot(x - ux * t, z - uz * t);
        if (d < Math.abs(map[j * W + i])) map[j * W + i] = d * Math.sign(map[j * W + i]);
      }
    }
  };
  const block = (p: P[], value = -FAR, over = -9) => {
    const zs = p.map((q) => q[1]);
    for (let j = Math.max(0, Math.ceil((Math.min(...zs) - Z0) / CELL)); j <= Math.min(D - 1, (Math.max(...zs) - Z0) / CELL); j++) {
      const z = Z0 + j * CELL + 1e-4;
      const hits: number[] = [];
      p.forEach((a, i) => {
        const b = p[(i + 1) % p.length];
        if (a[1] > z !== b[1] > z) hits.push(a[0] + ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]));
      });
      hits.sort((a, b) => a - b);
      for (let h = 0; h + 1 < hits.length; h += 2) for (let i = Math.max(0, Math.ceil((hits[h] - X0) / CELL)); i <= Math.min(W - 1, (hits[h + 1] - X0) / CELL); i++) if (map[j * W + i] > over) map[j * W + i] = value;
    }
  };
  const build = (list: Solid[]) => {
    map.fill(FAR);
    const areas = [...GARDENS.map((s, i) => (i === 3 ? { p: s.p.filter(([, z]) => z < -207) } : s)), ...GRASS, ...FOREST, ...ROCKS, ...BUILDINGS].map((s) => s.p).filter((p) => p.length > 3 && p.some(([, z]) => z < -104));
    areas.push(MOAT, WATER[0].p, CASTLE, LAGOON, ...POOLS, ...planters.map((q) => q.poly), ...STATION);
    areas.push(...[W_GARDENS, W_GRASS, W_FOREST, W_ROCKS, W_WATER, W_BUILDINGS].flat().map((s) => s.p).filter((p) => p.length > 3 && p.every(([x, z]) => x < -52 && z < -80)));
    if (!landed("halls") || !landed("dome")) areas.push(...T_BUILDINGS.map((q) => q.p).filter((p) => p.every(([x]) => x > AVENUE_WEST)));
    for (const p of areas) block(p);
    for (const p of [[[-2.3, -221], [2.3, -221], [2.3, -241], [-2.3, -241]], [[-1.85, -240], [1.7, -240], [1.7, -253.5], [-1.85, -253.5]], [[-5.4, -249.4], [5, -249.4], [5, -253.5], [-5.4, -253.5]], [[-31, -219], [-22.6, -217.6], [-22.6, -223.4], [-31, -225.6]], [[-51, -175.2], [-43.5, -175.2], [-43.5, -169.5], [-51, -169.5]]] as P[][]) block(p, FAR);
    for (const p of areas) p.forEach((a, i) => {
      const b = p[(i + 1) % p.length];
      const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const open = (Math.abs(x) < 2.4 && z < -221 && z > -254) || (x < -43 && x > -51.5 && z < -169 && z > -175.6) || (x < -22 && x > -31.5 && z < -217 && z > -226);
      if (!open && Math.hypot(a[0] - b[0], a[1] - b[1]) < 60) segment(a[0], a[1], b[0], b[1]);
    });
    for (let j = 0; j < D; j++) {
      const z = Z0 + j * CELL;
      if (z < -103 || z > TOP) continue;
      for (let i = 0; i < W; i++) {
        const x = X0 + i * CELL;
        map[j * W + i] = Math.min(map[j * W + i], x - wall(-1, z) - 0.12, wall(1, z) - 0.12 - x);
      }
    }
    for (const s of [...list, DOME]) {
      if ("r" in s) {
        const [i0, i1, j0, j1] = near(s.x, s.z, s.r + FAR);
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) map[j * W + i] = Math.min(map[j * W + i], Math.hypot(X0 + i * CELL - s.x, Z0 + j * CELL - s.z) - s.r);
      } else segment(s.a[0], s.a[1], s.b[0], s.b[1]);
    }
    for (const q of T_BUILDINGS) if (q.p.every(([x]) => x > AVENUE_WEST)) block(q.p, -FAR, 1.2);
    const seen = new Uint8Array(W * D);
    const queue = [Math.round((-20 - Z0) / CELL) * W + Math.round((1.5 - X0) / CELL)];
    seen[queue[0]] = 1;
    while (queue.length) {
      const k = queue.pop()!;
      const i = k % W;
      for (const n of [i > 0 ? k - 1 : -1, i < W - 1 ? k + 1 : -1, k - W, k + W]) {
        if (n < 0 || n >= W * D || seen[n] || map[n] < 0.2) continue;
        seen[n] = 1;
        queue.push(n);
      }
    }
    for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
      const k = j * W + i;
      if (map[k] > 0.2 && !seen[k]) map[k] = -FAR;
    }
    EDGES.length = OLD;
    for (const [a, b, wide, busy] of FAR_LINKS) {
      const line = route(NODES[a], NODES[b], wide, clear);
      if (line) EDGES.push(link([a, b, wide, busy, line]));
    }
  };
  const clear = (x: number, z: number) => {
    const [f, g] = [(x - X0) / CELL, (z - Z0) / CELL];
    if (f < 0 || g < 0 || f >= W - 1 || g >= D - 1) return -1;
    const [i, j] = [Math.floor(f), Math.floor(g)];
    const [u, v] = [f - i, g - j];
    const k = j * W + i;
    return (map[k] * (1 - u) + map[k + 1] * u) * (1 - v) + (map[k + W] * (1 - u) + map[k + W + 1] * u) * v;
  };
  const depth = (x: number, z: number, r: number) => r - clear(x, z);
  const against = (x: number, z: number, gap: number) => {
    let yaw = 0;
    for (let n = 0; n < 60; n++) {
      const [gx, gz] = [clear(x + 0.15, z) - clear(x - 0.15, z), clear(x, z + 0.15) - clear(x, z - 0.15)];
      const l = Math.hypot(gx, gz) || 1;
      const off = clear(x, z) - gap;
      yaw = Math.atan2(-gx, -gz);
      if (Math.abs(off) < 0.01) break;
      x -= (gx / l) * Math.max(-0.2, Math.min(0.2, off));
      z -= (gz / l) * Math.max(-0.2, Math.min(0.2, off));
    }
    return { x, z, yaw };
  };
  const height = (x: number, z: number) => {
    const road = ctx.parts.road?.height;
    if (typeof road === "function") return (road as (x: number, z: number) => number)(x, z);
    return x < kerb(-1, z) || x > kerb(1, z) ? KERB_HEIGHT : 0;
  };
  build(gather());
  return { clear, depth, against, height, map, size: [W, D, X0, Z0, CELL] as const };
}
export type Ground = ReturnType<typeof ground>;
