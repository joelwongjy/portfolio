import { unpack } from "./crate";
import type { Jobs } from "./jobs";

type Cut = { [K in keyof Jobs]: Promise<Awaited<ReturnType<Jobs[K]>>> };
const LANES = [["road"], ["hub"], ["grove", "moat", "avenue"]] as const, PATIENCE = 20000;
const lane = (names: readonly (keyof Jobs)[], low: boolean) => {
  const waits = new Map<string, { done: (v: unknown) => void; fail: (e: Error) => void }>();
  const here = async (name: keyof Jobs, e: unknown) => { console.warn("built here instead", String(e)); return (await import("./jobs")).jobs[name](low); };
  let worker: Worker | null = null;
  const stop = (e: Error) => { for (const w of waits.values()) w.fail(e); waits.clear(); worker?.terminate(); };
  const slow = setTimeout(() => stop(new Error("took too long")), PATIENCE);
  const all = names.map((name) => [name, new Promise<unknown>((done, fail) => waits.set(name, { done, fail })).catch((e) => here(name, e))]);
  try {
    worker = new Worker(new URL("./mason.ts", import.meta.url), { type: "module" });
    worker.onerror = (e) => { e.preventDefault(); clearTimeout(slow); stop(new Error(e.message)); };
    worker.onmessage = ({ data }: MessageEvent<{ name: string; made?: unknown; fault?: string }>) => {
      const w = waits.get(data.name);
      waits.delete(data.name);
      if (data.fault) w?.fail(new Error(data.fault)); else w?.done(unpack(data.made));
      if (!waits.size) { clearTimeout(slow); worker!.terminate(); }
    };
    worker.postMessage({ names, low });
  } catch (e) { clearTimeout(slow); stop(e as Error); }
  return all;
};
let cut: Cut | null = null;
export const quarry = (low: boolean) => (cut ??= Object.fromEntries(LANES.flatMap((names) => lane(names, low))) as unknown as Cut);
