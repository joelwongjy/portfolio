import * as T from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

import type { Ctx } from "../../core/types";
import { shape } from "../orbit/kit";
import { carve, joined } from "./carve";
import data from "./horse.json";

export const RANKS = 18, ROWS = [8.2, 7.1, 6, 4.9], SIZE = [1, 0.95, 0.88, 0.8], SADDLE = 1.32, RISE = 0.19, TAU = Math.PI * 2;
export const DYES = ["#2f5d4a", "#7a2f2a", "#2c4f6b", "#8a5a1e", "#4a3a5c", "#3d5a2a", "#6b2f45", "#22586a"];
export type Horse = { x: number; z: number; yaw: number; size: number; offset: number; at: number; row: number; level: number };

export const horses: Horse[] = [];
for (let k = 0; k < RANKS - 1; k++) ROWS.forEach((r, row) => {
  const a = ((k + (row % 2) * 0.12) / RANKS) * TAU;
  horses.push({ x: Math.sin(a) * r, z: Math.cos(a) * r, yaw: a - Math.PI / 2, size: SIZE[row], offset: ((row + k * 1.5) % 4) * (Math.PI / 2) + k * 0.4, at: a, row, level: -1 });
});

// numbers past 8 are looked up in the coat of each horse: body, mane, muzzle; the glass stones become brass studs
const KIND: Record<number, number> = { 0: 9, 1: 10, 9: 11 };
const unpack = async (ctx: Ctx) => {
  await MeshoptDecoder.ready;
  const raw = new Uint8Array(await ctx.bin("carousel/horse.bin")), dye = data.palette.map(([c], i) => new T.Color(i === 8 ? "#d2b061" : (c as string)));
  return data.levels.map(({ v, i, at }, level) => {
    const bytes = new Uint8Array(v * 12), index = new Uint8Array(i * 4), view = new DataView(bytes.buffer);
    MeshoptDecoder.decodeVertexBuffer(bytes, v, 12, raw.subarray(at[0], at[0] + at[1]));
    MeshoptDecoder.decodeIndexBuffer(index, i, 4, raw.subarray(at[2], at[2] + at[3]));
    const position = new Float32Array(v * 3), normal = new Int8Array(v * 4), tone = new Uint8Array(v * 4), finish = new Uint8Array(v * 4);
    for (let k = 0; k < v; k++) {
      const o = k * 12, p = bytes[o + 9], c = dye[p], [, rough, metal, kind] = data.palette[p] as [string, number, number, number];
      for (let a = 0; a < 3; a++) { position[k * 3 + a] = data.lo[a] + view.getUint16(o + a * 2, true) * data.sp; normal[k * 4 + a] = view.getInt8(o + 6 + a); }
      tone.set([Math.sqrt(c.r) * 255, Math.sqrt(c.g) * 255, Math.sqrt(c.b) * 255, bytes[o + 10]], k * 4);
      finish.set([rough * 255, metal * 255, 0, (KIND[p] ?? (kind ? kind + 6 : 0)) * 20], k * 4);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(position, 3));
    g.setAttribute("normal", new T.BufferAttribute(normal, 4, true));
    g.setAttribute("tone", new T.BufferAttribute(tone, 4, true));
    g.setAttribute("finish", new T.BufferAttribute(finish, 4, true));
    g.setAttribute("sheet", new T.BufferAttribute(new Uint16Array(v * 2), 2, true));
    g.setIndex(new T.BufferAttribute(new Uint32Array(index.buffer), 1));
    return level < 3 ? joined(g, carve(g, level < 2)) : g;
  });
};

