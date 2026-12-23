import * as T from "three";

import type { Ctx } from "../../core/types";
import type { Rect } from "./kit";

const SIZE = 2048, ROW = 220;
const rect = (x: number, y: number, w: number, h: number): Rect => [(x + 2) / SIZE, 1 - (y + h - 2) / SIZE, (x + w - 2) / SIZE, 1 - (y + 2) / SIZE];
export const STYLES = [
  { body: "#f3efe6", rim: "#a81a22", in: "#ead9a8", mark: "#b0202a" },
  { body: "#efaec2", rim: "#d0587f", in: "#f0bfd0", mark: "#f4e6ea" },
  { body: "#f2eff2", rim: "#9a86c9", in: "#cdc1e6", mark: "#8f7ac4" },
  { body: "#eda56c", rim: "#c23c26", in: "#efb98c", mark: "#f6ead8" },
  { body: "#86d2d8", rim: "#4fb4c0", in: "#a5dfe2", mark: "#eef6f4" },
  { body: "#efdb72", rim: "#dcb63a", in: "#f3e6a0", mark: "#f7f3e2" },
];
export const cupRect = (i: number): Rect => rect(0, i * ROW, SIZE, ROW);
const LOW = STYLES.length * ROW;
export const LABELS = { power: 0, speed: 1, height: 2, gate: 3, start: 4, stop: 5, ready: 6, running: 7, held: 8 } as const;
export const labelRect = (n: keyof typeof LABELS): Rect => rect((LABELS[n] % 3) * 256, LOW + Math.floor(LABELS[n] / 3) * 64, 256, 64);
export const bannerRect = rect(800, LOW, 160, 480);
export const SIGNS = { boats: rect(0, LOW + 220, 760, 200), cups: rect(0, LOW + 430, 760, 200) };
export const lanternRect = (i: number): Rect => rect(1000 + (i % 2) * 512, LOW + Math.floor(i / 2) * 170, 512, 170);
export const starRect = rect(1000, LOW + 520, 256, 200);

