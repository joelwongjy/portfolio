import * as T from "three";

import { age, rub } from "../../core/age";
import type { Frame } from "./kit";

export type Word = { w: number; h: number; draw: (g: CanvasRenderingContext2D, w: number, h: number) => void };
const GOUDY = "Upper Goudy", FAT = "Upper Fat", LIGHT = "Upper Light", SLAB = "Upper Slab";
export const fonts = async () => {
  await Promise.all([[GOUDY, "goudy-bookletter"], [FAT, "abril-fatface"], [LIGHT, "limelight"], [SLAB, "alfa-slab"]].map(async ([n, f]) => { const face = new FontFace(n, `url(upper/fonts/${f}.woff2)`); document.fonts.add(await face.load()); }));
};
const gilt = (g: CanvasRenderingContext2D, h: number) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, "#c79c52"); l.addColorStop(0.5, "#9c7330"); l.addColorStop(1, "#b98f48"); return l; };
const credit = (big: string[], lines: string[]): Word => ({
  w: 300, h: 560, draw(g, w, h) {
    const put = (s: string, y: number, size: number, max: number) => { g.font = `${size}px "${FAT}"`; const k = Math.min(1.25, max / g.measureText(s).width); g.save(); g.translate(w / 2, y); g.scale(k, 1); g.lineWidth = size * 0.08; g.lineJoin = "round"; g.strokeStyle = "rgba(16,9,4,.96)"; g.strokeText(s, size * 0.03, size * 0.05); g.fillText(s, 0, 0); g.restore(); };
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = gilt(g, h);
    const top = big.length > 1 ? 84 : 98;
    big.forEach((s, i) => put(s, h * 0.27 + (i - (big.length - 1) / 2) * 94, top, w * 0.8));
    g.fillRect(w * 0.3, h * 0.55, w * 0.4, 3);
    lines.forEach((s, i) => put(s, h * 0.68 + i * 58, 46, w * 0.7));
  },
});
const board = (s: string, bg: string, ink: string, font = FAT): Word => ({ w: 512, h: 72, draw(g, w, h) { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 2; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = ink; g.font = `44px "${font}"`; g.letterSpacing = "4px"; g.textAlign = "center"; g.textBaseline = "middle"; const k = Math.min(1, (w * 0.88) / g.measureText(s).width); g.translate(w / 2, h / 2 + 3); g.scale(k, 1); g.fillText(s, 0, 0); } });
const letters = (s: string, font = FAT, ink = ["#f7dc97", "#d6a74e", "#a97327"], size = 78, gap = 7): Word => ({ w: 72 + Math.round(s.length * size * (font === GOUDY ? 0.66 : 0.72)), h: 100, draw(g, w, h) {
  g.font = `${size}px "${font}"`; g.letterSpacing = `${gap}px`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
  const k = Math.min(1.12, (w - 14) / g.measureText(s).width), l = g.createLinearGradient(0, 14, 0, h - 14); ink.forEach((c, i) => l.addColorStop(i / Math.max(1, ink.length - 1), c));
  g.translate(w / 2 + gap / 2, h / 2 + 5); g.scale(k, 1); g.fillStyle = "rgba(10,7,4,.8)"; g.fillText(s, 4, 5); g.strokeStyle = "rgba(24,14,8,.95)"; g.lineWidth = 5; g.strokeText(s, 0, 0); g.fillStyle = l; g.fillText(s, 0, 0);
} });
const pane = (a: string, b: string): Word => ({ w: 420, h: 150, draw(g, w, h) { g.fillStyle = gilt(g, h); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.strokeStyle = "rgba(14,8,4,.9)"; for (const [s, y, z] of [[a, 52, 64], [b, 114, 34]] as const) { g.font = `${z}px "${FAT}"`; g.letterSpacing = "3px"; const k = Math.min(1, (w - 16) / g.measureText(s).width); g.save(); g.translate(w / 2, y); g.scale(k, 1); g.lineWidth = 5; g.strokeText(s, 0, 0); g.fillText(s, 0, 0); g.restore(); } } });
const hung = (a: string, b: string, bg: string, ink: string, font = FAT): Word => ({ w: 340, h: 240, draw(g, w, h) { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = 6; g.strokeRect(12, 12, w - 24, h - 24); g.lineWidth = 1.5; g.strokeRect(21, 21, w - 42, h - 42); g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; for (const [s, y, z] of [[a, 94, 74], [b, 166, 48]] as const) { g.font = `${z}px "${font}"`; g.letterSpacing = "2px"; const k = Math.min(1, (w - 66) / g.measureText(s).width); g.save(); g.translate(w / 2, y); g.scale(k, 1); g.fillText(s, 0, 0); g.restore(); } } });
const CREAM = ["#fff6dc", "#f0dfb6", "#d9c08c"];
const clock: Word = { w: 256, h: 256, draw(g, w) {
  const c = w / 2; g.translate(c, c); g.fillStyle = "#efe8d6"; g.beginPath(); g.arc(0, 0, c - 2, 0, 7); g.fill(); g.strokeStyle = "#2a2520"; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, c - 10, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, c - 46, 0, 7); g.lineWidth = 1.5; g.stroke();
  g.fillStyle = "#2a2520"; g.font = `27px "${GOUDY}"`; g.textAlign = "center"; g.textBaseline = "middle";
  ["XII", "I", "II", "III", "IIII", "V", "VI", "VII", "VIII", "IX", "X", "XI"].forEach((s, i) => { g.save(); g.rotate((i / 12) * Math.PI * 2); g.translate(0, -c + 28); g.fillText(s, 0, 0); g.restore(); });
  for (const [a, l, t] of [[4.72, 52, 8], [4.12, 84, 5]]) { g.save(); g.rotate((a / 12) * Math.PI * 2 * (l > 60 ? 2.1 : 1)); g.beginPath(); g.moveTo(-t / 2, 14); g.lineTo(-t, -l * 0.6); g.lineTo(0, -l); g.lineTo(t, -l * 0.6); g.lineTo(t / 2, 14); g.fill(); g.restore(); }
  g.beginPath(); g.arc(0, 0, 8, 0, 7); g.fill();
} };
export const WORDS: Record<string, Word> = {
  typescript: credit(["TYPE", "SCRIPT"], ["Typesetters", "& Sons"]),
  react: credit(["REACT", "& CO."], ["Component", "Fitters"]),
  java: credit(["J.WONG"], ["Lessons", "in Java"]),
  docker: credit(["DOCKER", "& CO."], ["Containers", "Packed"]),
  wadio: credit(["WADIO"], ["The Days", "Counted"]),
  drums: credit(["DRUMS", "HIP-HOP"], ["Practised", "Upstairs"]),
  openjio: credit(["OPEN", "JIO"], ["Supper", "Clubs"]),
  postgres: credit(["POST", "GRES"], ["Records", "Kept"]),
  tea: board("TEA ROOMS", "#2c4a44", "#ecd9a4"), hats: board("HATS & GLOVES", "#6e2429", "#f0dfb4"), candy: board("CONFECTIONS", "#f0dcc0", "#8d2f38"), books: board("BOOKBINDER", "#27385a", "#e8d4a0"), photo: board("PORTRAIT STUDIO", "#3b2c24", "#e6c98c", LIGHT), music: board("SHEET MUSIC", "#dfe3d2", "#2e4a3c"), clocks: board("CLOCKS MENDED", "#2f3b34", "#e8d6a6"), flowers: board("FLOWERS", "#7a8f74", "#f6efd9"), ices: board("ICES & SODAS", "#e9b9ad", "#6d2530", LIGHT), toys: board("TOYS & KITES", "#8c3a2c", "#f3e2b6"), glass: board("GLASS BLOWER", "#456a78", "#f3ead2"), coffee: board("COFFEE ROASTER", "#4a2f22", "#ebcf98"), bakery: board("BAKERY", "#efe3c4", "#4a3a6a"), bank: board("SAVINGS BANK", "#d9cfb8", "#3a332a", GOUDY), tailor: board("TAILOR", "#3a2a44", "#e6d0a0"), chemist: board("CHEMIST", "#2d5246", "#f0e4c0"),
  station: board("STATION", "#5b2a22", "#f1dfb0"), hall: board("CITY HALL", "#d8ccb2", "#40362b", GOUDY), fire: board("FIRE STATION No. 1", "#8a231f", "#f1dca6"), opera: board("OPERA HOUSE", "#e8dcc0", "#6a2a2c", LIGHT),
  "carnation-cafe": letters("CARNATION CAFE", FAT, CREAM), "gibson-girl": letters("GIBSON GIRL ICE CREAM", LIGHT), "magic-shop": letters("MAGIC SHOP", SLAB), "crystal-arcade": letters("CRYSTAL ARCADE", LIGHT), "candy-palace": letters("CANDY PALACE", FAT, CREAM), "refreshment-corner": letters("REFRESHMENT CORNER", FAT, CREAM),
  "market-house": letters("MARKET HOUSE", SLAB), "photo-supply": letters("PHOTO SUPPLY CO.", LIGHT), silhouette: letters("SILHOUETTES", GOUDY, CREAM, 84), "china-closet": letters("CHINA CLOSET", FAT), "mad-hatter": letters("THE HATTER", FAT, CREAM), apothecary: letters("APOTHECARY", GOUDY, undefined, 84), "ribbon-bakery": letters("BLUE RIBBON BAKERY", FAT, CREAM), "clock-shop": letters("CLOCKS & JEWELRY", SLAB), "plaza-inn": letters("PLAZA INN", FAT), florist: letters("FLORIST", GOUDY, CREAM, 84), linens: letters("LACE & LINENS", FAT, CREAM),
  "on-glass": pane("Candies", "MADE DAILY"), "on-tea": pane("Market", "COFFEE & SPICES"), "on-china": pane("Fine China", "CRYSTAL & SILVER"), "on-photo": pane("Cameras", "PLATES & FILM"), "on-ices": pane("Ice Cream", "SODAS & SUNDAES"), "on-hats": pane("Hats", "BLOCKED & TRIMMED"),
  "hang-ices": hung("ICES", "& SODAS", "#7c2430", "#f3dfae"), "hang-coffee": hung("COFFEE", "& SPICES", "#21402f", "#e9c882"), "hang-photo": hung("PHOTO", "SUPPLIES", "#1f2530", "#e6c98c", LIGHT), "hang-candy": hung("CANDY", "KITCHEN", "#f0dfc0", "#8d2f38"), "hang-clocks": hung("CLOCKS", "MENDED", "#26364c", "#ecd29a"), "hang-magic": hung("MAGIC", "& TRICKS", "#3a1f42", "#f0cf83", LIGHT),
  clock,
};
const SIZE = 2048, TALL = 3072;
export const atlas = () => {
  const c = document.createElement("canvas"); c.width = SIZE; c.height = TALL;
  const g = c.getContext("2d")!, at = new Map<string, number[]>();
  let [x, y, row] = [2, 2, 0];
  for (const [k, w] of Object.entries(WORDS).sort((a, b) => b[1].h - a[1].h)) {
    if (x + w.w + 4 > SIZE) { x = 2; y += row + 4; row = 0; }
    g.save(); g.beginPath(); g.rect(x, y, w.w, w.h); g.clip(); g.translate(x, y); w.draw(g, w.w, w.h); g.restore();
    if (w.w === 300 || w.w === 420 || w.h === 100) rub(g, x, y, w.w, w.h, x + y, w.w === 300 ? 0.5 : 0.25); else age(g, x, y, w.w, w.h, x + y + 1, { paint: k !== "clock" });
    at.set(k, [x / SIZE, 1 - (y + w.h) / TALL, (x + w.w) / SIZE, 1 - y / TALL]);
    x += w.w + 4; row = Math.max(row, w.h);
  }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8;
  return { texture: t, at };
};
export const word = (f: Frame, key: string, u: number, v: number, w: number, width: number, height?: number) => {
  const r = f.t.words.get(key) as number[] | undefined, k = WORDS[key];
  if (!r) return;
  const h = height ?? (width * k.h) / k.w;
  f.quad("print", u - width / 2, u + width / 2, v - h / 2, v + h / 2, w, [1, 1, 1], { uv: [[r[0], r[1]], [r[2], r[1]], [r[2], r[3]], [r[0], r[3]]] });
};
export const lettered = (f: Frame, key: string, o: { u: number; v: number; w: number; h: number }, w: number) => word(f, key, o.u, o.v + o.h * 0.5, w, o.w * 0.82, o.h * 0.84);
