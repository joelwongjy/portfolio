// Photographs the street for its reflections and writes public/ride/pic/probe.webp. Run after any change to the light or the street:
// npx vite --port 5450, then node src/ride/make/probe.mjs http://localhost:5450/ride.html
import { chromium } from "playwright-core";
import sharp from "sharp";

const browser = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=metal", "--enable-gpu"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 } });
  page.on("pageerror", (e) => console.error(e.message));
  await page.goto(`${process.argv[2]}?probe&desk`);
  await page.waitForFunction(() => document.documentElement.dataset.ready === "true", null, { timeout: 120000 });
  const { size, text } = await page.evaluate(() => {
    const { data, size } = window.game.light.photograph();
    let text = "";
    for (let i = 0; i < data.length; i += 8192) text += String.fromCharCode(...data.subarray(i, i + 8192));
    return { size, text: btoa(text) };
  });
  const out = await sharp(Buffer.from(text, "base64"), { raw: { width: size, height: size * 6, channels: 3 } }).webp({ quality: 95, smartSubsample: true, effort: 6 }).toFile("public/ride/pic/probe.webp");
  console.log(size, out.size);
} finally { await browser.close(); }
