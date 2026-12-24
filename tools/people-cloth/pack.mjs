import fs from "fs"; import { MeshoptEncoder as E, MeshoptSimplifier as M } from "meshoptimizer"; await E.ready; await M.ready;
const COLS = 40, SHARE = JSON.parse(process.env.SHARE ?? '{"1":0.31,"2":0.38,"3":0.115,"4":0.17,"head":0.32}');
for (const name of process.argv.slice(2)) {
  const read = (f, T) => { const b = fs.readFileSync(f); return new T(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
  const rows = read(`out/${name}.rows`, Float32Array), tri = read(`out/${name}.tris`, Uint32Array), verts = rows.length / COLS, pos = new Float32Array(verts * 3), attr = new Float32Array(verts * 6);
  for (let i = 0; i < verts; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = rows[i * COLS + k]; attr[i * 6 + k] = rows[i * COLS + 3 + k]; } attr[i * 6 + 3] = rows[i * COLS + 6] * 1; attr[i * 6 + 4] = rows[i * COLS + 7]; attr[i * 6 + 5] = rows[i * COLS + 11]; }
  const groups = {}; for (let i = 0; i < tri.length; i += 4) { const t = rows[tri[i] * COLS + 16], g = t > 4 ? t - 4 : t === 1 ? "head" : "h" + t; (groups[g] ??= []).push(tri[i], tri[i + 1], tri[i + 2]); }
  const kept = [], info = {}; let base = 0;
  for (const g of ["1", "2", "3", "head", "h2", "h3", "4"]) {
    if (!groups[g]) continue;
    const idx = Uint32Array.from(groups[g]), share = SHARE[g] ?? 1, [out, err] = share < 1 ? M.simplifyWithAttributes(idx, pos, 3, attr, 6, [.6, .6, .6, .3, .3, .25], null, Math.floor(idx.length * share / 3) * 3, .02, g === "head" || g === "3" ? ["LockBorder"] : []) : [idx, 0];
    kept.push(...out); info[g] = `${idx.length / 3}>${out.length / 3} e${err.toFixed(4)}`; if (g !== "4") base = kept.length / 3;
  }
  // keep the base/under split while ordering for the cache
  const a = Uint32Array.from(kept.slice(0, base * 3)), b = Uint32Array.from(kept.slice(base * 3)), all = new Uint32Array(kept.length), used = new Map(), order = [];
  const tidy = (part, at) => { const ids = [...new Set(part)], back = new Map(ids.map((v, i) => [v, i])), local = part.map((v) => back.get(v)), [remap] = E.reorderMesh(local, true, false); for (let i = 0; i < part.length; i++) { const v = ids[inv(remap, local[i])]; if (!used.has(v)) { used.set(v, used.size); order.push(v); } all[at + i] = used.get(v); } };
  const cache = new WeakMap(), inv = (remap, n) => { let r = cache.get(remap); if (!r) { r = new Uint32Array(remap.length); remap.forEach((v, i) => { if (v !== 0xffffffff) r[v] = i; }); cache.set(remap, r); } return r[n]; };
  tidy(a, 0); if (b.length) tidy(b, a.length);
  const n = order.length, buf = new Uint8Array(n * 32), s = new Int16Array(buf.buffer), u = new Uint16Array(buf.buffer), c = new Int8Array(buf.buffer);
  order.forEach((v, i) => { const r = rows.subarray(v * COLS, v * COLS + COLS), o = i * 32, w = i * 16;
    for (let k = 0; k < 3; k++) { s[w + k] = Math.round(r[k] / 2.2 * 32767); c[o + 8 + k] = Math.round(r[3 + k] * 127); c[o + 28 + k] = Math.round(r[8 + k] * 127); }
    c[o + 11] = r[16]; u[w + 6] = Math.round(r[6] * 65535); u[w + 7] = Math.round(r[7] * 65535); c[o + 31] = Math.round(Math.max(-1, Math.min(1, r[11])) * 127);
    const W = [...r.slice(17)], best = W.map((_, j) => j).sort((x, y) => W[y] - W[x]).slice(0, 4), sum = best.reduce((t, j) => t + W[j], 0); let left = 255;
    best.forEach((j, k) => { let q = k === 3 ? left : Math.min(left, Math.round(W[j] / sum * 255)); if (k === 3 && q > 3 && W[j] < 1e-4) { buf[o + 20] += q; q = 0; } buf[o + 16 + k] = q ? j : 0; buf[o + 20 + k] += q; left -= q; });
    for (let k = 0; k < 4; k++) buf[o + 24 + k] = Math.round(Math.max(0, Math.min(1, r[12 + k])) * 255); });
  const V = E.encodeVertexBuffer(buf, n, 32), I = E.encodeIndexBuffer(new Uint8Array(all.buffer), all.length, 4), head = new Uint32Array([n, base, all.length / 3, V.length, I.length]);
  const file = Buffer.concat([Buffer.from(head.buffer), Buffer.from(V), Buffer.from(I)]); fs.writeFileSync(`../../public/people/cloth/${name}.bin`, file); console.log(name, "tris", base, all.length / 3, "verts", n, "bytes", file.length, "v", V.length, JSON.stringify(info));
}
