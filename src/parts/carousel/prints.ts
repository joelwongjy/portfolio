import * as T from "three";

import { random } from "../../core/tools";
import type { Prints } from "./ring";

const SIDE = 2048;
type G = CanvasRenderingContext2D;
type Scene = { sky: [string, string]; hills: string[]; seed: number; sun?: string; water?: boolean; extra: "swan" | "boat" | "balloon" | "mill" | "deer" | "moon" };
const SCENES: Scene[] = [
  { sky: ["#6fa4d8", "#f6dfb4"], hills: ["#8fa8c4", "#6e9a7c", "#4c7d4a", "#2f5d35"], seed: 3, water: true, extra: "swan" },
  { sky: ["#e58d5a", "#fbe3a0"], hills: ["#b77c86", "#8c6a7c", "#5c6b4c", "#3c4d2f"], seed: 8, sun: "#fff3c4", extra: "mill" },
  { sky: ["#4d8fd0", "#cfe8ee"], hills: ["#a3bcd2", "#7ea389", "#5b8f4e", "#3c6e36"], seed: 14, extra: "balloon" },
  { sky: ["#1c2a5c", "#6f77b4"], hills: ["#4a5590", "#37457a", "#273a5c", "#182a40"], seed: 21, sun: "#fbf6dc", water: true, extra: "moon" },
  { sky: ["#7db4dc", "#fde9c6"], hills: ["#9cb0c8", "#7f9f8e", "#6d9450", "#44723a"], seed: 33, water: true, extra: "boat" },
  { sky: ["#d9a066", "#f8e7bd"], hills: ["#b39a8c", "#a5804e", "#8a5f30", "#5c4326"], seed: 41, extra: "deer" },
];

