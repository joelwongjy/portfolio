import { file } from "../../core/files";
import type { Ctx, Solid } from "../../core/types";

type Stand = { solids?: Solid[] | (() => Solid[]); doors?: unknown; chairs?: unknown };
const early: Record<string, Stand> = {};
export const known = (ctx: Ctx, name: string): Stand | undefined => ctx.parts[name] ?? early[name];
export const foresee = async () => {
  try {
    const r = await fetch(file("people/late.json"));
    if (r.ok) Object.assign(early, await r.json());
  } catch (e) {
    console.error(e);
  }
};
