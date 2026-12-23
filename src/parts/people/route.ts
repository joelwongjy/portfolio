import type { P } from "../../core/plan";

const STEP = 0.5;
type Clear = (x: number, z: number) => number;

const search = (a: P, b: P, clear: Clear): P[] | null => {
  const [x0, z0] = [Math.min(a[0], b[0]) - 14, Math.min(a[1], b[1]) - 14];
  const [w, d] = [Math.ceil((Math.abs(a[0] - b[0]) + 28) / STEP), Math.ceil((Math.abs(a[1] - b[1]) + 28) / STEP)];
  const cell = (p: P) => Math.round((p[1] - z0) / STEP) * w + Math.round((p[0] - x0) / STEP);
  const [from, to] = [cell(a), cell(b)];
  const cost = new Float32Array(w * d).fill(Infinity);
  const back = new Int32Array(w * d).fill(-1);
  const done = new Uint8Array(w * d);
  const heap: [number, number][] = [[0, from]];
  cost[from] = 0;
  const swap = (i: number, j: number) => { const t = heap[i]; heap[i] = heap[j]; heap[j] = t; };
  const push = (item: [number, number]) => {
    let i = heap.push(item) - 1;
    while (i > 0 && heap[(i - 1) >> 1][0] > heap[i][0]) { swap(i, (i - 1) >> 1); i = (i - 1) >> 1; }
  };
  const pop = () => {
    const top = heap[0];
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ; ) {
        let k = i;
        for (const j of [2 * i + 1, 2 * i + 2]) if (j < heap.length && heap[j][0] < heap[k][0]) k = j;
        if (k === i) break;
        swap(i, k);
        i = k;
      }
    }
    return top;
  };
  const [tx, tz] = [to % w, Math.floor(to / w)];
  while (heap.length) {
    const k = pop()[1];
    if (done[k]) continue;
    done[k] = 1;
    if (k === to) break;
    const [i, j] = [k % w, Math.floor(k / w)];
    for (let q = 0; q < 9; q++) {
      const [di, dj] = [(q % 3) - 1, Math.floor(q / 3) - 1];
      if (q === 4 || i + di < 0 || j + dj < 0 || i + di >= w || j + dj >= d) continue;
      const n = (j + dj) * w + i + di;
      if (done[n]) continue;
      const c = clear(x0 + (i + di) * STEP, z0 + (j + dj) * STEP);
      if (c < 0.4 && n !== to) continue;
      const g = cost[k] + Math.hypot(di, dj) * (1 + 5 * Math.max(0, 1.7 - c) ** 2);
      if (g >= cost[n]) continue;
      cost[n] = g;
      back[n] = k;
      push([g + Math.hypot(i + di - tx, j + dj - tz), n]);
    }
  }
  if (!done[to]) return null;
  const out: P[] = [b];
  for (let k = back[to]; k >= 0 && k !== from; k = back[k]) out.push([x0 + (k % w) * STEP, z0 + Math.floor(k / w) * STEP]);
  out.push(a);
  return out.reverse();
};

export const route = (a: P, b: P, wide: number, clear: Clear): number[][] | null => {
  const line = search(a, b, clear);
  if (!line) return null;
  const last = line.length - 1;
  const side = (i: number) => {
    const [p, q] = [line[Math.max(0, i - 2)], line[Math.min(last, i + 2)]];
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
    return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l] as const;
  };
  const relax = (times: number) => {
    for (let n = 0; n < times; n++) for (let i = 1; i < last; i++) {
      const [x, z] = [(line[i - 1][0] + line[i + 1][0]) / 4 + line[i][0] / 2, (line[i - 1][1] + line[i + 1][1]) / 4 + line[i][1] / 2];
      if (clear(x, z) > Math.min(0.8, clear(line[i][0], line[i][1]) - 0.02)) line[i] = [x, z];
    }
  };
  const reach = (i: number, s: number) => {
    const [nx, nz] = side(i);
    let t = 0;
    while (t < wide + 0.5 && clear(line[i][0] + nx * s * (t + 0.25), line[i][1] + nz * s * (t + 0.25)) > 0.2) t += 0.25;
    return t;
  };
  relax(30);
  for (let n = 0; n < 2; n++) {
    const shift = line.map((_, i) => (reach(i, 1) - reach(i, -1)) * 0.4);
    for (let i = 1; i < last; i++) {
      const [nx, nz] = side(i);
      line[i] = [line[i][0] + nx * shift[i], line[i][1] + nz * shift[i]];
    }
    relax(12);
  }
  const half = line.map((_, i) => Math.min(wide, reach(i, 1), reach(i, -1)));
  return line.map(([x, z], i) => [x, z, Math.max(0.6, Math.min(...half.slice(Math.max(0, i - 2), i + 3)))]);
};
