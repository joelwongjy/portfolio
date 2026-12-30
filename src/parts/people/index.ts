import * as T from "three";

import type { Build, Ctx, Solid } from "../../core/types";
import { linear, populate } from "./guests";
import type { Guest, Vehicle } from "./guests";
import { gaits } from "./gait";
import { FISTS, grasp } from "./grasp";
import { makePlant } from "./plant";
import type { Plant } from "./plant";
import { LOOK, makeHero, SIZE, WHO } from "./hero";
import cheeks from "./cheeks.json";
import { way, gaze } from "../../core/way";
import { bands, PATHS, RING } from "./band";
import { closet } from "./near";
import { dress, Herd, layers, refine, TEXELS } from "./herd";
import type { Range } from "./herd";
import { hurt } from "./hurt";
import { props } from "./props";
import type { Prop } from "./props";
import { B, BONES, moves, sewn, solver, unpack } from "./rig";
import type { Cast, Clip, Pose, Reach } from "./rig";
import { foresee } from "./stand";
import { random } from "../../core/tools";
import { ground as survey } from "./net";
import { block, DAYLIGHT } from "../light/low";
import { scatter } from "./scatter";
import { breeze, wardrobe } from "./tailor";
import { walking, wrap } from "./walk";

const AXLES = { stroller: [[0.115, -0.26], [0.09, 0.36]], chair: [[0.3, -0.14], [0.075, 0.24]], scooter: [[0.125, -0.42], [0.115, 0.56]] } as const;
const GRIP = { stroller: { y: 1.035, z: 0.42 - 0.53, x: 0.17 }, chair: { y: 0.925, z: 0.42 - 0.39, x: 0.21 } } as const;
const SEAT = {
  chair: { hip: [0.605, -0.075], back: -0.13, foot: [0.095, 0.107, 0.4] },
  scooter: { hip: [0.72, -0.235], back: -0.06, foot: [0.1, 0.243, 0.2] },
  stroller: { hip: [0.545, 0.06], back: -0.38, foot: [0.07, 0.25, 0.38] },
} as const;
const shin = (c: Cast) => Math.round(c.joint[B.footL * 3] * 200) + Math.min(0.9, Math.max(0, c.joint[B.footL * 3 + 2] + 0.25));
const ease = (t: number) => t * t * (3 - 2 * t);
const PEOPLE = 200, tones = cheeks as unknown as Record<string, [number, number, number]>;
const PLAIN = ["f003", "f013", "f019", "f022", "f202", "m002", "m004", "m017", "m019", "m026", "cm012"];
const REST = [0.085, 0.03];
// shoes that show the foot are worn without socks
const SOCKLESS = ["f001", "f002", "f003", "f006", "f008", "f019", "f022"];
const STRAW = [0, 0.75, -0.5, 0.3, 0, -0.85, 0.95], FRAMES = ["#0d0d0e", "#3a2010", "#0d0d0e", "#1b2430", "#6b4a26", "#8d8a83", "#4a1f1c"], LENSES = ["#a79a8a", "#b08a62", "#8f9a92", "#9aa3ad", "#a48672"], TRIM = ["#232427", "#e4e2dc", "#8a4a44", "#3a4252"];
const MEALS = 40, SPOTS = PEOPLE + 100;

export type Rider = { frame: T.Matrix4; hip: [number, number, number]; feet: [[number, number, number], [number, number, number]] | null; yaw: number; back: number; look: number; fade: number; walk?: number; nod?: number; hands?: [[number, number, number], [number, number, number]] };
export type Berth = { at: [number, number, number]; floor: number; fore: number; face: number; back: number; turn: number; hands?: [[number, number, number], [number, number, number]] };

