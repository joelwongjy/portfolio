import * as T from "three";

import { random } from "../../core/tools";
import type { Soup, V } from "../moat/kit";
import { written } from "./letters";

type Box = [number, number, number, number];
const W = 1024, H = 1024;
export const PLATES: Record<string, Box> = {
  mover: [0, 0, 1024, 208], moverSmall: [0, 208, 640, 96], wayIn: [640, 208, 384, 96], wayOut: [0, 304, 384, 96], line: [384, 304, 640, 96], hold: [0, 400, 512, 160], ramp: [512, 400, 512, 160],
  mono: [0, 560, 512, 232], board: [512, 560, 512, 232], notice: [0, 792, 232, 232], hours: [232, 792, 232, 232], hazard: [464, 792, 560, 60], meter: [464, 860, 164, 164], tag: [640, 860, 384, 164],
};

export const art = async () => {
  const face = new FontFace("station-sans", "url(drive/fonts/jost.woff2)", { weight: "100 900" });
  document.fonts.add(await face.load());
  const c = document.createElement("canvas"), g = c.getContext("2d")!, r = random(711);
  c.width = W; c.height = H;
  const base = (name: string, fill: string, line = "", inset = 7) => { const [x, y, w, h] = PLATES[name]; g.fillStyle = fill; g.fillRect(x, y, w, h); if (line) { g.strokeStyle = line; g.lineWidth = 4; g.strokeRect(x + inset, y + inset, w - inset * 2, h - inset * 2); } return [x, y, w, h] as Box; };
  const type = (s: string, x: number, y: number, size: number, ink: string, weight = 600, align: CanvasTextAlign = "center", space = 1) => { g.font = `${weight} ${size}px "station-sans"`; g.letterSpacing = `${space}px`; g.fillStyle = ink; g.textAlign = align; g.textBaseline = "middle"; g.fillText(s, x, y); };
  let b = base("mover", "#0f1629", "#d8d6c8", 9);
  g.fillStyle = "#eceadf"; written(g, "PEOPLEMOVER", 512, 156, 116, 900);
  g.fillStyle = "#c9a65a"; g.fillRect(60, 184, 904, 4);
  b = base("moverSmall", "#0f1629", "#d8d6c8"); g.fillStyle = "#eceadf"; written(g, "PEOPLEMOVER", b[0] + 320, b[1] + 70, 48, 560);
  b = base("wayIn", "#254a86", "#dfe4e8"); type("WAY IN", b[0] + 192, b[1] + 50, 50, "#f0efe6", 700, "center", 4);
  b = base("wayOut", "#254a86", "#dfe4e8"); type("WAY OUT", b[0] + 192, b[1] + 50, 50, "#f0efe6", 700, "center", 4);
  b = base("line", "#d9b13b", "#1c1c1c"); type("STAND BACK UNTIL THE DOORS OPEN", b[0] + 320, b[1] + 50, 31, "#1c1c1c", 700);
  b = base("hold", "#e6e3d8", "#254a86"); type("HOLD THE HANDRAIL", b[0] + 256, b[1] + 56, 42, "#254a86", 700); type("Step off at the end and keep walking", b[0] + 256, b[1] + 108, 25, "#3b3f45", 500);
  b = base("ramp", "#254a86", "#dfe4e8"); type("TO THE TRAIN", b[0] + 256, b[1] + 56, 48, "#f0efe6", 700, "center", 3); type("Ramp all the way, one in twelve", b[0] + 256, b[1] + 110, 26, "#cfdaea", 500);
  b = base("mono", "#b8bab6"); for (const [s, x] of [["DOORS", 72], ["DISPATCH", 206], ["HOLD", 334], ["BEAM POWER", 444]] as [string, number][]) type(s, b[0] + x, b[1] + 206, 20, "#22272b", 700);
  type("OPEN", b[0] + 72, b[1] + 26, 15, "#22272b", 600); type("CLOSED", b[0] + 72, b[1] + 176, 15, "#22272b", 600);
  b = base("board", "#b8bab6"); for (const [s, x] of [["TABLE", 68], ["SPEED", 206], ["LAMP", 334], ["BELL", 444]] as [string, number][]) type(s, b[0] + x, b[1] + 206, 20, "#22272b", 700);
  type("RUN", b[0] + 68, b[1] + 26, 15, "#22272b", 600); type("STOP", b[0] + 68, b[1] + 176, 15, "#22272b", 600);
  g.strokeStyle = "#22272b"; g.lineWidth = 3;
  for (let i = 0; i <= 10; i++) { const a = Math.PI * (0.75 + 0.15 * i), [x, y] = [b[0] + 206, b[1] + 100]; g.beginPath(); g.moveTo(x + Math.cos(a) * 58, y + Math.sin(a) * 58); g.lineTo(x + Math.cos(a) * (i % 5 ? 65 : 72), y + Math.sin(a) * (i % 5 ? 65 : 72)); g.stroke(); }
  b = base("notice", "#e6e3d8", "#8f2820"); type("TO THE TRAIN", b[0] + 116, b[1] + 50, 25, "#8f2820", 700); [["RAMP", "on the right"], ["STAIR", "on the left"]].forEach(([s, t], i) => { type(s, b[0] + 116, b[1] + 100 + i * 66, 30, "#22272b", 700); type(t, b[0] + 116, b[1] + 127 + i * 66, 21, "#22272b", 500); });
  b = base("hours", "#e9e6da", "#3b3f45"); type("TRAIN LOG", b[0] + 116, b[1] + 32, 24, "#22272b", 700); g.strokeStyle = "#9aa0a4"; g.lineWidth = 1.5;
  for (let i = 0; i < 9; i++) { const y = b[1] + 60 + i * 17; g.beginPath(); g.moveTo(b[0] + 22, y + 8); g.lineTo(b[0] + 210, y + 8); g.stroke(); if (i < 6) { type(`${9 + i}.${10 + Math.floor(r() * 48)}`, b[0] + 28, y, 13, "#2b3f74", 500, "left"); g.strokeStyle = "#2b3f74"; g.beginPath(); g.moveTo(b[0] + 90, y); for (let k = 0; k < 9; k++) g.lineTo(b[0] + 96 + k * 11, y + (r() - 0.5) * 9); g.stroke(); g.strokeStyle = "#9aa0a4"; } }
  b = base("hazard", "#d2a72c"); g.save(); g.beginPath(); g.rect(...b); g.clip(); g.fillStyle = "#17171a"; for (let x = -60; x < b[2]; x += 80) { g.beginPath(); g.moveTo(b[0] + x, b[1] + b[3]); g.lineTo(b[0] + x + 40, b[1] + b[3]); g.lineTo(b[0] + x + 100, b[1]); g.lineTo(b[0] + x + 60, b[1]); g.fill(); } g.restore();
  b = base("meter", "#efece0", "#22272b", 4); g.strokeStyle = "#22272b"; g.lineWidth = 3; g.beginPath(); g.arc(b[0] + 82, b[1] + 120, 74, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); type("VOLTS", b[0] + 82, b[1] + 132, 20, "#22272b", 700);
  b = base("tag", "#254a86", "#dfe4e8"); type("NO SMOKING", b[0] + 192, b[1] + 56, 40, "#f0efe6", 700); type("no eating or drinking", b[0] + 192, b[1] + 108, 26, "#cfdaea", 500);
  for (let i = 0; i < 2600; i++) { const s = 0.6 + r() ** 5 * 8; g.fillStyle = r() < 0.6 ? `rgba(40,34,26,${0.05 + r() * 0.16})` : `rgba(235,230,215,${0.04 + r() * 0.13})`; g.fillRect(r() * W, r() * H, s * (0.4 + r() * 2), s * 0.6); }
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
export const plate = (k: Soup, name: string, at: (x: number, y: number) => V, w: number, h: number, part: Box = [0, 0, 1, 1]) => {
  const [x, y, pw, ph] = PLATES[name];
  k.paint({ c: "#ffffff", vary: 0 }).sheet([0, 1], [0, 1], (u, v) => at((u - 0.5) * w, (v - 0.5) * h), { uv: (u, v) => [(x + 2 + (part[0] + u * (part[2] - part[0])) * (pw - 4)) / W, 1 - (y + 2 + (part[1] + (1 - v) * (part[3] - part[1])) * (ph - 4)) / H] });
};
