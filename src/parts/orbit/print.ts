import * as T from "three";

const SIDE = 1024;
export type Prints = { map: T.Texture; at: Record<string, number[]> };

export const prints = async (): Promise<Prints> => {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d")!, at: Prints["at"] = {};
  canvas.width = canvas.height = SIDE;
  await Promise.all(["500 40px Jost", '40px "League Gothic"'].map((f) => document.fonts.load(f).catch(() => [])));
  let [x, y, tall] = [4, 4, 0];
  const area = (name: string, w: number, h: number, draw: () => void) => {
    if (x + w > SIDE - 4) { x = 4; y += tall + 6; tall = 0; }
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.translate(x, y);
    draw();
    g.restore();
    at[name] = [(x + 1) / SIDE, 1 - (y + h - 1) / SIDE, (x + w - 1) / SIDE, 1 - (y + 1) / SIDE];
    x += w + 6; tall = Math.max(tall, h);
  };
  const say = (text: string, px: number, cx: number, cy: number, ink: string, face = "League Gothic", gap = 1.5) => {
    g.font = `${face === "Jost" ? "500 " : ""}${px}px "${face}", "Arial Narrow", sans-serif`;
    g.letterSpacing = `${gap}px`;
    g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, cx + gap / 2, cy);
  };
  const plate = (name: string, w: number, h: number, ground: string, ink: string, lines: [string, number][], edge = true) => area(name, w, h, () => {
    g.fillStyle = ground; g.fillRect(0, 0, w, h);
    if (edge) { g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(5, 5, w - 10, h - 10); }
    const sum = lines.reduce((a, [, px]) => a + px * 1.12, 0);
    let top = (h - sum) / 2;
    for (const [text, px] of lines) { say(text, px, w / 2, top + px * 0.6, ink); top += px * 1.12; }
  });
  const dial = (name: string, from: number, to: number, marks: string[], title: string, foot: string, fine = 5, band?: [number, number, string]) => area(name, 200, 200, () => {
    g.fillStyle = "#e9e3d0"; g.fillRect(0, 0, 200, 200);
    const spoke = (f: number, r: number): [number, number] => { const a = ((from + (to - from) * f) * Math.PI) / 180; return [100 + Math.sin(a) * r, 100 - Math.cos(a) * r]; };
    if (band) { g.strokeStyle = band[2]; g.lineWidth = 9; g.beginPath(); g.arc(100, 100, 84, ((from + (to - from) * band[0] - 90) * Math.PI) / 180, ((from + (to - from) * band[1] - 90) * Math.PI) / 180); g.stroke(); }
    const n = (marks.length - 1) * fine;
    for (let i = 0; i <= n; i++) {
      const big = i % fine === 0;
      g.strokeStyle = "#15120e"; g.lineWidth = big ? 4 : 1.8;
      g.beginPath(); g.moveTo(...spoke(i / n, 90)); g.lineTo(...spoke(i / n, big ? 74 : 81)); g.stroke();
      if (big) { const [px, py] = spoke(i / n, 58); say(marks[i / fine], 25, px, py, "#15120e", "Jost", 0); }
    }
    say(title, 21, 100, 132, "#15120e"); say(foot, 15, 100, 152, "#5b1d18", "Jost", 0.5);
  });
  const scale = (name: string, marks: string[], title: string, red = false) => area(name, 200, 230, () => {
    if (red) { g.strokeStyle = "#b8281c"; g.lineWidth = 9; g.beginPath(); g.arc(100, 100, 68, -0.42, Math.PI / 4); g.stroke(); }
    g.strokeStyle = "#1a1714"; g.lineWidth = 3;
    for (let i = 0; i <= 20; i++) {
      const a = ((-135 + 270 * (i / 20)) * Math.PI) / 180, long = i % 5 === 0;
      g.beginPath(); g.moveTo(100 + Math.sin(a) * 62, 100 - Math.cos(a) * 62); g.lineTo(100 + Math.sin(a) * (long ? 78 : 70), 100 - Math.cos(a) * (long ? 78 : 70)); g.stroke();
    }
    marks.forEach((m, i) => { const a = ((-135 + (270 * i) / (marks.length - 1)) * Math.PI) / 180; say(m, 22, 100 + Math.sin(a) * 89, 100 - Math.cos(a) * 89, "#1a1714", "Jost", 0); });
    say(title, 34, 100, 208, "#1a1714");
  });
  dial("height", -130, 130, ["0", "1", "2", "3", "4", "5", "6", "7"], "HEIGHT", "METRES");
  dial("turns", -120, 120, ["0", "3", "6", "9", "12", "15", "18"], "TURNS", "A MINUTE", 3, [0.5, 1, "#b8281c"]);
  dial("clock", 0, 360, ["", "15", "30", "45", "60", "75", "90", "105", "0"], "SECONDS", "THIS RIDE", 3);
  scale("speed", ["0", "1", "2", "3", "4"], "SPEED", true);
  scale("limit", ["LOW", "", "", "", "HIGH"], "HEIGHT LIMIT");
  plate("lever", 300, 84, "#7d1f19", "#f1e6c8", [["PULL TO CLIMB", 34], ["PUSH TO SINK", 34]]);
  plate("title", 420, 62, "#23211d", "#e8dfc6", [["ORBIT RIDE    OPERATOR", 42]]);
  plate("start", 380, 74, "#c9c5b8", "#17492a", [["START", 34], ["PRESS BOTH TOGETHER", 26]]);
  plate("stop", 200, 74, "#e2b21c", "#1b1712", [["STOP", 38], ["TWIST TO RESET", 22]], false);
  plate("gate", 170, 74, "#c9c5b8", "#1a1714", [["GATE", 38], ["OPEN  SHUT", 22]]);
  plate("key", 190, 74, "#c9c5b8", "#1a1714", [["OFF      ON", 38], ["OFF ENDS THE RIDE", 20]]);
  ["POWER", "GATE SHUT", "ARMS DOWN", "READY", "RUNNING", "STOPPED"].forEach((t, i) => plate(`lamp${i}`, 140, 34, "#23211d", "#e8dfc6", [[t, 26]], false));
  plate("card", 200, 236, "#efe9d8", "#26221c", [["BEFORE YOU START", 28], ["GATE SHUT", 24], ["ARMS DOWN", 24], ["EVERYONE SEATED", 24], ["RING CLEAR", 24], ["LOAD 25   RIDE 75", 24]], false);
  plate("serial", 170, 64, "#8d8a80", "#1b1815", [["DESK 1  12 ROCKETS", 20], ["220 V  HAND CONTROL", 20]]);
  plate("fast", 190, 56, "#a8281c", "#f4ead2", [["TOO FAST", 40]], false);
  plate("wait", 420, 60, "#d8a81e", "#1b1712", [["WAIT BEHIND THE LINE", 44]], false);
  plate("up", 100, 40, "#23211d", "#e8dfc6", [["FLYING", 28]], false);
  plate("down", 100, 40, "#23211d", "#e8dfc6", [["DOWN", 28]], false);
  for (let i = 1; i < 13; i++) area(`n${i}`, 76, 92, () => say(String(i), 92, 38, 50, "#e8e2d0", "League Gothic", 0));
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, at };
};
