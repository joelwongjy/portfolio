import * as T from "three";

import { random } from "../../core/tools";
import type { Prop } from "./props";
import type { Cast, Clip } from "./rig";
import { EDGES } from "./net";
import type { Agent, Group } from "./walk";

export type Hold = "phone" | "cup" | "cone" | "popcorn" | "tote";
export type Look = {
  top: string; topKind: number; topMix: number; low: string; lowMix: number; shoe: string; shoeMix: number; hair: string; hairMix: number; skin: [number, number, number];
  hem: number; sleeve: number; heft: number; hat: Prop | null; hatColour: string; shades: boolean; pack: string | null; sling: string | null;
};
export type Act = "walk" | "stand" | "sit" | "kerb" | "drive";
export type Role = "" | "chat" | "alone" | "taker" | "subject" | "look" | "lean" | "bench" | "kerb" | "staff" | "table" | "ledge" | "queue";
export type Guest = {
  cast: number; size: number; look: Look; agent: Agent; off: number; act: Act; stand: Clip; stride: Clip; hold: Hold | null; holdClip: Clip | null; row: number; phase: number; idle: number; seat: number; board: number;
  hand: Guest | null; handSide: 1 | -1; push: boolean; mood: number; next: number; glance: number; turn: number; wave: number; waves: boolean; nods: boolean; skip: boolean; watch: Agent | null; kid: boolean; blend: number;
  gear: Hold | null; role: Role; slump: number; tilt: number; snap: boolean; smile: number;
};
export type Vehicle = { kind: "stroller" | "chair" | "scooter"; agent: Agent; off: number; row: number; colour: string; second: string; roll: number; x: number; y: number; z: number; pitch: number };

const TOPS = ["#2b2d31", "#2d3440", "#28344a", "#33435c", "#3f6f9e", "#c23f34", "#c99a3f", "#c4c1b9", "#d2cfc8", "#dad6cc", "#8d8f91", "#6a6d71", "#4b4e53", "#5f7486", "#97a6b2", "#7b8672", "#5b5c4c", "#7f8c7a", "#41584a", "#9c8558", "#5f3a40", "#8f8a9b", "#48605f", "#8c4f3e", "#aeb4b0", "#8a4e49", "#e4e2dc", "#e4e2dc", "#3d8d97", "#c65a52", "#2f74b8", "#b23a3c", "#d58a92"];
const LOWS = ["#475a70", "#5d7084", "#2e3848", "#232427", "#232427", "#2b2d30", "#8a7d65", "#66686b", "#50533f", "#53667a", "#a89f8b", "#37424f"];
const SHOES = ["#d0cdc6", "#d0cdc6", "#2a2a2c", "#77777a", "#7d6248", "#39445a", "#c9c6c0"];
const HAIR = ["#1d1713", "#2b1f18", "#3f2c1f", "#5b412c", "#7a5a3a", "#33231a", "#141212", "#54352a", "#6b3a26", "#8f6d47", "#4a3a30", "#251a16"];
// long trousers only: their ankles were scanned inside a flared leg
const HEAVY: Record<string, number> = { m204: 5, m004: 5, f015: 3.5, m006: 2, m300: 6, m002: 1.5 };
const SKIRTS = ["f002", "f022", "f202", "cf011", "f012"];
const FULL = ["f003", "f013", "f019", "m001"];
const BAGS = ["#2b2d31", "#4a5360", "#75705f", "#6a3a37", "#3d4a41", "#8b8478", "#3a4766", "#a08a78"];
const HATS = ["#3a4252", "#b9b1a0", "#2b2c2f", "#7c6a52", "#8a4a44", "#77858f", "#d2ccc0", "#5c6650", "#b98a3f", "#2f5f6c", "#c9a3a0", "#e6e2d8"];

