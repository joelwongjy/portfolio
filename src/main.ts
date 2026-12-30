import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

import { HUB_SOUTH } from "./core/castle-plan";
import { cave } from "./core/cave";
import { AVENUE_WEST } from "./core/tomorrow-plan";
import { file, pull, recover } from "./core/files";
import { pace } from "./core/pace";
import { makePictures } from "./core/pictures";
import { freshRide, SUN } from "./core/tools";
import { makeTrail } from "./core/trail";
import { later, quarry } from "./core/quarry";
import { ridesOf } from "./core/rides";
import { stoke } from "./warm";
import type { Build, Ctx, Part, Ride } from "./core/types";

const loaders: Record<string, () => Promise<{ build: Build }>> = {
  loose: () => import("./parts/loose"), havoc: () => import("./parts/havoc"), rungs: () => import("./parts/rungs"), guest: () => import("./parts/guest"), light: () => import("./parts/light"), road: () => import("./parts/road"), shops: () => import("./parts/shops"), upper: () => import("./parts/upper"),
  green: () => import("./parts/green"), people: () => import("./parts/people"), scooter: () => import("./parts/scooter"), drive: () => import("./parts/drive"),
  castle: () => import("./parts/castle"), moat: () => import("./parts/moat"), hub: () => import("./parts/hub"), grove: () => import("./parts/grove"),
  avenue: () => import("./parts/avenue"), orbit: () => import("./parts/orbit"), halls: () => import("./parts/halls"), dome: () => import("./parts/dome"), track: () => import("./parts/track"), beds: () => import("./parts/beds"), inn: () => import("./parts/inn"),
  cabin: () => import("./parts/cabin"), stations: () => import("./parts/stations"), tunnel: () => import("./parts/tunnel"), sleds: () => import("./parts/sleds"), course: () => import("./parts/course"),
  fair: () => import("./parts/fair"), carousel: () => import("./parts/carousel"), spins: () => import("./parts/spins"), village: () => import("./parts/village"), wood: () => import("./parts/wood"), chalet: () => import("./parts/chalet"),
  trail: () => import("./parts/trail"), fort: () => import("./parts/fort"), bazaar: () => import("./parts/bazaar"), mine: () => import("./parts/mine"), jungle: () => import("./parts/jungle"), river: () => import("./parts/river"), rails: () => import("./parts/rails"), wheels: () => import("./parts/wheels"), subs: () => import("./parts/subs"), launch: () => import("./parts/launch"),
};
let slicing = false, slice = 0, room = 4, cost = 8, span = 16.7, skip = 0, odd = false;
const channel = new MessageChannel();
let waiting: (() => void)[] = [];
const wakeAll = () => { const all = waiting; waiting = []; room = Math.min(6, Math.max(2, Math.max(16.7, span) - 4.2 - cost)); slice = performance.now(); for (const done of all) done(); };
channel.port1.onmessage = wakeAll;
const turn = () => { if (skip > 0) { skip--; requestAnimationFrame(turn); } else channel.port2.postMessage(0); };
const tick = () => new Promise<void>((done) => {
  if (waiting.push(done) > 1) return;
  const over = performance.now() - slice - room;
  if (over > 4 && over < 400) skip = Math.max(skip, Math.min(6, Math.ceil(over / 8)));
  if (document.hidden) setTimeout(wakeAll);
  else requestAnimationFrame(turn);
});
const query = new URLSearchParams(location.search);
const low = matchMedia("(pointer: coarse)").matches || query.has("low");
const only = query.get("only")?.split(",");
if (!only) quarry(low);
const canvas = document.querySelector<HTMLCanvasElement>("#view")!;
const renderer = new T.WebGLRenderer({ canvas, antialias: !loaders.light || Boolean(only && !only.includes("light")), powerPreference: "high-performance" });
for (const n of ["WEBGL_multi_draw", "EXT_disjoint_timer_query_webgl2", "KHR_parallel_shader_compile", "EXT_texture_filter_anisotropic"]) renderer.getContext().getExtension(n);
const onward = !low && !["still", "plain", "only", "cold"].some((k) => query.has(k)) ? stoke() : undefined;
renderer.shadowMap.enabled = true;
renderer.debug.checkShaderErrors = import.meta.env.DEV;
renderer.toneMapping = T.NeutralToneMapping;
const scene = new T.Scene();
const camera = new T.PerspectiveCamera(62, 1, 0.03, 1500);
const manager = new T.LoadingManager();
const gltf = new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);
const textures = new T.TextureLoader(manager);
const straight = await (async () => {
  try {
    const c = new OffscreenCanvas(1, 2), g = c.getContext("2d")!;
    g.fillStyle = "#f00";
    g.fillRect(0, 0, 1, 1);
    const b = await createImageBitmap(await c.convertToBlob(), { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" });
    g.clearRect(0, 0, 1, 2);
    g.drawImage(b, 0, 0);
    return g.getImageData(0, 1, 1, 1).data[0] > 200 && g.getImageData(0, 0, 1, 1).data[0] < 50;
  } catch {
    return false;
  }
})();
manager.setURLModifier(file);
const pictures = makePictures(renderer, manager, !["still", "plain", "only"].some((k) => query.has(k)));
const picture = (url: string) => (straight ? pictures.get(url) : textures.load(url));
const coming = new Map<string, Promise<ArrayBuffer>>();
const bin = (url: string) => {
  let job = coming.get(url);
  if (!job) {
    manager.itemStart(url);
    job = pull(url).then((r) => { if (!r.ok) throw new Error(`${r.status} ${url}`); return r.arrayBuffer(); }).finally(() => { coming.delete(url); manager.itemEnd(url); });
    coming.set(url, job);
  }
  return job;
};
const cache = new Map<string, T.Texture>();
const ctx: Ctx = {
  renderer, scene, camera, canvas, ui: document.querySelector<HTMLElement>("#ui")!, low, calm: matchMedia("(prefers-reduced-motion: reduce)").matches, time: 0, ride: freshRide() as Ride, parts: {},
  tex(url, o = {}) {
    const key = url + JSON.stringify(o);
    let t = cache.get(key);
    if (!t) {
      t = picture(url);
      if (!o.clamp) t.wrapS = t.wrapT = T.RepeatWrapping;
      if (o.srgb) t.colorSpace = T.SRGBColorSpace;
      if (o.metres) t.repeat.setScalar(1 / o.metres);
      t.anisotropy = Math.min(Number(query.get("aniso") ?? (low ? 4 : 8)), renderer.capabilities.getMaxAnisotropy());
      cache.set(key, t);
    }
    return t;
  },
  gltf: (url) => gltf.loadAsync(url),
  bin,
  rest() {
    if (!pace.due()) return;
    return tick();
  },
};
pace.due = () => slicing && performance.now() - slice >= room;
pace.rest = () => ctx.rest() as Promise<void> | undefined;
manager.onProgress = (_, n, all) => dispatchEvent(new CustomEvent("load-progress", { detail: n / Math.max(1, all) }));

const names = Object.keys(loaders).filter((n) => !only || only.includes(n));
const LATE = ["track", "sleds", "dome", "orbit", "halls", "fair", "carousel", "spins", "village", "wood", "beds", "inn", "stations", "cabin", "tunnel", "course", "chalet", "subs", "bazaar", "trail", "fort", "mine", "jungle", "river", "launch"];
const staged = !query.has("still") && !only && Boolean(loaders.light);
const WORN = ["fort", "bazaar", "dome", "halls", "village", "inn", "fair", "stations", "orbit", "trail", "avenue", "beds"];
const erect = async (n: string) => {
  try {
    const mod = await loaders[n]().catch(async (e) => { if (await recover()) await new Promise(() => {}); throw e; }), since = performance.now();
    const part = await mod.build(ctx);
    if (query.has("timer")) performance.measure(n, { start: since });
    if (WORN.includes(n) && !query.has("fresh")) part.group.traverse((o) => { for (const m of [(o as T.Mesh).material ?? []].flat() as T.MeshStandardMaterial[]) if (m.isMeshStandardMaterial && !m.transparent && m.metalness < 0.5 && !m.alphaTest) m.defines = { ...m.defines, WORN: "" }; });
    ctx.parts[n] = part as Part;
    return part;
  } catch (e) {
    console.error(`part ${n} failed`, e);
  }
};
await Promise.all(names.filter((n) => !staged || !LATE.includes(n)).map(async (n) => {
  const part = await erect(n);
  if (part) scene.add(part.group);
}));
const trail = makeTrail(renderer);
for (const [n, p] of Object.entries(ctx.parts)) if (n !== "people") trail.watch(p.group);
if (!ctx.parts.light?.render) {
  scene.background = new T.Color("#a9c3dc");
  const sun = new T.DirectionalLight("#ffe9c8", 3.4);
  sun.position.copy(SUN).multiplyScalar(60).add(new T.Vector3(0, 0, -20));
  sun.target.position.set(0, 0, -20);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(4096);
  Object.assign(sun.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 130 });
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target, new T.HemisphereLight("#cfe0f5", "#a8937c", 1.6));
}
const { road, hub, avenue } = ctx.parts as Record<string, Part & { height?: (x: number, z: number) => number; surface?: (x: number, z: number) => string } | undefined>;
if (road?.height && road.surface && hub?.height && hub.surface) {
  const [height, surface, h] = [road.height, road.surface, hub];
  road.height = (x, z) => (z < HUB_SOUTH ? h.height!(x, z) : height(x, z));
  road.surface = (x, z) => (z < HUB_SOUTH ? h.surface!(x, z) : surface(x, z));
}
if (road?.height && road.surface && avenue?.height && avenue.surface) {
  const [height, surface, a] = [road.height, road.surface, avenue];
  road.height = (x, z) => (x > AVENUE_WEST ? a.height!(x, z) : height(x, z));
  road.surface = (x, z) => (x > AVENUE_WEST ? a.surface!(x, z) : surface(x, z));
}
const claim = (n: string, own: (x: number, z: number) => boolean) => {
  const g = ctx.parts[n] as typeof road;
  if (!road?.height || !road.surface || !g?.height || !g.surface) return;
  const [height, surface] = [road.height, road.surface];
  road.height = (x, z) => (own(x, z) ? g.height!(x, z) : height(x, z));
  road.surface = (x, z) => (own(x, z) ? g.surface!(x, z) : surface(x, z));
};
const claims: Record<string, () => void> = {
  fair: () => claim("fair", (x, z) => z < -292 && x > -58 && x < 77.5),
  trail: () => claim("trail", (x, z) => x < -58 && z > -224 && z < -86),
};
claims.fair();
claims.trail();
for (const p of Object.values(ctx.parts)) await p.after?.();
const EAST = ["avenue", "orbit", "halls", "dome", "track", "beds", "stations", "course", "sleds"];
const street = (n: string) => (ctx.parts[n] ? [ctx.parts[n].group] : []);
const STREET: [T.Object3D[], number][] = [[street("shops"), -165], [street("upper").flatMap((g) => g.children.filter((c) => c.name.endsWith("/bulbs"))), -165], [street("green"), -222], [[...street("upper"), ...street("road")], -258]];
const STAY = ["launch", "people", "drive", "scooter", "loose", "guest", "havoc", "light"], sunk = new Map<T.Object3D, boolean>();
const bury = () => {
  if (!cave.deep) { for (const [o, was] of sunk) o.visible = was; sunk.clear(); return; }
  const all = [...Object.entries(ctx.parts).filter(([n]) => !STAY.includes(n)).map(([, p]) => p.group), ...(ctx.parts.light?.group.children ?? []).filter((c) => !(c as T.Light).isLight)];
  for (const o of all) { if (!sunk.has(o)) sunk.set(o, o.visible); o.visible = false; }
};
const SHUT: [string, string, number][] = [...["fort", "bazaar", "halls", "mine", "inn", "avenue", "orbit", "course", "stations", "beds"].map((n) => [n, "far", 1] as [string, string, number]), ["trail", "far", 2], ["river", "river-boat", 1], ["mine", "mine-train", 1]];
const zone = () => {
  const { x, z } = camera.position, near = x > 24 && z < (x > 56 ? -60 : -120);
  for (const n of EAST) for (const c of ctx.parts[n]?.group.children ?? []) if (c.name === "near" || c.name === "far") c.visible = (c.name === "near") === near;
  for (const c of ctx.parts.inn?.group.children ?? []) if (c.name === "near" || c.name === "far") c.visible = (c.name === "near") === (z < -78 && z > -232 && x < 110);
  for (const n of ["fair", "carousel", "spins", "village", "wood"]) for (const c of ctx.parts[n]?.group.children ?? []) if (c.name === "near" || c.name === "far") c.visible = (c.name === "near") === (z < -258 && x < 100);
  for (const n of ["trail", "fort", "bazaar", "mine", "jungle", "river"]) for (const c of ctx.parts[n]?.group.children ?? []) if (c.name === "near" || c.name === "far") c.visible = (c.name === "near") === (x < -14);
  for (const c of ctx.parts.chalet?.group.children ?? []) if (c.name === "near" || c.name === "far") c.visible = (c.name === "near") === (near || (z < -258 && x < 100));
  const past = (line: number, seen: boolean) => (x > (seen ? 76 : 72) && z < -60) || z < line - (seen ? 2 : 0);
  for (const [list, line] of STREET) for (const o of list) o.visible = !past(line, o.visible);
  const lane = cave.deep || camera.position.y > 3 || Math.abs(x) > 10 || z > 8 ? 0 : z > -36 ? 2 : z > -56 ? 1 : 0;
  for (const [n, name, need] of SHUT) for (const c of ctx.parts[n]?.group.children ?? []) if (c.name === name) { if (lane >= need) c.visible = false; else if (name !== "far") c.visible = true; }
  bury();
};

