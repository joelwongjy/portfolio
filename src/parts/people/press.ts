export {};
const post = self as unknown as { onmessage: (e: MessageEvent<{ id: number; urls: [string, string] }>) => void; postMessage: (m: unknown, move?: Transferable[]) => void };

const plate = async (url: string) => {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  const map = await createImageBitmap(await r.blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), [w, h] = [map.width, map.height];
  const pen = new OffscreenCanvas(w, h).getContext("2d", { willReadFrequently: true })!;
  pen.drawImage(map, 0, 0);
  map.close();
  const px = new Uint32Array(pen.getImageData(0, 0, w, h).data.buffer), out = new Uint8Array(w * h);
  for (let i = 0; i < out.length; i++) out[i] = px[i];
  return { w, out };
};
const ladder = (top: Uint8Array, w: number, n: number) => {
  const list = [top];
  for (let s = w; s > 1; s >>= 1) {
    const from = list[list.length - 1], half = s >> 1, to = new Uint8Array(half * half * n);
    for (let y = 0; y < half; y++) for (let x = 0; x < half; x++) for (let k = 0; k < n; k++) {
      const a = (y * 2 * s + x * 2) * n + k, b = a + s * n;
      to[(y * half + x) * n + k] = (from[a] + from[a + n] + from[b] + from[b + n] + 2) >> 2;
    }
    list.push(to);
  }
  return list;
};

post.onmessage = async ({ data }) => {
  try {
    const [tone, bump] = await Promise.all(data.urls.map(plate)), n = bump.w * bump.w, both = new Uint8Array(n * 2);
    for (let i = 0; i < n; i++) { both[i * 2] = bump.out[i]; both[i * 2 + 1] = bump.out[n + i]; }
    const made = { id: data.id, tones: ladder(tone.out, tone.w, 1), bumps: ladder(both, bump.w, 2) };
    post.postMessage(made, [...made.tones, ...made.bumps].map((a) => a.buffer as ArrayBuffer));
  } catch (e) { post.postMessage({ id: data.id, fault: String(e) }); }
};
