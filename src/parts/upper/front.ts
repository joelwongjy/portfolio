import { arc, dim, rgb, type Frame, type Rgb, type V2, type V3 } from "./kit";
import { word, WORDS } from "./print";
import { bracket, GOLD, grime, IRON, LEAD, outline, pane, pilaster, type Glass, type Open, type Paint } from "./trim";

export type Front = {
  style: "splay" | "bow" | "arch" | "cafe" | "columns" | "angle";
  wood: string; panel: string; board: string; trim?: string; sign?: string; stock: [Glass, Glass]; hang?: string; gilt?: string; awn?: [string, string]; pier?: "stone" | "brick"; floor?: string; lamps?: boolean; pots?: boolean; globes?: boolean;
};
const TOP = 2.94, STONE = rgb("#a39a8a"), MILK = rgb("#fff3d6"), BRASS = rgb("#c99a4a");
const box = (a: number, b: number, c: number, d: number): V2[] => [[a, c], [b, c], [b, d], [a, d]];
const run = (f: Frame, p: V2, q: V2) => f.at(p[0], 0, p[1], -Math.atan2(q[1] - p[1], q[0] - p[0]), Math.hypot(q[0] - p[0], q[1] - p[1]));

const plate = (g: Frame, o: Open, c: Rgb, kind: Glass, deep = 0.08, bar = 0.035) => {
  g.ring("paint", outline(o), outline(o, -bar), 0.022, 0, -deep, c);
  const rim = outline(o, -bar);
  pane(g, o, rim, -deep + 0.012, kind, g.t.rnd());
};
const panels = (g: Frame, a: number, b: number, v0: number, v1: number, w: number, base: Rgb, fill: Rgb, line: Rgb) => {
  const n = Math.max(1, Math.round((b - a) / 0.62)), s = (b - a) / n;
  g.quad("paint", a, b, v0, v1, w, base);
  for (let i = 0; i < n; i++) {
    const x = a + i * s + 0.05, y = a + (i + 1) * s - 0.05;
    g.ring("paint", box(x, y, v0 + 0.05, v1 - 0.05), box(x + 0.035, y - 0.035, v0 + 0.085, v1 - 0.085), w + 0.026, w, w + 0.004, line);
    g.quad("paint", x + 0.03, y - 0.03, v0 + 0.08, v1 - 0.08, w + 0.005, fill);
  }
};
const show = (g: Frame, k: Front, wood: Rgb, panel: Rgb, trim: Rgb, kind: Glass, mullions = 0, gold?: string) => {
  const L = g.len, a = 0.06, b = L - 0.06, low = k.style === "cafe" ? 0.52 : 0.6;
  for (const u of [0, L - 0.06]) { g.box("paint", u, u + 0.06, 0.13, TOP, -0.1, 0.035, trim); }
  g.quad("stone", 0, L, 0, 0.17, 0.05, STONE); g.face("stone", [[0, 0.17, 0.05], [L, 0.17, 0.05], [L, 0.17, -0.1], [0, 0.17, -0.1]], STONE);
  panels(g, a, b, 0.17, low, 0, wood, panel, trim);
  g.sweep("paint", [[0, 0], [L, 0]], [[0, low - 0.035], [0.045, low - 0.02], [0.085, low + 0.015], [0.085, low + 0.045], [-0.09, low + 0.075]], trim);
  const n = mullions + 1, s = (b - a) / n;
  for (let i = 0; i < n; i++) {
    plate(g, { u: a + s * (i + 0.5), v: low + 0.07, w: s, h: 2.3 - low - 0.07 }, trim, kind, 0.09, 0.028);
    if (i) g.lathe("paint", a + s * i, 0, [[0.03, low + 0.05], [0.022, low + 0.2], [0.022, 2.15], [0.034, 2.27]], 7, trim);
  }
  g.box("paint", 0, L, 2.3, 2.385, -0.1, 0.05, trim);
  const m = Math.max(2, Math.round(L / 0.42)), t = (b - a) / m;
  for (let i = 0; i < m; i++) plate(g, { u: a + t * (i + 0.5), v: 2.39, w: t, h: TOP - 2.45 }, trim, k.style === "columns" ? "dark" : "stained", 0.06, 0.018);
  g.box("paint", 0, L, TOP - 0.065, TOP + 0.02, -0.1, 0.03, trim);
  if (gold && WORDS[gold]) { const w = Math.min(s * 0.84, 1.5); word(g, gold, a + s * (Math.floor(n / 2) + 0.5), low + 0.62, -0.055, w); }
  grime(g, 0, L, 0.62, 0.5, 0.032, 0.4, "damp");
};
const door = (g: Frame, k: Front, wood: Rgb, panel: Rgb, trim: Rgb, kind: Glass) => {
  const L = g.len, n = L > 1.25 ? 2 : 1, a = 0.09, s = (L - 0.18) / n;
  g.box("stone", 0, L, 0, 0.15, -0.1, 0.1, STONE);
  for (const u of [0, L - 0.09]) g.box("paint", u, u + 0.09, 0.13, TOP, -0.08, 0.05, trim);
  for (let i = 0; i < n; i++) {
    const x = a + i * s, y = x + s, c = dim(wood, 1.08);
    const o: Open = { u: (x + y) / 2, v: 0.92, w: s - 0.26, h: 1.24 };
    g.flat("paint", box(x + 0.006, y - 0.006, 0.15, 2.3), [outline(o)], 0, c);
    plate(g, o, trim, kind, 0.05, 0.02);
    g.ring("paint", box(x + 0.13, y - 0.13, 0.42, 0.82), box(x + 0.17, y - 0.17, 0.46, 0.78), 0.02, 0, 0.003, trim); g.quad("paint", x + 0.17, y - 0.17, 0.46, 0.78, 0.004, panel);
    g.quad("gold", x + 0.06, y - 0.06, 0.17, 0.34, 0.006, BRASS);
    const h = n === 2 ? (i ? x + 0.07 : y - 0.07) : y - 0.08;
    g.box("gold", h - 0.012, h + 0.012, 0.95, 1.35, 0.035, 0.055, BRASS, ""); for (const v of [0.97, 1.31]) g.box("gold", h - 0.01, h + 0.01, v, v + 0.02, 0, 0.04, BRASS);
  }
  g.box("paint", 0, L, 2.3, 2.38, -0.08, 0.05, trim);
  plate(g, { u: L / 2, v: 2.4, w: L - 0.2, h: TOP - 2.45 }, trim, "stained", 0.06, 0.03);
  g.box("paint", 0, L, TOP - 0.05, TOP + 0.02, -0.08, 0.03, trim);
};
const lamp = (f: Frame, u: number, v: number, w: number) => {
  f.box("iron", u - 0.05, u + 0.05, v - 0.02, v + 0.2, w, w + 0.02, IRON);
  f.side("iron", [[w, v + 0.13], [w + 0.2, v + 0.21], [w + 0.29, v + 0.15], [w + 0.29, v + 0.12], [w + 0.2, v + 0.18], [w, v + 0.1]], u - 0.011, u + 0.011, IRON);
  f.lathe("iron", u, w + 0.28, [[0.02, 0], [0.06, 0.02], [0.075, 0.06], [0.02, 0.1], [0, 0.13]], 8, IRON, v + 0.1);
  f.lathe("paint", u, w + 0.28, [[0, -0.2], [0.06, -0.185], [0.1, -0.12], [0.1, -0.06], [0.06, 0], [0.05, 0.02]], 10, MILK, v + 0.1);
};
const canopy = (f: Frame, a: number, b: number, v: number, d: number, h: number, cols: [Rgb, Rgb], w0: number) => {
  const n = Math.max(4, Math.round((b - a) / 0.26)), g = (b - a) / n, ph = f.t.rnd() * 6, still = (q: number[]) => q.map((x) => [ph, x, 0, 0]), z = w0 + d, y = v - h, m = 0.55, mw = w0 + d * m, mv = v - h * m - 0.045;
  for (let i = 0; i < n; i++) {
    const p = a + i * g, q = p + g, c = dim(cols[i % 2], 0.94 + f.t.rnd() * 0.08);
    f.face("cloth", [[p, mv, mw], [q, mv, mw], [q, v, w0], [p, v, w0]], c, { e: still([0.02, 0.02, 0, 0]) });
    f.face("cloth", [[p, y, z], [q, y, z], [q, mv, mw], [p, mv, mw]], dim(c, 0.97), { e: still([0.03, 0.03, 0.02, 0.02]) });
    const low = y - 0.15, rim: V3[] = [[p, y, z + 0.006], [p, low, z + 0.012], ...arc(p + g / 2, low, g / 2, Math.PI, Math.PI * 2, 6).slice(1, -1).map(([x, t]) => [x, low + (t - low) * 0.62, z + 0.016] as V3), [q, low, z + 0.012], [q, y, z + 0.006]];
    f.face("cloth", rim, dim(c, 0.93), { n: [0, 0, 1], e: still(rim.map((r) => (y - r[1]) * 1.4)) });
    const hem = rim.slice(1, -1); for (let j = 0; j + 1 < hem.length; j++) { const [s, t] = [hem[j], hem[j + 1]]; f.face("cloth", [[s[0], s[1], s[2] + 0.004], [t[0], t[1], t[2] + 0.004], [t[0], t[1] + 0.024, t[2] + 0.004], [s[0], s[1] + 0.024, s[2] + 0.004]], dim(cols[0], 0.7), { n: [0, 0, 1], e: still([0.25, 0.25, 0.25, 0.25]) }); }
  }
  for (const u of [a, b]) { f.face("cloth", [[u, y - 0.12, w0], [u, y - 0.12, z], [u, y, z], [u, mv, mw], [u, v, w0]], dim(cols[0], 0.88), { e: still([0, 0, 0, 0, 0]) }); f.box("iron", u - 0.012, u + 0.012, y - 0.012, y + 0.012, w0, z, IRON, ""); }
  f.box("iron", a, b, y - 0.014, y + 0.014, z - 0.03, z, IRON, ""); f.box("paint", a - 0.03, b + 0.03, v - 0.02, v + 0.07, w0 - 0.06, w0 + 0.05, dim(cols[0], 0.8));
};
const blade = (f: Frame, key: string, u: number, v: number) => {
  const k = WORDS[key]; if (!k) return;
  const w = 0.82, h = (w * k.h) / k.w, a = 0.24;
  f.box("iron", u - 0.018, u + 0.018, v + h / 2 + 0.09, v + h / 2 + 0.125, 0, a + w + 0.08, IRON, ""); f.side("iron", [[0, v + h / 2 - 0.1], [0.03, v + h / 2 - 0.1], [0.34, v + h / 2 + 0.09], [0.29, v + h / 2 + 0.09]], u - 0.01, u + 0.01, IRON);
  for (const z of [a + 0.12, a + w - 0.12]) f.box("iron", u - 0.006, u + 0.006, v + h / 2, v + h / 2 + 0.1, z - 0.006, z + 0.006, IRON, "");
  for (const s of [1, -1]) { const g = f.at(u + s * 0.026, v, a + w / 2, s > 0 ? Math.PI / 2 : -Math.PI / 2, w); word(g, key, 0, 0, 0.004, w, h); }
  f.box("paint", u - 0.026, u + 0.026, v - h / 2, v + h / 2, a, a + w, rgb("#4b3524"), "");
  for (const y of [v - h / 2 - 0.02, v + h / 2]) f.box("gold", u - 0.034, u + 0.034, y, y + 0.02, a - 0.01, a + w + 0.01, GOLD, "");
};
const tub = (f: Frame, u: number, w: number) => {
  f.lathe("paint", u, w, [[0.17, 0], [0.22, 0.34], [0.25, 0.36], [0.25, 0.42], [0.2, 0.42], [0.05, 0.4]], 10, rgb("#7d4a36"), 0.13);
  const g = rgb("#4f6b36"); for (let i = 0; i < 26; i++) { const a = f.t.rnd() * 6.28, r = f.t.rnd() * 0.24, y = 0.55 + f.t.rnd() * 0.38 - r * 0.5, s = 0.07 + f.t.rnd() * 0.05, x = u + Math.cos(a) * r, z = w + Math.sin(a) * r, t = f.t.rnd() * 3; f.face("cloth", [[x - Math.cos(t) * s, y, z - Math.sin(t) * s], [x, y - s * 0.5, z + s * 0.4], [x + Math.cos(t) * s, y + 0.03, z + Math.sin(t) * s], [x, y + s, z]], i % 4 ? dim(g, 0.7 + f.t.rnd() * 0.6) : rgb(i % 8 ? "#c8455c" : "#f0dfd2"), { e: [0, 0, 0, 0].map(() => [0, 0.05, 0, 0]) }); }
};

