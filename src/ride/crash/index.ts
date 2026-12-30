import * as T from "three";

import { stir } from "../fall";
import { clamp, qbasis, qmix, qnorm, qrot, smooth, wrap } from "../fall/maths";
import { muscles } from "../fall/muscle";
import { noises } from "../fall/noise";
import { Ragdoll, type Mover, type World } from "../fall/ragdoll";
import { grounded, rise, type Rise } from "../fall/rise";
import { C, capture, frame, mix, stance } from "../fall/skeleton";
import type { BuildExtra, Contact } from "../hooks";
import type { Box, Crash } from "../model";
import { BONES } from "../rider/look";
import { BACK } from "../scooter";
import { stands } from "../stands";
import { again, type Again, type Place } from "./again";
import { body } from "./body";
import { shot } from "./shot";
import { spill } from "./spill";
import { BLOCKS, Loose, SCOOTER } from "./wreck";

/**
 * The rider's own fall. A hard enough blow stops the scooter but not him: from that very frame he is a falling body and the scooter a loose one.
 * When both have come to rest he gets up, limps over, heaves it onto its wheels, climbs on and rides away. Any key after he has come to rest hurries him.
 * While nothing has gone wrong this module does nothing at all.
 */
const FACE = 3.7, SIDE = 3.3, KERB = 4.1; // metres a second straight into the thing; below this it is a bump and a wobble

// from one direction to another by the shortest arc
const arc = (o: Float64Array, i: number, a: Float64Array, j: number, b: Float64Array, l: number, t: number) => { const d = clamp(a[j] * b[l] + a[j + 1] * b[l + 1] + a[j + 2] * b[l + 2], -1, 1), w = Math.acos(d), s = Math.sin(w), p = s < 1e-3 ? 1 - t : Math.sin((1 - t) * w) / s, q = s < 1e-3 ? t : Math.sin(t * w) / s; for (let m = 0; m < 3; m++) o[i + m] = a[j + m] * p + b[l + m] * q; };

