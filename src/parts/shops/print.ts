import * as T from "three";

import { age, rub } from "../../core/age";
import { random } from "../../core/tools";
import type { Fonts } from "./kit";

type G = CanvasRenderingContext2D;
export type Rect = [number, number, number, number];
export type Sheet = { canvas: HTMLCanvasElement; tags: Record<string, Rect> };
const BASE = "shops/img/";
export const TINS = ["TEA", "COCOA", "SOAP", "BISCUITS", "PEPPER", "OATS", "STARCH", "SYRUP"];
export const GAMES = ["REACT", "TYPESCRIPT", "NEXT.JS", "NODE.JS", "PYTHON", "SWIFT", "FIGMA", "DOCKER", "POSTGRES", "JAVA", "VUE", "GIT"];
const POSTERS = [
  { id: "peerprep", title: "PeerPrep", line: "Mock interviews in a shared code editor", ink: "#1d2b4a", glow: "#d9a441", paper: "#ecdcb4", crop: [0.0, 0.0, 1, 1] },
  { id: "wadio", title: "Wadio", line: "The countdown to the end of National Service", ink: "#7a2119", glow: "#e2b25a", paper: "#efe2c2", crop: [0.04, 0.03, 0.58, 0.94] },
  { id: "openjio", title: "OpenJio", line: "Open invites for supper orders", ink: "#1f4d42", glow: "#dd8a3a", paper: "#f0e0bb", crop: [0.0, 0.05, 1, 0.9] },
  { id: "youtube", title: "Laziest Students", line: "Vlogs about NUS and after", ink: "#4a1f3c", glow: "#d8594a", paper: "#ead9b6", crop: [0.5, 0.04, 0.44, 0.92] },
];

export const pen = (fonts: Fonts) => {
  const width = (s: string, f: string, gap: number) => [...s].reduce((a, c) => a + (c === " " ? fonts[f].space : fonts[f].g[c]?.w ?? 0) + gap * 1000, -gap * 1000);
  const path = (s: string, f: string, size: number, x: number, y: number, max = 1e9, gap = 0.03) => {
    const p = new Path2D(), k = Math.min(size / fonts[f].cap, max / width(s, f, gap));
    let at = x - (width(s, f, gap) * k) / 2;
    for (const c of s) {
      const g = fonts[f].g[c];
      if (g && c !== " ") for (const l of g.c) { for (let i = 0; i < l.length; i += 2) { const X = at + l[i] * k, Y = y - l[i + 1] * k; if (i) p.lineTo(X, Y); else p.moveTo(X, Y); } p.closePath(); }
      at += ((c === " " ? fonts[f].space : g?.w ?? 0) + gap * 1000) * k;
    }
    return { p, h: fonts[f].cap * k };
  };
  const say = (g: G, s: string, f: string, size: number, x: number, y: number, fill: string, max?: number, gap?: number) => { g.fillStyle = fill; const t = path(s, f, size, x, y, max, gap); g.fill(t.p); return t.h; };
  return { path, say };
};

const image = (url: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });

