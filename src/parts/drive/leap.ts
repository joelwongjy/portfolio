import type { Ladder } from "../../core/rides";
import type { Solid } from "../../core/types";
import type { Grip, P3 } from "../people/hero";
import type { Relief } from "./relief";
import type { World } from "./world";

type P = [number, number];
export type Body = { hip: P3; feet: [P3, P3]; hands: [Grip | null, Grip | null]; back: number };
type Feat = { kind: "hop" | "mantle" | "vault"; t: number; long: number; from: P3; edge: P3; to: P3; yaw: number; high: number };
export type Loft = { vy: number; vx: number; vz: number; down: boolean; peak: number; t: number; dip: number; wet: number };

const STEP = 0.45, TALL = 2.35, G = 9.8, HANDS = 0.95;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const soft = (q: number) => { const t = clamp(q, 0, 1); return t * t * (3 - 2 * t); };
const near = (x: number, z: number, o: Solid): [number, number, number] => {
  if ("r" in o) { const d = Math.hypot(x - o.x, z - o.z) || 1e-6, k = Math.min(1, o.r / d); return [o.x + (x - o.x) * k, o.z + (z - o.z) * k, d - o.r]; }
  const ex = o.b[0] - o.a[0], ez = o.b[1] - o.a[1], t = clamp(((x - o.a[0]) * ex + (z - o.a[1]) * ez) / (ex * ex + ez * ez || 1), 0, 1), px = o.a[0] + ex * t, pz = o.a[1] + ez * t;
  return [px, pz, Math.hypot(x - px, z - pz)];
};
const cuts = (x0: number, z0: number, x1: number, z1: number, o: Solid) => {
  if ("r" in o) return false;
  const side = (px: number, pz: number, a: P, b: P) => (b[0] - a[0]) * (pz - a[1]) - (b[1] - a[1]) * (px - a[0]);
  return side(x0, z0, o.a, o.b) * side(x1, z1, o.a, o.b) < 0 && side(o.a[0], o.a[1], [x0, z0], [x1, z1]) * side(o.b[0], o.b[1], [x0, z0], [x1, z1]) < 0;
};

