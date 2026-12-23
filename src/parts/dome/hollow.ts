import * as T from "three";
import { opening } from "../sleds/path";
import type { P } from "../../core/plan";

export const hollow = async (rest: () => Promise<void> | undefined, g: T.BufferGeometry, low = -9) => {
  const names = Object.keys(g.attributes), p = g.attributes.position.array, out = names.map(() => [] as number[]), sizes = names.map((n) => g.attributes[n].itemSize), q = [0, 0, 0];
  const inside = (i: number, a: number[]) => { q[0] = q[1] = q[2] = 0; a.forEach((w, k) => { for (let c = 0; c < 3; c++) q[c] += p[(i + k) * 3 + c] * w; }); return opening(q[0], q[1], q[2]); };
  const put = (i: number, a: number[]) => names.forEach((n, k) => { const v = g.attributes[n].array; for (let c = 0; c < sizes[k]; c++) out[k].push(v[i * sizes[k] + c] * a[0] + v[(i + 1) * sizes[k] + c] * a[1] + v[(i + 2) * sizes[k] + c] * a[2]); });
  const CORNERS = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
  const known = new Map<number, boolean>();
  const corner = (i: number) => {
    const [x, y, z] = [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]];
    if (y > 24) return false;
    const key = Math.round((x + 100) * 100) + Math.round((y + 10) * 100) * 1e5 + Math.round((z + 500) * 100) * 1e9;
    let v = known.get(key);
    if (v === undefined) known.set(key, (v = opening(x, y, z)));
    return v;
  };
  const mid = (a: number[], b: number[]) => a.map((v, c) => (v + b[c]) / 2);
  const cutUp = (i: number, t: number[][], cut: boolean[], deep: number) => {
    const n = cut.filter(Boolean).length;
    if (n === 3) return;
    if (n === 0) {
      const [a, b, c] = t, [ab, bc, ca] = [mid(a, b), mid(b, c), mid(c, a)], within = [ab, bc, ca].map((q) => inside(i, q));
      if (!within.some(Boolean) && !inside(i, a.map((v, k) => (v + b[k] + c[k]) / 3))) { for (const q of t) put(i, q); return; }
      if (deep) { cutUp(i, [a, ab, ca], [false, within[0], within[2]], deep - 1); cutUp(i, [ab, b, bc], [within[0], false, within[1]], deep - 1); cutUp(i, [ca, bc, c], [within[2], within[1], false], deep - 1); cutUp(i, [ab, bc, ca], within, deep - 1); }
      return;
    }
    const ring: number[][] = [];
    for (let k = 0; k < 3; k++) {
      const m = (k + 1) % 3;
      if (!cut[k]) ring.push(t[k]);
      if (cut[k] === cut[m]) continue;
      const span: P = cut[k] ? [1, 0] : [0, 1], at = (u: number) => t[k].map((v, c) => v + (t[m][c] - v) * u);
      for (let r = 0; r < 6; r++) { const u = (span[0] + span[1]) / 2; span[inside(i, at(u)) ? 1 : 0] = u; }
      ring.push(at(span[0]));
    }
    for (let k = 2; k < ring.length; k++) for (const c of [ring[0], ring[k - 1], ring[k]]) put(i, c);
  };
  for (let i = 0; i < g.attributes.position.count; i += 3) {
    if (i % 6000 === 0) await rest();
    const ys = [p[i * 3 + 1], p[i * 3 + 4], p[i * 3 + 7]];
    if (Math.min(...ys) > 24 || Math.max(...ys) < low) for (const c of CORNERS) put(i, c);
    else cutUp(i, CORNERS, [corner(i), corner(i + 1), corner(i + 2)], 2);
  }
  await rest();
  const made = new T.BufferGeometry();
  names.forEach((n, k) => made.setAttribute(n, new T.Float32BufferAttribute(out[k], sizes[k])));
  made.computeBoundingSphere();
  return made;
};
