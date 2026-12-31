import { RAIL } from "../../core/castle-plan";
import { T_BUILDINGS } from "../../core/tomorrow-plan";
import type { Ctx, Solid } from "../../core/types";
import { FACADE_EAST, FACADE_WEST, GAUGE, KERB_EAST, KERB_HEIGHT, KERB_NORTH_EAST, KERB_WEST, LOTS, TRAM, TRAM_NORTH, TRAM_SOUTH } from "../../core/plan";
import type { P } from "../../core/plan";

export type Door = { id: string; x: number; z: number; reach: number };
type Ramp = { x: number; z: number; r: number };
type Wall = { a: P; b: P };

const walls = (ps: P[]): Wall[] => ps.slice(1).map((b, i) => ({ a: ps[i], b }));
const gaps = (list: Wall[], ramps: Ramp[]) => {
  let out = list;
  for (const r of ramps) {
    out = out.flatMap((s) => {
      const ex = s.b[0] - s.a[0], ez = s.b[1] - s.a[1], len = Math.hypot(ex, ez), t = ((r.x - s.a[0]) * ex + (r.z - s.a[1]) * ez) / len;
      const off = Math.abs((r.x - s.a[0]) * ez - (r.z - s.a[1]) * ex) / len;
      if (off > 1.2 || t < -r.r || t > len + r.r) return [s];
      const at = (d: number): P => [s.a[0] + (ex * d) / len, s.a[1] + (ez * d) / len], [lo, hi] = [t - r.r, t + r.r], bits: Wall[] = [];
      if (lo > 0.05) bits.push({ a: s.a, b: at(lo) });
      if (hi < len - 0.05) bits.push({ a: at(hi), b: s.b });
      return bits;
    });
  }
  return out;
};
const inside = (x: number, z: number, ps: P[]) => {
  let hit = false;
  for (let i = 0, j = ps.length - 1; i < ps.length; j = i++) if (ps[i][1] > z !== ps[j][1] > z && x < ((ps[j][0] - ps[i][0]) * (z - ps[i][1])) / (ps[j][1] - ps[i][1]) + ps[i][0]) hit = !hit;
  return hit;
};
const ROAD: P[] = [...KERB_WEST, [-4.9, -70], [4.8, -70], ...KERB_NORTH_EAST.slice(0, 6).reverse(), ...[...KERB_EAST].reverse()];