export const makeLeap = (relief: Relief, world: () => World, solid: (x: number, y: number, z: number) => boolean) => {
  const s: { loft: Loft | null; feat: Feat | null; climb: { l: Ladder; y: number; pace: number } | null; safe: P3; lost: number; thud: number } = { loft: null, feat: null, climb: null, safe: [0, 0, 0], lost: 0, thud: 0 };
  const ground = (x: number, z: number) => world().height(x, z);
  const floorAt = (x: number, y: number, z: number, extra: number | null) => {
    const g = ground(x, z), wet = /water|pool|lagoon/i.test(String(world().surface(x, z)));
    return Math.max(relief.firm(x, z, 0.16, y + STEP), g > -0.3 && !wet && g <= y + STEP ? g : -Infinity, extra !== null && extra <= y + STEP ? extra : -Infinity);
  };
  const barred = (x: number, y: number, z: number, nx: number, nz: number) => {
    const l = Math.hypot(nx - x, nz - z) || 1, ux = (nx - x) / l, uz = (nz - z) / l, fx = nx + ux * 0.18, fz = nz + uz * 0.18, w = world(), high = y - ground(nx, nz);
    if (relief.top(fx, fz, 0.08) > y + STEP) return true;
    if ([0.8, 1.3].some((h) => solid(nx + ux * 0.24, y + h, nz + uz * 0.24) && !solid(x, y + h, z))) return true;
    for (const o of w.near(nx, nz)) {
      if (w.soft.has(o)) continue;
      const [px, pz, d] = near(nx, nz, o);
      if (d > 0.2 || d >= near(x, z, o)[2]) continue;
      if (w.fence.has(o) || (w.hard.has(o) && high < 3)) return true;
      const top = relief.top(px, pz, 0.2);
      if (top <= y + STEP && top > ground(px, pz) + 0.12) continue;
      if (high > 1 && !solid(px, y + 0.7, pz) && !solid(px, y + 1.2, pz)) continue;
      return true;
    }
    return false;
  };
  const scan = (x: number, y: number, z: number, yaw: number, extra: (x: number, y: number, z: number) => number | null): Feat | null => {
    if (!relief.s.ready || Math.hypot(x - relief.s.x, z - relief.s.z) > 1.8 || Math.abs(y - relief.s.y) > 1.2) return null;
    const [dx, dz] = [-Math.sin(yaw), -Math.cos(yaw)], w = world(), from: P3 = [x, y, z];
    const over = (d: number) => Math.max(...[-0.12, 0, 0.12].map((k) => relief.at(x + dx * d - dz * k, z + dz * d + dx * k)));
    let first = -1, h = 0;
    for (let d = 0.18; d < 1.25; d += 0.05) { h = over(d); if (h > y + 0.36 && h <= y + TALL) { first = d; break; } }
    if (first < 0) return null;
    for (let d = first; d < first + 0.16; d += 0.05) { const more = over(d); if (more > h && more <= y + TALL) h = more; }
    const rise = h - y, spot = (d: number): P => [x + dx * d, z + dz * d];
    let last = first;
    for (let d = first; d < first + 1; d += 0.05) { const v = over(d); if (v < h - 0.28 || v > h + 0.4) break; last = d; }
    const crosses = (to: P) => { for (let d = 0; d < Math.hypot(to[0] - x, to[1] - z) + 0.7; d += 0.7) for (const o of w.near(x + dx * d, z + dz * d)) if ((w.fence.has(o) || (w.hard.has(o) && h - ground(...to) < 3)) && cuts(x, z, to[0], to[1], o)) return true; return false; };
    const edge: P3 = [x + dx * first, h, z + dz * first];
    if (last - first > 0.34) {
      const [tx, tz] = spot(first + 0.32), ty = relief.top(tx, tz, 0.1, h + 0.4);
      if (crosses([tx, tz]) || solid(tx, ty + 0.95, tz) || solid(tx, ty + 1.4, tz)) return null;
      return { kind: rise < 0.75 ? "hop" : "mantle", t: 0, long: rise < 0.75 ? 0.5 : 0.62 + rise * 0.28, from, edge, to: [tx, ty, tz], yaw, high: h };
    }
    const [tx, tz] = spot(last + 0.46), more = extra(tx, y, tz), ty = floorAt(tx, h - 0.1, tz, more);
    if (ty === -Infinity || crosses([tx, tz]) || solid(tx, h + 0.7, tz)) return null;
    const drop = Math.max(ty, h - 0.75);
    return { kind: rise < 1.45 ? "vault" : "mantle", t: 0, long: rise < 1.45 ? 0.72 : 1.05 + rise * 0.2, from, edge, to: [tx, drop, tz], yaw, high: h };
  };
  const travel = (f: Feat): P3 => {
    const k = f.t / f.long, mix = (a: number, b: number, q: number) => a + (b - a) * q;
    if (f.kind === "hop") { const q = soft(k); return [mix(f.from[0], f.to[0], q), mix(f.from[1], f.to[1], soft(k * 1.35)) + 0.16 * Math.sin(Math.PI * k), mix(f.from[2], f.to[2], q)]; }
    const [dx, dz] = [-Math.sin(f.yaw), -Math.cos(f.yaw)], bx = f.edge[0] - dx * 0.3, bz = f.edge[2] - dz * 0.3;
    if (f.kind === "vault") { const q = k * 0.4 + soft(k) * 0.6, lift = f.high - 0.42; return [mix(f.from[0], f.to[0], q), k < 0.5 ? mix(f.from[1], Math.max(f.from[1], lift), soft(k * 2)) : mix(Math.max(f.from[1], lift), f.to[1], soft(k * 2 - 1)), mix(f.from[2], f.to[2], q)]; }
    const near0 = soft(k / 0.24), on = soft((k - 0.52) / 0.42), up = soft((k - 0.16) / 0.62);
    return [mix(mix(f.from[0], bx, near0), f.to[0], on), k < 0.8 || f.to[1] >= f.high - 0.3 ? mix(f.from[1], Math.max(f.to[1], f.high - 0.3), up) : mix(f.high - 0.3, f.to[1], soft((k - 0.8) / 0.2)), mix(mix(f.from[2], bz, near0), f.to[2], on)];
  };
  const body = (x: number, y: number, z: number, yaw: number, pace: number): Body | null => {
    const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)], at = (side: number, fore: number, up: number): P3 => [x + fz * side + fx * fore, y + up, z - fx * side + fz * fore], f = s.feat;
    if (s.climb) {
      const { l, y: h } = s.climb, base = l.at[1], fore = 0.34, rung = (up: number, o: number) => { const u = (h - base + up - l.low - o) / 0.6, n = Math.floor(u); return Math.max(l.low, l.low + o + 0.6 * (n + soft((u - n - 0.3) / 0.6))) + base - y; }, away = (up: number, o: number) => { const u = (h - base + up - l.low - o) / 0.6, k = u - Math.floor(u); return 0.07 * Math.sin(Math.PI * clamp((k - 0.3) / 0.6, 0, 1)); };
      const hand = (side: number, o: number): Grip => ({ at: at(side * 0.15, fore - away(1.5, o), Math.min(rung(1.5, o), l.top + 0.8 + base - y)), bar: [-fz * side, 0, fx * side], fist: "grip" });
      return { hip: at(0, 0.03, 0.9), feet: [at(0.11, fore - 0.07 - away(0.12, 0.3), rung(0.12, 0.3) + 0.075), at(-0.11, fore - 0.07 - away(0.12, 0), rung(0.12, 0) + 0.075)], hands: [hand(1, 0), hand(-1, 0.3)], back: 0.05 };
    }
    if (f) {
      const k = f.t / f.long, rim = (side: number, up = 0.03): P3 => [f.edge[0] + fz * side + fx * 0.06, f.high + up, f.edge[2] - fx * side + fz * 0.06], hold = (side: number, till: number, since = 0.04): Grip | null => (k > since && k < till ? { at: rim(side), fist: "open" } : null);
      if (f.kind === "hop") { const q = Math.sin(Math.PI * k); return { hip: at(0, 0.02, 0.9 - 0.16 * q), feet: [at(0.1, 0.2 * q, 0.087 + 0.2 * Math.sin(Math.PI * clamp(k * 1.3, 0, 1))), at(-0.1, -0.16 * q, 0.087 + 0.12 * Math.sin(Math.PI * clamp(k * 1.3 - 0.3, 0, 1)))], hands: [{ at: at(0.42, 0.18, 1.05 + 0.1 * q), fist: "open" }, { at: at(-0.42, 0.1, 1.05 + 0.1 * q), fist: "open" }], back: 0.25 * q }; }
      if (f.kind === "vault") { const q = Math.sin(Math.PI * k), tuck = soft(k / 0.35) * (1 - soft((k - 0.68) / 0.3)); return { hip: at(-0.06 * q, -0.04 * q, 0.9 + 0.02 * q), feet: [at(-0.08 - 0.34 * tuck, 0.26 * tuck, 0.087 + 0.52 * tuck), at(-0.14 - 0.3 * tuck, -0.02 * tuck, 0.087 + 0.5 * tuck)], hands: [hold(0.26, 0.66), { at: at(-0.46, 0.2, 1.12 + 0.12 * q), fist: "open" }], back: 0.32 * q }; }
      const hang = soft((k - 0.1) / 0.15) * (1 - soft((k - 0.5) / 0.3)), perch = soft((k - 0.45) / 0.22) * (1 - soft((k - 0.78) / 0.22)), step = (q: number) => soft((k - q) / 0.2);
      const foot = (side: number, q: number): P3 => { const low = at(side * 0.12, 0.08 * hang, 0.087 + 0.05 * hang + 0.14 * Math.sin(k * 22 + side * 1.5) * hang), g = step(q), top: P3 = [f.to[0] + fz * side * 0.11, Math.max(f.to[1], f.high - 0.05) + 0.087, f.to[2] - fx * side * 0.11], done = at(side * 0.1, 0, 0.087), e = soft((k - 0.86) / 0.14); return [0, 1, 2].map((i) => { const v = low[i] + (top[i] - low[i]) * g; return v + (done[i] - v) * e; }) as P3; };
      return { hip: at(0, -0.02 * hang, 0.9 - 0.3 * perch), feet: [foot(1, 0.46), foot(-1, 0.62)], hands: [hold(0.24, 0.8, 0.06), hold(-0.24, 0.72, 0.02)], back: 0.1 + 0.55 * perch };
    }
    const l = s.loft;
    if (!l || l.down) return null;
    const run = clamp(pace / 2.6, 0, 1), fall = clamp((l.t - 0.7) / 0.5, 0, 1), k = soft(l.t / 0.16), flap = Math.sin(l.t * 14) * 0.12 * fall;
    return { hip: at(0, 0, 0.9 - 0.05 * k), feet: [at(0.1, (0.12 + 0.3 * run) * k, 0.087 + (0.16 + 0.06 * run) * k), at(-0.1, (-0.06 - 0.36 * run) * k, 0.087 + (0.1 + 0.16 * run) * k)], hands: [{ at: at(0.42 + 0.1 * fall, 0.12 - 0.12 * run, 1.12 + 0.3 * fall + flap), fist: "open" }, { at: at(-0.42 - 0.1 * fall, 0.12 + 0.2 * run, 1.12 + 0.3 * fall - flap), fist: "open" }], back: 0.1 + 0.08 * run };
  };
  return { s, scan, travel, body, barred, floorAt, near, tall: HANDS, G };
};
export type Leap = ReturnType<typeof makeLeap>;
