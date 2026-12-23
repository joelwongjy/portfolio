import * as T from "three";

import type { Loose } from "../../core/loose";
import type { Deed, Spot, V3 } from "../../core/rides";
import type { Build } from "../../core/types";
import type { Foot } from "../drive/foot";
import type { Bit } from "../drive/sound";
import type { Guest } from "../people/guests";
import type { Hero } from "../people/hero";
import { flock } from "./birds";
import { floats } from "./float";
import type { Kind } from "./float";
import { camera } from "./photo";
import { makePhone } from "./phone";
import { soap } from "./soap";

type Drive = {
  foot: Foot; sound: { bit: (n: Bit, loud?: number, side?: number, far?: number, pace?: number) => boolean; play: (n: "paper" | "tick", loud?: number) => void };
  peek: (level: 0 | 1 | 2) => void; note: (html: string, seconds: number) => void; lens: { blocks: { clear: (a: T.Vector3, b: T.Vector3, f: T.Object3D | null) => number }; s: { w: number } };
  alone: () => { x: number; z: number; speed: number } | null; probe: () => { near: (x: number, z: number) => ({ x: number; z: number; r: number } | { a: [number, number]; b: [number, number] })[]; height: (x: number, z: number) => number };
};
type Crowd = { hero?: Hero; guests?: Guest[]; palm?: T.Vector3; greet?: (x: number, z: number) => number };
const BITES = 11, HIP = 0.53;
const wrap = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

