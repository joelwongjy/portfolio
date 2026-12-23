import * as T from "three";

import { COLUMNS } from "./plan";

type Box = [number, number, number, number, number, number];
const HOLES: Box[] = [
  [-9.7, -5.4, -0.2, 4.6, 0.07, 3.23],
  [-6.4, 5.2, 4.2, 4.96, 0.07, 3.23],
  [-4.5, 4.78, 4.2, 5.06, 0.07, 3.23],
  [2.4, 5.4, 4.98, 7.42, 0.1, 3.2],
];
const RAILS = [6.2, 7.8, 4.9, 6.1];

export const carve = (g: T.BufferGeometry) => {
  const pos = g.attributes.position as T.BufferAttribute, names = Object.keys(g.attributes), index = g.index!.array, extra: number[][] = [], keep: number[] = [], sizes = names.map((n) => g.attributes[n].itemSize), count = pos.count;
  const read = (i: number) => (i < count ? names.flatMap((n, k) => Array.from({ length: sizes[k] }, (_, c) => (g.attributes[n] as T.BufferAttribute).array[i * sizes[k] + c])) : extra[i - count]);
  const at = names.slice(0, names.indexOf("position")).reduce((s, _, k) => s + sizes[k], 0);
  const cut = (poly: number[], axis: number, value: number, side: number) => {
    const out: number[] = [], back: number[] = [], split = (i: number, j: number) => { const [a, b] = [read(i), read(j)], t = (value - a[at + axis]) / (b[at + axis] - a[at + axis]); extra.push(a.map((v, k) => v + (b[k] - v) * t)); return count + extra.length - 1; };
    poly.forEach((i, k) => {
      const j = poly[(k + 1) % poly.length], a = (read(i)[at + axis] - value) * side, b = (read(j)[at + axis] - value) * side;
      if (a >= 0) out.push(i); if (a <= 0) back.push(i);
      if (a * b < 0) { const m = split(i, j); out.push(m); back.push(m); }
    });
    return [out, back];
  };
  const fan = (poly: number[], to: number[][]) => { for (let i = 2; i < poly.length; i++) to.push([poly[0], poly[i - 1], poly[i]]); };
  const spot = (i: number) => [pos.getX(i), pos.getY(i), pos.getZ(i)];
  let list: number[][] = [];
  for (let i = 0; i < index.length; i += 3) {
    const tri = [index[i], index[i + 1], index[i + 2]], p = tri.map(spot);
    const rail = p.some(([, y]) => y > 5.03) && p.every(([x, y, z]) => { const r = Math.hypot(x, z); return r > RAILS[0] && r < RAILS[1] && y > RAILS[2] && y < RAILS[3]; }) && !p.every(([x, , z]) => COLUMNS.some((c) => Math.hypot(c[0] - x, c[1] - z) < 0.24));
    if (!rail) list.push(tri);
  }
  for (const box of HOLES) {
    const next: number[][] = [];
    for (const tri of list) {
      const p = tri.map((i) => read(i).slice(at, at + 3));
      if ([0, 1, 2].some((a) => p.every((q) => q[a] <= box[a * 2]) || p.every((q) => q[a] >= box[a * 2 + 1]))) { next.push(tri); continue; }
      let inner = tri;
      for (let f = 0; f < 6 && inner.length > 2; f++) { const [rest, out] = cut(inner, f >> 1, box[f], f % 2 ? -1 : 1); if (out.length > 2) fan(out, next); inner = rest; }
    }
    list = next;
  }
  for (const t of list) keep.push(...t);
  const made = new T.BufferGeometry();
  let from = 0;
  names.forEach((n, k) => {
    const old = g.attributes[n] as T.BufferAttribute, Kind = old.array.constructor as unknown as new (n: number) => Float32Array, data = new Kind((count + extra.length) * sizes[k]);
    data.set(old.array);
    extra.forEach((e, i) => { for (let c = 0; c < sizes[k]; c++) data[(count + i) * sizes[k] + c] = e[from + c]; });
    made.setAttribute(n, new T.BufferAttribute(data, sizes[k], old.normalized));
    from += sizes[k];
  });
  made.setIndex(new T.BufferAttribute(new Uint32Array(keep), 1));
  return made;
};