export const printSheet = async (fonts: Fonts): Promise<Sheet> => {
  const canvas = document.createElement("canvas"); canvas.width = 2048; canvas.height = 2048;
  const g = canvas.getContext("2d")!, tags: Record<string, Rect> = {}, { say } = pen(fonts), rnd = random(5);
  const slot = (name: string, x: number, y: number, w: number, h: number) => { tags[name] = [(x + 2) / 2048, 1 - (y + h - 2) / 2048, (x + w - 2) / 2048, 1 - (y + 2) / 2048]; return [x, y, w, h] as Rect; };
  g.fillStyle = "#cdbb94"; g.fillRect(0, 0, 2048, 2048);
  const shots = await Promise.all(POSTERS.map((p) => image(`${BASE}${p.id}.webp`)));
  POSTERS.forEach((p, i) => {
    const [x, y, w, h] = slot(`poster${i}`, i * 440, 0, 440, 660), c = x + w / 2, img = shots[i];
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = p.paper; g.fillRect(x, y, w, h);
    g.fillStyle = p.ink; g.fillRect(x + 16, y + 16, w - 32, h - 32);
    g.save(); g.beginPath(); g.rect(x + 24, y + 24, w - 48, 470); g.clip();
    const sky = g.createLinearGradient(0, y, 0, y + 500); sky.addColorStop(0, p.ink); sky.addColorStop(1, p.glow); g.fillStyle = sky; g.fillRect(x, y, w, h);
    g.translate(c, y + 420);
    for (let k = 0; k < 28; k++) { g.rotate((Math.PI * 2) / 28); g.fillStyle = "rgba(255,236,190,.17)"; g.beginPath(); g.moveTo(0, 0); g.lineTo(-34, -700); g.lineTo(34, -700); g.fill(); }
    g.restore();
    const iw = 340, ih = i === 1 || i === 3 ? 300 : 214, ix = c - iw / 2, iy = y + 176;
    g.fillStyle = "rgba(20,10,5,.45)"; g.fillRect(ix + 8, iy + 10, iw, ih);
    g.fillStyle = p.paper; g.fillRect(ix - 9, iy - 9, iw + 18, ih + 18);
    if (img) { const [a, b, u, v] = p.crop; g.filter = "sepia(.42) saturate(.85) contrast(.92)"; g.drawImage(img, a * img.width, b * img.height, u * img.width, v * img.height, ix, iy, iw, ih); g.filter = "none"; g.globalCompositeOperation = "multiply"; g.fillStyle = p.paper; g.fillRect(ix, iy, iw, ih); g.globalCompositeOperation = "source-over"; }
    g.strokeStyle = p.glow; g.lineWidth = 3; g.strokeRect(ix - 4, iy - 4, iw + 8, ih + 8);
    say(g, "JOEL WONG PRESENTS", "goudy", 15, c, y + 62, p.paper, 330, 0.16);
    say(g, p.title.toUpperCase(), "fat", 62, c + 4, y + 146, "rgba(0,0,0,.45)", 372, 0.01); say(g, p.title.toUpperCase(), "fat", 62, c, y + 142, p.paper, 372, 0.01);
    g.fillStyle = p.paper; g.fillRect(x + 24, y + 500, w - 48, 136);
    const words = p.line.split(" "), half = Math.ceil(words.length / 2);
    say(g, words.slice(0, half).join(" "), "face", 26, c, y + 552, p.ink, 350); say(g, words.slice(half).join(" "), "face", 26, c, y + 598, p.ink, 350);
    g.restore(); age(g, x, y, w, h, 20 + i, { fold: true });
  });
  {
    const [x, y, w, h] = slot("board", 1768, 0, 280, 660);
    g.fillStyle = "#2b1510"; g.fillRect(x, y, w, h); g.strokeStyle = "#d6a950"; g.lineWidth = 6; g.strokeRect(x + 14, y + 14, w - 28, h - 28);
    say(g, "NOW", "lime", 54, x + w / 2, y + 120, "#f0dca4", 210); say(g, "SHOWING", "lime", 54, x + w / 2, y + 186, "#f0dca4", 220);
    ["PeerPrep", "Wadio", "OpenJio", "Vlogs"].forEach((s, i) => { say(g, s, "face", 32, x + w / 2, y + 290 + i * 84, "#e7cf98", 210); g.fillStyle = "#a9793a"; g.fillRect(x + 60, y + 312 + i * 84, w - 120, 2); }); age(g, x, y, w, h, 40, { paint: true });
  }
  {
    const [x, y, w, h] = slot("chalk", 0, 670, 640, 400);
    g.fillStyle = "#27332c"; g.fillRect(x, y, w, h);
    for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(220,226,214,${rnd() * 0.05})`; g.lineWidth = 8 + rnd() * 26; g.beginPath(); const a = x + rnd() * w, b = y + rnd() * h; g.moveTo(a, b); g.quadraticCurveTo(a + 80, b - 40 + rnd() * 80, a + 60 + rnd() * 180, b + rnd() * 40); g.stroke(); }
    const ink = "rgba(238,238,226,.86)"; say(g, "CS2030S", "goudy", 58, x + 170, y + 90, ink, 260); say(g, "Objects & Java", "script", 30, x + 176, y + 142, ink);
    g.strokeStyle = ink; g.lineWidth = 3.4;
    for (const [a, b, s] of [[420, 40, "Shape"], [340, 190, "Circle"], [500, 190, "Square"]] as [number, number, string][]) { g.strokeRect(x + a, y + b, 118, 58); say(g, s, "goudy", 22, x + a + 59, y + b + 38, ink); }
    for (const a of [399, 559]) { g.beginPath(); g.moveTo(x + a, y + 190); g.lineTo(x + 479, y + 116); g.stroke(); } g.beginPath(); g.moveTo(x + 479, y + 100); g.lineTo(x + 467, y + 120); g.lineTo(x + 491, y + 120); g.closePath(); g.stroke();
    ["if (awake) learn();", "return home;"].forEach((s, i) => say(g, s, "goudy", 24, x + 180, y + 236 + i * 44, ink)); say(g, "Homework: be kind", "script", 28, x + 440, y + 340, "rgba(240,206,140,.85)");
    g.beginPath(); g.arc(x + 90, y + 340, 26, 0, 7); g.stroke();
  }
  TINS.forEach((s, i) => {
    const [x, y, w, h] = slot(`tin${i}`, 650 + (i % 4) * 172, 670 + Math.floor(i / 4) * 200, 170, 198), c = ["#8d2f26", "#28483a", "#c98f35", "#2f4a6e", "#6d3a55", "#a3562b", "#e4d6b2", "#3c5f63"][i], light = i === 6 ? "#6b2a22" : "#f0dfb4";
    g.fillStyle = c; g.fillRect(x, y, w, h); g.strokeStyle = light; g.lineWidth = 4; g.strokeRect(x + 9, y + 9, w - 18, h - 18); g.lineWidth = 1.5; g.strokeRect(x + 16, y + 16, w - 32, h - 32);
    g.save(); g.translate(x + w / 2, y + 72); for (let k = 0; k < 16; k++) { g.rotate(Math.PI / 8); g.fillStyle = light; g.globalAlpha = 0.85; g.beginPath(); g.moveTo(0, -8); g.lineTo(4, -34); g.lineTo(0, -40); g.lineTo(-4, -34); g.fill(); } g.restore();
    g.fillStyle = light; g.beginPath(); g.arc(x + w / 2, y + 72, 16, 0, 7); g.fill(); say(g, s, i % 2 ? "bevan" : "fat", 26, x + w / 2, y + 150, light, 126); say(g, "FINEST QUALITY", "goudy", 9, x + w / 2, y + 170, light, 110, 0.1); age(g, x, y, w, h, 60 + i, { paint: true });
  });
  GAMES.forEach((s, i) => {
    const [x, y, w, h] = slot(`game${i}`, 1344 + (i % 2) * 352, 670 + Math.floor(i / 2) * 100, 350, 98), c = ["#8c2a24", "#1f4a40", "#caa04a", "#2b3f66", "#6b2f4d", "#b2622e"][(i * 5 + (i >> 1)) % 6];
    g.fillStyle = c; g.fillRect(x, y, w, h); g.strokeStyle = "#f1dfae"; g.lineWidth = 5; g.strokeRect(x + 8, y + 8, w - 16, h - 16); say(g, s, i % 3 ? "circus" : "fat", 40, x + w / 2 + 3, y + 72, "rgba(0,0,0,.5)", 270); say(g, s, i % 3 ? "circus" : "fat", 40, x + w / 2, y + 69, "#f5e8c4", 270); age(g, x, y, w, h, 80 + i, { paint: true });
  });
  {
    const [x, y, w, h] = slot("globe", 0, 1080, 640, 320); g.fillStyle = "#7f9c9a"; g.fillRect(x, y, w, h);
    const land: number[][] = [[-165, 65, -125, 70, -95, 72, -65, 60, -56, 50, -72, 42, -81, 27, -97, 26, -105, 20, -84, 10, -95, 16, -112, 28, -124, 42, -135, 58], [-80, 8, -60, 10, -35, -6, -40, -22, -58, -38, -68, -54, -74, -48, -70, -20], [-17, 14, -6, 35, 11, 37, 32, 31, 43, 12, 51, 11, 40, -4, 40, -16, 32, -28, 19, -35, 12, -18, 9, 4, -8, 5], [-10, 37, -9, 43, 0, 49, 8, 54, 12, 65, 25, 71, 60, 69, 100, 77, 140, 72, 178, 67, 160, 60, 142, 54, 135, 43, 122, 38, 121, 28, 108, 19, 105, 9, 99, 8, 97, 17, 88, 22, 78, 8, 72, 20, 60, 25, 55, 17, 44, 13, 35, 30, 28, 37, 18, 40, 5, 43], [114, -22, 122, -15, 135, -12, 142, -11, 153, -26, 148, -38, 138, -34, 116, -34], [-50, 60, -22, 70, -20, 80, -55, 80], [109, 1, 117, 5, 118, -3, 111, -3], [131, -1, 147, -6, 140, -8], [130, 32, 141, 36, 142, 44, 138, 37]];
    const tone = ["#c9a765", "#b98154", "#c7b97e", "#b39a6b", "#c98f6b", "#d8d2bd", "#a9b07a", "#a9b07a", "#bf7f6b"];
    land.forEach((l, i) => { g.beginPath(); for (let k = 0; k < l.length; k += 2) g.lineTo(x + ((l[k] + 180) / 360) * w, y + ((90 - l[k + 1]) / 180) * h); g.closePath(); g.fillStyle = tone[i]; g.fill(); g.strokeStyle = "#6b5136"; g.lineWidth = 1.4; g.stroke(); });
    g.strokeStyle = "rgba(70,60,40,.35)"; g.lineWidth = 1; for (let i = 1; i < 12; i++) { g.beginPath(); g.moveTo(x + (i * w) / 12, y); g.lineTo(x + (i * w) / 12, y + h); g.stroke(); } for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(x, y + (i * h) / 6); g.lineTo(x + w, y + (i * h) / 6); g.stroke(); }
  }
  {
    const [x, y, w, h] = slot("clock", 650, 1080, 320, 320), cx = x + 160, cy = y + 160; g.fillStyle = "#e9dcba"; g.fillRect(x, y, w, h);
    g.strokeStyle = "#2a1c12"; g.lineWidth = 3; for (const r of [150, 142, 96]) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
    ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((s, i) => { g.save(); g.translate(cx, cy); g.rotate((i * Math.PI) / 6); say(g, s, "goudy", 28, 0, -104, "#241810", 60, 0); g.restore(); });
    for (let i = 0; i < 60; i++) { g.save(); g.translate(cx, cy); g.rotate((i * Math.PI) / 30); g.fillStyle = "#241810"; g.fillRect(-1, -149, i % 5 ? 2 : 4, 7); g.restore(); }
    for (const [a, l, t] of [[5.05, 74, 9], [2.5, 108, 6]]) { g.save(); g.translate(cx, cy); g.rotate(a); g.fillStyle = "#1a120c"; g.beginPath(); g.moveTo(-t, 14); g.lineTo(0, -l); g.lineTo(t, 14); g.fill(); g.restore(); } age(g, x, y, w, h, 101, { k: 0.6 });
  }
  for (let i = 0; i < 6; i++) {
    const [x, y, w, h] = slot(`mail${i}`, 980 + (i % 2) * 182, 1080 + Math.floor(i / 2) * 108, 180, 106); g.fillStyle = ["#efe5cd", "#e2d2ab", "#f3ecda", "#d9c39a", "#e9ddc2", "#e4d7bd"][i]; g.fillRect(x, y, w, h);
    g.fillStyle = ["#9a3b30", "#2f5a4c", "#3a4c78", "#8c5a2a", "#6d3a55", "#9a3b30"][i]; g.fillRect(x + w - 34, y + 10, 24, 30); g.fillStyle = "rgba(255,250,235,.6)"; g.fillRect(x + w - 30, y + 14, 16, 18);
    g.strokeStyle = "rgba(40,35,40,.75)"; g.lineWidth = 2; for (const r of [15, 11]) { g.beginPath(); g.arc(x + w - 56, y + 27, r, 0, 7); g.stroke(); } for (let k = 0; k < 4; k++) { g.beginPath(); for (let q = 0; q < 9; q++) g.lineTo(x + w - 44 + q * 4, y + 18 + k * 6 + Math.sin(q) * 1.6); g.stroke(); }
    say(g, ["Mr J. Wong", "Miss Tan", "Town Square", "J. Wong Esq", "Main Street", "Singapore"][i], "script", 17, x + 76, y + 66, "#2b2433"); g.fillStyle = "rgba(43,36,51,.7)"; g.fillRect(x + 34, y + 78, 84, 1.6); g.fillRect(x + 44, y + 90, 66, 1.6); age(g, x, y, w, h, 120 + i);
  }
  for (let i = 0; i < 4; i++) {
    const [x, y, w, h] = slot(`label${i}`, i * 170, 1410, 168, 118); g.fillStyle = ["#f1e6cb", "#eedcae", "#e9e0cc", "#f2e8d2"][i]; g.fillRect(x, y, w, h); g.strokeStyle = ["#a5392c", "#2b4a78", "#2c5a45", "#a5392c"][i]; g.lineWidth = 4; g.strokeRect(x + 7, y + 7, w - 14, h - 14);
    say(g, ["FRAGILE", "EXPRESS", "THIS WAY UP", "PARCEL POST"][i], "bevan", 24, x + w / 2, y + 48, g.strokeStyle as string, 132); g.fillStyle = "rgba(40,30,25,.6)"; for (const k of [66, 78, 90]) g.fillRect(x + 28, y + k, w - 60 - k / 3, 2); age(g, x, y, w, h, 140 + i);
  }
  {
    const [x, y, w, h] = slot("pattern", 0, 1540, 500, 500); g.fillStyle = "#cfae78"; g.fillRect(x, y, w, h); g.strokeStyle = "rgba(60,38,20,.8)"; g.lineWidth = 2.6;
    g.beginPath(); g.moveTo(x + 60, y + 460); g.lineTo(x + 70, y + 190); g.quadraticCurveTo(x + 130, y + 170, x + 120, y + 60); g.lineTo(x + 210, y + 40); g.quadraticCurveTo(x + 240, y + 100, x + 280, y + 40); g.lineTo(x + 280, y + 460); g.closePath(); g.stroke(); g.setLineDash([10, 7]); g.beginPath(); g.moveTo(x + 76, y + 446); g.lineTo(x + 86, y + 204); g.quadraticCurveTo(x + 146, y + 180, x + 136, y + 76); g.lineTo(x + 204, y + 58); g.stroke();
    g.setLineDash([]); g.beginPath(); g.moveTo(x + 330, y + 440); g.quadraticCurveTo(x + 300, y + 200, x + 400, y + 90); g.quadraticCurveTo(x + 480, y + 210, x + 460, y + 440); g.closePath(); g.stroke(); say(g, "FRONT", "goudy", 20, x + 190, y + 300, "rgba(60,38,20,.8)"); say(g, "SLEEVE", "goudy", 18, x + 392, y + 330, "rgba(60,38,20,.8)"); for (let i = 0; i < 25; i++) { g.fillStyle = "rgba(60,38,20,.6)"; g.fillRect(x + i * 20, y, 1.6, i % 5 ? 8 : 16); } age(g, x, y, w, h, 160, { fold: true });
  }
  const plate = (name: string, s: string, f: string, x: number, y: number, w: number, h: number, bg: string, fg: string, sub?: string) => { slot(name, x, y, w, h); g.fillStyle = bg; g.fillRect(x, y, w, h); g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(x + 8, y + 8, w - 16, h - 16); say(g, s, f, h * (sub ? 0.3 : 0.42), x + w / 2, y + h * (sub ? 0.52 : 0.71), fg, w * 0.8, 0.06); if (sub) say(g, sub, "goudy", h * 0.13, x + w / 2, y + h * 0.78, fg, w * 0.8, 0.1); age(g, x, y, w, h, 170 + x, { k: 0.7, paint: true }); };
  plate("name", "J. WONG", "goudy", 510, 1540, 360, 190, "#b98f45", "#2a1a0c", "FRONTEND ENGINEER");
  plate("letters", "LETTERS", "bevan", 880, 1540, 260, 80, "#c29a4e", "#24170b"); plate("parcels", "PARCELS", "bevan", 880, 1626, 260, 80, "#c29a4e", "#24170b"); plate("resume", "RESUME", "bevan", 1150, 1540, 260, 80, "#c29a4e", "#24170b"); plate("tickets", "TICKETS", "lime", 1150, 1626, 260, 80, "#6e1a24", "#f1dba2");
  plate("open", "OPEN", "bevan", 1420, 1540, 220, 120, "#f1e4c4", "#7c2420"); plate("keys", "KEYS CUT", "bevan", 1650, 1540, 390, 120, "#1f3a2e", "#e6c06a"); plate("bell", "NIGHT BELL", "goudy", 510, 1740, 200, 70, "#c29a4e", "#24170b"); plate("price", "5c", "fat", 720, 1740, 110, 80, "#f3e7c9", "#8c2a24"); plate("new", "NEW", "fat", 840, 1740, 110, 80, "#f3e7c9", "#28483a");
  slot("book", 700, 1830, 420, 210); { const [x, y, w, h] = [700, 1830, 420, 210]; g.fillStyle = "#efe4ca"; g.fillRect(x, y, w, h); g.fillStyle = "rgba(60,48,38,.75)"; for (let p = 0; p < 2; p++) for (let k = 0; k < 13; k++) g.fillRect(x + 22 + p * 206, y + 22 + k * 13, 160 - (k % 5 === 4 ? 60 : rnd() * 14), 3); const f = g.createLinearGradient(x + w / 2 - 26, 0, x + w / 2 + 26, 0); f.addColorStop(0, "rgba(60,40,20,0)"); f.addColorStop(0.5, "rgba(60,40,20,.55)"); f.addColorStop(1, "rgba(60,40,20,0)"); g.fillStyle = f; g.fillRect(x + w / 2 - 26, y, 52, h); }
  slot("wadio", 1130, 1720, 300, 320); { const [x, y, w, h] = [1130, 1720, 300, 320]; g.fillStyle = "#f1e6cc"; g.fillRect(x, y, w, h); g.fillStyle = "#8e2a26"; g.fillRect(x, y, w, 74); say(g, "DAYS TO GO", "goudy", 26, x + w / 2, y + 48, "#f1e6cc", 250, 0.08); say(g, "255", "fat", 120, x + w / 2, y + 226, "#2a1c14", 250); say(g, "WADIO", "goudy", 18, x + w / 2, y + 290, "#8e2a26", 200, 0.2); age(g, x, y, w, h, 190, { k: 0.6 }); }
  return { canvas, tags };
};

export const giltSheet = (fonts: Fonts): Sheet => {
  const canvas = document.createElement("canvas"); canvas.width = 2048; canvas.height = 1024;
  const g = canvas.getContext("2d")!, tags: Record<string, Rect> = {}, { path } = pen(fonts);
  const leaf = (p: Path2D, y: number, h: number, shade: string, drop: number) => {
    for (let i = drop; i > 0; i--) { g.save(); g.translate(i, i); g.fillStyle = shade; g.fill(p); g.restore(); }
    g.lineJoin = "round"; g.strokeStyle = "#140c06"; g.lineWidth = Math.max(2, h * 0.07); g.stroke(p);
    const f = g.createLinearGradient(0, y - h, 0, y); f.addColorStop(0, "#f3d58c"); f.addColorStop(0.48, "#d9a94c"); f.addColorStop(0.52, "#b98430"); f.addColorStop(1, "#ecc873"); g.fillStyle = f; g.fill(p);
  };
  const line = (name: string, s: string, font: string, col: number, row: number, shade: string, sub?: string) => {
    const x = col * 683, y = row * 204, w = 681, h = 202; tags[name] = [x / 2048, 1 - (y + h) / 1024, (x + w) / 2048, 1 - y / 1024];
    const big = sub ? 74 : 92, base = sub ? y + 104 : y + 146, t = path(s, font, big, x + w / 2, base, 620, 0.05); leaf(t.p, base, t.h, shade, 7);
    if (sub) { const u = path(sub, "goudy", 27, x + w / 2, y + 166, 600, 0.12); leaf(u.p, y + 166, u.h, "#140c06", 1); g.fillStyle = "#d9a94c"; for (const k of [-1, 1]) g.fillRect(x + w / 2 + k * 250 - 60, y + 124, 120, 3); }
  };
  line("w1", "Dry Goods", "fat", 0, 0, "#7c2420", "TIKTOK SHOP"); line("w1b", "Novelties", "fat", 1, 0, "#7c2420"); line("w2", "PENNY GAMES", "circus", 2, 0, "#23513f");
  line("w3", "Keys Cut", "face", 0, 1, "#23513f", "KISI"); line("w4", "PARCEL POST", "bevan", 1, 1, "#8a3d2c", "SHOPEE"); line("e1", "J. WONG", "goudy", 2, 1, "#22365a");
  line("e2", "PATTERNS", "nouveau", 0, 2, "#1f5058", "PROPEL"); line("e2b", "PARTS", "nouveau", 1, 2, "#1f5058"); line("e4", "EVENING CLASSES", "fell", 2, 2, "#3b5a34", "NATIONAL UNIVERSITY OF SINGAPORE");
  line("e5", "MONEY ORDERS", "bevan", 0, 3, "#26365c"); line("e5b", "STAMPS", "bevan", 1, 3, "#26365c"); line("n1", "1901", "fat", 2, 3, "#5a1c18"); line("n2", "108", "fat", 0, 4, "#23513f"); line("n3", "122", "fat", 1, 4, "#22365a"); line("n4", "116", "fat", 2, 4, "#3b5a34");
  rub(g, 0, 0, 2048, 1024, 9, 0.3);
  return { canvas, tags };
};

export const shadeSheet = (fonts: Fonts, side: number) => {
  const canvas = document.createElement("canvas"); canvas.width = side; canvas.height = side / 2;
  const g = canvas.getContext("2d")!, { path } = pen(fonts), W = side / 3, r = random(23), pad = 0.055;
  let x = 0, y = 0, tall = 0;
  const under = (s: string, font: string, h: number, max: number, gap: number, width: number, height: number) => {
    const k = (W - 2) / (width + pad * 2), H = Math.ceil((height + pad * 2.4) * k);
    if (x + W > side + 1) { x = 0; y += tall; tall = 0; }
    const base = y + (height + pad) * k, p = path(s, font, h * k, x + W / 2, base, max * k, gap).p, off = side * 2;
    g.save(); g.beginPath(); g.rect(x, y, W - 1, H - 1); g.clip();
    const soft = (blur: number, down: number, a: number) => { g.save(); g.shadowColor = `rgba(12,8,5,${a})`; g.shadowBlur = blur * k; g.shadowOffsetX = off; g.shadowOffsetY = down * k; g.translate(-off, 0); g.fill(p); g.restore(); };
    soft(0.05, 0.012, 0.3); soft(0.024, 0.007, 0.4); soft(0.009, 0.002, 0.55);
    for (let i = 0; i < width * 26; i++) { const a = x + (pad + r() * width) * k, w = (0.0015 + r() ** 3 * 0.007) * k, l = (0.012 + r() * 0.06) * k, f = g.createLinearGradient(0, base, 0, base + l); f.addColorStop(0, `rgba(22,15,9,${0.08 + r() * 0.2})`); f.addColorStop(1, "rgba(22,15,9,0)"); g.fillStyle = f; g.fillRect(a, base - 2, w, l); }
    g.restore();
    const at: Rect = [x / side, 1 - (y + H - 1) / canvas.height, (x + W - 1) / side, 1 - y / canvas.height], sheet = { at, w: width + pad * 2, h: height + pad * 2.4, y: -pad * 0.2 };
    x += W; tall = Math.max(tall, H);
    if (y + tall > canvas.height) throw new Error("shade sheet is full");
    return sheet;
  };
  return { canvas, tags: {}, under };
};

export const texture = (s: Sheet) => { const t = new T.CanvasTexture(s.canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
