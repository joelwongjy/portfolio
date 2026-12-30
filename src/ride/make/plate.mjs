// Takes the picture that stands in while the street loads: the first frame, wide and tall. Run last, after any change to the look:
// npx vite --port 5450, then node src/ride/make/plate.mjs http://localhost:5450/ride.html
import { chromium } from "playwright-core";
import sharp from "sharp";

const browser = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=metal", "--enable-gpu"] });
try {
  for (const [name, size, wide] of [["wide", { width: 1440, height: 810 }, 1600], ["tall", { width: 414, height: 896 }, 828]]) {
    const page = await browser.newPage({ viewport: size, deviceScaleFactor: 2 });
    await page.goto(`${process.argv[2]}?desk&fix`);
    await page.waitForFunction(() => document.documentElement.dataset.ready === "true", null, { timeout: 120000 });
    await page.waitForTimeout(2500);
    const text = await page.evaluate(async () => {
      const g = window.game; g.light.level.set(0); g.step(0.6);
      const c = g.ctx.canvas, o = new OffscreenCanvas(c.width, c.height); o.getContext("2d").drawImage(c, 0, 0);
      const u = new Uint8Array(await (await o.convertToBlob({ type: "image/png" })).arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s);
    });
    const out = await sharp(Buffer.from(text, "base64")).resize({ width: wide }).avif({ quality: 46, effort: 7 }).toFile(`public/ride/first-${name}.avif`);
    console.log(name, out.width, out.height, out.size);
    await page.close();
  }
} finally { await browser.close(); }
