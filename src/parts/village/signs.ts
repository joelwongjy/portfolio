import { Frame, type Kit, type Rgb, rgb, type V2 } from "../castle/kit";
import { band, hang } from "../castle/trim";
import { BEAM, DARK, FLOOR } from "./kit";

export type Fonts = Record<string, { cap: number; space: number; g: Record<string, { w: number; c: number[][] }> }>;
const area = (c: number[]) => { let s = 0; for (let i = 0; i < c.length; i += 2) { const j = (i + 2) % c.length; s += c[i] * c[j + 1] - c[j] * c[i + 1]; } return s; };
const holds = (c: number[], x: number, y: number) => { let on = false; for (let i = 0, j = c.length - 2; i < c.length; j = i, i += 2) if (c[i + 1] > y !== c[j + 1] > y && x < ((c[j] - c[i]) * (y - c[i + 1])) / (c[j + 1] - c[i + 1]) + c[i]) on = !on; return on; };
const GILT = rgb(236, 200, 120), OX = rgb(96, 34, 34), PINE = rgb(34, 66, 58), NIGHT = rgb(36, 44, 84);

const words = (f: Frame, font: Fonts[string], str: string, u: number, v: number, h: number, w: number, c: Rgb, max = 9) => {
  const wide = (s: string) => [...s].reduce((a, ch) => a + (font.g[ch]?.w ?? font.space) + 34, -34), k = Math.min(h / font.cap, max / wide(str));
  let x = u - (wide(str) * k) / 2;
  for (const ch of str) {
    const g = font.g[ch];
    if (g) {
      const thin = (q: number[]) => { const l: V2[] = []; for (let i = 0; i < q.length; i += 2) l.push([x + q[i] * k, v - h / 2 + q[i + 1] * k]); return l.length > 26 ? l.filter((_, i) => i % 2 === 0) : l; };
      for (const o of g.c.filter((q) => area(q) < 0)) f.flat("paint", thin(o), g.c.filter((q) => area(q) > 0 && holds(o, q[0], q[1])).map(thin), w, c);
    }
    x += ((g?.w ?? font.space) + 34) * k;
  }
};
const board = (f: Frame, font: Fonts[string], str: string, v: number, half: number, tall: number, c: Rgb, w = 0.12) => {
  const p: V2[] = [[-half, -tall], [half, -tall], [half + tall * 0.35, 0], [half, tall], [half * 0.5, tall * 1.22], [0, tall * 1.4], [-half * 0.5, tall * 1.22], [-half, tall], [-half - tall * 0.35, 0]].map(([a, b]) => [a, v + b]);
  f.slab("paint", p, 0, w, c);
  band(f, "gold", p, 0.045, 0, w + 0.03, rgb(246, 194, 112), true, w);
  const lines = str.split("/");
  lines.forEach((s, i) => words(f, font, s, 0, v + tall * (lines.length > 1 ? 0.5 - i * 0.98 : 0), tall * (lines.length > 1 ? 0.6 : 1.02), w + 0.012, GILT, half * 1.92));
};
const swing = (f: Frame, font: Fonts[string], str: string, v: number, c: Rgb) => {
  const k = f.k, o = 1.15, s = new Frame(k, f.world(0, 0, o), f.zx, f.zz);
  k.tube("paint", [f.world(0, v + 0.62, 0), f.world(0, v + 0.62, o + 0.6)], 0.03, DARK, 6);
  k.tube("paint", [f.world(0, v + 0.1, 0), f.world(0, v + 0.35, 0.35), f.world(0, v + 0.62, 0.55)], 0.02, DARK, 5);
  for (const u of [-0.42, 0.42]) k.tube("paint", [s.world(u, v + 0.62, 0), s.world(u, v + 0.36, 0)], 0.012, DARK, 4);
  for (const g of [s.at(0, 0, -0.05), new Frame(k, s.world(0, 0, 0.05), -s.xx, -s.xz)]) board(g, font, str, v, 0.74, 0.32, c, 0.1);
};

export const signs = (k: Kit, fonts: Fonts) => {
  if (!k.fine) return;
  const fell = fonts.fell, on = (p: V2, q: V2, out: number, t = 0.5) => { const f = Frame.between(k, p, q, FLOOR); return f.at(f.len * t, 0, out); };
  board(on([-16.2, -293.9], [-16.2, -298.8], 0.98), fell, "Snow White's Enchanted Wish", 3.02, 1.9, 0.2, OX, 0.1);
  board(on([-12.8, -301.1], [-15.5, -305.3], 0.4), fell, "Pinocchio's Daring Journey", 2.44, 1.72, 0.18, PINE, 0.08);
  board(on([-28.4, -320.2], [-27.7, -324], 0.4), fell, "Red Rose Taverne", 2.44, 1.4, 0.18, OX, 0.08);
  board(on([-35.7, -328], [-38.6, -325.8], 0.4), fell, "Red Rose Taverne", 2.3, 1.4, 0.18, OX, 0.08);
  board(on([24.1, -319.2], [20.4, -313.3], 0.5), fell, "Mr. Toad's Wild Ride", 3.86, 1.56, 0.2, PINE, 0.08);
  swing(on([12.6, -295.7], [11.2, -292.3], 0.3, 0.3), fell, "Peter Pan's/Flight", 2.9, NIGHT);
  swing(on([40.2, -326.4], [33.5, -322.8], 0.3, 0.82), fell, "Mad/Hatter", 2.7, PINE);
  swing(on([59.9, -291.7], [53.8, -295.7], 0.3, 0.1), fell, "Alice in/Wonderland", 2.7, OX);
  for (const [p, q, t] of [[[-12.8, -301.1], [-15.5, -305.3], 0.15], [[24.1, -319.2], [20.4, -313.3], 0.12], [[8.5, -298], [12.6, -295.7], 0.5]] as [V2, V2, number][]) { const f = on(p, q, 0.5, t); k.tube("paint", [f.world(0, 2.3, -0.5), f.world(0, 2.3, 0.25)], 0.02, BEAM, 5); hang(k, f.world(0, 2.3, 0.2), 1.3); }
};
