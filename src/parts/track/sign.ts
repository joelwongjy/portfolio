import * as T from "three";

import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import type { Ctx } from "../../core/types";
import type { Soup, V } from "../moat/kit";
import { PLAIN } from "./deck";
import { DECK } from "./plan";

const W = 1536, H = 1024, SIGN = 456;
type Pen = CanvasRenderingContext2D;

const letter = (g: Pen, kind: string, x: number, h: number): number => {
  const s = h * 0.17, thin = h * 0.05, all: Path2D[] = [];
  let p = new Path2D();
  const next = () => { all.push(p); p = new Path2D(); };
  const ink = () => { next(); for (const q of all) g.fill(q); };
  const stem = (at: number, y0 = 0, y1 = h) => { p.moveTo(at, -y0); p.lineTo(at + s, -y0); p.lineTo(at + s, -y1); p.lineTo(at, -y1); p.closePath(); next(); };
  const foot = (at: number, w = s) => { p.moveTo(at - s * 0.42, 0); p.lineTo(at + w + s * 0.42, 0); p.lineTo(at + w + s * 0.42, -thin); p.lineTo(at - s * 0.42, -thin); p.closePath(); next(); };
  const arch = (a: number, w: number, r: number, base: number) => { p.moveTo(a, -base); p.lineTo(a, -(h - r)); p.quadraticCurveTo(a + w * 0.18, -h, a + w * 0.58, -h); p.quadraticCurveTo(a + w, -h, a + w, -(h - r * 1.15)); p.lineTo(a + w, -(h * 0.5)); p.lineTo(a + w - s, -(h * 0.5)); p.lineTo(a + w - s, -(h - r * 1.1)); p.quadraticCurveTo(a + w - s, -(h - thin * 1.5), a + w * 0.52, -(h - thin * 1.5)); p.quadraticCurveTo(a + thin * 1.6, -(h - thin * 1.8), a + thin * 1.2, -(h - r * 1.25)); p.lineTo(a + thin, -base); p.closePath(); next(); };
  if (kind === "T") {
    const w = h * 0.62;
    stem(x + w * 0.36, 0, h * 0.96); foot(x + w * 0.36);
    p.moveTo(x - w * 0.04, -h * 0.78); p.quadraticCurveTo(x, -h * 1.02, x + w * 0.3, -h * 1.02); p.lineTo(x + w * 1.06, -h * 1.02); p.lineTo(x + w * 1.02, -h * 0.9); p.lineTo(x + w * 0.28, -h * 0.9); p.quadraticCurveTo(x + w * 0.1, -h * 0.9, x + w * 0.06, -h * 0.76); p.closePath();
    ink(); return w * 0.98;
  }
  if (kind === "O") {
    const w = h * 0.56;
    p.ellipse(x + w / 2, -h / 2, w / 2, h * 0.515, 0, 0, 7); p.ellipse(x + w / 2, -h / 2, w / 2 - s * 0.98, h * 0.515 - thin * 1.5, 0, 0, 7);
    g.fill(p, "evenodd"); return w * 1.08;
  }
  if (kind === "M") {
    const w = h * 0.42;
    stem(x, 0, h); stem(x + w - s, 0, h * 0.6); stem(x + 2 * (w - s * 0.5) - s, 0, h * 0.6); foot(x); foot(x + 2 * (w - s * 0.5) - s);
    arch(x + s * 0.8, w - s * 0.8, h * 0.2, h * 0.55); arch(x + w - s * 0.2, w - s * 0.8, h * 0.2, h * 0.55);
    ink(); return w * 2 - s;
  }
  if (kind === "I") { stem(x, 0, h); foot(x); ink(); return s * 1.5; }
  if (kind === "N" || kind === "A") {
    const w = h * 0.46;
    if (kind === "N") stem(x, 0, h); else stem(x, 0, h * 0.62);
    stem(x + w - s, 0, h * 0.6); foot(x); foot(x + w - s); arch(kind === "N" ? x + s * 0.8 : x, kind === "N" ? w - s * 0.8 : w, h * 0.2, h * 0.55);
    if (kind === "A") { p.rect(x + s * 0.5, -h * 0.46, w - s, thin * 1.6); next(); }
    ink(); return w * 1.06;
  }
  if (kind === "D") {
    const w = h * 0.54;
    p.moveTo(x, 0); p.lineTo(x, -h); p.lineTo(x + w * 0.4, -h); p.bezierCurveTo(x + w * 1.2, -h, x + w * 1.2, 0, x + w * 0.4, 0); p.closePath();
    p.moveTo(x + s, -thin); p.lineTo(x + s, -(h - thin)); p.lineTo(x + w * 0.42, -(h - thin)); p.bezierCurveTo(x + w * 0.86, -(h - thin), x + w * 0.86, -thin, x + w * 0.42, -thin); p.closePath();
    g.fill(p, "evenodd"); return w * 1.06;
  }
  if (kind === "E") {
    const w = h * 0.52, r = w / 2;
    p.ellipse(x + r, -h / 2, r, h * 0.515, 0, -0.75, 0.75, true); p.ellipse(x + r * 1.06, -h / 2, r - s * 0.98, h * 0.515 - thin * 1.5, 0, 0.75, -0.75); p.closePath(); next();
    p.rect(x + s * 0.8, -h * 0.55, w * 0.62, thin * 1.7);
    ink(); return w * 1.02;
  }
  if (kind === "R") {
    const w = h * 0.52;
    stem(x, 0, h); foot(x);
    p.moveTo(x + s * 0.8, -h); p.lineTo(x + w * 0.52, -h); p.bezierCurveTo(x + w * 1.12, -h, x + w * 1.12, -h * 0.47, x + w * 0.5, -h * 0.47); p.lineTo(x + s * 0.8, -h * 0.47); p.lineTo(x + s * 0.8, -(h * 0.47 + thin)); p.lineTo(x + w * 0.44, -(h * 0.47 + thin)); p.bezierCurveTo(x + w * 0.68, -h * 0.56, x + w * 0.68, -h * 0.92, x + w * 0.44, -(h - thin)); p.lineTo(x + s * 0.8, -(h - thin)); p.closePath(); next();
    p.moveTo(x + w * 0.42, -h * 0.5); p.lineTo(x + w * 0.76, -h * 0.5); p.quadraticCurveTo(x + w * 0.9, -h * 0.2, x + w * 1.16, -h * 0.02); p.lineTo(x + w * 1.1, h * 0.01); p.lineTo(x + w * 0.8, 0); p.quadraticCurveTo(x + w * 0.6, -h * 0.2, x + w * 0.42, -h * 0.5); p.closePath();
    ink(); return w * 1.14;
  }
  const w = h * 0.41;
  g.save(); g.translate(x + w * 2 - s, 0); g.scale(-1, -1); g.translate(0, h);
  stem(0, 0, h); stem(w - s, 0, h * 0.6); stem(2 * (w - s * 0.5) - s, 0, h * 0.6); arch(s * 0.8, w - s * 0.8, h * 0.2, h * 0.55); arch(w - s * 0.2, w - s * 0.8, h * 0.2, h * 0.55); foot(0); foot(2 * (w - s * 0.5) - s);
  ink(); g.restore(); return w * 2 - s;
};
const WORD = "MERIDIAN", GAP = 0.1;
const word = (g: Pen, h: number) => { let x = 0; for (const c of WORD) x += letter(g, c, x, h) + h * GAP; return x; };