const resize = () => {
  const [w, h] = [innerWidth, innerHeight];
  const ratio = Math.min(devicePixelRatio, low || !(query.has("still") || query.has("plain")) ? 2 : 1.5, (ctx.parts.light?.fit as (() => number) | undefined)?.() ?? 9);
  renderer.setPixelRatio(ratio);
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 78 : 62;
  camera.updateProjectionMatrix();
  for (const p of Object.values(ctx.parts)) p.resize?.(w, h, ratio);
};
addEventListener("resize", resize);
resize();

type Pose = [number, number, number, number, number];
const poses: Record<string, Pose> = {
  start: [1.9, 1.27, 1.2, 0, -0.06], mid: [2.4, 1.27, -17, 0, -0.02], end: [1.2, 1.27, -34, 0, 0.02], west: [2.2, 1.27, -12, 1.25, 0.1], west2: [2.2, 1.27, -33, 1.25, 0.1], east: [-2.2, 1.27, -18, -1.3, 0.1], east2: [-2.2, 1.27, -31, -1.3, 0.1],
  back: [0.6, 1.27, -40, Math.PI, 0.02], down: [2.2, 1.27, -14, 0.5, -0.75], up: [0, 1.27, -14, 0.5, 0.7], aerial: [16, 24, 16, 0.55, -0.62], kerb: [3.4, 1.0, -24, -0.7, -0.25],
  far: [1.2, 1.27, -100, 0, 0.03], plaza: [2, 1.27, -140, 0, 0.05], around: [16, 1.27, -196, 0.3, 0.1], front: [0.2, 1.27, -212, 0, 0.16], bridge: [0.2, 1.6, -229, 0, 0.2], gate: [0.2, 1.8, -238, 0, 0.25], water: [15, 1.4, -219, 0.55, 0.1], water2: [-14, 1.4, -219, -0.55, 0.1], turn: [0.2, 1.8, -236, Math.PI, 0], yard: [0.2, 1.8, -272, Math.PI, 0.15], over: [34, 30, -190, 0.6, -0.5],
  fgate: [1, 1.27, -286, 0, 0.1], fcarousel: [-9, 1.27, -298, -0.55, 0.12], fspin: [-6, 1.27, -330, -0.6, 0.12], fcups: [44, 1.27, -335, -2.1, 0.02], fback: [6, 1.27, -334, 3.1, 0.12],
  tgate: [28, 1.27, -172, -1.57, 0.12], torbit: [44, 1.27, -160, -0.955, 0.25], tstreet: [84, 1.27, -166, -1.57, 0.08], tnorth: [100, 1.27, -166, 0.5, 0.1], tsouth: [112, 1.27, -178, -2.6, 0.1], tobserve: [143, 1.27, -160, -1.1, 0.12], tdome: [166, 1.27, -146, 2.75, 0.16], tterrace: [178, 1.27, -190, 1.1, 0.06], trail: [140, 1.27, -236, 1.1, 0.12], tback: [138, 1.27, -166, 1.57, 0.08], tover: [30, 34, -128, -1.1, -0.42],
};
let held: Pose | null = null, seated: string | null = null;
const place = new T.Matrix4();
const sit = (id: string) => {
  const spot = ridesOf(ctx.parts).spots.find((s) => s.id === id);
  if (!spot) return false;
  place.makeRotationFromEuler(new T.Euler(spot.pitch, spot.yaw, 0, "YXZ")).setPosition(...spot.eye);
  if (spot.frame) {
    spot.frame.updateWorldMatrix(true, false);
    place.premultiply(spot.frame.matrixWorld);
  }
  place.decompose(camera.position, camera.quaternion, new T.Vector3());
  return true;
};
const failed = new Set<string>(), own = { at: new T.Vector3(), turn: new T.Quaternion(), set: false };
const frame = (dt: number) => {
  ctx.time += dt;
  if (own.set) {
    camera.position.copy(own.at);
    camera.quaternion.copy(own.turn);
    camera.updateMatrixWorld();
  }
  for (const [n, p] of Object.entries(ctx.parts)) {
    try {
      p.update?.(dt, ctx);
    } catch (e) {
      if (!failed.has(n)) console.error(`part ${n} stopped`, e);
      failed.add(n);
    }
  }
  if (seated && sit(seated)) {
    camera.updateMatrix();
  } else if (held) {
    camera.position.set(held[0], held[1], held[2]);
    camera.rotation.set(held[4], held[3], 0, "YXZ");
  } else if (ctx.parts.scooter?.eye) {
    ctx.parts.scooter.eye.updateWorldMatrix(true, false);
    ctx.parts.scooter.eye.matrixWorld.decompose(camera.position, camera.quaternion, new T.Vector3());
  } else if (!ctx.parts.drive) {
    camera.position.set(...(poses.start.slice(0, 3) as [number, number, number]));
  }
  camera.updateMatrixWorld();
  own.at.copy(camera.position);
  own.turn.copy(camera.quaternion);
  own.set = true;
  if (!seated && !held) (ctx.parts.drive?.see as ((dt: number) => void) | undefined)?.(dt);
  for (const p of Object.values(ctx.parts)) p.late?.(dt);
  zone();
  if (ctx.parts.light?.render) ctx.parts.light.render(dt);
  else renderer.render(scene, camera);
  trail.keep();
  (ctx.parts.guest?.shown as (() => void) | undefined)?.();
};
if (!query.has("still")) {
  const since = performance.now();
  await renderer.compileAsync(scene, camera);
  if (query.has("timer")) performance.measure("link", { start: since });
  let cut = performance.now();
  for (const t of cache.values()) {
    if (!t.image) continue;
    pictures.send(t);
    if (performance.now() - cut > 12) { await new Promise((done) => setTimeout(done, 0)); cut = performance.now(); }
  }
  frame(0);
  if (query.has("timer")) performance.measure("first", { start: since });
  const quality = ctx.parts.light?.quality as { get(): number; set(n: number): void } | undefined;
  if (quality && !low && !onward) {
    const gl = renderer.getContext();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    const began = performance.now();
    for (let i = 0; i < 4; i++) {
      frame(0);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    }
    const cost = (performance.now() - began) / 4;
    if (cost > 30) quality.set(quality.get() + 1);
  }
  await new Promise(requestAnimationFrame);
  await new Promise(requestAnimationFrame);
}
let last = performance.now(), woke = 0;
let live = !query.has("still"), whole = false, sharp = false;
const least = query.has("free") ? 0 : 12.4;     // ?free draws as fast as it can, for tools/live.mjs
const loop = (now: number) => {
  requestAnimationFrame(loop);
  if (now - woke < least) return;
  woke = now;
  const light = ctx.parts.light as unknown as { waiting?: boolean; finish(): void; split?(): void } | undefined;
  if (live && light?.waiting) { light.finish(); return; }
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  span += (dt * 1000 - span) * 0.1;
  odd = !odd;
  if ((odd || !waiting.length) && pictures.swap(now)) skip = Math.max(skip, 1);
  if (live) { light?.split?.(); frame(dt); }
  cost += (Math.min(40, performance.now() - now) - cost) * 0.15;
  if (whole && !sharp && !pictures.left) { sharp = true; document.documentElement.dataset.sharp = "true"; dispatchEvent(new Event("load-progress")); }
};
requestAnimationFrame(loop);

