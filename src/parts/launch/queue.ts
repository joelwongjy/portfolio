import { add, lerp, M, sub, unit, cross, type Kit, type Q } from "./kit";
import type { V } from "./path";
import { ARCH, DECK, doorway, FOOT, HALL, LANE, laneOne, laneTurn, laneTwo, LEG, legOne, legTwo, LOW, MID, OVER, PORT, SHIFT, STAIR, stairOver, stairUp, WAY } from "./plan";
import { BOX } from "./print";

const SHELL = { c: "#b9b3aa", rough: 0.42, mode: M.panel }, PLATE = { c: "#cfc9bf", rough: 0.38 }, DARK = { c: "#17181c", rough: 0.7 }, RIB = { c: "#8d8984", rough: 0.35, mode: M.brushed }, CARPET = { c: "#23262f", rough: 0.42, mode: M.floor }, RAIL = { c: "#b98a68", rough: 0.24, mode: M.rail };
type On = (t: number, s: number, y: number) => V;

export const inset = (k: Kit, c: [V, V, V, V], eye: V, lift = 0.03, look = PLATE, chop = 0.14) => {
  let n = unit(cross(sub(c[1], c[0]), sub(c[3], c[0]))); if (n[0] * (eye[0] - c[0][0]) + n[1] * (eye[1] - c[0][1]) + n[2] * (eye[2] - c[0][2]) < 0) n = [-n[0], -n[1], -n[2]];
  const cut: V[] = []; c.forEach((p, i) => { const a = c[(i + 3) % 4], b = c[(i + 1) % 4], la = Math.hypot(...sub(a, p)), lb = Math.hypot(...sub(b, p)); cut.push(lerp(p, a, Math.min(0.45, chop / la)), lerp(p, b, Math.min(0.45, chop / lb))); });
  const mid = cut.reduce((a, b) => add(a, b, 1 / cut.length), [0, 0, 0] as V), grow = (f: number, d: number) => cut.map((p) => add(lerp(mid, p, f), n, d)), outer = grow(1.028, 0.006), low = grow(1, 0.004), top = grow(1, lift), face = grow(0.985, lift + 0.008);
  k.use(DARK); k.plate(outer, eye);
  k.use(look); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, m = lerp(low[i], low[j], 0.5); k.quad(low[i], low[j], top[j], top[i], { eye: add(m, sub(m, mid), 2) }); k.quad(top[i], top[j], face[j], face[i], { eye }); }
  k.quad(face[0], face[1], face[2], face[7], { eye }); k.quad(face[7], face[2], face[3], face[6], { eye }); k.quad(face[6], face[3], face[4], face[5], { eye });
  return { mid: add(mid, n, lift + 0.012), n };
};

