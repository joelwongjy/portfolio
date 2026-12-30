import * as T from "three";

import { quarry } from "../../core/quarry";
import type { Build } from "../../core/types";
import { Kit } from "../hub/kit";
import { cells, picker, type Picker } from "../hub/lod";
import { looks } from "../hub/look";
import { finish } from "../hub/mesh";
import { materials as shared } from "../hub/shade";
import { height, surface } from "./ground";
import { murals } from "./mural";
import { furnish } from "./place";
import { materials } from "./shade";

const REACH = [12, 34];
const seen = (x: number, z: number) => x < 118 && z < -126 && z > -214;
const part = (g: T.BufferGeometry, index: number[]) => { const o = new T.BufferGeometry(); for (const [n, a] of Object.entries(g.attributes)) o.setAttribute(n, a); o.setIndex(index); o.boundingSphere = new T.Sphere(new T.Vector3(88, 1, -170), 56); return o; };
const inView = (p: ArrayLike<number>) => { const out: number[] = []; for (let i = 0; i < p.length; i += 9) if (seen((p[i] + p[i + 3] + p[i + 6]) / 3, (p[i + 2] + p[i + 5] + p[i + 8]) / 3)) out.push(i / 3, i / 3 + 1, i / 3 + 2); return out; };

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), pickers: Picker[] = [], same = new T.Matrix4(), print = new Kit().print;
  group.name = "avenue"; near.name = "near"; far.name = "far";
  group.add(near, far);
  const old = shared(ctx), m = { ...materials(ctx), soil: old.soil, mark: old.mark }, l = looks(ctx);
  const distant = (g: T.BufferGeometry, index: number[], material: T.Material, name: string) => { if (!index.length) return; const mesh = new T.Mesh(part(g, index), material); mesh.name = `avenue-${name}`; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; far.add(mesh); };
  for (const [n, s] of Object.entries(await quarry(ctx.low).avenue)) {
    const mesh = finish(s, m[n as keyof typeof m], n);
    mesh.name = `avenue-${n}`;
    if (n === "stone") mesh.castShadow = true;
    if (n === "mark") { mesh.renderOrder = -1; const { all, items } = cells(mesh.geometry, 8); pickers.push(picker(mesh.geometry, all, items, [26])); }
    near.add(mesh);
    if (n !== "mark") distant(mesh.geometry, inView(s.attributes.position.array), mesh.material as T.Material, `far-${n}`);
  }
  const { zones, items, solids } = furnish();
  const add = (name: string, g: T.BufferGeometry, material: T.Material) => { const mesh = new T.Mesh(g, material); mesh.name = `avenue-${name}`; mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; near.add(mesh); };
  zones.forEach(([full, ...rest], i) => {
    print.stamp(full.print, same);
    const starts = [0];
    for (const k of rest) { starts.push(full.ware.i.length); full.ware.stamp(k.ware, same); }
    const all = Uint32Array.from(full.ware.i), g = full.ware.build();
    pickers.push(picker(g, all, items[i].map((q) => ({ ...q, levels: q.levels.map(([a, b], j): [number, number] => [a + starts[j], b]) })), REACH));
    distant(g, items[i].filter((q) => seen(q.x, q.z)).flatMap((q) => { const [a, b] = q.levels[2]; return Array.from(all.subarray(a + starts[2], a + starts[2] + b)); }), l.ware, "far-ware");
    add("ware", g, l.ware);
  });
  add("print", print.build(), l.print); near.add(murals());
  const last = new T.Vector2(1e9, 0), detail = (x: number, z: number) => { if (Math.hypot(last.x - x, last.y - z) < 0.75) return; last.set(x, z); for (const p of pickers) p.pick(x, z); };
  detail(60, -160);
  return { group, height, surface, solids, update() { if (near.visible) detail(ctx.camera.position.x, ctx.camera.position.z); } };
};
