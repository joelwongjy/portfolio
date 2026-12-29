import * as T from "three";

import type { Control, Floor, Spot } from "../../core/rides";
import type { Build, Ctx, Part, Solid } from "../../core/types";
import { makeArm } from "../scooter/arms";
import { baked, pane } from "./mats";
import rig from "./rig.json";
import { keySheet, lcdSheet, type Now, rearView, touchSheet } from "./screens";

type Mono = Now & { cars: T.Object3D[]; leaves: T.Object3D[][]; mark: number; show: (car: number, on: boolean) => void; setMode: (m: "auto" | "driver") => void; setLever: (v: number) => void; setDoors: (open: boolean) => boolean; setHorn: (on: boolean) => void; setLight: (on: boolean) => void; emergency: () => void };
type Beam = { length: number; at: (d: number) => [number, number, number]; yaw: (d: number) => number };

const FLOOR = 0.16, PLINTH = 0.318, EYE: [number, number, number] = [-0.025, 1.47, -1.96];
const v3 = (a: number[]) => new T.Vector3(a[0], a[1], a[2]);

const standIn = (): Mono => {
  const cars = [new T.Object3D(), new T.Object3D()];
  cars[0].position.set(170.92, 6.15, -236.3); cars[0].rotation.y = -1.4392;
  cars[1].position.set(161.06, 6.15, -235.33); cars[1].rotation.y = -1.5004;
  const leaves = cars.map((c) => [0, 1].map(() => { const o = new T.Object3D(); c.add(o); return o; }));
  const m: Mono = { s: 0, speed: 0, limit: 6, doors: 1, mode: "auto", lever: 0, power: 0, braking: 0, horn: false, light: true, stopped: true, atMark: true, hold: 20, cars, leaves, mark: 0, show: () => {}, setMode: (x) => { m.mode = x; }, setLever: (x) => { m.lever = x; }, setDoors: (o) => { m.doors = o ? 1 : 0; return o; }, setHorn: (o) => { m.horn = o; }, setLight: (o) => { m.light = o; }, emergency: () => { m.speed = 0; } };
  return m;
};

const plain = (mesh: T.Mesh) => {
  const g = new T.BufferGeometry(), n = new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (const k of ["position", "normal", "uv"]) {
    const a = mesh.geometry.getAttribute(k), out = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let c = 0; c < a.itemSize; c++) out[i * a.itemSize + c] = a.getComponent(i, c);
    g.setAttribute(k, new T.BufferAttribute(out, a.itemSize));
  }
  g.getAttribute("position").applyMatrix4(mesh.matrixWorld);
  (g.getAttribute("normal") as T.BufferAttribute).applyNormalMatrix(n);
  g.setIndex(new T.BufferAttribute(new Uint32Array(mesh.geometry.index!.array), 1));
  return g;
};
const shapesOf = async (ctx: Ctx, url: string) => {
  const glb = await ctx.gltf(url), shapes: Record<string, T.BufferGeometry> = {};
  glb.scene.updateMatrixWorld(true);
  glb.scene.traverse((o) => { if ((o as T.Mesh).isMesh) shapes[o.name] = plain(o as T.Mesh); });
  return shapes;
};
const join = (a: T.BufferGeometry, b: T.BufferGeometry, weigh: (y: number, part: number) => number) => {
  const g = new T.BufferGeometry(), na = a.getAttribute("position").count, nb = b.getAttribute("position").count, n = na + nb;
  for (const k of ["position", "normal", "uv"]) { const p = a.getAttribute(k) as T.BufferAttribute, q = b.getAttribute(k) as T.BufferAttribute, out = new Float32Array(n * p.itemSize); out.set(p.array); out.set(q.array, na * p.itemSize); g.setAttribute(k, new T.BufferAttribute(out, p.itemSize)); }
  const idx = new Uint32Array(a.index!.count + b.index!.count);
  idx.set(a.index!.array);
  for (let i = 0; i < b.index!.count; i++) idx[a.index!.count + i] = b.index!.array[i] + na;
  g.setIndex(new T.BufferAttribute(idx, 1));
  const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), pos = g.getAttribute("position");
  for (let i = 0; i < n; i++) { const w = weigh(pos.getY(i), i < na ? 0 : 1); si[i * 4 + 1] = 1; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w; }
  g.setAttribute("skinIndex", new T.BufferAttribute(si, 4)); g.setAttribute("skinWeight", new T.BufferAttribute(sw, 4));
  return g;
};

