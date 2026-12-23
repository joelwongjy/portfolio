import sharp from "sharp";
const [S, out, sheet] = process.argv.slice(2);
const C = 1024, N = 4, A = C * N;
const rgb = new Float32Array(A * A * 3), al = new Float32Array(A * A), nor = new Float32Array(A * A * 3);
for (let i = 0; i < A * A; i++) nor[i * 3 + 2] = 1;
let seed = 11;
const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (a, b, f) => a + (b - a) * f, jit = (t, a = 0.15) => { const b = 1 + (rnd() - 0.5) * 2 * a, w = (rnd() - 0.5) * a * 0.6; return [t[0] * b * (1 + w), t[1] * b, t[2] * b * (1 - w)]; };
const W = 2048, files = new Map();
const open = async (c, a, n) => {
  if (!files.has(c)) files.set(c, Promise.all([sharp(c).resize(W, W).removeAlpha().toColourspace("srgb").raw().toBuffer(), sharp(a).resize(W, W).toColourspace("b-w").extractChannel(0).raw().toBuffer(), sharp(n).resize(W, W).removeAlpha().raw().toBuffer()]));
  return files.get(c);
};
const cut = async ([c, a, n], [x0, y0, x1, y1], base = 0, white = false) => {
  const [col, op, nm] = await open(c, a, n), X = Math.round(x0 * W), Y = Math.round(y0 * W), w = Math.round((x1 - x0) * W), h = Math.round((y1 - y0) * W);
  const id = new Int32Array(w * h), size = [0]; let best = 0;
  for (let i = 0; i < w * h; i++) if (!id[i] && op[(Y + ((i / w) | 0)) * W + X + (i % w)] > 110) {
    const k = size.length, q = [i]; size.push(0); id[i] = k;
    while (q.length) { const j = q.pop(), x = j % w, y = (j / w) | 0; size[k]++; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + dx, v = y + dy, m = v * w + u; if (u >= 0 && v >= 0 && u < w && v < h && !id[m] && op[(Y + v) * W + X + u] > 110) { id[m] = k; q.push(m); } } }
    if (size[k] > (size[best] || 0)) best = k;
  }
  const o = { w, h, c: new Float32Array(w * h * 3), a: new Float32Array(w * h), n: new Float32Array(w * h * 3), base };
  let top = 0; const hist = [];
  for (let i = 0; i < w * h; i++) { const j = (Y + ((i / w) | 0)) * W + X + (i % w); o.a[i] = id[i] === best || !id[i] ? op[j] / 255 : 0; if (!id[i] && o.a[i] < 0.12) o.a[i] = 0; for (let q = 0; q < 3; q++) { o.c[i * 3 + q] = col[j * 3 + q]; o.n[i * 3 + q] = nm[j * 3 + q] / 127.5 - 1; } if (o.a[i] > 0.8) hist.push(Math.max(col[j * 3], col[j * 3 + 1], col[j * 3 + 2])); }
  if (white) { hist.sort((a, b) => a - b); top = hist[(hist.length * 0.9) | 0]; for (let i = 0; i < w * h; i++) { const c = o.c, m = Math.max(c[i * 3], c[i * 3 + 1], c[i * 3 + 2]), lo = Math.min(c[i * 3], c[i * 3 + 1], c[i * 3 + 2]), v = Math.min(1.08, m / top) * 236, s = m ? lo / m : 1; for (let q = 0; q < 3; q++) c[i * 3 + q] = v * (0.93 + 0.07 * s); } }
  return o;
};
const stamp = (cell, L, bx, by, angle, len, o = {}) => {
  const { tint = [1, 1, 1], squash = 1, centre = false, shade = 0.4, part = 0, clip = 1, bend = 0 } = o, P = part >= 0 && o.quarter ? C / 2 : C;
  const ox = (cell % N) * C + (o.quarter ? (part % 2) * P : 0), oy = ((cell / N) | 0) * C + (o.quarter ? (part >> 1) * P : 0);
  const long = L.base ? L.w : L.h, k = long / len, ca = Math.cos(angle), sa = Math.sin(angle), R = len * 1.25;
  const at = (x, y) => { let dx = x - bx, dy = y - by, u = (dx * ca + dy * sa) / squash, v = -dx * sa + dy * ca; u += bend * v * v / len; u *= k; v *= k; if (L.base === 0) return centre ? [L.w / 2 + u, L.h / 2 + v] : [L.w / 2 + u, L.h + v]; if (L.base === 1) return centre ? [L.w / 2 + v, L.h / 2 + u] : [L.w + v, L.h / 2 + u]; return centre ? [L.w / 2 - v, L.h / 2 + u] : [-v, L.h / 2 + u]; };
  const see = (u, v) => (u < 0 || v < 0 || u >= L.w - 1 || v >= L.h - 1 ? 0 : L.a[(v | 0) * L.w + (u | 0)]);
  for (let y = Math.max(3, (by - R) | 0); y < Math.min(P - 3, by + R); y++) for (let x = Math.max(3, (bx - R) | 0); x < Math.min(P - 3, bx + R); x++) {
    const d = (oy + y) * A + ox + x, [u, v] = at(x, y);
    let a = see(u, v);
    if (clip < 1 && (centre ? 0 : 1 - ((L.base === 0 ? v / L.h : u / L.w))) > clip) a = 0;
    if (al[d] > 0 && a < 0.5) { const [su, sv] = at(x - 5, y - 9), s = 1 - shade * see(su, sv); rgb[d * 3] *= s; rgb[d * 3 + 1] *= s; rgb[d * 3 + 2] *= s; }
    if (a < 0.03) continue;
    const j = (v | 0) * L.w + (u | 0), had = al[d] > 0.01;
    for (let q = 0; q < 3; q++) rgb[d * 3 + q] = Math.min(255, had ? rgb[d * 3 + q] * (1 - a) + L.c[j * 3 + q] * tint[q] * a : L.c[j * 3 + q] * tint[q]);
    if (a > 0.4) { const nx = L.n[j * 3], ny = -L.n[j * 3 + 1], g = L.base === 0 ? 0 : L.base === 1 ? -Math.PI / 2 : Math.PI / 2, t = angle - g, c = Math.cos(t), s = Math.sin(t); nor[d * 3] = nx * c - ny * s + (o.tilt?.[0] ?? 0); nor[d * 3 + 1] = -(nx * s + ny * c) + (o.tilt?.[1] ?? 0); nor[d * 3 + 2] = L.n[j * 3 + 2]; }
    al[d] = Math.max(al[d], a);
  }
};
const twig = (cell, pts, r0, r1, col, o = {}) => {
  const P = o.quarter ? C / 2 : C, ox = (cell % N) * C + (o.quarter ? (o.part % 2) * P : 0), oy = ((cell / N) | 0) * C + (o.quarter ? (o.part >> 1) * P : 0);
  for (let s = 0; s < pts.length - 1; s++) for (let t = 0; t <= 1; t += 0.004) {
    const f = (s + t) / (pts.length - 1), r = mix(r0, r1, f), x0 = mix(pts[s][0], pts[s + 1][0], t), y0 = mix(pts[s][1], pts[s + 1][1], t);
    for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) if (x * x + y * y <= r * r) { const px = (x0 + x) | 0, py = (y0 + y) | 0; if (px < 2 || py < 2 || px >= P - 2 || py >= P - 2) continue; const d = (oy + py) * A + ox + px, l = 0.75 - (0.3 * x) / r; al[d] = 1; for (let q = 0; q < 3; q++) rgb[d * 3 + q] = col[q] * l; nor[d * 3] = x / r; nor[d * 3 + 1] = 0; nor[d * 3 + 2] = 1; }
  }
};
const ph = (id, c = "Diffuse", a = "Alpha", n = "nor_gl") => [`${S}/ph/${id}/${c}.png`, `${S}/ph/${id}/${a}.png`, `${S}/ph/${id}/${n}.png`];
const acg = (id) => [`${S}/acg/${id}/${id}_1K-JPG_Color.jpg`, `${S}/acg/${id}/${id}_1K-JPG_Opacity.jpg`, `${S}/acg/${id}/${id}_1K-JPG_NormalGL.jpg`];
const firs = ph("fir_tree_01", "twig_diff", "twig_alpha", "twig_nor_gl"), pines = ph("pine_tree_01", "twig_diff", "twig_alpha", "twig_nor_gl"), jac = ph("jacaranda_tree", "leaves_diff", "leaves_alpha", "leaves_nor_gl");
const fir = [await cut(firs, [0.3, 0.39, 0.69, 0.79]), await cut(firs, [0.63, 0.46, 0.97, 0.84]), await cut(firs, [0.63, 0.04, 0.95, 0.38]), await cut(firs, [0.19, 0.04, 0.43, 0.32])];
const pine = [await cut(pines, [0.02, 0, 0.25, 0.46]), await cut(pines, [0.66, 0.32, 0.95, 0.53], 2)];
const jun = [await cut(acg("LeafSet019"), [0.25, 0.02, 0.74, 0.26], 1), await cut(acg("LeafSet019"), [0.05, 0.28, 0.92, 0.62], 1), await cut(acg("LeafSet019"), [0.03, 0.63, 0.95, 0.99], 1)];
const pin = [await cut(jac, [0.15, 0.02, 1, 0.48], 2), await cut(jac, [0.0, 0.3, 0.45, 0.7], 2), await cut(jac, [0.22, 0.56, 1, 1], 1)];
const slim = [await cut(ph("shrub_02"), [0.17, 0.27, 0.32, 0.87]), await cut(ph("shrub_02"), [0.5, 0.27, 0.63, 0.88]), await cut(ph("shrub_02"), [0.67, 0.38, 0.8, 0.84]), await cut(ph("shrub_02"), [0.81, 0.35, 0.95, 0.83])];
const frond = [await cut(ph("fern_02"), [0.08, 0.1, 0.24, 0.96]), await cut(ph("fern_02"), [0.31, 0, 0.46, 0.77]), await cut(ph("fern_02"), [0.72, 0.1, 0.85, 0.87]), await cut(ph("fern_02"), [0.51, 0.5, 0.63, 0.97])];
const five = [await cut(ph("periwinkle_plant"), [0.28, 0.22, 0.55, 0.51], 0, true), await cut(ph("periwinkle_plant"), [0.78, 0.57, 0.985, 0.8], 0, true)];
const daisy = await cut(ph("flower_ursinia"), [0.46, 0.21, 0.79, 0.5], 0), wax = [await cut(ph("periwinkle_plant"), [0.3, 0.8, 0.63, 0.98], 2), await cut(ph("periwinkle_plant"), [0.58, 0.77, 0.9, 0.98], 2), await cut(ph("periwinkle_plant"), [0.54, 0.64, 0.76, 0.79], 2)];
const box = [await cut(acg("LeafSet002"), [0.36, 0.03, 0.62, 0.48]), await cut(acg("LeafSet002"), [0.7, 0.03, 0.93, 0.48])];
for (let i = 0; i < daisy.w * daisy.h; i++) { const c = daisy.c, r = c[i * 3], g = c[i * 3 + 1], petal = Math.min(1, Math.max(0, (r - 150) / 60)); const v = 70 + Math.min(180, (g / 150) * 180); for (let q = 0; q < 3; q++) c[i * 3 + q] = mix([150, 105, 30][q] * (r / 140), v, petal); }

