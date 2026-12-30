// Packs the ride's pictures for both kinds of machine, at the size each one shows them, as WebP that src/ride/press.ts unpacks itself.
// Data pictures (bumps, wear, gloss) go as grey planes one under another, each stretched to its own range, so none of them loses detail to colour squeezing.
// Run from the project folder: node src/ride/make/pics.mjs        (after pack.mjs)
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import sharp from "sharp";
const map = JSON.parse(readFileSync("src/ride/pack.json", "utf8")), names = Object.keys(map).filter((n) => n.endsWith(".webp") && map[n] !== n);     // what the pack leaves as it is, the ride reads where it lies
const cast = readFileSync("src/ride/crowd.ts", "utf8").match(/NAMES = \[([^\]]+)\]/)[1].match(/\w+/g), OUT = "public/ride/pic";
mkdirSync(OUT, { recursive: true });
const most = (n, phone) => {
  if (n.startsWith("ride/") || n.startsWith("people/")) return 4096;
  const fine = /^road\/(bed_c|pave_c|road_c|grit|marks_c)|green\/leaves\.|print|clouds/.test(n), minor = /_arm|_o\.|_r\.|wear|moat|wood_chips|grass|trees/.test(n);
  return phone ? (/^road\/(bed_c|grit)/.test(n) ? 2048 : /^road\/(road|pave|bed|marks_c)|green\/leaves\.|tex\/paint|clouds|(?:front|back)\./.test(n) ? 1024 : 512) : minor ? 1024 : fine || /^road|paint|goods|(?:front|back)\./.test(n) ? 4096 : 1024;
};
const four = (v) => Math.max(4, Math.round(v / 4) * 4), score = (a, b, n, c, ch) => { let e = 0; for (let i = 0; i < n; i++) { const d = a[i * c + ch] - b[i * c + ch]; e += d * d; } return e / n; };
const raw = async (img) => { const { data, info } = await img.raw().toBuffer({ resolveWithObject: true }); return { data, w: info.width, h: info.height, c: info.channels }; };
const sized = async (from, w, h) => {      // colour and alpha are shrunk apart, so alpha that carries data does not stain the colour
  const m = await sharp(from).metadata(), k = { width: w, height: h, fit: "fill", kernel: "lanczos3" };
  const rgb = await raw(sharp(from).removeAlpha().resize(k)); if (rgb.c === 1) throw new Error(`grey ${from}`);
  return { ...rgb, alpha: m.hasAlpha ? (await raw(sharp(from).ensureAlpha().extractChannel(3).resize(k).toColourspace("b-w"))).data : null };
};
// the lowest quality that is good enough, or the highest that fits the budget
const search = async (make, off, aim, room) => { let lo = 4, hi = 96, best = null, err = 0; while (hi - lo > 2) { const q = (lo + hi) >> 1, out = await make(q), e = await off(out), fits = out.length <= room; if (fits && (!best || e < err)) { best = out; err = e; } if (e > aim && fits) lo = q; else hi = q; } if (!best) { best = await make(5); err = await off(best); } return [best, err]; };
const table = {}, done = new Map(), keep = new Set(); let sum = [0, 0];
const one = async (name, phone, limit, w0, h0, extra = 1) => {
  const from = existsSync(`public/${name}`) ? `public/${name}` : `node_modules/.cache/ride/${name.split("/").pop()}`, bytes = readFileSync(from), m = await sharp(from).metadata(), k = Math.min(1, limit / Math.max(m.width, m.height)), w = four(w0 ?? m.width * k), h = four(h0 ?? m.height * k);
  const print = createHash("md5").update(bytes).digest("hex") + w + h; if (done.has(print)) return done.get(print);
  const p = await sized(from, w, h), n = w * h, chans = [0, 1, 2].map((c) => { const o = Buffer.alloc(n); for (let i = 0; i < n; i++) o[i] = p.data[i * p.c + c]; return o; }); if (p.alpha) chans.push(p.alpha);
  // How far the picture on the ride's first release strayed from the original sets how good this one has to be.
  const was = map[name], old = was?.endsWith(".avif") ? was : null, a = old && (await raw(sharp(`public/${old}`).removeAlpha())), b = old && (await raw(sharp(from).removeAlpha())), errs = old ? [0, 1, 2].map((c) => score(a.data, b.data, a.w * a.h, 3, c)) : [12, 12, 12, 12];
  const goal = (cs) => Math.max(1.2, (cs.reduce((t, c) => t + (errs[c] ?? errs[0]), 0) / cs.length) * extra), part = (w * h) / (m.width * m.height), room = Math.max(phone ? w * h * 0.12 : 0, (old ? readFileSync(`public/${old}`).length * 1.15 : bytes.length * (/detail/.test(name) ? 0.6 : 1)) * part ** 0.8 * (phone ? 1.6 : 1));
  if (!old && part === 1 && !/\.m\.|detail/.test(name)) { const file = `${name.replaceAll("/", "-").replace(".webp", "")}-${w}.webp`; writeFileSync(`${OUT}/${file}`, bytes); keep.add(file); console.log(name, "as it was", bytes.length); done.set(print, [file, w, h]); return [file, w, h]; }
  let aim, err;
  const data = /_n\.|_n-|_o\.|_o-|seams|_normal|grit|_arm|arm\.|normal\.|wear|strand|\.m\.|paint\.|plaster\.|pack|detail/.test(name) && !/_color/.test(name);
  let out, spec;
  if (data) {
    const lo = [], hi = [], src = [], planes = [];
    let z = 0; for (let i = 0; i < n; i++) { const x = chans[0][i] / 127.5 - 1, y = chans[1][i] / 127.5 - 1; z += Math.abs((Math.sqrt(Math.max(0, 1 - x * x - y * y)) + 1) * 127.5 - chans[2][i]); }
    const bump = z / n < 10 && /_n|normal/.test(name);
    chans.forEach((c, i) => {
      const hist = new Uint32Array(256); for (const v of c) hist[v]++;
      let a = 0, b = 255, t = 0; while (a < 255 && (t += hist[a]) < n * 1e-4) a++; t = 0; while (b > 0 && (t += hist[b]) < n * 1e-4) b--;
      if (i === 2 && bump) { src.push(-2); lo.push(0); hi.push(0); return; }
      if (b - a < 5 || (i === 2 && /arm/.test(name) && b < 32)) { let s = 0; hist.forEach((q, v) => (s += q * v)); const v = b < 32 ? 0 : Math.round(s / n); src.push(-1); lo.push(v); hi.push(v); return; }
      src.push(planes.length); lo.push(a); hi.push(b); planes.push(i);
    });
    if (src.length < 4) { src.push(-1); lo.push(255); hi.push(255); }
    const used = src.map((s, c) => [s, c]).filter(([s]) => s >= 0), l0 = [...lo], h0 = [...hi]; aim = goal(used.map(([, c]) => c));
    for (let wide = 1; wide <= 8; wide *= 2) {      // a noisy plane that will not fit is stretched less, so the squeezing bites on the noise and not on the shapes
      for (const [, c] of used) { const mid = (l0[c] + h0[c]) / 2, half = ((h0[c] - l0[c]) / 2) * wide; lo[c] = Math.round(mid - half); hi[c] = Math.round(mid + half); }
      const tall = Buffer.concat(used.map(([, c]) => { const o = Buffer.alloc(n), g = 255 / (hi[c] - lo[c]); for (let j = 0; j < n; j++) o[j] = Math.max(0, Math.min(255, Math.round((Math.max(l0[c], Math.min(h0[c], chans[c][j])) - lo[c]) * g))); return o; }));
      const [o2, e2] = await search((q) => sharp(tall, { raw: { width: w, height: h * used.length, channels: 1 } }).webp({ quality: q, effort: 5 }).toBuffer(), async (f) => { const d = await raw(sharp(f)); let e = 0; for (const [s, c] of used) { const g = (hi[c] - lo[c]) / 255; for (let i = 0; i < n; i++) { const v = Math.max(0, Math.min(255, d.data[(s * n + i) * d.c] * g + lo[c])) - chans[c][i]; e += v * v; } } return e / n / used.length; }, aim, room);
      if (!out || (out.length > room && o2.length < out.length) || (o2.length <= room && e2 < err)) { out = o2; err = e2; spec = [...src, ...lo, ...hi]; }
      if (e2 <= aim || (o2.length <= room && wide > 1 && e2 > err)) break;
    }
  } else {
    const c = p.alpha ? 4 : 3, buf = Buffer.alloc(n * c); for (let i = 0; i < n; i++) for (let k = 0; k < c; k++) buf[i * c + k] = chans[k][i];
    aim = goal([0, 1, 2]);
    [out, err] = await search((q) => sharp(buf, { raw: { width: w, height: h, channels: c } }).webp({ quality: q, alphaQuality: 80, effort: 5, exact: true, smartSubsample: true }).toBuffer(), async (f) => { const d = await raw(sharp(f)); let e = 0; for (let k = 0; k < 3; k++) e += score(d.data, buf, n, c, k); return e / 3; }, aim, room);
  }
  const file = `${name.replace(/^ride\//, "").replaceAll("/", "-").replace(".webp", "")}-${w}.webp`; writeFileSync(`${OUT}/${file}`, out); keep.add(file);
  const entry = spec ? [file, w, h, spec] : [file, w, h]; done.set(print, entry); console.log(name, phone ? "phone" : "desk", `${w}x${h}`, out.length, "aim", aim.toFixed(1), "off", err.toFixed(1), (err / aim).toFixed(2), "was", old ? readFileSync(`public/${old}`).length : bytes.length); return entry;
};
const jobs = [];
const add = (name, phone, ...rest) => jobs.push(async () => { const e = await one(name, phone, ...rest); (table[name] ??= [])[phone ? 1 : 0] = e; });
for (const n of names) for (const phone of [false, true]) { if (n.startsWith("ride/") && n !== "ride/rider/strand.webp" && phone !== n.includes("-phone")) continue; add(n, phone, most(n, phone)); }
for (const c of cast) { add(`people/${c}.webp`, false, 4096); add(`people/${c}.webp`, true, 4096, 960, 576); add(`people/${c}.m.webp`, false, 4096); add(`people/${c}.m.webp`, true, 4096, 320, 192); }
for (const [n, phone] of [["detail", false], ["detail-phone", true]]) {      // the rider's small tiling surfaces, one picture each
  const src = `public/ride/rider/${n}.webp`, m = await sharp(src).metadata(); mkdirSync("node_modules/.cache/ride", { recursive: true });
  for (let i = 0; i < m.height / m.width; i++) { const part = `node_modules/.cache/ride/${n}-${i}.webp`; writeFileSync(part, await sharp(await sharp(src).extract({ left: 0, top: i * m.width, width: m.width, height: m.width }).png().toBuffer()).webp({ quality: 92, effort: 6 }).toBuffer()); add(`ride/rider/${n}-${i}.webp`, phone, 4096); }
}
let at = 0; await Promise.all(Array.from({ length: 6 }, async () => { while (at < jobs.length) await jobs[at++](); }));
for (const [n, e] of Object.entries(table)) e.forEach((v, i) => { if (v) sum[i] += existsSync(`${OUT}/${v[0]}`) ? readFileSync(`${OUT}/${v[0]}`).length : 0; });
for (const f of readdirSync(OUT)) if (!keep.has(f) && f !== "probe.webp") unlinkSync(`${OUT}/${f}`);
table["light/sky.webp"] = [["../../light/sky.webp", 8192, 4096], ["../../light/sky-small.webp", 4096, 2048]];     // the park's own files, not a second copy
for (const n of ["orbit/wear.webp", "scooter/grain.webp"]) table[n] = [0, 1].map(() => [`../../${n}`, 512, 512]);
writeFileSync("src/ride/pics.json", JSON.stringify(Object.fromEntries(Object.entries(table).sort()), null, 0).replaceAll('],"', '],\n"'));
console.log("desk", (sum[0] / 1e6).toFixed(2), "phone", (sum[1] / 1e6).toFixed(2));
