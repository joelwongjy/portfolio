const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const R = rng(7);
const G = Float32Array.from({ length: 65536 }, R);
const ease = (t) => t * t * (3 - 2 * t);
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), a = ease(x - i), b = ease(y - j), g = (p, q) => G[((q & 255) << 8) | (p & 255)]; return (g(i, j) * (1 - a) + g(i + 1, j) * a) * (1 - b) + (g(i, j + 1) * (1 - a) + g(i + 1, j + 1) * a) * b; };
const fbm = (x, y, n = 5) => { let s = 0, w = 0.5, t = 0; for (let k = 0; k < n; k++) { s += w * noise(x + k * 17.3, y + k * 9.1); t += w; w *= 0.5; x *= 2.03; y *= 2.03; } return s / t; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ramp = (stops, t) => { for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) return mix(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0])); return stops.at(-1)[1]; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const css = (c, a = 1) => `rgba(${c.map((v) => Math.max(0, Math.min(255, v | 0))).join(",")},${a})`;
const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const fill = (c, f) => { const g = c.getContext("2d", { willReadFrequently: true }), im = g.getImageData(0, 0, c.width, c.height), d = im.data; for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) { const o = (y * c.width + x) * 4, v = f(x, y, [d[o], d[o + 1], d[o + 2]]); d[o] = v[0]; d[o + 1] = v[1]; d[o + 2] = v[2]; d[o + 3] = 255; } g.putImageData(im, 0, 0); return g; };

