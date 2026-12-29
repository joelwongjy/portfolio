// Irons the necklines and armholes of the layered clothes, folds the neckline in, and gives bare legs a calf and an ankle. Reads the bins as packed by people-cloth/pack.mjs, writes them back with a mark at the end, so a second run leaves them alone.
// node tools/people-hems.mts [look] [from-directory]
import fs from "fs";
import sharp from "sharp";
import { MeshoptDecoder as D } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { MeshoptEncoder as E } from "meshoptimizer";
import { unpack, B } from "../src/parts/people/rig.ts";
await D.ready; await E.ready;
const look = process.argv.includes("look"), from = process.argv.slice(2).find((a) => a !== "look") ?? "public/people/cloth", MARK = 0x68656d73, U = 2.2 / 32767;
const people = fs.readFileSync("public/people/people.bin"), kit = unpack(people.buffer.slice(people.byteOffset, people.byteOffset + people.length) as ArrayBuffer);
const RIB = new Set(["cm001", "cf001"]);     // round necks of so few corners that the edge gets a knitted band of its own
type V = number[];
const soft = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, unit = (a: V) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, far = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
for (const c of kit.cast) {
  const file = `${from}/${c.name}.bin`; if (!fs.existsSync(file)) continue;
  const raw = fs.readFileSync(file); if (raw.readUInt32LE(raw.length - 4) === MARK) { console.log(c.name, "done before"); continue; }
  const [verts, base, all, vl, il] = [0, 4, 8, 12, 16].map((o) => raw.readUInt32LE(o)), buf = new Uint8Array(verts * 32), ix = new Uint8Array(all * 12);
  D.decodeVertexBuffer(buf, verts, 32, raw.subarray(20, 20 + vl)); D.decodeIndexBuffer(ix, all * 3, 4, raw.subarray(20 + vl, 20 + vl + il));
  let rows = [...Array(verts)].map((_, i) => buf.slice(i * 32, i * 32 + 32)); const index = [...new Uint32Array(ix.buffer)], view = (r: Uint8Array) => new DataView(r.buffer, r.byteOffset);
  const P = rows.map((r) => [0, 2, 4].map((o) => view(r).getInt16(o, true) * U)), way = (r: Uint8Array, o: number): V => [0, 1, 2].map((k) => view(r).getInt8(o + k) / 127), put = (r: Uint8Array, o: number, v: V) => v.forEach((x, k) => view(r).setInt8(o + k, Math.round(Math.max(-1, Math.min(1, x)) * 127)));
  // one number for all the corners at one place in one layer
  const ids = new Map<string, number>(), of = rows.map((r, i) => { const k = `${r[11]}:${r.subarray(0, 6).join()}`; if (!ids.has(k)) ids.set(k, i); return ids.get(k)!; }), mates = new Map<number, number[]>(); of.forEach((o, i) => { if (!mates.has(o)) mates.set(o, []); mates.get(o)!.push(i); });
  const rims = (tag: number) => { const next = new Map<number, number>(), seen = new Set<string>(), loops: number[][] = []; for (let t = 0; t < base * 3; t += 3) if (rows[index[t]][11] === tag) for (let k = 0; k < 3; k++) seen.add(`${of[index[t + k]]},${of[index[t + ((k + 1) % 3)]]}`); for (const e of seen) { const [a, b] = e.split(",").map(Number); if (!seen.has(`${b},${a}`)) next.set(a, b); } while (next.size) { const s = next.keys().next().value as number, l = [s]; let a = next.get(s)!; next.delete(s); while (a !== s && next.has(a)) { l.push(a); const b = next.get(a)!; next.delete(a); a = b; } if (l.length > 9) loops.push(l); } return loops; };
  const loops = rims(5).map((l) => ({ l, y: l.reduce((s, v) => s + P[v][1], 0) / l.length, x: l.reduce((s, v) => s + P[v][0], 0) / l.length })).sort((a, b) => b.y - a.y);
  if (look) { console.log(c.name, RIB.has(c.name) ? "round" : "", loops.map((o) => `${o.l.length}@${o.x.toFixed(2)},${o.y.toFixed(2)}`).join("  ")); continue; }
  const moved: V[] = P.map((p) => [...p]);
  const iron = (l: number[], reach: number, turns: number) => {
    const n = l.length, ring = <A,>(a: A[], i: number) => a[(i + n) % n]; let q = l.map((v) => [...P[v]]);
    // evened out along the edge without drawing it together: one step in, one step out
    for (let t = 0; t < turns; t++) for (const k of [0.5, -0.52]) q = q.map((p, i) => { const [a, b] = [ring(q, i - 1), ring(q, i + 1)], [da, db] = [far(a, p) + 1e-5, far(b, p) + 1e-5]; return p.map((v, m) => v + k * ((a[m] * db + b[m] * da) / (da + db) - v)); });
    const calm = (o: number, wide: number, turns_: number, one = false) => { let a = l.map((v) => (one ? [rows[v][o]] : way(rows[v], o))); for (let t = 0; t < turns_; t++) a = a.map((v, i) => v.map((x, m) => x * 0.5 + (ring(a, i - 1)[m] + ring(a, i + 1)[m]) * 0.25)); return a.map((v) => (one ? v : unit(v))); };
    const heft = calm(24, 1, 12, true), nap = calm(28, 3, 8), move = q.map((p, i) => p.map((v, m) => v - P[l[i]][m]));
    for (const [v, all_] of mates) {
      if (rows[v][11] !== 5) continue;
      let [sum, near, h] = [0, 9, 0]; const d = [0, 0, 0], m = [0, 0, 0];
      l.forEach((r, i) => { const e = far(P[v], P[r]); if (e > reach * 1.6) return; const w = 1 / (e * e + 1e-8); sum += w; near = Math.min(near, e); h += heft[i][0] * w; for (let k = 0; k < 3; k++) { d[k] += move[i][k] * w; m[k] += nap[i][k] * w; } });
      if (near >= reach) continue;
      const k = 1 - soft(0, reach, near), to = unit(m);
      for (let a = 0; a < 3; a++) moved[v][a] = P[v][a] + (d[a] / sum) * k;
      for (const i of all_) { rows[i][24] = Math.round(rows[i][24] * (1 - k) + (h / sum) * k); put(rows[i], 28, unit(way(rows[i], 28).map((x, a) => x * (1 - k) + to[a] * k))); }
    }
    return { q, nap, heft };
  };
  const fresh: number[] = [];
  if (RIB.has(c.name) && loops.length) {
    for (const o of loops.slice(1)) if (Math.abs(o.x) > 0.09 && o.y > c.joint[B.chest * 3 + 1] - 0.05) iron(o.l, 0.03, 14);
    const neck = loops[0].l, { q, nap, heft } = iron(neck, 0.035, 26), n = neck.length, mid = [0, 1, 2].map((k) => q.reduce((s, p) => s + p[k], 0) / n);
    // folded in: over the edge, then a finger's breadth down the inside
    {
      const { data, info } = await sharp(`public/people/${c.name}.webp`).raw().toBuffer({ resolveWithObject: true }), tone = (v: number) => { const x = Math.min(info.width - 1, Math.round((view(rows[v]).getUint16(12, true) / 65535) * info.width)), y = Math.min(info.height - 1, Math.round((view(rows[v]).getUint16(14, true) / 65535) * info.height)), o = (y * info.width + x) * info.channels; const lin = (v: number) => (v / 255) ** 2.2; return Math.abs(lin(data[o]) * 0.2126 + lin(data[o + 1]) * 0.7152 + lin(data[o + 2]) * 0.0722 - c.lums[0]); }, plain = [...mates.keys()].filter((v) => rows[v][11] === 5 && rows[v][27] < 60).sort((a, b) => tone(a) - tone(b))[0];
      const N = 56, long = [0]; for (let i = 0; i < n; i++) long.push(long[i] + far(q[i], q[(i + 1) % n]));
      const curve = (a: V[], i: number, f: number) => a[0].map((_, m) => { const [p0, p1, p2, p3] = [-1, 0, 1, 2].map((d) => a[(i + d + n) % n][m]); return p1 + 0.5 * f * (p2 - p0 + f * (2 * p0 - 5 * p1 + 4 * p2 - p3 + f * (3 * (p1 - p2) + p3 - p0))); });
      // the band stands on the shirt: a height for every place round the neck and across the band, taken from the cloth below and evened out
      const near: V[][] = []; for (let t = 0; t < base * 3; t += 3) if (rows[index[t]][11] === 5) { const tri = [0, 1, 2].map((k) => moved[of[index[t + k]]]); if (tri.some((v) => q.some((e) => far(e, v) < 0.05))) near.push(tri); }
      const hit = (o: V, d: V) => { let best = -9; for (const [A, B_, C] of near) { const e1 = B_.map((v, k) => v - A[k]), e2 = C.map((v, k) => v - A[k]), x = (g: V, h: V) => [g[1] * h[2] - g[2] * h[1], g[2] * h[0] - g[0] * h[2], g[0] * h[1] - g[1] * h[0]], dot = (g: V, h: V) => g[0] * h[0] + g[1] * h[1] + g[2] * h[2], h = x(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-12) continue; const w = o.map((v, k) => v - A[k]), u = dot(w, h) / det; if (u < 0 || u > 1) continue; const z = x(w, e1), v = dot(d, z) / det; if (v < 0 || u + v > 1) continue; const at = dot(e2, z) / det; if (Math.abs(at) < 0.02 && at > best) best = at; } return best; };
      const path = Array.from({ length: N }, (_, k) => { const at = (long[n] * k) / N; let i = 0; while (long[i + 1] <= at) i++; const f = (at - long[i]) / (long[i + 1] - long[i]); return { p: curve(q, i, f), up: unit(curve(nap, i, f)), i, f }; }), first = rows.length, wide = c.child ? 0.014 : 0.018, CUT = [[-0.004, wide, 40], [0.0018, wide - 0.001, 10], [0.0026, wide * 0.5, 0], [0.002, 0.0005, 0], [0.0002, -0.0022, 40], [-0.0024, -0.0008, 110], [-0.004, 0.02, 220]];
      const frames = path.map(({ p }, k) => { const go = unit(path[(k + 1) % N].p.map((v, a) => v - path[(k + N - 1) % N].p[a])), out = unit([p[0] - mid[0], 0, p[2] - mid[2]]), across = Math.abs(out[0]), way_ = [out[0] * (0.3 + 0.62 * across), -(1 - 0.6 * across), out[2] * (0.3 + 0.62 * across)], flat = way_.reduce((t, v, a) => t + v * go[a], 0), down = unit(way_.map((v, a) => v - go[a] * flat)), side = [go[1] * down[2] - go[2] * down[1], go[2] * down[0] - go[0] * down[2], go[0] * down[1] - go[1] * down[0]], turn = Math.sign(side[0] * out[0] + side[1] * 0.8 + side[2] * out[2]); return { down, up: side.map((v) => v * turn) }; });
      const ALONG = [0.0005, wide * 0.5, wide - 0.001], level = ALONG.map((d) => { let l = path.map(({ p }, k) => hit(p.map((v, a) => v + frames[k].down[a] * d), frames[k].up)); l = l.map((v, k) => { if (v > -1) return v; for (let e = 1; e < N; e++) for (const o of [e, -e]) { const g = l[(k + o + N * 2) % N]; if (g > -1) return g; } return 0; }); for (let t = 0; t < 2; t++) l = l.map((v, k) => Math.max(v, 0.9 * l[(k + 1) % N], 0.9 * l[(k + N - 1) % N])); for (let t = 0; t < 5; t++) l = l.map((v, k) => v * 0.5 + (l[(k + 1) % N] + l[(k + N - 1) % N]) * 0.25); return l; });
      path.forEach(({ p, i, f }, k) => {
        const { up, down } = frames[k], [l0, l1, l2] = level.map((l) => l[k]), rise = [l2, l2, l1, l0, l0, l0, l0];
        const w = new Map<number, number>(); for (const [v, g] of [[neck[i], 1 - f], [neck[(i + 1) % n], f]]) for (let b = 0; b < 4; b++) w.set(rows[v][16 + b], (w.get(rows[v][16 + b]) ?? 0) + rows[v][20 + b] * g); const best = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), all_ = best.reduce((t, b) => t + b[1], 0);
        CUT.forEach(([off, along, shut], z) => { const r = Uint8Array.from(rows[plain]), at = p.map((v, a) => v + up[a] * (off + rise[z]) + down[a] * along); P.push(at); moved.push(at); let left = 255; for (let b = 0; b < 4; b++) { const g = b === 3 ? left : Math.min(left, Math.round(((best[b]?.[1] ?? 0) / all_) * 255)); r[16 + b] = best[b]?.[0] ?? 0; r[20 + b] = g; left -= g; } r[20] += 0; r[24] = heft[i][0] * (1 - f) + heft[(i + 1) % n][0] * f; r[25] = r[26] = 0; r[27] = shut; put(r, 28, up); r[31] = 0; rows.push(r); });
      });
      const m = CUT.length; for (let k = 0; k < N; k++) for (let b = 0; b < m - 1; b++) { const [a, d, e, g] = [first + k * m + b, first + k * m + b + 1, first + ((k + 1) % N) * m + b, first + ((k + 1) % N) * m + b + 1]; fresh.push(a, d, e, e, d, g); }
    }
  }
  // bare legs: narrow under the knee, full at the calf, thin above the ankle
  for (const s of [1, -1]) {
    const [k, a] = s > 0 ? [B.calfL, B.footL] : [B.calfR, B.footR], [K, A] = [c.joint.slice(k * 3, k * 3 + 3), c.joint.slice(a * 3, a * 3 + 3)], ax = A.map((v, i) => v - K[i]), ll = ax.reduce((t, v) => t + v * v, 0), t = (p: V) => p.reduce((q, v, i) => q + (v - K[i]) * ax[i], 0) / ll, own = [...mates.keys()].filter((v) => rows[v][11] === 8 && rows[v][25] > 20 && P[v][0] * s > 0);
    if (!own.length) continue;
    const mid = (at: number) => { let [w, x, z] = [0, 0, 0]; for (const v of own) { const g = Math.exp(-(((t(P[v]) - at) / 0.05) ** 2)); w += g; x += P[v][0] * g; z += P[v][2] * g; } return [x / w, z / w]; }, mids = Array.from({ length: 29 }, (_, i) => mid(-0.2 + i * 0.05));
    const SHAPE = [[-0.2, 1], [0, 0.98], [0.09, 0.93], [0.28, 1.09], [0.45, 1.03], [0.7, 0.86], [0.88, 0.79], [1.05, 0.82], [1.2, 0.9]], size = (u: number) => { let i = 1; while (i < SHAPE.length - 1 && SHAPE[i][0] < u) i++; const [[a0, b0], [a1, b1]] = [SHAPE[i - 1], SHAPE[i]]; return b0 + (b1 - b0) * soft(a0, a1, u); };
    for (const v of own) { const u = t(P[v]); if (u < -0.2) continue; const g = Math.min(27.99, Math.max(0, (u + 0.2) / 0.05)), i = Math.floor(g), [x, z] = [0, 1].map((m) => mids[i][m] * (1 - g + i) + mids[i + 1][m] * (g - i)), k_ = size(u), side = P[v][0] - x, bulge = 1 + 0.06 * Math.exp(-(((u - (side * s < 0 ? 0.33 : 0.24)) / 0.13) ** 2)); moved[v] = [x + side * k_ * bulge, P[v][1], z + (P[v][2] - z) * k_]; }
  }
  // the changed places go back, and with them the slope of the cloth there
  rows.forEach((r, i) => { const m = i < verts ? moved[of[i]] : moved[i]; m.forEach((v, k) => view(r).setInt16(k * 2, Math.round(v / U), true)); });
  const add = [...index.slice(0, base * 3), ...fresh, ...index.slice(base * 3)], sum = new Map<number, V>(), key = (i: number) => (i < verts ? of[i] : i), Q = (i: number) => (i < verts ? moved[of[i]] : moved[i]);
  for (let t = 0; t < add.length; t += 3) { const [a, b, d] = [Q(add[t]), Q(add[t + 1]), Q(add[t + 2])], e = b.map((v, k) => v - a[k]), f = d.map((v, k) => v - a[k]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; for (let k = 0; k < 3; k++) { const o = key(add[t + k]); sum.set(o, (sum.get(o) ?? [0, 0, 0]).map((v, m) => v + n[m])); } }
  rows.forEach((r, i) => { const o = key(i), was = i < verts ? P[o] : null; if (i >= verts || far(was!, moved[o]) > 1e-4) { const n = unit(sum.get(o) ?? way(r, 8)); put(r, 8, n); } });
  // a shirt with flaps and pockets: on a stout figure all that lies over one another moves out the same way and as far, else the layers come through each other
  if (c.name === "f001") {
    const top = rows.map((r, i) => i).filter((i) => rows[i][11] === 5 && rows[i][26] < 6), pick = top.filter((_, k) => k % 5 === 0), next = top.map((i) => {
      const p = Q(i), n = [0, 0, 0]; let heft = 0, all = 0;
      for (const j of pick) { const d = far(Q(j), p); if (d > 0.09) continue; const g = Math.exp(-((d / 0.035) ** 2)), o = way(rows[j], 28), q = Q(j), out = unit([q[0], 0, q[2] + 0.02]); if (o[0] * out[0] + o[2] * out[2] < 0) continue; for (let m = 0; m < 3; m++) n[m] += o[m] * g; heft += rows[j][24] * g; all += g; }
      return all ? { n: unit(n), heft: Math.round(heft / all) } : null; });
    top.forEach((i, k) => { const q = next[k]; if (q) { put(rows[i], 28, q.n); rows[i][24] = q.heft; } });
  }
  const V = E.encodeVertexBuffer(Uint8Array.from(rows.flatMap((r) => [...r])), rows.length, 32), I = E.encodeIndexBuffer(new Uint8Array(Uint32Array.from(add).buffer), add.length, 4), head = new Uint32Array([rows.length, base + fresh.length / 3, add.length / 3, V.length, I.length]), end = Buffer.alloc(4); end.writeUInt32LE(MARK);
  fs.writeFileSync(`public/people/cloth/${c.name}.bin`, Buffer.concat([Buffer.from(head.buffer), Buffer.from(V), Buffer.from(I), end])); console.log(c.name, "corners", verts, ">", rows.length, "tris", add.length / 3, "bytes", raw.length, ">", 24 + V.length + I.length);
}
