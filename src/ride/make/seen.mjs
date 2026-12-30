// Looks at the street from everywhere the ride can go, in every direction, and writes public/ride/seen.pack: for each triangle, how far away it still counts.
// Run after any change to what stands on the street: npx vite --port 5450, then node src/ride/make/seen.mjs http://localhost:5450/ride.html
import { chromium } from "playwright-core";
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const browser = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=metal", "--enable-gpu"] });
try {
  const page = await browser.newPage({ viewport: { width: 640, height: 400 } });
  page.on("pageerror", (e) => console.error(e.message));
  page.on("console", (m) => m.text().startsWith("seen") && console.log(m.text()));
  page.setDefaultTimeout(1800000);
  await page.goto(`${process.argv[2]}?seen&desk&still&level=6`);
  await page.waitForFunction(() => document.documentElement.dataset.ready === "true");
  const { head, text } = await page.evaluate(async () => {
    const G = window.game, T = G.T, R = G.ctx.renderer, gl = R.getContext(), REACH = [9, 16, 28, 48, 85], N = 2048, FEW = 3;
    // solid single-sided, solid double-sided, then what can be seen through: that hides nothing
    const kind = (m) => (m.transparent || m.alphaTest > 0 || !m.depthWrite || m.alphaToCoverage ? 2 : m.side === T.DoubleSide ? 1 : 0), list = G.still.map((s) => ({ ...s, k: kind(s.mesh.material) })).sort((a, b) => a.k - b.k);
    const total = list.reduce((n, s) => n + s.tris, 0), pos = new Float32Array(total * 9), v = new T.Vector3(), ends = [0, 0, 0], part = new Int32Array(total), centre = [];
    let t = 0;
    const near = [];   // triangles that share a corner
    for (const s of list) {
      s.from = t;
      const g = s.mesh.geometry, id = g.index.array, p = g.attributes.position, root = new Int32Array(p.count), at = new Map(), find = (i) => { while (root[i] !== i) { root[i] = root[root[i]]; i = root[i]; } return i; };
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const key = `${Math.round(v.x * 4096)},${Math.round(v.y * 4096)},${Math.round(v.z * 4096)}`; const j = at.get(key); if (j === undefined) at.set(key, i); root[i] = j ?? i; }
      const weld = root.slice(), slot = new Map(), touch = Array.from({ length: p.count }, () => null);
      for (let i = 0; i < id.length; i += 3) { const [a, b, c] = [find(id[i]), find(id[i + 1]), find(id[i + 2])], low = Math.min(a, b, c); root[a] = root[b] = root[c] = low; }
      for (let i = 0; i < id.length; i++) { v.fromBufferAttribute(p, id[i]).applyMatrix4(s.mesh.matrixWorld).toArray(pos, (t * 3 + i) * 3); }
      s.weld = weld; s.touch = touch;
      for (let i = 0; i < s.tris; i++) { const r = find(id[i * 3]); let k = slot.get(r); if (k === undefined) { slot.set(r, (k = centre.length)); centre.push([1e9, 1e9, 1e9, -1e9, -1e9, -1e9]); } part[t + i] = k; const b = centre[k]; for (let e = 0; e < 3; e++) for (let q = 0; q < 3; q++) { const w = pos[((t + i) * 3 + e) * 3 + q]; b[q] = Math.min(b[q], w); b[q + 3] = Math.max(b[q + 3], w); } }
      t += s.tris; ends[s.k] = t;
    }
    ends[1] = Math.max(ends[0], ends[1]); ends[2] = Math.max(ends[1], ends[2]);
    console.log("seen", total, "triangles", centre.length, "parts", ends.join(" "));
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.BufferAttribute(pos, 3)); geo.boundingSphere = new T.Sphere(new T.Vector3(), 1e6);
    const material = (side, write) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, side, depthWrite: write, vertexShader: "precision highp float; in vec3 position; uniform mat4 projectionMatrix, viewMatrix; flat out highp uint id; void main() { id = uint(gl_VertexID / 3) + 1u; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }", fragmentShader: "precision highp float; precision highp int; flat in highp uint id; out vec4 o; void main() { o = vec4(id & 255u, (id >> 8) & 255u, (id >> 16) & 255u, id >> 24) / 255.0; }" });
    const scene = new T.Scene(), mats = [material(T.FrontSide, true), material(T.DoubleSide, true), material(T.DoubleSide, false)], mesh = new T.Mesh(geo, mats); mesh.frustumCulled = false; scene.add(mesh);
    const to = new T.WebGLRenderTarget(N, N, { minFilter: T.NearestFilter, magFilter: T.NearestFilter }), eye = new T.PerspectiveCamera(90, 1, 0.12, 900), raw = new Uint8Array(N * N * 4), px = new Uint32Array(raw.buffer);
    const hit = new Uint8Array(total), reach = new Uint8Array(centre.length), count = new Uint32Array(centre.length), last = new Int32Array(centre.length).fill(-1);
    let view = 0; const clear = new T.Color(0);
    const shoot = (x, y, z, yaw, up) => {
      eye.position.set(x, y, z); eye.rotation.set(up, yaw, 0, "YXZ"); eye.updateMatrixWorld();
      for (const thin of [0, 1]) {
        geo.clearGroups(); geo.addGroup(0, ends[0] * 3, 0); geo.addGroup(ends[0] * 3, (ends[1] - ends[0]) * 3, 1); if (thin) geo.addGroup(ends[1] * 3, (ends[2] - ends[1]) * 3, 2);
        R.setRenderTarget(to); R.setClearColor(clear, 0); R.clear(); R.render(scene, eye); R.readRenderTargetPixels(to, 0, 0, N, N, raw);
        view++; const met = [];
        for (let i = 0; i < px.length; i++) { const id = px[i]; if (!id) continue; hit[id - 1] = 1; const k = part[id - 1]; if (last[k] !== view) { last[k] = view; count[k] = 0; met.push(k); } count[k]++; }
        for (const k of met) { if (count[k] < FEW) continue; const b = centre[k], d = Math.hypot(Math.max(b[0] - x, 0, x - b[3]), Math.max(b[1] - y, 0, y - b[4]), Math.max(b[2] - z, 0, z - b[5])) * 1.08; let c = 1; while (c < 6 && d > REACH[c - 1]) c++; if (c > reach[k]) reach[k] = c; }
      }
    };
    let n = 0; const t0 = performance.now();
    // the street and its pavements closely, the square, the plaza and the side streets more loosely
    const spots = [], room = (x, z) => !G.place.touch(x, z, 0.45);
    for (let z = 2; z >= -100; z -= 1.6) for (const x of [-7.3, -6.2, -4.6, -2.4, 0, 2.4, 4.6, 6.2, 7.3]) if (room(x, z)) spots.push([x, z]);
    for (let x = -37; x <= 37; x += 3.4) for (let z = 2; z <= 49; z += 3.6) if (room(x, z) && Math.hypot(x + 0.2, z - 20.6) > 7.4) spots.push([x, z]);
    for (let x = -19; x <= 19; x += 3.2) for (let z = -114; z <= -100; z += 3.2) if (room(x, z)) spots.push([x, z]);
    for (const [x0, x1, z0, z1] of [[-28.5, -9, -53, -43], [9, 33.5, -51.5, -43]]) for (let x = x0; x <= x1; x += 2.8) for (let z = z0; z <= z1; z += 2.4) if (room(x, z) && Math.abs(z + 48) < 2 + Math.abs(x) * 0.18) spots.push([x, z]);
    console.log("seen", spots.length, "places");
    for (const [x, z] of spots) {
      const y = [0.55, 1.5, 2.1][n % 3], turn = ((n++ * 0.37) % 1 - 0.5) * 0.9; for (let q = 0; q < 4; q++) shoot(x + Math.sin(n * 7.1) * 0.3, y, z + Math.cos(n * 3.3) * 0.3, turn + (q * Math.PI) / 2, 0.12);
      if (n % 25 === 0) { console.log("seen", n, ((performance.now() - t0) / 1000).toFixed(0) + " s"); await new Promise((r) => setTimeout(r)); }
    }
    // a triangle too thin to be hit stays if one it touches was hit
    const code = new Uint8Array(total), sums = [0, 0, 0, 0, 0, 0, 0];
    for (const s of list) {
      const id = s.mesh.geometry.index.array, lit = new Uint8Array(s.weld.length);
      for (let i = 0; i < s.tris; i++) if (hit[s.from + i]) for (let e = 0; e < 3; e++) lit[s.weld[id[i * 3 + e]]] = 1;
      let kept = 0;
      for (let i = 0; i < s.tris; i++) { const o = s.from + i, on = hit[o] || lit[s.weld[id[i * 3]]] || lit[s.weld[id[i * 3 + 1]]] || lit[s.weld[id[i * 3 + 2]]]; code[o] = on ? reach[part[o]] : 0; sums[code[o]]++; if (code[o]) kept++; }
      s.kept = kept;
    }
    console.log("seen never/9/16/28/48/85/always", sums.map((q) => Math.round(q / 1000) + "k").join(" "));
    const parts = []; let size = 0;
    for (const s of list) { const out = new Uint8Array((s.tris + 1) >> 1); for (let i = 0; i < s.tris; i++) out[i >> 1] |= code[s.from + i] << ((i & 1) * 4); parts.push(out); size += out.length; }
    const all = new Uint8Array(size); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
    let text = ""; for (let i = 0; i < all.length; i += 8192) text += String.fromCharCode(...all.subarray(i, i + 8192));
    return { head: list.map((s) => [s.key, s.tris]), text: btoa(text) };
  });
  const top = Buffer.from(JSON.stringify(head)), n = Buffer.alloc(4); n.writeUInt32LE(top.length);
  const out = gzipSync(Buffer.concat([n, top, Buffer.from(text, "base64")]), { level: 9 });
  writeFileSync("public/ride/seen.pack", out);
  console.log("ride/seen.pack", out.length);
} finally { await browser.close(); }
