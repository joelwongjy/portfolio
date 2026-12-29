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
};
export type Jobs = typeof jobs;
