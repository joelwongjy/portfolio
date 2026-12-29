import { unpack } from "./crate";
import type { Jobs } from "./jobs";

type Late = (typeof LATER)[number];
type Cut<N extends keyof Jobs> = { [K in N]: Promise<Awaited<ReturnType<Jobs[K]>>> };
const LANES = [["road"], ["hub"], ["grove", "moat", "avenue"]] as const, LATER = ["dome", "orbit", "fair", "wood", "beds", "subs", "trail", "jungle", "river"] as const, PATIENCE = 20000;
const lane = (names: readonly (keyof Jobs)[], low: boolean, patience: number) => {
  const waits = new Map<string, { done: (v: unknown) => void; fail: (e: Error) => void }>();
  const here = async (name: keyof Jobs, e: unknown) => { console.warn("built here instead", String(e)); return (await import("./jobs")).jobs[name](low); };
  let worker: Worker | null = null;
  const stop = (e: Error) => { for (const w of waits.values()) w.fail(e); waits.clear(); worker?.terminate(); };
  const slow = setTimeout(() => stop(new Error("took too long")), patience);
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
    worker.postMessage({ names, low, base: document.baseURI });
  } catch (e) { clearTimeout(slow); stop(e as Error); }
  return all;
};
let cut: Cut<Exclude<keyof Jobs, Late>> | null = null, late: Cut<Late> | null = null;
export const quarry = (low: boolean) => (cut ??= Object.fromEntries(LANES.flatMap((names) => lane(names, low, PATIENCE))) as unknown as Cut<Exclude<keyof Jobs, Late>>);
export const later = (low: boolean) => (late ??= Object.fromEntries(lane(LATER, low, PATIENCE * 3)) as unknown as Cut<Late>);
