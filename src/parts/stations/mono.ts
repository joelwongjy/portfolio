import { pace } from "../../core/pace";
import { random } from "../../core/tools";
import type { Soup, V } from "../moat/kit";
import { NORTH } from "../track/plan";
import { band, C, lampPost, pipe, PLAIN, Run, slabs, slats, steelRail, stops } from "./kit";
import { carved } from "./letters";
import { GLOW, METAL, RUBBER, STEEL, WET, FLOOR } from "./mats";
import { at, BACK, breaks, EAST, FLIGHT, FOOT, heightOn, LAST, type Leg, LEGS, lip, MOUND, PAD, POSTS, RISE, ROOF, STAIR, stairAt, TOP, WEST, yaw } from "./plan";
import { plate } from "./print";

const floorLook = { c: C.floor, kind: FLOOR, rough: 0.62, vary: 0.07 };
const VALLEY = 3.3, TIPS = [-0.3, 6.5], ridge = (n: number) => 9.12 + 0.66 * (n < VALLEY ? (VALLEY - n) / (VALLEY - TIPS[0]) : (n - VALLEY) / (TIPS[1] - VALLEY));
const line = (a: number, b: number, n: number | ((s: number) => number), y: number | ((s: number) => number), step = 1.2) => stops(a, b, step).map((s) => at(s, typeof n === "number" ? n : n(s), typeof y === "number" ? y : y(s)));

const deck = (k: Soup, print: Soup) => {
  slabs(k, floorLook, at, WEST, EAST, (s) => lip(s) + 0.02, () => BACK, () => TOP, 0.42, 2.45);
  const edge = stops(WEST, EAST, 1.2);
  k.paint({ c: "#17181a", kind: RUBBER, rough: 0.8, vary: 0 }).sheet(edge, [0, 1, 2], (s, v) => at(s, lip(s) - (v === 2 ? 0.09 : v ? 0.1 : -0.03), TOP - (v === 2 ? 0.09 : 0.004)), { uv: () => PLAIN, flip: true });
  k.paint({ c: "#9a9c98", kind: STEEL, rough: 0.4, vary: 0 }).sheet(edge, [0, 1], (s, v) => at(s, lip(s) + 0.02 + v * 0.035, TOP + 0.004), { uv: () => PLAIN });
  for (let i = 0; i < edge.length - 1; i++) { const [a, b] = [edge[i], edge[i + 1]]; plate(print, "hazard", (x, y) => { const s = (a + b) / 2 + x; return at(s, lip(s) + 0.115 + y, TOP + 0.005); }, b - a, 0.115, [0.0, 0, 6 / 7, 1]); }
  for (const s of stops(WEST + 6, EAST - 5, 7.5)) plate(print, "line", (x, y) => at(s + x, lip(s) + 0.36 - y, TOP + 0.005), 1.3, 0.195);
  k.paint({ c: C.white, kind: WET, rough: 0.8, vary: 0 });
  band(k, k.look, (s) => at(s, BACK + 0.012, TOP), edge, -0.62, -0.2);
  band(k, k.look, (s) => at(s, lip(s) + 0.03, TOP), edge, -0.62, -0.1);
  band(k, { c: C.kerb, kind: METAL, rough: 0.55, vary: 0 }, (s) => at(s, BACK + 0.04, TOP), edge, -0.2, 0.1);
  k.paint({ c: C.kerb, kind: METAL, rough: 0.55, vary: 0 }).sheet(edge, [0, 1], (s, v) => at(s, BACK + 0.04 - v * 0.16, TOP + 0.1), { uv: () => PLAIN, flip: true });
  band(k, k.look, (s) => at(s, BACK - 0.12, TOP), edge, 0, 0.1);
  k.paint({ c: C.soffit, kind: METAL, rough: 0.7, vary: 0 }).sheet(stops(WEST, EAST, 2.4), [0, 0.5, 1], (s, v) => at(s, lip(s) + 0.03 + (BACK - lip(s)) * v, TOP - 0.62), { uv: () => PLAIN });
  for (const s of stops(WEST + 2, EAST - 2, 3.4)) for (const n of [2.15, 4.1]) {
    const [x, y, z] = at(s, n, TOP - 0.655);
    k.paint({ c: "#dfe2dc", kind: METAL, vary: 0.05 }).put(x, y, z, yaw(s), () => { k.box(0, 0, 0, 0.17, 0.06, 1.24); k.paint({ c: "#e9efe2", kind: GLOW, vary: 0.1 }).box(0, -0.034, 0, 0.12, 0.012, 1.18); });
  }
  for (const s of stops(WEST + 1.2, EAST - 1.2, 2.45)) k.paint({ c: "#8fa08b", kind: METAL, vary: 0.05 }).bar(at(s, lip(s) + 0.05, TOP - 0.63), at(s, BACK, TOP - 0.63), 0.05, 0.02);
};