const SOUTH: P[][] = [[[-39.8, 2], [-37, 7.2]], [[-37, 15.6], [-39.5, 15.6]], [[-39.5, 26.4], [-36.6, 26.4]], [[-36.6, 41.4], [-38.8, 41.4]], [[30, 3.9], [37.8, 6.6]], [[37.9, 21.6], [34.7, 21.6]], [[34.7, 36.2], [38, 36.2]], [[21.4, 3.2], [21.4, 4.6]]];
const CORNERS: P[][] = [[[-10.7, -100.2], [-10.7, -101.6]], [[10.3, -100.7], [10.3, -101.6]], [[-8.9, -45.95], [-9.6, -45.2]], [[7.2, -97.3], [8.6, -96]], [[8.5, -90], [7.7, -90]], [[7.7, -84.3], [8.5, -84.3]], [[8.4, -79.6], [7.35, -79.6]], [[7.35, -66.3], [8.2, -66.2]], [[-7.05, -64.2], [-8.2, -64.3]], [[8, -53], [11.1, -50.5]], [[-29.2, -51.8], [-29.2, -51.4]], [[-29, -41.4], [-28.8, -41.9]], [[58.9, -145.7], [64.6, -145.2]], [[172.4, -111], [176.8, -108.5]], [[156, -213.5], [156.95, -211.3]], [[156.95, -198.3], [155.9, -195.8]]];
export const COURT = { x: -1.4, z: -261.5 };
const EAST: Record<string, [string, number, number]> = { peerprep: ["halls", 87.35, -167.5], openjio: ["halls", 160.7, -204.6], youtube: ["dome", 164.9, -121.2], wadio: ["dome", 178.4, -121.4] };
const ISLAND: P[] = [[-6.58, 8.88], [-2.73, 4.92], [-1.81, 4.13], [-0.86, 3.66], [0.19, 3.31], [1.04, 3.44], [1.63, 3.78], [2.05, 4.15], [2.57, 4.64], [5.56, 7.85]];
const WEST_ON: P[] = [[-4.93, -46.64], [-4.46, -100.8], [-4.9, -102], [-5.84, -102.55]];
const CROSSING: P[][] = [
  [[-5.84, -102.55], [-11.41, -100.63], [-18.29, -99.02]], [[27.3, -96.12], [25, -97.72], [19.33, -100.31], [7.18, -104.39], [5.78, -104.36], [4.84, -103.85], [4.12, -102.92]],
  [[-25.9, -98], [-25.9, -104.08], [-25, -104.3], [-19, -105.95], [-11, -108.35], [-7, -109.7], [-5.5, -110.4], [-4.7, -111.15], [-4.4, -111.95], [-4.18, -131.3]],
  [[26.15, -98], [26.15, -103.6], [22.05, -104.87], [18, -106.1], [14.02, -107.37], [6.64, -109.77], [4.65, -110.85], [3.9, -112.15], [3.46, -131.3]],
];
const SIDE: P[][] = [[[15.77, -48.46], [17, -48.78], [20, -49.54], [23, -50.42], [24.5, -50.5], [26, -50], [28.3, -48.1]], [[18.86, -45.13], [20, -45.44], [23, -46.2], [26, -46.42], [28.3, -47.6]]];
const CELL = 1.5;
const key = (x: number, z: number) => (Math.floor(x / CELL) + 4096) * 8192 + Math.floor(z / CELL) + 4096;
export const sort = (solids: Solid[], reach = 0.8) => {
  const cells = new Map<number, Solid[]>(), none: Solid[] = [], far = reach + CELL * 0.708;
  for (const s of solids) {
    const [ax, az, bx, bz, r] = "r" in s ? [s.x, s.z, s.x, s.z, s.r] : [...s.a, ...s.b, 0], ex = bx - ax, ez = bz - az, len = ex * ex + ez * ez || 1;
    for (let x = Math.floor((Math.min(ax, bx) - r - far) / CELL); x * CELL < Math.max(ax, bx) + r + far; x++) for (let z = Math.floor((Math.min(az, bz) - r - far) / CELL); z * CELL < Math.max(az, bz) + r + far; z++) {
      const cx = (x + 0.5) * CELL, cz = (z + 0.5) * CELL, t = Math.min(1, Math.max(0, ((cx - ax) * ex + (cz - az) * ez) / len));
      if (Math.hypot(cx - ax - ex * t, cz - az - ez * t) > r + far) continue;
      const k = key(cx, cz), list = cells.get(k);
      if (list) list.push(s);
      else cells.set(k, [s]);
    }
  }
  return (x: number, z: number) => cells.get(key(x, z)) ?? none;
};

// The planting behind the fair and beside the petrol cars is a hedge or a railing one could hop over, with nothing walkable beyond: it ends here for everybody.
const BACK: P[][] = [
  [[-60.4, -331.6], [-57.6, -335.8], [-54.7, -338.2], [-54.4, -337.4]], [[-54.7, -338.2], [-53.9, -339.7], [-50.4, -352], [-49.9, -357.9], [-47.2, -355.1], [-43.6, -353.2], [-40.6, -352.3], [-40.7, -350.2], [-35, -350.05], [-30.1, -351], [-28.6, -351.4]],
  [[-44, -349.3], [-44.6, -350.75]], [[185.6, -313.6], [186.5, -313.2]],
  // round the petrol cars, for whoever gets off on the road: the grove ends here. The rail by the footpath, x 202 to 222, is left to hop over: that is the way back out
  [[222, -313.2], [240, -313.6], [256, -316], [256, -385.6], [166, -385.6], [166, -313.6], [185.8, -313.6]],
];

