import * as T from "three";

import type { P } from "../../core/plan";
import type { Floor } from "../../core/rides";
import type { Solid } from "../../core/types";
import { range, Soup, type V } from "../moat/kit";
import { TOWN } from "./plan";
import { rise, type Field } from "./rock";
import { IRON, LIT, PLAIN, WOOD } from "./timber";

const U: P = [-0.8885, -0.4588], W: P = [-0.4588, 0.8885], O: P = [-117.75, -234.55];
export const spot = (a: number, b: number): P => [O[0] + U[0] * a + W[0] * b, O[1] + U[1] * a + W[1] * b];
export const YAW = Math.atan2(W[0], W[1]);
export const DECK = 0.6, FRONT = 0.95, BACK = 6.8;
const HEAD = 2, FOOT = 13, IN = 9, OUT = 16, EAST: P = [-131.3, -213.6], WEST: P = [-139.4, -213.6], off = (x: number, z: number) => (x - O[0]) * W[0] + (z - O[1]) * W[1];
export const DESK: P = [22.4, 2.3];
const EDGE: P[] = [spot(HEAD, FRONT), spot(25, FRONT), spot(25, BACK), spot(OUT, BACK), spot(OUT, FOOT), WEST, EAST, spot(IN, FOOT), spot(IN, BACK), spot(HEAD, BACK)];
const line = (a: P, b: P): Solid => ({ a, b });
const POSTS = [0.4, 6.2, 12, 17.8, 23.6];
export const floor: Floor = {
  id: "mine.yard", frame: null, edge: EDGE,
  y: (x, z) => { const b = off(x, z); return b > FOOT ? rise(z) : b < BACK ? DECK : DECK * (1 - (b - BACK) / (FOOT - BACK)); },
  walls: [...EDGE.flatMap((p, i) => (i === 5 ? [] : [line(p, EDGE[(i + 1) % EDGE.length])])), ...POSTS.map((a): Solid => { const [x, z] = spot(a, BACK - 0.35); return { x, z, r: 0.18 }; }), { x: spot(...DESK)[0], z: spot(...DESK)[1], r: 0.42 }],
};
export const solids: Solid[] = [line(spot(IN, BACK), spot(HEAD, BACK)), line(spot(OUT, BACK), spot(25, BACK)), line(spot(OUT, FOOT), spot(OUT, BACK)), line(spot(IN, FOOT), spot(IN, BACK)), line(WEST, spot(OUT, FOOT)), line(EAST, spot(IN, FOOT))];

