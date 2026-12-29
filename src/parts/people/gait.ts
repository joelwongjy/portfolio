import type { Guest, Vehicle } from "./guests";
import { B, BONES, mirrored } from "./rig";
import type { Cast, Clip, Feet, Pose } from "./rig";
import steps from "./steps.json";
import { wrap } from "./walk";
import type { Agent, Group, Move, Sim } from "./walk";

/**
 * How the visitors move when nobody has hurt them: which way of walking is whose, the recorded steps they set off, stop and turn with,
 * who is speaking in a group, what they look at, and which leg they rest on. rig.ts keeps the feet where they were put down.
 */
type Self = {
  feet: Feet; stand: Clip; was: Clip | null; idle: number; last: number; fade: number;      // the last way of standing goes out while the next comes in
  side: number; hip: number; hipV: number; due: number;                       // which leg carries them
  eye: Agent | null; until: number; off: number; turnV: number; high: number; nodAt: number;
  rise: { at: "rise" | "up" | "down"; t: number; long: number } | null; bench: number; stride: Clip; sore: boolean;
};
type Talk = { who: number; till: number };
const mod = (v: number) => v - Math.floor(v);
const smooth = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
const table = steps as unknown as Record<string, { plant: number[]; beat: number }>;
const ONCE = { start: ["startM", "startF"], stop: ["stopM", "stopF"], turn: ["turnM", "turnF"], about: ["aboutF", "aboutF"] } as const;
const SPEAK = { M: ["talkM1", "talkM2"], F: ["talkF1", "talkF2"] }, HEAR = { M: ["listenM", "idleM2", "waitM", "idleM1"], F: ["listenF", "idleF2", "laugh", "idleF1"] }, LEISURE = { M: ["idleM1", "idleM2", "lookM", "waitM"], F: ["idleF1", "idleF2", "lookF", "waitF", "hairF"] };

/** The same movement under a name that says whose it is: the rest of the code reads man or woman out of the name. */
const named = (c: Clip, F: boolean): Clip => (/F\d?$/.test(c.name) === F ? c : { ...c, name: c.name + (F ? "F" : "M") });