const pylons = (k: Soup) => {
  for (const s of LEGS) {
    const n0 = 1.75, leg = 4.42, [x, , z] = at(s, leg, 0), turn = yaw(s);
    k.paint({ c: C.white, kind: WET, rough: 0.82, vary: 0.06 }).put(x, 0, z, turn, () => {
      const rows: [number, number, number][] = [[-0.6, 0.27, 0.36], [0.02, 0.27, 0.36], [4.75, 0.2, 0.27], [5.68, 0.2, 0.3]];
      for (let j = 1; j < rows.length; j++) for (const [sx, sz, tx, tz] of [[1, -1, 1, 1], [-1, 1, -1, -1], [1, 1, -1, 1], [-1, -1, 1, -1]]) { const [p, q] = [rows[j - 1], rows[j]]; k.mesh([[sx * p[1], p[0], sz * p[2]], [tx * p[1], p[0], tz * p[2]], [tx * q[1], q[0], tz * q[2]], [sx * q[1], q[0], sz * q[2]]], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]); }
    });
    const pts: [number, number][] = [[leg + 0.2, 5.68], [n0, 5.68], [n0, 5.42], [leg - 0.45, 5.1], [leg - 0.2, 4.7]], face = (e: number) => pts.map(([n, y]) => at(s + e, n, y));
    for (const e of [-0.27, 0.27]) k.mesh(face(e), pts.map(() => PLAIN), e < 0 ? [0, 1, 2, 0, 2, 3, 0, 3, 4] : [0, 2, 1, 0, 3, 2, 0, 4, 3]);
    const [f, g] = [face(-0.27), face(0.27)];
    for (let i = 1; i < 4; i++) k.mesh([f[i], g[i], g[i + 1], f[i + 1]], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]);
    k.paint({ c: C.grey, kind: STEEL, rough: 0.45, vary: 0 }).tube([at(s + 0.32, leg + 0.1, 0.2), at(s + 0.32, leg + 0.04, 4.9), at(s + 0.3, leg - 0.6, 5.35), at(s + 0.3, 2.6, 5.6)], 0.022, 5, 12);
    k.box(...at(s + 0.34, leg + 0.1, 1.5), 0.16, 0.24, 0.12);
  }
};

const plumb = (k: Soup, s: number, ns: number[], y0: number, y1: number, w = 0.09) => { for (const n of ns) { const [x, , z] = at(s, n, 0); k.put(x, 0, z, yaw(s), () => { k.box(0, (y0 + y1) / 2, 0, w, y1 - y0, w); k.box(0, y0 + 0.015, 0, w * 2.2, 0.03, w * 2.2); }); } };

const lane = (k: Soup, pane: Soup, i: number, l: Leg) => {
  const y = (s: number) => heightOn(i, s), marks = [l.from, ...breaks(i), l.to], dir = Math.sign(l.to - l.from), all = marks.flatMap((a, j) => (j ? stops(marks[j - 1], a, 1.3).slice(j > 1 ? 1 : 0) : []));
  for (let j = 1; j < marks.length; j++) slabs(k, { ...floorLook, c: "#5f6462" }, at, marks[j - 1], marks[j], () => l.inner, () => l.outer, y, 0.2, 1.8);
  for (const n of [l.inner, l.outer]) { const e = n === l.inner ? -1 : 1; band(k, { c: i === 2 ? C.stucco : "#a6a9a4", kind: WET, rough: 0.85, vary: 0 }, (s) => at(s, n + 0.03 * e, y(s)), all, i === 2 ? -0.86 : -0.26, i === 2 ? -0.16 : 0.09); }
  for (const b of breaks(i)) k.paint({ c: "#c9b04a", kind: METAL, vary: 0.2 }).sheet([l.inner + 0.05, l.outer - 0.05], [0, 1], (n, v) => at(b + v * 0.07 * dir, n, y(b) + 0.006), { uv: () => PLAIN, flip: dir < 0 });
  return all.map((s) => ({ s, y: y(s) }));
};

