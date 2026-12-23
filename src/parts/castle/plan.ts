import { type Kit, rect, rgb, type Rgb, type V2, type V3 } from "./kit";

export const STONE: Rgb = [1, 1, 1];
export const TRIM = rgb(196, 178, 155), PALE = rgb(208, 198, 188), PINK = rgb(196, 138, 144), ROSE = rgb(213, 174, 180), HIGH = rgb(220, 196, 204), DECK = rgb(126, 122, 118);
export const GOLD = rgb(246, 194, 112);
export const SPIRE: Rgb = [1.15, 1.12, 1.06], LOW: Rgb = [1, 1, 1];

export const GL: V2 = [-4.95, -242.77], GR: V2 = [4.84, -242.84], ER: V2 = [10.43, -245.4], SQ: V2 = [-10.85, -245.45], MID: V2 = [-10.88, -251.37], WEST: V2 = [-16.25, -256.02], FAR: V2 = [17.62, -255.87], HIP: V2 = [10.08, -250.6], TALL: V2 = [2.09, -246.4], SIDE: V2 = [2.93, -247.1], PINKT: V2 = [-5, -247.02], FL: V2 = [-2.25, -243.25], FR: V2 = [2.17, -243.25], TWIN: V2 = [-1.17, -249.58], TWIN2: V2 = [-0.62, -249.8], CE: V2 = [2.17, -250.6], CW: V2 = [-2.35, -250.5], TE: V2 = [5.45, -251.98], TW: V2 = [-5.82, -251.98], FLECHE: V2 = [4.95, -246.9];
export const BASE = -1.7;
export const KEEP = { x0: -2.12, x1: 2.04, z0: -250.5, z1: -243, ridge: 15.85, hip: -245.48 };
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


export const DUSK: Rgb = [0.5, 0.48, 0.47];
export const OCHRE = rgb(166, 148, 116), COPPER = rgb(150, 92, 66), IRON = rgb(38, 36, 36), OAK = rgb(122, 92, 66), PLANK = rgb(98, 74, 56), SHADE = rgb(176, 158, 134);
