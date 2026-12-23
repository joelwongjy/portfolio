import * as T from "three";
import { random } from "../../core/tools";

type Stroke = [number, number][];
const GLYPHS: Record<string, Stroke[]> = {
  A: [[[0, 1], [0.42, 0], [0.62, 0], [1, 1]]], C: [[[1, 0], [0.18, 0], [0, 0.18], [0, 0.82], [0.18, 1], [1, 1]]],
  D: [[[0, 0], [0.74, 0], [1, 0.26], [1, 0.74], [0.74, 1], [0, 1], [0, 0]]], E: [[[1, 0], [0.16, 0], [0, 0.16], [0, 0.84], [0.16, 1], [1, 1]], [[0, 0.5], [0.9, 0.5]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]], I: [[[0, 0], [0, 1]]], L: [[[0, 0], [0, 0.84], [0.16, 1], [1, 1]]],
  N: [[[0, 1], [0, 0], [0.12, 0], [0.88, 1], [1, 1], [1, 0]]], O: [[[0.2, 0], [0.8, 0], [1, 0.2], [1, 0.8], [0.8, 1], [0.2, 1], [0, 0.8], [0, 0.2], [0.2, 0]]],
  G: [[[1, 0], [0.18, 0], [0, 0.18], [0, 0.82], [0.18, 1], [1, 1], [1, 0.5], [0.52, 0.5]]], M: [[[0, 1], [0, 0], [0.1, 0], [0.5, 0.62], [0.9, 0], [1, 0], [1, 1]]], P: [[[0, 1], [0, 0], [0.84, 0], [1, 0.14], [1, 0.44], [0.84, 0.58], [0, 0.58]]], Y: [[[0, 0], [0.5, 0.52], [1, 0]], [[0.5, 0.52], [0.5, 1]]], " ": [],
  R: [[[0, 1], [0, 0], [0.84, 0], [1, 0.14], [1, 0.42], [0.84, 0.56], [0, 0.56]], [[0.52, 0.56], [1, 1]]], S: [[[1, 0], [0.16, 0], [0, 0.14], [0, 0.36], [0.16, 0.5], [0.84, 0.5], [1, 0.64], [1, 0.86], [0.84, 1], [0, 1]]],
  T: [[[0, 0], [1, 0]], [[0.5, 0], [0.5, 1]]], U: [[[0, 0], [0, 0.8], [0.2, 1], [0.8, 1], [1, 0.8], [1, 0]]], V: [[[0, 0], [0.42, 1], [0.62, 1], [1, 0]]], W: [[[0, 0], [0.22, 1], [0.32, 1], [0.5, 0.3], [0.68, 1], [0.78, 1], [1, 0]]],
};
const wide: Record<string, number> = { I: 0.02, W: 1.35, M: 1.25, " ": 0.42 };
export const word = (g: CanvasRenderingContext2D, text: string, cx: number, y: number, h: number, w: number, gap: number, line: number, paint: () => void) => {
  const size = [...text].map((c) => w * (wide[c] ?? 1)), full = size.reduce((a, b) => a + b, 0) + gap * (text.length - 1);
  let x = cx - full / 2;
  g.beginPath();
  [...text].forEach((c, i) => {
    for (const s of GLYPHS[c]) s.forEach(([u, v], k) => (k ? g.lineTo : g.moveTo).call(g, x + u * size[i], y + v * h));
    x += size[i] + gap;
  });
  g.lineWidth = line; g.lineJoin = "miter"; g.miterLimit = 3; g.lineCap = "butt";
  paint();
};
const stars = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, n: number, seed: number) => {
  const r = random(seed);
  for (let i = 0; i < n; i++) { g.globalAlpha = 0.25 + r() * 0.7; g.fillStyle = r() < 0.2 ? "#ffd9a8" : "#dbe8ff"; const s = r() < 0.08 ? 2.6 : 1.4; g.fillRect(x + r() * w, y + r() * h, s, s); }
  g.globalAlpha = 1;
};

