// The visitors alone on a grey floor under one sun, for looking at them closely without waiting for the park. Driven by tools/people-studio.mjs.
import * as T from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { build } from "../src/parts/people/index";
import { play, populate } from "../src/parts/people/guests";
import type { Ctx } from "../src/core/types";

const query = new URLSearchParams(location.search), who = JSON.parse(query.get("who") ?? "[]") as { name: string; look?: object; clip?: string; role?: string }[], shade = query.has("shade");
await MeshoptDecoder.ready;
const canvas = document.querySelector("canvas")!, renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
for (const n of ["WEBGL_multi_draw", "EXT_texture_filter_anisotropic"]) renderer.getContext().getExtension(n);
renderer.shadowMap.enabled = true; renderer.toneMapping = T.NeutralToneMapping; renderer.setPixelRatio(devicePixelRatio); renderer.setSize(innerWidth, innerHeight, false);
const scene = new T.Scene(), camera = new T.PerspectiveCamera(36, innerWidth / innerHeight, 0.03, 300), away = Number(query.get("sun") ?? 0.7);
scene.background = new T.Color(shade ? "#7c8896" : "#8fa9c4"); scene.environment = new T.PMREMGenerator(renderer).fromScene(new RoomEnvironment()).texture; scene.environmentIntensity = shade ? 0.4 : 0.3;
const sun = new T.DirectionalLight("#ffe6c4", shade ? 0.0001 : 3.9); sun.position.set(Math.sin(away) * 20, 13, Math.cos(away) * 20); sun.castShadow = true; sun.shadow.mapSize.setScalar(4096); sun.shadow.normalBias = 0.01; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 6, bottom: -6, near: 1, far: 60 });
scene.add(sun, new T.HemisphereLight("#cfe0f5", "#a8937c", shade ? 1.7 : 1.7));
const floor = new T.Mesh(new T.PlaneGeometry(120, 120).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: "#8b867e", roughness: 1 })); floor.receiveShadow = true; scene.add(floor);
const ctx = { renderer, scene, camera, canvas, ui: document.body, low: query.has("low"), calm: false, time: 0, ride: { x: 0, z: 30, heading: 0, speed: 0, horn: 0, on: false, mode: "ride", visited: [] }, parts: { road: { height: () => 0, group: new T.Group() } }, bin: async (u: string) => (await fetch(u)).arrayBuffer(), rest: () => undefined } as unknown as Ctx;
const names = [...new Set([...who.map((w) => w.name), "m001", "f001", "cf001", "m012", "m015", "f019"])];
const list: { x: number; size: number; kid: boolean }[] = [];
ctx.crowd = {
  names,
  cast(cast, clips) {
    const made = populate(cast, clips, false), taken = new Set<object>(), keep = who.map((w, i) => {
      const at = cast.findIndex((c) => c.name === w.name), q = made.guests.find((g) => g.cast === at && !taken.has(g) && g.act === "walk" && !g.push && !g.agent.rig && !taken.has(g.agent.group)) ?? made.guests.find((g) => g.cast === at && !taken.has(g)) ?? made.guests.find((g) => !g.push && !g.agent.rig && !taken.has(g))!; q.cast = at;
      taken.add(q).add(q.agent.group); play(q, (w.role ?? "subject") as never, clips, () => 0.4); if (w.clip) q.stand = clips[w.clip];
      Object.assign(q.look, w.look); Object.assign(q, { idle: 0.2, mood: 1, next: 1e9, off: 0, hand: null, push: false, slump: 0.08, tilt: 0 });
      Object.assign(q.agent, { x: (i - (who.length - 1) / 2) * 2, z: 0, yaw: 0, far: 5, speed: 0 }); Object.assign(q.agent.group, { fade: 1, parked: false }); list.push({ x: q.agent.x, size: q.size, kid: q.kid });
      return q;
    });
    return { ...made, guests: keep, groups: keep.map((g) => g.agent.group), vehicles: [], bags: [], crew: [], watch: [], riders: [] };
  },
  move() {},
};
const part = await build(ctx); ctx.parts.people = part as never; scene.add(part.group);
document.documentElement.dataset.whole = "1";
await part.after!();
let want: { i: number; angle: number; far: number; y: number; eye: number; fov: number; hand?: boolean } | null = null, still = 0;
Object.assign(window, { ready: () => still > 6, list, look: (o: typeof want) => { want = o; still = 0; }, part, ctx });
// in this room nobody steps aside for the camera
const bare = () => { const h = part.herd as never as { items: { person: number }[]; rows: Float32Array; who: T.Texture }; h.items.forEach((it, i) => { if (it.person < list.length) h.rows[i * 44] = Math.floor(h.rows[i * 44]) + 0.5; }); h.who.needsUpdate = true; if (query.has("plain")) { (part.herd as never as { worn: Map<number, number> }).worn.clear(); (part.fit as never as { rack: T.Object3D }).rack.visible = false; } };
const draw = () => {
  if (want) { const g = list[want.i], s = g.size * (g.kid ? 0.8 : 1); camera.position.set(g.x + Math.sin(want.angle) * want.far, want.eye * s, Math.cos(want.angle) * want.far); camera.fov = want.fov; if (want.hand) { const j = (part.herd as never as { joints: Float32Array }).joints, b = part.cast as never as { joint: number[]; name: string }[], c = b.find((c) => c.name === who[want!.i].name)!, o = (want.i * 23 + 10) * 12, k = [30, 31, 32].map((q) => c.joint[q]), at = [0, 1, 2].map((r) => j[o + r * 4] * k[0] + j[o + r * 4 + 1] * k[1] + j[o + r * 4 + 2] * k[2] + j[o + r * 4 + 3]); camera.position.set(at[0] + Math.sin(want.angle) * want.far, at[1] + 0.12, at[2] + Math.cos(want.angle) * want.far); camera.lookAt(at[0], at[1] - 0.08, at[2]); } else camera.lookAt(g.x, want.y * s, 0); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
  const p = part as never as { refining: boolean; near: { idle(): boolean }; fit: { idle(): boolean } | null };
  ctx.time += 1e-6; part.update!(still > 2 ? 0 : 0.016, ctx); part.late?.(0); bare(); renderer.render(scene, camera);
  still = !p.refining && p.near.idle() && (!p.fit || p.fit.idle()) ? still + 1 : 0;
  requestAnimationFrame(draw);
};
draw();
