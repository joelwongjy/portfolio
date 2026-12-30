// Packs what the ride page downloads into public/ride: the park's own pictures and tables, cut to what the street needs and squeezed harder.
// Run from the project folder after changing any of them: node src/ride/make/pack.mjs
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, gzipSync } from "node:zlib";
import sharp from "sharp";

const NAMES = readFileSync("src/ride/crowd.ts", "utf8").match(/NAMES = \[([^\]]+)\]/)[1].match(/\w+/g);
const tex = (dir, names) => names.flatMap((n) => ["color", "normal", "arm"].map((k) => `${dir}/${n}_${k}.webp`));
const list = [
  ...["bed_c", "bed_n", "grit", "leaves", "marks_c", "marks_n", "pave_c", "pave_n", "road_c", "road_n", "stone_c", "stone_n", "wear"].map((n) => `road/${n}.webp`),
  "shops/tex/paint.webp", "shops/tex/plaster.webp", ...tex("shops/tex", ["Fabric066", "Tiles069", "marble_01", "red_brick_03", "walnut_veneer", "wood_floor"]),
  "shops/goods/color.webp", "shops/goods/normal.webp", "shops/goods/arm.webp",
  "green/leaves.webp", "green/leaves_n.webp", "green/print.webp", "green/wear.webp", "green/tex/PaintedMetal010_normal.webp", "green/tex/wood_table_001_arm.webp", "green/tex/wood_table_001_color.webp",
  ...["japanese_zelkova_bark", "leafy_grass", "short_bricks_floor", "wood_chips"].flatMap((n) => [`green/tex/${n}_color.webp`, `green/tex/${n}_normal.webp`]),
  "upper/front.webp", "upper/back.webp", ...tex("upper/tex", ["WoodSiding009", "painted_plaster_wall", "red_brick_03", "roof_slates_03", "white_sandstone_bricks_03"]),
  "light/clouds.webp", "light/pack.webp", "light/trees.webp", "light/trees_lit.webp", "moat/rock_boulder_dry_color.webp", "moat/rock_boulder_dry_normal.webp",
  ...["rider", "scooter"].flatMap((d) => readdirSync(`public/ride/${d}`).filter((n) => n.endsWith(".webp") && !n.startsWith("detail")).map((n) => `ride/${d}/${n}`)),
];
mkdirSync("public/ride", { recursive: true });
const map = { "light/sky.webp": "light/sky.webp", "orbit/wear.webp": "orbit/wear.webp", "scooter/grain.webp": "scooter/grain.webp" }, seen = new Map();     // the sky goes as the park has it: squeezed harder, its even blue breaks into steps
let was = 0, now = 0;
for (const from of list) {
  const bytes = readFileSync(`public/${from}`), print = createHash("md5").update(bytes).digest("hex");
  if (seen.has(print)) { map[from] = seen.get(print); continue; }
  const fine = /_n\.|_n-|_o\.|_o-|seams|_normal|grit|_arm/.test(from), small = /_arm|clouds|front|back|goods|moat/.test(from), q = from.startsWith("ride/") ? (/_n|_o|seams/.test(from) ? 58 : 60) : from.includes("grit") ? 31 : /paint\.|plaster|road_|upper|shops\/tex/.test(from) ? 36 : fine ? 40 : small ? 42 : 44;
  let out = await sharp(bytes).avif({ quality: q, alphaQuality: 70, effort: 5, chromaSubsampling: fine ? "4:4:4" : "4:2:0" }).toBuffer(), to = `ride/${from.replace(/^ride\//, "").replaceAll("/", "-").replace(".webp", ".avif")}`;
  if (out.length > bytes.length * 0.9) { out = bytes; to = from; } else writeFileSync(`public/${to}`, out);
  map[from] = to; seen.set(print, to); was += bytes.length; now += out.length;
}
console.log("pictures", (was / 1e6).toFixed(2), "->", (now / 1e6).toFixed(2));

const save = (from, body) => { const to = `ride/${from.replace(/^ride\//, "").replaceAll("/", "-").replace(".bin", ".pack")}`, out = gzipSync(body, { level: 9 }); writeFileSync(`public/${to}`, out); map[from] = to; console.log(from, (readFileSync(`public/${from}`).length / 1e6).toFixed(2), "->", (out.length / 1e6).toFixed(2)); };
{ // only the visitors who are on the street
  const file = readFileSync("public/people/people.bin"), size = file.readUInt32LE(0), meta = JSON.parse(file.subarray(4, 4 + size)), base = 4 + size, parts = [];
  let at = 0;
  const keep = ([from, n], raw) => { while (at % 4) { parts.push(Buffer.alloc(1)); at++; } const here = at, bytes = raw ? raw : file.subarray(base + from, base + from + n); parts.push(bytes); at += bytes.length; return [here, n]; };
  meta.cast = meta.cast.filter((c) => NAMES.includes(c.name));
  for (const c of meta.clips) { c.q = keep([c.q[0], c.q[1] * 2]); c.q[1] /= 2; c.r = keep([c.r[0], c.r[1] * 4]); c.r[1] /= 4; }
  for (const c of meta.cast) { c.ib = keep([c.ib[0], c.ib[1] * 4]); c.ib[1] /= 4; for (const m of [...c.lods, c.straps, c.sling]) { m.v = keep(m.v); m.i = keep(m.i); } }
  let head = Buffer.from(JSON.stringify(meta));
  while ((4 + head.length) % 4) head = Buffer.concat([head, Buffer.from(" ")]);
  const n = Buffer.alloc(4); n.writeUInt32LE(head.length);
  save("people/people.bin", Buffer.concat([n, head, ...parts]));
}
for (const n of ["rider", "rider-phone"]) save(`ride/rider/${n}.bin`, readFileSync(`public/ride/rider/${n}.bin`));
save("shops/goods/goods.bin", readFileSync("public/shops/goods/goods.bin"));
{ // soft window shade: six bits a value are plenty once it is blended across a face
  const raw = gunzipSync(readFileSync("public/shops/shade.bin")), size = raw.readUInt32LE(0), index = JSON.parse(raw.subarray(4, 4 + size)), out = Buffer.from(raw);
  let at = 4 + size;
  for (const [, n] of index) { const q = n / 4; for (let k = 0; k < 4; k++) for (let i = 0, last = 0, set = 0; i < q; i++) { const j = at + k * q + i; last = (last + raw[j]) & 255; const v = Math.min(255, Math.round(last / 8) * 8); out[j] = (v - set) & 255; set = v; } at += n; }
  save("shops/shade.bin", out);
}
writeFileSync("src/ride/pack.json", JSON.stringify(map, null, 1));