export const FACE = { count: [0, 0, 1024, 354], show: [0, 354, 2048, 670], one: [1032, 4, 236, 346], two: [1276, 4, 236, 346], room: [1520, 4, 524, 346] } as const;
type Box = readonly number[];
const framed = (g: CanvasRenderingContext2D, [x, y, w, h]: Box, draw: () => void) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(); g.restore(); };
const wash = (g: CanvasRenderingContext2D, w: number, h: number, ...c: string[]) => { const f = g.createLinearGradient(0, 0, 0, h); c.forEach((k, i) => f.addColorStop(i / (c.length - 1), k)); g.fillStyle = f; g.fillRect(0, 0, w, h); };
const poster = (g: CanvasRenderingContext2D, box: Box, kind: number) => framed(g, box, () => {
  const [, , w, h] = box;
  if (kind) {
    wash(g, w, h, "#10203f", "#27538a", "#e08a55", "#f3c98b");
    stars(g, 0, 0, w, h * 0.5, 60, 7);
    g.fillStyle = "#f6dfb4"; g.beginPath(); g.arc(w * 0.5, h * 0.62, 58, 0, 7); g.fill();
    ["#a34f4a", "#6d3548", "#37213a"].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 6) g.lineTo(x, h * (0.68 + i * 0.09) + Math.sin(x * 0.03 + i * 2) * 16 + Math.sin(x * 0.11 + i) * 5); g.lineTo(w, h); g.fill(); });
  } else {
    wash(g, w, h, "#0b1730", "#143b5c", "#1f7381");
    stars(g, 0, 0, w, h, 90, 5);
    for (let i = 9; i > 0; i--) { g.strokeStyle = i % 2 ? "#e9b65a" : "#d85f49"; g.lineWidth = 5; g.beginPath(); g.ellipse(w * 0.5, h * 0.44, i * 14, i * 14 * 0.75, 0, 0, 7); g.stroke(); }
    g.strokeStyle = "#efe6d2"; g.lineWidth = 7; g.beginPath(); g.roundRect(w * 0.16, h * 0.24, w * 0.68, h * 0.4, 26); g.stroke();
    g.beginPath(); g.moveTo(w * 0.4, h * 0.24); g.lineTo(w * 0.26, h * 0.1); g.moveTo(w * 0.6, h * 0.24); g.lineTo(w * 0.74, h * 0.1); g.moveTo(w * 0.34, h * 0.64); g.lineTo(w * 0.26, h * 0.78); g.moveTo(w * 0.66, h * 0.64); g.lineTo(w * 0.74, h * 0.78); g.stroke();
  }
  const shine = g.createLinearGradient(0, 0, w, h); shine.addColorStop(0.3, "#ffffff00"); shine.addColorStop(0.42, "#ffffff24"); shine.addColorStop(0.5, "#ffffff00"); g.fillStyle = shine; g.fillRect(0, 0, w, h);
});
const room = (g: CanvasRenderingContext2D, box: Box) => framed(g, box, () => {
  const [, , w, h] = box, r = random(3);
  wash(g, w, h, "#120e10", "#3a2a24", "#4a372c", "#1c1513");
  g.fillStyle = "#5b4436"; g.fillRect(w * 0.12, h * 0.26, w * 0.76, h * 0.42);
  g.fillStyle = "#2a1d1a"; g.beginPath(); g.moveTo(0, h); g.lineTo(w * 0.12, h * 0.68); g.lineTo(w * 0.88, h * 0.68); g.lineTo(w, h); g.fill();
  for (let i = 0; i < 5; i++) { const x = w * (0.2 + i * 0.15), f = g.createRadialGradient(x, h * 0.2, 2, x, h * 0.32, 62); f.addColorStop(0, "#ffdf9f"); f.addColorStop(0.2, "#e9a75a90"); f.addColorStop(1, "#e9a75a00"); g.fillStyle = f; g.fillRect(x - 70, 0, 140, h * 0.7); }
  g.fillStyle = "#79b7c9"; g.fillRect(w * 0.4, h * 0.34, w * 0.2, h * 0.17); g.fillStyle = "#1b2b36"; g.fillRect(w * 0.41, h * 0.36, w * 0.18, h * 0.13);
  for (let i = 0; i < 9; i++) { const x = w * (0.08 + r() * 0.84), y = h * (0.46 + r() * 0.08), k = 0.75 + r() * 0.35; g.fillStyle = ["#17110f", "#211a1c", "#1a2028"][i % 3]; g.beginPath(); g.arc(x, y, 9 * k, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - 14 * k, y + 9 * k, 28 * k, 100 * k, 9); g.fill(); }
  g.fillStyle = "#a9c4d414"; g.beginPath(); g.moveTo(w * 0.1, 0); g.lineTo(w * 0.3, 0); g.lineTo(w * 0.12, h); g.lineTo(0, h); g.fill();
});
export const signs = () => {
  const c = document.createElement("canvas");
  c.width = 2048; c.height = 1024;
  const g = c.getContext("2d")!;
  g.save(); g.scale(0.5, 0.5);
  const sky = g.createRadialGradient(1024, 354, 60, 1024, 354, 1050);
  sky.addColorStop(0, "#0d2c5c"); sky.addColorStop(0.6, "#0a1c42"); sky.addColorStop(1, "#050d22");
  g.fillStyle = sky; g.fillRect(0, 0, 2048, 708);
  stars(g, 0, 0, 2048, 708, 320, 4);
  const outline = (hot: string, body: string, line: number) => () => {
    g.shadowColor = hot; g.shadowBlur = 16; g.strokeStyle = hot; g.stroke(); g.shadowBlur = 0;
    g.lineWidth = line - 11; g.strokeStyle = body; g.stroke();
  };
  word(g, "SPACE MOUNTAIN", 1024, 270, 168, 92, 46, 40, outline("#ff8a4c", "#3a1d1e", 40));
  g.restore();
  const dusk = g.createLinearGradient(0, 354, 0, 1024);
  dusk.addColorStop(0, "#1b2030"); dusk.addColorStop(1, "#10131f");
  g.fillStyle = dusk; g.fillRect(0, 354, 2048, 670);
  const r = random(12), tone = ["#2d5f8f", "#3c8fa6", "#7f5da0", "#c8503f", "#d9a441", "#a8b7c4"];
  for (const side of [0, 1]) for (let i = 0; i < 100; i++) {
    const x = side ? 2048 - Math.pow(r(), 1.5) * 330 : Math.pow(r(), 1.5) * 330, y = 400 + r() * 580, s = 10 + r() * 30;
    g.globalAlpha = 0.35 + r() * 0.5; g.fillStyle = tone[Math.floor(r() * tone.length)];
    g.beginPath(); g.roundRect(x - s / 2, y - s * 0.375, s, s * 0.75, s * 0.16); g.fill();
  }
  g.globalAlpha = 1;
  word(g, "MAGIC EYE", 1024, 482, 166, 108, 46, 36, () => { g.strokeStyle = "#f2efe6"; g.stroke(); });
  word(g, "THEATER", 1024, 734, 166, 108, 46, 36, () => { g.strokeStyle = "#e7ae4c"; g.stroke(); });
  poster(g, FACE.one, 0); poster(g, FACE.two, 1); room(g, FACE.room);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return t;
};
