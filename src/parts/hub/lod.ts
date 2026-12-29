import * as T from "three";

export type Item = { x: number; z: number; r: number; levels: [number, number][] };
export type Picker = { pick(x: number, z: number): void };

export const spread = (p: ArrayLike<number>, i: ArrayLike<number>, from: number, to: number) => {
  let [a, b, c, d] = [1e9, 1e9, -1e9, -1e9];
  for (let k = from; k < to; k++) { const x = p[i[k] * 3], z = p[i[k] * 3 + 2]; a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); }
  return { x: (a + c) / 2, z: (b + d) / 2, r: Math.hypot(c - a, d - b) / 2 };
};

export const picker = (g: T.BufferGeometry, all: ArrayLike<number>, items: Item[], reach: number[]): Picker => {
  const most = items.reduce((n, q) => n + Math.max(...q.levels.map(([, c]) => c)), 0), index = new T.BufferAttribute(new Uint32Array(most), 1), now = items.map(() => -1);
  index.setUsage(T.DynamicDrawUsage);
  if (!g.boundingSphere) g.computeBoundingSphere();
  g.setIndex(index);
  return {
    pick(x, z) {
      let changed = false;
      items.forEach((q, j) => {
        const d = Math.max(0, Math.hypot(q.x - x, q.z - z) - q.r), was = now[j], k = reach.findIndex((v, i) => d < v + (was >= 0 && was <= i ? 1.5 : 0)), next = Math.min(k < 0 ? reach.length : k, q.levels.length - 1);
        if (next !== was) { now[j] = next; changed = true; }
      });
      if (!changed) return;
      let n = 0;
      items.forEach((q, j) => { const [from, count] = q.levels[now[j]]; for (let k = 0; k < count; k++) index.array[n++] = all[from + k]; });
      index.clearUpdateRanges();
      index.addUpdateRange(0, n);
      index.needsUpdate = true;
      g.setDrawRange(0, n);
    },
  };
};

export const cells = (g: T.BufferGeometry, size: number, fixed: Item[] = []) => {
  const p = g.attributes.position.array, n = g.attributes.position.count, groups = new Map<string, number[]>(), taken = new Uint8Array(n);
  for (const q of fixed) for (const [from, count] of q.levels) taken.fill(1, from, from + count);
  for (let i = 0; i < n; i += 3) if (!taken[i]) { const key = `${Math.floor(p[i * 3] / size)},${Math.floor(p[i * 3 + 2] / size)}`, l = groups.get(key); if (l) l.push(i, i + 1, i + 2); else groups.set(key, [i, i + 1, i + 2]); }
  const all: number[] = [], items: Item[] = [];
  for (const l of groups.values()) { items.push({ ...spread(p, l, 0, l.length), levels: [[all.length, l.length], [0, 0]] }); for (const v of l) all.push(v); }
  return { all, items };
};
