// Unpack the first-person scooter's model so Blender's Python can measure and reuse it: node dump.mjs scooter.glb outdir
import { NodeIO } from "@gltf-transform/core"; import { ALL_EXTENSIONS } from "@gltf-transform/extensions"; import { dequantize } from "@gltf-transform/functions"; import { MeshoptDecoder } from "meshoptimizer"; import fs from "fs";
await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
const d = await io.read(process.argv[2]), out = process.argv[3]; await d.transform(dequantize());
for (const n of d.getRoot().listNodes()) {
  const m = n.getMesh(); if (!m) continue; const p = m.listPrimitives()[0], M = n.getWorldMatrix(), P = p.getAttribute("POSITION"), N = p.getAttribute("NORMAL"), U = p.getAttribute("TEXCOORD_0"), c = P.getCount(), a = new Float32Array(c * 8), e = [];
  for (let i = 0; i < c; i++) { const v = P.getElement(i, e).slice(); for (let k = 0; k < 3; k++) a[i * 8 + k] = M[k] * v[0] + M[4 + k] * v[1] + M[8 + k] * v[2] + M[12 + k]; N.getElement(i, e).slice(0, 3).forEach((x, k) => (a[i * 8 + 3 + k] = x)); if (U) U.getElement(i, e).slice(0, 2).forEach((x, k) => (a[i * 8 + 6 + k] = x)); }
  fs.writeFileSync(`${out}/${n.getName()}.v`, a); fs.writeFileSync(`${out}/${n.getName()}.i`, new Uint32Array(p.getIndices().getArray()));
}