const ramps = (k: Soup, pane: Soup, print: Soup) => {
  const foot = lane(k, pane, 0, FOOT), rise = lane(k, pane, 1, RISE), last = lane(k, pane, 2, LAST), of = (l: { s: number; y: number }[], n: number) => l.map(({ s, y }) => at(s, n, y));
  const low = foot[foot.length - 1].y, high = last[0].y, w0 = RISE.from - PAD, e1 = RISE.to + PAD;
  slabs(k, { ...floorLook, c: "#5f6462" }, at, w0, RISE.from, () => RISE.inner, () => FOOT.outer, () => low, 0.2, 1.6);
  slabs(k, { ...floorLook, c: "#5f6462" }, at, RISE.to, e1, () => RISE.inner, () => LAST.outer, () => high, 0.2, 1.6);
  const inset = 0.05;
  const curl = (s: number, y: number, n0: number, n1: number, d: number) => { const r = 0.4; return [at(s, n0, y), at(s + d * (PAD - r), n0, y), at(s + d * (PAD - 0.1), n0 + 0.12, y), at(s + d * PAD, n0 + r, y), at(s + d * PAD, n1 - r, y), at(s + d * (PAD - 0.1), n1 - 0.12, y), at(s + d * (PAD - r), n1, y), at(s, n1, y)]; };
  const west = curl(RISE.from + 0.05, low, RISE.inner + inset, FOOT.outer - inset, -1), eastPad = curl(RISE.to, high, RISE.inner + inset, LAST.outer - inset, 1);
  band(k, { c: "#a6a9a4", kind: WET, vary: 0 }, (s) => west[s], west.map((_, j) => j), -0.26, 0.09);
  band(k, { c: "#a6a9a4", kind: WET, vary: 0 }, (s) => eastPad[s], eastPad.map((_, j) => j), -0.26, 0.09);
  steelRail(k, pane, of(foot, FOOT.outer - inset));
  steelRail(k, pane, west);
  steelRail(k, pane, of(rise, RISE.inner + inset));
  const newel = 2.875, twin = rise.filter(({ s }) => s < FOOT.from - 0.2);
  steelRail(k, pane, twin.map(({ s, y }) => at(s, newel, y)));
  steelRail(k, pane, [...of(rise.filter(({ s }) => s >= FOOT.from - 0.6), RISE.outer - inset)]);
  steelRail(k, null, of(foot.filter(({ s }) => s > -13), FOOT.inner + inset));
  slats(k, eastPad, { colour: C.rail });
  const upper = last.map(({ s, y }) => ({ s, y: y + 0.02 }));
  for (const n of [LAST.inner, LAST.outer]) {
    const e = n === LAST.inner ? -1 : 1;
    band(k, { c: C.kerb, kind: METAL, rough: 0.55, vary: 0 }, (s) => at(s, n + 0.07 * e, heightOn(2, s)), last.map(({ s }) => s), -0.17, 0.1);
    k.paint({ c: C.kerb, kind: METAL, rough: 0.55, vary: 0 }).sheet(last.map(({ s }) => s), [0, 1], (s, v) => at(s, n + (0.07 - 0.16 * v) * e, heightOn(2, s) + 0.1), { uv: () => PLAIN });
    slats(k, of(upper, n), { colour: C.rail, kerb: 0.09 });
  }
  k.paint({ c: C.white, kind: METAL, rough: 0.6, vary: 0.05 });
  for (const s of [-23, -18.6, -14.2, -9.4]) { plumb(k, s, [FOOT.outer + 0.02], 0, heightOn(0, s) - 0.2); }
  for (const s of [-23, -18, -13, -8, -3.4]) plumb(k, s, [1.72, 2.76], 0, heightOn(1, s) - 0.2);
  for (const s of [...POSTS.slice(2), 15.8]) {
    const y = heightOn(1, s) - 0.2, top = heightOn(2, s) - 0.86;
    k.paint({ c: C.white, kind: WET, rough: 0.8, vary: 0.05 });
    const [x, , z] = at(s, 3.0, 0);
    k.put(x, 0, z, yaw(s), () => { k.box(0, (top - 0.7) / 2, 0, 0.34, top + 0.7, 0.44, 0.03); });
    k.bar(at(s, 1.65, y - 0.12), at(s, 3.1, y - 0.12), 0.3, 0.24); k.bar(at(s, 2.95, top - 0.1), at(s, 4.7, top - 0.1), 0.34, 0.22);
  }
  k.paint({ c: C.white, kind: WET, vary: 0.04 });
  plumb(k, w0 + 0.3, [1.8, 3.9], 0, low - 0.2, 0.2);
  for (const n of [FOOT.inner + 0.6]) { const [x, , z] = at(FOOT.from + 0.35, n, 0); k.paint({ c: C.steel, kind: STEEL, rough: 0.35, vary: 0 }); k.turn([[0.055, 0], [0.055, 0.86], [0.04, 0.9], [0, 0.905]], [x, 0, z], 10); }
  k.paint({ c: C.grey, kind: STEEL, vary: 0 }); k.tube([at(1.1, 4.0, 0), at(1.1, 4.0, 2.3)], 0.03, 6);
  plate(print, "ramp", (x, y) => { const [a, , c] = at(1.1, 4.0, 0), t = yaw(1.1) + 2.2; return [a + Math.cos(t) * x, 2.05 + y, c - Math.sin(t) * x]; }, 1.15, 0.36);
};

const trough = (k: Soup) => {
  const s = stops(EAST + 0.5, 16, 1.2);
  const run = (n0: number, y0: number, n1: number, y1: number, look: Parameters<Soup["paint"]>[0]) => k.paint(look).sheet(s, [0, 1], (d, v) => at(d, v ? n1 : n0, v ? y1 : y0), { uv: () => PLAIN });
  run(0.34, 4.55, 0.78, 4.55, { c: "#5d6a72", kind: WET, vary: 0 });
  run(0.78, 4.55, 0.78, 4.75, { c: C.edge, kind: METAL, vary: 0 });
  run(0.78, 4.75, 1.36, 5.06, { c: "#83888a", kind: STEEL, rough: 0.55, vary: 0 });
  run(0.78, 4.72, 1.36, 5.03, { c: "#6f7578", kind: STEEL, rough: 0.6, vary: 0 });
  k.paint({ c: "#8a9092", kind: STEEL, rough: 0.5, vary: 0.08 });
  for (let d = EAST + 0.7; d < 15.9; d += 0.42) k.bar(at(d, 0.8, 4.71), at(d, 1.4, 5.07), 0.035, 0.06);
  for (let d = EAST + 1; d < 15.9; d += 1.7) { k.bar(at(d, 0.28, 4.4), at(d, 1.2, 4.85), 0.05, 0.08); k.bar(at(d, 0.3, 4.5), at(d, 0.8, 4.5), 0.05, 0.06); }
};

