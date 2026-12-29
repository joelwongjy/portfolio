import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

import { noise, range, Soup, type V } from "../moat/kit";
import { METAL, WET } from "../stations/mats";
import { WATER } from "./plan";
import { sculpt, type Lump } from "./sculpt";

type N3 = [number, number, number];
const hide = (base: string, pale: string, wet: number) => {
  const a = new T.Color(base), b = new T.Color(pale), c = new T.Color();
  return (x: number, y: number, z: number): N3 => { c.copy(a).lerp(b, Math.min(1, Math.max(0, noise(x * 2.3 + 5, y * 2.3, z * 2.3) * 1.5 - 0.35))).multiplyScalar((y < wet ? 0.5 : 1) * (0.86 + 0.28 * noise(x * 11, y * 17, z * 11))); return [c.r, c.g, c.b]; };
};
const both = (l: Lump): Lump[] => [l, { ...l, a: [-l.a[0], l.a[1], l.a[2]], b: l.b && [-l.b[0], l.b[1], l.b[2]] }];
const clean = (g: T.BufferGeometry) => { const o = new T.BufferGeometry(); for (const k of ["position", "normal", "uv", "color", "aKind"]) { const a = g.getAttribute(k) as T.BufferAttribute, f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); o.setAttribute(k, new T.BufferAttribute(f, a.itemSize)); } o.setIndex([...g.index!.array]); return o; };

const elephantBody = () => sculpt([
  { a: [0, 1.62, 0.05], r: [0.7, 0.76, 1.15] }, { a: [0, 1.62, 0.8], r: [0.6, 0.72, 0.62] }, { a: [0, 1.68, -0.65], r: [0.58, 0.72, 0.55] }, { a: [0, 1.95, -0.85], b: [0, 2.05, -1.35], r: 0.46, to: 0.36 },
  ...both({ a: [0.36, 1.25, -0.72], b: [0.35, 0.05, -0.74], r: 0.27, to: 0.21 }), ...both({ a: [0.35, 1.25, 0.95], b: [0.33, 0.62, 0.86], r: 0.32, to: 0.21 }), ...both({ a: [0.33, 0.62, 0.86], b: [0.33, 0.05, 0.98], r: 0.21, to: 0.21 }),
  { a: [0, 1.75, 1.36], b: [0.05, 0.85, 1.5], r: 0.055, to: 0.03 },
], 0.085, 0.22, hide("#6e6358", "#968877", 0.95));
const elephantHead = (trunk: [number, number, number, number][]) => {
  const chain: Lump[] = trunk.slice(1).map((q, i) => ({ a: [trunk[i][0], trunk[i][1], trunk[i][2]], b: [q[0], q[1], q[2]], r: trunk[i][3], to: q[3] }));
  const skin = sculpt([{ a: [0, 0.08, -0.28], r: [0.34, 0.42, 0.42] }, ...both({ a: [0.13, 0.36, -0.24], r: [0.2, 0.2, 0.24] }), { a: [0, -0.28, -0.36], r: [0.17, 0.2, 0.24] }, ...both({ a: [0.17, -0.1, -0.52], b: [0.19, -0.3, -0.66], r: 0.1, to: 0.08 }), ...both({ a: [0.27, 0.12, -0.48], r: [0.07, 0.07, 0.08] }), ...chain], 0.058, 0.13, hide("#6e6358", "#988a7a", -1.25));
  const k = new Soup();
  for (const e of [-1, 1]) {
    k.paint({ c: "#74685d", kind: WET, rough: 0.7, vary: 0 }).sheet(range(7), range(8), (u, v) => {
      const a = -0.55 + v * 3.0, reach = u * (0.62 + 0.16 * Math.sin(v * 3.1) - 0.1 * Math.cos(v * 6)), y = 0.2 + Math.cos(a) * reach * 0.78, out = Math.sin(a) * reach;
      return [e * (0.28 + out * 0.42 + u * 0.05), y - u * v * 0.12, -0.12 + out * 0.78 + 0.05 * Math.sin(u * 5 + v * 7)];
    }, { uv: () => [0, 0], tint: (u, v) => (u > 0.8 && v > 0.3 ? "#8a756a" : "#74685d") });
    k.paint({ c: "#ded3b8", kind: METAL, rough: 0.35, vary: 0 }).tube([[e * 0.19, -0.26, -0.62], [e * 0.23, -0.42, -0.78], [e * 0.22, -0.46, -0.98], [e * 0.19, -0.4, -1.12]], (f) => 0.042 * (1 - f * 0.8), 8, 8);
    k.paint({ c: "#120d0a", kind: METAL, rough: 0.12, vary: 0 }).turn([[0, -0.026], [0.019, -0.018], [0.026, 0], [0.019, 0.018], [0, 0.026]], [e * 0.325, 0.12, -0.51], 8);
  }
  return mergeGeometries([clean(skin), clean(k.geometry())])!;
};
const hippoHead = () => {
  const skin = sculpt([{ a: [0, 0, 0.1], r: [0.3, 0.3, 0.46] }, { a: [0, -0.05, -0.42], r: [0.27, 0.2, 0.36] }, { a: [0, -0.06, -0.68], r: [0.33, 0.21, 0.2] }, ...both({ a: [0.14, 0.1, -0.76], r: [0.075, 0.07, 0.09] }), ...both({ a: [0.19, 0.24, -0.02], r: [0.085, 0.09, 0.1] }), ...both({ a: [0.2, 0.27, 0.27], b: [0.27, 0.39, 0.29], r: 0.055, to: 0.035 }), { a: [0, -0.25, 0.9], r: [0.52, 0.42, 0.95] }], 0.055, 0.11, hide("#38302d", "#5f4a43", -0.12), 0.5);
  const k = new Soup();
  for (const e of [-1, 1]) { k.paint({ c: "#0d0908", kind: METAL, rough: 0.1, vary: 0 }).turn([[0, -0.03], [0.022, -0.02], [0.03, 0], [0.022, 0.02], [0, 0.03]], [e * 0.262, 0.265, -0.045], 8); k.turn([[0.026, 0], [0, 0.004]], [e * 0.14, 0.172, -0.77] as V, 8); }
  return mergeGeometries([clean(skin), clean(k.geometry())])!;
};

