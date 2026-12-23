import type * as T from "three";

import { T_BENCHES } from "../../core/tomorrow-plan";
import type { Ctx } from "../../core/types";
import { ARCS_AT, planters, SQUARE } from "../avenue/plan";
import { TABLES } from "../avenue/place";
import type { Ground } from "./net";
import { known } from "./stand";

export type Seat = { x: number; z: number; yaw: number; top?: number };
type Ledge = Seat & { high: number };
type Door = { x: number; z: number };

const PLATE = 0.462;
const leafy = (x: number, z: number) => x > 190 || z > -121 || (x < 73 && z > -159) || Math.hypot(x - 179.6, z + 143.1) < 1 || Math.hypot(x - 142, z + 157.7) < 1.5;

export const doorways = (ctx: Ctx): Door[] => [
  ...["halls", "dome"].flatMap((n) => (known(ctx, n)?.doors as Door[] | undefined) ?? []),
  { x: 151.5, z: -122 }, { x: 166, z: -124 }, { x: 166, z: -204 }, { x: 87.35, z: -167.5 },
  { x: 31.6, z: -134.4 }, { x: 34.8, z: -131.7 }, { x: 37.6, z: -130.2 }, { x: 40.4, z: -128.6 },
];

export const tables = (ctx: Ctx) => {
  const chairs: Seat[][] = TABLES.map(() => []);
  ctx.parts.avenue?.group.traverse((o) => {
    const p = (o as T.Mesh).geometry?.attributes.position;
    if (o.name !== "avenue-ware" || !p) return;
    for (let i = 0; i < p.count; i++) {
      if (Math.abs(p.getY(i) - PLATE) > 0.0012) continue;
      const [x, z] = [p.getX(i), p.getZ(i)];
      const n = TABLES.findIndex(([a, b]) => Math.abs(a - x) < 1 && Math.abs(b - z) < 1);
      if (n < 0) continue;
      const [ox, oz] = [TABLES[n][0] - x, TABLES[n][1] - z];
      const d = Math.hypot(ox, oz);
      if (d < 0.55 || d > 0.9 || chairs[n].some((c) => Math.hypot(c.x - x, c.z - z) < 0.3)) continue;
      chairs[n].push({ x, z, yaw: Math.atan2(ox, oz) });
    }
  });
  return TABLES.map(([x, z], i) => ({ x, z, chairs: chairs[i] })).filter((t) => t.chairs.length > 1);
};

type Chair = { x: number; y: number; z: number; yaw: number; table: number };
const middle = (chairs: Seat[]) => {
  let [a, b, c, u, v] = [0, 0, 0, 0, 0];
  for (const q of chairs) {
    const [dx, dz] = [Math.sin(q.yaw), Math.cos(q.yaw)];
    const [xx, xz, zz] = [1 - dx * dx, -dx * dz, 1 - dz * dz];
    a += xx;
    b += xz;
    c += zz;
    u += xx * q.x + xz * q.z;
    v += xz * q.x + zz * q.z;
  }
  const det = a * c - b * b;
  if (det > 0.05) return { x: (u * c - v * b) / det, z: (v * a - u * b) / det };
  const mean = (f: (q: Seat) => number) => chairs.reduce((n, q) => n + f(q), 0) / chairs.length;
  return { x: mean((q) => q.x + Math.sin(q.yaw) * 0.85), z: mean((q) => q.z + Math.cos(q.yaw) * 0.85) };
};

export const patio = (ctx: Ctx) => {
  const list = known(ctx, "inn")?.chairs as Chair[] | undefined;
  const sets = new Map<number, Seat[]>();
  if (Array.isArray(list))
    for (const { x, y, z, yaw, table } of list)
      if ([x, y, z, yaw].every(Number.isFinite)) sets.set(table, [...(sets.get(table) ?? []), { x, z, yaw, top: y }]);
  return [...sets.values()].filter((c) => c.length > 1).map((chairs) => ({ ...middle(chairs), chairs }));
};

export const benches = (): Seat[] => [
  ...T_BENCHES.filter(([x, z]) => x > 143 && z > -200).map(([x, z]) => ({ x, z, yaw: Math.atan2(-Math.sin(1), 1) })),
  ...ARCS_AT.flatMap((a) => [-0.4, -0.135, 0.13].map((e) => ({ x: SQUARE[0] + Math.sin(a + e) * 8.75, z: SQUARE[1] - Math.cos(a + e) * 8.75, yaw: Math.PI - a - e }))),
];

export const ledges = (ground: Ground, doors: Door[]) => {
  const out: Ledge[] = [];
  const busy = benches();
  for (const p of planters) {
    if (p.high < 0.4 || p.high > 0.63) continue;
    for (const q of p.line) {
      if (leafy(q.x, q.z) || busy.some((b) => Math.hypot(b.x - q.x, b.z - q.z) < 1.9) || doors.some((d) => Math.hypot(d.x - q.x, d.z - q.z) < 3.4) || out.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 4.2)) continue;
      for (const s of [1, -1]) {
        const [nx, nz] = [q.nx * s, q.nz * s];
        if (ground.clear(q.x + nx * 0.6, q.z + nz * 0.6) < 0.42 || ground.clear(q.x + nx * 1.6, q.z + nz * 1.6) < 1.2) continue;
        out.push({ x: q.x - nx * 0.04, z: q.z - nz * 0.04, yaw: Math.atan2(nx, nz), high: p.high });
        break;
      }
    }
  }
  return out;
};
