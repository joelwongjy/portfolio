import * as T from "three";

import { quarry } from "../../core/quarry";
import type { Build } from "../../core/types";
import { buildFar } from "./far";
import * as G from "./ground";
import { Kit } from "./kit";
import { cells, picker, type Picker } from "./lod";
import { looks, wind } from "./look";
import { finish } from "./mesh";
import { furnish } from "./place";
import { Rock } from "./rock";
import { materials } from "./shade";
import { Soup } from "./soup";
import { buildStatue, CENTRE } from "./statue";
import { buildTown, YARD } from "./town";

const REACH = [9, 19.5];

const assertNormals = (group: T.Object3D) => group.traverse((o) => {
  const n = (o as T.Mesh).geometry?.attributes.normal;
  if (!n) return;
  let bad = 0;
  for (let i = 0; i < n.count; i++) if (!(Math.hypot(n.getX(i), n.getY(i), n.getZ(i)) > 0.1)) bad++;
  console.assert(!bad, `hub ${o.name}: ${bad} zero normals`);
});

export const build: Build = async (ctx) => {
  const group = new T.Group(), near = new T.Group(), far = new T.Group(), pickers: Picker[] = [];
  group.name = "hub"; near.name = "near"; far.name = "far";
  group.add(near, far);
  const m = materials(ctx), l = looks(ctx), f = await quarry(ctx.low).hub;
  for (const [n, s] of Object.entries(f)) {
    const g = s.geometry, mesh = finish(g, m[n as keyof typeof m], n);
    if (n === "mark" || n === "drift") mesh.renderOrder = -1;
    if (n === "mark" || n === "litter") { const { all, items } = cells(g, 6); pickers.push(picker(g, all, items, [n === "mark" ? 24 : 18])); }
    if (n === "stone") {
      const { all, items } = cells(g, 60, s.items), start = all.length, count = g.attributes.position.count;
      for (let i = 0; i < count; i++) all.push(i);
      pickers.push(picker(g, all, [...items.map((q) => ({ ...q, levels: [q.levels[0]] })), ...s.items.map((q) => ({ ...q, levels: q.levels.map(([a, b]): [number, number] => [a + start, b]) }))], [14]));
    }
    near.add(mesh);
  }
  const kit = new Kit(), same = new T.Matrix4(), rock = new Rock(), town = new Soup(), yard = new Soup(), edge = new Soup();
  const { zones, items, track, solids, kerbs, benches } = furnish(rock), walls = buildTown(town);
  buildTown(edge, true);
  buildTown(yard, false, true);
  const statue = await buildStatue(ctx, kit, rock, l.bronze, G.level(...CENTRE));
  near.add(statue.mesh);
  pickers.push(statue);
  track(0, (k) => k.ware.stamp(kit.ware, same));
  const add = (to: T.Group, name: string, g: T.BufferGeometry, material: T.Material, cast = true) => { const mesh = new T.Mesh(g, material); mesh.name = name; mesh.castShadow = cast; mesh.receiveShadow = true; to.add(mesh); return mesh; };
  zones.forEach(([full, ...rest], i) => {
    kit.print.stamp(full.print, same); kit.leaf.stamp(full.leaf, same);
    const starts = [0];
    for (const k of rest) { starts.push(full.ware.i.length); full.ware.stamp(k.ware, same); }
    const all = Uint32Array.from(full.ware.i), g = full.ware.build();
    pickers.push(picker(g, all, items[i].map((q) => ({ ...q, levels: q.levels.map(([a, b], j): [number, number] => [a + starts[j], b]) })), REACH));
    add(near, "ware", g, l.ware);
  });
  add(near, "print", kit.print.build(), l.print);
  add(near, "leaf", kit.leaf.build(), l.leaf).customDepthMaterial = l.leafDepth;
  add(near, "rock", rock.geometry(), l.rock);
  const plain = add(near, "town", town.build(), l.town), close = add(near, "town", yard.build(), l.town);
  add(far, "town", edge.build(), l.town, false);
  add(far, "ground", buildFar(), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 }), false);
  far.visible = false;
  const last = new T.Vector2(1e9, 0), detail = (x: number, z: number) => { if (Math.hypot(last.x - x, last.y - z) < 0.75) return; last.set(x, z); for (const p of pickers) p.pick(x, z); };
  detail(0, -131);
  if (import.meta.env?.DEV) assertNormals(group);
  wind.force.value = ctx.calm ? 0.2 : 1;
  return {
    group, height: G.height, surface: G.surface, ramps: G.ramps, solids: [...solids, ...walls], kerbs, benches,
    update() {
      const { x, z } = ctx.camera.position;
      near.visible = Math.min(z, ctx.ride.z) < (ctx.low ? -86 : -62);
      far.visible = z > (ctx.low ? -92 : -68);
      close.visible = Math.hypot(x - YARD[0], z - YARD[1]) < (close.visible ? 25 : 23);
      plain.visible = !close.visible;
      if (near.visible) detail(x, z);
      wind.time.value = ctx.time;
    },
  };
};
