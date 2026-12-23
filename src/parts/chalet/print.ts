import * as T from "three";

import type { Soup, V } from "../moat/kit";

const W = 1024, H = 512;
const PLATES: Record<string, [number, number, number, number]> = { sign: [0, 0, 1024, 200], desk: [0, 200, 512, 232], queue: [512, 200, 256, 200], mind: [768, 200, 256, 200], strip: [512, 400, 512, 60] };
export const art = async () => {
  const face = new FontFace("chalet-sans", "url(drive/fonts/jost.woff2)", { weight: "100 900" });
  document.fonts.add(await face.load());
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = W; c.height = H;
  const type = (s: string, x: number, y: number, size: number, ink: string, weight = 600, gap = 0) => { g.font = `${weight} ${size}px "chalet-sans"`; g.letterSpacing = `${gap}px`; g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(s, x, y); };
  const base = (n: string, fill: string, line: string) => { const [x, y, w, h] = PLATES[n]; g.fillStyle = fill; g.fillRect(x, y, w, h); g.strokeStyle = line; g.lineWidth = 5; g.strokeRect(x + 10, y + 10, w - 20, h - 20); return [x, y]; };
  const petal = (x: number, y: number, s: number, ink: string, n: number) => { g.fillStyle = ink; for (let i = 0; i < n; i++) { g.save(); g.translate(x, y); g.rotate((i / n) * Math.PI * 2); g.beginPath(); g.ellipse(0, -s * 0.62, s * 0.2, s * 0.4, 0, 0, 7); g.fill(); g.restore(); } g.beginPath(); g.arc(x, y, s * 0.2, 0, 7); g.fill(); };
  base("sign", "#3a2417", "#c9a14e");
  type("MATTERHORN", 512, 68, 82, "#ecd9a2", 700, 12); type("BOBSLEDS", 512, 144, 64, "#ecd9a2", 700, 14);
  for (const x of [92, 932]) { petal(x, 100, 58, "#b5372c", 8); petal(x, 100, 34, "#e9e0c8", 8); }
  let [x, y] = base("desk", "#d8cfb8", "#6a3f28");
  for (const [s, u] of [["DISPATCH", 72], ["BRAKES", 206], ["READY", 334], ["BELL", 444]] as [string, number][]) type(s, x + u, y + 200, 20, "#2c211a", 700);
  type("ON", x + 206, y + 30, 15, "#2c211a"); type("OFF", x + 206, y + 176, 15, "#2c211a");
  [x, y] = base("queue", "#2f4d3c", "#d9c48c"); type("BOBSLEDS", x + 128, y + 66, 38, "#f0e8d0", 700, 1); type("this way to the train of sleds", x + 128, y + 116, 16, "#d9c48c", 500); type("step-free all the way", x + 128, y + 146, 16, "#d9c48c", 500);
  [x, y] = base("mind", "#e7e0cc", "#8d2d23"); type("WAIT BEHIND", x + 128, y + 72, 29, "#8d2d23", 700); type("THE GATE", x + 128, y + 112, 29, "#8d2d23", 700); type("until the sled has stopped", x + 128, y + 152, 16, "#2c211a", 500);
  [x, y] = PLATES.strip; g.fillStyle = "#1d1c1b"; g.fillRect(x, y, 512, 60); g.fillStyle = "#d6a92e"; g.save(); g.beginPath(); g.rect(x, y, 512, 60); g.clip(); for (let i = -1; i < 12; i++) { g.beginPath(); g.moveTo(x + i * 48, y + 60); g.lineTo(x + i * 48 + 24, y + 60); g.lineTo(x + i * 48 + 54, y); g.lineTo(x + i * 48 + 30, y); g.fill(); }
  g.restore();
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
export const plate = (k: Soup, name: string, at: (x: number, y: number) => V, w: number, h: number) => {
  const [x, y, pw, ph] = PLATES[name];
  k.paint({ c: "#ffffff", vary: 0 }).sheet([0, 1], [0, 1], (u, v) => at((u - 0.5) * w, (v - 0.5) * h), { uv: (u, v) => [(x + 2 + u * (pw - 4)) / W, 1 - (y + 2 + (1 - v) * (ph - 4)) / H] });
};