const treads = (k: Kit, on: On, from: number, to: number, half: number) => {
  const rise = on(to, 0, 0)[1] - on(from, 0, 0)[1], n = Math.max(2, Math.round(Math.abs(rise) / 0.165)), at = (i: number) => from + ((to - from) * i) / n, up = Math.sign(rise) * Math.sign(to - from);
  const flat = (t: number, e: number, y: number): V => { const p = on(t, e, 0); return [p[0], y, p[2]]; };
  half += 0.03;
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)], y = on((a + b) / 2, 0, 0)[1], w = y + rise / n, lip = up > 0 ? b : b, eye = on((a + b) / 2, 0, 9), back = add(on(a, 0, 0), sub(on(a, 0, 0), on(b, 0, 0)), rise > 0 ? 4 : -4);
    k.use({ c: "#2b2d34", rough: 0.6, mode: M.floor }); k.quad(flat(a, -half, y), flat(b, -half, y), flat(b, half, y), flat(a, half, y), { eye });
    if (i < n - 1) { k.use({ c: "#4a4d55", rough: 0.5 }); k.quad(flat(lip, -half, y), flat(lip, half, y), flat(lip, half, w), flat(lip, -half, w), { eye: add(back, [0, 1, 0]) }); }
    const nose = rise > 0 ? a : b, inn = rise > 0 ? 0.045 : -0.045; k.use({ c: "#e9b04a", rough: 0.5, glow: 0.35 }); k.quad(flat(nose, -half, y + 0.004), flat(nose + inn, -half, y + 0.004), flat(nose + inn, half, y + 0.004), flat(nose, half, y + 0.004), { eye });
  }
};
const passage = (k: Kit, on: On, from: number, to: number, o: { skipL?: Q[]; skipR?: Q[]; high?: number; beam?: number; decal?: number[]; rail?: boolean; half?: number; steps?: Q } = {}) => {
  const { high = 2.95, beam = 2.9, half = 1.3 } = o, n = Math.max(1, Math.round((to - from) / 0.8)), lean = 0.26, wall = (t: number, e: number, h: number): V => on(t, e * (half - (lean * Math.max(0, h - 0.35)) / (high - 0.35)), h);
  const open = (t: number, e: number) => (e < 0 ? o.skipL : o.skipR)?.some(([a, b]) => t > a && t < b);
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n], m = (a + b) / 2, eye = on(m, 0, 1.4);
    if (!o.steps || m < o.steps[0] || m > o.steps[1]) k.use(CARPET).quad(on(a, -half, 0), on(b, -half, 0), on(b, half, 0), on(a, half, 0), { eye, uv: [[a, 0], [b, 0], [b, 2 * half], [a, 2 * half]] });
    k.use(DARK); k.quad(on(a, -half + lean, high), on(b, -half + lean, high), on(b, half - lean, high), on(a, half - lean, high), { eye });
    for (const e of [-1, 1]) { if (open(m, e)) continue; k.use({ ...DARK, c: "#25262b" }); k.quad(on(a, e * half, -0.2), on(b, e * half, -0.2), on(b, e * half, 0.35), on(a, e * half, 0.35), { eye }); k.use(SHELL); k.quad(wall(a, e, 0.35), wall(b, e, 0.35), wall(b, e, high), wall(a, e, high), { eye, uv: [[a, 0], [b, 0], [b, high], [a, high]] }); }
  }
  if (o.steps) treads(k, on, ...o.steps, half);
  const count = Math.floor((to - from) / beam);
  for (let i = 0; i <= count; i++) for (const e of [-1, 1]) {
    const t = from + i * beam, tip = i % 2 ? -0.85 : 0.85;
    if (t + Math.min(0, tip) > from - 0.1 && t + Math.max(0, tip) < to + 0.1 && !open(t, e) && !open(t + tip, e)) { const [a, b] = [wall(t, e * 0.985, 0.04), wall(t + tip, e * 0.985, high)]; k.use(RIB); k.bar(a, b, 0.24, 0.2, sub(on(t + 1, 0, 0), on(t, 0, 0))); }
    const s = t + 0.35 + (tip > 0 ? 0.2 : 0), f = Math.min(to, t + beam) - 0.35 - (tip > 0 ? 0 : 0.2);
    if (f - s < 0.9 || open(s, e) || open(f, e) || open((s + f) / 2, e)) continue;
    const shift = tip > 0 ? 0.62 : -0.62, eye = on((s + f) / 2, 0, 1.4), w = tip > 0 ? [s + 0.05, f - 0.35, f - 0.02, s + shift] : [s + 0.35, f - 0.05, f + shift, s + 0.02];
    const { mid, n: out } = inset(k, [wall(w[0], e, 0.55), wall(w[1], e, 0.55), wall(w[2], e, high - 0.4), wall(w[3], e, high - 0.4)], eye);
    if (o.decal?.includes(i * e)) { const u = unit(sub(wall(1, e, 2), wall(1, e, 1))), r = cross(u, out); k.use({ c: "#fff", rough: 0.5, mode: M.print }); k.card(add(add(mid, u, 0.25), out, 0.004), r, u, 0.72, 0.72, BOX.bay); }
  }
  if (o.rail !== false) for (const e of [-1, 1]) {
    const ts = Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n); let run: V[] = [];
    const flush = () => { if (run.length > 1) { k.use(RAIL); k.pipe(run, 0.024, 8); } run = []; };
    for (const t of ts) { if (open(t, e)) flush(); else run.push(on(t, e * (half - 0.13), 0.92)); } flush();
    for (let t = from + 0.4; t < to; t += 1.45) if (!open(t, e)) { k.use(RAIL); k.bar(on(t, e * (half - 0.13), 0.9), on(t, e * (half - 0.02), 0.84), 0.03); }
  }
};
const down = (k: Kit, p: V, tone: string, glow = 3) => { k.use({ c: "#3a3c42", rough: 0.4 }); k.turn([[0.15, 0], [0.15, -0.03], [0.11, -0.035], [0.11, 0.02]], p, 14); k.use({ c: tone, glow }); k.plate(Array.from({ length: 10 }, (_, i): V => [p[0] + Math.sin(i * 0.628) * 0.11, p[1] - 0.012, p[2] + Math.cos(i * 0.628) * 0.11]), [p[0], p[1] - 3, p[2]]); };

