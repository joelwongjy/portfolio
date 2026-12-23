import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, writeFileSync, appendFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import sharp from "sharp";
const [source, id, out, size = "1024"] = process.argv.slice(2);
const root = resolve(dirname(new URL(import.meta.url).pathname), "..");
const dir = mkdtempSync(join(tmpdir(), "tex-"));
const get = async (u) => { const r = await fetch(u, { headers: { "user-agent": "texture-fetch/1.0" } }); if (!r.ok) throw new Error(`${r.status} ${u}`); return Buffer.from(await r.arrayBuffer()); };
const maps = {};
if (source === "acg") {
  writeFileSync(`${dir}/a.zip`, await get(`https://ambientcg.com/get?file=${id}_2K-JPG.zip`));
  execFileSync("unzip", ["-qo", `${dir}/a.zip`, "-d", dir]);
  for (const f of readdirSync(dir)) for (const [k, re] of [["color", /_Color\./], ["normal", /_NormalGL\./], ["rough", /_Roughness\./], ["ao", /_AmbientOcclusion\./], ["height", /_Displacement\./], ["metal", /_Metalness\./], ["opacity", /_Opacity\./]]) if (re.test(f)) maps[k] = join(dir, f);
} else {
  const j = JSON.parse(await get(`https://api.polyhaven.com/files/${id}`));
  for (const [k, names] of [["color", ["Diffuse", "diffuse", "col_1"]], ["normal", ["nor_gl"]], ["arm", ["arm"]], ["height", ["Displacement"]]]) { const n = names.find((x) => j[x]); if (n) { maps[k] = join(dir, `${k}.jpg`); writeFileSync(maps[k], await get((j[n]["2k"].jpg ?? j[n]["2k"].png).url)); } }
}
mkdirSync(resolve(out), { recursive: true });
const n = Number(size);
const save = (img, name, q) => img.resize(n, n, { fit: "fill" }).webp({ quality: q }).toFile(join(resolve(out), `${id}_${name}.webp`));
await save(sharp(maps.color).removeAlpha(), "color", 82);
if (maps.normal) await save(sharp(maps.normal).removeAlpha(), "normal", 88);
if (maps.arm) await save(sharp(maps.arm).removeAlpha(), "arm", 82);
else {
  const g = async (f, v) => (f ? sharp(f).resize(n, n, { fit: "fill" }).toColourspace("b-w").extractChannel(0).raw().toBuffer() : Buffer.alloc(n * n, v));
  const [ao, r, m] = await Promise.all([g(maps.ao, 255), g(maps.rough, 200), g(maps.metal, 0)]);
  const px = Buffer.alloc(n * n * 3);
  for (let i = 0; i < n * n; i++) { px[i * 3] = ao[i]; px[i * 3 + 1] = r[i]; px[i * 3 + 2] = m[i]; }
  await save(sharp(px, { raw: { width: n, height: n, channels: 3 } }), "arm", 82);
}
if (maps.height) await save(sharp(maps.height).toColourspace("b-w"), "height", 82);
if (maps.opacity) await save(sharp(maps.opacity).toColourspace("b-w"), "opacity", 90);
const mean = (await sharp(maps.color).stats()).channels.slice(0, 3).map((c) => Math.round(c.mean));
appendFileSync(`${root}/CREDITS.tsv`, `${resolve(out).split("/public/")[1] ?? out}\t${id}\t${source === "acg" ? "ambientCG" : "Poly Haven"}\tCC0 1.0\n`);
console.log(id, Object.keys(maps).join(","), "mean sRGB", mean);