const cup = (g: CanvasRenderingContext2D, i: number) => {
  const s = STYLES[i], n = [6, 0, 6, 0, 14, 6][i], gold = "#b98f3c";
  g.fillStyle = s.body; g.fillRect(0, 0, SIZE, ROW);
  const band = (y: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(0, y, SIZE, h); };
  if (i === 0) { band(28, 9, gold); band(ROW - 14, 14, gold); }
  if (i === 1) band(26, 13, s.mark);
  if (i === 2) band(26, 6, gold);
  if (i === 3) { band(24, 11, s.mark); band(ROW - 20, 9, s.mark); }
  if (i === 4) band(26, 11, s.mark);
  if (i === 5) { band(24, 9, s.mark); band(38, 5, gold); }
  for (let k = 0; k < n; k++) {
    const x = ((k + 0.5) * SIZE) / n, y = 118;
    g.save(); g.translate(x, y); if (i !== 4) g.scale(1.15, 0.95);
    if (i === 0) {
      for (const [r, c] of [[74, gold], [66, s.mark], [48, s.body], [40, gold], [31, s.mark]] as [number, string][]) {
        g.fillStyle = c; g.beginPath();
        for (let q = 0; q < 16; q++) { const a = (q * Math.PI) / 8, w = q % 2 ? r * 0.56 : r; g.lineTo(Math.sin(a) * w, -Math.cos(a) * w); }
        g.fill();
      }
      g.fillStyle = s.body; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill();
    }
    if (i === 2) {
      for (let q = 0; q < 7; q++) { g.save(); g.rotate((q * Math.PI * 2) / 7); g.fillStyle = s.mark; g.beginPath(); g.moveTo(0, -12); g.bezierCurveTo(26, -34, 16, -66, 0, -60); g.bezierCurveTo(-16, -66, -26, -34, 0, -12); g.fill(); g.restore(); }
      g.fillStyle = gold; g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fill();
    }
    if (i === 4) { g.fillStyle = s.mark; g.beginPath(); g.arc(0, ROW - 118, 66, Math.PI, 0); g.fill(); g.fillStyle = s.body; g.beginPath(); g.arc(0, ROW - 118, 54, Math.PI, 0); g.fill(); g.fillStyle = s.rim; g.beginPath(); g.arc(0, ROW - 150, 10, 0, 7); g.fill(); }
    if (i === 5) { g.strokeStyle = "#d8702c"; g.lineWidth = 9; g.beginPath(); for (let q = 0; q < 40; q++) { const a = q * 0.31, r = 4 + q * 1.15; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.stroke(); g.fillStyle = s.mark; g.beginPath(); g.arc(SIZE / n / 2, 0, 12, 0, 7); g.fill(); }
    g.restore();
  }
};

let made: T.Texture | undefined;
export const atlas = (ctx: Ctx) => {
  if (made) return made;
  const el = document.createElement("canvas");
  el.width = el.height = SIZE;
  const g = el.getContext("2d")!;
  g.fillStyle = "#fff"; g.fillRect(0, 0, SIZE, SIZE);
  STYLES.forEach((_, i) => { g.save(); g.translate(0, i * ROW); g.beginPath(); g.rect(0, 0, SIZE, ROW); g.clip(); cup(g, i); g.restore(); });
  g.save(); g.translate(0, LOW);
  g.textAlign = "center"; g.textBaseline = "middle";
  for (const [word, k] of Object.entries(LABELS)) {
    const x = (k % 3) * 256, y = Math.floor(k / 3) * 64;
    g.fillStyle = word === "stop" ? "#8f1713" : word === "start" ? "#1d6236" : "#1b1c20"; g.fillRect(x, y, 256, 64);
    g.fillStyle = "#efe9dc"; g.font = word === "start" ? "600 33px 'Helvetica Neue', Arial, sans-serif" : "600 38px 'Helvetica Neue', Arial, sans-serif"; g.fillText(word === "start" ? "START / END" : word.toUpperCase(), x + 128, y + 34);
  }
  const sign = (y: number, a: string, b: string, back: string, ink: string) => {
    g.fillStyle = back; g.fillRect(0, y, 760, 200);
    g.strokeStyle = "#c79a45"; g.lineWidth = 9; g.strokeRect(14, y + 14, 732, 172);
    g.fillStyle = ink; g.font = "italic 700 78px Georgia, serif"; g.fillText(a, 380, y + (b ? 78 : 104));
    g.font = "600 44px Georgia, serif"; g.fillText(b, 380, y + 146);
  };
  sign(220, "Dumbo", "the Flying Elephant", "#24306e", "#f0dca6");
  sign(430, "Mad Tea Party", "", "#6f3a86", "#f6e6f0");
  for (let k = 0; k < 5; k++) { g.fillStyle = ["#8e1f45", "#ece8e0", "#23337a", "#ece8e0", "#8e1f45"][k]; g.fillRect(800 + k * 32, 0, 32, 480); }
  g.fillStyle = "#c79a45"; g.beginPath();
  for (let q = 0; q < 10; q++) { const a = (q * Math.PI) / 5, r = q % 2 ? 22 : 52; g.lineTo(880 + Math.sin(a) * r, 210 - Math.cos(a) * r); }
  g.fill();
  const papers: [string, string][] = [["#277a78", "#125060"], ["#bd7d28", "#93391f"], ["#6e2435", "#c98d3a"], ["#274a68", "#74aab6"], ["#ad8c34", "#6d5a20"], ["#255d70", "#0f3346"]];
  papers.forEach(([c, d], i) => {
    const x = 1000 + (i % 2) * 512, y = Math.floor(i / 2) * 170;
    g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, 512, 170); g.clip();
    g.fillStyle = c; g.fillRect(0, 0, 512, 170);
    g.strokeStyle = d; g.fillStyle = d; g.lineWidth = 7;
    for (let k = 0; k < 8; k++) {
      const m = k * 64 + 32;
      if (i % 3 === 0) { g.beginPath(); g.arc(m, 85, 22, 0.4, 5.4); g.stroke(); }
      if (i % 3 === 1) { g.beginPath(); g.moveTo(m - 32, 100); g.quadraticCurveTo(m - 16, 50, m, 85); g.quadraticCurveTo(m + 16, 120, m + 32, 70); g.stroke(); }
      if (i % 3 === 2) for (const e of [55, 85, 115]) { g.beginPath(); g.ellipse(m, e, 5, 11, 0.6, 0, 7); g.fill(); }
    }
    g.fillRect(0, 0, 512, 12); g.fillRect(0, 158, 512, 12);
    g.globalAlpha = 0.22; g.fillStyle = "#120c08";
    for (let k = 1; k < 12; k++) g.fillRect(0, k * 14, 512, 2);
    g.restore();
  });
  g.restore();
  made = new T.CanvasTexture(el);
  made.colorSpace = T.SRGBColorSpace;
  made.anisotropy = Math.min(8, ctx.renderer.capabilities.getMaxAnisotropy());
  return made;
};