export const lobby = (k: Kit) => {
  const h = HALL.half, top = HALL.top, eye: V = [0, 1.5, 5];
  k.use({ c: "#3a3b41", rough: 0.32, mode: M.floor }); k.floor([[-h, -0.9], [h, -0.9], [h, 12.4], [-h, 12.4]], 0.02); k.floor([[h, 9.7], [3.1, 9.7], [3.1, 12.4], [h, 12.4]], 0.02);
  k.use({ c: "#dcdad4", rough: 0.5, mode: M.panel }); for (const e of [-1, 1]) k.quad([e * h, 0, -0.9], [e * h, 0, e > 0 ? HALL.bend : HALL.to], [e * h, top, e > 0 ? HALL.bend : HALL.to], [e * h, top, -0.9], { eye });
  k.quad([-h, 0, HALL.to], [3.1, 0, HALL.to], [3.1, top, HALL.to], [-h, top, HALL.to], { eye });
  k.quad([h, 2.95, HALL.bend], [h, 2.95, HALL.to], [h, top, HALL.to], [h, top, HALL.bend], { eye });
  k.use({ c: "#d3d1ca", rough: 0.85 }); k.floor([[-h, -0.9], [h, -0.9], [h, 12.4], [-h, 12.4]], top, true);
  const z = 4.3, ring = (w: number, m: number, b: number, y: number, d: number): V[] => [[-m, 0, z + d], [-w, 1.5, z + d], [-w, y - 0.3, z + d], [-b, y, z + d], [b, y, z + d], [w, y - 0.3, z + d], [w, 1.5, z + d], [m, 0, z + d]];
  const lead = ring(2.32, 1.72, 2.05, 2.92, -0.26), back = ring(2.02, 1.5, 1.8, 2.66, 0.32), rim: V[] = [[-h, 0, z - 0.26], [-h, 1.5, z - 0.26], [-h, top, z - 0.26], [-h, top, z - 0.26], [h, top, z - 0.26], [h, top, z - 0.26], [h, 1.5, z - 0.26], [h, 0, z - 0.26]];
  for (let i = 0; i < 7; i++) {
    k.use({ c: "#a8a7a4", rough: 0.3, mode: M.brushed }); k.quad(rim[i], rim[i + 1], lead[i + 1], lead[i], { eye: [0, 1.5, 0] });
    k.use({ c: "#30323a", rough: 0.4 }); k.quad(lead[i], lead[i + 1], back[i + 1], back[i], { eye: [0, 1.5, z] });
    const a = lerp(lead[i], back[i], 0.12), b = lerp(lead[i + 1], back[i + 1], 0.12), c = lerp(lead[i + 1], back[i + 1], 0.42), d = lerp(lead[i], back[i], 0.42), l = Math.hypot(...sub(b, a)), n = Math.max(1, Math.round(l / 0.12));
    k.use({ c: "#2a49ff", rough: 0.3, glow: 2.6 }); for (let j = 0; j < n; j++) { const [s, e] = [(j + 0.16) / n, (j + 0.84) / n], lift = (p: V): V => add(p, unit(sub([0, 1.4, z], p)), 0.012); k.quad(lift(lerp(a, b, s)), lift(lerp(a, b, e)), lift(lerp(d, c, e)), lift(lerp(d, c, s)), { eye: [0, 1.5, z] }); }
  }
  k.use({ c: "#54565d", rough: 0.35 }); k.box(-1.95, 1.95, 2.96, 3.36, z - 0.36, z - 0.28);
  k.use({ c: "#fff", mode: M.print, glow: 2.1 }); k.card([0, 3.16, z - 0.372], [-1, 0, 0], [0, 1, 0], 3.7, 0.54, BOX.name);
  const wash: [number, V[]][] = [[-1, []], [1, []]]; void wash;
  for (const [x, w] of [[-1.7, 1.2], [1.7, 9.6], [-1.7, 9.6], [0, 6.9], [1.7, 1.2]]) down(k, [x, top, w], "#eaf1ff");
  k.use({ c: "#8f9299", rough: 0.35, mode: M.brushed }); for (const x of [-1.5, 1.5]) k.box(x - 0.05, x + 0.05, 0, 1.02, 5.2, 5.3);
  k.use({ c: "#fff", mode: M.print, rough: 0.5 }); k.card([-h + 0.012, 1.6, 7], [0, 0, -1], [0, 1, 0], 0.72, 0.86, BOX.safety);
  k.use({ c: "#1b1c20", rough: 0.5 }); k.box(-h, -h + 0.08, 1.15, 2.05, 8.2, 9.56); k.use({ c: "#fff", mode: M.screen, glow: 1.5 }); k.card([-h + 0.09, 1.6, 8.88], [0, 0, -1], [0, 1, 0], 1.24, 0.8, BOX.next);
  k.lamp([0, 3.2, 1.4], [0.95, 1, 1.08], 1.9).lamp([0, 3.2, 6.9], [0.55, 0.62, 0.85], 1.8).lamp([-1, 3.1, 10.6], [0.5, 0.35, 0.4], 1.6).lamp([0, 2.7, 4.3], [0.08, 0.14, 0.95], 1.4).lamp([2.4, 2.2, 11], [1.3, 0.24, 0.08], 1.5);
};

