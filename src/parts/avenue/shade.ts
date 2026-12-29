import type { Ctx } from "../../core/types";
import { loadGrit } from "../road/grit";
import { clouds, make, palette, pixels, slabs, STONE } from "../hub/shade";

const PAVING = "#define EDGED 0.\n" + slabs("vEdge");

export const materials = (ctx: Ctx) => {
  loadGrit(ctx);
  const top = Math.min(ctx.low ? 4 : 16, ctx.renderer.capabilities.getMaxAnisotropy());
  const load = (f: string) => { const t = ctx.tex(`road/${f}.webp`); t.anisotropy = top; return t; };
  const noise = pixels(clouds(), 256, false, 4), pal = pixels(palette(), 512, true, top);
  return {
    paving: make("avenue-paving", PAVING, { map: load("slab"), nor: load("slab"), noise, pal }),
    stone: make("avenue-stone", STONE, { map: load("stone_c"), nor: load("stone_n"), noise, pal }),
  };
};
