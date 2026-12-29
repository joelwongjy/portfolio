import * as T from "three";

import type { Solid } from "../../core/types";
import { Kit } from "./kit";
import { cells, type Item } from "./lod";
import { shape, type Sheet } from "./mesh";

type Set = { kits: Kit[]; items: Item[]; solids: Solid[] };
export type Ware<F extends string> = { floor: Record<F, { geometry: T.BufferGeometry; marks: { all: number[]; items: Item[] } | null }>; ware: T.BufferGeometry; all: Uint32Array; items: Item[]; print: T.BufferGeometry | null };
export const gather = <F extends string, S extends Set>(floors: Record<F, Sheet>, set: S): Ware<F> & Omit<S, "kits" | "items"> => {
  const floor = Object.fromEntries(Object.entries(floors).map(([n, s]) => { const geometry = shape(s as Sheet); return [n, { geometry, marks: n === "mark" ? cells(geometry, 8) : null }]; })) as Ware<F>["floor"];
  const { kits: [full, ...rest], items, ...other } = set, print = new Kit().print, starts = [0], same = new T.Matrix4();
  print.stamp(full.print, same);
  for (const k of rest) { starts.push(full.ware.i.length); full.ware.stamp(k.ware, same); }
  const all = Uint32Array.from(full.ware.i), ware = full.ware.build();
  ware.computeBoundingSphere();
  return { ...other, floor, ware, all, items: items.map((q) => ({ ...q, levels: q.levels.map(([a, b], j): [number, number] => [a + starts[j], b]) })), print: print.i.length ? print.build() : null };
};
