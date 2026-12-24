import sharp from "sharp";

const SRC = process.env.SCANS ?? "refs/scans/", N = 2048;
let seed = 23;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const noise = (cells) => {
  const g = Float32Array.from({ length: cells * cells }, rnd);
  return (x, y) => {
    x = (((x % 1) + 1) % 1) * cells; y = (((y % 1) + 1) % 1) * cells;
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), at = (a, b) => g[(b % cells) * cells + (a % cells)];
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
  };
};
const blur = async (src, n, sigma) => {
  const px = Buffer.from(Uint8Array.from(src, (v) => clamp(v) * 255)), pad = Math.ceil(sigma * 3);
  const ext = await sharp(px, { raw: { width: n, height: n, channels: 1 } }).extend({ top: pad, bottom: pad, left: pad, right: pad, extendWith: "repeat" }).raw().toBuffer({ resolveWithObject: true });
  const b = await sharp(ext.data, { raw: ext.info }).blur(sigma).extract({ left: pad, top: pad, width: n, height: n }).extractChannel(0).raw().toBuffer();
  return Float32Array.from(b, (v) => v / 255);
};
const scan = async (file, box) => {
  if (!box) return sharp(SRC + file).resize(N, N).removeAlpha().raw().toBuffer();
  const lap = Math.round(N / 5), n = N + lap, { left, top, side } = box, px = await sharp(SRC + file).extract({ left, top, width: side, height: side }).resize(n, n).removeAlpha().raw().toBuffer(), out = Buffer.alloc(N * N * 3);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const w = box.wave(x / N, y / N) * 0.5, a = x < lap ? 1 - step(0.3, 0.34, x / lap - w + 0.25 * 0.5) : 0, b = y < lap ? 1 - step(0.3, 0.34, y / lap - w + 0.25 * 0.5) : 0, i = (y * N + x) * 3;
    const at = (u, v, c) => px[(v * n + u) * 3 + c];
    for (let c = 0; c < 3; c++) out[i + c] = (at(x, y, c) * (1 - a) + (a ? at(x + N, y, c) * a : 0)) * (1 - b) + (b ? (at(x, y + N, c) * (1 - a) + (a ? at(x + N, y + N, c) * a : 0)) * b : 0);
  }
  return out;
};
const lum = (px, i) => (px[i * 3] * 0.3 + px[i * 3 + 1] * 0.55 + px[i * 3 + 2] * 0.15) / 255;
const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const save = (px, name, q, alpha) => sharp(px, { raw: { width: N, height: N, channels: 4 } }).webp({ quality: q, alphaQuality: alpha, smartSubsample: true }).toFile(`public/${name}.webp`).then((r) => console.log(name, Math.round(r.size / 1024) + "K"));

const grit = async () => {
  const box = { left: 700, top: 900, side: 3900, wave: noise(26) }, col = await scan("asphalt_floor_diff_8k.jpg", box), nor = await scan("asphalt_floor_nor_gl_8k.jpg", box);
  const l = Float32Array.from({ length: N * N }, (_, i) => lum(col, i)), wide = await blur(l, N, 90), out = Buffer.alloc(N * N * 4), warm = Float32Array.from({ length: N * N }, (_, i) => (col[i * 3] - col[i * 3 + 2]) / 255 / Math.max(0.08, l[i]));
  const hue = mean(warm), mx = [0, 1].map((c) => { let s = 0; for (let i = c; i < nor.length; i += 3) s += nor[i]; return (s / nor.length) * 3; });
  for (let i = 0; i < N * N; i++) {
    out[i * 4] = clamp((nor[i * 3] - mx[0]) / 255 * 1.5 + 0.5) * 255; out[i * 4 + 1] = clamp((nor[i * 3 + 1] - mx[1]) / 255 * 1.5 + 0.5) * 255;
    out[i * 4 + 2] = clamp(0.5 * l[i] / wide[i]) * 255; out[i * 4 + 3] = clamp((warm[i] - hue) * 0.9 + 0.5) * 255;
  }
  await save(out, "road/grit", 72, 30);
};
const paint = async () => {
  const col = await scan("wood_peeling_paint_weathered_diff_4k.jpg"), nor = await scan("wood_peeling_paint_weathered_nor_gl_4k.jpg");
  const l = Float32Array.from({ length: N * N }, (_, i) => lum(col, i)), bare = Float32Array.from({ length: N * N }, (_, i) => step(0.02, 0.3, (col[i * 3] - col[i * 3 + 2]) / 255 / Math.max(0.05, l[i]) - 0.1));
  const near = await blur(bare, N, 5), far = await blur(bare, N, 42), wide = await blur(l, N, 14), out = Buffer.alloc(N * N * 4);
  const mx = [0, 1].map((c) => { let s = 0; for (let i = c; i < nor.length; i += 3) s += nor[i]; return (s / nor.length) * 3; });
  for (let i = 0; i < N * N; i++) {
    const calm = 1 - 0.6 * near[i];
    out[i * 4] = clamp((nor[i * 3] - mx[0]) / 255 * calm + 0.5) * 255; out[i * 4 + 1] = clamp((nor[i * 3 + 1] - mx[1]) / 255 * calm + 0.5) * 255;
    out[i * 4 + 2] = clamp(0.5 + (l[i] / wide[i] - 1) * 0.5 * (1 - near[i]) ** 3) * 255; out[i * 4 + 3] = clamp(bare[i] * 0.4 + near[i] * 0.3 + far[i] * 0.45) * 255;
  }
  await save(out, "shops/tex/paint", 76, 70);
};
const plaster = async () => {
  const col = await scan("painted_plaster_wall_diff_4k.jpg"), nor = await scan("painted_plaster_wall_nor_gl_4k.jpg"), l = Float32Array.from({ length: N * N }, (_, i) => lum(col, i)), m = mean(l), out = Buffer.alloc(N * N * 4), wide = await blur(l, N, 60);
  for (let i = 0; i < N * N; i++) { out[i * 4] = nor[i * 3]; out[i * 4 + 1] = nor[i * 3 + 1]; out[i * 4 + 2] = clamp(0.5 + (l[i] / wide[i] - 1) * 1.5 + (wide[i] / m - 1) * 0.2) * 255; out[i * 4 + 3] = 255; }
  await save(out, "shops/tex/plaster", 76, 10);
};
const jobs = { grit, paint, plaster };
for (const n of process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(jobs)) await jobs[n]();
