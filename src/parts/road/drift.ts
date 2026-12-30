import { add, type Sheet } from "./mesh";
import { at, type Station } from "./shape";

// Fallen leaves swept against a kerb: a scanned drift, thickest at the stone and thinning into the road. At its ends it slides toward the bare edge of the scan, so it peters out leaf by leaf instead of fading.
const DEEP = 0.92, LONG = 2.9;
export const drift = (out: Sheet, line: Station[], from: number, length: number, height: (x: number, z: number) => number, full = 1) => {
  // a straight kerb has stations many metres apart, so walk it in even steps
  const row: Station[] = [], n = Math.ceil(length / 0.4);
  for (let i = 0, k = 1; i <= n; i++) {
    const s = from + (length * i) / n; if (s < line[0].s || s > line[line.length - 1].s) continue;
    while (k < line.length - 1 && line[k].s < s) k++;
    const p = line[k - 1], q = line[k], f = (s - p.s) / (q.s - p.s || 1), nx = p.nx + (q.nx - p.nx) * f, nz = p.nz + (q.nz - p.nz) * f, m = Math.hypot(nx, nz) || 1;
    row.push({ x: p.x + (q.x - p.x) * f, z: p.z + (q.z - p.z) * f, nx: nx / m, nz: nz / m, s });
  }
  let was: { x: number; z: number; y: number; u: number; v: number; dir: [number, number] }[] | undefined;
  for (const q of row) {
    const t = (q.s - from) / length, thick = Math.sin(Math.PI * Math.min(1, Math.max(0, t))) ** 0.6 * full, now = [0, 0.33, 0.66, 1].map((k) => {
      const [x, z] = at(q, -0.012 - k * DEEP * 0.75);
      return { x, z, y: height(x, z) + 0.004, u: Math.min(0.86, 0.5 * (1 - thick) + k * 0.72), v: q.s / LONG, dir: [q.nx, q.nz] as [number, number] };
    });
    if (was) for (let i = 0; i < 3; i++) {
      const [a, b, c, d] = [was[i], was[i + 1], now[i], now[i + 1]], up = (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x) < 0;
      for (const p of up ? [a, b, c, b, d, c] : [a, c, b, b, c, d]) add(out, p.x, p.z, { y: p.y, u: p.u, v: p.v, dir: p.dir, tint: [1, 1, 1, 1] });
    }
    was = now;
  }
};
export const DRIFT = /* glsl */ `
vec4 d = texture2D(uMap, vMetres);
col = mix(vec3(dot(d.rgb, vec3(.33))), d.rgb, .72) * .85; diffuseColor.a *= d.a; gRough = .92;`;
