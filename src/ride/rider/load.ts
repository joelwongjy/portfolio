import * as T from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

import type { Ctx } from "../../core/types";

type Span = [at: number, bytes: number];
type Sheet = { verts: number; index: number; uv: number; f: Span; p: Span; u: Span; x: Span; j: Span; w: Span; n?: Span; mp?: Span[]; mn?: Span[] };
export type PoseName = "sit" | "leanL" | "leanR" | "rush" | "brake" | "wave" | "stand" | "reach";
type Grip = { at: number[]; quat: number[] };
export type Rig = {
  names: string[]; up: number[]; head: number[][]; step: number[][]; poses: Record<PoseName, { root: number[]; quats: number[][] }>;
  hands: Record<"L" | "R", Grip>; feet: Record<"L" | "R", Grip>; elbows: Record<PoseName, [number[], number[]]>;
  stem: [number[], number[]]; rake: number; steer: number; axles: number[][]; extra: Record<string, number>; tiller: Record<string, number[][]>;
};
export type Shapes = Record<"cloth" | "skin" | "hair" | "hard" | "bars" | "load", T.BufferGeometry>;
export type Drape = { place: T.DataTexture; turn: T.DataTexture; wide: number; rows: number };
export const ROW = 1024;

// One file holds every mesh of the rider and the scooter; tools/ride-rider/pack.mjs writes it.
export const load = async (ctx: Ctx, url: string) => {
  const [data] = await Promise.all([ctx.bin(url), MeshoptDecoder.ready]), size = new DataView(data).getUint32(4, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 8, size))) as { poses: PoseName[]; rig: Rig; meshes: Record<keyof Shapes, Sheet> }, base = 8 + size;
  const read = ([at, bytes]: Span, count: number, stride: number) => { const out = new Uint8Array(count * stride); MeshoptDecoder.decodeVertexBuffer(out, count, stride, new Uint8Array(data, base + at, bytes)); return out; };
  const shapes = {} as Shapes;
  let drape!: Drape;
  for (const [name, m] of Object.entries(head.meshes) as [keyof Shapes, Sheet][]) {
    const g = new T.BufferGeometry(), index = new Uint8Array(m.index * 4), add = (n: string, a: T.TypedArray, k: number, unit = false) => g.setAttribute(n, new T.BufferAttribute(a, k, unit));
    MeshoptDecoder.decodeIndexBuffer(index, m.index, 4, new Uint8Array(data, base + m.f[0], m.f[1]));
    g.setIndex(new T.BufferAttribute(new Uint32Array(index.buffer), 1));
    add("position", new Int16Array(read(m.p, m.verts, 8).buffer), 4); g.setAttribute("spot", g.getAttribute("position"));
    add("uv", new Uint16Array(read(m.u, m.verts, 4).buffer), 2, true);
    add("aux", read(m.x, m.verts, 4), 4, true); add("joint", read(m.j, m.verts, 4), 4); add("weight", read(m.w, m.verts, 4), 4, true);
    if (m.n) add("normal", new Int16Array(read(m.n, m.verts, 4).buffer), 2, true);
    if (m.mp && m.mn) {
      const rows = Math.ceil(m.verts / ROW), n = m.mp.length, place = new Int16Array(ROW * rows * n * 4), turn = new Uint8Array(ROW * rows * n * 4);
      m.mp.forEach((s, k) => place.set(new Int16Array(read(s, m.verts, 8).buffer), ROW * rows * k * 4));
      m.mn.forEach((s, k) => turn.set(read(s, m.verts, 4), ROW * rows * k * 4));
      const a = new T.DataTexture(place, ROW, rows * n, T.RGBAIntegerFormat, T.ShortType), b = new T.DataTexture(turn, ROW, rows * n);
      a.internalFormat = "RGBA16I";
      a.needsUpdate = b.needsUpdate = true;
      drape = { place: a, turn: b, wide: ROW, rows };
      add("normal", new Int16Array(m.verts * 2), 2, true);
    }
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    shapes[name] = g;
  }
  return { shapes, drape, rig: head.rig, poses: head.poses };
};
