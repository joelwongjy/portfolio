import * as T from "three";

import type { Ctx } from "../../core/types";
import { Soup, type V } from "../green/soup";
import { atlas } from "./atlas";

export type P = [number, number];
export type Rect = [number, number, number, number];
export type { V };
export const TAU = Math.PI * 2;
export const DARK = "#1c2126", GOLD = "#a97c36", WHITE = "#efece4", BLUE = "#232c63", VIOLET = "#4b4aa0", STEEL = "#8b939f";

export class Shape extends Soup {
  constructor(public q = 1) { super(); }
  private few(n: number, least: number) { return this.q === 1 ? n : n <= least ? n : Math.max(least, Math.round(n * this.q)); }
  tube(points: Parameters<Soup["tube"]>[0], radius: Parameters<Soup["tube"]>[1], seg = 6, smooth = 0, round = true) {
    const skip = this.q < 1 && !smooth && points.length > 9 ? 2 : 1;
    const pts = skip > 1 ? points.filter((_, i) => i % skip === 0 || i === points.length - 1) : points;
    super.tube(pts, radius, this.few(seg, 3), this.few(smooth, 4), round && this.q === 1);
  }
  turn(...[side, at, seg = 16, o]: Parameters<Soup["turn"]>) { super.turn(side, at, this.few(seg, 6), o); }
  sheet(...[f, uv, nu, nv, flex]: Parameters<Soup["sheet"]>) { super.sheet(f, uv, this.few(nu, 2), this.few(nv, 2), flex); }
  lacquer(c: string, rough = 0.2) { return this.paint({ c, k: [0, rough, 0, 0.12], wash: 0.03 }); }
  matt(c: string, rough = 0.75, wash = 0.08) { return this.paint({ c, k: [0, rough, 0, 0.55], wash }); }
  metal(c: string, rough = 0.32) { return this.paint({ c, k: [1, rough, 0, 0.2], wash: 0.05 }); }
  glow(c: string, power: number, rough = 0.5) { return this.paint({ c, k: [0, rough, 0, 2 + power], wash: 0.04 }); }
  printed(rough = 0.25, glow = 0) { return this.paint({ c: "#ffffff", k: [0, rough, 1, glow ? 2 + glow : 0.1], wash: 0 }); }
  arc(side: P[], a0: number, a1: number, seg: number, uv: Rect = [0, 0, a1 - a0, 1]) {
    const n = side.length - 1, k = [...this.kind];
    this.sheet((u, v) => {
      const a = a0 + (a1 - a0) * u, t = Math.min(n - 1e-6, v * n), i = Math.floor(t), f = t - i, r = side[i][0] + (side[i + 1][0] - side[i][0]) * f;
      return [Math.sin(a) * r, side[i][1] + (side[i + 1][1] - side[i][1]) * f, Math.cos(a) * r];
    }, uv, seg, n, () => k);
  }
  disc(r0: number, r1: number, y: number, seg = 48, a0 = 0, a1 = TAU) { this.arc([[r1, y], [r0, y]], a0, a1, seg); }
  card(at: V, w: number, h: number, rect: Rect, rot: V = [0, 0, 0]) {
    const k = [...this.kind];
    this.at(at[0], at[1], at[2], 0, () => this.sheet((u, v) => [(u - 0.5) * w, (v - 0.5) * h, 0], rect, 1, 1, () => k), 1, rot);
  }
}
export const shape = (make: (s: Shape) => void, q = 1) => { const s = new Shape(q); make(s); return s.build(); };
export const smooth = (pts: P[], n: number): P[] => new T.SplineCurve(pts.map((p) => new T.Vector2(...p))).getPoints(n).map((p) => [p.x, p.y]);