const ball = (g, x, y, r, tones, light, o = {}) => {
  const n = Math.ceil(r * 2 + 4), c = sheet(n, n), q = c.getContext("2d"), im = q.createImageData(n, n), L = Math.hypot(...light), l = light.map((v) => v / L), sd = R() * 99;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (i - n / 2) / r, v = (j - n / 2) / r, d = Math.hypot(u, v), k = (j * n + i) * 4;
    if (d > 1.02) continue;
    const z = Math.sqrt(Math.max(0, 1 - d * d)), lit = u * l[0] + v * l[1] + z * l[2], band = o.bands ? 0.5 + 0.5 * Math.sin((v * 0.94 + u * 0.3 + fbm(u * 2 + sd, v * 5, 4) * 0.7) * o.bands) : fbm(u * 2.4 + sd, v * 2.4 + z, 5), pits = o.pits ? step(0.62, 0.7, noise(u * 6 + sd, v * 6)) * 0.35 : 0;
    const shade = step(-0.12, 0.85, lit + (fbm(u * 5 + sd, v * 5, 3) - 0.5) * 0.24), base = mix(mix(tones[1], tones[2], band), tones[1], pits), col = mix(tones[0], base, shade), rim = Math.pow(1 - z, 3) * step(0, 0.5, lit) * 0.6;
    const out = mix(col, tones[3], rim);
    im.data[k] = out[0]; im.data[k + 1] = out[1]; im.data[k + 2] = out[2]; im.data[k + 3] = 255 * (1 - step(0.985, 1.015, d));
  }
  q.putImageData(im, 0, 0); g.drawImage(c, x - n / 2, y - n / 2);
};
const flame = (g, x, y, a, len, w, hot = 1) => {
  g.save(); g.translate(x, y); g.rotate(a); g.globalCompositeOperation = "screen";
  for (let i = 0; i < 46; i++) {
    const s = R(), off = (R() - 0.5) * w * 1.5, L = len * (0.35 + 0.65 * R()), k = 1 - Math.abs(off) / w, gr = g.createLinearGradient(0, 0, -L, 0);
    gr.addColorStop(0, css(mix(hex("#ffc93c"), hex("#fff6cf"), k), 0.5 * hot)); gr.addColorStop(0.12, css(hex("#ff9d3a"), 0.42 * hot)); gr.addColorStop(0.42, css(hex("#e0553a"), 0.2)); gr.addColorStop(1, css(hex("#6a2f5a"), 0));
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, off * 0.35); g.quadraticCurveTo(-L * 0.3, off * 1.1 + (s - 0.5) * w * 0.4, -L, off * 1.9); g.quadraticCurveTo(-L * 0.3, off * 0.7, 0, off * 0.2); g.fill();
  }
  g.restore();
};
const ship = (g, x, y, a, s, hull, fin, o = {}) => {
  const tail = o.tail ?? 3.4, warm = [255, 176, 92];
  for (const [oy, w, hot] of [[-0.018, 0.05, 1], [0.05, 0.034, 0.8]]) flame(g, x - Math.cos(a) * s * 0.44 - Math.sin(a) * s * oy, y - Math.sin(a) * s * 0.44 + Math.cos(a) * s * oy, a, s * tail, s * w, hot);
  g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s);
  const grade = (x0, y0, x1, y1, list) => { const q = g.createLinearGradient(x0, y0, x1, y1); list.forEach(([t, c, k = 1]) => q.addColorStop(t, css(c, k))); return q; };
  const deep = mix(hull, [8, 10, 34], 0.78), mid = mix(hull, [20, 26, 70], 0.3), pale = mix(hull, [236, 246, 255], 0.62), path = (f, q) => { g.beginPath(); f(); g.closePath(); g.fillStyle = q; g.fill(); };
  path(() => { g.moveTo(0.16, -0.03); g.bezierCurveTo(-0.02, -0.075, -0.2, -0.15, -0.4, -0.205); g.bezierCurveTo(-0.44, -0.212, -0.47, -0.2, -0.45, -0.18); g.bezierCurveTo(-0.38, -0.12, -0.34, -0.07, -0.32, -0.02); }, grade(0.1, -0.03, -0.42, -0.2, [[0, mid], [0.6, mix(fin, deep, 0.35)], [1, mix(fin, [255, 220, 190], 0.25)]]));
  path(() => { g.moveTo(-0.2, -0.05); g.bezierCurveTo(-0.32, -0.1, -0.4, -0.2, -0.52, -0.25); g.bezierCurveTo(-0.51, -0.17, -0.48, -0.09, -0.45, -0.03); }, grade(-0.2, -0.05, -0.5, -0.24, [[0, deep], [1, mix(fin, [255, 210, 170], 0.3)]]));
  path(() => { g.moveTo(0.62, 0.018); g.bezierCurveTo(0.44, -0.03, 0.26, -0.066, 0.06, -0.072); g.bezierCurveTo(-0.14, -0.076, -0.32, -0.06, -0.46, -0.03); g.bezierCurveTo(-0.475, 0.0, -0.475, 0.04, -0.45, 0.066); g.bezierCurveTo(-0.24, 0.088, 0.02, 0.084, 0.24, 0.06); g.bezierCurveTo(0.4, 0.044, 0.52, 0.03, 0.62, 0.018); }, grade(0, -0.075, 0, 0.088, [[0, pale], [0.2, mix(hull, [220, 236, 255], 0.3)], [0.44, hull], [0.66, mid], [0.86, deep], [1, mix(deep, warm, 0.62)]]));
  g.save(); g.globalCompositeOperation = "screen"; path(() => { g.moveTo(0.5, 0.0); g.bezierCurveTo(0.3, -0.05, 0.1, -0.066, -0.16, -0.06); g.bezierCurveTo(0.08, -0.046, 0.3, -0.026, 0.5, 0.0); }, "rgba(240,248,255,.5)"); g.restore();
  path(() => { g.moveTo(0.33, -0.043); g.bezierCurveTo(0.26, -0.084, 0.16, -0.106, 0.07, -0.1); g.bezierCurveTo(0.0, -0.096, -0.05, -0.084, -0.09, -0.07); g.bezierCurveTo(0.06, -0.074, 0.2, -0.062, 0.33, -0.043); }, grade(0.3, -0.1, -0.06, -0.05, [[0, [168, 226, 246]], [0.35, [46, 96, 150]], [1, [10, 18, 48]]]));
  path(() => { g.moveTo(0.22, 0.03); g.bezierCurveTo(0.04, 0.06, -0.16, 0.13, -0.34, 0.235); g.bezierCurveTo(-0.42, 0.28, -0.52, 0.31, -0.62, 0.315); g.bezierCurveTo(-0.6, 0.27, -0.52, 0.2, -0.47, 0.13); g.bezierCurveTo(-0.45, 0.09, -0.42, 0.055, -0.36, 0.04); g.bezierCurveTo(-0.16, 0.012, 0.06, 0.014, 0.22, 0.03); }, grade(0.0, 0.0, -0.3, 0.3, [[0, mix(hull, [230, 240, 255], 0.4)], [0.3, hull], [0.58, mix(hull, fin, 0.55)], [0.86, fin], [1, mix(fin, warm, 0.5)]]));
  path(() => { g.moveTo(0.16, 0.036); g.bezierCurveTo(-0.04, 0.066, -0.2, 0.138, -0.36, 0.236); g.bezierCurveTo(-0.44, 0.284, -0.53, 0.31, -0.62, 0.315); g.bezierCurveTo(-0.5, 0.29, -0.4, 0.23, -0.3, 0.172); g.bezierCurveTo(-0.16, 0.096, 0.0, 0.054, 0.16, 0.036); }, css(mix(fin, [255, 214, 150], 0.72), 0.85));
  g.lineCap = "round"; for (const [p, c, w] of [[[[0.44, 0.004], [0.1, 0.0], [-0.44, 0.012]], css(deep, 0.5), 0.006], [[[-0.04, 0.05], [-0.22, 0.1], [-0.42, 0.2]], css(deep, 0.45), 0.006], [[[-0.14, 0.042], [-0.3, 0.07], [-0.44, 0.14]], css(pale, 0.5), 0.005], [[[0.6, 0.02], [0.3, 0.056], [-0.1, 0.082]], css(warm, 0.55), 0.007]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(...p[0]); g.quadraticCurveTo(...p[1], ...p[2]); g.stroke(); }
  for (const [oy, r] of [[-0.012, 0.03], [0.044, 0.022]]) { const q = g.createRadialGradient(-0.465, oy, 0, -0.465, oy, r * 2.6); q.addColorStop(0, "rgba(255,252,232,1)"); q.addColorStop(0.35, "rgba(255,206,110,.9)"); q.addColorStop(1, "rgba(255,120,50,0)"); g.save(); g.globalCompositeOperation = "screen"; g.fillStyle = q; g.fillRect(-0.6, oy - 0.1, 0.26, 0.2); g.restore(); }
  g.restore();
};
const paintOver = (c, layers, flow) => {
  const g = c.getContext("2d", { willReadFrequently: true }), W = c.width, H = c.height;
  g.lineCap = "round";
  for (const [grid, width, len, alpha, need, cap] of layers) {
    const src = g.getImageData(0, 0, W, H).data, lum = (x, y) => { x = Math.max(0, Math.min(W - 1, x | 0)); y = Math.max(0, Math.min(H - 1, y | 0)); const o = (y * W + x) * 4; return src[o] * 0.3 + src[o + 1] * 0.59 + src[o + 2] * 0.11; };
    const spots = [];
    for (let y = 0; y < H; y += grid) for (let x = 0; x < W; x += grid) spots.push([x + (R() - 0.5) * grid * 1.6, y + (R() - 0.5) * grid * 1.6]);
    for (let i = spots.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [spots[i], spots[j]] = [spots[j], spots[i]]; }
    for (const [sx, sy] of spots) {
      const e = Math.max(2, width * 0.5), gx = lum(sx + e, sy) - lum(sx - e, sy), gy = lum(sx, sy + e) - lum(sx, sy - e), m = Math.hypot(gx, gy);
      if (m < need || (cap && m > cap)) continue;
      const X = Math.max(0, Math.min(W - 1, sx | 0)), Y = Math.max(0, Math.min(H - 1, sy | 0)), o = (Y * W + X) * 4, col = [src[o], src[o + 1], src[o + 2]], j = (R() - 0.5) * 20, tint = [col[0] + j + (R() - 0.5) * 9, col[1] + j + (R() - 0.5) * 6, col[2] + j + (R() - 0.5) * 11];
      let a = m > 7 ? Math.atan2(gx, -gy) : flow(sx, sy); a += (R() - 0.5) * 0.35;
      const L = len * (0.6 + R() * 0.8) * (m > 30 ? 0.4 : 1), bend = (R() - 0.5) * 0.5, hairs = Math.max(2, Math.round(width / 2.4));
      for (let k = 0; k < hairs; k++) {
        const f = (k / Math.max(1, hairs - 1) - 0.5) * width * 0.82, v = (R() - 0.5) * 22, nx = -Math.sin(a) * f, ny = Math.cos(a) * f, s0 = L * (0.42 + R() * 0.14), s1 = L * (0.36 + R() * 0.24);
        g.strokeStyle = css([tint[0] + v, tint[1] + v, tint[2] + v], alpha * (0.6 + 0.4 * R())); g.lineWidth = Math.max(1, (width / hairs) * (1 + R() * 0.7));
        g.beginPath(); g.moveTo(sx + nx - Math.cos(a) * s0, sy + ny - Math.sin(a) * s0); g.quadraticCurveTo(sx + nx + Math.sin(a) * bend * L * 0.4, sy + ny - Math.cos(a) * bend * L * 0.4, sx + nx + Math.cos(a) * s1, sy + ny + Math.sin(a) * s1); g.stroke();
      }
    }
  }
};
const stars = (g, n, W, H, free) => { for (let i = 0; i < n; i++) { const x = R() * W, y = R() * H; if (!free(x, y)) continue; const s = Math.pow(R(), 16) * 3.8 + 0.6, c = R(); g.fillStyle = css(c < 0.6 ? [226, 238, 255] : c < 0.85 ? [140, 200, 255] : [255, 226, 180], 0.45 + 0.55 * R()); g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); if (s > 4.15) { g.lineWidth = 1; g.strokeStyle = "rgba(200,225,255,.5)"; g.beginPath(); g.moveTo(x - s * 5, y); g.lineTo(x + s * 5, y); g.moveTo(x, y - s * 5); g.lineTo(x, y + s * 5); g.stroke(); } } };

