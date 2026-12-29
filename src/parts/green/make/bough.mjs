import sharp from "sharp";

const root = new URL("../../../../public/green/", import.meta.url).pathname, S = 2048, C = 512, N = 1024;
const raw = async (f, n) => (await sharp(root + f).ensureAlpha().raw().toBuffer({ resolveWithObject: true })).data;
const [leaf, bump] = [await raw("leaves.webp"), await raw("leaves_n.webp")], side = Math.sqrt(bump.length / 4);
let seed = 7; const r = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const rgb = new Float32Array(N * N * 3), nor = new Float32Array(N * N * 2), al = new Float32Array(N * N);
const paste = (cell, sx, sy, x, y, turn, long, shade, hue) => {
  const c = Math.cos(turn), s = Math.sin(turn), k = C / long, flip = r() < 0.5 ? -1 : 1;
  for (let j = Math.floor(y - long * 1.1); j < y + long * 1.1; j++) for (let i = Math.floor(x - long * 1.1); i < x + long * 1.1; i++) {
    if (i < sx + 3 || j < sy + 3 || i >= sx + C - 3 || j >= sy + C - 3) continue;
    let a = 0, R = 0, G = 0, B = 0, nx = 0, ny = 0;
    for (let q = 0; q < 9; q++) {
      const dx = i + ((q % 3) - 1) / 3 - x, dy = j + (Math.floor(q / 3) - 1) / 3 - y, u = C / 2 + (dx * c + dy * s) * k * flip, v = C - 2 + (-dx * s + dy * c) * k;
      if (u < 2 || v < 2 || u >= C - 2 || v >= C - 2) continue;
      const X = (cell % 4) * C + Math.floor(u), Y = Math.floor(cell / 4) * C + Math.floor(v), p = (Y * S + X) * 4, w = leaf[p + 3] / 255, b = (Math.floor((Y * side) / S) * side + Math.floor((X * side) / S)) * 4;
      a += w; R += leaf[p] * w; G += leaf[p + 1] * w; B += leaf[p + 2] * w;
      const mx = (bump[b] / 127.5 - 1) * flip, my = -(bump[b + 1] / 127.5 - 1); nx += (mx * c - my * s) * w; ny += (mx * s + my * c) * w;
    }
    if (a < 0.01) continue;
    const o = j * N + i, f = a / 9;
    [R * hue[0], G * hue[1], B * hue[2]].forEach((v, q) => { rgb[o * 3 + q] = rgb[o * 3 + q] * (1 - f) + (v / a) * shade * f; });
    nor[o * 2] = nor[o * 2] * (1 - f) + (nx / a) * f; nor[o * 2 + 1] = nor[o * 2 + 1] * (1 - f) + (ny / a) * f; al[o] = al[o] + (1 - al[o]) * f;
  }
};
const stick = (x0, y0, x1, y1, w0, w1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2); for (let t = 0; t <= n; t++) { const f = t / n, x = x0 + (x1 - x0) * f, y = y0 + (y1 - y0) * f, w = w0 + (w1 - w0) * f; for (let j = Math.floor(y - w - 1); j <= y + w + 1; j++) for (let i = Math.floor(x - w - 1); i <= x + w + 1; i++) { const a = Math.min(1, Math.max(0, w + 0.5 - Math.hypot(i - x, j - y))), o = j * N + i; if (a <= al[o] * 0.999 || j < 0 || j >= N) continue; rgb.set([58, 46, 34], o * 3); al[o] = a; } } };
for (let cell = 0; cell < 4; cell++) {
  const sx = (cell % 2) * C, sy = (cell >> 1) * C, spine = [], sprigs = [], lean = (r() - 0.5) * 0.5;
  for (let i = 0; i <= 10; i++) { const f = i / 10; spine.push([sx + C / 2 + Math.sin(f * 2.6 + cell) * 16 * f + lean * 90 * f * f, sy + C - 4 - f * 350]); }
  for (let i = 1; i <= 10; i++) stick(...spine[i - 1], ...spine[i], 4 - i * 0.28, 3.7 - i * 0.28);
  for (let i = 1; i <= 10; i++) {
    const f = i / 10, way = i % 2 ? 1 : -1;
    for (const lat of i === 10 ? [0] : r() < 0.4 ? [way, -way] : [way]) {
      const a = lat * (1.15 - f * 0.5 + (r() - 0.5) * 0.3), long = (lat ? 40 + 132 * Math.sin(Math.min(1, f + 0.22) * 2.5) * (0.6 + r() * 0.5) : 75), [x, y] = spine[i], ex = x + Math.sin(a) * long, ey = y - Math.cos(a) * long;
      stick(x, y, ex, ey, 2, 1);
      const n = Math.max(1, Math.round(long / 62));
      for (let q = 1; q <= n; q++) { const g = q / n, px = x + (ex - x) * g, py = y + (ey - y) * g; for (const t of q === n ? [0, (r() - 0.5) * 1.6] : [r() < 0.5 ? 0.85 : -0.85]) sprigs.push([px, py, a + t + (r() - 0.5) * 0.5, 108 + r() * 46]); }
    }
  }
  sprigs.map((s) => [r(), s]).sort((a, b) => a[0] - b[0]).forEach(([, [x, y, a, l]], i, all) => { const f = i / all.length, w = r() - 0.5; paste(Math.floor(r() * 4), sx, sy, x, y, a, l, 0.62 + 0.42 * f, [1 + w * 0.16, 1, 1 - w * 0.2]); });
  console.log(cell, sprigs.length);
}
const mean = [0, 0, 0]; let total = 0; for (let o = 0; o < N * N; o++) { total += al[o]; for (let q = 0; q < 3; q++) mean[q] += rgb[o * 3 + q] * (al[o] > 0.5 ? al[o] : 0); }
const out = Buffer.alloc(N * N * 4), low = Buffer.alloc(N * N * 3);
for (let o = 0; o < N * N; o++) {
  const a = al[o], x = nor[o * 2], y = -nor[o * 2 + 1];
  for (let q = 0; q < 3; q++) out[o * 4 + q] = Math.min(255, a > 0.02 ? rgb[o * 3 + q] / a * Math.min(1, a) + (mean[q] / total) * (1 - Math.min(1, a)) : mean[q] / total);
  out[o * 4 + 3] = Math.round(a * 255); low[o * 3] = 127.5 + x * 127; low[o * 3 + 1] = 127.5 + y * 127; low[o * 3 + 2] = 127.5 + Math.sqrt(Math.max(0, 1 - x * x - y * y)) * 127;
}
await sharp(out, { raw: { width: N, height: N, channels: 4 } }).webp({ quality: 74, alphaQuality: 85, exact: true, effort: 6 }).toFile(`${root}bough.webp`);
await sharp(low, { raw: { width: N, height: N, channels: 3 } }).resize(512).webp({ quality: 70, effort: 6 }).toFile(`${root}bough_n.webp`);
console.log("cover", (total / N / N).toFixed(2));
