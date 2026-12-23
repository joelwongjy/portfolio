import { banners } from "./banners";
import { flanks, gate, passage } from "./gate";
import { chapels, keep } from "./keep";
import type { Kit } from "./kit";
import { porch } from "./rear";
import { towers } from "./towers";
import { wings } from "./wings";

export const raise = (k: Kit) => { for (const part of [towers, gate, flanks, keep, chapels, wings, banners]) part(k); if (k.fine) for (const part of [passage, porch]) part(k); };
