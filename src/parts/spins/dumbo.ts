import { file } from "../../core/files";
import * as T from "three";

import { DARK, type Shape, shape, type V } from "./kit";

export type Coat = { cloth: string; hat: string };
export const CLOTH: Coat[] = [
  { cloth: "#c3b2d8", hat: "#6b5199" }, { cloth: "#6aa865", hat: "#3f8a4c" }, { cloth: "#dda6b2", hat: "#bd5470" }, { cloth: "#d9b04a", hat: "#cf9530" },
  { cloth: "#5aa9ac", hat: "#2f868d" }, { cloth: "#d27a6c", hat: "#b5423b" }, { cloth: "#93b1d8", hat: "#4a67ae" }, { cloth: "#dfab86", hat: "#cf7d46" },
];
export const EYE: V = [0, 1.32, 0.5], STICK: V = [0, 0.62, -0.04];
type Look = [hue: string, rough: number, dust: number];
const PLAIN: Record<number, Look> = {
  0: ["#6c7e9d", 0.17, 0.08], 4: ["#efe9dc", 0.5, 0.2], 5: ["#e9e4d8", 0.35, 0.1], 6: ["#f2f3f1", 0.1, 0], 7: ["#3f8fd0", 0.1, 0], 8: ["#0e1014", 0.08, 0], 9: ["#c0606a", 0.35, 0], 10: ["#20232b", 0.4, 0],
};
type Baked = { name: string; at: number; count: number; faces: number };
export type Cast = { data: ArrayBuffer; parts: Record<string, Baked> };
export const cast = async (): Promise<Cast> => {
  const data = await (await fetch(file("spins/dumbo.bin"))).arrayBuffer(), size = new DataView(data).getUint32(0, true);
  const list = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size))) as Record<string, [number, number, number]>;
  return { data, parts: Object.fromEntries(Object.entries(list).map(([name, [at, count, faces]]) => [name, { name, at: at + 4 + size, count, faces }])) };
};
const pour = (s: Shape, { data, parts }: Cast, name: string, looks: Record<number, Look>) => {
  const { at, count, faces } = parts[name], p = new Int16Array(data, at, count * 4), q = new Int8Array(data, at + count * 8, count * 4), x = new Uint16Array(data, at + count * 12, faces), base = s.p.length / 3;
  const tints = Object.fromEntries(Object.entries(looks).map(([k, [c, rough, dust]]) => [k, { c: new T.Color(c), k: [0, rough, 0, dust] }]));
  for (let i = 0; i < count; i++) {
    const [a, b, c] = [p[i * 4] / 16000, p[i * 4 + 1] / 16000, p[i * 4 + 2] / 16000], [l, m, n] = [q[i * 4] / 127, q[i * 4 + 1] / 127, q[i * 4 + 2] / 127], look = tints[q[i * 4 + 3]], side = Math.abs(l) > 0.6;
    s.p.push(a, b, c); s.n.push(l, m, n); s.u.push(side ? c : a, Math.abs(m) > 0.7 ? c : b); s.c.push(look.c.r, look.c.g, look.c.b); s.k.push(...look.k);
  }
  for (let i = 0; i < faces; i++) s.i.push(x[i] + base);
};
export const elephant = (from: Cast, q = 1) => shape((s) => {
  pour(s, from, q < 1 ? "body.far" : "body.fine", PLAIN);
  s.matt("#24407e", 0.85);
  const k = [...s.kind];
  s.sheet((u, v) => { const a = -u * Math.PI * 2, b = v * Math.PI, r = 1 + 0.04 * Math.sin(a * 9 + v * 4); return [-0.68 + Math.sin(a) * Math.sin(b) * 0.19 * r, 0.33 - Math.cos(b) * 0.33, Math.cos(a) * Math.sin(b) * 0.27 * r]; }, [0, 0, 2, 1], 30, 12, () => k);
}, q);
export const saddle = (from: Cast, { cloth, hat }: Coat, q = 1) => shape((s) => {
  const dim = `#${new T.Color(cloth).multiplyScalar(0.62).getHexString()}`;
  pour(s, from, q < 1 ? "dyed.far" : "dyed.fine", { 1: [cloth, 0.24, 0.1], 2: [dim, 0.45, 0.2], 3: [hat, 0.26, 0.1] });
  s.matt(dim, 0.6);
  s.box([0.78, 0.2, 0.42], [0, 0.42, 0.56], 0.05);
  s.box([0.56, 0.5, 0.1], [0, 0.76, 0.72], 0.045, [0.16, 0, 0]);
  s.lacquer(DARK, 0.5).box([0.2, 0.4, 0.14], [0, 0.37, STICK[2]], 0.02);
  s.matt("#20242c", 0.9).box([0.36, 0.012, 0.3], [0, 0.166, 0.2], 0.004);
}, q);
