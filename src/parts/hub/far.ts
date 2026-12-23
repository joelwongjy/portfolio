import * as T from "three";

import { HUB_LAMPS } from "../../core/castle-plan";
import type { P } from "../../core/plan";
import { level } from "./ground";
import { beds, EDGE, inner, outer, outline } from "./plan";
import { CENTRE } from "./statue";

export const buildFar = () => {
  const p: number[] = [], c: number[] = [], n: number[] = [], tint = new T.Color();
  const tri = (a: number[], b: number[], d: number[]) => {
    const e = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).cross(new T.Vector3(d[0] - a[0], d[1] - a[1], d[2] - a[2])).normalize();
    for (const q of [a, b, d]) { p.push(...q); c.push(tint.r, tint.g, tint.b); n.push(e.x, e.y, e.z); }
  };
  const quad = (a: number[], b: number[], d: number[], e: number[]) => { tri(a, b, d); tri(a, d, e); };
  const plate = (poly: P[], y: (x: number, z: number) => number, colour: string) => { tint.set(colour); for (const f of T.ShapeUtils.triangulateShape(poly.map((q) => new T.Vector2(...q)), [])) { const [a, b, d] = f.map((i) => [poly[i][0], y(...poly[i]), poly[i][1]]), up = (b[0] - a[0]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[0] - a[0]) < 0; if (up) tri(a, b, d); else tri(a, d, b); } };
  const few = (l: P[]) => l.filter((_, i) => i % 3 === 0);
  tint.set("#827c74");
  for (let x = EDGE.west; x < EDGE.east; x += 19) for (let z = -98; z > -222; z -= 12.4) quad([x, level(x, z), z], [x + 19, level(x + 19, z), z], [x + 19, level(x + 19, z - 12.4), z - 12.4], [x, level(x, z - 12.4), z - 12.4]);
  plate(few(outline([...outer, outer[0]])), () => 0.14, "#6d6a68");
  plate(few(outline(inner)), () => 0.16, "#7b4a40");
  for (const b of beds) if (b.kind === "quarter" || b.kind === "middle") plate(outline(b.line).filter((_, i) => i % 2 === 0), () => 0.24, "#33401f");
  const post = (x: number, z: number, r: number, low: number, high: number, colour: string) => { tint.set(colour); for (let j = 0; j < 4; j++) { const [a, b] = [j, j + 1].map((q) => [Math.cos((q * Math.PI) / 2) * r, Math.sin((q * Math.PI) / 2) * r]); quad([x + b[0], low, z + b[1]], [x + a[0], low, z + a[1]], [x + a[0], high, z + a[1]], [x + b[0], high, z + b[1]]); } };
  const lump = (x: number, y: number, z: number, r: number, colour: string) => { tint.set(colour); const g = new T.IcosahedronGeometry(r, 0), q = g.attributes.position, at = (i: number) => [q.getX(i) + x, q.getY(i) + y, q.getZ(i) + z]; for (let i = 0; i < q.count; i += 3) tri(at(i), at(i + 1), at(i + 2)); g.dispose(); };
  for (const [x, z] of HUB_LAMPS) if (z < -132 && z > -206 && Math.abs(x) < 34) { post(x, z, 0.1, 0.1, 3.5, "#1c241a"); lump(x, 3.72, z, 0.22, "#cfc8b8"); if (Math.abs(x) < 20) lump(x, 2.2, z, 0.38, "#6f3a45"); }
  const [x, z] = CENTRE;
  post(x, z, 1.35, 0.1, 1.5, "#a3967f"); post(x - 0.32, z, 0.26, 1.5, 3.1, "#3c3222"); lump(x - 0.28, 3.28, z, 0.15, "#3c3222"); post(x + 0.14, z + 0.1, 0.16, 1.5, 2.8, "#3c3222"); post(x + 0.6, z, 0.06, 1.5, 3.2, "#3c3222"); lump(x + 0.6, 3.35, z, 0.18, "#5d4a28");
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3));
  return g;
};