export const build: BuildExtra = ({ ctx, model, rider, ground, place: area, boxes = [], pace, shake }) => {
  const { rig, bones, ride, look, shapes, rows } = rider.parts, half = BONES * 16, B = body(rig, bones), { k } = B, { s, more } = model, road = ctx.parts.road as unknown as { height: World["height"]; kerbDistance: World["kerb"] }, height = road.height;
  const noise = noises(() => ctx.bus?.() ?? null), f = frame(), past = frame(), now = stance(), other = stance(), live = frame(), doll = new Ragdoll(k, false), hold = new Float32Array(24), R = Math.random;
  const world: World = { height, kerb: road.kerbDistance, mover: null, solids: stands(ctx, boxes, area.solids) };
  /** how much stands in the way of somebody thrown from (x, z) by (a, b) */
  const inWay = (x: number, z: number, a: number, b: number) => { let bad = 0; for (let i = 1; i <= 6; i++) { const X = x + (a * i) / 6, Z = z + (b * i) / 6; for (const o of world.solids) if (Math.abs(X - o[0]) < o[2] + 0.42 && Math.abs(Z - o[1]) < o[3] + 0.42) bad += 1 / i; } return bad; };
  const aside = (x: number) => clamp((x - ctx.camera.position.x) * 0.25, -0.8, 0.8), wreck = new Loose(SCOOTER, (force, x, z, dot) => { if (heard < 0.05) return; heard = 0; noise.hit(Math.min(8, force * 1.6), aside(x)); if (force > 1.1 && dot > 3) noise.scrape(aside(x)); if (force > 1) stir.dust(x, z, force); });
  const loot = spill(shapes.load, rig.extra.LOAD, 78, (x) => noise.clatter("tote", 3, aside(x), 2)), picture = shot(ctx, world.solids);
  const mover: Mover = { x: 0, y: 0, z: 0, heading: 0, vx: 0, vz: 0, spin: 0, boxes: BLOCKS, turn: wreck.q, roll: [0, 0, 0] }; world.mover = mover;
  let state: "off" | "fly" | "again" = "off", fresh = false, t = 0, lie = 0, seat = 0, clock = 0, rate = 1, want = 1, hurried = false, landed = false, heard = 0, scuff = 0, stopped = 9, hopeful = 0, up: Rise | null = null, plan: Again | null = null, quick = 1, fromUp = 0, spin = [0, 0, 0, 0], spinning = [0, 0, 0, 0], stepped = 0, armed = false, lain = 0, dropped = false, count = 0, over = 1;
  const blow = { kind: "face" as Parameters<Crash["hit"]>[0], nx: 0, nz: 0, vx: 0, vz: 0, box: null as Box | null }, aimed = { x: 0, y: 0, z: 0, a: 0, b: 0, c: 0 }, W = new T.Matrix4(), D = new T.Matrix4(), m4 = new T.Matrix4(), m5 = new T.Matrix4(), v = new T.Vector3(), q = new T.Quaternion(), one = new T.Vector3(1, 1, 1), e = new T.Euler(), P = new Float64Array(3) as Float64Array, Q = new Float64Array(4), V = new Float64Array(6), focus = new T.Vector3();
  const trunk = new Float64Array(12), swing = new Float64Array(18), reach = [0, 0, 0, 0], place = (o: Place) => W.compose(v.set(o.x, o.y, o.z), q.set(o.q[0], o.q[1], o.q[2], o.q[3]), one), rest: Place = { x: 0, y: 0, z: 0, q: new Float64Array(4) };

  const crash: Crash = {
    on: false,
    hit(kind, nx, nz, speed, box) {
      { // from any direction: square on is over the front, a glancing blow is off to the side
        const vx = -Math.sin(more.course) * s.speed, vz = -Math.cos(more.course) * s.speed, S = Math.hypot(vx, vz), into = -(vx * nx + vz * nz); if (kind !== "kerb" && S > 0.1) { kind = into > S * 0.62 ? "face" : "side"; speed = into; } }
      if (hopeful > 0 || more.mode !== "ride" || speed < (kind === "face" ? FACE : kind === "side" ? SIDE : KERB)) return false;
      Object.assign(blow, { kind, nx, nz, vx: -Math.sin(more.course) * s.speed, vz: -Math.cos(more.course) * s.speed, box }); crash.on = fresh = true; count++; s.speed = 0; return true;
    },
    step(dt, w) {
      const go = 1 - Math.exp(-dt * 6); s.speed = 0; s.steer -= s.steer * go; s.lean -= s.lean * go; s.rush -= s.rush * go; s.look -= s.look * go; s.bump = 0; s.horn -= s.horn * go; s.wave = 0; more.parked = false;
      // a key still held from before the crash is not a wish to get up at once; a new one is, or one held on and on
      const asked = Math.abs(w.steer) > 0.3 || w.boost; if (!asked) armed = true;
      if (state === "again" && !hurried && clock > 0.1 && asked && (armed || (lain += dt) > 0.8)) { hurried = true; want = 1.5; } // he can be hurried, not wound forward
      if (state === "again") model.settle(0);
    },
  };
  more.crash = crash;
  const length = () => fromUp + plan!.total;

  // ---- the blow: his speed is his own; what he hits turns it aside over the next tenth of a second
  const begin = (dt: number) => {
    const { kind, nx, vx, vz, box } = blow, S = Math.hypot(vx, vz), fx = vx / S, fz = vz / S; B.live(ride.body, f); B.was(rows, half, past); let jump = 0; for (let m = 0; m < 3; m++) jump = Math.max(jump, Math.abs(f.p[m] - past.p[m])); if (dt <= 0 || jump > 0.8) for (let b = 0; b < 23; b++) { past.p[b * 3] = f.p[b * 3] - vx * dt; past.p[b * 3 + 2] = f.p[b * 3 + 2] - vz * dt; }
    for (let b = 0; b < 23; b++) { past.p[b * 3] += vx * dt; past.p[b * 3 + 2] += vz * dt; }
    doll.seize(f, dt > 0 ? past : null, dt, 0, 0); doll.shove(vx, 0, vz); B.seize(f); hold.fill(0);
    const { nz } = blow; let open = -Math.sign(f.p[3]) || 1, gx = 0, gz = 0, high = 2;
    if (kind === "face" && box) { // out past whichever corner is open, more to the side the squarer the blow
      const across = Math.abs(nz) > Math.abs(nx), off = across ? f.p[3] - box.x : f.p[5] - box.z, wide = across ? box.w : box.l; open = Math.abs(off) > wide * 0.45 ? Math.sign(off) : (across && -Math.sign(box.x)) || Math.sign(off) || 1; const gap = clamp(wide + 0.4 - off * open, 0.35, 1.6), a = Math.atan2(gap, 0.62), out = open * Math.sin(a) * (1.25 + S * 0.34), on = Math.cos(a) * (1.25 + S * 0.4); gx = across ? out : -Math.sign(nx) * on; gz = across ? -Math.sign(nz) * on : out; high = 2.1 + S * 0.06;
    } else if (kind === "side" || (kind === "face" && !box)) { const into = -(vx * nx + vz * nz), tx = vx + nx * into, tz = vz + nz * into; gx = nx * (1.5 + into * 0.22) + tx * 0.5; gz = nz * (1.5 + into * 0.22) + tz * 0.5; high = 1.8; }
    else { gx = vx * 0.72; gz = vz * 0.55; high = 1.9; }
    { // where he will come down there should be room for him: turned, and shortened, until there is
      const G = Math.hypot(gx, gz), at0 = Math.atan2(gx, gz), far = 0.55 + G * 0.35; let best = 9, a = at0, g = G; for (const turn of [0, 0.25, -0.25, 0.5, -0.5, 0.8, -0.8, 1.15, -1.15]) for (const l of [1, 0.6]) { const q = at0 + turn, w = inWay(f.p[3], f.p[5], Math.sin(q) * far * l, Math.cos(q) * far * l) + Math.abs(turn) * 0.25 + (1 - l) * 0.5; if (w < best - 1e-6) { best = w; a = q; g = G * l; } } gx = Math.sin(a) * g; gz = Math.cos(a) * g; }
    // over it goes: tipped the way he is thrown, half turned so that a shoulder or a hip comes down first
    const g = Math.hypot(gx, gz) || 1, tx = gz / g, tz = -gx / g, tip = 1.5 + 0.22 * S, twist = (R() < 0.5 ? -1 : 1) * (1.2 + R() * 1.6); Object.assign(aimed, { x: gx, y: high, z: gz, a: tx * tip + (gx / g) * twist * 0.7, b: twist, c: tz * tip + (gz / g) * twist * 0.7 });
    ride.ground.decompose(v, q, one); one.set(1, 1, 1); const cs = Math.cos(s.heading), sn = Math.sin(s.heading), across = gx * cs - gz * sn, lean = Math.abs(across) > 0.35 ? Math.sign(across) : kind === "kerb" ? -(Math.sign(nx * cs - nz * sn) || 1) : open, roll = -lean * (3.9 + R() * 0.7), nose = kind === "face" ? -1.5 - S * 0.06 : -0.7, yaw = kind === "face" ? -open * (1 + R()) * 0.9 : -lean * 0.5 + (R() - 0.5);
    // nose down about its own axle, over about the way it points
    wreck.begin([v.x, v.y, v.z], [q.x, q.y, q.z, q.w], kind === "face" ? [Math.abs(fz) * open * S * 0.08 - fx * S * 0.2, 0.9, Math.abs(fx) * open * S * 0.08 - fz * S * 0.2] : [nx * 0.6 + (vx - nx * (vx * nx + vz * nz)) * 0.3, kind === "side" ? 0.7 : 0.8, nz * 0.6 + (vz - nz * (vx * nx + vz * nz)) * 0.3], [cs * nose + sn * roll, yaw, -sn * nose + cs * roll]);
    spinning = [0, 1, 2, 3].map((i) => (-S / 0.127) * (i < 2 ? 0.25 + R() * 0.3 : 0.8 + R() * 0.4)); spin = [0, 0, 0, 0];
    over = Math.sign(roll); loot.let(ride.bones.LOAD, [gx * 0.55, 2, gz * 0.55], S);
    state = "fly"; t = lie = seat = clock = scuff = stepped = 0; stopped = 0; landed = dropped = hurried = armed = false; lain = 0; rate = want = 1; up = null; plan = null; shadow.visible = false; picture.begin(f, vx, vz); shake(0.35 + S * 0.06); noise.hit(S, aside(s.x)); noise.scrape(aside(s.x)); noise.yelp(false, aside(s.x), 1.5, 0.3); stir.dust(s.x + fx * 0.8, s.z + fz * 0.8, S * 0.5);
  };
  // caught between the scooter and the street he slips free; nothing may throw him higher or further than the blow did
  const tame = () => {
    if (t < 0.18) return; let x = 0, y = 0, z = 0; for (let b = 0; b < 5; b++) { x += doll.v[b * 3] / 5; y += doll.v[b * 3 + 1] / 5; z += doll.v[b * 3 + 2] / 5; }
    const most = Math.max(0.5, aimed.y + 0.5 - 9.81 * (t - 0.17)), far = Math.hypot(aimed.x, aimed.z) + 0.25, s = Math.hypot(x, z), k = s > far ? far / s - 1 : 0; if (y > most || k) doll.shove(x * k, Math.min(0, most - y), z * k);
  };
  const fly = (dt: number) => {
    const shove = Math.min(1, dt * 24) * smooth(0.17, 0.05, t), hang = smooth(0.09, 0.02, t);
    if (shove > 0) { let ax = 0, ay = 0, az = 0; for (let b = 0; b < 3; b++) { ax += doll.v[b * 3] / 3; ay += doll.v[b * 3 + 1] / 3; az += doll.v[b * 3 + 2] / 3; } doll.shove((aimed.x - ax) * shove, (aimed.y - ay) * shove, (aimed.z - az) * shove, 0, 4); for (const b of [10, 13]) doll.shove((aimed.x - ax) * shove * 0.7, (aimed.y - ay) * shove, (aimed.z - az) * shove * 0.7, b, b + 1); const u = dt / 0.13; doll.fling(0, 0, 0, aimed.a * u * smooth(0.17, 0.1, t), aimed.b * u * smooth(0.17, 0.1, t), aimed.c * u * smooth(0.17, 0.1, t)); }
    // the hands are the last to know: they are still holding on to something that has stopped
    if (hang > 0) for (const b of [6, 9]) { const u = 1 - Math.exp(-dt * 30 * hang); doll.v[b * 3] -= (doll.v[b * 3] - wreck.v[0]) * u; doll.v[b * 3 + 1] -= (doll.v[b * 3 + 1] - wreck.v[1]) * u; doll.v[b * 3 + 2] -= (doll.v[b * 3 + 2] - wreck.v[2]) * u; }
    // a scooter this narrow never stays up after that
    if (t < 1.6) { qrot(V, 0, wreck.q, 0, 0, 1, 0); if (V[1] > 0.3) { const tilt = V[1]; qrot(V, 0, wreck.q, 0, 1, 0, 0); if (Math.abs(V[1]) > 0.3) over = Math.sign(V[1]); qrot(V, 0, wreck.q, 0, 0, 0, 1); const u = over * dt * (tilt > 0.7 ? 27 : 13) * smooth(0.04, 0.14, t), n = V[0] * wreck.w[0] + V[1] * wreck.w[1] + V[2] * wreck.w[2]; if (n * over < 5) { for (let m = 0; m < 3; m++) wreck.w[m] += V[m] * u; // on the ground it goes over about its lower wheels
      if (wreck.x[1] - height(wreck.x[0], wreck.x[2]) < 0.5) { const a = V[0] * u, b = V[1] * u, c = V[2] * u; qrot(V, 0, wreck.q, 0, over * 0.246, 0.34, 0); wreck.v[0] += b * V[2] - c * V[1]; wreck.v[1] += c * V[0] - a * V[2]; wreck.v[2] += a * V[1] - b * V[0]; } } } }
    wreck.origin(P); qrot(V, 0, wreck.q, 0, ...SCOOTER.mid); const [a, b, c] = wreck.w; Object.assign(mover, { x: P[0], y: P[1], z: P[2], vx: wreck.v[0] - (b * V[2] - c * V[1]), vz: wreck.v[2] - (a * V[1] - b * V[0]), spin: b }); mover.roll![0] = a; mover.roll![2] = c;
    const was = doll.landed, vy = doll.v[7]; muscles(doll, { seed: 1 + count * 3.7, hard: 1, sharp: 0.6 }, height(doll.x[0], doll.x[2])); doll.run(dt, world); noise.body(doll, aside(doll.x[0]), 1.5); tame(); doll.give(f); B.grips[0] = B.grips[1] = smooth(0.12, 0.03, t) * 0.8 + 0.12;
    if (!was && doll.landed) { const hard = Math.min(6, Math.abs(vy) + 1.5); noise.land(hard, aside(doll.x[0]), 1.5); if (!landed) { noise.oof(false, aside(doll.x[0]), 1.5, 0.4); shake(0.25); } landed = true; stir.dust(doll.x[0], doll.x[2], hard + 1); }
    const sp = Math.hypot(doll.v[0], doll.v[2]); stir.bump(doll.x[0], doll.x[2], doll.v[0], doll.v[2]); scuff += dt; if (scuff > 0.11 && ((landed && doll.x[1] - height(doll.x[0], doll.x[2]) < 0.35 && sp > 1.3) || wreck.slide > 1.4)) { scuff = 0; if (landed && sp > 1.3) stir.dust(doll.x[0], doll.x[2], 0.6); if (wreck.slide > 1.4) { stir.dust(wreck.x[0], wreck.x[2], 0.8); noise.scrape(aside(wreck.x[0])); } }
    if ((landed || t > 1.9) && t > 0.8 && (doll.calm > 0.1 || (sp < 0.35 && Math.abs(doll.w[0]) + Math.abs(doll.w[1]) + Math.abs(doll.w[2]) < 1.6) || t > 2.3)) lie += dt; else lie = 0; if (lie > 0.15 && (wreck.asleep || t > 2.8)) settle();
  };
  // ---- everything has stopped: work out how he gets up, where the scooter will stand, and the way there
  const settle = () => {
    capture(k, f, now); wreck.asleep = true;
    // elbows and knees start from where they are
    [[8, 9, 10], [12, 13, 14], [15, 16, 17], [19, 20, 21]].forEach(([a, b, c], i) => { const g = f.p, l: number[] = [0, 1, 2].map((m) => g[c * 3 + m] - g[a * 3 + m]), n = Math.hypot(...l), r = [0, 1, 2].map((m) => g[b * 3 + m] - g[a * 3 + m]), d = (l[0] * r[0] + l[1] * r[1] + l[2] * r[2]) / (n * n), w = r.map((v2, m) => v2 - l[m] * d), h = Math.hypot(...w); for (let m = 0; m < 3; m++) hold[12 + i * 3 + m] = h > 0.02 ? w[m] / h : 0; }); wreck.origin(P); rest.x = P[0]; rest.y = P[1]; rest.z = P[2]; rest.q.set(wreck.q);
    const r = doll.dots.reduce((a, d, i) => { if (d.b === 3) a.head += doll.rub[i] * 2; else if (d.b > 9) a[d.b < 13 ? "l" : "r"] += doll.rub[i]; return a; }, { head: 0, l: 0, r: 0 }), hurt = r.l > r.r ? 0 : 1;
    up = rise(k, now, height, count * 2.3 + 0.4, r.head > Math.max(r.l, r.r) ? "head" : "hip", 0.05); quick = clamp(up.track.long / 2.05, 1.15, 2);
    other.c.set(up.track.keys[1].c); grounded(k, other, past, new Float32Array(24), 1, height); // how each hand lies from its shoulder now, and how it will on the ground
    for (let e = 0; e < 2; e++) { const o = e * 9, s1 = (8 + e * 4) * 3, h = s1 + 6, A = [0, 1, 2].map((m) => f.p[h + m] - f.p[s1 + m]), Z = [0, 1, 2].map((m) => past.p[h + m] - past.p[s1 + m]), la = Math.hypot(...A) || 1, lb = Math.hypot(...Z) || 1; const N = now.c, X = C.chestUp, F = C.chestFore, q0 = e ? -0.5 : 0.5, dot = [0, 1, 2].reduce((s1a, m) => s1a + (A[m] * Z[m]) / la / lb, 0), M = [0, 1, 2].map((m) => A[m] / la + Z[m] / lb + (1 - dot) * (0.86 * N[F + m] + q0 * (N[X + ((m + 1) % 3)] * N[F + ((m + 2) % 3)] - N[X + ((m + 2) % 3)] * N[F + ((m + 1) % 3)]))), lm = Math.hypot(...M) || 1; for (let m = 0; m < 3; m++) { swing[o + m] = A[m] / la; swing[o + 3 + m] = M[m] / lm; swing[o + 6 + m] = Z[m] / lb; } reach[e * 2] = la; reach[e * 2 + 1] = lb; }
    qrot(V, 0, wreck.q, 0, 0, 0, -1); let heading = Math.hypot(V[0], V[2]) > 0.3 ? Math.atan2(-V[0], -V[2]) : s.heading; qrot(V, 0, wreck.q, 0, 0, 0.1, -BACK); let x = P[0] + V[0], z = P[2] + V[2];
    for (let i = 0; i < 12; i++) { // somewhere he can ride away from
      const d = ground.kerb(x, z); if (Math.abs(d) < 0.45) { const e = 0.1, gx = ground.kerb(x + e, z) - ground.kerb(x - e, z), gz = ground.kerb(x, z + e) - ground.kerb(x, z - e), g = Math.hypot(gx, gz) || 1, by = d > -0.12 ? 0.46 - d : -0.46 - d; x += (gx / g) * by; z += (gz / g) * by; } // all in the road, or all on the pavement
      const near = (ex: number, a: number) => Math.abs(Math.cos(heading)) * ex + Math.abs(Math.sin(heading)) * a, wx = near(0.55, 0.8), wz = near(0.8, 0.55);
      for (const b of world.solids) { if (b[4] < 0.3 || Math.abs(x - b[0]) > b[2] + 1 || Math.abs(z - b[1]) > b[3] + 1) continue; const px = x - b[0], pz = z - b[1], dx = Math.abs(px) - b[2] - wx, dz = Math.abs(pz) - b[3] - wz; if (dx < 0 && dz < 0) { if (dx > dz) x -= (Math.sign(px) || 1) * dx; else z -= (Math.sign(pz) || 1) * dz; } }
    }
    for (const b of boxes) if (Math.abs(x - b.x) < b.w + 0.45 && z > b.z && z - b.z < b.l + 4) { const e = b.x > 0 ? 0.36 : -0.36; if (Math.abs(wrap(heading)) < 0.4) heading = e; }
    { const far = Math.hypot(x - P[0] - V[0], z - P[2] - V[2]); if (far > 1.6) { x = P[0] + V[0] + ((x - P[0] - V[0]) / far) * 1.6; z = P[2] + V[2] + ((z - P[2] - V[2]) / far) * 1.6; } }
    Object.assign(s, { x, z, heading }); Object.assign(more, { course: heading, drift: 0, twist: 0, sway: 0, swing: 0, lift: 0, side: 0, turn: 0, wobble: 0, aside: 0, jolt: 0 }); model.settle(0);
    q.setFromEuler(e.set(s.pitch, s.heading, s.roll, "YXZ")); v.set(0, 0, BACK).applyQuaternion(q); const to: Place = { x: s.x + v.x, y: s.y + v.y, z: s.z + v.z, q: Float64Array.from([q.x, q.y, q.z, q.w]) };
    const c = up.track.keys[up.track.keys.length - 1].c, foot = (i: number) => ({ x: c[C.foot + i], y: c[C.foot + i + 1], z: c[C.foot + i + 2], yaw: Math.atan2(c[C.footFore + i], c[C.footFore + i + 2]) }); up.yaw = Math.atan2(c[C.hipFore], c[C.hipFore + 2]);
    qnorm(wreck.q, 0); plan = again(k, rig, { feet: [foot(0), foot(3)], hip: [c[0], c[1], c[2]], yaw: up.yaw }, rest, to, s.heading, ride.bars.elements, height, hurt, world.solids);
    lie = 0.36; fromUp = lie + up.track.long / quick - 0.32; clock = 0; state = "again";
  };
  const recover = (dt: number) => {
    rate += (want - rate) * (1 - Math.exp(-dt * 9)); const step = dt * rate, was = clock; clock += step; const a = (clock - lie) * quick, u = clock - fromUp, w = smooth(0, 0.32, u);
    if (u < 0.32 && up) { up.track.at(clamp(a, 0, up.track.long), now.c); const g = Math.max(0, 1 - Math.max(0, a) / 0.6); for (let b = 0; b < 92; b++) now.o[b] = up.first.o[b] * g + (b % 4 === 3 ? 1 - g : 0); now.c[1] += Math.sin(clock * 5) * 0.004 * smooth(0, 0.5, clock); }
    if (u > 0) {
      const fists = plan!.solve(u, other.c); if (w < 1) mix(now, now, other, w); else { now.c.set(other.c); now.o.set(other.o); } B.grips[0] = 0.12 + (fists[0] - 0.12) * w; B.grips[1] = 0.12 + (fists[1] - 0.12) * w;
      while (stepped < plan!.plants.length && u > plan!.plants[stepped]) { if (rate < 1.6) noise.land(0.5, aside(now.c[0]), 3); stepped++; } if (!dropped && u > plan!.dropped) { dropped = true; noise.hit(2.4, aside(rest.x)); shake(0.12); } if (was - fromUp < plan!.heaving[0] + 0.1 && u >= plan!.heaving[0] + 0.1) noise.oof(false, aside(rest.x), 3, 0.7);
      place(plan!.pose(u));
    } else { B.grips[0] = B.grips[1] = 0.12; place(rest); }
    if (u < 0.6) {
      // a trunk that has far to turn turns by the shortest way, and no faster than a body can
      [C.hipUp, C.chestUp, C.headUp].forEach((i, n) => { const c = now.c, y = Math.hypot(c[i], c[i + 1], c[i + 2]) || 1, Y = [c[i] / y, c[i + 1] / y, c[i + 2] / y], d = c[i + 3] * Y[0] + c[i + 4] * Y[1] + c[i + 5] * Y[2], z = [0, 1, 2].map((m) => c[i + 3 + m] - Y[m] * d), l = Math.hypot(...z) || 1, Z = z.map((v2) => v2 / l), o = n * 4; qbasis(Q, 0, Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0], Y[0], Y[1], Y[2], Z[0], Z[1], Z[2]); qnorm(Q, 0);
        const free = 7 + 90 * smooth(0, 0.5, u) ** 2; if (clock > step) { const near = Math.min(1, Math.abs(Q[0] * trunk[o] + Q[1] * trunk[o + 1] + Q[2] * trunk[o + 2] + Q[3] * trunk[o + 3])), turn = 2 * Math.acos(near); qmix(trunk, o, trunk, o, Q, 0, Math.min(1, (step * free) / (turn + 1e-6))); } else for (let m = 0; m < 4; m++) trunk[o + m] = Q[m]; qrot(V, 0, trunk, o, 0, 1, 0); qrot(V, 3, trunk, o, 0, 0, 1); for (let m = 0; m < 6; m++) c[i + m] = V[m]; });
      // hands leave the place where they lay by swinging round their shoulders, so that they never pass through them
      const s0 = clamp(a / up!.track.keys[1].t, 0, 1), away = smooth(1, 0.5, s0); if (away > 0) for (let e = 0; e < 2; e++) {
        const o = e * 9, s1 = (8 + e * 4) * 3, i = C.hand + e * 3, c = now.c, h = smooth(0, 1, s0), r = reach[e * 2] + (reach[e * 2 + 1] - reach[e * 2]) * h; arc(V, 0, swing, o, swing, o + 3, h); arc(V, 3, swing, o + 3, swing, o + 6, h); arc(P, 0, V, 0, V, 3, h);
        const x = f.p[s1] + P[0] * r, z = f.p[s1 + 2] + P[2] * r, y = Math.max(f.p[s1 + 1] + P[1] * r, height(x, z) + 0.05); c[i] += (x - c[i]) * away; c[i + 1] += (y - c[i + 1]) * away; c[i + 2] += (z - c[i + 2]) * away;
      }
    }
    grounded(k, now, f, hold, Math.max(step, 1e-3), height);
    seat = u > 0 ? smooth(plan!.home, plan!.total, u) : 0; if (u >= plan!.total) finish();
  };
  const finish = () => { state = "off"; crash.on = false; hopeful = 2.2; seat = 1; shadow.visible = true; more.calm = 0.5; more.wobble = 0.25; for (const b of boxes) if (Math.abs(wrap(s.heading)) < 0.5 && Math.abs(s.x - b.x) < b.w + 0.5 && s.z > b.z && s.z - b.z < b.l + 5) more.aside = (Math.sign(-b.x) || 1) * 1.9; };
  const shadow = ctx.scene.getObjectByName("ride/contact") ?? new T.Object3D(), wheels = ["FL", "FR", "RL", "RR"].map((n) => rig.extra[n]), blur = rider.group.getObjectByName("smear")!, own = Object.entries(rig.extra);

  rider.hold = (dt) => {
    if (hopeful > 0) hopeful -= dt; loot.step(dt, world, rows, half); if (!crash.on) return;
    if (fresh) { begin(dt); fresh = false; } heard += dt;
    if (state === "fly") { t += dt; if (dt > 0) { wreck.run(dt, world); fly(dt); } if (state as string === "fly") { wreck.origin(P); place(Object.assign(rest, { x: P[0], y: P[1], z: P[2], q: wreck.q })); } else place(rest); if (state as string === "fly") rest.q = Float64Array.from(wreck.q); }
    else if (dt > 0) { t += dt; recover(dt); }
    // the scooter, wherever it is
    D.copy(ride.ground).invert().premultiply(W); if (state !== "off") for (const [n, i] of own) { m4.multiplyMatrices(D, ride.bones[n]); const w = wheels.indexOf(i); if (w >= 0) { spin[w] += spinning[w] * dt; spinning[w] *= Math.exp(-dt * (0.75 + 1.4 * smooth(0.4, 0, Math.abs(wreck.q[3])) + (state === "again" && clock > fromUp ? 5 : 0))); m4.multiply(m5.makeRotationX(spin[w])); } m4.toArray(rows, i * 16); }
    { const fast = smooth(4, 26, Math.max(...spinning.map(Math.abs))); look.shared.uBlur.value = fast; blur.visible = fast > 0.01; }
    const w = seat; if (state !== "off" || w < 1) { if (w > 0) B.live(ride.body, live); B.write(f, rows, state === "fly" ? Math.exp(-t * 9) : 0, w); }
    // clothes: hanging as they do on somebody upright, or as they do on somebody seated
    const c = look.shared.uPose.value, own1 = (state === "fly" ? smooth(0, 0.3, t) : 1) * (1 - w), tall = B.tall(f), out = B.out(f) * tall; for (let i = 0; i < c.length; i++) c[i] *= 1 - own1; c[0] += own1 * (1 - tall); c[6] += own1 * (tall - out); c[7] += own1 * out;
    look.frames.needsUpdate = true; rider.chest.set(f.p[15], f.p[16], f.p[17]);
  };

  const step = (c: Contact) => {
    stopped += c.real; if (crash.on && stopped < 0.27 && !ctx.calm) pace.scale = stopped < 0.05 ? 0.1 : 0.42;
    if (crash.on && state !== "off") {
      if (t > 0.18 && !told) { told = true; stir.watch(f.p[3], f.p[5], 9); }
      for (const [b, w] of [[1, 0.62], [5, 0.6], [6, 0.34], [16, 0.3], [20, 0.3], [17, 0.28], [21, 0.28], [9, 0.22], [13, 0.22]] as const) stir.blob(f.p[b * 3], f.p[b * 3 + 1] - 0.05, f.p[b * 3 + 2], w);
      for (const [x, y, z, w] of [[-0.25, 0.06, -0.8, 0.34], [0.25, 0.06, -0.8, 0.34], [-0.25, 0.06, 0.06, 0.34], [0.25, 0.06, 0.06, 0.34], [0, 0.2, -0.3, 0.9], [0, 0.6, 0, 0.6], [0, 0.85, -0.6, 0.45]]) { v.set(x, y, z).applyMatrix4(W); stir.blob(v.x, v.y - 0.05, v.z, w); }
      v.set(0, 0.45, -0.35).applyMatrix4(W); focus.set(f.p[3], f.p[4], f.p[5]);
      if (c.dt > 0 && (landed || state === "again")) { stir.part(focus.x, focus.z, 0.75, c.dt); stir.part(v.x, v.z, 0.95, c.dt); stir.part(s.x, s.z, 1.0, c.dt); }
    } else told = false;
    picture.step(c, crash.on && state !== "off" ? { x: focus.x, y: focus.y, z: focus.z, wx: v.x, wy: v.y, wz: v.z, part: state === "fly" ? 0 : clock < fromUp ? 1 : clock - fromUp < plan!.heaving[1] ? 2 : 3, left: state === "again" ? (length() - clock) / rate : 9 } : null);
  };
  let told = false;
  const reset = () => { state = "off"; crash.on = fresh = false; hopeful = 0; seat = 0; stopped = 9; shadow.visible = true; loot.reset(); picture.reset(); };
  (window as unknown as { crash: unknown }).crash = { hold, doll, wreck, crash, world, get state() { return state; }, get plan() { return plan; }, get up() { return up; }, get clock() { return clock; }, get fromUp() { return fromUp; }, get lie() { return lie; }, f, now, B, W, picture, loot, blow, height, k, get rate() { return rate; } };
  return { step, reset };
};
