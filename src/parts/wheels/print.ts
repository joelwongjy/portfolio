import * as T from "three";

import { age, rub } from "../../core/age";

const SIDE = 1024, PLATES = new Set(["dest", "plate", "ad", "rule", "gauge", "quadrant"]);
export const prints = async () => {
  const canvas = document.createElement("canvas"), g = canvas.getContext("2d")!, at: Record<string, number[]> = {};
  canvas.width = canvas.height = SIDE;
  await Promise.all(['40px "Abril Fatface"', '40px "Old Standard"', '40px "League Gothic"'].map((f) => document.fonts.load(f).catch(() => [])));
  const area = (name: string, x: number, y: number, w: number, h: number, draw: () => void) => {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); draw(); g.restore();
    age(g, x, y, w, h, x + y + 1, { paint: true }); if (!PLATES.has(name)) rub(g, x, y, w, h, x + y, 0.4);
    at[name] = [(x + 1) / SIDE, 1 - (y + h - 1) / SIDE, (x + w - 1) / SIDE, 1 - (y + 1) / SIDE];
  };
  const say = (text: string, px: number, x: number, y: number, ink: string, face = "Abril Fatface", gap = 2, back?: string) => {
    g.font = `${px}px "${face}", Georgia, serif`;
    g.letterSpacing = `${gap}px`; g.textAlign = "center"; g.textBaseline = "middle";
    if (back) { g.fillStyle = back; for (const k of [1, 2, 3, 4]) g.fillText(text, x + gap / 2 + k, y + k); }
    g.fillStyle = ink;
    g.fillText(text, x + gap / 2, y);
  };
  const frame = (w: number, h: number, ink: string, inset = 6) => {
    g.strokeStyle = ink; g.lineWidth = 2.5; g.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
    g.lineWidth = 1; g.strokeRect(inset + 5, inset + 5, w - inset * 2 - 10, h - inset * 2 - 10);
  };
  area("side", 4, 4, 1016, 100, () => { frame(1016, 100, "#c69a45"); say("MAIN STREET OMNIBUS CO.", 58, 508, 53, "#e2b65c", "Abril Fatface", 9, "#5e1712"); });
  area("route", 4, 110, 1016, 64, () => { say("TOWN SQUARE   ·   CENTRE STREET   ·   PLAZA", 33, 508, 34, "#17382b", "Old Standard", 2.5); });
  area("dest", 4, 180, 420, 90, () => { g.fillStyle = "#17181a"; g.fillRect(0, 0, 420, 90); say("PLAZA", 62, 210, 48, "#efe6cd", "League Gothic", 12); });
  area("fleet", 430, 180, 150, 90, () => { say("No. 2", 50, 75, 47, "#e2b65c", "Abril Fatface", 1, "#5e1712"); });
  area("plate", 590, 180, 200, 90, () => { g.fillStyle = "#1b1c1e"; g.fillRect(0, 0, 200, 90); say("M S  7", 60, 100, 48, "#e9e0c8", "League Gothic", 5); });
  area("crest", 800, 180, 200, 200, () => {
    g.strokeStyle = "#d9ad55"; g.lineWidth = 4; g.beginPath(); g.arc(100, 100, 90, 0, 7); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(100, 100, 82, 0, 7); g.stroke();
    say("M", 104, 100, 104, "#e2b65c", "Abril Fatface", 0, "#3a0d0a");
  });
  area("ad", 4, 280, 780, 108, () => {
    g.fillStyle = "#e7dcbc"; g.fillRect(0, 0, 780, 108); frame(780, 108, "#7c2219");
    say("PEPPERMINT & LEMON DROPS", 44, 390, 42, "#7c2219", "Abril Fatface", 3); say("boiled fresh every morning on Main Street", 26, 390, 82, "#26302a", "Old Standard", 1.5);
  });
  area("rule", 4, 396, 380, 110, () => { g.fillStyle = "#e9e4d4"; g.fillRect(0, 0, 380, 110); frame(380, 110, "#1c2f4a", 4); say("HOLD THE BRASS RAIL", 38, 190, 42, "#1c2f4a", "League Gothic", 3); say("on the stair and on the upper deck", 21, 190, 78, "#1c2f4a", "Old Standard", 0.5); });
  area("gauge", 400, 396, 200, 200, () => {
    g.fillStyle = "#eee7d2"; g.fillRect(0, 0, 200, 200);
    for (let i = 0; i <= 20; i++) {
      const a = ((-130 + 13 * i) * Math.PI) / 180, big = i % 4 === 0, p = (r: number): [number, number] => [100 + Math.sin(a) * r, 100 - Math.cos(a) * r];
      g.strokeStyle = "#17130f"; g.lineWidth = big ? 4 : 1.6; g.beginPath(); g.moveTo(...p(90)); g.lineTo(...p(big ? 74 : 82)); g.stroke();
      if (big) say(String((i / 4) * 4), 24, ...p(57), "#17130f", "Old Standard", 0);
    }
    say("MILES", 17, 100, 138, "#17130f", "Old Standard", 2); say("AN HOUR", 13, 100, 156, "#17130f", "Old Standard", 1);
  });
  area("quadrant", 610, 396, 180, 110, () => { g.fillStyle = "#a9823d"; g.fillRect(0, 0, 180, 110); say("GO", 30, 90, 24, "#20160a", "League Gothic", 3); say("REST", 24, 90, 56, "#20160a", "League Gothic", 3); say("STOP & BACK", 24, 90, 88, "#20160a", "League Gothic", 2); });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  return { map, at };
};
