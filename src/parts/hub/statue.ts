import * as T from "three";

import type { Ctx } from "../../core/types";
import { picker } from "./lod";
import { IRON, lit, type Kit } from "./kit";
import { BUFF, courses, Path, type Rock } from "./rock";
import { Soup } from "./soup";

export const CENTRE: [number, number] = [-0.25, -172];
const HIGH = 1.36;

const mend = (p: Float32Array, n: Int8Array, i: Uint16Array) => {
  const sum = new Map<number, T.Vector3>(), [a, b, c] = [new T.Vector3(), new T.Vector3(), new T.Vector3()];
  for (let j = 0; j < n.length; j += 3) if (Math.hypot(n[j], n[j + 1], n[j + 2]) < 40) sum.set(j / 3, new T.Vector3());
  for (let j = 0; j < i.length; j += 3) {
    if (!sum.has(i[j]) && !sum.has(i[j + 1]) && !sum.has(i[j + 2])) continue;
    a.fromArray(p, i[j] * 3); b.fromArray(p, i[j + 1] * 3).sub(a); c.fromArray(p, i[j + 2] * 3).sub(a); b.cross(c);
    for (const k of [0, 1, 2]) sum.get(i[j + k])?.add(b);
  }
  for (const [j, v] of sum) n.set((v.lengthSq() > 0 ? v.normalize() : v.set(0, 1, 0)).toArray().map((e) => Math.round(e * 127)), j * 3);
};

