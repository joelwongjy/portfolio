// One hand of the picture press: fetches a WebP file, unpacks it with press.wasm (built from press.c) and hands back finished texture blocks.
import type { Order, Print } from "./index";
type Tool = { memory: WebAssembly.Memory; take(n: number): number; give(p: number): void; make(file: number, len: number, kind: number, srgb: number, flip: number, skip: number, plan: number): number; _initialize?(): void };
const here = self as unknown as { onmessage: (e: MessageEvent) => void; postMessage(m: unknown, move?: Transferable[]): void };
let tool: Promise<Tool>;
const fetched = async (url: string) => { for (let i = 0; ; i++) try { const r = await fetch(url); if (!r.ok) throw new Error(`${r.status} ${url}`); return await r.arrayBuffer(); } catch (e) { if (i > 1) throw e; await new Promise((done) => setTimeout(done, 300 * (i + 1))); } };
here.onmessage = ({ data }: MessageEvent<{ code: ArrayBuffer } | Order>) => {
  if ("code" in data) { tool = WebAssembly.instantiate(data.code, { wasi_snapshot_preview1: new Proxy({}, { get: () => () => 0 }) }).then(({ instance }) => { const t = instance.exports as unknown as Tool; t._initialize?.(); return t; }); tool.catch(() => {}); return; }
  void (async () => {
    const { id, url, kind, srgb, flip, skip, plan } = data;
    try {
      const file = await fetched(url), t = await tool, at = t.take(file.byteLength), p = plan ? t.take(48) : 0;
      new Uint8Array(t.memory.buffer).set(new Uint8Array(file), at);
      if (plan) new Int32Array(t.memory.buffer, p, 12).set(plan);
      const r = t.make(at, file.byteLength, kind, +srgb, +flip, skip, p) >>> 0;
      t.give(at); if (p) t.give(p);
      if (!r) throw new Error(`cannot unpack ${url}`);
      const [w, h, n, size, out, , , solid] = new Uint32Array(t.memory.buffer, r, 8), levels = Array.from({ length: n }, (_, i) => [...new Uint32Array(t.memory.buffer, r + 32 + i * 16, 4)]);
      const blocks = t.memory.buffer.slice(out, out + size), mark = [...new Uint8Array(t.memory.buffer, r + 20, 8)];
      t.give(out);
      here.postMessage({ id, w, h, levels, blocks, mark, solid: !!solid } satisfies Print, [blocks]);
    } catch (e) { here.postMessage({ id, fault: String(e) }); }
  })();
};
