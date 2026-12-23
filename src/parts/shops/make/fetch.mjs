import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
const out = resolve("refs/shops/src/models");
const get = async (u) => { const r = await fetch(u, { headers: { "user-agent": "asset-fetch/1.0" } }); if (!r.ok) throw new Error(`${r.status} ${u}`); return Buffer.from(await r.arrayBuffer()); };
const put = async (path, url) => { if (existsSync(path)) return; mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, await get(url)); };
for (const id of process.argv.slice(2)) {
  try {
    const j = JSON.parse(await get(`https://api.polyhaven.com/files/${id}`));
    const g = j.gltf["1k"].gltf;
    const dir = join(out, id);
    await put(join(dir, "scene.gltf"), g.url);
    await Promise.all(Object.entries(g.include).map(([p, f]) => put(join(dir, p), f.url)));
    console.log(id, Object.keys(g.include).length);
  } catch (e) { console.log("FAIL", id, e.message); }
}
