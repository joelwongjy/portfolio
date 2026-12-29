import * as T from "three";

export type Rgb = [number, number, number];
export type Kind = "stone" | "slate" | "brick" | "clap" | "plain" | "glass" | "gold" | "grass" | "rock";
const KIND: Record<Kind, [number, number, number, number]> = { stone: [255, 0, 0, 0], slate: [0, 255, 0, 0], brick: [0, 0, 255, 0], clap: [0, 0, 0, 255], plain: [0, 0, 0, 0], glass: [255, 255, 255, 0], gold: [0, 255, 255, 255], grass: [255, 0, 0, 255], rock: [255, 255, 0, 0] };
const METRES: Record<Kind, number> = { stone: 3.2, slate: 2.4, brick: 3.4, clap: 1, plain: 3, glass: 1, gold: 1, grass: 3, rock: 5 };
export const hex = (s: string): Rgb => { const c = new T.Color(s); return [c.r, c.g, c.b]; };
export const mul = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
type V = [number, number, number];

export class Kit {
  p: number[] = []; n: number[] = []; t: number[] = []; c: number[] = []; k: number[] = []; i: number[] = [];
  m = new T.Matrix4();
  private v = new T.Vector3();
  private stack: T.Matrix4[] = [];
  at(x: number, y: number, z: number, yaw: number, fn: () => void) {
    this.stack.push(this.m.clone());
    this.m.multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z));
    fn();
    this.m = this.stack.pop()!;
  }
  vert(p: V, n: V, u: number, v: number, c: Rgb, kind: Kind) {
    this.v.set(...p).applyMatrix4(this.m); this.p.push(this.v.x, this.v.y, this.v.z);
    this.v.set(...n).transformDirection(this.m); this.n.push(this.v.x, this.v.y, this.v.z);
    this.t.push(u / METRES[kind], v / METRES[kind]);
    this.c.push(...c); this.k.push(...KIND[kind]);
    return this.p.length / 3 - 1;
  }
  poly(pts: V[], c: Rgb, kind: Kind = "plain", low?: Rgb) {
    const a = new T.Vector3(...pts[0]), b = new T.Vector3(...pts[1]), d = new T.Vector3(...pts[pts.length - 1]);
    const n = b.clone().sub(a).cross(d.clone().sub(a)).normalize(), nn = n.toArray() as V;
    const side = Math.abs(n.y) > 0.95 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0).cross(n).normalize(), up = n.clone().cross(side);
    const e = this.m.elements, slip = (e[12] * 0.37 + e[14] * 0.61) % 7;
    const ids = pts.map((p) => { const q = new T.Vector3(...p); return this.vert(p, nn, q.dot(side) + slip, q.dot(up) + slip, low && p[1] < pts.reduce((s, r) => Math.max(s, r[1]), -1e9) - 1e-3 ? low : c, kind); });
    for (let j = 2; j < ids.length; j++) this.i.push(ids[0], ids[j - 1], ids[j]);
  }
  box(x: number, y: number, z: number, w: number, h: number, d: number, c: Rgb, kind: Kind = "plain", under = false) {
    const [a, b, e, f, g, k] = [x - w / 2, x + w / 2, y, y + h, z - d / 2, z + d / 2];
    this.poly([[a, e, k], [b, e, k], [b, f, k], [a, f, k]], c, kind);
    this.poly([[b, e, k], [b, e, g], [b, f, g], [b, f, k]], c, kind);
    this.poly([[b, e, g], [a, e, g], [a, f, g], [b, f, g]], c, kind);
    this.poly([[a, e, g], [a, e, k], [a, f, k], [a, f, g]], c, kind);
    this.poly([[a, f, k], [b, f, k], [b, f, g], [a, f, g]], c, kind);
    if (under) this.poly([[a, e, g], [b, e, g], [b, e, k], [a, e, k]], mul(c, 0.7), kind);
  }
  lathe(profile: [number, number][], c: Rgb, kind: Kind, seg = 20, flat = false) {
    for (let j = 0; j < profile.length - 1; j++) {
      const [r0, y0] = profile[j], [r1, y1] = profile[j + 1], run = Math.hypot(r1 - r0, y1 - y0) || 1, ny = (r0 - r1) / run, nr = (y1 - y0) / run;
      for (let s = 0; s < seg; s++) {
        const a = (s / seg) * Math.PI * 2, b = ((s + 1) / seg) * Math.PI * 2, mid = (a + b) / 2;
        const N = (t: number): V => [Math.sin(t) * nr, ny, Math.cos(t) * nr], P = (r: number, y: number, t: number): V => [Math.sin(t) * r, y, Math.cos(t) * r];
        const R = Math.max(r0, r1), y = (h: number) => (Math.abs(y1 - y0) < 1e-3 ? 0 : h);
        const na = flat ? N(mid) : N(a), nb = flat ? N(mid) : N(b), long = kind === "slate" ? run : 0;
        const q = [this.vert(P(r0, y0, a), na, a * R, long ? 0 : y(y0), c, kind), this.vert(P(r0, y0, b), nb, b * R, long ? 0 : y(y0), c, kind), this.vert(P(r1, y1, b), nb, b * R, long || y(y1), c, kind), this.vert(P(r1, y1, a), na, a * R, long || y(y1), c, kind)];
        if (r0 > 1e-4) this.i.push(q[0], q[1], q[2]);
        if (r1 > 1e-4) this.i.push(q[0], q[2], q[3]);
      }
    }
  }
  ring(count: number, r: number, fn: (i: number) => void) { for (let i = 0; i < count; i++) { const a = (i / count) * Math.PI * 2; this.at(Math.sin(a) * r, 0, Math.cos(a) * r, a, () => fn(i)); } }
  geometry() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new T.Int8BufferAttribute(this.n.flatMap((_, i) => (i % 3 ? [] : [Math.round(this.n[i] * 127), Math.round(this.n[i + 1] * 127), Math.round(this.n[i + 2] * 127), 0])), 4, true));
    g.setAttribute("uv", new T.Float32BufferAttribute(this.t, 2));
    g.setAttribute("color", new T.Uint16BufferAttribute(this.c.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 65535)), 3, true));
    g.setAttribute("kind", new T.Uint8BufferAttribute(this.k, 4, true));
    g.setIndex(this.i);
    g.computeBoundingSphere();
    return g;
  }
}

