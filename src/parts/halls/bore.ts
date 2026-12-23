import { rgb, type Kit, type V2, type V3 } from "../shops/kit";
import { LOOP } from "../track/loop";

export type Ring = { l: V2; r: V2; open?: boolean };
const DARK = rgb("#15161a"), LOW = 4.05, HIGH = 7.43, HALF = 1.76;

const across = (s: number): Ring => {
  const p = LOOP.flat(s), a = LOOP.flat(s - 0.4), b = LOOP.flat(s + 0.4), n = Math.hypot(b[0] - a[0], b[1] - a[1]), x = ((b[1] - a[1]) / n) * HALF, z = ((b[0] - a[0]) / n) * HALF;
  return { l: [p[0] + x, p[1] - z], r: [p[0] - x, p[1] + z] };
};
export const lip = (a: V2, b: V2, s: number): Ring => {
  const n = Math.hypot(b[0] - a[0], b[1] - a[1]), x = ((b[1] - a[1]) / n) * 0.42, z = ((b[0] - a[0]) / n) * 0.42, p: V2 = [a[0] + x, a[1] - z], q: V2 = [b[0] + x, b[1] - z], { l } = across(s), far = (c: V2) => Math.hypot(c[0] - l[0], c[1] - l[1]);
  return far(p) < far(q) ? { l: p, r: q } : { l: q, r: p };
};

export const bore = (k: Kit, before: Ring[], from: number, to: number, after: Ring[], fine: boolean) => {
  const n = Math.round((to - from) / (fine ? 1.2 : 4)), rings = [...before, ...Array.from({ length: n + 1 }, (_, i) => across(from + ((to - from) * i) / n)), ...after];
  for (let i = 1; i < rings.length; i++) {
    const a = rings[i - 1], b = rings[i], up = ([x, z]: V2, y: number): V3 => [x, y, z];
    k.quad("paint", up(a.l, LOW), up(b.l, LOW), up(b.l, HIGH), up(a.l, HIGH), DARK);
    if (!a.open) k.quad("paint", up(b.r, LOW), up(a.r, LOW), up(a.r, HIGH), up(b.r, HIGH), DARK);
    for (const [y, turn] of [[LOW, 1], [HIGH, 0]]) for (const t of [[a.l, a.r, b.r], [a.l, b.r, b.l]]) { const s = k.soup("paint"), ids = t.map(([x, z]) => k.put(s, [x, y, z], [0, turn ? 1 : -1, 0], x, z, DARK)); if (turn) s.tri(ids[0], ids[1], ids[2]); else s.tri(ids[0], ids[2], ids[1]); }
  }
};
