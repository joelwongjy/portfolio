// Scanned hats and bags cut down for the visitors → public/people/goods.bin (read by src/parts/people/props.ts). Their pictures are not kept: the people have no texture unit left, so light and dark goes into the corners. node tools/people-goods.mts
import fs from "fs";
import sharp from "sharp";
import * as T from "three";
import { MeshoptDecoder as D } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { MeshoptEncoder as E, MeshoptSimplifier as S } from "meshoptimizer";
await D.ready; await E.ready; await S.ready;
type Prim = { name: string; mat: string; pos: Float32Array; nor: Float32Array; tone: Float32Array; index: Uint32Array };
const COMP: Record<number, [new (b: ArrayBuffer, o: number, n: number) => ArrayLike<number>, number, number]> = { 5120: [Int8Array, 1, 127], 5121: [Uint8Array, 1, 255], 5122: [Int16Array, 2, 32767], 5123: [Uint16Array, 2, 65535], 5125: [Uint32Array, 4, 1], 5126: [Float32Array, 4, 1] };
export const open = async (file: string): Promise<Prim[]> => {
  const raw = fs.readFileSync(file), n = raw.readUInt32LE(12), j = JSON.parse(raw.subarray(20, 20 + n).toString()), bin = raw.subarray(28 + n), views = new Map<number, Uint8Array>();
  const view = (i: number) => {
    if (views.has(i)) return views.get(i)!;
    const v = j.bufferViews[i], x = v.extensions?.EXT_meshopt_compression; let out: Uint8Array;
    if (x) { out = new Uint8Array(x.count * x.byteStride); D.decodeGltfBuffer(out, x.count, x.byteStride, bin.subarray(x.byteOffset ?? 0, (x.byteOffset ?? 0) + x.byteLength), x.mode, x.filter); } else out = Uint8Array.from(bin.subarray(v.byteOffset ?? 0, (v.byteOffset ?? 0) + v.byteLength));
    views.set(i, out); return out;
  };
  const read = (i: number, wide: number) => {
    const a = j.accessors[i], b = view(a.bufferView), [K, size, unit] = COMP[a.componentType], v = j.bufferViews[a.bufferView], step = v.extensions?.EXT_meshopt_compression?.byteStride ?? v.byteStride ?? size * wide, out = new Float32Array(a.count * wide);
    for (let k = 0; k < a.count; k++) { const at = new K(b.buffer as ArrayBuffer, b.byteOffset + (a.byteOffset ?? 0) + k * step, wide); for (let c = 0; c < wide; c++) out[k * wide + c] = a.normalized ? Math.max(-1, at[c] / unit) : at[c]; }
    return out;
  };
  const pics = new Map<number, { data: Buffer; w: number; h: number }>(), pic = async (t: number) => { const tex = j.textures[t], src = tex.extensions?.EXT_texture_webp?.source ?? tex.source; if (!pics.has(src)) { const { data, info } = await sharp(view(j.images[src].bufferView)).removeAlpha().raw().toBuffer({ resolveWithObject: true }); pics.set(src, { data, w: info.width, h: info.height }); } return pics.get(src)!; };
  const out: Prim[] = [];
  const walk = async (i: number, up: T.Matrix4): Promise<void> => {
    const node = j.nodes[i], m = up.clone().multiply(node.matrix ? new T.Matrix4().fromArray(node.matrix) : new T.Matrix4().compose(new T.Vector3(...(node.translation ?? [0, 0, 0])), new T.Quaternion(...(node.rotation ?? [0, 0, 0, 1])), new T.Vector3(...(node.scale ?? [1, 1, 1]))));
    if (node.mesh !== undefined) for (const p of j.meshes[node.mesh].primitives) {
      const pos = read(p.attributes.POSITION, 3), nor = read(p.attributes.NORMAL, 3), uv = p.attributes.TEXCOORD_0 === undefined ? null : read(p.attributes.TEXCOORD_0, 2), mat = j.materials[p.material] ?? {}, sg = mat.extensions?.KHR_materials_pbrSpecularGlossiness, pbr = mat.pbrMetallicRoughness ?? {}, tex = sg?.diffuseTexture ?? pbr.baseColorTexture, move = tex?.extensions?.KHR_texture_transform, flat = sg?.diffuseFactor ?? pbr.baseColorFactor ?? [1, 1, 1], nm = new T.Matrix3().getNormalMatrix(m), v = new T.Vector3(), tone = new Float32Array(pos.length / 3), im = tex && uv ? await pic(tex.index) : null;
      for (let k = 0; k < tone.length; k++) {
        v.fromArray(pos, k * 3).applyMatrix4(m).toArray(pos, k * 3); v.fromArray(nor, k * 3).applyMatrix3(nm).normalize().toArray(nor, k * 3);
        let c = flat;
        if (im) { let [x, y] = [uv![k * 2], uv![k * 2 + 1]]; if (move) { x = x * (move.scale?.[0] ?? 1) + (move.offset?.[0] ?? 0); y = y * (move.scale?.[1] ?? 1) + (move.offset?.[1] ?? 0); } const px = Math.floor((x - Math.floor(x)) * (im.w - 1)), py = Math.floor((y - Math.floor(y)) * (im.h - 1)); let [r, g, b, q] = [0, 0, 0, 0]; for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const o = (((py + dy + im.h) % im.h) * im.w + ((px + dx + im.w) % im.w)) * 3; r += im.data[o]; g += im.data[o + 1]; b += im.data[o + 2]; q++; } c = [r, g, b].map((n) => ((n / q / 255) ** 2.2)); }
        tone[k] = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
      }
      out.push({ name: node.name ?? "", mat: mat.name ?? "", pos, nor, tone, index: Uint32Array.from(read(p.indices, 1)) });
    }
    for (const c of node.children ?? []) await walk(c, m);
  };
  for (const r of j.scenes[j.scene ?? 0].nodes) await walk(r, new T.Matrix4());
  return out;
};
const box = (ps: Prim[]) => { const b = new T.Box3(), v = new T.Vector3(); for (const p of ps) for (let k = 0; k < p.pos.length; k += 3) b.expandByPoint(v.fromArray(p.pos, k)); return b; };
if (process.argv[2] === "look") for (const f of process.argv.slice(3)) { const ps = await open(`../assets-inbox/${f}/game.glb`), b = box(ps); console.log(f, b.min.toArray().map((v) => +v.toFixed(2)), b.max.toArray().map((v) => +v.toFixed(2))); for (const p of ps) { const q = box([p]); console.log("  ", p.name, p.mat, p.index.length / 3, "tone", [...p.tone].reduce((a, v) => a + v, 0) / p.tone.length, q.min.toArray().map((v) => +v.toFixed(2)), q.max.toArray().map((v) => +v.toFixed(2))); } }