const art = () => {
  const c = document.createElement("canvas"), g = c.getContext("2d")!, r = random(83);
  c.width = W; c.height = H;
  g.fillStyle = "#c6c8c2"; g.fillRect(0, 0, W, SIGN);
  const path = (draw: () => void, w: number) => { for (const [o, col] of [[2.4, "rgba(255,255,255,1)"], [-2.1, "rgba(44,48,52,.72)"], [0, "#a9aba5"]] as [number, string][]) { g.save(); g.translate(o, o); g.strokeStyle = col; g.lineWidth = w; g.beginPath(); draw(); g.stroke(); g.restore(); } };
  const hubs: [number, number, number, number, number][] = [[190, 330, 62, 5, 13], [905, 60, 74, 4, 11], [1405, 300, 48, 5, 12]];
  for (const [cx, cy, first, rings, spokes] of hubs) {
    for (let i = 0; i < rings; i++) { const R = first + i * 58, from = r() * 6.28; path(() => g.arc(cx, cy, R, from, from + 3.2 + r() * 2.4), i % 2 ? 4 : 6); }
    for (let i = 0; i < spokes; i++) { const t = (i / spokes) * 6.283 + (r() - 0.5) * 0.2, end = first + (rings - 1) * 58 + r() * 160, start = i % 3 ? first + 58 : first; path(() => { g.moveTo(cx + Math.cos(t) * start, cy + Math.sin(t) * start); g.lineTo(cx + Math.cos(t) * end, cy + Math.sin(t) * end); }, i % 4 ? 4 : 7); }
  }
  for (let i = 0; i < 74; i++) {
    let x = Math.floor(r() * (W / 32)) * 32, y = Math.floor(r() * (SIGN / 28)) * 28;
    if (hubs.some(([cx, cy, first, rings]) => Math.hypot(x - cx, y - cy) < first + (rings - 2) * 58)) continue;
    const pts: P[] = [[x, y]], sx = r() < 0.5 ? -1 : 1;
    for (let j = 0; j < 3; j++) { const l = 28 * (1 + Math.floor(r() * 4)); if (j % 2) { x += sx * l * 0.5; y += (r() < 0.5 ? -1 : 1) * l * 0.5; } else x += sx * l; pts.push([x, y]); }
    path(() => pts.forEach((q, j) => (j ? g.lineTo(...q) : g.moveTo(...q))), 4);
    path(() => g.arc(x + sx * 7, y, 7, 0, 7), 4);
  }
  const probe = document.createElement("canvas").getContext("2d")!, lean = 0.24, share = word(probe, 100) / 100 - GAP + lean, h = Math.min((W * 0.78) / share, SIGN * 0.62);
  for (const [dx, dy, col] of [[7, 9, "rgba(40,44,48,.42)"], [3, 4, "#11161a"], [0, 0, "#262e33"]] as [number, number, string][]) {
    g.save(); g.translate((W - share * h) / 2 + dx, SIGN / 2 + h / 2 + dy); g.transform(1, 0, -lean, 1, 0, 0); g.fillStyle = col; word(g, h); g.restore();
  }
  const haze = g.createLinearGradient(0, 0, 0, SIGN); haze.addColorStop(0, "rgba(88,80,64,.2)"); haze.addColorStop(0.25, "rgba(88,80,64,0)"); haze.addColorStop(1, "rgba(88,80,64,.14)"); g.fillStyle = haze; g.fillRect(0, 0, W, SIGN);
  for (let i = 0; i < 60; i++) { const x = r() * W, l = 40 + r() * 200; const f = g.createLinearGradient(0, 0, 0, l); f.addColorStop(0, "rgba(70,62,48,.2)"); f.addColorStop(1, "rgba(70,62,48,0)"); g.fillStyle = f; g.fillRect(x, 0, 2 + r() * 7, l); }
  const top = SIGN + 8, tall = H - top;
  for (let n = 0; n < 4; n++) {
    const x0 = n * 256, blue = n % 2 === 0, f = g.createLinearGradient(x0, top, x0 + 256, H);
    f.addColorStop(0, blue ? "#33507f" : "#b9773f"); f.addColorStop(0.55, blue ? "#6d94bd" : "#a8623a"); f.addColorStop(1, blue ? "#1b2c5a" : "#7c3a1c");
    g.save(); g.beginPath(); g.rect(x0, top, 256, tall); g.clip(); g.fillStyle = f; g.fillRect(x0, top, 256, tall);
    for (let i = 0; i < 90; i++) { const [x, y, s] = [x0 + r() * 256, top + r() * tall, 10 + r() * 80], b = g.createRadialGradient(x, y, 0, x, y, s), light = r() < 0.5; b.addColorStop(0, light ? (blue ? "rgba(190,215,240,.3)" : "rgba(246,206,150,.32)") : "rgba(20,14,30,.24)"); b.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = b; g.fillRect(x0, top, 256, tall); }
    if (blue) for (let i = 0; i < 120; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.7})`; g.beginPath(); g.arc(x0 + r() * 256, top + r() * tall, 0.6 + r() ** 5 * 4, 0, 7); g.fill(); }
    else { const y = top + tall * (0.3 + n * 0.12); g.fillStyle = "rgba(238,196,140,.85)"; g.beginPath(); g.arc(x0 + 150, y, 64, 0, 7); g.fill(); g.fillStyle = "rgba(96,40,20,.55)"; g.beginPath(); g.arc(x0 + 176, y + 16, 62, 0, 7); g.fill(); g.strokeStyle = "rgba(250,222,176,.9)"; g.lineWidth = 7; g.beginPath(); g.ellipse(x0 + 150, y, 116, 24, -0.3, 0, 7); g.stroke(); }
    g.restore();
  }
  return c;
};

export const printMaterial = (ctx: Ctx) => {
  const map = new T.CanvasTexture(art());
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = ctx.low ? 4 : 8;
  return new T.MeshStandardMaterial({ map, roughness: 0.8, side: T.DoubleSide });
};

export const SIGNS: [number, number, number][] = [[67.72, -181.4, -Math.PI / 2 - 0.04], [67.6, -162.4, -Math.PI / 2 + 0.04]];
const ring = (w: number, h: number, cut: number, rise: number): P[] => [[-w, -h + rise], [-w + cut, -h], [w - cut, -h], [w, -h + rise], [w, h - rise], [w - cut, h], [-w + cut, h], [-w, h - rise]];
export const buildSign = (k: Soup, print: Soup, at: [number, number, number], fine: boolean) => {
  const loops = [ring(2.5, 0.74, 1.25, 0.17), ring(2.3, 0.56, 1.16, 0.13), ring(2.12, 0.42, 1.08, 0.1)];
  k.put(at[0], DECK - 0.03, at[1], at[2], () => {
    const wall = (a: P[], b: P[], za: number, zb: number, c: string) => a.forEach((p, i) => { const j = (i + 1) % a.length, q = a[j], s = b[j], t = b[i]; k.paint({ c, kind: 1, rough: 0.5, vary: 0.02 }).mesh([[p[0], p[1], za], [q[0], q[1], za], [s[0], s[1], zb], [t[0], t[1], zb]], [PLAIN, PLAIN, PLAIN, PLAIN], [0, 1, 2, 0, 2, 3]); });
    wall(loops[0], loops[0], -0.22, 0.02, "#d9d7cc");
    wall(loops[0], loops[1], 0.02, 0.12, "#e6e4d9");
    wall(loops[1], loops[1], 0.12, 0.05, "#c9c8bf");
    wall(loops[1], loops[2], 0.05, 0.05, "#1f2c44");
    k.paint({ c: "#5c6066", kind: 1, vary: 0 }).mesh(loops[0].map(([x, y]) => [x, y, -0.22] as V), loops[0].map(() => PLAIN), [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 6, 5, 0, 7, 6]);
    if (fine) for (const x of [-1.7, 1.7]) for (const y of [-0.12, 0.42]) k.paint({ c: "#4a4f57", kind: 1 }).box(x, y - 0.15, -0.42, 0.1, 0.1, 0.42);
  });
  print.put(at[0], DECK - 0.03, at[1], at[2], () => {
    const face = loops[2];
    print.paint({ c: "#ffffff", vary: 0 }).mesh(face.map(([x, y]) => [x, y, 0.045] as V), face.map(([x, y]) => [x / 4.24 + 0.5, 1 - (SIGN / H) * (0.5 - y / 0.84)] as P), [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 7, 4, 5, 6, 4, 6, 7]);
  });
};

export const buildFlags = (k: Soup, print: Soup) => {
  for (let i = 0; i < 14; i++) {
    const x = 82 + i * 4.7, z = -174.44, n = i % 4, y = DECK + 0.12;
    k.paint({ c: "#a8845a", kind: 1, rough: 0.5 }).tube([[x, y, z + 0.2], [x, y, z - 0.98]], 0.02, 5);
    print.paint({ c: "#ffffff", vary: 0 }).sheet([0, 0.25, 0.5, 0.75, 1], [0, 0.33, 0.66, 1], (u, v) => [x + Math.sin(u * 5 + i * 1.7) * 0.035 * v + v * v * 0.05 * Math.sin(i * 2.3), y - 0.02 - v * 1.12, z - 0.92 + u * 0.78], { uv: (u, v) => [(n + 0.02 + u * 0.96) / 6, 1 - (SIGN + 12 + v * (H - SIGN - 16)) / H] });
  }
};
