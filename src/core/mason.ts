import { pack } from "./crate";
import { jobs, type Jobs } from "./jobs";

const post = self as unknown as { onmessage: (e: MessageEvent<{ names: (keyof Jobs)[]; low: boolean }>) => void; postMessage: (m: unknown, move?: Transferable[]) => void };
post.onmessage = async ({ data }) => {
  for (const name of data.names) {
    try {
      const move = new Set<ArrayBuffer>(), made = pack(await jobs[name](data.low), move);
      post.postMessage({ name, made }, [...move]);
    } catch (e) { post.postMessage({ name, fault: String(e) }); }
  }
};
