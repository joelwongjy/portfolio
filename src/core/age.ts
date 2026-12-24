import { random } from "./tools";

type G = CanvasRenderingContext2D;
export type Worn = { k?: number; fold?: boolean; paint?: boolean };

export const age = (g: G, x: number, y: number, w: number, h: number, seed: number, { k = 1, fold = false, paint = false }: Worn = {}) => {
  const r = random(seed), size = Math.sqrt(w * h), small = Math.min(w, h), of = (n: number) => Math.ceil(n * Math.min(1, size / 420));
  const band = (a: number, b: number, c: number, d: number, stops: [number, string][]) => { const f = g.createLinearGradient(a, b, c, d); for (const [t, s] of stops) f.addColorStop(t, s); g.fillStyle = f; g.fillRect(x, y, w, h); };
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalCompositeOperation = "source-atop";
  for (let i = 0; i < of(26); i++) { const a = x + r() * w, b = y + r() * h, R = (0.05 + r() * 0.35) * w, f = g.createRadialGradient(a, b, 0, a, b, R); f.addColorStop(0, `rgba(${r() < 0.6 ? "92,62,28" : "255,246,220"},${0.08 * k})`); f.addColorStop(1, "rgba(120,80,40,0)"); g.fillStyle = f; g.fillRect(a - R, b - R, R * 2, R * 2); }
  const e = Math.min(0.45, 34 / h), s = Math.min(0.45, 26 / w), rim = (a: number) => `rgba(84,52,20,${a * k})`;
  band(x, y, x, y + h, [[0, rim(0.26)], [e * 0.4, rim(0.09)], [e, rim(0)], [1 - e, rim(0)], [1 - e * 0.4, rim(0.12)], [1, rim(0.34)]]);
  band(x, y, x + w, y, [[0, rim(0.24)], [s * 0.4, rim(0.08)], [s, rim(0)], [1 - s, rim(0)], [1 - s * 0.4, rim(0.08)], [1, rim(0.24)]]);
  band(x, y, x + w * 0.35, y + h, [[0, `rgba(255,244,214,${0.13 * k})`], [0.55, "rgba(255,244,214,0)"], [1, "rgba(255,244,214,0)"]]);
  if (paint) for (let i = 0; i < of(16); i++) { const a = x + r() * w, b = y + r() * h * 0.3, l = (0.2 + r() * 0.6) * h, f = g.createLinearGradient(0, b, 0, b + l); f.addColorStop(0, `rgba(38,28,18,${(0.05 + r() * 0.12) * k})`); f.addColorStop(1, "rgba(38,28,18,0)"); g.fillStyle = f; g.fillRect(a, b, 1 + r() * 4, l); }
  else for (let i = 0; i < of(34); i++) { g.fillStyle = `rgba(110,64,24,${(0.06 + r() * 0.16) * k})`; g.beginPath(); g.arc(x + r() * w, y + r() * h, 0.6 + r() ** 4 * small * 0.012, 0, 7); g.fill(); }
  if (fold) for (const [across, t] of [[1, 0.5], [0, 0.5]] as const) {
    const at = (across ? y + h * t : x + w * t) + (r() - 0.5) * 6;
    for (let i = 0; i < 60; i++) { const q = i / 60, L = across ? w : h, o = (r() - 0.5) * 1.2, a = 0.12 + r() * 0.3, put = (d: number, t: number, c: string) => { g.fillStyle = c; if (across) g.fillRect(x + q * L, at + o + d, L / 60 + 1, t); else g.fillRect(at + o + d, y + q * L, t, L / 60 + 1); }; put(-3, 3, `rgba(30,18,8,${a * 0.4 * k})`); put(0, 1 + r(), `rgba(246,234,206,${a * 1.5 * k})`); put(1.6, 5, `rgba(30,18,8,${a * 0.2 * k})`); }
  }
  const bits = of(paint ? 90 : 70), tone = paint ? "196,178,144" : "240,226,196";
  for (let i = 0; i < bits; i++) {
    const side = Math.floor(r() * 4), deep = r() ** 5 * small * 0.09, t = r() < 0.4 ? (r() < 0.5 ? r() * 0.06 : 1 - r() * 0.06) : r(), a = side < 2 ? x + t * w : side === 2 ? x + deep : x + w - deep, b = side < 2 ? (side ? y + deep : y + h - deep) : y + t * h, R = 0.6 + r() ** 3 * 3.6;
    g.fillStyle = `rgba(${tone},${(0.25 + r() * 0.5) * k})`; g.beginPath(); for (let j = 0; j < 7; j++) { const q = (j / 7) * 6.283, z = R * (0.5 + r() * 0.8); g.lineTo(a + Math.cos(q) * z * 1.5, b + Math.sin(q) * z); } g.fill();
  }
  g.restore();
};

export const rub = (g: G, x: number, y: number, w: number, h: number, seed: number, n = 1) => {
  const r = random(seed);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < (w * h * n) / 900; i++) { const a = x + r() * w, b = y + r() * h, R = 0.4 + r() ** 5 * 3.4; g.fillStyle = `rgba(0,0,0,${0.3 + r() * 0.5})`; g.beginPath(); for (let j = 0; j < 6; j++) { const z = R * (0.5 + r()); g.lineTo(a + Math.cos(j * 1.05) * z * 1.3, b + Math.sin(j * 1.05) * z); } g.fill(); }
  for (let i = 0; i < w / 60; i++) { g.strokeStyle = `rgba(0,0,0,${0.15 + r() * 0.3})`; g.lineWidth = 0.4 + r() * 0.7; const a = x + r() * w, b = y + r() * h; g.beginPath(); g.moveTo(a, b); g.lineTo(a + (r() - 0.5) * 50, b + (r() - 0.5) * 14); g.stroke(); }
  g.restore();
};