const strip = (k: Kit, p: V, tone: string, way: 0 | 2) => { k.use({ c: tone, glow: 3.2 }); for (const d of [-0.16, 0, 0.16]) k.box(p[0] - (way ? 0.04 : 0.05 - d), p[0] + (way ? 0.04 : 0.05 + d), p[1], p[1] + 0.03, p[2] - (way ? 0.05 - d : 0.04), p[2] + (way ? 0.05 + d : 0.04)); };
const WARM: V = [1.75, 0.36, 0.1], COLD: V = [0.22, 0.3, 1.25], SOFT: V = [0.9, 0.86, 0.95];
export const corridors = (k: Kit) => {
  passage(k, (t, s, y) => [t, legOne(t) + y, 11.05 + s], 3, LEG.wide, { skipR: [[LEG.to, LEG.wide]], half: 1.35, steps: [4.6, 11.4], decal: [-1] });
  passage(k, (t, s, y) => [16.2 - s, legTwo(t) + y, t], HALL.to, 14, { half: 1.3, steps: [HALL.to, 14], rail: false });
  const eye: V = [16.2, 5, 16.4], n = 8, z0 = 13.94;
  treads(k, (t, s, y) => [16.2 - s, legTwo(t) + y, t], 14, LEG.up, 1.3);
  for (const x of [LEG.to, LEG.wide]) for (let i = 0; i < n; i++) { const [a, b] = [z0 + ((LEG.up - z0) * i) / n, z0 + ((LEG.up - z0) * (i + 1)) / n]; k.use(SHELL); k.quad([x, legTwo(a) - 0.2, a], [x, legTwo(b) - 0.2, b], [x, DECK, b], [x, DECK, a], { eye }); }
  for (const e of [-1, 1]) { const ts = [HALL.to + 0.3, 14, 16, LEG.up - 0.1]; k.use(RAIL); k.pipe(ts.map((z): V => [16.2 + e * 1.17, legTwo(z) + 0.92, z]), 0.024, 8); }
  k.use(DARK); k.quad([LEG.to, legTwo(14) + 2.9, 14], [LEG.wide, legTwo(14) + 2.9, 14], [LEG.wide, DECK, 14], [LEG.to, DECK, 14], { eye });
  k.use(SHELL); k.quad([LEG.wide, MID, 9.7], [LEG.wide, MID, 12.4], [LEG.wide, 6.1, 12.4], [LEG.wide, 6.1, 9.7], { eye: [16, 4.4, 11] });
  k.use(DARK); k.floor([[LEG.to, 9.7], [LEG.wide, 9.7], [LEG.wide, 12.4], [LEG.to, 12.4]], MID + 2.95, true);
  k.use({ c: "#1b1c20", rough: 0.5 }); k.box(17.3, 17.46, 4.6, 5.55, 10.2, 11.9); k.use({ c: "#fff", mode: M.screen, glow: 1.7 }); k.card([17.29, 5.07, 11.05], [0, 0, 1], [0, 1, 0], 1.5, 0.86, BOX.chart);
  for (const [x, z] of [[4.6, 10], [7.8, 12.1], [11, 10]]) { const y = legOne(x) + 2.86; k.lamp([x, y - 0.1, z], WARM, 1.25); strip(k, [x, y, z], "#ff6a2a", 0); }
  for (const [x, z] of [[14.2, 11.6], [16.9, 13.2]]) { const y = (z > 12.4 ? legTwo(z) : legOne(x)) + 2.86; k.lamp([x, y - 0.1, z], COLD, 1.25); strip(k, [x, y, z], "#5f86ff", 0); }
  k.lamp([9.4, 2.6, 12.2], [0.5, 0.08, 0.03], 0.7).lamp([12.8, 3.4, 9.9], [0.1, 0.14, 0.7], 0.8).lamp([16.2, 6, 15.6], [0.75, 0.78, 0.86], 2.6);
};
export const porch = (k: Kit) => {
  const { x0, x1, z0, z1, z2 } = PORT, top = DECK + 2.95, eye: V = [8.3, DECK + 1.5, 39];
  k.use(CARPET); k.floor([[x0, z0], [x1, z0], [x1, z2], [x0, z2]], DECK + 0.01); k.use(DARK); k.floor([[x0, z0], [x1, z0], [x1, z2], [x0, z2]], top, true);
  k.use(SHELL); k.quad([x0, DECK, z0], [x0, DECK, z1], [x0, top, z1], [x0, top, z0], { eye }); k.quad([x1, DECK, z0], [x1, DECK, z2], [x1, top, z2], [x1, top, z0], { eye }); k.quad([x0, DECK, z2], [x1, DECK, z2], [x1, top, z2], [x0, top, z2], { eye });
  inset(k, [[x1, DECK + 0.4, z0 + 0.4], [x1, DECK + 0.4, z2 - 0.4], [x1, top - 0.4, z2 - 0.7], [x1, top - 0.4, z0 + 0.9]], eye); inset(k, [[x0 + 0.3, DECK + 0.4, z2], [x1 - 0.3, DECK + 0.4, z2], [x1 - 0.6, top - 0.4, z2], [x0 + 0.3, top - 0.4, z2]], eye); inset(k, [[x0, DECK + 0.4, z0 + 0.4], [x0, DECK + 0.4, z1 - 0.3], [x0, top - 0.4, z1 - 0.6], [x0, top - 0.4, z0 + 0.4]], eye);
  k.use(RAIL); k.pipe([[x1 - 0.13, DECK + 0.92, z0 + 0.3], [x1 - 0.13, DECK + 0.92, z2 - 0.13], [x0, DECK + 0.92, z2 - 0.13]], 0.024, 8);
  passage(k, (t, s, y) => [-t, laneOne(-t) + y, 41.2 + s], -x0, 1.6, { half: 1.2, steps: [-4.4, 1.6], decal: [1] });
  for (const [x, z, c, tone] of [[8.3, 38, SOFT, "#eaf1ff"], [8.3, 41.2, COLD, "#5f86ff"], [4.6, 41.2, COLD, "#5f86ff"], [0.8, 41.2, COLD, "#5f86ff"]] as [number, number, V, string][]) { const y = laneOne(x) + 2.86; k.lamp([x, y - 0.12, z], c, 1.4); strip(k, [x, y, z], tone, x < 7 ? 2 : 0); }
};
export const lanes = (k: Kit) => {
  const { x0, x1, z0, z1 } = LANE, eye: V = [(x0 + x1) / 2, 3.8, 44];
  passage(k, (t, s, y) => [-t, laneOne(-t) + y, 41.2 + s], 1.6, -x1, { half: 1.2, decal: [-1] });
  passage(k, (t, s, y) => [(x0 + x1) / 2 - s, laneTurn(t) + y, t], PORT.z2, z0, { half: 1.3 });
  for (const [a, b, h] of [[PORT.z1, PORT.z2, 2.55], [z0, z1, 2.2]]) {
    k.use(CARPET); k.floor([[x0, a], [x1, a], [x1, b], [x0, b]], h); k.use(DARK); k.floor([[x0, a], [x1, a], [x1, b], [x0, b]], h + 2.95, true);
    k.use(SHELL); k.quad([x0, h, a], [x0, h, b], [x0, h + 2.95, b], [x0, h + 2.95, a], { eye }); const z = a === PORT.z1 ? a : b; k.quad([x0, h, z], [x1, h, z], [x1, h + 2.95, z], [x0, h + 2.95, z], { eye });
  }
  inset(k, [[x0, 2.95, PORT.z1 + 0.3], [x0, 2.95, z1 - 3.4], [x0, 5.05, z1 - 3.8], [x0, 5.05, PORT.z1 + 0.3]], eye);
  k.use({ c: "#1b1c20", rough: 0.5 }); k.box(x0 + 0.02, x0 + 0.1, 3.4, 4.5, 45.9, 47.7); k.use({ c: "#fff", mode: M.screen, glow: 1.6 }); k.card([x0 + 0.11, 3.95, 46.8], [0, 0, -1], [0, 1, 0], 1.6, 0.95, BOX.next);
  passage(k, (t, s, y) => [t, laneTwo(t) + y, 46.65 + s], x1, LEG.wide, { half: 1.15, steps: [0, 4.4], skipR: [[LEG.to, LEG.wide]], decal: [2, -5] });
  k.use(SHELL); k.quad([LEG.wide, FOOT, z0], [LEG.wide, FOOT, 50.35], [LEG.wide, FOOT + 2.95, 50.35], [LEG.wide, FOOT + 2.95, z0], { eye: [16, 0.4, 47] }); k.quad([LEG.to, FOOT, 50.35], [LEG.wide, FOOT, 50.35], [LEG.wide, FOOT + 2.95, 50.35], [LEG.to, FOOT + 2.95, 50.35], { eye: [16, 0.4, 47] });
  k.use(CARPET); k.floor([[LEG.to, z1], [LEG.wide, z1], [LEG.wide, 50.35], [LEG.to, 50.35]], FOOT); k.use(DARK); k.floor([[LEG.to, z1], [LEG.wide, z1], [LEG.wide, 50.35], [LEG.to, 50.35]], FOOT + 2.95, true);
  for (const x of [-3, -7.6]) { const y = laneOne(x) + 2.86; k.lamp([x, y - 0.12, 41.2], COLD, 1.3); strip(k, [x, y, 41.2], "#5f86ff", 2); }
  for (const z of [41.2, 44, 46.8]) { const y = laneTurn(z) + 2.86; k.lamp([-10.7, y - 0.12, z], z === 44 ? WARM : COLD, 1.3); strip(k, [-10.7, y, z], z === 44 ? "#ff6a2a" : "#5f86ff", 0); }
  for (const x of [-7, -3.4, 0.4, 4.2, 8, 11.6, 16]) { const y = laneTwo(x) + 2.86, hot = x > -4 && x < 5; k.lamp([x, y - 0.12, 46.8], hot ? WARM : COLD, 1.3); strip(k, [x, y, 46.8], hot ? "#ff6a2a" : "#5f86ff", 2); }
  k.lamp([16, FOOT + 2.6, 49.4], [0.4, 0.2, 0.8], 1.4);
};

