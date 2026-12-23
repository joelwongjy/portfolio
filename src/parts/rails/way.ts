import * as T from "three";

import { random } from "../../core/tools";
import type { Ctx } from "../../core/types";
import { type Card, GUM, OAK, PEPPER, SLIM, SPRUCE, THICK } from "../beds/screen";
import { BRUSHED, type Shape } from "../orbit/kit";
import { GAUGE, landHeight, level, LINE, LONG, MARK, PLATFORM, span, spot } from "./plan";

export const PIECE = 34, PIECES = Math.floor(LONG / PIECE), LONGER = LONG / PIECES;
const G = GAUGE / 2;
export const track = (s: Shape, i: number) => {
  const a = i * LONGER, n = 12, rows = Array.from({ length: n + 1 }, (_, k) => a + (k / n) * LONGER), r = random(700 + i);
  const strip = (cut: [number, number][]) => { for (let k = 1; k < cut.length; k++) s.sheet([0, 1], rows, (u, d) => spot(d, cut[k - 1 + u][0], cut[k - 1 + u][1]), { flip: true }); };
  for (const e of [-1, 1]) {
    const x = e * G;
    s.coat({ c: "#6a4431", rough: 0.85, metal: 0.4, grime: 0.6, vary: 0 }); strip([[x + 0.055, -0.125], [x + 0.012, -0.1], [x + 0.03, -0.03], [x + 0.03, 0]]); strip([[x - 0.03, 0], [x - 0.03, -0.03], [x - 0.012, -0.1], [x - 0.055, -0.125]]);
    s.coat({ c: "#cfcdc6", rough: 0.34, metal: 0.45, kind: BRUSHED, grime: 0.05, vary: 0 }); strip([[x + 0.03, 0], [x - 0.03, 0]]);
  }
  const ties = Math.round(LONGER / 0.62);
  for (let k = 0; k < ties; k++) { const d = a + ((k + 0.5) / ties) * LONGER, [x, y, z] = spot(d); s.coat({ c: r() < 0.5 ? "#4b3a2d" : "#57473a", rough: 0.95, grime: 0.6, vary: 0.3 }).put(x, y - 0.185, z, LINE.yaw(d) + (r() - 0.5) * 0.04, () => s.box(0, 0, 0, 1.75 + r() * 0.12, 0.13, 0.2)); }
};
export const ballast = (ctx: Ctx) => {
  const p: number[] = [], uv: number[] = [], index: number[] = [], n = Math.round(LONG / 2.5), cut = [[2.05, -0.66], [1.35, -0.15], [0.45, -0.135], [-0.45, -0.135], [-1.35, -0.15], [-2.05, -0.66]];
  for (let i = 0; i <= n; i++) for (const [o, h] of cut) { const [x, y, z] = spot((i / n) * LONG, o, h); p.push(x, y, z); uv.push((o * 1.1) / 1.6, ((i / n) * Math.round(LONG / 1.6))); }
  for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) { const a = i * 6 + k, b = a + 6; index.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  const side = 512, face = document.createElement("canvas"), bump = document.createElement("canvas"), r = random(2207);
  face.width = face.height = bump.width = bump.height = side;
  const c = face.getContext("2d")!, d = bump.getContext("2d")!;
  c.fillStyle = "#3b352d"; c.fillRect(0, 0, side, side); d.fillStyle = "#000"; d.fillRect(0, 0, side, side);
  for (let i = 0; i < 4200; i++) {
    const [x, y, q, turn, v] = [r() * side, r() * side, 4 + r() * 6.5, r() * 6.3, 92 + r() * 82], warm = r() * 20, pts = Array.from({ length: 6 }, (_, k) => { const a = turn + (k / 6) * Math.PI * 2, w = q * (0.72 + r() * 0.4); return [Math.cos(a) * w, Math.sin(a) * w * 0.8]; });
    for (const dx of [-side, 0, side]) for (const dy of [-side, 0, side]) {
      if (x + dx < -14 || x + dx > side + 14 || y + dy < -14 || y + dy > side + 14) continue;
      const draw = (g: CanvasRenderingContext2D, fill: string, k: number, ox = 0, oy = 0) => { g.fillStyle = fill; g.beginPath(); pts.forEach(([a, b], j) => (j ? g.lineTo(x + dx + a * k + ox, y + dy + b * k + oy) : g.moveTo(x + dx + a * k + ox, y + dy + b * k + oy))); g.fill(); };
      draw(c, "rgba(28,24,20,0.75)", 1.12, 1, 1.4); draw(c, `rgb(${v + warm * 0.5},${v},${v - warm})`, 1); draw(c, `rgba(255,250,238,${0.05 + r() * 0.1})`, 0.6, -1, -1);
      draw(d, "#444", 1.1); draw(d, "#999", 0.9); draw(d, "#e8e8e8", 0.55);
    }
  }
  const tex = (e: HTMLCanvasElement, srgb: boolean) => { const t = new T.CanvasTexture(e); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };
  const mesh = new T.Mesh(g, new T.MeshStandardMaterial({ map: tex(face, true), bumpMap: tex(bump, false), bumpScale: ctx.low ? 0 : 2.4, roughness: 0.96 }));
  mesh.name = "rails-ballast"; mesh.receiveShadow = true;
  return mesh;
};
export const bank = () => {
  const p: number[] = [], uv: number[] = [], index: number[] = [], n = Math.round(LONG / 4);
  for (let i = 0; i <= n; i++) {
    const s = (i / n) * LONG, y = level(s), row: [number, number][] = [];
    for (const e of [1, -1]) {
      const [gx, , gz] = LINE.at(s, e * 4), low = landHeight(gx, gz), foot = Math.min(y - 1.6, low - 0.7), deck = e > 0 && Math.abs(span(MARK - STOPS, s)) < PLATFORM.x1 + 1, wide = 2.5 + (y - 0.5 - foot) * (deck ? 0.1 : 1.6);
      const half: [number, number][] = [[1.8, y - 0.55], [2.5, y - 0.62], [wide, foot]];
      for (const [o, h] of e > 0 ? [...half].reverse() : half) row.push([o * e, h]);
    }
    for (const [o, h] of row) { const [x, , z] = LINE.at(s, o); p.push(x, h, z); uv.push(x, z); }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) { const a = i * 6 + k, b = a + 6; index.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(index); g.computeVertexNormals();
  return g;
};
const STOPS = 19;
export const grass = (ctx: Ctx) => new T.MeshStandardMaterial({ map: ctx.tex("green/tex/leafy_grass_color.webp", { srgb: true, metres: 2.6 }), normalMap: ctx.tex("green/tex/leafy_grass_normal.webp", { metres: 2.6 }), roughness: 0.95, color: "#8ea468", side: T.DoubleSide });

export const planting = (low: boolean) => {
  const r = random(1894), cards: Card[] = [];
  const put = (s: number, off: number, cell: number, high: number) => {
    const [x, , z] = LINE.at(s, off);
    if ((off > 0 && Math.abs(x) < 41 && z > 40) || Math.abs(LINE.pts.reduce((m, q) => Math.min(m, Math.hypot(q[0] - x, q[1] - z)), 1e9)) < 3) return;
    cards.push({ x, y: Math.min(level(s) - 0.9, landHeight(x, z) + (Math.abs(off) < 5 ? 0.4 : -0.1)), z, cell, high, tone: 0.78 + r() * 0.34 });
  };
  for (let s = 0; s < LONG; s += low ? 14 : 8) for (const e of [-1, 1]) { const cell = [OAK, PEPPER, OAK, GUM, SPRUCE, SLIM][Math.floor(r() * 6)]; if (r() < 0.75) put(s + r() * 6, e * (9 + r() * 7), cell, cell === OAK || cell === PEPPER ? 6.5 + r() * 4 : 10 + r() * 6); }
  for (let s = 0; s < LONG; s += low ? 5 : 2.6) for (const e of [-1, 1]) if (r() < 0.8) put(s + r() * 2, e * (4.6 + r() * 3), THICK, 1 + r() * 1.5);
  for (const e of [-1, 1]) for (let i = 0; i < 26; i++) { const x = e * (i < 6 ? 25.9 + r() * 0.7 : 31.8 + r() * 6.4), z = i < 6 ? 55.4 + r() * 3.6 : 55.6 + r() * 3.6; cards.push({ x, y: 0, z, cell: THICK, high: (i < 6 ? 0.7 : 1.2) + r() * 1.1, tone: 0.85 + r() * 0.3 }); }
  for (const e of [-1, 1]) for (let i = 0; i < 4; i++) cards.push({ x: e * (38.6 + i * 2.6), y: 0, z: 60.5 + (i % 2) * 2, cell: [OAK, PEPPER][i % 2], high: 7 + r() * 3, tone: 0.9 });
  return cards;
};
export const clear = (ctx: Ctx) => {
  const light = ctx.parts.light?.group, land = light?.getObjectByName("horizon") as T.Mesh | undefined, trees = light?.children.find((c) => c.name.startsWith("trees ")) as T.Mesh | undefined;
  const marks = Array.from({ length: Math.ceil(LONG / 3) }, (_, i) => { const [x, y, z] = spot(i * 3); return { x, y, z }; });
  const near = (x: number, z: number) => marks.reduce((b, m) => { const d = Math.hypot(m.x - x, m.z - z); return d < b.d ? { d, y: m.y } : b; }, { d: 1e9, y: 0 });
  const moved: number[][] = [];
  if (land?.geometry.index) {
    const p = land.geometry.attributes.position as T.BufferAttribute, index = land.geometry.index, most = new Map<number, number>(), tri = new T.Triangle(), at = new T.Vector3(), q = new T.Vector3();
    const flat = (i: number) => Math.abs(p.getY(i) - landHeight(p.getX(i), p.getZ(i))) < 0.02;
    for (let i = 0; i < index.count; i += 3) {
      const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)], xs = ids.map((k) => p.getX(k)), zs = ids.map((k) => p.getZ(k));
      if (!ids.every(flat)) continue;
      tri.set(new T.Vector3(xs[0], 0, zs[0]), new T.Vector3(xs[1], 0, zs[1]), new T.Vector3(xs[2], 0, zs[2]));
      let least = 1e9;
      for (const m of marks) if (m.x > Math.min(...xs) - 4 && m.x < Math.max(...xs) + 4 && m.z > Math.min(...zs) - 4 && m.z < Math.max(...zs) + 4 && tri.closestPointToPoint(q.set(m.x, 0, m.z), at).distanceTo(q) < 4) least = Math.min(least, m.y);
      if (least < 1e8) for (const k of ids) if (p.getY(k) > least - 0.8) most.set(k, Math.min(most.get(k) ?? 1e9, least - 0.8));
    }
    for (const [k, y] of most) { moved.push([p.getX(k), p.getZ(k), p.getY(k) - y]); p.setY(k, y); }
    p.needsUpdate = true;
  }
  const spots = trees?.geometry.getAttribute("spot") as T.BufferAttribute | undefined;
  if (spots) {
    for (let i = 0; i < spots.count; i++) {
      const x = spots.getX(i), z = spots.getZ(i), { d } = near(x, z);
      if (d < 4 + spots.getW(i) * 0.35) spots.setW(i, 0);
      else if (d < 60) { const drop = moved.reduce((m, [a, b, h]) => { const g = Math.hypot(a - x, b - z); return g < 18 ? Math.max(m, h * (1 - g / 18)) : m; }, 0); spots.setY(i, spots.getY(i) - drop); }
    }
    spots.needsUpdate = true;
  }
  return moved.length;
};
