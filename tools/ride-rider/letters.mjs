// node letters.mjs in.png out.png : the basket's sheets were baked with the print showing through to the back of every bag, card and ticket.
// Turns those backs round so that their lettering reads the right way. Run it once on loot_c.png and once on loot_o.png, before pack.mjs.
import sharp from "sharp";
const [, , from, to] = process.argv, K = 1.024;     // boxes were measured on a 2000 px view of the 2048 px sheet: left, top, width, height, shape, axis
const boxes = [[202, 594, 77, 133, "o"], [327, 756, 77, 133, "o"], [616, 620, 77, 133, "o"], [961, 1084, 77, 133, "o"], [880, 572, 242, 342], [14, 846, 280, 440], [1200, 1072, 236, 162], [1534, 464, 101, 216], [1742, 456, 144, 91], [1742, 898, 148, 90, "", "v"],
  ...[[145, 1601], [145, 1679], [145, 1749], [145, 1816], [143, 1880], [419, 1550], [418, 1625], [418, 1718], [418, 1854]].map(([x, y]) => [x - 17, y - 17, 34, 34, "o"])];
const base = await sharp(from).png().toBuffer(), parts = [];
for (const [x, y, w, h, shape, axis] of boxes) {
  const W = Math.round(w * K), H = Math.round(h * K), left = Math.round(x * K), top = Math.round(y * K); let p = sharp(base).extract({ left, top, width: W, height: H }); p = axis === "v" ? p.flip() : p.flop();
  let input = await p.ensureAlpha().png().toBuffer();
  if (shape === "o") input = await sharp(input).composite([{ input: Buffer.from(`<svg width="${W}" height="${H}"><ellipse cx="${W / 2}" cy="${H / 2}" rx="${W / 2 - 1}" ry="${H / 2 - 1}"/></svg>`), blend: "dest-in" }]).png().toBuffer();
  parts.push({ input, left, top });
}
{ // the title of the map runs along a slope, so it is turned round and then sheared back on to its band
  const [x, y, w, h] = [54, 1322, 464, 120].map((v) => Math.round(v * K)), b = 0.092, s = await sharp(base).extract({ left: x, top: y - 40, width: w, height: h + 80 }).flop().ensureAlpha().raw().toBuffer(), o = Buffer.alloc(w * h * 4);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const v = j + 40 - (i - w / 2) * b, q = Math.floor(v), f = v - q, at = (j * w + i) * 4, a = (q * w + i) * 4; for (let k = 0; k < 3; k++) o[at + k] = s[a + k] * (1 - f) + s[a + w * 4 + k] * f;
    const mid = h / 2 + (i - w / 2) * 0.046, d = Math.abs(j - mid); o[at + 3] = Math.max(0, Math.min(1, (47 - d) / 2)) * 255;
  }
  parts.push({ input: await sharp(o, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer(), left: x, top: y });
}
await sharp(base).composite(parts).png().toFile(to);
