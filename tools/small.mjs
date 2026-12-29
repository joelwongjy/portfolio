import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync } from "node:fs";
import sharp from "sharp";

const root = new URL("../public/", import.meta.url).pathname, out = `${root}small`, LEAST = 40000, kept = new Set();
mkdirSync(out, { recursive: true });
const have = new Set(readdirSync(out));
let before = 0, after = 0;
const files = readdirSync(root, { recursive: true }).filter((f) => f.endsWith(".webp") && !/^(small|people)\//.test(f) && statSync(root + f).size > LEAST);
await Promise.all(files.map(async (f) => {
  const bytes = readFileSync(root + f), name = `${createHash("md5").update(bytes).digest("hex").slice(0, 8)}.webp`, { width, height, hasAlpha } = await sharp(bytes).metadata();
  const w = Math.min(width, Math.max(256, Math.round(width / 4))), size = { width: w, height: Math.max(1, Math.round((height * w) / width)), fit: "fill", kernel: "lanczos3" };
  if (kept.has(name)) return;
  kept.add(name);
  if (!have.has(name)) {
    const colour = await sharp(bytes).removeAlpha().resize(size).raw().toBuffer({ resolveWithObject: true });
    let image = sharp(colour.data, { raw: colour.info });
    if (hasAlpha) image = image.joinChannel(await sharp(bytes).extractChannel(3).resize(size).raw().toBuffer(), { raw: { width: size.width, height: size.height, channels: 1 } });
    await image.webp({ quality: 72, alphaQuality: 80, exact: true, effort: 6 }).toFile(`${out}/${name}`);
  }
  before += bytes.length;
  after += statSync(`${out}/${name}`).size;
}));
for (const f of have) if (!kept.has(f)) rmSync(`${out}/${f}`);
console.log(`${kept.size} pictures, ${(before / 1e6).toFixed(1)} MB as ${(after / 1e6).toFixed(1)} MB`);
