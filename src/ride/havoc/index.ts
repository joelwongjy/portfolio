import * as T from "three";

import type { Loose as Prop } from "../../core/loose";
import { flight } from "../../parts/havoc/burst";
import { Loose, type Make } from "../crash/wreck";
import { stir } from "../fall";
import { FOOT, SCOOTER } from "../fall/launch";
import { clamp, qrot } from "../fall/maths";
import { noises } from "../fall/noise";
import type { World } from "../fall/ragdoll";
import type { BuildExtra, Contact } from "../hooks";
import { SOLID, stands } from "../stands";
import { litter } from "./litter";

/**
 * Things in the street that give way: litter bins, chairs, tables, boards, rope posts, tubs and the carts. Each stands where it was put until something
 * rides into it, then it is a hard loose body with the weight it would have; the scooter loses speed by that weight. Long after, and only while nobody is looking, it is stood up again.
 * Built before ./fall and ./crash, and `more.solid` of the model keeps the scooter out of whatever is too heavy to shift.
 */
type Kind = "bin" | "table" | "chair" | "rope" | "board" | "pot" | "balloons" | "cart" | "wagon";
//                             kilos, how high its weight sits (share of its height), how lively it is, its sound
const SORT: Record<Kind, [number, number, number, "tin" | "wood" | "brass" | "clay"]> = { bin: [36, 0.42, 0.7, "tin"], table: [17, 0.4, 0.9, "tin"], chair: [5, 0.45, 1.5, "brass"], rope: [13, 0.3, 1, "brass"], board: [9, 0.42, 1.2, "wood"], pot: [42, 0.36, 0.5, "clay"], balloons: [62, 0.45, 0.35, "wood"], cart: [62, 0.45, 0.35, "wood"], wagon: [165, 0.45, 0.2, "wood"] };
const M = 185;   // the scooter with him on it
type Thing = { kind: Kind; o: T.Object3D; size: number[]; mass: number; body: Loose; skin: number[][]; home: { x: number; y: number; z: number; yaw: number; q: number[] }; entry: number[]; first: number[]; reach: number; loose: boolean; t: number; pour: number; noisy: number; done: boolean };

