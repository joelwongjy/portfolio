import * as T from "three";

import type { P } from "../../core/plan";
import { random } from "../../core/tools";
import { shuts } from "./plan";

const HIGH = 2.12, SKIES = [["#17275a", "#3f4f8f", "#e07a5f", "#f6c479"], ["#0f3b4c", "#1f7f86", "#f2a65a", "#f9dca0"], ["#2a1d4e", "#7a3f7c", "#ee7f62", "#fbc985"], ["#123a5e", "#3f88b0", "#f7c787", "#fbead0"]];
/** The painted scene on a hoarding: a city of tomorrow in flat poster colours, with the monorail running through it. */
const scene = (long: number, k: number) => {
  const H = 512, W = Math.round(Math.min(2048, (long / HIGH) * H)), c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d")!, r = random(41 + k * 13), sky = SKIES[k % SKIES.length], l = g.createLinearGradient(0, 0, 0, H * 0.82);
  sky.forEach((q, i) => l.addColorStop([0, 0.42, 0.84, 1][i], q)); g.fillStyle = l; g.fillRect(0, 0, W, H);
  const sx = W * (0.24 + 0.16 * (k % 3)), sy = H * 0.66;
  g.save(); g.globalAlpha = 0.13; g.fillStyle = "#fff3d0"; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; g.beginPath(); g.moveTo(sx, sy); g.arc(sx, sy, W, a, a + Math.PI / 28); g.fill(); } g.restore();
  g.fillStyle = "#fff1c9"; g.beginPath(); g.arc(sx, sy, 92, 0, 7); g.fill();
  for (let i = 0; i < 70; i++) { g.globalAlpha = 0.25 + r() * 0.6; g.fillStyle = "#fff8e6"; const s = r() < 0.1 ? 2.6 : 1.3; g.beginPath(); g.arc(r() * W, r() * H * 0.36, s, 0, 7); g.fill(); } g.globalAlpha = 1;
  const planet = (x: number, y: number, s: number, a: string, b: string) => { g.save(); g.translate(x, y); g.rotate(-0.35); g.fillStyle = a; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = b; for (const q of [-0.55, -0.1, 0.42]) g.fillRect(-s, q * s, s * 2, s * 0.2); g.restore(); g.strokeStyle = "#f6e3b4"; g.lineWidth = s * 0.13; g.beginPath(); g.ellipse(0, 0, s * 1.75, s * 0.42, 0, Math.PI * 0.94, Math.PI * 2.06, true); g.stroke(); g.restore(); };
  planet(W * 0.8, H * 0.24, 40, "#e8a14e", "#c9713c"); planet(W * 0.55, H * 0.14, 17, "#7fc1b5", "#4d9693");
  const towers = (base: number, tone: string, light: string, scale: number, n: number) => {
    for (let i = 0; i < n; i++) {
      const x = ((i + r() * 0.8) / n) * W, w = (20 + r() * 40) * scale, h = (70 + r() * 150) * scale, kind = Math.floor(r() * 4); g.fillStyle = tone;
      if (kind === 0) { g.fillRect(x - w * 0.18, base - h, w * 0.36, h); g.beginPath(); g.ellipse(x, base - h, w * 1.1, w * 0.28, 0, 0, 7); g.fill(); g.fillRect(x - 1.5, base - h - w * 1.5, 3, w * 1.5); }
      else if (kind === 1) { g.beginPath(); g.moveTo(x - w * 0.5, base); g.quadraticCurveTo(x - w * 0.1, base - h * 0.6, x, base - h * 1.25); g.quadraticCurveTo(x + w * 0.1, base - h * 0.6, x + w * 0.5, base); g.fill(); }
      else if (kind === 2) { g.beginPath(); g.arc(x, base, w * 1.35, Math.PI, 0); g.fill(); g.fillRect(x - 1.5, base - w * 2, 3, w * 0.8); }
      else { g.beginPath(); g.roundRect(x - w * 0.5, base - h * 0.8, w, h * 0.9, [w * 0.5, w * 0.5, 0, 0]); g.fill(); }
      g.fillStyle = light; if (kind !== 1) for (let q = 0; q < 7; q++) if (r() < 0.75) g.fillRect(x - w * 0.12 + (kind === 3 ? (r() - 0.5) * w * 0.5 : 0), base - h * 0.7 + q * h * 0.09, 4 * scale, 3 * scale);
    }
  };
  towers(H * 0.86, "#7d4a5e99", "#ffe2a4aa", 1.05, Math.round(W / 74)); towers(H * 0.92, "#283463", "#ffd98a", 0.86, Math.round(W / 96));
  g.fillStyle = "#141c3c"; g.fillRect(0, H * 0.9, W, H * 0.1);
  const y = H * 0.75, m = W * (0.42 + 0.1 * (k % 2)); g.fillStyle = "#f2ead6"; g.fillRect(0, y + 25, W, 9); g.fillStyle = "#b9ad97"; g.fillRect(0, y + 34, W, 4);
  for (let x = 60; x < W; x += 210) { g.fillStyle = "#efe6d0"; g.beginPath(); g.moveTo(x - 9, y + 38); g.lineTo(x + 9, y + 38); g.lineTo(x + 15, H); g.lineTo(x - 15, H); g.fill(); }
  g.fillStyle = ["#b3272b", "#2b57a5", "#d5752c", "#1f7f86"][k % 4]; g.beginPath(); g.moveTo(m - 210, y + 24); g.lineTo(m - 210, y - 12); g.lineTo(m + 130, y - 12); g.quadraticCurveTo(m + 200, y - 8, m + 226, y + 24); g.fill();
  g.fillStyle = "#f7f1e2"; g.fillRect(m - 210, y + 9, 418, 6); g.fillStyle = "#16203f"; for (let i = 0; i < 6; i++) g.fillRect(m - 196 + i * 53, y - 6, 42, 12); g.beginPath(); g.moveTo(m + 134, y - 6); g.quadraticCurveTo(m + 180, y - 4, m + 196, y + 6); g.lineTo(m + 134, y + 6); g.fill();
  const [rx, ry] = [W * (0.12 + 0.62 * ((k + 1) % 2)), H * 0.36]; g.save(); g.translate(rx, ry); g.rotate(0.55); g.fillStyle = "#fff0c2aa"; g.beginPath(); g.moveTo(-7, 34); g.lineTo(7, 34); g.lineTo(2, 210); g.lineTo(-2, 210); g.fill(); g.fillStyle = "#f5eddb"; g.beginPath(); g.moveTo(0, -52); g.quadraticCurveTo(20, -14, 10, 32); g.lineTo(-10, 32); g.quadraticCurveTo(-20, -14, 0, -52); g.fill(); g.fillStyle = "#c2382f"; g.beginPath(); g.moveTo(-10, 8); g.lineTo(-23, 40); g.lineTo(-9, 32); g.fill(); g.beginPath(); g.moveTo(10, 8); g.lineTo(23, 40); g.lineTo(9, 32); g.fill(); g.beginPath(); g.arc(0, -14, 5.5, 0, 7); g.fill(); g.restore();
  const words = ["A NEW PAVILION IS ON ITS WAY", "SOMETHING BRIGHT AHEAD", "NEXT YEAR, UNDER CONSTRUCTION", "WATCH THE SKIES"][k % 4]; let size = 58; const face = (s: number) => `${s}px "Upper Light", "Limelight", Futura, sans-serif`;
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = face(size); size = Math.min(58, (size * W * 0.86) / g.measureText(words).width); g.font = face(size); g.fillStyle = "#141c3c"; g.fillText(words, W / 2 + 3, H * 0.1 + 3); g.fillStyle = "#fff1cf"; g.fillText(words, W / 2, H * 0.1);
  // sun-faded paint, dust along the foot, and the joins of the boards under it
  g.fillStyle = "#e9e0cf"; g.globalAlpha = 0.09; g.fillRect(0, 0, W, H); g.globalAlpha = 1; const d = g.createLinearGradient(0, H * 0.82, 0, H); d.addColorStop(0, "#6b5a4400"); d.addColorStop(1, "#6b5a4470"); g.fillStyle = d; g.fillRect(0, H * 0.82, W, H * 0.18);
  g.fillStyle = "#00000030"; for (let x = 295; x < W; x += 295) g.fillRect(x, 0, 2, H);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
};

export const murals = () => {
  const group = new T.Group(); group.name = "avenue-murals";
  shuts.filter((s) => s.kind === "panel").forEach(({ p }, k) => {
    const [a, b] = [p[0], p[p.length - 1]] as [P, P], long = Math.hypot(b[0] - a[0], b[1] - a[1]) - 0.14, yaw = Math.atan2(a[1] - b[1], b[0] - a[0]);
    const m = new T.Mesh(new T.PlaneGeometry(long, HIGH), new T.MeshStandardMaterial({ map: scene(long, k), roughness: 0.62 }));
    m.position.set((a[0] + b[0]) / 2, 1.24, (a[1] + b[1]) / 2); m.rotation.y = yaw;
    m.updateMatrix(); const out = new T.Vector3(0, 0, 1).applyEuler(m.rotation); if (out.x > 0) { m.rotation.y += Math.PI; out.negate(); }
    m.position.addScaledVector(out, 0.052); m.receiveShadow = true; group.add(m);
  });
  return group;
};
