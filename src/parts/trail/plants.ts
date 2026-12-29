import * as T from "three";

import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import type { Ctx, Part, Solid } from "../../core/types";
import { W_TREES } from "../../core/west-plan";
import { type Card, FIG, GUM, OAK, PEPPER, screen, SPRUCE, STONE, THICK, thin } from "../beds/screen";
import { fans, palm } from "../beds/trees";
import { prune } from "../grove/clear";
import { type Bed, nursery as flowers } from "../grove/flowers";
import { looks, wind } from "../grove/look";
import { Area, noise, smooth, Turf } from "../grove/space";
import { nursery } from "../grove/trees";
import { hex, type Plant, type Shape, Thicket, type Tint } from "../grove/weave";
import { level, planted } from "./ground";
import { planters, SHORE, WEST } from "./plan";

type Stock = { shapes: Shape[]; name: Record<string, number>; near: number[] };
const STAND: Record<number, [string, number]> = {
  2: ["airy", 0.55], 3: ["olive", 1], 4: ["elm", 0.7], 7: ["elm", 0.95], 10: ["olive", 0.85], 12: ["airy", 1.05], 13: ["elm", 0.85], 17: ["olive", 1.1], 31: ["pineB", 0.8],
  0: ["shadeA", 0.8], 1: ["queen", 0.85], 9: ["queen", 1], 33: ["queen", 0.9], 65: ["fan", 1], 75: ["fan", 0.9], 79: ["shadeB", 0.75],
};
const MORE: [string, number, number, number][] = [["pineB", -130.4, -197.6, 0.75], ["elm", -113.4, -199.6, 0.8], ["olive", -119.6, -190.2, 1], ["elm", -122.4, -180.2, 0.95], ["airy", -102.4, -180.6, 0.8], ["pineB", -110.8, -208.2, 0.5], ["elm", -130.1, -159.6, 0.8], ["airy", -129.3, -143.8, 0.9], ["queen", -130.8, -128.6, 1.05], ["fan", -129.9, -130.6, 0.8], ["queen", -98.8, -102.2, 0.75], ["fan", -113, -109.6, 0.9], ["queen", -119.2, -91.6, 1], ["fan", -121, -93.6, 0.9], ["queen", -72, -118.6, 0.95], ["fan", -67.4, -127.8, 0.9], ["queen", -65, -137.4, 0.9]];
const GIRTH: Record<string, number> = { shadeA: 0.32, shadeB: 0.34, airy: 0.13, elm: 0.26, olive: 0.36, pineB: 0.33, queen: 0.17, fan: 0.13 };
const BANK: P[] = [[WEST, -152], [WEST, -85.95], [-113, -85.95], [-113.6, -80], [-117, -70], [-128.2, -58], [-139.4, -48.4], [-143.6, -47.6], [-147, -36], [-196, -36], [-196, -150], [-168, -149.6]];
export const slope = (x: number, z: number) => level(x, z) - 0.02 + smooth(WEST, -158, x) * (0.9 + noise(x * 0.06, z * 0.06) * 1.3) * smooth(-151, -138, z);

