import * as T from "three";

// Pictures never go through the browser's own decoder: some phones hand back blank ones, silently. Workers unpack the files into compressed
// texture blocks, those are uploaded as plain bytes, and every texture is then looked at once on the graphics chip before the ride begins.
export type Order = { id: number; url: string; kind: 0 | 1 | 2; srgb: boolean; flip: boolean; skip: number; plan?: number[] };
export type Print = { id: number; w: number; h: number; levels: number[][]; blocks: ArrayBuffer; mark: number[]; solid: boolean };
type File = [string, number, number, number[]?];
type Held = { name: string; t: T.CompressedTexture; files: File[]; srgb: boolean; flip: boolean; marks: number[][]; plain: number };

const FOLDER = "ride/pic/";
export const press = (renderer: T.WebGLRenderer, phone: boolean, table: Record<string, (File | null)[]>, told: { start(n: string): void; end(n: string): void; fail(n: string): void }) => {
  const gl = renderer.getContext() as WebGL2RenderingContext, forced = new URLSearchParams(location.search).get("blocks");
  const kind = forced ? (+forced as 0 | 1 | 2) : !phone && gl.getExtension("EXT_texture_compression_bptc") ? 1 : gl.getExtension("WEBGL_compressed_texture_astc") ? 2 : gl.getExtension("EXT_texture_compression_bptc") ? 1 : 0;
  const format = [T.RGBAFormat, T.RGBA_BPTC_Format, T.RGBA_ASTC_4x4_Format][kind] as T.CompressedPixelFormat, held: Held[] = [], waiting = new Map<number, [(p: Print) => void, (e: Error) => void]>();
  const hands = Array.from({ length: Math.max(1, Math.min(phone ? 3 : 4, (navigator.hardwareConcurrency || 4) - 1)) }, () => { const w = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" }); w.onmessage = ({ data }: MessageEvent<Print & { fault?: string }>) => { const [ok, bad] = waiting.get(data.id)!; waiting.delete(data.id); if (data.fault) bad(new Error(data.fault)); else ok(data); }; w.onerror = (e) => { e.preventDefault(); for (const [, bad] of waiting.values()) bad(new Error(e.message)); }; return w; });
  let next = 0; const report = { kind, checked: 0, again: [] as string[], flat: [] as string[] };
  const code = fetch("ride/press.wasm").then((r) => { if (!r.ok) throw new Error(`${r.status} press.wasm`); return r.arrayBuffer(); }).then((code) => hands.forEach((h) => h.postMessage({ code })));
  const order = async (o: Omit<Order, "id" | "url">, file: File) => { await code; const id = next++; return new Promise<Print>((ok, bad) => { waiting.set(id, [ok, bad]); hands[id % hands.length].postMessage({ ...o, id, url: new URL(FOLDER + file[0], document.baseURI).href, plan: file[3] } satisfies Order); }); };
  const file = (name: string) => { const e = table[name], f = e?.[phone ? 1 : 0] ?? e?.[0] ?? e?.[1]; if (!f) throw new Error(`no picture ${name}`); return f; };
  const fill = async (q: Held, kind: 0 | 1 | 2, skip: number) => {
    const { t, files } = q, prints = await Promise.all(files.map((f) => order({ kind, srgb: q.srgb, flip: q.flip, skip }, f))), one = prints[0];
    q.marks = prints.map((p) => p.mark);
    const maps = one.levels.map(([width, height, from, size]) => { if (prints.length === 1) return { width, height, data: new Uint8Array(one.blocks, from, size) }; const data = new Uint8Array(size * prints.length); prints.forEach((p, i) => data.set(new Uint8Array(p.blocks, from, size), i * size)); return { width, height, data }; });
    if (t.version) t.dispose();
    t.format = kind ? format : (T.RGBAFormat as unknown as T.CompressedPixelFormat); t.mipmaps = maps; t.image = (prints.length > 1 ? { width: one.w, height: one.h, depth: prints.length } : { width: one.w, height: one.h }) as unknown as typeof t.image;
    t.needsUpdate = true; renderer.initTexture(t); t.mipmaps = one.levels.map(([width, height]) => ({ width, height, data: null })) as unknown as typeof t.mipmaps;     // the chip has them now
  };
  const enter = (name: string, t: T.CompressedTexture, files: File[], srgb: boolean) => {
    const q: Held = { name, t, files, srgb, flip: false, marks: [], plain: 0 }; held.push(q); told.start(name);
    t.colorSpace = srgb ? T.SRGBColorSpace : T.NoColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = false;
    return new Promise<void>((done) => queueMicrotask(async () => { q.flip = t.flipY; t.flipY = false; try { await fill(q, kind, 0); } catch (e) { console.warn(e); told.fail(name); } told.end(name); done(); }));
  };
  const flat = (q: Held) => { const t = q.t, c = q.marks.map((m) => m.slice(4)), px = new Uint8Array((c.length || 1) * 4).fill(128); c.forEach((m, i) => px.set(m, i * 4)); t.dispose(); t.format = T.RGBAFormat as unknown as T.CompressedPixelFormat; t.mipmaps = [{ width: 1, height: 1, data: px }]; t.image = (q.files.length > 1 ? { width: 1, height: 1, depth: q.files.length } : { width: 1, height: 1 }) as unknown as typeof t.image; t.needsUpdate = true; renderer.initTexture(t); };
  // Reads two spots of every texture back from the chip, the picture's average and one pixel of its sharpest level, and compares them with what the file said.
  const look = (list: Held[]) => {
    const spots = list.flatMap((q) => q.files.map((_, layer) => ({ q, layer }))), wide = spots.length * 2, to = new T.WebGLRenderTarget(wide, 1, { depthBuffer: false }), was = renderer.getRenderTarget(), bad = new Set<Held>(), auto = renderer.autoClear;
    const make = (array: boolean) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, layer: { value: 0 }, srgb: { value: 0 }, at: { value: 0 } }, vertexShader: "in vec3 position; void main() { gl_Position = vec4(position.xy, 0., 1.); }",
      fragmentShader: `precision highp float; precision highp int; precision highp sampler2DArray; uniform ${array ? "sampler2DArray" : "sampler2D"} t; uniform float layer, srgb, at; out vec4 o; void main() { ivec2 s = textureSize(t, 0).xy, p = s / 4 + 1; bool one = int(gl_FragCoord.x) - int(at) == 0; o = one ? textureLod(t, ${array ? "vec3(.5, .5, layer)" : "vec2(.5)"}, 20.) : texelFetch(t, ${array ? "ivec3(min(p, s - 1), int(layer))" : "min(p, s - 1)"}, 0); if (srgb > .5) o.rgb = mix(o.rgb * 12.92, 1.055 * pow(max(o.rgb, 0.), vec3(1. / 2.4)) - .055, step(.0031308, o.rgb)); }` });
    const mats = [make(false), make(true)], scene = new T.Scene(), eye = new T.Camera(), sheet = new T.Mesh(new T.PlaneGeometry(2, 2), mats[0]), px = new Uint8Array(wide * 4); sheet.frustumCulled = false; scene.add(sheet);
    renderer.autoClear = false; renderer.setRenderTarget(to); renderer.clear();
    spots.forEach(({ q, layer }, i) => { const m = (sheet.material = mats[q.files.length > 1 ? 1 : 0]); m.uniforms.t.value = q.t; m.uniforms.layer.value = layer; m.uniforms.srgb.value = q.srgb ? 1 : 0; m.uniforms.at.value = i * 2; m.uniformsNeedUpdate = true; to.viewport.set(i * 2, 0, 2, 1); renderer.setRenderTarget(to); renderer.render(scene, eye); });
    renderer.readRenderTargetPixels(to, 0, 0, wide, 1, px); renderer.setRenderTarget(was); renderer.autoClear = auto; to.dispose(); mats.forEach((m) => m.dispose()); sheet.geometry.dispose();
    spots.forEach(({ q, layer }, i) => { const m = q.marks[layer]; if (!m) { bad.add(q); return; } for (let c = 0; c < 4; c++) { if (Math.abs(px[i * 8 + c] - m[4 + c]) > 20 || Math.abs(px[i * 8 + 4 + c] - m[c]) > 90) bad.add(q); } });
    return [...bad];
  };
  return {
    report, format,
    one(name: string, o: { srgb?: boolean }) { const f = file(name), t = new T.CompressedTexture([], f[1], f[2], format); t.flipY = true; void enter(name, t, [f], !!o.srgb); return t as T.Texture; },
    async many(names: string[], o: { srgb?: boolean }) { const files = names.map(file), t = new T.CompressedArrayTexture([], files[0][1], files[0][2], files.length, format); await enter(names[0], t, files, !!o.srgb); return t; },
    async pixels(name: string) { const f: File = table[name] ? file(name) : [name, 0, 0], p = await order({ kind: 0, srgb: false, flip: false, skip: 0 }, f); return { w: p.w, h: p.h, data: new Uint8Array(p.blocks, 0, p.w * p.h * 4) }; },
    // Second chance for whatever came out wrong: plain pixels at half size, and failing that one flat colour, which is still better than black.
    async check() {
      let bad = look(held); report.checked = held.length;
      if (bad.length) { report.again = bad.map((q) => q.name); console.warn("pictures sent again:", report.again.join(", ")); await Promise.all(bad.map((q) => fill(q, 0, phone ? 1 : 0).catch((e) => console.warn(e)))); bad = look(bad); for (const q of bad) flat(q); report.flat = bad.map((q) => q.name); if (bad.length) console.warn("pictures replaced by a plain colour:", report.flat.join(", ")); }
      for (const h of hands) h.terminate();
      return report;
    },
  };
};
