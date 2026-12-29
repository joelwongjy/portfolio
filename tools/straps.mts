// Backpack straps and bag slings pulled taut over each person's clothes → public/people/straps.bin (read by src/parts/people/band.ts)
// A strap under tension is the convex hull of the body in the plane it hangs in; it is then stood off onto whatever is worn.
import fs from "fs";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { unpack, tailored, B } from "../src/parts/people/rig.ts";
import { PATHS, RING } from "../src/parts/people/band.ts";
await MeshoptDecoder.ready;
type V = number[];
const buf = (f: string) => { const r = fs.readFileSync(f); return r.buffer.slice(r.byteOffset, r.byteOffset + r.length) as ArrayBuffer; };
const sub = (a: V, b: V) => a.map((v, i) => v - b[i]), add = (a: V, b: V, k = 1) => a.map((v, i) => v + b[i] * k), dot = (a: V, b: V) => a.reduce((s, v, i) => s + v * b[i], 0), cross = (a: V, b: V) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a: V) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const kit = unpack(buf("public/people/people.bin")), out: Buffer[] = [];
type Shell = { P: V[]; T: V[]; puff: boolean };
const read = (words: Uint32Array, verts: number, per: number, index: Uint32Array, count: number, puff: boolean, tall: number): Shell => {
  const s = new Int16Array(words.buffer), b = new Uint8Array(words.buffer), P = Array.from({ length: verts }, (_, i) => [0, 1, 2].map((k) => (s[i * per * 2 + k] / 32767) * 2.2)), T: V[] = [];
  const skip = (i: number) => b[i * per * 4 + 26] > 20 || [1, 2, 3].includes(b[i * per * 4 + 11] & 127) || P[i][1] > tall;
  for (let t = 0; t < count; t += 3) { const v = [index[t], index[t + 1], index[t + 2]]; if (!v.some(skip)) T.push(v); }
  return { P, T, puff };
};
const slice = (sh: Shell, o: V, n: V) => { const pts: V[] = []; for (const t of sh.T) for (let k = 0; k < 3; k++) { const a = sh.P[t[k]], b = sh.P[t[(k + 1) % 3]], da = dot(sub(a, o), n), db = dot(sub(b, o), n); if (da * db < 0) pts.push(add(a, sub(b, a), da / (da - db))); } return pts; };
const hull = (pts: V[], u: V, v: V) => {
  const q = pts.map((p) => ({ p, x: dot(p, u), y: dot(p, v) })).sort((a, b) => a.x - b.x || a.y - b.y), half = (l: typeof q) => { const h: typeof q = []; for (const p of l) { while (h.length > 1 && (h.at(-1)!.x - h.at(-2)!.x) * (p.y - h.at(-2)!.y) - (h.at(-1)!.y - h.at(-2)!.y) * (p.x - h.at(-2)!.x) <= 0) h.pop(); h.push(p); } return h.slice(0, -1); };
  return [...half(q), ...half(q.slice().reverse())].map((h) => h.p);
};
const spread = (path: V[], n: number, closed: boolean) => { const p = closed ? [...path, path[0]] : path, L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(...sub(p[i], p[i - 1]))); return Array.from({ length: n }, (_, i) => { const at = (L.at(-1)! * i) / (closed ? n : n - 1); let k = 1; while (k < L.length - 1 && L[k] < at) k++; return add(p[k - 1], sub(p[k], p[k - 1]), (at - L[k - 1]) / Math.max(1e-6, L[k] - L[k - 1])); }); };
// the run of a hull between the points nearest a and b, going the way that passes nearest c
const run = (h: V[], a: V, b: V, c: V) => { const f = spread(h, 240, true), near = (p: V) => f.reduce((m, q, i) => (Math.hypot(...sub(q, p)) < Math.hypot(...sub(f[m], p)) ? i : m), 0), [i, j] = [near(a), near(b)], one: V[] = [], two: V[] = []; for (let k = i; ; k = (k + 1) % 240) { one.push(f[k]); if (k === j) break; } for (let k = i; ; k = (k + 239) % 240) { two.push(f[k]); if (k === j) break; } const far = (l: V[]) => Math.min(...l.map((p) => Math.hypot(...sub(p, c)))); return far(one) < far(two) ? one : two; };
for (const c of kit.cast) {
  const J = (b: number) => c.joint.slice(b * 3, b * 3 + 3), arm = J(B.armL), hip = J(B.pelvis), k = arm[1] / 1.4, small = c.child ? 0.72 : 1, crown = c.eye[1] + 0.04, m = kit.mesh(c.lods[0]), file = `public/people/cloth/${c.name}.bin`, top = arm[1] + 0.13 * k;
  const body = read(m.words, m.verts, 7, m.index, m.index.length, true, top), shells = [body], bytes = new Uint8Array(m.words.buffer);
  if (fs.existsSync(file)) { const t = tailored(buf(file)); shells.push(read(t.rows, t.verts, 8, t.index, t.base * 3, false, top)); }
  const stand = (o: V, d: V) => {
    let far = 0;
    for (const sh of shells) for (const [ia, iq, ir] of sh.T) {
      const a = sh.P[ia]; if (Math.abs(a[0] - o[0]) > 0.15 || Math.abs(a[1] - o[1]) > 0.15 || Math.abs(a[2] - o[2]) > 0.15) continue;
      const e1 = sub(sh.P[iq], a), e2 = sub(sh.P[ir], a), h = cross(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-10) continue;
      const w = sub(o, a), u = dot(w, h) / det; if (u < 0 || u > 1) continue;
      const z = cross(w, e1), v = dot(d, z) / det; if (v < 0 || u + v > 1) continue;
      const at = dot(e2, z) / det + (sh.puff ? 0.004 + 0.014 * Math.min(1, Math.max(0, (0.74 - o[1] / crown) / 0.18)) : 0); if (at < 0.05 && at > far) far = at;
    }
    return far;
  };
  const lay = (path: V[], n: number, closed: boolean, wide: (t: number) => number, middle: V) => {
    let p = spread(path, n, closed);
    const at = (l: V[], i: number) => (closed ? l[(i + n) % n] : l[Math.min(n - 1, Math.max(0, i))]);
    for (let s = 0; s < 3; s++) p = p.map((q, i) => (closed || (i && i < n - 1) ? add(add(q.map((v) => v * 0.5), at(p, i - 1), 0.25), at(p, i + 1), 0.25) : q));
    const frame = (l: V[]) => l.map((q, i) => { const go = unit(sub(at(l, i + 1), at(l, i - 1))), r = sub(q, [middle[0], q[1] - Math.max(0, q[1] - middle[1]) * 1.3, middle[2]]), out_ = unit(sub(r, go.map((v) => v * dot(r, go)))); return { go, out_ }; });
    // the band lies flat on the body: its face follows the skin's own slope across it
    const f0 = frame(p), face = p.map((q, i) => { let best = 9, n0: V = f0[i].out_; for (const t of body.T) { const [a, b, d] = t.map((v) => body.P[v]), mid = a.map((v, x) => (v + b[x] + d[x]) / 3), far = Math.hypot(...sub(mid, q)); if (far < best) { const nn = unit(cross(sub(b, a), sub(d, a))); if (dot(nn, f0[i].out_) > 0.3) { best = far; n0 = nn; } } } return n0; });
    let soft = face; for (let s = 0; s < 4; s++) soft = soft.map((q, i) => unit(add(add(q, at(soft, i - 1), 0.7), at(soft, i + 1), 0.7)));
    let need = p.map((q, i) => { const w = wide((closed ? i : i) / (n - 1)) / 2, side = unit(cross(f0[i].go, soft[i])); return Math.max(...[-1, 0, 1].map((x) => stand(add(q, side, x * w * 0.8), soft[i]))); });
    const top_ = need.map((v, i) => Math.max(v, 0.8 * (closed ? need[(i + 1) % n] : need[Math.min(n - 1, i + 1)]), 0.8 * (closed ? need[(i + n - 1) % n] : need[Math.max(0, i - 1)])));
    need = top_.map((v, i) => 0.5 * v + 0.25 * (closed ? top_[(i + 1) % n] : top_[Math.min(n - 1, i + 1)]) + 0.25 * (closed ? top_[(i + n - 1) % n] : top_[Math.max(0, i - 1)]));
    if (process.argv[2]) console.log(c.name, need.map((v) => (v * 1000).toFixed(0)).join(" "));
    p = p.map((q, i) => add(q, soft[i], need[i]));
    const f = frame(p);
    p.forEach((q, i) => {
      const w = wide(i / (n - 1)) / 2, up = unit(sub(soft[i], f[i].go.map((v) => v * dot(soft[i], f[i].go)))), side = unit(cross(f[i].go, up)), ring = Buffer.alloc(RING);
      [[-1, 0], [-0.86, 1], [0.86, 1], [1, 0]].forEach(([x, y], k) => {
        const at_ = add(add(q, side, x * w), up, y * 0.007 - 0.001), nn = unit(add(up, side, x * (y ? 0.25 : 1.1)));
        for (let a = 0; a < 3; a++) { ring.writeInt16LE(Math.round((at_[a] / 2.2) * 32767), k * 9 + a * 2); ring.writeInt8(Math.round(nn[a] * 127), k * 9 + 6 + a); }
      });
      let best = 9, v = 0; for (const t of body.T) for (const i2 of t) { const far = Math.hypot(...sub(body.P[i2], q)); if (far < best) [best, v] = [far, i2]; }
      ring.set(bytes.subarray(v * 28 + 16, v * 28 + 24), 36); ring[44] = bytes[v * 28 + 24];
      out.push(ring);
    });
  };
  const packTop = arm[1] + 0.02, pull = c.back + 0.012;
  for (const s of [1, -1]) {
    const x0 = s * 0.085 * (c.child ? 0.8 : 1), x1 = s * 0.125 * (c.child ? 0.8 : 1), over: V = [x0, top, arm[2]], low: V = [x1, packTop - 0.2 * k, 0], n = unit(cross([0, 0, 1], sub(over, low)));
    const h1 = hull(slice(body, over, n), [0, 0, 1], unit(sub(over, low))), front = Math.max(...h1.map((p) => p[2])), start: V = [x0, packTop - 0.05 * small, pull - 0.03], turn: V = [x1, packTop - 0.2 * k, front];
    const one = run(h1, start, turn, over), end: V = [s * 0.13 * small, packTop - 0.36 * small, pull - 0.04], from = one.at(-1)!, n2 = unit(cross(sub(end, from), [1, 0, 0])), h2 = hull([...slice(body, from, n2), from], [1, 0, 0], unit(cross(n2, [1, 0, 0]))), two = run(h2, from, end, [s * 0.4, (from[1] + end[1]) / 2, 0]);
    lay([start, ...one.slice(1), ...two.slice(1), end], PATHS[0][0], false, (t) => (t < 0.55 ? 0.044 : t < 0.62 ? 0.034 : 0.022) * (c.child ? 0.8 : 1), [x0 * 0.6, arm[1] - 0.12 * k, -0.02]);
  }
  const S: V = [arm[0] * 0.62, arm[1] + 0.05, 0], P: V = [-0.2 * (c.child ? 0.75 : 1), hip[1] + 0.08, 0], n = unit(cross([0, 0, 1], sub(S, P)));
  lay(hull(slice(body, S, n), [0, 0, 1], unit(sub(S, P))), PATHS[1][0], true, () => 0.03, [0, (S[1] + P[1]) / 2, 0]);
}
fs.writeFileSync("public/people/straps.bin", Buffer.concat(out));
