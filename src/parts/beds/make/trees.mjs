import { chromium } from "playwright-core";
import sharp from "sharp";
const [out, outN, sheet] = process.argv.slice(2), CELL = 512, BIG = 2048;
const b = await chromium.launch({ channel: "chromium", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage();
p.setDefaultTimeout(900000); p.on("console", (m) => ["error"].includes(m.type()) && console.log(m.text().slice(0, 1500)));
process.on("uncaughtException", async (e) => { console.log(e); await b.close(); process.exit(1); });
await p.goto("http://localhost:5480/?still&only=light");
await p.waitForFunction(() => document.documentElement.dataset.ready === "true", null, { timeout: 900000 });
const spans = await p.evaluate(async (BIG) => {
  const T = window.game.T, { broad, tiered, LEAFY: L } = await import("/src/parts/grove/trees.ts");
  const gum = { cells: L.OLIVE, bark: "#c9bba8", tints: ["#8b9a78", "#7b8a69", "#9aa586", "#a0a07c"], wob: 0.22, lift: 0.12 };
  const kinds = [
    broad({ ...gum, seed: 101, fork: 5.2, high: 14, wide: 4.6, girth: 0.25, limbs: 7, polar: [0.08, 0.75], size: 0.36, sprays: 15000, lumps: 1.5, gaps: 2.6, low: 0.46 }),
    broad({ ...gum, seed: 154, fork: 6.8, high: 12, wide: 3.9, girth: 0.21, limbs: 6, polar: [0.1, 0.8], size: 0.36, sprays: 10500, lumps: 1.6, gaps: 2.6, low: 0.5 }),
    broad({ seed: 121, fork: 2.8, high: 11, wide: 6.0, girth: 0.42, limbs: 7, polar: [0.2, 1.15], bark: "#7d7266", cells: L.LAUREL, tints: ["#8c9767", "#7f8b5e", "#9ba372"], size: 0.32, sprays: 27000, wob: 0.4, lumps: 1.5, gaps: 1.7, low: 0.5 }),
    broad({ seed: 19, fork: 2.6, high: 9, wide: 5.4, girth: 0.34, limbs: 7, polar: [0.35, 1.15], bark: "#7c6c5a", cells: L.PEPPER, tints: ["#93a079", "#84926c", "#a2ac88"], size: 0.4, sprays: 13000, wob: 0.4, lumps: 0.9, gaps: 1.0, hang: 2100, low: 0.3 }),
    tiered({ seed: 66, high: 18.6, wide: 4.2, girth: 0.3, bare: 0.12, tiers: 33, arms: 6, size: 0.5, tints: ["#8c9a84", "#7b8b75", "#98a38a"], bark: "#66503f", sway: 0.3 }),
    tiered({ seed: 214, high: 17.6, wide: 5.6, girth: 0.32, bare: 0.36, tiers: 21, arms: 4, size: 0.6, tints: ["#909c7e", "#7f8c70", "#9ca586"], bark: "#75604f", sway: 0.6 }),
    broad({ seed: 87, fork: 2.2, high: 11, wide: 4.8, girth: 0.36, limbs: 7, polar: [0.15, 1.0], bark: "#867a6b", cells: L.BOX, tints: ["#84936a", "#74845e", "#95a176"], size: 0.22, sprays: 46000, wob: 0.38, lumps: 1.6, gaps: 1.6, low: 0.55 }),
    broad({ seed: 58, fork: 0.5, high: 5.2, wide: 4.3, girth: 0.16, limbs: 14, stems: 6, polar: [0.3, 1.25], bark: "#7a6d5f", cells: L.LAUREL, tints: ["#7f8b64", "#707d59", "#8d966d"], size: 0.3, sprays: 21000, wob: 0.4, lumps: 1.4, gaps: 1.2, low: 0.5 }),
  ].map((shape) => { const g = shape.geometry, q = g.boundingBox, wide = q.max.x - q.min.x; g.translate(-(q.max.x + q.min.x) / 2, 0, 0); return [shape, Math.max(q.max.y, wide) * 1.03]; });
  const load = (u, s) => new T.TextureLoader().loadAsync(u).then((t) => { if (s) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; });
  const [green, grove, bark] = await Promise.all([load("/green/leaves.webp", 1), load("/grove/leaves.webp", 1), load("/green/tex/japanese_zelkova_bark_color.webp", 1)]);
  const r = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true }); r.setSize(BIG, BIG, false); r.toneMapping = T.NoToneMapping;
  const N = 16, D = 1024, atlas = new T.WebGLRenderTarget(D * 4, D * 4, { type: T.FloatType, format: T.RedFormat, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const pars = "uniform sampler2D green, grove, bark; varying vec2 vUv; vec4 leaf() { return vUv.x >= 2.0 ? vec4( texture2D( bark, vUv ).rgb, 1.0 ) : vUv.x >= 1.0 ? texture2D( grove, vUv - vec2( 1.0, 0.0 ) ) : texture2D( green, vUv ); }";
  const uni = { green: { value: green }, grove: { value: grove }, bark: { value: bark }, mode: { value: 0 }, suns: { value: [...Array(N)].map(() => new T.Matrix4()) }, power: { value: new Float32Array(N) }, depths: { value: atlas.texture } };
  const depth = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: uni, vertexShader: "varying vec2 vUv; varying float d; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); d = gl_Position.z; }", fragmentShader: `${pars} varying float d; void main() { if ( leaf().a < 0.42 ) discard; gl_FragColor = vec4( d * 0.5 + 0.5 ); }` });
  const paint = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: uni, vertexShader: "attribute vec4 kind, paint; varying vec2 vUv; varying vec3 vP, vN, vC; varying float vA; void main() { vUv = uv; vP = position; vN = normal; vC = paint.rgb * paint.rgb * 2.0; vA = kind.x; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }", fragmentShader: `${pars} varying vec3 vP, vN, vC; varying float vA; uniform int mode; uniform mat4 suns[ ${N} ]; uniform float power[ ${N} ]; uniform sampler2D depths;
    void main() {
      vec4 c = leaf(); if ( c.a < 0.42 ) discard;
      bool wood = vUv.x >= 2.0;
      if ( mode == 0 ) {
        vec3 o = wood ? c.rgb / vec3( 0.331, 0.237, 0.16 ) * vC : mix( c.rgb, vec3( dot( c.rgb, vec3( 0.3, 0.6, 0.1 ) ) ) * vec3( 1.0, 1.06, 1.05 ), 0.72 ) * vC * vec3( 1.42, 1.38, 1.2 );
        gl_FragColor = linearToOutputTexel( vec4( o, 1.0 ) );
      } else if ( mode == 1 ) gl_FragColor = vec4( 1.0 );
      else {
        float open = 0.0, all = 0.0;
        for ( int i = 0; i < ${N}; i ++ ) { vec4 q = suns[ i ] * vec4( vP + vN * 0.05, 1.0 ); vec2 at = ( vec2( float( i % 4 ), float( i / 4 ) ) + clamp( q.xy * 0.5 + 0.5, 0.001, 0.999 ) ) * 0.25; open += power[ i ] * step( q.z * 0.5 + 0.5, texture2D( depths, at ).r + 0.004 ); all += power[ i ]; }
        vec3 n = normalize( vN ); gl_FragColor = vec4( n.xy * 0.5 + 0.5, open / all, 1.0 );
      }
    }` });
  const scene = new T.Scene(), shots = [];
  for (const [shape, span] of kinds) {
    const m = new T.Mesh(shape.geometry, depth); m.frustumCulled = false; scene.add(m);
    r.setRenderTarget(atlas); r.setClearColor(0xffffff, 1); r.autoClear = false; r.clear();
    for (let i = 0; i < N; i++) {
      const y = 0.12 + 0.85 * ((i + 0.5) / N), a = i * 2.39996, l = Math.sqrt(1 - y * y), d = new T.Vector3(Math.cos(a) * l, y, Math.sin(a) * l), s = span * 0.72, cam = new T.OrthographicCamera(-s, s, s, -s, 0.1, span * 4);
      if (d.z < -0.2) d.z *= -1;
      cam.position.set(0, span / 2, 0).addScaledVector(d, span * 2); cam.lookAt(0, span / 2, 0); cam.updateMatrixWorld();
      uni.suns.value[i].copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse); uni.power.value[i] = 0.4 + Math.max(0, d.z);
      atlas.viewport.set((i % 4) * D, (i >> 2) * D, D, D); atlas.scissorTest = false; r.setRenderTarget(atlas); r.render(scene, cam);
    }
    r.setRenderTarget(null); r.autoClear = true; m.material = paint;
    const cam = new T.OrthographicCamera(-span / 2, span / 2, span, 0, 0.1, 100); cam.position.set(0, 0, 50); cam.updateMatrixWorld();
    const one = [];
    for (const [mode, back] of [[0, 0x46502f], [1, 0x000000], [2, 0x8080a0]]) { uni.mode.value = mode; r.setClearColor(new T.Color().setHex(back, mode ? T.LinearSRGBColorSpace : T.SRGBColorSpace), 1); r.outputColorSpace = mode ? T.LinearSRGBColorSpace : T.SRGBColorSpace; r.render(scene, cam); one.push(r.domElement.toDataURL("image/png").slice(22)); }
    shots.push(one); scene.remove(m);
  }
  window.shots = shots; return kinds.map((k) => +k[1].toFixed(2));
}, BIG);
console.log("spans", spans.join(", "));
const sizeW = CELL * 4, colour = Buffer.alloc(sizeW * CELL * 2 * 4), normal = [];
for (let i = 0; i < spans.length; i++) {
  const [c, a, n] = (await p.evaluate((k) => window.shots[k], i)).map((s) => Buffer.from(s, "base64")), at = { left: (i % 4) * CELL, top: (i >> 2) * CELL }, small = (s) => sharp(s).removeAlpha().resize(CELL, CELL, { kernel: "lanczos3" });
  const alpha = await small(a).extractChannel(0).linear(1.12, 0).toColourspace("b-w").raw().toBuffer(), rgb = await small(c).raw().toBuffer(), to = (k) => ((at.top + ((k / CELL) | 0)) * sizeW + at.left + (k % CELL)) * 4;
  for (let k = 0; k < CELL * CELL; k++) { const x = k % CELL, y = (k / CELL) | 0, rim = x < 3 || x > CELL - 4 || y < 3; for (let q = 0; q < 3; q++) colour[to(k) + q] = rgb[k * 3 + q]; colour[to(k) + 3] = rim ? 0 : alpha[k]; }
  normal.push({ input: await small(n).png().toBuffer(), ...at });
}
await b.close();
const size = { width: CELL * 4, height: CELL * 2 }, all = await sharp(colour, { raw: { ...size, channels: 4 } }).png().toBuffer();
await sharp(all).webp({ quality: 72, alphaQuality: 80, exact: true, effort: 6 }).toFile(out);
await sharp({ create: { ...size, channels: 3, background: "#8080a0" } }).composite(normal).webp({ quality: 62, effort: 6 }).toFile(outN);
if (sheet) await sharp({ create: { width: 2048, height: 2048, channels: 3, background: "#8fb4dc" } }).composite([{ input: all, left: 0, top: 0 }, { input: outN, left: 0, top: 1024 }]).jpeg({ quality: 88 }).toFile(sheet);
