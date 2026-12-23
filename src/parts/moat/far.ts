import { deck } from "../../core/castle-plan";
import type { Soup } from "./kit";
import { rim } from "./bridge";

export const buildFar = (k: Soup) => {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 6; i++) { const z = -223.4 - i * 2.2 - 1.1; k.paint({ c: "#6f6d78" }).box(rim(side, z) + side * 0.2, deck(z) + 0.38, z, 0.4, 0.8, 2.2); k.paint({ c: "#a8906c", kind: 1 }).box(rim(side, z) + side * 0.2, deck(z) + 0.83, z, 0.5, 0.1, 2.2); }
    k.paint({ c: "#6f6d78" }).bar([side * 4.2, 0.38, -219.1], [side * 8.4, 0.38, -217.2], 0.4, 0.76);
    k.paint({ c: "#75727d" }).box(side * 8.5, 0.6, -217.1, 0.8, 1.2, 0.8);
    for (const z of [-220.3, -229.9, -235.7]) k.paint({ c: "#181614" }).box(side * 2.5, 1.7, z, 0.08, 2.8, 0.08);
  }
};
