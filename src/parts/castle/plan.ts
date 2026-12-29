import { type Kit, rect, rgb, type Rgb, type V2, type V3 } from "./kit";

// Larkmere: honey stone below, limewash above, russet tile, and copper gone green on the belfry. STONE is also how mats.ts knows this quarry from the village's
export const STONE: Rgb = [1, 0.78, 0.5];
export const TRIM = rgb(222, 200, 162), PALE = rgb(236, 224, 200), LIME = rgb(232, 226, 217), DECK = rgb(126, 118, 104);
export const GOLD = rgb(246, 194, 112);
export const RIDGE = rgb(92, 44, 32), GREEN = rgb(58, 110, 98), CORAL = rgb(196, 74, 52), IVORY = rgb(238, 228, 204), TEAL = rgb(24, 104, 112);
/** Roof coverings, as slate marks: plain russet tile, tile laid in lozenges, sheet copper. The village has the numbers below six. */
export const RUSSET = 6, LOZENGE = 7, SHEET = 8;

export const GL: V2 = [-4.95, -242.77], GR: V2 = [4.84, -242.84], DRUM: V2 = [10.43, -245.4], SADDLE: V2 = [-10.85, -245.45], MID: V2 = [-10.88, -251.37], WEST: V2 = [-16.25, -256.02], FAR: V2 = [17.62, -255.87], BLOCK: V2 = [10.08, -250.6], STAIR: V2 = [-2.75, -249.55], TE: V2 = [5.45, -251.98], TW: V2 = [-5.82, -251.98];
export const BELFRY = { c: [-5.55, -246.75] as V2, h: 2.15, top: 14.3 };
export const GREAT = { x0: -3.45, x1: 7.45, z0: -249.45, z1: -244.35, eave: 10.4, ridge: 15 };
export const BASE = -1.7;
export const WALLS: { p: V2[]; y: number }[] = [
  { p: [[-9.7, -244.35], [-6.05, -243.1]], y: 5.62 }, { p: [[5.9, -243.0], [9.35, -244.55]], y: 5.7 },
  { p: [[-12.1, -250.7], [-11.95, -246.5]], y: 5.35 }, { p: [[-15.6, -254.8], [-12, -252.2]], y: 5.35 },
];
export const bell = (r0: number, y0: number, r1: number, y1: number, sag: number, n = 7): V2[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [r0 + (r1 - r0) * (t + sag * Math.sin(t * Math.PI) * (1 - t * 0.6)), y0 + (y1 - y0) * t]; });

export const hip = (k: Kit, cx: number, cz: number, hx: number, hz: number, y0: number, y1: number, ridge: number, sag: number, o: { tint?: Rgb; mark?: number; tile?: number; row?: number; alongX?: boolean } = {}) => {
  const [rx, rz] = o.alongX === false ? [0.02, ridge / 2] : [Math.max(0.02, ridge / 2), 0.02], e = rect(cx, cz, hx, hz).map(([x, z]): V3 => [x, y0, z]), t = rect(cx, cz, rx, rz).map(([x, z]): V3 => [x, y1, z]);
  const lines: V3[][] = [];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, r = k.pitch(e[i], e[j], t[j], t[i], { bell: sag, ...o }); lines.push(r.edge(e[i], t[i])); }
  return lines;
};


export const DUSK: Rgb = [0.5, 0.39, 0.25];
export const OCHRE = rgb(166, 148, 116), COPPER = rgb(150, 92, 66), IRON = rgb(38, 36, 36), OAK = rgb(122, 92, 66), PLANK = rgb(98, 74, 56), SHADE = rgb(176, 158, 134);
export const oct = ([x, z]: V2, r: number, n = 8): V2[] => Array.from({ length: n }, (_, i) => { const a = -((i + 0.5) / n) * Math.PI * 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; });
/** An eight-sided roof through rings of [radius, height]. */
export const faceted = (k: Kit, c: V2, prof: V2[], mark: number, o: { tile?: number; row?: number } = {}) => {
  const at = ([r, y]: V2, i: number): V3 => { const [x, z] = oct(c, r)[i % 8]; return [x, y, z]; };
  for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < 8; i++) k.pitch(at(prof[j], i), at(prof[j], i + 1), at(prof[j + 1], i + 1), at(prof[j + 1], i), { mark, tile: 0.24, row: 0.3, ...o });
  if (k.fine) for (let i = 0; i < 8; i++) k.tube("slate", prof.map((q) => at(q, i)), 0.028, RIDGE, 5);
};
