import * as T from "three";

import type { Ctx } from "../../core/types";
import { emblem } from "../castle/trim";
import { EMBLEM } from "./heron";
import type { Rect } from "./kit";

const SIZE = 2048, ROW = 220;
const rect = (x: number, y: number, w: number, h: number): Rect => [(x + 2) / SIZE, 1 - (y + h - 2) / SIZE, (x + w - 2) / SIZE, 1 - (y + 2) / SIZE];
// one service of Larkmere ware: six glazes, six things to be seen on the mere
export const STYLES = [
  { body: "#f1ecdf", rim: "#24497c", in: "#dfe6ea", mark: "#2b5790" }, // reeds
  { body: "#a9cdb8", rim: "#3f7f6c", in: "#cfe4d6", mark: "#f2f4e8" }, // rings on the water
  { body: "#efe3c8", rim: "#b4632f", in: "#f0d9b4", mark: "#a5522a" }, // larks
  { body: "#c9704a", rim: "#7d3524", in: "#e3a584", mark: "#f4e4c8" }, // waves
  { body: "#3f8a90", rim: "#1f5660", in: "#a9d2d0", mark: "#f3f1e4" }, // lilies
  { body: "#e3bb58", rim: "#8a5a1c", in: "#f1dca0", mark: "#a03524" }, // hips and haws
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
  const s = STYLES[i], gold = "#b98f3c", draw = (n: number, y: number, f: (k: number) => void) => { for (let k = 0; k < n; k++) { g.save(); g.translate(((k + 0.5) * SIZE) / n, y); f(k); g.restore(); } };
  g.fillStyle = s.body; g.fillRect(0, 0, SIZE, ROW);
  const band = (y: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(0, y, SIZE, h); };
  g.lineCap = g.lineJoin = "round"; g.strokeStyle = g.fillStyle = s.mark;
  if (i === 0) draw(26, ROW, (k) => {
    g.strokeStyle = g.fillStyle = s.mark; const h = 120 + ((k * 37) % 50), lean = ((k * 13) % 5) * 6 - 12;
    g.lineWidth = 5; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0, -h * 0.6, lean, -h); g.stroke();
    if (k % 3) { g.beginPath(); g.ellipse(lean, -h, 7, 21, lean * 0.012, 0, 7); g.fill(); }
    for (const e of [-1, 1]) { g.beginPath(); g.moveTo(e * 3, 0); g.quadraticCurveTo(e * 12, -h * 0.55, e * 38, -h * 0.62); g.quadraticCurveTo(e * 20, -h * 0.4, e * 11, 0); g.fill(); }
  });
  if (i === 1) draw(7, 128, (k) => { g.strokeStyle = s.mark; for (const [r, w] of [[1, 6], [0.68, 5], [0.38, 4]]) { g.lineWidth = w; g.beginPath(); g.ellipse(0, 0, 122 * r, 50 * r, 0, 0, 7); g.stroke(); } g.fillStyle = k % 2 ? gold : s.mark; g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill(); });
  if (i === 2) draw(6, 126, (k) => { g.fillStyle = s.mark; for (const p of emblem(76)) { g.beginPath(); for (const [x, y] of p) g.lineTo(k % 2 ? -x : x, -y); g.fill(); } });
  if (i === 3) for (const [y, a, w] of [[96, 20, 13], [132, 20, 8], [164, 20, 5]]) { g.strokeStyle = s.mark; g.lineWidth = w; g.beginPath(); for (let x = 0; x <= SIZE; x += 8) g.lineTo(x, y + a * Math.sin((x / SIZE) * Math.PI * 2 * 11)); g.stroke(); }
  if (i === 4) draw(8, 142, (k) => {
    g.fillStyle = "#79b08a"; g.beginPath(); g.ellipse(0, 26, 92, 30, 0, 0.35, 6.0); g.lineTo(0, 26); g.fill();
    if (k % 2) return;
    for (const [n, r, c] of [[5, 62, s.mark], [4, 46, "#f0c9c4"]] as [number, number, string][]) for (let q = 0; q < n; q++) { g.save(); g.translate(0, 16); g.rotate((q / (n - 1) - 0.5) * 2.3); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(-20, -r * 0.6, 0, -r); g.quadraticCurveTo(20, -r * 0.6, 0, 0); g.fill(); g.restore(); }
  });
  if (i === 5) draw(12, 116, (k) => {
    const e = k % 2 ? 1 : -1; g.strokeStyle = "#5d6b34"; g.lineWidth = 6; g.beginPath(); g.moveTo(-SIZE / 24, e * 22); g.quadraticCurveTo(0, -e * 40, SIZE / 24, -e * 22); g.stroke();
    g.fillStyle = "#6b7a3a"; g.beginPath(); g.ellipse(-46, -e * 14, 27, 12, e * 0.5, 0, 7); g.ellipse(44, -e * 46, 27, 12, -e * 0.4, 0, 7); g.fill();
    g.fillStyle = s.mark; for (const [x, y] of [[-10, 12], [16, 22], [6, -4]]) { g.beginPath(); g.arc(x, y * e + 4, 14, 0, 7); g.fill(); }
  });
  band(24, 9, s.rim); band(38, 4, i % 2 ? s.mark : gold); band(ROW - 12, 12, s.rim);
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
  sign(220, "Cloudhop", "the Herons' Round", "#24505e", "#f3e3b8");
  sign(430, "Teacup Waltz", "", "#1f5660", "#f3e9cc");
  // the flags: a heron over the water, going up
  const flag = g.createLinearGradient(0, 0, 0, 480); for (const [k, c] of [[0, "#c8573a"], [0.3, "#e3a45c"], [0.6, "#f0e2bd"], [1, "#e9e2cc"]] as [number, string][]) flag.addColorStop(k, c);
  g.fillStyle = flag; g.fillRect(800, 0, 160, 480); g.fillStyle = "#24505e"; g.fillRect(800, 0, 160, 14); g.fillRect(800, 0, 9, 480); g.fillRect(951, 0, 9, 480);
  for (const [y, c] of [[368, "#7fb0a4"], [398, "#3f7f80"], [428, "#24505e"]] as [number, string][]) { g.fillStyle = c; g.beginPath(); g.moveTo(800, 480); for (let x = 0; x <= 160; x += 4) g.lineTo(800 + x, y + 9 * Math.sin((x / 160) * Math.PI * 4 + y)); g.lineTo(960, 480); g.fill(); }
  g.fillStyle = "#fbf3dc"; g.beginPath(); g.arc(880, 150, 46, 0, 7); g.fill();
  g.fillStyle = "#21414f"; g.beginPath(); for (const [x, y] of EMBLEM) g.lineTo(880 + (x * 0.92 - y * 0.36) * 60, 250 - (y * 0.92 + x * 0.36) * 60); g.fill();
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