export const coat = (ctx: Ctx) => {
  const m = new T.MeshStandardMaterial({ vertexColors: true, map: atlas(ctx), roughness: 1, metalness: 1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uWear = { value: ctx.tex("green/wear.webp") };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 kind;\nvarying vec4 vKind;").replace("#include <project_vertex>", "#include <project_vertex>\nvKind = kind;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec4 vKind;\nuniform sampler2D uWear;")
      .replace("#include <map_fragment>", `
        vec4 printed = texture2D( map, vMapUv );
        vec3 wide = texture2D( uWear, vMapUv * 0.27 ).rgb;
        vec3 fine = texture2D( uWear, vMapUv * 1.9 ).rgb;
        float flat0 = step( vKind.z, 0.5 );
        diffuseColor.rgb *= mix( printed.rgb, vec3( 1.0 ), flat0 );
      `)
      .replace("#include <roughnessmap_fragment>", `
        float glow = max( vKind.w - 2.0, 0.0 ), dust = vKind.w * step( vKind.w, 1.5 );
        vec3 wear = mix( vec3( 0.33 ), wide * 0.6 + fine * 0.4, flat0 );
        diffuseColor.rgb *= 1.0 + ( wear.g - 0.33 ) * ( 0.05 + dust * 1.0 );
        vec3 upN = inverseTransformDirection( normalize( vNormal ), viewMatrix );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.2, 0.17, 0.14 ), dust * smoothstep( 0.4, 1.0, upN.y ) * ( 0.12 + 0.5 * wear.g ) * 0.6 );
        float roughnessFactor = clamp( vKind.y + ( wear.g - 0.33 ) * 0.4 + dust * 0.1, 0.06, 1.0 );`)
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vKind.x;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * glow;");
  };
  m.customProgramCacheKey = () => "spins-coat";
  return m;
};

export type Item = { shape: T.BufferGeometry; rough?: T.BufferGeometry; at: T.Object3D[] };
export class Crowd {
  mesh: T.BatchedMesh;
  private list: { id: number; from: T.Object3D; fine: number; rough: number }[] = [];
  private lamps = new Map<T.Object3D, number>();
  constructor(items: Item[], material: T.Material, private eye: T.Vector3, private reach: number) {
    const all = items.flatMap((i) => (i.rough ? [i.shape, i.rough] : [i.shape])), n = (f: (g: T.BufferGeometry) => number) => all.reduce((a, g) => a + f(g), 0);
    this.mesh = new T.BatchedMesh(items.reduce((a, i) => a + i.at.length, 0), n((g) => g.attributes.position.count), n((g) => g.index!.count), material);
    for (const i of items) {
      const fine = this.mesh.addGeometry(i.shape), rough = i.rough ? this.mesh.addGeometry(i.rough) : fine;
      for (const from of i.at) { const id = this.mesh.addInstance(fine); this.list.push({ id, from, fine, rough }); this.lamps.set(from, id); }
    }
    this.mesh.name = "spins-moving";
    this.mesh.frustumCulled = false;
    this.mesh.sortObjects = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    this.mesh.userData.moves = true;
    const shadow = this.mesh.onBeforeShadow.bind(this.mesh), draw = this.mesh.onBeforeRender.bind(this.mesh);
    this.mesh.onBeforeShadow = (...a) => { this.detail(3); shadow(...a); };
    this.mesh.onBeforeRender = (...a) => { this.detail(this.reach); draw(...a); };
  }
  private detail(reach: number) {
    for (const { id, from, fine, rough } of this.list) {
      if (fine === rough) continue;
      const e = from.matrixWorld.elements, near = (e[12] - this.eye.x) ** 2 + (e[13] - this.eye.y) ** 2 + (e[14] - this.eye.z) ** 2 < reach * reach, want = near ? fine : rough;
      if (this.mesh.getGeometryIdAt(id) !== want) this.mesh.setGeometryIdAt(id, want);
    }
  }
  follow() { for (const { id, from } of this.list) this.mesh.setMatrixAt(id, from.matrixWorld); }
  shine(o: T.Object3D, v: number) { const id = this.lamps.get(o); if (id !== undefined) this.mesh.setColorAt(id, tint.setScalar(v)); }
}
const tint = new T.Color();

export const node = (parent: T.Object3D, x = 0, y = 0, z = 0, yaw = 0) => { const o = new T.Object3D(); o.position.set(x, y, z); o.rotation.y = yaw; parent.add(o); return o; };
export const touch = (parent: T.Object3D, size: V, at: V = [0, 0, 0]) => {
  const m = new T.Mesh(new T.BoxGeometry(...size));
  m.position.set(...at);
  m.visible = false;
  parent.add(m);
  return m;
};
