import * as T from "three";

import atlas from "./print.json";
import { Soup, v3, type Paint, type V } from "./soup";

export const IRON: Paint = { c: "#141b16", k: [0, 0.38, 0.3, 0.5] };
export const OLIVE: Paint = { c: "#272f1f", k: [0, 0.36, 0.3, 0.55] };
export const BOTTLE: Paint = { c: "#17382b", k: [0, 0.38, 0.4, 0.55] };
export const BRASS: Paint = { c: "#a9813a", k: [1, 0.34, 0.3, 0.35], wash: 0.12 };
export const CREAM: Paint = { c: "#d3cab0", k: [0, 0.44, 0.16, 0.8] };
export const SLAT: Paint = { c: "#623c2b", k: [2, 0.46, 0.2, 0.55], wash: 0.3 };
export const OAK: Paint = { c: "#8a5a33", k: [2, 0.5, 0.4, 0.6], wash: 0.25 };
export const RUBBER: Paint = { c: "#1b1b1c", k: [0, 0.8, 0, 0.9] };
export const dye = (c: string, rough = 0.42, chip = 0.35, dust = 0.55): Paint => ({ c, k: [0, rough, chip, dust] });
export const lit = (c: string, power: number): Paint => ({ c, k: [3 + power, 0, 0, 0], wash: 0 });

export type Area = Exclude<keyof typeof atlas, "size">;
export const area = (name: Area, inset = 2): [number, number, number, number] => {
  const [x, y, w, h] = atlas[name], s = atlas.size;
  return [(x + inset) / s, 1 - (y + h - inset) / s, (x + w - inset) / s, 1 - (y + inset) / s];
};
export const HUES = { warm: ["#a51526", "#b52a3a", "#c25060", "#d8d0c2"], pink: ["#b83c6c", "#cc7694", "#dccbce", "#a02452"], mixed: ["#6d2f86", "#d9cfd6", "#a8306a", "#8a58a8", "#d8d0c2"], gold: ["#d69a1c", "#dcb43a", "#c66f1c"] };
export type Hue = keyof typeof HUES;
const [SIDE, FACE, DIR, P, N] = [new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3(), new T.Vector3()];

