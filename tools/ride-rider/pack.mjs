// Simplify, quantise and compress what export.py gathered, and write the pictures. node pack.mjs workdir publicdir hi|lo
import fs from "fs"; import sharp from "sharp"; import { MeshoptEncoder as E, MeshoptSimplifier as Z } from "meshoptimizer";
const [, , work, pub, lod] = process.argv, dir = `${work}/raw_${lod}`, meta = JSON.parse(fs.readFileSync(`${dir}/meta.json`)), hi = lod === "hi"; await E.ready; await Z.ready;
const poses = Object.keys(meta.rig.poses), load = (n) => { const m = meta.meshes[n], o = { n: m.count, target: m.target }; for (const [k, c] of Object.entries(m.streams)) { const b = fs.readFileSync(`${dir}/${n}.${k}`), a = b.buffer.slice(b.byteOffset, b.byteOffset + b.length); o[k] = k === "f" ? new Uint32Array(a) : new Float32Array(a); o[`${k}#`] = c; } return o; };
const thin = (m, name) => {
  if (!m.target || m.f.length / 3 <= m.target) return m;
  const at = new Float32Array(m.n * 6), k = (a, i, c) => (a ? a[i * c + 0] : 0); void k;
  for (let i = 0; i < m.n; i++) { at.set(m.n_.subarray(i * 3, i * 3 + 3), i * 6); at[i * 6 + 3] = m.uv[i * 2]; at[i * 6 + 4] = m.uv[i * 2 + 1]; at[i * 6 + 5] = m.m[i]; }
  const skin = name === "skin", w = name.startsWith("bars") || name.startsWith("load") ? [0.35, 0.35, 0.35, 1, 1, 0] : skin ? [0.5, 0.5, 0.5, 2, 2, 0] : name === "wheel" ? [0.25, 0.25, 0.25, 0, 0, 1] : [0.5, 0.5, 0.5, 0, 0, 1], [idx, err] = Z.simplifyWithAttributes(m.f, m.p, 3, at, 6, w, null, m.target * 3, 0.06, skin ? ["LockBorder"] : name === "cap" && hi ? [] : ["Prune"]);
  console.log(name, m.f.length / 3, "->", idx.length / 3, "error", err.toFixed(4)); return { ...m, f: idx };
};
const oct = (x, y, z) => { const s = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; x /= s; y /= s; if (z < 0) [x, y] = [(1 - Math.abs(y)) * (x >= 0 ? 1 : -1), (1 - Math.abs(x)) * (y >= 0 ? 1 : -1)]; return [x, y]; };
const q = (v, s) => Math.max(-32767, Math.min(32767, Math.round(v * s))), b = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
const UVS = { cloth: 1.6, hard: 8, skin: 1, hair: 1, bars: 1, load: 1 }, blobs = [], out = { poses, rig: meta.rig, meshes: {} }; let at = 0, tris = 0;
const keep = (data, count, stride) => { const e = stride ? E.encodeVertexBuffer(data, count, stride) : E.encodeIndexBuffer(data, count, 4), r = [at, e.length]; blobs.push(e); at += e.length; const pad = (4 - (at % 4)) % 4; if (pad) { blobs.push(new Uint8Array(pad)); at += pad; } return r; };
const groups = { cloth: ["cloth"], skin: ["skin"], hair: ["hair"], hard: ["cap", "glasses", "shoeL", "shoeR", "sockL", "sockR", "tee", "body", "plate", "fenders", "seat", "wheel*4"], bars: Object.keys(meta.meshes).filter((n) => n.startsWith("bars_")), load: Object.keys(meta.meshes).filter((n) => n.startsWith("load_")) };
for (const [g, list] of Object.entries(groups)) {
  const all = [];
  for (const it of list) {
    const [n, times] = it.split("*"), m = load(n); m.n_ = m.n_ ?? new Float32Array(m["n#"] ? 0 : 0); const raw = meta.meshes[n]; if (raw.streams.n) { const bf = fs.readFileSync(`${dir}/${n}.n`); m.n_ = new Float32Array(bf.buffer.slice(bf.byteOffset, bf.byteOffset + bf.length)); }
    m.n = raw.count; const t = thin(m, n); for (let i = 0; i < (times ? +times : 1); i++) all.push({ ...t, bone: times ? 66 + i : -1, turn: times && meta.rig.axles[i][0] < 0 });
  }
  let nv = 0, F = [], remap = [];
  for (const m of all) { const map = new Int32Array(m.n).fill(-1), order = []; for (const i of m.f) { if (map[i] < 0) { map[i] = nv + order.length; order.push(i); } F.push(map[i]); } remap.push(order); nv += order.length; }
  // vertex cache and fetch order over the whole group
  let idx = new Uint32Array(F); const [re, uniq] = E.reorderMesh(idx, true, true), P = new Int16Array(uniq * 4), N = new Int16Array(uniq * 2), U = new Uint16Array(uniq * 2), X = new Uint8Array(uniq * 4), J = new Uint8Array(uniq * 4), W = new Uint8Array(uniq * 4), S = UVS[g], cloth = g === "cloth", MP = cloth ? poses.map(() => new Int16Array(uniq * 4)) : [], MN = cloth ? poses.map(() => new Uint8Array(uniq * 4)) : []; let o = 0;
  all.forEach((m, k) => { for (const i of remap[k]) {
    const v = re[o++], flip = m.turn ? -1 : 1; P.set([q(m.p[i * 3] * flip, 16384), q(m.p[i * 3 + 1], 16384), q(m.p[i * 3 + 2] * flip, 16384), m.m[i]], v * 4);
    if (!cloth) N.set(oct(m.n_[i * 3] * flip, m.n_[i * 3 + 1], m.n_[i * 3 + 2] * flip).map((x) => q(x, 32767)), v * 2);
    U.set([0, 1].map((c) => Math.max(0, Math.min(65535, Math.round((m.uv[i * 2 + c] / S) * 65535)))), v * 2);
    X.set([m.o ? b(m.o[i]) : 255, b(m.x[i * 2]), b(m.x[i * 2 + 1]), 0], v * 4); const ww = [0, 1, 2, 3].map((c) => Math.round(m.w[i * 4 + c] * 255)); ww[0] += 255 - ww.reduce((a, c) => a + c, 0); W.set(ww, v * 4); J.set([0, 1, 2, 3].map((c) => (m.bone >= 0 ? (c ? 0 : m.bone) : m.i[i * 4 + c])), v * 4);
    if (cloth) poses.forEach((p, j) => { const a = m[`p_${p}`], n = m[`n_${p}`]; MP[j].set([q(a[i * 3], 16384), q(a[i * 3 + 1], 16384), q(a[i * 3 + 2], 16384), 0], v * 4); const e = oct(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]); MN[j].set([b(e[0] * 0.5 + 0.5), b(e[1] * 0.5 + 0.5), b(m[`o_${p}`][i]), 0], v * 4); });
  } });
  const by = (a) => new Uint8Array(a.buffer), r = { verts: uniq, index: idx.length, uv: S, f: keep(by(idx), idx.length, 0), p: keep(by(P), uniq, 8), u: keep(by(U), uniq, 4), x: keep(X, uniq, 4), j: keep(J, uniq, 4), w: keep(W, uniq, 4) };
  if (cloth) { // each pose after the first is kept as its difference from the first, which packs tighter
    r.mp = MP.map((a, j) => { const d = new Int16Array(a); if (j) for (let i = 0; i < d.length; i++) d[i] = a[i] - MP[0][i]; return keep(by(d), uniq, 8); }); r.mn = MN.map((a) => keep(a, uniq, 4)); }
  else r.n = keep(by(N), uniq, 4);
  out.meshes[g] = r; tris += idx.length / 3; console.log(g, "verts", uniq, "tris", idx.length / 3);
}
const head = Buffer.from(JSON.stringify(out)), size = Buffer.alloc(8); size.writeUInt32LE(0x52494445, 0); size.writeUInt32LE(head.length, 4); const gap = Buffer.alloc((4 - (head.length % 4)) % 4, 32); size.writeUInt32LE(head.length + gap.length, 4); fs.mkdirSync(`${pub}/rider`, { recursive: true }); fs.mkdirSync(`${pub}/scooter`, { recursive: true });
fs.writeFileSync(`${pub}/rider/${hi ? "rider" : "rider-phone"}.bin`, Buffer.concat([size, head, gap, ...blobs])); console.log(lod, "total tris", tris, "bytes", 8 + head.length + at);
// ---- pictures
if (hi) {
  const put = async (img, name, big, small, o) => { for (const [s, end] of [[big, ""], [small, "-phone"]]) { const h = await img.clone().metadata(), w = Math.min(s, h.width); await img.clone().removeAlpha().resize(w, Math.round((h.height * w) / h.width), { kernel: "lanczos3" }).webp({ quality: 84, effort: 6, smartSubsample: true, ...o }).toFile(`${pub}/${name}${end}.webp`); } };
  await put(sharp(`${work}/skin_c_out.png`), "rider/skin", 2048, 1024, { quality: 86 }); await put(sharp(`${work}/skin_n_out.png`), "rider/skin_n", 2048, 1024, { quality: 88 });
  await put(sharp(`${work}/relief.png`), "rider/seams", 2048, 1024, { quality: 88 }); await put(sharp(`${work}/print.png`), "rider/print", 1024, 768, { quality: 88 }); await put(sharp(`${work}/detail.png`), "rider/detail", 512, 256, { quality: 90 });
  const strand = await sharp(`${work}/strand.png`).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), d = strand.data, flat = Buffer.alloc((d.length / 4) * 3); for (let i = 0; i < d.length / 4; i++) { flat[i * 3] = d[i * 4]; flat[i * 3 + 1] = d[i * 4 + 3]; flat[i * 3 + 2] = 0; } await sharp(flat, { raw: { width: strand.info.width, height: strand.info.height, channels: 3 } }).webp({ lossless: true }).toFile(`${pub}/rider/strand.webp`);
  await put(sharp(`${work}/plate.png`), "scooter/plate", 512, 256, {});
  for (const n of ["tiller_c", "tiller_o", "loot_c", "loot_o"]) await put(sharp(`${work}/${n}.png`), `scooter/${n}`, n[0] === "l" ? 1024 : 2048, n[0] === "l" ? 512 : 1024, { quality: 82 });
}