export const build: Build = (ctx) => {
  const group = new T.Group(), spots: Spot[] = [], deeds: Deed[] = [];
  group.name = "guest";
  const drive = () => ctx.parts.drive as unknown as Drive | undefined, crowd = () => ctx.parts.people as unknown as Crowd | undefined;
  let air: ReturnType<typeof floats> | null = null, birds: ReturnType<typeof flock> | null = null, probe: ReturnType<Drive["probe"]> | null = null;
  const bubbles = soap(ctx, group), film = camera(ctx, () => (shot ? aim(0) : phone.set(!phone.on)), (blob, name) => phone.add(blob, name));
  let pocket: Hero["hold"] = null;
  const phone = makePhone(ctx, {
    camera: () => { aim(1); return shot > 0; }, tick: () => drive()?.sound.play("tick"),
    note: () => drive()?.note("<kbd>\u2190</kbd><kbd>\u2191</kbd><kbd>\u2193</kbd><kbd>\u2192</kbd><b></b><kbd>Enter</kbd><b>Pick</b>", 5),
    shift: (on) => { const hero = crowd()?.hero; if (!hero) return; if (on) { pocket = hero.hold; hero.hold = "phone"; } else if (hero.hold === "phone") hero.hold = pocket; },
  });
  let left = 0, chew = 4, shot: 0 | 1 | 2 = 0, kept: Hero["hold"] = null, afoot = 0, taught = false, stray = 40, blower: { g: Guest; till: number; next: number } | null = null, nextKid = 6, colour = 0, wavedAt = -9, answered = true;
  const hand = new T.Vector3(), at = new T.Vector3(), face = new T.Vector3(), eye = new T.Vector3(), way = new T.Vector3();

  const hear = (name: Bit, loud: number, x: number, z: number, pace = 1) => {
    const d = drive();
    if (!d) return;
    const e = d.foot.world(), [dx, dz] = [x - e.x, z - e.z], far = Math.hypot(dx, dz);
    if (far < 45) d.sound.bit(name, loud, (dx * Math.cos(e.yaw) - dz * Math.sin(e.yaw)) / Math.max(1, far), far, pace);
  };
  const seat = (id: string, x: number, z: number, yaw: number, slide: number): Spot => {
    const [fx, fz] = [-Math.sin(yaw), -Math.cos(yaw)], [px, pz] = [x + Math.cos(yaw) * slide, z - Math.sin(yaw) * slide], h = probe!.height, base = h(x, z), hip = base + HIP, [sx, sz] = [px + fx * 0.02, pz + fz * 0.02];
    const north = wrap(-yaw);
    return {
      id, kind: "seat", frame: null, eye: [sx + fx * 0.05, hip + 0.7, sz + fz * 0.05], yaw, pitch: 0, swing: [2.2, 0.9], from: [px + fx * 0.62, h(px + fx * 0.62, pz + fz * 0.62), pz + fz * 0.62], reach: 0.95, view: "out", far: 2.9, gaze: Math.abs(north) > 2.6 ? 0 : north * 0.62,
      sit: { drop: hip - h(sx + fx * 0.52, sz + fz * 0.52) - 0.087, reach: 0.5, back: -0.17 }, label: "Sit", controls: [],
      free: () => !crowd()?.guests?.some((g) => !g.agent.group.parked && g.act === "sit" && Math.hypot(g.agent.x - px, g.agent.z - pz) < 0.55),
    };
  };
  const food = () => { const h = crowd()?.hero?.hold; return h === "popcorn" || h === "cone" || h === "cup"; };
  const buy = (hold: "popcorn" | "cone" | "cup") => {
    const hero = crowd()?.hero;
    if (!hero) return;
    hero.hold = hold;
    left = BITES;
    chew = 3;
    drive()?.sound.bit("coin", 0.22);
    setTimeout(() => drive()?.sound.play("paper"), 380);
  };

  const aim = (level: 0 | 1 | 2) => {
    const hero = crowd()?.hero, d = drive();
    if (!hero || !d || d.foot.s.mode === "ride" || level === shot) level = 0;
    if (!hero || !d || level === shot) return;
    if (!shot && level) kept = hero.hold;
    if (!level) hero.hold = kept;
    else hero.hold = level === 1 ? "phone" : null;
    hero.aim = level === 1 ? 1 : 0;
    shot = level;
    d.peek(level);
    film.show(level > 0);
    if (level) d.sound.play("tick");
  };
  const shoot = () => {
    if (!shot) return false;
    film.take();
    drive()?.sound.bit("shutter", 0.4);
    return true;
  };

  return {
    group, spots, phone, birds: () => birds?.birds, bubbles, film,
    rides: { spots, deeds },
    after() {
      const d = drive(), green = ctx.parts.green as { benches?: { x: number; z: number; yaw: number }[]; loose?: Loose[]; balloon?: Kind } | undefined;
      if (!d || !green?.benches) return;
      probe = d.probe();
      const homes = new Map((green.loose ?? []).map((l) => [l.id, l.group.position.clone()])), upright = (id: string) => { const l = green.loose!.find((q) => q.id === id); return !l || l.group.position.distanceTo(homes.get(id)!) < 0.2; };
      green.benches.forEach((b, i) => { for (const s of [-0.42, 0.42]) spots.push(seat(`bench.${i}${s > 0 ? "r" : "l"}`, b.x, b.z, b.yaw, s)); });
      for (const [id, hold, words, x, z, reach] of [["popcorn", "popcorn", "Popcorn", 5.85, -32.6, 1.5], ["ices", "cone", "Ice cream", -7.4, -67, 1.7], ["lemonade", "cup", "Lemonade", -8.5, -155.9, 2.4]] as const)
        deeds.push({ id, at: [x, 1.18, z], reach, words: () => (crowd()?.hero && !food() && !shot && (id !== "popcorn" || upright("wagon")) ? words : null), run: () => { buy(hold); if (id === "ices") hear("shopbell", 0.2, x, z); } });
      if (green.balloon) {
        const { colours } = green.balloon;
        air = floats(ctx, group, green.balloon);
        deeds.push({ id: "balloon", at: [6.1, 1.3, -14.2], reach: 1.5, words: () => (air!.mine || shot || !upright("balloons") ? null : "Balloon"), run: () => {
          air!.take(6.02, 2.7, -14.1, colours[(colour = (colour * 3 + 1) % colours.length)]);
          const hero = crowd()?.hero;
          if (hero && !hero.hold) hero.hold = "balloon";
          d.sound.bit("coin", 0.22);
          d.note("<kbd>G</kbd><b>Let go</b>", 5);
        } });
      }
      for (const l of green.loose ?? []) if (l.ring === "tin" && l.size[1] === 1) deeds.push({ id: "bin", get at(): V3 { const p = l.group.position; return [p.x, p.y + 0.85, p.z]; }, reach: 1.15, words: () => (food() && left <= 0 && Math.abs(l.group.rotation.x) + Math.abs(l.group.rotation.z) < 0.3 ? "Throw away" : null), run: () => { const hero = crowd()!.hero!; hero.hold = air?.mine ? "balloon" : null; d.sound.play("paper"); } });
      const clear = (x: number, z: number) => probe!.near(x, z).every((s) => {
        if ("r" in s) return Math.hypot(s.x - x, s.z - z) > s.r + 0.16;
        const [ex, ez] = [s.b[0] - s.a[0], s.b[1] - s.a[1]], t = Math.min(1, Math.max(0, ((x - s.a[0]) * ex + (z - s.a[1]) * ez) / (ex * ex + ez * ez || 1)));
        return Math.hypot(s.a[0] + ex * t - x, s.a[1] + ez * t - z) > 0.2;
      });
      birds = flock(ctx, group, probe.height, [[1.6, 9.6, 8], [-2.4, -45.6, 7], [2.1, -67, 6]], clear, (x, z, n) => hear("wings", 0.3 + Math.min(0.4, n * 0.07), x, z));
    },
    key(key: string, down: boolean, repeat: boolean) {
      if (!["q", "p", "g", "v"].includes(key) || (key === "v" && !shot)) return false;
      if (!down || repeat) return true;
      const hero = crowd()?.hero, d = drive();
      if (!hero || !d) return true;
      if (key === "p") { if (shot) aim(0); else phone.set(!phone.on); }
      if (key === "v") aim(shot === 1 ? 2 : 1);
      if (key === "g" && air?.mine) { air.drop(); if (hero.hold === "balloon") hero.hold = null; }
      if (key === "q" && d.foot.s.mode === "foot" && !shot) { hero.wave = 2.4; wavedAt = ctx.time; answered = false; }
      return true;
    },
    shoot, shown: film.shown,
    update(dt: number) {
      const d = drive(), people = crowd(), hero = people?.hero, guests = people?.guests ?? [];
      if (!d || !hero || dt <= 0) return;
      const { foot } = d, mode = foot.s.mode, [hx, , hz] = foot.here();
      hero.stow = mode !== "foot" && !foot.s.spot?.sit;
      if (hero.stow && shot) aim(0);
      film.button(ctx.low && !phone.on);
      const here = foot.world();
      phone.update(mode === "ride" ? ctx.ride.x : hx, mode === "ride" ? ctx.ride.z : hz, mode === "ride" ? ctx.ride.heading : here.yaw, !hero.stow);
      if (food() && left > 0 && !hero.stow && !shot && (chew -= dt) < 0) {
        hero.bite = 1;
        left--;
        chew = 4.2 + Math.random() * 4.5;
      }
      if (!answered && ctx.time - wavedAt > 0.6) { answered = true; people!.greet?.(hx, hz); }
      afoot = mode === "foot" ? afoot + dt : 0;
      if (!taught && afoot > 7 && !ctx.low) { taught = true; d.note("<kbd>Q</kbd><b>Wave</b><kbd>P</kbd><b>Phone</b>", 6); }

      const scare = [{ x: hx, z: hz, fast: mode === "foot" ? foot.s.pace : 0 }], run = d.alone();
      if (mode === "ride") scare.push({ x: ctx.ride.x, z: ctx.ride.z, fast: Math.abs(ctx.ride.speed) });
      else if (mode === "spot" && run) scare.push({ x: run.x, z: run.z, fast: Math.abs(run.speed) * 1.6 });
      const { position: c } = ctx.camera;
      birds?.update(dt, scare, guests.filter((g) => !g.agent.group.parked && Math.abs(g.agent.z - c.z) < 50).map((g) => g.agent), hero.hold === "popcorn" && left > 0 && !hero.stow && foot.s.pace < 0.1 && (foot.s.still > 2.2 || mode === "spot") ? { x: hx, z: hz } : null);

      if (blower) {
        const { g } = blower, a = g.agent, [fx, fz] = [Math.sin(a.yaw), Math.cos(a.yaw)];
        if (ctx.time > blower.till || a.group.parked) blower = null;
        else if (ctx.time > blower.next) {
          const x = a.x + fx * (g.off + 0.26), z = a.z + fz * (g.off + 0.26), low = g.act === "walk" || g.act === "stand" ? 1.35 * g.size * (g.kid ? 0.78 : 1) : 0.95;
          bubbles.puff(x, probe!.height(x, z) + low, z, fx * 0.9 + a.vx, fz * 0.9 + a.vz, 5 + Math.floor(Math.random() * 8));
          blower.next = ctx.time + 0.9 + Math.random() * 1.6;
          if (Math.random() < 0.2) hear("laugh", 0.3, a.x, a.z);
        }
      } else if ((nextKid -= dt) < 0) {
        const kids = guests.filter((g) => g.kid && !g.agent.group.parked && !g.hold && g.act !== "drive" && Math.hypot(g.agent.x - c.x, g.agent.z - c.z) < 22);
        nextKid = kids.length ? 8 + Math.random() * 14 : 3;
        if (kids.length) blower = { g: kids[Math.floor(Math.random() * kids.length)], till: ctx.time + 12, next: 0 };
      }
      bubbles.update(dt);

      const shop = Math.hypot(c.x - 6, c.z + 14);
      if (shop < 55 && (stray -= dt) < 0) {
        const { colours } = (ctx.parts.green as unknown as { balloon: Kind }).balloon;
        stray = 80 + Math.random() * 110;
        air?.stray(6 + Math.random() * 0.3, 3.5, -14.05, colours[Math.floor(Math.random() * colours.length)]);
      }
    },
    dress() {
      const d = drive(), hero = crowd()?.hero;
      if (!d || !hero || shot !== 2 || d.foot.s.mode !== "foot") return;
      const { foot } = d;
      const yaw = foot.s.face = foot.s.yaw, f = new T.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)), r = way.set(Math.cos(yaw), 0, -Math.sin(yaw));
      face.set(hero.x, hero.y + 1.6, hero.z);
      const back = Math.min(0.98, d.lens.blocks.clear(face, at.copy(face).addScaledVector(f, 1.2), null) - 0.12);
      eye.copy(face).addScaledVector(f, Math.max(0.5, back)).addScaledVector(r, 0.2);
      eye.y += 0.17 - foot.s.pitch * 0.4;
      hero.look = -0.24;
      hero.nod = -0.12;
      hero.still = 0;
      hero.hands[1] = { at: [eye.x - f.x * 0.2 + r.x * 0.1, eye.y - 0.24, eye.z - f.z * 0.2 + r.z * 0.1], fist: "half" };
    },
    pose(dt: number) {
      const d = drive(), people = crowd(), hero = people?.hero;
      if (!d || !hero) return;
      const { foot } = d, e = foot.world(), [rx, rz] = [Math.cos(e.yaw), -Math.sin(e.yaw)];
      if (hero.on && hero.hold === "balloon" && !hero.seat && people!.palm) hand.copy(people!.palm);
      else if (hero.on) hand.set(hero.x + Math.cos(hero.yaw) * 0.27, (hero.seat ? hero.seat.hip[1] + 0.12 : hero.y + 0.86), hero.z - Math.sin(hero.yaw) * 0.27);
      else hand.set(e.x + rx * 0.34, e.y - 0.55, e.z + rz * 0.34);
      air?.update(dt, hand);
      if (shot !== 2 || foot.s.mode !== "foot") return;
      const { camera: cam } = ctx, r = way;
      cam.position.copy(eye);
      cam.lookAt(at.copy(face).addScaledVector(r, -0.22).setY(face.y + 0.03));
      cam.updateMatrixWorld();
    },
  };
};
