import { chromium } from "playwright-core";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import sharp from "sharp";
const only = process.argv.slice(2), CW = 512, CH = 352, tmp = "shots/upper/bake";
mkdirSync(tmp, { recursive: true });
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage();
p.on("pageerror", (e) => console.log("PAGEERR", e.message)); p.on("console", (m) => { if (m.type() === "error") console.log(m.text().slice(0, 300)); });
await p.goto("http://localhost:4400/refs/upper/blank.html");
const trades = await p.evaluate(async () => { window.S = await import("/src/parts/upper/make/scenes.mjs"); return window.S.TRADES; });
const parts = [];
for (const [i, t] of trades.entries()) for (const v of [0, 1]) {
  const file = `${tmp}/${t}${v}.png`;
  if (!only.length || only.includes(t)) { try { const u = await p.evaluate(([a, c]) => window.S.bake(a, c, 1536, 1056), [t, v]); await sharp(Buffer.from(u.split(",")[1], "base64")).resize(CW, CH).png().toFile(file); } catch (e) { console.log("FAIL", t, v, e.message.slice(0, 300)); continue; } }
  const n = i * 2 + v; parts.push({ input: file, left: (n % 4) * CW, top: Math.floor(n / 4) * CH });
}
await sharp({ create: { width: CW * 4, height: CH * 8, channels: 3, background: "#000" } }).composite(parts).webp({ quality: 82 }).toFile("public/upper/displays.webp");
if (!only.length) { const ids = await p.evaluate(() => window.S.credits()), f = "public/upper/CREDITS.tsv", old = readFileSync(f, "utf8").split("\n").filter((l) => l && !l.includes("displays.webp")); writeFileSync(f, [...old, ...ids.map((d) => `public/upper/displays.webp\t${d}\tPoly Haven\tCC0 1.0\thttps://polyhaven.com/a/${d}`), "public/upper/displays.webp\tFabric066\tambientCG\tCC0 1.0\thttps://ambientcg.com/view?id=Fabric066", "public/upper/displays.webp\twalnut_veneer\tPoly Haven\tCC0 1.0\thttps://polyhaven.com/a/walnut_veneer"].join("\n") + "\n"); }
await b.close();