const landscape = (g: G, w: number, h: number, s: Scene) => {
  const r = random(s.seed), sky = g.createLinearGradient(0, 0, 0, h * 0.7);
  sky.addColorStop(0, s.sky[0]); sky.addColorStop(1, s.sky[1]);
  g.fillStyle = sky; g.fillRect(0, 0, w, h);
  if (s.sun) { g.fillStyle = s.sun; g.beginPath(); g.arc(w * 0.72, h * 0.27, h * 0.09, 0, 7); g.fill(); }
  g.fillStyle = s.extra === "moon" ? "rgba(190,200,235,.25)" : "rgba(255,252,240,.75)";
  for (let i = 0; i < 5; i++) { const [x, y, k] = [r() * w, h * (0.1 + r() * 0.22), h * (0.05 + r() * 0.05)]; for (let j = 0; j < 7; j++) { g.beginPath(); g.ellipse(x + (j - 3) * k * 0.8, y + Math.sin(j * 1.9) * k * 0.25, k * (1.1 - Math.abs(j - 3) * 0.2), k * 0.55 * (1.1 - Math.abs(j - 3) * 0.2), 0, 0, 7); g.fill(); } }
  s.hills.forEach((c, i) => {
    const base = h * (0.46 + i * 0.13), [a, b, p] = [h * (0.12 - i * 0.02), h * 0.04, r() * 9], top = (x: number) => base - a * Math.sin((x / w) * (3 + i) + p) - b * Math.sin((x / w) * 11 + p * 2);
    const shade = g.createLinearGradient(0, base - a, 0, base + h * 0.25); shade.addColorStop(0, c); shade.addColorStop(1, s.hills[Math.min(3, i + 1)]);
    g.fillStyle = shade; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, top(x)); g.lineTo(w, h); g.fill();
    if (i) for (let k = 0; k < 16 + i * 6; k++) { const x = r() * w, y = top(x) + r() * h * 0.05, t = h * (0.025 + i * 0.022) * (0.7 + r() * 0.6); g.fillStyle = s.hills[Math.min(3, i + 1)]; g.beginPath(); if (r() > 0.55) { g.moveTo(x - t * 0.4, y); g.lineTo(x, y - t * 2.1); g.lineTo(x + t * 0.4, y); } else g.ellipse(x, y - t * 0.7, t * 0.75, t * 0.85, 0, 0, 7); g.fill(); g.fillStyle = "rgba(255,240,190,.13)"; g.beginPath(); g.ellipse(x + t * 0.2, y - t * 0.95, t * 0.35, t * 0.4, 0, 0, 7); g.fill(); }
  });
  if (s.water) { const lake = g.createLinearGradient(0, h * 0.74, 0, h); lake.addColorStop(0, s.sky[1]); lake.addColorStop(1, s.sky[0]); g.fillStyle = lake; g.beginPath(); g.ellipse(w * 0.45, h * 0.95, w * 0.36, h * 0.17, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 1.5; for (let i = 0; i < 22; i++) { const x = w * (0.18 + r() * 0.5), y = h * (0.84 + r() * 0.14); g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.04, y); g.stroke(); } }
  const [x, y, k] = [w * 0.42, h * 0.86, h * 0.1], fill = (c: string, draw: () => void) => { g.fillStyle = c; g.beginPath(); draw(); g.fill(); };
  if (s.extra === "swan") { fill("#fffdf4", () => { g.ellipse(x, y, k, k * 0.42, -0.12, 0, 7); }); g.strokeStyle = "#fffdf4"; g.lineWidth = k * 0.2; g.beginPath(); g.moveTo(x - k * 0.8, y); g.bezierCurveTo(x - k * 1.4, y - k * 0.8, x - k * 0.7, y - k * 1.1, x - k * 1.05, y - k * 1.4); g.stroke(); fill("#e08a2a", () => g.ellipse(x - k * 1.24, y - k * 1.36, k * 0.18, k * 0.07, 0, 0, 7)); }
  if (s.extra === "boat") { fill("#7b2f24", () => { g.moveTo(x - k, y); g.lineTo(x + k, y); g.lineTo(x + k * 0.7, y + k * 0.4); g.lineTo(x - k * 0.7, y + k * 0.4); }); fill("#f7f0dc", () => { g.moveTo(x, y - k * 2); g.lineTo(x + k * 0.9, y - k * 0.15); g.lineTo(x, y - k * 0.15); }); fill("#d8b24a", () => { g.moveTo(x - k * 0.1, y - k * 1.7); g.lineTo(x - k * 0.7, y - k * 0.15); g.lineTo(x - k * 0.1, y - k * 0.15); }); }
  if (s.extra === "balloon") for (const [bx, by, bk] of [[w * 0.3, h * 0.3, h * 0.14], [w * 0.74, h * 0.22, h * 0.08]]) { ["#b3283c", "#f0d99a", "#4b3a94", "#f0d99a", "#b3283c"].forEach((c, i) => fill(c, () => g.ellipse(bx + (i - 2) * bk * 0.3, by, bk * (0.62 - Math.abs(i - 2) * 0.16), bk * (1 - Math.abs(i - 2) * 0.1), 0, 0, 7))); fill("#6b4423", () => g.rect(bx - bk * 0.18, by + bk * 1.3, bk * 0.36, bk * 0.28)); }
  if (s.extra === "mill") { const [mx, my] = [w * 0.28, h * 0.62]; fill("#e9dcc0", () => { g.moveTo(mx - k, my + k * 2); g.lineTo(mx - k * 0.55, my - k); g.lineTo(mx + k * 0.55, my - k); g.lineTo(mx + k, my + k * 2); }); fill("#7a3a2c", () => { g.moveTo(mx - k * 0.7, my - k); g.lineTo(mx, my - k * 1.8); g.lineTo(mx + k * 0.7, my - k); }); g.strokeStyle = "#f5ecd6"; g.lineWidth = k * 0.2; for (let i = 0; i < 4; i++) { const a = 0.5 + i * 1.571; g.beginPath(); g.moveTo(mx, my - k); g.lineTo(mx + Math.cos(a) * k * 2.2, my - k + Math.sin(a) * k * 2.2); g.stroke(); } }
  if (s.extra === "deer") { const [dx, dy] = [w * 0.42, h * 0.78]; fill("#4a2f1c", () => { g.ellipse(dx, dy, k * 0.95, k * 0.45, -0.08, 0, 7); g.rect(dx - k * 0.75, dy, k * 0.15, k * 1.2); g.rect(dx - k * 0.45, dy, k * 0.13, k * 1.2); g.rect(dx + k * 0.45, dy, k * 0.13, k * 1.2); g.rect(dx + k * 0.7, dy, k * 0.15, k * 1.15); g.ellipse(dx + k * 1.15, dy - k * 0.95, k * 0.32, k * 0.2, 0.3, 0, 7); }); g.strokeStyle = "#4a2f1c"; g.lineWidth = k * 0.34; g.beginPath(); g.moveTo(dx + k * 0.7, dy - k * 0.1); g.lineTo(dx + k * 1.02, dy - k * 0.9); g.stroke(); g.lineWidth = k * 0.08; for (const q of [-1, 1]) { g.beginPath(); g.moveTo(dx + k * 1.05, dy - k * 1.1); g.quadraticCurveTo(dx + k * (1 + q * 0.6), dy - k * 1.4, dx + k * (1 + q * 0.35), dy - k * 2); g.moveTo(dx + k * (1.02 + q * 0.32), dy - k * 1.45); g.lineTo(dx + k * (1 + q * 0.75), dy - k * 1.75); g.stroke(); } }
};

