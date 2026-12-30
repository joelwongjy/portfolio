import { pull } from "../../core/files";
import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import type { Build, Solid } from "../../core/types";
import { Kit, type Fonts, type Mat, type V2 } from "../shops/kit";
import { boat, DECK, OUT, shelter, spot, X0, X1 } from "./boat";
import { front, type Front } from "./fronts";
import { gate } from "./gate";
import { block, roof, turn } from "./kit";
import { C, CAST, looks } from "./look";
import { BACK, SIDE, tea } from "./tea";

const BAZAAR: V2[] = turn([[-101.74, -137.75], [-97.53, -122.95], [-85.04, -125.93], [-84.79, -125.3], [-79.41, -126.78], [-81.49, -135.54], [-82.67, -135.26], [-83.18, -138.36], [-82.33, -138.55], [-80.1, -141.49], [-77.84, -141.47], [-77.94, -142.86], [-98.23, -142.76], [-98.2, -138.57]]);
const MIDDLE: V2[] = turn([[-97.53, -122.95], [-101.74, -137.75], [-110.19, -135.78], [-117.18, -131.91], [-114.98, -122.3], [-120.09, -121.21], [-118.85, -112.95], [-116.84, -111.5], [-112.06, -113.26], [-111.72, -114.06], [-96.5, -118.61]]);
const GRILL: V2[] = turn([[-120.09, -121.21], [-120.65, -122.51], [-122.51, -122.25], [-123.75, -118.93], [-128.22, -117.81], [-132.93, -107.02], [-130.33, -107.37], [-129.3, -110.13], [-128.32, -109.88], [-127.36, -106.59], [-124.75, -105.55], [-122.02, -106.35], [-120.18, -108.06], [-119.8, -111.12], [-120.82, -113.05], [-118.85, -112.95]]);
const FRONTS: Front[] = [
  { a: [-97.53, -122.95], b: [-85.04, -125.93], h: 6.5, wall: C.cream, trim: C.teak, cloth: [C.jade, C.cream], door: [1], top: "tin", balcony: [1, 2], sign: "LONG TIDE TRADERS" },
  { a: [-84.79, -125.3], b: [-79.41, -126.78], h: 7.2, wall: C.ochre, trim: C.dark, cloth: [C.brick, C.cream], shut: C.leaf, door: [0], top: "thatch", balcony: [0, 1] },
  { a: [-79.41, -126.78], b: [-81.49, -135.54], h: 7.2, wall: C.ochre, trim: C.dark, cloth: [C.brick, C.cream], shut: C.leaf, door: [1], top: "thatch", balcony: [1], sign: "TRADEWIND BAZAAR", font: "nouveau" },
  { a: [-82.33, -138.55], b: [-80.1, -141.49], h: 5.6, wall: C.lime, trim: C.leaf, cloth: [C.leaf, C.cream], top: "flat", low: true },
  { a: [-111.72, -114.06], b: [-96.5, -118.61], h: 6.3, wall: C.rose, trim: C.teak, cloth: [C.indigo, C.cream], door: [1, 3], top: "tin", balcony: [0, 2, 4], sign: "LANTERN COURT" },
  { a: [-96.5, -118.61], b: [-97.53, -122.95], h: 6.3, wall: C.rose, trim: C.teak, cloth: [C.indigo, C.cream], top: "tin" },
  { a: [-116.84, -111.5], b: [-112.06, -113.26], h: 6.9, wall: C.lime, trim: C.leaf, cloth: [C.saffron, C.cream], door: [0], top: "thatch", balcony: [0, 1] },
  { a: [-127.36, -106.59], b: [-124.75, -105.55], h: 3.9, wall: C.sand, trim: C.dark, cloth: [C.saffron, C.brick], food: true, top: "flat", low: true, bay: 2.7 },
  { a: [-124.75, -105.55], b: [-122.02, -106.35], h: 3.9, wall: C.sand, trim: C.dark, cloth: [C.saffron, C.brick], food: true, top: "flat", low: true, sign: "BANYAN BARBECUE", bay: 2.7 },
  { a: [-122.02, -106.35], b: [-120.18, -108.06], h: 3.9, wall: C.sand, trim: C.dark, cloth: [C.saffron, C.brick], food: true, top: "flat", low: true, bay: 2.4 },
  { a: [-120.18, -108.06], b: [-119.8, -111.12], h: 3.9, wall: C.sand, trim: C.dark, cloth: [C.saffron, C.brick], food: true, top: "flat", low: true, bay: 2.9 },
  { a: [-132.93, -107.02], b: [-130.33, -107.37], h: 3.9, wall: C.sand, trim: C.dark, cloth: [C.saffron, C.brick], food: true, top: "flat", low: true },
  { a: [-128.22, -117.81], b: [-132.93, -107.02], h: 3.9, wall: C.sand, trim: C.dark, cloth: [C.saffron, C.brick], food: true, top: "flat", low: true, bay: 3.6 },
  { a: [-118.85, -112.95], b: [-116.84, -111.5], h: 6.3, wall: C.rose, trim: C.teak, cloth: [C.indigo, C.cream], top: "tin" },
  { a: [-117.18, -131.91], b: [-114.98, -122.3], h: 6.3, wall: C.rose, trim: C.teak, cloth: [C.leaf, C.cream], shut: C.leaf, door: [1], top: "tin", balcony: [0, 1, 2], sign: "RUE DE LA RIVIERE" },
  { a: [-114.98, -122.3], b: [-120.09, -121.21], h: 6.3, wall: C.rose, trim: C.teak, cloth: [C.leaf, C.cream], shut: C.leaf, top: "tin", balcony: [0, 1] },
  { a: [-122.51, -122.25], b: [-123.75, -118.93], h: 3.9, wall: C.sand, trim: C.dark, cloth: [C.saffron, C.brick], top: "flat", low: true },
  { a: [-123.75, -118.93], b: [-128.22, -117.81], h: 3.9, wall: C.sand, trim: C.dark, cloth: [C.saffron, C.brick], food: true, top: "flat", low: true, bay: 2.4 },
  { a: [-36.88, -107.96], b: [-36.99, -115], h: 5.9, wall: C.lime, trim: C.leaf, cloth: [C.jade, C.cream], door: [1], top: "thatch" },
  { a: [-36.99, -115], b: [-44.86, -123.04], h: 5.9, wall: C.lime, trim: C.leaf, cloth: [C.jade, C.cream], door: [1], top: "thatch", balcony: [1, 2], sign: "ISLAND PANTRY", font: "nouveau" },
  { a: [-44.86, -123.04], b: [-49.67, -123.04], h: 5.9, wall: C.lime, trim: C.leaf, cloth: [C.jade, C.cream], top: "thatch" },
  { a: [-48.47, -136.4], b: [-52.82, -135.56], h: 4.1, wall: C.ochre, trim: C.teak, cloth: [C.jade, C.cream], top: "thatch", low: true, bay: 2.2 },
  { a: [-47.93, -128.01], b: [-48.47, -136.4], h: 4.1, wall: C.ochre, trim: C.teak, cloth: [C.jade, C.cream], top: "thatch", low: true },
];
const same = (p: V2, q: V2) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.02;
const cut = (poly: V2[]) => poly.flatMap((p, i) => (FRONTS.some((f) => same(f.a, p) && same(f.b, poly[(i + 1) % poly.length])) ? [i] : []));

