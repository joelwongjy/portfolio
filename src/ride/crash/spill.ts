import * as T from "three";

import type { World } from "../fall/ragdoll";
import { Loose, type Make } from "./wreck";

/** The things in the basket. They are one mesh on one bone; the ones that fall out are given bones of their own. */
const SEEDS = [[0.145, 0.94, -0.92], [-0.01, 0.95, -0.892], [-0.107, 0.945, -0.868], [-0.14, 0.95, -0.925], [0.045, 0.955, -0.953]];
export const spill = (mesh: T.BufferGeometry, bone: number, first: number, heard: (x: number) => void) => {
  const spot = mesh.getAttribute("spot").array, joint = mesh.getAttribute("joint") as T.BufferAttribute, index = mesh.index!.array, n = joint.count, r = Int32Array.from({ length: n }, (_, i) => i), find = (i: number) => { while (r[i] !== i) i = r[i] = r[r[i]]; return i; }, seen = new Map<string, number>();
  for (let i = 0; i < n; i++) { const key = `${spot[i * 4]},${spot[i * 4 + 1]},${spot[i * 4 + 2]}`, o = seen.get(key); if (o === undefined) seen.set(key, i); else r[find(i)] = find(o); }
  for (let i = 0; i < index.length; i += 3) { r[find(index[i])] = find(index[i + 1]); r[find(index[i + 1])] = find(index[i + 2]); }
  const parts = new Map<number, number[]>(); for (let i = 0; i < n; i++) if (joint.getX(i) === bone) { const k = find(i); (parts.get(k) ?? parts.set(k, []).get(k)!).push(i); }
  const things = SEEDS.map(() => [] as number[]); for (const list of parts.values()) { const c = [0, 1, 2].map((m) => { let a = 9, b = -9; for (const i of list) { const v = spot[i * 4 + m] / 16384; a = Math.min(a, v); b = Math.max(b, v); } return (a + b) / 2; }); let best = 0, far = 9; SEEDS.forEach((s, i) => { const d = Math.hypot(s[0] - c[0], (s[1] - c[1]) * 0.4, s[2] - c[2]); if (d < far) { far = d; best = i; } }); things[best].push(...list); }
  const makes: Make[] = things.map((list) => { const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const i of list) for (let m = 0; m < 3; m++) { const v = spot[i * 4 + m] / 16384; lo[m] = Math.min(lo[m], v); hi[m] = Math.max(hi[m], v); } const mid = lo.map((v, m) => (v + hi[m]) / 2) as [number, number, number], h = lo.map((v, m) => Math.max(0.012, (hi[m] - v) / 2)), M = 0.5; return { dots: [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [mid[0] + (i & 1 ? 1 : -1) * (h[0] - 0.004), mid[1] + (i & 2 ? 1 : -1) * (h[1] - 0.004), mid[2] + (i & 4 ? 1 : -1) * (h[2] - 0.004), 0.004]), mid, mass: M, heft: [(M / 2.4) * (h[1] ** 2 + h[2] ** 2), (M / 2.4) * (h[0] ** 2 + h[2] ** 2), (M / 2.4) * (h[0] ** 2 + h[1] ** 2)], grip: 0.5, bounce: 0.3, drag: 0.5 }; });
  const out: { i: number; at: Loose; still: number }[] = [], m4 = new T.Matrix4(), v = new T.Vector3(), q = new T.Quaternion(), one = new T.Vector3(), p = [0, 0, 0], own = (i: number, b: number) => { for (const k of things[i]) joint.setX(k, b); joint.needsUpdate = true; };
  return {
    out, things,
    /** Two or three of whatever is left in the basket go flying from where they are. */
    let(from: T.Matrix4, speed: number[], hard: number) {
      const left = things.map((_, i) => i).filter((i) => !out.some((o) => o.i === i)).sort(() => Math.random() - 0.5).slice(0, hard > 6 ? 3 : 2); from.decompose(v, q, one);
      for (const i of left) { const at = new Loose(makes[i], (f, x) => { if (f > 0.9) heard(x); }), r = () => Math.random() - 0.5; at.begin([v.x, v.y, v.z], [q.x, q.y, q.z, q.w], [speed[0] + r() * 1.4, speed[1] + r() * 0.8, speed[2] + r() * 1.4], [r() * 14, r() * 8, r() * 14]); own(i, first + i); out.push({ i, at, still: -1 }); }
    },
    step(dt: number, world: World, rows: Float32Array, half: number) {
      for (const o of out) {
        if (o.still > 2) continue; const begun = o.still < 0; if (o.at.asleep) o.still++; else { o.still = 0; if (!begun || dt > 0) o.at.run(dt, world); } o.at.origin(p); m4.compose(v.set(p[0], p[1], p[2]), q.set(o.at.q[0], o.at.q[1], o.at.q[2], o.at.q[3]), one.set(1, 1, 1)); m4.toArray(rows, (first + o.i) * 16); if (begun) rows.copyWithin(half + (first + o.i) * 16, (first + o.i) * 16, (first + o.i) * 16 + 16);
      }
    },
    reset() { for (const o of out) own(o.i, bone); out.length = 0; },
  };
};