const scroll = (g: G, x: number, y: number, k: number, flip: number) => {
  g.beginPath();
  for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * 8.4, r = k * (1 - t * 0.86); g[i ? "lineTo" : "moveTo"](x + flip * (Math.cos(a) * r - k), y + Math.sin(a) * r); }
  g.stroke();
  for (const [dx, dy] of [[0.3, -0.8], [0.55, -0.35], [0.5, 0.4]]) { g.beginPath(); g.ellipse(x + flip * k * dx, y + k * dy, k * 0.34, k * 0.13, flip * dy * 1.2, 0, 7); g.fill(); }
};

export const prints = (): { map: T.CanvasTexture; at: Prints } => {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d")!, at: Prints = {}, r = random(77);
  canvas.width = canvas.height = SIDE;
  const area = (name: string, x: number, y: number, w: number, h: number, draw: () => void) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(); g.restore(); at[name] = [(x + 2) / SIDE, 1 - (y + h - 2) / SIDE, (x + w - 2) / SIDE, 1 - (y + 2) / SIDE]; };
  SCENES.forEach((s, i) => {
    area(`board${i}`, (i % 2) * 1024, Math.floor(i / 2) * 208, 1020, 204, () => {
      const field = ["#4a3288", "#8c2038", "#24569c"][i % 3];
      g.fillStyle = field; g.fillRect(0, 0, 1020, 204);
      g.save(); g.beginPath(); g.ellipse(510, 102, 262, 88, 0, 0, 7); g.clip(); g.translate(240, 8); landscape(g, 540, 188, SCENES[(i * 5 + 2) % 6]); g.restore();
      g.strokeStyle = "#7a4d12"; g.lineWidth = 15; g.beginPath(); g.ellipse(510, 102, 262, 88, 0, 0, 7); g.stroke();
      g.strokeStyle = "#f2cb6a"; g.lineWidth = 9; g.beginPath(); g.ellipse(510, 101, 262, 88, 0, 0, 7); g.stroke();
      for (const f of [-1, 1]) { const x = 510 + f * 390; g.strokeStyle = g.fillStyle = "#eec25c"; g.lineWidth = 8; scroll(g, x, 102, 58, f); g.lineWidth = 5; scroll(g, x + f * 34, 52, 26, -f); scroll(g, x + f * 34, 152, 26, -f); g.fillStyle = "#f6e9c4"; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + f * 88 + Math.cos(k * 1.047) * 13, 102 + Math.sin(k * 1.047) * 13, 9, 9, 0, 0, 7); g.fill(); } g.fillStyle = "#c9364d"; g.beginPath(); g.arc(x + f * 88, 102, 8, 0, 7); g.fill(); }
    });
    area(`scene${i}`, (i % 4) * 512, 632 + Math.floor(i / 4) * 364, 508, 360, () => landscape(g, 508, 360, s));
  });
  area("planks", 1024, 1000, 1020, 1040, () => {
    for (let k = 0; k < 13; k++) { const y = k * 80, v = 0.86 + r() * 0.24; g.fillStyle = `rgb(${142 * v},${98 * v},${62 * v})`; g.fillRect(0, y, 1020, 80); for (let j = 0; j < 46; j++) { g.strokeStyle = `rgba(${r() > 0.5 ? "60,34,18" : "200,150,100"},${0.05 + r() * 0.12})`; g.lineWidth = 0.7 + r() * 2; const q = y + r() * 80, w = r() * 6; g.beginPath(); g.moveTo(0, q); g.bezierCurveTo(340, q + w, 680, q - w, 1020, q); g.stroke(); } g.fillStyle = "rgba(20,10,5,.7)"; g.fillRect(0, y, 1020, 3); const cut = 120 + r() * 780; g.fillRect(cut, y, 3, 80); }
    g.fillStyle = "rgba(20,10,5,.6)"; g.fillRect(0, 0, 3, 1040);
  });
  area("stone", 0, 1364, 1020, 680, () => {
    g.fillStyle = "#8d8172"; g.fillRect(0, 0, 1020, 680);
    for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) { const v = 0.9 + r() * 0.2, o = (y % 2) * 127; for (const wrap of [0, -1020]) { g.fillStyle = `rgb(${188 * v},${172 * v},${152 * v})`; g.fillRect(x * 255 + o + 3 + wrap, y * 136 + 3, 249, 130); } }
    for (let k = 0; k < 5000; k++) { g.fillStyle = `rgba(${r() > 0.5 ? "60,50,40" : "235,225,210"},.16)`; g.fillRect(r() * 1020, r() * 680, 2 + r() * 3, 2 + r() * 2); }
  });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, at };
};
