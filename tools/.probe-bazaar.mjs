import { chromium } from "playwright-core";
import { mkdirSync, rmdirSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
const root = resolve(dirname(new URL(import.meta.url).pathname), "..");
const [out, query = "", ...looks] = process.argv.slice(2);
let slot;
for (;;) {
  for (const n of [0, 1, 2, 3, 4]) {
    const p = `${root}/.lock${n}`;
    try { mkdirSync(p); slot = p; break; } catch { try { if (Date.now() - statSync(p).mtimeMs > 150000) rmdirSync(p); } catch {} }
  }
  if (slot) break;
  await new Promise((r) => setTimeout(r, 400));
}
let b;
try {
  mkdirSync(resolve(out), { recursive: true });
  b = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: 1440, height: 810 } });
  const seen = new Set();
  p.on("console", (m) => { const t = m.text().slice(0, 900); if (["error", "warning"].includes(m.type()) && !seen.has(t)) { seen.add(t); console.log(m.type(), t); } });
  p.on("pageerror", (e) => console.log("PAGEERR", e.message));
  const t0 = Date.now();
  await p.goto(`http://localhost:4400/?still&${query}`);
  await p.waitForFunction(() => document.documentElement.dataset.ready === "true", null, { timeout: 60000 });
  console.log("ready", Date.now() - t0, "ms");
  for (const l of looks) {
    const [name, spec] = l.split("=");
    const r = await p.evaluate(([n, s]) => { const g = window.game; g.spot(s?.startsWith("spot:") ? s.slice(5) : null); if (s?.startsWith("spot:")) return g.step(0.4); g.pose(s === "ride" ? null : s ? s.split(",").map(Number) : n); return g.step(0.4); }, [name, spec]);
    await p.waitForTimeout(250);
    await p.evaluate(() => window.game.step(0.02));
    await p.screenshot({ path: `${resolve(out)}/${name}.png` });
    console.log(name, JSON.stringify(r));
  }
  console.log(await p.evaluate(() => { const g = window.game, t = (g.ctx?.parts ?? g.parts).trail; return JSON.stringify([[-98.7,-90],[-98.7,-91.5],[-97,-99],[-97.5,-95],[-60.8,-147]].map(([x,z]) => [t.height?.(x,z), t.surface?.(x,z)])); })); console.log(await p.evaluate(() => { const g = window.game, P = (g.ctx?.parts ?? g.parts)?.bazaar; if (!P) return Object.keys(g).join(); return P.group.children.map((c) => c.name + " " + c.children.map((m) => m.name.split("/")[2] + ":" + Math.round(m.geometry.index.count / 3)).join(" ")).join("\n") + " solids " + P.solids.length; }));
} finally {
  await b?.close();
  try { rmdirSync(slot); } catch {}
}
