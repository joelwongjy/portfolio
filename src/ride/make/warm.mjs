// Records every shader the ride draws and writes public/ride/warm.pack, which src/warm/stoker.ts replays while the page loads.
// Run it last, after any shader or lighting change: serve a fresh build, then node src/ride/make/warm.mjs http://localhost:4173/ride.html public/ride/warm.pack, then build again.
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright-core";

const [url, out] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 2 });
  page.on("pageerror", (e) => console.error(e.message));
  await page.addInitScript(() => {
    const P = WebGL2RenderingContext.prototype, looks = [], seen = new Set(), tried = new WeakMap(), wrap = (n, before) => { const was = P[n]; P[n] = function (...a) { before.call(this, ...a); return was.apply(this, a); }; };
    let vao = null, program = null;
    window.warmed = { looks, street: 0 };
    wrap("shaderSource", (s, t) => { s.text = t; });
    wrap("attachShader", (p, s) => { (p.parts ??= []).push(s.text); });
    wrap("bindAttribLocation", (p, i, n) => { if (i === 0) (p.pin ??= []).push(n); });
    wrap("useProgram", (p) => { program = p; });
    wrap("bindVertexArray", (v) => { vao = v; });
    const look = function (mode) {
      const g = this, p = program;
      if (!p?.parts?.some((t) => t?.includes("#define varying in")) || p.parts.some((t) => /SHADER_NAME Mesh(Depth|Distance)Material/.test(t))) return;
      const met = tried.get(p) ?? new WeakSet();
      if (vao && met.has(vao)) return;
      if (vao) met.add(vao);
      tried.set(p, met);
      const [vs, fs] = p.parts[0].includes("#define varying in") ? [p.parts[1], p.parts[0]] : p.parts, attribs = [];
      for (let i = 0, n = g.getProgramParameter(p, g.ACTIVE_ATTRIBUTES); i < n; i++) {
        const a = g.getActiveAttrib(p, i), at = g.getAttribLocation(p, a.name), rows = a.type === g.FLOAT_MAT4 ? 4 : a.type === g.FLOAT_MAT3 ? 3 : 1;
        for (let r = 0; at >= 0 && r < rows * a.size; r++) {
          const q = (k) => g.getVertexAttrib(at + r, k);
          if (q(g.VERTEX_ATTRIB_ARRAY_ENABLED)) attribs.push([a.name, r, q(g.VERTEX_ATTRIB_ARRAY_SIZE), q(g.VERTEX_ATTRIB_ARRAY_TYPE), q(g.VERTEX_ATTRIB_ARRAY_NORMALIZED), q(g.VERTEX_ATTRIB_ARRAY_STRIDE), g.getVertexAttribOffset(at + r, g.VERTEX_ATTRIB_ARRAY_POINTER), q(g.VERTEX_ATTRIB_ARRAY_DIVISOR), q(g.VERTEX_ATTRIB_ARRAY_INTEGER)]);
        }
      }
      const blend = g.isEnabled(g.BLEND) ? [g.BLEND_EQUATION_RGB, g.BLEND_EQUATION_ALPHA, g.BLEND_SRC_RGB, g.BLEND_DST_RGB, g.BLEND_SRC_ALPHA, g.BLEND_DST_ALPHA].map((k) => g.getParameter(k)) : null;
      const one = { vs, fs, pin: p.pin ?? [], attribs, blend, mask: [...g.getParameter(g.COLOR_WRITEMASK)], mode }, key = JSON.stringify(one);
      if (seen.has(key)) return;
      seen.add(key);
      looks.push(one);
      window.warmed.street = looks.length;
    };
    for (const n of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) wrap(n, look);
    const ext = P.getExtension;
    P.getExtension = function (n) {
      const e = ext.call(this, n);
      if (n === "WEBGL_multi_draw" && e && !e.met) { e.met = true; for (const k of ["multiDrawElementsWEBGL", "multiDrawArraysWEBGL"]) { const was = e[k].bind(e), g = this; e[k] = (...a) => { look.call(g, a[0]); return was(...a); }; } }
      return e;
    };
  });
  await page.goto(`${url}?cold&fix`);
  await page.waitForFunction(() => document.documentElement.dataset.whole === "true", null, { timeout: 600000 });
  await page.waitForTimeout(5000);
  const { looks, street, bias } = await page.evaluate(() => {
    const g = window.game; g.begin(); for (let i = 0; i < 300; i++) { g.model.s.x = Math.sin(i) * 2; g.step(0.05, 0.05); }
    return { ...window.warmed, bias: document.documentElement.dataset.lean };
  });
  const lines = [], at = new Map(), texts = [], known = new Map();
  const line = (l) => { if (!at.has(l)) { at.set(l, lines.length); lines.push(l); } return at.get(l); };
  const text = (t) => { if (!known.has(t)) { known.set(t, texts.length); texts.push(t.split("\n").map(line)); } return known.get(t); };
  const pack = { bias, street, lines, texts, looks: looks.map((l) => ({ ...l, vs: text(l.vs), fs: text(l.fs) })) };
  writeFileSync(out, gzipSync(JSON.stringify(pack), { level: 9 }));
  console.log(`${looks.length} looks, ${street} on the street, ${texts.length} texts, bias ${bias}`);
} finally {
  await browser.close();
}
