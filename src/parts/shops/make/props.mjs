import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptSimplifier } from "meshoptimizer";
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const wanted = {
  CashRegister_01: [3200, 320], Camera_01: [3000, 256], alarm_clock_01: [1500, 192], mantel_clock_01: [2000, 256], vintage_oil_lamp: [1800, 192], antique_ceramic_vase_01: [800, 256], ceramic_vase_02: [700, 192], ceramic_vase_03: [600, 192],
  brass_pot_01: [900, 192], brass_pan_01: [700, 128], brass_vase_01: [1200, 192], brass_vase_03: [500, 128], brass_candleholders: [2000, 128], tea_set_01: [3000, 256], wicker_basket_01: [2200, 256], wicker_basket_02: [2200, 256], wooden_crate_01: [1200, 320], wooden_crate_02: [1000, 320],
  wine_barrel_01: [1500, 256], food_apple_01: [260, 128], lemon: [220, 128], food_pears_asian_01: [500, 128], jug_01: [600, 128], wooden_bucket_01: [900, 192], vintage_suitcase: [2000, 256], cardboard_box_01: [900, 320], hand_truck: [1800, 256], treasure_chest: [2500, 256],
  book_encyclopedia_set_01: [2200, 192], desk_lamp_arm_01: [1800, 192], vintage_telephone_wall_clock: [2500, 256], marble_bust_01: [2500, 256], ArmChair_01: [1800, 256], dining_chair_02: [1800, 192], WoodenTable_01: [700, 256], SchoolDesk_01: [2000, 256], SchoolChair_01: [1600, 192],
  standing_chalkboard_01: [1200, 256], hand_plane_no4: [1500, 192], wooden_hammer_01: [500, 128], handsaw_wood: [600, 192], spinning_wheel_01: [3500, 256], vintage_wooden_drawer_01: [1500, 256], GothicCabinet_01: [2500, 256], pliers: [700, 128], bench_vice_01: [1200, 192], gate_latch_01: [1000, 192],
  drill_press_01: [3000, 256], vintage_hand_drill: [1400, 192], ornate_mirror_01: [2200, 256], postcard_set_01: [800, 384], stationery_supplies: [1000, 256], magnifying_glass_01: [800, 128], vintage_microscope: [2200, 192], filmstrip_projector_8mm: [3200, 256], industrial_wall_lamp: [1200, 128],
  potted_plant_04: [2200, 192], Lantern_01: [2400, 192], standing_picture_frame_01: [700, 128], wooden_bookshelf_worn: [2000, 256], wooden_display_shelves_01: [1200, 192], vintage_pocket_watch: [900, 128], round_spectacles: [900, 64], russian_food_cans_01: [500, 128], oil_tin: [500, 192],
  throw_pillows_01: [1000, 192], wooden_stool_01: [1400, 192], wall_clock: [900, 192], dutch_ship_medium: [6000, 256], side_table_01: [800, 192], horse_statue_01: [1200, 128],
};
const W = 2048, tiles = [], props = [];
for (const [id, [goal, size]] of Object.entries(wanted)) {
  const doc = await io.read(`refs/shops/src/models/${id}/scene.gltf`);
  const mats = new Map(), pos = [], nor = [], uv = [], tile = [], idx = [];
  let total = 0;
  const list = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    for (const p of mesh.listPrimitives()) { if (p.getMaterial().getAlphaMode() === "BLEND") continue; const n = p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount(); total += n / 3; list.push([node, p, n]); }
  }
  for (const [node, p] of list) {
    const m = node.getWorldMatrix(), P = p.getAttribute("POSITION"), N = p.getAttribute("NORMAL"), U = p.getAttribute("TEXCOORD_0"), mat = p.getMaterial();
    if (!mats.has(mat)) {
      const t = { id, size, mat, x: 0, y: 0, glass: mat.getAlphaMode() === "BLEND" };
      mats.set(mat, t); tiles.push(t);
    }
    let I = p.getIndices() ? Uint32Array.from(p.getIndices().getArray()) : Uint32Array.from({ length: P.getCount() }, (_, i) => i);
    const f = Float32Array.from({ length: P.getCount() * 3 }), a = [];
    for (let i = 0; i < P.getCount(); i++) { P.getElement(i, a); f.set(a, i * 3); }
    const want = Math.max(24, Math.floor(((I.length / 3) * Math.min(1, goal / total)))) * 3;
    if (want < I.length) {
      const at = new Float32Array(P.getCount() * 5), b = [], c = [];
      for (let i = 0; i < P.getCount(); i++) { N.getElement(i, b); U.getElement(i, c); at.set([b[0] * 0.3, b[1] * 0.3, b[2] * 0.3, c[0], c[1]], i * 5); }
      let r = MeshoptSimplifier.simplifyWithAttributes(I, f, 3, at, 5, [1, 1, 1, 1, 1], null, want, 0.2, ["Permissive"])[0];
      if (r.length > want * 1.35) r = MeshoptSimplifier.simplifySloppy(r, f, 3, null, want, 0.2)[0];
      I = r;
    }
    const map = new Map(), q = [];
    const nm = [m[0], m[1], m[2], m[4], m[5], m[6], m[8], m[9], m[10]], det = nm[0] * (nm[4] * nm[8] - nm[5] * nm[7]) - nm[3] * (nm[1] * nm[8] - nm[2] * nm[7]) + nm[6] * (nm[1] * nm[5] - nm[2] * nm[4]);
    const s2 = [0, 3, 6].map((k) => 1 / (nm[k] ** 2 + nm[k + 1] ** 2 + nm[k + 2] ** 2));
    for (const i of I) {
      if (!map.has(i)) {
        map.set(i, pos.length / 3);
        P.getElement(i, q); pos.push(m[0] * q[0] + m[4] * q[1] + m[8] * q[2] + m[12], m[1] * q[0] + m[5] * q[1] + m[9] * q[2] + m[13], m[2] * q[0] + m[6] * q[1] + m[10] * q[2] + m[14]);
        N.getElement(i, q);
        const v = [0, 1, 2].map((r) => nm[r] * q[0] * s2[0] + nm[r + 3] * q[1] * s2[1] + nm[r + 6] * q[2] * s2[2]), l = Math.hypot(...v) || 1;
        nor.push(v[0] / l, v[1] / l, v[2] / l);
        U.getElement(i, q); uv.push(q[0], q[1]); tile.push(mats.get(mat));
      }
      idx.push(map.get(i));
    }
    if (det < 0) for (let k = idx.length - I.length; k < idx.length; k += 3) [idx[k], idx[k + 1]] = [idx[k + 1], idx[k]];
  }
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < pos.length; i++) { lo[i % 3] = Math.min(lo[i % 3], pos[i]); hi[i % 3] = Math.max(hi[i % 3], pos[i]); }
  props.push({ id, pos, nor, uv, tile, idx, lo, hi });
  console.log(id, total | 0, "->", idx.length / 3, "verts", pos.length / 3, "uv", Math.min(...uv).toFixed(2), Math.max(...uv).toFixed(2), [...mats.values()].map((t) => t.glass).join());
}
tiles.sort((a, b) => b.size - a.size);
let x = 0, y = 0, row = 0;
for (const t of tiles) { if (x + t.size > W) { x = 0; y += row; row = 0; } t.x = x; t.y = y; x += t.size; row = Math.max(row, t.size); }
const H = Math.ceil((y + row) / 256) * 256;
console.log("atlas", W, H, tiles.length);
const pad = 3, layers = { color: [], normal: [], arm: [] };
const solid = (r, g, b) => sharp({ create: { width: 8, height: 8, channels: 3, background: { r, g, b } } });
const to8 = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
for (const t of tiles) {
  const m = t.mat, f = m.getBaseColorFactor(), n = t.size - pad * 2;
  const load = (tex) => (tex ? sharp(Buffer.from(tex.getImage())).removeAlpha() : null);
  const put = async (img, k) => layers[k].push({ input: await sharp(await img.resize(n, n, { fit: "fill" }).png().toBuffer()).extend({ top: pad, bottom: pad, left: pad, right: pad, extendWith: "copy" }).png().toBuffer(), left: t.x, top: t.y });
  let c = load(m.getBaseColorTexture());
  c = c ? c : solid(to8(f[0]), to8(f[1]), to8(f[2]));
  await put(c, "color");
  await put(load(m.getNormalTexture()) ?? solid(128, 128, 255), "normal");
  await put(load(m.getMetallicRoughnessTexture()) ?? solid(255, Math.round(m.getRoughnessFactor() * 255), Math.round(m.getMetallicFactor() * 255)), "arm");
}
mkdirSync("public/shops/goods", { recursive: true });
for (const [k, l] of Object.entries(layers)) {
  const flat = await sharp({ create: { width: W, height: H, channels: 3, background: k === "normal" ? "#8080ff" : "#888" } }).composite(l).png().toBuffer();
  const s = k === "arm" ? 2 : 1;
  await sharp(flat).resize(W / s, H / s).webp({ quality: k === "normal" ? 84 : 80 }).toFile(`public/shops/goods/${k}.webp`);
}
const index = {}, chunks = [];
let at = 0;
const push = (a) => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength); const o = at; chunks.push(b); at += b.length; const r = (4 - (at % 4)) % 4; if (r) { chunks.push(Buffer.alloc(r)); at += r; } return o; };
for (const p of props) {
  const n = p.pos.length / 3, size = p.hi.map((h, i) => h - p.lo[i]);
  const mid = [(p.lo[0] + p.hi[0]) / 2, p.lo[1], (p.lo[2] + p.hi[2]) / 2];
  const P = new Uint16Array(n * 3), N = new Int8Array(n * 3), U = new Uint16Array(n * 2);
  for (let i = 0; i < n * 3; i++) { P[i] = Math.round(((p.pos[i] - p.lo[i % 3]) / (size[i % 3] || 1)) * 65535); N[i] = Math.round(p.nor[i] * 127); }
  for (let i = 0; i < n; i++) {
    const t = p.tile[i], m = t.size - pad * 2, w = (v) => (v >= -0.001 && v <= 1.001 ? Math.min(1, Math.max(0, v)) : v - Math.floor(v));
    U[i * 2] = Math.round(((t.x + pad + w(p.uv[i * 2]) * m) / W) * 65535);
    U[i * 2 + 1] = Math.round(((t.y + pad + w(p.uv[i * 2 + 1]) * m) / H) * 65535);
  }
  index[p.id] = { n, k: p.idx.length, lo: p.lo.map((v, i) => +(v - mid[i]).toFixed(4)), size: size.map((v) => +v.toFixed(4)), p: push(P), q: push(N), u: push(U), i: push(Uint16Array.from(p.idx)) };
}
writeFileSync("public/shops/goods/goods.bin", Buffer.concat(chunks));
writeFileSync("public/shops/goods/goods.json", JSON.stringify(index));
console.log("bytes", at);