const plant = (k: Soup) => {
  const s = EAST + 0.62, [x, , z] = at(s, 2.32, 0);
  k.paint({ c: "#7f8486", kind: STEEL, rough: 0.55, vary: 0.05 }).put(x, 0, z, yaw(s), () => {
    k.box(0, 5.98, 0, 1.62, 0.62, 1.0);
    k.paint({ c: "#8e9495", kind: STEEL, rough: 0.5 });
    for (let i = 0; i < 9; i++) k.box(0, 5.72 + i * 0.062, 0.53, 1.5, 0.012, 0.075);
    for (const e of [-0.79, 0, 0.79]) k.box(e, 5.98, 0.55, 0.045, 0.64, 0.07);
    for (let i = 0; i < 12; i++) k.box(-0.72 + i * 0.131, 6.31, 0, 0.02, 0.05, 0.9);
    k.paint({ c: "#757a7c", kind: STEEL }).tube([[0.5, 5.7, 0.2], [0.5, 5.25, 0.2], [0.5, 5.0, 0.9], [0.5, 5.0, 2.2]], 0.13, 9, 14);
  });
};

const roof = (k: Soup) => {
  const [a, b] = ROOF, bays = 10, run = (b - a) / bays, dark = { c: C.navy, kind: METAL, rough: 0.55, vary: 0.05 };
  for (let i = 0; i <= bays; i++) {
    const s = a + i * run, out = 0.34;
    for (const side of [0, 1]) {
      const tip = TIPS[side] + (side ? out : -out), hw = 0.09, q = (n: number, y: number, e: number) => at(s + e, n, y), y = ridge(tip), pts: [number, number][] = [[VALLEY, 9.12], [tip, y], [tip, y - 0.2], [VALLEY, 9.12 - 0.5]];
      k.paint(dark);
      for (const e of [-hw, hw]) k.mesh(pts.map(([n, h]) => q(n, h, e)), pts.map(() => PLAIN), [0, 1, 2, 0, 2, 3]);
      for (const [m, n] of [[2, 3], [0, 1]]) k.mesh([q(...pts[m], -hw), q(...pts[m], hw), q(...pts[n], hw), q(...pts[n], -hw)], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]);
      k.paint({ ...dark, c: C.edge }).mesh([q(...pts[1], -hw - 0.012), q(...pts[1], hw + 0.012), q(...pts[2], hw + 0.012), q(...pts[2], -hw - 0.012)], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]);
      k.paint({ ...dark, c: "#1c2532" }); for (const e of [-hw - 0.05, hw + 0.05]) k.bar(q(VALLEY, 8.64, e), q(tip, y - 0.2, e), 0.1, 0.025);
    }
    if (i % 2 === 0 && i) {
      const c = i === bays ? s - 0.25 : s, [x, , z] = at(c, VALLEY, 0);
      k.paint({ ...dark, c: "#2b3a4f" }).put(x, 0, z, yaw(c), () => { k.box(0, 7.45, 0, 0.2, 2.35, 0.2); for (const e of [-0.12, 0.12]) k.box(e, 7.45, 0, 0.03, 2.35, 0.27); k.box(0, TOP + 0.02, 0, 0.46, 0.04, 0.46); for (const u of [-0.17, 0.17]) for (const v of [-0.17, 0.17]) k.box(u, TOP + 0.05, v, 0.035, 0.04, 0.035); });
      for (const side of [-1, 1]) k.bar(at(c, VALLEY, 8.1), at(c, VALLEY + side * 0.95, 8.7), 0.1, 0.12);
    }
    if (i === bays) break;
    const lift = 0.1, h = (n: number, t: number) => ridge(n) + 0.02 + lift * t, ns = [TIPS[0], VALLEY - 1.8, VALLEY, VALLEY + 1.6, TIPS[1]];
    k.paint({ c: "#0e1422", kind: METAL, rough: 0.6, vary: 0.12 }).sheet([0, 1], ns, (t, n) => at(s + t * run, n, h(n, t) - 0.03), { uv: () => PLAIN });
    k.paint({ c: "#76808a", kind: METAL, rough: 0.7, vary: 0.05 }).sheet([0, 1], ns, (t, n) => at(s + t * run, n, h(n, t) + 0.03), { uv: () => PLAIN });
    k.paint({ c: "#0b101c", kind: METAL, vary: 0.1 });
    for (const n of [0.5, 1.2, 1.9, 2.6, 4.0, 4.7, 5.4, 6.0]) k.bar(at(s + 0.09, n, h(n, 0) - 0.075), at(s + run - 0.09, n, h(n, 1) - 0.075), 0.05, 0.07);
    for (const side of [0, 1]) { const n = TIPS[side], e = side ? 0.03 : -0.03; k.paint({ ...dark, c: C.edge }).bar(at(s + 0.09, n + e, h(n, 0) - 0.08), at(s + run - 0.09, n + e, h(n, 1) - 0.08), 0.07, 0.24); }
    for (const side of [-1, 1]) {
      const mid = s + run / 2, y = (n: number) => ridge(n) - 0.2, tri = (g: number, drop: number): V[] => [at(mid - 0.62 * g, VALLEY + side * (0.62 - 0.24 * g), y(VALLEY + side * 0.4) - drop), at(mid + 0.62 * g, VALLEY + side * (0.62 - 0.24 * g), y(VALLEY + side * 0.4) - drop), at(mid, VALLEY + side * (0.62 + 0.72 * g), y(VALLEY + side * 1.3) - drop)];
      k.paint({ c: "#37475c", kind: METAL, vary: 0 }).mesh(tri(1.14, 0.0), [PLAIN, PLAIN, PLAIN], [0, 1, 2]);
      const t = tri(1.14, 0); for (let e = 0; e < 3; e++) k.bar(t[e], t[(e + 1) % 3], 0.035, 0.08);
      k.paint({ c: "#d9d3be", kind: GLOW, vary: 0.12 }).mesh(tri(0.98, 0.025), [PLAIN, PLAIN, PLAIN], [0, 1, 2]);
    }
  }
};