export const hides = () => {
  const body = elephantBody(), down = elephantHead([[0, 0, -0.62, 0.21], [0, -0.42, -0.84, 0.16], [0, -0.9, -0.9, 0.12], [0.03, -1.3, -0.84, 0.09], [0.05, -1.55, -0.68, 0.07]]), up = elephantHead([[0, 0, -0.62, 0.21], [0, -0.3, -0.92, 0.16], [0, -0.32, -1.25, 0.125], [0, 0.0, -1.5, 0.095], [0, 0.42, -1.5, 0.075], [0, 0.66, -1.36, 0.06]]);
  return { body, down, up, snout: hippoHead() };
};
export const buildBeasts = async (solid: T.Material, calm: () => boolean, rest: () => Promise<void> | undefined, { body, down, up, snout }: ReturnType<typeof hides>) => {
  const group = new T.Group();
  await rest();
  const herd = ([[-134.4, -41.0, -1.9, 1, down], [-135.6, -44.6, -1.25, 1.06, up], [-133.0, -46.0, -0.75, 0.62, up]] as [number, number, number, number, T.BufferGeometry][]).map(([x, z, yaw, size, face], i) => {
    const o = new T.Group(), b = new T.Mesh(body, solid), h = new T.Mesh(face, solid);
    o.position.set(x, WATER - 0.72 * size, z); o.rotation.set(0, yaw, 0, "YXZ"); o.scale.setScalar(size);
    h.position.set(0, 2.02, -1.3); b.castShadow = h.castShadow = b.receiveShadow = h.receiveShadow = true;
    o.add(b, h); group.add(o);
    return { o, h, yaw, y: o.position.y, i };
  });
  await rest();
  const pod = [[-70.4, -57.6, -2.2], [-72.6, -54.7, -1.5], [-73.4, -57.8, -2.7]].map(([x, z, yaw], i) => { const m = new T.Mesh(snout, solid); m.position.set(x, WATER, z); m.rotation.set(0, yaw, 0, "YXZ"); m.receiveShadow = m.castShadow = true; group.add(m); return { m, yaw, i }; });
  await rest();
  let t = 4;
  return {
    group,
    update(dt: number) {
      if (!calm()) t += dt;
      for (const { o, h, yaw, y, i } of herd) { const p = t + i * 7; h.rotation.set(Math.sin(p * 0.42) * 0.12, Math.sin(p * 0.27) * 0.3, Math.sin(p * 0.35) * 0.05, "YXZ"); o.rotation.y = yaw + Math.sin(p * 0.13) * 0.06; o.rotation.z = Math.sin(p * 0.5) * 0.012; o.position.y = y + Math.sin(p * 0.21) * 0.05; }
      for (const { m, yaw, i } of pod) { const p = t * 0.17 + i * 2.1, rise = T.MathUtils.smoothstep(Math.sin(p), -0.55, 0.1); m.position.y = WATER - 0.62 + rise * 0.6 + Math.sin(t * 0.7 + i) * 0.012; m.rotation.x = -0.16 * (1 - rise) + Math.sin(t * 0.31 + i) * 0.03; m.rotation.y = yaw + Math.sin(t * 0.11 + i * 3) * 0.2; }
    },
  };
};
