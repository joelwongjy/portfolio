import { file } from "../core/files";

export const DENSITY = [1.28, 1.12, 1.0, 0.94, 0.8, 0.68];

export const lean = (level = 2) => {
  const query = new URLSearchParams(location.search);
  return (Number(query.get("bias") ?? 0) + 0.95 * Math.log2(Math.min(0.9, DENSITY[level] / Math.min(devicePixelRatio, 2)))).toFixed(5);
};

export const stoke = () => {
  try {
    const w = new Worker(new URL("./stoker.ts", import.meta.url), { type: "module" });
    w.onerror = (e) => e.preventDefault();
    if (new URLSearchParams(location.search).has("timer")) w.onmessage = (e) => performance.mark(`warm ${JSON.stringify(e.data)}`);
    w.postMessage({ url: new URL(file("warm.bin"), document.baseURI).href, bias: lean() });
    return () => w.postMessage({});
  } catch {}
};
