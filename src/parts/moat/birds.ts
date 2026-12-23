import * as T from "three";

import { WATER_LEVEL } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import type { Ctx } from "../../core/types";
import { noise, range, Soup } from "./kit";

type Ring = [number, number, number, number, number];
const loft = (k: Soup, rings: Ring[], sides: number, steps: number, tint?: (u: number, v: number) => string, ridge?: (u: number, v: number) => number) => {
  const curve = new T.CatmullRomCurve3(rings.map((r) => new T.Vector3(0, r[1], r[0]))), wide = new T.CatmullRomCurve3(rings.map((r) => new T.Vector3(r[2], r[3], r[4]))), p = new T.Vector3(), q = new T.Vector3(), d = new T.Vector3();
  k.sheet(range(sides), range(steps), (u, v) => {
    const t = Math.min(0.9999, Math.max(0.0001, v));
    curve.getPoint(t, p); wide.getPoint(t, q); curve.getTangent(t, d);
    const a = u * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), h = c > 0 ? q.y : q.z, more = 1 + (ridge?.(u, v) ?? 0), l = Math.hypot(d.y, d.z) || 1;
    return [s * Math.max(0.0005, q.x) * more, p.y + (d.z / l) * c * Math.max(0.0005, h) * more, p.z - (d.y / l) * c * Math.max(0.0005, h) * more];
  }, { ring: true, tint, flip: true });
};
const wing = (k: Soup, side: number, o: { x: number; y: number; z: number; long: number; high: number; lift: number }, tint: (u: number, v: number) => string) => {
  const nu = 16, nv = 9;
  k.sheet(range(nu), range(nv), (u, v) => {
    const scallop = Math.abs(Math.sin(v * Math.PI * 4.5 + u * 2)) * 0.012 * u, z = -o.long * 0.42 + u * o.long, span = o.high * Math.sin(Math.min(1, u * 1.25 + 0.16) * Math.PI * 0.52) * (1 - u ** 3 * 0.86), a = v * 1.75 - 0.1;
    const plump = 0.02 + 0.055 * Math.sin(Math.min(1, u * 1.1 + 0.08) * Math.PI) + scallop;
    return [side * (o.x * (1 - u * u * 0.55) + plump * Math.sin(v * Math.PI) - (v > 0.75 ? (v - 0.75) * 0.2 * o.x * 4 : 0)), o.y + (Math.sin(a) * span - 0.02) + u * o.lift, o.z - z];
  }, { flip: side < 0, tint });
};

const swan = () => {
  const k = new Soup(), white = "#e4e1d9", warm = "#d5cfc0", shade = "#b9b8b4";
  k.paint({ c: white, rough: 0.8, vary: 0 });
  loft(k, [[-0.66, 0.2, 0.004, 0.004, 0.004], [-0.56, 0.16, 0.05, 0.02, 0.03], [-0.4, 0.13, 0.15, 0.1, 0.12], [-0.12, 0.13, 0.235, 0.19, 0.2], [0.14, 0.12, 0.22, 0.17, 0.2], [0.32, 0.11, 0.15, 0.12, 0.15], [0.42, 0.12, 0.06, 0.07, 0.09], [0.44, 0.13, 0.004, 0.004, 0.004]], 16, 20, (u, v) => (Math.cos(u * 6.283) < -0.5 ? shade : v < 0.2 ? warm : white));
  for (const s of [-1, 1]) for (const [lift, l, h] of [[0.05, 0.78, 0.25], [0.085, 0.66, 0.2]]) wing(k, s, { x: 0.2 - (lift > 0.06 ? 0.035 : 0), y: 0.11 + (lift > 0.06 ? 0.05 : 0), z: 0.02, long: l, high: h, lift }, (u, v) => ((Math.floor(v * 9) + Math.floor(u * 16)) % 5 === 0 ? warm : white));
  loft(k, [[0.33, 0.1, 0.02, 0.02, 0.02], [0.38, 0.16, 0.085, 0.09, 0.09], [0.455, 0.25, 0.058, 0.062, 0.062], [0.47, 0.36, 0.044, 0.046, 0.046], [0.41, 0.48, 0.037, 0.039, 0.039], [0.37, 0.58, 0.034, 0.036, 0.036], [0.4, 0.68, 0.034, 0.036, 0.036], [0.46, 0.72, 0.042, 0.045, 0.045], [0.53, 0.705, 0.038, 0.036, 0.036], [0.575, 0.682, 0.02, 0.018, 0.018]], 12, 28, (_, v) => (v > 0.72 ? "#dcd3bb" : white), (u, v) => (v > 0.15 && v < 0.75 ? Math.sin(u * 6.283 * 5 + v * 20) * 0.02 : 0));
  k.paint({ c: "#c9702c", rough: 0.42, vary: 0 });
  loft(k, [[0.555, 0.69, 0.02, 0.019, 0.017], [0.6, 0.668, 0.0185, 0.013, 0.012], [0.645, 0.645, 0.016, 0.0065, 0.008], [0.66, 0.638, 0.004, 0.003, 0.004]], 10, 8);
  k.paint({ c: "#15120f", rough: 0.35, vary: 0 });
  loft(k, [[0.545, 0.706, 0.004, 0.004, 0.004], [0.563, 0.706, 0.012, 0.014, 0.01], [0.582, 0.69, 0.005, 0.005, 0.004]], 8, 6);
  for (const s of [-1, 1]) k.put(s * 0.035, 0.712, 0.515, 0, () => k.turn([[0.001, -0.007], [0.007, 0], [0.001, 0.007]], [0, 0, 0], 8));
  return k;
};

