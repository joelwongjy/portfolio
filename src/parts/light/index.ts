import * as T from "three";

import { shots } from "../../core/shots";
import { cave } from "../../core/cave";
import { hour, setHour, type Hour } from "../../core/hour";
import { motion } from "../../core/motion";
import type { Build, Ctx } from "../../core/types";
import { DENSITY, lean } from "../../warm";
import { LOOK } from "../../core/look";
import { LOW } from "../../core/low";
import { loadBlock } from "./low";
import { keen } from "./keen";
import { thinner } from "./thin";
import { LOOP, spotAt } from "../track/loop";
import { duct, mouth, patchChunks, turning } from "./chunks";
import { buildHorizon, plantTrees } from "./horizon";
import { farMaterial, Kit } from "./kit";
import { buildCubes, buildPost } from "./post";
import { glowMap } from "./lamps";
import { buildShadows, EAST, fineFit, halves, INN, nextFit, nextStep, PARK, parkFit, parkStep, stillFit, wideFit } from "./shadows";
import { buildSky } from "./sky";
import { buildTrees } from "./trees";
import { SUN_COLOUR, SUN_POWER } from "./tune";

const LADDER: [number, boolean, boolean, number][] = [[1, true, false, 4], [1, true, false, 2], [1, false, false, 2], [0.85, false, false, 2], [0.7, false, true, 2], [0.6, false, true, 2]];
const OUTPUT = 5.7e6;

