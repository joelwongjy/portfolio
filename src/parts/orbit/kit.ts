import * as T from "three";

import { fill } from "../../core/tools";
import type { P } from "../../core/plan";
import { type Look, Soup, type V } from "../moat/kit";

export type { V } from "../moat/kit";
export type Coat = Look & { metal?: number; grime?: number };
export const PLAIN = 0, BRUSHED = 1, HIDE = 2, PRINT = 3, LAMP = 4, SLAB = 5, RUBBER = 6;

export class Shape extends Soup {
  private more: number[] = [];
  coat(look: Coat) { return this.paint({ vary: 0.05, ...look }); }
  mesh(...a: Parameters<Soup["mesh"]>) {
    super.mesh(...a);
    const { metal = 0, grime = 0.2 } = this.look as Coat;
    for (let i = 0; i < a[0].length; i++) this.more.push(metal, grime);
  }
  print(rect: number[], at: V, w: number, h: number, yaw = 0, pitch = 0) {
    const [u0, v0, u1, v1] = rect;
    this.put(...at, yaw, () => this.sheet([-1, 1], [-1, 1], (u, v) => [(u * w) / 2, (v * h) / 2, 0], { uv: (u, v) => [u < 0 ? u0 : u1, v < 0 ? v0 : v1] }), pitch);
  }
  disc(rect: number[], r: number, y: number, n = 28) {
    const [u0, v0, u1, v1] = rect, pts: V[] = [[0, y, 0]], uv: P[] = [[(u0 + u1) / 2, (v0 + v1) / 2]], tris: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, [c, s] = [Math.cos(a), Math.sin(a)];
      pts.push([c * r, y, -s * r]);
      uv.push([u0 + ((c + 1) / 2) * (u1 - u0), v0 + ((s + 1) / 2) * (v1 - v0)]);
      tris.push(0, i + 1, ((i + 1) % n) + 1);
    }
    this.mesh(pts, uv, tris);
  }
  bead(x: number, y: number, z: number, r: number, n: V, tall = 0.55) {
    const up = new T.Vector3(...n).normalize(), a = new T.Vector3(up.y, up.z, up.x).cross(up).normalize(), b = up.clone().cross(a), pts: V[] = [];
    for (let i = 0; i < 6; i++) {
      const [c, s] = [Math.cos((i * Math.PI) / 3) * r, Math.sin((i * Math.PI) / 3) * r];
      pts.push([x + a.x * c + b.x * s, y + a.y * c + b.y * s, z + a.z * c + b.z * s]);
    }
    pts.push([x + up.x * r * tall, y + up.y * r * tall, z + up.z * r * tall]);
    this.mesh(pts, [], [0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0, 6]);
  }
  ball(x: number, y: number, z: number, r: number, n = 14) { this.turn(Array.from({ length: 9 }, (_, i): P => { const a = (i / 8 - 0.5) * Math.PI; return [Math.max(0, Math.cos(a) * r), Math.sin(a) * r]; }), [x, y, z], n); }
  screw(at: V, r: number) {
    const old = this.look;
    this.turn([[r, 0], [r, r * 0.35], [r * 0.8, r * 0.55], [0, r * 0.6]], at, 10);
    this.coat({ c: "#15130f", rough: 0.8 }).box(at[0], at[1] + r * 0.6, at[2], r * 1.5, r * 0.08, r * 0.28);
    this.look = old;
  }
  loop(pts: V[], section: (i: number, a: number) => P, sides: number, up: (i: number) => V) {
    const n = pts.length, d = new T.Vector3(), o = new T.Vector3(), s = new T.Vector3();
    this.sheet(Array.from({ length: sides + 1 }, (_, i) => i), Array.from({ length: n + 1 }, (_, i) => i), (u, v) => {
      const i = v % n, [a, b, c] = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n]];
      d.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]).normalize();
      o.set(...up(i)).addScaledVector(d, -o.dot(d)).normalize();
      s.crossVectors(d, o);
      const [x, y] = section(i, ((u % sides) / sides) * Math.PI * 2);
      return [b[0] + s.x * x + o.x * y, b[1] + s.y * x + o.y * y, b[2] + s.z * x + o.z * y];
    }, { ring: true });
  }
  done() {
    const n = this.p.length / 3, g = new T.BufferGeometry(), normal = new Int8Array(n * 4), tone = new Uint8Array(n * 4), finish = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < 3; c++) {
        normal[i * 4 + c] = Math.round(this.n[i * 3 + c] * 127);
        tone[i * 4 + c] = Math.sqrt(Math.min(1, Math.max(0, this.c[i * 3 + c]))) * 255;
      }
      const [, ao, kind, rough] = this.k.slice(i * 4, i * 4 + 4);
      tone[i * 4 + 3] = Math.min(1, Math.max(0, ao)) * 255;
      finish.set([Math.min(1, rough) * 255, this.more[i * 2] * 255, this.more[i * 2 + 1] * 255, kind * 20], i * 4);
    }
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new T.BufferAttribute(normal, 4, true));
    g.setAttribute("tone", new T.BufferAttribute(tone, 4, true));
    g.setAttribute("finish", new T.BufferAttribute(finish, 4, true));
    g.setAttribute("sheet", new T.BufferAttribute(fill(new Uint16Array(this.t.length), (i) => Math.min(1, Math.max(0, this.t[i])) * 65535), 2, true));
    g.setIndex(new T.BufferAttribute(new Uint32Array(this.i), 1));
    return g;
  }
}

export const shape = (make: (s: Shape) => void) => { const s = new Shape(); make(s); return s.done(); };
// for the painted batches, which carry no printing
export const plain = (make: (s: Shape) => void) => { const g = shape(make); g.deleteAttribute("sheet"); return g; };

const ghost = new T.MeshBasicMaterial({ visible: false });

export class Fittings {
  mesh!: T.BatchedMesh;
  list: { name: string; geometry: T.BufferGeometry; object: T.Mesh; id: number; shown: () => boolean }[] = [];
  private grey = new T.Color();
  add(name: string, parent: T.Object3D, geometry: T.BufferGeometry, shown = () => true) {
    const object = new T.Mesh(geometry, ghost);
    object.name = name;
    parent.add(object);
    this.list.push({ name, geometry, object, id: 0, shown });
    return object;
  }
  bake(name: string, material: T.Material) {
    const sum = (f: (g: T.BufferGeometry) => number) => this.list.reduce((a, q) => a + f(q.geometry), 0);
    this.mesh = new T.BatchedMesh(this.list.length, sum((g) => g.attributes.position.count), sum((g) => g.index!.count), material);
    this.mesh.name = name;
    this.mesh.frustumCulled = this.mesh.sortObjects = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    for (const q of this.list) { q.id = this.mesh.addInstance(this.mesh.addGeometry(q.geometry)); this.mesh.setColorAt(q.id, this.grey.setScalar(1)); }
    this.follow();
    return this.mesh;
  }
  glow(object: T.Object3D, v: number) { const q = this.list.find((p) => p.object === object)!; this.mesh.setColorAt(q.id, this.grey.setScalar(v)); }
  follow() {
    for (const q of this.list) {
      const on = q.shown();
      if (this.mesh.getVisibleAt(q.id) !== on) this.mesh.setVisibleAt(q.id, on);
      if (!on) continue;
      q.object.updateWorldMatrix(true, false);
      this.mesh.setMatrixAt(q.id, q.object.matrixWorld);
    }
  }
}