const mallard = (drake: boolean) => {
  const k = new Soup(), side = drake ? "#a29d94" : "#75634e", back = drake ? "#5d5048" : "#574738", rump = drake ? "#1d1c1b" : "#655441", breast = drake ? "#4b2618" : "#7d6a54";
  const mottle = (u: number, v: number, a: string, b: string) => (noise(u * 26, v * 40) > 0.52 ? a : b);
  k.paint({ c: side, rough: 0.78, vary: 0 });
  loft(k, [[-0.3, 0.115, 0.004, 0.003, 0.003], [-0.24, 0.09, 0.035, 0.012, 0.02], [-0.16, 0.055, 0.075, 0.045, 0.06], [-0.02, 0.045, 0.1, 0.075, 0.085], [0.1, 0.045, 0.092, 0.07, 0.085], [0.18, 0.055, 0.06, 0.055, 0.065], [0.215, 0.07, 0.004, 0.004, 0.004]], 14, 20, (u, v) => { const up = Math.cos(u * 6.283); return v < 0.17 ? (drake ? "#cfcac0" : mottle(u, v, "#8f7452", rump)) : v < 0.3 && drake ? rump : v > 0.72 ? mottle(u, v, breast, drake ? "#3f1f14" : "#5f4530") : up > 0.45 ? mottle(u, v, back, side) : drake ? side : mottle(u, v, side, "#55402b"); });
  for (const s of [-1, 1]) wing(k, s, { x: 0.083, y: 0.052, z: -0.03, long: 0.3, high: 0.085, lift: 0.028 }, (u, v) => (u > 0.5 && u < 0.72 && v < 0.45 ? "#27407c" : (u > 0.46 && u < 0.76 && v < 0.5) ? "#d8d4c8" : mottle(u, v, drake ? "#7d736a" : "#6d543a", drake ? "#6a5f56" : "#4a3724")));
  const head = drake ? "#0f3a24" : "#6b5239";
  loft(k, [[0.12, 0.075, 0.02, 0.02, 0.02], [0.155, 0.11, 0.045, 0.045, 0.05], [0.178, 0.155, 0.031, 0.032, 0.034], [0.188, 0.19, 0.031, 0.032, 0.033], [0.212, 0.216, 0.035, 0.035, 0.034], [0.248, 0.212, 0.027, 0.026, 0.026], [0.268, 0.205, 0.012, 0.012, 0.01]], 14, 22, (u, v) => (drake ? (v < 0.24 ? breast : v < 0.36 ? "#dcd8ce" : v > 0.6 && Math.cos(u * 6.283) > 0.2 ? "#1c4d33" : head) : v > 0.68 && Math.abs(Math.cos(u * 6.283)) < 0.35 ? "#2f2318" : mottle(u, v, head, "#8b7050")));
  k.paint({ c: drake ? "#a39a3a" : "#9a6a34", rough: 0.45, vary: 0 });
  loft(k, [[0.258, 0.206, 0.013, 0.012, 0.01], [0.285, 0.196, 0.012, 0.006, 0.007], [0.312, 0.189, 0.0135, 0.004, 0.005], [0.322, 0.187, 0.004, 0.002, 0.002]], 10, 8);
  k.paint({ c: "#0c0b0a", rough: 0.2, vary: 0 });
  for (const s of [-1, 1]) k.put(s * 0.0305, 0.221, 0.23, 0, () => k.turn([[0.001, -0.005], [0.005, 0], [0.001, 0.005]], [0, 0, 0], 8));
  return k;
};