type Shell = { room: T.Group; leaf: T.Group[] };
const shellOf = (shapes: Record<string, T.BufferGeometry>, wall: T.Material, glazing: T.Material, blue: T.Material, sign: T.Material): Shell => {
  const room = new T.Group(), leaf = [new T.Group(), new T.Group()];
  const put = (name: string, to: T.Object3D, m: T.Material) => { const o = new T.Mesh(shapes[name], m); o.name = name; to.add(o); return o; };
  put("shell", room, wall).receiveShadow = true;
  const clear = [put("glass", room, glazing)];
  leaf.forEach((g, i) => { put(`leaf${i}`, g, wall).receiveShadow = true; clear.push(put(`pane${i}`, g, glazing)); });
  for (const g of clear) g.renderOrder = 6;
  put("strips", room, blue); put("badge", room, sign);
  return { room, leaf };
};
const strips = () => { const m = new T.MeshBasicMaterial({ color: new T.Color(0.55, 1.5, 4.2), side: T.DoubleSide }); return m; };
const seg = (a: [number, number], b: [number, number]): Solid => ({ a, b });
const ring = (x0: number, z0: number, x1: number, z1: number): Solid[] => [seg([x0, z0], [x1, z0]), seg([x1, z0], [x1, z1]), seg([x1, z1], [x0, z1]), seg([x0, z1], [x0, z0])];

const badge = () => {
  const c = document.createElement("canvas"); c.width = 512; c.height = 230;
  const g = c.getContext("2d")!;
  g.fillStyle = "#07123c"; g.fillRect(0, 0, 512, 230);
  g.strokeStyle = "#6fb6ff"; g.fillStyle = "#8cc8ff"; g.lineWidth = 4;
  g.beginPath(); g.moveTo(150, 118); g.bezierCurveTo(190, 62, 262, 52, 372, 60); g.lineTo(372, 104); g.lineTo(196, 116); g.closePath(); g.stroke();
  g.beginPath(); g.moveTo(186, 98); g.bezierCurveTo(212, 74, 244, 70, 262, 70); g.lineTo(256, 94); g.closePath(); g.fill();
  for (const x of [280, 314, 348]) g.fillRect(x, 70, 24, 22);
  g.fillRect(120, 126, 272, 6);
  g.font = '800 44px "Libre Franklin", "Helvetica Neue", Arial, sans-serif'; g.textAlign = "center"; g.fillText("PARK MONORAIL", 256, 184, 330);
  const map = new T.CanvasTexture(c); map.colorSpace = T.SRGBColorSpace; map.flipY = false; map.anisotropy = 8;
  return map;
};

