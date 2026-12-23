import sharp from "sharp";
const [out, sheet] = process.argv.slice(2);
const W = 1024, S = 2;
let seed = 5;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rgb = (c, k) => `rgb(${c.map((v) => Math.max(0, Math.min(255, Math.round(v * k)))).join(",")})`;
const blade = (x, y, a, l, w, curl, c) => {
  const s = Math.sin(a), k = -Math.cos(a), mx = x + s * l * 0.5, my = y + k * l * 0.5, ex = x + s * l + curl * 0.35 * l * Math.sign(s), ey = y + k * l + Math.abs(curl) * l, nx = -k * w, ny = s * w;
  return `<path d="M${x - nx * 0.4} ${y - ny * 0.4} Q${mx - nx} ${my - ny} ${ex} ${ey} Q${mx + nx} ${my + ny} ${x + nx * 0.4} ${y + ny * 0.4}Z" fill="${c}"/><path d="M${x} ${y} Q${mx} ${my} ${ex} ${ey}" stroke="rgba(255,255,220,.22)" stroke-width="${w * 0.35}" fill="none"/>`;
};
const frond = (x0, o) => {
  const parts = [], mid = x0 + 128, base = 1016, tip = 16, n = o.count;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const f = (i + rnd() * 0.5) / n, y = base - o.bare * 1000 - f * (base - tip - o.bare * 1000 - 40), fit = Math.min(1, 0.35 + f * 5) * (f > 0.72 ? 1 - (f - 0.72) * 1.9 : 1), a = o.angle * (1 - 0.55 * f ** 2) + (rnd() - 0.5) * o.loose;
    const l = Math.min(118 / Math.max(0.3, Math.sin(a)), o.long * fit) * (0.86 + rnd() * 0.2), v = 0.72 + rnd() * 0.45;
    parts.push([rnd(), blade(mid + s * 2, y, s * a, l, o.wide * (0.8 + rnd() * 0.4), o.curl * (0.5 + rnd()), rgb(rnd() < 0.07 ? [168, 152, 92] : o.colour, v))]);
  }
  parts.sort((a, b) => a[0] - b[0]);
  return `${parts.map((p) => p[1]).join("")}<path d="M${mid - 5} ${base} L${mid - 1} ${tip + 40} L${mid + 1} ${tip + 40} L${mid + 5} ${base}Z" fill="#a8a468"/><path d="M${mid - 2} ${base} L${mid} ${tip + 60}" stroke="#cbc58e" stroke-width="1.6"/>`;
};
const fan = (cx, cy, R) => {
  const list = [];
  for (let i = 0; i < 46; i++) { const f = (i + 0.5) / 46, a = (f - 0.5) * 5.1 + (rnd() - 0.5) * 0.03, l = R * (0.8 + 0.2 * Math.cos((f - 0.5) * 3)) * (0.94 + rnd() * 0.08); list.push([rnd(), blade(cx, cy, a, l, 8.4, 0.02 + rnd() * 0.05, rgb([104, 128, 62], 0.66 + rnd() * 0.42 + (i % 2) * 0.1))]); }
  return `${list.sort((a, b) => a[0] - b[0]).map((p) => p[1]).join("")}<path d="M${cx - 4} 508 L${cx - 2} ${cy} L${cx + 2} ${cy} L${cx + 4} 508Z" fill="#9a9a5c"/>`;
};
const boots = () => {
  const list = [`<rect x="512" y="512" width="256" height="512" fill="#3a2f27"/>`], cols = 6, rows = 14, w = 256 / cols, h = 512 / rows;
  for (let j = -1; j <= rows; j++) for (let i = -1; i <= cols; i++) {
    const q = ((j % rows) + rows) % rows, p = ((i % cols) + cols) % cols, k = Math.abs(Math.sin(q * 12.9 + p * 78.2) * 43758.5) % 1, x = 512 + (i + 0.5 + (((q % 2) + 2) % 2) * 0.5) * w, y = 512 + (j + 0.5) * h, v = 0.72 + k * 0.5, e = (k - 0.5) * 6;
    list.push(`<path d="M${x - w * 0.52} ${y + h * 0.1} L${x - w * 0.2 + e} ${y - h * 0.62} L${x + w * 0.22 + e} ${y - h * 0.58} L${x + w * 0.52} ${y + h * 0.1} L${x} ${y + h * 0.92}Z" fill="${rgb([124, 106, 86], v)}"/><path d="M${x - w * 0.2 + e} ${y - h * 0.62} L${x + w * 0.22 + e} ${y - h * 0.58} L${x + w * 0.3} ${y - h * 0.2} L${x - w * 0.28} ${y - h * 0.24}Z" fill="${rgb([170, 150, 124], v)}"/><path d="M${x - w * 0.1} ${y} L${x} ${y + h * 0.7} M${x + w * 0.12} ${y - 3} L${x + w * 0.06} ${y + h * 0.55}" stroke="rgba(40,30,22,.45)" stroke-width="1.5"/>`);
  }
  return list.join("");
};
const rings = () => {
  const list = [`<rect x="768" y="512" width="256" height="512" fill="#8d857a"/>`];
  for (let i = 0; i < 700; i++) { const x = 768 + rnd() * 256, y = 512 + rnd() * 512, l = 10 + rnd() * 40, v = rnd(); list.push(`<path d="M${x} ${y} v${l}" stroke="${v < 0.5 ? "rgba(50,44,38,.22)" : "rgba(214,206,192,.22)"}" stroke-width="${1 + rnd() * 1.6}"/>`); }
  for (let j = 0; j < 9; j++) { const y = 512 + (j + 0.5) * 56.9; list.push(`<path d="M768 ${y} q64 ${6 * Math.sin(j)} 128 0 t128 0" stroke="rgba(52,45,38,.62)" stroke-width="5" fill="none"/><path d="M768 ${y + 5} q64 ${6 * Math.sin(j)} 128 0 t128 0" stroke="rgba(206,198,184,.4)" stroke-width="3" fill="none"/>`); }
  return list.join("");
};
const date = frond(0, { count: 72, bare: 0.09, angle: 0.92, long: 158, wide: 3.6, curl: 0.05, loose: 0.24, colour: [112, 128, 84] });
const queen = frond(256, { count: 84, bare: 0.12, angle: 1.12, long: 142, wide: 3.1, curl: 0.4, loose: 0.7, colour: [92, 124, 56] });
const svg = (body, clip) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W * S}" height="${W * S}" viewBox="0 0 ${W} ${W}"><defs><clipPath id="c"><rect x="${clip[0]}" y="${clip[1]}" width="${clip[2]}" height="${clip[3]}"/></clipPath></defs><g clip-path="url(#c)">${body}</g></svg>`;
const layers = await Promise.all([svg(date, [3, 3, 250, 1018]), svg(queen, [259, 3, 250, 1018]), svg(fan(768, 292, 246), [516, 4, 504, 504]), svg(boots(), [512, 512, 256, 512]), svg(rings(), [768, 512, 256, 512])].map((s) => sharp(Buffer.from(s)).resize(W, W, { kernel: "lanczos3" }).png().toBuffer()));
const raw = await sharp({ create: { width: W, height: W, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(layers.map((input) => ({ input }))).raw().toBuffer();
const mean = (x0, y0, x1, y1) => { const s = [0, 0, 0]; let n = 0; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y * W + x) * 4; if (raw[i + 3] > 200) { n++; for (let q = 0; q < 3; q++) s[q] += raw[i + q]; } } return s.map((v) => v / n); };
const zones = [[0, 0, 256, 1024], [256, 0, 512, 1024], [512, 0, 1024, 512], [512, 512, 768, 1024], [768, 512, 1024, 1024]].map((z) => ({ z, m: mean(...z) }));
for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, a = raw[i + 3] / 255, { m } = zones.find(({ z }) => x >= z[0] && x < z[2] && y >= z[1] && y < z[3]); for (let q = 0; q < 3; q++) raw[i + q] = raw[i + q] * a + m[q] * (1 - a); if (x >= 512 && y >= 512) raw[i + 3] = 255; }
for (const { z, m } of zones) console.log(z.join(), m.map(Math.round).join("/"));
await sharp(raw, { raw: { width: W, height: W, channels: 4 } }).webp({ quality: 82, alphaQuality: 88, exact: true }).toFile(out);
await sharp(out).flatten({ background: "#7aa0d0" }).jpeg().toFile(sheet);