export const grow = (ctx: Ctx, near: T.Group, far: T.Group) => {
  const solids: Solid[] = [], full = { value: 1 }, want = { value: 0.3 }, goal = ctx.low ? 50000 : 90000;
  let crowns: Thicket | undefined, floor: Thicket | undefined, last = 0;
  const plant = async () => {
    const from = ctx.parts.grove as (Part & { stock?: Stock; bloom?: Record<string, Bed> }) | undefined, base: Stock = from?.stock ?? (nursery(ctx.low ? 0.6 : 1) as Stock), beds = from?.bloom ?? flowers(ctx.low ? 0.7 : 1);
    const own: [string, Shape, number][] = [
      ["queen", palm({ seed: 12, high: 8.6, lean: 0.9, foot: 0.17, neck: 0.12, head: 0.17, bark: 1, barkTint: "#a59b8c", per: 5, fronds: 25, long: 3.5, wide: 1.15, cell: 1, up: [1.4, -0.35], sag: 2.1, vee: 0.28, tints: ["#7f8f62", "#728257", "#8b9a6d"], dead: 3 }), 17],
      ["fan", fans({ seed: 31, high: 4.6, foot: 0.13, neck: 0.11, count: 30, size: 0.95, tints: ["#74825c", "#677550", "#808d66"], skirt: 9 }), 14],
    ];
    const stock: Stock = { shapes: [...base.shapes, ...own.map((o) => o[1])], near: [...base.near, ...own.map((o) => o[2])], name: { ...base.name, ...Object.fromEntries(own.map(([n], i) => [n, base.shapes.length + i])) } };
    const r = random(1957), tall: Plant[] = [], low: Plant[] = [], cards: Card[] = [], hard: Solid[] = [], mulch = new Turf(), order = Object.keys(beds), stems: { x: number; z: number; r: number }[] = [];
    const tone = (): Tint => { const v = 0.87 + r() * 0.26, w = (r() - 0.5) * 0.12; return [v * (1 + w), v, v * (1 - w)]; };
    const top = (x: number, z: number) => level(x, z) + (planted(x, z)?.high ?? 0) - 0.08;
    const tree = (name: string, x: number, z: number, size: number) => { const i = stock.name[name]; if (i === undefined) return; tall.push({ shape: i, x, y: top(x, z) - 0.04, z, yaw: r() * 6.283, size, tint: tone(), near: stock.near[i] * size }); stems.push({ x, z, r: GIRTH[name] * size + 0.18 }); hard.push({ x, z, r: GIRTH[name] * size + 0.05 }); };
    W_TREES.forEach(([x, z], i) => { const s = STAND[i]; if (s && planted(x, z)) tree(s[0], x, z, s[1]); });
    for (const [n, x, z, s] of MORE) if (planted(x, z) && !stems.some((q) => Math.hypot(q.x - x, q.z - z) < 1)) tree(n, x, z, s);
    const put = (name: string, x: number, z: number, size: number) => {
      if (stems.some((s) => Math.hypot(s.x - x, s.z - z) < s.r)) return;
      const b = beds[name], i = stock.name[name];
      if (b) low.push({ shape: order.indexOf(name), x, y: top(x, z) + 0.01, z, yaw: r() * 6.283, size, tint: tone(), near: b.near * size * (b.cast ? 1 : -1) });
      else if (i !== undefined) tall.push({ shape: i, x, y: top(x, z) - 0.03, z, yaw: r() * 6.283, size, tint: tone(), near: stock.near[i] * size });
    };
    const drift = (names: string[], x: number, z: number, wide: number, slip: number) => names[Math.floor(Math.max(0, Math.min(0.999, (noise(x * wide + slip, z * wide + 7) - 0.5) * 1.5 + 0.5)) * names.length)];
    planters.forEach((p, i) => {
      const a = new Area(p.line.filter((_, j) => j % 2 === 0).map((q): P => { const s = planted(q.x + q.nx * 0.4, q.z + q.nz * 0.4) === undefined ? -1 : 1; return [q.x + q.nx * 0.36 * s, q.z + q.nz * 0.36 * s]; }));
      if (a.p.length < 3) return;
      mulch.add(a, 0.9, (x, z) => top(x, z) - 0.01, 0.1, (x, z) => ({ tint: hex(p.wild ? "#4c6037" : "#8a7a52"), much: p.wild ? 0.5 : 0.25 * noise(x, z) }));
      a.scatter(p.wild ? 0.62 : 0.8, r, (x, z, e) => put(p.wild ? drift(e < 0.5 ? ["ivy", "fern", "geranium"] : ["fern", "ivy", "fern", "geranium"], x, z, 0.5, i) : drift(e < 0.6 ? ["tuft", "yellow", "aloe", "alyssum"] : ["aloe", "yellow", "stick", "red", "tuft", "geranium"], x, z, 0.45, i), x, z, 0.8 + r() * 0.5), 0.12);
      a.scatter(p.wild ? 1.25 : 1.9, r, (x, z, e) => { if (e > 0.5) put(p.wild ? drift(["tall", "shrub", "spread", "bright"], x, z, 0.5, i) : drift(["shrub", "rose", "shrub"], x, z, 0.4, i), x, z, 0.5 + r() * 0.4); }, 0.5);
    });
    const bank = new Area(BANK);
    mulch.add(bank, 3.2, slope, 0.2, (x, z) => ({ tint: hex(noise(x * 0.2, z * 0.2) > 0.5 ? "#4f6438" : "#5b6d3c"), much: 0.95 }));
    // the foot of the wood, right behind the railing: fern, ivy and flowers thick enough to hide the soil
    const under = (name: string, x: number, z: number, size: number) => { const b = beds[name]; if (b) low.push({ shape: order.indexOf(name), x, y: slope(x, z) - 0.02, z, yaw: r() * 6.283, size, tint: tone(), near: b.near * size * (b.cast ? 1 : -1) }); };
    bank.scatter(0.72, r, (x, z, e) => { if (x > -150 && z < -84 && e < 9 && x < WEST - 0.35 && r() > e * 0.085) under(drift(e < 1.6 ? ["ivy", "fern", "geranium", "iris"] : ["fern", "ivy", "fern", "reed", "geranium"], x, z, 0.42, 3), x, z, 1.05 + r() * 0.75); }, 0.2);
    bank.scatter(1.9, r, (x, z, e) => { if (x > -149 && z < -84 && e > 0.9 && e < 7) under(drift(["shrub", "tall", "bright", "spread", "rose"], x, z, 0.4, 9), x, z, 0.75 + r() * 0.6); }, 0.9);
    const pick = (list: number[], x: number, z: number, slip: number) => list[Math.floor(Math.max(0, Math.min(0.999, (noise(x * 0.12 + slip, z * 0.12 + 3) - 0.5) * 1.7 + 0.5 + (r() - 0.5) * 0.4)) * list.length)];
    const card = (x: number, z: number, cell: number, high: number) => cards.push({ x, y: slope(x, z) - 0.25, z, cell, high, tone: (0.8 + r() * 0.36) * (cell === PEPPER ? 0.72 : cell === THICK ? 0.85 : 1) });
    bank.scatter(2.5, r, (x, z, e) => { if (e < 14 && x < SHORE - 1.4) card(x, z, THICK, 1.8 + r() * 2.4); }, 1.1);
    bank.scatter(5.4, r, (x, z) => { if (x < -146 || z > -80) card(x, z, pick([OAK, FIG, PEPPER, OAK, FIG], x, z, 0), 6.5 + r() * 5); }, 2.8);
    bank.scatter(7.5, r, (x, z) => { if (x < -152) card(x, z, pick([GUM, SPRUCE, STONE, GUM, SPRUCE], x, z, 60), 11.5 + r() * 7); }, 3.5);
    await prune(stock.shapes, tall, hard); await prune(Object.values(beds).map((b) => b.shape), low, hard); thin(cards);
    solids.push(...hard);
    const pack = <V>(list: V[], plants: { shape: number }[]) => { const used = [...new Set(plants.map((p) => p.shape))].sort((a, b) => a - b); for (const p of plants) p.shape = used.indexOf(p.shape); return used.map((i) => list[i]); };
    const look = looks(ctx, { full, palm: "beds/palm.webp" }), high = look.plant(0.1, [2.7, 3.2]), beneath = look.plant(0.16, [2.6, 1.7]);
    crowns = new Thicket(pack(stock.shapes, tall), tall, high.body, high.depth, full, want, ctx.camera, high.shade, 0.03);
    floor = new Thicket(pack(Object.values(beds).map((b) => b.shape), low), low, beneath.body, beneath.depth, full, want, ctx.camera, beneath.shade, 0.065);
    crowns.name = "trail-crowns"; floor.name = "trail-floor";
    const soil = new T.Mesh(mulch.build(), look.ground("green/tex/wood_chips_color.webp", "green/tex/wood_chips_normal.webp", 1.1, [80, 56, 27], "#4a3626", false)), wall = screen(ctx, cards), glimpse = wall.clone();
    soil.name = "trail-mulch"; soil.receiveShadow = true;
    near.add(crowns, floor, soil, wall); far.add(glimpse);
  };
  return {
    solids, plant,
    update(dt: number) {
      if (!ctx.parts.grove) { wind.force.value = ctx.calm ? 0 : 1; if (!ctx.calm) wind.time.value += dt; }
      if (!crowns || !floor || !near.visible) return;
      const mirrored = crowns.mirrored + floor.mirrored, seen = crowns.seen + floor.seen;
      crowns.mirrored = floor.mirrored = 0;
      if (seen > 0 && ctx.time > last) { last = ctx.time; const next = Math.min(2.5, want.value * (goal / (seen + (mirrored > goal * 0.4 ? 0 : mirrored)))); want.value += (Math.max(0.02, next) - want.value) * (next < want.value ? 0.6 : 0.2); }
    },
  };
};