for (const [c, order] of [[0, [0, 1, 3, 2]], [1, [1, 2, 0, 3]]]) {
  const b = c ? 60 : -80; twig(c, [[512, 1016], [512 + b * 0.3, 700], [512 + b, 330]], 8, 4, [84, 72, 56]);
  for (const [j, y, a, l] of [[0, 760, -1.0, 470], [1, 720, 0.95, 480], [2, 560, -0.72, 420], [3, 520, 0.75, 400], [1, 400, 0.1, 400], [0, 640, 0.2, 430]]) stamp(c, fir[order[j]], 512 + (b * (1016 - y)) / 760, y, a + (rnd() - 0.5) * 0.2, l, { tint: jit([1.05, 1.12, 1.12], 0.16), shade: 0.35 });
}
for (const c of [2, 3]) { twig(c, [[512, 1016], [500, 800], [530, 560]], 9, 6, [92, 72, 52]); for (let i = 0; i < 13; i++) { const s = i % 2 ? 1 : -1, y = 860 - i * 28; stamp(c, pine[i % 3 === 2 ? 1 : 0], 512 + s * 10, y, s * (1.25 - i * 0.085) + (rnd() - 0.5) * 0.3, 400 + rnd() * 150, { tint: jit([0.95, 1.12, 0.86], 0.2), shade: 0.35 }); } stamp(c, pine[0], 525, 600, 0.05, 560, { tint: [1, 1.15, 0.9] }); }
for (const c of [4, 5]) { twig(c, [[512, 1016], [500, 780], [520, 420]], 8, 3, [96, 78, 54]); for (const [j, y, a, l] of [[2, 930, -0.72, 620], [1, 900, 0.75, 640], [0, 760, -0.95, 460], [0, 700, 1.0, 460], [1, 700, -0.3, 600], [2, 660, 0.34, 600], [2, 600, 0.02, 560]]) stamp(c, jun[(j + c) % 3], 512, y, a + (rnd() - 0.5) * 0.22, l, { tint: jit([1.05, 1.12, 0.92], 0.2), shade: 0.4 }); }
for (const c of [6, 7]) {
  const b = c === 6 ? 130 : -100, pts = [...Array(9)].map((_, i) => [512 + b * (i / 8) ** 2, 1014 - i * 92]); twig(c, pts, 7, 3, [120, 112, 92]);
  const list = []; for (let i = 1; i < 9; i++) for (const s of [-1, 1]) list.push([pts[i][0], pts[i][1], s * (0.62 + rnd() * 0.5), 250 + rnd() * 110]); list.push([pts[8][0], pts[8][1], 0.05, 260]);
  list.sort(() => rnd() - 0.5); for (const [x, y, a, l] of list) stamp(c, slim[(rnd() * 4) | 0], x, y, a, l, { tint: jit([1.0, 1.06, 0.92], 0.24), squash: 0.92, shade: 0.35 });
}
for (const [c, flip] of [[8, 1], [9, -1]]) { const pts = [...Array(9)].map((_, i) => [512 + Math.sin(i * 0.7) * 34 * flip, 8 + i * 118]); twig(c, pts, 7, 3, [120, 104, 74]); for (let i = 0; i < 9; i++) { const s = (i % 2 ? 1 : -1) * flip; stamp(c, pin[i % 3], pts[i][0], pts[i][1], Math.PI + s * (0.42 + rnd() * 0.4), 430 - i * 10 + rnd() * 60, { tint: jit([1.12, 1.2, 0.82], 0.16), shade: 0.3 }); } }
for (let i = 0; i < 9; i++) { const f = (i - 4) / 4; stamp(10, frond[i % 4], 512 + f * 40, 1012, f * 1.12 + (rnd() - 0.5) * 0.1, (920 - Math.abs(f) * 200) * (0.85 + rnd() * 0.18), { tint: jit([1.05, 1.1, 0.85], 0.2), bend: -f * 0.45, shade: 0.45 }); }
const [moss] = await Promise.all([sharp(`${S}/grove/Moss003/Moss003_1K-JPG_Color.jpg`).resize(C, C).removeAlpha().raw().toBuffer()]), mossN = await sharp(`${S}/grove/Moss003/Moss003_1K-JPG_NormalGL.jpg`).resize(C, C).removeAlpha().raw().toBuffer();
const blobs = [...Array(46)].map(() => { const a = rnd() * 6.28, r = rnd() ** 0.7 * 330; return [512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 34 + rnd() * 100 * (1.15 - r / 420)]; });
for (let y = 4; y < C - 4; y++) for (let x = 4; x < C - 4; x++) { let m = 0; for (const [a, b, r] of blobs) m += Math.exp(-((x - a) ** 2 + (y - b) ** 2) / (r * r)); const j = (y * C + x) * 3, l = (moss[j] + moss[j + 1]) / 200, a = Math.min(1, Math.max(0, (m * 0.8 + (l - 0.8) * 0.9 - 0.5) * 7)); if (a < 0.03) continue; const d = (2 * C + y) * A + 3 * C + x; al[d] = a; for (let q = 0; q < 3; q++) { rgb[d * 3 + q] = Math.min(255, moss[j + q] * [1.35, 1.12, 1.1][q]); nor[d * 3 + q] = mossN[j + q] / 127.5 - 1; } nor[d * 3 + 1] *= 1; }