export function populate(cast: Cast[], clips: Record<string, Clip>, low: boolean) {
  const rand = random(90417);
  const pick = <A>(list: A[]): A => list[Math.floor(rand() * list.length)];
  const guests: Guest[] = [];
  const groups: Group[] = [];
  const vehicles: Vehicle[] = [];
  const bags: { x: number; z: number; yaw: number; colour: string; group: Group; on: boolean }[] = [];
  const kinds = new Int16Array(9);
  const most = [99, 8, 9, 4, 6, 7, 9, 5, 0];
  const used = new Int16Array(cast.length);
  const by = (n: string) => cast.findIndex((c) => c.name === n);
  const staffM = by("m015");
  const staffF = by("f019");
  const pool = {
    man: cast.map((c, i) => i).filter((i) => !cast[i].female && !cast[i].child && i !== staffM),
    woman: cast.map((c, i) => i).filter((i) => cast[i].female && !cast[i].child),
    kid: cast.map((c, i) => i).filter((i) => cast[i].child),
    old: cast.map((c, i) => i).filter((i) => cast[i].old && i !== staffM),
  };
  if (!pool.kid.length) pool.kid = pool.woman;
  if (!pool.old.length) pool.old = pool.man;
  type Sort = keyof typeof pool | "any" | "staffM" | "staffF";
  const choose = (sort: Sort, mates: Agent[], act: Act) => {
    if (sort === "staffM") return Math.max(0, staffM);
    if (sort === "staffF") return staffF;
    const list = sort === "any" ? (rand() < 0.52 ? pool.woman : pool.man) : pool[sort];
    let [best, score] = [list[0], Infinity];
    for (const c of list) {
      let s = used[c] * 1.6 + rand() * 1.2 + (cast[c].old ? 0.9 : 0) + (cast[c].one ? 5 : 0) + (HEAVY[cast[c].name] ?? 0);
      if (act === "sit" && SKIRTS.includes(cast[c].name)) s += 60;
      if (guests.some((g) => g.cast === c && mates.includes(g.agent))) s += 30;
      if (s < score) [best, score] = [c, s];
    }
    used[best]++;
    return best;
  };
  const dress = (ci: number, mates: Agent[], staff: boolean): Look => {
    const c = cast[ci];
    const near = guests.filter((g) => mates.includes(g.agent)).map((g) => g.look);
    const fresh = (list: string[], key: "top" | "low") => {
      for (let i = 0; i < 9; i++) {
        const v = pick(list);
        if (!near.some((n) => n[key] === v)) return v;
      }
      return pick(list);
    };
    const jacket = ["m004", "m007", "f015", "m006", "m015"].includes(c.name);
    const own = ["m002", "f022", "m300", "m004"].includes(c.name);
    const tone = rand();
    const dark = c.skin[0] < 0.36;
    const shift = dark ? 0.85 + rand() * 0.4 : tone < 0.3 ? 1 + rand() * 0.06 : tone < 0.62 ? 0.8 + rand() * 0.14 : tone < 0.86 ? 0.6 + rand() * 0.16 : 0.3 + rand() * 0.14;
    const pale = shift > 0.76 || dark;
    const blond = ["f001", "m019", "cf001", "f006", "f019", "f015"].includes(c.name);
    const deep = !dark && shift < 0.5 && !blond && !c.old;
    const k = blond && shift < 0.8 ? 0.94 : deep ? shift : Math.max(shift, 0.62);
    const bulky = ["f022", "m006", "m300"].includes(c.name) || c.scarf || c.cap || c.name === "m204";
    const hatted = !bulky && !staff && rand() < (c.child ? 0.4 : 0.42);
    const hem = c.hem < 1 || c.one || staff || c.old || FULL.includes(c.name) ? 1 : c.child ? (rand() < 0.6 ? 0.54 : 1) : rand() < (c.female ? 0.5 : 0.56) ? (c.female ? pick([0.34, 0.4, 0.52, 0.74]) : pick([0.5, 0.54])) : 1;
    const sleeve0 = c.sleeve < 1 || c.one || jacket ? 1 : rand() < 0.68 ? pick([0.36, 0.42, 0.46]) : 1, sleeve = (guests.length * 0.618) % 1 < 0.4 ? sleeve0 : 1;
    const bag = staff ? 1 : rand();
    let print = staff || c.one || own || jacket ? 0 : pick([0, 0, 0, 0, 0, 0, 1, 2, 3, 4, 5, 6, 6, 7]);
    if (print > 4) print = 0;
    if (print >= 5 && ["m019", "m017", "cm012"].includes(c.name)) print = 0;
    if (kinds[print] >= most[print] * (low ? 0.4 : 1) || near.some((n) => print > 0 && n.topKind === print)) print = 0;
    kinds[print]++;
    const look: Look = {
      top: staff ? (ci === staffM ? "#5d2529" : "#2f4a40") : c.scarf ? pick(["#6f7a68", "#59606e", "#8a7468", "#a59c88"]) : fresh(TOPS, "top"),
      topKind: print,
      topMix: own ? 0.35 : 0.98,
      low: staff ? "#2b2b2f" : fresh(LOWS, "low"), lowMix: 0.98,
      shoe: staff ? "#1f1d1c" : pick(SHOES), shoeMix: c.child || rand() < 0.75 ? 0.9 : 0,
      hair: c.scarf ? pick(["#8e8478", "#5a4b52", "#a39a90", "#4d5a66"]) : c.old && c.name !== "m012" ? "#8d8983" : pick(deep || c.name === "f022" ? HAIR.slice(0, 2) : HAIR), hairMix: c.name === "m012" || c.name === "m007" ? -1 : c.scarf ? 0.95 : blond ? (rand() < 0.3 ? 0.4 : 0) : c.old ? 0.5 : 0.85,
      skin: [k * 0.97, Math.pow(k, 1.05), Math.pow(k, 1.1) * 1.05],
      hem, sleeve, heft: c.child ? rand() * 0.012 : Math.max(-0.006, (rand() ** 1.7) * 0.062 - 0.006),
      hat: staff ? "boater" : hatted ? pick<Prop>(c.child ? ["cap", "cap", "bucket"] : c.female ? ["straw", "straw", "cap", "bucket", "fedora", "skimmer", "visor", "fedora"] : ["cap", "cap", "cap", "straw", "bucket", "fedora", "fedora", "visor"]) : null,
      hatColour: staff ? "#5d2529" : pick(HATS), shades: !staff && !c.child && c.name !== "f015" && rand() < 0.36,
      pack: !c.scarf && bag < (c.child ? 0.25 : 0.33) ? pick(BAGS) : null, sling: !c.child && bag > 0.7 && bag < 0.92 ? pick(BAGS) : null,
    };
    return look;
  };

  const group = (kind: Group["kind"], o: Partial<Group> = {}): Group => {
    const g: Group = { kind, agents: [], pace: 0.9, seed: rand() * 9, wide: 0.6, rig: false, x: 0, z: 0, hx: 0, hz: 1, edge: EDGES[0], s: 0, dir: 1, off: 0, lane: 0, side: 0, file: 0, still: false, spot: null, fade: 0, leaving: false, parked: true, wait: 0, ...o };
    groups.push(g);
    return g;
  };
  const agent = (g: Group, o: Partial<Agent> = {}): Agent => {
    const a: Agent = { x: 0, z: 0, yaw: 0, vx: 0, vz: 0, r: 0.3, pace: Math.max(1, g.pace), group: g, lat: 0, back: 0, order: g.agents.length, hx: 0, hz: 0, hyaw: 0, dx: 0, dz: 0, alert: 0, fixed: false, rig: false, speed: 0, far: 0, ...o };
    g.agents.push(a);
    return a;
  };
  const named = (...n: string[]) => n.map((x) => clips[x]);
  const guest = (a: Agent, sort: Sort, act: Act, o: Partial<Guest> = {}): Guest => {
    const ci = choose(sort, a.group.agents, act);
    const c = cast[ci];
    const F = c.female || c.child;
    const staff = sort === "staffM" || sort === "staffF";
    const size = c.child ? 0.72 + rand() * 0.28 : c.old ? 0.94 + rand() * 0.04 : (c.female ? 0.93 : 0.95) + rand() * 0.085;
    const wants = a.group.pace / (size * (c.rest[1] / 0.92));
    const strides = (c.old ? named(F ? "slowF" : "slowM") : F ? named("walkF1", "walkF3", "strollF1", "strollF1", "slowF", "walkF2") : named("walkM1", "strollM1", "slowM", "walkM2", "walkM1", "walkM3")).map((s) => [Math.abs(s.stride / s.time - wants) + rand() * 0.3, s] as const).sort((x, y) => x[0] - y[0]);
    const g: Guest = {
      cast: ci, size, look: dress(ci, a.group.agents, staff), agent: a, off: 0, act, stand: pick(F ? named("idleF1", "idleF2", "lookF", "waitF", "hairF") : named("idleM1", "idleM2", "lookM", "waitM")), stride: strides[0][1],
      hold: null, holdClip: null, row: guests.length, phase: rand(), idle: rand(), seat: 0, board: 0.8, hand: null, handSide: 1, push: false, mood: rand() * 9, next: rand() * 6, glance: 0, turn: 0, wave: 0, waves: c.child && rand() < 0.55, nods: staff || (!c.child && rand() < 0.22), skip: false, watch: null, kid: c.child, blend: 0,
      gear: null, role: "", slump: staff ? 0.02 : c.old ? 0.2 + rand() * 0.1 : 0.04 + rand() * 0.2, tilt: (rand() - 0.5) * 0.1, snap: true, smile: rand(), ...o,
    };
    if (act === "walk" && !g.push && !g.kid) {
      const t = rand();
      if (t < 0.13) Object.assign(g, { gear: "phone", holdClip: clips[F ? "textF" : "textM"] });
      else if (t < 0.24) Object.assign(g, { gear: "cup", holdClip: clips[F ? "drinkF" : "drinkM"] });
      else if (t < 0.29) Object.assign(g, { gear: "cone", holdClip: clips[F ? "drinkF" : "drinkM"] });
      else if (t < 0.35 && !g.look.pack) g.gear = "tote";
      else if (t < 0.4) Object.assign(g, { gear: "popcorn", holdClip: clips[F ? "drinkF" : "drinkM"] });
      g.hold = g.gear;
    }
    if (g.push) g.look.sling = null;
    guests.push(g);
    return g;
  };

  const walkers = (n: number, kind: string) => {
    const pace = kind === "stroller" || kind === "elder" || kind === "chair" ? 0.68 + rand() * 0.18 : kind === "solo" ? 0.95 + rand() * 0.3 : 0.74 + rand() * 0.28;
    const slots: { lat: number; back: number; sort: Sort; kid?: number }[] = [];
    if (kind === "solo") slots.push({ lat: 0, back: 0, sort: "any" });
    else if (kind === "elder") slots.push({ lat: -0.3, back: 0, sort: "old" }, { lat: 0.32, back: 0.05, sort: "any" });
    else if (kind === "couple") slots.push({ lat: -0.31, back: 0, sort: rand() < 0.8 ? "man" : "woman" }, { lat: 0.31, back: 0.06, sort: "woman" });
    else if (kind === "family") slots.push({ lat: -0.62, back: 0, sort: "man" }, { lat: -0.08, back: 0.04, sort: "kid", kid: 0 }, { lat: 0.72, back: 0.35, sort: "woman" });
    else if (kind === "friends") for (let i = 0; i < n; i++) slots.push({ lat: ((i % 3) - 1) * 0.68 + rand() * 0.12, back: Math.floor(i / 3) * 1.05 + rand() * 0.3, sort: i % 4 === 3 ? "man" : rand() < 0.7 ? "woman" : "man" });
    else if (kind === "stroller") slots.push({ lat: 0.85, back: 0.2, sort: rand() < 0.5 ? "man" : "woman" }, { lat: 0.33, back: 0.35, sort: "kid", kid: 0 });
    else if (kind === "chair") slots.push({ lat: 0.95, back: 0.1, sort: "woman" });
    const wide = kind === "solo" ? 0.6 : kind === "couple" || kind === "elder" ? 1.25 : 2;
    const rig = ["stroller", "chair", "self", "drive"].includes(kind);
    const g = group("walk", { pace, wide, rig });
    let adult: Guest | null = null;
    if (rig) {
      const lat = kind === "stroller" || kind === "chair" ? -0.1 : 0;
      const a = agent(g, { r: kind === "self" || kind === "drive" ? 0.48 : 0.62, rig: true, lat });
      const colour = pick(kind === "drive" ? ["#5b6f86", "#7a2f2c", "#3c4a40"] : ["#3f4753", "#5a5f55", "#7a4a45", "#40566a", "#2f3033", "#8b8375"]);
      vehicles.push({ kind: kind === "stroller" ? "stroller" : kind === "drive" ? "scooter" : "chair", agent: a, off: kind === "self" || kind === "drive" ? 0 : 0.42, row: 0, colour, second: pick(BAGS), roll: 0, x: 0, y: 0, z: 0, pitch: 0 });
      if (kind === "stroller" || kind === "chair") adult = guest(a, kind === "chair" ? "man" : rand() < 0.6 ? "woman" : "man", "walk", { push: true, off: kind === "stroller" ? -0.42 : -0.44 });
      if (kind === "stroller") {
        const t = guest(a, "kid", "sit", { off: 0.4, seat: 0.5, stand: clips.sitF1 });
        Object.assign(t, { size: 0.6, waves: true });
        Object.assign(t.look, { hat: null, pack: null, shades: false });
      }
      if (kind === "chair") guest(a, "old", "sit", { off: 0.42, seat: 0.5, stand: clips.sitF2 }).look.pack = null;
      const other = vehicles.filter((v) => v.kind === (kind === "drive" ? "scooter" : "chair")).length > (kind === "drive" ? 1 : 2);
      if (kind === "self") guest(a, other ? "man" : "woman", "sit", { seat: 0.5, stand: clips.sitF2 }).look.pack = null;
      if (kind === "drive") guest(a, other ? "woman" : "man", "drive", { off: -0.2, seat: 0.6, stand: clips.sitM1 }).look.pack = null;
    }
    for (const s of slots) {
      const a = agent(g, { lat: s.lat, back: s.back, r: s.sort === "kid" ? 0.24 : 0.3 });
      const p = guest(a, s.sort, "walk");
      if (s.kid !== undefined) {
        const mate = kind === "family" ? guests[guests.length - 2] : adult;
        if (kind === "family" && mate) {
          p.hand = mate;
          mate.hold = mate.gear = null;
          mate.holdClip = null;
          if (p.look.pack && rand() < 0.5) p.look.pack = null;
        } else p.skip = rand() < 0.6;
      }
      if (!s.kid && kind !== "solo") p.watch = g.agents[0] === a ? null : g.agents[0];
    }
  };
  const standers = (n: number, kid: boolean) => {
    const g = group("stand");
    for (let i = 0; i < n; i++) {
      const sort: Sort = kid && i === n - 1 ? "kid" : "any";
      const p = guest(agent(g, { r: sort === "kid" ? 0.24 : 0.3 }), sort, "stand");
      const t = rand();
      if (!i && n > 2) p.look.pack = null;
      p.gear = p.kid ? null : i === 0 && (n > 2 || t < 0.6) ? "phone" : t < 0.12 ? "phone" : t < 0.24 ? "cup" : t < 0.3 ? "cone" : t < 0.36 ? "popcorn" : null;
    }
  };
  const sitters = (n: number) => {
    const g = group("sit");
    for (let i = 0; i < n; i++) {
      const p = guest(agent(g, { fixed: true, r: 0.42 }), i > 0 && rand() < 0.4 ? "kid" : "any", "sit");
      const t = rand();
      p.look.pack = null;
      p.gear = p.kid ? null : t < 0.36 ? "phone" : t < 0.46 ? "cup" : t < 0.54 ? "cone" : t < 0.6 ? "popcorn" : null;
    }
    if (rand() < 0.5) bags.push({ x: 0, z: 0, yaw: 0, colour: pick(BAGS), group: g, on: false });
  };

  for (const s of (low ? ["staffM"] : ["staffM", "staffF", "staffM", "staffF"]) as Sort[]) guest(agent(group("staff")), s, "stand", { role: "staff" });
  for (const k of low ? ["drive"] : ["drive", "chair", "self", "drive", "self"]) walkers(1, k);
  for (const n of low ? [4, 1, 2, 2] : [5, 4, 4, 4, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1]) standers(n, n > 2 && rand() < 0.6);
  for (const n of low ? [1, 2] : [2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1]) sitters(n);
  const order = ["couple", "family", "solo", "stroller", "friends", "couple", "family", "solo", "friends", "elder", "couple", "stroller", "family", "solo", "couple", "friends"];
  const full = low ? 30 : 148;
  for (let i = 0; guests.length < full; i++) walkers(3 + Math.floor(rand() * 2.4), full - guests.length < 5 ? "solo" : order[i % order.length]);
  // those who sit on the rides: ordinary visitors, kept back from the paths until a ride throws them off
  const riders: Guest[] = [];
  for (let i = 0; i < (low ? 0 : 12); i++) { const g = group("walk", { pace: 1, wide: 0.6 }); g.ride = true; const p = guest(agent(g, { lat: 0, back: 0, r: 0.3 }), i % 2 ? "woman" : "man", "walk"); p.look.pack = p.look.sling = null; p.gear = p.hold = null; p.holdClip = null; riders.push(p); }
  guests.forEach((g, i) => (g.row = i));
  const party = group("staff"), crew = (["staffM", "woman", "man", "old", "woman", "man", "woman", "man", "woman", "man", "woman", "man", "woman", "old", "man", "woman", "man", "woman", "man", "old", "woman"] as Sort[]).slice(0, low ? 4 : 21).map((sort) => { const p = guest(agent(party), sort, "stand"); p.look.pack = p.look.sling = null; p.stand = p.stride.name.includes("F") ? clips.sitF1 : clips.sitM1; return p; });
  const watch = (["man", "woman", "man"] as Sort[]).slice(0, low ? 2 : 3).map((sort, i) => {
    const p = guest(agent(party), sort, "stand"), fit = cast.map((_, k) => k).filter((k) => !cast[k].child && !cast[k].old && !cast[k].one && !cast[k].scarf && !cast[k].cap && cast[k].hem >= 1 && cast[k].female === (sort === "woman") && !["m300", "m002", "m004", "f022", "m015", "f019"].includes(cast[k].name));
    p.cast = fit[(i * 3 + 1) % fit.length];
    Object.assign(p.look, { top: "#1f2c4a", topKind: 0, topMix: 0.98, low: "#17181c", lowMix: 0.98, shoe: "#151517", shoeMix: 0.95, hem: 1, sleeve: cast[p.cast].sleeve < 1 ? 1 : 0.42, hat: "cap", hatColour: "#141a2b", shades: i !== 1, pack: null, sling: null, heft: 0.015 + i * 0.012 });
    return p;
  });
  guests.length -= crew.length + watch.length;
  groups.pop();
  return { guests, groups, vehicles, bags, crew, watch, riders };
}