const sign = (k: Soup) => {
  const mid = -24, n = -0.98, base = 9.72, place = (x: number, y: number, z: number) => at(mid + x, n - z, base + y);
  const look = { kind: METAL, rough: 0.45, vary: 0.03 };
  carved(k, "MONORAIL", 1.28, 0.16, (x, y, z) => place(x, y, z), { ...look, c: "#dcdcd4" }, { ...look, c: "#3b66a8" });
  carved(k, "MONORAIL", 1.28, 0.05, (x, y, z) => place(x * 1.012 + 0.07, y * 1.03 - 0.09, z - 0.06), { ...look, c: "#2d5596" }, { ...look, c: "#234480" });
  for (const y of [0.1, 0.92]) { k.paint({ c: C.edge, kind: METAL, vary: 0 }); pipe(k, new Run(line(mid - 5.1, mid + 5.3, n + 0.12, base + y)), 0, 0.045); }
  for (const e of [-4.4, -2.2, 0, 2.2, 4.4]) { k.paint({ c: C.edge, kind: METAL, vary: 0.1 }); k.bar(at(mid + e, n + 0.12, base - 0.05), at(mid + e, n + 0.12, base + 1), 0.06, 0.06); k.bar(at(mid + e, n + 0.12, base + 0.9), at(mid + e, TIPS[0] + 0.9, 9.75), 0.05, 0.05); k.bar(at(mid + e, n + 0.12, base + 0.02), at(mid + e, TIPS[0] + 0.1, 9.72), 0.05, 0.05); }
};

const pipes = (k: Soup) => {
  const [a, b] = [NORTH.near(144.5, -230), NORTH.near(181, -234)].sort((p, q) => p - q), south = NORTH.at((a + b) / 2, 1)[2] > NORTH.at((a + b) / 2, -1)[2] ? 1 : -1, get = (s: number, off: number, y: number): V => { const p = NORTH.at(s, off * south); return [p[0], y, p[2]]; };
  const cuts = stops(a, b, 1.5), colours = ["#d9dcdc", "#5d86bd", "#d9dcdc", "#2f5c9d", "#d9dcdc", "#5d86bd"];
  colours.forEach((c, i) => { k.paint({ c, kind: STEEL, rough: 0.3, vary: 0.03 }); pipe(k, new Run(cuts.map((s) => get(s, 1.3 + Math.sin((i / 5) * Math.PI) * 0.12, 3.74 + i * 0.105))), 0, 0.047); });
  for (let s = a + 0.8; s < b; s += 2.1) { k.paint({ c: "#cfd4d6", kind: METAL, vary: 0.1 }).tube([get(s, 1.2, 4.42), get(s, 1.47, 4.3), get(s + 0.1, 1.56, 4.0), get(s, 1.47, 3.74), get(s, 1.2, 3.64)], 0.03, 5, 10); k.bar(get(s, 1.2, 3.64), get(s, 1.2, 4.5), 0.05, 0.03); }
  k.paint({ c: "#5f6a63", kind: METAL, rough: 0.8, vary: 0 }).sheet(cuts, [0, 1], (s, v) => get(s, 1.2 - v * 1.05, 4.18), { uv: () => PLAIN });
  for (let s = a + 1.8; s < b; s += 4.2) { const [x, y, z] = get(s, 0.75, 4.15); k.paint({ c: "#eef0e4", kind: GLOW, vary: 0.05 }).put(x, y, z, NORTH.yaw(s), () => k.box(0, 0, 0, 0.12, 0.03, 1.2)); }
};

