import * as T from "three";

import type { Loose } from "../../core/loose";
import type { Solid } from "../../core/types";
import { Kit } from "../green/kit";
import type { Looks } from "../green/look";
import { bin, planter, pushchair, rope } from "../green/things";

type Row = [number, number, number];
type Sort = { size: Row; mass: number; ring: Loose["ring"]; make: (k: Kit) => void; at: Row[]; r: number };

const cone = (k: Kit) => {
  const s = k.paint;
  s.paint({ c: "#1d1c1c", k: [0, 0.85, 0.3, 0.5] }).box([0.36, 0.03, 0.36], [0, 0.015, 0], 0.012);
  s.paint({ c: "#d2470f", k: [0, 0.55, 0.3, 0.5] }).turn([[0.145, 0.03], [0.138, 0.05], [0.108, 0.22]], [0, 0, 0], 24);
  s.paint({ c: "#dcdad4", k: [0, 0.5, 0.2, 0.3] }).turn([[0.108, 0.22], [0.079, 0.38]], [0, 0, 0], 24);
  s.paint({ c: "#d2470f", k: [0, 0.55, 0.3, 0.5] }).turn([[0.079, 0.38], [0.068, 0.44]], [0, 0, 0], 24);
  s.paint({ c: "#dcdad4", k: [0, 0.5, 0.2, 0.3] }).turn([[0.068, 0.44], [0.05, 0.54]], [0, 0, 0], 24);
  s.paint({ c: "#d2470f", k: [0, 0.55, 0.3, 0.5] }).turn([[0.05, 0.54], [0.028, 0.66], [0.026, 0.7], [0.018, 0.705], [0.001, 0.69]], [0, 0, 0], 24);
};
const line = (n: number, x: number, z: number, dx: number, dz: number, yaw: number, jitter = 0.12): Row[] => Array.from({ length: n }, (_, i) => [x + dx * i, z + dz * i, yaw + Math.sin(i * 7.3) * jitter]);

const SORTS: Sort[] = [
  { size: [0.54, 1.04, 0.95], mass: 0.45, ring: "tin", make: pushchair, r: 0.36, at: [...line(6, 110.5, -164.3, 0.82, 0.05, 0), ...line(5, 31.2, -161.6, 0.8, 0.12, 0.3), ...line(4, -21.8, -106.6, 0.8, -0.28, Math.PI + 0.2)] },
  { size: [0.36, 0.7, 0.36], mass: 0.15, ring: "clay", make: cone, r: 0.24, at: [...line(6, 127, -178.4, 1.25, 0.12, 0, 0.6), ...line(4, 43.5, -166.4, 1.1, 0.5, 0, 0.6)] },
  { size: [0.52, 1, 0.46], mass: 0.9, ring: "tin", make: bin, r: 0.33, at: [[104.6, -164.8, 0], [137, -165.6, 0.4], [34, -170.6, 1.2], [-14.6, -128.6, 1.57]] },
  { size: [0.42, 0.95, 0.42], mass: 0.9, ring: "clay", make: (k) => planter(k, "mixed", true), r: 0.3, at: [[100.6, -175.4, 0], [104.8, -175.4, 0]] },
  { size: [0.2, 1, 1.4], mass: 0.45, ring: "brass", make: (k) => rope(k, [[0, 0, -0.6], [0, 0, 0.6]]), r: 0.4, at: [[88.2, -166, 0.7], [87.3, -164.9, 0.7]] },
];

export const yard = (look: Looks, group: T.Group) => {
  const loose: Loose[] = [], solids: Solid[] = [];
  for (const s of SORTS) {
    const k = new Kit();
    k.put(0, 0, 0, 0, () => s.make(k));
    const parts = ([[k.paint, look.paint], [k.wood, look.wood], [k.print, look.print], [k.petal, look.petal]] as const).filter(([soup]) => soup.p.length).map(([soup, m]) => [soup.build(), m] as const);
    const leaf = k.leaves.p.length ? k.leaves.build() : null;
    for (const [x, z, yaw] of s.at) {
      const o = new T.Group();
      for (const [g, m] of parts) { const mesh = new T.Mesh(g, m); mesh.castShadow = mesh.receiveShadow = true; o.add(mesh); }
      if (leaf) { const mesh = new T.Mesh(leaf, look.leaf); mesh.castShadow = mesh.receiveShadow = true; mesh.customDepthMaterial = look.leafDepth; o.add(mesh); }
      o.position.set(x, 0, z);
      o.rotation.y = yaw;
      group.add(o);
      loose.push({ group: o, size: s.size, mass: s.mass, ring: s.ring });
      solids.push({ x, z, r: s.r, loose: true });
    }
  }
  return { loose, solids };
};