const PALE = ["#8f7355", "#80664b", "#9a7e5f", "#755c43"];
export const buildYard = (s: Soup, f: Field) => {
  const wood = (i: number, c?: string) => s.paint({ c: c ?? PALE[Math.abs(i) % 4], kind: WOOD, rough: 0.9, vary: 0.3 });
  const at = (a: number, b: number, y: number): V => { const [x, z] = spot(a, b); return [x, y, z]; };
  const beam = (a: V, b: V, w: number, h: number) => s.bar(at(...([a[0], a[1], a[2]] as V)), at(...([b[0], b[1], b[2]] as V)), w, h);
  const put = (a: number, b: number, y: number, make: () => void) => { const [x, z] = spot(a, b); s.put(x, y, z, YAW, make); };
  for (let i = 0; i < 92; i++) { wood(i * 7); put(HEAD + (i + 0.5) * 0.25, (FRONT + BACK) / 2, DECK - 0.035, () => s.box(0, 0, 0, 0.242, 0.07, BACK - FRONT)); }
  wood(1); put(13.5, FRONT + 0.06, DECK - 0.24, () => s.box(0, 0, 0, 23, 0.34, 0.12)); put(13.5, BACK - 0.06, DECK - 0.24, () => s.box(0, 0, 0, 23, 0.34, 0.12));
  for (const a of [HEAD + 0.05, 24.95]) put(a, (FRONT + BACK) / 2, DECK - 0.24, () => s.box(0, 0, 0, 0.1, 0.34, BACK - FRONT));
  for (let i = 0; i < 25; i++) { wood(i * 5); const b = BACK + (i + 0.5) * 0.248, y = DECK * (1 - (b - BACK) / (FOOT - BACK)); put((IN + OUT) / 2, b, y - 0.03, () => s.box(0, 0, 0, OUT - IN, 0.06, 0.24)); }
  const fence = (p: V, q: V) => {
    const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[2] - p[2]) / 1.9)), mix = (t: number, y: number): V => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + y, p[2] + (q[2] - p[2]) * t];
    for (let i = 0; i <= n; i++) { wood(i * 3); s.bar(mix(i / n, -0.1), mix(i / n, 1.12), 0.12, 0.12); }
    for (const y of [0.45, 0.98]) { wood(Math.round(y * 9)); s.bar(mix(0, y), mix(1, y), 0.07, 0.11); }
  };
  fence(at(HEAD + 0.1, BACK, DECK), at(IN, BACK, DECK)); fence(at(OUT, BACK, DECK), at(24.9, BACK, DECK)); fence(at(HEAD + 0.1, FRONT + 0.2, DECK), at(HEAD + 0.1, BACK, DECK)); fence(at(24.9, FRONT + 0.2, DECK), at(24.9, BACK, DECK));
  fence(at(IN, BACK, DECK), at(IN, FOOT, 0)); fence(at(OUT, BACK, DECK), at(OUT, FOOT, 0)); fence(at(IN, FOOT, 0), [EAST[0], 0, EAST[1]]); fence(at(OUT, FOOT, 0), [WEST[0], 0, WEST[1]]);
  const HIGH = 3.9, TOP = 5.7, MID = 2.3;
  for (const a of POSTS) {
    for (const [b, y0] of [[BACK - 0.35, a < HEAD ? -0.2 : DECK], [-1.95, -0.2]]) { wood(3); beam([a, b, y0], [a, b, HIGH], 0.26, 0.26); wood(4); for (const e of [-1, 1]) if (a + e > 0 && a + e < 24) beam([a, b, HIGH - 0.95], [a + e * 0.95, b, HIGH - 0.05], 0.12, 0.14); }
    wood(5); beam([a, -2.3, HIGH + 0.12], [a, BACK, HIGH + 0.12], 0.2, 0.26); beam([a, MID, HIGH + 0.2], [a, MID, TOP - 0.1], 0.18, 0.18);
    for (const e of [-1, 1]) { beam([a, MID + e * 4.9, HIGH + 0.18], [a, MID, TOP - 0.05], 0.14, 0.2); beam([a, MID + e * 2.4, HIGH + 0.2], [a, MID, HIGH + 0.85], 0.1, 0.14); }
  }
  for (const b of [BACK - 0.35, -1.95]) { wood(2); beam([-1, b, HIGH - 0.02], [25, b, HIGH - 0.02], 0.2, 0.26); }
  for (const e of [-1, 1]) for (let i = 0; i < 7; i++) { wood(i); const t = i / 6; beam([-1.2, MID + e * 4.9 * (1 - t), HIGH + 0.3 + (TOP - HIGH - 0.2) * t], [25.2, MID + e * 4.9 * (1 - t), HIGH + 0.3 + (TOP - HIGH - 0.2) * t], 0.08, 0.08); }
  for (const e of [-1, 1]) for (let i = 0; i < 27; i++) {
    s.paint({ c: ["#6f655e", "#5f4d42", "#75695f", "#6b4a37"][(i * 5 + (e > 0 ? 1 : 0)) % 4], kind: IRON, rough: 0.55, vary: 0.25 });
    const a0 = -1.5 + i, lift = ((i * 7) % 3) * 0.012, us = range(16, 0, 1.03);
    const sheet = (flip: boolean, down: number) => s.sheet(us, [0, 1], (u, v) => at(a0 + u, MID + e * 5.35 * v, TOP + 0.12 + lift - (TOP - HIGH) * 1.02 * v + Math.cos(u * Math.PI * 16) * 0.018 - down), { flip, uv: (u, v) => [u, v * 5] });
    sheet(e > 0, 0); sheet(e < 0, 0.012);
  }
  for (let i = 0; i < 26; i++) for (const a of [-1.1, 25.1]) { const b = MID - 4.6 + i * 0.368, h = (TOP - HIGH) * (1 - Math.abs(b - MID) / 4.9); wood(i * 3); if (h > 0.1) beam([a, b, HIGH + 0.15], [a, b, HIGH + 0.2 + h], 0.35, 0.04); }
  for (const a of [3.3, 9.1, 14.9, 20.7]) for (const b of [1.6, 5.2]) {
    s.paint({ c: "#2c2824", kind: IRON, rough: 0.5 }); beam([a, b, 3.1], [a, b, HIGH + 0.4], 0.02, 0.02); put(a, b, 0, () => { s.turn([[0.12, 0], [0.13, 0.03], [0.05, 0.1], [0.02, 0.14]], [0, 3.02, 0], 12); s.turn([[0.02, 0], [0.1, 0.01], [0.1, 0.05], [0.06, 0.07]], [0, 2.7, 0], 12); });
    s.paint({ c: "#ffd08a", kind: LIT, rough: 0.3 }); put(a, b, 0, () => s.turn([[0.05, 0], [0.08, 0.06], [0.07, 0.18], [0.05, 0.27]], [0, 2.76, 0], 10));
  }
  const clutter = (a: number, b: number, k: number) => put(a, b, DECK, () => {
    if (k === 0) { wood(1, "#7a5a3c"); s.turn([[0.24, 0], [0.29, 0.2], [0.3, 0.42], [0.29, 0.62], [0.24, 0.84], [0.22, 0.84], [0, 0.8]], [0, 0, 0], 16); s.paint({ c: "#4b423a", kind: IRON, rough: 0.6 }); for (const y of [0.1, 0.3, 0.54, 0.74]) s.turn([[0.29, 0], [0.305, 0.01], [0.305, 0.05], [0.29, 0.06]], [0, y, 0], 16); }
    if (k === 1) { for (let i = 0; i < 4; i++) { wood(i); s.box(0, 0.09 + i * 0.17, 0, 0.8, 0.16, 0.56); } wood(9); for (const x of [-0.38, 0.38]) for (const z of [-0.29, 0.29]) s.box(x, 0.35, z, 0.09, 0.7, 0.04); }
    if (k === 2) { wood(2); s.box(0, 0.44, 0, 1.7, 0.07, 0.4); for (const x of [-0.65, 0.65]) s.box(x, 0.2, 0, 0.1, 0.42, 0.34); }
  });
  clutter(3, 6.1, 0); clutter(3.7, 6.2, 0); clutter(5, 6.1, 2); clutter(17, 6.1, 1); clutter(19.4, 6.1, 2); clutter(7.4, 6, 1); clutter(2.9, 4.9, 0); clutter(21.4, 6.2, 0);

  const PAINT = ["#a88f6e", "#8e5a45", "#7d8a7c", "#b7a27c", "#8a7a66", "#9c6a4a", "#6f7f86"];
  TOWN.forEach(({ x: cx, z: cz, n, size, yaw }) => {
    const w = 2.7 * size, d = 2.4 * size, y = Math.max(0, f.height(cx, cz)) - 0.12, h = 2.5 + (n % 3) * 0.55, face = h + 0.7 + (n % 2) * 0.35, tint = PAINT[n % 7];
    s.put(cx, y, cz, yaw, () => {
      for (let i = 0; i < Math.round(face / 0.17); i++) { wood(i, tint); s.box(0, (i + 0.5) * 0.17, d / 2, w, 0.162, 0.07); }
      for (let i = 0; i < Math.round(h / 0.2); i++) for (const e of [-1, 1]) { wood(i, tint); s.box(e * w / 2, (i + 0.5) * 0.2, 0, 0.06, 0.192, d); }
      wood(4, tint); s.box(0, h / 2, -d / 2, w, h, 0.06);
      wood(1, "#5e4a3a"); s.box(0, face + 0.05, d / 2 + 0.05, w + 0.24, 0.13, 0.24); s.box(0, face - 0.62, d / 2 + 0.05, w + 0.06, 0.06, 0.1); for (const e of [-1, 1]) s.box(e * (w / 2 - 0.05), face / 2, d / 2 + 0.05, 0.13, face, 0.07);
      s.put(0, h + 0.12, -0.1, 0, () => s.box(0, 0, 0, w + 0.2, 0.06, d + 0.2), -0.12);
      s.paint({ c: "#17191a", kind: PLAIN, rough: 0.15 }); s.box(-w * 0.27, 1.15, d / 2 + 0.03, w * 0.26, 0.8, 0.03); s.box(w * 0.27, 1.15, d / 2 + 0.03, w * 0.26, 0.8, 0.03); if (h > 2.9) { s.box(-w * 0.2, h - 0.35, d / 2 + 0.03, 0.34, 0.6, 0.03); s.box(w * 0.2, h - 0.35, d / 2 + 0.03, 0.34, 0.6, 0.03); }
      wood(2, "#cbb994"); for (const x of [-w * 0.27, w * 0.27]) { s.box(x, 1.58, d / 2 + 0.06, w * 0.32, 0.07, 0.05); s.box(x, 0.72, d / 2 + 0.06, w * 0.32, 0.07, 0.07); s.box(x, 1.15, d / 2 + 0.055, 0.035, 0.8, 0.03); s.box(x, 1.15, d / 2 + 0.055, w * 0.26, 0.035, 0.03); }
      wood(3, "#59402c"); s.box(0, 0.88, d / 2 + 0.04, w * 0.24, 1.55, 0.05);
      wood(1); s.box(0, 0.16, d / 2 + 0.42, w + 0.1, 0.1, 0.85); s.put(0, 1.95, d / 2 + 0.42, 0, () => s.box(0, 0, 0, w + 0.2, 0.05, 0.95), 0.22); for (const e of [-1, 1]) s.box(e * (w / 2 - 0.08), 1, d / 2 + 0.8, 0.09, 1.75, 0.09);
    });
  });
};