const mound = (k: Soup, print: Soup) => {
  const { x, z, r } = MOUND, w = random(12), around = Array.from({ length: 37 }, (_, i) => i / 36), ring = (a: number): V => { const t = a * Math.PI * 2, q = r * (1 + 0.1 * Math.cos(t * 2) + 0.03 * Math.sin(t * 3 + 1)); return [x + Math.sin(t) * q * 1.14, 0, z + Math.cos(t) * q * 0.92]; };
  const prof: [number, number][] = [[0, -0.1], [0, 0.36], [0.03, 0.4], [0.2, 0.41], [0.23, 0.38], [0.23, 0.2]];
  k.paint({ c: "#a89c8c", kind: WET, rough: 0.85, vary: 0 }).sheet(around, prof.map((_, i) => i), (a, v) => { const p = ring(a), l = Math.hypot(p[0] - x, p[2] - z); return [p[0] - ((p[0] - x) / l) * prof[v][0], prof[v][1], p[2] - ((p[2] - z) / l) * prof[v][0]]; }, { uv: () => PLAIN });
  k.paint({ c: "#4a3b2c", kind: WET, vary: 0 }).sheet(around, [0, 0.5, 0.86], (a, v) => { const p = ring(a); return [x + (p[0] - x) * v, 0.72 - v * v * 0.5, z + (p[2] - z) * v]; }, { uv: () => PLAIN, flip: true });
  for (let i = 0; i < 620; i++) {
    const t = w() * 6.283, q = Math.sqrt(w()) * 0.84, p = ring(t / 6.283), at0: V = [x + (p[0] - x) * q, 0.7 - q * q * 0.5, z + (p[2] - z) * q], h = 0.3 + w() * 0.34, d = w() * 6.283, lean = 0.2 + w() * 0.5, wide = 0.035 + w() * 0.03;
    const [c, s] = [Math.cos(d), Math.sin(d)], leaf = (u: number, v: number): V => { const g = u * lean * h * (0.4 + u), side = v * wide * Math.sin(Math.PI * (0.12 + u * 0.86)); return [at0[0] + s * g + c * side, at0[1] + h * u * (1 - 0.35 * u * lean), at0[2] + c * g - s * side]; };
    k.paint({ c: ["#5e7a3f", "#6f8a4b", "#4d6a38", "#86975a", "#7d8f4d"][Math.floor(w() * 5)], kind: RUBBER, rough: 0.75, vary: 0.35, ao: 0.6 + q * 0.4 }).sheet([0, 0.35, 0.7, 1], [-1, 1], leaf, { uv: () => PLAIN });
  }
  const run = new Run(around.map((a) => { const p = ring(a), l = Math.hypot(p[0] - x, p[2] - z); return [p[0] - ((p[0] - x) / l) * 0.12, 0.4, p[2] - ((p[2] - z) / l) * 0.12] as V; }));
  k.paint({ c: C.steel, kind: STEEL, rough: 0.35, vary: 0 }); pipe(k, run, 0.46, 0.02);
  for (let i = 0; i < 9; i++) { const p = run.at((i / 9) * run.length); k.tube([p, [p[0], p[1] + 0.46, p[2]]], 0.016, 5); }
  const red = { c: C.red, kind: METAL, rough: 0.42, vary: 0.04 };
  k.paint(red).turn([[0.2, 0.55], [0.2, 0.62], [0.11, 0.7], [0.085, 1.4], [0.085, 2.05], [0.13, 2.1], [0.13, 2.22], [0.075, 2.27], [0.07, 3.15], [0.12, 3.2], [0.12, 3.27], [0.06, 3.33], [0.06, 3.62]], [x, 0, z], 14);
  const tilt = 0.62, face = (u: number, v: number, d: number): V => [x + Math.cos(tilt) * u + Math.sin(tilt) * d, v, z - Math.sin(tilt) * u + Math.cos(tilt) * d];
  k.paint(red); const hoop = (rad: number, y: number, q: number) => k.tube(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return [x + Math.sin(a) * rad, y, z + Math.cos(a) * rad] as V; }), q, 6, 24);
  hoop(0.62, 3.36, 0.03); k.paint({ c: "#c08a35", kind: METAL, vary: 0 }); hoop(0.5, 3.31, 0.018);
  k.paint(red); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.tube([[x, 3.24, z], [x + Math.sin(a) * 0.62, 3.36, z + Math.cos(a) * 0.62]], 0.014, 4); }
  for (const y of [3.58, 3.74]) k.tube([face(-1.0, y, 0), face(1.0, y, 0)], 0.026, 6);
  for (const e of [-1, 1]) k.paint({ c: "#c9a65a", kind: METAL, vary: 0 }).turn([[0, -0.03], [0.09, -0.02], [0.09, 0.2], [0, 0.21]], face(e * 1.02, 3.58, 0), 10);
  for (const [d, turned] of [[0.05, 1], [-0.05, -1]]) carved(k, "MONORAIL", 0.27, 0.05, (u, v, q) => face(u * turned, 3.55 + v, d + q * turned), { c: "#e2d3a4", kind: METAL, rough: 0.5, vary: 0 }, { ...red, c: "#7c1d18" });
  k.paint({ c: "#b98a3c", kind: STEEL, rough: 0.32, vary: 0 }).turn(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return [Math.sin(a) * 0.21, 4.16 - Math.cos(a) * 0.21] as [number, number]; }), [x, 0, z], 20);
  k.tube([[x, 3.6, z], [x, 3.97, z]], 0.025, 6);
  k.paint({ c: "#a9782f", kind: STEEL, vary: 0 }); k.tube(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI * 2, [u, v] = [Math.sin(a) * 0.36, Math.cos(a) * 0.12]; return face(u, 4.16 + u * 0.5, v * 2.6); }), 0.013, 5, 24);
  k.paint(red).put(x + Math.sin(tilt) * 0.12, 1.62, z + Math.cos(tilt) * 0.12, tilt, () => k.box(0, 0, 0, 0.5, 0.5, 0.03, 0.006));
  plate(print, "notice", (u, v) => face(u, 1.62 + v, 0.142), 0.44, 0.44);
};