const measure = async (group: T.Object3D) => {
  const all: T.Mesh[] = [];
  group.traverse((o) => { if ((o as T.Mesh).isMesh) all.push(o as T.Mesh); });
  for (const m of all) { if (!m.geometry.boundingSphere && m.geometry.attributes.position) m.geometry.computeBoundingSphere(); await ctx.rest(); }
};
const patient = async (fire: NonNullable<ReturnType<typeof stoke>>) => {
  const at = new T.Vector3(), turn = new T.Quaternion();
  let still = 0, spent = 0, over = false;
  fire.over.then(() => { over = true; });
  while (!over && spent < 90) {
    const rests = ctx.ride.mode === "title" || ctx.ride.mode === "panel" || (camera.position.distanceTo(at) < 0.03 && camera.quaternion.angleTo(turn) < 0.01);
    at.copy(camera.position);
    turn.copy(camera.quaternion);
    still = rests ? still + 0.1 : 0;
    const pace = still > 0.6 || document.hidden ? 2 : at.z < -118 || Math.abs(at.x) > 20 ? 1 : 0;
    fire.pace(pace);
    if (pace === 2) spent += 0.1;
    await new Promise((done) => setTimeout(done, 100));
  }
  fire.pace(2);
};
const settle = async () => {
  const light = ctx.parts.light as Part & { aim: () => void; greet: (o: T.Object3D) => Promise<void>; again: () => void; rouse: (o: T.Object3D) => Promise<void> };
  const done = new Set(cache.values());
  const made: Part[] = [];
  slicing = true;
  later(low);
  await tick();
  await light.rouse(scene);
  if (onward?.cold) await patient(onward);
  for (const n of LATE) {
    if (!loaders[n]) continue;
    const part = await erect(n);
    if (!part) continue;
    await ctx.rest();
    claims[n]?.();
    made.push(part);
    trail.watch(part.group);
    await ctx.rest();
    for (const t of cache.values()) if (!done.has(t) && t.image) {
      done.add(t);
      if (await pictures.ease(t, tick) > 4e5) { skip = Math.max(skip, 1); await tick(); } else await ctx.rest();
    }
    await measure(part.group);
    const was = renderer.getRenderTarget();
    light.aim();
    const ready = renderer.compileAsync(part.group, camera, scene);
    renderer.setRenderTarget(was);
    await ready;
    await ctx.rest();
    await light.greet(part.group);
    scene.add(part.group);
    await ctx.rest();
  }
  for (const part of made) { await part.after?.(); await measure(part.group); trail.watch(part.group); await ctx.rest(); }
  (ctx.parts.drive as Part & { recount?: () => void })?.recount?.();
  await ctx.rest();
  slicing = false;
  document.documentElement.dataset.whole = "true";
  whole = true;
  light.again();
};
onward?.go();
if (staged) settle();
else document.documentElement.dataset.whole = "true";

(window as unknown as { game: unknown }).game = {
  ctx, T, poses, trail,
  pose(p: string | Pose | null) {
    held = typeof p === "string" ? poses[p] : p;
    if (held) Object.assign(ctx.ride, { x: held[0], z: held[2], heading: held[3] });
  },
  spot(id: string | null) { seated = id; },
  spots: () => ridesOf(ctx.parts).spots.map((s) => s.id),
  step(seconds: number, dt = 1 / 60) {
    live = false;
    for (let t = 0; t < seconds; t += dt) frame(dt);
    return { ...renderer.info.render, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries };
  },
  play: () => (live = true),
};
pictures.begin();
dispatchEvent(new Event("game-ready"));
document.documentElement.dataset.ready = "true";
try { sessionStorage.removeItem("mended"); } catch {}
