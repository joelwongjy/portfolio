import * as T from "three";

import { word } from "../dome/signs";

export const BOX = {
  name: [0, 0, 1024, 150], bay: [0, 150, 256, 256], exit: [256, 150, 160, 64], chart: [416, 150, 304, 200], next: [720, 150, 304, 200], safety: [256, 214, 160, 190], digits: [0, 410, 1000, 200], rows: [0, 620, 600, 100], board: [0, 724, 512, 296], stripe: [512, 720, 512, 60], desk: [512, 784, 512, 232], arrow: [610, 620, 200, 96],
} as const;
export const digit = (n: number) => [(5 - n) * 200, 410, 200, 200] as const;
export const row = (n: number) => [n * 100, 620, 100, 100] as const;
const SANS = "'Avenir Next', 'Futura', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";

export const print = () => {
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  const type = (t: string, x: number, y: number, size: number, tone: string, weight = 600, squeeze = 1.15, align: CanvasTextAlign = "center") => { g.save(); g.translate(x, y); g.scale(squeeze, 1); g.font = `${weight} ${size}px ${SANS}`; g.textAlign = align; g.fillStyle = tone; g.fillText(t, 0, 0); g.restore(); };
  word(g, "SPACE MOUNTAIN", 512, 33, 84, 52, 19, 19, () => { g.strokeStyle = "#ff2f0a"; g.stroke(); g.lineWidth = 12; g.strokeStyle = "#ff5a24"; g.stroke(); });
  {
    const ink = "#1c1d22"; g.save(); g.translate(0, 150);
    g.fillStyle = ink;     g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 9 : 27; g.lineTo(62 + Math.cos(a) * r * 1.3, 86 + Math.sin(a) * r * 1.3); } g.fill();
    type("BAY", 74, 42, 32, ink, 600, 1.35); type("14", 172, 116, 76, ink, 700, 1.2); g.fillRect(24, 128, 212, 5); type("LAUNCHPORT", 130, 160, 22, ink, 600, 1.3); type("ACCESS", 130, 194, 30, ink, 700, 1.3); g.restore();
  }
  g.fillStyle = "#07301a"; g.fillRect(256, 150, 160, 64); type("EXIT", 336, 199, 48, "#4dff9a", 700, 1.15);
  {
    const [x, y, w, h] = BOX.chart; g.fillStyle = "#04101f"; g.fillRect(x, y, w, h); g.strokeStyle = "#1d6f9d"; g.lineWidth = 1.5;
    for (let i = 1; i < 6; i++) { g.beginPath(); g.ellipse(x + 118, y + 104, i * 20, i * 16, 0.3, 0, 7); g.stroke(); }
    for (let i = 0; i < 90; i++) { const a = Math.sin(i * 91.7) * 999, b = Math.sin(i * 37.3) * 777; g.fillStyle = i % 7 ? "#8fd3ff" : "#ffc27a"; g.fillRect(x + 6 + (a - Math.floor(a)) * (w - 12), y + 6 + (b - Math.floor(b)) * (h - 12), 1.8, 1.8); }
    g.strokeStyle = "#ff9a4a"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 22, y + 176); g.bezierCurveTo(x + 90, y + 20, x + 190, y + 190, x + 280, y + 36); g.stroke();
    type("OUTBOUND", x + 238, y + 176, 17, "#8fd3ff", 600, 1.2);
  }
  {
    const [x, y, w, h] = BOX.next; g.fillStyle = "#050d1c"; g.fillRect(x, y, w, h); g.fillStyle = "#12386a"; g.fillRect(x, y, w, 36); type("DEPARTURES", x + 14, y + 27, 22, "#d7ecff", 700, 1.15, "left");
    ["14  BOARDING", "15  INBOUND", "16  ON COURSE", "17  ON COURSE"].forEach((t, i) => type(t, x + 14, y + 72 + i * 34, 21, i ? "#6fb4e6" : "#ffb45c", 600, 1.1, "left"));
  }
  {
    const [x, y, w, h] = BOX.safety; g.fillStyle = "#e9ebee"; g.beginPath(); g.roundRect(x + 2, y + 2, w - 4, h - 4, 10); g.fill(); g.fillStyle = "#c23a1e"; g.fillRect(x + 2, y + 16, w - 4, 34); type("BEFORE YOU BOARD", x + w / 2, y + 40, 14, "#fff", 700, 1.05);
    ["High speed in the dark", "Sharp turns and drops", "Keep hands and arms in", "Bags under the lap bar", "102 cm (40 in) or taller"].forEach((t, i) => type(t, x + 12, y + 74 + i * 23, 12, "#23252b", 600, 1, "left"));
  }
  for (let n = 5; n > 0; n--) { const [x, y] = digit(n); type(String(n), x + 100, y + 172, 210, "#bfe3ff", 300, 1); }
  for (let n = 0; n < 6; n++) { const [x, y] = row(n); g.strokeStyle = "#f2f5fa"; g.lineWidth = 6; g.beginPath(); g.arc(x + 50, y + 50, 42, 0, 7); g.stroke(); type(String(n + 1), x + 50, y + 73, 64, "#f2f5fa", 600, 1); }
  { const [x, y] = BOX.arrow; g.fillStyle = "#f2f5fa"; g.beginPath(); g.moveTo(x + 14, y + 36); g.lineTo(x + 110, y + 36); g.lineTo(x + 110, y + 10); g.lineTo(x + 186, y + 48); g.lineTo(x + 110, y + 86); g.lineTo(x + 110, y + 60); g.lineTo(x + 14, y + 60); g.fill(); }
  {
    const [x, y, w, h] = BOX.board; g.fillStyle = "#0a1428"; g.fillRect(x, y, w, h); g.strokeStyle = "#ff7a35"; g.lineWidth = 4; g.strokeRect(x + 10, y + 10, w - 20, h - 20); type("YOU, AT RE-ENTRY", x + w / 2, y + h - 26, 26, "#d7ecff", 600, 1.2);
    for (let i = 0; i < 60; i++) { const a = Math.sin(i * 51.7) * 999, b = Math.sin(i * 87.3) * 777; g.fillStyle = "#8fb8e6"; g.fillRect(x + 16 + (a - Math.floor(a)) * (w - 32), y + 16 + (b - Math.floor(b)) * (h - 70), 2, 2); }
  }
  { const [x, y, w, h] = BOX.stripe; g.fillStyle = "#1b1c20"; g.fillRect(x, y, w, h); g.fillStyle = "#e9a21e"; for (let i = -1; i < 9; i++) { g.beginPath(); g.moveTo(x + i * 64 + 32, y); g.lineTo(x + i * 64 + 64, y); g.lineTo(x + i * 64 + 32, y + h); g.lineTo(x + i * 64, y + h); g.fill(); } }
  {
    const [x, y, w, h] = BOX.desk; g.fillStyle = "#24272e"; g.fillRect(x, y, w, h); g.strokeStyle = "#59606c"; g.lineWidth = 2; g.strokeRect(x + 8, y + 8, w - 16, h - 16); type("LAUNCH CONTROL", x + w / 2, y + 36, 22, "#cfd6e0", 600, 1.25);
    ([["DISPATCH", 0.146], ["HOLD", 0.402], ["WORK LIGHTS", 0.648]] as const).forEach(([t, u]) => type(t, x + w * u, y + h - 22, 16, "#cfd6e0", 600, 1.05));
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  return t;
};
