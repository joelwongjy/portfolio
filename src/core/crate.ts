import * as T from "three";

type Side = { array: T.TypedArray; size: number; normal: boolean };
type Crate = { crate: true; sides: [string, Side][]; index: T.TypedArray | null; ball: number[] | null; box: number[] | null };
const plain = (v: unknown): v is Record<string, unknown> => Boolean(v) && Object.getPrototypeOf(v) === Object.prototype;

export const pack = (v: unknown, move: Set<ArrayBuffer>): unknown => {
  if (v instanceof T.BufferGeometry) {
    const side = (a: T.BufferAttribute): Side => { move.add(a.array.buffer as ArrayBuffer); return { array: a.array, size: a.itemSize, normal: a.normalized }; }, b = v.boundingSphere, x = v.boundingBox;
    return { crate: true, sides: Object.entries(v.attributes).map(([n, a]) => [n, side(a as T.BufferAttribute)]), index: v.index ? side(v.index).array : null, ball: b && [...b.center, b.radius], box: x && [...x.min, ...x.max] } satisfies Crate;
  }
  if (ArrayBuffer.isView(v)) { move.add(v.buffer as ArrayBuffer); return v; }
  if (Array.isArray(v)) return v.length && typeof v[0] === "number" ? v : v.map((q) => pack(q, move));
  return plain(v) ? Object.fromEntries(Object.entries(v).map(([k, q]) => [k, pack(q, move)])) : v;
};
export const unpack = (v: unknown): unknown => {
  if (Array.isArray(v)) return v.length && typeof v[0] === "number" ? v : v.map(unpack);
  if (!plain(v)) return v;
  if (!v.crate) return Object.fromEntries(Object.entries(v).map(([k, q]) => [k, unpack(q)]));
  const { sides, index, ball, box } = v as unknown as Crate, g = new T.BufferGeometry();
  for (const [n, { array, size, normal }] of sides) g.setAttribute(n, new T.BufferAttribute(array, size, normal));
  if (index) g.setIndex(new T.BufferAttribute(index, 1));
  if (ball) g.boundingSphere = new T.Sphere(new T.Vector3(...ball), ball[3]);
  if (box) g.boundingBox = new T.Box3(new T.Vector3(...box), new T.Vector3(...box.slice(3)));
  return g;
};