export class Kit {
  ware = new Soup(); print = new Soup(); leaf = new Soup();
  constructor(fine = 1) { this.ware.fine = this.print.fine = this.leaf.fine = fine; }
  get all() { return [this.ware, this.print, this.leaf]; }
  put(x: number, y: number, z: number, yaw: number, make: () => void, tilt: V = [0, 0, 0], scale = 1) {
    const old = this.all.map((s) => s.m);
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(tilt[0], yaw + tilt[1], tilt[2], "YXZ")), new T.Vector3(scale, scale, scale));
    this.all.forEach((s, j) => (s.m = old[j].clone().multiply(m)));
    make();
    this.all.forEach((s, j) => (s.m = old[j]));
  }
  stamp(o: Kit, x: number, y: number, z: number, yaw: number, lean = 0) {
    const m = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(lean, yaw, lean * 0.6, "YXZ")), new T.Vector3(1, 1, 1));
    this.all.forEach((s, j) => s.stamp(o.all[j], m));
  }
  cloth(name: Area | [number, number, number, number], f: (u: number, v: number) => V, nu = 4, nv = 4, flex: (u: number, v: number) => number = () => 0, thin = 1, rough = 0.85) {
    const ph = this.print.r() * 6;
    this.print.paint({ c: "#ffffff", wash: 0.05 });
    this.print.sheet(f, typeof name === "string" ? area(name) : name, nu, nv, (u, v) => [flex(u, v), ph, rough, thin]);
  }
  panel(name: Area, at: V, w: number, h: number, yaw = 0, tilt = 0) {
    this.put(at[0], at[1], at[2], yaw, () => this.cloth(name, (u, v) => [(u - 0.5) * w, (v - 0.5) * h, 0], 1, 1, () => 0, 0, 0.5), [tilt, 0, 0]);
  }
  spray(o: { at: T.Vector3; dir: T.Vector3; out: T.Vector3; size: number; cell: number; tint: string; ao: number }) {
    const s = this.leaf, { r } = s;
    DIR.copy(o.dir).normalize();
    FACE.copy(o.out).addScaledVector(DIR, -o.out.dot(DIR)).normalize();
    SIDE.crossVectors(DIR, FACE).normalize();
    const [cx, cy] = [(o.cell % 4) / 4, Math.floor(o.cell / 4) / 4], pad = 0.004, flip = r() < 0.5, phase = r() * 6.28;
    s.tint.set(o.tint).multiplyScalar(0.82 + r() * 0.36);
    const id = [0, 1].map((v) => [0, 1].map((u) => {
      P.copy(o.at).addScaledVector(DIR, v * o.size).addScaledVector(SIDE, (u - 0.5) * o.size).addScaledVector(FACE, -v * 0.2 * o.size);
      N.copy(FACE).addScaledVector(SIDE, (u - 0.5) * 0.7).multiplyScalar(0.4).addScaledVector(o.out, 0.6).normalize();
      return s.v(P, N, cx + pad + (flip ? 1 - u : u) * (0.25 - pad * 2), 1 - (cy + pad + (1 - v) * (0.25 - pad * 2)), s.tint, [o.ao, 0.2 + 0.3 * v, phase, 0.5]);
    }));
    s.i.push(id[0][0], id[0][1], id[1][1], id[0][0], id[1][1], id[1][0]);
  }
  flower(at: T.Vector3, face: T.Vector3, size: number, tint: string) {
    const s = this.ware, a = new T.Vector3(1, 0.3, 0.2).cross(face).normalize(), b = new T.Vector3().crossVectors(face, a), spin = s.r() * 6, fine = s.fine === 1, n = fine ? 5 : 3;
    const c = new T.Color(tint).multiplyScalar(0.75 + s.r() * 0.45), deep = c.clone().multiplyScalar(0.4), dim = c.clone().multiplyScalar(0.72), pale = c.clone().lerp(new T.Color("#efe4dc"), 0.22), k = [0, 0.8, 0, 0];
    const at2 = (t: number, l: number, up: number, tone: T.Color) => s.v(P.copy(at).addScaledVector(a, Math.cos(t) * l).addScaledVector(b, Math.sin(t) * l).addScaledVector(face, up), N.copy(face).addScaledVector(a, -Math.cos(t) * 0.35).addScaledVector(b, -Math.sin(t) * 0.35).normalize(), 0, 0, tone, k), m = s.v(P.copy(at), face, 0, 0, deep, k);
    const notch = Array.from({ length: n }, (_, j) => at2(spin + ((j - 0.5) / n) * 6.283, size * 0.8, size * 0.3, dim));
    for (let j = 0; j < n; j++) {
      const t = spin + (j / n) * 6.283, l = size * (1 + s.r() * 0.35), droop = size * (0.2 + s.r() * 0.35);
      if (fine) { const e = [-0.46, 0.46].map((q) => at2(t + q, l, droop, pale)); s.tri(m, notch[j], e[0]); s.tri(m, e[0], e[1]); s.tri(m, e[1], notch[(j + 1) % n]); }
      else { const e = at2(t, l, droop, c); s.tri(m, notch[j], e); s.tri(m, e, notch[(j + 1) % n]); }
    }
  }
  bloom(at: V, r: number, green: number, flowers: number, hue: Hue, squash = 0.86, trail = 0) {
    if (this.ware.fine < 1) flowers = Math.round(flowers * (this.ware.mid ? 0.6 : 0.35));
    const q = this.leaf.r, big = this.ware.mid ? 1.3 : this.ware.fine < 1 ? 1.7 : 1, c = v3(at), hues = HUES[hue], spot = (j: number, n: number) => { const y = 1 - (1.85 * (j + 0.5)) / n, a = j * 2.39996 + q() * 0.5, e = Math.sqrt(Math.max(0, 1 - y * y)); return new T.Vector3(Math.cos(a) * e, y, Math.sin(a) * e).normalize(); };
    this.ware.paint({ c: "#10180b", k: [0, 1, 0, 0] }).ball(r * 0.86, at, 9, squash);
    for (let j = 0; j < green; j++) { const n = spot(j, green), dir = n.clone().multiplyScalar(0.5).add(new T.Vector3(q() - 0.5, q() * 0.6 - 0.35, q() - 0.5)).normalize(), p = n.clone().multiplyScalar(r * (0.8 + q() * 0.12)); p.y *= squash; this.spray({ at: p.add(c), dir, out: n, size: r * (0.32 + q() * 0.2), cell: j % 5 === 4 ? 8 + (j % 2) : 6 + (j % 2), tint: ["#9aa884", "#7f9070", "#b2bb92"][j % 3], ao: 0.6 + q() * 0.4 }); }
    for (let j = 0; j < trail; j++) { const a = q() * 6.283, d = new T.Vector3(Math.cos(a), 0, Math.sin(a)); this.spray({ at: d.clone().multiplyScalar(r * 0.7).add(c).add(P.set(0, -r * 0.5, 0)), dir: d.clone().multiplyScalar(0.3).add(new T.Vector3(0, -1, 0)), out: d, size: r * (0.5 + q() * 0.4), cell: 8 + (j % 2), tint: "#8b9c78", ao: 0.7 }); }
    for (let j = 0; j < flowers; j++) { const n = spot(j, flowers), p = n.clone().multiplyScalar(r * (1.1 + q() * 0.14)); p.y *= squash; this.flower(p.add(c), n.add(new T.Vector3(q() - 0.5, q() * 0.5 - 0.1, q() - 0.5).multiplyScalar(0.6)).normalize(), r * (0.12 + q() * 0.06) * big, hues[Math.floor(q() ** 1.25 * hues.length)]); }
  }
}