const globe = (f: Frame, u: number, v: number, w: number, r: number, left: Rgb, right: Rgb) => {
  const at = (i: number, j: number): V3 => { const a = (i / 10) * Math.PI * 2, b = (j / 6) * Math.PI; return [u + Math.sin(a) * Math.sin(b) * r, v - Math.cos(b) * r, w + Math.cos(a) * Math.sin(b) * r]; };
  for (let i = 0; i < 10; i++) for (let j = 0; j < 6; j++) f.face("paint", [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], i < 5 ? right : left);
  f.lathe("iron", u, w, [[0.02, 0], [0.026, 0.03], [0.02, 0.05]], 6, IRON, v + r * 0.9);
};
export const front = (f: Frame, W: number, k: Front, p: Paint) => {
  const wood = rgb(k.wood), panel = rgb(k.panel), trim = k.trim ? rgb(k.trim) : p.trim, brd = rgb(k.board), e = 0.36, [A, B] = k.stock, segs: { p: V2; q: V2; door?: boolean; kind: Glass; n?: number; gold?: string }[] = [];
  const add = (x: V2, y: V2, kind: Glass, n = 0, isDoor = false, gold?: string) => segs.push({ p: x, q: y, kind, n, door: isDoor, gold });
  const piers: number[] = [0.18, W - 0.18], m = W / 2;
  let deep = 0;
  if (k.style === "splay") {
    const d = W > 5 ? 0.8 : 0.55, mouth = d + 0.5; deep = 1.15;
    add([e, -0.05], [m - mouth, -0.05], A, W > 6 ? 1 : 0, false, k.gilt); add([m - mouth, -0.05], [m - d, -deep], B); add([m - d, -deep], [m + d, -deep], B, 0, true); add([m + d, -deep], [m + mouth, -0.05], A); add([m + mouth, -0.05], [W - e, -0.05], B, W > 6 ? 1 : 0, false, k.gilt);
  } else if (k.style === "angle") {
    const x = W * 0.62, d = 1.1; deep = 1.0;
    add([e, -0.05], [x - 0.95, -0.05], A, W > 5 ? 1 : 0, false, k.gilt); add([x - 0.95, -0.05], [x - d / 2, -deep], B); add([x - d / 2, -deep], [x + d / 2, -deep], B, 0, true); add([x + d / 2, -deep], [x + 0.62, -0.05], A); add([x + 0.62, -0.05], [W - e, -0.05], B);
  } else if (k.style === "bow") {
    const d = 0.75, z = 0.4, c = 0.42; deep = 0.5; piers.push(m - d - 0.2, m + d + 0.2);
    for (const [a, b, i] of [[e, m - d - 0.38, 0], [m + d + 0.38, W - e, 1]]) { add([a, 0], [a + c, z], B); add([a + c, z], [b - c, z], i ? B : A, 2, false, k.gilt); add([b - c, z], [b, 0], A); }
    add([m - d, -deep], [m + d, -deep], B, 0, true);
  } else if (k.style === "columns") {
    const n = Math.max(3, Math.round(W / 2.1)), s = (W - e * 2) / n, at = Math.floor(n / 2); deep = 0.7;
    for (let i = 0; i < n; i++) { const a = e + i * s, b = a + s, z = i === at ? -deep : -0.08; if (i === at) add([a + 0.1, z], [b - 0.1, z], B, 0, true); else add([a, z], [b, z], i % 2 ? B : A, 0, false, i === at - 1 ? k.gilt : undefined); if (i) piers.push(a); }
  } else if (k.style === "cafe") {
    const n = Math.max(3, Math.round(W / 1.55)), s = (W - e * 2) / n; deep = 0.16;
    for (let i = 0; i < n; i++) add([e + i * s, -deep], [e + (i + 1) * s, -deep], i % 2 ? A : B, 0, i % 3 === 1);
  }
  const fl = rgb(k.floor ?? "#8c8578");
  if (k.style === "arch") {
    const n = Math.max(3, Math.round(W / 1.9)), s = W / n, at = Math.floor(n / 2), w = s - 0.62, os: Open[] = Array.from({ length: n }, (_, i) => ({ u: s * (i + 0.5), v: i === at ? 0.14 : 0.72, w, h: (i === at ? 2.62 : 2.04), top: "round" as const }));
    f.flat("paint", box(0, W, 0.13, 3.02), os.map((o) => outline(o)), 0, wood);
    for (const [i, o] of os.entries()) {
      const top = o.v + o.h - o.w / 2, r = o.w / 2;
      f.ring("paint", arc(o.u, top, r + 0.2, 0, Math.PI, 18), arc(o.u, top, r + 0.03, 0, Math.PI, 18), 0.07, 0, 0, trim, false); f.ring("paint", arc(o.u, top, r + 0.23, 0, Math.PI, 18), arc(o.u, top, r + 0.17, 0, Math.PI, 18), 0.11, 0, 0.07, rgb(k.panel), false);
      for (let j = 0; j <= 10; j++) f.bulb(o.u + Math.cos((j / 10) * Math.PI) * (r + 0.115), top + Math.sin((j / 10) * Math.PI) * (r + 0.115), 0.09);
      f.slab("paint", [[o.u - 0.06, top + r - 0.02], [o.u + 0.06, top + r - 0.02], [o.u + 0.1, top + r + 0.25], [o.u - 0.1, top + r + 0.25]], 0, 0.15, trim);
      if (i === at) {
        f.ring("paint", outline(o), outline(o, -0.001), 0.001, 0, -1.1, trim); const g = f.at(o.u - o.w / 2 - 0.02, 0, -1.1, 0, o.w + 0.04); door(g, k, wood, panel, trim, B); f.quad("paint", o.u - r - 0.1, o.u + r + 0.1, TOP, 3.1, -1.1, wood);
        f.face("stone", [[o.u - r, 0.14, 0.05], [o.u + r, 0.14, 0.05], [o.u + r, 0.14, -1.1], [o.u - r, 0.14, -1.1]], fl);
      } else {
        plate(f, o, trim, i % 2 ? B : A, 0.26, 0.05); f.box("paint", o.u - r, o.u + r, top - 0.03, top + 0.03, -0.26, -0.2, trim); for (const x of [-0.5, 0.5]) f.box("paint", o.u + x * r - 0.015, o.u + x * r + 0.015, top, top + r * 0.82, -0.26, -0.215, trim);
        f.box("paint", o.u - r - 0.1, o.u + r + 0.1, 0.63, 0.72, 0, 0.11, trim, "b"); panels(f, o.u - r, o.u + r, 0.2, 0.62, 0.01, wood, panel, trim);
      }
    }
    for (let i = 0; i <= n; i++) pilaster(f, Math.min(W - 0.14, Math.max(0.14, i * s)), 0.2, 0.13, 3.02, trim, panel, 0.09);
    f.box("stone", 0, W, 0, 0.2, -0.05, 0.05, STONE);
  } else {
    for (const s of segs) { const g = run(f, s.p, s.q); s.door ? door(g, k, wood, panel, trim, s.kind) : show(g, k, wood, panel, trim, s.kind, s.n, s.gold); }
    for (const u of piers) {
      const z = k.style === "columns" ? 0.16 : 0.3;
      if (k.style === "columns" && u > 0.2 && u < W - 0.2) { f.lathe("iron", u, 0.02, [[0.1, 0.13], [0.1, 0.4], [0.07, 0.46], [0.055, 0.6], [0.05, 2.5], [0.07, 2.56], [0.055, 2.62], [0.11, 2.8], [0.12, 2.96]], 10, dim(trim, 0.92)); f.box("paint", u - 0.07, u + 0.07, 0.13, TOP, -deep, -0.06, wood); }
      else if (k.pier) { const c = k.pier === "stone" ? rgb("#cfc0a0") : p.body; for (let i = 0; i < 9; i++) f.box(k.pier, u - 0.18, u + 0.18, 0.13 + i * 0.315, 0.435 + i * 0.315, -0.3, 0.1 + (i % 2) * 0.018, dim(c, 0.92 + f.t.rnd() * 0.14)); }
      else pilaster(f, u, z, 0.13, 2.98, wood, panel, 0.12);
      if (k.style === "bow" && u > 0.3 && u < W - 0.3) f.box("paint", u - 0.18, u + 0.18, 0.13, TOP, -deep, 0, wood, "bt");
    }
    f.face("stone", [[e - 0.2, 0.14, 0.02], [W - e + 0.2, 0.14, 0.02], [W - e + 0.2, 0.14, -deep - 0.1], [e - 0.2, 0.14, -deep - 0.1]], fl);
    if (k.style === "bow") for (const i of [0, 3]) { const path = [segs[i].p, segs[i].q, segs[i + 1].q, segs[i + 2].q]; f.sweep("paint", path, [[0, TOP - 0.02], [0.05, TOP], [0.09, TOP + 0.07], [0.09, TOP + 0.1]], trim); const y = TOP + 0.1; f.face("roof", [[path[1][0], y, 0.49], [path[2][0], y, 0.49], [path[2][0] - 0.1, 3.3, 0.06], [path[1][0] + 0.1, 3.3, 0.06]], LEAD); f.face("roof", [[path[0][0] - 0.07, y, 0], [path[1][0], y, 0.49], [path[1][0] + 0.1, 3.3, 0.06]], LEAD); f.face("roof", [[path[2][0], y, 0.49], [path[3][0] + 0.07, y, 0], [path[2][0] - 0.1, 3.3, 0.06]], LEAD); }
  }
  f.face("paint", [[0, TOP + 0.015, -1.3], [W, TOP + 0.015, -1.3], [W, TOP + 0.015, 0.03], [0, TOP + 0.015, 0.03]], rgb("#cfc3aa"), { n: [0, -1, 0] });
  if (deep > 0.45) { const u = k.style === "angle" ? W * 0.62 : m; f.lathe("iron", u, -0.5, [[0.012, 0], [0.012, -0.2], [0.07, -0.24]], 6, IRON, TOP); f.lathe("paint", u, -0.5, [[0, -0.46], [0.09, -0.42], [0.12, -0.34], [0.08, -0.25], [0.05, -0.23]], 10, MILK, TOP); }
  f.box("paint", 0, W, 2.96, 3.03, 0, 0.13, trim, "b");
  f.quad("paint", 0, W, 3.03, 3.44, 0.075, brd);
  f.ring("paint", box(0.12, W - 0.12, 3.05, 3.42), box(0.145, W - 0.145, 3.075, 3.395), 0.094, 0.075, 0.075, GOLD);
  if (k.sign && WORDS[k.sign]) { const h = 0.33, w = (h * WORDS[k.sign].w) / WORDS[k.sign].h; word(f, k.sign, m, 3.235, 0.102, Math.min(W * 0.9, w), h); }
  f.sweep("paint", [[0, 0], [W, 0]], [[0.075, 3.41], [0.11, 3.42], [0.13, 3.49], [0.27, 3.56], [0.3, 3.63], [0.22, 3.68], [0, 3.75]], trim);
  const n = Math.round(W / 0.16); for (let i = 0; i < n; i++) f.box("paint", (i + 0.25) * (W / n), (i + 0.75) * (W / n), 3.475, 3.53, 0.08, 0.19, dim(trim, 0.98), "bt");
  for (const u of [0.18, W - 0.18]) bracket(f, u, 3.62, 0.6, 0.27, 0.17, wood, GOLD, 0.075);
  if (k.awn) { const c: [Rgb, Rgb] = [rgb(k.awn[0]), rgb(k.awn[1])]; if (k.style === "splay" || k.style === "angle") { const x = k.style === "angle" ? W * 0.62 - 1 : m - (W > 5 ? 1.35 : 1.1), y = k.style === "angle" ? W * 0.62 + 0.66 : m + (W > 5 ? 1.35 : 1.1); canopy(f, 0.32, x, 2.95, 1.0, 0.6, c, 0.1); canopy(f, y, W - 0.32, 2.95, 1.0, 0.6, c, 0.1); } else canopy(f, 0.3, W - 0.3, 2.95, 1.2, 0.62, c, 0.1); }
  if (k.lamps) for (const u of k.style === "bow" ? [m - 0.95, m + 0.95] : [0.18, W - 0.18]) lamp(f, u, 2.3, 0.13);
  if (k.hang) blade(f, k.hang, 0.55, 4.15);
  if (k.pots) for (const u of [0.55, W - 0.55]) tub(f, u, 0.42);
  if (k.globes) { const red = rgb("#c4161c"), white = rgb("#fff8ea"), c = Math.round(W / 0.36), odd = W < 8 ? Math.floor(c * 0.4) : -1; for (let i = 0; i < c; i++) globe(f, (i + 0.5) * (W / c), 3.0, 0.2, 0.042, i % 2 && i !== odd ? white : red, i % 2 || i === odd ? white : red); }
};
