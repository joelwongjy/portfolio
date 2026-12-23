import * as T from "three";

import { IRON } from "./bridge";
import { Path, range, shifted, type Soup, type V } from "./kit";

export const LIFT = 0.05, TALL = 0.31, CELL = 0.27;

export const lace = (aniso: number) => {
  const [w, h] = [128, 128], ss = 4, out = new Uint8Array(w * h * 4);
  const ring = (x: number, y: number, cx: number, cy: number, rx: number, ry: number, wide: number) => Math.abs(Math.hypot((x - cx) / rx, (y - cy) / ry) - 1) * Math.min(rx, ry) < wide / 2;
  const iron = (x: number, y: number) => {
    if (y < 0.018 || y > TALL - 0.02 || Math.abs(y - 0.2) < 0.0085) return true;
    for (const c of [0, 0.135, 0.27]) if (ring(x, y, c, 0.108, 0.054, 0.086, 0.017)) return true;
    for (const c of [0.0675, 0.2025]) if (Math.abs(x - c) < 0.0165 && Math.abs(y - 0.108) < 0.012) return true;
    for (const c of [0, 0.0675, 0.135, 0.2025, 0.27]) if (ring(x, y, c, 0.249, 0.0265, 0.037, 0.0135)) return true;
    return false;
  };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    let n = 0;
    for (let a = 0; a < ss; a++) for (let b = 0; b < ss; b++) if (iron(((i + (a + 0.5) / ss) / w) * CELL, ((j + (b + 0.5) / ss) / h) * TALL)) n++;
    out.set([255, 255, 255, (n / ss / ss) * 255], (j * w + i) * 4);
  }
  const t = new T.DataTexture(out, w, h, T.RGBAFormat);
  t.wrapS = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = aniso;
  t.needsUpdate = true;
  return new T.MeshStandardMaterial({ color: "#151517", map: t, alphaTest: 0.38, alphaToCoverage: true, side: T.DoubleSide, roughness: 0.46, metalness: 0.25 });
};

export const fence = (net: Soup, k: Soup, line: Path, off: number, top: (z: number) => number) => {
  const path = new Path(shifted(line.pts, off)), from = 0.5, to = path.length - 0.03;
  const us = [...path.s.filter((s) => s > from && s < to), ...range(Math.round((to - from) / 0.6), from, to)].sort((a, b) => a - b).filter((s, i, all) => !i || s - all[i - 1] > 0.03);
  const at = (s: number, y: number, d = 0): V => { const p = path.at(Math.min(to - 1e-3, Math.max(from + 1e-3, s)), d, 0.03); return [p[0], top(p[1]) + LIFT + y, p[1]]; };
  for (const d of [-0.007, 0.007]) net.paint({ c: "#ffffff", vary: 0 }).sheet(us, [0, 1], (s, v) => at(s, v * TALL, d), { uv: (s, v) => [(s - from) / CELL, v] });
  const rail = (y: number, wide: number, tall: number) => k.paint(IRON).sheet(us, [0, 1, 2, 3, 4], (s, j) => at(s, y + [-1, 1, 1, -1, -1][j] * tall / 2, [-1, -1, 1, 1, -1][j] * wide / 2), { flip: true });
  rail(TALL, 0.05, 0.022);
  rail(0.2, 0.024, 0.014);
  rail(0.008, 0.028, 0.018);
  const n = Math.max(2, Math.round((to - from) / 1.05));
  for (let i = 0; i <= n; i++) {
    const s = from + 0.03 + ((to - from - 0.06) * i) / n, a = at(s, 0), b = at(Math.min(to, s + 0.05), 0), c = at(Math.max(from, s - 0.05), 0);
    k.paint(IRON).put(a[0], a[1], a[2], Math.atan2(b[0] - c[0], b[2] - c[2]), () => {
      k.box(0, TALL / 2 - 0.02, 0, 0.03, TALL + 0.05, 0.03);
      k.box(0, -LIFT + 0.012, 0, 0.09, 0.025, 0.09);
      k.turn([[0.014, TALL + 0.01], [0.022, TALL + 0.03], [0.02, TALL + 0.05], [0.008, TALL + 0.066], [0.001, TALL + 0.085]], [0, 0, 0], 6);
    });
  }
};
