// Paints the two blossom cells of grove/leaves.webp afresh: loose panicles of small crinkled florets, open to the light between them, over a few leaves.
// node bloom.mjs <public dir> <sheet.jpg>   Leaves are taken from green/leaves.webp, already credited.
import sharp from "sharp";
const [pub, sheet] = process.argv.slice(2), S = 2, C = 512 * S;
const raw = async (f) => sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const main = await raw(`${pub}/grove/leaves.webp`), nor = await sharp(`${pub}/grove/leaves_n.webp`).removeAlpha().raw().toBuffer(), elm = await raw(`${pub}/green/leaves.webp`);
let seed = 5; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
for (const cell of [14, 15]) {
  const rgb = new Float32Array(C * C * 3), al = new Float32Array(C * C), up = new Float32Array(C * C);
  const dab = (x, y, a, c, h) => { if (x < 6 || y < 6 || x >= C - 6 || y >= C - 6 || a < 0.02) return; const i = y * C + x; for (let q = 0; q < 3; q++) rgb[i * 3 + q] = al[i] > 0 ? rgb[i * 3 + q] * (1 - a) + c[q] * a : c[q]; al[i] = Math.max(al[i], a); up[i] = up[i] * (1 - a) + h * a; };
  const twig = (x0, y0, x1, y1, r) => { const n = Math.hypot(x1 - x0, y1 - y0); for (let t = 0; t <= n; t++) for (let v = -r; v <= r; v++) dab((x0 + ((x1 - x0) * t) / n + v) | 0, (y0 + ((y1 - y0) * t) / n) | 0, 1, [92, 96, 52].map((q) => q * (0.9 - 0.4 * (v / r))), 0.1); };
  const leaf = (x, y, turn, long) => {     // one whole sprig off the elm cells, small
    const k = 512 / long, ox = (rnd() * 4 | 0) * 512, c = Math.cos(turn), s = Math.sin(turn);
    for (let v = -long; v < long; v++) for (let u = -long; u < long; u++) { const a = (u * c + v * s) * k + 256, b = (-u * s + v * c) * k + 506; if (a < 1 || b < 1 || a > 510 || b > 510) continue; const i = ((b | 0) * elm.info.width + ox + (a | 0)) * 4; dab((x + u) | 0, (y + v) | 0, elm.data[i + 3] / 255, [elm.data[i] * 0.55, elm.data[i + 1] * 0.62, elm.data[i + 2] * 0.55], 0); }
  };
  // a floret: six petals like crumpled tissue on thin stalks, seen from some side
  const floret = (x, y, R, light) => {
    const turn = rnd() * 6.28, lie = 0.5 + rnd() * 0.5, tip = rnd() * 6.28, ct = Math.cos(tip), st = Math.sin(tip), w = [...Array(18)].map(rnd), n = 6;
    for (let v = -R | 0; v <= R; v++) for (let u = -R | 0; u <= R; u++) {
      const a = (u * ct + v * st) / R, b = (-u * st + v * ct) / R / lie, l = Math.hypot(a, b), t = Math.atan2(b, a) + turn, p = ((t / 6.2832) % 1 + 1) % 1 * n, j = p | 0, f = p - j - 0.5;
      const frill = 0.055 * Math.sin(t * 23 + w[j] * 9) + 0.04 * Math.sin(t * 41 + w[j + 6] * 9), wide = step(0.1, 0.42, l) * 0.62, rim = (0.72 + 0.26 * w[j]) * (1 - 0.8 * f * f) + frill;
      if (l > rim || Math.abs(f) > wide * (1 - 0.3 * step(0.7, 1, l / rim)) + 0.02) continue;
      const fold = Math.sin(f * 17 + w[j + 12] * 6 + l * 7) * 0.5 + Math.sin(f * 31 + l * 15 + w[j] * 8) * 0.5, eye = step(0.2, 0.08, l);
      const m = light * (0.72 + 0.26 * step(0.1, 0.75, l) + 0.11 * fold * step(0.2, 0.6, l)) * (1 - 0.18 * step(0.3, 0.5, Math.abs(f)));
      dab((x + u) | 0, (y + v) | 0, step(0, 0.05, rim - l), eye > 0.5 ? [232 * light, 200 * light, 120 * light] : [240 * m, 234 * m, 240 * m], 0.3 + 0.2 * l + 0.06 * fold);
    }
  };
  const heads = cell === 14 ? [[500, 330, 300, 0.05], [270, 560, 235, -0.75], [745, 590, 245, 0.7]] : [[560, 350, 310, 0.15], [300, 500, 250, -0.6], [700, 720, 190, 0.95]];
  for (const [x, y, , a] of heads) leaf(x - Math.sin(a) * 40, y + Math.cos(a) * 190, a + (rnd() - 0.5) * 0.6, 300);
  for (let i = 0; i < 2; i++) leaf(512, 940, -0.6 + i * 1.2 + (rnd() - 0.5) * 0.3, 330);
  for (const [x, y] of heads) { twig(512, 1012, (x + 512) / 2, (y + 1012) / 2 + 60, 5); twig((x + 512) / 2, (y + 1012) / 2 + 60, x, y + 60, 4); }
  for (const [x, y, long, a] of heads) {
    const s = Math.sin(a), c = Math.cos(a), all = [];
    for (let i = 0; i < 125; i++) { const f = rnd() ** 0.85, w = long * (0.52 * Math.sqrt(f) * (1.12 - 0.5 * f) + 0.03), t = rnd() * 2 - 1, v = (f - 0.42) * long * 1.25; const px = t * w, back = rnd(); all.push([x + px * c - v * s, y + px * s + v * c, (30 + rnd() * 13) * (0.55 + 0.45 * step(0, 0.25, f)), (0.5 + 0.42 * back + 0.13 * -t * 0.6) * (1 - 0.16 * step(0.55, 1, f)), back]); }
    for (const q of all.filter((q) => q[4] < 0.45 && rnd() < 0.5)) twig(x, y + 40, q[0], q[1], 1);
    for (let i = 0; i < 14; i++) { const t = rnd() * 2 - 1, v = -(0.34 + rnd() * 0.15) * long * 1.25, px = t * 0.1 * long, bx = x + px * c - v * s, by = y + px * s + v * c, R = 7 + rnd() * 5; for (let e = -R | 0; e <= R; e++) for (let g = -R | 0; g <= R; g++) if (e * e + g * g < R * R) dab((bx + g) | 0, (by + e) | 0, 1, [176, 168, 158].map((q) => q * (0.9 - 0.3 * (g + e) / R)), 0.2); }
    all.sort((p, q) => p[4] - q[4]); for (const q of all) floret(...q.slice(0, 4));
  }
  const X = (cell % 4) * 512, Y = (cell >> 2) * 512, W = main.info.width, mean = [0, 0, 0]; let k = 0;
  for (let i = 0; i < C * C; i++) if (al[i] > 0.8) { k++; for (let q = 0; q < 3; q++) mean[q] += rgb[i * 3 + q]; }
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    let a = 0; const c = [0, 0, 0]; for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) { const i = (y * S + v) * C + x * S + u; a += al[i]; for (let q = 0; q < 3; q++) c[q] += rgb[i * 3 + q] * al[i]; }
    const o = ((Y + y) * W + X + x) * 4; for (let q = 0; q < 3; q++) main.data[o + q] = Math.min(255, (c[q] + (mean[q] / k) * (S * S - a)) / (S * S)); main.data[o + 3] = Math.min(255, (a / (S * S)) * 255);
  }
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = Math.min(C - 5, y * 4 + 2) * C + Math.min(C - 5, x * 4 + 2), o = ((Y / 2 + y) * 1024 + X / 2 + x) * 3, g = (d) => (al[i + d] > 0.5 && al[i - d] > 0.5 ? (up[i - d] - up[i + d]) * 5 : 0), dx = g(4), dy = -g(4 * C), l = Math.hypot(dx, dy, 1); nor[o] = 127.5 + (dx / l) * 127; nor[o + 1] = 127.5 + (dy / l) * 127; nor[o + 2] = 127.5 + (1 / l) * 127; }
}
await sharp(main.data, { raw: { width: main.info.width, height: main.info.height, channels: 4 } }).webp({ quality: 84, alphaQuality: 86, exact: true }).toFile(`${pub}/grove/leaves.new.webp`);
await sharp(nor, { raw: { width: 1024, height: 1024, channels: 3 } }).webp({ quality: 84 }).toFile(`${pub}/grove/leaves_n.new.webp`);
await sharp(`${pub}/grove/leaves.new.webp`).extract({ left: 1024, top: 1536, width: 1024, height: 512 }).flatten({ background: "#345" }).jpeg().toFile(sheet);