const LOOPS: { path: P[]; pace: number; kind: 0 | 1 | 2; from: number }[] = [
  { path: [[6.4, -224.2], [10.2, -225.8], [11.0, -229.6], [15.2, -232.2], [15.8, -236.2], [12.4, -239.6], [8.4, -238.6], [9.2, -233.6], [6.2, -228.4]], pace: 0.13, kind: 0, from: 0.13 },
  { path: [[6.0, -224.6], [9.6, -226.4], [10.6, -230.2], [14.4, -233.2], [14.6, -236.4], [12.2, -238.8], [9.2, -237.8], [9.6, -232.8], [5.8, -228.8]], pace: 0.13, kind: 0, from: 0.055 },
  { path: [[-5.0, -224.4], [-9.0, -222.8], [-12.8, -224.8], [-12.2, -229.0], [-10.2, -232.0], [-10.8, -236.6], [-6.4, -238.2], [-9.4, -231.4], [-5.2, -228.0]], pace: 0.12, kind: 1, from: 0.2 },
  { path: [[-5.4, -225.0], [-9.2, -223.6], [-12.0, -225.4], [-11.4, -229.2], [-9.6, -232.2], [-10.2, -236.0], [-7.0, -237.4], [-8.8, -231.0], [-5.6, -228.4]], pace: 0.12, kind: 2, from: 0.15 },
  { path: [[21.0, -240.3], [23.6, -240.35], [27.4, -240.3], [29.7, -241.4], [30.6, -243.2], [29.4, -242.6], [27.4, -240.75], [23.6, -240.75]], pace: 0.1, kind: 1, from: 0.55 },
];

export const buildBirds = (ctx: Ctx, m: T.Material, koi: T.Vector4[], stir: T.Vector4[]) => {
  const group = new T.Group(), kinds = [swan().geometry(), mallard(true).geometry(), mallard(false).geometry()];
  group.userData.moves = true;
  const meshes = kinds.map((g, i) => { const n = LOOPS.filter((l) => l.kind === i).length, mesh = new T.InstancedMesh(g, m, n); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.name = "birds"; group.add(mesh); return mesh; });
  const loops = LOOPS.map((l) => { const c = new T.CatmullRomCurve3(l.path.map(([x, z]) => new T.Vector3(x, 0, z)), true); return { ...l, c, long: c.getLength() }; });
  const fish = koi.map((_, i) => ({ x: i % 2 ? 7.5 + (i % 3) * 1.6 : -7.2 - (i % 3) * 1.4, z: -227 - (i % 4) * 2.1, r: 0.9 + (i % 3) * 0.55, w: (0.12 + (i % 3) * 0.03) * (i % 2 ? 1 : -1), f: i * 2.4, big: 0.85 + (i % 4) * 0.14 }));
  const p = new T.Vector3(), d = new T.Vector3(), mat = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = new T.Vector3(1, 1, 1), scale = new T.Vector3();
  const place = (time: number) => {
    const seen = [0, 0, 0];
    loops.forEach((l, i) => {
      const t = (l.from + (time * l.pace + Math.sin(time * 0.11 + i * 2) * 0.7) / l.long) % 1;
      l.c.getPointAt((t + 1) % 1, p); l.c.getTangentAt((t + 1) % 1, d);
      e.set(Math.sin(time * 0.9 + i) * 0.012, Math.atan2(d.x, d.z) + Math.sin(time * 0.23 + i * 3) * 0.12, Math.sin(time * 1.1 + i * 2) * 0.016, "YXZ");
      p.y = WATER_LEVEL - (l.kind ? 0.012 : 0.02) + Math.sin(time * 1.2 + i * 1.7) * 0.003;
      meshes[l.kind].setMatrixAt(seen[l.kind]++, mat.compose(p, q.setFromEuler(e), scale.copy(one).multiplyScalar(l.kind ? 1.12 : 1.06 - i * 0.05)));
      stir[i].set(p.x - d.x * 0.1, p.z - d.z * 0.1, l.kind ? 0.028 : 0.04, l.kind ? 22 : 15);
    });
    for (const o of meshes) o.instanceMatrix.needsUpdate = true;
    fish.forEach((f, i) => { const a = f.f + time * f.w; koi[i].set(f.x + Math.cos(a) * f.r * 1.5, f.z + Math.sin(a) * f.r, Math.atan2(Math.sin(a) * 1.5 * Math.sign(f.w), -Math.cos(a) * Math.sign(f.w)), f.big); });
  };
  place(0);
  return { group, birds: LOOPS.length, update: (time: number) => { if (!ctx.calm) place(time); } };
};
export const FLOCK = LOOPS.length;
