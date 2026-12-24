import * as T from "three";

import { hour } from "../core/hour";
import { motion } from "../core/motion";
import { freshRide } from "../core/tools";
import type { Ctx, Part, Ride } from "../core/types";
import { LOOK } from "../core/look";
import { contact } from "./contact";
import { crowd } from "./crowd";
import { enlist } from "./fall/folk";
import { fun } from "./fun";
import type { BuildExtra, Contact, Extra } from "./hooks";
import { controls } from "./input";
import { build as buildLight } from "./light";
import { ride, type Box, type Event } from "./model";
import { build as buildRider } from "./rider";
import { sound } from "./sound";
import { GROVES, street } from "./street";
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
const cache = new Map<string, T.Texture>(), arrived: T.Texture[] = [], files = new T.FileLoader(manager).setResponseType("arraybuffer");
let asked = 0, got = 0;
const bar = document.querySelector<HTMLElement>(".track")!;
manager.onProgress = (_, n, all) => { asked = all; got = n; const f = Math.min(0.96, n / Math.max(24, all)); bar.style.setProperty("--done", String(f)); bar.setAttribute("aria-valuenow", String(Math.round(f * 100))); };
const pack = packed as Record<string, string>;
// How large each picture may be on this machine. The road, the paint and the people are what the camera is close to.
const most = (n: string) => {
  if (n.startsWith("ride/")) return 4096;               // the rider brings his own small set for phones
  const fine = /^road\/(bed_c|pave_c|road_c|grit|marks_c)|green\/leaves\.|print|clouds/.test(n), minor = /_arm|_o\.|_r\.|wear|moat|wood_chips|grass|trees/.test(n);
  return grade.phone ? (/^road\/(bed_c|grit)/.test(n) ? 2048 : /^road\/(road|pave|bed|marks_c)|green\/leaves\.|tex\/paint|clouds|displays/.test(n) ? 1024 : 512) : minor ? 1024 : fine || /^road|paint|goods|displays/.test(n) ? 4096 : 1024;
};
const picture = (url: string, widest: number) => {
  const t = new T.Texture<ImageBitmap>();
  manager.itemStart(url);
  queueMicrotask(async () => {
    try {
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
let slice = performance.now();
const ctx: Ctx = {
  renderer, scene, camera, canvas, ui: document.querySelector<HTMLElement>("#ui")!, low: false, thrift: grade.phone, calm: matchMedia("(prefers-reduced-motion: reduce)").matches, time: 0, ride: { ...freshRide(), mode: "ride" } as Ride, parts: {},
  tex(name, o = {}) {
    const url = pack[name] ?? name;
    const key = url + JSON.stringify(o);
    let t = cache.get(key);
    if (!t) {
      t = picture(url, most(name));
      if (!o.clamp) t.wrapS = t.wrapT = T.RepeatWrapping;
      if (o.srgb) t.colorSpace = T.SRGBColorSpace;
      if (o.metres) t.repeat.setScalar(1 / o.metres);
      t.anisotropy = Math.min(8, grade.aniso, renderer.capabilities.getMaxAnisotropy());
      cache.set(key, t);
    }
    return t;
  },
  gltf: async (url) => { const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js"), { MeshoptDecoder } = await import("three/examples/jsm/libs/meshopt_decoder.module.js"); return new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder).loadAsync(url); },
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
  if (e === "park") root.dataset.parked = "true"; else if (e === "go") delete root.dataset.parked;
  noise.tell(e, force);
  if (e === "splash") play.splash(model.s.x, model.s.z - 0.3, model.s.heading, force);
  if (e === "stop") root.dataset.mode = "done";
};
type Folk = { guests: Contact["visitors"] };
const visitors = (ctx.parts.people as unknown as Folk).guests, near: { x: number; z: number }[] = [];
const model = ride(ground, boxes, LOOK!.pools, near, hear);
const under = contact(ground);
warm(under.mesh); scene.add(under.mesh);
const input = controls(canvas, () => { noise.wake(); if (root.dataset.ready) begin(); }, () => { clearTimeout(fading); hint.classList.toggle("on"); });
let fading: ReturnType<typeof setTimeout> | undefined;
const view = follow(camera, model, rider.chest, ctx.calm, (x, z) => {
  let to = x;
  for (const b of boxes) if (Math.abs(z - b.z) < b.l + 1.6 && Math.abs(to - b.x) < b.w + 1) to = b.x + (Math.sign(-b.x) || 1) * (b.w + 1);
  for (let i = 0; i < 8; i++) { const gap = 0.25 - kerbDistance(to, z); if (gap <= 0) break; to -= Math.sign(to) * Math.max(0.05, gap); }
  return to - x;
}, () => visitors.filter((g) => !g.agent.group.parked && g.agent.group.fade > 0.1).map((g) => g.agent));
// Anything more that should happen when things meet lives in ./fall and ./crash and is picked up here if it is there.
const pace = { scale: 1 }, extras: Extra[] = [], kick = (n: number) => { if (!ctx.calm) view.eye.kick = Math.max(view.eye.kick, Math.min(1, n)); };
for (const load of Object.values({ ...import.meta.glob<{ build: BuildExtra }>("./fall/index.ts"), ...import.meta.glob<{ build: BuildExtra }>("./crash/index.ts") })) {
  const more = await (await load()).build({ ctx, model, rider, ground, boxes, pace, shake: kick, knock: model.knock, warm });
  if (more.group) { warm(more.group); scene.add(more.group); }
  extras.push(more);
}
const taken = extras.some((e) => e.contacts);
model.more.shy = !taken;
const told: Contact = { dt: 0, real: 0, x: 0, y: 0, z: 0, heading: 0, speed: 0, vx: 0, vz: 0, half: [0.3, 0.62], visitors };
const hint = document.querySelector<HTMLElement>(".hint")!;
const begin = () => { if (model.more.mode === "wait") { model.go(); root.dataset.mode = "ride"; hint.classList.add("on"); fading = setTimeout(() => hint.classList.remove("on"), 5000); } };
const again = () => { delete root.dataset.parked; model.reset(); lone.reset(); set.lay(); play.lay(); extras.forEach((e) => e.reset()); pace.scale = 1; input.drop(); view.cut(); root.dataset.mode = "wait"; begin(); };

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
let shown = -1;
const frame = (real: number) => {
  const dt = real * pace.scale;
  ctx.time += dt;
  const want = input.read(real);
  near.length = 0;
  if (!taken) for (const g of visitors) if (Math.abs(g.agent.z - model.s.z) < 2.5 && Math.abs(g.agent.x) < 5.2) near.push(g.agent);
  for (let left = dt; left > 1e-6; left -= 1 / 120) model.step(Math.min(left, 1 / 120), want);
  const { s } = model;
  hull.position.set(s.x, s.y, s.z); hull.rotation.y = s.heading; hull.updateMatrixWorld(true);
  rider.update(dt, s);
  Object.assign(ctx.ride, { x: s.x, z: s.z, heading: s.heading, speed: s.speed, horn: s.horn });
  view.update(dt, ctx.time);
  grow(camera);
  set.blow(dt, s.x, s.z, -Math.sin(model.more.course) * s.speed, -Math.cos(model.more.course) * s.speed);
  play.update(dt, s);
  noise.hear(dt, s, Math.abs(s.x) < 1.38);
  for (const p of Object.values(ctx.parts)) p.update?.(dt, ctx);
  under.update(s, model.more.lift);
  if (extras.length) {
    Object.assign(told, { dt, real, x: s.x, y: s.y, z: s.z, heading: s.heading, speed: s.speed, vx: -Math.sin(model.more.course) * s.speed, vz: -Math.cos(model.more.course) * s.speed });
    for (const e of extras) e.step(told);
  }
  light.render(dt, s.x, s.z);
  const mph = Math.round(Math.max(0, s.speed) * 2.23694);
  if (mph !== shown) speed.textContent = String((shown = mph));
};

mark("built");
await new Promise<void>((done) => { const wait = () => (got >= asked ? done() : setTimeout(wait, 20)); wait(); });
mark("loaded");
resize();
for (const p of Object.values(ctx.parts)) warm(p.group);
light.sort();
shed(scene);
mark("sorted");
{ const gl = renderer.getContext(), fast = gl.getExtension("KHR_parallel_shader_compile"); if (fast) await new Promise<void>((done) => { const wait = () => (renderer.info.programs!.every((p) => gl.getProgramParameter((p as unknown as { program: WebGLProgram }).program, fast.COMPLETION_STATUS_KHR)) ? done() : setTimeout(wait, 15)); wait(); }); }
mark("shaders");
if (grade.phone) { await calm(renderer); await calm(renderer); }
ctx.time = 0.2;
rider.update(0, model.s);
view.update(0, 0);
light.shadows.follow(model.s.x, model.s.z);
if (grade.phone) {     // shapes go over a few at a time, with the graphics chip finishing each lot before the next
  const lot: T.Mesh[] = []; scene.traverse((o) => { if ((o as T.Mesh).isMesh && o.visible) lot.push(o as T.Mesh); });
  for (const m of lot) m.visible = false;
  for (let i = 0; i < lot.length; i += 14) { for (const m of lot.slice(i, i + 14)) m.visible = true; light.post.render(0); await calm(renderer); for (const m of lot.slice(i, i + 14)) m.visible = false; }
  for (const m of lot) m.visible = true;
  mark("shapes");
}
light.shadows.settle();
if (grade.phone) await calm(renderer);
mark("shadows");
if (query.has("probe")) light.capture();
else await reflected;
mark("probe");
{ // things that only turn up later (a flying hat, the balloons) are drawn once now, shadows and all, so meeting them costs nothing
  const shy: [T.Object3D, boolean, boolean, number][] = [];
  for (const g of [play.group, rider.group, ...extras.map((e) => e.group)]) g?.traverse((o) => { const i = o as T.InstancedMesh; shy.push([o, o.visible, o.frustumCulled, i.count]); o.visible = true; o.frustumCulled = false; if (i.isInstancedMesh) i.count = Math.max(1, i.count); });
  scene.traverse((o) => { if (o.castShadow && o.visible && o.userData.moves && o.frustumCulled) { shy.push([o, true, true, (o as T.InstancedMesh).count]); o.frustumCulled = false; } });
  light.shadows.follow(model.s.x, model.s.z); light.post.render(0);
  for (const [o, v, f, n] of shy) { o.visible = v; o.frustumCulled = f; if ((o as T.InstancedMesh).isInstancedMesh) (o as T.InstancedMesh).count = n; }
}
frame(0);
{ const gl = renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }
if (grade.phone) { await calm(renderer); const found = check(renderer, scene, true); if (found.blank.length) { await calm(renderer); frame(0); await calm(renderer); } if (query.has("report")) report(renderer, scene, marks, found); }
setTimeout(() => { for (const t of arrived) (t.image as ImageBitmap)?.close?.(); }, grade.phone ? 8000 : 0);
mark("first");
root.dataset.ready = "true"; root.dataset.whole = "true"; root.dataset.mode = "wait";
let last = performance.now(), live = !query.has("still");
light.pause(1200);
if (query.has("go")) setTimeout(() => begin(), 600);     // ?go sets off by itself
const loop = (now: number) => {
  requestAnimationFrame(loop);
  if (now - last < 7) return;
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  if (live) frame(dt);
};
requestAnimationFrame(loop);
document.querySelector(".again")!.addEventListener("click", () => { noise.wake(); again(); canvas.focus({ preventScroll: true }); });
{
  const b = document.querySelector<HTMLButtonElement>(".mute")!, show = () => { b.textContent = noise.muted ? "Sound off" : "Sound on"; b.setAttribute("aria-pressed", String(noise.muted)); };
  b.addEventListener("click", () => { noise.wake(); noise.mute(!noise.muted); show(); });
  show();
}
document.addEventListener("visibilitychange", () => noise.rest(document.hidden));

(window as unknown as { game: unknown }).game = {
  T, ctx, model, view, light, input, marks, events, again, begin, frame, rider, motion, extras,
  step(seconds: number, dt = 1 / 60) { live = false; for (let t = 0; t < seconds - 1e-6; t += dt) frame(dt); return light.drawn; },
  play: () => (live = true),
};
