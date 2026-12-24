import * as T from "three";

import { random } from "../core/tools";
import type { Ctx } from "../core/types";
import { raise } from "../parts/castle/build";
import { lifts } from "../parts/castle/banners";
import { Kit } from "../parts/castle/kit";
import { materials as castleMats } from "../parts/castle/mats";
import { buildFar } from "../parts/hub/far";
import type { Tree } from "../parts/light/horizon";
import { buildTrees } from "../parts/light/trees";
import { buildFar as buildBridge } from "../parts/moat/far";
import { Soup as MoatSoup } from "../parts/moat/kit";
import { stoneMaterial } from "../parts/moat/mats";
import { hedges } from "./place";

const trim = (g: T.BufferGeometry) => {
  const p = g.attributes.position, keep: number[] = [];
  for (let i = 0; i < p.count; i += 3) if (Math.max(p.getZ(i), p.getZ(i + 1), p.getZ(i + 2)) < -119) keep.push(i, i + 1, i + 2);
  g.setIndex(keep);
  return g;
};

// What stands beyond the end of the street: the castle, the plaza floor and the roofs around it.
export const far = async (ctx: Ctx) => {
  const group = new T.Group(), kit = new Kit(true), mats = castleMats(ctx);
  group.name = "far";
  raise(kit);
  const add = (name: string, g: T.BufferGeometry, m: T.Material, cast = true) => { const o = new T.Mesh(g, m); o.name = `far/${name}`; o.castShadow = cast; o.receiveShadow = true; group.add(o); return o; };
  for (const [m, s] of kit.soups) add(`castle/${m}`, s.geometry(m), mats[m], m !== "glass");
  const lift = lifts(undefined);
  for (const { pole, from, to } of kit.hung) for (const [m, n] of to) {
    const g = (group.getObjectByName(`far/castle/${m}`) as T.Mesh).geometry, p = g.attributes.position, uv = g.attributes.uv;
    for (let i = from.get(m) ?? 0; i < n; i++) { p.setY(i, p.getY(i) + lift[pole]); uv.setY(i, uv.getY(i) + lift[pole]); }
  }
  const bridge = new MoatSoup();
  buildBridge(bridge);
  const crown = group.children.slice();
  { const c = new T.Group(); c.position.set(0, 0, -238); c.scale.setScalar(2.5); for (const o of crown) { o.position.z = 238; c.add(o); } c.position.x = 0.2; group.add(c); }
  add("ground", trim(buildFar()), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), false);
  add("bridge", bridge.geometry(), stoneMaterial(ctx));
  const r = random(5), list: Tree[] = [], range = (a: number, b: number) => a + (b - a) * r(), leafy = () => (r() < 0.16 ? 5 : Math.floor(r() * 5));
  for (let z = -112; z > -330; z -= 5) for (const side of [-1, 1]) for (let k = 0; k < 3; k++) list.push({ x: side * (15 + k * 9 + range(-2, 3) + Math.max(0, -z - 200) * 0.05), z: z + range(-2, 2), y: -0.1, size: range(9, 13) + k * 3.5, cell: leafy() });
  for (let x = -80; x < 80; x += 6) list.push({ x, z: -340 + range(-6, 6), y: -0.1, size: range(18, 26), cell: leafy() });
  // woods behind the houses of the square and at the ends of the roads, where the ground used to run on to a bare horizon
  const wood = (x0: number, z0: number, x1: number, z1: number, step: number, size: number, rows = 2) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step), l = Math.hypot(x1 - x0, z1 - z0) || 1, ox = (z1 - z0) / l, oz = -(x1 - x0) / l; for (let k = 0; k < rows; k++) for (let i = 0; i <= n; i++) list.push({ x: x0 + ((x1 - x0) * i) / n + ox * k * step + range(-1, 1), z: z0 + ((z1 - z0) * i) / n + oz * k * step + range(-1, 1), y: -0.1, size: size * range(0.8, 1.15) + k * 1.5, cell: leafy() }); };
  wood(46, 66, -46, 66, 5, 11); wood(-47, 60, -47, -4, 5, 10); wood(45, -4, 45, 60, 5, 10); wood(-24, -96, -26, -112, 4.5, 9); wood(25, -112, 25, -96, 4.5, 9); wood(51, -3, 34, -1.5, 3.6, 7, 1); wood(-41, -3, -50, -4, 3.6, 7, 1);
  group.add(buildTrees(ctx, list));
  group.add(hedges(ctx));
  { // hedges close the view under the trees
    const g: number[] = [], c: number[] = [], wall = (x0: number, z0: number, x1: number, z1: number, h: number) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 1.6); for (let i = 0; i < n; i++) { const p = (t: number) => [x0 + (x1 - x0) * t, z0 + (z1 - z0) * t], [a, b] = [p(i / n), p((i + 1) / n)], u = h * range(0.82, 1.08), v = h * range(0.82, 1.08); g.push(a[0], -0.4, a[1], b[0], -0.4, b[1], b[0], v, b[1], a[0], -0.4, a[1], b[0], v, b[1], a[0], u, a[1]); for (let k = 0; k < 6; k++) { const q = (k === 2 || k > 3 ? 0.085 : 0.045) * range(0.75, 1.25); c.push(q * 0.62, q, q * 0.34); } } };
    wall(-31, -90, -31, -120, 4); wall(31, -90, 31, -120, 4); wall(-53, -10, -53, 72, 4.5); wall(-53, 74, 53, 74, 5); wall(52, 72, 52, -10, 4.5); wall(-52, -9, -41, -6, 4); wall(51, -9, 30, -5, 4);
    for (const e of [-1, 1]) { wall(e * 17, -150, e * 40, -168, 1.5); wall(e * 40, -168, e * 130, -176, 2.6); wall(e * 32, -206, e * 130, -212, 5); }
    const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(g, 3)); q.setAttribute("color", new T.Float32BufferAttribute(c, 3)); q.setAttribute("normal", new T.Float32BufferAttribute(g.map((_, i) => [0, 0.8, 0.6][i % 3]), 3));
    add("hedge", q, new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide }), false);
  }
  return group;
};