export const buildStatue = async (ctx: Ctx, k: Kit, rock: Rock, material: T.Material, ground: number) => {
  const [data, plain] = await Promise.all([ctx.bin("hub/statue.bin"), ctx.bin("hub/statue-far.bin")]), rough = new Uint16Array(plain), head = new DataView(data), [n, m] = [head.getUint32(0, true), head.getUint32(4, true)];
  const at = new Int16Array(data, 8, n * 3), idx = new Uint16Array(data, 8 + n * 6, m), nor = new Int8Array(data, 8 + n * 6 + m * 2, n * 3), tone = new Uint8Array(data, 8 + n * 9 + m * 2, n * 2);
  const s = new Soup(), brown = { c: "#ffffff", k: [0.82, 0, 0, 0] as [number, number, number, number] }, worn = { c: "#ffffff", k: [0.95, 0.7, 0, 0] as [number, number, number, number] };
  s.paint(brown).turn([[0.92, -0.05], [0.92, 0.0], [0.9, 0.012], [0.001, 0.02]], [0, 0, 0], 40);
  s.box([0.44, 0.36, 0.42], [0.14, 0.2, 0.2], 0.008);
  for (const z of [-0.02, 0.42]) for (const y of [0.1, 0.2, 0.3]) s.box([0.45, 0.075, 0.012], [0.14, y + 0.02, z], 0.004);
  s.paint(worn).box([0.47, 0.03, 0.45], [0.14, 0.405, 0.2], 0.008);
  s.paint(brown).turn([[0.13, 0], [0.13, 0.05], [0.095, 0.08], [0.085, 0.3], [0.1, 0.32], [0.06, 0.38], [0.045, 0.42], [0.036, 1.55], [0.055, 1.57], [0.055, 1.6], [0.04, 1.62], [0.05, 1.68], [0.09, 1.73], [0.1, 1.76], [0.03, 1.77]], [0.6, 0.01, 0.12], 16);
  const [lx, lz, b, q] = [0.6, 0.12, 1.77, Math.PI / 4];
  for (let j = 0; j < 4; j++) { const a = (j * Math.PI) / 2 + q, [c, d] = [Math.cos(a), Math.sin(a)]; s.tube([[lx + c * 0.1, b, lz + d * 0.1], [lx + c * 0.165, b + 0.36, lz + d * 0.165]], 0.011, 5); s.ball(0.018, [lx + c * 0.19, b + 0.4, lz + d * 0.19], 6); }
  s.turn([[0.15, b + 0.35], [0.2, b + 0.36], [0.2, b + 0.385], [0.13, b + 0.45], [0.07, b + 0.53], [0.04, b + 0.55], [0.045, b + 0.6], [0.02, b + 0.62], [0.03, b + 0.65], [0.001, b + 0.71]], [lx, 0, lz], 4, { phase: q, sharp: 0.3 });
  s.tube([[-0.665, 0.02, 0.16], [-0.64, 1.2, 0.2], [-0.612, 2.62, 0.245]], 0.0135, 7);
  s.tube([[-0.612, 2.6, 0.245], [-0.606, 2.7, 0.247], [-0.56, 2.76, 0.25], [-0.53, 2.7, 0.25]], 0.009, 5, 8);
  s.paint(worn).tube([[0.245, 1.6, 0.215], [0.29, 1.745, 0.215], [0.36, 1.875, 0.2], [0.47, 1.965, 0.165]], 0.0085, 6, 10);
  k.put(CENTRE[0], ground + HIGH, CENTRE[1], 0, () => {
    k.ware.paint(lit("#e8c98c", 0.55)).turn([[0.085, b + 0.01], [0.145, b + 0.35]], [lx, 0, lz], 4, { phase: q, sharp: 0.2 });
    k.ware.paint(lit("#ffd58c", 3)).turn([[0.001, b + 0.06], [0.024, b + 0.12], [0.018, b + 0.17], [0.001, b + 0.23]], [lx, 0, lz], 8);
  });
  const verts = n + s.p.length / 3, p = new Float32Array(verts * 3), nn = new Int8Array(verts * 3), t = new Uint8Array(verts * 2), i = new Uint16Array(m + s.i.length);
  for (let j = 0; j < n * 3; j++) p[j] = at[j] / 8000 + (j % 3 === 1 ? 0.02 : 0);
  p.set(s.p, n * 3); nn.set(nor); nn.set(s.n.map((v) => Math.round(v * 127)), n * 3); t.set(tone);
  for (let j = 0; j < s.p.length / 3; j++) { t[(n + j) * 2] = s.k[j * 4] * 255; t[(n + j) * 2 + 1] = s.k[j * 4 + 1] * 255; }
  i.set(idx); i.set(s.i.map((v) => v + n), m);
  mend(p, nn, i);
  const g = new T.BufferGeometry();
  g.setAttribute("position", new T.BufferAttribute(p, 3)); g.setAttribute("normal", new T.BufferAttribute(nn, 3, true)); g.setAttribute("tone", new T.BufferAttribute(t, 2, true));
  const list = [...i, ...rough], lod = picker(g, list, [{ x: 0, z: 0, r: 0, levels: [[0, m], [i.length, rough.length]] }, { x: 0, z: 0, r: 0, levels: [[m, s.i.length]] }], [17]);
  const mesh = new T.Mesh(g, material);
  mesh.name = "bronze"; mesh.position.set(CENTRE[0], ground + HIGH, CENTRE[1]); mesh.castShadow = mesh.receiveShadow = true;

  const circle = (r: number) => new Path(Array.from({ length: 41 }, (_, j): [number, number] => { const a = (j / 40) * Math.PI * 2; return [CENTRE[0] + Math.cos(a) * r, CENTRE[1] + Math.sin(a) * r]; }));
  const buff = (c: number) => rock.paint({ c: BUFF[c], kind: 1, rough: 0.8, vary: 0.05 });
  const spot: [number, number, number] = [CENTRE[0], ground, CENTRE[1]];
  buff(1).turn([[1.5, -0.1], [1.5, 0.16], [1.47, 0.19], [1.3, 0.2]], spot, 40);
  buff(0).turn([[1.3, 0.19], [1.3, 0.34], [1.26, 0.37], [1.14, 0.4], [1.1, 0.44]], spot, 40);
  courses(rock, circle(1.06), { off: 0, out: -1, top: () => ground + 1.12, low: () => ground + 0.42, tall: 0.35, long: 0.62, plain: true });
  buff(2).turn([[1.05, 1.1], [1.13, 1.13], [1.2, 1.18], [1.22, 1.22], [1.22, 1.29], [1.19, 1.33], [1.1, 1.345], [0.001, HIGH - 0.012]], spot, 40);
  k.put(CENTRE[0], ground + 0.77, CENTRE[1] + 1.105, 0, () => { k.ware.paint(IRON).box([0.72, 0.55, 0.03], [0, 0, -0.012], 0.008); k.panel("plaque", [0, 0, 0.006], 0.68, 0.51); });
  return { mesh, pick: (x: number, z: number) => lod.pick(x - CENTRE[0], z - CENTRE[1]) };
};