const rough = /* glsl */ `
varying vec4 vKind; varying vec3 vSpot; float farGold, farGlass, farHigh = 0.0, farVeil = 0.0;
uniform sampler2D turfScan;
float farHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float farNoise(vec2 p) { vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(farHash(i), farHash(i + vec2(1.0, 0.0)), f.x), mix(farHash(i + vec2(0.0, 1.0)), farHash(i + 1.0), f.x), f.y); }
float farCloud(vec2 p) { return farNoise(p) * 0.5 + farNoise(p * 2.13 + 7.1) * 0.3 + farNoise(p * 4.37 + 3.7) * 0.2; }
`;

export const farMaterial = (pack: T.Texture, turf?: T.Texture) => {
  const m = new T.MeshStandardMaterial({ map: pack, vertexColors: true, roughness: 0.85 });
  m.onBeforeCompile = (s) => {
    if (turf) s.uniforms.turfScan = { value: turf };
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 kind; varying vec4 vKind; varying vec3 vSpot;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvKind = kind; vSpot = position;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
${rough}`)
      .replace("#include <map_fragment>", /* glsl */ `
        farGlass = step(2.5, dot(vKind.rgb, vec3(1.0))); farGold = step(2.5, dot(vKind.gba, vec3(1.0)));
        float solid = 1.0 - max(farGlass, farGold);
        vec3 scan = texture2D(map, vMapUv).rgb * 2.0, wide = textureLod(map, vMapUv * vec2(0.083, 0.031) + 0.37, 4.0).rgb * 2.0;
        float grit = mix(1.0, dot(scan, vKind.rgb) / max(dot(vKind.rgb, vec3(1.0)), 1e-3), solid * min(1.0, dot(vKind.rgb, vec3(1.0))));
        float lap = fract(vMapUv.y * 7.5);
        grit *= mix(1.0, 0.8 + 0.24 * smoothstep(0.0, 0.25, lap), solid * vKind.a);
        diffuseColor.rgb *= mix(1.0, grit * mix(0.74, 1.14, clamp(wide.r * 1.6 - 1.1, 0.0, 1.0)), solid);
        vec3 stain = mix(vec3(1.0), vec3(0.8, 0.77, 0.72), clamp(wide.b * 2.6 - 2.3, 0.0, 1.0) * solid);
        diffuseColor.rgb *= stain;
        float pix = max(length(fwidth(vSpot)), 1e-4), grass = step(1.5, vKind.r + vKind.a) * (1.0 - farGlass) * (1.0 - farGold), rock = step(1.5, vKind.r + vKind.g) * (1.0 - farGlass) * (1.0 - farGold), stone = vKind.r * solid * (1.0 - grass) * (1.0 - rock);
        if (rock > 0.5) { vec3 q = vSpot; float bed = q.y + q.x * 0.22 - q.z * 0.12, snowy = 1.0 - step(1.25, vColor.r / max(vColor.b, 0.01));
          float a = farCloud(vec2(q.x + q.z, q.y * 0.5) * 0.3), c = farCloud(vec2(q.x - q.z, bed * 1.3) * 0.8), d = farCloud(vec2(q.x * 0.8 + q.z, bed * 2.2) * 2.1 + 4.0), crack = smoothstep(0.42, 0.5, c) * smoothstep(0.58, 0.5, c);
          float w = snowy * smoothstep(0.42, 0.56, smoothstep(0.1, 0.9, dot(vColor.rgb, vec3(0.3333))) + (c - 0.5) * 0.7 + (d - 0.5) * 0.5);
          vec3 bare = mix(vColor.rgb, mix(vec3(0.115, 0.11, 0.108), vec3(0.21, 0.185, 0.16), smoothstep(0.35, 0.65, a)), snowy) * mix(0.5, 1.45, smoothstep(0.2, 0.8, d)) * (1.0 - 0.45 * crack);
          diffuseColor.rgb = mix(bare, vec3(0.8, 0.83, 0.87) * mix(0.88, 1.04, a), w) / max(vColor.rgb, vec3(0.02)); farHigh = (c * 0.45 + d * 0.3) * (1.0 - w * 0.75); farVeil = snowy * 0.3; }
        if (stone > 0.5) {
          vec2 s = vec2(vMapUv.x * 3.2, vMapUv.y * 3.2);
          float row = floor(s.y / 0.42), seen = clamp(1.4 - pix / 0.3, 0.0, 1.0);
          vec2 cell = vec2(s.x / 0.86 + farHash(vec2(row, 3.0)), s.y / 0.42), edge = abs(fract(cell) - 0.5);
          float pick = farHash(floor(cell)), joint = max(smoothstep(0.47, 0.5, edge.x), smoothstep(0.43, 0.5, edge.y));
          diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.76, 0.77, 0.8), vec3(1.16, 1.1, 1.0), pick) * (1.0 - 0.34 * joint), seen);
          float patches = farCloud(s * 0.21 + 11.0), run = farCloud(vec2(s.x * 1.3, vSpot.y * 0.13));
          diffuseColor.rgb *= mix(vec3(0.78, 0.76, 0.74), vec3(1.12, 1.08, 1.0), smoothstep(0.28, 0.68, patches));
          diffuseColor.rgb *= mix(vec3(1.0), vec3(0.66, 0.67, 0.66), smoothstep(0.52, 0.74, run) * 0.75);
          diffuseColor.rgb *= mix(vec3(0.7, 0.72, 0.62), vec3(1.0), smoothstep(1.0, 4.2, vSpot.y + farNoise(s * 0.8) * 1.6));
          farHigh = (scan.r * 0.035 - joint * 0.03) * seen;
        }
        vec2 turfX = dFdx(vSpot.xz), turfY = dFdy(vSpot.xz);
        if (grass > 0.5) {
          // a mown bank: scanned turf at two sizes, turned against each other so that no tile shows, with clover, dry patches and bare earth on the steep
          vec2 s = vSpot.xz;
          float big = farCloud(s * 0.045), mid = farCloud(s * 0.31 + 5.0), tuft = farCloud(mat2(0.8, 0.6, -0.6, 0.8) * s * 2.3 + 9.0);
          mat2 swing = mat2(0.829, 0.559, -0.559, 0.829);
          vec3 a = textureGrad(turfScan, s / 1.9, turfX / 1.9, turfY / 1.9).rgb, b = textureGrad(turfScan, swing * s / 5.3, swing * turfX / 5.3, swing * turfY / 5.3).rgb;
          vec3 blade = mix(a, b, 0.42) * vec3(3.74, 2.78, 6.36); blade *= blade;
          float lawn = smoothstep(-0.03, 0.02, vColor.g - vColor.r), near = clamp(1.5 - pix / 0.12, 0.0, 1.0), hue = blade.g;
          vec3 turf = blade * mix(vec3(0.72, 0.84, 0.66), vec3(1.18, 1.10, 0.92), smoothstep(0.32, 0.66, big)) * mix(0.74, 1.2, smoothstep(0.28, 0.72, mid)) * mix(0.8, 1.14, smoothstep(0.3, 0.7, tuft));
          turf = mix(turf, turf * vec3(1.42, 1.12, 0.72), 0.75 * smoothstep(0.56, 0.74, farCloud(s * 0.17 + 21.0)));
          float bare = smoothstep(0.60, 0.70, tuft * 0.55 + mid * 0.5 + (1.0 - hue) * 0.12);
          vec3 earth = vec3(0.115, 0.082, 0.052) * mix(0.8, 1.35, hue * 0.7);
          diffuseColor.rgb = mix(mix(vec3(mix(0.82, 1.16, mid)), turf * vec3(1.0, 0.92, 0.9), lawn), earth / max(vColor.rgb, vec3(0.02)), bare * lawn * 0.8);
          farHigh = (hue * 0.030 + tuft * 0.16 * near) * lawn;
        }`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(mix(roughness, 0.62, vKind.g), 0.12, farGlass); roughnessFactor = mix(roughnessFactor, 0.32, farGold);")
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), a = cross(py, normal), b = cross(normal, px); float det = dot(px, a); vec3 bend = sign(det) * (dFdx(farHigh) * a + dFdy(farHigh) * b); normal = normalize(abs(det) * normal - bend); }`)
      .replace("#include <fog_fragment>", "#include <fog_fragment>\n#ifdef USE_FOG\ngl_FragColor.rgb = mix(gl_FragColor.rgb, fogTint, farVeil);\n#endif")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = farGold;");
  };
  return m;
};
