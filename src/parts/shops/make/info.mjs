import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { readdirSync } from "node:fs";
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const id of readdirSync("refs/shops/src/models")) {
  const d = await io.read(`refs/shops/src/models/${id}/scene.gltf`);
  let tris = 0, lo = [9, 9, 9], hi = [-9, -9, -9], u = [9, 9, -9, -9];
  const mats = new Set();
  for (const n of d.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const t = n.getWorldTranslation(); for (const p of m.listPrimitives()) { tris += (p.getIndices()?.getCount() ?? p.getAttribute("POSITION").getCount()) / 3; mats.add(p.getMaterial()?.getName()); const a = p.getAttribute("POSITION"), v = a.getMin([]), w = a.getMax([]); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], v[i] + t[i]); hi[i] = Math.max(hi[i], w[i] + t[i]); } const q = p.getAttribute("TEXCOORD_0"); if (q) { const a = q.getMin([]), b = q.getMax([]); u = [Math.min(u[0], a[0]), Math.min(u[1], a[1]), Math.max(u[2], b[0]), Math.max(u[3], b[1])]; } } }
  console.log(id, tris | 0, "mats", mats.size, "nodes", d.getRoot().listNodes().length, "size", hi.map((h, i) => (h - lo[i]).toFixed(2)).join("x"), "uv", u.map((x) => x.toFixed(1)).join(","));
}
