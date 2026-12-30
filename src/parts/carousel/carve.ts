import * as T from "three";

import { type Shape, shape, type V } from "../orbit/kit";

// our own carving, laid over the horse: a skylark lifting off behind the saddle, a sheaf of reeds on each shoulder and a fringe of them under the cloth
const LEAF = ["#4f6b34", "#6b8040", "#3f5a30"], HEAD = "#6a3d1d", GOLD = "#c9a24a";
export const carve = (body: T.BufferGeometry, fine: boolean) => {
  const p = body.attributes.position, skin = (e: number, y: number, z: number) => { let w = 0.1; for (let i = 0; i < p.count; i++) if (Math.hypot(p.getY(i) - y, p.getZ(i) - z) < 0.07) w = Math.max(w, p.getX(i) * e); return Math.min(w, 0.25) + 0.008; };
  const blade = (s: Shape, a: V, b: V, w: number, out: number) => { // two faces with a raised rib
    const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = new T.Vector3(out, 0, 0), c = d.clone().cross(n).normalize().multiplyScalar(w), at = (t: number, k: number, up: number): V => [a[0] + d.x * t + c.x * k + out * up, a[1] + d.y * t + c.y * k, a[2] + d.z * t + c.z * k];
    const pts = [at(0, -0.6, 0), at(0, 0.6, 0), at(0.45, -1, 0), at(0.45, 1, 0), at(0.4, 0, w * 0.6), at(1, 0, 0)], tris = [0, 1, 4, 0, 4, 2, 1, 3, 4, 2, 4, 5, 4, 3, 5]; if (out < 0) tris.reverse();
    if (!fine) { const flat = [pts[0], pts[2], pts[5], pts[3]]; s.mesh(flat, [], out < 0 ? [2, 1, 0, 3, 2, 0] : [0, 1, 2, 0, 2, 3]); return; }
    s.mesh(pts, [], tris);
  };
  const reed = (s: Shape, a: V, b: V, out: number) => { s.coat({ c: GOLD, rough: 0.35, metal: 0.8 }).tube([a, b], 0.004, 3); const m = (t: number): V => [a[0] + (b[0] - a[0]) * t + out * 0.003, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; s.coat({ c: HEAD, rough: 0.6 }).tube([m(0.66), m(0.94)], 0.012, fine ? 5 : 3); };
  return shape((s) => {
    for (const e of [-1, 1]) {
      const on = (y: number, z: number): V => [e * skin(e, y, z), y, z];
      for (let i = 0; i < (fine ? 9 : 4); i++) { const z = 0.0 + ((i + 0.5) * 0.46) / (fine ? 9 : 4); if (fine && z > 0.09 && z < 0.19) continue; const a = on(-0.12, z), b: V = [a[0] + e * 0.004, -0.25 - (i % 2) * 0.05, z + 0.015]; s.coat({ c: LEAF[i % 3], rough: 0.5 }); blade(s, a, b, 0.02, e); if (fine && i % 2) reed(s, [a[0], a[1], z + 0.022], [b[0], -0.24, z + 0.034], e); }
      for (let i = 0; i < (fine ? 7 : 3); i++) { const t = i / (fine ? 6 : 2), a = on(-0.13, -0.36), b = on(0.02 - t * 0.02 + Math.sin(t * 3.14) * 0.06, -0.33 + t * 0.26); s.coat({ c: LEAF[(i + e + 1) % 3], rough: 0.5 }); blade(s, a, [b[0] + e * 0.012, b[1] + 0.02, b[2]], 0.017, e); if (fine && i % 2) reed(s, a, [b[0] + e * 0.02, b[1] + 0.05, b[2] + 0.02], e); }
      s.coat({ c: GOLD, rough: 0.32, metal: 0.9 }).put(...on(-0.12, -0.35), 0, () => s.turn(fine ? [[0.034, 0], [0.03, 0.014], [0, 0.02]] : [[0.034, 0], [0, 0.02]], [0, 0, 0], fine ? 8 : 4), 0, -e * Math.PI / 2);
    }
    // the lark looks forward over the saddle, wings half open
    s.put(0, 0.098, 0.6, 0, () => {
      const n = fine ? 8 : 4;
      s.coat({ c: "#9a7444", rough: 0.55 }).put(0, 0, 0, 0, () => s.turn(fine ? [[0, -0.1], [0.026, -0.085], [0.045, -0.03], [0.042, 0.03], [0.026, 0.07], [0, 0.085]] : [[0, -0.1], [0.045, -0.02], [0, 0.085]], [0, 0, 0], n), -1.25);
      if (fine) s.coat({ c: "#e8d8b2", rough: 0.55 }).put(0, -0.012, -0.012, 0, () => s.turn([[0, -0.07], [0.034, -0.03], [0.036, 0.02], [0, 0.066]], [0, 0, 0], n), -1.25);
      s.coat({ c: "#8a653a", rough: 0.55 }).put(0, 0.045, -0.085, 0, () => s.turn(fine ? [[0, -0.03], [0.026, -0.008], [0.02, 0.02], [0, 0.03]] : [[0, -0.03], [0.026, 0.002], [0, 0.03]], [0, 0, 0], n)); if (fine) blade(s, [0, 0.066, -0.095], [0, 0.098, -0.05], 0.012, 1);
      if (fine) s.coat({ c: GOLD, rough: 0.35, metal: 0.8 }).put(0, 0.044, -0.108, 0, () => s.turn([[0.008, 0], [0, 0.03]], [0, 0, 0], 4), -Math.PI / 2);
      for (const e of [-1, 1]) for (let i = 0; i < (fine ? 4 : 2); i++) { const t = i / (fine ? 3 : 1); s.coat({ c: ["#7a5730", "#a07c4c", "#5f4324"][i % 3], rough: 0.55 }); const a: V = [e * 0.03, 0.03, -0.03 + t * 0.045], b: V = [e * (0.2 - t * 0.075), 0.12 - t * 0.055, 0.045 + t * 0.075], c: V = [(b[0] - a[0]) * 0.45, (b[1] - a[1]) * 0.45, (b[2] - a[2]) * 0.45], w = 0.02, q: V[] = [[a[0], a[1], a[2] - w * 0.6], [a[0], a[1], a[2] + w * 0.6], [a[0] + c[0], a[1] + c[1] + 0.006, a[2] + c[2] + w], b, [a[0] + c[0], a[1] + c[1] + 0.006, a[2] + c[2] - w]]; s.mesh(q, [], [0, 1, 2, 0, 2, 4, 4, 2, 3]); s.mesh(q, [], [2, 1, 0, 4, 2, 0, 3, 2, 4]); }
      for (const x of fine ? [-0.016, 0, 0.016] : [0]) { s.coat({ c: "#5f4324", rough: 0.55 }); const q: V[] = [[x * 0.5 - 0.009, -0.012, 0.06], [x * 0.5 + 0.009, -0.012, 0.06], [x * 2 + 0.012, 0.0, 0.165], [x * 2 - 0.012, 0.0, 0.165]]; s.mesh(q, [], [0, 2, 1, 0, 3, 2]); s.mesh(q, [], [1, 2, 0, 2, 3, 0]); }
    });
  });
};
// one geometry out of the horse and its carving
export const joined = (a: T.BufferGeometry, b: T.BufferGeometry) => {
  const g = new T.BufferGeometry(), n = a.attributes.position.count, m = b.attributes.position.count;
  for (const k of ["position", "normal", "tone", "finish", "sheet"]) { const [u, v] = [a.attributes[k], b.attributes[k]] as T.BufferAttribute[], Kind = u.array.constructor as new (l: number) => T.TypedArray, out = new Kind((n + m) * u.itemSize); out.set(u.array); out.set(v.array, n * u.itemSize); g.setAttribute(k, new T.BufferAttribute(out, u.itemSize, u.normalized)); }
  g.setIndex(new T.BufferAttribute(Uint32Array.from([...a.index!.array, ...Array.from(b.index!.array, (i) => i + n)]), 1));
  return g;
};
