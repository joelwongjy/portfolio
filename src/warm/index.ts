import { file } from "../core/files";

export const DENSITY = [1.28, 1.12, 1.0, 0.94, 0.8, 0.68];

export const lean = (level = 2) => {
  const query = new URLSearchParams(location.search);
  return (Number(query.get("bias") ?? 0) + 0.95 * Math.log2(Math.min(0.9, DENSITY[level] / Math.min(devicePixelRatio, 2)))).toFixed(5);
};

export const stoke = () => {
  try {
    const w = new Worker(new URL("./stoker.ts", import.meta.url), { type: "module" }), timer = new URLSearchParams(location.search).has("timer");
    let finish = () => {}, pace = 2;
    const fire = { cold: false, over: new Promise<void>((done) => { finish = done; }), go: () => w.postMessage({}), pace(n: number) { if (n !== pace) w.postMessage({ pace: (pace = n) }); } };
    w.onerror = (e) => { e.preventDefault(); finish(); };
    w.onmessage = ({ data }) => {
      if (data.cold) fire.cold = true;
      if (data.over) finish();
      if (timer) performance.mark(`warm ${JSON.stringify(data)}`);
    };
    w.postMessage({ url: new URL(file("warm.bin"), document.baseURI).href, bias: lean() });
    return fire;
  } catch {}
};