const pole = (sides: number, steps: number) => shape((s) => {
  s.coat({ c: "#d8ac5c", rough: 0.24, metal: 1, vary: 0 });
  const [low, high] = [-1.3, 2.95];
  s.sheet(Array.from({ length: sides + 1 }, (_, i) => i / sides), Array.from({ length: steps + 1 }, (_, i) => i / steps), (u, v) => {
    const y = low + (high - low) * v, twist = steps > 1 && Math.abs(y) > 0.12 ? 1 : 0, a = u * TAU, r = 0.021 + twist * 0.0045 * Math.cos(3 * a - y * 34);
    return [Math.sin(a) * r, y, Math.cos(a) * r];
  }, { ring: true });
});

export class Herd {
  mesh: T.BatchedMesh;
  private ids: number[] = [];
  private poles: number[] = [];
  private bodies: number[];
  private rods: number[];
  private m = new T.Matrix4();
  private eye = new T.Vector3();
  constructor(levels: T.BufferGeometry[], material: T.Material, private low: boolean) {
    const rods = [pole(9, 72), pole(6, 1)], all = [...levels, ...rods], sum = (f: (g: T.BufferGeometry) => number) => all.reduce((a, g) => a + f(g), 0);
    this.mesh = new T.BatchedMesh(horses.length * 2, sum((g) => g.attributes.position.count), sum((g) => g.index!.count), material);
    this.mesh.name = "carousel-horses";
    this.mesh.frustumCulled = this.mesh.sortObjects = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.userData.moves = true;
    this.bodies = levels.map((g) => this.mesh.addGeometry(g));
    this.rods = rods.map((g) => this.mesh.addGeometry(g));
    const dye = new T.Color(), white = new T.Color(1, 1, 1), tack = new T.Vector4();
    horses.forEach((h, i) => {
      this.ids.push(this.mesh.addInstance(this.bodies[3]));
      this.poles.push(this.mesh.addInstance(this.rods[1]));
      dye.set(DYES[(Math.floor(i / 4) * 3 + h.row * 5) % DYES.length]); this.mesh.setColorAt(this.ids[i], tack.set(dye.r, dye.g, dye.b, (Math.floor(i / 4) * 5 + h.row * 3) % 8));
      this.mesh.setColorAt(this.poles[i], white);
    });
    const shadow = this.mesh.onBeforeShadow.bind(this.mesh), draw = this.mesh.onBeforeRender.bind(this.mesh);
    this.mesh.onBeforeShadow = (...q) => { this.detail(true); shadow(...q); };
    this.mesh.onBeforeRender = (...q) => { this.detail(false); draw(...q); };
  }
  private detail(coarse: boolean) {
    horses.forEach((h, i) => {
      const want = this.bodies[coarse ? 3 : h.level], rod = this.rods[!coarse && h.level < 2 ? 0 : 1];
      if (this.mesh.getGeometryIdAt(this.ids[i]) !== want) this.mesh.setGeometryIdAt(this.ids[i], want);
      if (this.mesh.getGeometryIdAt(this.poles[i]) !== rod) this.mesh.setGeometryIdAt(this.poles[i], rod);
    });
  }
  pose(lift: (offset: number) => number, camera: T.Vector3, turn: T.Object3D) {
    const eye = turn.worldToLocal(this.eye.copy(camera)), near = horses.map((h, i) => [Math.hypot(h.x - eye.x, h.z - eye.z), i]).sort((a, b) => a[0] - b[0]);
    near.forEach(([d, i], n) => { horses[i].level = !this.low && n < 1 && d < 3.4 ? 0 : d < (this.low ? 4 : 6.5) && n < 8 ? 1 : d < 34 ? 2 : 3; });
    horses.forEach((h, i) => {
      const y = SADDLE + RISE * lift(h.offset);
      this.m.makeRotationY(h.yaw).setPosition(h.x, y, h.z);
      this.mesh.setMatrixAt(this.poles[i], this.m);
      this.mesh.setMatrixAt(this.ids[i], this.m.scale(this.eye.setScalar(h.size)));
    });
  }
}

export const herd = async (ctx: Ctx, material: T.Material) => new Herd(await unpack(ctx), material, ctx.low);
