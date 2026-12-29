import * as T from "three";

import type { P } from "../../core/plan";
import type { Item } from "./lod";
import type { Poly } from "./shape";

export type Vertex = { y: number; n?: [number, number, number]; u: number; v: number; dir: P; edge?: P; tint: number[] };
export type Sheet = { pos: number[]; nor: number[]; uv: number[]; dir: number[]; edge: number[]; tint: number[]; id: number; items: Item[] };
let count = 0;
export const sheet = (): Sheet => ({ pos: [], nor: [], uv: [], dir: [], edge: [], tint: [], id: count++, items: [] });
export const add = (s: Sheet, x: number, z: number, v: Vertex) => {
  s.pos.push(x, v.y, z); s.nor.push(...(v.n ?? [0, 1, 0])); s.uv.push(v.u, v.v); s.dir.push(v.dir[0], v.dir[1]);
  s.edge.push(...(v.edge ?? [9, 9])); s.tint.push(v.tint[0], v.tint[1], v.tint[2], v.tint[3] ?? 1);
};
export const lay = (s: Sheet, pieces: Poly[], f: (x: number, z: number) => Vertex) => {
  for (const p of pieces) {
    const v = p.map(([x, z]) => f(x, z));
    for (let i = 1; i < p.length - 1; i++) for (const k of [0, i + 1, i]) add(s, p[k][0], p[k][1], v[k]);
  }
};
export const shape = (s: Sheet) => {
  const g = new T.BufferGeometry(), f = (a: number[], n: number) => new T.Float32BufferAttribute(a, n);
  g.setAttribute("position", f(s.pos, 3)); g.setAttribute("normal", f(s.nor, 3)); g.setAttribute("uv", f(s.uv, 2));
  g.setAttribute("aDir", f(s.dir, 2)); g.setAttribute("aEdge", f(s.edge, 2)); g.setAttribute("color", f(s.tint, 4));
  g.computeBoundingSphere();
  return g;
};
export const finish = (g: T.BufferGeometry, material: T.Material, name: string) => {
  const m = new T.Mesh(g, material);
  m.name = `hub-${name}`;
  m.receiveShadow = true;
  m.matrixAutoUpdate = false;
  return m;
};

type Tri = { p: Poly; y: number[]; id: number };
export class Drape {
  private readonly cells = new Map<string, Tri[]>();
  constructor(sheets: Sheet[]) {
    for (const s of sheets) for (let i = 0; i < s.pos.length; i += 9) {
      const q = s.pos, t: Tri = { p: [[q[i], q[i + 2]], [q[i + 6], q[i + 8]], [q[i + 3], q[i + 5]]], y: [q[i + 1], q[i + 7], q[i + 4]], id: s.id };
      const xs = t.p.map((a) => a[0]), zs = t.p.map((a) => a[1]);
      for (let a = Math.floor(Math.min(...xs)); a <= Math.floor(Math.max(...xs)); a++) for (let b = Math.floor(Math.min(...zs)); b <= Math.floor(Math.max(...zs)); b++) {
        const k = `${a},${b}`, l = this.cells.get(k);
        if (l) l.push(t); else this.cells.set(k, [t]);
      }
    }
  }
  over(poly: Poly, on: Sheet[], cut: (p: Poly, c: Poly) => Poly): { p: Poly; y: number[] }[] {
    const seen = new Set<Tri>(), out: { p: Poly; y: number[] }[] = [], ids = on.map((s) => s.id), xs = poly.map((a) => a[0]), zs = poly.map((a) => a[1]);
    for (let a = Math.floor(Math.min(...xs)); a <= Math.floor(Math.max(...xs)); a++) for (let b = Math.floor(Math.min(...zs)); b <= Math.floor(Math.max(...zs)); b++) for (const t of this.cells.get(`${a},${b}`) ?? []) {
      if (seen.has(t) || !ids.includes(t.id)) continue;
      seen.add(t);
      const r = cut(poly, t.p);
      if (!r.length) continue;
      const [A, B, C] = t.p, d = (B[1] - C[1]) * (A[0] - C[0]) + (C[0] - B[0]) * (A[1] - C[1]);
      out.push({ p: r, y: r.map(([x, z]) => { const u = ((B[1] - C[1]) * (x - C[0]) + (C[0] - B[0]) * (z - C[1])) / d, v = ((C[1] - A[1]) * (x - C[0]) + (A[0] - C[0]) * (z - C[1])) / d; return u * t.y[0] + v * t.y[1] + (1 - u - v) * t.y[2]; }) });
    }
    return out;
  }
}
