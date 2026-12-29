import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";

const r = createRequire(import.meta.url), sharp = r("sharp"), { chromium } = r("playwright-core");
const [port, out, tag, want = "all", side = "0.45", far = "2.7", at = "2.5,-38"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio"] });
try {
  const p = await b.newPage({ viewport: { width: 1728, height: 876 }, deviceScaleFactor: 2 }), errs = [];
  p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 900)); });
  await p.goto(`http://localhost:${port}/`);
  await p.waitForFunction(() => document.documentElement.dataset.whole === "true", null, { timeout: 90000 });
  await p.addStyleTag({ content: "#ui,#plate,.start,main,header{visibility:hidden!important}canvas{visibility:visible!important}" });
  const [x, z] = at.split(",").map(Number);
  await p.evaluate(([x, z]) => { window.view = [x, 1.7, z, 0, 0]; window.game.pose(window.view); }, [x, z]);
  await p.waitForTimeout(5000);
  const list = await p.evaluate(([want, side, far]) => {
    const { guests, cast } = window.game.ctx.parts.people, me = { x: window.view[0], z: window.view[2] }, seen = new Set(), list = [];
    const names = want === "all" ? null : want.split(",");
    const near = guests.map((g, i) => ({ g, i, d: Math.hypot(g.agent.x - me.x, g.agent.z - me.z) })).filter(({ g, d }) => !g.agent.group.parked && !g.agent.rig && d < 50).sort((a, b) => a.d - b.d);
    for (const { g, i } of near) { const n = cast[g.cast].name; if ((names && !names.includes(n) && !names.includes(g.act)) || seen.has(n)) continue; seen.add(n); list.push({ i, n, act: g.act, role: g.role, stand: g.stand.name, look: { ...g.look, skin: undefined } }); }
    window.mark = null;
    const step = () => {
      requestAnimationFrame(step);
      if (window.mark === null) return;
      const g = guests[window.mark], a = g.agent, h = a.yaw + side, low = g.act === "kerb" ? 0.5 : g.act === "sit" ? 0.85 : g.kid ? 0.62 : 1;
      Object.assign(window.view, [a.x + Math.sin(h) * far, low + 0.42, a.z + Math.cos(h) * far, h, -0.42 / far]);
    };
    step();
    return list;
  }, [want, +side, +far]);
  const cells = [];
  for (const [k, g] of list.entries()) {
    await p.evaluate((i) => { window.mark = i; }, g.i);
    await p.waitForTimeout(k < 1 ? 4000 : 2000);
    const shot = await p.screenshot({ clip: { x: 564, y: 0, width: 600, height: 876 } });
    cells.push({ input: await sharp(shot).resize(480, 700).toBuffer(), left: (k % 8 % 4) * 480, top: Math.floor((k % 8) / 4) * 700 });
    console.log(k, g.n, g.act, g.role, g.stand, JSON.stringify(g.look));
  }
  for (let i = 0; i < cells.length; i += 8) await sharp({ create: { width: 1920, height: cells.length - i > 4 ? 1400 : 700, channels: 3, background: "#000" } }).composite(cells.slice(i, i + 8)).jpeg({ quality: 88 }).toFile(`${out}/${tag}-${i / 8}.jpg`);
  console.log("errors", errs.length, errs[0] ?? "");
} finally { await b.close(); }
