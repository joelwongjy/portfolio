import { landHeight } from "./horizon";
import { hex, type Kit, type Rgb } from "./kit";

const step = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x: number, y: number) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
const RED: Rgb[] = [hex("#a8694a"), hex("#8c523a"), hex("#c08a66")];
export const butte = (k: Kit, x: number, z: number, R: number, H: number, seed: number) => k.at(x, landHeight(x, z) - 1, z, seed, () => {
  const seg = 44, lev = 24;
  const shape = (i: number, j: number): [number, number, number] => {
    const t = i / lev, a = (j / seg) * Math.PI * 2, m = j % seg, crag = Math.abs(Math.sin(a * 3.5 + seed + t * 1.7)) * 0.3 + Math.abs(Math.sin(a * 8 + t * 6)) * 0.13 + hash(m, (i % 3) + seed) * 0.1, ledge = (Math.floor(t * 7) + step(0.55, 1, (t * 7) % 1)) / 7;
    const rad = R * ((1 - ledge) ** 0.7 * (0.8 + crag) + 0.05 * (1 - t));
    return [Math.sin(a) * rad + t * t * R * 0.2, H * t * (0.93 + 0.07 * hash(m, seed)), Math.cos(a) * rad * 0.85];
  };
  for (let i = 0; i < lev; i++) for (let j = 0; j < seg; j++) { const c = RED[Math.floor(hash(i, j >> 2) * 3)], q = [shape(i, j), shape(i, j + 1), shape(i + 1, j + 1), shape(i + 1, j)]; k.poly([q[0], q[1], q[2]], c, "rock"); k.poly([q[0], q[2], q[3]], c, "rock"); }
});
