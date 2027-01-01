import * as T from "three";

import { HUB_FOUNTAINS } from "../../core/castle-plan";
import { LOTS } from "../../core/plan";
import type { Control } from "../../core/rides";
import { LOW } from "../../core/low";
import { cave } from "../../core/cave";
import type { Build, Ctx, Solid } from "../../core/types";
import { makeCue } from "./cue";
import { makeFoot } from "./foot";
import type { Act } from "./foot";
import { adopt } from "./front";
import { listen } from "./input";
import { keep, recall } from "./keep";
import { hullOf, SCOOTER } from "./hull";
import { motion } from "../../core/motion";
import { makeLens } from "./lens";
import { makeRelief } from "./relief";
import { makeMap } from "./map";
import { makeMoment } from "./moment";
import { makePrint } from "./print";
import { advance, BASE, contact, penetration } from "./ride";
import type { Drive } from "./ride";
import { makeSound, TUNES } from "./sound";
import { LATER, ROUND, STOPS } from "./words";
import { readWorld } from "./world";
import type { World } from "./world";
import type { Hero } from "../people/hero";

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const FALLS = [[33.4, -246.2], [180.3, -279.9]], WHEEL = [61.3, -172.6], TERRACE = [163, -204], PONDS = [[9.5, -231], [-9.5, -231]];
// By the low sun the camera rides low and beside, so whoever rides stands dark against the light.
// Whoever runs a ride looks down over it from one side, with the passengers in view. `ahead` puts the middle of the picture that far in front of the desk.
type Over = { up: number; far: number; low: number; lead: number; ahead: number; clear: () => boolean };
const over = (up: number, far: number, low: number, lead: number, ahead: number): Over => ({ up, far, low, lead, ahead, clear: () => true });
const DESKS = /\.(desk|cups)$/, DESK = over(2, 9, -0.22, 0.4, 2), OVER: Record<string, Over> = { "spins.cups": over(1.2, 9, 0.02, 0.95, 6), "spins.desk": over(2.8, 13.5, -0.1, 0.6, 6), "carousel.desk": over(0.4, 9.3, 0.14, -0.24, 2.5) };
const GOLD: Record<string, { up: number; far: number; side: number; low: number; lead: number }> = {
  "mover.seat": { up: 0.02, far: 3.5, side: -1.5, low: 0.0, lead: -0.12 },
  "monorail.driver": { up: 0.5, far: 9.5, side: 3.3, low: 0.05, lead: 0.1 },
};
type Panel = { kind: "shop" | "map"; id: string; el: HTMLElement; show?: () => void };
type Call = (...args: unknown[]) => unknown;

