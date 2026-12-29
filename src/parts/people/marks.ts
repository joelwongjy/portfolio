import type { Herd } from "./herd";
import { MARKS } from "./herd";

/** Street dust on the skin and clothes of whoever has been on the ground. */
export const marks = (herd: Herd) => {
  const spots = herd.marks!, put = spots.image.data as Float32Array, counts = new Map<number, number>(); let stale = false, since = 0;
  const mark = (item: number, k: number, x: number, y: number, z: number) => { let n = counts.get(item) ?? 0; if (n >= MARKS) { n = 2 + (n % (MARKS - 2)); } counts.set(item, (counts.get(item) ?? 0) + 1); const o = (item * MARKS + n) * 4; put.set([x, y, z, Math.min(0.98, Math.max(0.02, k))], o); stale = true; return o + 3; };
  const clean = (item: number) => { if (!counts.delete(item)) return; put.fill(0, item * MARKS * 4, (item + 1) * MARKS * 4); stale = true; };
  const copyTo = (from: number, to: number) => { put.copyWithin(to * MARKS * 4, from * MARKS * 4, (from + 1) * MARKS * 4); counts.set(to, 1); };
  const flush = (dt: number) => { since += dt; if (!stale || since < 0.12) return; stale = false; since = 0; spots.needsUpdate = true; };
  spots.needsUpdate = true;
  return { update: flush, mark, clean, copyTo };
};
