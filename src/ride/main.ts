import * as T from "three";

import { hour } from "../core/hour";
import { motion } from "../core/motion";
import { freshRide } from "../core/tools";
import type { Ctx, Part, Ride } from "../core/types";
import { LOOK } from "../core/look";
import { contact } from "./contact";
import { crowd } from "./crowd";
import { culler, readSeen, stills } from "./cull";
import { enlist } from "./fall/folk";
import { fun } from "./fun";
import type { BuildExtra, Contact, Extra } from "./hooks";
import { controls } from "./input";
import { build as buildLight } from "./light";
import { ride, type Box, type Event } from "./model";
import { barriers, place as survey } from "./place";
import { build as buildRider } from "./rider";
import { sound } from "./sound";
import { GROVES, street } from "./street";
import pictures from "./pics.json";
import { press } from "./press";
import packed from "./pack.json";
import { shed, slim } from "./slim";
import { calm, check, report } from "./steady";
import { tier } from "./tier";
import { trees } from "./trees";
import { follow } from "./view";

const query = new URLSearchParams(location.search), root = document.documentElement, marks: [string, number][] = [];
const mark = (n: string) => marks.push([n, Math.round(performance.now())]);
const grade = tier();
const canvas = document.querySelector<HTMLCanvasElement>("#view")!;
const renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, stencil: false, depth: false, powerPreference: "high-performance" });
for (const n of ["WEBGL_multi_draw", "KHR_parallel_shader_compile", "EXT_texture_filter_anisotropic", "EXT_color_buffer_float", "EXT_color_buffer_half_float"]) renderer.getContext().getExtension(n);
renderer.debug.checkShaderErrors = query.has("check");
const scene = new T.Scene(), camera = new T.PerspectiveCamera(50, 1, 0.08, 1500), manager = new T.LoadingManager();
const cache = new Map<string, T.Texture>(), files = new T.FileLoader(manager).setResponseType("arraybuffer");
let asked = 0, got = 0;
const bar = document.querySelector<HTMLElement>(".track")!;
manager.onProgress = (_, n, all) => { asked = all; got = n; const f = Math.min(0.96, n / Math.max(24, all)); bar.style.setProperty("--done", String(f)); bar.setAttribute("aria-valuenow", String(Math.round(f * 100))); };
const pack = packed as Record<string, string>;
const arrived: T.Texture[] = [];
// How large each picture may be on this machine. The road, the paint and the people are what the camera is close to.
const most = (n: string) => {
  if (n.startsWith("ride/")) return 4096;               // the rider brings his own small set for phones
  const fine = /^road\/(bed_c|pave_c|road_c|grit|marks_c)|green\/leaves\.|print|clouds/.test(n), minor = /_arm|_o\.|_r\.|wear|moat|wood_chips|grass|trees/.test(n);
  return grade.phone ? (/^road\/(bed_c|grit)/.test(n) ? 2048 : /^road\/(road|pave|bed|marks_c)|green\/leaves\.|tex\/paint|clouds|(?:front|back)\./.test(n) ? 1024 : 512) : minor ? 1024 : fine || /^road|paint|goods|(?:front|back)\./.test(n) ? 4096 : 1024;
};
const apple = /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Edg/.test(navigator.userAgent);
const picture = (url: string, widest: number) => {
  const t = new T.Texture<ImageBitmap>();
  manager.itemStart(url);
  queueMicrotask(async () => {
    try {
      // Safari multiplies the colours of a see-through bitmap by its alpha whatever it is told; an ordinary image element is left alone
      if (apple && /leaves|trees\.|marks_c|paint|grit|front\./.test(url)) { const i = new Image(); i.src = url; await i.decode(); t.image = i as unknown as ImageBitmap; t.needsUpdate = true; if (grade.phone) { renderer.initTexture(t); renderer.getContext().flush(); } manager.itemEnd(url); return; }
      const r = await fetch(url);
      if (!r.ok) throw new Error(`${r.status} ${url}`);
      const b = await r.blob(), way = { premultiplyAlpha: "none", colorSpaceConversion: "none" } as const;
      let map = await createImageBitmap(b, { ...way, imageOrientation: t.flipY ? "flipY" : "from-image" });
      if (Math.max(map.width, map.height) > widest * 1.5) { const k = widest / Math.max(map.width, map.height), big = map; map = await createImageBitmap(big, { ...way, resizeWidth: Math.round(big.width * k), resizeHeight: Math.round(big.height * k), resizeQuality: "medium" }); big.close(); }
      t.image = map;
      t.needsUpdate = true;
      arrived.push(t);
      if (grade.phone) { renderer.initTexture(t); renderer.getContext().flush(); }     // sent one by one: a phone drops a queue that is too long
    } catch (e) { console.error(e); manager.itemError(url); }
    manager.itemEnd(url);
  });
  return t as T.Texture;
};
// ?press: the pictures unpacked by our own workers instead of the browser (src/ride/press); waiting for a word from a real phone
const pics = !query.has("press") ? null : press(renderer, grade.phone, pictures as unknown as Parameters<typeof press>[2], { start: (n) => manager.itemStart(n), end: (n) => manager.itemEnd(n), fail: (n) => manager.itemError(n) });
let slice = performance.now();
const ctx: Ctx = {
  renderer, scene, camera, canvas, ui: document.querySelector<HTMLElement>("#ui")!, low: false, thrift: grade.phone, calm: matchMedia("(prefers-reduced-motion: reduce)").matches, time: 0, ride: { ...freshRide(), mode: "ride" } as Ride, parts: {},
  tex(name, o = {}) {
    const key = name + JSON.stringify(o);
    let t = cache.get(key);
    if (!t) {
      t = pics ? pics.one(name, o) : picture(pack[name] ?? name, most(name));
      if (!o.clamp) t.wrapS = t.wrapT = T.RepeatWrapping;
      if (o.srgb) t.colorSpace = T.SRGBColorSpace;
      if (o.metres) t.repeat.setScalar(1 / o.metres);
      t.anisotropy = Math.min(8, grade.aniso, renderer.capabilities.getMaxAnisotropy());
      cache.set(key, t);
    }
    return t;
  },
  gltf: async (url) => { const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js"), { MeshoptDecoder } = await import("three/examples/jsm/libs/meshopt_decoder.module.js"); return new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).loadAsync(url); },
  sheets: pics?.many, pixels: pics?.pixels,
  bin: async (name) => { const url = pack[name] ?? name, raw = (await files.loadAsync(url)) as ArrayBuffer; return url.endsWith(".pack") ? new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : raw; },
  rest() { if (performance.now() - slice < 24) return; return new Promise((done) => setTimeout(() => { slice = performance.now(); done(); })); },
};
hour.at = 0;
mark("script");

const light = await buildLight(ctx, grade);
scene.add(light.group);
light.blank();
const reflected = query.has("probe") ? null : light.recall().then(() => mark("reflections"));
// Shaders are asked for the moment a part exists, all at once, so the driver works through them while the pictures are still on their way.
const warm = (o: T.Object3D) => {
  if (grade.phone) o.traverse((q) => { for (const m of [(q as T.Mesh).material].flat()) for (const v of m ? [...Object.values(m), ...Object.values((m as T.ShaderMaterial).uniforms ?? {}).map((u) => u?.value)] : []) { const t = v as T.CanvasTexture; if (!t?.isCanvasTexture || t.image.width < 2048 || !q.name.startsWith("upper")) continue; const c = document.createElement("canvas"); c.width = t.image.width / 2; c.height = t.image.height / 2; c.getContext("2d")!.drawImage(t.image, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true; } }); light.aim(); renderer.compile(o, camera, scene); renderer.setRenderTarget(null); };
const raw = query.has("seen") || query.has("probe") ? null : ctx.bin("ride/seen.pack").then(readSeen);     // ?seen: nothing is left out, for make/seen.mjs
const lone = crowd(ctx);
enlist(ctx);
ctx.groves = GROVES;
const raise = async (n: string, load: () => Promise<{ build: (c: Ctx) => Promise<Part> | Part }>) => { const mod = await load(); mark(`${n} code`); const part = await mod.build(ctx); mark(n); ctx.parts[n] = part; if (n !== "people") slim(part.group); warm(part.group);  scene.add(part.group); return part; };
const [road, , , , , rider] = await Promise.all([
  raise("road", () => import("../parts/road")), raise("shops", () => import("../parts/shops")), raise("upper", () => import("../parts/upper")), raise("green", () => import("../parts/green")), raise("people", () => import("../parts/people")),
  buildRider(ctx).then((r) => (warm(r.group), mark("rider"), r)),
  import("./far").then((m) => m.far(ctx)).then((g) => { slim(g); warm(g); scene.add(g); mark("far"); }),
]);
for (const [n, p] of Object.entries(ctx.parts)) { await p.after?.(); mark(`after ${n}`); }
slim(ctx.parts.green.group);
const grow = trees(ctx.parts.green.group, grade.phone ? 16 : 24);
warm(ctx.parts.green.group);
mark("after");
scene.add(rider.group);
for (const o of [rider.group, ctx.parts.people.group]) o.userData.moves = true;

const height = road.height as (x: number, z: number) => number, surface = road.surface as (x: number, z: number) => string, kerbDistance = road.kerbDistance as (x: number, z: number) => number;
const ground = { height, kerb: kerbDistance, rail: (x: number, z: number) => surface(x, z) === "rail" }, set = await street(ctx, ground), boxes: Box[] = set.boxes;
warm(set.group); scene.add(set.group);
const play = fun(ctx, ground, (what, x, z) => { if (what === "pop") noise.pop(); else noise.wings((x - model.s.x) * 0.2, Math.max(0.2, 1 - Math.abs(z - model.s.z) / 22)); });
warm(play.group); scene.add(play.group);
mark("street");
const events: [Event, number][] = [], noise = sound(); ctx.bus = noise.bus; setTimeout(noise.make, 0);
const hear = (e: Event, force: number) => {
  events.push([e, force]);
  noise.tell(e, force);
  if (e === "splash") play.splash(model.s.x - Math.sin(model.s.heading) * 0.3, model.s.z - Math.cos(model.s.heading) * 0.3, model.s.heading, force);
};
type Folk = { guests: Contact["visitors"] };
const visitors = (ctx.parts.people as unknown as Folk).guests, near: { x: number; z: number }[] = [];
const place = survey(ctx, boxes), bars = barriers(height); warm(bars); scene.add(bars);
const model = ride(ground, place, LOOK!.pools, near, hear);
const under = contact(ground);
warm(under.mesh); scene.add(under.mesh);
const by = (n: string) => document.querySelector<HTMLElement>(n)!, button = { boost: by(".boost"), horn: by(".toot"), grab: by(".grab"), stick: by(".stick") };
const grabbers = () => extras.filter((e) => e.grab && (typeof e.canGrab === "function" ? e.canGrab() : e.canGrab));
const input = controls(canvas, button, { wake: () => { noise.wake(); if (root.dataset.ready) begin(); }, hide: () => { clearTimeout(fading); hint.classList.toggle("on"); }, grab: () => grabbers()[0]?.grab!(), touch: () => { root.dataset.touch = "true"; } });
let fading: ReturnType<typeof setTimeout> | undefined;
const view = follow(camera, model, rider.chest, ctx.calm, place, () => visitors.filter((g) => !g.agent.group.parked && g.agent.group.fade > 0.1).map((g) => g.agent));
// Anything more that should happen when things meet lives in ./fall and ./crash and is picked up here if it is there.
const pace = { scale: 1 }, extras: Extra[] = [], kick = (n: number) => { if (!ctx.calm) view.eye.kick = Math.max(view.eye.kick, Math.min(1, n)); };
for (const load of Object.values({ ...import.meta.glob<{ build: BuildExtra }>("./havoc/index.ts"), ...import.meta.glob<{ build: BuildExtra }>("./steal/index.ts"), ...import.meta.glob<{ build: BuildExtra }>("./fall/index.ts"), ...import.meta.glob<{ build: BuildExtra }>("./crash/index.ts") })) {
  const more = await (await load()).build({ ctx, model, rider, ground, place, boxes, pace, shake: kick, knock: model.knock, warm });
  if (more.group) { warm(more.group); scene.add(more.group); }
  extras.push(more);
}
const taken = extras.some((e) => e.contacts);
model.more.shy = !taken;
const told: Contact = { dt: 0, real: 0, x: 0, y: 0, z: 0, heading: 0, speed: 0, vx: 0, vz: 0, half: [0.3, 0.62], visitors };
const hint = document.querySelector<HTMLElement>(".hint")!;
const begin = () => { if (model.more.mode === "wait") { model.go(); root.dataset.mode = "ride"; hint.classList.add("on"); fading = setTimeout(() => hint.classList.remove("on"), 9000); } };

const hull = new T.Object3D();
scene.add(hull);
motion.body = { frame: hull, hull: [[-0.62, 0.012, -0.95], [0.62, 1.75, 0.95]] };

const resize = () => {
  const [w, h] = [innerWidth, innerHeight], ratio = light.fit();
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  view.shape(w, h);
  light.resize(w, h, ratio);
};
addEventListener("resize", resize);

const speed = document.querySelector<HTMLElement>(".speed b")!;
let shown = -1, handy = false;
const frame = (real: number) => {
  const dt = real * pace.scale;
  ctx.time += dt;
  const want = input.read();
  near.length = 0;
  if (!taken) for (const g of visitors) if (Math.abs(g.agent.z - model.s.z) < 2.5 && Math.abs(g.agent.x - model.s.x) < 2.5) near.push(g.agent);
  for (let left = dt; left > 1e-6; left -= 1 / 120) model.step(Math.min(left, 1 / 120), want);
  const { s } = model;
  hull.position.set(s.x, s.y, s.z); hull.rotation.y = s.heading; hull.updateMatrixWorld(true);
  rider.update(dt, s);
  Object.assign(ctx.ride, { x: s.x, z: s.z, heading: s.heading, speed: s.speed, horn: s.horn });
  view.update(dt, ctx.time);
  grow(camera);
  set.blow(dt, s.x, s.z, -Math.sin(model.more.course) * s.speed, -Math.cos(model.more.course) * s.speed);
  play.update(dt, s);
  noise.hear(dt, s, Math.abs(s.x) < 1.38 && s.z < -4);
  for (const p of Object.values(ctx.parts)) p.update?.(dt, ctx);
  under.update(s, model.more.lift);
  if (extras.length) {
    Object.assign(told, { dt, real, x: s.x, y: s.y, z: s.z, heading: s.heading, speed: s.speed, vx: -Math.sin(model.more.course) * s.speed, vz: -Math.cos(model.more.course) * s.speed });
    for (const e of extras) e.step(told);
  }
  cull.fresh();
  light.render(dt, s.x, s.z);
  const mph = Math.round(Math.abs(s.speed) * 2.23694), reach = grabbers().length > 0;
  if (reach !== handy) root.toggleAttribute("data-reach", (handy = reach));
  if (mph !== shown) speed.textContent = String((shown = mph));
};

mark("built");
await new Promise<void>((done) => { const wait = () => (got >= asked ? done() : setTimeout(wait, 20)); wait(); });
mark("loaded");
resize();
for (const p of Object.values(ctx.parts)) warm(p.group);
const cull = culler(renderer), still = stills([...["road", "shops", "upper", "green"].map((n): [string, T.Object3D] => [n, ctx.parts[n].group]), ["far", scene.getObjectByName("far")!], ["street", set.group]]), casters = new T.Group();
if (raw) {
  // the long shadow map is drawn once from the whole street, before what the camera never sees is let go
  for (const { mesh: m } of still) if (m.castShadow) {
    const g = new T.BufferGeometry(), a = m.geometry.attributes, o = new T.Mesh(g, m.material);
    g.setIndex(m.geometry.index); g.setAttribute("position", a.position); if (a.uv && (m.material as T.Material).alphaTest) g.setAttribute("uv", a.uv);
    o.matrixAutoUpdate = false; o.matrix.copy(m.matrixWorld); o.castShadow = true; m.castShadow = false; casters.add(o);
  }
  scene.add(casters);
  const lost = cull.run(still, await raw);
  if (lost.length) console.info("not culled", lost.join(" "));
}
if (!query.has("seen")) shed(scene);
mark("sorted");
{ const gl = renderer.getContext(), fast = gl.getExtension("KHR_parallel_shader_compile"); if (fast) await new Promise<void>((done) => { const wait = () => (renderer.info.programs!.every((p) => gl.getProgramParameter((p as unknown as { program: WebGLProgram }).program, fast.COMPLETION_STATUS_KHR)) ? done() : setTimeout(wait, 15)); wait(); }); }
mark("shaders");
ctx.time = 0.2;
rider.update(0, model.s);
view.update(0, 0);
light.shadows.follow(model.s.x, model.s.z, model.s.heading);
if (grade.phone) { await calm(renderer); await calm(renderer); }
light.shadows.settle();
if (grade.phone) await calm(renderer);
{ const kept = new Set(still.map((q) => q.mesh.geometry.index)); scene.remove(casters); for (const o of casters.children) if (!kept.has((o as T.Mesh).geometry.index)) (o as T.Mesh).geometry.dispose(); }     // a shape that was not cut still uses the same numbers
mark("shadows");
await pics?.check();
mark("pictures looked at");
if (grade.phone) {     // shapes go over a few at a time, with the graphics chip finishing each lot before the next
  const lot: T.Mesh[] = []; scene.traverse((o) => { if ((o as T.Mesh).isMesh && o.visible) lot.push(o as T.Mesh); });
  const loose = lot.map((m) => m.frustumCulled);
  for (const m of lot) m.visible = m.frustumCulled = false;
  for (let i = 0; i < lot.length; i += 14) { for (const m of lot.slice(i, i + 14)) m.visible = true; light.post.render(0); await calm(renderer); for (const m of lot.slice(i, i + 14)) m.visible = false; }
  lot.forEach((m, i) => { m.visible = true; m.frustumCulled = loose[i]; });
  mark("shapes");
} else {     // he may turn round at once, so what stands behind him is sent over as well
  const lot: T.Object3D[] = []; scene.traverse((o) => { if ((o as T.Mesh).isMesh && o.frustumCulled) lot.push(o); });
  for (const o of lot) o.frustumCulled = false;
  light.post.render(0);
  for (const o of lot) o.frustumCulled = true;
  mark("shapes");
}
if (query.has("probe")) light.capture();
else await reflected;
mark("probe");
{ // things that only turn up later (a flying hat, the balloons) are drawn once now, shadows and all, so meeting them costs nothing
  const shy: [T.Object3D, boolean, boolean, number][] = [];
  for (const g of [play.group, rider.group, ...extras.map((e) => e.group)]) g?.traverse((o) => { const i = o as T.InstancedMesh; shy.push([o, o.visible, o.frustumCulled, i.count]); o.visible = true; o.frustumCulled = false; if (i.isInstancedMesh) i.count = Math.max(1, i.count); });
  scene.traverse((o) => { if (o.castShadow && o.visible && o.userData.moves && o.frustumCulled) { shy.push([o, true, true, (o as T.InstancedMesh).count]); o.frustumCulled = false; } });
  light.shadows.follow(model.s.x, model.s.z, model.s.heading); light.post.render(0);
  for (const [o, v, f, n] of shy) { o.visible = v; o.frustumCulled = f; if ((o as T.InstancedMesh).isInstancedMesh) (o as T.InstancedMesh).count = n; }
}
frame(0);
{ const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
if (grade.phone) { await calm(renderer); const found = check(renderer, scene, !pics); if (found.blank.length) { await calm(renderer); frame(0); await calm(renderer); } if (query.has("report")) report(renderer, scene, marks, found); }
setTimeout(() => { for (const t of arrived) (t.image as ImageBitmap)?.close?.(); }, grade.phone ? 8000 : 0);
mark("first");
root.dataset.ready = "true"; root.dataset.whole = "true"; root.dataset.mode = "wait";
let last = performance.now(), live = !query.has("still");
light.pause(1200);
const loop = (now: number) => {
  requestAnimationFrame(loop);
  if (now - last < 7) return;
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (live) frame(dt);
};
requestAnimationFrame(loop);
{
  const b = document.querySelector<HTMLButtonElement>(".mute")!, show = () => { b.textContent = noise.muted ? "Sound off" : "Sound on"; b.setAttribute("aria-pressed", String(noise.muted)); };
  b.addEventListener("click", () => { noise.wake(); noise.mute(!noise.muted); show(); });
  show();
}
document.addEventListener("visibilitychange", () => noise.rest(document.hidden));

(window as unknown as { game: unknown }).game = {
  T, ctx, place, input, pictures: pics?.report, model, boxes, view, light, marks, events, begin, frame, rider, motion, extras, cull, still,
  step(seconds: number, dt = 1 / 60) { live = false; for (let t = 0; t < seconds - 1e-6; t += dt) frame(dt); return light.drawn; },
  play: () => (live = true),
};
