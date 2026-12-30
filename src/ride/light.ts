import * as T from "three";

import { motion } from "../core/motion";
import type { Ctx } from "../core/types";
import { patchChunks, turning } from "../parts/light/chunks";
import { keen } from "../parts/light/keen";
import { buildCubes, buildPost } from "../parts/light/post";
import { buildSky } from "../parts/light/sky";
import { thinner } from "../parts/light/thin";
import { buildShadows, spaces } from "./shadows";
import type { Tier } from "./tier";

// Another thread asks the driver for every shader of the page from the first moment, so they are ready when the street is.
const stoke = (bias: string) => { try { const w = new Worker(new URL("../warm/stoker.ts", import.meta.url), { type: "module" }); w.onerror = (e) => e.preventDefault(); w.onmessage = (e) => performance.mark(`warm ${JSON.stringify(e.data)}`); w.postMessage({ url: new URL("ride/warm.pack", document.baseURI).href, bias }); w.postMessage({}); } catch {} };

export const build = async (ctx: Ctx, tier: Tier) => {
  const { renderer, scene, camera } = ctx, query = new URLSearchParams(location.search), dark = new T.DataTexture(new Uint8Array(4), 1, 1);
  dark.needsUpdate = true;
  patchChunks(spaces, false, dark);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.BasicShadowMap;
  renderer.toneMapping = T.NoToneMapping;
  renderer.info.autoReset = false;
  scene.fog = new T.FogExp2("#a9c3dc", 0.001);
  const group = new T.Group();
  group.name = "light";
  const sky = await buildSky(ctx), shadows = buildShadows(scene, renderer, group, tier);
  group.add(sky);
  const post = buildPost(ctx), thin = thinner(renderer), gl = renderer.getContext() as WebGL2RenderingContext;
  let level = tier.start, w = 1, h = 1, ratio = 1;
  const bias = (0.95 * Math.log2(tier.scales[tier.start]) - 0.1 + Number(query.get("salt") ?? 0) * 1e-6).toFixed(6);
  keen(gl, bias);
  { // three asks the driver for its unpack settings before every partial upload, and each question waits for the whole queue; the answers are known here
    const known = new Map<number, unknown>([[gl.UNPACK_ROW_LENGTH, 0], [gl.UNPACK_IMAGE_HEIGHT, 0], [gl.UNPACK_SKIP_PIXELS, 0], [gl.UNPACK_SKIP_ROWS, 0], [gl.UNPACK_SKIP_IMAGES, 0]]), ask = gl.getParameter.bind(gl), store = gl.pixelStorei.bind(gl);
    gl.getParameter = (n: number) => (known.has(n) ? known.get(n) : ask(n));
    gl.pixelStorei = (n: number, v: number | boolean) => { if (known.has(n)) known.set(n, v); store(n, v as number); };
  }
  document.documentElement.dataset.lean = bias;
  if (!query.has("cold")) stoke(bias);
  // ?level=0..n holds one step of quality
  const held = query.get("level");
  if (held) level = Math.max(0, Math.min(tier.scales.length - 1, Number(held) || 0));
  const share = () => tier.scales[level], apply = () => post.set(share(), true, 0);
  const fit = () => Math.min(devicePixelRatio, 2, Math.sqrt(tier.pixels / (innerWidth * innerHeight)));

  const pmrem = new T.PMREMGenerator(renderer), cube = new T.WebGLCubeRenderTarget(tier.probe, { type: T.HalfFloatType }), probe = new T.CubeCamera(0.05, 900, cube), tidy = new T.WebGLCubeRenderTarget(tier.probe, { type: T.HalfFloatType, depthBuffer: false }), cubes = buildCubes(renderer);
  const capture = () => {
    const roam: [T.Object3D, boolean][] = [];
    scene.traverse((o) => { if (o.userData.moves) roam.push([o, o.visible]); });
    for (const [o] of roam) o.visible = false;
    sky.material.uniforms.disc.value = 0; motion.mirror.on.x = 0;
    probe.position.set(0.3, 2.6, -20);
    probe.update(renderer, scene);
    cubes.clean(cube, tidy);
    const was = scene.environment;
    scene.environment = pmrem.fromCubemap(tidy.texture).texture;
    was?.dispose();
    sky.material.uniforms.disc.value = 1;
    for (const [o, v] of roam) o.visible = v;
  };

  // The street's reflection is photographed ahead of time (make/probe.mjs); values are kept as a cube root over sixteen stops of light.
  const photograph = () => {
    const n = tier.probe, half = new Uint16Array(n * n * 4), data = new Uint8Array(n * n * 18);
    for (let f = 0; f < 6; f++) { renderer.readRenderTargetPixels(tidy, 0, 0, n, n, half, f); for (let i = 0; i < n * n; i++) for (let k = 0; k < 3; k++) data[(f * n * n + i) * 3 + k] = Math.round(255 * Math.cbrt(Math.min(16, Math.max(0, T.DataUtils.fromHalfFloat(half[i * 4 + k]))) / 16)); }
    return { data, size: n };
  };
  const recall = async () => {
    const read = async () => { const b = await createImageBitmap(await (await fetch("ride/probe.avif")).blob(), { premultiplyAlpha: "none", colorSpaceConversion: "none" }), w = b.width, g = new OffscreenCanvas(w, w * 6).getContext("2d", { willReadFrequently: true })!; g.drawImage(b, 0, 0); return { w, data: g.getImageData(0, 0, w, w * 6).data }; };
    const { w: n, data: raw } = await (ctx.pixels ? ctx.pixels("probe.webp") : read()), table = Uint16Array.from({ length: 256 }, (_, v) => T.DataUtils.toHalfFloat(16 * (v / 255) ** 3)), one = T.DataUtils.toHalfFloat(1);
    const faces = Array.from({ length: 6 }, (_, f) => { const d = new Uint16Array(n * n * 4); for (let i = 0; i < n * n; i++) { const j = (f * n * n + i) * 4; d[i * 4] = table[raw[j]]; d[i * 4 + 1] = table[raw[j + 1]]; d[i * 4 + 2] = table[raw[j + 2]]; d[i * 4 + 3] = one; } const t = new T.DataTexture(d, n, n, T.RGBAFormat, T.HalfFloatType); t.needsUpdate = true; return t; });
    const c = new T.CubeTexture(faces as unknown as HTMLImageElement[]);
    Object.assign(c, { type: T.HalfFloatType, format: T.RGBAFormat, colorSpace: T.LinearSRGBColorSpace, minFilter: T.LinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, flipY: false, isRenderTargetTexture: true, needsUpdate: true });
    const was = scene.environment;
    scene.environment = pmrem.fromCubemap(c).texture;
    was?.dispose(); c.dispose();
  };

  // Frame pacing: drop a step when frames run long, climb back once there is room.
  let last = 0, span = 0, frames = 0, late = 0, slow = 0, quick = 0, hold = 0, fell = tier.scales.map(() => 0);
  const go = (n: number) => { level = Math.max(0, Math.min(tier.scales.length - 1, n)); apply(); span = frames = late = slow = quick = 0; };
  const watch = (now: number) => {
    const gap = now - last;
    last = now;
    if (held || query.has("fix") || document.hidden || gap > 250 || now < hold) return;
    span += gap; frames++; if (gap > 21) late++;
    if (span < 500) return;
    // a few late frames among many good ones are somebody else's work: fewer pixels help a little with those, and then no more
    const rough = late > 0, mean = span / frames, mostly = late > frames * 0.3, some = late > frames * 0.08;
    span = frames = late = 0;
    slow = some ? slow + 1 : 0;
    quick = rough ? 0 : quick + 1;
    if (slow >= (mean > 24 ? 1 : 2) && level < (mostly ? tier.scales.length - 1 : tier.start + 2)) { fell[level]++; go(level + (mean > 30 ? 2 : 1)); hold = now + 300; }
    else if (level > 0 && quick >= 8 + 40 * fell[level - 1]) { go(level - 1); hold = now + 300; }
  };
  return {
    group, post, shadows, fit, capture, photograph, recall, sky,
    aim: () => renderer.setRenderTarget(post.hdr),
    blank() { scene.environment = pmrem.fromCubemap(tidy.texture).texture; },
    resize(nw: number, nh: number, nr: number) { [w, h, ratio] = [nw, nh, nr]; post.resize(w, h, ratio); apply(); },
    thin, sort() { for (const _ of thin.sort(scene)); },
    pause(ms: number) { hold = performance.now() + ms; },
    level: { get: () => level, set: go },
    drawn: { calls: 0, triangles: 0 },
    stats: () => ({ level, scale: share(), shown: [Math.floor(w * ratio), Math.floor(h * ratio)] }),
    render(dt: number, x: number, z: number) {
      watch(performance.now());
      renderer.info.reset();
      shadows.follow(x, z, ctx.ride.heading);
      turning.x = ((turning.x / 5.588238 + 1) % 64) * 5.588238;
      sky.position.set(0, 0, 0);
      this.drawn = post.render(dt);
    },
  };
};
export type Light = Awaited<ReturnType<typeof build>>;