const steps = (k: Soup, print: Soup) => {
  const { from, land, step, to, inner, outer } = STAIR, tread = (a: number, b: number, count: number, y0: number) => {
    for (let i = 0; i < count; i++) {
      const [s0, s1] = [a + ((b - a) * i) / count, a + ((b - a) * (i + 1)) / count], y = y0 + ((TOP / 2) * (i + 1)) / count, p = (n: number, s: number, h: number) => at(s, n, h);
      k.paint({ c: "#83877f", kind: FLOOR, vary: 0.08 }).mesh([p(inner, s0 - 0.02, y), p(inner, s1, y), p(outer, s1, y), p(outer, s0 - 0.02, y)], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]);
      k.paint({ c: "#5d6361", kind: METAL, vary: 0.1 }).mesh([p(inner, s0, y - TOP / 2 / count), p(outer, s0, y - TOP / 2 / count), p(outer, s0 - 0.02, y), p(inner, s0 - 0.02, y)], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]);
      k.paint({ c: "#c9a93c", kind: METAL, vary: 0.2 }).mesh([p(inner + 0.05, s0 - 0.02, y + 0.004), p(inner + 0.05, s0 + 0.03, y + 0.004), p(outer - 0.05, s0 + 0.03, y + 0.004), p(outer - 0.05, s0 - 0.02, y + 0.004)], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]);
    }
  };
  tread(from, land, FLIGHT, 0); tread(step, to, FLIGHT, TOP / 2);
  slabs(k, floorLook, at, land, step, () => inner, () => outer, () => TOP / 2, 0.2, 1.3);
  const S = [from, land, step, to];
  for (const n of [inner, outer]) band(k, { c: C.kerb, kind: METAL, rough: 0.55, vary: 0 }, (s) => at(S[s], n, [0, TOP / 2, TOP / 2, TOP][s]), [0, 1, 2, 3], -0.24, 0.2);
  k.paint({ c: C.stucco, kind: WET, vary: 0 }).sheet([0, 1, 2, 3], [0, 1], (s, v) => at(S[s], v ? outer - 0.04 : inner + 0.04, [0, TOP / 2, TOP / 2, TOP][s] - 0.24), { uv: () => PLAIN });
  slats(k, S.map((s, i) => at(s, outer - 0.03, [0, TOP / 2, TOP / 2, TOP][i])), { kerb: 0.18 });
  slats(k, S.slice(0, 3).map((s, i) => at(s, inner + 0.03, [0, TOP / 2, TOP / 2][i])), { kerb: 0.18 });
  k.paint({ c: C.white, kind: WET, vary: 0.05 });
  for (const s of [land + 0.2, step - 0.2]) plumb(k, s, [inner + 0.2, outer - 0.2], 0, TOP / 2 - 0.2, 0.18);
  plumb(k, to - 0.15, [outer - 0.2], 0, TOP - 0.42, 0.2);
  k.paint({ c: C.grey, kind: STEEL, vary: 0 }).tube([at(from - 0.5, outer + 0.1, 0), at(from - 0.5, outer + 0.1, 2.5)], 0.03, 6);
  const turn = yaw(from) - Math.PI / 2;
  plate(print, "wayIn", (x, y) => { const [a, , c] = at(from - 0.53, outer - 0.35, 0); return [a + Math.sin(turn) * x, 2.3 + y, c + Math.cos(turn) * x]; }, 0.95, 0.24);
};