export const build: Build = async (ctx: Ctx) => {
  const group = new T.Group(), [shapes, plainer] = await Promise.all([shapesOf(ctx, "cabin/nose.glb"), shapesOf(ctx, "cabin/guest.glb")]);
  await ctx.rest();
  group.name = "cabin";
  const cock = new T.Group(), glazing = pane(), blue = strips(), sign = new T.MeshBasicMaterial({ map: badge(), color: new T.Color(1.5, 1.5, 1.5) });
  await ctx.rest();
  const front = shellOf(shapes, baked(ctx, "nose", 2.3, { grain: [0.04, 1.3], blue: 8, tint: "#dddde4" }), glazing, blue, sign), guest = shellOf(plainer, baked(ctx, "guest", 1.7, { grain: [0.04, 1.3], blue: 11, tint: "#b2b3bb" }), glazing, blue, sign);
  await ctx.rest();
  const nose = front.room, desk = baked(ctx, "cock", 3, { metal: true, grain: [0.034, 0.3] });
  await ctx.rest();
  nose.name = "cabin-nose"; guest.room.name = "cabin-guest";
  nose.add(cock);
  await ctx.rest();
  const put = (name: string, to: T.Object3D, m: T.Material, cast = false) => { const o = new T.Mesh(shapes[name], m); o.name = name; o.castShadow = cast; o.receiveShadow = true; to.add(o); return o; };
  put("still", cock, desk, true);

  await ctx.rest();
  const ball = v3(rig.ball), foot = new T.Bone(), stem = new T.Bone();
  await ctx.rest();
  cock.add(foot, stem); await ctx.rest(); stem.position.copy(ball); await ctx.rest(); stem.scale.setScalar(1.16);
  await ctx.rest();
  const stick = new T.SkinnedMesh(join(shapes.gaiter, shapes.stick, (y, part) => (part ? 1 : T.MathUtils.smoothstep(y, ball.y - 0.09, ball.y - 0.005))), desk);
  await ctx.rest();
  stick.name = "stick"; stick.castShadow = stick.receiveShadow = true; stick.frustumCulled = false;
  cock.add(stick);
  await ctx.rest();
  stick.bind(new T.Skeleton([foot, stem], [new T.Matrix4(), new T.Matrix4().makeTranslation(-ball.x, -ball.y, -ball.z)]), new T.Matrix4());
  await ctx.rest();
  const stop = put("stop", cock, desk);

  await ctx.rest();
  const keys = keySheet(rig.keys), caps = new T.MeshStandardMaterial({ map: keys.map, emissiveMap: keys.map, emissive: "#ffffff", emissiveIntensity: 0.55, roughness: 0.26 });
  await ctx.rest();
  put("caps", cock, caps);
  await ctx.rest();
  const button = Object.fromEntries(["open", "close", "horn", "light"].map((id) => [id, put(`key_${id}`, cock, caps)]));
  await ctx.rest();
  const touch = touchSheet(), lcd = lcdSheet(), rear = rearView(ctx);
  await ctx.rest();
  const screen = (map: T.Texture, k: number) => new T.MeshStandardMaterial({ color: "#050608", emissiveMap: map, emissive: "#ffffff", emissiveIntensity: k, roughness: 0.12 });
  put("touch", cock, screen(touch.map, 1.15)); await ctx.rest(); put("lcd", cock, screen(lcd.map, 0.75));
  await ctx.rest();
  const viewMat = screen(rear.target.texture, 1);
  await ctx.rest();
  const view = put("view", cock, viewMat);
  await ctx.rest();
  { const uv = view.geometry.getAttribute("uv"); for (let i = 0; i < uv.count; i++) uv.setXY(i, 1 - uv.getX(i), 1 - uv.getY(i)); }
  await ctx.rest();
  cock.traverse((o) => { o.userData.moves = true; });

  await ctx.rest();
  const hands = new T.Group();
  await ctx.rest();
  hands.name = "cabin-hands"; hands.visible = false;
  hands.position.set(EYE[0], EYE[1] - 1.27, EYE[2] + 0.02);
  await ctx.rest();
  nose.add(hands);

  await ctx.rest();
  let mono = standIn(), beam: Beam | null = null, inside = false, within = false, near = false, near1 = false, seated = false, tick = 0, shot = 0, lamp = 2, pressed = 0, voice: { gain: GainNode; at: AudioContext } | null = null;
  await ctx.rest();
  const at = { lever: 0, stop: 0, open: 0, close: 0, horn: 0, light: 0, reach: 0 }, want = { stop: 0, open: 0, close: 0, horn: 0, light: 0 };
  const goal = new T.Vector3(), here = new T.Vector3(), m4 = new T.Matrix4(), q = new T.Quaternion(), back = new T.Matrix4();

  await ctx.rest();
  const sound = (on: boolean) => {
    if (on && !voice) {
      try {
        const a = new AudioContext(), gain = a.createGain(), soft = a.createBiquadFilter();
        soft.type = "lowpass"; soft.frequency.value = 1500; gain.gain.value = 0; soft.connect(gain).connect(a.destination);
        for (const f of [311, 370, 466]) { const o = a.createOscillator(); o.type = "sawtooth"; o.frequency.value = f; o.connect(soft); o.start(); }
        voice = { gain, at: a };
      } catch { return; }
    }
    voice?.gain.gain.setTargetAtTime(on ? 0.07 : 0, voice.at.currentTime, on ? 0.03 : 0.09);
  };
  const push = (id: keyof typeof want, on: boolean) => { want[id] = on ? 1 : 0; if (on) { pressed = 0.45; goal.copy(id === "stop" ? v3(rig.stop) : v3(rig.keys.find((k) => k.id === id)!.at)); } };
  const control = (id: string, kind: Control["kind"], object: T.Object3D, act: (v: number) => void, min = 0, max = 1, restAt: number | undefined = 0, start = restAt ?? 0): Control => {
    const c: Control = { id, kind, object, min, max, rest: restAt, value: start, live: true, set(v) { c.value = T.MathUtils.clamp(v, min, max); act(c.value); } };
    return c;
  };
  const handle = new T.Object3D(); await ctx.rest(); handle.position.set(0, 0.09, 0); await ctx.rest(); stem.add(handle);
  await ctx.rest();
  let braked = false;
  const lever = control("lever", "lever", stick, (v) => { if (mono.mode !== "driver" && Math.abs(v) > 0.02) mono.setMode("driver"); mono.setLever(braked ? -1 : v); }, -1, 1);
  await ctx.rest();
  lever.grip = handle;
  const controls: Control[] = [
    lever,
    control("stop", "button", stop, (v) => { push("stop", v > 0.5); if (v > 0.5) { mono.emergency(); touch.note("Stop button pressed"); } }),
    control("brake", "button", stick, (v) => { braked = v > 0.5; if (braked && mono.mode !== "driver") mono.setMode("driver"); mono.setLever(braked ? -1 : lever.value); }),
    control("horn", "button", button.horn, (v) => { push("horn", v > 0.5); mono.setHorn(v > 0.5); sound(v > 0.5); }),
    control("open", "button", button.open, (v) => { push("open", v > 0.5); if (v > 0.5) touch.note(mono.setDoors(true) ? "Doors opening" : "Doors stay shut off the mark"); }),
    control("close", "button", button.close, (v) => { push("close", v > 0.5); if (v > 0.5) { mono.setDoors(false); touch.note("Doors closing"); } }),
    control("light", "switch", button.light, (v) => { want.light = 1; pressed = 0.45; goal.copy(v3(rig.keys.find((k) => k.id === "light")!.at)); mono.setLight(v > 0.5); touch.note(v > 0.5 ? "Head lights on" : "Head lights off"); setTimeout(() => { want.light = 0; }, 180); }, 0, 1, undefined, 1),
  ];
  await ctx.rest();
  const free = () => mono.doors > 0.5 || inside || within;
  const spots: Spot[] = [
    { id: "monorail.driver", kind: "seat", frame: mono.cars[0], eye: EYE, yaw: -0.06, pitch: -0.13, chase: { up: 1.5, far: 11, low: -0.1, clear: () => { const n = beam?.length ?? 1, d = ((((mono.s - (mono.mark ?? 0)) % n) + n) % n); return d > 24 && d < n - 34; } }, swing: [2.2, 1.1], from: [-0.52, FLOOR, -1.7], reach: 1.3, axis: "lever", keys: { h: "horn", o: "open", c: "close", l: "light", x: "stop", " ": "brake" }, controls, hands, free, enter: () => { seated = true; mono.setMode("driver"); touch.note("Driver at the desk"); }, leave: () => { seated = false; mono.setHorn(false); sound(false); lever.value = 0; mono.setLever(0); mono.setMode("auto"); } },
    { id: "monorail.nose", kind: "seat", frame: mono.cars[0], eye: [-0.62, 1.29, -3.55], yaw: -0.35, pitch: -0.08, swing: [2.4, 1], from: [-0.48, FLOOR, -3.0], reach: 1.1, controls: [], free },
{ id: "monorail.rear", kind: "seat", frame: mono.cars[0], eye: [0.3, 1.29, 2.5], yaw: -1.35, pitch: -0.05, swing: [2.4, 1], from: [0.72, FLOOR, 2.5], reach: 1.1, controls: [], free },
    { id: "monorail.seat", kind: "seat", frame: mono.cars[1], eye: [-0.3, 1.29, 0.5], yaw: 1.2, pitch: -0.06, swing: [2.6, 1], from: [-0.72, FLOOR, 0.5], reach: 1.1, controls: [], free },
  ];
  const onPlinth = (x: number, z: number) => x > -0.32 && z > -2.98 && z < -1.78;
  const noseOpen = [seg([-1.0, -1.88], [-0.62, -1.88]), seg([-0.62, -1.88], [-0.64, -3.3]), seg([-0.64, -3.3], [-0.36, -4.1]), seg([-0.36, -4.1], [0.1, -4.4]), seg([-0.24, -3.05], [0.25, -4.3]), seg([-0.24, -3.05], [-0.24, -2.85]), ...ring(-0.24, -2.42, 0.95, -1.72), ...ring(-0.42, 1.4, 0.42, 4.2)];
  const floors: Floor[] = [{
    id: "monorail.nose", frame: mono.cars[0], eye: 1.42, indoor: true, open: () => mono.doors > 0.5,
    edge: [[-0.35, -4.35], [0.0, -4.45], [0.4, -4.3], [1.0, -1.7], [1.0, 4.9], [-1.0, 4.9], [-1.0, 3.8], [-1.45, 3.8], [-1.45, 3.14], [-1.0, 3.14], [-1.0, 0.98], [-1.45, 0.98], [-1.45, 0.32], [-1.0, 0.32], [-1.0, -1.9], [-0.62, -2.0], [-0.62, -3.4]],
    y: (x, z) => (onPlinth(x, z) ? PLINTH : FLOOR),
    get walls() { return mono.doors > 0.5 ? noseOpen : [...noseOpen, seg([-1, 3.9], [-1, 3.04]), seg([-1, 1.08], [-1, 0.22])]; },
  }, {
    id: "monorail.guest", frame: mono.cars[1], eye: 1.42, indoor: true, open: () => mono.doors > 0.5, y: FLOOR,
    edge: [[-1.0, -3.1], [1.0, -3.1], [1.0, 3.1], [-1.0, 3.1], [-1.0, 1.74], [-1.45, 1.74], [-1.45, 1.08], [-1.0, 1.08], [-1.0, -1.08], [-1.45, -1.08], [-1.45, -1.74], [-1.0, -1.74]],
    get walls() { return mono.doors > 0.5 ? ring(-0.42, -2.0, 0.42, 2.0) : [...ring(-0.42, -2.0, 0.42, 2.0), seg([-1, 1.84], [-1, 0.98]), seg([-1, -0.98], [-1, -1.84])]; },
  }];

  await ctx.rest();
  const after = () => {
    const found = ctx.parts.track?.monorail as Mono | undefined;
    if (found) { mono = found; beam = (ctx.parts.track as Part & { beam: Beam }).beam; }
    else group.add(...mono.cars);
    [front, guest].forEach(({ room, leaf }, c) => { mono.cars[c].add(room); leaf.forEach((g, i) => mono.leaves[c][i].add(g)); });
    for (const s of spots) s.frame = mono.cars[s.id === "monorail.seat" ? 1 : 0];
    floors.forEach((f, c) => { f.frame = mono.cars[c]; });
  };

  const palm: [null, T.Object3D] = [null, new T.Object3D()];
  stem.add(palm[1]);
  palm[1].position.set(0, 0.09, 0);
  palm[1].rotation.y = 0.35;
  spots[0].palms = palm;

  const redraw = () => {
    const mark = mono.mark ?? 0, len = beam?.length ?? 1, left = beam ? ((mark - mono.s) % len + len) % len : 0, path: [number, number][] = [];
    if (beam) {
      const yaw = beam.yaw(mono.s), [x0, , z0] = beam.at(mono.s), fx = Math.sin(yaw), fz = Math.cos(yaw);
      const [x1, , z1] = beam.at(mono.s + 4), l = Math.hypot(x1 - x0, z1 - z0) || 1, ax = (x1 - x0) / l || fx, az = (z1 - z0) / l || fz;
      for (let d = 0; d <= 230; d += 6) { const [x, , z] = beam.at(mono.s + d), dx = x - x0, dz = z - z0; path.push([354 + (dx * ax + dz * az) * 2.9, 470 + (-dx * az + dz * ax) * 2.9]); }
    } else path.push([354, 470], [1000, 470]);
    lamp = mono.doors > 0 ? 0 : mono.limit < 9 ? 1 : 2;
    const t = new Date(), clock = `${((t.getHours() + 11) % 12) + 1}:${String(t.getMinutes()).padStart(2, "0")}`;
    touch.draw(mono, lamp, clock, path, mono.atMark || left > len - 3 ? 0 : left); lcd.draw(mono, clock);
    keys.draw((k) => (k.id === "open" ? mono.doors > 0 : k.id === "close" ? mono.doors === 0 : k.id === "light" ? mono.light : k.id === "horn" ? !mono.horn : k.lit > 0));
  };
  redraw();

  await ctx.rest();
  return {
    group, after, rides: { spots, floors },
    update(dt: number) {
      const car = mono.cars[0], look = (c: number) => { const o = mono.cars[c]; o.updateWorldMatrix(true, false); return here.copy(ctx.camera.position).applyMatrix4(m4.copy(o.matrixWorld).invert()); };
      const box = (z: number) => Math.abs(here.x) < 1.15 && here.y > 0 && here.y < 2 && Math.abs(here.z) < z;
      look(1);
      within = box(3.65);
      const by = within || (mono.stopped && here.length() < 16);
      look(0);
      inside = box(5.4);
      const close = inside || (mono.stopped && here.length() < 20 && !within), show1 = by && !inside;
      if (close !== near) { near = close; mono.show(0, near); }
      if (show1 !== near1) { near1 = show1; mono.show(1, near1); }
      nose.visible = near; guest.room.visible = near1;
      for (const g of front.leaf) g.visible = near;
      for (const g of guest.leaf) g.visible = near1;
      if (!near) return;
      const sat = inside && Math.hypot(here.x - EYE[0], here.y - EYE[1], here.z - EYE[2]) < 0.35;
      hands.visible = sat;
      const ease = (k: keyof typeof at, to: number, rate: number) => { at[k] += (to - at[k]) * (1 - Math.exp(-rate * dt)); };
      ease("lever", mono.lever, 9);
      for (const k of ["stop", "open", "close", "horn", "light"] as const) ease(k, want[k], 24);
      stem.rotation.x = -at.lever * 0.3;
      const { TS, ST } = rig.frames;
      for (const k of ["open", "close", "horn", "light"] as const) button[k].position.set(TS.n[0], TS.n[1], TS.n[2]).multiplyScalar(-at[k] * 0.0028);
      stop.position.set(ST.n[0], ST.n[1], ST.n[2]).multiplyScalar(-at.stop * 0.009);
      pressed = Math.max(0, pressed - dt);
      if (!inside) return;
      tick -= dt;
      if (tick <= 0) { tick = 0.2; redraw(); }
      shot -= dt;
      if (shot <= 0 && !ctx.low) {
        shot = 0.4;
        rear.camera.position.set(-1.42, 1.62, -3.2).applyMatrix4(car.matrixWorld);
        rear.camera.lookAt(new T.Vector3(-1.5, 0.75, 6).applyMatrix4(car.matrixWorld));
        rear.camera.updateMatrixWorld();
        rear.shoot([view, hands]);
      }
    },
  };
};
