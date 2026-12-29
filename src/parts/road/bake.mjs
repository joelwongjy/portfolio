import { mkdirSync } from "node:fs";
import sharp from "sharp";

const SRC = "refs/road/src/", OUT = "public/road/";
mkdirSync(OUT, { recursive: true });
let seed = 7;
const rnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const grey = async (f, w, h = w) => {
  const d = await sharp(SRC + f).resize(w, h, { fit: "fill" }).removeAlpha().toColourspace("b-w").extractChannel(0).raw().toBuffer();
  return Float32Array.from(d, (v) => v / 255);
};
const lattice = (n) => Float32Array.from({ length: n * n }, rnd);
const noise = (cells) => {
  const g = lattice(cells);
  return (x, y) => {
    x = (((x % 1) + 1) % 1) * cells; y = (((y % 1) + 1) % 1) * cells;
    const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v);
    const at = (a, b) => g[(b % cells) * cells + (a % cells)];
    return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t;
  };
};
const wrapBlur = async (src, n, sigma) => {
  const px = Buffer.from(Uint8Array.from(src, (v) => clamp(v) * 255));
  const pad = Math.min(n >> 1, Math.ceil(sigma * 3));
  const ext = await sharp(px, { raw: { width: n, height: n, channels: 1 } }).extend({ top: pad, bottom: pad, left: pad, right: pad, extendWith: "repeat" }).raw().toBuffer({ resolveWithObject: true });
  const b = await sharp(ext.data, { raw: ext.info }).blur(sigma).extract({ left: pad, top: pad, width: n, height: n }).extractChannel(0).raw().toBuffer();
  return Float32Array.from(b, (v) => v / 255);
};
const normalFrom = (h, w, hh, k) => {
  const out = Buffer.alloc(w * hh * 3);
  for (let y = 0; y < hh; y++) for (let x = 0; x < w; x++) {
    const at = (a, b) => h[((b + hh) % hh) * w + ((a + w) % w)];
    const dx = (at(x + 1, y) - at(x - 1, y)) * k, dy = (at(x, y - 1) - at(x, y + 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 3;
    out[i] = (-dx / l * 0.5 + 0.5) * 255; out[i + 1] = (-dy / l * 0.5 + 0.5) * 255; out[i + 2] = (1 / l * 0.5 + 0.5) * 255;
  }
  return out;
};
const save = (px, w, h, name, q, size) => sharp(px, { raw: { width: w, height: h, channels: px.length / w / h } }).resize(size ?? w, size ? Math.round((size * h) / w) : h).webp({ quality: q, smartSubsample: true, alphaQuality: 90 }).toFile(OUT + name + ".webp").then((r) => console.log(name, r.width, r.height, Math.round(r.size / 1024) + "K"));

const flatten = async (id, n, name, keep, q, nq) => {
  const l = await grey(`${id}_color.webp`, n), b = await wrapBlur(l, n, n / 14);
  const mean = l.reduce((a, v) => a + v, 0) / l.length;
  const rgb = await sharp(SRC + `${id}_color.webp`).resize(n, n).removeAlpha().raw().toBuffer();
  const out = Buffer.alloc(n * n * 3);
  for (let i = 0; i < n * n; i++) {
    const g = (0.5 * (mean + (b[i] - mean) * keep)) / b[i] / mean * 1;
    for (let c = 0; c < 3; c++) out[i * 3 + c] = clamp((rgb[i * 3 + c] / 255 * 0.45 + l[i] * 0.55) * g) * 255;
  }
  await save(out, n, n, `${name}_c`, q);
  await sharp(SRC + `${id}_normal.webp`).resize(n, n).webp({ quality: nq }).toFile(OUT + `${name}_n.webp`).then((r) => console.log(name + "_n", Math.round(r.size / 1024) + "K"));
};

const bricks = async (name, joint, round, wobble, chips, S, q) => {
  const U = 10, V = 20, L = 0.212, W = 0.112, w = S, h = Math.round((S * V * W) / (U * L)), ppm = w / (U * L);
  const n = 2048, col = await grey("short_bricks_floor_color.webp", n), hei = await grey("short_bricks_floor_height.webp", n), sand = await grey("Concrete049_color.webp", 1024);
  const pw = 100, pl = 158, picks = [];
  for (let k = 0; k < 14000; k++) {
    const x = Math.floor(rnd() * (n - pw)), y = Math.floor(rnd() * (n - pl)), rows = [], cols = new Float32Array(pw);
    let m = 0, c = 0;
    for (let j = 0; j < pl; j++) {
      let r = 0, q = 0;
      for (let i = 0; i < pw; i += 2) { const l = col[(y + j) * n + x + i], g = hei[(y + j) * n + x + i]; r += l; q += g; cols[i] += l; }
      rows.push([r / (pw / 2), q / (pw / 2)]); m += q; c += r;
    }
    m /= (pl * pw) / 2; c /= (pl * pw) / 2;
    let bad = 0;
    for (const [l, g] of rows) bad = Math.max(bad, (c - l) / c, Math.abs(g - m) * 5);
    for (let i = 0; i < pw; i += 2) bad = Math.max(bad, (c - cols[i] / pl) / c);
    picks.push([bad, x, y, m]);
  }
  picks.sort((a, b) => a[0] - b[0]);
  const good = [];
  for (const p of picks) { if (good.length > 70) break; if (!good.some((g) => Math.hypot(g[1] - p[1], g[2] - p[2]) < 40)) good.push(p); }
  const cells = Array.from({ length: U * V }, () => {
    const g = good[Math.floor(rnd() * good.length)];
    let m = 0, c = 0;
    for (let j = 0; j < pl; j += 4) for (let i = 0; i < pw; i += 4) { m += col[(g[2] + j) * n + g[1] + i]; c++; }
    return { g, m: m / c, fx: rnd() < 0.5, fy: rnd() < 0.5, dx: (rnd() - 0.5) * 0.004, dy: (rnd() - 0.5) * 0.004, a: (rnd() - 0.5) * 0.025, grow: (rnd() - 0.5) * 0.003, chip: rnd() < chips ? [rnd() < 0.5 ? -1 : 1, rnd() < 0.5 ? -1 : 1, 0.012 + rnd() * 0.02] : null };
  });
  const n1 = noise(90), n2 = noise(260), n3 = noise(24);
  const lum = new Float32Array(w * h), mask = new Float32Array(w * h), height = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / ppm, v = (h - 1 - y) / ppm, i = y * w + x, r = Math.floor(v / W) % V, cu = u / L + (r % 2) * 0.5, k = Math.floor(cu) % U, b = cells[r * U + k];
    let px = (cu - Math.floor(cu) - 0.5) * L - b.dx, py = (v / W - Math.floor(v / W) - 0.5) * W - b.dy;
    const ex = px + py * b.a, ey = py - px * b.a, X = x / w, Y = y / h;
    const wob = (n1(X, Y) - 0.5) * wobble + (n2(X, Y) - 0.5) * wobble * 0.5;
    const qx = Math.abs(ex) - (L - joint) / 2 + round - b.grow, qy = Math.abs(ey) - (W - joint) / 2 + round - b.grow;
    let d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - round + wob;
    if (b.chip) { const c = b.chip; d = Math.max(d, c[2] - Math.hypot(ex - c[0] * L * 0.49, ey - c[1] * W * 0.49) + (n1(X * 1.7, Y * 1.7) - 0.5) * 0.012); }
    const face = 1 - step(-0.0012, 0.0012, d);
    const sx = clamp((b.fx ? -ey : ey) / (W - joint) + 0.5, 0, 0.999), sy = clamp((b.fy ? -ex : ex) / (L - joint) + 0.5, 0, 0.999);
    const si = (b.g[2] + Math.floor(sy * pl)) * n + b.g[1] + Math.floor(sx * pw);
    const s = sand[(y % 1024) * 1024 + (x % 1024)];
    const edge = step(-0.009, 0, d);
    const f = 0.5 + (col[si] / b.m - 1) * 0.62 + edge * (n1(X * 2, Y * 2) - 0.42) * 0.3;
    const m = 0.5 + (s - 0.43) * 0.75 + (n3(X, Y) - 0.5) * 0.35 - (1 - step(0, 0.0025, d)) * 0.22;
    lum[i] = clamp(f * face + m * (1 - face), 0.04, 0.98);
    mask[i] = 1 - face;
    const dome = -Math.pow(step(-0.008, 0.0015, d), 1.6) * 0.0035;
    height[i] = dome + face * ((hei[si] - b.g[3]) * 0.012 + (col[si] / b.m - 1) * 0.0008) + (1 - face) * (s - 0.43) * 0.0022;
  }
  const px = Buffer.alloc(w * h * 3);
  for (let i = 0; i < w * h; i++) { px[i * 3] = px[i * 3 + 1] = lum[i] * 255; px[i * 3 + 2] = mask[i] * 255; }
  await save(px, w, h, `${name}_c`, q);
  await save(normalFrom(height, w, h, ppm / 2), w, h, `${name}_n`, 72, Math.min(w, 1536));
};

const only = process.argv[2];
if (!only || only === "road") await flatten("asphalt_04", 2048, "road", 0.25, 70, 66);
if (!only || only === "stone") await flatten("Asphalt031", 1024, "stone", 0.4, 74, 72);
if (!only || only === "bed") await bricks("bed", 0.013, 0.012, 0.005, 0.12, 2048, 70);
if (!only || only === "pave") await bricks("pave", 0.005, 0.005, 0.0022, 0.05, 2048, 66);

// The poured seam and the open crack: both wander like a real crack, thin, never one width for long. Own noise, so `node bake.mjs seams` can redraw them alone.
const seams = (N) => {
  const nA = noise(16), nB = noise(48), nC = noise(150), nD = noise(420), nE = noise(6);
  const wander = (X, k, a) => a * (nE(X, k) - 0.5) * 2.2 + a * (nA(X, k * 1.7) - 0.5) * 1.1 + a * 0.5 * (nB(X, k * 0.7) - 0.5) + a * 0.16 * (nC(X, k) - 0.5) + a * 0.07 * (nD(X, k) - 0.5);
  const ends = (x, n) => step(0, n, x) * step(0, n, N - x);
  const tar = (x, y) => {
    const X = x / N, Y = y / N, v = y - 128, c = wander(X, 0.17, 44), slope = (wander(X + 0.002, 0.17, 44) - c) / (0.002 * N), d = Math.abs(v - c) / Math.hypot(1, slope), pinch = step(0.3, 0.5, nA(X, 0.62)), w = (1.6 + 5.2 * nB(X, 0.2) ** 1.5 + (nC(X, 0.83) - 0.5) * 2.4) * (0.45 + 0.55 * pinch) + (nD(X, Y) - 0.5) * 1.6;
    const a = 1 - step(w - 1, w + 1.3, d), hair = (1 - step(0.6, 1.8, d)) * 0.55, soft = (1 - step(2, 11, d)) * 0.12;
    return [0.05 + nC(X * 3, Y * 3) * 0.035, Math.max(a * (0.42 + 0.45 * pinch), hair, soft) * ends(x, 150), a * pinch * 0.5, 0.36 + nC(X, Y) * 0.22];
  };
  const dry = (x, y) => {
    const X = x / N, Y = y / N, v = y - 256, c = wander(X, 0.41, 40), slope = (wander(X + 0.002, 0.41, 40) - c) / (0.002 * N), d = Math.abs(v - c) / Math.hypot(1, slope), w = 0.5 + 1.7 * nB(X, 0.6) * step(0.25, 0.6, nA(X, 0.3)), a = 1 - step(w - 0.6, w + 1.1, d);
    const e = Math.abs(v - c - (nB(X, 0.8) - 0.5) * 46), br = nA(X, 0.31) > 0.66 ? 1 - step(0.4, 1.7, e) : 0, soft = (1 - step(1, 9, d)) * 0.12;
    return [0.07 + nD(X, Y) * 0.05, Math.max(a * 0.7, br * 0.42, soft) * ends(x, 220), -Math.max(a, br * 0.6) * 1.1, 0.95];
  };
  return { tar, dry };
};
const marks = async () => {
  const N = 2048, C = new Float32Array(N * N * 4), H = new Float32Array(N * N), R = new Float32Array(N * N).fill(0.85);
  const nA = noise(16), nB = noise(48), nC = noise(150), nD = noise(420), nE = noise(6);
  const fbm = (x, y) => nA(x, y) * 0.5 + nB(x, y) * 0.28 + nC(x, y) * 0.15 + nD(x, y) * 0.07;
  const put = (x, y, r, g, b, a, h = 0, rough = 0.85) => { const i = y * N + x; C[i * 4] = r; C[i * 4 + 1] = g; C[i * 4 + 2] = b; C[i * 4 + 3] = clamp(a); H[i] = h; R[i] = rough; };
  const sand = await grey("Concrete049_color.webp", 1024);
  const G = (x, y) => sand[(y % 1024) * 1024 + (x % 1024)];
  const { tar, dry } = seams(N);
  for (let y = 0; y < 512; y++) for (let x = 0; x < N; x++) {
    const X = x / N, Y = y / N;
    if (y < 64) {
      const d = Math.abs(y - 32 - (nB(X, 0.1) - 0.5) * 3), w = 5.2 + (nB(X, 0.4) - 0.5) * 4, a = 1 - step(w - 1.5, w + 1.5, d), dirt = (1 - step(4, 26, d)) * 0.38 * (0.5 + nA(X, 0.7));
      const s = 0.055 + G(x, y) * 0.05 + (nB(X, 0.9) > 0.7 ? 0.12 : 0);
      put(x, y, s, s, s * 1.02, Math.max(a * 0.93, dirt), -a * 0.9, 0.62);
    } else if (y < 192) {
      const [s, a, h, rough] = tar(x, y); put(x, y, s, s, s * 1.05, a, h, rough);
    } else if (y < 320) {
      const [s, a, h, rough] = dry(x, y); put(x, y, s, s * 0.96, s * 0.9, a, h, rough);
    } else if (y < 448) {
      const v = (y - 384) / 64, st = nD(X * 0.06, Y * 3) * 0.6 + nC(X * 0.12, Y * 2) * 0.5, a = (1 - step(0.35, 0.95, Math.abs(v))) * step(0.42, 0.85, st + nA(X, Y) * 0.35 - 0.08) * step(0, 300, x) * step(0, 500, N - x);
      put(x, y, 0.045, 0.045, 0.05, a * 0.55, 0, 0.7);
    } else {
      const d = Math.abs(y - 480 - (nB(X, 0.33) - 0.5) * 2), a = 1 - step(5, 7.5, d);
      const s = 0.17 + G(x, y) * 0.16;
      put(x, y, s, s * 0.94, s * 0.86, Math.max(a * 0.9, (1 - step(6, 22, d)) * 0.22), -a * 0.8, 0.95);
    }
  }
  const arc = (t, r, size, from) => [...t].map((ch, i) => { const a = from + (i * size * 0.78) / r; return `<text transform="translate(${256 + Math.sin(a) * r} ${256 - Math.cos(a) * r}) rotate(${(a * 180) / Math.PI})" font-size="${size}" text-anchor="middle" fill="#e8e8e8">${ch}</text>`; }).join("");
  const studs = (n, s, w, clip) => { let o = ""; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = 256 + (i - (n - 1) / 2) * s, y = 256 + (j - (n - 1) / 2) * s; if (clip(x - 256, y - 256)) o += `<rect x="${x - w / 2}" y="${y - w / 2}" width="${w}" height="${w}" rx="3" fill="#ddd" ${(i + j) % 2 ? `transform="rotate(45 ${x} ${y})"` : ""}/>`; } return o; };
  const f = `font-family="Georgia, Times New Roman, serif" font-weight="bold"`;
  const svg = {
    manhole: `<circle cx="256" cy="256" r="250" fill="#8a8a8a"/><circle cx="256" cy="256" r="226" fill="#000"/><circle cx="256" cy="256" r="221" fill="#777"/><circle cx="256" cy="256" r="212" fill="none" stroke="#ccc" stroke-width="7"/><circle cx="256" cy="256" r="158" fill="none" stroke="#ccc" stroke-width="7"/>${arc("LAMPLIGHT FOUNDRY", 175, 34, -1.26)}${arc("SEWER 1908", 175, 34, 2.45)}${studs(11, 27, 15, (x, y) => Math.hypot(x, y) < 142)}<rect x="244" y="104" width="24" height="12" rx="6" fill="#000"/><rect x="244" y="396" width="24" height="12" rx="6" fill="#000"/>`,
    vault: `<rect x="6" y="66" width="500" height="380" rx="6" fill="#8a8a8a"/><rect x="20" y="80" width="472" height="352" fill="#000"/><rect x="25" y="85" width="462" height="342" fill="#777"/><rect x="254" y="85" width="4" height="342" fill="#000"/>${Array.from({ length: 13 * 19 }, (_, k) => { const i = k % 19, j = Math.floor(k / 19), x = 40 + i * 24, y = 100 + j * 26; return y > 226 && y < 290 ? "" : `<rect x="${x - 9}" y="${y - 3}" width="18" height="6" rx="3" fill="#ddd" transform="rotate(${(i + j) % 2 ? 45 : -45} ${x} ${y})"/>`; }).join("")}<text x="140" y="272" font-size="46" text-anchor="middle" fill="#e8e8e8">GAS</text><text x="372" y="272" font-size="42" text-anchor="middle" fill="#e8e8e8">LIGHT</text>`,
    valve: `<circle cx="256" cy="256" r="246" fill="#8a8a8a"/><circle cx="256" cy="256" r="196" fill="#000"/><circle cx="256" cy="256" r="186" fill="#777"/><circle cx="256" cy="256" r="172" fill="none" stroke="#ccc" stroke-width="12"/><text x="256" y="280" font-size="66" text-anchor="middle" fill="#e8e8e8">WATER</text><rect x="226" y="346" width="60" height="26" rx="13" fill="#000"/><rect x="206" y="150" width="100" height="14" fill="#ddd"/>`,
    drain: `<rect x="4" y="76" width="504" height="360" rx="4" fill="#8a8a8a"/><rect x="24" y="96" width="464" height="320" fill="#000"/>${Array.from({ length: 15 }, (_, i) => `<rect x="${32 + i * 30.6}" y="92" width="18" height="328" fill="#b8b8b8"/>`).join("")}<rect x="24" y="160" width="464" height="15" fill="#a0a0a0"/><rect x="24" y="249" width="464" height="15" fill="#a0a0a0"/><rect x="24" y="338" width="464" height="15" fill="#a0a0a0"/>`,
    tree: `<rect x="0" y="0" width="512" height="512" fill="#8a8a8a"/><rect x="14" y="14" width="484" height="484" fill="#6e6e6e"/><circle cx="256" cy="256" r="92" fill="#000"/>${[118, 150, 182, 214].map((r, k) => Array.from({ length: 12 + k * 4 }, (_, i) => { const n = 12 + k * 4, a = (i / n) * 360; return `<rect x="${256 + r - 11}" y="${256 - r * 0.17}" width="17" height="${r * 0.34}" rx="8" fill="#000" transform="rotate(${a} 256 256)"/>`; }).join("")).join("")}<circle cx="256" cy="256" r="98" fill="none" stroke="#c8c8c8" stroke-width="12"/><rect x="253" y="0" width="5" height="165" fill="#000"/><rect x="253" y="347" width="5" height="165" fill="#000"/>`,
  };
  const iron = async (name, x0, y0, soil) => {
    const px = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" ${f}>${svg[name]}</svg>`)).ensureAlpha().raw().toBuffer();
    const h0 = Float32Array.from({ length: 512 * 512 }, (_, i) => px[i * 4] / 255), al = Float32Array.from({ length: 512 * 512 }, (_, i) => px[i * 4 + 3] / 255), h = await wrapBlur(h0, 512, 1.6);
    for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
      const i = y * 512 + x, X = (x + x0) / N, Y = (y + y0) / N, n = fbm(X * 3, Y * 3), raised = step(0.6, 0.85, h[i]), hole = 1 - step(0.08, 0.3, h0[i]);
      const rust = step(0.5, 0.75, n) * (1 - raised * 0.7) * 0.7, base = 0.17 + raised * 0.2 + (nD(X, Y) - 0.5) * 0.06;
      let r = base * (1 + rust * 0.32), g = base * (1 - rust * 0.04), b = base * (1 - rust * 0.22);
      const d = soil && h0[i] < 0.2 ? 0.75 : 0;
      const k = hole * (soil ? 1 : 0.92);
      const q = soil ? 0.05 + G(x, y) * 0.09 : 0.035;
      r = r * (1 - k) + q * k * 1.15; g = g * (1 - k) + q * k; b = b * (1 - k) + q * k * 0.8;
      put(x + x0, y + y0, r, g, b, al[i], (h[i] - 0.5) * 5 + nD(X, Y) * 0.5, clamp(0.72 - raised * 0.3 + d * 0.2 + rust * 0.1));
    }
  };
  await iron("manhole", 0, 512); await iron("vault", 512, 512); await iron("valve", 1024, 512); await iron("drain", 1536, 512); await iron("tree", 0, 1536, true);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 2048; x++) {
    const k = x >> 9, u = ((x & 511) - 255.5) / 256, v = (y - 255.5) / 256, X = x / N, Y = (y + 1024) / N, n = fbm(X * 2, Y * 2) - 0.5, r = Math.hypot(u, v) + n * (k === 1 ? 1.1 : 0.8), fade = 1 - step(0.82, 0.99, Math.max(Math.abs(u), Math.abs(v)));
    if (k === 0) { const a = 1 - step(0.5, 0.62, r); put(x, y + 1024, 0.05, 0.05, 0.052, a * (0.36 + 0.1 * nB(X, Y)) * fade, 0, 0.36); }
    else if (k === 1) { const a = 1 - step(0.4, 0.47, r), rim = 1 - step(0.02, 0.09, Math.abs(r - 0.42)); put(x, y + 1024, 0.09, 0.065, 0.045, Math.max(a * 0.3, rim * 0.42) * fade, 0, 0.62); }
    else if (k === 2) { let a = 0; for (let j = 0; j < 9; j++) { const px = Math.sin(j * 4.7) * 0.6, py = Math.cos(j * 7.1) * 0.6, q = 0.05 + 0.09 * Math.abs(Math.sin(j * 2.9)); a = Math.max(a, 1 - step(q * 0.75, q, Math.hypot(u - px, v - py) + n * 0.12)); } put(x, y + 1024, 0.045, 0.042, 0.04, a * 0.42 * fade, 0, 0.5); }
    else { const a = 1 - step(0.25, 0.85, r); put(x, y + 1024, 0.07, 0.065, 0.06, a * 0.34 * fade * (0.6 + nB(X, Y) * 0.7), 0, 0.7); }
  }
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const k = (y >> 8) * 2 + (x >> 8), u = ((x & 255) - 127.5) / 128, v = ((y & 255) - 127.5) / 128, X = (x + 512) / N, Y = (y + 1536) / N, r = Math.hypot(u * (k & 1 ? 1.25 : 1), v) + (nB(X * 1.3, Y * 1.3) - 0.5) * 0.35, a = 1 - step(0.58, 0.68, r);
    const s = [0.075, 0.3, 0.055, 0.12][k] + (nC(X, Y) - 0.5) * 0.04;
    put(x + 512, y + 1536, s, s * 0.98, s * 0.95, a * [0.72, 0.6, 0.85, 0.6][k], a * (1 - r) * 3, 0.55);
  }
  const cut = async (id, x, y, w, h, gx, gy, tint, turn = 0) => {
    const c = await sharp(SRC + id + "_color.webp").extract({ left: x, top: y, width: w, height: h }).toBuffer(), o = await sharp(SRC + id + "_opacity.webp").extract({ left: x, top: y, width: w, height: h }).toBuffer();
    const rs = (b) => sharp(b).rotate(turn).resize(236, 236, { fit: "fill" }).removeAlpha().toColourspace("srgb").raw().toBuffer();
    const p = await rs(c), q = await rs(o);
    for (let j = 0; j < 236; j++) for (let i = 0; i < 236; i++) {
      const s = (j * 236 + i) * 3, l = (p[s] * 0.35 + p[s + 1] * 0.5 + p[s + 2] * 0.15) / 255;
      put(gx + i + 10, gy + j + 10, ...(tint ? tint.map((t) => clamp(l * t)) : [p[s] / 255 * 0.8, p[s + 1] / 255 * 0.78, p[s + 2] / 255 * 0.75]), q[s] / 255, l * 2, 0.8);
    }
  };
  await cut("LeafSet022", 90, 20, 210, 440, 1024, 1536, [0.95, 0.68, 0.34], 90);
  await cut("LeafSet022", 60, 530, 210, 450, 1280, 1536, [0.8, 0.52, 0.28], 90);
  await cut("LeafSet022", 410, 20, 200, 450, 1536, 1536, [1.05, 0.98, 0.42], 90);
  await cut("LeafSet030", 520, 50, 220, 140, 1792, 1536, null);
  await cut("LeafSet030", 20, 300, 220, 150, 1024, 1792, null);
  for (let k = 0; k < 3; k++) for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const u = (x - 127.5) / 118, v = (y - 127.5) / 118, X = (x + k * 256) / N, Y = y / N;
    if (k < 2) {
      const r = Math.hypot(u * (0.8 + v * 0.18), v * 0.92) + (nB(X, Y) - 0.5) * 0.12 + 0.5 * step(0.16, 0, Math.hypot(u, v + 0.95)), vein = Math.abs(Math.sin(u * 14 + v * 2)) * 0.05;
      const c = k ? [0.9, 0.62, 0.68] : [0.93, 0.87, 0.82], q = 1 - vein - step(0.2, 1, r) * 0.12 - (1 - step(0, 0.25, 1 + v)) * 0.2;
      put(1280 + k * 256 + x, 1792 + y, c[0] * q, c[1] * q, c[2] * q, 1 - step(0.84, 0.88, r), 0, 0.7);
    } else {
      let b = -1, w = 0;
      for (let j = 0; j < 9; j++) { const px = Math.sin(j * 2.4) * 0.45 * (j ? 1 : 0), py = Math.cos(j * 2.4) * 0.42 * (j ? 1 : 0), q = 0.3 + 0.12 * Math.abs(Math.sin(j * 3.3)), d = q - Math.hypot(u - px, v - py) + (nC(X, Y) - 0.5) * 0.08; if (d > b) { b = d; w = j; } }
      const sh = 0.6 + clamp(b * 2.2) * 0.38, bu = w % 4 === 1 ? 0.75 : 0.95;
      put(1792 + x, 1792 + y, sh, sh * (0.86 + 0.1 * bu), sh * (0.45 + 0.4 * bu), b > 0 ? 1 : 0, clamp(b * 3) * 8, 0.8);
    }
  }
  const srgb = (v) => clamp(v) * 255;
  const px = Buffer.alloc(N * N * 4);
  const A = Float32Array.from({ length: N * N }, (_, i) => C[i * 4 + 3]);
  for (let i = 0; i < N * N; i++) {
    const y = Math.floor(i / N), x = i % N, bg = A[i] < 0.004;
    const lit = y >= 1536 && x >= 1024;
    const f = bg && lit ? (y >= 1792 && x >= 1280 ? [0.8, 0.7, 0.6] : [0.45, 0.3, 0.16]) : bg ? [0.06, 0.06, 0.06] : [C[i * 4], C[i * 4 + 1], C[i * 4 + 2]];
    for (let c = 0; c < 3; c++) px[i * 4 + c] = srgb(f[c]);
    px[i * 4 + 3] = A[i] * 255;
  }
  await save(px, N, N, "marks_c", 78);
  const nm = normalFrom(H, N, N, 0.5);
  for (let i = 0; i < N * N; i++) nm[i * 3 + 2] = R[i] * 255;
  await save(nm, N, N, "marks_n", 74, 1024);
};
if (!only || only === "marks") await marks();
if (only === "seams") {
  const N = 2048, { tar, dry } = seams(N), px = await sharp("public/road/marks_c.webp").ensureAlpha().raw().toBuffer(), nor = await sharp("public/road/marks_n.webp").resize(N, N).removeAlpha().raw().toBuffer(), H = new Float32Array(N * N), R = new Float32Array(N * N);
  for (let y = 64; y < 320; y++) for (let x = 0; x < N; x++) { const i = y * N + x, [s, a, h, rough] = (y < 192 ? tar : dry)(x, y); H[i] = h; R[i] = rough; [s, s * 0.98, s * 0.97, a].forEach((v, c) => { px[i * 4 + c] = clamp(v) * 255; }); }
  const nm = normalFrom(H, N, N, 0.5);
  for (let i = 64 * N; i < 320 * N; i++) { nor[i * 3] = nm[i * 3]; nor[i * 3 + 1] = nm[i * 3 + 1]; nor[i * 3 + 2] = R[i] * 255; }
  await save(px, N, N, "marks_c", 84); await save(nor, N, N, "marks_n", 80, 1024);
}
