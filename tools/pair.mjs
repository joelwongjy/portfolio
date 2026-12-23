import sharp from "sharp";
const [out, ...a] = process.argv.slice(2);
const W = 960, H = 600, L = 34, c = [];
const label = (t, x, y) => ({ input: Buffer.from(`<svg width="${W}" height="${L}"><rect width="100%" height="100%" fill="#111"/><text x="12" y="23" font-size="18" font-family="Arial" font-weight="bold" fill="#fff">${t}</text></svg>`), left: x, top: y });
const read = (f) => { const [p, x, y, w, h] = f.split("@"); let s = sharp(p); if (w) s = s.extract({ left: +x, top: +y, width: +w, height: +h }); return s.resize(W - 4, H, { fit: "cover" }).flatten({ background: "#fff" }).toBuffer(); };
for (let i = 0, y = 0; i < a.length; i += 3, y += H + L) c.push(label(`REAL: ${a[i]}`, 0, y), label("OURS", W, y), { input: await read(a[i + 1]), left: 0, top: y + L }, { input: await read(a[i + 2]), left: W, top: y + L });
await sharp({ create: { width: W * 2, height: (a.length / 3) * (H + L), channels: 3, background: "#111" } }).composite(c).jpeg({ quality: 88 }).toFile(out);
