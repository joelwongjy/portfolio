export const jobs = {
  road: async (_low: boolean) => (await import("../parts/road/pave")).paving(),
  hub: async (low: boolean) => {
    const [{ buildFloor }, { shape }] = await Promise.all([import("../parts/hub/floor"), import("../parts/hub/mesh")]);
    return Object.fromEntries(Object.entries(buildFloor(low)).map(([n, s]) => [n, { geometry: shape(s), items: s.items }]));
  },
  grove: async (low: boolean) => {
    const [trees, flowers] = await Promise.all([import("../parts/grove/trees"), import("../parts/grove/flowers")]);
    return { stock: trees.nursery(low ? 0.6 : 1), bloom: flowers.nursery(low ? 0.7 : 1) };
  },
  avenue: async (_low: boolean) => {
    const [{ buildFloor }, { shape }] = await Promise.all([import("../parts/avenue/floor"), import("../parts/hub/mesh")]);
    return Object.fromEntries(Object.entries(buildFloor()).map(([n, s]) => [n, shape(s)]));
  },
  moat: async (low: boolean) => (await import("../parts/moat/shore")).shore(low),
  dome: async (low: boolean) => {
    const [{ hollow }, { peak }] = await Promise.all([import("../parts/dome/hollow"), import("../parts/dome/peak")]), on = () => undefined;
    return { near: await hollow(on, await peak(on, low ? 240 : 460, low ? 96 : 172, true)), far: await hollow(on, await peak(on, 104, 56)) };
  },
  orbit: async (_low: boolean) => (await import("../parts/orbit/stock")).unpack(),
  fair: async (_low: boolean) => {
    const [{ gather }, { buildFloor }, { furnish }] = await Promise.all([import("../parts/hub/ware"), import("../parts/fair/floor"), import("../parts/fair/place")]);
    return gather(buildFloor(), furnish());
  },
  trail: async (_low: boolean) => {
    const [{ gather }, { buildFloor }, { furnish }] = await Promise.all([import("../parts/hub/ware"), import("../parts/trail/floor"), import("../parts/trail/place")]);
    return gather(buildFloor(), furnish());
  },
  beds: async (low: boolean) => {
    const [trees, flowers] = await Promise.all([import("../parts/beds/trees"), import("../parts/grove/flowers")]);
    return { stock: await trees.nursery(low ? 0.6 : 1, () => undefined), bloom: flowers.nursery(low ? 0.6 : 0.85) };
  },
  wood: async (low: boolean) => (await import("../parts/wood/shapes")).shapes(low ? 0.6 : 1),
  subs: async (low: boolean) => (await import("../parts/subs/sea")).depths(low),
  jungle: async (low: boolean) => {
    const [{ land }, { nursery }, { hides }] = await Promise.all([import("../parts/jungle/land"), import("../parts/jungle/plants"), import("../parts/jungle/beasts")]);
    return { bank: land(), beasts: hides(), ...nursery(low) };
  },
  river: async (low: boolean) => {
    const { nursery, soil } = await import("../parts/river/land");
    return { soil: await soil(), shapes: await nursery(low) };
  },
};
export type Jobs = typeof jobs;