export const build: Build = async (ctx) => {
  const fonts = (await (await pull("shops/letters.json")).json()) as Fonts, mats = looks(ctx), group = new T.Group(), solids: Solid[] = [];
  await ctx.rest();
  group.name = "bazaar";
  for (const name of ["near", "far"]) {
    const k = new Kit(fonts, {}, new ArrayBuffer(0)), to = new T.Group(), fine = name === "near";
    await ctx.rest();
    to.name = name; k.outside = true;
    block(k, BAZAAR, 6.4, C.cream, cut(BAZAAR)); await ctx.rest(); block(k, MIDDLE, 6.2, C.rose, cut(MIDDLE)); await ctx.rest(); block(k, SIDE, 4, C.ochre, cut(SIDE)); await ctx.rest(); block(k, BACK, 5.8, C.lime, cut(BACK)); await ctx.rest(); block(k, GRILL, 3.8, C.sand, cut(GRILL));
    await ctx.rest();
    for (const [i, f] of FRONTS.entries()) { await ctx.rest(); front(k, f, fine, i * 5); }
    await ctx.rest();
    k.open(() => {
      roof(k, { x: -89.5, z: -133.4, yaw: 0.05, w: 15, d: 13, y: 6.5, rise: 2.8, ridge: 4, mat: "tile" }, fine);
      roof(k, { x: -107, z: -125.5, yaw: 0.28, w: 15.5, d: 15, y: 6.3, rise: 3, ridge: 3, mat: "tile", c: C.rust }, fine);
      roof(k, { x: -123.8, z: -111.8, yaw: 0.25, w: 11.4, d: 13.4, y: 3.75, rise: 4.2, ridge: 1.6 }, fine);
      roof(k, { x: -43.6, z: -115.2, yaw: -0.8, w: 10, d: 9, y: 5.7, rise: 2.8, ridge: 2 }, fine);
    });
    await ctx.rest();
    tea(k, fine); await ctx.rest(); boat(k, fine); await ctx.rest(); shelter(k, fine); await ctx.rest(); gate(k, fine);
    await ctx.rest();
    k.bake();
    await ctx.rest();
    const heaps = new Map<string, T.BufferGeometry[]>();
    await ctx.rest();
    for (const [key, soup] of k.soups) { if (!soup.k) continue; const id = key.split("/")[1] as Mat, at = id === "wood" && key.startsWith("trim") ? "trim/wood" : id; await ctx.rest(); heaps.set(at, [...(heaps.get(at) ?? []), k.geometry(soup, id)]); }
    await ctx.rest();
    for (const [key, list] of heaps) {
      const id = key.split("/").pop() as Mat;
      await ctx.rest();
      const mesh = new T.Mesh(list.length > 1 ? mergeGeometries(list) : list[0], mats[id]);
      await ctx.rest();
      mesh.geometry.computeBoundingSphere(); await ctx.rest(); mesh.name = `bazaar/${name}/${key.replace("/", "-")}`; await ctx.rest(); mesh.matrixAutoUpdate = false; mesh.castShadow = CAST.has(id) && !key.startsWith("trim"); await ctx.rest(); mesh.receiveShadow = id !== "glass" && id !== "globe";
      if (id === "glass") mesh.renderOrder = 5;
      to.add(mesh);
    }
    await ctx.rest();
    if (fine) solids.push(...k.solids);
    await ctx.rest();
    group.add(to);
  }
  await ctx.rest();
  group.children[0].visible = false;
  const p = spot(15, OUT), deck = [spot(X0, 0), spot(X1, 0), spot(X1, OUT), spot(X0, OUT)];
  await ctx.rest();
  const landing = { x: p[0], z: p[1], heading: 1.865, y: DECK };
  return { group, solids, landing, deck };
};
