import * as T from "three";

import { CELL, Leaves, petals } from "./leaves";
import atlas from "./print.json";
import { Soup, type Paint, type V } from "./soup";

export const IRON: Paint = { c: "#16261d", k: [0, 0.36, 0.3, 0.55] };
export const BRASS: Paint = { c: "#b98d3c", k: [1, 0.3, 0.3, 0.35], wash: 0.12 };
export const STEEL: Paint = { c: "#8d9092", k: [1, 0.36, 0.2, 0.3] };
export const RUBBER: Paint = { c: "#1b1b1c", k: [0, 0.8, 0, 0.9] };
export const CREAM: Paint = { c: "#cfc6a8", k: [0, 0.44, 0.16, 0.85] };
export const RED: Paint = { c: "#7d1c1a", k: [0, 0.34, 0.2, 0.5] };
export const STONE: Paint = { c: "#8f887c", k: [0, 0.92, 0, 0.8], wash: 0.16 };
export const SLAT: Paint = { c: "#6b3a28", k: [0, 0.46, 0.22, 0.7], wash: 0.28 };
export const OAK: Paint = { c: "#8a5a33", k: [0, 0.5, 0.5, 0.6], wash: 0.25 };

export type Area = Exclude<keyof typeof atlas, "size">;
export const area = (name: Area, inset = 2): [number, number, number, number] => {
  const [x, y, w, h] = atlas[name], s = atlas.size;
  return [(x + inset) / s, 1 - (y + h - inset) / s, (x + w - inset) / s, 1 - (y + inset) / s];
};
const HUES = { warm: ["#b0182a", "#c22c3e", "#cf5a68", "#e6dfd2"], pink: ["#cc4a78", "#dc86a2", "#e8d8da", "#b02a5c"], mixed: ["#b81c30", "#e8e0d2", "#b81c30", "#7a58ac", "#d8d0c2"], gold: ["#e0a520", "#e8c040", "#d07a20"] };
export type Hue = keyof typeof HUES;

export class Kit {
  paint = new Soup(); wood = new Soup(); print = new Soup(); glass = new Soup(); glow = new Soup(); leaves = new Leaves(); petal = new Soup();
  get all(): Soup[] { return [this.paint, this.wood, this.print, this.glass, this.glow, this.leaves, this.petal]; }
  put(x: number, y: number, z: number, yaw: number, make: () => void, tilt: V = [0, 0, 0], scale = 1) {
    const old = this.all.map((s) => s.m);
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(tilt[0], yaw + tilt[1], tilt[2], "YXZ")), new T.Vector3(scale, scale, scale));
    this.all.forEach((s, j) => (s.m = old[j].clone().multiply(m)));
    make();
    this.all.forEach((s, j) => (s.m = old[j]));
  }
  cloth(name: Area | [number, number, number, number], f: (u: number, v: number) => V, nu = 4, nv = 4, flex: (u: number, v: number) => number = () => 0, thin = 1, rough = 0.85) {
    const ph = this.print.r() * 6;
    this.print.paint({ c: "#ffffff", wash: 0.05 });
    this.print.sheet(f, typeof name === "string" ? area(name) : name, nu, nv, (u, v) => [flex(u, v), ph, rough, thin]);
  }
  panel(name: Area, at: V, w: number, h: number, yaw = 0, tilt = 0) {
    this.put(at[0], at[1], at[2], yaw, () => this.cloth(name, (u, v) => [(u - 0.5) * w, (v - 0.5) * h, 0], 1, 1, () => 0, 0, 0.5), [tilt, 0, 0]);
  }
  lit(c: string, power: number) { return this.glow.paint({ c, k: [power, 0, 0, 0], wash: 0 }); }
  pane(a: V, b: V, high: number) {
    this.glass.paint({ c: "#dfe8e4", k: [0, 0, 0, 0] });
    this.glass.sheet((u, v) => [a[0] + (b[0] - a[0]) * u, a[1] + high * v, a[2] + (b[2] - a[2]) * u], [0, 0, 1, 1], 1, 1);
  }
  bloom(spot: () => { p: T.Vector3; n: T.Vector3 }, green: number, flowers: number, hue: Hue, o: { leaf?: number; head?: number; cells?: number[]; cluster?: number; lift?: number; lite?: boolean } = {}) {
    const r = this.leaves.r, cells = o.cells ?? CELL.geranium, up = new T.Vector3(0, 1, 0);
    for (let j = 0; j < green; j++) {
      const { p, n } = spot(), out = n.clone().add(new T.Vector3(r() - 0.5, r() * 0.6, r() - 0.5)).normalize();
      const dir = new T.Vector3(r() - 0.5, r() * 0.5, r() - 0.5).addScaledVector(n, 0.25).normalize();
      const size = (o.leaf ?? 0.12) * (0.7 + r() * 0.6);
      this.leaves.add({ at: p.clone().addScaledVector(dir, -size * 0.5), dir, out, flat: out, size, cell: cells[Math.floor(r() * cells.length)], tint: ["#a8b592", "#8fa07c", "#bcc49c"][j % 3], ao: 0.55 + r() * 0.45, flex: 0.35, soft: 0.45, shine: 0.55 });
    }
    const hues = HUES[hue], c = o.cluster ?? 1;
    for (let j = 0; j < flowers; j++) {
      const { p, n } = spot(), tint = hues[Math.floor(r() ** 1.3 * hues.length)], face = n.clone().addScaledVector(up, 0.35).add(new T.Vector3(r() - 0.5, r() * 0.4, r() - 0.5).multiplyScalar(0.7)).normalize(), size = (o.head ?? 0.03) * (0.75 + r() * 0.5);
      const at = p.clone().addScaledVector(face, (o.lift ?? 0.045) * (0.6 + r()));
      if (c === 1) petals(this.petal, at, face, size, tint, 5 + Math.floor(r() * 2), 0.3 + r() * 0.35, undefined, 1, o.lite);
      else for (let q = 0; q < c; q++) { const d = new T.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).normalize().addScaledVector(face, 0.75).normalize(); petals(this.petal, at.clone().addScaledVector(d, size * 1.35), d, size * 0.72, tint, 5, 0.2, "#e8d6b0"); }
    }
  }
}