export const build: Build = async (ctx: Ctx) => {
  const { low } = ctx;
  const [raw, lift, scans, suit, , more, locks] = await Promise.all([ctx.bin("people/people.bin"), ctx.bin("people/straps.bin"), ctx.bin("people/goods.bin"), low || ctx.crowd ? null : ctx.bin(`people/cloth/${WHO}.bin`), foresee(), low || ctx.crowd ? null : ctx.bin("people/motion.bin"), ctx.crowd && !ctx.crowd.names.includes("f022") ? null : ctx.bin("people/curls.bin")]), kit = unpack(raw, low ? 2 : 3);
  if (more) kit.clips.push(...moves(more));
  const { crowd } = ctx, cast = crowd ? kit.cast.filter((c) => crowd.names.includes(c.name)) : kit.cast;
  const [w, h] = low ? [640, 384] : ctx.thrift ? [960, 576] : [1280, 768];
  const [atlas, mask] = await Promise.all(ctx.sheets ? [
    ctx.sheets(cast.map((c) => `people/${c.name}.webp`), { srgb: true }).then((t) => Object.assign(t, { anisotropy: 4 })),
    ctx.sheets(cast.map((c) => `people/${c.name}.m.webp`), {}),
  ] : [
    layers(ctx.renderer, cast.map((c) => ctx.bin(`people/${c.name}.webp`)), w, h, true),
    layers(ctx.renderer, cast.map((c) => ctx.bin(`people/${c.name}.m.webp`)), low || ctx.thrift ? 320 : 640, low || ctx.thrift ? 192 : 384, false),
  ]);
  const clips = Object.fromEntries(kit.clips.map((c) => [c.name, c])) as Record<string, Clip>;
  const herd = new Herd(PEOPLE * 6 + 84, PEOPLE + 194, atlas, mask, !low, true);
  const [goods, plain] = [props(true, scans), props(false, scans)];
  const names = Object.keys(goods) as Prop[];
  const meshes = cast.flatMap((c) => [...c.lods, c.straps, c.sling].map(kit.mesh));
  kit.cast.forEach((c, n) => {
    const i = cast.indexOf(c), rings = PATHS.flat().reduce((a, v) => a + v, 0) * RING;
    if (i >= 0) PATHS.forEach((runs, k) => { meshes[i * 5 + 3 + k] = bands(lift, n * rings + (k ? PATHS[0][0] * 2 * RING : 0), runs, k === 1); });
  });
  const curly = cast.findIndex((c) => c.name === "f022");
  // tufts in layers in place of flat cards, and the same round head from further off
  if (locks && curly >= 0) { let at = 12; new Uint32Array(locks, 0, 3).forEach((size, l) => { const { verts, words, index } = sewn(locks.slice(at, at + size)); meshes[curly * 5 + l] = { verts, words, index }; at += size; }); }
  // further off the lips are too coarse to cover the inside of the mouth, which came through as a black blotch: there it is left out
  cast.forEach((_, i) => [1, 2].forEach((l) => { const m = meshes[i * 5 + l], b = new Uint8Array(m.words.buffer), uv = new Uint16Array(m.words.buffer), inner = (v: number) => b[v * 28 + 11] === 1 && uv[v * 14 + 6] < 0.689 * 65535 && uv[v * 14 + 6] > 0.6 * 65535 && uv[v * 14 + 7] > 0.41 * 65535 && uv[v * 14 + 7] < 0.665 * 65535, kept: number[] = []; for (let t = 0; t < m.index.length; t += 3) if (!(inner(m.index[t]) && inner(m.index[t + 1]) && inner(m.index[t + 2]))) kept.push(m.index[t], m.index[t + 1], m.index[t + 2]); m.index = Uint32Array.from(kept); }));
  // a bag hangs where its own strap comes lowest
  const lows = cast.map((_, i) => { const { verts, words } = meshes[i * 5 + 4], y = new Int16Array(words.buffer); let l = 9; for (let v = 0; v < verts; v++) l = Math.min(l, (y[v * 14 + 1] / 32767) * 2.2); return l; });
  const own = Math.max(0, cast.findIndex((c) => c.name === WHO)), flesh = grasp(suit ? sewn(suit) : meshes[own * 5], cast[own]);
  await ctx.rest();
  const shapes = [...meshes, ...names.map((n) => goods[n]), ...names.map((n) => plain[n])], ranges = herd.shape([...shapes, flesh.body, flesh.head, flesh.chest, ...flesh.hands.flat()]), limbs = ranges.splice(shapes.length);
  const bodies = cast.map((_, i) => ranges.slice(i * 5, i * 5 + 3));
  const straps = cast.map((_, i) => ranges[i * 5 + 3]);
  const slings = cast.map((_, i) => ranges[i * 5 + 4]);
  const prop = Object.fromEntries(names.map((n, i) => [n, [ranges[cast.length * 5 + i], ranges[cast.length * 5 + names.length + i], ranges[cast.length * 5 + names.length + i]]])) as Record<Prop, Range[]>;

  const wind = low ? null : breeze(herd, cast), fit = wind && wardrobe(herd, cast, new Set([...PLAIN, WHO]), wind);
  const near = closet(ctx, herd, cast.map((c) => c.name), own);
  const spots = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { ...block }, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
      vertexShader: `varying vec2 v; varying float k; ${low ? "" : DAYLIGHT} void main() { v = uv * 2. - 1.; k = length(instanceMatrix[1].xyz);${low ? "" : " daylight(instanceMatrix[3].xyz + vec3(0., .5, 0.), vec3(0., 1., 0.)); k *= 1. - .45 * smoothstep(.2, .8, daySun);"} vec4 p = modelMatrix * instanceMatrix * vec4(position, 1.); ${low ? "" : "float s = length(dayLean.xz); if (s > .02) { vec2 way = -dayLean.xz / s; p.xz += way * min(s * 1.5, .8) * (1. - smoothstep(.2, .7, daySun)) * (.16 + 1.5 * max(dot(p.xz - instanceMatrix[3].xz, way), 0.)); }     // in shade a body keeps the light of the open side off the ground behind it\n"} gl_Position = projectionMatrix * viewMatrix * p; }`,
      fragmentShader: "varying vec2 v; varying float k; void main() { float r = dot(v, v); if (r > 1.) discard; gl_FragColor = vec4(.03, .025, .03, min(.86, k * .5 * pow(1. - r, 1.6))); }",
    }),
    SPOTS
  );
  spots.frustumCulled = false;
  spots.renderOrder = 1;
  const group = new T.Group();
  group.add(herd, spots);
  if (fit) group.add(fit.rack);


  const settle = () => {
  const ground = crowd ? ({ height: ctx.parts.road.height, clear: () => 9, depth: () => 9 } as unknown as ReturnType<typeof survey>) : survey(ctx);
  const rand = random(7141);
  const { guests, groups, vehicles, bags, crew, watch, riders: seated = [] } = crowd ? crowd.cast(cast, clips) : populate(cast, clips, low);
  let leapt = false;
  const crowdMe = { x: 0, z: 0, h: 0, spin: 0, horn: 0, v: 0, fx: 0, fz: -1, foot: false };
  const sim = crowd ? ({ update: (dt: number) => { Object.assign(crowdMe, { x: ctx.ride.x, z: ctx.ride.z, horn: ctx.ride.horn, v: ctx.ride.speed }); crowd.move(dt); }, me: crowdMe, agents: [], extras: [], rapid: () => false, scare: () => {}, shoo: () => {} } as unknown as ReturnType<typeof walking>) : walking(ctx, ground, groups, rand, () => (leapt = true));
  const spread0 = crowd ? ({ fresh() {}, tend() {}, spots: [], rejoin() {}, set() {} } as unknown as ReturnType<typeof scatter>) : scatter(ctx, ground, guests, groups, bags, () => sim, clips, rand);
  spread0.fresh();
  const gait = crowd ? null : gaits({ clips, cast, guests, groups, vehicles, low, sim: () => sim, hurt: (i) => Boolean(injured?.of(i)), child: (a) => minors.has(a) });
  const rig = solver(kit.parents, clips.idleF1);
  const stance = makePlant();
  rig.prime(cast[0]);

  const held = guests.filter((g) => g.gear);
  const item = (person: number, lods: Range[], texels: number[][]) => {
    const at = herd.items.length * TEXELS * 4;
    texels.forEach((t, i) => t.forEach((v, k) => (herd.rows[at + i * 4 + k] = v)));
    herd.items.push({ person, row: 0, lods });
  };
  const thing = (person: number, row: number, range: Range[], a: string, b: string, fit: number[], heft = 0, far = true, tone = 0) => item(person, far ? range : range.slice(0, 2), [[row, 0, heft, 0], [...linear(a), tone], [...linear(b), 0], [...linear(b), 0], [], fit]);
  const enrol = (g: Guest, i: number) => {
    const c = cast[g.cast];
    const k = g.look;
    const small = c.child ? 0.87 : 1;
    const line = c.eye[1] + 0.052 * small;
    const mid = c.eye[2] - 0.094 * small;
    item(i, bodies[g.cast], [
      [i, g.cast, k.heft, c.skin[0]],
      [...linear(k.top), k.topKind + k.topMix],
      [...linear(k.low), k.lowMix],
      [...linear(k.shoe), k.shoeMix + (SOCKLESS.includes(c.name) ? 2 : 0)],
      [...linear(k.hair), k.hairMix],
      [...k.skin, c.skin[1] / c.skin[0]],
      [c.name === "f012" ? 1 : k.hem, k.sleeve, (i * 0.618) % 1, c.skin[2] / c.skin[0]],
      [Math.max(0.008, c.lums[0]), Math.max(0.008, c.lums[1]), c.name === "f022" ? -c.hair : c.hair, c.joint[B.chest * 3 + 1] + 0.02],
      [Math.max(0.006, c.lums[2]), line - 0.012, mid, k.hat ? small : 0],
      [c.eye[1], c.eye[2], (i * 0.381) % 1, g.smile * 1.1 - 0.15],
      [...tones[c.name], shin(c)],
    ]);
    if (k.hat) thing(i, i, prop[k.hat], k.hatColour, (k.hat === "cap" || k.hat === "visor") && (i * 0.446) % 1 < 0.35 ? TRIM[i % TRIM.length] : k.hatColour, [0, line, mid, small], 0, true, STRAW[Math.floor(((i * 0.382) % 1) * STRAW.length)]);
    if (!k.shades && !c.child && !c.scarf && c.name !== "f015" && (i * 0.754) % 1 < 0.16) thing(i, i, prop.specs, FRAMES[i % FRAMES.length], "#111", [0, c.eye[1], c.eye[2] - 0.002, small], 0, false);
    if (k.shades) {
      const flesh = tones[c.name].map((v, n) => v * k.skin[n]), tint = linear(LENSES[(i * 7) % LENSES.length]);
      item(i, prop[(["shades", "narrow", "rounds", "narrow", "shades"] as const)[(i * 3) % 5]].slice(0, 2), [[i, 0, 0, 0], [...linear(FRAMES[(i * 5) % FRAMES.length]), 0], [...flesh, 0], [...tint, 1], [], [0, c.eye[1], c.eye[2] - 0.002, small]]);
    }
    if (k.pack) {
      thing(i, i, [straps[g.cast], straps[g.cast]], k.pack, k.pack, [0, 0, 0, 1], k.heft, false);
      thing(i, i, prop.pack, k.pack, k.pack, [0, c.joint[B.armL * 3 + 1] + 0.02, c.back + 0.012 - Math.max(0, k.heft) * 0.45, c.child ? 0.72 : 1]);
    }
    if (k.sling) {
      thing(i, i, [slings[g.cast], slings[g.cast]], k.sling, k.sling, [0, 0, 0, 1], k.heft, false);
      thing(i, i, prop.pouch, k.sling, k.sling, [-0.19 - Math.max(0, k.heft) * 0.6, lows[g.cast] - 0.055, c.joint[B.pelvis * 3 + 2] + 0.05, 1]);
    }
  };
  guests.forEach(enrol);
  vehicles.forEach((v, i) => {
    v.row = guests.length + i;
    thing(v.row, v.row, prop[v.kind], v.colour, v.second, [0, 0, 0, 1]);
  });
  held.forEach((g, i) => {
    const row = guests.length + vehicles.length + i;
    const tint = { phone: "#2a2c30", cup: "#8f4038", cone: "#ddd", popcorn: "#96403a", tote: "#a89a82" }[g.gear!];
    const over = g.gear === "cone" ? ["#e8d9b4", "#d98f95", "#5a3524", "#a9c9a0", "#e9e2d2"][i % 5] : tint, under = g.gear === "cone" ? ["#5a3524", "#e8d9b4", "#d98f95", "#e8d9b4"][i % 4] : tint;
    thing(row, row, prop[g.gear === "tote" ? (["tote", "crochet", "rattan"] as const)[i % 3] : g.gear!], under, over, [0, 0, 0, 1], 0, g.gear === "tote");
  });
  bags.forEach((b, i) => thing(guests.length + vehicles.length + held.length + i, guests.length + vehicles.length + held.length + i, prop.pack, b.colour, b.colour, [0, 0, 0, 1]));
  const trays = guests.length + vehicles.length + held.length + bags.length;
  for (let i = 0; i < MEALS; i++) thing(trays + i, trays + i, prop.meal, ["#7d3b36", "#3f5f6e", "#8a7a58"][i % 3], "#4f6b3a", [0, 0, 0, 1]);
  const mine = trays + MEALS, body = own, self = cast[body], low0 = () => {
    const probe = { cast: self, x: 0, y: 0, z: 0, yaw: 0, size: 1, a: clips.idleM1, pa: 0, b: null, pb: 0, mix: 0, arms: clips.drinkM, pArms: 0, armsMix: 1, armsSide: -1, look: 0, nod: 0, lean: 0, bob: 0, seat: null, kerb: 0, knees: 0, slump: 0, tilt: 0, up: 0, perch: null, reach: [] } as unknown as Pose, bin = new Float32Array(BONES * 12);
    let [best, at] = [9, 0];
    for (let i = 0; i < 48; i++) { probe.pArms = i / 48; rig.solve(probe, bin, 0); const y = rig.joints[B.handR * 3 + 1]; if (y < best) [best, at] = [y, i / 48]; }
    return at;
  }, strike = (c: Clip) => {
    const at = [0, 0], far = [-9, -9], probe = { cast: self, x: 0, y: 0, z: 0, yaw: 0, size: 1, a: c, pa: 0, b: null, pb: 0, mix: 0, arms: null, pArms: 0, armsMix: 0, armsSide: 0, look: 0, nod: 0, lean: 0, bob: 0, seat: null, kerb: 0, knees: 0, slump: 0, tilt: 0, up: 0, perch: null, reach: [] } as unknown as Pose, bin = new Float32Array(BONES * 12);
    for (let i = 0; i < 64; i++) {
      probe.pa = i / 64;
      rig.solve(probe, bin, 0);
      [B.footL, B.footR].forEach((b, k) => { const v = rig.joints[b * 3 + 2] - rig.joints[B.pelvis * 3 + 2]; if (v > far[k]) [far[k], at[k]] = [v, i / 64]; });
    }
    return at.map((v) => (v + 0.04) % 1);
  }, hero = makeHero(self, clips, { walk: strike(clips.walkM2), run: strike(clips.runF), rest: low0() });
  const looks = [
    [mine, body, 0.012, self.skin[0]],
    [...linear(LOOK.top), LOOK.kind + 0.98],
    [...linear(LOOK.low), 0.98],
    [...linear(LOOK.shoe), 0.9],
    [...linear(LOOK.hair), 0.85],
    [...LOOK.skin, self.skin[1] / self.skin[0]],
    [LOOK.hem, 1, 0.37, self.skin[2] / self.skin[0]],
    [Math.max(0.008, self.lums[0]), Math.max(0.008, self.lums[1]), self.hair, self.joint[B.chest * 3 + 1] + 0.02],
    [Math.max(0.006, self.lums[2]), self.eye[1] + 0.04, self.eye[2] - 0.094, 1],
    [self.eye[1], self.eye[2], 0.4, 0.3],
    [...tones[self.name], shin(self)],
  ], none: Range[] = [];
  item(mine, [limbs[0], ...bodies[body].slice(1)], looks);
  const torso = herd.items.at(-1)!, trunks = [torso.lods, [undefined as unknown as Range, ...bodies[body].slice(1)]];
  const extra = [0, 1, 2, 3].map(() => (item(mine, none, looks), herd.items.at(-1)!));
  thing(mine, mine, prop.cap, LOOK.hat, LOOK.hat, [0, self.eye[1] + 0.052, self.eye[2] - 0.094, 1]);
  const cap = herd.items.at(-1)!, capped = [undefined as unknown as Range, ...prop.cap.slice(1)], faces = [[limbs[1]], none], busts = [[limbs[2]], none], palms = [0, 1].map((i) => FISTS.map((_, k) => [limbs[3 + i * FISTS.length + k]]));
  const HELD = ["popcorn", "cone", "cup", "phone"] as const;
  HELD.forEach((h, i) => { const tint = { phone: "#2a2c30", cup: "#8f4038", cone: "#ddd", popcorn: "#96403a" }[h]; thing(mine + 1 + i, mine + 1 + i, prop[h], tint, tint, [0, 0, 0, 1]); });
  const aboard = mine + 1 + HELD.length;
  crew.forEach((g, i) => enrol(g, aboard + i));
  const duty = aboard + crew.length;
  watch.forEach((g, i) => { enrol(g, duty + i); herd.seen[duty + i] = herd.shade[duty + i] = -1; });
  const parts: number[][] = Array.from({ length: duty + watch.length }, () => []);
  herd.items.forEach((it, i) => parts[it.person].push(i));
  const shown = new Float32Array(parts.length).fill(-1), open = new Float32Array(guests.length).fill(1), wide = new Uint8Array(guests.length).fill(1);
  const veil = (person: number, fade: number) => {
    if (shown[person] === fade) return;
    shown[person] = fade;
    for (const i of parts[person]) {
      const at = i * TEXELS * 4;
      herd.rows[at] = Math.floor(herd.rows[at]) + fade * 0.5;
    }
    herd.who.needsUpdate = true;
  };
  herd.who.needsUpdate = true;

  const reach: Reach[] = [{ side: 1, x: 0, y: 0, z: 0, w: 0 }, { side: -1, x: 0, y: 0, z: 0, w: 0 }];
  const pose = { cast: cast[0], reach, nod: 0, lean: 0, bob: 0, seat: null, kerb: 0, knees: 0.13, slump: 0, tilt: 0, up: 0, arms: null, armsMix: 0, armsSide: 0 } as unknown as Pose;
  const ys = new Float32Array(guests.length);
  const m4 = new T.Matrix4();
  const spot = new T.Matrix4();
  const cam = new T.Vector3();
  const fwd = new T.Vector3();
  let frame = 0;
  let count0 = 0;
  let first = true;
  const put = (row: number, m: ArrayLike<number>, bone = 0) => {
    const o = (row * BONES + bone) * 12;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) herd.joints[o + r * 4 + c] = m[c * 4 + r];
  };
  const palm = new T.Vector3();
  const basis = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const handed = (g: Guest, row: number) => {
    const j = rig.joints;
    const s = g.hold === "tote" ? B.handL : B.handR;
    const e = g.hold === "tote" ? B.foreL : B.foreR;
    palm.set(j[s * 3] - j[e * 3], j[s * 3 + 1] - j[e * 3 + 1], j[s * 3 + 2] - j[e * 3 + 2]).normalize();
    const [x, y, z] = basis;
    const [fx, fz] = [Math.sin(g.agent.yaw), Math.cos(g.agent.yaw)];
    const at = new T.Vector3(j[s * 3], j[s * 3 + 1], j[s * 3 + 2]).addScaledVector(palm, 0.085 * g.size);
    if (g.hold === "phone") {
      const both = g.stand.name.startsWith("photo") && g.act === "stand";
      if (both) at.lerp(new T.Vector3(j[B.handL * 3], j[B.handL * 3 + 1], j[B.handL * 3 + 2]), 0.42);
      z.set(j[B.head * 3] - at.x, j[B.head * 3 + 1] + 0.09 - at.y, j[B.head * 3 + 2] - at.z).normalize();
      const idle = !both && at.y < j[B.chest * 3 + 1] - 0.2 * g.size;
      if (idle) {
        z.set(fz * -1, 0, fx).addScaledVector(palm, fz * palm.x - fx * palm.z).normalize();
        y.copy(palm).negate();
        at.addScaledVector(palm, 0.03);
      } else {
        at.addScaledVector(z, 0.025).y += 0.035;
        y.set(0, 1, 0).addScaledVector(z, -z.y).normalize();
      }
      x.crossVectors(y, z);
      if (both) {
        const t = x.clone();
        x.copy(y).negate();
        y.copy(t);
      }
    } else {
      z.set(fx, 0, fz);
      y.set(0, 1, 0);
      x.set(fz, 0, -fx);
      if (g.hold === "tote") at.y -= 0.01;
      else at.addScaledVector(z, 0.028).y -= g.hold === "popcorn" ? 0.07 : 0.055;
    }
    m4.makeBasis(x, y, z).setPosition(at);
    put(row, m4.elements);
  };
  const tread = (n: number, y: number, size: number) => {
    const j = rig.joints;
    for (const [f, t] of [[B.footL, B.toeL], [B.footR, B.toeR]]) {
      if (n >= SPOTS) break;
      const [x, z] = [j[t * 3] - j[f * 3], j[t * 3 + 2] - j[f * 3 + 2]], lift = Math.min(j[f * 3 + 1] - 0.1 * size, j[t * 3 + 1] - 0.03 * size) - y, k = 1 - Math.min(1, Math.max(0, lift / (0.16 * size)));
      if (k <= 0.02) continue;
      spot.makeRotationY(Math.atan2(x, z)).scale(palm.set((0.19 + 0.1 * (1 - k)) * size, 1.7 * k * k, 0.4 * size)).setPosition(j[f * 3] + x * 0.45, y + 0.012, j[f * 3 + 2] + z * 0.45);
      spots.setMatrixAt(n++, spot);
    }
    return n;
  };
  const riders = new Map(vehicles.map((v) => [guests.find((g) => g.agent === v.agent && !g.push)!, v]));
  const local = (v: Vehicle, x: number, y: number, z: number) => {
    const [fx, fz] = [Math.sin(v.agent.yaw), Math.cos(v.agent.yaw)];
    const [c, s] = [Math.cos(v.pitch), Math.sin(v.pitch)];
    const f = y * s + z * c;
    return [v.x + fx * f + fz * x, v.y + y * c - z * s, v.z + fz * f - fx * x];
  };
  const perch = { hip: [0, 0, 0], back: 0, feet: [[0, 0, 0], [0, 0, 0]] };
  const hold = (r: Reach, at: number[], w = 1) => Object.assign(r, { x: at[0], y: at[1], z: at[2], w, knee: false });
  const props2 = new Map(held.map((g, i) => [g, guests.length + vehicles.length + i]));

  const minors = new Set(guests.filter((g) => g.kid).map((g) => g.agent));
  guests.forEach((g, i) => {
    const a = g.agent;
    a.soft = !g.kid && !a.rig && !a.fixed && a.group.kind !== "sit";
    a.frail = a.rig && !minors.has(a) && !vehicles.some((v) => v.agent === a && v.kind === "stroller");
    a.dull = !minors.has(a) && (i * 0.618) % 1 < 0.6;
  });
  const lost = new Map<Guest, Guest["hold"]>(), cross = new Map<Guest, number>();
  const smooth = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
  const sprawl = (g: Guest, t: number, long: number, x: number, y: number, z: number, yaw: number) => {
    const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)], s = g.size, stand = cast[g.cast].rest[1] * s - 0.1 * s;
    pose.a = clips[/F\d?$/.test(g.stride.name) ? "idleF1" : "idleM1"];
    pose.b = pose.arms = null;
    pose.mix = pose.armsMix = pose.up = pose.tilt = 0;
    if (long < 1.5) {
      const k = Math.sin(Math.PI * Math.min(1, t / long));
      pose.lean = -0.3 * k;
      pose.bob = 0.05 * Math.sin(Math.PI * Math.min(1, t / 0.3));
      for (const r of reach) hold(r, [x + fz * r.side * (0.3 + 0.32 * k) + fx * 0.22 * k, y + (1.0 + 0.32 * k) * s, z - fx * r.side * (0.3 + 0.32 * k) + fz * 0.22 * k], k);
      return;
    }
    const down = smooth(t / 0.52), rise = smooth((t - long + 1.25) / 1.15), low = down * (1 - rise), kick = Math.sin(Math.PI * Math.min(1, t / 0.75)), daze = low * (1 - smooth((t - 1.6) / 0.7));
    pose.seat = y + stand + (0.045 - stand) * low;
    pose.bob = 0.2 * Math.sin(Math.PI * Math.min(1, t / 0.44));
    pose.kerb = 0.05 + low * 0.6;
    pose.knees = 0.12;
    pose.drop = -0.42 * kick;
    pose.lean = -0.5 * kick - 0.24 * low + 0.55 * Math.sin(Math.PI * rise);
    pose.slump = 0.12 * low;
    pose.nod = 0.12 * daze + 0.22 * low * (1 - daze);
    pose.look = Math.sin(t * 6.2) * 0.34 * daze;
    for (const r of reach) {
      const flail = 1 - smooth((t - 0.34) / 0.3), prop = low * (1 - flail), wave = Math.sin(t * 15 + r.side), nurse = r.side < 0 ? smooth((t - 1.3) / 0.5) * (1 - smooth((t - long + 1.7) / 0.4)) : 0;
      const out = flail * (0.5 + 0.1 * wave) + (1 - flail) * 0.29, fore = flail * 0.12 - (1 - flail) * (0.3 - rise * 0.55), high = flail * (1.35 - 0.45 * down + 0.12 * wave) + (1 - flail) * (0.05 + rise * 0.5);
      const [u, f, h] = g.mood > 4.5 ? [0.1, 0.42, 0.47] : [0.13, 0.02, 0.93], [o1, f1, h1] = [out + (u - out) * nurse, fore + (f - fore) * nurse, high + (h - high) * nurse];
      hold(r, [x + fz * r.side * o1 * s + fx * f1 * s, y + h1 * s, z - fx * r.side * o1 * s + fz * f1 * s], Math.min(1, t * 9) * Math.max(flail, prop) * (1 - smooth((t - long + 0.35) / 0.3)));
    }
  };
  const fume = (r: Reach, s: number, x: number, y: number, z: number, yaw: number, w: number) => {
    const [fx, fz] = [Math.sin(yaw), Math.cos(yaw)], shake = Math.sin(ctx.time * 17) * 0.055;
    hold(r, [x + fx * (0.34 + shake) * s + fz * r.side * 0.2 * s, y + (1.52 + shake * 0.7) * s, z + fz * (0.34 + shake) * s - fx * r.side * 0.2 * s], w);
  };
  type Feel = "start" | "ears" | "shrug" | "fume" | "sorry" | "rub";
  type React = { kind: Feel; then: Feel | null; t: number; wait: number; on: boolean };
  const LONG: Record<Feel, number> = { start: 0.8, ears: 1.8, shrug: 1.9, fume: 2.3, sorry: 1.5, rub: 1.9 }, FACE: Record<Feel, number> = { start: 2.5, ears: -0.5, shrug: 2.2, fume: 2.45, sorry: 1.05, rub: -0.6 };
  const reacts = new Map<Guest, React>(), nerves = new Map<Guest, { n: number; at: number }>(), mine0 = { x: 0, z: 0, horn: 0 };
  const face = (i: number, v: number | null): void => { const at = parts[i][0] * TEXELS * 4 + 39; herd.rows[at] = v ?? guests[i].smile * 1.1 - 0.15; herd.who.needsUpdate = true; };
  const strollers = new Set(vehicles.filter((v) => v.kind === "stroller").map((v) => v.agent));
  const injured = crowd ? null : hurt({ ctx, herd, cast, clips, ground, guests, vehicles, child: (g) => Boolean(g.kid) || cast[g.cast].child || strollers.has(g.agent), extras: sim.extras, spots, mine, own: body, props: props2, face, scare: sim.scare });
  if (injured) group.add(injured.group);
  const temper = (g: Guest) => { const n = nerves.get(g), now = ctx.time, c = { n: n && now - n.at < 14 ? n.n + 1 : 1, at: now }; nerves.set(g, c); return c.n; };
  const react = (g: Guest, kind: Feel, then: Feel | null, wait: number) => {
    const old = reacts.get(g);
    if (g.agent.fall || cross.has(g) || (old && old.t < 0.5)) return;
    reacts.set(g, { kind, then, t: 0, wait, on: false });
  };
  const roused = (dt: number) => {
    const { me } = sim, own = hero.state, on = own.on && !own.seat && !own.spill, [vx, vz] = dt > 0 ? [(own.x - mine0.x) / dt, (own.z - mine0.z) / dt] : [0, 0], pace = Math.hypot(vx, vz), honk = me.horn >= 2.5 && mine0.horn < 2.5;
    Object.assign(mine0, { x: own.x, z: own.z, horn: me.horn });
    guests.forEach((g, i) => {
      const a = g.agent;
      if (a.group.parked || a.group.fade < 1 || a.fall) return;
      const free = a.soft && (g.act === "walk" || g.act === "stand"), small = minors.has(a);
      if (honk && a.far < 11) {
        const [dx, dz] = [a.x - me.x, a.z - me.z], along = dx * me.fx + dz * me.fz, off = dx * me.fz - dz * me.fx, inWay = along > 0 && along < 9 && Math.abs(off) < 2.3, wait = a.far * 0.03 + ((i * 0.618) % 1) * 0.16;
        g.glance = Math.max(g.glance, 1.4 + ((i * 0.381) % 1) * 1.2);
        if (inWay || a.far < 3.6) {
          const n = temper(g), pick = (i * 0.618 + n * 0.31) % 1;
          react(g, "start", small ? "ears" : n > 2 ? (pick < 0.6 ? "fume" : "shrug") : n > 1 ? (pick < 0.4 ? "shrug" : pick < 0.7 ? "ears" : "fume") : pick < 0.3 ? "sorry" : null, wait);
        }
        if (inWay && !a.fixed && !a.rig && !small) {
          const side = off >= 0 ? 1 : -1, h = Math.atan2(me.fz * side + me.fx * 0.3, -me.fx * side + me.fz * 0.3);
          a.alert = 3;
          a.flee = { x: Math.sin(h) * 2.1, z: Math.cos(h) * 2.1, t: 2.4 + 0.45 + (2.3 - Math.abs(off)) * 0.25 + wait, fromX: me.x, fromZ: me.z };
        }
      }
      if (reacts.has(g)) return;
      if (on && pace > 0.5 && pace < 6 && free && !small) {
        const [dx, dz] = [a.x - own.x, a.z - own.z], d = Math.hypot(dx, dz);
        if (d < 0.7 && (dx * vx + dz * vz) / (d * pace) > 0.25 && Math.abs(own.y - ys[i]) < 0.5) {
          const n = temper(g), pick = (i * 0.618 + n * 0.37) % 1, turnTo = n > 1 || pick < 0.55;
          react(g, "start", n > 2 ? "fume" : n > 1 ? (pick < 0.5 ? "fume" : "shrug") : pick < 0.25 ? "shrug" : pick < 0.5 ? "rub" : pick < 0.75 ? "sorry" : null, 0);
          g.glance = Math.max(g.glance, 2);
          if (turnTo) a.flee = { x: 0, z: 0, t: 2.2 + pick, fromX: own.x, fromZ: own.z };
          a.vx += (dx / d) * 0.9;
          a.vz += (dz / d) * 0.9;
          own.jostle = 1;
        }
      } else if (!me.foot && Math.abs(me.v) > 3 && a.far < 1.9 && a.speed >= 0 && free) {
        const n = temper(g), pick = (i * 0.618 + n * 0.37) % 1;
        react(g, "start", pick < 0.45 ? "fume" : pick < 0.7 ? "shrug" : null, 0);
        g.glance = Math.max(g.glance, 2);
      }
    });
  };
  const gesture = (g: Guest, i: number, q: React, dt: number, x: number, y: number, z: number, yaw: number) => {
    if (q.wait > 0) { q.wait -= dt; return; }
    if (!q.on) { q.on = true; g.wave = 0; face(i, FACE[q.kind]); }
    q.t += dt;
    const long = LONG[q.kind], k = smooth(q.t / 0.13) * (1 - smooth((q.t - long + 0.4) / 0.4)), s = g.size, high = cast[g.cast].joint[B.armL * 3 + 1] * s, [fx, fz] = [Math.sin(yaw), Math.cos(yaw)], beat = Math.sin(q.t * 13);
    const put = (r: Reach, side: number, fore: number, up: number, w = k) => { if (g.push || g.act === "drive" || (r.side < 0 && g.hold)) return; hold(r, [x + (fz * r.side * side + fx * fore) * s, y + high + up * s, z + (-fx * r.side * side + fz * fore) * s], Math.max(w, r.w * (1 - w))); };
    const [l, r] = reach;
    if (q.kind === "start") { const jump = Math.sin(Math.PI * Math.min(1, q.t / 0.3)); pose.bob += 0.035 * jump; pose.lean -= 0.13 * k; pose.nod -= 0.06 * k; for (const h of [l, r]) put(h, 0.24, 0.24, 0.02 + 0.04 * jump, k * 0.85); }
    else if (q.kind === "ears") { pose.nod += 0.14 * k; for (const h of [l, r]) put(h, 0.135, 0.05, 0.2); }
    else if (q.kind === "shrug") { const lift = Math.sin(Math.PI * Math.min(1, q.t / long)); pose.tilt += 0.07 * k; for (const h of [l, r]) put(h, 0.44, 0.24, -0.26 + 0.09 * lift); }
    else if (q.kind === "fume") { pose.lean += 0.08 * k; put(r.side < 0 && g.hold ? l : r, 0.16, 0.42 + 0.05 * beat, 0.06 + 0.04 * beat); }
    else if (q.kind === "sorry") put(g.hold ? l : r, 0.3, 0.3, 0.02 + 0.02 * Math.sin(q.t * 7));
    else { pose.nod += 0.12 * k; put(l, -0.15, 0.13, -0.07 + 0.02 * beat); }
    if (q.kind !== "sorry" || q.t < 1) pose.look = pose.look * (1 - k) + Math.max(-1.2, Math.min(1.2, wrap(Math.atan2(sim.me.x - x, sim.me.z - z) - yaw))) * k;
    if (q.t < long) return;
    if (q.then) Object.assign(q, { kind: q.then, then: null, t: 0, wait: 0.1, on: false });
    else { reacts.delete(g); face(i, null); }
  };
  const knock = (o: { x: number; z: number; fx: number; fz: number; half: number; r: number; v: number; foot: boolean; step?: boolean }) => {
    const hits: { x: number; z: number; held: string | null }[] = [];
    for (const [i, g] of guests.entries()) {
      const a = g.agent, was = injured?.of(i);
      if (minors.has(a) || (a.fall && !was) || a.group.parked || a.group.fade < 1) continue;
      if (was && (o.foot || o.step || a.hurt === undefined && was.state === "mount")) continue;
      const [dx, dz] = [a.x + Math.sin(a.yaw) * g.off - o.x, a.z + Math.cos(a.yaw) * g.off - o.z];
      if (Math.abs(dx) > 2.4 || Math.abs(dz) > 2.4) continue;
      const along = Math.max(-o.half, Math.min(o.half, dx * o.fx + dz * o.fz)), [nx, nz] = [dx - o.fx * along, dz - o.fz * along], d = Math.hypot(nx, nz) || 1e-4;
      const stands = a.soft && (g.act === "walk" || g.act === "stand");
      if (d > o.r + (stands || was ? 0.27 : o.foot ? 0 : a.rig ? 0.36 : 0.45) || nx * o.fx + nz * o.fz < -0.1) continue;
      if (!o.foot && injured && (g.act !== "sit" || was)) {
        const off = Math.max(-1, Math.min(1, (dz * o.fx - dx * o.fz) / (o.r + 0.27))), blow = { fx: o.fx, fz: o.fz, speed: o.v, off };
        if (injured.strike(g, blow, last)) {
          // whoever pushed the chair goes with it
          if (a.rig) for (const m of guests) if (m !== g && m.agent === a && !injured.of(guests.indexOf(m))) injured.strike(m, { ...blow, speed: Math.max(2.6, o.v * 0.6), off: -off || 0.4 }, last, true);
          reacts.delete(g); cross.delete(g);
          hits.push({ x: a.x, z: a.z, held: null });
          continue;
        }
        if (was) continue;
      }
      const v = Math.min(5, o.v * (o.foot ? 0.4 : 0.72)) * (stands ? 1 : 0.55), side = dz * o.fx - dx * o.fz >= 0 ? 1 : -1, away = (o.foot ? 0.9 : 3.1) * (stands ? 1 : 0.4), kind = !stands ? "jolt" : "trip";
      a.fall = { kind, spin: a.rig ? side * -2.2 : 0, t: 0, long: kind === "jolt" ? 1.7 : 0.95, vx: o.fx * v - o.fz * side * away, vz: o.fz * v + o.fx * side * away, fromX: o.x, fromZ: o.z };
      a.flee = a.aside = undefined;
      hits.push({ x: a.x, z: a.z, held: o.foot ? null : g.hold });
      if (stands) cross.set(g, 0);
    }
    return hits;
  };
  // somebody walks over something slippery: the feet go on ahead without them
  const slipped = new WeakMap<Guest, number>();
  const slip = (x: number, z: number, r: number) => {
    let n = 0;
    if (injured) for (const g of guests) {
      const a = g.agent;
      if (minors.has(a) || a.fall || a.rig || a.group.parked || a.group.fade < 1 || !a.soft || a.speed < 0.7 || Math.abs(a.x - x) > r || Math.abs(a.z - z) > r || Math.hypot(a.x - x, a.z - z) > r || (slipped.get(g) ?? -99) > ctx.time - 6) continue;
      slipped.set(g, ctx.time);
      if (Math.random() > (a.speed > 2 ? 0.75 : 0.3)) continue;
      if (injured.strike(g, { fx: Math.sin(a.yaw), fz: Math.cos(a.yaw), speed: Math.min(3.4, 1.7 + a.speed * 0.6), off: Math.random() < 0.5 ? -0.6 : 0.6 }, last)) { n++; reacts.delete(g); cross.delete(g); }
    }
    return n;
  };
  let last = 0;
  const cost = { last: 0, mean: 0, worst: 0 };
  const update = (step: number) => {
    const t0 = performance.now();
    const dt = Math.min(step, 0.1);
    const now = ctx.time;
    frame++;
    if (dt > 0) { last = dt; gait?.update(dt, ctx.time); sim.update(dt); injured?.update(dt); roused(dt); }
    if (leapt) { injured?.clear(); spread0.fresh(); }
    else if (dt > 0) spread0.tend(dt);
    if (leapt) first = true;
    leapt = false;
    cam.copy(gaze.on && !crowd ? gaze.at : ctx.camera.position);
    near.clear();
    fit?.clear();
    if (first) cam.set(ctx.ride.x, 1.27, ctx.ride.z);
    ctx.camera.getWorldDirection(fwd);
    const spread = Math.min(-0.1, 0.42 - 0.3 * ctx.camera.aspect * 0.5);
    const me = sim.me;
    let n = 0;
    for (const v of vehicles) {
      if (injured?.wreck(v)) continue;
      const a = v.agent;
      const [fx, fz] = [Math.sin(a.yaw), Math.cos(a.yaw)];
      v.x = a.x + fx * v.off;
      v.z = a.z + fz * v.off;
      const [[, rear], [, front]] = AXLES[v.kind];
      const [hr, hf] = [ground.height(v.x + fx * rear, v.z + fz * rear), ground.height(v.x + fx * front, v.z + fz * front)];
      v.pitch = Math.atan2(hr - hf, front - rear);
      v.y = hr + ((hf - hr) * -rear) / (front - rear);
      v.roll += a.speed * dt;
    }
    for (let i = 0; i < guests.length; i++) {
      const g = guests[i];
      const a = g.agent;
      const out = props2.get(g);
      if (a.group.parked || a.group.fade <= 0) {
        herd.seen[i] = herd.shade[i] = -1;
        if (out !== undefined) herd.seen[out] = herd.shade[out] = -1;
        continue;
      }
      const fade = a.group.fade;
      const [fx, fz] = [Math.sin(a.yaw), Math.cos(a.yaw)];
      const x = a.x + fx * g.off;
      const z = a.z + fz * g.off;
      const seen0 = gaze.on && !crowd ? gaze.at : ctx.camera.position, gap = Math.hypot(x - seen0.x, z - seen0.z);
      // on the ride nobody stays half there: they are in the picture, or quickly out of it
      if (crowd) { // nor does anybody hide the ride: whoever would cover more than a tenth of the picture goes first
        const flat = Math.hypot(fwd.x, fwd.z) || 1, lx = fwd.x / flat, lz = fwd.z / flat, deep = Math.max(0.3, (x - ctx.camera.position.x) * lx + (z - ctx.camera.position.z) * lz), tall = deep * Math.tan((ctx.camera.fov * Math.PI) / 360), broad = tall * ctx.camera.aspect, low1 = g.act === "sit", W = (low1 ? 0.75 : 0.25) * g.size, H = (low1 ? 0.3 : 0.86) * g.size;
        const part = (mid: number, half: number, edge: number) => Math.max(0, Math.min(edge, mid + half) - Math.max(-edge, mid - half)) / (2 * edge), cover = gap < 7 ? part((x - ctx.camera.position.x) * lz - (z - ctx.camera.position.z) * lx, W, broad) * part(ground.height(x, z) + H - ctx.camera.position.y - (fwd.y / flat) * deep, H, tall) * 0.68 : 0, room = cover > (wide[i] ? 0.092 : 0.075) ? 99 : a.fall ? 1.35 : 2.3; wide[i] = gap > room + 0.2 ? 1 : gap < room ? 0 : wide[i]; open[i] = Math.min(1, Math.max(0, open[i] + (wide[i] ? dt : -dt) * 7)); }
      let clear = crowd ? open[i] : Math.min(1, Math.max(0, (gap - 1.05) / 0.3));
      if (!crowd && gap < 6 && way.value.w > 0.01 && !a.fall && g.act !== "kerb") {     // nor does anybody stand between the camera and the player
        const px = way.value.x - seen0.x, pz = way.value.z - seen0.z, far = Math.hypot(px, pz) || 1, ax = x - seen0.x, az = z - seen0.z, along = (ax * px + az * pz) / far, aside = Math.abs(ax * pz - az * px) / far, up = (u: number) => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v); };
        if (along > 0 && far < 7) clear = Math.min(clear, 1 - 0.9 * way.value.w * up((0.75 - aside) / 0.4) * up((far - along - 0.7) / 0.5));
      }
      veil(i, fade * clear);
      const [ox, oz] = [x - cam.x, z - cam.z];
      const d = Math.hypot(ox, oz);
      const front = (ox * fwd.x + oz * fwd.z) / (d * Math.hypot(fwd.x, fwd.z) || 1);
      const visible = first || d < 6 || front > spread;
      herd.seen[i] = !visible ? -1 : d < (low ? 5 : 9) ? 0 : d < (low ? 13 : 23) ? 1 : 2;
      if (visible && fade > 0.3) near.mark(g.cast, d);
      if (visible && fade >= 1) fit?.mark(i, g.cast, d);
      herd.shade[i] = fade < 0.6 || d > 40 || (!visible && d > 12) ? -1 : d < 9 && visible ? 1 : 2;
      if (out !== undefined) {
        veil(out, fade * clear);
        herd.seen[out] = g.hold && visible && d < 26 ? (d < 9 ? 0 : 1) : -1;
        herd.shade[out] = g.hold && d < 10 && visible ? 1 : -1;
      }

      const sore = injured?.of(i) ?? null;
      if (sore && injured!.lying(sore)) { g.blend = 0; ys[i] = ground.height(x, z); g.snap = false; if (herd.shade[i] >= 0) n = injured!.shade(sore, n, SPOTS); continue; }
      const ahead = g.act === "sit" && a.group.spot?.high ? 0.7 : 0;
      const want = ground.height(x + fx * ahead, z + fz * ahead);
      ys[i] = first || g.snap || sore?.state === "steady" ? want : ys[i] + (want - ys[i]) * Math.min(1, dt * 11);
      const y = ys[i];
      const reset = first || g.snap;
      g.snap = false;
      if (herd.shade[i] >= 0) {
        const wide = g.act === "kerb" ? 1.05 : g.act === "sit" || g.act === "drive" ? 0.01 : 0.78 * g.size;
        spot.makeRotationY(a.yaw).scale(palm.set(wide, 1, wide * 0.92)).setPosition(x, want + 0.008, z);
        spots.setMatrixAt(n++, spot);
      }
      const v = g.act === "walk" ? a.speed : g.act === "stand" ? a.speed : 0;
      const tall = (cast[g.cast].rest[1] / 0.92) * g.size;
      const nat = (g.stride.stride / g.stride.time) * tall;
      const go = Math.min(1, v / (nat * 0.62));
      const paced = gait ? gait.share(v, nat) : go * go * (3 - 2 * go);
      g.blend += (paced - g.blend) * Math.min(1, dt * 9);
      g.phase += (v * dt) / (g.stride.stride * tall * Math.max(0.45, g.blend));
      g.idle += dt / g.stand.time;

      if (d < (crowd ? 11 : 6.2) && dt > 0) {
        const rel = Math.abs(wrap(Math.atan2(me.x - x, me.z - z) - a.yaw));
        g.next -= dt;
        if (a.alert > 1.6 && rel < 2.3) { g.glance = Math.max(g.glance, 0.9); if (crowd && g.waves && g.wave < 0 && a.alert > 2.9) g.wave = 2.4; }
        else if (g.next < 0 && rel < 1.7 && g.act !== "kerb") {
          g.glance = 1.1 + (i % 5) * 0.2;
          g.next = 7 + (i % 7) * 1.6;
          if (g.waves && d > 2.4) g.wave = 2.6;
        }
      }
      g.glance -= dt;
      g.wave -= dt;
      let to = 0;
      const aim = (tx: number, tz: number, m: number) => Math.max(-m, Math.min(m, wrap(Math.atan2(tx - x, tz - z) - a.yaw)));
      if (g.glance > 0) to = aim(me.x, me.z, 1.15);
      else if (gait) to = gait.gaze(g, i, x, z, a.yaw);
      else if (g.watch && Math.sin(now * 0.31 + g.mood * 3) > (g.act === "walk" ? 0.45 : -0.5)) to = aim(g.watch.x, g.watch.z, 1.05);
      else if (g.act !== "stand" || !g.hold) to = Math.sin(now * 0.23 + g.mood * 5) * 0.42 + Math.sin(now * 0.61 + g.mood) * 0.16;
      if (g.hold === "phone" && g.glance <= 0) to *= 0.15;
      if (gait) gait.swing(g, i, to, dt); else g.turn += (to - g.turn) * Math.min(1, dt * 4.2);
      if (!reset && !sore && (!visible || (d > 24 && (frame + i) % 2)) && herd.shade[i] < 0) continue;
      if (!reset && !sore && d > 24 && (frame + i) % 2) continue;

      pose.cast = cast[g.cast];
      pose.x = x;
      pose.y = y;
      pose.z = z;
      pose.yaw = a.yaw;
      pose.size = g.size;
      pose.look = g.turn;
      pose.nod = g.glance > 0 && g.nods ? Math.max(0, Math.sin((g.glance / 0.55) * Math.PI)) * 0.2 : g.hold === "phone" ? 0.18 : 0;
      pose.lean = g.push ? 0.07 : g.act === "kerb" ? 0.22 : g.act === "drive" ? 0.06 : g.look.pack ? 0.03 : 0;
      pose.slump = g.act === "drive" ? 0.12 : g.act === "walk" ? g.slump * 0.8 : g.act === "stand" ? g.slump : g.slump + 0.1;
      pose.tilt = g.act === "walk" ? Math.sin(g.phase * Math.PI * 2) * 0.035 * g.blend : g.tilt * 1.4;
      pose.up = g.glance > 0 && hero.state.y - y > 1.8 ? Math.min(0.75, (hero.state.y - y) / Math.max(3, a.far) * 0.7) : 0;
      pose.seat = null;
      pose.perch = null;
      pose.kerb = 0;
      pose.bob = 0;
      pose.arms = null;
      pose.armsMix = 0;
      pose.armsSide = 0;
      reach[0].w = reach[1].w = reach[0].turn = reach[1].turn = 0;
      reach[0].knee = reach[1].knee = false;
      if (g.act === "walk" || g.act === "stand") {
        pose.a = g.stand;
        pose.pa = g.idle;
        pose.b = g.stride;
        pose.pb = g.phase;
        pose.mix = g.blend;
        if (g.skip && g.blend > 0.5) {
          pose.b = clips.skip;
          pose.bob = Math.abs(Math.sin(g.phase * Math.PI * 2)) * 0.035;
        }
        if (g.act === "walk" && g.hold && g.holdClip) {
          pose.arms = g.holdClip;
          pose.pArms = g.idle * 0.7;
          pose.armsMix = 1;
          pose.armsSide = g.hold === "phone" ? -1 : -1;
        } else if (g.act === "walk" && g.blend < 1 && !g.push) pose.armsMix = 0;
      } else {
        pose.a = g.stand;
        pose.pa = g.idle;
        pose.b = null;
        pose.mix = 0;
        pose.seat = y + g.seat;
        if (g.act === "kerb") {
          const v1 = (i * 0.618) % 1;
          const v2 = (i * 0.381) % 1;
          pose.kerb = 0.42 + v1 * 0.27;
          pose.knees = 0.07 + v2 * 0.13;
          pose.lean = 0.3 - v1 * 0.2;
          if (g.holdClip) {
            pose.arms = g.holdClip;
            pose.pArms = g.idle * 0.7;
            pose.armsMix = 1;
            pose.armsSide = -1;
          }
          for (const r of reach) {
            if (r.side < 0 && g.holdClip) continue;
            const over = v2 < 0.5 ? 0.45 : 0.15;
            Object.assign(r, { w: 1, knee: true, turn: 1, bar: [-fz * r.side, 0, fx * r.side], hold: REST, fwd: [fx - fz * r.side * over, -0.45, fz + fx * r.side * over], aim: 0.8, cock: 0.12 });
          }
        }
        if (g.role === "table") {
          pose.lean = 0.1 + ((i * 0.618) % 1) * 0.16;
          for (const r of reach) {
            if (r.side < 0 && g.holdClip) continue;
            const wide = r.side * (0.1 + ((i * 0.381) % 1) * 0.08);
            r.x = x + fx * 0.42 + fz * wide;
            r.y = y + g.board;
            r.z = z + fz * 0.42 - fx * wide;
            r.w = 1;
          }
          if (g.holdClip) {
            pose.arms = g.holdClip;
            pose.pArms = g.idle * 0.7;
            pose.armsMix = 1;
            pose.armsSide = -1;
          }
        }
        const v = riders.get(g);
        if (v) {
          const { hip, back, foot } = SEAT[v.kind];
          perch.hip = local(v, 0, hip[0] + 0.1 * (g.size - 1), hip[1]);
          perch.back = back + v.pitch + Math.sin(now * 0.4 + g.mood) * 0.012;
          perch.feet = [1, -1].map((s) => local(v, s * foot[0], foot[1] + 0.088 * g.size, foot[2]));
          pose.perch = perch;
          pose.lean = pose.slump = pose.tilt = 0;
          for (const r of reach) {
            if (v.kind === "scooter") hold(r, local(v, r.side * 0.25, 0.975, 0.165));
            else if (v.kind === "stroller") hold(r, local(v, r.side * 0.05, 0.64, 0.13));
            else if (g.off) hold(r, i % 2 ? local(v, r.side * 0.235, 0.755, 0.03) : local(v, r.side * 0.055, 0.7, 0.2));
            else {
              const beat = (v.roll / 1.15) % 1;
              const push = beat < 0.36;
              const turn = push ? -0.25 + (beat / 0.36) * 1.25 : 1 - ease((beat - 0.36) / 0.64) * 1.25;
              const lift = push ? 0 : Math.sin(((beat - 0.36) / 0.64) * Math.PI) * 0.05;
              hold(r, local(v, r.side * 0.335, 0.33 + Math.cos(turn) * (0.262 + lift), -0.16 + Math.sin(turn) * (0.262 + lift)));
            }
          }
        }
      }
      if (g.act === "stand" && a.speed < 0.1 && a.group.spot) {
        const near = Math.max(0, 1 - Math.hypot(a.x - a.hx, a.z - a.hz) * 4) * Math.max(0, 1 - Math.abs(wrap(a.yaw - a.hyaw)) * 2);
        const slow = Math.sin(now * 0.21 + g.mood * 4);
        if (g.role === "lean") {
          const rail = a.group.spot.high ?? 0.83;
          pose.lean = (rail > 1 ? 0.12 : 0.3) + ((i * 0.618) % 1) * (rail > 1 ? 0.14 : 0.26) + slow * 0.04;
          pose.nod = 0.04 + slow * 0.14;
          for (const r of reach) {
            const wide = r.side * (0.15 + (r.side > 0 ? 0.05 : 0));
            r.x = x + fx * 0.4 + fz * wide;
            r.y = y + rail;
            r.z = z + fz * 0.4 - fx * wide;
            r.w = near;
          }
        }
        if (g.role === "look") {
          pose.up = (0.34 + slow * 0.16) * near;
          if (g.waves !== g.nods && slow > 0.72) {
            const r = reach[1];
            r.x = x + fx * 0.52 * g.size - fz * 0.16;
            r.y = y + 1.62 * g.size * (g.kid ? 0.72 : 1);
            r.z = z + fz * 0.52 * g.size + fx * 0.16;
            r.w = Math.min(1, (slow - 0.72) * 9) * near;
          }
        }
        if (g.role === "subject") {
          const list = a.group.agents;
          const mate = list[a.order + 1] ?? list[a.order - 1];
          const by = guests[i + (list[a.order + 1] ? 1 : -1)];
          const gap = mate && mate.order > 0 ? Math.hypot(mate.x - a.x, mate.z - a.z) : 9;
          if (gap < 0.62 && !g.kid && by) {
            const side = (mate.x - x) * fz - (mate.z - z) * fx > 0 ? 1 : -1;
            const r = side > 0 ? reach[0] : reach[1];
            const [ux, uz] = [(mate.x - x) / gap, (mate.z - z) / gap];
            const [on, behind] = by.kid ? [-0.1 * by.size, 0.03] : [0.04, 0.13];
            r.x = mate.x + ux * on - fx * behind;
            r.y = y + (by.kid ? 1.0 : 1.24) * by.size;
            r.z = mate.z + uz * on - fz * behind;
            r.w = near;
            pose.tilt = -side * 0.09;
          } else if (a.order === list.length - 1 && g.mood > 5) {
            pose.arms = clips.wave;
            pose.pArms = 0.4 + slow * 0.12;
            pose.armsMix = near;
            pose.armsSide = -1;
          }
        }
      }
      if (g.push) {
        const v = vehicles.find((q) => q.agent === a)!;
        const grip = GRIP[v.kind as "stroller" | "chair"];
        for (const r of reach) {
          hold(r, local(v, r.side * grip.x, grip.y + 0.03, grip.z - 0.42 - 0.075));
        }
      }
      const kid = g.hand ? g : guests[i + 1]?.hand === g ? guests[i + 1] : null;
      if (kid) {
        const adult = kid.hand!;
        const [p, q] = [adult.agent, kid.agent];
        const gap = Math.hypot(p.x - q.x, p.z - q.z);
        const link = Math.max(0, 1 - Math.max(0, gap - 0.62) * 5) * Math.max(0, 1 - Math.abs(wrap(p.yaw - q.yaw)) * 1.6);
        if (link > 0) {
          const mine = g === kid ? p : q;
          const side = (mine.x - x) * fz - (mine.z - z) * fx > 0 ? 1 : -1;
          const r = side > 0 ? reach[0] : reach[1];
          const swing = Math.sin(g.phase * Math.PI * 2) * 0.04;
          const f = g === kid ? 0.42 : 0.58;
          r.x = x + (mine.x - x) * f + fx * swing;
          r.z = z + (mine.z - z) * f + fz * swing;
          r.y = y + cast[kid.cast].joint[B.armL * 3 + 1] * kid.size * 0.72;
          r.w = link;
        }
      }
      if (g.wave > 0 && !g.hold && g.act !== "drive") {
        pose.arms = clips.wave;
        pose.pArms = 0.15 + ((2.6 - g.wave) / 2.6) * 0.7;
        pose.armsMix = Math.min(1, g.wave * 3, (2.6 - g.wave) * 3);
        pose.armsSide = -1;
      }
      if (a.hurt && g.act === "walk" && a.speed > 0.2) {
        const beat = Math.sin(g.phase * Math.PI * 2), sore = Math.min(1, a.hurt / 4) * (g.stride.name.startsWith("sore") ? 0.35 : 1);
        pose.tilt += 0.13 * Math.max(0, beat) * sore;
        pose.lean += (0.1 + 0.07 * Math.max(0, beat)) * sore;
        pose.bob -= 0.035 * Math.max(0, beat) * sore;
        if (!g.hold && !g.push) hold(reach[0], [x + fz * 0.17 * g.size - fx * 0.1, y + 0.98 * g.size, z - fx * 0.17 * g.size - fz * 0.1], sore);
      }
      if (a.fall?.kind === "jolt") {
        const t = a.fall.t, k = Math.min(1, t * 8) * (1 - smooth((t - 1) / 0.7)), s = g.size, base = (pose.perch ? pose.perch.hip[1] : (pose.seat ?? y + 0.8)) + 0.52 * s;
        pose.nod = 0.1 * k;
        if (pose.perch) pose.perch.back -= 0.3 * k * Math.abs(Math.sin(t * 5));
        else pose.lean -= 0.3 * k;
        for (const r of reach) hold(r, [x + fz * r.side * 0.42 * s + fx * 0.26 * s, base + (0.22 + 0.12 * Math.sin(t * 16 + r.side)) * s, z - fx * r.side * 0.42 * s + fz * 0.26 * s], Math.max(k, r.w * (1 - k)));
      } else if (a.fall?.kind === "trip") sprawl(g, a.fall.t, a.fall.long, x, y, z, a.yaw);
      else if (cross.has(g)) {
        const t = cross.get(g)! + dt;
        if (t < 2.6) cross.set(g, t);
        else cross.delete(g);
        if (lost.has(g)) { if (lost.get(g) === "phone") g.hold = "phone"; lost.delete(g); }
        if (a.speed < 0.2) fume(reach[1], g.size, x, y, z, a.yaw, Math.min(1, t * 4, (2.6 - t) * 3));
        pose.look = aim(me.x, me.z, 1);
      } else { const q = reacts.get(g); if (q) gesture(g, i, q, dt, x, y, z, a.yaw); }
      if (gait) gait.dress(g, i, pose, dt, now, d, reset);
      rig.solve(pose, herd.joints, i * BONES * 12);
      pose.c = pose.feet = null; pose.whole = pose.turns = false;
      injured?.overlay(g, i, x, y, z, a.yaw);
      if (d < 14 && visible && fade >= 1 && herd.shade[i] >= 0 && g.act !== "sit" && g.act !== "drive") n = tread(n, want, g.size);
      pose.drop = undefined;
      if (out !== undefined && g.hold && (herd.seen[out] >= 0 || reset)) handed(g, out);
    }
    for (const v of vehicles) {
      const a = v.agent;
      const { x, y, z } = v;
      const [ox, oz] = [x - cam.x, z - cam.z];
      if (a.group.parked || a.group.fade <= 0) {
        herd.seen[v.row] = herd.shade[v.row] = -1;
        continue;
      }
      veil(v.row, a.group.fade);
      const d = Math.hypot(ox, oz);
      const visible = first || d < 3 || (ox * fwd.x + oz * fwd.z) / (d || 1) > spread;
      herd.seen[v.row] = !visible ? -1 : d < 10 ? 0 : 1;
      herd.shade[v.row] = d < 30 && (visible || d < 12) ? 1 : -1;
      const w = injured?.wreck(v);
      if (w) m4.copy(injured!.chase(w, dt)); else m4.makeRotationY(a.yaw).multiply(spot.makeRotationX(v.pitch)).setPosition(x, y, z);
      put(v.row, m4.elements);
      AXLES[v.kind].forEach(([r, az], k) => {
        const spin = spot.makeRotationX(v.roll / r).setPosition(0, r, az);
        const back = new T.Matrix4().makeTranslation(0, -r, -az);
        put(v.row, m4.clone().multiply(spin).multiply(back).elements, k + 1);
      });
      if (herd.shade[v.row] >= 0) {
        spot.makeRotationY(a.yaw).scale(palm.set(0.85, 1, 1.25)).setPosition(x, w ? ground.height(x, z) + 0.008 : y + 0.008, z);
        spots.setMatrixAt(n++, spot);
      }
    }
    bags.forEach((b, i) => {
      const row = guests.length + vehicles.length + held.length + i;
      const d = Math.hypot(b.x - cam.x, b.z - cam.z);
      const visible = first || ((b.x - cam.x) * fwd.x + (b.z - cam.z) * fwd.z) / (d || 1) > spread;
      veil(row, b.group.fade);
      const on = b.on && !b.group.parked;
      herd.seen[row] = on && visible && d < 30 ? (d < 9 ? 0 : 1) : -1;
      herd.shade[row] = on && visible && d < 16 ? 1 : -1;
      if (!on) return;
      m4.makeRotationY(b.yaw).setPosition(b.x, ground.height(b.x, b.z) + 0.42, b.z);
      put(row, m4.elements);
    });
    let meals = 0;
    for (const g of guests) {
      const a = g.agent;
      if (meals === MEALS || g.role !== "table" || a.group.parked || a.group.fade <= 0 || a.group.spot?.kind !== "table") continue;
      const row = trays + meals++;
      const { x: tx, z: tz } = a.group.spot;
      const far = Math.hypot(a.hx - tx, a.hz - tz) || 1;
      const [x, z] = [tx + ((a.hx - tx) / far) * 0.215, tz + ((a.hz - tz) / far) * 0.215];
      const d = Math.hypot(x - cam.x, z - cam.z);
      const visible = first || d < 3 || ((x - cam.x) * fwd.x + (z - cam.z) * fwd.z) / d > spread;
      veil(row, a.group.fade);
      herd.seen[row] = !visible || d > 32 ? -1 : d < 9 ? 0 : 1;
      herd.shade[row] = visible && d < 9 ? 1 : -1;
      if (herd.seen[row] < 0) continue;
      m4.makeRotationY(a.yaw + Math.PI).setPosition(x, ground.height(a.x, a.z) + g.board - 0.032 + (meals % 4) * 0.0015, z);
      put(row, m4.elements);
    }
    for (let i = meals; i < MEALS; i++) herd.seen[trays + i] = herd.shade[trays + i] = -1;
    spots.count = count0 = n;
    spots.instanceMatrix.needsUpdate = true;
    herd.pose.needsUpdate = true;
    first = false;
    cost.last = performance.now() - t0;
    cost.mean += (cost.last - cost.mean) * 0.05;
    cost.worst = Math.max(cost.worst, cost.last);
  };

  const palmAt = new T.Vector3();
  const greet = (x: number, z: number, far = 8) => {
    let n = 0;
    guests.forEach((g, i) => {
      const a = g.agent, d = Math.hypot(a.x - x, a.z - z);
      if (d > far || a.group.parked || Math.abs(wrap(Math.atan2(x - a.x, z - a.z) - a.yaw)) > 1.5) return;
      g.glance = Math.max(g.glance, 2.2 + (i % 5) * 0.2);
      if (!g.hold && g.act !== "drive" && n < 5 && (g.kid || i % 2)) { g.wave = 2.6 + (i % 3) * 0.3; n++; }
    });
    return n;
  };
  const gawk = (r: number) => {
    let n = 0;
    guests.forEach((g, i) => {
      const a = g.agent;
      if (a.group.parked || a.group.fade < 1 || a.far > r || a.fall) return;
      n++;
      g.glance = Math.max(g.glance, 2.4 + ((i * 0.618) % 1) * 2);
      if (n < 5 && i % 3 === 0 && !g.hold && !minors.has(a)) react(g, "fume", null, ((i * 0.381) % 1) * 1.4);
      if (a.soft && g.act === "walk" && i % 2) a.flee = { x: 0, z: 0, t: 2.3, fromX: sim.me.x, fromZ: sim.me.z };
    });
    return n;
  };
  const seatAt = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  const board = (frame: T.Matrix4, heading: number, seats: Berth[], dt: number) => {
    crew.forEach((g, i) => {
      const row = aboard + i, s = seats[i], [hip, l, r] = seatAt;
      if (!s) { herd.seen[row] = herd.shade[row] = -1; return; }
      hip.set(s.at[0], s.at[1] + 0.105 * g.size, s.at[2]).applyMatrix4(frame);
      const d = hip.distanceTo(ctx.camera.position);
      if (d > 140) { herd.seen[row] = herd.shade[row] = -1; return; }
      veil(row, 1);
      herd.seen[row] = d < (low ? 5 : 9) ? 0 : d < (low ? 13 : 23) ? 1 : 2;
      near.mark(g.cast, d);
      fit?.mark(row, g.cast, d);
      herd.shade[row] = d < 40 ? (d < 9 ? 1 : 2) : -1;
      const yaw = heading + Math.PI + s.face, [fx, fz] = [-Math.sin(s.face), -Math.cos(s.face)], me = hero.state, now = ctx.time;
      l.set(s.at[0] + fx * s.fore + fz * 0.11, s.floor + 0.088 * g.size, s.at[2] + fz * s.fore - fx * 0.11).applyMatrix4(frame);
      r.set(s.at[0] + fx * s.fore - fz * 0.11, s.floor + 0.088 * g.size, s.at[2] + fz * s.fore + fx * 0.11).applyMatrix4(frame);
      const away = Math.hypot(me.x - hip.x, me.z - hip.z), rel = wrap(Math.atan2(me.x - hip.x, me.z - hip.z) - yaw);
      g.wave -= dt; g.next -= dt; g.glance -= dt;
      if (i && me.on && !me.seat && away < 9 && away > 2.5 && Math.abs(rel) < 1.7 && g.next < 0) { g.glance = 2.4; g.next = 16 + i * 3; if (i % 2) g.wave = 2.6; }
      const to = g.glance > 0 ? Math.max(-1.1, Math.min(1.1, rel)) : i ? Math.sin(now * 0.23 + g.mood * 5) * 0.75 : s.turn * 0.5 + Math.sin(now * 0.4) * 0.12;
      g.turn += (to - g.turn) * Math.min(1, dt * 3.4);
      g.idle += dt / g.stand.time;
      Object.assign(perch, { hip: hip.toArray(), back: s.back + Math.sin(now * 0.4 + g.mood) * 0.012, feet: [l.toArray(), r.toArray()] });
      reach.forEach((h, k) => {
        h.w = h.turn = 0;
        const grip = s.hands?.[k];
        if (grip) { palm.set(...grip).applyMatrix4(frame); hold(h, palm.toArray()); }
      });
      const waving = g.wave > 0 && !s.hands;
      Object.assign(pose, { cast: cast[g.cast], x: hip.x, y: l.y - 0.088 * g.size, z: hip.z, yaw, size: g.size, a: g.stand, pa: g.idle, b: null, pb: 0, mix: 0, look: g.turn, nod: 0, lean: 0, slump: 0, tilt: 0, up: 0, bob: 0, kerb: 0, seat: null, perch, ground: null, arms: waving ? clips.wave : null, pArms: waving ? 0.15 + ((2.6 - g.wave) / 2.6) * 0.7 : 0, armsMix: waving ? Math.min(1, g.wave * 3, (2.6 - g.wave) * 3) : 0, armsSide: -1 });
      rig.solve(pose, herd.joints, row * BONES * 12);
    });
    herd.pose.needsUpdate = true;
  };
  const tipped = new T.Matrix4(), joint = new T.Vector3();
  const carry = (f: T.Matrix4, row: number) => {
    const e = f.elements, j = herd.joints;
    for (let b = 0; b < BONES; b++) {
      const o = (row * BONES + b) * 12;
      for (let c = 0; c < 4; c++) { const [x, y, z] = [j[o + c], j[o + 4 + c], j[o + 8 + c]], w = c === 3 ? 1 : 0; j[o + c] = e[0] * x + e[4] * y + e[8] * z + e[12] * w; j[o + 4 + c] = e[1] * x + e[5] * y + e[9] * z + e[13] * w; j[o + 8 + c] = e[2] * x + e[6] * y + e[10] * z + e[14] * w; }
      joint.set(rig.joints[b * 3], rig.joints[b * 3 + 1], rig.joints[b * 3 + 2]).applyMatrix4(f); rig.joints[b * 3] = joint.x; rig.joints[b * 3 + 1] = joint.y; rig.joints[b * 3 + 2] = joint.z;
    }
  };
  const troupe = (list: (Rider | null)[], dt: number) => {
    crew.forEach((g, i) => perform(g, aboard + i, list[i], dt));
    herd.pose.needsUpdate = true;
  };
  const rows = new Map(seated.map((g) => [g, guests.indexOf(g)] as const));
  /** passengers of the rides near by: each is an ordinary visitor who can come off */
  const seatRiders = (list: { g: Guest; s: Rider | null }[], dt: number) => {
    let any = false;
    for (const { g, s } of list) if (s && g.agent.group.parked) { perform(g, rows.get(g)!, s, dt); any = true; }
    if (any) herd.pose.needsUpdate = true;
  };
  const throwOff = (g: Guest, at: { x: number; z: number; yaw: number }, blow: { fx: number; fz: number; speed: number; off: number; up?: number; flight?: number }) => {
    if (!injured || g.agent.fall) return false;
    spread0.set(g.agent, at.x, at.z, at.yaw); spread0.rejoin(g.agent.group); g.snap = false;
    if (injured.strike(g, blow, last, true, blow.flight ?? 1.1)) return true;
    g.agent.group.parked = g.agent.group.ride = true; return false;
  };
  const cheer = (g: Guest, v: number | null) => face(rows.get(g)!, v);
  const perform = (g: Guest, row: number, s: Rider | null | undefined, dt: number) => {
      const [hip, l, r] = seatAt;
      if (!s || s.fade <= 0.02) { herd.seen[row] = herd.shade[row] = -1; return; }
      const d = hip.set(...s.hip).applyMatrix4(s.frame).distanceTo(ctx.camera.position), f = /F\d?$/.test(g.stride.name), tall = (cast[g.cast].rest[1] / 0.92) * g.size;
      veil(row, s.fade);
      herd.seen[row] = d < (low ? 5 : 9) ? 0 : d < (low ? 13 : 23) ? 1 : 2;
      near.mark(g.cast, d);
      if (s.fade >= 1) fit?.mark(row, g.cast, d);
      herd.shade[row] = -1;
      const sits = Boolean(s.feet), pace = s.walk ? 1.3 : 0;
      g.idle += dt / clips.idleM1.time;
      if (pace) g.phase = ((g.phase ?? g.mood) + (dt * pace) / (g.stride.stride * tall)) % 1;
      g.turn += ((sits || pace ? 0 : Math.sin(ctx.time * 0.31 + g.mood * 9) * 0.6) + s.look - g.turn) * Math.min(1, dt * 3);
      hip.set(...s.hip); if (sits) hip.y += 0.105 * g.size;
      if (s.feet) { l.set(...s.feet[0]); r.set(...s.feet[1]); l.y += 0.088 * g.size; r.y += 0.088 * g.size; Object.assign(perch, { hip: hip.toArray(), back: s.back, feet: [l.toArray(), r.toArray()] }); }
      reach.forEach((h, k) => { h.w = h.turn = 0; if (s.hands) hold(h, s.hands[k]); });
      const rest = clips[f ? "idleF1" : "idleM1"];
      Object.assign(pose, { cast: cast[g.cast], x: hip.x, y: sits ? Math.min(l.y, r.y) - 0.088 * g.size : hip.y, z: hip.z, yaw: s.yaw, size: g.size, a: pace ? g.stride : sits ? g.stand : rest, pa: pace ? g.phase : g.idle, b: null, pb: 0, mix: 0, look: g.turn, nod: s.nod ?? 0, lean: 0, slump: 0, tilt: 0, up: 0, bob: 0, kerb: 0, seat: null, perch: sits ? perch : null, ground: null, arms: null, pArms: 0, armsMix: 0, armsSide: 0 });
      rig.solve(pose, herd.joints, row * BONES * 12);
      carry(s.frame, row);
  };
  const limp = (steps: number, ache: number, x: number, y: number, z: number, yaw: number) => {
    const beat = 0.5 + 0.5 * Math.cos((steps + 0.5) * Math.PI); swayed += (beat - swayed) * 0.16;
    pose.tilt += 0.12 * swayed * ache; pose.lean += (0.07 + 0.06 * swayed) * ache; pose.bob -= 0.035 * swayed * ache;
    if (ache > 0.35 && !hero.state.hold && reach[0].w < 0.1) hold(reach[0], [x + Math.cos(yaw) * 0.16 - Math.sin(yaw) * 0.06, y + 0.97, z - Math.sin(yaw) * 0.16 - Math.cos(yaw) * 0.06], Math.min(1, (ache - 0.35) * 4));
  };
  let swayed = 0;
  const embody = (dt: number) => {
    const own = hero.state;
    herd.seen[mine] = own.on ? 0 : -1;
    herd.shade[mine] = own.on ? (suit && !own.bare ? 0 : 1) : -1;
    HELD.forEach((h, i) => { herd.seen[mine + 1 + i] = herd.shade[mine + 1 + i] = own.on && own.hold === h && !(own.seat && own.stow) ? 1 : -1; });
    if (!own.on && !own.seat) return;
    veil(mine, 1);
    const fell = injured?.mine ?? null;
    if (fell && injured!.lying(fell)) {
      torso.lods = trunks[0]; extra[3].lods = busts[0]; extra[0].lods = faces[0]; cap.lods = prop.cap;
      own.fists = [FISTS.indexOf("half"), FISTS.indexOf("half")];
      own.fists.forEach((k, i) => (extra[1 + i].lods = palms[i][k]));
      wind?.blow(mine, body, dt);
      herd.pose.needsUpdate = true;
      spots.count = injured!.shade(fell, count0, SPOTS); spots.instanceMatrix.needsUpdate = true;
      return;
    }
    hero.pose(pose, reach, dt);
    const ache = own.seat ? 0 : injured?.limp() ?? 0;
    if (ache > 0.02 && own.pace > 0.2) limp(own.steps, ache, own.x, own.y, own.z, own.yaw);
    if (own.spill && !fell) {
      for (const r of reach) r.turn = 0;
      sprawl({ cast: body, size: SIZE, stride: clips.walkM2, mood: 0 } as unknown as Guest, own.spill.t, own.spill.long, own.x, own.y, own.z, own.yaw);
      pose.ground = pose.feet = null;
    }
    torso.lods = trunks[own.bare === 2 ? 1 : 0];
    extra[3].lods = busts[own.bare ? 1 : 0];
    extra[0].lods = faces[own.bare ? 1 : 0];
    cap.lods = own.bare ? capped : prop.cap;
    own.fists.forEach((k, i) => (extra[1 + i].lods = palms[i][k]));
    if (own.spill) pose.c = null;
    if (own.firm && !own.spill) pose.plant = stance; else stance.fresh = true;
    pose.dt = dt;
    rig.solve(pose, herd.joints, mine * BONES * 12);
    pose.c = pose.plant = null;
    if (fell) injured!.overlay(null, mine, own.x, own.y, own.z, own.yaw);
    if (own.tip && own.seat) carry(tipped.copy(own.tip), mine);
    wind?.blow(mine, body, dt);
    pose.drop = undefined;
    pose.sink = 0;
    pose.feet = null;
    pose.ground = null;
    palmAt.set(rig.joints[B.handR * 3], rig.joints[B.handR * 3 + 1], rig.joints[B.handR * 3 + 2]);
    const held = HELD.indexOf(own.hold as (typeof HELD)[number]);
    if (held >= 0) {
      veil(mine + 1 + held, 1);
      handed({ hold: own.hold, agent: { yaw: own.yaw }, size: SIZE, stand: { name: own.aim ? "photoM" : "textM" }, act: own.aim ? "stand" : "walk" } as unknown as Guest, mine + 1 + held);
    }
    herd.pose.needsUpdate = true;
    if (own.seat) return;
    spot.makeRotationY(own.yaw).scale(palm.set(0.78, 1, 0.72)).setPosition(own.x, own.y + 0.008, own.z);
    spots.setMatrixAt(count0, spot);
    spots.count = tread(count0 + 1, own.y, SIZE);
  };
  const portrait = (me: boolean, draw: () => void) => {
    const own = hero.state, kept = Int8Array.from(herd.seen), faces0 = herd.items.map((it, i) => [it, i * TEXELS * 4 + 39] as const).filter(([it]) => it.person === mine || (it.person >= aboard && it.person < duty)), moods = faces0.map(([, at]) => herd.rows[at]), lods = [torso.lods, extra[3].lods, extra[0].lods, cap.lods];
    for (let i = aboard; i < duty; i++) if (herd.seen[i] >= 0) herd.seen[i] = 0;
    const thrill = own.hands[0]?.fist === "open" && !own.hands[0].lap;
    for (const [it, at] of faces0) { const k = ((it.person - aboard) * 0.618 + 3) % 1; herd.rows[at] = it.person === mine ? (thrill ? 2.95 : 1.1) : k < 0.3 ? 1.1 : k < 0.45 ? -0.5 : 2.4 + k * 0.6; }
    if (me) { herd.seen[mine] = 0; torso.lods = trunks[0]; extra[3].lods = busts[0]; extra[0].lods = faces[0]; cap.lods = prop.cap; } else herd.seen[mine] = -1;
    herd.who.needsUpdate = true;
    draw();
    herd.seen.set(kept); faces0.forEach(([, at], i) => { herd.rows[at] = moods[i]; }); [torso.lods, extra[3].lods, extra[0].lods, cap.lods] = lods;
    herd.who.needsUpdate = true;
  };
  const ledged = new Set(guests.filter((g) => g.act === "kerb" && !minors.has(g.agent)).map((g) => g.agent));
  const solids = (): Solid[] => {
    const list: Solid[] = [];
    for (const a of sim.agents) if (a.far < 3.6 && !a.fall && !(sim.rapid() && (a.soft || a.frail || ledged.has(a)))) list.push({ x: a.x, z: a.z, r: a.fixed && sim.rapid() ? 0.42 : a.rig && !minors.has(a) && sim.rapid() ? 0.5 : 0.84 + Math.max(0, a.r - 0.3) + (a.fixed ? 0.12 : 0) });
    return list;
  };
  const closest = () => {
    let [seat, eye] = [Infinity, Infinity];
    for (const g of guests) {
      if (g.agent.group.parked) continue;
      const [x, z] = [g.agent.x + Math.sin(g.agent.yaw) * g.off, g.agent.z + Math.cos(g.agent.yaw) * g.off];
      seat = Math.min(seat, Math.hypot(x - ctx.ride.x, z - ctx.ride.z));
      eye = Math.min(eye, Math.hypot(x - ctx.camera.position.x, z - ctx.camera.position.z));
    }
    return { seat, eye };
  };
  return { gait, hurt: injured, gawk, react: (i: number, kind: Feel, then: Feel | null = null) => react(guests[i], kind, then, 0), reacts, portrait, palm: palmAt, greet, board, troupe, knock, slip, survey: ground, scare: sim.scare, shoo: sim.shoo, update, solids, closest, hero: hero.state, embody, guests, groups, vehicles, cost, spots: spread0.spots, young: (a: Guest["agent"]) => minors.has(a), riders: seated, seatRiders, throwOff, cheer };
  };
  let live: ReturnType<typeof settle> | null = null;
  const part = {
    group, herd, near, fit, cast, count: 0, refining: false,
    async after() {
      await dress(location.search.includes("still"));
      if (!low && !ctx.thrift) {
        const go = async () => {
          part.refining = true;
          try { await refine(ctx, herd, cast.map((c) => c.name)); }
          catch (e) { console.warn("plain people", String(e)); }
          finally { part.refining = false; }
        };
        if (location.search.includes("still")) await go();
        else { const wait = () => (document.documentElement.dataset.whole ? go() : setTimeout(wait, 400)); wait(); }
      }
      live = settle();
      Object.assign(part, { count: live.guests.length, guests: live.guests, groups: live.groups, vehicles: live.vehicles, cost: live.cost, closest: live.closest, spots: live.spots, hero: live.hero, embody: live.embody, scare: live.scare, shoo: live.shoo, palm: live.palm, greet: live.greet, react: live.react, gawk: live.gawk, reacts: live.reacts, troupe: live.troupe, board: live.board, knock: live.knock, slip: live.slip, portrait: live.portrait, hurt: live.hurt, gait: live.gait, survey: live.survey, young: live.young, riders: live.riders, seatRiders: live.seatRiders, throwOff: live.throwOff, cheer: live.cheer });
    },
    update: (dt: number) => { herd.stash(); near.tick(dt); fit?.tick(dt, dt <= 0); wind?.tick(); live?.update(dt); },
    solids: () => live?.solids() ?? [],
  };
  return part;
};
