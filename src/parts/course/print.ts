import * as T from "three";

const SIDE = 1024;
export const prints = async () => {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d")!, at: Record<string, number[]> = {};
  canvas.width = canvas.height = SIDE;
  await Promise.all(["500 40px Jost", '40px "League Gothic"'].map((f) => document.fonts.load(f).catch(() => [])));
  const area = (name: string, x: number, y: number, w: number, h: number, draw: () => void) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(); g.restore();
    at[name] = [(x + 1) / SIDE, 1 - (y + h - 1) / SIDE, (x + w - 1) / SIDE, 1 - (y + 1) / SIDE];
  };
  const say = (text: string, px: number, x: number, y: number, ink: string, face = "League Gothic", gap = 1.5) => { g.font = `${face === "Jost" ? "500 " : ""}${px}px "${face}", "Arial Narrow", sans-serif`; g.letterSpacing = `${gap}px`; g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, x + gap / 2, y); };
  area("sign", 4, 4, 1010, 120, () => {
    g.fillStyle = "#1f5f66"; g.fillRect(0, 0, 1010, 120);
    g.fillStyle = "#e9b13a"; g.fillRect(0, 98, 1010, 7);
    say("THE LITTLE MOTORWAY", 86, 505, 52, "#f5eedb", "League Gothic", 9);
  });
  area("board", 4, 132, 300, 400, () => {
    g.fillStyle = "#f2ead6"; g.fillRect(0, 0, 300, 400);
    g.fillStyle = "#a8322a"; g.fillRect(0, 0, 300, 84);
    say("DRIVERS", 62, 150, 44, "#f5eedb", "League Gothic", 5);
    ["Press the pedal to go.", "Let go to slow down.", "Mind the car in front.", "The rail keeps you", "on the road.", "Stop the car before", "you get out."].forEach((t, i) => say(t, 25, 150, 122 + i * 38, "#2a2a28", "Jost", 0.2));
  });
  area("rules", 312, 132, 360, 108, () => {
    g.fillStyle = "#dcd6c4"; g.fillRect(0, 0, 360, 108); g.strokeStyle = "#2a2a28"; g.lineWidth = 3; g.strokeRect(5, 5, 350, 98);
    say("KEEP BOTH HANDS ON THE WHEEL", 31, 180, 38, "#7e1f18", "League Gothic", 1.5); say("STAY SEATED UNTIL THE PLATFORM", 27, 180, 74, "#2a2a28", "League Gothic", 1.5);
  });
  const dial = (name: string, x: number, title: string, marks: string[]) => area(name, x, 250, 200, 200, () => {
    g.fillStyle = "#12161a"; g.fillRect(0, 0, 200, 200);
    const n = (marks.length - 1) * 5;
    for (let i = 0; i <= n; i++) {
      const a = ((-120 + (240 * i) / n) * Math.PI) / 180, big = i % 5 === 0, p = (r: number): [number, number] => [100 + Math.sin(a) * r, 100 - Math.cos(a) * r];
      g.strokeStyle = "#efe8d2"; g.lineWidth = big ? 5 : 2; g.beginPath(); g.moveTo(...p(92)); g.lineTo(...p(big ? 76 : 83)); g.stroke();
      if (big) say(marks[i / 5], 26, ...p(60), "#efe8d2", "Jost", 0);
    }
    say(title, 20, 100, 150, "#efe8d2", "Jost", 1);
  });
  dial("speed", 312, "KM/H", ["0", "5", "10", "15", "20"]); dial("fuel", 518, "FUEL", ["E", "", "F"]); dial("heat", 724, "HEAT", ["C", "", "H"]);
  for (let i = 0; i < 10; i++) area(`plate${i}`, 4 + (i % 5) * 204, 540 + Math.floor(i / 5) * 92, 200, 86, () => { g.fillStyle = "#f0d774"; g.fillRect(0, 0, 200, 86); g.strokeStyle = "#1b1b1b"; g.lineWidth = 5; g.strokeRect(6, 6, 188, 74); say(`GM ${String(i * 7 + 3).padStart(2, "0")}`, 62, 100, 46, "#1b1b1b", "League Gothic", 4); });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, at };
};
