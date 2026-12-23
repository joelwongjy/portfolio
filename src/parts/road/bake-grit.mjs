import sharp from "sharp";

const OUT = "public/road/";
let seed = 11;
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
const field = (n, jitter) => {
  const p = Array.from({ length: n * n }, () => ({ x: 0.5 + (rnd() - 0.5) * jitter, y: 0.5 + (rnd() - 0.5) * jitter, r: rnd(), h: rnd(), t: rnd(), a: rnd() * 6.283, s: rnd() }));
  return (x, y) => {
    const X = x * n, Y = y * n, i = Math.floor(X), j = Math.floor(Y);
    let a = null, d1 = 9, d2 = 9, ax = 0, ay = 0, bx = 0, by = 0;
    for (let v = -1; v < 2; v++) for (let u = -1; u < 2; u++) {
      const c = p[((j + v + n) % n) * n + ((i + u + n) % n)], dx = i + u + c.x - X, dy = j + v + c.y - Y, d = Math.hypot(dx, dy) - c.r * 0.16;
      if (d < d1) { d2 = d1; bx = ax; by = ay; d1 = d; a = c; ax = dx; ay = dy; } else if (d < d2) { d2 = d; bx = dx; by = dy; }
    }
    return { c: a, d1, d2, dx: ax, dy: ay, edge: (d2 - d1) * 0.5 };
  };
};

const grit = async () => {
  const N = 1024, big = field(62, 0.95), small = field(150, 0.95), n1 = noise(24), n2 = noise(200), n3 = noise(400);
  const H = new Float32Array(N * N), T = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, w = 0.004 * (n2(u, v) - 0.5), b = big(u + w, v - w), s = small(u, v), i = y * N + x;
    const on = b.c.s > 0.16 ? 1 : 0, q = clamp((b.edge - 0.02) / 0.36), face = Math.sqrt(q * (2 - q)) * on, top = 0.62 + b.c.h * 0.5 + (b.dx * Math.cos(b.c.a) + b.dy * Math.sin(b.c.a)) * 0.3;
    const pq = clamp((s.edge - 0.02) / 0.4), pebble = Math.sqrt(pq * (2 - pq)) * (0.16 + s.c.h * 0.3), rough = (n3(u, v) - 0.5) * 0.09 + (n1(u, v) - 0.5) * 0.12;
    const h = Math.max(face * top, pebble) + rough;
    H[i] = h;
    const tone = face * top > pebble ? 0.44 + (b.c.t - 0.5) * 0.17 + (b.c.t > 0.95 ? 0.16 : 0) : 0.4 + (s.c.t - 0.5) * 0.16;
    T[i] = clamp(tone * (0.4 + 0.72 * step(-0.05, 0.6, h)) + (n3(v, u) - 0.5) * 0.07);
  }
  let m = 0; for (const t of T) m += t; m /= T.length;
  const px = Buffer.alloc(N * N * 3), at = (a, b) => H[((b + N) % N) * N + ((a + N) % N)];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const dx = (at(x + 1, y) - at(x - 1, y)) * 4.4, dy = (at(x, y - 1) - at(x, y + 1)) * 4.4, l = Math.hypot(dx, dy, 1), i = (y * N + x) * 3;
    px[i] = (-dx / l * 0.5 + 0.5) * 255; px[i + 1] = (-dy / l * 0.5 + 0.5) * 255; px[i + 2] = clamp(T[y * N + x] / m * 0.5) * 255;
  }
  await sharp(px, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 74, smartSubsample: true }).toFile(OUT + "grit.webp").then((r) => console.log("grit", Math.round(r.size / 1024) + "K"));
};

const wear = async () => {
  const N = 1024, cell = field(5, 0.9), fine = field(13, 0.95), a = noise(4), b = noise(12), c = noise(36), d = noise(110), e = noise(300), gum = field(26, 0.9), oil = field(7, 0.9);
  const px = Buffer.alloc(N * N * 3);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = x / N, v = y / N, i = (y * N + x) * 3, w = (c(u, v) - 0.5) * 0.018 + (d(u, v) - 0.5) * 0.007, w2 = (c(v, u) - 0.5) * 0.018 + (d(v, u) - 0.5) * 0.007;
    const p = cell(u + w, v + w2), q = fine(u + w * 0.7, v + w2 * 0.7);
    const wide = 0.003 + 0.006 * b(u, v), main = 1 - step(wide * 0.5, wide * 1.6, p.edge), web = (1 - step(0.012, 0.045, q.edge)) * step(0.54, 0.72, a(v, u) * 0.6 + b(u, v) * 0.4);
    const crack = Math.max(main * step(0.34, 0.5, a(u, v) * 0.65 + b(v, u) * 0.35), web * 0.75) * (0.55 + 0.45 * step(0.25, 0.5, e(u, v)));
    const basin = a(u, v) * 0.5 + b(u, v) * 0.28 + c(u, v) * 0.15 + d(u, v) * 0.07;
    const g = gum(u, v), o = oil(u + w, v + w2), spot = g.c.s > 0.72 ? 1 - step(0.09 + g.c.h * 0.07, 0.15 + g.c.h * 0.09, Math.hypot(g.dx, g.dy) + (c(u, v) - 0.5) * 0.12) : 0;
    const drip = o.c.s > 0.6 ? (1 - step(0.02, 0.2 + o.c.h * 0.16, Math.hypot(o.dx, o.dy) + (b(u, v) - 0.5) * 0.24)) * (0.35 + 0.65 * d(u, v)) : 0;
    px[i] = clamp(crack) * 255; px[i + 1] = clamp((basin - 0.2) / 0.6) * 255; px[i + 2] = clamp(Math.max(spot * 0.8, drip * 0.7)) * 255;
  }
  await sharp(px, { raw: { width: N, height: N, channels: 3 } }).webp({ quality: 78, smartSubsample: true }).toFile(OUT + "wear.webp").then((r) => console.log("wear", Math.round(r.size / 1024) + "K"));
};
await Promise.all([grit(), wear()]);
