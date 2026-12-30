import { pull } from "../../core/files";
import { LOOK } from "../../core/look";

const recording = new URLSearchParams(location.search).has("record");
export const made = new Map<string, Uint8Array>();

const known = await (async () => {
  const all = new Map<string, Uint8Array>();
  if (recording) return all;
  try {
    const r = await pull(LOOK ? "ride/shops-shade.pack" : "shops/shade.bin");
    if (!r.ok || !r.body) return all;
    const bytes = new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());
    const view = new DataView(bytes.buffer), size = view.getUint32(0, true);
    let at = 4 + size;
    for (const [id, n] of JSON.parse(new TextDecoder().decode(bytes.subarray(4, at))) as [string, number][]) {
      const planes = bytes.subarray(at, (at += n)), out = new Uint8Array(n), q = n / 4;
      for (let k = 0; k < 4; k++) for (let i = 0, last = 0; i < q; i++) out[i * 4 + k] = last = (last + planes[k * q + i]) & 255;
      all.set(id, out);
    }
  } catch {
    all.clear();
  }
  return all;
})();

export const recall = (id: string) => known.get(id);
export const record = (id: string, bytes: () => Uint8Array) => { if (recording) made.set(id, bytes()); };
if (recording) (window as unknown as { shade: unknown }).shade = made;

export const digest = () => {
  let a = 0x811c9dc5, b = 0x9747b28c;
  const word = (v: number) => { a = Math.imul(a ^ v, 16777619); b = Math.imul((b ^ v) + (b << 6), 0x5bd1e995) ^ (b >>> 15); };
  const f = new Float32Array(1), i = new Int32Array(f.buffer);
  return {
    word,
    real: (v: number) => { f[0] = v; word(i[0]); },
    reals(list: Float32Array, from: number, to: number) { const w = new Int32Array(list.buffer, list.byteOffset, list.length); for (let k = from; k < to; k++) word(w[k]); },
    end: () => (a >>> 0).toString(36) + (b >>> 0).toString(36),
  };
};