window.mural = () => {
  const W = 4096, H = 656, c = sheet(W, H), px = 640, py = 2230, pr = 1905, g0 = c.getContext("2d");
  g0.fillRect(0, 0, W, H);
  const land = (x, y) => (Math.hypot(x - px, y - py) - pr) / pr;
  const g = fill(c, (x, y) => {
    const u = x / H, v = y / H, warp = fbm(u * 1.3, v * 1.3 + 4) - 0.5, d = land(x, y);
    if (d < 0) {
      const ang = Math.atan2(y - py, x - px), dep = -d, t = fbm(ang * 13 + warp, dep * 50 + warp * 3, 6), sun = step(-2.75, -1.2, ang), ridge = Math.abs(fbm(ang * 34 + warp * 2, dep * 46 + 5, 6) - 0.5) * 2;
      let col = ramp([[0, hex("#ffe27a")], [0.012, hex("#ffc531")], [0.04, hex("#f0941f")], [0.08, hex("#d4581f")], [0.14, hex("#9c3520")], [0.6, hex("#5c1f1f")]], dep + (t - 0.5) * 0.13);
      col = mix(col, hex("#4a1a1c"), step(0.24, 0.03, ridge) * step(0.025, 0.1, dep) * 0.8); col = mix(col, hex("#ffd98a"), step(0.55, 0.8, t) * 0.32 * step(0.3, 0.05, dep));
      return mix(mix(col, hex("#3a1330"), 0.55), col, 0.25 + 0.75 * sun);
    }
    const cloud = fbm(u * 1.1 + warp * 1.6, v * 1.7 - u * 0.35 + warp, 6), arm = Math.exp(-Math.pow((v - 0.32 + 0.12 * Math.sin(u * 1.4) - warp * 0.6) * 3.1, 2)), glow = step(0.36, 0.72, cloud) * arm;
    let col = mix(hex("#050b20"), hex("#0a1d52"), step(0.25, 0.7, cloud)); col = mix(col, hex("#1449a8"), glow * 0.95); col = mix(col, hex("#38a2dc"), Math.pow(glow, 3) * 0.75); col = mix(col, hex("#5b2a6b"), step(0.52, 0.72, fbm(u * 0.8 + 9, v + 3, 5)) * 0.38 * step(3.4, 0.6, u));
    return mix(col, hex("#ffb347"), Math.exp(-d * 34) * 0.85 * step(-0.1, 0.8, x / px));
  });
  const flow = (x, y) => { const d = land(x, y); return d < 0.004 ? Math.atan2(y - py, x - px) + Math.PI / 2 : -0.3 + (noise(x / 260, y / 260) - 0.5) * 1.3; };
  paintOver(c, [[12, 17, 62, 0.5, 0, 26], [7, 8, 28, 0.55, 2, 34], [5, 3.6, 13, 0.6, 8]], flow);
  stars(g, 6800, W, H, (x, y) => land(x, y) > 0.02);
  g.save(); g.globalCompositeOperation = "screen"; const sun = g.createRadialGradient(1500, 452, 4, 1500, 452, 260); sun.addColorStop(0, "rgba(255,250,225,1)"); sun.addColorStop(0.07, "rgba(255,224,140,.75)"); sun.addColorStop(0.35, "rgba(240,130,60,.25)"); sun.addColorStop(1, "rgba(80,40,90,0)"); g.fillStyle = sun; g.fillRect(1200, 150, 620, 506); g.restore();
  const lit = [-0.7, 0.55, 0.5];
  ball(g, 330, 118, 58, [hex("#1a1020"), hex("#7a4a34"), hex("#c98d58"), hex("#ffd9a0")], [0.8, 0.5, 0.5], { pits: 1 });
  ball(g, 1300, 104, 44, [hex("#170f22"), hex("#8a5a3e"), hex("#d9a468"), hex("#ffe2b0")], [0.3, 0.9, 0.5], { pits: 1 });
  const ringed = (x, y, r, tilt, tones, bands) => {
    const ring = (front) => { g.save(); g.translate(x, y); g.rotate(tilt); for (let k = 0; k < 26; k++) { const q = 1.36 + k * 0.036; if (k > 15 && k < 18) continue; g.beginPath(); g.ellipse(0, 0, r * q, r * q * 0.23, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); g.lineWidth = r * 0.03; g.strokeStyle = css(mix(hex("#d8e6c8"), hex("#2f7f86"), noise(k * 1.7, 3)), 0.5 + 0.4 * noise(k * 2.3, 8)); g.stroke(); } g.restore(); };
    ring(false); ball(g, x, y, r, tones, lit, { bands }); ring(true);
  };
  ringed(3010, 372, 172, -0.32, [hex("#06222e"), hex("#1f6f6c"), hex("#7fc9a4"), hex("#e4ffd8")], 13);
  ball(g, 2532, 150, 38, [hex("#120e22"), hex("#6a4b6b"), hex("#b98c94"), hex("#ffd9c8")], lit, { pits: 1 }); ball(g, 3420, 118, 27, [hex("#0b1430"), hex("#3a5f8c"), hex("#8fb9d8"), hex("#eaf6ff")], lit); ball(g, 2700, 560, 16, [hex("#101828"), hex("#54707c"), hex("#a4c2c0"), hex("#fff")].map((q) => (q.some(Number.isNaN) ? [255, 255, 255] : q)), lit);
  const mx = 3990, my = 1000, mr = 520;
  ball(g, mx, my, mr, [hex("#0a1838"), hex("#23538f"), hex("#6aa9d6"), hex("#d9f2ff")], [-0.6, -0.8, 0.35], { pits: 1 });
  const base = (a) => [mx + Math.cos(a) * mr, my + Math.sin(a) * mr];
  [[-2.02, 150, 34], [-1.9, 92, 24], [-1.76, 208, 46], [-1.63, 120, 28], [-1.52, 168, 36]].forEach(([a, h, w]) => {
    const [x, y] = base(a), body = g.createLinearGradient(x - w, 0, x + w, 0); body.addColorStop(0, "#ffd9a8"); body.addColorStop(0.35, "#dfe7ee"); body.addColorStop(1, "#27416e");
    g.fillStyle = body; g.beginPath(); g.moveTo(x - w * 0.34, y + 12); g.lineTo(x - w * 0.1, y - h * 0.72); g.lineTo(x + w * 0.1, y - h * 0.72); g.lineTo(x + w * 0.34, y + 12); g.fill();
    g.beginPath(); g.ellipse(x, y - h * 0.72, w, w * 0.2, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(x, y - h * 0.75, w * 0.7, w * 0.44, 0, Math.PI, 0); g.fill(); g.fillStyle = "#ffe08a"; for (let k = -3; k < 4; k++) g.fillRect(x + k * w * 0.24 - 2, y - h * 0.72 - 3, 5, 5);
    g.strokeStyle = "#eef4fa"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y - h * 0.8); g.lineTo(x, y - h * 1.06); g.stroke();
    g.save(); g.globalCompositeOperation = "screen"; const beam = g.createLinearGradient(0, y - h, 0, y - h - 250); beam.addColorStop(0, "rgba(70,190,255,.4)"); beam.addColorStop(1, "rgba(70,190,255,0)"); g.fillStyle = beam; g.beginPath(); g.moveTo(x - 3, y - h); g.lineTo(x - 26, y - h - 250); g.lineTo(x + 26, y - h - 250); g.lineTo(x + 3, y - h); g.fill(); g.restore();
  });
  const teal = hex("#4b78a8"), navy = hex("#59609c"), red = hex("#c4482f"), gold = hex("#d9922f");
  const steel = hex("#7f9fc8"), violet = hex("#6d74b4"), slate = hex("#5d86ac");
  ship(g, 700, 190, -0.15, 250, violet, red); ship(g, 1040, 330, -0.12, 150, slate, gold, { tail: 4.2 }); ship(g, 1760, 200, -0.16, 330, steel, red, { tail: 3 }); ship(g, 2300, 372, -0.13, 520, violet, hex("#cf5a34"), { tail: 2.4 }); ship(g, 2650, 84, -0.18, 150, steel, gold, { tail: 4.4 }); ship(g, 1240, 498, -0.08, 175, hex("#8c5f74"), gold, { tail: 3.6 });
  paintOver(c, [[5, 3.2, 11, 0.34, 3, 60], [4, 2, 7, 0.3, 26]], flow);
  g.lineCap = "round";
  for (const [x, y, w, h, a] of [[420, 520, 330, 44, -0.12], [1500, 74, 420, 60, -0.2], [2840, 520, 420, 70, -0.16], [3560, 300, 300, 80, 0.1], [2360, 560, 260, 32, -0.08]]) { g.strokeStyle = "rgba(225,240,255,.5)"; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, w, h, a, 3.4, 6.0); g.stroke(); g.strokeStyle = "rgba(255,190,110,.35)"; g.beginPath(); g.ellipse(x + 14, y + 10, w * 0.92, h * 0.9, a, 3.6, 5.8); g.stroke(); }
  return c;
};