export const build: Build = async (ctx: Ctx) => {
  const { renderer, scene, camera, low, calm } = ctx;
  const query = new URLSearchParams(location.search);
  const glow = glowMap();
  const baked = !LOW && !LOOK && !low && !query.has("formula");     // light traced ahead of time (tools/low), ?formula for the old way
  if (LOW || baked) await loadBlock(ctx);
  patchChunks({ still: stillFit.space, moving: fineFit.space, wide: wideFit.space, park: parkFit.space, step: parkStep, next: nextFit.space, nextStep }, low, glow.shared, baked);
  renderer.shadowMap.type = T.BasicShadowMap;
  renderer.toneMapping = T.NoToneMapping;
  renderer.info.autoReset = false;
  scene.fog = new T.FogExp2("#a9c3dc", 0.001);

  const group = new T.Group();
  group.name = "light";
  const sky = await buildSky(ctx);
  group.add(sky);
  const shadows = buildShadows(ctx, group);
  const pack = ctx.tex("light/pack.webp");
  const far = farMaterial(pack, ctx.tex("grove/Grass001_color.webp"));
  const land = new Kit();
  buildHorizon(land);
  const horizon = new T.Mesh(land.geometry(), far);
  horizon.name = "horizon";
  horizon.castShadow = horizon.receiveShadow = true;
  group.add(horizon);
  group.add(buildTrees(ctx, plantTrees()));
  if (query.has("card")) group.add((await import("./card")).buildCard());

  const pmrem = new T.PMREMGenerator(renderer);
  const cube = new T.WebGLCubeRenderTarget(low ? 128 : 256, { type: T.HalfFloatType });
  const probe = new T.CubeCamera(0.05, 900, cube);
  const SPOTS = [new T.Vector3(0.3, 2.6, -20), new T.Vector3(0.2, 2.6, -207), new T.Vector3(120, 4, -166)];
  const envs: (T.WebGLCubeRenderTarget | null)[] = [null, null, null, null];
  const cubes = buildCubes(renderer), tidy = new T.WebGLCubeRenderTarget(cube.width, { type: T.HalfFloatType, depthBuffer: false });
  let spare: T.WebGLCubeRenderTarget | null = null;
  let shown = -1;
  let blank: T.WebGLRenderTarget;
  const SETS: [string[], number[]][] = [[PARK, [1, 2]], [EAST, [2]], [INN, [1]]];
  const from = (i: number, work: () => void) => {
    const roam = shadows.movers(), both = halves(ctx, Object.keys(ctx.parts)), all = [...roam, ...both], was = all.map((o) => o.visible), before = scene.environment;
    for (const m of roam) m.visible = false;
    for (const o of both) o.visible = o.name === "far";
    for (const [names, near] of SETS) for (const o of halves(ctx, names)) o.visible = (o.name === "near") === near.includes(i);
    sky.material.uniforms.disc.value = 0;
    const shine = motion.mirror.on.x;
    motion.mirror.on.x = 0;
    scene.environment = (envs[i] ?? blank).texture;
    work();
    scene.environment = before;
    motion.mirror.on.x = shine;
    sky.material.uniforms.disc.value = 1;
    all.forEach((o, k) => { o.visible = was[k]; });
  };
  const keep = function* (i: number, now: boolean) {
    cubes.clean(cube, tidy);
    const next = pmrem.fromCubemap(tidy.texture, spare);
    let good: boolean | undefined = now ? cubes.sound(next) : undefined;
    if (!now) cubes.heard(next).then((v) => { good = v; }, () => { good = false; });
    while (good === undefined) yield;
    if (good) { spare = envs[i]; envs[i] = next; } else spare = next;
    envs[3] ??= pmrem.fromCubemap(tidy.texture);
    shown = -1;
  };
  const capture = function* (spots = SPOTS.length, now = false) {
    for (let i = 0; i < spots; i++) {
      for (let side = 0; side < 6; side++) {
        from(i, () => {
          probe.position.copy(SPOTS[i]);
          probe.updateMatrixWorld(true);
          if (probe.coordinateSystem !== renderer.coordinateSystem) { probe.coordinateSystem = renderer.coordinateSystem; probe.updateCoordinateSystem(); }
          const was = renderer.getRenderTarget(), maps = renderer.shadowMap.autoUpdate;
          renderer.shadowMap.autoUpdate = false;
          renderer.setRenderTarget(cube, side);
          renderer.render(scene, probe.children[side] as T.PerspectiveCamera);
          renderer.setRenderTarget(was);
          renderer.shadowMap.autoUpdate = maps;
        });
        yield;
      }
      yield* keep(i, now);
      yield;
    }
  };
  let job: Generator<void> | null = null;
  const reflect = () => {
    const east = T.MathUtils.smoothstep(camera.position.x, 40, 70), k = Math.round((east || T.MathUtils.smoothstep(-camera.position.z, 72, 128)) * 60) / 60, key = east ? k + 2 : k;
    const any = envs[0] ?? envs[1] ?? envs[2], a = (east ? envs[1] : envs[0]) ?? any, b = (east ? envs[2] : envs[1]) ?? any;
    if (key === shown || !a || !b || !envs[3]) return;
    shown = key;
    if (k > 0 && k < 1) cubes.mix(a.texture, b.texture, envs[3], k);
    scene.environment = (k === 0 ? a : k === 1 ? b : envs[3]).texture;
  };

  const HALLS = [[10.6, 79.3]].map(([from, to]) => ({ from, to, marks: Array.from({ length: Math.ceil(to - from) + 24 }, (_, i) => { const s = from - 12 + i; return { s, p: spotAt(s), turn: LOOP.yaw(s) }; }) }));
  const shade = () => {
    const { x, z } = camera.position;
    duct.w = 0;
    let best = 14;
    for (const { from, to, marks } of HALLS) for (const { s, p, turn } of marks) {
      const d = Math.hypot(p[0] - x, p[2] - z);
      if (d >= best) continue;
      best = d;
      Object.assign(duct, { x: p[0], y: p[1], z: p[2], w: 1 });
      Object.assign(mouth, { x: Math.sin(turn), y: Math.cos(turn), z: s - from, w: to - s });
    }
  };
  const LOW_SUN = new T.Color(1.35, 0.62, 0.24), MOON = new T.Color(0.62, 0.76, 1);
  const paint = () => {
    const { x, z } = hour.state;
    for (const l of shadows.lights) {
      if (z > 0) { l.color.copy(MOON); l.intensity = 0.055 * z; } else { l.color.copy(LOW_SUN).lerp(SUN_COLOUR, x); l.intensity = SUN_POWER * x ** 1.4; }
    }
  };
  const asked = ["day", "dusk", "night"].indexOf(query.get("hour") ?? "");
  if (asked > 0) { hour.goal = asked as Hour; if (!baked) glow.light(low); setHour(asked); paint(); }
  let easy = 0, midway = false;
  const turn = (dt: number) => {
    if (hour.at === hour.goal) return;
    const left = hour.goal - hour.at, by = Math.min(Math.abs(left), dt * hour.pace) * Math.sign(left);
    setHour(Math.abs(left) - Math.abs(by) < 1e-4 ? hour.goal : hour.at + by);
    paint();
    const half = Math.abs(hour.goal - hour.at) < 0.45;
    if (hour.at === hour.goal || (half && !midway)) { job = capture(); easy = 1; }
    midway = half && hour.at !== hour.goal;
  };
  const post = buildPost(ctx, shadows.lights), thin = thinner(renderer);
  let sorting: Generator<void, void> | null = null;
  const still = query.has("still");
  let late = 0, level = 0, dirty = true, fresh = 0, lastTouch = 0, slow = 0, span = 0, frames = 0, lastFrame = 0, quick = 0, drops = 0, topDrops = 0, settledAt = 0, bumps = 0, trial = 0, tries = 0, holdOn = 0, moved = 0, patience = 15000, gpu = 0, drawn = { calls: 0, triangles: 0 }, shrunk = false;
  const fell = LADDER.map(() => 0);
  let split = false, pair = query.get("pair") !== "0";     // a picture over two refreshes (post.begin), ?pair=0 draws a whole one at every refresh
  const settled = () => Boolean(document.documentElement.dataset.whole);
  const area = () => innerWidth * innerHeight, fit = () => (post.blend && !still ? Math.sqrt(OUTPUT / area()) : 9);
  const share = () => { const r = renderer.getPixelRatio(), k = DENSITY[level] * (still ? 1 : Math.min(1, Math.sqrt(1.95e6 / area()))); return post.blend ? Math.min(1, ((settled() || still ? 1 : 0.88) * k) / r) : LADDER[level][0]; };
  const apply = () => {
    post.set(share(), LADDER[level][1] || post.blend, low || renderer.getPixelRatio() >= 1.5 ? 2 : LADDER[level][3]);
    if (LADDER[level][2] && !shrunk) { shrunk = true; shadows.shrink(); }
  };
  const go = (n: number) => { level = n; const want = Math.min(devicePixelRatio, 2, fit()); if (post.blend && !still && Math.abs(want - renderer.getPixelRatio()) > 0.01) dispatchEvent(new Event("resize")); else apply(); };
  if (post.blend) level = 1;
  apply();
  addEventListener("load-progress", () => { dirty = true; lastTouch = performance.now(); });

  const gl = renderer.getContext() as WebGL2RenderingContext;
  const timer = query.has("timer") ? gl.getExtension("EXT_disjoint_timer_query_webgl2") : null;
  if (post.blend && !query.has("nokeen")) { document.documentElement.dataset.lean = lean(); keen(gl, lean()); }
  const pending: WebGLQuery[] = [];
  const watch = (now: number) => {
    const gap = now - lastFrame;
    lastFrame = now;
    const busy = Boolean(job || sorting || dirty || ctx.parts.people?.refining);
    if (still || document.hidden || gap > 3000 || ctx.time < 8 || !document.documentElement.dataset.whole || busy) {
      slow = span = frames = bumps = 0;
      if (document.documentElement.dataset.whole && !busy && !settledAt) settledAt = now;
      return;
    }
    if (!settledAt) settledAt = now;
    if (now - settledAt < 2000) { slow = span = frames = bumps = 0; return; }
    if (gap > 60 && bumps < 2) { bumps++; return; }
    span += Math.min(gap, 300);
    frames++;
    late = gap > 25 && gap < 60 ? late + 1 : Math.max(0, late - 1);     // a run of late pictures is felt at once: no waiting for the second to be over
    if (span < 1000 && !(late >= 7 && frames >= 7)) return;
    late = 0;
    const avg = span / frames;
    span = frames = bumps = 0;
    const tooSlow = avg > (low ? 30 : post.blend ? 17.5 : 20.0);
    const fastEnough = avg < (post.blend ? 17.0 : 17.8);
    slow = tooSlow ? slow + 1 : 0;
    quick = fastEnough ? quick + 1 : Math.max(0, quick - (tooSlow ? 3 : 1));
    if (post.blend && now - moved > 60000) { moved = now; fell.forEach((v, i) => { fell[i] = Math.max(0, v - 1); }); topDrops = Math.min(topDrops, 1); }
    if (trial && ++tries >= 4) {
      const idle = level > 0 && avg > trial * 0.93;     // blurring the picture did not make it faster: something else is slow, so it gets its sharpness back
      trial = 0;
      if (idle) { patience = Math.min(patience * 2, 240000); holdOn = now + patience; slow = quick = 0; moved = now; fell[level - 1]--; go(level - 1); return; }
    }
    if (slow >= (avg > 23 ? 1 : 2) && level < LADDER.length - 1 && now > holdOn && (!trial || (avg > 20 && avg < trial * 0.97))) {
      if (level === 0) topDrops++;
      drops++;
      fell[level]++;
      if (post.blend) { trial = avg; tries = 0; }
      slow = 0;
      settledAt = now - 1200;
      quick = 0;
      moved = now;
      go(level + 1);
    } else if (quick >= (post.blend ? 3 + 3 * Math.min(fell[level - 1] ?? 0, 4) : 6) && level > 0 && (post.blend || drops < 3) && (level > 1 || topDrops < 2)) {
      quick = 0;
      trial = 0;
      moved = now;
      go(level - 1);
    }
  };

  const warm = () => {
    const kept: [T.Object3D, boolean, boolean][] = [], target = renderer.getRenderTarget(), place = camera.position.clone(), turn = camera.quaternion.clone();
    reflect();
    scene.traverse((o) => { kept.push([o, o.visible, o.frustumCulled]); });
    for (const [o] of kept) { o.visible = true; o.frustumCulled = false; }
    renderer.setRenderTarget(post.hdr);
    post.hdr.viewport.set(0, 0, 8, 8);
    renderer.setRenderTarget(post.hdr);
    renderer.render(scene, camera);
    post.hdr.viewport.set(0, 0, post.hdr.width, post.hdr.height);
    for (const [o, visible, culled] of kept) { o.visible = visible; o.frustumCulled = culled; }
    camera.position.set(0.2, 1.6, -229);
    camera.rotation.set(0.2, 0, 0, "YXZ");
    camera.updateMatrixWorld();
    (ctx.parts.moat?.mirror as (() => void) | undefined)?.();
    camera.position.copy(place);
    camera.quaternion.copy(turn);
    camera.updateMatrixWorld();
    renderer.setRenderTarget(target);
  };

  return {
    group,
    after() {
      blank = pmrem.fromCubemap(tidy.texture);
      if (still) return;
      scene.environment = blank.texture;
      renderer.setRenderTarget(post.hdr);
    },
    sun: shadows.lights[0],
    lights: shadows.lights,
    postOnly: (dt: number) => post.render(dt, false),
    refresh: () => { dirty = true; },
    gauge: post.gauge,
    fit,
    clock: hour,
    hour: (to: Hour) => { if (!baked) glow.light(low); hour.goal = to; },
    aim: () => renderer.setRenderTarget(post.hdr),
    async greet(o: T.Object3D) {
      const all: T.Object3D[] = [], meshes: T.Object3D[] = [], seen = new Set<string>();
      o.traverse((q) => { all.push(q); if ((q as T.Mesh).geometry) meshes.push(q); });
      const keyOf = (m: T.Mesh) => `${[m.material].flat().map((k) => k.uuid).join()} ${m.type} ${(m as unknown as T.InstancedMesh).instanceColor ? 1 : 0} ${Object.keys(m.geometry.attributes).sort().join()}`;
      const batches: T.Object3D[][] = [];
      let cur: T.Object3D[] = [], freshKeys = 0, heavy = 0;
      for (const q of meshes) {
        const m = q as T.Mesh, k = m.material ? keyOf(m) : "", isNew = Boolean(k && !seen.has(k));
        const size = Object.values(m.geometry.attributes).reduce((n, a) => n + ((a as T.BufferAttribute).array?.byteLength ?? 0), m.geometry.index?.array.byteLength ?? 0);
        if (cur.length >= 10 || (cur.length > 0 && ((isNew && freshKeys >= 2) || heavy + size > 4e6))) { batches.push(cur); cur = []; freshKeys = heavy = 0; }
        heavy += size;
        if (isNew) { seen.add(k); freshKeys++; }
        cur.push(q);
      }
      if (cur.length) batches.push(cur);
      for (const list of batches) {
        const batch = new Set(list), kept = all.map((q) => [q, q.visible, q.frustumCulled, q.layers.mask] as const), target = renderer.getRenderTarget(), hush = scene.children.filter((c) => c.visible && !(c as T.Light).isLight && c !== group);
        for (const q of all) { q.visible = true; q.frustumCulled = false; if ((q as T.Mesh).geometry && !batch.has(q)) q.layers.mask = 0; }
        for (const c of hush) c.visible = false;
        scene.add(o);
        renderer.setRenderTarget(post.hdr);
        post.hdr.viewport.set(0, 0, 8, 8);
        renderer.setRenderTarget(post.hdr);
        const auto = shadows.lights.map((l) => l.shadow.autoUpdate);
        shadows.lights.forEach((l) => { l.shadow.autoUpdate = false; });
        renderer.render(scene, camera);
        shadows.lights.forEach((l, i) => { l.shadow.autoUpdate = auto[i]; });
        post.hdr.viewport.set(0, 0, post.hdr.width, post.hdr.height);
        for (const [q, visible, culled, mask] of kept) { q.visible = visible; q.frustumCulled = culled; q.layers.mask = mask; }
        for (const c of hush) c.visible = true;
        renderer.setRenderTarget(target);
        scene.remove(o);
        await ctx.rest();
      }
    },
    async rouse(all: T.Object3D) {
      const met = new Set<string>(), one: T.Mesh[] = [];
      all.traverse((o) => {
        const m = o as T.Mesh;
        if (!m.geometry || !m.material) return;
        const key = `${[m.material].flat().map((k) => k.uuid).join()} ${m.type} ${(m as unknown as T.InstancedMesh).instanceColor ? 1 : 0} ${Object.keys(m.geometry.attributes).sort().join()}`;
        if (!met.has(key)) { met.add(key); one.push(m); }
      });
      const holder = new T.Group();
      holder.matrixAutoUpdate = false;
      for (const m of one) {
        const target = renderer.getRenderTarget(), hush = scene.children.filter((c) => c.visible && !(c as T.Light).isLight && c !== group), visible = m.visible, culled = m.frustumCulled, below = m.children, maps = renderer.shadowMap.autoUpdate, own = group.children.filter((c) => c.visible && (c as T.Mesh).geometry);
        for (const c of [...hush, ...own]) c.visible = false;
        m.visible = true; m.frustumCulled = false; m.children = []; holder.children = [m];
        scene.children.push(holder);
        renderer.shadowMap.autoUpdate = false;
        post.hdr.viewport.set(0, 0, 8, 8);
        renderer.setRenderTarget(post.hdr);
        try { renderer.render(scene, camera); } finally {
          scene.children.pop();
          renderer.shadowMap.autoUpdate = maps;
          post.hdr.viewport.set(0, 0, post.hdr.width, post.hdr.height);
          m.visible = visible; m.frustumCulled = culled; m.children = below; holder.children = [];
          for (const c of [...hush, ...own]) c.visible = true;
          renderer.setRenderTarget(target);
        }
        await ctx.rest();
      }
    },
    again() { dirty = true; queueMicrotask(() => apply()); sorting = thin.sort(scene); },
    resize: (w, h, ratio) => { post.resize(w, h, ratio); apply(); },
    render(dt) {
      const now = performance.now();
      watch(now);
      renderer.info.reset();
      const first = fresh === 0;
      if (first) sorting = thin.sort(scene);
      if (sorting && (still || ctx.time > 1.5)) for (const until = now + (settled() ? 3.5 : 1.5); still || performance.now() < until;) if (sorting.next().done) { sorting = null; break; }
      turn(dt);
      const deep = cave.deep && !first;
      renderer.shadowMap.autoUpdate = !deep;
      if (!deep) if (dirty && (first || still || (settled() && now - lastTouch > 350 && now - fresh > 350))) {
        dirty = false;
        fresh = now;
        shadows.follow(camera.position);
        shadows.refresh();
        job = capture(first && post.blend ? 1 : SPOTS.length, first || still);
        if (first || still) for (const _ of job);
        if (first) job = capture(SPOTS.length, still);
        if (still) { for (const _ of job!); job = null; }
        if (first && !still && !post.blend) warm();
      } else {
        if (shadows.follow(camera.position)) shadows.refresh(false);
        else if (job && (!easy || easy++ % 3 === 0) && job.next().done) { job = null; easy = 0; }
      }
      reflect();
      turning.x = post.blend ? ((turning.x / 5.588238 + 1) % 64) * 5.588238 : 0;
      shade();
      sky.position.set(0, 0, 0);
      const q = timer && pending.length < 4 ? gl.createQuery() : null;
      if (timer && q) gl.beginQuery(timer.TIME_ELAPSED_EXT, q);
      cave.settle();
      for (const take of shots.splice(0)) take();
      if (!(split && pair && post.blend && !still && !first)) post.drop();
      drawn = split && pair && post.blend && !still && !first ? post.begin(dt) : post.render(dt);
      split = false;
      if (timer && q) { gl.endQuery(timer.TIME_ELAPSED_EXT); pending.push(q); }
      if (timer && pending[0] && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) { const ms = gl.getQueryParameter(pending[0], gl.QUERY_RESULT) / 1e6; gpu = gpu ? gpu * 0.9 + ms * 0.1 : ms; gl.deleteQuery(pending.shift()!); }
    },
    // the second half of a picture begun at the last refresh (see post.begin)
    get waiting() { return post.waiting; },
    split() { split = true; },     // only the running game asks for halves: a single step always draws a whole picture
    finish() { watch(performance.now()); renderer.info.autoReset = false; post.finish(); },
    pair: { get: () => pair, set: (on: boolean) => { pair = on; } },
    quality: { get: () => level, set: (n: number) => { slow = -1; trial = 0; go(Math.max(0, Math.min(LADDER.length - 1, Math.round(n)))); }, levels: LADDER.length },
    thin: thin.state,
    stats: () => ({ level, scale: share(), ao: LADDER[level][1] || post.blend, gpu, ...drawn, calm }),
  };
};
