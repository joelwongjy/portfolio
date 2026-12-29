import * as T from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

import { pull } from "../../core/files";
import { carve } from "../stations/carve";
import data from "./parts.json";
import { kept, moved } from "./ring";

const INSIDE = [16, 49, 50];
const fetched = async (url: string) => { const r = await pull(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return r.arrayBuffer(); };

export const unpack = async () => {
  await MeshoptDecoder.ready;
  const raw = new Uint8Array(await fetched("orbit/parts.bin")), made = new Map<string, T.BufferGeometry>();
  for (const { name, v, i, at, lo, sp } of data.meshes) {
    const bytes = new Uint8Array(v * 12), index = new Uint8Array(i * 4), view = new DataView(bytes.buffer);
    MeshoptDecoder.decodeVertexBuffer(bytes, v, 12, raw.subarray(at[0], at[0] + at[1]));
    MeshoptDecoder.decodeIndexBuffer(index, i, 4, raw.subarray(at[2], at[2] + at[3]));
    const position = new Float32Array(v * 3), normal = new Int8Array(v * 4), tone = new Uint8Array(v * 4), finish = new Uint8Array(v * 4);
    for (let k = 0; k < v; k++) {
      const o = k * 12, c = data.palette[bytes[o + 9]];
      for (let a = 0; a < 3; a++) {
        position[k * 3 + a] = lo[a] + view.getUint16(o + a * 2, true) * sp;
        normal[k * 4 + a] = view.getInt8(o + 6 + a) * 4;
        tone[k * 4 + a] = Math.sqrt(c[a]) * 255;
      }
      tone[k * 4 + 3] = bytes[o + 10] * 15;
      finish[k * 4] = c[3] * 255;
      finish[k * 4 + 1] = c[4] * 255;
      finish[k * 4 + 2] = bytes[o + 11] * 17;
    }
    const g = new T.BufferGeometry(), all = new Uint32Array(index.buffer), of = (k: number) => bytes[k * 12 + 9];
    const pick = (fn: (c: number, x: number, y: number, z: number) => boolean) => {
      const out: number[] = [];
      for (let k = 0; k < all.length; k += 3) {
        const [a, b, c] = [all[k], all[k + 1], all[k + 2]], mean = (o: number) => (position[a * 3 + o] + position[b * 3 + o] + position[c * 3 + o]) / 3;
        if (fn(of(a), mean(0), mean(1), mean(2))) out.push(a, b, c);
      }
      return new Uint32Array(out);
    };
    if (name.startsWith("ground")) for (let k = 0; k < v; k++) { if (of(k) === 25) tone[k * 4 + 3] = 215; if (of(k) === 23) tone[k * 4 + 3] = Math.max(150, tone[k * 4 + 3]); }
    if (name.startsWith("props")) for (let k = 0; k < v; k++) { const [dx, dz] = moved(position[k * 3], position[k * 3 + 2]); position[k * 3] += dx; position[k * 3 + 2] += dz; }
    if (name.startsWith("stage")) for (let k = 0; k < v; k++) {
      const [x, y, z] = position.subarray(k * 3);
      if (![28, 37, 38].includes(of(k)) || x > -9.3 || y < 4.9 || z < -1.5 || z > 1) continue;
      position[k * 3] = x > -10.55 ? -9.3 + (x + 9.3) * 1.136 : -10.72 + (x + 10.55) * 0.815;
      position[k * 3 + 2] = (z + 0.26) * 0.9 - 0.14;
    }
    if (name.startsWith("rocket")) for (let k = 0; k < v; k++) if (of(k) === 11 && position[k * 3 + 2] > 0.87) tone.set([62, 66, 108], k * 4);
    g.setAttribute("position", new T.BufferAttribute(position, 3));
    g.setAttribute("normal", new T.BufferAttribute(normal, 4, true));
    g.setAttribute("tone", new T.BufferAttribute(tone, 4, true));
    g.setAttribute("finish", new T.BufferAttribute(finish, 4, true));
    g.setIndex(new T.BufferAttribute(name.startsWith("ground") ? pick((c, x, y, z) => kept(name, c, x, y, z)) : all, 1));
    made.set(name, g);
    if (name.startsWith("rocket")) {
      const hull = g.clone();
      hull.setIndex(new T.BufferAttribute(pick((c, x, y, z) => !(INSIDE.includes(c) && z < 0.9) && !(c === 10 && y > 0.3 && Math.abs(z) < 0.6)), 1));
      made.set(name.replace("rocket", "hull"), hull);
    }
  }
  for (const n of ["stage0", "stage1"]) made.set(n, carve(made.get(n)!));
  return Object.fromEntries(made);
};