export const build: Build = (ctx: Ctx) => {
  const { ui, canvas, ride } = ctx;
  const group = new T.Group();
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", "A sunny main street seen from a mobility scooter. The street leads to a round plaza, with a castle beyond it and a land of the future to the right. Press M for the map, which also has a page version.");
  ui.insertAdjacentHTML("beforeend", `<i class="dot" hidden></i><p class="hint gone" aria-hidden="true"></p><p class="sr" role="status"></p>`);
  const find = <E extends HTMLElement>(q: string) => ui.querySelector<E>(q)!;
  const { start, prompt, track, opened } = adopt();
  const [hint, status] = [find(".hint"), find("[role=status]")];
  const known = new Set([...ROUND, "castle", ...LATER]);
  const kept = recall<unknown>("main-street-visited", []);
  ride.visited = Array.isArray(kept) ? kept.filter((v): v is string => known.has(v)) : [];

  const sound = makeSound();
  ctx.bus = sound.bus;
  sound.prepare();
  const state: Drive = { rate: 0, yaw: 0, hit: 0, soft: 0, free: 0 };
  const eye = new T.Object3D(), look = { yaw: 0, pitch: 0 };
  const moment = makeMoment(ctx), tilt = new T.Group(), lateral = new T.Vector3(), base = new T.Vector3(), roll = new T.Quaternion();
  group.add(moment.group);
  let swept = -9, final: { pivot: T.Vector3; moving: boolean; k: number } | null = null;
  let world: World = readWorld(ctx), whole = false, pitch = 0, floor: number | null = null, passed = recall<number>("main-street-arch", 0), planks = 0, trod = 0, peer = 0, surge = 0, lastSpeed = 0, told = 0, panel: Panel | null = null, woke: number | null = null, spent: string | null = null, hintTill = 0, hintFar = 0, hover: string | null = null, lit = new Set<string>(), ready = false, asked = false, moved = 0, touch = ctx.low, turned = 0;
  let hopping = false, mounted = false, brisk = 0, jarred = -9;
  let front: [number, number] = [ride.x, ride.z], rear: [number, number] = [ride.x, ride.z], hitAt = -9, wasMoving = false, rolled = 0, lastEdge = -9;
  const scooter = () => ctx.parts.scooter;
  const call = (part: string, name: string, ...args: unknown[]) => {
    const f = ctx.parts[part]?.[name];
    if (typeof f === "function") (f as Call)(...args);
  };
  const survey = () => {
    if (whole) return;
    whole = true;
    world = readWorld(ctx);
    const into = penetration(ride, world.near(ride.x, ride.z));
    if (into > 0.02) console.warn(`the scooter starts ${into.toFixed(2)} m inside something solid`);
  };
  const doorAt = (x: number, z: number, share: number) => {
    let best = share, id: string | null = null;
    for (const d of world.doors) {
      const far = Math.hypot(d.x - x, d.z - z) / d.reach;
      if (far < best) [best, id] = [far, d.id];
    }
    return id;
  };
  // ---- the scooter after a crash: it tumbles by itself, lies where it stops, and is lifted back onto its wheels
  type Crash = { x: Float64Array; q: Float64Array; asleep: boolean; origin: (out: number[]) => void };
  const heap = () => (ctx.parts.people as unknown as { hurt?: { crash: Crash | null; righted: () => void } | null } | undefined)?.hurt ?? null;
  const AXLE = 0.37, wq = new T.Quaternion(), wp = new T.Vector3(), wf = new T.Vector3(), ww = [0, 0, 0], lq = new T.Quaternion(), lp = new T.Vector3(); let lifted: { t: number; long: number } | null = null;
  const tumbled = (dt: number) => {
    const h = heap(), c = h?.crash; if (!c) { lifted = null; return false; }
    c.origin(ww); wq.set(c.q[0], c.q[1], c.q[2], c.q[3]); wf.set(0, 0, -1).applyQuaternion(wq); wp.set(ww[0], ww[1], ww[2]).addScaledVector(wf, AXLE);
    if (!lifted) {
      if (Math.hypot(wf.x, wf.z) > 0.35) ride.heading = Math.atan2(-wf.x, -wf.z);
      // where the seat is, so a scooter on its side is still found where it lies
      ride.x = wp.x; ride.z = wp.z; ride.speed = 0;
    } else {
      lifted.t += dt; const u = smooth(0, 1, lifted.t / lifted.long); lq.setFromAxisAngle(wf.set(0, 1, 0), ride.heading); wq.slerp(lq, u);
      lp.set(ride.x, world.height(ride.x, ride.z), ride.z); wp.lerp(lp, u); wp.y += Math.sin(Math.PI * u) * 0.05;
      if (u >= 1) { h!.righted(); lifted = null; sound.play("clunk"); ride.bump = 0.5; return false; }
    }
    // the scooter's own drawing is stood upright at the ride's place first; this undoes that and lays it down as it fell
    tilt.quaternion.copy(wq).multiply(lq.setFromAxisAngle(lateral.set(0, 1, 0), -ride.heading));
    tilt.position.copy(wp).sub(lateral.set(ride.x, world.height(ride.x, ride.z), ride.z).applyQuaternion(tilt.quaternion));
    return true;
  };
  const upright = () => { const c = heap()?.crash; return !c || 1 - 2 * (c.q[0] * c.q[0] + c.q[2] * c.q[2]) > 0.96; };
  const bars = (): [[number, number, number], [number, number, number]] => { const g = scooter()?.group as T.Object3D | undefined; const at = (x: number, y: number, z: number): [number, number, number] => { lp.set(x, y, z); if (g) lp.applyMatrix4(g.matrixWorld); return [lp.x, Math.max(lp.y, world.height(lp.x, lp.z) + 0.1), lp.z]; }; return [at(0.12, 0.95, -0.3), at(0.05, 0.66, 0.3)]; };
  const held0 = new URLSearchParams(location.search).has("still"), lens = makeLens(ctx, held0), relief = makeRelief(ctx, held0);
  const foot = makeFoot(ctx, () => world, { door: doorAt, relief, solid: lens.solid, lying: () => (heap()?.crash ? (upright() ? "up" : "over") : ""), lift: () => { lifted = { t: 0, long: upright() ? 0.3 : 1.35 }; sound.play("clunk"); return lifted.long; }, bars, heard: (what, hard) => {
    if (what === "jump") sound.step("stone", 2.4);
    if (what === "grab") sound.play("bump", 0.14);
    if (what === "land") sound.play(hard > 0.7 ? "thud" : "bump", 0.12 + hard * 0.5);
    if (what === "splash") { sound.play("gush"); cue.dark(true); setTimeout(() => cue.dark(false), 650); }
  } });
  let ran = false, shooed = -9, agile = false;
  let offer: Act | null = null, taught = recall<number>("main-street-off", 0), held: Control | null = null, bounced = 0, seated = 0, stuck = 0, outside = true, flipped = false, wide = false, halting = false, skipping: { t: number; spent: number } | null = null, asking = -9, parking = false, late = -9;
  const cue = makeCue(ctx, () => act());
  const settled = (did: Act) => {
    let said = "";
    flipped = false;
    if (did.kind === "off") keep("main-street-off", ++taught);
    if (did.kind === "take") {
      seated = ctx.time;
      cue.controls(foot.s.spot, touch);
    } else if (did.kind === "leave") cue.controls(null, touch);
    if (did.kind === "look") { openShop(did.id!); said = `Stopped at ${STOPS[did.id!].sign}.`; }
    if (did.kind === "off" || did.kind === "on") sound.play(did.kind === "on" ? "key" : "relay");
    if (did.kind === "gate") sound.play("clunk");
    if (did.kind === "off" && !agile) { agile = true; cue.note(touch ? "<b>Second finger: jump</b>" : "<kbd>Space</kbd><b>Jump, climb</b><kbd>C</kbd><b>Crouch</b>", 5); }
    status.textContent = { off: "On foot.", on: "On the scooter.", take: "At the controls.", leave: "On foot.", look: said, wait: "", gate: "The gate is open.", do: "", climb: "On the ladder." }[did.kind];
    input.look.yaw = input.look.pitch = 0;
  };
  /** what E does here. Drawn up at a shop and facing it, that is a look inside; nothing opens by itself. */
  const pick = (): Act | null => {
    const a = foot.choose(); if (a?.kind !== "off" || a.lot) return a;
    const id = doorAt(ride.x, ride.z, 0.7), d = id && id !== spent ? world.doors.find((o) => o.id === id) : null; if (!d) return a;
    const [dx, dz] = [d.x - ride.x, d.z - ride.z];
    return Math.hypot(dx, dz) < 1.4 || -Math.sin(ride.heading) * dx - Math.cos(ride.heading) * dz > 0.3 * Math.hypot(dx, dz) ? { kind: "look", words: "Look in", id: id! } : a;
  };
  const act = (a?: Act | null) => {
    if (panel?.kind === "map" || woke === null || skipping) return;
    if (panel) return void close();
    const wish = a === undefined ? pick() : a;
    if (!wish) {
      if (a !== undefined) return;
      if (foot.busy()) late = ctx.time;
      else if (foot.s.mode === "ride" && Math.abs(ride.speed) > 0.05) parking = true;
      return;
    }
    parking = false;
    late = -9;
    cue.flash();
    if (wish.kind === "wait") {
      if (foot.s.spot?.brake) return void (halting = true);
      if (ctx.time - asking < 4) skipping = { t: 0, spent: 0 };
      asking = ctx.time;
      return;
    }
    foot.act(wish, settled);
  };
  const skipOn = (dt: number) => {
    const k = skipping!, spot = foot.s.spot;
    cue.dark(k.t < 90);
    k.t += dt;
    if (k.t < 0.55) return;
    if (k.t < 90 && spot && !spot.free() && k.spent < 1500) {
      const own = Object.entries(ctx.parts).filter(([n, p]) => n === "track" || (p.rides as { spots?: unknown[] } | undefined)?.spots?.includes(spot)).map(([, p]) => p), until = performance.now() + 28;
      while (performance.now() < until && !spot.free()) {
        for (const p of own) p.update?.(0.06, ctx);
        k.spent += 0.06;
      }
      return;
    }
    if (k.t < 90) k.t = 90;
    if (k.t < 90.25) return;
    cue.dark(false);
    skipping = null;
    asking = -9;
    if (spot?.free()) foot.act({ kind: "leave", words: "" }, settled);
  };
  const glow = (stop: string, on: boolean) => call("shops", "glow", stop, on);

  const close = (back = true) => {
    if (!panel) return false;
    const { el, kind, id } = panel;
    if (kind === "shop") spent = id;
    panel = null;
    if (ride.mode === "panel") ride.mode = woke === null ? "title" : "ride";
    el.classList.add("away");
    el.setAttribute("aria-hidden", "true");
    el.inert = true;
    if (ctx.calm) el.remove();
    else setTimeout(() => el.remove(), 280);
    start.style.visibility = "";
    if (back) canvas.focus({ preventScroll: true });
    sound.play("paper");
    return true;
  };
  const attend = (el: HTMLElement) => el.addEventListener("click", (e) => (e.target as HTMLElement).closest("[data-shut]") && close());
  const show = (kind: Panel["kind"], id: string, el: HTMLElement, refresh?: () => void) => {
    close(false);
    input.release();
    input.free();
    panel = { kind, id, el, show: refresh };
    ride.mode = "panel";
    start.style.visibility = "hidden";
    cue.quiet();
    ui.append(el);
    attend(el);
    el.focus({ preventScroll: true });
    sound.play("paper");
  };
  const openShop = (stop: string) => {
    if (panel?.id === stop) return;
    const print = makePrint(stop, ROUND.every((v) => ride.visited.includes(v)));
    show("shop", stop, print);
    if (LATER.includes(stop)) {
      if (stop === "openjio") sound.play("bell");
      if (stop === "peerprep") sound.play("chime");
    }
    if (ride.visited.includes(stop)) return;
    ride.visited.push(stop);
    keep("main-street-visited", ride.visited);
    if (ROUND.includes(stop)) call("scooter", "drop", stop);
    if (!LATER.includes(stop)) sound.play("stamp");
  };
  const openMap = () => {
    if (panel?.kind === "map") return void close();
    const beam = (ctx.parts.track?.beam as { pts?: [number, number][] } | undefined)?.pts ?? [];
    const { el, show: refresh } = makeMap(ride, { beam, pick: openShop, close, sound });
    show("map", "map", el, refresh);
  };
  const wake = () => {
    sound.wake();
    if (woke !== null) return;
    if (!ready) return void (asked = document.documentElement.dataset.ready === "true");
    woke = ctx.time;
    turned = performance.now();
    ride.on = true;
    ride.mode = "ride";
    sound.play("key");
    setTimeout(() => sound.play("beep"), 260);
    start.classList.add("gone");
    start.inert = true;
    setTimeout(() => {
      if (!panel && moved < 1 && !touch) cue.note("<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><b>Ride</b><kbd>Shift</kbd><b>Faster</b><kbd>Space</kbd><b>Brake</b><kbd>H</kbd><b>Horn</b><kbd>M</kbd><b>Map</b>", 5);
    }, 1600);
  };

  const ray = new T.Raycaster(), spot = new T.Vector2();
  const aim = (x: number, y: number) => ray.setFromCamera(spot.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), ctx.camera);
  const touched = (name: string) => {
    const o = scooter()?.[name];
    return o instanceof T.Object3D && ray.intersectObject(o, true).length > 0;
  };
  const facing = () => {
    const { origin: o, direction: d } = ray.ray;
    let best = foot.s.mode === "ride" && lens.s.w < 0.5 ? 34 : 12, stop: string | null = null;
    for (const l of LOTS) {
      const ex = l.b[0] - l.a[0], ez = l.b[1] - l.a[1], den = d.x * ez - d.z * ex;
      if (Math.abs(den) < 1e-5) continue;
      const t = ((l.a[0] - o.x) * ez - (l.a[1] - o.z) * ex) / den, u = ((l.a[0] - o.x) * d.z - (l.a[1] - o.z) * d.x) / den, y = o.y + d.y * t;
      if (t > 0 && t < best && u >= 0 && u <= 1 && y > 0 && y < l.height) [best, stop] = [t, l.stop];
    }
    return stop;
  };

  const input = listen(canvas, {
    wake, mute: () => { sound.set(sound.volume || 0.6, !sound.muted); panel?.show?.(); }, map: openMap, close: () => close(),
    act: () => (ctx.parts.guest?.shoot as (() => boolean) | undefined)?.() || act(),
    afoot: () => foot.s.mode !== "ride" || lens.s.w > 0.5, loose: () => foot.s.mode === "foot", phone: () => Boolean((ctx.parts.guest?.phone as { on: boolean } | undefined)?.on),
    key(key, down, repeat) {
      if (key === "c" && foot.s.mode === "foot") { if (down && !repeat) foot.crouch(); return true; }
      if (key === "v" && peer) return (ctx.parts.guest?.key as (key: string, down: boolean, repeat: boolean) => boolean)(key, down, repeat);
      if (key === "r") { if (down && !repeat && woke !== null && !panel) (ctx.parts.havoc?.pitch as (() => void) | undefined)?.(); return true; }
      if (key === "v" || (key === "z" && foot.s.mode === "spot")) {
        if (!down || repeat) return true;
        if (key === "z") cue.controls(foot.s.spot, touch);
        else {
          // as in GTA: close behind, further back, through your own eyes, and round again
          const spot = foot.s.mode === "spot" ? foot.s.spot! : null, out = spot ? foot.outside(spot) !== flipped : outside;
          if (out && !wide) wide = true;
          else { wide = false; if (spot) flipped = !flipped; else outside = !outside; }
        }
        return true;
      }
      // one key, one job: Space holds the brake of whatever is driven and H is its horn. On foot Space jumps.
      if (key === " " && (foot.s.mode === "ride" || state.brake)) { state.brake = down; return true; }
      const c = foot.named(key);
      if (!c && key === "h" && foot.s.mode !== "ride") return true;
      if (!c) return woke !== null && ((ctx.parts.guest?.key as ((key: string, down: boolean, repeat: boolean) => boolean) | undefined)?.(key, down, repeat) ?? false);
      if (!repeat && foot.work(c, down)) sound.play("tick");
      return true;
    },
    lock(x, y) {
      if (panel) return false;
      aim(x, y);
      if (lens.s.w > 0.5 && foot.s.mode !== "spot") return true;
      return foot.s.mode === "spot" ? !foot.pick(ray, x, y, 26) : !foot.aimed(ray) && !facing();
    },
    grab(x, y) {
      if (foot.s.mode !== "spot" || panel) return false;
      aim(x, y);
      held = foot.pick(ray, x, y, touch ? 44 : 26);
      if (!held) return false;
      foot.pushed.set(held, 1);
      if (held.kind === "button" && foot.work(held, true)) sound.play("tick");
      return true;
    },
    haul(dy) {
      if (!held || held.kind === "button" || !held.live) return;
      held.set(Math.min(held.max, Math.max(held.min, held.value + (dy / Math.min(innerHeight, 700)) * (held.max - held.min) * 2.6)));
    },
    drop(tapped) {
      const c = held;
      held = null;
      if (!c) return;
      foot.pushed.delete(c);
      if (c.kind === "button") { if (c.rest !== undefined) foot.work(c, false); }
      else if (tapped && c.rest === undefined && foot.work(c, true)) sound.play("tick");
    },
    horn(on) {
      if (foot.s.mode === "foot") { if (on && !panel) foot.jump(); return; }
      const up = foot.s.mode === "spot" ? foot.s.spot?.lift : undefined;
      if (up) return up.hold(on);
      if (!ride.on) return;
      ride.horn = on ? 1 : 0;
      sound.horn(on);
    },
    dial(v) {
      const next = Math.min(1, Math.max(0, typeof v === "function" ? v(ride.dial) : v));
      if (next !== ride.dial) sound.play("tick");
      ride.dial = next;
    },
    busy: () => false,
    ride: () => { if (panel) close(); },
    tap(x, y) {
      if (panel) return void close();
      if ((ctx.parts.guest?.shoot as (() => boolean) | undefined)?.()) return;
      if (woke === null || performance.now() - turned < 300) return;
      aim(x, y);
      if (foot.s.mode === "spot") return;
      if (foot.s.mode === "foot") {
        const near = foot.aimed(ray), sight = near ? null : facing();
        if (near) act(near);
        else if (sight) openShop(sight);
        return;
      }
      if (lens.s.w > 0.5) {
        const stop = facing();
        if (stop) openShop(stop);
        return;
      }
      if (touched("map") || (!scooter()?.map && touched("group") && !touched("horn") && !touched("dial"))) return openMap();
      if (touched("horn")) {
        ride.horn = 1;
        sound.horn(true);
        return void setTimeout(() => { ride.horn = 0; sound.horn(false); }, 260);
      }
      if (touched("dial")) {
        ride.dial = ride.dial >= 0.99 ? 0 : Math.min(1, ride.dial + 0.25);
        return sound.play("tick");
      }
      const stop = facing();
      if (stop) openShop(stop);
    },
    hover(x, y) {
      if (ctx.time - rolled < 0.06 || panel) return;
      rolled = ctx.time;
      aim(x, y);
      if (foot.s.mode !== "ride") {
        hover = foot.s.mode === "foot" ? facing() : null;
        canvas.style.cursor = hover || foot.pick(ray, x, y, 26) || foot.aimed(ray) ? "pointer" : "";
        return;
      }
      const tool = touched("map") || touched("horn") || touched("dial");
      hover = tool || woke === null ? null : facing();
      canvas.style.cursor = tool || hover ? "pointer" : "";
    },
  });
  addEventListener("pointerdown", (e) => {
    touch = e.pointerType === "touch";
    sound.wake();
  }, { capture: true });

  const carriage = () => foot.s.spot && ((ctx.parts.wheels?.cars ?? []) as { id?: string; x: number; z: number; heading: number; v: number; centre: () => [number, number] }[])[["wheels.carriage", "wheels.omnibus"].indexOf(foot.s.spot.id)];
  const sighted = () => (find(".dot").hidden = document.pointerLockElement !== canvas || lens.s.w > 0.5);

  const towed = { frame: null as T.Object3D | null, way: 0, x: 0, z: 0, v: 0, turn: 0 };
  let dock = 0;     // 1 while the monorail is under its station roof, with soft ends
  const railing = (x: number, z: number, tx: number, tz: number) => {
    let best = Infinity;
    for (const k of [0.6, 1]) for (const o of world.near(x + (tx - x) * k, z + (tz - z) * k)) if ("a" in o && !world.fence.has(o) && Math.hypot(o.b[0] - o.a[0], o.b[1] - o.a[1]) < 20) {     // not the drawn edges of kerbs
      const ex = o.b[0] - o.a[0], ez = o.b[1] - o.a[1], dx = tx - x, dz = tz - z, det = dx * ez - dz * ex;
      if (Math.abs(det) < 1e-6) continue;
      const t = ((o.a[0] - x) * ez - (o.a[1] - z) * ex) / det, u = ((o.a[0] - x) * dz - (o.a[1] - z) * dx) / det;
      if (t > 0 && t < 1.05 && u >= -0.02 && u <= 1.02) best = Math.min(best, t);
    }
    return best;
  };
  return {
    group,
    after() {
      opened.then(() => {
        ready = true;
        prompt.outerHTML = `<button class="go" type="button">Turn the key to ride</button>`;
        track.remove();
        start.querySelector(".go")!.addEventListener("click", () => { wake(); canvas.focus({ preventScroll: true }); });
        if (asked && !panel) wake();
      });
      const s = scooter();
      if (s?.eye) {
        s.eye.add(eye);
        s.eye = eye;
      }
      const { drive, ...rest } = ctx.parts;
      for (const name of Object.keys(ctx.parts)) delete ctx.parts[name];
      Object.assign(ctx.parts, { drive, ...rest });
      if (s) {
        ctx.scene.add(tilt);
        tilt.add(s.group);
      }
      if (passed) moment.start(passed > 1, true);
      for (const v of ride.visited) if (ROUND.includes(v)) call("scooter", "drop", v);
    },
    update(step: number) {
      const dt = Math.max(0, step);
      survey();
      const pull = input.read();
      const afoot = foot.s.mode !== "ride", idle = panel?.kind === "map";
      if (afoot || panel) parking = false;
      if (parking && Math.abs(ride.speed) < 0.06) act();
      else if (late > 0 && !foot.busy()) { const due = ctx.time - late < 1.3; late = -9; if (due) act(); }
      state.halt = parking;
      const levers = parking || idle || !ride.on || afoot || foot.busy() ? { go: 0, turn: 0 } : pull;
      const squeeze = Math.min(0.32, Math.max(0, (state.jam ?? 0) - 1) * 0.4);
      const moving: Solid[] = world.live.flatMap((f) => f()).map((o) => (squeeze && "r" in o ? { ...o, r: Math.max(0.35, o.r - squeeze) } : o));
      const [px, pz] = [ride.x, ride.z];
      const [ax, az] = [-Math.sin(ride.heading), -Math.cos(ride.heading)];
      let clear = 0.45 + 0.55 * smooth(46, 56, -ride.z) * (1 - smooth(203, 215, -ride.z) * (1 - smooth(48, 58, ride.x)));
      if (clear) for (const o of moving) if ("r" in o) {
        const [ox, oz] = [o.x - ride.x, o.z - ride.z], far = Math.hypot(ox, oz);
        if (far < 17 && ox * ax + oz * az > -0.4 && Math.abs(ox * az - oz * ax) < 2 + far * 0.05) clear = Math.min(clear, smooth(5, 16, far));
      }
      state.free = Math.max(0, Math.min(clear, (state.free ?? 0) + dt * 0.55), (state.free ?? 0) - dt * 1.6);
      const run = input.run(), sprint = run && !afoot && levers.go > 0.2 && state.jam! < 0.3;
      state.boost = Math.min(1, Math.max(0, (state.boost ?? 0) + (sprint ? dt * 1.8 : -dt * 1.4)));
      if (sprint && ride.speed > 2.6 && ctx.time - shooed > 0.12) {
        shooed = ctx.time;
        (ctx.parts.people?.shoo as ((x: number, z: number, fx: number, fz: number, long: number, wide: number) => void) | undefined)?.(ride.x, ride.z, ax, az, 3 + ride.speed * 1.35, 1.15);
      }
      const kick = input.tapped() || (run && !ran);
      if (kick && foot.s.mode === "spot" && !idle && !foot.busy()) foot.s.spot?.rush?.press();
      ran = run;
      if (afoot) {
        const { look: l } = input;
        if (skipping) skipOn(dt);
        if (halting) {
          const { spot } = foot.s;
          if (!spot?.brake || Math.abs(pull.go) > 0.1) halting = false;
          else if (spot.free()) { halting = false; foot.act({ kind: "leave", words: "" }, settled); }
          else spot.brake(dt);
        }
        foot.update(dt, { go: idle ? 0 : pull.go, turn: idle ? 0 : pull.turn, run: input.run(), strafe: input.side(), dx: l.dx, dy: l.dy }, moving);
        const body = ctx.parts.people?.hero as Hero | undefined, seen = Boolean(body?.on), fell = seen ? body!.steps !== trod : foot.s.stride > 0.72;
        if (seen) trod = body!.steps;
        if (fell) {
          foot.s.stride %= 0.72;
          const { floor: on } = foot.s.at, [hx, hy, hz] = foot.here();
          sound.step(on && hy - world.height(hx, hz) > 0.5 ? "wood" : /grass|lawn|bed|soil|sand/i.test(String(world.surface(hx, hz))) ? "grass" : /plank|deck|timber|wood/i.test(String(world.surface(hx, hz))) ? "wood" : "stone", foot.s.pace);
        }
        if (foot.s.mode === "spot" && !idle && !foot.busy()) foot.steer(dt, pull.go, pull.turn);
      }
      else {
        const { look: l } = input;
        foot.update(dt, { go: 0, turn: 0, run: false, strafe: false, dx: 0, dy: 0 }, moving);
        if (l.dx || l.dy) {
          l.yaw = Math.max(-Math.PI, Math.min(Math.PI, l.yaw + l.dx));
          l.pitch = Math.max(-0.7, Math.min(0.75, l.pitch + l.dy));
          swept = ctx.time;
        }
      }
      input.look.dx = input.look.dy = 0;
      const awake = woke !== null && ctx.time - woke > 0.45;
      const n = Math.max(1, Math.ceil(dt / 0.018));
      let hit = 0, soft = 0; const way0 = Math.sign(ride.speed || lastSpeed) || 1;
      const before = Math.abs(ride.speed), moody = (ctx.parts.havoc as unknown as { state?: () => { bumped: number } } | undefined)?.state?.().bumped ?? -9;
      // what it was doing a moment ago: something light may have taken the speed off just before the wall. Meeting a person does not count.
      if (moody > jarred) { jarred = moody; brisk = before; }
      const shed = brisk - before, slam = !afoot && shed > 3.2 && ctx.time - jarred > 0.5 && !state.brake; brisk = Math.max(before, brisk - dt * 8);
      const mounts = !afoot && world.near(ride.x, ride.z).some((s) => world.soft.has(s) && contact(ride.x, ride.z, -Math.sin(ride.heading), -Math.cos(ride.heading), s));
      hopping = !afoot && (Math.abs(ride.speed) > 2 || (hopping && mounts));
      if (hopping && mounts && !mounted) { sound.play("bump", 0.3); ride.bump = Math.max(ride.bump, ctx.calm ? 0 : 0.5); }
      mounted = mounts;
      const near = hopping ? (x: number, z: number) => world.near(x, z).filter((s) => !world.soft.has(s)) : world.near;
      for (let i = 0; i < n; i++) {
        if (!afoot) advance(ride, awake ? levers : { go: 0, turn: levers.turn }, dt / n, near, moving, state, world.soft, world.fence);
        if (state.hit > 0) hit = Math.max(hit, state.hit, brisk * state.into! * (state.hit > 0.5 ? 1 : 0));
        soft = Math.max(soft, state.soft);
      }
      const speed = Math.abs(ride.speed), [fx, fz] = [-Math.sin(ride.heading), -Math.cos(ride.heading)];
      moved += Math.hypot(ride.x - px, ride.z - pz);

      ride.bump = Math.max(0, ride.bump - dt * 5.5);
      const jolt = (v: number) => (ride.bump = Math.max(ride.bump, ctx.calm ? 0 : v));
      const flesh = hit > 1 && ((ctx.parts.people as unknown as { solids?: () => Solid[] })?.solids?.() ?? []).some((o) => "r" in o && Math.hypot(o.x - ride.x, o.z - ride.z) < o.r + 1.1), blow = slam ? Math.max(hit, shed + 1) : hit;
      if (blow > 4.2 && !flesh && !afoot && !panel && !heap()?.crash) {
        if (Math.abs(ride.speed) < 0.05) ride.speed = way0 * 0.05;
        if (foot.crash(Math.max(blow, brisk * 0.9), Math.sin(ctx.time * 7.3), dt)) { sound.play("thud"); jolt(1); hitAt = ctx.time; brisk = hit = 0; }
      } else if (hit > 1.4 && !afoot && !flesh && ctx.time - hitAt > 0.45) ride.speed = -way0 * Math.min(1.5, hit * 0.32);     // too slow to fall off: it springs back off what it met
      if (hit > 0.12 && ctx.time - hitAt > 0.45) {
        sound.play("bump", Math.min(1, 0.25 + hit * 0.5));
        jolt(Math.min(1, 0.25 + hit * 0.4));
        hitAt = ctx.time;
        brisk = Math.abs(ride.speed);
        if (hit > 4.6 && !afoot && !panel && !heap() && foot.spill()) {
          sound.play("thud");
          (ctx.parts.people?.greet as ((x: number, z: number) => void) | undefined)?.(ride.x, ride.z);
        }
      } else if (soft > 0.25 && ctx.time - hitAt > 0.45) {
        sound.play("bump", 0.22);
        jolt(0.2);
        hitAt = ctx.time;
      }
      if (state.fence && ctx.time - lastEdge > 1.4) {
        sound.play("edge");
        lastEdge = ctx.time;
      }
      const half = BASE / 2, now: [number, number][] = [[ride.x + fx * half, ride.z + fz * half], [ride.x - fx * half, ride.z - fz * half]];
      for (const [i, was] of [front, rear].entries()) {
        if (Math.hypot(now[i][0] - was[0], now[i][1] - was[1]) < 0.6 && world.crosses(was[0], was[1], now[i][0], now[i][1])) {
          const k = Math.min(1, 0.35 + speed * 0.3);
          sound.play("rail", k);
          jolt(0.45 * k);
        }
      }
      [front, rear] = now;
      if (speed > 0.02 !== wasMoving) {
        wasMoving = !wasMoving;
        sound.play(wasMoving ? "relay" : "clunk");
      }
      const { height } = world, [fy, raw, ry] = [height(ride.x + fx * half, ride.z + fz * half), height(ride.x, ride.z), height(ride.x - fx * half, ride.z - fz * half)];
      const solid = raw > -0.3 ? raw : floor ?? 0, far = Math.hypot(ride.x - px, ride.z - pz) > 1;
      floor = floor === null || far ? solid : floor + (solid - floor) * (1 - Math.exp(-dt * 16));
      const my = floor;
      const slope = Math.abs(fy - my) < 0.14 && Math.abs(ry - my) < 0.14 ? Math.atan2(fy - ry, BASE) : 0;
      pitch += (slope * (ctx.calm ? 0.4 : 1) - pitch) * Math.min(1, dt * 7);
      base.set(ride.x, raw, ride.z);
      if (dt > 0) surge += (Math.max(-3, Math.min(3, (ride.speed - lastSpeed) / dt)) - surge) * (1 - Math.exp(-dt * 6));
      lastSpeed = ride.speed;
      const give = ctx.calm ? 0 : 1;
      tilt.quaternion.setFromAxisAngle(lateral.set(Math.cos(ride.heading), 0, -Math.sin(ride.heading)), pitch + surge * 0.009 * give);
      tilt.quaternion.premultiply(roll.setFromAxisAngle(lateral.set(-Math.sin(ride.heading), 0, -Math.cos(ride.heading)), ride.lean * 0.018 * give));
      tilt.position.copy(base).sub(lateral.copy(base).applyQuaternion(tilt.quaternion));
      tilt.position.y += my - raw;
      tumbled(dt);

      const timber = ride.z < -236.6 && ride.z > -240.4 && Math.abs(ride.x) < 2.5;
      planks = timber ? planks + Math.hypot(ride.x - px, ride.z - pz) : 0;
      if (planks > 0.24) {
        planks = 0;
        sound.play("plank", Math.min(1, 0.4 + speed * 0.3));
      }
      const vault = Math.abs(ride.x + 0.1) < 2 ? smooth(239.6, 242, -ride.z) * (1 - smooth(248.6, 251.5, -ride.z)) : 0;
      const grand = ROUND.every((v) => ride.visited.includes(v));
      if (vault > 0.6 && passed < (grand ? 2 : 1)) {
        passed = grand ? 2 : 1;
        keep("main-street-arch", passed);
        moment.start(grand);
        sound.play(grand ? "grand" : "swell");
      }
      moment.update(dt, vault);

      ride.battery = Math.max(0.2, ride.battery - speed * dt * 0.00004);

      const id = afoot ? null : doorAt(ride.x, ride.z, 1);
      ride.near = id;
      const spentDoor = world.doors.find((d) => d.id === spent);
      if (spentDoor && Math.hypot(spentDoor.x - ride.x, spentDoor.z - ride.z) > spentDoor.reach + 0.8) spent = null;
      const wish = woke === null || panel || skipping ? null : pick();
      bounced = !afoot && wish && moved > 0.8 ? bounced + dt : 0;
      if (wish?.kind === "wait") stuck = ctx.time;
      const quiet = !wish || (afoot ? wish.kind === "leave" ? ctx.time - Math.max(seated, stuck) < 1.5 || (!touch && foot.s.pace === 0 && ctx.time - Math.max(seated, stuck) > 5) : wish.kind === "wait" && ctx.time - asking > 4 : wish.kind === "look" ? bounced < 0.35 : bounced < 0.8 || Boolean(id && id !== spent) || (!touch && !wish.lot && taught >= 2));
      offer = quiet ? null : wish;
      if (panel?.kind === "shop" && speed > 0.25) close();
      const want = new Set([id, hover, panel?.kind === "shop" ? panel.id : null].filter((v): v is string => Boolean(v)));
      for (const v of want) if (!lit.has(v) && ROUND.includes(v)) glow(v, true);
      for (const v of lit) if (!want.has(v) && ROUND.includes(v)) glow(v, false);
      lit = want;
      if (moved > 3 && !afoot) cue.quiet();

      const { look: l } = input;
      if (!l.held) {
        const k = ctx.time - swept < 1.4 ? 1 : Math.exp(-dt * (speed > 0.1 ? 2.6 : lens.s.w > 0.5 ? 0 : 0.9));
        l.yaw *= k;
        l.pitch *= k;
      }
      const ease = 1 - Math.exp(-dt * 16);
      look.yaw += (l.yaw - look.yaw) * ease;
      look.pitch += (l.pitch - look.pitch) * ease;
      eye.rotation.set(look.pitch, look.yaw, 0, "YXZ");
      if (!scooter()?.eye) {
        ctx.camera.position.set(ride.x, world.height(ride.x, ride.z) + 1.27 + ride.bump * 0.012, ride.z);
        ctx.camera.rotation.set(-0.05 + look.pitch, ride.heading + look.yaw, 0, "YXZ");
      }

      const rail = (ctx.parts.track?.train as { x: number; z: number; speed: number } | undefined) ?? { x: 999, z: 999, speed: 0 };
      const orbit = ctx.parts.orbit?.ride as { speed?: number; bell?: boolean } | undefined;
      const ear = afoot ? foot.world() : { x: ride.x, z: ride.z, yaw: ride.heading + look.yaw };
      const view = ear.yaw, folk = moving.filter((s) => "r" in s && Math.hypot(s.x - ear.x, s.z - ear.z) < 7).length;
      const from = ([x, z]: number[]) => { const [dx, dz] = [x - ear.x, z - ear.z], far = Math.hypot(dx, dz); return { far, side: (dx * Math.cos(view) - dz * Math.sin(view)) / Math.max(1, far) }; };
      const arcade = world.doors.find((d) => d.id === "skills")!, piano = from([arcade.x, arcade.z]);
      sound.hear({ gale: Math.max(afoot ? 0 : smooth(3.5, 11, Math.abs(ride.speed)) * 0.6, smooth(2, 15, foot.s.spot?.rush?.pace() ?? 0)), rods: smooth(1.4, 15, foot.s.spot?.rush?.pace() ?? 0), speed: ride.speed, throttle: ride.throttle, rough: /brick|pav|stone|rail|bed|cobble/i.test(String(world.surface(ear.x, ear.z))) ? 1 : 0.3, crowd: folk, arcade: piano.far, side: piano.side, on: ride.on, jets: [from(HUB_FOUNTAINS[2]), from(HUB_FOUNTAINS[3])], falls: (() => { const wet = ctx.parts.havoc?.wet as number[] | null | undefined, list = FALLS.map(from); if (wet) list[0] = from(wet); return list; })(), train: { ...from([rail.x, rail.z]), pace: Math.min(1, Math.abs(rail.speed) / 7) }, orbit: { ...from(WHEEL), on: orbit ? Math.abs(orbit.speed ?? 0) > 0.02 : !ctx.calm, bell: Boolean(orbit?.bell) }, terrace: from(TERRACE), ponds: PONDS.map(from), vault, hush: cave.hush, timber, park: smooth(105, 150, -ear.z), street: (1 - smooth(70, 118, -ear.z)) * (1 - smooth(22, 40, ear.z)) * (1 - smooth(34, 60, Math.abs(ear.x))), shops: Object.fromEntries(Object.entries(TUNES).map(([id, at]) => [id, from(typeof at === "string" ? ((d) => [d.x, d.z])(world.doors.find((d) => d.id === at)!) : at)])), rail: from([0, 34]) }, dt);
    },
    openShop, openMap, close, foot, act, desks: OVER, lens, sound, relief,
    noise(name: Parameters<typeof sound.play>[0], loud: number, x: number, z: number) {
      const [hx, , hz] = foot.here(), far = Math.hypot(x - hx, z - hz);
      if (far < 40) sound.play(name, loud / (1 + far * 0.18));
    },
    alone() {
      if (foot.s.mode === "ride") return null;
      const [x, , z] = foot.here(), car = carriage();
      if (car) { const [cx, cz] = car.centre(); return { ...ride, x: cx, z: cz, heading: car.heading, speed: car.v, horn: (foot.s.spot!.controls.at(-1)?.value ?? 0) > 0.5 ? 1 : 0, wide: true }; }
      return foot.s.mode === "spot" ? (Math.hypot(x - ride.x, z - ride.z) < 4 ? null : { ...ride, x, z, heading: foot.s.face, horn: 0 }) : Math.hypot(x - ride.x, z - ride.z) < 1.4 ? null : { ...ride, x, z, heading: foot.s.face, horn: 0, foot: true };
    },
    peek(level: number) { peer = level; }, note: cue.note, shade: (word: string | null) => cue.dark(word !== null, word ?? ""),
    see(dt: number) {
      const { mode, spot } = foot.s, boxed = mode === "spot" && spot!.chase?.clear() === false, line = mode === "spot" && spot!.id === "monorail.driver" ? ctx.parts.track as unknown as { monorail: { s: number; mark: number }; beam: { length: number } } : null, tall = innerWidth < innerHeight, plain = woke === null || (mode === "spot" ? (!boxed || wide || (line && towed.v > 0.3)) && foot.outside(spot!) !== flipped : mode === "foot" && foot.s.at.floor?.indoor ? false : outside);
      final = foot.embody(lens.s.w, lens.s.w > 0.35 && !lens.near);
      (ctx.parts.guest?.dress as (() => void) | undefined)?.();
      (ctx.parts.people?.embody as ((dt: number) => void) | undefined)?.(dt);
      const out = peer !== 1 && (final.moving && mode === "spot" && lens.s.w > 0 ? final.k < 0.6 || plain : plain);
      // whoever runs a ride sees the whole of it from outside
      const desk = mode === "spot" && !final.moving && !spot!.chase && DESKS.test(spot!.id) ? OVER[spot!.id] ?? DESK : undefined;
      const chase = mode === "spot" && !final.moving ? spot!.chase ?? desk : undefined, hover = mode === "spot" ? spot!.hover : undefined;
      if (desk && out && spot!.frame) { const e = spot!.frame.matrixWorld.elements, l = Math.hypot(e[8], e[10]) || 1; final.pivot.x -= (e[8] / l) * desk.ahead; final.pivot.z -= (e[10] / l) * desk.ahead; }
      // the station roof comes down low over the beam and is open on the side away from the platform: from there it is filmed, under the edge, until the train is well out
      const past = line ? (((line.monorail.s - line.monorail.mark) % line.beam.length) + line.beam.length) % line.beam.length : 0, under = line && (past < 24 || past > line.beam.length - 56) ? 1 : 0;
      dock = !line || lens.s.w <= 0 ? under : dock + Math.min(dt / 1.4, Math.abs(under - dock)) * Math.sign(under - dock);
      const roofed = smooth(0, 1, dock), seat = final.pivot.y, mix = (a: number, b: number) => a + (b - a) * roofed;
      if (chase && out) final.pivot.y += chase.up; else if (hover && out) final.pivot.y += hover.up;
      const far = mode === "spot" ? chase?.far ?? spot!.far ?? (spot!.kind === "stand" ? 2.6 : 5) : mode === "ride" ? 3.3 : 2.75;
      if (wide && out) final.pivot.y += boxed && !line ? 8 : far * 0.12;     // a boat under water is looked for from over it
      const shot = LOW && out ? mode === "ride" ? { up: -0.3, far: 2.65, side: (tall ? 0.2 : 0.5) + ride.steer * 0.3, low: 0.13, lead: ride.steer * 0.2 * smooth(1, 5, Math.abs(ride.speed)) } : chase && GOLD[spot!.id] || null : null;
      if (shot) { if (chase) final.pivot.y -= chase.up; final.pivot.y += shot.up; }
      if (roofed && out) final.pivot.y += (seat + 0.4 - final.pivot.y) * roofed;
      const riding = mode === "ride", bend = riding && ride.speed > 0 ? Math.max(-0.5, Math.min(0.5, state.yaw * 0.42 * smooth(1.2, 4, ride.speed))) : 0;   // it looks into the bend before the scooter has turned
      // on a train the camera has weight too: it looks into the bend, leans with it, and the joints of the beam come through
      let haul = 0;
      if (chase && spot!.frame && dt > 0) {
        const m = spot!.frame.matrixWorld.elements, way = Math.atan2(m[8], m[10]), rate = towed.frame === spot!.frame ? Math.atan2(Math.sin(way - towed.way), Math.cos(way - towed.way)) / dt : 0, k = 1 - Math.exp(-dt * 2.5);
        const pace = towed.frame === spot!.frame ? Math.hypot(m[12] - towed.x, m[14] - towed.z) / dt : 0;
        towed.turn += (Math.max(-0.6, Math.min(0.6, Math.abs(rate) > 3 ? 0 : rate)) - towed.turn) * k; towed.v += (Math.min(25, pace) - towed.v) * k;
        Object.assign(towed, { frame: spot!.frame, way, x: m[12], z: m[14] });
        haul = Math.max(-0.38, Math.min(0.38, towed.turn * 1.1)) * smooth(1, 5, towed.v);
      } else { towed.frame = null; towed.turn = towed.v = 0; }
      lens.apply(dt, { lead: riding ? bend : shot?.lead ?? desk?.lead ?? haul, drift: riding || shot ? 1 : mode === "foot" ? 0.35 : chase ? 0.5 : 0, hand: riding && out ? { v: ride.speed, yaw: state.yaw, rough: 1, jolt: ride.bump } : chase && out ? { v: towed.v * 0.6, yaw: towed.turn, rough: 0.3, jolt: 0 } : undefined, rail: riding && out ? railing : undefined, frame: mode === "ride" || (foot.s.spot && foot.outside(foot.s.spot)) ? null : foot.s.spot?.frame ?? foot.s.at.floor?.frame ?? null, pivot: final.pivot, far: mix((shot?.far ?? far) * (tall ? 1.2 : 1) * (wide ? 1.75 : 1), 9), turn: 0.95 * roofed, side: shot ? shot.side * (tall ? 0.7 : 1) : mode === "ride" || mode === "spot" ? 0 : tall ? 0.12 : 0.34, want: out ? 1 : 0, fov: peer ? 44 : 0, follow: mode === "ride" ? 3.6 : mode === "foot" ? 24 : chase ? 2.6 : 0, low: mix(shot ? shot.low : mode === "ride" ? 0.03 : chase?.low ?? hover?.low ?? -0.1, -0.02), rush: mode === "ride" ? smooth(1.4, 5.4, Math.abs(ride.speed)) + 1.1 * smooth(5.6, 9.5, Math.abs(ride.speed)) : mode === "foot" ? smooth(1.7, 3, foot.s.pace) * 0.6 + smooth(3.1, 4.6, foot.s.pace) * 0.55 : 1.8 * smooth(3, 14, foot.s.spot?.rush?.pace() ?? 0) }, foot.under);
      if (out && mode !== "spot" && !foot.s.at.floor) {
        const eye = ctx.camera.position;
        if (eye.y < 4) for (const o of (ctx.parts.wheels?.solids as (() => Solid[]) | undefined)?.() ?? []) if ("r" in o) {
          const dx = eye.x - o.x, dz = eye.z - o.z, d = Math.hypot(dx, dz), need = o.r + 0.3;
          if (d < need && d > 1e-4) { eye.x += (dx / d) * (need - d); eye.z += (dz / d) * (need - d); }
        }
      }
      ctx.camera.updateMatrixWorld();
      const base = scooter()?.group;
      motion.body = mode === "ride" ? (base ? { frame: base, hull: SCOOTER } : null) : mode === "spot" ? hullOf(spot!) : foot.s.at.floor ? hullOf(foot.s.at.floor) : null;
      (ctx.parts.guest?.pose as ((dt: number) => void) | undefined)?.(dt);
      cue.set(offer && !peer ? offer.words : "", offer && !peer ? foot.point(offer) : null, touch, dt, input.padded() ? "Y" : "E");
      cue.pace(woke === null || panel || peer ? null : mode === "ride" ? ride.speed : mode === "spot" ? carriage()?.v ?? (spot!.rush?.pace() || null) : null);
      cue.gauge(woke === null || panel || peer || mode !== "spot" ? null : (ctx.parts.havoc?.riders as { gauge: { pace: number; word: string } | null } | undefined)?.gauge ?? null);
      cue.tick();
      sighted();
    },
    recount: () => { whole = true; world = readWorld(ctx); },
    probe: () => (survey(), { panel: panel?.id ?? null, into: penetration(ride, world.near(ride.x, ride.z)), near: (x: number, z: number) => world.near(x, z), height: (x: number, z: number) => world.height(x, z), surface: world.surface, free: state.free, pitch, floor, passed, doors: world.doors, fixed: world.fixed.length, soft: [...world.soft], fence: [...world.fence], ramps: world.ramps, solids: world.fixed }),
  };
};