// what becomes of each: turned and scaled so that a hat sits on the brow at 0,0,0 and looks down +z, a bag hangs from 0,0,0
type Rule = { file: string; fit: (v: T.Vector3) => T.Vector3; colour: (p: Prim, at: T.Vector3) => number | null; ref: (p: Prim) => number; tris: [number, number]; panels?: (p: Prim) => boolean; soft?: number };
const GOODS: Record<string, Rule> = {
  fedora: { file: "straw_fedora", fit: (v) => v.set(-v.z * 0.00094, (v.y + 60) * 0.00094, v.x * 0.00094 - 0.013), colour: (p) => (p.mat === "Strap" ? 0 : 8), ref: (p) => (p.mat === "Strap" ? 0.03 : 0.26), soft: 0.4, tris: [1900, 420] },
  skimmer: { file: "straw_boater", fit: (v) => v.set(v.x * 0.0052, v.y * 0.0075 - 0.004, v.z * 0.0057), colour: (p) => (p.mat.startsWith("blinn2") ? 0 : 8), ref: (p) => (p.mat.startsWith("blinn2") ? 0.27 : 0.8), tris: [700, 260] },
  ballcap: { file: "baseball_cap", fit: (v) => v.set(v.x * 0.00098, (v.y - 4) * 0.00098 + 0.004, v.z * 0.00104 + 0.012), colour: (p) => (p.mat === "plastic" ? null : p.index.length === 184 * 3 ? 1 : 0), ref: (p) => (p.mat === "plastic" ? 0.38 : 0.3), tris: [2100, 420], panels: (p) => p.mat === "baseballCap" && p.index.length !== 184 * 3 },
  crochet: { file: "crochet_tote_scan", fit: (v) => v, colour: (p) => (p.mat === "blinn1" ? 5 : 0), ref: (p) => (p.mat === "blinn1" ? 0.92 : 0.75), tris: [1500, 300] },
  rattan: { file: "rattan_tote", fit: (v) => v, colour: () => 11, ref: () => 0.16, tris: [1700, 300] },
};
const settle = (name: string, b: T.Box3): Rule["fit"] => {
  const c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3());
  if (name === "crochet") { const k = 0.52 / s.y; return (v) => v.set((v.x - c.x) * k, (v.y - b.max.y) * k, (v.z - c.z) * k); }
  if (name === "rattan") { const k = 0.5 / s.y; return (v) => v.set((v.x - c.x) * k, (v.y - b.max.y) * k, (v.z - c.z) * k); }
  return GOODS[name].fit;
};
const main = async () => {
  const meta: Record<string, number[][]> = {}, blobs: Buffer[] = []; let at = 0;
  for (const [name, rule] of Object.entries(GOODS)) {
    const prims = (await open(`../assets-inbox/${rule.file}/game.glb`)).filter((p) => rule.colour(p, new T.Vector3()) !== null), fit = settle(name, box(prims)), pos: number[] = [], nor: number[] = [], col: number[] = [], dark: number[] = [], seam: number[] = [], index: number[] = [], v = new T.Vector3();
    for (const p of prims) {
      const base = pos.length / 3, ref = rule.ref(p), flip: number[] = [];
      for (let k = 0; k < p.tone.length; k++) { v.fromArray(p.pos, k * 3); fit(v); if (p.mat === "Strap") { const r = 1 + 0.0022 / Math.hypot(v.x, v.z); v.x *= r; v.z *= r; } pos.push(v.x, v.y, v.z); nor.push(0, 0, 0); col.push(rule.colour(p, v)!); seam.push(rule.panels?.(p) ? 255 : 0); dark.push(Math.min(1, Math.max(0, (1 - p.tone[k] / ref) / 0.75)) * (rule.soft ?? 1)); }
      for (const i of p.index) flip.push(i + base); index.push(...flip);
    }
    if (name === "ballcap") for (const [y0, y1] of [[0.0015, 0.0195]]) { const base = pos.length / 3; for (let i = 0; i <= 14; i++) for (const y of [y0, y1]) { const a = Math.PI + (i / 14 - 0.5) * 1.5, r = 1.012 - y * 0.35; pos.push(Math.sin(a) * 0.0935 * r, y, Math.cos(a) * 0.099 * r + 0.001); nor.push(0, 0, 0); col.push(0); dark.push(0.22); seam.push(0); if (i < 14 && y === y0) { const q = base + i * 2; index.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } } }     // the strap behind
    // join corners that lie on one another and share a colour, then thin out
    const P = Float32Array.from(pos), key = new Map<string, number>(), of = Array.from({ length: P.length / 3 }, (_, i) => { const k = `${Math.round(P[i * 3] * 5000)},${Math.round(P[i * 3 + 1] * 5000)},${Math.round(P[i * 3 + 2] * 5000)},${col[i]}`; if (!key.has(k)) key.set(k, i); return key.get(k)!; });
    const joined = Uint32Array.from(index, (i) => of[i]), clean: number[] = [], A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(); for (let t = 0; t < joined.length; t += 3) { const [a, b, c] = joined.subarray(t, t + 3); if (a !== b && b !== c && c !== a) clean.push(a, b, c); }
    meta[name] = [];
    for (const want of rule.tris) {
      const attr = new Float32Array((P.length / 3) * 2); for (let i = 0; i < attr.length / 2; i++) { attr[i * 2] = dark[i]; attr[i * 2 + 1] = col[i] / 12; }
      const idx = clean.length / 3 > want ? S.simplifyWithAttributes(Uint32Array.from(clean), P, 3, attr, 2, [0.12, 1], null, want * 3, 1, [])[0] : Uint32Array.from(clean), used = new Map<number, number>();
      for (const i of idx) if (!used.has(i)) used.set(i, used.size);
      // creases stay sharp: a corner gets one normal per bundle of faces that turn less than half a right angle from each other
      const faces: T.Vector3[] = [], round = new Map<number, number[]>(); for (let t = 0; t < idx.length; t += 3) { A.fromArray(P, idx[t] * 3); B.fromArray(P, idx[t + 1] * 3); C.fromArray(P, idx[t + 2] * 3); faces.push(B.sub(A).clone().cross(C.sub(A))); for (let k = 0; k < 3; k++) { if (!round.has(idx[t + k])) round.set(idx[t + k], []); round.get(idx[t + k])!.push(t / 3); } }
      const rows: number[][] = [], made = new Map<string, number>(), out: number[] = [];
      for (let t = 0; t < idx.length; t += 3) for (let k = 0; k < 3; k++) { const i = idx[t + k], me = faces[t / 3], n = new T.Vector3(), mu = me.clone().normalize(); for (const f of round.get(i)!) if (faces[f].clone().normalize().dot(mu) > 0.6) n.add(faces[f]); n.normalize(); const q = [n.x, n.y, n.z].map((x) => Math.round(x * 127)), id = `${i},${q.map((x) => Math.round(x / 6))}`; if (!made.has(id)) { made.set(id, rows.length); rows.push([P[i * 3], P[i * 3 + 1], P[i * 3 + 2], ...q, col[i], dark[i], seam[i]]); } out.push(made.get(id)!); }
      const buf = Buffer.alloc(rows.length * 12); rows.forEach((r, i) => { for (let c = 0; c < 3; c++) { buf.writeInt16LE(Math.round((r[c] / 2.2) * 32767), i * 12 + c * 2); buf.writeInt8(r[3 + c], i * 12 + 6 + c); } buf[i * 12 + 9] = r[6]; buf[i * 12 + 10] = Math.round(r[7] * 255); buf[i * 12 + 11] = r[8]; });
      const V = E.encodeVertexBuffer(new Uint8Array(buf), rows.length, 12), I = E.encodeIndexBuffer(new Uint8Array(Uint32Array.from(out).buffer), out.length, 4);
      meta[name].push([rows.length, out.length / 3, at, V.length, I.length]); at += V.length + I.length; blobs.push(Buffer.from(V), Buffer.from(I));
      const bb = new T.Box3(); rows.forEach((r) => bb.expandByPoint(v.set(r[0], r[1], r[2]))); console.log(name, "tris", out.length / 3, "verts", rows.length, bb.min.toArray().map((x) => +x.toFixed(3)), bb.max.toArray().map((x) => +x.toFixed(3)));
    }
  }
  const head = Buffer.from(JSON.stringify(meta)), size = Buffer.alloc(4); size.writeUInt32LE(head.length);
  fs.writeFileSync("public/people/goods.bin", Buffer.concat([size, head, ...blobs])); console.log("bytes", at + head.length + 4);
};
if (process.argv[2] !== "look") await main();