export const WALL = 44.3, FRAMES: [number, number, number, number][] = [[0, OVER + 1.41, 1.68, 1.26], [1.42, OVER + 1.735, 0.8, 0.6], [1.42, OVER + 1.08, 0.8, 0.6], [-1.42, OVER + 1.735, 0.8, 0.6], [-1.42, OVER + 1.08, 0.8, 0.6]];
export const exit = (k: Kit) => {
  const Z0 = STAIR.z0 + SHIFT, Z1 = STAIR.z1 + SHIFT, mid = (Z0 + Z1) / 2, half = (Z1 - Z0) / 2, wide = (WAY.x1 - WAY.x0) / 2, cx = (WAY.x0 + WAY.x1) / 2, S = { c: "#8f8b86", rough: 0.55, mode: M.panel }, high = 2.3, STEEL = { c: "#c3c6cb", rough: 0.25, mode: M.rail };
  const up = (x: number) => LOW + stairOver(x);
  treads(k, (t, s, y) => [STAIR.x1 - t, up(STAIR.x1 - t) + y, mid + s], 0, STAIR.x1 - STAIR.x0, half); treads(k, (t, s, y) => [cx + s, stairUp(WAY.up - t) + y, WAY.up - t], 0, WAY.up - WAY.top, wide);
  for (const e of [-1, 1]) {
    const z = mid + e * half, eye: V = [-11, LOW + 2, mid]; k.use(S); k.quad([STAIR.x1, LOW, z], [STAIR.x0 - 0.1, OVER - 0.2, z], [STAIR.x0 - 0.1, OVER + high, z], [STAIR.x1, LOW + high + 0.4, z], { eye });
    k.use(STEEL); k.pipe([[STAIR.x1 + 0.2, LOW + 0.92, z - e * 0.09], [STAIR.x0, OVER + 0.92, z - e * 0.09]], 0.022, 8);
    const x = cx + e * wide; k.use(S); k.quad([x, -0.2, WAY.top], [x, OVER - 0.2, WAY.up], [x, OVER + high, WAY.up], [x, 2.6, WAY.top], { eye: [cx, 0, 16] });
    k.use(STEEL); k.pipe([[x - e * 0.09, 0.92, WAY.top], [x - e * 0.09, OVER + 0.92, WAY.up], [x - e * 0.09, OVER + 0.92, Z0 - 0.2]], 0.022, 8);
  }
  k.use(DARK); k.quad([WAY.x0, 2.6, WAY.top], [WAY.x1, 2.6, WAY.top], [WAY.x1, OVER + high, WAY.up], [WAY.x0, OVER + high, WAY.up], { eye: [cx, -1, 16] });
  k.quad([STAIR.x1 - 1.2, LOW + 2.85, Z0], [STAIR.x1 - 1.2, LOW + 2.85, Z1], [STAIR.x0, OVER + high, Z1], [STAIR.x0, OVER + high, Z0], { eye: [-12, -3, mid] });
  const y0 = OVER, y1 = OVER + high;
  k.use({ c: "#2b2d34", rough: 0.4, mode: M.floor }); k.floor([[WAY.x0, WAY.up], [WAY.x1, WAY.up], [WAY.x1, Z1], [WAY.x0, Z1]], y0); k.floor([[WAY.x1, Z0], [STAIR.x0, Z0], [STAIR.x0, Z1], [WAY.x1, Z1]], y0);
  k.use(DARK); k.floor([[WAY.x0, WAY.up], [WAY.x1, WAY.up], [WAY.x1, Z1], [WAY.x0, Z1]], y1, true); k.floor([[WAY.x1, Z0], [STAIR.x0, Z0], [STAIR.x0, Z1], [WAY.x1, Z1]], y1, true);
  for (const [x, a, b, e] of [[WAY.x0, WAY.up, Z1, 1], [WAY.x1, WAY.up, Z0, -1]] as const) { const eye: V = [cx, y0 + 1.4, 40]; k.use(S); k.quad([x, y0, a], [x, y0, b], [x, y1, b], [x, y1, a], { eye }); for (let z = a + 1.2, i = 0; z + 3.2 < b; z += 3.9, i++) { inset(k, [[x, y0 + 0.4, z], [x, y0 + 0.4, z + 3.2], [x, y1 - 0.25, z + 3.2 - (i % 2) * 0.5], [x, y1 - 0.25, z + (i % 2 ? 0 : 0.5)]], eye, 0.03, { c: "#a29d97", rough: 0.42 }); } void e; }
  k.use(S); k.quad([WAY.x0, y0, Z1], [STAIR.x0, y0, Z1], [STAIR.x0, y1, Z1], [WAY.x0, y1, Z1], { eye: [-15, y0 + 1, 63] }); k.quad([WAY.x1, y0, Z0], [STAIR.x0, y0, Z0], [STAIR.x0, y1, Z0], [WAY.x1, y1, Z0], { eye: [-15, y0 + 1, 63] });
  for (const z of [24.8, WALL]) { const x = WAY.x0 + 0.045; k.use({ c: "#141519", rough: 0.45 }); k.box(x, x + 0.08, y0 + 0.72, y0 + 2.1, z - 2.6, z + 2.6); k.use({ c: "#ff7a35", glow: 1.5 }); k.box(x, x + 0.1, y0 + 0.64, y0 + 0.68, z - 2.6, z + 2.6); if (z === WALL) { for (const [dz, y, w, h] of FRAMES) { k.use({ c: "#c3c6cb", rough: 0.25, mode: M.brushed }); k.box(x + 0.06, x + 0.096, y - h / 2 - 0.022, y + h / 2 + 0.022, z + dz - w / 2 - 0.022, z + dz + w / 2 + 0.022); } k.lamp([x + 0.7, y0 + 1.5, z], [0.32, 0.36, 0.45], 0.9); continue; } k.use({ c: "#fff", mode: M.screen, glow: 1.4 }); k.card([x + 0.092, y0 + 1.42, z - 1.6], [0, 0, -1], [0, 1, 0], 1.7, 1.12, BOX.chart); k.card([x + 0.092, y0 + 1.42, z + 1.6], [0, 0, -1], [0, 1, 0], 1.7, 1.12, BOX.next); }
  for (let z = 18, i = 0; z < Z0; z += 4.6, i++) { k.lamp([cx, y1 - 0.12, z], i % 3 === 2 ? [0.25, 0.4, 1.2] : [0.95, 0.5, 0.26], 1.2); k.use({ c: i % 3 === 2 ? "#6f97ff" : "#ffb066", glow: 3 }); k.box(cx - 0.5, cx + 0.5, y1 - 0.02, y1, z - 0.05, z + 0.05); }
  k.lamp([-14.4, y1 - 0.15, mid], [0.25, 0.4, 1.2], 1.2).lamp([-11, LOW + 3, mid], [0.25, 0.35, 1], 1.2).lamp([cx, 1.9, 14.4], [0.8, 0.8, 0.85], 1.4).lamp([-14.6, 2.6, 11], [1, 1, 1], 1.6);
  const foot: Q[] = [[WAY.x0, WAY.top], [WAY.x1, WAY.top], [-12.07, 10.6], ARCH[0], ARCH[1], [WAY.x0, 11.2]], v: V = [-14.8, 1.5, 11];
  k.use({ c: "#3a3b41", rough: 0.35, mode: M.floor }); k.floor(foot, 0.01); k.use(DARK); k.floor(foot, 2.95, true);
  k.use(S); for (const [a, b] of [[1, 2], [2, 3], [4, 5], [5, 0]]) k.quad([foot[a][0], 0, foot[a][1]], [foot[b][0], 0, foot[b][1]], [foot[b][0], 2.95, foot[b][1]], [foot[a][0], 2.95, foot[a][1]], { eye: v });
  k.quad([WAY.x0, 2.6, WAY.top], [WAY.x1, 2.6, WAY.top], [WAY.x1, 2.95, WAY.top], [WAY.x0, 2.95, WAY.top], { eye: v });
  const f = (a: number, y: number, d = 0): V => { const [x, z] = doorway(a, d); return [x, y, z]; };
  for (const look of [S]) { k.use(look); for (const [a, b, lo, hi] of [[-2.6, -1.2, 0, 2.95], [1.2, 2.6, 0, 2.95], [-1.2, 1.2, 2.3, 2.95]]) { k.quad(f(a, lo, 0.05), f(b, lo, 0.05), f(b, hi, 0.05), f(a, hi, 0.05), { eye: v }); k.quad(f(a, lo, -0.05), f(b, lo, -0.05), f(b, hi, -0.05), f(a, hi, -0.05), { eye: f(0, 1.5, -3) }); } k.quad(f(-2.9, 2.95, -0.05), f(2.9, 2.95, -0.05), f(2.9, 3.4, -0.05), f(-2.9, 3.4, -0.05), { eye: f(0, 1.5, -3) }); for (const e of [-1, 1]) k.quad(f(e * 2.6, 0, -0.05), f(e * 3, 0, -0.05), f(e * 3, 2.95, -0.05), f(e * 2.6, 2.95, -0.05), { eye: f(0, 1.5, -3) }); }
  k.use({ c: "#c3c6cb", rough: 0.3, mode: M.brushed }); for (const e of [-1, 1]) k.bar(f(e * 1.23, 0), f(e * 1.23, 2.36), 0.09, 0.14, [0, 0, 1]); k.bar(f(-1.27, 2.34), f(1.27, 2.34), 0.14, 0.09);
  k.use({ c: "#fff", mode: M.print, glow: 1.6 }); k.card(f(0, 2.62, -0.07), [-0.839, 0, 0.545], [0, 1, 0], 0.55, 0.22, BOX.exit); k.card(f(0, 2.62, 0.07), [0.839, 0, -0.545], [0, 1, 0], 0.55, 0.22, BOX.exit);
  k.use({ c: "#451820", rough: 0.6 }); k.floor([doorway(2.4, -0.05), doorway(3, -3.2), doorway(-3, -3.2), doorway(-2.4, -0.05)], 0.012);
};