export const SIGNS: { at: V; yaw: number; w: number; h: number; row: number }[] = [
  { at: [spot(4.8, BACK + 0.1)[0], 4.02, spot(4.8, BACK + 0.1)[1]], yaw: YAW, w: 5.6, h: 0.7, row: 0 }, { at: [spot(12.5, BACK + 0.1)[0], 4.02, spot(12.5, BACK + 0.1)[1]], yaw: YAW, w: 5.6, h: 0.7, row: 1 },
];
export const signs = () => {
  const c = document.createElement("canvas"); c.width = 1024; c.height = 256;
  const g = c.getContext("2d")!;
  ["BIG THUNDER MINING CO.", "BIG THUNDER MOUNTAIN RAILROAD"].forEach((t, i) => {
    const y = i * 128; g.fillStyle = i ? "#4a1f16" : "#2f2a22"; g.fillRect(0, y, 1024, 128); g.strokeStyle = "#b59a62"; g.lineWidth = 5; g.strokeRect(12, y + 12, 1000, 104);
    g.fillStyle = "#d9c08a"; g.font = "700 62px Rockwell, 'Roboto Slab', Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(t, 512, y + 67, 940);
    g.globalCompositeOperation = "destination-over"; g.globalCompositeOperation = "source-over";
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(${k % 2 ? "120,96,70" : "30,20,14"},${0.05 + (k % 7) * 0.03})`; g.fillRect((k * 379) % 1024, y + ((k * 197) % 128), 2 + (k % 23), 1 + (k % 2)); }
  });
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  const pos: number[] = [], uv: number[] = [], nor: number[] = [];
  for (const { at, yaw, w, h, row } of SIGNS) {
    const [cx, sx] = [Math.cos(yaw), Math.sin(yaw)], q = (u: number, v: number) => { pos.push(at[0] + cx * u * w / 2 + sx * 0.05, at[1] + v * h / 2, at[2] - sx * u * w / 2 + cx * 0.05); nor.push(sx, 0, cx); uv.push((u + 1) / 2, 1 - (row + (1 - (v + 1) / 2)) / 2); };
    q(-1, -1); q(1, -1); q(1, 1); q(-1, -1); q(1, 1); q(-1, 1);
  }
  const m = new T.BufferGeometry(); m.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); m.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); m.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  return new T.Mesh(m, new T.MeshStandardMaterial({ map: t, roughness: 0.8 }));
};