export function play(p: Guest, role: Role, clips: Record<string, Clip>, rand: () => number) {
  const F = p.kid || /F\d?$/.test(p.stride.name);
  const pick = (...n: string[]) => clips[n[Math.floor(rand() * n.length)]];
  const sip = clips[F ? "drinkF" : "drinkM"];
  const food = p.gear && p.gear !== "phone" ? p.gear : null;
  Object.assign(p, { role, hold: null, holdClip: null, watch: null, act: "stand", seat: 0, idle: rand() });
  if (role === "chat") {
    p.stand = p.kid ? pick("lookF", "idleF2", "waitF") : F ? pick("talkF1", "talkF2", "listenF", "laugh", "bagF") : pick("talkM1", "talkM2", "listenM", "idleM2");
    if (p.gear === "phone" && rand() < 0.3) Object.assign(p, { stand: clips[F ? "textF" : "textM"], hold: "phone" });
  } else if (role === "alone") {
    p.stand = p.gear === "phone" ? clips[F ? "textF" : "textM"] : rand() < 0.3 ? clips.call : F ? pick("lookF", "waitF", "hairF") : pick("lookM", "waitM", "idleM2");
    if (p.gear === "phone") p.hold = "phone";
  } else if (role === "taker") Object.assign(p, { stand: clips[F ? "photoF" : "photoM"], hold: "phone" });
  else if (role === "subject") p.stand = F ? pick("laugh", "bagF", "idleF1", "idleF2") : pick("idleM1", "idleM2", "waitM");
  else if (role === "look" || role === "lean") p.stand = F ? pick("idleF1", "waitF", "lookF") : pick("idleM1", "waitM", "lookM");
  else if (role === "queue") {
    p.stand = p.gear === "phone" && rand() < 0.6 ? clips[F ? "textF" : "textM"] : F ? pick("waitF", "idleF1", "lookF", "bagF", "listenF") : pick("waitM", "idleM1", "idleM2", "lookM");
    if (p.stand.name.startsWith("text")) p.hold = "phone";
  } else if (role === "staff") p.stand = clips[F ? "idleF2" : "idleM2"];
  else {
    p.stand = F ? pick("sitF1", "sitF2") : pick("sitM1", "sitM2");
    Object.assign(p, { act: role === "kerb" ? "kerb" : "sit", seat: role === "kerb" ? 0.02 : role === "table" ? 0.46 : 0.45, hold: p.gear });
    if (p.gear === "phone") p.holdClip = clips[F ? "textF" : "textM"];
  }
  if (food && (role === "chat" || role === "alone" || role === "look")) Object.assign(p, { stand: sip, hold: food });
  else if (food && p.act !== "stand") p.holdClip = sip;
}

export const linear = (hex: string) => {
  const c = new T.Color(hex);
  return [c.r, c.g, c.b] as const;
};
