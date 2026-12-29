// Bakes the shop windows. fetch.mjs first (models), then with the dev server up: node src/parts/upper/make/displays.mjs [trade…]; it puts both sheets together from every tile it has.
import { chromium } from "playwright-core";
import { existsSync, mkdirSync } from "node:fs";
import sharp from "sharp";
const only = process.argv.slice(2), tmp = "shots/streets/bake/tiles", SIZE = { back: [512, 352], front: [640, 440] };
mkdirSync(tmp, { recursive: true });
const b = await chromium.launch({ channel: "chromium", headless: true, timeout: 120000, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage(); p.setDefaultTimeout(300000);
p.on("pageerror", (e) => console.log("PAGEERR", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log(m.text().slice(0, 300)); });
await p.route("**/blank-bake.html", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><body></body>" }));
await p.goto("http://localhost:5480/blank-bake.html");
const trades = await p.evaluate(async () => { window.S = await import("/src/parts/upper/make/scenes.mjs"); return window.S.TRADES; });
const raw = (u) => sharp(Buffer.from(u.split(",")[1], "base64")).removeAlpha().raw().toBuffer({ resolveWithObject: true });
for (const t of only.length ? only : trades) for (const v of [0, 1]) for (const layer of ["back", "front"]) try {
  const [k, w] = SIZE[layer], u = await p.evaluate((a) => window.S.bake(...a), [t, v, k * 3, w * 3, layer]), black = await raw(u[0]), n = black.info.width * black.info.height, out = Buffer.alloc(n * 4), white = u[1] && await raw(u[1]);
  for (let i = 0; i < n; i++) { for (let c = 0; c < 3; c++) out[i * 4 + c] = black.data[i * 3 + c]; out[i * 4 + 3] = white ? Math.max(0, 255 - (white.data[i * 3 + 1] - black.data[i * 3 + 1])) : 255; }
  // the colour is already multiplied by the cover, so shrink colour and cover apart
  const rgb = await sharp(out, { raw: { width: black.info.width, height: black.info.height, channels: 4 } }).removeAlpha().resize(k, w).raw().toBuffer(), a = await sharp(out, { raw: { width: black.info.width, height: black.info.height, channels: 4 } }).extractChannel(3).resize(k, w).raw().toBuffer();
  await sharp(rgb, { raw: { width: k, height: w, channels: 3 } }).joinChannel(a, { raw: { width: k, height: w, channels: 1 } }).png().toFile(`${tmp}/${t}${v}-${layer}.png`);
  console.log(t, v, layer);
} catch (e) { console.log("FAIL", t, v, layer, e.message.slice(0, 300)); }
await b.close();
for (const layer of ["back", "front"]) {
  const [k, w] = SIZE[layer], sheet = Buffer.alloc(k * 4 * w * 8 * 4);
  for (const [i, t] of trades.entries()) for (const v of [0, 1]) {
    const f = `${tmp}/${t}${v}-${layer}.png`, n = i * 2 + v; if (!existsSync(f)) { console.log("missing", f); continue; }
    const d = await sharp(f).ensureAlpha().raw().toBuffer();
    for (let y = 0; y < w; y++) d.copy(sheet, ((Math.floor(n / 4) * w + y) * k * 4 + (n % 4) * k) * 4, y * k * 4, (y + 1) * k * 4);
  }
  // two sizes: the shelves are far behind the glass and need the least; phones get the small pair (mats.ts picks)
  const whole = () => sharp(sheet, { raw: { width: k * 4, height: w * 8, channels: 4 } });
  for (const [name, W] of layer === "front" ? [["front", 1792], ["front-s", 1024]] : [["back", 1152], ["back-s", 512]]) {
    const H = (W * 11) / 8, rgb = await whole().removeAlpha().resize(W, H).raw().toBuffer(), s = sharp(rgb, { raw: { width: W, height: H, channels: 3 } });
    if (layer === "front") s.joinChannel(await whole().extractChannel(3).resize(W, H).raw().toBuffer(), { raw: { width: W, height: H, channels: 1 } });
    await s.webp({ quality: 84, alphaQuality: 90, exact: true }).toFile(`public/upper/${name}.webp`);
  }
}
