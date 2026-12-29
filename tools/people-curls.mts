// Short curls for the visitor whose hair stood out as a smooth cap: her nearest mesh with the old flat hair cards taken off and tufts in three layers put on.
// The strands of a tuft are drawn in herd.ts; here a tuft is only a bent strip that says which one it is and how far along. node tools/people-curls.mts → public/people/curls.bin
import fs from "fs";
import sharp from "sharp";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import { unpack } from "../src/parts/people/rig.ts";
await MeshoptDecoder.ready; await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
type V = number[];
const add = (a: V, b: V, k = 1) => a.map((v, i) => v + b[i] * k), sub = (a: V, b: V) => add(a, b, -1), dot = (a: V, b: V) => a.reduce((s, v, i) => s + v * b[i], 0), cross = (a: V, b: V) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a: V) => Math.hypot(...a), unit = (a: V) => a.map((v) => v / (len(a) || 1));
let s = 7; const rand = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
const r = fs.readFileSync("public/people/people.bin"), kit = unpack(r.buffer.slice(r.byteOffset, r.byteOffset + r.length) as ArrayBuffer), c = kit.cast.find((k) => k.name === "f022")!, m = kit.mesh(c.lods[0]);
const { data: mask, info } = await sharp("public/people/f022.m.webp").removeAlpha().raw().toBuffer({ resolveWithObject: true });
const b = new Uint8Array(m.words.buffer), w = new Int16Array(m.words.buffer), u = new Uint16Array(m.words.buffer), P = (i: number) => [0, 1, 2].map((a) => (w[i * 14 + a] / 32767) * 2.2), [, ey, ez] = c.eye, mid = [0, ey + 0.02, ez - 0.095];
const hairy = (i: number) => { const p = P(i), x = Math.min(info.width - 1, (u[i * 14 + 6] / 65535) * info.width | 0), y = Math.min(info.height - 1, (u[i * 14 + 7] / 65535) * info.height | 0), [qx, qy, qz] = [p[0], p[1] - ey, p[2] - ez]; return b[i * 28 + 11] === 1 && qy > -0.15 && (qy > -0.1 || qz < -0.06) && (mask[(y * info.width + x) * 3 + 2] > 110 || (qz < -0.085 && qy > -0.1) || qy > 0.085); };
const keep: number[] = [], roots: { t: V[]; a: number }[] = []; let old = 0;
for (let t = 0; t < m.index.length; t += 3) {
  const v = [...m.index.slice(t, t + 3)], p = v.map(P), tag = b[v[0] * 28 + 11];
  // only the lashes stay of what was drawn on cards
  if (tag === 2 && !p.every((q) => q[2] > ez - 0.035 && Math.abs(q[1] - ey) < 0.03 && Math.abs(q[0]) < 0.075)) { old++; continue; }
  keep.push(...v);
  if (tag === 1 && v.every(hairy)) { const a = len(cross(sub(p[1], p[0]), sub(p[2], p[0]))) / 2; if (a > 1e-7) roots.push({ t: p, a }); }
}
const all = roots.reduce((n, q) => n + q.a, 0), any = (): V => { let at = rand() * all, i = 0; while (i < roots.length - 1 && (at -= roots[i].a) > 0) i++; let [x, y] = [rand(), rand()]; if (x + y > 1) [x, y] = [1 - x, 1 - y]; const [A, B, C] = roots[i].t; return A.map((v, k) => v + (B[k] - v) * x + (C[k] - v) * y); };
// evenly strewn: of a few places the one farthest from those taken
const strew = (n: number) => { const l: V[] = []; while (l.length < n) { let best: V = any(), far = -1; for (let k = 0; k < 14; k++) { const q = any(), d = l.reduce((m_, o) => Math.min(m_, len(sub(o, q))), 9); if (d > far) [best, far] = [q, d]; } l.push(best); } return l; };
const rows: Uint8Array[] = Array.from({ length: m.verts }, (_, i) => b.slice(i * 28, i * 28 + 28)), index = keep.slice(), like = rows.findIndex((q) => q[11] === 2);
const inFace = (p: V) => Math.abs(p[0]) < 0.066 && p[1] < ey + 0.062 && p[1] > ey - 0.16 && p[2] > ez - 0.075;
const LAYERS = [{ n: 270, out: 0.32, long: 0.066, wide: 0.05, tone: 150 }, { n: 280, out: 0.75, long: 0.056, wide: 0.044, tone: 200 }, { n: 210, out: 1.5, long: 0.05, wide: 0.036, tone: 255 }];
let made = 0;
LAYERS.forEach(({ n, out, long, wide, tone }, layer) => {
  for (const root of strew(n)) {
    const up = unit(sub(root, mid)), front = Math.max(0, Math.min(1, (root[2] - ez + 0.07) / 0.06));
    // over the brow they fall aside and back, everywhere else down
    const fall = unit([(root[0] >= 0 ? 1 : -1) * front * 0.9 + (rand() - 0.5) * 0.9, -1 + front * 0.75, -front * 0.35 + (rand() - 0.5) * 0.9]), flat = unit(sub(fall, up.map((v) => v * dot(fall, up)))), l = long * (0.75 + rand() * 0.5);
    let go = unit(add(flat, up, out)), p = add(root, up, layer ? -0.004 : 0.001);
    const spin = layer === 2 ? rand() * Math.PI : (rand() - 0.5) * (layer ? 1.5 : 0.5), path: { p: V; side: V }[] = [];
    for (let k = 0; k < 4; k++) { const s0 = unit(cross(go, Math.abs(dot(go, up)) > 0.97 ? flat : up)), s1 = cross(go, s0), side = unit(add(s0.map((v) => v * Math.cos(spin)), s1, Math.sin(spin))); path.push({ p, side }); p = add(p, go, l / 3); go = unit(add(go, [0, -1, 0], layer === 2 ? 0.16 : 0.24)); }
    if (path.some((q) => inFace(q.p))) continue;
    if (path.some((q) => q.p[1] < ey - 0.165)) continue;
    const at = rows.length, id = made++ % 16;
    path.forEach(({ p: q, side }, k) => { for (const e of [-1, 1]) {
      const row = rows[like].slice(), S = new Int16Array(row.buffer), U = new Uint16Array(row.buffer), N = new Int8Array(row.buffer), v = add(q, side, e * wide * 0.5 * (0.8 + 0.2 * k)), o = unit(sub(v, mid));
      for (let a = 0; a < 3; a++) { S[a] = Math.round((v[a] / 2.2) * 32767); N[8 + a] = Math.round(o[a] * 127); }
      U[6] = Math.round(((id + 0.5 + e * 0.47) / 16) * 65535); U[7] = Math.round((k / 3) * 65535); row[24] = row[25] = row[26] = 0; row[27] = tone; rows.push(row); } });
    for (let k = 0; k < 3; k++) { const a = at + k * 2; index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
});
const packed = (rows_: Uint8Array[], index_: number[]) => {
  const used = new Map<number, number>(), to = index_.map((i) => { if (!used.has(i)) used.set(i, used.size); return used.get(i)!; }), body = new Uint8Array(used.size * 32); for (const [i, k] of used) body.set(rows_[i], k * 32);
  const v = MeshoptEncoder.encodeVertexBuffer(body, used.size, 32), i = MeshoptEncoder.encodeIndexBuffer(new Uint8Array(new Uint32Array(to).buffer), to.length, 4), all_ = Buffer.concat([Buffer.from(new Uint32Array([used.size, to.length / 3, to.length / 3, v.length, i.length]).buffer), v, i]);
  console.log("triangles", to.length / 3, "corners", used.size); return Buffer.concat([all_, Buffer.alloc((4 - (all_.length % 4)) % 4)]);
};
const out_ = [packed(rows, index)];
// the same head from further off: the ground filled out to nearly the full round, and a few broad tufts to break its edge
// the middle one is thinned anew from the nearest, most of it kept for the face: the one in people.bin spent itself on cards and tore the mouth
const thin = (() => {
  const inner = (i: number) => { const x = u[i * 14 + 6] / 65535, y = u[i * 14 + 7] / 65535; return b[i * 28 + 11] === 1 && x < 0.689 && x > 0.6 && y > 0.41 && y < 0.665; }, from = keep.filter((_, k) => { const t = k - (k % 3), v = [keep[t], keep[t + 1], keep[t + 2]]; return b[v[0] * 28 + 11] !== 2 && !v.every(inner); });
  const part = (l: number[], want: number) => { const at = new Float32Array(m.verts * 3), more = new Float32Array(m.verts * 9), N = new Int8Array(m.words.buffer); for (let i = 0; i < m.verts; i++) { at.set(P(i), i * 3); more.set([N[i * 28 + 8] / 127, N[i * 28 + 9] / 127, N[i * 28 + 10] / 127, u[i * 14 + 6] / 65535, u[i * 14 + 7] / 65535, ...[24, 25, 26, 27].map((k) => b[i * 28 + k] / 255)], i * 9); } return [...MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(l), at, 3, more, 9, [0.25, 0.25, 0.25, 1.2, 1.2, 0.6, 0.6, 0.6, 0.6], null, want * 3, 0.2)[0]]; };
  const kind = (f: (i: number) => boolean) => from.filter((_, k) => f(from[k - (k % 3)])), face = kind((i) => b[i * 28 + 11] === 1), rest_ = kind((i) => b[i * 28 + 11] !== 1), a = part(face, 620), z = part(rest_, 1050);
  console.log("face", face.length / 3, a.length / 3, "rest", rest_.length / 3, z.length / 3); return { verts: m.verts, words: m.words, index: new Uint32Array([...a, ...z]) };
})();
[{ n: 230, wide: 0.052, long: 0.05, full: 0.016, steps: 1 }, { n: 66, wide: 0.08, long: 0.056, full: 0.034, steps: 1 }].forEach(({ n, wide, long, full, steps }, l) => {
  const g = l ? kit.mesh(c.lods[l + 1]) : thin, B = new Uint8Array(g.words.buffer), W = new Int16Array(g.words.buffer), X = new Uint16Array(g.words.buffer), far: Uint8Array[] = Array.from({ length: g.verts }, (_, i) => B.slice(i * 28, i * 28 + 28)), idx: number[] = [], place = (i: number) => [0, 1, 2].map((a) => (W[i * 14 + a] / 32767) * 2.2);
  const hair = (i: number) => { const p = place(i), x = Math.min(info.width - 1, (X[i * 14 + 6] / 65535) * info.width | 0), y = Math.min(info.height - 1, (X[i * 14 + 7] / 65535) * info.height | 0), qy = p[1] - ey, qz = p[2] - ez; return B[i * 28 + 11] === 1 && qy > -0.16 && (mask[(y * info.width + x) * 3 + 2] > 110 || (qz < -0.085 && qy > -0.1) || qy > 0.085); };
  for (let t = 0; t < g.index.length; t += 3) if (B[g.index[t] * 28 + 11] !== 2) idx.push(...g.index.slice(t, t + 3));
  far.forEach((row, i) => { if (!hair(i)) return; const p = place(i), o = unit(sub(p, mid)), q = inFace(add(p, o, full)) ? p : add(p, o, full), S = new Int16Array(row.buffer); q.forEach((v, a) => (S[a] = Math.round((v / 2.2) * 32767))); });
  let made_ = 0;
  for (const root of strew(n)) {
    const up = unit(sub(root, mid)), front = Math.max(0, Math.min(1, (root[2] - ez + 0.07) / 0.06)), fall = unit([(root[0] >= 0 ? 1 : -1) * front * 0.9 + (rand() - 0.5) * 0.7, -1 + front * 0.75, -front * 0.35 + (rand() - 0.5) * 0.7]), go = unit(add(unit(sub(fall, up.map((v) => v * dot(fall, up)))), up, 1.1)), side = unit(cross(go, add(up, fall, 0.3))), path = Array.from({ length: steps + 1 }, (_, k) => add(add(root, up, full - 0.006), go, (long * k) / steps));
    if (path.some((q) => inFace(q) || q[1] < ey - 0.165)) continue;
    const at = far.length, id = made_++ % 16;
    path.forEach((q, k) => { for (const e of [-1, 1]) { const row = rows[like].slice(), S = new Int16Array(row.buffer), U = new Uint16Array(row.buffer), N = new Int8Array(row.buffer), v = add(q, side, e * wide * 0.5), o = unit(sub(v, mid)); for (let a = 0; a < 3; a++) { S[a] = Math.round((v[a] / 2.2) * 32767); N[8 + a] = Math.round(o[a] * 127); } U[6] = Math.round(((id + 0.5 + e * 0.47) / 16) * 65535); U[7] = Math.round((k / steps) * 65535); row[24] = row[25] = row[26] = 0; row[27] = 200; far.push(row); } });
    for (let k = 0; k < steps; k++) { const a = at + k * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
  }
  console.log("was", g.index.length / 3, "tufts", made_); out_.push(packed(far, idx));
});
fs.writeFileSync("public/people/curls.bin", Buffer.concat([Buffer.from(new Uint32Array(out_.map((b_) => b_.length)).buffer), ...out_]));
console.log("cards off", old, "tufts", made, "bytes", fs.statSync("public/people/curls.bin").size);