export const gaits = (o: { clips: Record<string, Clip>; cast: Cast[]; guests: Guest[]; groups: Group[]; vehicles: Vehicle[]; low: boolean; sim: () => Sim; hurt: (i: number) => boolean; child: (a: Agent) => boolean }) => {
  const { clips, cast, guests, vehicles, low } = o;
  for (const c of Object.values(clips)) if (table[c.name]) Object.assign(c, table[c.name]);
  const full = Boolean(clips.startM), luck = (i: number, k: number) => mod(i * 0.618034 + k * 0.754878), woman = (g: Guest) => /F\d?$/.test(g.stride.name), flip = new Map<Clip, Clip>(), other = (c: Clip) => flip.get(c) ?? (flip.set(c, mirrored(c)), flip.get(c)!);
  const selves = guests.map((g, i): Self => ({ feet: { l: foot(), r: foot(), still: false }, stand: g.stand, was: null, idle: 0, last: 0, fade: 1, side: luck(i, 1) < 0.5 ? 1 : -1, hip: 0, hipV: 0, due: luck(i, 2) * 8, eye: null, until: luck(i, 3) * 3, off: 0, turnV: 0, high: 0, nodAt: 0, rise: null, bench: 8 + luck(i, 4) * 50, stride: g.stride, sore: false }));
  const index = new Map(guests.map((g, i) => [g, i])), mates = new Map<Group, Guest[]>(), talks = new Map<Group, Talk>();
  for (const g of guests) mates.set(g.agent.group, [...(mates.get(g.agent.group) ?? []), g]);

  // ---- whose walk is whose
  guests.forEach((g, i) => {
    if (g.act !== "walk") return;
    const c = cast[g.cast], F = woman(g), tall = (c.rest[1] / 0.92) * g.size, wants = g.agent.group.pace, k = luck(i, 5), free = !g.push && !g.hold && !g.kid;
    const near = (l: string[]) => l.filter((n) => clips[n]).sort((a, b) => Math.abs((clips[a].stride / clips[a].time) * tall - wants) - Math.abs((clips[b].stride / clips[b].time) * tall - wants));
    let list: string[] = [];
    if (free && c.old && k < 0.6) list = ["behind"];
    else if (free && g.look.heft > 0.036) list = ["heavy"];
    else if (free && !c.old && k < (F ? 0.14 : 0.36)) list = ["pockets"];
    else if (free && !c.old && k < (F ? 0.24 : 0.43) && wants < 0.92) list = ["folded"];
    else if (!g.push && !c.old && k > 0.84) list = ["plain"];
    const pick = near(list)[0]; if (pick) g.stride = named(clips[pick], F);
    if (luck(i, 6) < 0.45 && !g.skip) g.stride = other(g.stride);
    selves[i].stride = g.stride;
  });
  // nobody sets off in step with whoever walks beside them
  for (const l of mates.values()) l.forEach((g, n) => { g.phase = mod((g.stride.beat ?? 0) + luck(l.length, 7) + n * 0.19); });
  const beat = (g: Guest) => mod(g.phase - (g.stride.beat ?? 0));
  const apart = (g: Guest, l: Guest[], n: number, dt: number) => {
    let push = 0;
    for (let k = 0; k < l.length; k++) {
      if (k === n || l[k].agent === g.agent || l[k].act !== "walk") continue;
      const d = 2 * (beat(g) - beat(l[k])), e = (d - Math.round(d)) / 2;      // half a step apart is in step too, the other leg
      if (Math.abs(e) < 0.12) push += Math.min(1, 2 - Math.abs(e) / 0.06) * ((e || (n > k ? 1e-3 : -1e-3)) > 0 ? 1 : -1);
    }
    g.phase += Math.max(-1, Math.min(1, push)) * dt * 0.17;
  };

  // ---- setting off, stopping, turning round
  const tall = (g: Guest) => (cast[g.cast].rest[1] / 0.92) * g.size;
  const play = (g: Guest, kind: keyof typeof ONCE, over: boolean, turn = 0): Move | null => {
    const c0 = clips[ONCE[kind][woman(g) ? 1 : 0]]; if (!c0) return null;
    const clip = over ? other(c0) : c0, size = tall(g), pace = g.agent.group.pace, rate = Math.min(1.25, Math.max(0.85, pace / (clip.pace! * size))), ends = clip.go![clip.go!.length - 1];
    return { clip, t: 0, rate, far: pace / (clip.pace! * rate), warp: Math.abs(ends) > 0.5 ? turn / ends : 0, add: Math.abs(ends) > 0.5 ? 0 : turn, size, w: 0, out: false, x: 0, z: 0, yaw: 0, ends: kind === "stop" ? "stand" : "walk" };
  };
  const travel = (g: Guest, i: number, dt: number) => {
    const a = g.agent, group = a.group, able = full && a.far < (low ? 7 : 15) && !g.push && !a.rig && !a.fixed && g.act === "walk" && !a.hurt && !g.skip && a.alert <= 0 && !a.flee && !a.aside && !a.errand && !a.fall && !o.hurt(i);
    a.able = able;
    const m = a.move;
    if (m) {
      if (m.t >= 1 && !m.out) { m.out = true; if (m.ends === "walk") { g.blend = 1; g.phase = mod((g.stride.beat ?? 0) + m.clip.join!); } else g.blend = 0; }
      if (m.out && (m.w -= dt / 0.24) <= 0) a.move = undefined; else if (!m.out) m.w = Math.min(1, m.w + dt / 0.2);
      if (!m.out || !a.halt) return;
    }
    if (a.halt === "stop") {
      if (!able) { a.halt = "held"; return; }
      if (g.blend < 0.6 || a.speed < group.pace * 0.6) { if (a.speed < 0.15) a.halt = "held"; return; }
      const clip = clips[ONCE.stop[woman(g) ? 1 : 0]], b = beat(g), late = (j: number) => mod(b - j) < 0.09;
      const over = late(mod(clip.join! + 0.5)); if (over || late(clip.join!)) { const n = play(g, "stop", over); if (n) { a.move = n; a.halt = "held"; } }
    } else if (a.halt === "go") {
      if (!able) { a.halt = undefined; return; }
      const d = wrap(Math.atan2(group.hx, group.hz) - a.yaw), big = Math.abs(d), kind = big > 2.6 ? "about" : big > 1.2 ? "turn" : "start", c = clips[ONCE[kind][woman(g) ? 1 : 0]], ends = c.go![c.go!.length - 1];
      a.move = play(g, kind, kind === "start" ? luck(i, 8) < 0.5 : Math.sign(ends) !== Math.sign(d), d) ?? undefined; a.halt = undefined;
    }
  };

  // ---- standing about together
  const turns = (group: Group, l: Guest[], now: number) => {
    const spot = group.spot, chat = l.length > 1 && ((spot?.kind === "chat" && group.kind === "stand") || (group.kind === "walk" && group.wait > 0)); if (!chat || group.parked) { if (talks.size) talks.delete(group); return null; }
    let t = talks.get(group); if (!t) talks.set(group, (t = { who: Math.floor(luck(index.get(l[0])!, 9) * l.length), till: now + 1 + luck(l.length, now) * 4 }));
    if (now > t.till) {
      t.who = (t.who + 1 + Math.floor(Math.random() * (l.length - 1))) % l.length; t.till = now + 2.6 + Math.random() * 5;
      l.forEach((g, n) => {
        const i = index.get(g)!; if (g.hold || g.act === "sit" || g.kid || o.hurt(i) || g.agent.fall || g.agent.errand) return;
        const s = woman(g) ? "F" : "M", from = n === t!.who ? SPEAK[s] : HEAR[s]; if (from.includes(g.stand.name) && (n !== t!.who || Math.random() < 0.7)) return;
        const next = clips[from[Math.floor(Math.random() * from.length)]]; if (next) { g.stand = next; g.idle = Math.random(); }
      });
    }
    return l[t.who];
  };
  /** the sight they would turn their head for: whoever speaks, whoever passes close by, a friend, or nothing much */
  const notice = (g: Guest, i: number, s: Self, speaker: Guest | null, now: number) => {
    const a = g.agent, l = mates.get(a.group)!; s.until = now + 0.9 + Math.random() * (g.act === "walk" ? 2.4 : 3.6);
    if (speaker && speaker !== g && Math.random() < 0.75) { s.eye = speaker.agent; return; }
    if (speaker === g || Math.random() < 0.3) { const m = l[Math.floor(Math.random() * l.length)]; if (m && m.agent !== a) { s.eye = m.agent; return; } }
    s.eye = null; s.off = (Math.random() - 0.5) * (g.act === "walk" ? 0.7 : 1.3);
    if (Math.random() < 0.35) { s.off *= 0.2; return; }
    let best = 7;
    for (const b of o.sim().agents) { if (b.group === a.group) continue; const dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) > 7 || Math.abs(dz) > 7) continue; const d = Math.hypot(dx, dz) + (b.speed > 0.3 ? 0 : 2.5) + Math.random(); if (d < best && Math.abs(wrap(Math.atan2(dx, dz) - a.yaw)) < 1.35) { best = d; s.eye = b; } }
    void i;
  };

  const seated = (g: Guest, i: number, s: Self, dt: number) => {
    // off the bench for a stretch now and then, and down again
    const a = g.agent, sort = woman(g) ? "F" : "M", up = clips["rise" + sort], down = clips["down" + sort];
    if (!full || !up || g.kid || g.role !== "bench" || g.hold || cast[g.cast].child) return;
    if (!s.rise) { if ((s.bench -= dt) < 0) { s.bench = 28 + Math.random() * 50; if (a.far < 26 && a.far > 2.2 && !a.fall && !o.hurt(i)) s.rise = { at: "rise", t: 0, long: up.time }; } return; }
    if (a.fall || o.hurt(i) || a.group.parked) { s.rise = null; return; }
    const r = s.rise; r.t += dt; if (r.t < r.long) return;
    if (r.at === "rise") { s.rise = { at: "up", t: 0, long: 5 + Math.random() * 6 }; g.idle = Math.random() * 0.5; } else if (r.at === "up") s.rise = { at: "down", t: 0, long: down.time }; else s.rise = null;
  };

  /** Before the crowd is moved on: who steps off, who stops, who is speaking. */
  const update = (dt: number, now: number) => {
    for (const [group, l] of mates) {
      if (group.parked || group.fade <= 0) { for (const g of l) { g.agent.move = undefined; g.agent.halt = undefined; selves[index.get(g)!].rise = null; } continue; }
      const speaker = turns(group, l, now);
      for (let n = 0; n < l.length; n++) {
        const g = l[n], i = index.get(g)!, s = selves[i];
        travel(g, i, dt);
        if (g.act === "walk" && g.blend > 0.5 && !g.agent.move) apart(g, l, n, dt);
        if (g.act === "sit") seated(g, i, s, dt);
        // whoever was hurt limps the way somebody hurt does
        const sore = Boolean(g.agent.hurt) && full && !g.push && g.act === "walk"; if (sore !== s.sore) { if (sore) s.stride = g.stride; const b = beat(g); g.stride = sore ? clips[woman(g) ? "soreF" : "soreM"] : s.stride; g.phase = mod(b + (g.stride.beat ?? 0)); s.sore = sore; }
        if (now > s.until) notice(g, i, s, speaker, now);
        if (speaker && speaker !== g && now > s.nodAt) s.nodAt = now + 2.5 + Math.random() * 7;
        if (g.stand !== s.stand) { s.was = s.stand; s.idle = s.last; s.stand = g.stand; s.fade = 0; }
        s.last = g.idle;
        if (s.fade < 1) { s.fade = Math.min(1, s.fade + dt / 0.55); if (s.was) s.idle += dt / s.was.time; }
      }
    }
  };
  /** which way the head goes while nothing in particular calls for it; the angle from straight ahead */
  const gaze = (g: Guest, i: number, x: number, z: number, yaw: number) => { const s = selves[i], e = s.eye; if (!e) return s.off; const to = wrap(Math.atan2(e.x - x, e.z - z) - yaw); return Math.abs(to) > 1.9 ? 0 : Math.max(-1.05, Math.min(1.05, to)); };
  /** a head has weight: it starts and stops */
  const swing = (g: Guest, i: number, to: number, dt: number) => { const s = selves[i], w = g.glance > 0 ? 9 : 6.5, h = Math.min(dt, 0.05); s.turnV += (w * w * (to - g.turn) - 2 * w * 0.95 * s.turnV) * h; g.turn += s.turnV * h; };

  /** what is left of a walk that is slower than it was recorded: shorter steps and fewer of them, half and half */
  const share = (v: number, nat: number) => { const k = v / nat; return k >= 1 ? 1 : k < 0.12 ? smooth(k / 0.12) * 0.35 : Math.sqrt(k); };

  /** The pose of somebody who walks, stands or sits, after index.ts has set the ordinary things. */
  const dress = (g: Guest, i: number, p: Pose, dt: number, now: number, d: number, fresh: boolean) => {
    const a = g.agent, s = selves[i], m = a.move, near = d < 16;
    p.c = null; p.whole = p.turns = false; p.feet = null; p.shift = p.liftL = p.liftR = 0; p.dt = dt;
    if (fresh) { loose(s.feet); s.was = null; s.fade = 1; }
    if (g.act === "sit" && s.rise) { perched(g, s, p); if (near && s.rise.at === "up") { p.feet = s.feet; s.feet.still = true; plant(p, 1, 1); } else loose(s.feet); return; }
    if (g.act !== "walk" && g.act !== "stand") { loose(s.feet); return; }
    if (m && m.w > 0) { p.c = m.clip; p.pc = Math.min(1, m.t); p.cMix = smooth(m.w) * (m.far < 1 ? 0.55 + 0.45 * m.far : 1); }
    else if (s.was && s.fade < 1 && g.blend < 0.6) { p.c = s.was; p.pc = s.idle; p.cMix = 1 - smooth(s.fade); }
    if (s.nodAt - now < 0.9 && s.nodAt > now && !g.hold && near) p.nod += 0.09 * Math.max(0, Math.sin((s.nodAt - now) * 14)) * smooth((s.nodAt - now) * 4);
    if (!near || a.fall || o.hurt(i)) { loose(s.feet); return; }
    const still = g.blend < 0.3 && !(m && !m.out);
    if (still && a.speed < 0.1 && g.role !== "lean") {
      if (now > s.due) { s.due = now + 4 + Math.random() * 9; s.side = -s.side * (0.35 + Math.random() * 0.65 > 0.5 ? 1 : 0.45); if (Math.abs(s.side) < 0.4) s.side = Math.random() < 0.5 ? 1 : -1; }
    }
    { const h = Math.min(dt, 0.05), to = still && a.speed < 0.1 && g.role !== "lean" ? s.side * 0.032 : 0; s.hipV += (30 * (to - s.hip) - 10.4 * s.hipV) * h; s.hip += s.hipV * h; }
    p.shift = s.hip * g.size; p.tilt -= s.hip * 1.5;
    p.feet = s.feet; s.feet.still = still;
    if (still) {     // the leg they are not resting on goes first
      plant(p, 1, 1); if (g.blend < 0.04 && a.speed < 0.05 && !m && g.stride.plant) g.phase = g.stride.plant[s.side > 0 ? 3 : 1];
    }
    else if (m && !m.out) { const f = m.clip.feet!, n = f.length / 2, k = Math.min(n - 1, Math.round(Math.min(1, m.t) * (n - 1))); plant(p, f[k], f[n + k]); }
    else { const q = g.skip ? clips.skip.plant : g.stride.plant; if (!q) { p.feet = null; return; } const at = mod(g.phase); plant(p, mod(at - q[0]) <= mod(q[1] - q[0]) ? 1 : 0, mod(at - q[2]) <= mod(q[3] - q[2]) ? 1 : 0); p.liftL = clearance(at, q[1], q[0], g); p.liftR = clearance(at, q[3], q[2], g); }
  };
  /** half a step is half as high, and would drag: the foot in the air is picked up that much more */
  const clearance = (at: number, from: number, to: number, g: Guest) => { const long = mod(to - from), u = mod(at - from) / long; return u >= 1 || g.blend > 0.97 ? 0 : Math.sin(Math.PI * u) * 0.05 * g.size * Math.min(1, (1 - g.blend) * 2.2) * Math.min(1, g.blend * 4); };
  const plant = (p: Pose, l: number, r: number) => { p.plantL = l; p.plantR = r; };
  const loose = (f: Feet) => { f.down = 0; f.l.on = f.r.on = false; f.l.step = f.r.step = -1; f.l.ox = f.l.oz = f.l.oa = f.r.ox = f.r.oz = f.r.oa = 0; };
  const perched = (g: Guest, s: Self, p: Pose) => {
    const r = s.rise!, sort = woman(g) ? "F" : "M", up = clips["rise" + sort], down = clips["down" + sort], k = cast[g.cast].rest[1] * g.size, ends = (c: Clip, f: number, n: number) => c.root[f * 3 + n], out = (ends(up, up.frames - 1, 2) / 0.91) * k, [fx, fz] = [Math.sin(p.yaw), Math.cos(p.yaw)], floor = p.y;
    const seat = p.seat! + 0.1 * g.size - floor;
    if (r.at === "up") {
      const F = sort === "F"; p.a = clips[F ? "idleF1" : "idleM1"]; p.x += fx * out; p.z += fz * out; p.seat = null; const q = smooth(r.t / 0.4), e = smooth((r.long - r.t) / 0.4);
      if (q < 1) { p.c = up; p.pc = 1; p.cMix = 1 - q; } else if (e < 1) { p.c = down; p.pc = 0; p.cMix = 1 - e; }
      p.turns = true;
      return;
    }
    const c = r.at === "rise" ? up : down, u = Math.min(1, r.t / r.long), f = Math.min(c.frames - 1, Math.round(u * (c.frames - 1))), y = ends(c, f, 1), low0 = r.at === "rise" ? ends(c, 0, 1) : ends(c, c.frames - 1, 1), high = c.hip, h = smooth((y - low0) / (high - low0));
    p.c = c; p.pc = u; p.whole = true; p.cMix = r.at === "rise" ? smooth(r.t / 0.35) : 1 - smooth((r.t - r.long + 0.35) / 0.35); p.seat = null;
    // down on the seat the bench decides how high they are, up on their feet the ground does
    p.bob += (seat - (low0 / c.hip) * k) * (1 - h);
    if (r.at === "down") { const back = (-ends(c, c.frames - 1, 2) / 0.91) * k, w = smooth(u * 1.6); p.x += fx * (out + (back - out) * w); p.z += fz * (out + (back - out) * w); }
    p.look *= h; p.slump *= h;
  };
  void vehicles; void B; void BONES;
  return { update, dress, gaze, swing, share, beat, selves };
};
const foot = () => ({ on: false, x: 0, z: 0, a: 0, ox: 0, oz: 0, oa: 0, step: -1, fx: 0, fz: 0, fa: 0 });
export type Gaits = ReturnType<typeof gaits>;
