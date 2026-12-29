import * as T from "three";

import { ground, inward, near, REGION } from "./plan";

const STEP = 0.85;
export const land = () => {
  const xs = REGION.map((p) => p[0]), zs = REGION.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), w = Math.ceil((Math.max(...xs) - x0) / STEP) + 1, h = Math.ceil((Math.max(...zs) - z0) / STEP) + 1;
  const p: number[] = [], c: number[] = [], t: number[] = [], keep: boolean[] = [], idx: number[] = [], mud = new T.Color("#2e2a1a"), soil = new T.Color("#38331e"), green = new T.Color("#34421c"), dye = new T.Color();
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = x0 + i * STEP, z = z0 + j * STEP, edge = inward(x, z), { q } = near(x, z), y = ground(x, z, q, edge);
    p.push(x, y, z); t.push(x / 1.5, z / 1.5); keep.push(edge > -0.9);
    dye.copy(mud).lerp(soil, T.MathUtils.smoothstep(q, 0, 1)).lerp(green, T.MathUtils.smoothstep(q, 0.5, 2) * (0.5 + 0.5 * Math.sin(x * 0.7) * Math.cos(z * 0.9)));
    const wet = q < 0.35 ? 0.5 : 1;
    c.push(dye.r * wet * 4.5, dye.g * wet * 4.5, dye.b * wet * 4.5);
  }
  for (let j = 0; j < h - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i, b = a + 1, d = a + w, e = d + 1; if (keep[a] && keep[b] && keep[d] && keep[e]) idx.push(a, d, b, b, d, e); }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(t, 2)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
