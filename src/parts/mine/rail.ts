import * as T from "three";

import { pace } from "../../core/pace";
import { Soup } from "../moat/kit";
import { around, DARK, frame, HOME, LENGTH, N, point, SPOTS, type V } from "./plan";
import type { Field } from "./rock";
import { IRON, LIT, WOOD } from "./timber";

const OLD = ["#8a6a4c", "#7b5c40", "#93765a", "#6d523b"];
export const buildTrack = async (f: Field) => {
  if (pace.due()) await pace.rest(); const s = new Soup(), m = new T.Matrix4(), q = new T.Vector3(), D = LENGTH / N;
  if (pace.due()) await pace.rest(); const at = (d: number, x: number, y: number): V => { frame(d, 0.5, m); return q.set(x, y, 0).applyMatrix4(m).toArray() as V; };
  if (pace.due()) await pace.rest(); const legs = (p: V, foot: V, w: number) => { if (p[1] - foot[1] > 0.3) s.bar(p, foot, w, w); };
  if (pace.due()) await pace.rest(); const steps = Math.round(LENGTH / 1), wood = (i: number) => s.paint({ c: OLD[i % 4], kind: WOOD, rough: 0.9, vary: 0.3 });
  if (pace.due()) await pace.rest(); for (const x of [-0.45, 0.45]) {
    if (pace.due()) await pace.rest();
    s.paint({ c: "#6b625c", kind: IRON, rough: 0.42 });
    const line = Array.from({ length: steps + 1 }, (_, i) => { const d = (i / steps) * LENGTH; return [at(d, x - 0.045, -0.13), at(d, x - 0.045, 0), at(d, x + 0.045, 0), at(d, x + 0.045, -0.13)]; });
    s.sheet([0, 1, 2, 3], line.map((_, i) => i), (u, v) => line[v][u], { flip: true, uv: (u, v) => [u * 0.1, v] });
  }
  if (pace.due()) await pace.rest(); const ties = Math.round(LENGTH / 0.78);
  if (pace.due()) await pace.rest(); for (let i = 0; i < ties; i++) {
    if (pace.due()) await pace.rest();
    const d = (i / ties) * LENGTH; wood(i);
    frame(d, 0.5, m); const old = s.m; s.m = m.clone(); s.box((i % 3 - 1) * 0.03, -0.21, 0, 1.75, 0.15, 0.21); s.m = old;
  }
  if (pace.due()) await pace.rest(); for (let i = 0; i < N; i += 6) {
    if (pace.due()) await pace.rest();
    const d = i * D, p = SPOTS[i], drop = p.y - f.height(p.x, p.z);
    if (DARK[i] || (d < HOME + 3)) continue;
    if (drop < 0.95) continue;
    wood(i);
    for (const x of [-0.55, 0.55]) s.bar(at(d - 1.55, x, -0.42), at(d + 1.55, x, -0.42), 0.2, 0.28);
    const over = around(p.x, p.z).some((k) => SPOTS[k].y < p.y - 2.4 && Math.hypot(SPOTS[k].x - p.x, SPOTS[k].z - p.z) < 3.1);
    if (over) continue;
    s.bar(at(d, -0.95, -0.66), at(d, 0.95, -0.66), 0.24, 0.24);
    const base = f.height(p.x, p.z), [a, b] = [at(d, -0.6, -0.7), at(d, 0.6, -0.7)], flare = Math.min(0.9, drop * 0.11), out = (e: V, o: V, k: number): V => { const l = Math.hypot(e[0] - o[0], e[2] - o[2]), [x, z] = [e[0] + ((e[0] - o[0]) / l) * flare * k, e[2] + ((e[2] - o[2]) / l) * flare * k]; return [x, Math.min(base, f.height(x, z)) - 0.25, z]; };
    const [c, e] = [out(a, b, 1), out(b, a, 1)];
    legs(a, c, 0.24); legs(b, e, 0.24);
    const mix = (u: V, v: V, t: number): V => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t, u[2] + (v[2] - u[2]) * t], bays = Math.max(1, Math.round((drop - 0.7) / 2.6));
    for (let k = 0; k < bays; k++) {
      const [t, u] = [k / bays, (k + 1) / bays];
      if (drop > 1.7) { s.bar(mix(a, c, t + 0.02), mix(b, e, u - 0.02), 0.07, 0.18); s.bar(mix(b, e, t + 0.02), mix(a, c, u - 0.02), 0.07, 0.18); }
      if (k) s.bar(mix(a, c, t), mix(b, e, t), 0.16, 0.2);
    }
  }
  if (pace.due()) await pace.rest(); for (let i = 0; i < N; i++) {
    if (pace.due()) await pace.rest();
    const enters = DARK[i] !== DARK[(i + 1) % N];
    if (!enters) continue;
    for (const [k, o] of [[0, 0], [1, DARK[i] ? 1.6 : -1.6]]) {
      const p = point(i * D + o), a = point(i * D + o - 1), b = point(i * D + o + 1), yaw = Math.atan2(b.x - a.x, b.z - a.z);
      s.put(p.x, p.y, p.z, yaw, () => {
        for (const x of [-1.72, 1.72]) { wood(i + k); s.box(x, 1, 0, 0.36, 3.62, 0.36); wood(i + 1); s.bar([x * 0.98, 2.1, 0], [x * 0.66, 2.72, 0], 0.18, 0.2); }
        wood(i + 2); s.box(0, 3.0, 0, 4.4, 0.4, 0.42); wood(i + 3); s.box(0, 3.33, 0, 3.9, 0.26, 0.6);
      });
    }
  }
  if (pace.due()) await pace.rest(); for (let i = 0; i < N; i += 22) {
    if (pace.due()) await pace.rest();
    if (![-4, 0, 4].every((k) => DARK[(i + k + N) % N])) continue;
    const e = i % 44 ? 1 : -1; frame(i * D, 0.5, m); const old = s.m; s.m = m.clone();
    s.paint({ c: "#2c2824", kind: IRON, rough: 0.5 }); s.box(e * 1.72, 2.22, 0, 0.34, 0.04, 0.04); s.turn([[0.09, 0], [0.02, 0.07]], [e * 1.58, 2.12, 0], 8); s.turn([[0, 0], [0.08, 0], [0.08, 0.03]], [e * 1.58, 1.84, 0], 8);
    s.paint({ c: "#ffb85e", kind: LIT, rough: 0.3 }); s.turn([[0.05, 0], [0.075, 0.08], [0.06, 0.22], [0.04, 0.26]], [e * 1.58, 1.87, 0], 8); s.m = old;
  }
  return s.geometry();
};
