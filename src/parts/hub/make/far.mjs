import { readFileSync, writeFileSync } from "node:fs";
import { MeshoptSimplifier } from "meshoptimizer";
await MeshoptSimplifier.ready;
const file = readFileSync("public/hub/statue.bin"), data = file.buffer.slice(file.byteOffset, file.byteOffset + file.length), head = new DataView(data), n = head.getUint32(0, true), m = head.getUint32(4, true);
const p = Float32Array.from(new Int16Array(data, 8, n * 3), (v) => v / 8000), i = Uint32Array.from(new Uint16Array(data, 8 + n * 6, m));
const [out, err] = MeshoptSimplifier.simplify(i, p, 3, 2600 * 3, 0.05, []);
writeFileSync("public/hub/statue-far.bin", Buffer.from(Uint16Array.from(out).buffer));
console.log(out.length / 3, err);