export const readWorld = (ctx: Ctx) => {
  const { road, shops, hub } = ctx.parts;
  const fixed: Solid[] = [], live: (() => Solid[])[] = [], carts: (() => Solid[])[] = [], soft = new Set<Solid>(), hard = new Set<Solid>(), fence = new Set<Solid>();
  for (const [name, part] of Object.entries(ctx.parts)) {
    if (name === "drive") continue;
    if (typeof part.solids === "function") {
      if (part.moving === true) carts.push(part.solids);
      if (name === "people" || part.moving === true) live.push(part.solids);
      else fixed.push(...part.solids().filter((s) => !s.loose));
    }
    else if (Array.isArray(part.solids)) fixed.push(...part.solids.filter((s) => !s.loose));
  }
  const ramps: Ramp[] = ((Array.isArray(road?.ramps) ? road.ramps : []) as Record<string, number>[]).flatMap((r) => (Number.isFinite(r?.x) && Number.isFinite(r?.z) ? [{ x: r.x, z: r.z, r: Math.max(0.75, (r.w ?? r.width ?? 1.8) / 2) }] : []));
  const kerbs = gaps([...walls(KERB_WEST), ...walls(KERB_EAST), ...walls(KERB_NORTH_EAST), ...walls(WEST_ON), ...walls(ISLAND), ...CROSSING.flatMap(walls), ...SIDE.flatMap(walls)], ramps);
  const edges = [...SOUTH.flatMap(walls), ...CORNERS.flatMap(walls), ...BACK.flatMap(walls)];
  for (const k of kerbs) soft.add(k);
  for (const e of edges) fence.add(e);
  for (const k of (Array.isArray(hub?.kerbs) ? hub.kerbs : []) as Solid[]) soft.add(k);
  for (const s of fixed) if ("a" in s && Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]) > 40 && (s.a[0] === s.b[0] || s.a[1] === s.b[1])) fence.add(s);
  const fronts = [...walls(FACADE_WEST), ...walls(FACADE_EAST)];
  for (const f of fronts) hard.add(f);
  fixed.push(...fronts, ...kerbs, ...edges);

  for (const [name, list] of [["halls", [20, 40, 18]], ["dome", [42]]] as [string, number[]][]) if (!ctx.parts[name]?.solids) fixed.push(...list.flatMap((i) => walls(T_BUILDINGS[i].p)));

  const given = (Array.isArray(shops?.doors) ? shops.doors : []) as Door[];
  const doors: Door[] = LOTS.map((l) => {
    const d = given.find((g) => g.id === l.stop || g.id === l.id);
    return { id: l.stop, x: d?.x ?? (l.a[0] + l.b[0]) / 2, z: d?.z ?? (l.a[1] + l.b[1]) / 2, reach: 4.4 };
  });
  doors.push({ id: "castle", ...COURT, reach: 5.5 });
  for (const [id, [part, x, z]] of Object.entries(EAST)) {
    const own = ctx.parts[part]?.doors, d = (Array.isArray(own) ? own : []).find((g: Door) => g.id === id) as Door | undefined;
    doors.push({ id, x: d?.x ?? x, z: d?.z ?? z, reach: 4.6 });
  }
  const rails: Wall[] = [];
  for (const line of [TRAM, ...TRAM_SOUTH, ...TRAM_NORTH, ...RAIL.map((q) => q.p)]) for (const { a, b } of walls(line)) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = ((a[1] - b[1]) / l) * (GAUGE / 2), nz = ((b[0] - a[0]) / l) * (GAUGE / 2);
    for (const s of [-1, 1]) rails.push({ a: [a[0] + nx * s, a[1] + nz * s], b: [b[0] + nx * s, b[1] + nz * s] });
  }
  const crosses = (x0: number, z0: number, x1: number, z1: number) => rails.some(({ a, b }) => {
    const side = (px: number, pz: number, q: P, r: P) => (r[0] - q[0]) * (pz - q[1]) - (r[1] - q[1]) * (px - q[0]);
    return side(x0, z0, a, b) * side(x1, z1, a, b) < 0 && side(a[0], a[1], [x0, z0], [x1, z1]) * side(b[0], b[1], [x0, z0], [x1, z1]) <= 0;
  });
  const height = typeof road?.height === "function" ? (road.height as (x: number, z: number) => number) : (x: number, z: number) => (inside(x, z, ROAD) ? 0 : KERB_HEIGHT);
  const surface = typeof road?.surface === "function" ? (road.surface as (x: number, z: number) => string) : () => "asphalt";
  return { fixed, near: sort(fixed), live, carts, soft, hard, fence, doors, crosses, height, surface, ramps };
};
export type World = ReturnType<typeof readWorld>;
