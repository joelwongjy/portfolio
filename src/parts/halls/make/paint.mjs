import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import sharp from "sharp";
const b = await chromium.launch({ channel: "chromium", headless: true }), p = await b.newPage();
const face = (n, f) => `@font-face{font-family:${n};src:url(data:font/ttf;base64,${readFileSync(`refs/halls/fonts/${f}.ttf`).toString("base64")})}`;
await p.setContent(`<style>${face("Righteous", "Righteous-Regular")}${face("Audiowide", "Audiowide-Regular")}${face("Bangers", "Bangers-Regular")}</style>`);
p.on("pageerror", (e) => console.log("ERR", e.message));
await p.addScriptTag({ content: readFileSync("src/parts/halls/make/paint.js", "utf8") });
for (const n of process.argv.slice(2)) {
  const t = Date.now(), url = await p.evaluate(async (k) => (await window[k]()).toDataURL("image/png"), n), buf = Buffer.from(url.split(",")[1], "base64");
  const out = await sharp(buf).removeAlpha().webp({ quality: n === "mural" ? 82 : 80, effort: 6 }).toFile(`public/halls/${n}.webp`);
  await sharp(buf).resize(n === "mural" ? 2000 : 1200).jpeg({ quality: 88 }).toFile(`shots/halls/${n}.jpg`);
  if (n === "mural") await sharp(buf).extract({ left: 1700, top: 120, width: 1200, height: 520 }).jpeg({ quality: 90 }).toFile("shots/halls/mural-close.jpg");
  console.log(n, out.size, Date.now() - t, "ms");
}
await b.close();
