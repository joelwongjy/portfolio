import type { Mesh } from "./rig";

// Backpack straps and bag slings, laid taut over each person's own clothes by tools/straps.mts. Four corners to a ring; nine bytes a corner, nine a ring.
export const PATHS = [[22, 22], [36]], RING = 45;
type V = number[];
const unit = (a: V) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return a.map((v) => v / l); };
export const bands = (file: ArrayBuffer, from: number, runs: number[], closed: boolean): Mesh => {
  const rings = runs.reduce((a, b) => a + b, 0), words = new Uint32Array(rings * 28), nap = new Uint32Array(rings * 4), raw = new Uint8Array(file, from, rings * RING), look = new DataView(file, from), b = new Uint8Array(words.buffer), s = new Int16Array(words.buffer), n = new Int8Array(words.buffer), uv = new Uint16Array(words.buffer), out = new Int8Array(nap.buffer), index: number[] = [];
  let base = 0;
  for (const run of runs) {
    const at = (i: number) => base + (closed ? (i + run) % run : Math.min(run - 1, Math.max(0, i))), far = 2.2 / 32767, corner = (r: number, k: number): V => [0, 1, 2].map((a) => look.getInt16(r * RING + k * 9 + a * 2, true) * far);
    const calm = <A,>(l: A[], mix: (a: A, b: A, c: A) => A, turns: number) => { for (let t = 0; t < turns; t++) l = l.map((v, i) => mix(l[at(i - 1) - base], v, l[at(i + 1) - base])); return l; }, soft = (a: V, m: V, c: V) => m.map((v, k) => a[k] * 0.25 + v * 0.5 + c[k] * 0.25);
    const order = Array.from({ length: run }, (_, i) => base + i), up = calm(order.map((r) => unit([0, 1, 2].map((a) => look.getInt8(r * RING + 9 + 6 + a) + look.getInt8(r * RING + 18 + 6 + a)))), (a, m, c) => unit(soft(a, m, c)), 4);
    // the webbing keeps one width and one way of lying; how far a stout body pushes it out changes slowly, and never less than the body does
    const wide = calm(order.map((r) => Math.hypot(...corner(r, 3).map((v, a) => v - corner(r, 0)[a]))), (a, m, c) => (a + m * 2 + c) / 4, 6), own = order.map((r) => corner(r, 3).map((v, a) => (v + corner(r, 0)[a]) / 2)), eased = calm(own, soft, 3);
    // evened out, but only ever away from the body
    const lift = calm(calm(own.map((p, i) => Math.max(0, p.reduce((t, v, a) => t + (v - eased[i][a]) * up[i][a], 0))), Math.max, 1), (a, m, c) => (a + m * 2 + c) / 4, 2), mid = eased.map((p, i) => p.map((v, a) => v + up[i][a] * (lift[i] + 0.004)));
    const heft = calm(calm(order.map((r) => raw[r * RING + 44]), Math.max, 2), (a, m, c) => (a + m * 2 + c) / 4, 4);
    let long = 0;
    for (let i = 0; i < run; i++) {
      const r = base + i, [p, q] = [mid[at(i - 1) - base], mid[at(i + 1) - base]], go = unit(q.map((v, a) => v - p[a])), n0 = up[i], flat = n0[0] * go[0] + n0[1] * go[1] + n0[2] * go[2], face = unit(n0.map((v, a) => v - go[a] * flat)), side = [go[1] * face[2] - go[2] * face[1], go[2] * face[0] - go[0] * face[2], go[0] * face[1] - go[1] * face[0]];
      if (i) long += Math.hypot(...mid[i].map((v, a) => v - mid[i - 1][a]));
      ([[-1, 0], [-0.9, 1], [0.9, 1], [1, 0]] as const).forEach(([x, y], k) => {
        const v = r * 4 + k;
        for (let a = 0; a < 3; a++) { s[v * 14 + a] = Math.round((mid[i][a] + side[a] * x * wide[i] * 0.5 + face[a] * (y * 0.0045 + 0.0005)) / far); n[v * 28 + 8 + a] = Math.round(unit(face.map((f, c) => f + side[c] * x * (y ? 0.12 : 0.9)))[a] * 127); out[v * 4 + a] = Math.round(face[a] * 127); }
        n[v * 28 + 11] = 4;
        uv[v * 14 + 6] = Math.round((x * 0.5 + 0.5) * 65535); uv[v * 14 + 7] = Math.round(Math.min(1, long / 4) * 65535);
        b.set(raw.subarray(r * RING + 36, r * RING + 44), v * 28 + 16);
        b[v * 28 + 24] = Math.max(1, heft[i]);
        b[v * 28 + 26] = k % 3 ? 0 : 45;
        b[v * 28 + 27] = 100;
      });
    }
    for (let r = 0; r < run - (closed ? 0 : 1); r++) for (let k = 0; k < 4; k++) {
      const a = (base + r) * 4 + k, c = (base + r) * 4 + ((k + 1) % 4), d = (base + ((r + 1) % run)) * 4 + k, e = (base + ((r + 1) % run)) * 4 + ((k + 1) % 4);
      index.push(a, d, c, c, d, e);
    }
    base += run;
  }
  return { verts: rings * 4, words, index: new Uint32Array(index), nap };
};