const Q = (part) => ({ quarter: true, part }), petalled = (cell, L, x, y, a, len, o) => stamp(cell, L, x, y, a, len, { centre: true, ...o });
petalled(12, five[0], 256, 256, 0.2, 470, Q(0));
petalled(12, daisy, 256, 256, 0, 480, Q(1));
for (const [r, n, l, v] of [[118, 6, 270, 0.8], [66, 5, 230, 0.92], [20, 3, 170, 1.05], [0, 1, 110, 0.86]]) for (let i = 0; i < n; i++) { const a = (i / n) * 6.28 + rnd() * 0.4; petalled(12, five[i % 2], 256 + Math.cos(a) * r, 256 + Math.sin(a) * r, rnd() * 6, l * (0.9 + rnd() * 0.2), { ...Q(2), tint: jit([v, v, v], 0.06), shade: 0.42, tilt: [Math.cos(a) * 0.5, -Math.sin(a) * 0.5] }); }
for (let i = 0; i < 74; i++) { const a = rnd() * 6.28, r = rnd() ** 0.6 * 178; petalled(12, five[i % 2], 256 + Math.cos(a) * r, 256 + Math.sin(a) * r, rnd() * 6, 58 + rnd() * 34, { ...Q(3), tint: jit([0.95, 0.95, 0.95], 0.12), shade: 0.4, tilt: [Math.cos(a) * r / 260, -Math.sin(a) * r / 260] }); }
for (const [part, floret, droop] of [[0, 1, 0], [1, 0, 1]]) {
  const o = Q(part); twig(13, [[256, 508], [250, 300], [258, 24]], 6, 2, [96, 122, 62], o);
  for (let i = 0; i < 40; i++) { const f = i / 39, y = 400 - f * 366, w = (1 - f) ** 0.7 * 62 + 6, s = (i % 3) - 1, bud = f > 0.86; petalled(13, five[floret], 256 + s * w * (0.8 + rnd() * 0.3), y + (rnd() - 0.5) * 12, rnd() * 6, bud ? 26 : 96 * (1 - f * 0.62) * (0.85 + rnd() * 0.25), { ...o, squash: droop ? 0.7 : 0.9, tint: bud ? [0.55, 0.72, 0.4] : jit([0.95, 0.95, 0.95], 0.1), shade: 0.45, tilt: [s * 0.6, 0] }); }
  for (let i = 0; i < 9; i++) stamp(13, wax[i % 3], 256, 500 - i * 9, (i % 2 ? 1 : -1) * (0.6 + rnd() * 0.75), 120 + rnd() * 50, { ...o, tint: jit([0.7, 0.92, 0.75], 0.15) });
}
twig(13, [[256, 508], [252, 200]], 7, 5, [88, 118, 58], Q(2)); for (const [a, l, s, y, v] of [[2.3, 200, 0.75, 190, 0.7], [-2.3, 200, 0.75, 190, 0.74], [3.1, 210, 0.8, 190, 0.85], [-0.35, 210, 0.7, 210, 0.95], [0.35, 210, 0.7, 210, 1], [0, 200, 0.6, 190, 0.9]]) { const x = 256 + Math.sin(a) * 74; petalled(13, five[1], x, y - Math.cos(a) * 74, a, l, { ...Q(2), squash: s, tint: [v, v, v], shade: 0.4, tilt: [Math.sin(a) * 0.5, Math.cos(a) * 0.5] }); }
for (let i = 0; i < 12; i++) { const a = rnd() * 6.28, r = 70 + rnd() * 80; stamp(13, wax[i % 3], 256 + Math.cos(a) * r * 0.4, 256 + Math.sin(a) * r * 0.4, a, 200 + rnd() * 60, { ...Q(3), tint: jit([0.62, 0.86, 0.7], 0.22), shade: 0.5 }); }
const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const paint = (w, h, look) => {
  const o = { w, h, c: new Float32Array(w * h * 3), a: new Float32Array(w * h), n: new Float32Array(w * h * 3), base: 0 }, up = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, [a, v, z, warm = 0] = look((x / w) * 2 - 1, 1 - y / h); o.a[i] = a; up[i] = z; o.c[i * 3] = 238 * v; o.c[i * 3 + 1] = 232 * v * (1 + warm * 0.1); o.c[i * 3 + 2] = 238 * v * (1 - warm * 0.55); }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, dx = (up[i - 1] - up[i + 1]) * 9, dy = (up[i + w] - up[i - w]) * -9, l = Math.hypot(dx, dy, 1); o.n[i * 3] = dx / l; o.n[i * 3 + 1] = dy / l; o.n[i * 3 + 2] = 1 / l; }
  return o;
};
const waves = () => [...Array(4)].map(() => rnd() * 6.28);
const open5 = () => { const w = waves(), k = 0.84 + rnd() * 0.1; return paint(220, 220, (x, y) => {
  y = y * 2 - 1; const l = Math.hypot(x, y), t = Math.atan2(y, x), lobe = Math.abs(Math.cos(2.5 * t + w[0])), frill = 0.035 * Math.sin(t * 11 + w[1]) + 0.022 * Math.sin(t * 17 + w[2]), edge = k * (0.5 + 0.45 * lobe ** 0.6) + frill * lobe;
  const fold = Math.sin(t * 14 + w[3] + l * 6) * step(0.25, 0.8, l), throat = step(0.2, 0.07, l), crease = step(0.5, 0, lobe) * step(0.12, 0.4, l);
  return [step(edge + 0.02, edge - 0.03, l), (0.74 + 0.26 * step(0.2, 0.8, l) + 0.1 * fold) * (1 - 0.42 * crease) * (1 - 0.5 * throat), 0.4 * l + 0.05 * fold, step(0.3, 0.14, l) * 0.5];
}); };
const side = () => { const w = waves(), tilt = (rnd() - 0.5) * 0.3; return paint(200, 260, (x, y) => {
  const f = step(0.5, 0.82, y), wide = 0.1 + 0.2 * step(0, 0.6, y) + 0.58 * f, u = (x - tilt * y * y) / wide, rim = 0.9 + 0.07 * Math.cos(x * 7 + w[0]) + 0.03 * Math.sin(x * 15 + w[1]) - 0.3 * u * u, ribs = Math.sin(u * 11 + w[3]);
  const lip = step(rim - 0.17, rim - 0.1, y - 0.05 * Math.cos(u * 5));
  return [step(1.02, 0.9, Math.abs(u) + 0.04 * Math.sin(y * 21 + w[1]) * f) * step(rim + 0.015, rim - 0.02, y) * step(0, 0.03, y), (0.52 + 0.34 * step(0.1, 0.7, y) + 0.16 * lip) * (1 - 0.24 * u * u) * (1 + 0.09 * ribs * f), 0.3 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 - f * 0.5) + 0.03 * ribs * f];
}); };
const faces = [...Array(6)].map(open5), sides = [...Array(6)].map(side);
const truss = (c, x, y, R, dark) => {
  const n = 9 + ((rnd() * 3) | 0), turn = rnd() * 6;
  for (let i = 0; i < 9; i++) { const q = turn + i * 2.4, r = R * 0.5 * Math.sqrt(i / 9), v = dark * (0.42 + rnd() * 0.14); stamp(c, faces[(rnd() * 6) | 0], x + Math.sin(q) * r, y - Math.cos(q) * r, rnd() * 6.28, R * (0.8 + rnd() * 0.2), { centre: true, tint: [v, v, v], shade: 0.3 }); }
  for (let i = 0; i < n; i++) { const a = turn + (i / n) * 6.28 + (rnd() - 0.5) * 0.4, v = dark * (0.66 + rnd() * 0.2 + 0.12 * Math.cos(a)); stamp(c, sides[(rnd() * 6) | 0], x + Math.sin(a) * R * 0.18, y - Math.cos(a) * R * 0.18, a, R * (0.86 + rnd() * 0.24), { tint: jit([v, v, v], 0.05), shade: 0.35, tilt: [Math.sin(a) * 0.6, Math.cos(a) * 0.6] }); }
  for (let i = 0; i < 13; i++) { const a = turn + i * 2.4, r = R * 0.7 * Math.sqrt((13 - i) / 13), u = x + Math.sin(a) * r, q = y - Math.cos(a) * r, v = dark * (0.82 + rnd() * 0.2 + 0.1 * Math.cos(a) * (r / R)); if (rnd() < 0.36) stamp(c, faces[(rnd() * 6) | 0], u, q, rnd() * 6.28, R * (0.72 + rnd() * 0.2), { centre: true, squash: 0.5 + rnd() * 0.4, tint: jit([v, v, v], 0.06), shade: 0.42, tilt: [Math.sin(a) * (r / R) * 0.7, Math.cos(a) * (r / R) * 0.7] }); else stamp(c, sides[(rnd() * 6) | 0], u - Math.sin(a) * R * 0.3, q + Math.cos(a) * R * 0.3, a + (rnd() - 0.5) * 0.8, R * (0.7 + rnd() * 0.2), { tint: jit([v, v, v], 0.06), shade: 0.42, tilt: [Math.sin(a) * 0.4, Math.cos(a) * 0.4] }); }
};
for (const [c, list] of [[14, [[300, 330, 185], [690, 270, 190], [500, 500, 200], [235, 640, 165], [770, 590, 180], [520, 790, 150]]], [15, [[330, 420, 180], [650, 330, 185], [560, 620, 185], [250, 700, 140], [820, 690, 140]]]]) {
  const bark = [58, 50, 45], joint = [[512, 1018], [500, 880], [515, 700]]; twig(c, joint, 10, 7, bark);
  for (const [x, y, R] of list) twig(c, [y > 740 ? joint[1] : joint[2], [(x + 510) / 2 + (rnd() - 0.5) * 60, (y + 720) / 2 + 20], [x, y]], 7, 4, bark);
  for (const [x, y, R] of [...list].sort(() => rnd() - 0.5)) truss(c, x, y, R, 1);
}
const small = 2048, h = small / N, mask = Buffer.alloc(A * A), pre = Buffer.alloc(A * A * 3);
for (let i = 0; i < A * A; i++) { mask[i] = al[i] * 255; for (let q = 0; q < 3; q++) pre[i * 3 + q] = Math.min(255, rgb[i * 3 + q] * al[i]); }
const m2 = await sharp(mask, { raw: { width: A, height: A, channels: 1 } }).resize(small, small, { kernel: "lanczos3" }).extractChannel(0).raw().toBuffer(), p2 = await sharp(pre, { raw: { width: A, height: A, channels: 3 } }).resize(small, small, { kernel: "lanczos3" }).raw().toBuffer();
const G = 8, g = small / G, cells = [];
for (let c = 0; c < G * G; c++) { const r = [0, 0, 0]; let k = 0; for (let y = 0; y < g; y++) for (let x = 0; x < g; x++) { const i = (((c / G) | 0) * g + y) * small + (c % G) * g + x; if (m2[i] > 200) { k++; for (let q = 0; q < 3; q++) r[q] += p2[i * 3 + q]; } } cells.push(k ? r.map((v) => v / k) : [90, 100, 60]); }
for (let c = 0; c < 16; c++) console.log(c, [0, 1, 8, 9].map((d) => cells[((c / 4) | 0) * 16 + (c % 4) * 2 + d].map(Math.round).join("/")).join("  "));
const col = Buffer.alloc(small * small * 4);
for (let y = 0; y < small; y++) for (let x = 0; x < small; x++) { const i = y * small + x, a = m2[i] / 255, m = cells[((y / g) | 0) * G + ((x / g) | 0)]; for (let q = 0; q < 3; q++) col[i * 4 + q] = Math.min(255, p2[i * 3 + q] + m[q] * (1 - a)); col[i * 4 + 3] = m2[i]; }
await sharp(col, { raw: { width: small, height: small, channels: 4 } }).webp({ quality: 80, alphaQuality: 82, exact: true }).toFile(`${out}/leaves.webp`);
const nb = Buffer.alloc(A * A * 3); for (let i = 0; i < A * A; i++) { const [x, y, z] = [nor[i * 3], nor[i * 3 + 1], Math.max(0.25, nor[i * 3 + 2])], l = Math.hypot(x, y, z); nb[i * 3] = 127.5 + (x / l) * 127; nb[i * 3 + 1] = 127.5 + (y / l) * 127; nb[i * 3 + 2] = 127.5 + (z / l) * 127; }
await sharp(nb, { raw: { width: A, height: A, channels: 3 } }).resize(1024, 1024).webp({ quality: 80 }).toFile(`${out}/leaves_n.webp`);
await sharp(`${out}/leaves.webp`).flatten({ background: "#a33" }).jpeg().toFile(sheet);
