import * as T from "three";

/** Waits until the graphics chip has done everything asked of it so far. */
export const calm = (renderer: T.WebGLRenderer) => new Promise<void>((done) => {
  const gl = renderer.getContext() as WebGL2RenderingContext, fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0), from = performance.now();
  gl.flush();
  const look = () => { if (!fence || gl.isContextLost() || performance.now() - from > 4000 || gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(fence); done(); } else setTimeout(look, 4); };
  setTimeout(look, 0);
});

const pictures = (scene: T.Scene) => {
  const all = new Set<T.Texture>(), add = (v: unknown) => { const t = v as T.Texture; if (t?.isTexture && !(t as T.CubeTexture).isCubeTexture && !t.isRenderTargetTexture && !(t as T.DataTexture).isDataTexture && !(t as unknown as { isDepthTexture?: boolean }).isDepthTexture) all.add(t); };
  scene.traverse((o) => { for (const m of [(o as T.Mesh).material].flat()) if (m) { Object.values(m).forEach(add); Object.values((m as T.ShaderMaterial).uniforms ?? {}).forEach((u) => add(u?.value)); } });
  return [...all];
};
const sizes = new WeakMap<T.Texture, { width: number; height: number }>();
type Inner = { __webglTexture?: WebGLTexture; __webglInit?: boolean };
const label = (t: T.Texture) => `${t.name || t.source.uuid.slice(0, 4)} ${(t.image as { width?: number })?.width ?? "?"}x${(t.image as { height?: number })?.height ?? "?"}${(t as T.DataArrayTexture).isDataArrayTexture ? " list" : ""}`;

/** Reads a tiny copy of every picture back from the graphics chip. An empty one never arrived; with `mend` it is sent again. */
export const check = (renderer: T.WebGLRenderer, scene: T.Scene, mend: boolean) => {
  const gl = renderer.getContext() as WebGL2RenderingContext, fb = gl.createFramebuffer(), list = pictures(scene), blank: string[] = [], seen = { sent: 0, unread: 0, waiting: 0 };
  renderer.setRenderTarget(null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  const again: T.Texture[] = [];
  for (const t of list) {
    const tex = (renderer.properties.get(t) as Inner).__webglTexture, now = (t.image ?? {}) as { width?: number; height?: number };
    if (now.width && now.height) sizes.set(t, { width: now.width, height: now.height });
    const { width: w, height: h } = sizes.get(t) ?? { width: 0, height: 0 };
    if (!tex || !w || !h) { seen.waiting++; continue; }
    const level = t.generateMipmaps ? Math.max(0, Math.floor(Math.log2(Math.max(w, h))) - 3) : 0, x = Math.max(1, w >> level), y = Math.max(1, h >> level), n = Math.min(x, 64), k = Math.min(y, 64), out = new Uint8Array(n * k * 4);
    if ((t as T.DataArrayTexture).isDataArrayTexture) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tex, level, 0); else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, level);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { seen.unread++; continue; }
    gl.readPixels((x - n) >> 1, (y - k) >> 1, n, k, gl.RGBA, gl.UNSIGNED_BYTE, out);
    seen.sent++;
    if (out.every((v, i) => v === 0 || (i % 4 === 3 && v === 255))) { blank.push(label(t)); if (!(t as T.DataArrayTexture).isDataArrayTexture) again.push(t); }
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.deleteFramebuffer(fb);
  renderer.resetState();
  if (mend) for (const t of again) { t.needsUpdate = true; renderer.initTexture(t); gl.flush(); }
  return { blank, seen };
};

/** ?report: what this phone made of the page, written over it. */
export const report = (renderer: T.WebGLRenderer, scene: T.Scene, marks: [string, number][], first: { blank: string[]; seen: { sent: number; unread: number; waiting: number } }) => {
  const box = document.createElement("pre"), gl = renderer.getContext() as WebGL2RenderingContext;
  box.style.cssText = "position:fixed;left:8px;top:8px;width:min(92vw,560px);max-height:92vh;overflow:auto;margin:0;padding:8px;z-index:99;background:#fffe;color:#111;font:11px/1.35 ui-monospace,Menlo,monospace;white-space:pre-wrap;pointer-events:none";
  document.body.append(box);
  const write = () => {
    const now = check(renderer, scene, false), broken = renderer.info.programs!.filter((p) => !gl.getProgramParameter((p as unknown as { program: WebGLProgram }).program, gl.LINK_STATUS));
    box.textContent = [`${innerWidth}x${innerHeight}@${devicePixelRatio} Safari ${navigator.userAgent.match(/Version\/(\S+)/)?.[1] ?? "?"}`, `pictures: ${now.seen.sent} read, ${now.seen.unread} unreadable, ${now.seen.waiting} not sent`, `blank at first: ${first.blank.length} of ${first.seen.sent} ${first.blank.join(", ")}`, `blank now: ${now.blank.length} ${now.blank.join(", ")}`, `shaders: ${renderer.info.programs!.length}, broken ${broken.length} ${broken.map((p) => p.name + " " + gl.getProgramInfoLog((p as unknown as { program: WebGLProgram }).program)).join("; ").slice(0, 400)}`, `draws ${renderer.info.render.calls}, triangles ${renderer.info.render.triangles}, shapes ${renderer.info.memory.geometries}, pictures ${renderer.info.memory.textures}`, `error ${gl.getError()}, lost ${gl.isContextLost()}`, marks.map(([n, t]) => `${n} ${t}`).join(", ")].join("\n");
  };
  setTimeout(write, 1500); setTimeout(write, 9000);
};