const fences = (k: Soup, print: Soup) => {
  const y = TOP, back = BACK - 0.04;
  const run = (pts: V[]) => slats(k, pts, { kerb: 0.1 });
  const landing = STAIR.to + 1.35;
  run(line(landing, EAST, back, y, 2));
  run(line(WEST + 0.05, STAIR.to, back, y, 2));
  run([at(STAIR.to, STAIR.outer - 0.04, y), at(landing, STAIR.outer - 0.04, y), at(landing, back, y)]);
  run([at(WEST + 0.05, back, y), at(WEST + 0.05, lip(WEST) + 0.35, y)]);
  run([at(EAST - 0.05, lip(EAST) + 0.32, y), at(EAST - 0.05, LAST.inner, y)]);
  slabs(k, floorLook, at, STAIR.to, landing, () => BACK, () => STAIR.outer, () => TOP, 0.42, 1.35);
  void landing;
  for (const s of [-50.5, -30, -14]) lampPost(k, ...at(s, BACK + 0.14, TOP - 0.3), 4.4);
  lampPost(k, ...at(EAST + 1.1, LAST.outer + 0.2, 0), 10);
  lampPost(k, ...at(6, LAST.outer + 0.2, -0.6), 9.6);
  k.paint({ c: C.steel, kind: STEEL, vary: 0 });
  for (const s of [-41, -24.4]) { const [x, , z] = at(s, VALLEY, 0); k.put(x, 0, z, yaw(s), () => { for (const e of [-0.45, 0.45]) k.tube([[0, 8.7, e], [0, 8.35, e]], 0.012, 4); }); }
  for (const s of [-41, -24.4]) for (const d of [-1, 1]) plate(print, s < -30 ? "wayOut" : "line", (x, v) => at(s + x * d, VALLEY - 0.02 * d, 8.2 + v), s < -30 ? 1.1 : 1.6, s < -30 ? 0.28 : 0.24);
};

const seats = (k: Soup) => {
  for (const s of [-46.4, -32.6, -28.8, -19.4]) {
    const [x, , z] = at(s, BACK - 0.42, 0);
    k.paint({ c: "#6d86ad", kind: METAL, rough: 0.5, vary: 0.05 }).put(x, TOP, z, yaw(s) + Math.PI, () => {
      for (let i = 0; i < 5; i++) k.box(0.16 - i * 0.082, 0.44, 0, 0.062, 0.03, 1.7);
      for (let i = 0; i < 3; i++) k.box(-0.24 - i * 0.02, 0.56 + i * 0.1, 0, 0.022, 0.075, 1.7);
      k.paint({ c: "#454b52", kind: METAL }); for (const e of [-0.7, 0.7]) { k.box(0, 0.21, e, 0.05, 0.42, 0.05); k.box(-0.02, 0.42, e, 0.44, 0.03, 0.05); k.box(0, 0.012, e, 0.4, 0.024, 0.07); k.bar([-0.22, 0.42, e], [-0.29, 0.84, e], 0.04, 0.03); }
    });
  }
};

type Piece = (k: Soup, pane: Soup, print: Soup) => void;
export const PIECES: Record<string, Piece> = {
  deck: (k, _, p) => deck(k, p), pylons, ramps, trough, plant, roof, sign, pipes,
  mound: (k, _, p) => mound(k, p), steps: (k, _, p) => steps(k, p), fences: (k, _, p) => fences(k, p), seats,
};
export const buildMono = async (k: Soup, pane: Soup, print: Soup) => { for (const make of Object.values(PIECES)) { if (pace.due()) await pace.rest(); make(k, pane, print); } };
export const buildMonoFar = (k: Soup) => {
  const S = stops(ROOF[0], ROOF[1], 7);
  for (const side of [0, 1]) k.paint({ c: "#33476f", kind: METAL, vary: 0 }).sheet(S, [0, 1], (s, v) => at(s, v ? TIPS[side] : VALLEY, ridge(v ? TIPS[side] : VALLEY)), { uv: () => PLAIN });
  for (const n of [TIPS[0], TIPS[1]]) band(k, { c: C.edge, kind: METAL, vary: 0 }, (s) => at(s, n, ridge(n)), S, -0.25, 0.02);
  const D = stops(WEST, EAST, 9);
  k.paint({ c: C.floor, kind: WET, vary: 0 }).sheet(D, [0, 1], (s, v) => at(s, v ? BACK : 1.4, TOP), { uv: () => PLAIN });
  for (const n of [1.4, BACK]) band(k, { c: C.white, kind: WET, vary: 0 }, (s) => at(s, n, TOP), D, -0.6, 0);
  band(k, { c: C.rail, kind: METAL, vary: 0 }, (s) => at(s, BACK, TOP), D, 0.3, 0.95);
  for (const s of LEGS) k.paint({ c: C.white, vary: 0 }).bar(at(s, 4.42, 0), at(s, 4.42, 5.7), 0.45, 0.6);
  for (const s of [-38, -24, -10]) k.paint({ c: "#2b3a4f", vary: 0 }).bar(at(s, VALLEY, TOP), at(s, VALLEY, 9), 0.25, 0.25);
};
