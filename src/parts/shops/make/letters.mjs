import { readFileSync, writeFileSync } from "node:fs";
const fonts = { bevan: "Bevan-Regular", fat: "GravitasOne", circus: "Sancreek-Regular", face: "AbrilFatface-Regular", goudy: "GoudyBookletter1911", nouveau: "Federo-Regular", lime: "Limelight-Regular", fell: "IMFeDPsc28P", script: "GreatVibes-Regular" };
const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789&.,'-/:+()!#";
const parse = (b) => {
  const t = {};
  for (let i = 0; i < b.readUInt16BE(4); i++) { const o = 12 + i * 16; t[b.toString("latin1", o, o + 4)] = b.readUInt32BE(o + 8); }
  const upm = b.readUInt16BE(t.head + 18), long = b.readInt16BE(t.head + 50), nh = b.readUInt16BE(t.hhea + 34);
  const at = (i) => t.glyf + (long ? b.readUInt32BE(t.loca + i * 4) : b.readUInt16BE(t.loca + i * 2) * 2);
  let map = 0;
  for (let i = 0; i < b.readUInt16BE(t.cmap + 2); i++) { const o = t.cmap + b.readUInt32BE(t.cmap + 8 + i * 8); if (b.readUInt16BE(o) === 4) map = o; }
  const n = b.readUInt16BE(map + 6), glyph = (c) => {
    for (let i = 0; i < n; i += 2) if (b.readUInt16BE(map + 14 + i) >= c) {
      const s = b.readUInt16BE(map + 16 + n + i), d = b.readUInt16BE(map + 16 + 2 * n + i), ro = map + 16 + 3 * n + i, r = b.readUInt16BE(ro);
      if (c < s) return 0;
      if (!r) return (c + d) & 65535;
      const g = b.readUInt16BE(ro + r + (c - s) * 2);
      return g ? (g + d) & 65535 : 0;
    }
    return 0;
  };
  const width = (g) => b.readUInt16BE(t.hmtx + Math.min(g, nh - 1) * 4);
  const shape = (g) => {
    if (at(g) === at(g + 1)) return [];
    let p = at(g); const nc = b.readInt16BE(p); p += 10;
    if (nc < 0) {
      const out = [];
      for (let f = 32; f & 32;) {
        f = b.readUInt16BE(p); const k = b.readUInt16BE(p + 2); p += 4;
        let dx, dy, m = [1, 0, 0, 1];
        if (f & 1) { dx = b.readInt16BE(p); dy = b.readInt16BE(p + 2); p += 4; } else { dx = b.readInt8(p); dy = b.readInt8(p + 1); p += 2; }
        const q = () => { const v = b.readInt16BE(p) / 16384; p += 2; return v; };
        if (f & 8) { const s = q(); m = [s, 0, 0, s]; } else if (f & 64) m = [q(), 0, 0, q()]; else if (f & 128) m = [q(), q(), q(), q()];
        for (const c of shape(k)) out.push(c.map(([x, y, on]) => [x * m[0] + y * m[2] + dx, x * m[1] + y * m[3] + dy, on]));
      }
      return out;
    }
    const ends = Array.from({ length: nc }, (_, i) => b.readUInt16BE(p + i * 2)); p += nc * 2; p += 2 + b.readUInt16BE(p);
    const N = ends.at(-1) + 1, fl = [];
    while (fl.length < N) { const f = b[p++]; fl.push(f); if (f & 8) for (let r = b[p++]; r; r--) fl.push(f); }
    const axis = (s, same) => { let v = 0; return fl.map((f) => { if (f & s) v += f & same ? b[p++] : -b[p++]; else if (!(f & same)) { v += b.readInt16BE(p); p += 2; } return v; }); };
    const X = axis(2, 16), Y = axis(4, 32), out = [];
    let s = 0;
    for (const e of ends) { out.push(Array.from({ length: e - s + 1 }, (_, i) => [X[s + i], Y[s + i], fl[s + i] & 1])); s = e + 1; }
    return out;
  };
  return { upm, glyph, width, shape };
};
const out = {};
for (const [k, file] of Object.entries(fonts)) {
  const f = parse(readFileSync(`refs/shops/fonts/${file}.ttf`)), s = 1000 / f.upm, g = {};
  for (const ch of chars) {
    const id = f.glyph(ch.charCodeAt(0));
    if (!id) continue;
    const c = [];
    for (const raw of f.shape(id)) {
      const pts = [];
      raw.forEach((p, i) => { const q = raw[(i + 1) % raw.length]; pts.push(p); if (!p[2] && !q[2]) pts.push([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 1]); });
      while (!pts[0][2]) pts.push(pts.shift());
      const cur = [], add = (x, y) => { const X = Math.round(x * s), Y = Math.round(y * s); if (cur.length < 2 || Math.abs(cur.at(-2) - X) + Math.abs(cur.at(-1) - Y) > 1) cur.push(X, Y); };
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        if (p[2]) { add(p[0], p[1]); continue; }
        const a = pts[i - 1], b = pts[(i + 1) % pts.length], len = (Math.hypot(p[0] - a[0], p[1] - a[1]) + Math.hypot(b[0] - p[0], b[1] - p[1])) * s, n = Math.max(1, Math.min(6, Math.round(Math.sqrt(len) / 3.4)));
        for (let j = 1; j < n; j++) { const t = j / n, u = 1 - t; add(u * u * a[0] + 2 * u * t * p[0] + t * t * b[0], u * u * a[1] + 2 * u * t * p[1] + t * t * b[1]); }
      }
      if (Math.abs(cur[0] - cur.at(-2)) + Math.abs(cur[1] - cur.at(-1)) < 2) cur.length -= 2;
      if (cur.length > 5) c.push(cur);
    }
    g[ch] = { w: Math.round(f.width(id) * s), c };
  }
  out[k] = { cap: Math.max(...g.H.c.flat().filter((_, i) => i % 2)), space: Math.round(f.width(f.glyph(32)) * s), g };
}
writeFileSync("public/shops/letters.json", JSON.stringify(out));
console.log(JSON.stringify(out).length, Object.entries(out).map(([k, v]) => `${k}:${v.cap}:${Object.keys(v.g).length}`).join(" "));
