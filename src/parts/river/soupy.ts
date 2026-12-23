import * as T from "three";

import type { P } from "../../core/plan";
import { Soup, type V } from "../moat/kit";

export const WHITE = "#e9e5d9", RED = "#97291f", GOLD = "#b08842", GREEN = "#2c5444", BLACK = "#1b1b1c", BOARD = "#a08c72", DARK = "#2a2622", BRASS = "#8f6d36", TEAK = "#7a4b28";
export class Yard extends Soup {
  white(ao = 1) { return this.paint({ c: WHITE, kind: 1, rough: 0.5, vary: 0.05, ao }); }
  coat(c: string, rough = 0.5, vary = 0.06) { return this.paint({ c, kind: 1, rough, vary }); }
  metal(c: string, rough = 0.3) { return this.paint({ c, kind: 2, rough, vary: 0.05 }); }
  plank(vary = 0.28) { return this.paint({ c: BOARD, kind: 3, rough: 0.8, vary }); }
  flat(points: P[], y: number, hole: P[] | null = null) {
    const v = (ps: P[]) => ps.map(([x, z]) => new T.Vector2(x, z)), all = hole ? [...points, ...hole] : points;
    const tris = T.ShapeUtils.triangulateShape(v(points), hole ? [v(hole)] : []).flat();
    this.mesh(all.map(([x, z]): V => [x, y, z]), all.map(([x, z]): P => [x, z]), tris);
  }
  skirt(points: P[], y0: number, y1: number) {
    for (let i = 1; i < points.length; i++) this.quad(points[i - 1], points[i], y0, y1);
  }
  quad(a: P, b: P, y0: number, y1: number) { this.mesh([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 2, 0, 2, 3]); }
  lap(a: P, b: P, y0: number, y1: number) {
    const [dx, dz] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(dx, dz), [nx, nz] = [(-dz / l) * 0.022, (dx / l) * 0.022], n = Math.round((y1 - y0) / 0.17);
    for (let i = 0; i < n; i++) {
      const lo = y0 + ((y1 - y0) * i) / n, hi = y0 + ((y1 - y0) * (i + 1)) / n;
      this.white();
      this.mesh([[a[0] + nx, lo, a[1] + nz], [b[0] + nx, lo, b[1] + nz], [b[0], hi, b[1]], [a[0], hi, a[1]]], [[0, 0], [1, 0], [1, 1], [0, 1]], [0, 1, 2, 0, 2, 3]);
    }
  }
  baluster(x: number, y: number, z: number, yaw: number, high: number) {
    const [c, s] = [Math.cos(yaw), -Math.sin(yaw)], cut: P[] = [[0, 0.032], [0.18, 0.032], [0.3, 0.018], [0.5, 0.046], [0.7, 0.018], [0.82, 0.032], [1, 0.032]];
    const pts: V[] = cut.flatMap(([v, w]): V[] => [[x - c * w, y + v * high, z - s * w], [x + c * w, y + v * high, z + s * w]]);
    this.mesh(pts, pts.map((): P => [0, 0]), cut.slice(1).flatMap((_, i) => [i * 2, i * 2 + 1, i * 2 + 3, i * 2, i * 2 + 3, i * 2 + 2]));
  }
  rail(points: P[], y: number, high = 1) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      if (l < 0.05) continue;
      this.coat(TEAK, 0.4).bar([a[0], y + high, a[1]], [b[0], y + high, b[1]], 0.1, 0.055, 0.012);
      this.white().bar([a[0], y + high - 0.1, a[1]], [b[0], y + high - 0.1, b[1]], 0.045, 0.06);
      this.bar([a[0], y + 0.12, a[1]], [b[0], y + 0.12, b[1]], 0.045, 0.06);
      const n = Math.max(1, Math.round(l / 0.17));
      for (let j = 0; j < n; j++) { const t = (j + 0.5) / n; this.baluster(a[0] + (b[0] - a[0]) * t, y + 0.14, a[1] + (b[1] - a[1]) * t, yaw, high - 0.27); }
    }
  }
  lace(a: P, b: P, top: number, drop = 0.6) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(4, Math.round(l / 0.13)), us = Array.from({ length: n + 1 }, (_, i) => i / n);
    this.white().sheet(us, [0, 1], (u, v) => {
      const e = Math.abs(u * 2 - 1), low = 0.15 + drop * e ** 5 + 0.06 * Math.abs(Math.sin(u * Math.PI * Math.round(l / 0.42)));
      return [a[0] + (b[0] - a[0]) * u, top - v * low, a[1] + (b[1] - a[1]) * u];
    });
    this.coat(RED).bar([a[0], top - 0.03, a[1]], [b[0], top - 0.03, b[1]], 0.07, 0.05);
  }
  post(x: number, z: number, y0: number, y1: number, r = 0.075) {
    const h = y1 - y0;
    this.white().box(x, y0 + 0.42, z, r * 2.3, 0.84, r * 2.3, 0.012);
    this.turn([[r * 1.25, 0.84], [r * 1.25, 0.9], [r * 0.8, 0.95], [r, 1.2], [r * 0.75, h - 0.35], [r * 1.3, h - 0.28], [r * 1.3, h - 0.2], [r, h - 0.18], [r, h]], [x, y0, z], 8);
  }
  window(x: number, y: number, z: number, yaw: number, w: number, h: number, shut = true) {
    this.put(x, y, z, yaw, () => {
      this.paint({ c: "#141a1c", kind: 2, rough: 0.12, vary: 0.1 }).box(0, 0, 0.012, w, h, 0.03);
      this.paint({ c: "#cfc4ab", kind: 0, rough: 0.9 }).sheet([0, 1], [0, 0.4, 1], (u, v) => [(u - 0.5) * w * 0.94, h * 0.48 - v * h * 0.42 - (u - 0.5) ** 2 * 0.2, 0.031]);
      this.white();
      for (const e of [-1, 1]) this.box((e * w) / 2, 0, 0.03, 0.07, h + 0.12, 0.06);
      this.box(0, h / 2 + 0.05, 0.035, w + 0.22, 0.1, 0.09); this.box(0, -h / 2 - 0.03, 0.04, w + 0.18, 0.06, 0.11); this.box(0, 0, 0.03, w, 0.04, 0.04); this.box(0, 0, 0.03, 0.03, h, 0.035);
      if (shut) for (const e of [-1, 1]) {
        this.coat(GREEN, 0.6).box(e * (w / 2 + 0.23), 0, 0.025, 0.36, h + 0.04, 0.035);
        for (let i = 0; i < 9; i++) this.box(e * (w / 2 + 0.23), -h / 2 + 0.12 + (i * (h - 0.2)) / 9, 0.05, 0.27, 0.05, 0.02);
      }
    });
  }
  door(x: number, y: number, z: number, yaw: number) {
    this.put(x, y, z, yaw, () => {
      this.coat(RED, 0.5).box(0, 1.02, 0.02, 0.86, 2.04, 0.05);
      for (const [a, b, h] of [[-0.2, 0.45, 0.6], [0.2, 0.45, 0.6]]) this.box(a, b, 0.05, 0.28, h, 0.02, 0.008);
      this.paint({ c: "#182022", kind: 2, rough: 0.12 }).box(0, 1.46, 0.045, 0.62, 0.78, 0.02);
      this.white(); for (const e of [-1, 1]) this.box(e * 0.49, 1.05, 0.035, 0.1, 2.14, 0.08); this.box(0, 2.14, 0.04, 1.16, 0.12, 0.1);
      this.metal(BRASS).turn([[0.001, -0.03], [0.032, 0], [0.001, 0.03]], [0.33, 0.98, 0.09], 8);
    });
  }
}
