import { chromium } from "playwright-core";
import { mkdirSync, rmdirSync, statSync } from "node:fs";
import { dirname, resolve } from "node:path";
const root = resolve(dirname(new URL(import.meta.url).pathname), "..");
const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split("="))), [w, h] = (args.size ?? "1440x810").split("x").map(Number);
let slot;
while (!slot) {
  for (const n of [0, 1, 2]) { const p = `${root}/.lock${n}`; try { mkdirSync(p); slot = p; break; } catch { try { if (Date.now() - statSync(p).mtimeMs > 150000) rmdirSync(p); } catch {} } }
  if (!slot) await new Promise((r) => setTimeout(r, 400));
}
let b;
try {
  const clock = Date.now();
  b = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--disable-frame-rate-limit", "--disable-gpu-vsync"] });
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(args.ratio ?? 1) });
  const cdp = await p.context().newCDPSession(p), bytes = new Map(), kind = new Map();
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  cdp.on("Network.responseReceived", (e) => kind.set(e.requestId, new URL(e.response.url).pathname));
  cdp.on("Network.loadingFinished", (e) => bytes.set(e.requestId, e.encodedDataLength));
  await p.goto(`http://localhost:4400/${args.only ? `?only=${args.only}` : ""}`);
  await p.waitForFunction(() => document.documentElement.dataset.ready === "true", null, { timeout: 170000 });
  const ready = Date.now() - clock;
  await p.waitForTimeout(1500);
  await p.evaluate(() => {
    const { info } = window.game.ctx.renderer;
    info.autoReset = false;
    window.took = [];
    let last = performance.now();
    const loop = (now) => { requestAnimationFrame(loop); window.took.push([now - last, info.render.calls, info.render.triangles]); last = now; info.reset(); };
    requestAnimationFrame(loop);
    window.game.ctx.ride.dial = 1;
  });
  await p.keyboard.press("5");
  await p.waitForTimeout(900);
  const legs = { street: [1.9, 1.2, 0, 15000], plaza: [1.2, -104, 0, 15000], castle: [0.1, -208, 0, 17000], "back south": [-0.4, -268, Math.PI, 9000], tomorrow: [32, -172, -1.2, 32000], "tomorrow home": [192, -200, 0, 32000] };
  const want = args.legs?.split(",");
  console.log(`ready in ${ready} ms`);
  for (const [name, [x, z, heading, ms]] of Object.entries(legs)) {
    if (want && !want.includes(name)) continue;
    await p.evaluate(([x, z, heading]) => { window.game.ctx.parts.drive.close(); Object.assign(window.game.ctx.ride, { x, z, heading, speed: 0 }); }, [x, z, heading]);
    await p.waitForTimeout(1800);
    await p.evaluate(() => { window.took.length = 0; });
    await p.keyboard.down("w");
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const turn = await p.evaluate((name) => {
        const { ride } = window.game.ctx, way = { street: [[1.9, -90]], plaza: [[0.8, -140], [15, -153.5], [24.5, -166], [24.5, -180], [15, -193], [2, -206], [0, -216]], castle: [[0, -222], [0, -250], [-1.4, -285]], "back south": [[0, -250], [0, -222], [0, -205]], tomorrow: [[36, -166], [50, -160.5], [66, -161], [76, -162.6], [84, -165], [92, -168.5], [136, -168], [160, -146], [168, -128]], "tomorrow home": [[192, -228], [168, -235.6], [150, -236.6], [112, -236.6], [66, -237]] }[name];
        window.leg = window.leg?.name === name ? window.leg : { name, i: 0 };
        while (window.leg.i < way.length - 1 && Math.hypot(way[window.leg.i][0] - ride.x, way[window.leg.i][1] - ride.z) < 2.5) window.leg.i++;
        const [x, z] = way[window.leg.i], off = Math.atan2(-(x - ride.x), -(z - ride.z)) - ride.heading, w = Math.atan2(Math.sin(off), Math.cos(off));
        return Math.abs(w) < 0.06 ? null : w > 0 ? "a" : "d";
      }, name);
      if (turn) { await p.keyboard.down(turn); await p.waitForTimeout(60); await p.keyboard.up(turn); } else await p.waitForTimeout(60);
    }
    await p.keyboard.up("w");
    const { took, x: tx, z: to } = await p.evaluate(() => ({ took: window.took.slice(5), x: window.game.ctx.ride.x, z: window.game.ctx.ride.z }));
    const at = (i, q) => { const l = took.map((t) => t[i]).sort((a, c) => a - c); return l[Math.floor((l.length - 1) * q)]; };
    console.log(`${name}: ${x},${z} to ${tx.toFixed(0)},${to.toFixed(0)}, ${took.length} frames, ms median ${at(0, 0.5).toFixed(1)}, 95th ${at(0, 0.95).toFixed(1)}, worst ${at(0, 1).toFixed(1)}; draw calls median ${at(1, 0.5)}, most ${at(1, 1)}; triangles median ${(at(2, 0.5) / 1e6).toFixed(2)} M, most ${(at(2, 1) / 1e6).toFixed(2)} M`);
  }
  const sums = {};
  for (const [id, n] of bytes) { const f = kind.get(id) ?? "", group = /^\/(src|node_modules|@)/.test(f) ? "code (unbundled dev)" : f.split("/")[1] || "page"; sums[group] = (sums[group] ?? 0) + n; }
  console.log("transfer MB:", Object.entries(sums).sort((a, c) => c[1] - a[1]).map(([k, n]) => `${k} ${(n / 1048576).toFixed(2)}`).join(", "), `, total without code ${(Object.entries(sums).filter(([k]) => !k.startsWith("code")).reduce((a, [, n]) => a + n, 0) / 1048576).toFixed(2)}`);
} finally {
  await b?.close();
  try { rmdirSync(slot); } catch {}
}
