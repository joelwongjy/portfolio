import * as T from "three";

const SIDE = 1024;
export const prints = async () => {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d")!, at: Record<string, number[]> = {};
  canvas.width = canvas.height = SIDE;
  await Promise.all(["40px \"League Gothic\"", "500 40px Jost"].map((f) => document.fonts.load(f).catch(() => [])));
  const area = (name: string, x: number, y: number, w: number, h: number, draw: () => void) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(); g.restore();
    at[name] = [(x + 1) / SIDE, 1 - (y + h - 1) / SIDE, (x + w - 1) / SIDE, 1 - (y + 1) / SIDE];
  };
  const say = (text: string, px: number, x: number, y: number, ink: string, face = "League Gothic", gap = 2, edge = "") => {
    g.font = `${px}px "${face}", "Arial Narrow", serif`; g.letterSpacing = `${gap}px`; g.textAlign = "center"; g.textBaseline = "middle";
    if (edge) { g.lineWidth = px * 0.12; g.strokeStyle = edge; g.lineJoin = "round"; g.strokeText(text, x, y); }
    g.fillStyle = ink; g.fillText(text, x, y);
  };
  const GILT = "#d8a63c", lined = (w: number, h: number, paper: string, ink = GILT) => { g.fillStyle = paper; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 4; g.strokeRect(9, 9, w - 18, h - 18); g.lineWidth = 1.5; g.strokeRect(17, 17, w - 34, h - 34); };
  area("tender", 4, 4, 700, 190, () => { lined(700, 190, "#16402c"); say("DISNEYLAND", 88, 350, 78, GILT, "League Gothic", 9, "#5b1a14"); say("RAILROAD", 40, 350, 145, GILT, "League Gothic", 14); });
  area("number", 712, 4, 190, 190, () => { g.fillStyle = "#6d1c16"; g.fillRect(0, 0, 190, 190); g.strokeStyle = GILT; g.lineWidth = 12; g.beginPath(); g.arc(95, 95, 80, 0, 7); g.stroke(); say("9", 150, 95, 100, GILT); });
  area("name", 4, 202, 500, 90, () => { g.fillStyle = "#6d1c16"; g.fillRect(0, 0, 500, 90); g.strokeStyle = GILT; g.lineWidth = 5; g.strokeRect(6, 6, 488, 78); say("C.K. HOLLIDAY", 66, 250, 47, GILT, "League Gothic", 10); });
  area("station", 4, 300, 1010, 110, () => { lined(1010, 110, "#1f3d33", "#efe3c4"); say("TOWN SQUARE", 78, 505, 58, "#f3e8cc", "League Gothic", 22); });
  area("board", 512, 202, 400, 90, () => { lined(400, 90, "#f0e7d0", "#5b2a22"); say("TRAINS EVERY FEW MINUTES", 34, 200, 47, "#3a2119", "League Gothic", 2); });
  const dial = (name: string, x: number, title: string, marks: string[], red = 0) => area(name, x, 420, 300, 300, () => {
    g.fillStyle = "#f1ead6"; g.fillRect(0, 0, 300, 300);
    const n = (marks.length - 1) * 5, a = (i: number) => ((-130 + (260 * i) / n) * Math.PI) / 180;
    if (red) { g.strokeStyle = "#a8241c"; g.lineWidth = 10; g.beginPath(); g.arc(150, 150, 118, a(n * red) - Math.PI / 2, a(n) - Math.PI / 2); g.stroke(); }
    for (let i = 0; i <= n; i++) {
      const big = i % 5 === 0, p = (r: number): [number, number] => [150 + Math.sin(a(i)) * r, 150 - Math.cos(a(i)) * r];
      g.strokeStyle = "#1c1a17"; g.lineWidth = big ? 6 : 2.5; g.beginPath(); g.moveTo(...p(134)); g.lineTo(...p(big ? 110 : 122)); g.stroke();
      if (big) say(marks[i / 5], 32, ...p(88), "#1c1a17", "Jost", 0);
    }
    say(title, 19, 150, 262, "#1c1a17", "Jost", 1);
  });
  dial("steam", 4, "STEAM LB", ["0", "40", "80", "120", "160", "200"], 0.8); dial("speed", 310, "MILES / HOUR", ["0", "10", "20", "30"]); dial("air", 616, "BRAKE", ["0", "30", "60", "90"]);
  area("stripe", 4, 730, 400, 60, () => { for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? "#f2ead6" : "#b22c22"; g.fillRect(i * 40, 0, 40, 60); } });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, at };
};
export type Print = Awaited<ReturnType<typeof prints>>;