const star5 = (g, x, y, r, a, col) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 10; i++) { const q = a + (i * Math.PI) / 5, k = i % 2 ? r * 0.42 : r; g.lineTo(x + Math.cos(q) * k, y + Math.sin(q) * k); } g.fill(); };
const ceiling = (g, S) => {
  const c = sheet(S, S), q = fill(c, (x, y) => { const n = fbm(x / 190, y / 190, 5), m = fbm(x / 42, y / 42, 3); return mix(mix(hex("#0d2b52"), hex("#1c4f86"), step(0.3, 0.7, n)), hex("#2a5f93"), (m - 0.5) * 0.5); });
  const blob = (pts, col, line, w) => { const n = pts.length, P = (i) => pts[(i + n) % n].map((v) => v * S); q.beginPath(); for (let i = 0; i < n; i++) { const a = P(i - 1), b = P(i), d = P(i + 1), e = P(i + 2); if (!i) q.moveTo(...b); q.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, ...d); } if (col) { q.fillStyle = col; q.fill(); } if (line) { q.strokeStyle = line; q.lineWidth = w; q.stroke(); } };
  const swirl = (pts, inner) => { blob(pts, "#c4682f", "#c4682f", 74); blob(pts, null, "#d9b27a", 40); blob(pts, null, "#a8482c", 16); blob(pts, inner, null); };
  swirl([[0.04, 0.1], [0.3, 0.03], [0.56, 0.12], [0.5, 0.34], [0.24, 0.42], [0.03, 0.3]], "#123b6c"); swirl([[0.6, 0.42], [0.86, 0.36], [1.0, 0.56], [0.9, 0.84], [0.66, 0.8], [0.52, 0.6]], "#1a2f5e"); swirl([[-0.02, 0.62], [0.22, 0.58], [0.4, 0.74], [0.3, 0.97], [0.05, 1.0]], "#17496f");
  blob([[0.66, 0.02], [0.9, 0.05], [0.98, 0.2], [0.8, 0.29], [0.64, 0.18]], "#2b2140", "#dcc08e", 14);
  q.save(); q.translate(0.76 * S, 0.6 * S); for (let i = 0; i < 44; i++) { q.rotate((Math.PI * 2) / 44); q.strokeStyle = "rgba(228,190,104,.75)"; q.lineWidth = i % 2 ? 3 : 6; q.beginPath(); q.moveTo(58, 0); q.lineTo(i % 2 ? 128 : 186, 0); q.stroke(); } q.restore();
  for (const [x, y, r] of [[0.76, 0.6, 0.042], [0.2, 0.2, 0.062], [0.16, 0.8, 0.07], [0.46, 0.5, 0.03], [0.88, 0.94, 0.04]]) { ball(q, x * S, y * S, r * S, [hex("#5a3420"), hex("#b5793a"), hex("#dcae62"), hex("#fff0c4")], [-0.5, -0.5, 0.7], { bands: 7 }); q.strokeStyle = "#e6d8b4"; q.lineWidth = 9; q.beginPath(); q.arc(x * S, y * S, r * S + 6, 0, 7); q.stroke(); }
  for (let i = 0; i < 90; i++) star5(q, (0.3 + R() * 0.3) * S, (0.03 + R() * 0.26) * S * (0.6 + R()), 7 + R() * 17, R() * 6, i % 5 ? "#e2b04a" : "#f3e3b4");
  for (let i = 0; i < 70; i++) star5(q, R() * S, R() * S, 5 + R() * 9, R() * 6, "#d9a848");
  paintOver(c, [[12, 13, 44, 0.3, 0, 10], [5, 2.4, 9, 0.3, 8]], (x, y) => (noise(x / 160, y / 160) - 0.5) * 7);
  g.drawImage(c, 0, 0);
};
const chart = (g, X, Y, W, H) => {
  const c = sheet(W, H), q = fill(c, (x, y) => { const u = x / H, v = y / H, n = fbm(u * 1.6, v * 2.2, 5), p = 0.92 + 0.16 * noise(Math.floor(u / 0.31) * 7.7, 2); return mix(hex("#0f1d3c"), hex("#294c86"), step(0.2, 0.85, n * 0.5 + (1 - v) * 0.4)).map((k) => k * p); });
  q.save(); q.beginPath(); q.moveTo(0.3 * W, 0); q.lineTo(0.66 * W, 0); q.lineTo(0.62 * W, H); q.lineTo(0.34 * W, H); q.clip();
  const sky = q.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#3f79b4"); sky.addColorStop(0.55, "#a9d2e6"); sky.addColorStop(1, "#e9f1ee"); q.fillStyle = sky; q.fillRect(0, 0, W, H);
  for (let k = 0; k < 5; k++) { q.fillStyle = css(mix(hex("#7fa6c8"), hex("#dfeaf0"), 1 - k / 5), 0.95); q.beginPath(); q.moveTo(0, H); for (let x = 0; x <= W; x += 6) q.lineTo(x, H * (0.48 + k * 0.1) - (Math.abs(fbm(x / (120 - k * 12) + k * 31, k * 3.3, 5) - 0.5) * 2 > 0.12 ? 1 : 0.6) * H * 0.42 * fbm(x / (150 - k * 14) + k * 31, k * 3.3, 5) * (1 - k * 0.13)); q.lineTo(W, H); q.fill(); }
  for (const k of [0, 1]) ship(q, W * (0.47 + k * 0.035), H * (0.27 + k * 0.27), -0.13, 210, hex("#8aa3c8"), k ? hex("#d98a2f") : hex("#b83a34"));
  q.restore(); paintOver(c, [[8, 8, 30, 0.35, 0, 9], [4, 1.8, 6, 0.3, 9]], () => -0.05);
  q.strokeStyle = "#aebfd4"; q.lineWidth = 7; q.beginPath(); q.moveTo(0.3 * W, -9); q.lineTo(0.34 * W, H + 9); q.moveTo(0.66 * W, -9); q.lineTo(0.62 * W, H + 9); q.stroke();
  const arcs = (x, y, n, r0, dr) => { for (let i = 0; i < n; i++) { q.strokeStyle = i % 3 ? "rgba(126,170,220,.62)" : "rgba(196,220,240,.85)"; q.lineWidth = i % 3 ? 2 : 4; const a = R() * 6; q.beginPath(); q.arc(x, y, r0 + i * dr, a, a + 2.4 + R() * 3.4); q.stroke(); } for (let i = 0; i < 14; i++) { const a = R() * 7, r = r0 + ((R() * n) | 0) * dr; q.fillStyle = i % 4 ? "#a9cbea" : "#e0a24a"; q.beginPath(); q.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 5, 0, 7); q.fill(); } };
  arcs(0.12 * W, 0.62 * H, 9, 26, 24); arcs(0.86 * W, 0.4 * H, 11, 20, 23);
  g.drawImage(c, X, Y);
};
const words = (g, t, x, y, size, font, col, max = 1e9, align = "left") => { g.font = `${size}px ${font}`; g.fillStyle = col; g.textAlign = align; g.textBaseline = "alphabetic"; g.fillText(t, x, y, max); };
window.art = async () => {
  await Promise.all([...document.fonts].map((f) => f.load()));
  const c = sheet(2048, 2048), g = c.getContext("2d", { willReadFrequently: true });
  ceiling(g, 1536); chart(g, 0, 1536, 2048, 400);
  const board = (y, title, rows, pick) => {
    g.save(); g.translate(1536, y); const b = g.createLinearGradient(0, 0, 0, 300); b.addColorStop(0, "#0e1d38"); b.addColorStop(1, "#172c4e"); g.fillStyle = b; g.fillRect(0, 0, 512, 300); g.fillStyle = "#d9762f"; g.fillRect(0, 0, 512, 52); words(g, title, 24, 39, 34, "Righteous", "#fff4dc", 464);
    rows.forEach((r, i) => { const Y = 92 + i * 33; words(g, r, 24, Y, 23, "Righteous", i === 0 ? "#ffd27a" : "#e9eef4", 280); g.fillStyle = "rgba(190,215,240,.25)"; g.fillRect(24, Y + 9, 270, 1.5); }); pick(g); g.restore();
  };
  const plate = (q, x, y, r) => { q.fillStyle = "#e8e6df"; q.beginPath(); q.ellipse(x, y, r, r * 0.62, 0, 0, 7); q.fill(); q.fillStyle = "#c9ccd0"; q.beginPath(); q.ellipse(x, y, r * 0.74, r * 0.44, 0, 0, 7); q.fill(); };
  board(0, "FROM THE GRILL", ["SHARED PLATTER", "GRILLED CHICKEN", "CHEESEBURGER", "VEGGIE BURGER", "CORN ON THE COB", "FRIES"], (q) => { plate(q, 400, 190, 96); for (const [y, col, h] of [[196, "#9a5a24", 26], [184, "#4f7f2a", 12], [174, "#5a2c18", 22], [164, "#f0b93a", 10], [146, "#c47a30", 34]]) { q.fillStyle = col; q.beginPath(); q.ellipse(400, y, 56, h * 0.62, 0, 0, 7); q.fill(); } for (let i = 0; i < 20; i++) { q.fillStyle = "#f5e3b8"; q.fillRect(366 + R() * 66, 130 + R() * 14, 4, 2.6); } });
  board(304, "NOODLES & RICE", ["FRIED RICE", "SOUP NOODLES", "CHICKEN SATAY", "SPRING ROLLS", "GARLIC GREENS", "TOFU BOWL"], (q) => { plate(q, 400, 190, 96); q.fillStyle = "#b3432a"; q.beginPath(); q.ellipse(400, 176, 74, 40, 0, 0, 7); q.fill(); q.lineWidth = 5; for (let i = 0; i < 46; i++) { q.strokeStyle = i % 3 ? "#ecc878" : "#cf9e4a"; q.beginPath(); const x = 350 + R() * 96, y = 158 + R() * 34; q.arc(x, y, 8 + R() * 18, R() * 6, R() * 6 + 2); q.stroke(); } for (let i = 0; i < 20; i++) { q.fillStyle = "#5f9a3a"; q.beginPath(); q.arc(350 + R() * 100, 156 + R() * 36, 4, 0, 7); q.fill(); } });
  board(608, "COLD & SWEET", ["LIMEADE", "ICED TEA", "MILKSHAKE", "FRUIT CUP", "SOFT SERVE", "WATER"], (q) => { for (const [x, col] of [[352, "#8ec64a"], [404, "#d08a3c"], [456, "#e58aa0"]]) { q.fillStyle = "rgba(225,240,250,.5)"; q.beginPath(); q.moveTo(x - 20, 96); q.lineTo(x + 20, 96); q.lineTo(x + 15, 246); q.lineTo(x - 15, 246); q.fill(); q.fillStyle = col; q.beginPath(); q.moveTo(x - 18, 124); q.lineTo(x + 18, 124); q.lineTo(x + 13, 242); q.lineTo(x - 13, 242); q.fill(); q.strokeStyle = "#f4f0e6"; q.lineWidth = 5; q.beginPath(); q.moveTo(x + 4, 200); q.lineTo(x + 13, 66); q.stroke(); } });
  const starry = (x, y, w, h) => { const d = sheet(w, h); fill(d, (a, b) => { const n = fbm(a / 120, b / 120 + y, 5); return mix(hex("#071c5c"), hex("#1547a8"), step(0.3, 0.75, n)); }); const q = d.getContext("2d"); stars(q, 260, w, h, () => true); g.drawImage(d, x, y); };
  starry(1536, 912, 512, 300);
  const card = (x, y, w, h, back, lines) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = back; g.fillRect(x, y, w, h); lines(x, y); g.restore(); };
  card(1536, 1216, 256, 320, "#d8d2c0", (x, y) => { g.fillStyle = "#12305c"; g.fillRect(x + 12, y + 12, 232, 232); ball(g, x + 170, y + 90, 46, [hex("#1a1230"), hex("#a2542c"), hex("#e0a04a"), hex("#fff0c0")], [-0.6, 0.4, 0.6], { bands: 8 }); ship(g, x + 134, y + 172, -0.45, 176, hex("#9fb2cf"), hex("#c4482f"), { tail: 1.6 }); words(g, "ASTRO BLASTERS", x + 128, y + 290, 34, "Bangers", "#a83c22", 220, "center"); });
  card(1792, 1216, 256, 320, "#0f2a4e", (x, y) => { for (const k of [0, 1]) ship(g, x + 124 + k * 18, y + 74 + k * 72, -0.3, 170, hex("#9fb4d4"), k ? hex("#d98a2f") : hex("#b83a34")); words(g, "STAR", x + 128, y + 236, 46, "Audiowide", "#dfe9f4", 224, "center"); words(g, "TOURS", x + 128, y + 284, 46, "Audiowide", "#e0a24a", 224, "center"); });
  card(0, 1936, 1024, 112, "#102444", (x, y) => { words(g, "WAY IN", x + 40, y + 78, 62, "Audiowide", "#d9e8f6", 420); words(g, "ORDER HERE", x + 540, y + 78, 56, "Righteous", "#ffd27a", 440); });
  card(1024, 1936, 1024, 112, "#c8cdd2", (x, y) => { const s = ["STAR MAPS", "TOY ROCKETS", "RADIOS", "ROBOTS"]; s.forEach((t, i) => { g.fillStyle = ["#a83c22", "#174a80", "#d9922f", "#2b7c78"][i]; g.fillRect(x + i * 256, y, 256, 112); words(g, t, x + i * 256 + 128, y + 70, 34, "Righteous", "#fff4dc", 228, "center"); }); });
  return c;
};