export const build: BuildExtra = ({ ctx, model, ground, place, boxes = [], shake }) => {
  stands(ctx, boxes, place.solids); for (let i = place.solids.length; i--;) if (place.solids[i].loose) place.solids.splice(i, 1); /* what can be knocked over is met here, not there */ const fixed = SOLID.slice(), few = !!ctx.thrift, { s, more } = model, noise = noises(() => ctx.bus?.() ?? null), R = Math.random, green = ctx.parts.green as unknown as { loose: Prop[]; air: T.InstancedMesh; strings: T.Object3D };
  const road = ctx.parts.road as unknown as { height: World["height"]; kerbDistance: World["kerb"] }, world: World = { height: road.height, kerb: road.kerbDistance, solids: fixed, mover: null };
  const group = new T.Group(), rubbish = litter(ground, few); group.name = "havoc"; group.add(rubbish.group);
  const air = flight(green.air, green.strings, group), aside = (x: number) => clamp((x - s.x) * 0.22, -0.9, 0.9), away = (x: number, z: number) => Math.hypot(x - s.x, z - s.z);
  const sortOf = (p: Prop): Kind | null => { const [x, y, z] = p.size; if (p.id === "wagon") return "wagon"; if (p.id === "balloons") return "balloons"; if (p.id === "cart") return "cart"; if (p.id === "hydrant" || (p.ring === "tin" && z > 0.9)) return null; if (p.ring === "clay") return "pot"; if (p.ring === "wood") return "board"; if (p.ring === "brass") return y > 0.9 ? "rope" : "chair"; return x < 0.55 ? "bin" : "table"; };
  // the furthest corners of a shape in every direction are what it stands, falls and rolls on; a thin scatter of the rest is what the scooter can meet
  const survey = (o: T.Object3D) => {
    const all: number[][] = [], v = new T.Vector3(), back = new T.Matrix4(); o.updateMatrixWorld(true); back.copy(o.matrixWorld).invert();
    o.traverse((q) => { const p = (q as T.Mesh).geometry?.attributes.position; if (!p?.array.length) return; for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p as T.BufferAttribute, i).applyMatrix4(q.matrixWorld).applyMatrix4(back); all.push([v.x, v.y, v.z]); } });
    const far = new Set<number[]>(), n = few ? 5 : 6; for (const y of [-1.2, 1]) for (let i = 0; i < n; i++) { const a = ((i + (y > 0 ? 0.5 : 0)) / n) * Math.PI * 2, d = [Math.cos(a), y, Math.sin(a)]; far.add(all.reduce((b, c) => (d[0] * c[0] + d[1] * c[1] + d[2] * c[2] > d[0] * b[0] + d[1] * b[1] + d[2] * b[2] + 1e-4 ? c : b))); }
    for (const e of [[1, 0.2, 0], [-1, 0.2, 0], [0, 0.2, 1], [0, 0.2, -1]]) far.add(all.reduce((b, c) => (e[0] * c[0] + e[1] * c[1] + e[2] * c[2] > e[0] * b[0] + e[1] * b[1] + e[2] * b[2] + 1e-4 ? c : b)));
    const cells = new Map<string, number[]>(); for (const p of all) if (p[1] < 1.35) { const k = p.map((c) => Math.round(c / 0.15)).join(); if (!cells.has(k)) cells.set(k, p); }
    const lo = [0, 1, 2].map((m) => all.reduce((a, p) => Math.min(a, p[m]), 9)), hi = [0, 1, 2].map((m) => all.reduce((a, p) => Math.max(a, p[m]), -9)); return { far: [...far], skin: [...cells.values()], lo, hi };
  };
  const things: Thing[] = [];
  for (const p of [...green.loose, ...((ctx.parts.stalls as unknown as { loose: Prop[] } | undefined)?.loose ?? [])]) {
    const kind = sortOf(p), o = p.group; if (!kind) { if (p.id === "hydrant") { const b = { x: o.position.x, z: o.position.z, w: 0.15, l: 0.15 }; boxes.push(b); SOLID.push([b.x, b.z, 0.15, 0.15, 0.8]); } else o.visible = false; continue; } // an empty pushchair lying in the road would be no joke
    const [mass, high] = SORT[kind], { far, skin, lo, hi } = survey(o), [w, h, l] = [0, 1, 2].map((m) => hi[m] - lo[m]), mid: [number, number, number] = [(lo[0] + hi[0]) / 2, Math.min(1.1, p.size[1] * high), (lo[2] + hi[2]) / 2], W = Math.min(w, p.size[0] * 1.3), L = Math.min(l, p.size[2] * 1.3);
    const make: Make = { dots: far.map((q) => [q[0] - (q[0] - mid[0]) * 0.02, q[1] + (q[1] < 0.05 ? 0.012 : -0.012), q[2] - (q[2] - mid[2]) * 0.02, 0.012]), mid, mass, heft: [(mass * (h * h + L * L)) / 12, (mass * (W * W + L * L)) / 12, (mass * (h * h + W * W)) / 12], grip: kind === "rope" || kind === "chair" ? 0.36 : 0.46, bounce: kind === "chair" || kind === "bin" ? 0.24 : 0.12, drag: 0.05 };
    const q = o.quaternion, c = Math.abs(Math.cos(o.rotation.y)), n = Math.abs(Math.sin(o.rotation.y)), entry = [o.position.x, o.position.z, (c * W + n * L) / 2, (n * W + c * L) / 2, Math.min(h, 1.6)]; SOLID.push(entry); o.userData.moves = true;
    const t: Thing = { kind, o, size: [W, h, L], mass, skin, home: { x: o.position.x, y: o.position.y, z: o.position.z, yaw: o.rotation.y, q: [q.x, q.y, q.z, q.w] }, entry, first: entry.slice(), reach: Math.hypot(w, l) / 2, loose: false, t: 0, pour: 0, noisy: 0, done: false, body: new Loose(make, (f, x, z) => { if (t.noisy > 0 || f < 0.9) return; t.noisy = 0.09; const d = away(x, z); noise.crash(SORT[kind][3], Math.min(1, f / 5) * (0.4 + Math.min(1, mass / 60) * 0.6), aside(x), d); if (f > 1.6 && mass > 8) stir.dust(x, z, f * 0.5); }) };
    t.body.begin([t.home.x, t.home.y, t.home.z], t.home.q, [0, 0, 0], [0, 0, 0]); things.push(t);
  }

  const v3 = new Float64Array(3), O = [0, 0, 0]; let clock = 0, tick = 0;
  /** The first knock: what it has to do to fall over is worked out from its own shape. */
  const blow = (t: Thing, fx: number, fz: number, v: number, off: number, mine: boolean) => {
    const { body, mass, kind } = t, lively = SORT[kind][2], share = M / (M + mass), yaw = t.home.yaw, c = Math.cos(yaw), n = Math.sin(yaw), along = Math.abs(fx * c - fz * n), half = (along * t.size[0] + Math.sqrt(Math.max(0, 1 - along * along)) * t.size[2]) / 2, h = body.m.mid[1], need = Math.sqrt((2 * 9.81 * (Math.hypot(h, half) - h)) / (h * h + half * half + (t.size[1] ** 2 + 4 * half * half) / 12)), hard = Math.min(1, v / 3.4);
    const w = need * 1.3 * hard + v * 0.42 * lively, g = v * share * (1.02 + 0.2 * R()), way = Math.abs(off) > 0.12 ? off : (R() < 0.5 ? -1 : 1) * 0.25, side = way * v * 0.32 * Math.max(0.5, lively); body.begin([t.home.x, t.home.y, t.home.z], t.home.q, [fx * g - fz * side, 0.15 + v * 0.17 * lively, fz * g + fx * side], [fz * w - fx * off * v * 0.2 * lively, (R() - 0.5) * 1.5 - off * v * 0.35 * lively, -fx * w - fz * off * v * 0.2 * lively]); body.age = 0.1;
    t.loose = true; t.t = 0; t.done = false; t.entry[4] = 0; t.entry[2] = t.entry[3] = 0; const x = t.home.x, y = t.home.y, z = t.home.z;
    noise.crash(SORT[kind][3], Math.min(1, 0.3 + v / 9) * (0.45 + Math.min(1, mass / 60) * 0.55), aside(x), mine ? 1 : away(x, z)); stir.dust(x, z, 1 + v * 0.3);
    if (kind === "bin") { rubbish.toss("paper", few ? 6 : 11, x, y + 0.85, z, fx * g, fz * g); rubbish.toss("cup", few ? 3 : 6, x, y + 0.85, z, fx * g, fz * g); } else if (kind === "table") { rubbish.toss("cup", 2, x, y + 0.8, z, fx * g, fz * g, 0.2); rubbish.toss("paper", 3, x, y + 0.8, z, fx * g, fz * g, 0.2); stir.spill("cup", x, y + 0.8, z, fx * g, 1.2, fz * g, few ? 8 : 16); } else if (kind === "pot") rubbish.toss("soil", few ? 6 : 12, x, y + 0.45, z, fx * g, fz * g);
    else if (kind === "wagon") { t.pour = few ? 110 : 280; } else if (kind === "balloons") { air.go(fx * v, fz * v); noise.pops(aside(x)); }
    if (mine) { s.speed *= share; more.shock = Math.max(more.shock, Math.min(0.4, mass / 130)); more.jolt = Math.max(more.jolt, Math.min(1, 0.25 + mass / 70)); more.diving -= Math.min(1.6, (mass / 60) * v * 0.18); more.wobble = Math.max(more.wobble, Math.min(0.9, 0.15 + mass / 140 + Math.abs(off) * 0.2)); shake(Math.min(1, 0.15 + (mass / 90) * (v / 8))); } stir.owe();
  };
  /** the scooter against one body: how far in, and which way out, in the scooter's own axes */
  const meet = (t: Thing, cs: number, sn: number, lead: number) => {
    const { body } = t, { mid } = body.m; let deep = 0, nx = 0, nz = 0, px = 0, py = 0, pz = 0;
    for (const p of t.skin) { qrot(v3, 0, body.q, 0, p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]); const X = body.x[0] + v3[0] - s.x, Y = body.x[1] + v3[1] - s.y, Z = body.x[2] + v3[2] - s.z, l = cs * X - sn * Z, m = sn * X + cs * Z + lead; if (Y < 0 || Y > 1.45 || Math.abs(l) > 0.3 || Math.abs(m) > 0.7) continue; for (const [bx, by, bz, hx, hy, hz] of SCOOTER) { const a = hx - Math.abs(l - bx), b = hy + 0.03 - Math.abs(Y - by), d = hz - Math.abs(m - bz); if (a <= 0 || b <= 0 || d <= 0) continue; const sideways = a < d, e = sideways ? a : d; if (e > deep) { deep = e; nx = sideways ? Math.sign(l - bx) : 0; nz = sideways ? 0 : Math.sign(m - bz); px = v3[0]; py = v3[1]; pz = v3[2]; } } }
    return deep > 0 ? { deep, x: cs * nx + sn * nz, z: -sn * nx + cs * nz, nz, px, py, pz } : null;
  };
  // what stands still and is slow to move stops the scooter like anything else would
  const before = more.solid; more.solid = (dt) => {
    before?.(dt); if (more.mode !== "ride" || Math.abs(s.speed) > 1.8) return; const cs = Math.cos(s.heading), sn = Math.sin(s.heading);
    for (const t of things) { if (t.loose || away(t.home.x, t.home.z) > t.reach + 1.1) continue; const e = t.entry, l0 = e[0] - s.x, m0 = e[1] - s.z, ex = Math.abs(cs) * FOOT[0] + Math.abs(sn) * FOOT[1], ez = Math.abs(sn) * FOOT[0] + Math.abs(cs) * FOOT[1], dx = ex + e[2] - Math.abs(l0), dz = ez + e[3] - Math.abs(m0); if (dx <= 0 || dz <= 0) continue; const hit = meet(t, cs, sn, 0); if (!hit) continue; s.x -= hit.x * hit.deep; s.z -= hit.z * hit.deep; if (hit.nz * s.speed < 0) { if (Math.abs(s.speed) > 0.7) more.jolt = Math.max(more.jolt, 0.3); s.speed *= 0.2; } }
  };
  const step = (c: Contact) => {
    const { dt } = c; rubbish.update(dt, c); if (dt <= 0) return; clock += dt; air.update(dt, ctx.time); const cs = Math.cos(c.heading), sn = Math.sin(c.heading), v = Math.hypot(c.vx, c.vz), fx = v > 0.01 ? c.vx / v : 0, fz = v > 0.01 ? c.vz / v : 0, riding = more.mode === "ride" && !more.crash?.on;
    for (const t of things) {
      const { body } = t; t.noisy -= dt; if (!t.loose) {
        const d = away(t.home.x, t.home.z); if (d < 34) stir.blob(t.home.x, t.home.y + 0.02, t.home.z, Math.max(0.42, Math.min(t.size[0], t.size[2]) * 1.35));
        if (!riding || v < 1.8 || d > t.reach + 1.2) continue; const hit = meet(t, cs, sn, (c.speed < 0 ? -1 : 1) * v * dt * 0.5); if (!hit) continue; const off = clamp(((t.home.x - c.x) * -fz + (t.home.z - c.z) * fx) / 0.5, -1, 1); if ((t.home.x - c.x) * fx + (t.home.z - c.z) * fz < -0.2) { s.x -= hit.x * hit.deep; s.z -= hit.z * hit.deep; continue; } blow(t, fx, fz, v, off, true); t.o.position.set(t.home.x, t.home.y, t.home.z); continue;
      }
      t.t += dt; const quick = Math.hypot(body.v[0], body.v[2]), near = away(body.x[0], body.x[2]) < t.reach + t.size[1] * 0.6 + 1;
      if (!body.asleep) {
        body.run(dt, world); if (quick > 1.2) for (let i = 0; i < body.m.dots.length; i += t.mass > 50 ? 1 : 4) { const p = body.m.dots[i], { mid } = body.m; qrot(v3, 0, body.q, 0, p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]); if (body.x[1] + v3[1] - ground.height(body.x[0], body.x[2]) < 1.7) stir.bump(body.x[0] + v3[0], body.x[2] + v3[2], body.v[0] * 0.8, body.v[2] * 0.8, t.mass > 11 && quick > 1.9); }
        // one thing brings down the next
        if (quick > 1.1) for (const o of things) if (o !== t && !o.loose) { const dx = o.home.x - body.x[0], dz = o.home.z - body.x[2], d = Math.hypot(dx, dz), room = Math.min(0.55, t.size[1] * 0.4) + Math.min(o.size[0], o.size[2]) * 0.45; if (d < room && (dx * body.v[0] + dz * body.v[2]) > 0) { const k = (2 * t.mass) / (t.mass + o.mass); blow(o, dx / d, dz / d, clamp(quick * k * 0.8, 0.8, 7), R() - 0.5, false); body.v[0] *= 0.6; body.v[2] *= 0.6; } }
      }
      if (near && riding) { const hit = meet(t, cs, sn, 0); if (hit) {
        const kx = hit.x, kz = hit.z, ux = body.v[0] + body.w[1] * hit.pz - body.w[2] * hit.py - c.vx, uz = body.v[2] + body.w[0] * hit.py - body.w[1] * hit.px - c.vz, into = ux * kx + uz * kz, mine = M / (M + t.mass); body.wake();
        if (into < 0) { const j = body.push(hit.px, hit.py, hit.pz, kx, 0, kz, -into * 1.1 * mine); s.speed -= clamp((j / M) * hit.nz * -1, -Math.abs(s.speed), Math.abs(s.speed)) * (s.speed < 0 ? 1 : 1); if (-into > 2 && t.noisy <= 0) { t.noisy = 0.25; noise.crash(SORT[t.kind][3], Math.min(0.7, -into / 9), aside(body.x[0]), 1); more.jolt = Math.max(more.jolt, Math.min(0.7, t.mass / 90)); } }
        { // what lies in front is dragged along the ground, and works its way off to one side
          const over = (body.x[0] - s.x) * cs - (body.x[2] - s.z) * sn, out = (Math.sign(over) || 1) * dt * Math.min(7, Math.abs(c.speed) * 1.6) * Math.abs(hit.nz); body.v[0] += cs * out; body.v[2] -= sn * out; if (hit.nz * s.speed < 0) s.speed -= Math.sign(s.speed) * Math.min(Math.abs(s.speed), Math.min(9.5, t.mass * 0.075) * dt); if (t.mass > 50 && Math.abs(s.speed) > 1.5) more.shock = Math.max(more.shock, 0.15); }
        body.x[0] += kx * hit.deep * mine; body.x[2] += kz * hit.deep * mine; s.x -= kx * hit.deep * (1 - mine); s.z -= kz * hit.deep * (1 - mine);
      } }
      if (t.pour > 0 && t.t > 0.25) { const n = Math.min(t.pour, Math.ceil((few ? 260 : 640) * dt)); t.pour -= n; qrot(v3, 0, body.q, 0, (R() - 0.5) * 0.7, 0.5, (R() - 0.5) * 0.3); stir.spill("popcorn", body.x[0] + v3[0], body.x[1] + v3[1], body.x[2] + v3[2], body.v[0] * 0.8 + (R() - 0.5) * 1.6, 1.9, body.v[2] * 0.8 + (R() - 0.5) * 1.6, n); }
      body.origin(O); t.o.position.set(O[0], O[1], O[2]); t.o.quaternion.set(body.q[0], body.q[1], body.q[2], body.q[3]); if (away(O[0], O[2]) < 34) stir.blob(body.x[0], body.x[1] - Math.min(0.3, t.size[0] * 0.4), body.x[2], Math.max(0.5, Math.max(t.size[0], t.size[1] * 0.7)));
      if (body.asleep && !t.done) { t.done = true; let a = 9, b = -9, e = 9, f = -9, top = 0; for (const d of body.m.dots) { qrot(v3, 0, body.q, 0, d[0] - body.m.mid[0], d[1] - body.m.mid[1], d[2] - body.m.mid[2]); a = Math.min(a, v3[0]); b = Math.max(b, v3[0]); e = Math.min(e, v3[2]); f = Math.max(f, v3[2]); top = Math.max(top, body.x[1] + v3[1]); } t.entry.splice(0, 5, body.x[0] + (a + b) / 2, body.x[2] + (e + f) / 2, ((b - a) / 2) * 0.82, ((f - e) / 2) * 0.82, Math.max(0.15, top - ground.height(body.x[0], body.x[2]))); } else if (!body.asleep && t.done) { t.done = false; t.entry[2] = t.entry[3] = t.entry[4] = 0; }
    }
    if (more.crash?.on) tick = clock + 1.8; if (clock > tick) { tick = clock + 0.8; const cam = ctx.camera; sight.setFromProjectionMatrix(whole.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); rubbish.sweep(unseen); for (const t of things) if (t.loose && t.t > 24 && unseen(t.body.x[0], t.body.x[2]) && unseen(t.home.x, t.home.z)) { stand(t); break; } }
  };
  // nothing may lie where the rider is getting up or where his scooter will stand
  stir.part = (x, z, r, dt) => { for (const t of things) { if (!t.loose) { if (t.mass < 50 && away(t.home.x, t.home.z) < 4 && Math.hypot(t.home.x - x, t.home.z - z) < r * 0.6 + Math.min(t.size[0], t.size[2]) * 0.5) { const d = Math.hypot(t.home.x - x, t.home.z - z) || 1; blow(t, (t.home.x - x) / d, (t.home.z - z) / d, 1.6, 0, false); } continue; } const { body } = t, dx = body.x[0] - x, dz = body.x[2] - z, d = Math.hypot(dx, dz) || 1, room = r + Math.min(0.55, t.reach); if (d >= room) continue; const by = Math.min(room - d, dt * 1.5); body.wake(); body.x[0] += (dx / d) * by; body.x[2] += (dz / d) * by; } };
  const sight = new T.Frustum(), whole = new T.Matrix4(), ball = new T.Sphere(new T.Vector3(), 2.2), unseen = (x: number, z: number) => { ball.center.set(x, 1, z); return away(x, z) > 14 && !sight.intersectsSphere(ball); };
  const stand = (t: Thing) => { t.loose = t.done = false; t.pour = 0; t.o.position.set(t.home.x, t.home.y, t.home.z); t.o.quaternion.set(t.home.q[0], t.home.q[1], t.home.q[2], t.home.q[3]); t.body.begin([t.home.x, t.home.y, t.home.z], t.home.q, [0, 0, 0], [0, 0, 0]); t.first.forEach((n, i) => (t.entry[i] = n)); if (t.kind === "balloons") { air.home(); green.air.visible = true; } };
  const reset = () => { for (const t of things) if (t.loose) stand(t); rubbish.reset(); };
  (window as unknown as { havoc: unknown }).havoc = { things, blow, rubbish, air };
  return { group, step, reset };
};
