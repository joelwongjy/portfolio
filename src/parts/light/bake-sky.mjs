// The clouds of a photographed sky, taken apart: how bright they are (upper half) and how much they cover (lower half). The blue behind them, the haze and the hour stay the shader's own.
// node src/parts/light/bake-sky.mjs <kloofendal_48d_partly_cloudy_puresky_8k.hdr>   (Poly Haven, CC0)
import { readFileSync } from "fs";
import sharp from "sharp";
const file = readFileSync(process.argv[2]); let at = 0;
const line = () => { const e = file.indexOf(10, at), s = file.toString("latin1", at, e); at = e + 1; return s; };
let l; while ((l = line()) !== ""); const [, H0, , W] = line().split(" ").map((v) => +v || v), H = H0 / 2;
const rgb = [0, 1, 2].map(() => new Float32Array(W * H)), row = new Uint8Array(W * 4);
for (let y = 0; y < H; y++) {
  at += 4;
  for (let c = 0; c < 4; c++) for (let x = 0; x < W;) { let n = file[at++]; if (n > 128) { const v = file[at++]; for (n -= 128; n--;) row[c * W + x++] = v; } else while (n--) row[c * W + x++] = file[at++]; }
  for (let x = 0; x < W; x++) { const s = 2 ** (row[3 * W + x] - 136); for (let c = 0; c < 3; c++) rgb[c][y * W + x] = row[c * W + x] * s; }
}
const lum = (i) => 0.2126 * rgb[0][i] + 0.7152 * rgb[1][i] + 0.0722 * rgb[2][i], step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
// the sun: the brightest place of all
let best = 0, sx = 0, sy = 0; for (let i = 0; i < W * H; i++) if (lum(i) > best) [best, sx, sy] = [lum(i), i % W, (i / W) | 0];
const way = (x, y) => { const a = (x / W) * 2 * Math.PI, e = (1 - y / H) * Math.PI / 2; return [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)]; }, sun = way(sx, sy);
console.log("sun", ((sx / W) * 360).toFixed(1), ((1 - sy / H) * 90).toFixed(1));
// what the open sky looks like at each height and each distance from the sun: the bluest that is found there
const E = 45, S = 36, bins = Array.from({ length: E * S }, () => []);
const where = (x, y) => { const d = way(x, y), a = Math.acos(Math.min(1, d[0] * sun[0] + d[1] * sun[1] + d[2] * sun[2])); return [(1 - y / H) * E, (a / Math.PI) * S, a]; };
for (let y = 2; y < H; y += 5) for (let x = 0; x < W; x += 5) { const i = y * W + x, [e, s] = where(x, y); bins[Math.min(E - 1, e | 0) * S + Math.min(S - 1, s | 0)].push(rgb[0][i] / rgb[2][i]); }
let open = bins.map((b) => (b.length > 30 ? b.sort((p, q) => p - q)[(b.length * 0.06) | 0] : NaN));
for (let k = 0; k < 40; k++) open = open.map((v, i) => { const e = (i / S) | 0, s = i % S; let t = 0, n = 0; for (const [a, b, w] of [[0, 0, 3], [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1]]) { const p = e + a, q = s + b; if (p < 0 || q < 0 || p >= E || q >= S) continue; const u = open[p * S + q]; if (u === u) { t += u * w; n += w; } } return k < 30 && v === v ? v : n ? t / n : NaN; });
const clear = (e, s) => { e = Math.min(E - 1.001, Math.max(0, e - 0.5)); s = Math.min(S - 1.001, Math.max(0, s - 0.5)); const a = e | 0, b = s | 0, u = e - a, v = s - b, g = (p, q) => open[p * S + q]; return (g(a, b) * (1 - u) + g(a + 1, b) * u) * (1 - v) + (g(a, b + 1) * (1 - u) + g(a + 1, b + 1) * u) * v; };
const out = Buffer.alloc(W * H * 2), rings = Array.from({ length: S }, () => []), mask = new Float32Array(W * H), light = new Float32Array(W * H), GLARE = 0.17;
const high = Number(process.env.SUN ?? 26.1);     // how high our own sun stands: nothing hangs in front of it
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, [e, s] = where(x, y), c = clear(e, s); mask[i] = step(0.05, 0.72, (rgb[0][i] / Math.max(rgb[2][i], 1e-6) - c) / Math.max(0.12, 0.96 - c)); light[i] = lum(i); }
// round the photographed sun there is only glare: what lies outside that ring is mirrored into it
const up = [-sun[1] * Math.cos((sx / W) * 2 * Math.PI), Math.cos(Math.asin(sun[1])), -sun[1] * Math.sin((sx / W) * 2 * Math.PI)], side = [-Math.sin((sx / W) * 2 * Math.PI), 0, Math.cos((sx / W) * 2 * Math.PI)], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const old = [mask.slice(), light.slice()];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const [, , a] = where(x, y); if (a > GLARE * 1.25) continue; const d = way(x, y), u = dot(d, side), v = dot(d, up), l = Math.hypot(u, v) || 1e-6, b = 2 * GLARE * 1.25 - a, q = [0, 1, 2].map((k) => sun[k] * Math.cos(b) + ((side[k] * u + up[k] * v) / l) * Math.sin(b)); const X = ((Math.atan2(q[2], q[0]) / (2 * Math.PI)) * W + W) % W | 0, Y = Math.min(H - 1, Math.max(0, (1 - Math.asin(q[1]) / (Math.PI / 2)) * H | 0)), i = y * W + x, j = Y * W + X; mask[i] = old[0][j]; light[i] = old[1][j]; }
for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) { const i = y * W + x; if (mask[i] > 0.8) rings[Math.min(S - 1, where(x, y)[1] | 0)].push(light[i]); }
let ends = rings.map((l) => (l.length > 200 ? (l.sort((p, q) => p - q), [l[(l.length * 0.04) | 0], l[(l.length * 0.97) | 0]]) : null)); for (let i = 0; i < S; i++) ends[i] ??= ends.slice(0, i).reverse().find(Boolean) ?? ends.slice(i).find(Boolean);
for (let k = 0; k < 12; k++) ends = ends.map((v, i) => [0, 1].map((n) => (v[n] * 2 + ends[Math.max(0, i - 1)][n] + ends[Math.min(S - 1, i + 1)][n]) / 4));
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const X = (x + sx) % W, i = y * W + X, s = Math.min(S - 1.001, Math.max(0, where(X, y)[1] - 0.5)), n = s | 0, f = s - n, lo = ends[n][0] * (1 - f) + ends[n + 1][0] * f, hi = ends[n][1] * (1 - f) + ends[n + 1][1] * f;
  const du = Math.min(x, W - x) / W * 360 * Math.cos(high / 57.3), dv = (1 - y / H) * 90 - high, k = mask[i] * step(3, 9, Math.hypot(du, dv)) * step(0, 1.2, (1 - y / H) * 90);
  out[y * W + x] = Math.round(255 * Math.min(1, Math.max(0, (light[i] - lo) / (hi - lo))) ** 0.8);
  out[(y + H) * W + x] = Math.round(255 * k);
}
for (const [w, name, q] of [[W, "sky", 82], [W / 2, "sky-small", 84]]) console.log(name, (await sharp(out, { raw: { width: W, height: H * 2, channels: 1 } }).resize(w, w / 2).webp({ quality: q }).toFile(`public/light/${name}.webp`)).size);
